"""채팅 로직의 분기별 「입력」 · 「결과」와 「시험」 — 관리자 「채팅 로직 관리」가 쓴다.

한 단계는 모델을 한 번 또는 두 갈래로 부른다(Decision 분기 · LLM 분기). 예시 입력으로 그 호출을 만든다 — 조립하는 것은 실제 코드다
(``proposal_chat`` 의 ``route_questions`` · ``turn_prompt`` · ``recommend_request`` …).

* :func:`model_inputs` — 단계의 호출마다 모델에게 보내는 것: Decision 은 질문(question_type · 지시 · 보기) · state, LLM 은 지시 · 프롬프트 · 형식 · 호출 값.
  모델은 부르지 않는다.
* :func:`run` — 그 호출 하나를 실제 모델로 돌린 결과: 모델의 답 그대로, 그리고 실제 코드가 그 답에서 읽어 낸 것(문턱에 못 미치면 LLM 분기로 넘어간다).
* :func:`try_turn` — 발화 하나를 실제 모델로 돌려 어느 종류로 가는지(누가 판단했는지 · Decision 의 확신) · 무슨 답이 나오는지 본다.

모두 저장하지 않은 초안으로 돌 수 있다(``chat_logic.using(draft)``) — 저장하기 전에 확인한다. 대화나 세션에는 아무것도 남기지 않는다.
"""
from __future__ import annotations

import time
from typing import Any, Callable, Dict, List, Optional

from . import chat_actions as wide
from . import chat_logic
from . import proposal_chat as pc
from .poc.jobs import BadRequest, ModelFailure, Unavailable
from .poc.provider import ProviderError

RFP = {'name': '제안요청서.pdf', 'type': 'pdf', 'units': 12, 'slides': False,
       'head': '제안요청서\n1. 사업 개요\n본 사업은 객실 300실의 노후 TV를 교체하고 객실 TV를 원격으로 관리하는 사업이다.\n2. 요구사항'}
DECK_FILE = {'name': '기존 제안서.pptx', 'type': 'pptx', 'units': 24, 'slides': True, 'head': 'B 호텔 객실 TV 교체 제안\n목차\n1. 제안 개요 2. 제품 구성 3. 도입 사례'}
LOADED = {'deck': {'name': DECK_FILE['name'], 'slides': 24}}
GATHERED = {'customer': 'A 커피', 'products': ['스마트 사이니지 QM55C'], 'solutions': ['MagicINFO']}
COMPOSED = {**GATHERED, 'composed': True, 'improvement_targets': [{'id': 'deck', 'title': 'A 커피 디지털 메뉴보드 전환 제안', 'kind': 'deck'}]}
# 종류마다의 예시 턴 — 그 종류가 판단되는 자리(처음 · 요구사항을 받은 뒤 · 파일을 올림 · 물어 둔 것이 있음 · 제안서를 다 읽음)
TURNS: Dict[str, dict] = {
    'brief': {'message': 'A 커피가 전국 320개 매장의 메뉴판을 디지털 메뉴보드로 바꾸려고 합니다. 제안서를 만들어 주세요.', 'stage': 'intake'},
    'revise': {'message': '메뉴보드는 매장마다 3대씩 놓습니다.', 'stage': 'ready', 'context': {'customer': 'A 커피'}},
    'recommend': {'message': '호텔 로비에는 어떤 제품이 좋아요?', 'stage': 'intake'},
    'file': {'message': '', 'stage': 'intake', 'files': [RFP]},
    'file_answer': {'message': '아니요, 이건 제안서예요', 'stage': 'intake', 'pending': {'kind': 'file', 'file_kind': 'requirements', 'files': [DECK_FILE]}},
    'ask_deck_use': {'event': 'deck_loaded', 'stage': 'intake', 'context': LOADED,
                     'history': [{'role': 'user', 'content': '[첨부] ' + DECK_FILE['name']}, {'role': 'assistant', 'content': '제안서를 읽어 올게요.'}]},
    'use_deck': {'message': '이 제안서의 장표를 그대로 활용해서 만들어 주세요.', 'stage': 'intake', 'pending': {'kind': 'deck_use'}, 'context': LOADED},
    'use_content': {'message': '내용만 참고해서 새 제안서를 만들어 주세요.', 'stage': 'intake', 'pending': {'kind': 'deck_use'}, 'context': LOADED},
    'others': {'message': '오늘 날씨 어때요?', 'stage': 'intake'},
    'composing': {'message': '이대로 제안서를 만들어 주세요.', 'stage': 'ready', 'context': GATHERED},
    'sample_search': {'message': '비슷한 샘플 사례를 보여 주세요.', 'stage': 'ready', 'context': GATHERED},
    'dss_edit': {'message': '사이니지는 빼고 전자칠판을 넣어 주세요.', 'stage': 'ready', 'context': GATHERED},
    'improve': {'message': '3쪽을 더 간결하게 고쳐 주세요.', 'stage': 'done', 'context': COMPOSED},
    'layout_choice': {'message': '다른 레이아웃 구성도 볼 수 있어요?', 'stage': 'done', 'context': COMPOSED},
    'recompose': {'message': '상세 제안 구성으로 다시 만들어 주세요.', 'stage': 'done', 'context': {**COMPOSED, 'layout_choices': [{'id': 'detail', 'title': '상세 제안'}, {'id': 'basic', 'title': '기본 제안'}]}},
    'market_research': {'message': '국내 카페 시장 동향을 찾아 주세요.', 'stage': 'ready', 'context': GATHERED},
    'history_search': {'message': '지난번에 만든 병원 제안서를 찾아 주세요.', 'stage': 'intake'},
}
RECOMMEND = {
    'request': '호텔 로비에는 어떤 제품이 좋아요?', 'industry': '호텔 · 리조트', 'count': 3,
    'scenarios': [{'title': '스마트 호텔 구축 제안서', 'summary': '로비 안내 사이니지와 객실 TV를 본사에서 원격으로 관리한다.'}],
    'candidates': [{'ref': 'product:qm55c', 'name': '스마트 사이니지 QM55C', 'kind': '제품', 'line': 'QM55C · LCD 사이니지', 'used_in': [1]},
                   {'ref': 'solution:magicinfo', 'name': 'MagicINFO', 'kind': '솔루션', 'line': '사이니지 CMS (설치형)', 'used_in': [1]},
                   {'ref': 'product:hoteltv', 'name': '호텔 TV 55" (HBU)', 'kind': '제품', 'line': 'HG55BU · 호텔 TV', 'used_in': [1]}],
}
SLIDES = [{'n': 1, 'title': 'B 호텔 객실 TV 교체 제안', 'text': '삼성전자 한국총괄 2026. 11'},
          {'n': 2, 'title': '고객 현황', 'text': 'B 호텔은 객실 300실을 운영하며 객실 TV가 8년 되었다.'},
          {'n': 3, 'title': '제품 구성', 'text': '스탠다드 객실 240실: HG55BU 55형. 로비 안내 사이니지 4대.'},
          {'n': 4, 'title': '도입 사례', 'text': '국내 리조트 420실 객실 TV 교체 — 설치 6주.'}]
KINDS = {1: 'other', 2: 'customer', 3: 'offering', 4: 'case'}   # 사실 읽기의 예시: Decision 이 갈래를 정해 둔 장
PARTS = [{'key': 'overview', 'name': '제안 개요', 'goal': '제안을 한 장으로'}, {'key': 'space', 'name': '제품 제안', 'goal': '공간마다 놓일 대표 제품'},
         {'key': 'case', 'name': '유관 사례', 'goal': '같은 업종의 도입사례'}]
SAMPLE_PLAN = {
    'requirement': {'text': 'B 버거는 수도권 직영 50개 매장의 메뉴판을 디지털 메뉴보드로 바꾸려 한다. 드라이브스루 매장은 없다.', 'customer': 'B 버거', 'industry': 'F&B',
                    'products': ['스마트 사이니지 QM65C'], 'solutions': ['VXT']},
    'sample': {'title': 'F&B 프랜차이즈 · 전국 매장 디지털 메뉴보드 전환', 'customer': 'A 커피', 'situation': '전국 300여 개 매장이 인쇄 메뉴판을 쓰고 있다.'},
    'swaps': [{'from': '스마트 사이니지 QM55C', 'to': '스마트 사이니지 QM65C'}],
    'sheets': [{'id': 'a', 'part': '현황', 'text': '전국 320개 매장 · 메뉴 교체에 평균 9일'}, {'id': 'b', 'part': '공간', 'text': '드라이브스루(DT) 매장 외부 메뉴보드'}],
}
SAMPLE_PATCH = {
    'requirement': {'text': SAMPLE_PLAN['requirement']['text'], 'customer': 'B 버거', 'industry': 'F&B', 'title': 'B 버거 디지털 메뉴보드 전환 제안'},
    'sample': {'title': SAMPLE_PLAN['sample']['title'], 'customer': 'A 커피', 'names': ['A 커피']}, 'part': '구성 · 물량', 'sheet': '320개 매장을 세 가지 표준 패키지로',
    'cells': [{'i': 1, 'text': '320개 매장을 세 가지 표준 패키지로', 'max': 30}, {'i': 2, 'text': '스마트 사이니지 메뉴보드 558대 · 매장당 3면 구성', 'max': 40}],
}
ENTRIES = ('brief', 'revise', 'recommend', *chat_logic.WIDER, 'file', 'ask_deck_use', 'use_deck', 'use_content', 'others')
DECISION_API = 'POST {base}/systemone — {model, state, questions}'
TO_LLM = {'llm': True}   # the reading of a decision answer the step does not use: it goes on to its LLM branch


class Call:
    """One model call of a step: what is sent (``by`` decision: state · questions | llm: system · prompt · schema) and how the real code
    reads the answer (``read``: the model's answer → {out: what the step takes from it} | {llm: True} | {problem: why it is refused})."""

    def __init__(self, by: str, stage: str, read: Callable[[Any], dict], *, title: str = '', state: Any = None, questions: Optional[dict] = None,
                 prompt: str = '', schema: Optional[dict] = None) -> None:
        self.by, self.stage, self.read, self.title = by, stage, read, title
        self.state, self.questions, self.prompt, self.schema = state, questions, prompt, schema

    def shown(self, settings: Any) -> dict:
        out: Dict[str, Any] = {'by': self.by, 'stage': self.stage, **({'title': self.title} if self.title else {})}
        if self.by == 'decision':
            from .poc.layout_trace import QUESTION_TYPES   # the definitions the layout page shows (one wording for both pages)
            used = list(dict.fromkeys(q['type'] for q in self.questions.values()))
            return {**out, 'api': DECISION_API, 'model': _decision_model(settings, self.stage), 'state': self.state, 'questions': self.questions,
                    'question_types': {t: QUESTION_TYPES[t] for t in used if t in QUESTION_TYPES}}
        call = pc.LLM_CALLS[self.stage]
        return {**out, 'model': _llm_model(settings, call['tier']), 'temperature': call['temperature'], 'max_output_tokens': call['max_output_tokens'],
                **({'system': chat_logic.current()['system']} if call['system'] else {}), 'prompt': self.prompt, 'schema': self.schema}


def _decision_client(settings: Any, task: str) -> Any:
    try:
        from .llm import decision as dm
    except ImportError:
        return None
    return dm.get_decision(settings, task)


def _decision_model(settings: Any, task: str) -> str:
    client = _decision_client(settings, task)
    return str(getattr(client, 'model', '') or '') if client is not None else ''


def _llm_model(settings: Any, tier: str) -> str:
    try:
        return str(pc.require_provider(settings, 'llm').model_for(tier or 'default') or '')
    except Exception:   # no provider configured: the input is still shown
        return ''


def _turn(entry: str, custom: Optional[dict] = None) -> pc.Turn:
    if custom:   # a kind the admin added: someone asking just that
        return wide.Turn({'message': custom['label'] + ' 알려 주세요.', 'stage': 'intake'})
    return wide.Turn(dict(TURNS[entry]))


def _told(turn: pc.Turn, value: dict, route: Optional[dict]) -> dict:
    """What a turn's answer comes to — through the same end as a real turn (``finish``)."""
    result = pc.finish(turn, value, route, {'route': '', 'reply': ''})
    return {'out': {k: result[k] for k in ('action', 'intent', 'file_kind', 'reply', 'customer', 'title') if result.get(k) and result[k] != 'none'}}


def _route(turn: pc.Turn) -> List[Call]:
    """Both branches of one turn's judgment — the decision model's question and the LLM's ask (none when nothing is left to judge)."""
    if pc.only_route(turn):
        return []
    state, questions = pc.route_questions(turn)

    def decided(answers: Any) -> dict:
        route = pc.route_read(turn, answers if isinstance(answers, dict) else {})
        return {'out': {k: v for k, v in route.items() if v != 'none'}} if route else dict(TO_LLM)

    def written(data: Any) -> dict:
        problem = pc.turn_problem(data, turn, False)
        return {'problem': problem} if problem else _told(turn, data, None)

    return [Call('decision', pc.TASK_ROUTE, decided, state=state, questions=questions),
            Call('llm', pc.STEP_ROUTE, written, prompt=pc.turn_prompt(turn, None), schema=pc.reply_schema(turn, False))]


def _reply(turn: pc.Turn, action: str, file_kind: str = 'none', title: str = '') -> List[Call]:
    """The LLM's ask once the route is known (it writes the reply · reads customer and title)."""
    route = {'action': action, 'file_kind': file_kind}
    if pc._written(turn, route):
        return []

    def written(data: Any) -> dict:
        problem = pc.turn_problem(data, turn, True, action)
        return {'problem': problem} if problem else _told(turn, data, route)

    return [Call('llm', pc.STEP_REPLY, written, title=title, prompt=pc.turn_prompt(turn, route), schema=pc.reply_schema(turn, True, action))]


def _checked(rows: Any, problem: str, name: str) -> dict:
    return {'problem': problem} if problem else {'out': {name: rows}}


def calls(entry: str, preview: str, custom_key: str = '') -> List[Call]:
    """The model calls of one step, built by the real code from an example input."""
    logic = chat_logic.current()
    custom = next((c for c in logic['custom'] if c['key'] == custom_key), None) if custom_key else None
    if (custom_key and not custom) or (not custom and entry not in ENTRIES):
        raise BadRequest('그 종류를 찾지 못했습니다.')
    if preview == 'route':
        return _route(_turn(entry, custom))
    if preview == 'reply':
        return _reply(_turn(entry, custom), custom['key'] if custom else entry)
    if preview == 'file_kind':
        return _route(_turn('file'))
    if preview == 'file_answer':
        return _route(_turn('file_answer'))
    if preview == 'file_reply':   # after 「예」 — once for each kind of file the chat takes
        out: List[Call] = []
        for kind, file in (('requirements', RFP), ('proposal', DECK_FILE)):
            turn = pc.Turn({'message': '', 'stage': 'intake', 'intent': 'file_yes', 'pending': {'kind': 'file', 'file_kind': kind, 'files': [file]}})
            out += _reply(turn, 'file_yes', kind, logic['files'][kind]['name'])
        return out
    if preview == 'recommend_pick':
        payload = pc.parse_recommend(RECOMMEND)
        state, questions = pc.recommend_questions(payload)
        prompt, schema = pc.recommend_request(payload)

        def picked(answers: Any) -> dict:
            chosen = pc.picks_read(payload, answers if isinstance(answers, dict) else {})
            return {'out': {'picks': chosen}} if chosen is not None else dict(TO_LLM)

        def written(data: Any) -> dict:
            picks, reply, problem = pc.recommend_problem(data, payload)
            return {'problem': problem} if problem else {'out': {'picks': picks, 'reply': reply}}

        return [Call('decision', pc.TASK_RECOMMEND, picked, state=state, questions=questions), Call('llm', pc.STEP_RECOMMEND, written, prompt=prompt, schema=schema)]
    if preview == 'recommend_why':   # what the decision model picked, written up — and what is said when nothing fits
        payload = pc.parse_recommend(RECOMMEND)
        out = []
        for title, chosen in (('고른 것', ['product:qm55c', 'solution:magicinfo']), ('맞는 것 없음', [])):
            prompt, schema = pc.reasons_request(payload, chosen)

            def written(data: Any, chosen: List[str] = chosen) -> dict:
                data = data if isinstance(data, dict) else {}
                picks, reply, problem = pc.recommend_problem({'picks': [{'ref': ref, 'why': data.get(f'w{i + 1}')} for i, ref in enumerate(chosen)], 'reply': data.get('reply')}, payload)
                return {'problem': problem} if problem else {'out': {'picks': picks, 'reply': reply}}

            out.append(Call('llm', pc.STEP_RECOMMEND_WHY, written, title=title, prompt=prompt, schema=schema))
        return out
    if preview in ('knowledge_kind', 'knowledge_facts'):
        slides = pc.parse_deck_knowledge({'slides': SLIDES})['slides']

        def read(data: Any) -> dict:
            return _checked(*pc.knowledge_problem(data, slides), 'slides')

        if preview == 'knowledge_facts':   # the kinds are already chosen (Decision): the LLM keeps them and reads the facts · names
            prompt, schema = pc.knowledge_request([{**s, 'kind': KINDS[s['n']]} for s in slides], True)
            return [Call('llm', pc.STEP_KNOWLEDGE, read, prompt=prompt, schema=schema)]
        state, questions = pc.kind_questions(slides)
        prompt, schema = pc.knowledge_request(slides, False)

        def kinds(answers: Any) -> dict:
            found = pc.kinds_read(slides, answers if isinstance(answers, dict) else {})
            return {'out': {'kinds': {str(n): kind for n, kind in found.items()}, 'left_to_llm': [s['n'] for s in slides if s['n'] not in found]}} if found else dict(TO_LLM)

        return [Call('decision', pc.TASK_KNOWLEDGE, kinds, state=state, questions=questions), Call('llm', pc.STEP_KNOWLEDGE, read, prompt=prompt, schema=schema)]
    if preview == 'deck_plan':
        payload = pc.parse_deck_plan({'parts': PARTS, 'slides': SLIDES})
        parts, slides = payload['parts'], payload['slides']
        keys, numbers = [p['key'] for p in parts], [s['n'] for s in slides]
        state, questions = pc.deck_questions(parts, slides)
        prompt, schema = pc.deck_request(parts, slides, slides)
        return [Call('decision', pc.TASK_DECK, lambda answers: _checked(*pc.deck_problem({'slides': pc.deck_read(numbers, answers if isinstance(answers, dict) else {})}, numbers, keys), 'slides'),
                     state=state, questions=questions),
                Call('llm', pc.STEP_DECK, lambda data: _checked(*pc.deck_problem(data, numbers, keys), 'slides'), prompt=prompt, schema=schema)]
    if preview == 'sample_plan':
        plan = pc.parse_sample_plan(SAMPLE_PLAN)
        ids = [s['id'] for s in plan['sheets']]
        state, questions = pc.sample_questions(plan)
        prompt, schema = pc.sample_request(plan)
        return [Call('decision', pc.TASK_SAMPLE, lambda answers: _checked(*pc.sample_problem({'update': pc.sample_read(plan, answers if isinstance(answers, dict) else {})}, ids), 'update'),
                     state=state, questions=questions),
                Call('llm', pc.STEP_SAMPLE, lambda data: _checked(*pc.sample_problem(data, ids), 'update'), prompt=prompt, schema=schema)]
    if preview == 'sample_patch':
        patch = pc.parse_sample_patch({**SAMPLE_PATCH, 'scope': 'facts'})
        rule, base, answer, schema = pc.patch_request(patch)

        def judged(data: Any) -> dict:
            rows = pc.judge_answer(data, patch['cells'], second_look=not patch['sample']['generic'], **pc.patch_rules(patch))
            return {'out': {'cells': [{'i': c['i'], **({'problem': rows[c['i']].problem} if rows[c['i']].problem else {'text': rows[c['i']].text})} for c in patch['cells']]}}

        return [Call('llm', pc.STEP_PATCH, judged, prompt=pc.patch_prompt(rule, base, answer, patch['cells']), schema=schema)]
    raise BadRequest('이 단계에는 모델 입력이 없습니다.')


def model_inputs(entry: str, preview: str, custom_key: str = '', settings: Any = None) -> List[dict]:
    """What the step sends to a model, call by call → ``[{by, stage, title?, model, state · questions · question_types | system · prompt · schema · …}]``."""
    settings = settings or pc.get_settings()
    return [call.shown(settings) for call in calls(entry, preview, custom_key)]


def run(entry: str, preview: str, index: Any, custom_key: str = '', settings: Any = None) -> dict:
    """One of the step's calls, asked for real → ``{by, stage, model, ms, answers | data, outcome}`` or ``{…, error}``.
    ``outcome`` is the real code's reading of the answer: ``{out}`` · ``{llm: True}`` (the step goes on to its LLM branch) · ``{problem}``."""
    listed = calls(entry, preview, custom_key)
    if type(index) is not int or not 0 <= index < len(listed):
        raise BadRequest('그 호출을 찾지 못했습니다.')
    call = listed[index]
    settings = settings or pc.get_settings()
    out: Dict[str, Any] = {'by': call.by, 'stage': call.stage}
    started = time.time()
    try:
        if call.by == 'decision':
            client = _decision_client(settings, call.stage)
            if client is None:
                return {**out, 'error': 'Decision 모델이 연결되어 있지 않습니다.'}
            result = client.ask(stage=call.stage, state=call.state, questions=call.questions)
            raw, key = result.answers, 'answers'
            out['model'] = str(getattr(result, 'model', None) or getattr(client, 'model', '') or '')
        else:
            result = pc.ask_llm(pc.require_provider(settings, 'llm'), call.stage, call.prompt, call.schema)
            raw, key = result.data, 'data'
            out['model'] = str(getattr(result, 'model', '') or '')
    except ProviderError as exc:
        return {**out, 'ms': int((time.time() - started) * 1000), 'error': str(getattr(pc.from_provider(call.stage, exc), 'message', '') or exc)[:300]}
    except (ModelFailure, Unavailable, ValueError) as exc:
        return {**out, 'ms': int((time.time() - started) * 1000), 'error': str(getattr(exc, 'message', '') or exc)[:300]}
    return {**out, 'ms': int((time.time() - started) * 1000), key: raw, 'outcome': call.read(raw)}


# ---- 시험: 발화 하나가 어느 종류로 가는지 — 상황마다 그 턴이 놓이는 자리
SITUATIONS: Dict[str, dict] = {
    'intake': {'stage': 'intake'},
    'ready': {'stage': 'ready', 'context': GATHERED},
    'done': {'stage': 'done', 'context': COMPOSED},
    'file': {'stage': 'intake', 'pending': {'kind': 'file', 'file_kind': 'requirements', 'files': [RFP]}},
    'deck_use': {'stage': 'intake', 'pending': {'kind': 'deck_use'}, 'context': LOADED},
}


def try_turn(message: Any, situation: Any, settings: Any = None) -> dict:
    """Run one utterance for real: where it is routed (who judged it · the decision model's confidence per kind) and what is answered.
    The reply needs the LLM unless the kind's answer is a fixed sentence; when the LLM cannot answer, the route is still reported."""
    if not isinstance(message, str) or not message.strip() or len(message) > pc.MAX_MESSAGE:
        raise BadRequest('시험할 말을 적어 주세요.')
    if situation not in SITUATIONS:
        raise BadRequest('상황이 올바르지 않습니다.')
    settings = settings or pc.get_settings()
    logic = chat_logic.current()
    turn = wide.Turn({'message': message.strip(), **SITUATIONS[situation]})
    options = turn.options()
    out: dict = {'options': options, 'floor': logic['floors']['route']}
    client = pc.decision_client(settings, pc.TASK_ROUTE, 'route')   # None: the Decision branch is switched off (or no decision model)
    if client is not None and len(options) > 1:   # what the decision model thinks of every kind (the same question the turn asks)
        try:
            state, questions = pc.route_questions(turn)
            answer = client.ask(stage=pc.TASK_ROUTE, state=state, questions=questions).answers.get('action') or {}
            out['decision'] = {'choice': answer.get('choice'), 'confidence': answer.get('confidence'), 'probabilities': answer.get('probabilities') or {},
                               'model': str(getattr(client, 'model', '') or '')}
        except (ProviderError, ValueError) as exc:
            out['decision'] = {'error': str(exc)[:200]}
    try:
        result = pc.answer_turn(turn, settings)
        out.update(action=result.get('intent') or result['action'], reply=result['reply'], by=result['branch']['route'], reply_by=result['branch']['reply'],
                   model=result['model'].get('route') or '')
    except (ModelFailure, Unavailable) as exc:
        # the LLM could not answer (no key · no credits …): the decision model's own judgment still tells where the turn goes
        choice = (out.get('decision') or {}).get('choice')
        confident = isinstance((out.get('decision') or {}).get('confidence'), (int, float)) and out['decision']['confidence'] >= out['floor']
        if choice in options and confident:
            out.update(action=choice, by='decision', model=out['decision'].get('model', ''), reply='', reply_by='llm')
        out['error'] = str(getattr(exc, 'message', '') or exc)[:200]
    return out
