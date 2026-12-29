"""대화형 제안서의 넓은 턴(app/api/chat_actions.py) — 어떤 일을 언제 고를 수 있나 · 화면이 이어서 할 일에 필요한 것 · 세션 상태 · 샘플 찾기 · 고칠 범위."""
import os
import tempfile
from types import SimpleNamespace
from unittest.mock import patch
import unittest

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api import chat_actions as wide, chat_sessions, proposal_chat as chat
from app.api.poc.jobs import BadRequest
from app.tests.test_proposal_chat import FakeDecision, FakeProvider

os.environ['WINMATE_CHAT_LOGIC'] = os.path.join(tempfile.mkdtemp(prefix='winmate-chat-logic-'), 'chat_logic.json')
SETTINGS = SimpleNamespace(decision_enabled=lambda task: True, function_mode=lambda f: 'real')
SAMPLES = [{'id': 'bs01', 'title': 'F&B 메뉴보드'}, {'id': 'bs02', 'title': '카페 키오스크'}]
READY = {'customer': 'A 커피', 'products': ['QM55C'], 'solutions': ['MagicINFO']}


def answer(body, *answers, decision=None, record=None):
    turn, kept = wide.Turn(body), []
    if record is not None:
        turn.session = 'cs_' + 'a' * 24
        turn.bind(record, kept.append)
    provider = FakeProvider(*answers)
    with patch.object(chat, 'require_provider', return_value=provider), patch('app.api.llm.decision.get_decision', return_value=decision):
        result = chat.answer_turn(turn, SETTINGS)
    return result, provider, (kept[0]['state'] if kept else None)


class Options(unittest.TestCase):
    def test_each_stage_offers_what_can_be_done_there(self):
        first = wide.Turn({'message': '안녕', 'stage': 'intake'}).options()
        self.assertEqual(first, ['brief', 'recommend', 'sample_search', 'market_research', 'history_search', 'others'])
        ready = wide.Turn({'message': '만들어줘', 'stage': 'ready', 'context': READY}).options()
        self.assertEqual(ready, ['revise', 'recommend', 'sample_search', 'dss_edit', 'composing', 'market_research', 'history_search', 'others'])
        done = wide.Turn({'message': '고쳐줘', 'stage': 'done', 'context': {**READY, 'improvement_targets': [{'id': 'm1', 'title': 'A 커피 제안서'}]}}).options()
        self.assertEqual(done, ['revise', 'recommend', 'sample_search', 'dss_edit', 'improve', 'layout_choice', 'recompose', 'market_research', 'history_search', 'others'])

    def test_files_open_questions_and_composing_stay_as_the_plain_turn(self):
        file = {'name': 'a.pptx', 'type': 'pptx', 'units': 3, 'slides': True, 'head': '목차'}
        for body in ({'message': '', 'files': [file]}, {'message': '네', 'pending': {'kind': 'file', 'file_kind': 'proposal', 'files': [file]}},
                     {'message': '그대로', 'pending': {'kind': 'deck_use'}}, {'message': '안녕', 'stage': 'composing'}):
            self.assertEqual(wide.Turn(body).options(), chat.Turn(body).options())
            self.assertEqual(wide.Turn(body).detail_schema(''), {})

    def test_a_kind_switched_off_is_not_offered(self):
        from app.api import chat_logic
        doc = chat_logic.defaults()
        doc['intents']['market_research']['on'] = False
        with chat_logic.using(doc):
            self.assertNotIn('market_research', wide.Turn({'message': 'x'}).options())

    def test_buttons_only_where_they_can_be_pressed(self):
        self.assertEqual(wide.Turn({'intent': 'composing', 'stage': 'ready'}).intent, 'composing')
        for body in ({'intent': 'composing', 'stage': 'intake'}, {'intent': 'confirm_compose', 'stage': 'ready'},
                     {'intent': 'composing', 'stage': 'ready', 'context': {'samples': SAMPLES, 'sample_id': 'nope'}}):
            with self.assertRaises(BadRequest):
                wide.Turn(body)


class Answers(unittest.TestCase):
    def test_a_button_needs_no_model_and_carries_the_sample(self):
        result, provider, _ = answer({'intent': 'composing', 'stage': 'ready', 'context': {**READY, 'samples': SAMPLES, 'sample_id': 'bs02'}})
        self.assertEqual((result['action'], result['last_action']['sample_id'], provider.calls), ('composing', 'bs02', []))
        self.assertTrue(result['reply'].strip())

    def test_a_first_question_is_routed_without_writing_anything(self):
        result, provider, _ = answer({'message': '국내 호텔 시장 동향 찾아줘', 'stage': 'intake'}, decision=FakeDecision({'action': ('market_research', .9)}))
        self.assertEqual((result['action'], provider.calls, result['last_action']['work_query']), ('market_research', [], ''))

    def test_a_follow_up_is_rewritten_and_its_kind_is_read(self):
        record = {'items': [{'role': 'user', 'content': '호텔 로비에는 어떤 제품이 좋아?'}, {'role': 'assistant', 'content': '추천: QM55C'}], 'state': {}}
        result, provider, state = answer({'message': '그럼 솔루션은?', 'stage': 'intake', 'session': 'cs_' + 'a' * 24}, {'request': '호텔 로비에 맞는 솔루션을 추천해줘', 'customer': '', 'title': '', 'reply': ''},
                                         decision=FakeDecision({'action': ('recommend', .9)}), record=record)
        self.assertEqual((result['recommend_query'], result['recommend_kind']), ('호텔 로비에 맞는 솔루션을 추천해줘', 'solution'))
        self.assertEqual(result['reply'], wide.SILENT['recommend'])
        self.assertIn('[request]', provider.calls[0]['user'])
        self.assertEqual(state['last_action']['action'], 'recommend')

    def test_a_rewrite_with_a_figure_nobody_said_is_dropped(self):
        record = {'items': [{'role': 'user', 'content': '객실 200실 호텔이야'}], 'state': {}}
        body = {'message': '비슷한 사례 보여줘', 'stage': 'ready', 'context': READY, 'session': 'cs_' + 'a' * 24}
        for said, kept in (('객실 300실 호텔 사례', ''), ('객실 200실 호텔 사례', '객실 200실 호텔 사례')):
            result, _, _ = answer(body, {'action': 'sample_search', 'request': said, 'customer': '', 'title': '', 'reply': 'x'}, record=record)
            self.assertEqual(result['last_action']['work_query'], kept)

    def test_the_users_own_words_are_the_requirement(self):
        record = {'items': [{'role': 'user', 'content': '호텔이야'}], 'state': {}}
        result, _, _ = answer({'message': '매장은 80곳이야', 'stage': 'ready', 'context': READY, 'session': 'cs_' + 'a' * 24},
                              {'action': 'revise', 'request': '호텔 매장은 80곳', 'customer': 'B 호텔', 'title': '', 'reply': '반영할게요.'}, record=record)
        self.assertEqual((result['action'], result['last_action']['work_query'], result['reply'], result['customer']), ('revise', '', '반영할게요.', 'B 호텔'))

    def test_making_it_again_is_confirmed_first(self):
        asked, provider, _ = answer({'message': '제안서 만들어줘', 'stage': 'done', 'context': {**READY, 'reuses_requirements': True}})
        self.assertEqual((asked['action'], provider.calls), ('confirm_compose', []))
        went, _, _ = answer({'intent': 'confirm_compose', 'stage': 'done', 'context': READY})
        self.assertEqual((went['action'], went['last_action']['action']), ('recompose', 'recompose'))
        choices = [{'id': 'detail', 'title': '상세 제안'}]
        picked, _, _ = answer({'message': '상세 제안으로 해줘', 'stage': 'done', 'context': {**READY, 'layout_choices': choices}},
                              {'action': 'recompose', 'layout': '1', 'customer': '', 'title': '', 'reply': '바꿔 볼게요.'})
        self.assertEqual((picked['action'], picked['last_action']['layout_id'], picked['reply']), ('recompose', 'detail', '바꿔 볼게요.'))
        unsaid, _, _ = answer({'message': '다시 만들어줘', 'stage': 'done', 'context': {**READY, 'layout_choices': choices}}, {'action': 'recompose', 'layout': 'none', 'customer': '', 'title': '', 'reply': 'x'})
        self.assertEqual(unsaid['action'], 'confirm_compose')

    def test_a_retry_repeats_the_last_action(self):
        last = {'action': 'market_research', 'message': '호텔 시장 동향', 'work_query': ''}
        result, _, state = answer({'message': '다시 해봐', 'stage': 'intake', 'session': 'cs_' + 'a' * 24}, decision=FakeDecision({'action': ('retry', .9)}), record={'items': [], 'state': {'last_action': last}})
        self.assertEqual((result['action'], result['replay'], result['last_action'], state['last_action']), ('market_research', {'message': '호텔 시장 동향'}, last, last))

    def test_dss_words_without_a_name_ask_for_solutions_in_general(self):
        for text, want in (('솔루션을 더 넣어줘', True), ('MagicINFO 솔루션은 빼줘', False), ('사이니지 추가해줘', False)):
            result, _, _ = answer({'message': text, 'stage': 'ready', 'context': READY}, decision=FakeDecision({'action': ('dss_edit', .9)}))
            self.assertEqual(result['add_solutions'], want, text)

    def test_others_and_files_have_no_last_action(self):
        result, _, _ = answer({'message': '오늘 날씨 어때', 'stage': 'intake'}, decision=FakeDecision({'action': ('others', .9)}))
        self.assertEqual((result['action'], 'last_action' in result), ('others', False))
        file = {'name': 'rfp.pdf', 'type': 'pdf', 'units': 3, 'slides': False, 'head': '제안요청서'}
        result, _, _ = answer({'message': '이걸로 만들어줘', 'files': [file]}, decision=FakeDecision({'file_kind': ('requirements', .9)}))
        self.assertEqual((result['action'], 'last_action' in result), ('confirm_file', False))


class Endpoint(unittest.TestCase):
    def setUp(self):
        self.app = FastAPI()
        self.app.include_router(chat.router)
        self.app.include_router(wide.router)
        self.app.state.auth = SimpleNamespace(config=SimpleNamespace(enabled=False))
        self.app.state.chat_sessions = chat_sessions.ChatSessionStore(os.path.join(tempfile.mkdtemp(), 's.sqlite'))
        self.web = TestClient(self.app)

    def test_stream_session_and_pending_only_updates(self):
        sid = self.web.post('/api/proposal-chat/sessions', json={'state': {'last_action': {'action': 'recommend', 'message': 'x'}}}).json()['id']
        with patch.object(chat, 'require_provider', return_value=FakeProvider({'action': 'improve', 'request': '', 'customer': '', 'title': '', 'reply': '3쪽을 고칠게요.'})), \
             patch('app.api.llm.decision.get_decision', return_value=None), patch.object(chat, 'get_settings', return_value=SETTINGS):
            text = self.web.post('/api/proposal-chat/v2/turn', json={'message': '3쪽을 간결하게', 'stage': 'done', 'session': sid, 'stream': True,
                                                                    'context': {**READY, 'improvement_targets': [{'id': 'm', 'title': '제안서'}]}}).text
        self.assertIn('"type": "action", "action": "improve"', text)
        self.assertIn('3쪽을 고칠게요.', text)
        state = self.web.get(f'/api/proposal-chat/sessions/{sid}').json()['state']
        self.assertEqual(state['last_action']['action'], 'improve')
        self.web.post(f'/api/proposal-chat/sessions/{sid}/items', json={'items': [], 'pending': {'kind': 'deck_use'}})
        self.assertEqual(self.web.get(f'/api/proposal-chat/sessions/{sid}').json()['state'], {**state, 'pending': {'kind': 'deck_use'}})
        self.web.post(f'/api/proposal-chat/sessions/{sid}/items', json={'pending': None})
        self.assertEqual(self.web.get(f'/api/proposal-chat/sessions/{sid}').json()['state'], state)
        self.assertEqual(self.web.get('/api/proposal-chat/logic').json()['routing_version'], 2)


class SampleSearch(unittest.TestCase):
    def test_same_industry_not_shown_before(self):
        query = wide.parse_sample_search({'request': '호텔 로비 사례 보여줘', 'industry': 'HT', 'shown': [], 'requirements': ''})
        pool = wide.sample_pool(query)
        self.assertTrue(pool and all(s['ind'] == 'HT' for s in pool))
        shown = wide.parse_sample_search({'request': '다른 것도', 'industry': 'HT', 'shown': [s['id'] for s in pool]})
        self.assertEqual(wide.sample_pool(shown), [])
        self.assertEqual(wide.sample_search(shown, SETTINGS)['data']['picks'], [])

    def test_ranked_by_the_catalog_task(self):
        query = wide.parse_sample_search({'request': '매장 메뉴보드 사례', 'requirements': '전국 매장'})
        with patch('app.api.llm.decision.get_decision', return_value=None), patch.object(wide, 'require_provider', return_value=None), \
             patch('app.api.poc.adapters.catalog_rank.rank', side_effect=lambda kind, q, f, c, n, **k: ([{'id': x['id'], 'reason': '맞음'} for x in c[:n]], 'm')) as rank:
            out = wide.sample_search(query, SETTINGS)
        self.assertEqual((len(out['data']['picks']), rank.call_args.args[0]), (4, 'scenarios'))


TARGET = {'id': 'deck', 'title': 'A 커피 제안서', 'kind': 'deck', 'parts': [
    {'id': 'p0', 'name': '표지', 'deck': True, 'layouts': [{'id': 'x0', 'page': 1, 'name': '표지', 'locked': False, 'text': ''}]},
    {'id': 'p1', 'name': '제안 개요', 'toc': 'overview', 'layouts': [{'id': 'x1', 'page': 2, 'name': '개요', 'locked': True}, {'id': 'x2', 'page': 3, 'name': '고객 이해', 'text': '300개 매장'}],
     'layout_choices': [{'id': 'L_A', 'name': '카드 셋'}, {'id': 'L_B', 'name': '큰 사진'}]},
    {'id': 'p2', 'name': '유관 사례', 'toc': 'case', 'layouts': [{'id': 'x3', 'page': 4, 'name': '사례', 'text': ''}]}]}
SAMPLE = lambda n: {'id': f's{n}', 'title': f'샘플 {n}호', 'kind': 'sample', 'order': n, 'parts': TARGET['parts']}  # noqa: E731


class Improvement(unittest.TestCase):
    def plan(self, feedback, *answers, targets=(TARGET,)):
        provider = FakeProvider(*answers)
        with patch.object(wide, 'require_provider', return_value=provider):
            body = {'feedback': feedback, 'targets': list(targets), 'part_choices': [{'id': 'why', 'name': 'Why Samsung'}, {'id': 'case', 'name': '유관 사례'}]}
            return wide.improvement_plan(wide.parse_improvement(body), SETTINGS)['data'], provider

    def row(self, **over):
        return {'part': 'P2', 'page': 0, 'operation': 'rewrite', 'to': '', 'direction': '간결하게', **over}

    def test_a_page_a_part_and_a_layout(self):
        data, provider = self.plan('3쪽을 큰 사진으로, 사례는 빼줘', {'question': '', 'changes': [self.row(page=3, operation='replace'), self.row(part='P3', operation='remove')]}, {'n': '2'})
        self.assertEqual(data['target'], 'deck')
        self.assertEqual(data['changes'], [{'operation': 'replace', 'part': 'p1', 'direction': '간결하게', 'layout': 'x2', 'replacement': 'L_B'}, {'operation': 'remove', 'part': 'p2', 'direction': '간결하게'}])
        self.assertIn('2쪽 개요 [고칠 수 없음]', provider.calls[0]['user'])

    def test_a_locked_or_missing_page_is_asked_again(self):
        data, provider = self.plan('2쪽 고쳐줘', {'question': '', 'changes': [self.row(page=2)]}, {'question': '', 'changes': [self.row(page=3)]})
        self.assertEqual((data['changes'][0]['layout'], len(provider.calls)), ('x2', 2))
        self.assertIn('2쪽은 고칠 수 없는 장', provider.calls[1]['user'])

    def test_unclear_feedback_asks_back(self):
        data, _ = self.plan('좀 별로야', {'question': '어느 쪽이 아쉬운가요?', 'changes': []})
        self.assertEqual(data, {'clarification': '어느 쪽이 아쉬운가요?'})

    def test_which_sample(self):
        targets = [SAMPLE(1), SAMPLE(2)]
        self.assertIn('clarification', self.plan('간결하게', targets=targets)[0])
        data, _ = self.plan('두 번째 샘플을 간결하게', {'question': '', 'changes': [self.row()]}, targets=targets)
        self.assertEqual(data['target'], 's2')
        self.assertEqual(wide.pick_target([SAMPLE(1), TARGET], '3쪽을 간결하게')['id'], 'deck')

    def test_the_whole_deck_is_not_removed(self):
        rows = [self.row(part='P2', operation='remove'), self.row(part='P3', operation='remove')]
        self.assertEqual(wide.improvement_read({'changes': rows}, wide.parse_improvement({'feedback': 'x', 'targets': [TARGET]})['targets'][0], {}, [])[1], '모든 파트를 뺄 수는 없습니다.')


if __name__ == '__main__':
    unittest.main()
