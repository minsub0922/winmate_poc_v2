"""채팅 로직(app/api/chat_logic.py) — 관리자 「채팅 로직 관리」가 정한 값대로 대화가 동작한다.

The defaults are the built-in constants; what the admin saves is validated field by field, stored as the difference, and read by
the very next request (no restart). A value that breaks its rule is never saved; a broken file means the defaults.
"""
import json
from types import SimpleNamespace
import unittest

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.tests.test_proposal_chat import ASKED_RFP, BRIEF, PPTX, RFP, FakeDecision, FakeProvider, run_turn   # also points WINMATE_CHAT_LOGIC at a temp file
from app.api import chat_logic as cl
from app.api.llm import decision as dm
from app.api import proposal_chat as chat

REPLY = {'customer': '', 'title': '', 'reply': '그렇게 할게요.'}


def edited(**paths):
    """The defaults with some paths set (``a__b`` = ``a.b``)."""
    doc = cl.defaults()
    for path, value in paths.items():
        cl._set(doc, path.replace('__', '.'), value)
    return doc


class Store(unittest.TestCase):
    def setUp(self):
        cl.store_path().unlink(missing_ok=True)
        cl._CACHE['key'] = None

    tearDown = setUp

    def test_defaults_are_the_built_in_constants_and_pass_their_own_rules(self):
        doc = cl.defaults()
        self.assertEqual(cl.check(doc), doc)
        self.assertEqual((doc['intents']['others']['text'], doc['intents']['ask_deck_use']['text']), (chat.OTHERS_REPLY, chat.DECK_USE_REPLY))
        self.assertEqual(doc['intents']['recommend']['when'], chat.ACTIONS['recommend'])
        self.assertEqual(doc['tasks']['recommend']['levels'], chat.RECOMMEND_LEVELS)
        self.assertEqual((cl.current().meta['changed'], cl.current().meta['rev']), ([], 0))
        paths = [f['path'] for f in cl.fields()]
        self.assertEqual(len(paths), len(set(paths)))
        def of(step):   # a step's values: both branches' and — when it has two — each branch's own (and the switch of its Decision branch)
            branches = step.get('branches') or {}
            return [*step['fields'], *(p for b in branches.values() for p in [*b['fields'], *([b['switch']] if b.get('switch') else [])])]
        for entry in cl.outline():   # every value the page shows is a known field; every field is reachable from some entry
            for path in [*entry['fields'], *(p for step in entry['flow'] for p in of(step))]:
                self.assertIn(path, paths, entry['key'])
        shown = {p for e in cl.outline() for p in [*e['fields'], *(e.get('toggle') and [e['toggle']] or []), *(p for st in e['flow'] for p in of(st))]}
        self.assertEqual(set(paths) - shown - {'custom'}, set())
        # every routing kind has its switch; every step with two branches says so (and only those are marked Decision · LLM)
        routing = [e for e in cl.outline() if e['group'] == '라우팅']
        self.assertEqual([e['toggle'] for e in routing], list(cl.SWITCHES))
        for entry in routing:
            for step in entry['flow']:
                self.assertEqual(step['by'] == 'decision', 'branches' in step, (entry['key'], step['name']))
                if 'branches' in step:
                    self.assertTrue(step['branches']['decision']['switch'].startswith('branch.') and step.get('preview'), (entry['key'], step['name']))
        self.assertEqual({st['branches']['decision']['switch'] for e in routing for st in e['flow'] if 'branches' in st}, {'branch.' + b for b in cl.BRANCHES})
        self.assertEqual([(st['name'], st['by']) for st in cl.custom_flow()], [('판단', 'decision'), ('답', 'fixed')])

    def test_only_what_differs_is_saved_and_the_next_read_has_it(self):
        logic = cl.save(edited(intents__others__text='지금은 도와드릴 수 없어요.', floors__route=0.7), by='tester', rev=0)
        self.assertEqual(json.loads(cl.store_path().read_text(encoding='utf-8'))['set'], {'intents.others.text': '지금은 도와드릴 수 없어요.', 'floors.route': 0.7})
        self.assertEqual((logic['intents']['others']['text'], logic.meta['rev'], logic.meta['by'], logic.meta['changed']), ('지금은 도와드릴 수 없어요.', 1, 'tester', ['floors.route', 'intents.others.text']))
        self.assertEqual(cl.current()['floors']['route'], 0.7)
        self.assertNotEqual(logic.stamp, cl.Logic(cl.defaults()).stamp or 'x')
        with self.assertRaises(cl.Conflict):   # another window saved first
            cl.save(cl.defaults(), by='tester', rev=0)
        self.assertEqual(cl.reset(by='tester', rev=1).meta['changed'], [])
        self.assertEqual(cl.current()['intents']['others']['text'], chat.OTHERS_REPLY)

    def test_a_value_that_breaks_its_rule_is_not_saved(self):
        bad = [
            edited(files__confirm='파일이 맞나요?'),                                    # the {name} · {kind} places are gone
            edited(intents__others__text=''), edited(intents__others__text='가' * 161),
            edited(floors__route=1.4), edited(floors__route='0.5'), edited(intents__recommend__on='yes'),
            edited(tasks__recommend__fit=1.0),                                          # below "가까운 것까지"
            edited(tasks__recommend__levels=['a', 'b']), edited(tasks__recommend__count=2.5),
            edited(start__greetings=[]), edited(start__examples=[{'kind': 'brief', 'text': 'a'}, {'kind': 'brief', 'text': 'b'}]),
            edited(start__examples=[{'kind': 'brief', 'text': '@QM55C 로 바꿔 주세요'}]),   # a tag is written @{product:id}
            edited(tasks__sample_patch__rule='규칙'),                                   # {excluded} · {full}
            edited(files__proposal__name='요구서'),
            edited(custom=[{'key': 'usage', 'label': '사용법', 'when': '사용법을 물었다', 'mode': 'fixed', 'text': '안내'}]),   # the key
            edited(custom=[{'key': 'c_ab12', 'label': '사용법', 'when': '', 'mode': 'fixed', 'text': '안내'}]),
            edited(custom=[{'key': 'c_ab12', 'label': '사용법', 'when': 'x', 'mode': 'rule', 'text': '안내'}]),
            {**cl.defaults(), 'extra': 1}, 'nope',
        ]
        for doc in bad:
            with self.subTest(doc=str(doc)[-60:]), self.assertRaises(cl.LogicError) as raised:
                cl.save(doc, by='tester')
            self.assertTrue(raised.exception.problems[0]['message'])
        self.assertFalse(cl.store_path().exists())

    def test_a_broken_file_or_a_stale_value_falls_back_to_the_default(self):
        cl.store_path().parent.mkdir(parents=True, exist_ok=True)
        cl.store_path().write_text('{not json', encoding='utf-8')
        self.assertEqual(cl.current()['intents']['others']['text'], chat.OTHERS_REPLY)
        cl.store_path().write_text(json.dumps({'v': 1, 'rev': 3, 'set': {'floors.route': 9, 'gone.path': 'x', 'intents.others.text': '다른 답'}}), encoding='utf-8')
        cl._CACHE['key'] = None
        logic = cl.current()
        self.assertEqual((logic['floors']['route'], logic['intents']['others']['text']), (chat.ROUTE_CONFIDENCE, '다른 답'))
        self.assertEqual(sorted(d['path'] for d in logic.meta['dropped']), ['floors.route', 'gone.path'])


class Runs(unittest.TestCase):
    """What the admin set is what the chat does."""

    def setUp(self):
        cl.store_path().unlink(missing_ok=True)
        cl._CACHE['key'] = None

    tearDown = setUp

    def test_others_and_fixed_sentences_come_from_the_logic(self):
        cl.save(edited(intents__others__text='지금은 도와드릴 수 없어요.', intents__ask_deck_use__text='이 제안서를 어떻게 쓸까요?',
                       files__confirm='「{name}」 은 {kind} 같아요. {kind} 맞죠?', files__proposal__name='기존 제안서'))
        out = run_turn({'message': '안녕', 'stage': 'intake'}, FakeProvider(), FakeDecision({'action': ('others', .9)}))
        self.assertEqual((out['action'], out['reply'], out['logic']), ('others', '지금은 도와드릴 수 없어요.', cl.current().stamp))
        out = run_turn({'event': 'deck_loaded'}, FakeProvider(), FakeDecision({'action': ('ask_deck_use', .9)}))
        self.assertEqual(out['reply'], '이 제안서를 어떻게 쓸까요?')
        out = run_turn({'message': '', 'files': [PPTX]}, FakeProvider(), FakeDecision({'file_kind': ('proposal', .9)}))
        self.assertEqual(out['reply'], '「기존 제안서.pptx」 은 기존 제안서 같아요. 기존 제안서 맞죠?')

    def test_what_decides_a_route_and_what_the_reply_says_come_from_the_logic(self):
        cl.save(edited(intents__brief__when='고객 이야기를 했다', intents__brief__reply='정리해서 보여 주겠다고 말한다', system='너는 도우미다', floors__route=0.8, files__rule='파일만 본다'))
        provider, decision = FakeProvider(dict(REPLY)), FakeDecision({'action': ('brief', .9)})
        out = run_turn(BRIEF, provider, decision)
        self.assertEqual(decision.asked[0]['questions']['action']['criteria']['brief'], '고객 이야기를 했다')
        self.assertEqual((provider.calls[0]['system'], out['branch']['route']), ('너는 도우미다', 'decision'))
        self.assertIn('정리해서 보여 주겠다고 말한다', provider.calls[0]['user'])
        # below the floor the admin set → the LLM reads the same request, with the same texts
        provider = FakeProvider({'action': 'brief', **REPLY})
        out = run_turn(BRIEF, provider, FakeDecision({'action': ('brief', .75)}))
        self.assertEqual(out['branch']['route'], 'llm')
        self.assertIn('- brief: 고객 이야기를 했다', provider.calls[0]['user'])
        decision = FakeDecision({'file_kind': ('requirements', .9)})
        run_turn({'message': '', 'files': [RFP]}, FakeProvider(), decision)
        self.assertEqual(decision.asked[0]['questions']['file_kind']['instructions'], '파일만 본다')

    def test_a_kind_switched_off_is_no_longer_a_route(self):
        cl.save(edited(intents__recommend__on=False, files__requirements__on=False, intents__use_deck__on=False))
        self.assertEqual(chat.Turn(BRIEF).options(), ['brief', 'others'])
        decision = FakeDecision({'file_kind': ('other', .9)})   # 요구서는 받지 않는다 → 보기에 없다 → others
        out = run_turn({'message': '', 'files': [RFP]}, FakeProvider(), decision)
        self.assertEqual((out['action'], out['file_kind'], list(decision.asked[0]['questions']['file_kind']['criteria'])), ('others', 'other', ['proposal', 'other']))
        # one way left to use a loaded 제안서: nothing to ask, nothing for a model to choose
        provider, decision = FakeProvider(dict(REPLY)), FakeDecision({'action': ('use_deck', .9)})
        out = run_turn({'event': 'deck_loaded'}, provider, decision)
        self.assertEqual((out['action'], out['branch']['route'], decision.asked), ('use_content', 'rule', []))
        self.assertEqual(chat.Turn({'message': '내용만', 'pending': {'kind': 'deck_use'}}).options(), ['use_content', 'others'])
        cl.save(edited(intents__use_deck__on=False, intents__use_content__on=False))   # no way to use a 제안서 → it is not taken
        out = run_turn({'message': '', 'files': [PPTX]}, FakeProvider(), FakeDecision({'file_kind': ('other', .9)}))
        self.assertEqual(out['action'], 'others')
        self.assertEqual([e['kind'] for e in cl.client_view()['examples']], ['brief', 'rfp'])

    def test_every_kind_can_be_switched_off(self):
        turns = {'intake': BRIEF, 'ready': {'message': '매장은 80곳이야', 'stage': 'ready'}, 'file': {'message': '', 'files': [RFP]},
                 'answer': {'message': '네', 'pending': ASKED_RFP}, 'loaded': {'event': 'deck_loaded'}, 'use': {'message': '내용만', 'pending': {'kind': 'deck_use'}}}
        options = lambda: {k: chat.Turn(v).options() for k, v in turns.items()}   # noqa: E731
        self.assertEqual(options(), {'intake': ['brief', 'recommend', 'others'], 'ready': ['revise', 'recommend', 'others'], 'file': ['confirm_file', 'others'],
                                     'answer': ['file_yes', 'file_fix', 'others'], 'loaded': ['use_deck', 'use_content', 'ask_deck_use'], 'use': ['use_deck', 'use_content', 'others']})
        cl.save(edited(intents__brief__on=False, intents__revise__on=False, intents__ask_deck_use__on=False))
        self.assertEqual((options()['intake'], options()['ready'], options()['loaded']), (['recommend', 'others'], ['recommend', 'others'], ['use_deck', 'use_content']))
        self.assertEqual(cl.client_view()['examples'][0]['kind'], 'rfp')   # the 요구사항 example goes with brief
        # asking how to use the 제안서 is off: the turn's own words decide between the two ways (nothing is asked)
        decision = FakeDecision({'action': ('use_deck', .9)})
        out = run_turn({'event': 'deck_loaded'}, FakeProvider(dict(REPLY)), decision)
        self.assertEqual((out['action'], list(decision.asked[0]['questions']['action']['criteria'])), ('use_deck', ['use_deck', 'use_content']))
        # others off: nothing is turned away — the model chooses among what is on (the LLM is not told about others either)
        cl.save(edited(intents__others__on=False))
        self.assertEqual(options(), {'intake': ['brief', 'recommend'], 'ready': ['revise', 'recommend'], 'file': ['confirm_file'], 'answer': ['file_yes', 'file_fix'],
                                     'loaded': ['use_deck', 'use_content', 'ask_deck_use'], 'use': ['use_deck', 'use_content']})
        provider = FakeProvider({'action': 'brief', **REPLY})
        out = run_turn({'message': '오늘 날씨 어때', 'stage': 'intake'}, provider, FakeDecision({'action': ('brief', .3)}))
        self.assertEqual((out['action'], provider.calls[0]['schema']['properties']['action']['enum']), ('brief', ['brief', 'recommend']))
        self.assertNotIn('others', provider.calls[0]['user'].split('<<<DATA')[0])
        decision = FakeDecision({'file_kind': ('proposal', .9)})   # a file is taken for the nearest kind (no 'other')
        out = run_turn({'message': '', 'files': [PPTX]}, FakeProvider(), decision)
        self.assertEqual((out['action'], list(decision.asked[0]['questions']['file_kind']['criteria'])), ('confirm_file', ['proposal', 'requirements']))
        # one kind left → nothing for a model to choose; nothing left → the turn cannot be taken (the others sentence)
        cl.save(edited(intents__others__on=False, intents__recommend__on=False, files__proposal__on=False))
        provider, decision = FakeProvider(dict(REPLY)), FakeDecision({'action': ('brief', .9)})
        out = run_turn({'message': '오늘 날씨 어때', 'stage': 'intake'}, provider, decision)
        self.assertEqual((out['action'], out['branch']['route'], decision.asked), ('brief', 'rule', []))
        out = run_turn({'message': '', 'files': [PPTX]}, FakeProvider(), decision)
        self.assertEqual((out['action'], out['file_kind'], out['branch']['route'], decision.asked), ('confirm_file', 'requirements', 'rule', []))
        cl.save(edited(intents__others__on=False, intents__recommend__on=False, intents__brief__on=False, files__on=False))
        self.assertEqual((options()['intake'], options()['file'], cl.client_view()['attach'], cl.client_view()['file_names']), (['others'], ['others'], False, {}))
        out = run_turn({'message': '제안서 만들어 줘', 'stage': 'intake'}, FakeProvider(), FakeDecision({'action': ('brief', .9)}))
        self.assertEqual((out['action'], out['reply'], out['branch']), ('others', chat.OTHERS_REPLY, {'route': 'rule', 'reply': 'fixed'}))
        out = run_turn({'message': '', 'files': [RFP]}, FakeProvider(), FakeDecision({'file_kind': ('requirements', .9)}))
        self.assertEqual((out['action'], out['file_kind'], out['branch']['route']), ('others', 'other', 'rule'))

    def test_a_switch_is_saved_on_its_own(self):
        cl.save(edited(intents__others__text='지금은 도와드릴 수 없어요.', custom=[{'key': 'c_guide', 'label': '사용법', 'when': '사용법을 물었다', 'mode': 'fixed', 'text': '이렇게 써요.'}]), by='a', rev=0)
        logic = cl.switch('intents.recommend.on', False, by='b', rev=1)
        self.assertEqual((logic.on('recommend'), logic['intents']['others']['text'], logic.meta['rev'], logic.meta['by']), (False, '지금은 도와드릴 수 없어요.', 2, 'b'))
        self.assertEqual(chat.Turn(BRIEF).options(), ['brief', 'c_guide', 'others'])   # the very next turn
        logic = cl.switch('custom.c_guide.on', False, rev=2)
        self.assertEqual((logic.custom_keys(), cl.switch('files.on', False, rev=3).file_names()), ([], {}))
        self.assertEqual(cl.switch('intents.recommend.on', True, rev=4).meta['changed'], ['custom', 'files.on', 'intents.others.text'])
        with self.assertRaises(cl.Conflict):   # another window saved first
            cl.switch('files.on', True, rev=4)
        for path, on in (('intents.others.text', True), ('custom.c_none1.on', True), ('custom.c_guide.mode', True), ('files.on', 'yes'), (None, True)):
            with self.assertRaises(cl.LogicError, msg=str(path)):
                cl.switch(path, on, rev=5)
        # every on/off value is a switch: a step's Decision branch, 요구서 받기, the others button, a kind's own button
        for path, rev in (('branch.route', 5), ('files.requirements.on', 6), ('intents.others.button', 7)):
            cl.switch(path, False, rev=rev)
        logic = cl.switch('custom.c_guide.button', True, rev=8)
        self.assertEqual((logic.decides('route'), logic['files']['requirements']['on'], logic['intents']['others']['button'], logic['custom'][0]['button'], logic.meta['rev']),
                         (False, False, False, True, 9))

    def test_a_step_takes_only_its_llm_branch_when_its_decision_branch_is_off(self):
        from app.tests.test_proposal_chat import ASK, DECK, PLAN, PARTS, SLIDES, Recommend, DeckKnowledge, DeckPlan, SamplePlan
        cl.save(edited(branch__route=False, branch__recommend=False, branch__knowledge=False, branch__deck_plan=False, branch__sample_plan=False))
        provider, decision = FakeProvider({'action': 'brief', **REPLY}), FakeDecision({'action': ('recommend', .99)})
        out = run_turn(BRIEF, provider, decision)
        self.assertEqual((out['action'], out['branch']['route'], decision.asked), ('brief', 'llm', []))
        decision = FakeDecision({'c0': 2.9, 'c1': 2.9, 'c2': 2.9})
        out = Recommend().run_recommend(ASK, FakeProvider({'picks': [{'ref': 'product:qm55c', 'why': '로비 안내 화면'}], 'reply': '골랐어요.'}), decision)
        self.assertEqual((out['branch'], decision.asked), ('llm', []))
        decision = FakeDecision({'s1': ('other', .9), 's2': ('customer', .9), 's3': ('offering', .9)})
        out = DeckKnowledge().run_knowledge(DECK, FakeProvider({'slides': [{'n': n, 'kind': 'other', 'facts': [], 'items': []} for n in (1, 2, 3)]}), decision)
        self.assertEqual((out['branch'], decision.asked), ('llm', []))
        decision = FakeDecision({'s1': ('skip', .9), 's2': ('overview', .9), 's3': ('space', .9)})
        out = DeckPlan().run_plan({'parts': PARTS, 'slides': SLIDES}, FakeProvider({'slides': [{'n': 1, 'part': 'skip'}, {'n': 2, 'part': 'overview'}, {'n': 3, 'part': 'space'}]}), decision)
        self.assertEqual((out['branch'], decision.asked), ('llm', []))
        decision = FakeDecision(lambda qid, q: 0.9)
        out = SamplePlan().run_plan(FakeProvider({'update': []}), decision)
        self.assertEqual((out['branch'], decision.asked), ('llm', []))
        cl.save(edited(branch__recommend=False))   # the others still take their Decision branch
        out = run_turn(BRIEF, FakeProvider(dict(REPLY)), FakeDecision({'action': ('brief', .9)}))
        self.assertEqual(out['branch']['route'], 'decision')

    def test_a_kind_the_admin_added_is_answered_directly(self):
        custom = [{'key': 'c_guide', 'label': '사용법', 'when': '이 화면을 어떻게 쓰는지 물었다', 'mode': 'fixed', 'text': '왼쪽 위 「새 제안서 시작」에서 시작해요.', 'button': False},
                  {'key': 'c_price', 'label': '가격', 'when': '제품의 가격을 물었다', 'mode': 'llm', 'text': '가격은 담당 영업에게 확인해 달라고 말한다', 'button': True},
                  {'key': 'c_off1', 'label': '꺼 둔 것', 'on': False, 'when': 'x', 'mode': 'fixed', 'text': 'y'}]
        cl.save(edited(custom=custom))
        self.assertEqual(chat.Turn(BRIEF).options(), ['brief', 'recommend', 'c_guide', 'c_price', 'others'])
        self.assertEqual(chat.Turn({'message': '네', 'pending': ASKED_RFP}).options(), ['file_yes', 'file_fix', 'others'])   # not while a question is open
        provider, decision = FakeProvider(), FakeDecision({'action': ('c_guide', .9)})
        out = run_turn({'message': '어떻게 써요?', 'stage': 'intake'}, provider, decision)
        self.assertEqual((out['action'], out['intent'], out['button'], out['reply'], provider.calls), ('answer', 'c_guide', False, '왼쪽 위 「새 제안서 시작」에서 시작해요.', []))
        self.assertEqual((decision.asked[0]['questions']['action']['criteria']['c_guide'], out['branch']), ('이 화면을 어떻게 쓰는지 물었다', {'route': 'decision', 'reply': 'fixed'}))
        provider = FakeProvider({'customer': 'A 커피', 'title': '제목', 'reply': '가격은 담당 영업에게 확인해 주세요.'})
        out = run_turn({'message': 'QM55C 얼마예요?', 'stage': 'ready'}, provider, FakeDecision({'action': ('c_price', .9)}))
        self.assertEqual((out['action'], out['intent'], out['button'], out['reply'], out['customer'], out['pending']), ('answer', 'c_price', True, '가격은 담당 영업에게 확인해 주세요.', '', None))
        self.assertIn('가격은 담당 영업에게 확인해 달라고 말한다', provider.calls[0]['user'])
        # the LLM branch chooses among the same kinds; a streamed turn announces it as an answer
        provider = FakeProvider({'action': 'c_guide', 'customer': '', 'title': '', 'reply': ''})
        dm.set_decision_override(None, tasks=None)
        try:
            events = list(chat.stream_turn(chat.Turn({'message': '어떻게 써요?', 'stage': 'intake'}), SimpleNamespace(), provider))
        finally:
            dm.set_decision_override(clear=True)
        self.assertEqual(provider.calls[0]['schema']['properties']['action']['enum'], ['brief', 'recommend', 'c_guide', 'c_price', 'others'])
        self.assertEqual([(e['type'], e.get('action')) for e in events], [('action', 'answer'), ('result', 'answer')])
        self.assertEqual(cl.client_view()['custom'], [{'key': 'c_guide', 'button': False}, {'key': 'c_price', 'button': True}])

    def test_the_tasks_behind_the_kinds_use_the_logic(self):
        levels = ['전혀 아님', '조금', '맞음', '딱 맞음']
        cl.save(edited(tasks__recommend__score='얼마나 맞는가', tasks__recommend__levels=levels, tasks__recommend__fit=2.5, tasks__recommend__near=2.5,
                       tasks__knowledge__kind_rule='이 장은 무엇인가', tasks__knowledge__kinds__customer='고객 이야기', tasks__deck_plan__rule='장을 나눈다'))
        self.assertEqual([chat.recommend_cut(b) for b in (1.4, 2.4, 2.6, 3.0)], [float('inf'), None, 2.5, 2.5])
        from app.tests.test_proposal_chat import ASK, DECK, Recommend, DeckKnowledge
        decision = FakeDecision({'c0': 2.9, 'c1': 2.4, 'c2': 0.2})
        out = Recommend().run_recommend(ASK, FakeProvider({'w1': '로비 안내 화면', 'reply': '골랐어요.'}), decision)
        self.assertEqual(([p['ref'] for p in out['data']['picks']], decision.asked[0]['questions']['c0']['criteria'], decision.asked[0]['questions']['c0']['instructions']['task']),
                         (['product:qm55c'], levels, '얼마나 맞는가'))
        decision = FakeDecision({'s1': ('other', .9), 's2': ('customer', .9), 's3': ('offering', .9)})
        answer = {'slides': [{'n': n, 'kind': 'other', 'facts': [], 'items': []} for n in (1, 2, 3)]}
        DeckKnowledge().run_knowledge(DECK, FakeProvider(answer), decision)
        self.assertEqual((decision.asked[0]['questions']['s1']['instructions']['task'], decision.asked[0]['questions']['s1']['criteria']['customer']), ('이 장은 무엇인가', '고객 이야기'))

    def test_the_web_gets_its_view_and_learns_when_it_changed(self):
        app = FastAPI()
        app.include_router(chat.router)
        client = TestClient(app)
        before = client.get('/api/proposal-chat/logic').json()
        self.assertEqual(before['examples'][0]['segs'][1], {'ref': 'product:qm55c'})
        self.assertEqual((before['others'], before['yes'], [d['kind'] for d in before['deck_uses']], before['recommend']),
                         ({'button': True, 'button_label': '기능 요청하기', 'request_prefix': '[기능 요청]'}, '예', ['use_deck', 'use_content'], {'on': True, 'count': 5}))
        cl.save(edited(intents__others__button=False, start__greetings=['어서 오세요.'], intents__use_content__ask='내용만 참고해 주세요.', tasks__recommend__count=3, files__yes='네'))
        after = client.get('/api/proposal-chat/logic').json()   # the same running server, no restart
        self.assertEqual((after['greetings'], after['others']['button'], after['deck_uses'][1]['text'], after['recommend']['count'], after['yes']), (['어서 오세요.'], False, '내용만 참고해 주세요.', 3, '네'))
        self.assertNotEqual(after['stamp'], before['stamp'])
        out = run_turn({'message': '안녕', 'stage': 'intake'}, FakeProvider(), FakeDecision({'action': ('others', .9)}))
        self.assertEqual(out['logic'], after['stamp'])   # every turn reports the logic it ran on → the web reloads its view
        # an open chat asks with the fingerprint it holds: nothing to send until the admin changes something
        self.assertEqual(client.get('/api/proposal-chat/logic', params={'have': after['stamp']}).json(), {'stamp': after['stamp'], 'same': True})
        self.assertEqual(client.get('/api/proposal-chat/logic', params={'have': before['stamp']}).json()['greetings'], ['어서 오세요.'])
        cl.switch('intents.recommend.on', False, rev=cl.current().meta['rev'])
        self.assertEqual(client.get('/api/proposal-chat/logic', params={'have': after['stamp']}).json()['recommend']['on'], False)
        self.assertEqual(after['attach'], True)


if __name__ == '__main__':
    unittest.main()
