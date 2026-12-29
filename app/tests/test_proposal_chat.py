"""대화형 제안서(app/api/proposal_chat.py) — 턴의 intent(지원하는 것만 · 그 밖은 others) · 대화 세션 · DSS 추천 · 샘플 활용 · 제안서 옮기기 · 지식 추출.

Both branches of every task (decision model · LLM) must give the same output shape through the same validator, a
low-confidence decision answer must hand the turn to the LLM, and a failed model call must never become a made-up answer.
"""
import json
import os
import tempfile
from types import SimpleNamespace
from unittest.mock import patch
import unittest

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api import chat_logic, proposal_chat as chat
from app.api.llm import decision as dm
from app.api.poc.jobs import BadRequest, ModelFailure
from app.api.poc.provider import ProviderError
from app.api.poc.settings import DECISION_TASKS

# 이 검사는 기본 채팅 로직으로 돈다 — 이 PC 의 관리자가 저장해 둔 값(app/data/runtime/chat_logic.json)을 읽지 않는다
os.environ['WINMATE_CHAT_LOGIC'] = os.path.join(tempfile.mkdtemp(prefix='winmate-chat-logic-'), 'chat_logic.json')


class FakeProvider:
    """Records every request; answers from a queue of dicts (or raises a queued exception)."""

    def __init__(self, *answers):
        self.answers = list(answers)
        self.calls = []

    def model_for(self, tier):
        return 'fake-' + (tier or 'default')

    def _next(self):
        value = self.answers.pop(0)
        if isinstance(value, Exception):
            raise value
        return value

    def generate_json(self, **kwargs):
        self.calls.append(kwargs)
        return SimpleNamespace(data=self._next(), model='fake-llm', prompt_tokens=1, output_tokens=1)

    def stream_text(self, **kwargs):
        self.calls.append(kwargs)
        raw = json.dumps(self._next(), ensure_ascii=False)
        for cut in range(1, len(raw) + 1, 7):
            yield raw[:cut]
        yield raw
        kwargs['on_result'](SimpleNamespace(model='fake-llm'))


class FakeDecision:
    model = 'fake-decision'

    def __init__(self, answers=None, error=None):
        self.answers, self.error, self.asked = answers or {}, error, []

    def ask(self, *, stage, state, questions, cancel=None):
        self.asked.append({'stage': stage, 'state': state, 'questions': questions})
        if self.error:
            raise self.error
        out = {}
        for qid, q in questions.items():
            given = self.answers(qid, q) if callable(self.answers) else self.answers.get(qid)
            if q['type'] == 'noul':
                out[qid] = {'type': 'noul', 'noul': given if given is not None else 0.0}
            elif q['type'] == 'score':   # the probability-weighted level
                out[qid] = {'type': 'score', 'score': float(given if given is not None else 0.0), 'confidence': 0.9}
            else:
                key, conf = given if isinstance(given, tuple) else (given or next(iter(q['criteria'])), 0.9)
                out[qid] = {'type': 'choice', 'choice': key, 'confidence': conf, 'probabilities': {key: conf}}
        return SimpleNamespace(answers=out, model=self.model)


def run_turn(body, provider, decision=None):
    dm.set_decision_override(decision, tasks=None if decision is None else list(DECISION_TASKS))
    try:
        with patch.object(chat, 'require_provider', lambda settings, feature: provider):
            return chat.answer_turn(chat.Turn(body), settings=SimpleNamespace())
    finally:
        dm.set_decision_override(clear=True)


BRIEF = {'message': 'A 커피 전국 320개 매장 메뉴판을 디지털 메뉴보드로 바꾸는 제안서를 만들어 줘', 'stage': 'intake'}
PPTX = {'name': '기존 제안서.pptx', 'type': 'pptx', 'units': 24, 'slides': True, 'head': '표지 · 목차 · 제안 개요'}


RFP = {'name': '제안요청서.pdf', 'type': 'pdf', 'units': 8, 'slides': False, 'head': '제안요청서 · 과업 범위 · 요구사항'}
ASKED_PROPOSAL = {'kind': 'file', 'file_kind': 'proposal', 'files': [PPTX]}
ASKED_RFP = {'kind': 'file', 'file_kind': 'requirements', 'files': [RFP]}


class TurnContract(unittest.TestCase):
    def test_tasks_are_registered_as_decision_tasks(self):
        for task in (chat.TASK_ROUTE, chat.TASK_SAMPLE, chat.TASK_DECK, chat.TASK_RECOMMEND, chat.TASK_KNOWLEDGE):
            self.assertIn(task, DECISION_TASKS)

    def test_rejects_malformed_turns(self):
        for body in [[], {}, {'message': ''}, {'message': 'x' * 6001}, {'message': 'a', 'stage': 'nope'}, {'message': 'a', 'offline': True},
                     {'message': 'a', 'history': [{'role': 'system', 'content': 'x'}]}, {'message': 'a', 'history': [{'role': 'user', 'content': 'x'}] * 13},
                     {'message': 'a', 'files': [{'type': 'pdf'}]}, {'message': 'a', 'files': [PPTX] * 5}, {'message': 'a', 'stream': 'yes'}, {'message': 'a', 'x': 1},
                     {'message': 'a', 'session': 'nope'}, {'message': 'a', 'pending': {'kind': 'file', 'file_kind': 'other'}}, {'message': 'a', 'pending': 'x'},
                     {'message': 'a', 'event': 'boom'}]:
            with self.subTest(body=str(body)[:60]), self.assertRaises(BadRequest):
                chat.Turn(body)
        self.assertEqual(chat.Turn({'message': '', 'files': [PPTX]}).files[0]['units'], 24)

    def test_only_the_supported_intents_are_open(self):
        # 내용(요구사항) · DSS 추천 질문 — 그 밖은 others
        self.assertEqual(chat.Turn(BRIEF).options(), ['brief', 'recommend', 'others'])
        for stage in ('ready', 'done'):
            self.assertEqual(chat.Turn({'message': '매장마다 3대씩 놓습니다', 'stage': stage}).options(), ['revise', 'recommend', 'others'])
        # 파일을 첨부하면 그 종류만 가린다(요구서 | 제안서 → 확인받기, 그 밖 → others)
        for stage in ('intake', 'ready', 'done'):
            self.assertEqual(chat.Turn({'message': '이걸로 만들어 줘', 'stage': stage, 'files': [PPTX]}).options(), ['confirm_file', 'others'])
        # 물어 둔 것이 있으면 그 답만 받는다
        self.assertEqual(chat.Turn({'message': '네', 'pending': ASKED_PROPOSAL}).options(), ['file_yes', 'file_fix', 'others'])
        self.assertEqual(chat.Turn({'message': '내용만 참고해 줘', 'pending': {'kind': 'deck_use'}}).options(), ['use_deck', 'use_content', 'others'])
        self.assertEqual(chat.Turn({'event': 'deck_loaded'}).options(), ['use_deck', 'use_content', 'ask_deck_use'])
        self.assertEqual(chat.Turn({'message': '열어 줘', 'stage': 'composing', 'files': [PPTX]}).options(), ['others'])   # the chat is locked while composing
        self.assertEqual(set(a for body in (BRIEF, {'message': 'a', 'stage': 'done'}, {'message': 'a', 'files': [PPTX]}, {'message': 'a', 'pending': ASKED_RFP},
                                             {'message': 'a', 'pending': {'kind': 'deck_use'}}, {'event': 'deck_loaded'}) for a in chat.Turn(body).options()),
                         {'brief', 'revise', 'recommend', 'confirm_file', 'file_yes', 'file_fix', 'use_deck', 'use_content', 'ask_deck_use', 'others'})

    def test_reply_is_always_short(self):
        long = '네, 내용을 확인했어요. ' + '요약과 추천 사례를 정리할게요. ' * 20
        out = run_turn(BRIEF, FakeProvider({'action': 'brief', 'customer': 'A 커피', 'title': 'A 커피 디지털 메뉴보드 전환 제안', 'reply': long}))
        self.assertLessEqual(len(out['reply']), chat.MAX_REPLY)
        self.assertTrue(out['reply'].startswith('네, 내용을 확인했어요.'))
        self.assertEqual(chat.clip_reply('짧은 답.'), '짧은 답.')
        self.assertIn('120자 이하', chat.SYSTEM)


class LlmBranch(unittest.TestCase):
    def test_llm_routes_and_writes_the_reply_in_one_call(self):
        provider = FakeProvider({'action': 'brief', 'customer': 'A 커피', 'title': 'A 커피 메뉴보드 제안', 'reply': '내용을 정리할게요.'})
        out = run_turn(BRIEF, provider)
        self.assertEqual((out['action'], out['customer'], out['reply'], out['file_kind']), ('brief', 'A 커피', '내용을 정리할게요.', 'none'))
        self.assertEqual(out['branch'], {'route': 'llm', 'reply': 'llm'})
        self.assertIsNone(out['pending'])
        call = provider.calls[0]
        self.assertEqual(call['schema']['propertyOrdering'][0], 'action')
        self.assertEqual(call['schema']['propertyOrdering'][-1], 'reply')
        self.assertEqual(call['schema']['properties']['action']['enum'], ['brief', 'recommend', 'others'])
        self.assertEqual(call['model'], 'fake-quick')
        self.assertFalse(call['cache_allowed'])

    def test_a_recommendation_question_is_its_own_intent(self):
        provider = FakeProvider({'action': 'recommend', 'customer': '', 'title': '', 'reply': '맞는 제품과 사례를 찾아볼게요.'})
        out = run_turn({'message': '호텔 로비에는 어떤 제품이 좋아?', 'stage': 'intake'}, provider)
        self.assertEqual((out['action'], out['reply'], out['branch']['reply']), ('recommend', '맞는 제품과 사례를 찾아볼게요.', 'llm'))
        self.assertIn('recommend → ', provider.calls[0]['user'])

    def test_anything_else_is_others_and_its_sentence_is_fixed(self):
        # 인사 · 잡담 · 지원하지 않는 요청 — 모델이 뭐라고 쓰든 정해진 문장으로 답한다(화면이 그 아래 「기능 요청하기」를 놓는다)
        for reply in ('안녕하세요! 무엇을 도와드릴까요?', ''):
            out = run_turn({'message': '안녕', 'stage': 'intake'}, FakeProvider({'action': 'others', 'customer': '', 'title': '', 'reply': reply}))
            self.assertEqual((out['action'], out['reply'], out['customer']), ('others', chat.OTHERS_REPLY, ''))
            self.assertEqual(out['branch'], {'route': 'llm', 'reply': 'fixed'})
        self.assertEqual(chat.OTHERS_REPLY, '현재는 처리할 수 없습니다. 개발자에게 요청하세요.')

    def test_invalid_route_is_asked_again_then_fails_without_a_made_up_answer(self):
        bad = {'action': 'open', 'customer': '', 'title': '', 'reply': '열게요.'}  # not a supported intent
        good = {'action': 'others', 'customer': '', 'title': '', 'reply': ''}
        provider = FakeProvider(bad, good)
        self.assertEqual(run_turn({'message': '만든 제안서 보여 줘', 'stage': 'done'}, provider)['action'], 'others')
        self.assertIn('출력 형식 수정', provider.calls[1]['user'])
        with self.assertRaises(ModelFailure):
            run_turn({'message': '안녕', 'stage': 'intake'}, FakeProvider(bad, bad))
        with self.assertRaises(ModelFailure):   # an answered intent with no reply text is not accepted either
            run_turn(BRIEF, FakeProvider({'action': 'brief', 'customer': '', 'title': '', 'reply': ''}, {'action': 'brief', 'customer': '', 'title': '', 'reply': ' '}))
        with self.assertRaises(ModelFailure):
            run_turn(BRIEF, FakeProvider(ProviderError('network', 'down')))

    def test_an_attached_file_is_only_judged_requirements_or_proposal(self):
        for kind, name in (('requirements', '요구서'), ('proposal', '제안서')):
            provider = FakeProvider({'file_kind': kind})
            out = run_turn({'message': '이 파일로 제안서 만들어 줘', 'stage': 'intake', 'files': [PPTX]}, provider)
            self.assertEqual((out['action'], out['file_kind']), ('confirm_file', kind))
            self.assertEqual(out['reply'], f'첨부하신 「기존 제안서.pptx」 파일은 {name}로 보여요. {name}가 맞나요?')
            self.assertEqual(out['branch']['reply'], 'fixed')
            self.assertEqual(out['pending'], {'kind': 'file', 'file_kind': kind, 'files': chat.Turn({'message': '', 'files': [PPTX]}).files})
            self.assertEqual(list(provider.calls[0]['schema']['properties']), ['file_kind'])   # the model judges the kind only
        out = run_turn({'message': '', 'files': [{'name': '카탈로그.xlsx', 'type': 'xlsx'}]}, FakeProvider({'file_kind': 'other'}))
        self.assertEqual((out['action'], out['file_kind'], out['reply'], out['pending']), ('others', 'other', chat.OTHERS_REPLY, None))
        with self.assertRaises(ModelFailure):
            run_turn({'message': '', 'files': [PPTX]}, FakeProvider({'file_kind': 'deck'}, {'file_kind': ''}))

    def test_the_answer_to_the_file_question_is_read_in_its_context(self):
        reply = {'customer': 'B 호텔', 'title': 'B 호텔 객실 TV 교체 제안', 'reply': '제안서를 읽어 올게요.'}
        provider = FakeProvider({'action': 'file_yes', **reply})
        out = run_turn({'message': '네 맞아요', 'pending': ASKED_PROPOSAL}, provider)
        self.assertEqual((out['action'], out['file_kind'], out['customer'], out['pending']), ('file_yes', 'proposal', 'B 호텔', None))
        state = json.loads(provider.calls[0]['user'].split('<<<DATA\n')[1].split('\nDATA>>>')[0])
        self.assertEqual(state['asked'], '첨부한 파일이 제안서가 맞는지 물었다.')
        self.assertEqual(state['attached_files'][0]['name'], '기존 제안서.pptx')   # the file the question was about
        # 「아니요, 요구서예요」 → the other kind
        out = run_turn({'message': '아니요 이건 요구서예요', 'pending': ASKED_PROPOSAL}, FakeProvider({'action': 'file_fix', **reply}))
        self.assertEqual((out['action'], out['file_kind']), ('file_fix', 'requirements'))
        out = run_turn({'message': '아니 제안서야', 'pending': ASKED_RFP}, FakeProvider({'action': 'file_fix', **reply}))
        self.assertEqual((out['action'], out['file_kind']), ('file_fix', 'proposal'))
        # an unrelated remark does not answer the question — it stays open
        out = run_turn({'message': '오늘 날씨 어때', 'pending': ASKED_PROPOSAL}, FakeProvider({'action': 'others', 'customer': '', 'title': '', 'reply': ''}))
        self.assertEqual((out['action'], out['pending']['kind'], out['pending']['file_kind']), ('others', 'file', 'proposal'))

    def test_after_the_deck_is_read_its_use_is_asked_unless_already_said(self):
        body = {'event': 'deck_loaded', 'history': [{'role': 'user', 'content': '첨부한 제안서를 활용하되 제품을 @호텔 TV 로 바꿔서 만들어 주세요. [첨부] 기존 제안서.pptx'}],
                'context': {'deck': {'name': '기존 제안서.pptx', 'slides': 24}}}
        provider = FakeProvider({'action': 'use_deck', 'customer': '', 'title': '', 'reply': '제안서를 그대로 살려 제품만 바꿀게요.'})
        out = run_turn(body, provider)
        self.assertEqual((out['action'], out['pending'], out['branch']['reply']), ('use_deck', None, 'llm'))
        self.assertEqual(provider.calls[0]['schema']['properties']['action']['enum'], ['use_deck', 'use_content', 'ask_deck_use'])
        self.assertIn('loaded_proposal', provider.calls[0]['user'])
        out = run_turn({'event': 'deck_loaded'}, FakeProvider({'action': 'ask_deck_use', 'customer': '', 'title': '', 'reply': '무엇을 할까요?'}))
        self.assertEqual((out['action'], out['reply'], out['pending']), ('ask_deck_use', chat.DECK_USE_REPLY, {'kind': 'deck_use'}))
        # the answer to that question: two intents, anything else is others (and the question stays open)
        for action in ('use_deck', 'use_content'):
            out = run_turn({'message': '내용만 참고해서 새로 만들어 줘', 'pending': {'kind': 'deck_use'}}, FakeProvider({'action': action, 'customer': '', 'title': '', 'reply': '그렇게 할게요.'}))
            self.assertEqual((out['action'], out['pending']), (action, None))
        out = run_turn({'message': '음...', 'pending': {'kind': 'deck_use'}}, FakeProvider({'action': 'others', 'customer': '', 'title': '', 'reply': ''}))
        self.assertEqual((out['action'], out['pending']), ('others', {'kind': 'deck_use'}))


class DecisionBranch(unittest.TestCase):
    def test_decision_routes_and_the_llm_only_writes_the_reply(self):
        provider = FakeProvider({'customer': 'A 커피', 'title': '', 'reply': '요약을 정리할게요.'})
        decision = FakeDecision({'action': ('brief', 0.93)})
        out = run_turn(BRIEF, provider, decision)
        self.assertEqual((out['action'], out['reply'], out['customer']), ('brief', '요약을 정리할게요.', 'A 커피'))
        self.assertEqual(out['branch'], {'route': 'decision', 'reply': 'llm'})
        self.assertEqual(out['model'], {'route': 'fake-decision', 'reply': 'fake-llm'})
        self.assertEqual(decision.asked[0]['stage'], 'chat.route')
        self.assertEqual(set(decision.asked[0]['questions']['action']['criteria']), {'brief', 'recommend', 'others'})
        self.assertNotIn('action', provider.calls[0]['schema']['properties'])  # the route is fixed — the LLM is not asked for it
        self.assertIn('[정해진 처리] brief', provider.calls[0]['user'])

    def test_a_fixed_answer_needs_no_llm_call(self):
        provider = FakeProvider()
        out = run_turn({'message': '안녕', 'stage': 'intake'}, provider, FakeDecision({'action': ('others', 0.9)}))
        self.assertEqual((out['action'], out['reply'], provider.calls), ('others', chat.OTHERS_REPLY, []))
        self.assertEqual(out['branch'], {'route': 'decision', 'reply': 'fixed'})
        decision = FakeDecision({'file_kind': ('requirements', 0.8)})
        out = run_turn({'message': '', 'files': [RFP]}, provider, decision)
        self.assertEqual((out['action'], out['file_kind'], provider.calls), ('confirm_file', 'requirements', []))
        self.assertEqual(list(decision.asked[0]['questions']), ['file_kind'])   # a file: only its kind is asked
        out = run_turn({'event': 'deck_loaded'}, provider, FakeDecision({'action': ('ask_deck_use', 0.9)}))
        self.assertEqual((out['action'], out['reply'], provider.calls), ('ask_deck_use', chat.DECK_USE_REPLY, []))

    def test_the_answer_to_a_question_is_routed_by_the_decision_model_too(self):
        reply = {'customer': '', 'title': '', 'reply': '요구서 내용으로 정리할게요.'}
        provider = FakeProvider(dict(reply))
        decision = FakeDecision({'action': ('file_fix', 0.9)})
        out = run_turn({'message': '아니 요구서야', 'pending': ASKED_PROPOSAL}, provider, decision)
        self.assertEqual((out['action'], out['file_kind']), ('file_fix', 'requirements'))
        self.assertEqual(set(decision.asked[0]['questions']['action']['criteria']), {'file_yes', 'file_fix', 'others'})
        self.assertIn(chat.REPLY_HINT['requirements'], provider.calls[0]['user'])
        self.assertEqual(decision.asked[0]['state']['asked'], '첨부한 파일이 제안서가 맞는지 물었다.')

    def test_every_intent_judgment_takes_the_decision_branch(self):
        """intent 판단 전부 — 말의 종류 · 파일의 종류 · 확인에 대한 답 · 다 읽은 뒤의 쓰임 · 활용 질문에 대한 답: the decision model is asked
        exactly the turn's options and its answer is the route; the LLM is never asked for it (it only writes the reply)."""
        said = [{'role': 'user', 'content': '첨부한 제안서를 활용하되 제품만 바꿔서 만들어 주세요. [첨부] 기존 제안서.pptx'}]
        price = {'name': '가격표.xlsx', 'type': 'xlsx', 'units': 3, 'slides': False, 'head': '모델명 · 단가'}
        cases = [   # (turn, the decision model's answer, the route)
            (BRIEF, {'action': ('brief', .9)}, ('brief', 'none')),
            ({'message': '매장마다 3대씩 놓습니다', 'stage': 'ready'}, {'action': ('revise', .9)}, ('revise', 'none')),
            ({'message': '호텔 로비에는 어떤 제품이 좋아?', 'stage': 'done'}, {'action': ('recommend', .9)}, ('recommend', 'none')),
            ({'message': '오늘 날씨 어때', 'stage': 'ready'}, {'action': ('others', .9)}, ('others', 'none')),
            ({'message': '이걸로 만들어 줘', 'files': [PPTX]}, {'file_kind': ('proposal', .9)}, ('confirm_file', 'proposal')),
            ({'message': '', 'files': [RFP]}, {'file_kind': ('requirements', .9)}, ('confirm_file', 'requirements')),
            ({'message': '', 'files': [price]}, {'file_kind': ('other', .9)}, ('others', 'other')),
            ({'message': '네 맞아요', 'pending': ASKED_RFP}, {'action': ('file_yes', .9)}, ('file_yes', 'requirements')),
            ({'message': '아니 제안서야', 'pending': ASKED_RFP}, {'action': ('file_fix', .9)}, ('file_fix', 'proposal')),
            ({'message': '점심 뭐 먹지', 'pending': ASKED_RFP}, {'action': ('others', .9)}, ('others', 'none')),
            ({'event': 'deck_loaded', 'history': said, 'context': {'deck': {'name': '기존 제안서.pptx', 'slides': 24}}}, {'action': ('use_deck', .9)}, ('use_deck', 'none')),
            ({'event': 'deck_loaded'}, {'action': ('use_content', .9)}, ('use_content', 'none')),
            ({'event': 'deck_loaded'}, {'action': ('ask_deck_use', .9)}, ('ask_deck_use', 'none')),
            ({'message': '그대로 활용해 줘', 'pending': {'kind': 'deck_use'}}, {'action': ('use_deck', .9)}, ('use_deck', 'none')),
            ({'message': '내용만 참고해 줘', 'pending': {'kind': 'deck_use'}}, {'action': ('use_content', .9)}, ('use_content', 'none')),
            ({'message': '이 파일 지워 줘', 'pending': {'kind': 'deck_use'}}, {'action': ('others', .9)}, ('others', 'none')),
        ]
        reply = {'customer': '', 'title': '', 'reply': '그렇게 할게요.'}
        seen = set()
        for body, answer, want in cases:
            with self.subTest(turn=str(body)[:50]):
                turn = chat.Turn(body)
                provider, decision = FakeProvider(dict(reply)), FakeDecision(answer)
                out = run_turn(body, provider, decision)
                self.assertEqual((out['action'], out['file_kind'], out['branch']['route'], out['model']['route']), (*want, 'decision', 'fake-decision'))
                self.assertEqual((len(decision.asked), decision.asked[0]['stage']), (1, 'chat.route'))
                question = decision.asked[0]['questions']
                if turn.files:   # a file: only its kind
                    self.assertEqual({k: set(q['criteria']) for k, q in question.items()}, {'file_kind': {'proposal', 'requirements', 'other'}})
                else:
                    self.assertEqual({k: list(q['criteria']) for k, q in question.items()}, {'action': turn.options()})
                for call in provider.calls:   # what is left for the LLM: the reply · customer · title — never the route
                    self.assertEqual(set(call['schema']['properties']), {'customer', 'title', 'reply'})
                    self.assertEqual(call['stage'], chat.STEP_REPLY)
                self.assertEqual(len(provider.calls), 0 if want[0] in chat.FIXED else 1)
                seen.add(want[0])
                # streamed: the route is announced from the decision model before any model text
                dm.set_decision_override(FakeDecision(answer), tasks=list(DECISION_TASKS))
                try:
                    events = list(chat.stream_turn(chat.Turn(body), SimpleNamespace(), FakeProvider(dict(reply))))
                finally:
                    dm.set_decision_override(clear=True)
                self.assertEqual((events[0]['type'], events[0]['action'], events[0]['branch']), ('action', want[0], 'decision'))
                self.assertEqual(events[-1]['branch']['route'], 'decision')
        self.assertEqual(seen, set(chat.ACTIONS) - set(chat_logic.WIDER) | {'confirm_file'})   # every intent of this endpoint (the wider ones: test_chat_actions.py)

    def test_low_confidence_or_failed_decision_falls_to_the_llm_branch(self):
        full = {'action': 'others', 'customer': '', 'title': '', 'reply': ''}
        for decision in (FakeDecision({'action': ('brief', 0.3)}), FakeDecision(error=ProviderError('upstream_timeout', 'slow'))):
            provider = FakeProvider(full)
            out = run_turn(BRIEF, provider, decision)
            self.assertEqual((out['action'], out['branch']['route']), ('others', 'llm'))
            self.assertIn('action', provider.calls[0]['schema']['properties'])
        provider = FakeProvider({'file_kind': 'proposal'})
        out = run_turn({'message': '', 'files': [PPTX]}, provider, FakeDecision({'file_kind': ('proposal', 0.2)}))
        self.assertEqual((out['action'], out['branch']['route'], len(provider.calls)), ('confirm_file', 'llm', 1))


class CardChoice(unittest.TestCase):
    """``intent`` — the user pressed 「예」 on the file question: no model routes the turn."""

    def test_yes_is_the_route_and_the_llm_reads_customer_and_title(self):
        answer = {'customer': 'B 호텔', 'title': 'B 호텔 객실 TV 교체 제안', 'reply': '제안서를 읽어 올게요.'}
        body = {'stage': 'intake', 'pending': ASKED_PROPOSAL, 'intent': 'file_yes'}
        for decision in (None, FakeDecision({'action': ('others', 0.99)})):
            provider = FakeProvider(dict(answer))
            out = run_turn(body, provider, decision)
            self.assertEqual((out['action'], out['file_kind'], out['customer'], out['title']), ('file_yes', 'proposal', 'B 호텔', 'B 호텔 객실 TV 교체 제안'))
            self.assertEqual(out['branch'], {'route': 'user', 'reply': 'llm'})
            self.assertEqual(out['model']['route'], 'user')
            self.assertNotIn('action', provider.calls[0]['schema']['properties'])
            self.assertIn(chat.REPLY_HINT['proposal'], provider.calls[0]['user'])
            if decision:
                self.assertEqual(decision.asked, [])  # nothing to decide
        out = run_turn({'pending': ASKED_RFP, 'intent': 'file_yes'}, FakeProvider(dict(answer)))
        self.assertEqual((out['action'], out['file_kind']), ('file_yes', 'requirements'))

    def test_a_choice_that_is_not_open_now_is_rejected(self):
        for body in ({'message': '예', 'stage': 'intake', 'intent': 'file_yes'}, {'message': '열어 줘', 'stage': 'done', 'intent': 'open'},
                     {'message': '안녕', 'stage': 'intake', 'intent': 'nope'}, {'message': '안녕', 'stage': 'intake', 'intent': ['brief']},
                     {'message': '예', 'stage': 'composing', 'pending': ASKED_RFP, 'intent': 'file_yes'}):
            with self.assertRaises(BadRequest):
                chat.Turn(body)

    def test_streamed_choice_announces_the_action_first(self):
        dm.set_decision_override(None, tasks=None)
        try:
            body = {'pending': ASKED_PROPOSAL, 'intent': 'file_yes'}
            events = list(chat.stream_turn(chat.Turn(body), SimpleNamespace(), FakeProvider({'customer': '', 'title': '', 'reply': '읽어 올게요.'})))
        finally:
            dm.set_decision_override(clear=True)
        self.assertEqual((events[0]['type'], events[0]['action'], events[0]['file_kind'], events[0]['branch']), ('action', 'file_yes', 'proposal', 'user'))
        self.assertEqual(events[-1]['branch']['route'], 'user')


class Streaming(unittest.TestCase):
    def events(self, body, provider, decision=None):
        dm.set_decision_override(decision, tasks=None if decision is None else list(DECISION_TASKS))
        try:
            return list(chat.stream_turn(chat.Turn(body), SimpleNamespace(), provider))
        finally:
            dm.set_decision_override(clear=True)

    def test_action_comes_before_the_reply_text_in_both_branches(self):
        full = {'action': 'brief', 'customer': 'A 커피', 'title': '', 'reply': '내용을 정리할게요. 잠시만요.'}
        for decision, answer in ((None, full), (FakeDecision({'action': ('brief', 0.9)}), {'customer': 'A 커피', 'title': '', 'reply': full['reply']})):
            events = self.events(BRIEF, FakeProvider(answer), decision)
            kinds = [e['type'] for e in events]
            self.assertEqual(kinds[0], 'action')
            self.assertEqual(kinds[-1], 'result')
            self.assertEqual(events[0]['action'], 'brief')
            texts = [e['text'] for e in events if e['type'] == 'text']
            self.assertTrue(texts and all(b.startswith(a) for a, b in zip(texts, texts[1:])))
            self.assertEqual(events[-1]['reply'], full['reply'])
            self.assertEqual(events[-1]['branch']['route'], 'decision' if decision else 'llm')

    def test_a_fixed_answer_streams_no_model_text(self):
        # others · 파일 확인: 모델이 쓴 글은 보이지 않고 정해진 문장만 결과로 온다
        events = self.events({'message': '안녕', 'stage': 'intake'}, FakeProvider({'action': 'others', 'customer': '', 'title': '', 'reply': '안녕하세요! 반가워요.'}))
        self.assertEqual([e['type'] for e in events], ['action', 'result'])
        self.assertEqual((events[0]['action'], events[-1]['reply']), ('others', chat.OTHERS_REPLY))
        events = self.events({'message': '', 'files': [PPTX]}, FakeProvider({'file_kind': 'proposal'}))
        self.assertEqual([e['type'] for e in events], ['action', 'result'])
        self.assertEqual((events[0]['action'], events[0]['file_kind'], events[-1]['pending']['kind']), ('confirm_file', 'proposal', 'file'))
        provider = FakeProvider()
        events = self.events({'message': '안녕', 'stage': 'intake'}, provider, FakeDecision({'action': ('others', 0.9)}))
        self.assertEqual(([e['type'] for e in events], provider.calls), (['action', 'result'], []))

    def test_partial_field_never_exposes_broken_text(self):
        expected = '원문 "확인" 후\n진행해요 😀'
        raw = json.dumps({'action': 'brief', 'reply': expected}, ensure_ascii=True)
        previous = ''
        for cut in range(len(raw) + 1):
            text, _ = chat.partial_field(raw[:cut], 'reply')
            self.assertTrue(expected.startswith(text) and text.startswith(previous) or text == '')
            previous = text or previous
        self.assertEqual(chat.partial_field(raw, 'reply'), (expected, True))
        self.assertEqual(chat.partial_field(raw, 'action'), ('brief', True))

    def test_a_runaway_answer_is_asked_again(self):
        # an attempt can reach the output cap without any answer text — the turn is asked again, a typed error only after TURN_TRIES
        full = {'action': 'brief', 'customer': 'A 커피', 'title': '', 'reply': '내용을 정리할게요.'}
        runaway = lambda: ProviderError('max_tokens', '모델 출력 한도를 초과해 응답이 잘렸습니다.')  # noqa: E731
        provider = FakeProvider(runaway(), runaway(), full)
        events = self.events(BRIEF, provider)
        self.assertEqual(len(provider.calls), 3)
        self.assertEqual((events[-1]['type'], events[-1]['action'], events[-1]['reply']), ('result', 'brief', full['reply']))
        self.assertTrue(all(call['max_output_tokens'] == chat.TURN_TOKENS for call in provider.calls))
        with self.assertRaises(ModelFailure) as caught:
            self.events(BRIEF, FakeProvider(*[runaway() for _ in range(chat.TURN_TRIES)], full))
        self.assertEqual(caught.exception.code, 'max_tokens')
        # other failures are not retried here (the provider has its own attempts for transient ones)
        once = FakeProvider(ProviderError('network', 'down'), full)
        with self.assertRaises(ModelFailure):
            self.events(BRIEF, once)
        self.assertEqual(len(once.calls), 1)

    def test_interrupted_stream_is_an_error(self):
        class Broken(FakeProvider):
            def stream_text(self, **kwargs):
                yield '{"action":"brief","customer":"","title":"","reply":"일부'
                raise ProviderError('network', 'cut')
        with self.assertRaises(ModelFailure):
            self.events(BRIEF, Broken())


SHEETS = [{'id': 'l0', 'part': '표지', 'text': 'A 커피 디지털 메뉴보드 전환 제안'}, {'id': 'l1', 'part': '현황', 'text': '전국 320개 매장'},
          {'id': 'l2', 'part': 'Why Samsung', 'text': '삼성의 서비스 네트워크'}]
PLAN = {'requirement': {'text': '전국 50개 매장에 메뉴보드 도입', 'customer': 'B 버거'}, 'sample': {'title': 'F&B 메뉴보드 전환', 'customer': 'A 커피'},
        'sheets': SHEETS, 'swaps': [{'from': 'QM55C', 'to': 'QM65C'}]}


class SamplePlan(unittest.TestCase):
    def run_plan(self, provider, decision=None):
        dm.set_decision_override(decision, tasks=None if decision is None else list(DECISION_TASKS))
        try:
            with patch.object(chat, 'require_provider', lambda settings, feature: provider):
                return chat.sample_plan(chat.parse_sample_plan(PLAN), settings=SimpleNamespace())
        finally:
            dm.set_decision_override(clear=True)

    def test_both_branches_return_only_sheets_to_update(self):
        out = self.run_plan(FakeProvider({'update': [{'id': 'l1', 'reason': '매장 수가 다름'}]}))
        self.assertEqual((out['branch'], out['data']), ('llm', {'update': [{'id': 'l1', 'reason': '매장 수가 다름'}]}))
        decision = FakeDecision(lambda qid, q: 0.9 if qid == 'q1' else 0.1)
        out = self.run_plan(FakeProvider(), decision)
        self.assertEqual(out['branch'], 'decision')
        self.assertEqual([x['id'] for x in out['data']['update']], ['l1'])
        self.assertEqual(len(decision.asked[0]['questions']), 3)
        self.assertEqual(decision.asked[0]['state']['already_replaced_products'], PLAN['swaps'])

    def test_unknown_ids_are_rejected_not_repaired(self):
        with self.assertRaises(ModelFailure):
            self.run_plan(FakeProvider({'update': [{'id': 'zz', 'reason': 'x'}]}, {'update': [{'id': 'l1'}]}))
        self.assertEqual(self.run_plan(FakeProvider({'update': []}))['data'], {'update': []})
        for body in [{}, {**PLAN, 'sheets': []}, {**PLAN, 'sheets': [SHEETS[0], SHEETS[0]]}, {**PLAN, 'requirement': {}}]:
            with self.subTest(body=str(body)[:40]), self.assertRaises(BadRequest):
                chat.parse_sample_plan(body)


PARTS = [{'key': 'overview', 'name': '제안 개요', 'goal': '한 장 요약'}, {'key': 'space', 'name': '제품 제안', 'goal': '공간별 제품'}, {'key': 'case', 'name': '유관 사례', 'goal': ''}]
SLIDES = [{'n': 1, 'title': '제안서 표지', 'text': 'A 커피'}, {'n': 2, 'title': '제안 개요', 'text': '배경과 목표'}, {'n': 3, 'title': '제품 구성', 'text': 'QM55C 3대', 'pics': 2}]


class SamplePatch(unittest.TestCase):
    """``chat.sample_patch`` — every sent cell is judged (keep | fix). A fix stays within its cell budget, uses only the requirement's
    numbers (an unknown figure is ``[00]``), never keeps a name of the sample customer, and does not turn the cell into another claim.
    A cell that breaks a rule is asked again on its own; what stays unsettled keeps the sample's wording (``unsettled``)."""
    BODY = {'requirement': {'text': 'C 커피 120개 매장 메뉴보드 전환', 'customer': 'C 커피'}, 'sample': {'title': '전국 매장 메뉴보드', 'customer': 'A 커피', 'names': ['A 커피']},
            'part': '제안 개요', 'scope': 'facts',
            'cells': [{'i': 2, 'text': '전국 320개 매장에 메뉴보드 설치', 'max': 20}, {'i': 5, 'text': '본사 일괄 배포', 'max': 12}]}
    KEEP5 = {'i': 5, 'kind': 'keep', 'text': ''}

    def run_patch(self, *answers, body=None):
        provider = FakeProvider(*answers)
        with patch.object(chat, 'require_provider', lambda settings, feature: provider):
            return chat.sample_patch(chat.parse_sample_patch(body or self.BODY), settings=SimpleNamespace()), provider

    @staticmethod
    def sent(call):
        """the cells of one request (the DATA block)"""
        return [c['i'] for c in json.loads(call['user'].split('<<<DATA\n')[1].split('\nDATA>>>')[0])['cells']]

    def test_every_cell_is_judged_and_only_fixes_come_back(self):
        out, provider = self.run_patch({'cells': [{'i': 2, 'kind': 'fix', 'text': '전국 120개 매장에 메뉴보드 설치'}, self.KEEP5]})
        self.assertEqual(out['data'], {'cells': [{'i': 2, 'text': '전국 120개 매장에 메뉴보드 설치'}], 'drop': False, 'excluded_words': [], 'unsettled': []})
        self.assertEqual((out['branch'], out['mode']), ('llm', 'real'))
        self.assertIn('user_requirement', provider.calls[0]['user'])
        self.assertNotIn('drop', provider.calls[0]['schema']['properties'])          # facts: a sheet is never dropped
        # a cell that was not judged is asked again on its own — the settled cell is not sent back (a later answer cannot undo it)
        out, provider = self.run_patch({'cells': [{'i': 2, 'kind': 'fix', 'text': '전국 120개 매장에 메뉴보드 설치'}]}, {'cells': [self.KEEP5]})
        self.assertEqual(out['data']['cells'], [{'i': 2, 'text': '전국 120개 매장에 메뉴보드 설치'}])
        self.assertEqual((self.sent(provider.calls[0]), self.sent(provider.calls[1])), ([2, 5], [5]))
        self.assertIn('칸 5을 답하지 않았습니다', provider.calls[1]['user'])
        # a fix that says the same thing is not an edit
        out, _ = self.run_patch({'cells': [{'i': 2, 'kind': 'fix', 'text': '전국 320개 매장에 메뉴보드 설치'}, self.KEEP5]})
        self.assertEqual(out['data']['cells'], [])

    def test_a_broken_rule_is_asked_again_and_what_stays_unsettled_keeps_the_sample(self):
        long = {'cells': [{'i': 2, 'kind': 'fix', 'text': '전국 120개 매장 모두에 디지털 메뉴보드를 새로 설치합니다'}, self.KEEP5]}
        out, provider = self.run_patch(long, {'cells': [{'i': 2, 'kind': 'fix', 'text': '120개 매장에 메뉴보드 설치'}]})
        self.assertEqual(out['data']['cells'], [{'i': 2, 'text': '120개 매장에 메뉴보드 설치'}])
        self.assertIn('20자 이하로', provider.calls[1]['user'])
        self.assertEqual(self.sent(provider.calls[1]), [2])
        # three answers that all break a rule: no made-up repair — the cell keeps the sample's wording and is listed
        out, provider = self.run_patch(long, {'cells': [{'i': 9, 'kind': 'fix', 'text': '없는 칸'}]}, {'cells': [{'i': 2, 'kind': 'fix', 'text': ''}]})
        self.assertEqual((out['data']['cells'], out['data']['unsettled'], len(provider.calls)), ([], [2], 3))
        # a failed model call is still a typed error
        with self.assertRaises(ModelFailure):
            self.run_patch(ProviderError('upstream_error', '모델 호출 실패'))

    def test_numbers_come_from_the_requirement_and_an_unknown_figure_is_a_placeholder(self):
        body = {**self.BODY, 'cells': [{'i': 2, 'text': '표준 160곳 · 30평 내외', 'max': 20}, {'i': 5, 'text': '10 → 100 → 320', 'max': 20}, {'i': 7, 'text': '3.2일', 'max': 8}]}
        out, provider = self.run_patch(
            {'cells': [{'i': 2, 'kind': 'fix', 'text': '표준 40곳 · 30평 내외'}, {'i': 5, 'kind': 'fix', 'text': '10 → 100 → 120'}, {'i': 7, 'kind': 'fix', 'text': '[00]일'}]},   # 40 — scaled from the sample: made up
            {'cells': [{'i': 2, 'kind': 'fix', 'text': '표준 [00]곳 · 30평 내외'}]}, body=body)
        self.assertEqual(out['data']['cells'], [{'i': 2, 'text': '표준 [00]곳 · 30평 내외'}, {'i': 5, 'text': '10 → 100 → 120'}, {'i': 7, 'text': '[00]일'}])
        self.assertIn('요구사항에 없는 수치(40)', provider.calls[1]['user'])

    def test_sample_names_and_rewrites_into_another_claim_are_rejected(self):
        body = {**self.BODY, 'cells': [{'i': 2, 'text': 'A 커피 드라이브스루 32곳의 실외용 사이니지가 차 안의 손님에게 신메뉴를 알립니다', 'max': 60}]}
        named = {'cells': [{'i': 2, 'kind': 'keep', 'text': ''}]}                                                               # the sample customer's name stays → not a keep
        other = {'cells': [{'i': 2, 'kind': 'fix', 'text': 'C 커피 120개 매장의 디지털 메뉴보드가 차 안의 손님에게 신메뉴를 알립니다'}]}  # another subject: a new claim
        good = {'cells': [{'i': 2, 'kind': 'fix', 'text': 'C 커피 드라이브스루의 실외용 사이니지가 차 안의 손님에게 신메뉴를 알립니다'}]}
        out, provider = self.run_patch(named, other, good, body=body)
        self.assertEqual(out['data']['cells'], [{'i': 2, 'text': good['cells'][0]['text']}])
        self.assertIn('샘플 고객 이름', provider.calls[1]['user'])
        self.assertIn('다른 내용으로', provider.calls[2]['user'])
        # renaming what the cell is about is a rewrite too — one lost word, one word nobody gave
        body = {**self.BODY, 'cells': [{'i': 2, 'text': '갤럭시 북 · 4대 · 원격 관리 콘솔', 'max': 30}]}
        out, provider = self.run_patch({'cells': [{'i': 2, 'kind': 'fix', 'text': '노트북 · [00]대 · 원격 관리 콘솔'}]}, {'cells': [{'i': 2, 'kind': 'fix', 'text': '갤럭시 북 · [00]대 · 원격 관리 콘솔'}]}, body=body)
        self.assertEqual(out['data']['cells'], [{'i': 2, 'text': '갤럭시 북 · [00]대 · 원격 관리 콘솔'}])
        self.assertIn('다른 내용으로', provider.calls[1]['user'])
        # a word the requirement itself gives may come in ("전국"), and a particle is not a new word (매장의)
        body = {**self.BODY, 'requirement': {'text': 'C 커피 전국 120개 매장 메뉴보드 전환', 'customer': 'C 커피'}, 'cells': [{'i': 2, 'text': '직영 14곳 · 가맹 172곳 — 매장 운영을 하나로', 'max': 40}]}
        for text in ('전국 120개 매장 — 매장 운영을 하나로', 'C 커피 매장의 운영을 하나로'):
            out, _ = self.run_patch({'cells': [{'i': 2, 'kind': 'fix', 'text': text}]}, body=body)
            self.assertEqual(out['data']['cells'], [{'i': 2, 'text': text}])
        # dropping a phrase that was only the sample customer's figure is a fix, not a rewrite
        body = {**self.BODY, 'cells': [{'i': 2, 'text': '지금 → 바라는 모습 — 11개 객실층 · 198실 · 영업 12년 차 기준', 'max': 60}]}
        out, _ = self.run_patch({'cells': [{'i': 2, 'kind': 'fix', 'text': '지금 → 바라는 모습'}]}, body=body)
        self.assertEqual(out['data']['cells'], [{'i': 2, 'text': '지금 → 바라는 모습'}])

    def test_full_scope_rewrites_must_cells_and_a_sheet_is_dropped_only_on_the_requirements_word(self):
        body = {**self.BODY, 'scope': 'full', 'reason': '표지의 한 줄', 'cells': [{'i': 4, 'text': '신메뉴가 모든 매장에 제때 도착하는 AI 스토어', 'max': 40, 'must': True}]}
        out, provider = self.run_patch({'cells': [{'i': 4, 'kind': 'keep', 'text': ''}]}, {'cells': [{'i': 4, 'kind': 'fix', 'text': '120개 매장 메뉴를 본사에서 한 번에 바꿉니다'}]}, body=body)
        self.assertEqual(out['data']['cells'], [{'i': 4, 'text': '120개 매장 메뉴를 본사에서 한 번에 바꿉니다'}])
        self.assertIn('must', provider.calls[1]['user'])
        titled = {**body, 'requirement': {**body['requirement'], 'title': 'C 커피 디지털 메뉴보드 전환 제안'}}                              # the cover's line does not repeat the title
        out, provider = self.run_patch({'cells': [{'i': 4, 'kind': 'fix', 'text': 'C 커피 매장 디지털 메뉴보드 전환 제안'}]}, {'cells': [{'i': 4, 'kind': 'fix', 'text': '메뉴와 프로모션을 본사에서 한 번에'}]}, body=titled)
        self.assertEqual(out['data']['cells'][0]['text'], '메뉴와 프로모션을 본사에서 한 번에')
        self.assertIn('제목을 되풀이', provider.calls[1]['user'])
        self.assertNotIn('drop', provider.calls[0]['schema']['properties'])                                                      # a sheet is dropped only when that is the question (check)
        out, _ = self.run_patch({'cells': [{'i': 4, 'kind': 'keep', 'text': ''}], 'about': 'only'}, {'cells': [{'i': 4, 'kind': 'fix', 'text': '120개 매장 메뉴를 한 번에'}]}, body={**body, 'check': True})
        self.assertFalse(out['data']['drop'])                                                                                    # a sheet with a must cell (the cover) is never dropped
        out, _ = self.run_patch({'cells': [{'i': 2, 'kind': 'keep', 'text': ''}, self.KEEP5], 'about': 'only'}, body={**self.BODY, 'scope': 'full', 'reason': '제품 교체'})
        self.assertEqual((out['data']['cells'], out['data']['drop']), ([], False))                                               # without check a drop answer is not taken
        ruled = {**self.BODY, 'scope': 'full', 'check': True, 'reason': 'DT 매장 앞 옥외 메뉴보드', 'sheet': 'DT 매장 앞',
                 'requirement': {'text': 'C 커피 120개 매장 메뉴보드 전환. 드라이브스루 매장은 없습니다', 'customer': 'C 커피'}}
        out, provider = self.run_patch({'cells': [], 'about': 'only', 'excluded_words': ['드라이브스루', 'DT', '매장', '없는 말', 'x']}, body=ruled)
        self.assertEqual(provider.calls[0]['schema']['properties']['about']['enum'], ['only', 'part', 'none'])
        # 드라이브스루: ruled out in the requirement's own words · DT: its spelling on the sheet · 매장: a word the requirement wants (120개 매장) — never
        self.assertEqual(out['data'], {'cells': [], 'drop': True, 'excluded_words': ['드라이브스루', 'DT'], 'unsettled': []})
        for said in ('대상 매장은 드라이브스루 형태가 아니므로 표준형을 씁니다', '드라이브스루는 제외합니다', '드라이브스루 매장은 운영하지 않습니다'):                       # other ways to rule it out
            self.assertEqual(chat.ruled_out_words(['드라이브스루', 'DT'], said, 'DT 매장 앞'), ['드라이브스루', 'DT'], said)
        self.assertEqual(chat.ruled_out_words(['드라이브스루', 'DT'], '드라이브스루 매장 40곳에 옥외 메뉴보드를 놓습니다', 'DT 매장 앞'), [])                              # wanted, not ruled out
        # a sheet the model does not drop still hands on the words it found (the app cuts those phrases from every sheet)
        mention = {**ruled, 'sheet': '한 매장의 일곱 공간', 'reason': '카운터 · 주문 · 대기 · DT 매장 외부'}
        out, _ = self.run_patch({'cells': [{'i': 2, 'kind': 'keep', 'text': ''}, self.KEEP5], 'about': 'part', 'excluded_words': ['드라이브스루', 'DT']}, body=mention)
        self.assertEqual((out['data']['drop'], out['data']['excluded_words']), (False, ['드라이브스루', 'DT']))
        # the model drops a sheet the requirement never ruled out (a pilot plan) → not dropped; the cells are judged instead
        pilot = {**ruled, 'reason': '파일럿 설계 — 시범 매장 10곳', 'sheet': '시범 매장 10곳에서 8주 동안 확인합니다'}
        out, provider = self.run_patch({'cells': [], 'about': 'only', 'excluded_words': ['시범 매장', '파일럿']}, {'cells': [{'i': 2, 'kind': 'keep', 'text': ''}, self.KEEP5], 'about': 'none'}, body=pilot)
        self.assertEqual((out['data']['drop'], out['data']['excluded_words']), (False, []))
        self.assertIn('제외한다고 말하지 않았습니다', provider.calls[1]['user'])

    def test_what_the_requirement_rules_out_is_taken_out_of_other_sheets(self):
        body = {**self.BODY, 'excluded': ['드라이브스루', 'DT'], 'cells': [{'i': 2, 'text': '⑤ 매장 앞 · 드라이브스루', 'max': 20}, {'i': 5, 'text': 'DT', 'max': 6}]}
        kept = {'cells': [{'i': 2, 'kind': 'keep', 'text': ''}, {'i': 5, 'kind': 'keep', 'text': ''}]}
        still = {'cells': [{'i': 2, 'kind': 'fix', 'text': '⑤ 매장 앞 · DT'}, {'i': 5, 'kind': 'fix', 'text': '[00]'}]}
        good = {'cells': [{'i': 2, 'kind': 'fix', 'text': '⑤ 매장 앞'}]}
        out, provider = self.run_patch(kept, still, good, body=body)
        self.assertEqual(out['data']['cells'], [{'i': 2, 'text': '⑤ 매장 앞'}, {'i': 5, 'text': '[00]'}])
        self.assertIn('excluded_by_requirement', provider.calls[0]['user'])
        self.assertIn('제외한 대상 “드라이브스루”을 말합니다', provider.calls[1]['user'])
        self.assertIn('제외한 대상 “DT”이 남아', provider.calls[2]['user'])
        self.assertEqual(self.sent(provider.calls[2]), [2])                                                                      # the settled cell is not asked again
        # the model keeps the phrase however it is asked → it is cut by rule (no judgement is needed for that)
        out, provider = self.run_patch(kept, kept, kept, body=body)
        self.assertEqual((out['data']['cells'], out['data']['unsettled']), ([{'i': 2, 'text': '⑤ 매장 앞'}, {'i': 5, 'text': '[00]'}], []))

    def test_a_kept_measurement_is_sent_back_once(self):
        body = {**self.BODY, 'cells': [{'i': 2, 'text': '메뉴 교체 9일 → 당일', 'max': 20}, {'i': 5, 'text': '가격을 바꾸면 5분 만에 전 매장 반영', 'max': 30}]}
        kept = {'cells': [{'i': 2, 'kind': 'keep', 'text': ''}, {'i': 5, 'kind': 'keep', 'text': ''}]}
        fixed = {'cells': [{'i': 2, 'kind': 'fix', 'text': '메뉴 교체 [00]일 → 당일'}, {'i': 5, 'kind': 'keep', 'text': ''}]}       # the product's own claim stays
        out, provider = self.run_patch(kept, fixed, body=body)
        self.assertEqual(out['data']['cells'], [{'i': 2, 'text': '메뉴 교체 [00]일 → 당일'}])
        self.assertIn('칸 2을 다시 보세요', provider.calls[1]['user'])
        out, provider = self.run_patch(kept, kept, body=body)                                                                    # asked once — the second answer stands
        self.assertEqual((out['data']['cells'], out['data']['unsettled'], len(provider.calls)), ([], [], 2))
        kpi = {**self.BODY, 'cells': [{'i': 7, 'text': '46', 'max': 4, 'figure': True}]}                                         # one big number on the sheet: a kept KPI is looked at twice
        out, provider = self.run_patch({'cells': [{'i': 7, 'kind': 'keep', 'text': ''}]}, {'cells': [{'i': 7, 'kind': 'fix', 'text': '[00]'}]}, body=kpi)
        self.assertEqual((out['data']['cells'], len(provider.calls)), ([{'i': 7, 'text': '[00]'}], 2))
        std = {**body, 'sample': {'title': '카페 표준 제안서', 'customer': '카페·베이커리', 'generic': True}}                         # an industry deck measures no customer
        out, provider = self.run_patch(kept, body=std)
        self.assertEqual(len(provider.calls), 1)

    def test_bad_requests(self):
        for bad in ({**self.BODY, 'cells': []}, {**self.BODY, 'cells': [{'i': 1, 'text': 'x', 'max': 0}]}, {**self.BODY, 'requirement': {}}, {**self.BODY, 'scope': 'all'},
                    {**self.BODY, 'cells': [{'i': 1, 'text': 'a', 'max': 5}, {'i': 1, 'text': 'b', 'max': 5}]}):
            with self.assertRaises(BadRequest):
                chat.parse_sample_patch(bad)
        parsed = chat.parse_sample_patch({**self.BODY, 'sample': {'title': 't', 'customer': 'A 커피', 'names': ['A 커피', 'C 커피', 'A']}})
        self.assertEqual(parsed['sample']['names'], ['A 커피'])                                                                 # the user's own name · a one-letter name are not banned


class DeckPlan(unittest.TestCase):
    def run_plan(self, payload, provider, decision=None):
        dm.set_decision_override(decision, tasks=None if decision is None else list(DECISION_TASKS))
        try:
            with patch.object(chat, 'require_provider', lambda settings, feature: provider):
                return chat.deck_plan(chat.parse_deck_plan(payload), settings=SimpleNamespace())
        finally:
            dm.set_decision_override(clear=True)

    def test_both_branches_answer_every_slide_once(self):
        want = [{'n': 1, 'part': 'skip'}, {'n': 2, 'part': 'overview'}, {'n': 3, 'part': 'space'}]
        out = self.run_plan({'parts': PARTS, 'slides': SLIDES}, FakeProvider({'slides': list(reversed(want))}))
        self.assertEqual((out['branch'], out['data']['slides']), ('llm', want))
        decision = FakeDecision({'s1': ('skip', 0.9), 's2': ('overview', 0.9), 's3': ('space', 0.9)})
        out = self.run_plan({'parts': PARTS, 'slides': SLIDES}, FakeProvider(), decision)
        self.assertEqual((out['branch'], out['data']['slides']), ('decision', want))
        self.assertIn('skip', decision.asked[0]['questions']['s1']['criteria'])

    def test_long_decks_are_asked_in_chunks_and_missing_slides_fail(self):
        slides = [{'n': i, 'title': f'장 {i}', 'text': ''} for i in range(1, 96)]
        answers = [{'slides': [{'n': s['n'], 'part': 'overview'} for s in slides[a:a + chat.DECK_CHUNK]]} for a in range(0, 95, chat.DECK_CHUNK)]
        provider = FakeProvider(*answers)
        out = self.run_plan({'parts': PARTS, 'slides': slides}, provider)
        self.assertEqual((len(provider.calls), len(out['data']['slides'])), (3, 95))
        with self.assertRaises(ModelFailure):
            self.run_plan({'parts': PARTS, 'slides': SLIDES}, FakeProvider({'slides': [{'n': 1, 'part': 'skip'}]}, {'slides': [{'n': 1, 'part': 'nope'}]}))
        for body in [{}, {'parts': PARTS[:1], 'slides': SLIDES}, {'parts': PARTS, 'slides': []}, {'parts': PARTS, 'slides': [SLIDES[0], SLIDES[0]]},
                     {'parts': [{'key': 'skip', 'name': 'x'}, PARTS[0]], 'slides': SLIDES}]:
            with self.subTest(body=str(body)[:40]), self.assertRaises(BadRequest):
                chat.parse_deck_plan(body)


CANDIDATES = [{'ref': 'product:qm55c', 'name': '스마트 사이니지 QM55C', 'kind': '제품', 'line': '55형 UHD 사이니지 · 24시간 운영', 'used_in': [1]},
              {'ref': 'solution:magicinfo', 'name': 'MagicINFO', 'kind': '솔루션', 'line': '원격 콘텐츠 · 기기 관리', 'used_in': [1, 2]},
              {'ref': 'product:hoteltv', 'name': '호텔 TV 55" (HBU)', 'kind': '제품', 'line': '객실용 호스피탈리티 TV', 'used_in': [2]}]
ASK = {'request': '호텔 로비에는 어떤 제품이 좋아?', 'industry': '호텔 · 리조트', 'scenarios': [{'title': '스마트 호텔 로비', 'summary': '로비 안내와 홍보'}],
       'candidates': CANDIDATES, 'count': 3}


class Recommend(unittest.TestCase):
    """DSS 추천 질문 — 고른 것은 후보(샘플 사례가 쓴 것) 안에서만, 이유의 수치는 자료에 있는 것만."""

    def run_recommend(self, body, provider, decision=None):
        dm.set_decision_override(decision, tasks=None if decision is None else list(DECISION_TASKS))
        try:
            with patch.object(chat, 'require_provider', lambda settings, feature: provider):
                return chat.recommend(chat.parse_recommend(body), settings=SimpleNamespace())
        finally:
            dm.set_decision_override(clear=True)

    def test_the_decision_model_picks_and_the_llm_only_writes_the_reasons(self):
        decision = FakeDecision({'c0': 2.7, 'c1': 2.8, 'c2': 0.4})   # how well each candidate fits (0–3)
        provider = FakeProvider({'w1': '로비 안내 화면에 맞는 55형 사이니지', 'w2': '여러 화면을 원격으로 운영', 'reply': '로비의 안내와 홍보에 맞는 것을 골랐어요.'})
        out = self.run_recommend(ASK, provider, decision)
        self.assertEqual((out['branch'], out['model'], out['writer']), ('decision', 'fake-decision', 'fake-llm'))
        # near-ties keep the order the candidates came in; what does not fit (the 객실 TV for a 로비 question) is left out
        self.assertEqual(out['data'], {'picks': [{'ref': 'product:qm55c', 'why': '로비 안내 화면에 맞는 55형 사이니지'}, {'ref': 'solution:magicinfo', 'why': '여러 화면을 원격으로 운영'}],
                                       'reply': '로비의 안내와 홍보에 맞는 것을 골랐어요.'})
        asked = decision.asked[0]
        self.assertEqual((asked['stage'], list(asked['questions'])), ('chat.recommend', ['c0', 'c1', 'c2']))
        self.assertTrue(all(q['type'] == 'score' and q['criteria'] == chat.RECOMMEND_LEVELS for q in asked['questions'].values()))
        self.assertEqual(asked['questions']['c1']['instructions']['candidate'], {'name': 'MagicINFO', 'kind': '솔루션', 'line': '원격 콘텐츠 · 기기 관리', 'used_in': [1, 2]})
        self.assertEqual(asked['state']['question'], ASK['request'])
        call = provider.calls[0]
        self.assertEqual((len(provider.calls), call['stage']), (1, 'chat:recommend-why'))
        self.assertEqual(list(call['schema']['properties']), ['w1', 'w2', 'reply'])   # the LLM is given no way to choose
        self.assertIn('MagicINFO', call['user'])
        self.assertNotIn('호텔 TV', call['user'])                                      # what was not picked is not shown to it
        # a clearly better fit overrides the order; never more than asked
        out = self.run_recommend({**ASK, 'count': 1}, FakeProvider({'w1': '객실에 놓는 TV', 'reply': '골랐어요.'}), FakeDecision({'c0': 2.2, 'c1': 2.3, 'c2': 3.0}))
        self.assertEqual([p['ref'] for p in out['data']['picks']], ['product:hoteltv'])

    def test_what_fits_is_cut_relative_to_the_best_candidate(self):
        two = FakeProvider({'w1': '로비 안내 화면', 'w2': '원격 운영', 'reply': '골랐어요.'})
        # the best only just fits (2.05): what is close to it (1.8) is recommended too, what is half a level below is not
        out = self.run_recommend(ASK, two, FakeDecision({'c0': 2.05, 'c1': 1.8, 'c2': 1.5}))
        self.assertEqual([p['ref'] for p in out['data']['picks']], ['product:qm55c', 'solution:magicinfo'])
        # a clear best (2.9): only what fits on its own (2.0 or more) — the same 1.8 is now left out
        out = self.run_recommend(ASK, FakeProvider({'w1': '로비 안내 화면', 'reply': '골랐어요.'}), FakeDecision({'c0': 2.9, 'c1': 1.8, 'c2': 1.5}))
        self.assertEqual([p['ref'] for p in out['data']['picks']], ['product:qm55c'])
        self.assertEqual([chat.recommend_cut(b) for b in (1.2, 1.5, 1.99, 2.0, 2.25, 2.5, 3.0)], [float('inf'), None, None, 1.75, 1.75, 2.0, 2.0])

    def test_when_nothing_fits_the_answer_has_no_picks_and_names_no_product(self):
        provider = FakeProvider({'reply': '맞는 것을 찾지 못했어요. 업종이나 쓰려는 곳을 알려 주시면 다시 찾아볼게요.'})
        out = self.run_recommend(ASK, provider, FakeDecision({'c0': 1.2, 'c1': 0.9, 'c2': 0.0}))
        self.assertEqual((out['branch'], out['data']['picks'], out['data']['reply'][:13]), ('decision', [], '맞는 것을 찾지 못했어요'))
        call = provider.calls[0]
        self.assertEqual((len(provider.calls), list(call['schema']['properties'])), (1, ['reply']))
        self.assertIn('맞는 것이 없었다', call['user'])
        for name in ('QM55C', 'MagicINFO', '호텔 TV'):   # the LLM is not shown candidates it could stretch into fitting
            self.assertNotIn(name, call['user'])

    def test_the_reasons_of_a_decision_pick_pass_the_same_validator(self):
        fit = {'c0': 2.7, 'c1': 0.2, 'c2': 0.1}
        good = {'w1': '로비 안내 화면에 맞는 사이니지', 'reply': '골랐어요.'}
        for bad in ({'w1': '밝기 700니트로 로비에 적합', 'reply': '골랐어요.'}, {'w1': '', 'reply': '골랐어요.'}, {'w1': '안내용', 'reply': ''}, {'reply': '골랐어요.'}):
            provider = FakeProvider(bad, good)
            out = self.run_recommend(ASK, provider, FakeDecision(fit))
            self.assertEqual((len(provider.calls), out['data']['picks']), (2, [{'ref': 'product:qm55c', 'why': '로비 안내 화면에 맞는 사이니지'}]))
            self.assertIn('이전 결과 오류', provider.calls[1]['user'])
            with self.assertRaises(ModelFailure):   # never repaired, never a rule-made reason
                self.run_recommend(ASK, FakeProvider(bad, bad), FakeDecision(fit))

    def test_an_unsure_or_failed_decision_hands_the_same_request_to_the_llm(self):
        full = {'picks': [{'ref': 'product:qm55c', 'why': '로비 안내 화면'}], 'reply': '골랐어요.'}
        for decision in (FakeDecision({'c0': 1.8, 'c1': 0.9, 'c2': 0.0}),                 # the best is between "조금 맞음" and "맞음": not sure
                         FakeDecision(error=ProviderError('upstream_timeout', 'slow')),    # the ask failed
                         FakeDecision(error=ValueError('the request does not fit'))):
            provider = FakeProvider(dict(full))
            out = self.run_recommend(ASK, provider, decision)
            self.assertEqual((out['branch'], out['model'], [p['ref'] for p in out['data']['picks']]), ('llm', 'fake-llm', ['product:qm55c']))
            self.assertEqual((provider.calls[0]['stage'], list(provider.calls[0]['schema']['properties'])), ('chat:recommend', ['picks', 'reply']))

    def test_picks_come_only_from_the_candidates_in_order(self):
        provider = FakeProvider({'picks': [{'ref': 'product:qm55c', 'why': '로비 안내 화면에 맞는 55형 사이니지'}, {'ref': 'solution:magicinfo', 'why': '여러 화면을 원격으로 운영'}],
                                 'reply': '로비의 안내와 홍보에 맞는 것을 골랐어요.'})
        out = self.run_recommend(ASK, provider)
        self.assertEqual(out['mode'], 'real')
        self.assertEqual([p['ref'] for p in out['data']['picks']], ['product:qm55c', 'solution:magicinfo'])
        self.assertEqual(out['data']['reply'], '로비의 안내와 홍보에 맞는 것을 골랐어요.')
        call = provider.calls[0]
        self.assertEqual(call['schema']['properties']['picks']['items']['properties']['ref']['enum'], [c['ref'] for c in CANDIDATES])
        self.assertIn('"used_in": [1, 2]', call['user'])
        self.assertIn('스마트 호텔 로비', call['user'])
        # nothing fits → an empty answer is a valid answer
        out = self.run_recommend(ASK, FakeProvider({'picks': [], 'reply': '맞는 항목을 찾지 못했어요.'}))
        self.assertEqual(out['data']['picks'], [])

    def test_unknown_items_and_made_up_figures_are_rejected_not_repaired(self):
        good = {'picks': [{'ref': 'product:qm55c', 'why': '로비 안내 화면에 맞는 사이니지'}], 'reply': '골랐어요.'}
        for bad in ({'picks': [{'ref': 'product:qm85c', 'why': '더 큰 화면'}], 'reply': '골랐어요.'},                       # not a candidate
                    {'picks': [{'ref': 'product:qm55c', 'why': '밝기 700니트로 로비에 적합'}], 'reply': '골랐어요.'},         # a figure the data does not state
                    {'picks': [{'ref': 'product:qm55c', 'why': 'a'}, {'ref': 'product:qm55c', 'why': 'b'}], 'reply': '골랐어요.'},  # twice
                    {'picks': [{'ref': 'product:qm55c', 'why': ''}], 'reply': '골랐어요.'}, {'picks': [], 'reply': ''}):
            provider = FakeProvider(bad, good)
            out = self.run_recommend(ASK, provider)
            self.assertEqual(len(provider.calls), 2)
            self.assertIn('이전 결과 오류', provider.calls[1]['user'])
            self.assertEqual(out['data']['picks'][0]['ref'], 'product:qm55c')
            with self.assertRaises(ModelFailure):
                self.run_recommend(ASK, FakeProvider(bad, bad))
        # a figure that is in the candidate's own line is fine
        out = self.run_recommend(ASK, FakeProvider({'picks': [{'ref': 'product:qm55c', 'why': '55형으로 로비 벽면에 적당'}], 'reply': '골랐어요.'}))
        self.assertEqual(out['data']['picks'][0]['why'], '55형으로 로비 벽면에 적당')
        out = self.run_recommend({**ASK, 'count': 1}, FakeProvider({'picks': [{'ref': 'product:qm55c', 'why': '안내용'}, {'ref': 'solution:magicinfo', 'why': '운영'}], 'reply': '골랐어요.'}))
        self.assertEqual(len(out['data']['picks']), 1)   # never more than asked

    def test_bad_requests(self):
        for body in [{}, {'request': '', 'candidates': CANDIDATES}, {'request': '추천', 'candidates': []}, {'request': '추천', 'candidates': [{'ref': 'layout:x', 'name': 'x'}]},
                     {'request': '추천', 'candidates': [CANDIDATES[0], CANDIDATES[0]]}, {'request': '추천', 'candidates': CANDIDATES, 'count': 0},
                     {'request': '추천', 'candidates': [{'ref': 'product:a', 'name': 'a'}] * 31}, {'request': '추천', 'candidates': CANDIDATES, 'offline': True}]:
            with self.subTest(body=str(body)[:50]), self.assertRaises(BadRequest):
                chat.parse_recommend(body)


DECK = [{'n': 1, 'title': 'B 호텔 객실 TV 교체 제안', 'text': '2026. 11'}, {'n': 2, 'title': '고객 현황', 'text': 'B 호텔은 객실 300실을 운영하며 TV가 8년 되었다.'},
        {'n': 3, 'title': '제안 구성', 'text': '호텔 TV HG55BU 300대와 LYNK Cloud 로 객실 콘텐츠를 원격 관리한다.'}]


class DeckKnowledge(unittest.TestCase):
    """올린 제안서의 내용만 참고 — 장마다의 글에서 구조화한 지식. 장에 없는 것은 남기지 않는다."""

    def run_knowledge(self, slides, provider, decision=None):
        dm.set_decision_override(decision, tasks=None if decision is None else list(DECISION_TASKS))
        try:
            with patch.object(chat, 'require_provider', lambda settings, feature: provider):
                return chat.deck_knowledge(chat.parse_deck_knowledge({'slides': slides}), settings=SimpleNamespace())
        finally:
            dm.set_decision_override(clear=True)

    def test_the_decision_model_chooses_the_kind_and_the_llm_reads_the_facts(self):
        decision = FakeDecision({'s1': ('other', .9), 's2': ('customer', .9), 's3': ('offering', .3)})   # it is not sure about slide 3
        answer = {'slides': [{'n': 1, 'kind': 'customer', 'facts': [], 'items': []},                           # the LLM tries another kind for a decided slide
                             {'n': 2, 'kind': 'customer', 'facts': ['객실 300실 운영'], 'items': []},
                             {'n': 3, 'kind': 'effect', 'facts': ['호텔 TV 300대 교체'], 'items': ['HG55BU']}]}
        provider = FakeProvider(answer)
        out = self.run_knowledge(DECK, provider, decision)
        self.assertEqual((out['branch'], out['model'], out['writer'], out['kinds']), ('decision', 'fake-decision', 'fake-llm', {'decision': 2, 'llm': 1}))
        self.assertEqual([(r['n'], r['kind']) for r in out['data']['slides']], [(1, 'other'), (2, 'customer'), (3, 'effect')])   # decided kinds stay; the unsure one is the LLM's
        self.assertEqual(out['data']['slides'][2], {'n': 3, 'kind': 'effect', 'facts': ['호텔 TV 300대 교체'], 'items': ['HG55BU']})
        asked = decision.asked[0]
        self.assertEqual((asked['stage'], list(asked['questions'])), ('chat.deck_knowledge', ['s1', 's2', 's3']))
        self.assertEqual(list(asked['questions']['s2']['criteria']), list(chat.KNOWLEDGE_KINDS))
        self.assertEqual(asked['questions']['s2']['instructions']['slide'], DECK[1])
        user = provider.calls[0]['user']
        self.assertIn('kind가 적힌 장은 이미 정해졌다', user)
        sent = json.loads(user.split('<<<DATA\n')[1].split('\nDATA>>>')[0])['slides']
        self.assertEqual([s.get('kind') for s in sent], ['other', 'customer', None])
        # what the slide does not state is still left out (the same validator)
        wrong = {'slides': [{'n': 1, 'kind': 'other', 'facts': [], 'items': []}, {'n': 2, 'kind': 'customer', 'facts': ['연 매출 500억'], 'items': ['MagicINFO']},
                            {'n': 3, 'kind': 'offering', 'facts': [], 'items': []}]}
        out = self.run_knowledge(DECK, FakeProvider(wrong), FakeDecision({'s1': ('other', .9), 's2': ('customer', .9), 's3': ('offering', .9)}))
        self.assertEqual(out['data']['slides'][1], {'n': 2, 'kind': 'customer', 'facts': [], 'items': []})

    def test_an_unsure_or_failed_decision_leaves_the_kinds_to_the_llm(self):
        answer = {'slides': [{'n': 1, 'kind': 'other', 'facts': [], 'items': []}, {'n': 2, 'kind': 'need', 'facts': [], 'items': []}, {'n': 3, 'kind': 'offering', 'facts': [], 'items': []}]}
        for decision in (FakeDecision({'s1': ('other', .2), 's2': ('customer', .3), 's3': ('offering', .4)}), FakeDecision(error=ProviderError('rate_limited', 'busy'))):
            provider = FakeProvider(answer)
            out = self.run_knowledge(DECK, provider, decision)
            self.assertEqual((out['branch'], out['model'], [r['kind'] for r in out['data']['slides']]), ('llm', 'fake-llm', ['other', 'need', 'offering']))
            self.assertNotIn('이미 정해졌다', provider.calls[0]['user'])
            self.assertNotIn('kinds', out)

    def test_every_slide_once_and_only_what_the_slide_states(self):
        answer = {'slides': [
            {'n': 1, 'kind': 'other', 'facts': [], 'items': []},
            {'n': 2, 'kind': 'customer', 'facts': ['객실 300실 운영', 'TV 사용 8년', '연 매출 500억'], 'items': []},          # 500 is not on the slide
            {'n': 3, 'kind': 'offering', 'facts': ['호텔 TV 300대 교체', '객실 콘텐츠 원격 관리'], 'items': ['HG55BU', 'LYNK Cloud', 'MagicINFO']}]}   # MagicINFO is not written there
        provider = FakeProvider(answer)
        out = self.run_knowledge(DECK, provider)
        rows = out['data']['slides']
        self.assertEqual([r['n'] for r in rows], [1, 2, 3])
        self.assertEqual(rows[1], {'n': 2, 'kind': 'customer', 'facts': ['객실 300실 운영', 'TV 사용 8년'], 'items': []})
        self.assertEqual(rows[2]['items'], ['HG55BU', 'LYNK Cloud'])
        self.assertEqual(provider.calls[0]['schema']['properties']['slides']['items']['properties']['kind']['enum'], list(chat.KNOWLEDGE_KINDS))

    def test_long_decks_are_asked_in_chunks_and_missing_slides_fail(self):
        slides = [{'n': i + 1, 'title': f'장 {i + 1}', 'text': '내용'} for i in range(chat.KNOWLEDGE_CHUNK + 3)]
        row = lambda n: {'n': n, 'kind': 'other', 'facts': [], 'items': []}  # noqa: E731
        provider = FakeProvider({'slides': [row(s['n']) for s in slides[:chat.KNOWLEDGE_CHUNK]]}, {'slides': [row(s['n']) for s in slides[chat.KNOWLEDGE_CHUNK:]]})
        out = self.run_knowledge(slides, provider)
        self.assertEqual((len(provider.calls), len(out['data']['slides'])), (2, len(slides)))
        short = {'slides': [row(1)]}
        with self.assertRaises(ModelFailure):
            self.run_knowledge(DECK, FakeProvider(short, short))
        with self.assertRaises(ModelFailure):
            self.run_knowledge(DECK, FakeProvider({'slides': [row(1), row(2), {'n': 3, 'kind': 'nope', 'facts': [], 'items': []}]}, short))

    def test_bad_requests(self):
        for body in [{}, {'slides': []}, {'slides': [DECK[0], DECK[0]]}, {'slides': [{'n': 0, 'title': 'x'}]}, {'slides': DECK, 'offline': True}]:
            with self.subTest(body=str(body)[:40]), self.assertRaises(BadRequest):
                chat.parse_deck_knowledge(body)


class Http(unittest.TestCase):
    def setUp(self):
        import tempfile
        from pathlib import Path
        from app.api import chat_sessions
        self.dir = tempfile.TemporaryDirectory()
        self.addCleanup(self.dir.cleanup)
        app = FastAPI()
        app.include_router(chat.router)
        app.state.auth = SimpleNamespace(config=SimpleNamespace(enabled=False))      # owner 'local-dev'
        app.state.chat_sessions = chat_sessions.ChatSessionStore(Path(self.dir.name) / 'sessions.sqlite')
        self.store = app.state.chat_sessions
        self.client = TestClient(app)
        dm.set_decision_override(None)
        self.addCleanup(lambda: dm.set_decision_override(clear=True))

    def post(self, body, *answers):
        provider = FakeProvider(*answers)
        with patch.object(chat, 'require_provider', lambda settings, feature: provider):
            return self.client.post('/api/proposal-chat/turn', json=body), provider

    def test_routes_return_typed_errors_and_real_results(self):
        self.assertEqual(self.client.post('/api/proposal-chat/turn', json={'message': ''}).status_code, 422)
        self.assertEqual(self.client.post('/api/proposal-chat/sample-plan', json={}).status_code, 422)
        self.assertEqual(self.client.post('/api/proposal-chat/deck-plan', json={}).status_code, 422)
        self.assertEqual(self.client.post('/api/proposal-chat/recommend', json={}).status_code, 422)
        self.assertEqual(self.client.post('/api/proposal-chat/deck-knowledge', json={}).status_code, 422)
        response, _ = self.post({'message': '안녕'}, {'action': 'others', 'customer': '', 'title': '', 'reply': ''})
        self.assertEqual(response.status_code, 200)
        self.assertEqual((response.json()['action'], response.json()['reply']), ('others', chat.OTHERS_REPLY))
        self.assertEqual(response.headers['cache-control'], 'no-store')
        response, _ = self.post({'message': '안녕'}, ProviderError('rate_limited', 'busy'))
        self.assertEqual((response.status_code, response.json()['code']), (429, 'rate_limited'))
        response, _ = self.post({'message': 'A 커피 메뉴보드 제안서 만들어 줘', 'stream': True}, {'action': 'brief', 'customer': 'A 커피', 'title': '', 'reply': '정리할게요.'})
        frames = [json.loads(line[5:]) for line in response.text.splitlines() if line.startswith('data:')]
        self.assertEqual([frames[0]['type'], frames[-1]['type']], ['action', 'result'])
        provider = FakeProvider({'picks': [{'ref': 'product:qm55c', 'why': '로비 안내용'}], 'reply': '골랐어요.'})
        with patch.object(chat, 'require_provider', lambda settings, feature: provider):
            response = self.client.post('/api/proposal-chat/recommend', json=ASK)
        self.assertEqual((response.status_code, response.json()['data']['picks'][0]['ref']), (200, 'product:qm55c'))

    def test_a_session_keeps_the_conversation_and_the_pending_question(self):
        """OpenAI-style: the turn names a session; the server holds what was said and what it is waiting on."""
        sid = self.client.post('/api/proposal-chat/sessions', json={'proposal': 'p1abc'}).json()['id']
        self.assertRegex(sid, r'^cs_[a-f0-9]{24}$')
        # 1) a file is attached → the kind is asked; the question is remembered by the session
        response, _ = self.post({'session': sid, 'message': '이걸 활용하되 제품을 호텔 TV 로 바꿔서 만들어 줘', 'files': [PPTX]}, {'file_kind': 'proposal'})
        first = response.json()
        self.assertEqual((first['action'], first['session'], first['pending']['kind']), ('confirm_file', sid, 'file'))
        saved = self.client.get('/api/proposal-chat/sessions/' + sid).json()
        self.assertEqual(saved['state']['pending']['file_kind'], 'proposal')
        self.assertEqual([i['role'] for i in saved['items']], ['user', 'assistant'])
        self.assertIn('[첨부] 기존 제안서.pptx', saved['items'][0]['content'])
        self.assertEqual(saved['items'][1]['content'], first['reply'])
        # 2) the answer comes with nothing but the session: 「아니요, 요구서예요」 is understood against the pending question
        response, provider = self.post({'session': sid, 'message': '아니요 이건 요구서예요'}, {'action': 'file_fix', 'customer': 'B 호텔', 'title': '', 'reply': '요구서 내용으로 정리할게요.'})
        second = response.json()
        self.assertEqual((second['action'], second['file_kind'], second['pending']), ('file_fix', 'requirements', None))
        state = json.loads(provider.calls[0]['user'].split('<<<DATA\n')[1].split('\nDATA>>>')[0])
        self.assertEqual(state['asked'], '첨부한 파일이 제안서가 맞는지 물었다.')
        self.assertEqual(state['attached_files'][0]['name'], '기존 제안서.pptx')
        self.assertEqual([m['content'] for m in state['recent_conversation']], [saved['items'][0]['content'], first['reply']])   # the earlier turn, from the server
        saved = self.client.get('/api/proposal-chat/sessions/' + sid).json()
        self.assertEqual((saved['state'], len(saved['items'])), ({}, 4))
        # 3) 「예」 on the card: the pending question again comes from the session
        self.post({'session': sid, 'message': '', 'files': [RFP]}, {'file_kind': 'requirements'})
        response, _ = self.post({'session': sid, 'intent': 'file_yes'}, {'customer': '', 'title': '', 'reply': '정리할게요.'})
        self.assertEqual((response.json()['action'], response.json()['file_kind']), ('file_yes', 'requirements'))
        self.assertEqual(self.client.get('/api/proposal-chat/sessions/' + sid).json()['items'][-2], {'role': 'user', 'content': '예'})
        # what the request itself carries is ignored when a session is named
        response, _ = self.post({'session': sid, 'message': '네', 'pending': ASKED_PROPOSAL}, {'action': 'others', 'customer': '', 'title': '', 'reply': ''})
        self.assertEqual(response.json()['action'], 'others')   # nothing is pending in the session → 「네」 answers nothing

    def test_session_api(self):
        self.assertEqual(self.client.post('/api/proposal-chat/turn', json={'session': 'cs_' + '0' * 24, 'message': '안녕'}).status_code, 404)
        self.assertEqual(self.client.post('/api/proposal-chat/turn', json={'session': 'cs_' + '0' * 24, 'message': '안녕'}).json()['code'], 'session_missing')
        made = self.client.post('/api/proposal-chat/sessions', json={'items': [{'role': 'assistant', 'content': '안녕하세요.'}, {'role': 'user', 'content': '  A 커피 \n 제안 '}]}).json()
        self.assertEqual(made['count'], 2)
        sid = made['id']
        self.assertEqual(self.client.get('/api/proposal-chat/sessions/' + sid).json()['items'][1], {'role': 'user', 'content': 'A 커피 제안'})
        # the app's own question (no model turn) is appended, with the state it leaves
        response = self.client.post(f'/api/proposal-chat/sessions/{sid}/items', json={'items': [{'role': 'assistant', 'content': chat.DECK_USE_REPLY}], 'state': {'pending': {'kind': 'deck_use'}}})
        self.assertEqual((response.status_code, response.json()['state']), (200, {'pending': {'kind': 'deck_use'}}))
        self.assertEqual(self.client.post(f'/api/proposal-chat/sessions/{sid}/items', json={'items': [{'role': 'user', 'content': '음'}]}).json()['state'], {'pending': {'kind': 'deck_use'}})
        response, _ = self.post({'session': sid, 'message': '내용만 참고해 줘'}, {'action': 'use_content', 'customer': '', 'title': '', 'reply': '내용만 정리할게요.'})
        self.assertEqual((response.json()['action'], response.json()['pending']), ('use_content', None))
        for bad in ({'items': [{'role': 'system', 'content': 'x'}]}, {'items': 'x'}, {'state': 'x'}, {'items': [{'role': 'user', 'content': 'x'}] * 21}):
            self.assertEqual(self.client.post(f'/api/proposal-chat/sessions/{sid}/items', json=bad).status_code, 422)
        self.assertEqual(self.client.get('/api/proposal-chat/sessions/cs_nope').status_code, 422)
        self.assertEqual(self.client.delete('/api/proposal-chat/sessions/' + sid).json(), {'deleted': True})
        self.assertEqual(self.client.get('/api/proposal-chat/sessions/' + sid).status_code, 404)
        # sessions belong to their owner
        other = self.store.create('someone-else')['id']
        self.assertEqual(self.client.get('/api/proposal-chat/sessions/' + other).status_code, 404)

    def test_a_session_keeps_only_its_recent_items(self):
        from app.api import chat_sessions
        sid = self.store.create('local-dev')['id']
        for i in range(chat_sessions.MAX_ITEMS // 10 + 3):
            self.store.append('local-dev', sid, [{'role': 'user', 'content': f'말 {i}-{j}'} for j in range(10)], keep_state=True)
        items = self.store.get('local-dev', sid)['items']
        self.assertEqual(len(items), chat_sessions.MAX_ITEMS)
        self.assertEqual(items[-1]['content'], f'말 {chat_sessions.MAX_ITEMS // 10 + 2}-9')
        self.assertEqual(len(self.store.get('local-dev', sid, last=6)['items']), 6)


if __name__ == '__main__':
    unittest.main()
