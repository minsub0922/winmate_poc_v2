"""채팅 로직 관리 API — 관리자가 저장한 값이 실제 앱의 채팅 로직이 되고(다시 띄우지 않는다), 규칙에 맞지 않는 값 · 낡은 화면의 저장은 받지 않는다."""
from fastapi import FastAPI
from fastapi.testclient import TestClient

from admin.chat_logic import chat_logic_router
from admin.store import Store
from app.api import chat_actions
from app.api import chat_logic as logic
from app.api import proposal_chat as chat


def client(tmp_path, monkeypatch):
    monkeypatch.setenv('WINMATE_CHAT_LOGIC', str(tmp_path / 'chat_logic.json'))
    logic._CACHE['key'] = None
    store = Store(tmp_path / 'admin')
    app = FastAPI()
    app.include_router(chat_logic_router(lambda: store, lambda: 'tester'))
    app.include_router(chat.router)
    return TestClient(app), store


def test_the_page_gets_the_logic_its_defaults_and_what_can_be_set(tmp_path, monkeypatch):
    http, _ = client(tmp_path, monkeypatch)
    view = http.get('/api/chat-logic').json()
    assert view['logic'] == view['defaults'] and view['meta']['rev'] == 0 and view['meta']['changed'] == []
    paths = {f['path'] for f in view['fields']}
    assert {'system', 'intents.others.text', 'intents.others.button_label', 'files.confirm', 'start.greetings', 'tasks.recommend.fit', 'custom'} <= paths
    keys = [e['key'] for e in view['outline']]
    wider = ['composing', 'sample_search', 'dss_edit', 'improve', 'layout_choice', 'recompose', 'market_research', 'history_search']
    assert keys == ['common', 'start', 'brief', 'revise', 'recommend', *wider, 'file', 'ask_deck_use', 'use_deck', 'use_content', 'others']
    others = next(e for e in view['outline'] if e['key'] == 'others')
    assert [s['name'] for s in others['flow']] == ['판단', '답 문장', '버튼', '사용자님의 목소리'] and others['flow'][1]['fields'] == ['intents.others.text']
    # 라우팅 종류마다 스위치 · 두 분기가 있는 단계는 분기마다의 값(Decision: 그 분기를 쓰는가 · 문턱 / LLM: 지시)
    assert [e.get('toggle') for e in view['outline'][2:]] == ['intents.brief.on', 'intents.revise.on', 'intents.recommend.on', *(f'intents.{key}.on' for key in wider), 'files.on', 'intents.ask_deck_use.on',
                                                             'intents.use_deck.on', 'intents.use_content.on', 'intents.others.on']
    judge = others['flow'][0]
    assert judge['by'] == 'decision' and judge['fields'] == ['intents.others.when'] and judge['preview'] == 'route'
    assert judge['branches'] == {'decision': {'switch': 'branch.route', 'fields': ['floors.route']}, 'llm': {'fields': ['system']}}
    assert view['logic']['branch'] == {'route': True, 'recommend': True, 'knowledge': True, 'deck_plan': True, 'sample_plan': True}
    assert [s['name'] for s in view['custom_flow']] == ['판단', '답'] and 'branches' in view['custom_flow'][0]


def test_a_save_is_what_the_app_runs_on_next(tmp_path, monkeypatch):
    http, store = client(tmp_path, monkeypatch)
    view = http.get('/api/chat-logic').json()
    doc = view['logic']
    doc['intents']['others']['text'] = '지금은 도와드릴 수 없어요.'
    doc['intents']['others']['button_label'] = '개발팀에 요청'
    doc['intents']['recommend']['on'] = False
    doc['custom'] = [{'key': 'c_guide', 'label': '사용법', 'on': True, 'when': '화면을 어떻게 쓰는지 물었다', 'mode': 'fixed', 'text': '왼쪽 위에서 시작해요.', 'button': False}]
    saved = http.put('/api/chat-logic', json={'logic': doc, 'rev': 0, 'confirmed': True})
    assert saved.status_code == 200, saved.text
    out = saved.json()
    assert out['meta']['rev'] == 1 and out['meta']['by'] == 'tester' and out['meta']['changed'] == ['custom', 'intents.others.button_label', 'intents.others.text', 'intents.recommend.on']
    # the app (same process, no restart): the web's view, the routes a turn may take, the fixed sentence
    app_view = http.get('/api/proposal-chat/logic').json()
    assert app_view['others']['button_label'] == '개발팀에 요청' and app_view['recommend']['on'] is False and app_view['custom'] == [{'key': 'c_guide', 'button': False}]
    assert chat.Turn({'message': '안녕', 'stage': 'intake'}).options() == ['brief', 'c_guide', 'others']
    assert chat.fixed_reply(chat.Turn({'message': '안녕'}), {'action': 'others', 'file_kind': 'none'}) == '지금은 도와드릴 수 없어요.'
    events = [e for e in store.events(20) if e['action'].startswith('chat-logic.')] if hasattr(store, 'events') else None
    assert events is None or events[0]['action'] == 'chat-logic.update'
    # 기본값으로
    back = http.request('DELETE', '/api/chat-logic', json={'rev': 1, 'confirmed': True}).json()
    assert back['meta']['changed'] == [] and back['logic'] == back['defaults'] and back['meta']['rev'] == 2
    assert chat.Turn({'message': '안녕', 'stage': 'intake'}).options() == ['brief', 'recommend', 'others']


def test_what_breaks_a_rule_or_comes_from_a_stale_page_is_refused(tmp_path, monkeypatch):
    http, _ = client(tmp_path, monkeypatch)
    doc = http.get('/api/chat-logic').json()['logic']
    bad = {**doc, 'files': {**doc['files'], 'confirm': '맞나요?'}, 'intents': {**doc['intents'], 'others': {**doc['intents']['others'], 'text': ''}}}
    refused = http.put('/api/chat-logic', json={'logic': bad, 'rev': 0, 'confirmed': True})
    assert refused.status_code == 422 and sorted(p['path'] for p in refused.json()['problems']) == ['files.confirm', 'intents.others.text']
    assert http.put('/api/chat-logic', json={'logic': doc, 'rev': 0}).status_code == 422                      # not confirmed
    assert http.put('/api/chat-logic', content=b'{nope', headers={'content-type': 'application/json'}).status_code == 422
    assert http.put('/api/chat-logic', json={'logic': doc, 'rev': 0, 'confirmed': True}).status_code == 200
    stale = http.put('/api/chat-logic', json={'logic': doc, 'rev': 0, 'confirmed': True})                      # another window saved first
    assert stale.status_code == 409 and '다시 불러온' in stale.json()['detail']
    assert http.get('/api/chat-logic').json()['logic'] == doc


def test_the_wider_kinds_are_edited_like_the_others(tmp_path, monkeypatch):
    """/v2/turn 이 더 고를 수 있는 일(chat_logic.WIDER)도 판단 기준 · 스위치를 같은 자리에서 고치고, 앱의 다음 턴이 그대로 따른다."""
    http, _ = client(tmp_path, monkeypatch)
    doc = http.get('/api/chat-logic').json()['logic']
    turn = lambda: chat_actions.Turn({'message': '3쪽을 더 간결하게', 'stage': 'done', 'context': {'improvement_targets': [{'title': '도입 사례'}]}}).options()
    assert {'improve', 'layout_choice', 'recompose', 'market_research', 'history_search'} <= set(turn())
    doc['intents']['improve']['when'] = '초안: 장을 고쳐 달라는 말'
    doc['intents']['market_research']['on'] = False
    asked = http.post('/api/chat-logic/preview', json={'logic': doc, 'entry': 'improve', 'preview': 'route'}).json()['calls']
    assert asked[0]['questions']['action']['criteria']['improve'] == '초안: 장을 고쳐 달라는 말'
    saved = http.put('/api/chat-logic', json={'logic': doc, 'rev': 0, 'confirmed': True}).json()
    assert saved['meta']['changed'] == ['intents.improve.when', 'intents.market_research.on']
    assert logic.current()['intents']['improve']['when'] == '초안: 장을 고쳐 달라는 말' and 'market_research' not in turn()
    assert '시장 자료 찾기' not in http.get('/api/proposal-chat/logic').json()['available_tasks']


def test_model_input_and_try_run_on_the_unsaved_draft(tmp_path, monkeypatch):
    from types import SimpleNamespace
    from app.api.llm import decision as dm
    from app.api.poc.settings import DECISION_TASKS
    from app.tests.test_proposal_chat import FakeDecision, FakeProvider
    http, _ = client(tmp_path, monkeypatch)
    view = http.get('/api/chat-logic').json()
    draft = view['logic']
    draft['intents']['others']['when'] = '초안: 그 밖의 말'
    draft['intents']['others']['text'] = '초안의 답 문장'
    draft['system'] = '초안의 공통 지시'
    draft['custom'] = [{'key': 'c_guide', 'label': '사용법', 'on': True, 'when': '사용법을 물었다', 'mode': 'fixed', 'text': '왼쪽 위에서 시작해요.', 'button': False}]
    # 모델 입력: 실제 코드가 초안으로 만든 것 — Decision 의 질문과 LLM 의 프롬프트(모델은 부르지 않는다)
    steps = {(e['key'], s['name']): s['preview'] for e in view['outline'] for s in e['flow'] if s.get('preview')}
    assert steps[('others', '판단')] == 'route' and steps[('recommend', '고르기')] == 'recommend_pick' and ('others', '답 문장') not in steps
    calls = http.post('/api/chat-logic/preview', json={'logic': draft, 'entry': 'others', 'preview': 'route'}).json()['calls']
    assert [(c['by'], c['stage']) for c in calls] == [('decision', 'chat.route'), ('llm', 'chat:route')]
    assert calls[0]['questions']['action']['criteria']['others'] == '초안: 그 밖의 말' and calls[0]['questions']['action']['criteria']['c_guide'] == '사용법을 물었다'
    assert calls[1]['system'] == '초안의 공통 지시' and '- others: 초안: 그 밖의 말' in calls[1]['prompt'] and calls[1]['schema']['properties']['action']['enum'] == ['brief', 'recommend', 'sample_search', 'market_research', 'history_search', 'c_guide', 'others']
    # Decision 의 입력: question_type 과 그 뜻 · 지시 · 보기 · state · 부르는 곳 / LLM 의 입력: 호출 값도
    assert calls[0]['questions']['action']['type'] == 'choice' and list(calls[0]['question_types']) == ['choice'] and 'probabilities' in calls[0]['question_types']['choice']
    assert calls[0]['api'].startswith('POST {base}/systemone') and calls[0]['state']['user_message'] == '오늘 날씨 어때요?'
    assert (calls[1]['temperature'], calls[1]['max_output_tokens']) == (.3, chat.TURN_TOKENS)
    types = {}
    for (entry, _name), kind in steps.items():
        for c in http.post('/api/chat-logic/preview', json={'logic': draft, 'entry': entry, 'preview': kind}).json()['calls']:
            types.update(c.get('question_types') or {})
    assert sorted(types) == ['choice', 'noul', 'score']   # 장을 고르는 choice · 맞는 정도 score · 뺄 장인가 noul
    titled = http.post('/api/chat-logic/preview', json={'logic': draft, 'entry': 'file', 'preview': 'file_reply'}).json()['calls']
    assert [c['title'] for c in titled] == ['요구서', '제안서']
    for (entry, _name), kind in steps.items():   # every step that offers it answers
        out = http.post('/api/chat-logic/preview', json={'logic': draft, 'entry': entry, 'preview': kind})
        assert out.status_code == 200 and out.json()['calls'], (entry, kind)
    assert http.post('/api/chat-logic/preview', json={'logic': draft, 'entry': 'custom', 'preview': 'route', 'custom': 'c_guide'}).json()['calls'][0]['state']['user_message']
    assert http.post('/api/chat-logic/preview', json={'logic': draft, 'entry': 'others', 'preview': 'nope'}).status_code == 422
    bad = {**draft, 'files': {**draft['files'], 'confirm': '맞나요?'}}
    refused = http.post('/api/chat-logic/preview', json={'logic': bad, 'entry': 'others', 'preview': 'route'})
    assert refused.status_code == 422 and refused.json()['problems'][0]['path'] == 'files.confirm'
    # 시험: 발화 하나를 초안으로 — 어느 종류로 가는지 · 누가 판단했는지(Decision 의 확신) · 답
    monkeypatch.setattr(chat, 'get_settings', lambda: SimpleNamespace())
    provider = FakeProvider({'customer': '', 'title': '', 'reply': '정리해서 보여 드릴게요.'})
    monkeypatch.setattr(chat, 'require_provider', lambda settings, feature: provider)
    try:
        dm.set_decision_override(FakeDecision({'action': ('others', .91)}), tasks=list(DECISION_TASKS))
        out = http.post('/api/chat-logic/try', json={'logic': draft, 'message': '오늘 날씨 어때', 'situation': 'intake'}).json()
        assert (out['action'], out['by'], out['reply'], out['reply_by']) == ('others', 'decision', '초안의 답 문장', 'fixed')
        assert out['options'] == ['brief', 'recommend', 'sample_search', 'market_research', 'history_search', 'c_guide', 'others'] and out['decision']['choice'] == 'others' and out['decision']['confidence'] == .91
        dm.set_decision_override(FakeDecision({'action': ('c_guide', .88)}), tasks=list(DECISION_TASKS))
        out = http.post('/api/chat-logic/try', json={'logic': draft, 'message': '어떻게 써요?', 'situation': 'ready'}).json()
        assert (out['action'], out['reply'], out['options'][0]) == ('c_guide', '왼쪽 위에서 시작해요.', 'revise')
        dm.set_decision_override(FakeDecision({'action': ('use_content', .9)}), tasks=list(DECISION_TASKS))
        out = http.post('/api/chat-logic/try', json={'logic': draft, 'message': '내용만 참고해 줘', 'situation': 'deck_use'}).json()
        assert (out['action'], out['by'], out['reply'], out['reply_by']) == ('use_content', 'decision', '정리해서 보여 드릴게요.', 'llm')
        assert provider.calls[0]['system'] == '초안의 공통 지시'
    finally:
        dm.set_decision_override(clear=True)
    assert http.post('/api/chat-logic/try', json={'logic': draft, 'message': '', 'situation': 'intake'}).status_code == 422
    assert http.post('/api/chat-logic/try', json={'logic': draft, 'message': '안녕', 'situation': 'nope'}).status_code == 422
    # 아무것도 저장되지 않았다
    after = http.get('/api/chat-logic').json()
    assert after['meta']['rev'] == 0 and after['logic'] == after['defaults']


def test_a_step_call_is_run_for_real_on_the_draft(tmp_path, monkeypatch):
    """결과 — 분기의 호출 하나를 돌린다: 모델의 답 그대로와, 실제 코드가 그 답에서 읽은 것(문턱에 못 미치면 LLM 분기로)."""
    from types import SimpleNamespace
    from app.api.llm import decision as dm
    from app.api.poc.provider import ProviderError
    from app.api.poc.settings import DECISION_TASKS
    from app.tests.test_proposal_chat import FakeDecision, FakeProvider
    http, _ = client(tmp_path, monkeypatch)
    draft = http.get('/api/chat-logic').json()['logic']
    monkeypatch.setattr(chat, 'get_settings', lambda: SimpleNamespace())
    run = lambda **body: http.post('/api/chat-logic/run', json={'logic': draft, **body})   # noqa: E731
    try:
        decision = FakeDecision({'action': ('brief', .9)})
        dm.set_decision_override(decision, tasks=list(DECISION_TASKS))
        out = run(entry='brief', preview='route', index=0).json()
        assert (out['by'], out['stage'], out['model']) == ('decision', 'chat.route', 'fake-decision')
        assert out['answers']['action'] == {'type': 'choice', 'choice': 'brief', 'confidence': .9, 'probabilities': {'brief': .9}} and out['outcome'] == {'out': {'action': 'brief'}}
        assert decision.asked[0]['state']['user_message'].startswith('A 커피가 전국 320개 매장')
        draft['floors']['route'] = .95   # 저장하지 않은 문턱: 같은 답이 이제 문턱에 못 미친다 → LLM 분기로
        assert run(entry='brief', preview='route', index=0).json()['outcome'] == {'llm': True}
        draft['floors']['route'] = .55
        draft['branch']['route'] = False   # 분기를 꺼 두어도 그 분기가 무엇이라 답하는지는 본다
        assert run(entry='brief', preview='route', index=0).json()['outcome'] == {'out': {'action': 'brief'}}
        dm.set_decision_override(FakeDecision({'c0': 2.9, 'c1': 2.4, 'c2': 0.2}), tasks=list(DECISION_TASKS))
        out = run(entry='recommend', preview='recommend_pick', index=0).json()
        assert out['answers']['c0']['score'] == 2.9 and out['outcome'] == {'out': {'picks': ['product:qm55c', 'solution:magicinfo']}}
        dm.set_decision_override(FakeDecision(lambda qid, q: .9 if qid == 'q1' else .1), tasks=list(DECISION_TASKS))
        out = run(entry='brief', preview='sample_plan', index=0).json()
        assert out['answers']['q1'] == {'type': 'noul', 'noul': .9} and [u['id'] for u in out['outcome']['out']['update']] == ['b']
        dm.set_decision_override(FakeDecision({'s1': ('other', .9), 's2': ('customer', .9), 's3': ('offering', .3), 's4': ('case', .9)}), tasks=list(DECISION_TASKS))
        out = run(entry='use_content', preview='knowledge_kind', index=0).json()
        assert out['outcome'] == {'out': {'kinds': {'1': 'other', '2': 'customer', '4': 'case'}, 'left_to_llm': [3]}}
        # LLM 분기: 같은 호출(지시 · 호출 값)로 묻고, 답은 실제 검증을 거친다
        provider = FakeProvider({'action': 'brief', 'customer': 'A 커피', 'title': 'A 커피 메뉴보드 제안', 'reply': '정리해서 보여 드릴게요.'}, {'action': 'nope', 'customer': '', 'title': '', 'reply': 'x'},
                                {'picks': [{'ref': 'product:qm55c', 'why': '로비 안내 화면'}], 'reply': '로비에 맞는 것을 골랐어요.'}, ProviderError('http_402', '크레딧이 없습니다.'))
        monkeypatch.setattr(chat, 'require_provider', lambda settings, feature: provider)
        out = run(entry='brief', preview='route', index=1).json()
        assert (out['by'], out['model'], out['data']['action']) == ('llm', 'fake-llm', 'brief')
        assert out['outcome'] == {'out': {'action': 'brief', 'reply': '정리해서 보여 드릴게요.', 'customer': 'A 커피', 'title': 'A 커피 메뉴보드 제안'}}
        assert (provider.calls[0]['stage'], provider.calls[0]['system'], provider.calls[0]['temperature']) == ('chat:route', draft['system'], .3)
        assert 'action은' in run(entry='brief', preview='route', index=1).json()['outcome']['problem']   # 형식이 어긋난 답은 거절한 이유를 본다
        out = run(entry='recommend', preview='recommend_pick', index=1).json()
        assert out['outcome'] == {'out': {'picks': [{'ref': 'product:qm55c', 'why': '로비 안내 화면'}], 'reply': '로비에 맞는 것을 골랐어요.'}}
        failed = run(entry='brief', preview='reply', index=0).json()   # 모델을 쓸 수 없으면 그 까닭
        assert failed['by'] == 'llm' and failed['error'] and 'outcome' not in failed
        dm.set_decision_override(None, tasks=None)
        assert run(entry='brief', preview='route', index=0).json()['error'] == 'Decision 모델이 연결되어 있지 않습니다.'
    finally:
        dm.set_decision_override(clear=True)
    assert run(entry='brief', preview='route', index=5).status_code == 422 and run(entry='brief', preview='route', index='0').status_code == 422
    assert http.get('/api/chat-logic').json()['meta']['rev'] == 0   # 아무것도 저장되지 않았다


def test_a_switch_is_saved_at_once_without_the_rest_of_the_draft(tmp_path, monkeypatch):
    """목록의 켜기 · 끄기 — 그 값만 바로 저장되고 앱이 다음 요청부터 따른다(화면의 다른 초안 값은 저장되지 않는다)."""
    http, store = client(tmp_path, monkeypatch)
    flip = lambda path, on, rev: http.post('/api/chat-logic/switch', json={'path': path, 'on': on, 'rev': rev, 'confirmed': True})   # noqa: E731
    stamp = http.get('/api/proposal-chat/logic').json()['stamp']
    out = flip('intents.recommend.on', False, 0)
    assert out.status_code == 200 and out.json()['meta']['rev'] == 1 and out.json()['meta']['changed'] == ['intents.recommend.on'] and out.json()['logic']['intents']['recommend']['on'] is False
    assert chat.Turn({'message': '안녕', 'stage': 'intake'}).options() == ['brief', 'others']
    app_view = http.get('/api/proposal-chat/logic', params={'have': stamp}).json()   # 열려 있는 대화가 되묻는다 — 바뀌었으니 새 값이 온다
    assert app_view['recommend']['on'] is False and app_view['stamp'] != stamp
    for path, rev in (('files.on', 1), ('intents.others.on', 2), ('intents.brief.on', 3)):
        assert flip(path, False, rev).status_code == 200
    assert chat.Turn({'message': '안녕', 'stage': 'intake'}).options() == ['others'] and http.get('/api/proposal-chat/logic').json()['attach'] is False
    assert flip('intents.brief.on', True, 4).json()['meta']['changed'] == ['files.on', 'intents.others.on', 'intents.recommend.on']
    assert flip('intents.brief.on', False, 4).status_code == 409                       # 다른 창이 먼저 바꿨다
    assert flip('intents.others.text', True, 5).status_code == 422 and flip('custom.c_guide.on', False, 5).status_code == 422
    assert flip('branch.route', False, 5).json()['logic']['branch']['route'] is False   # 단계의 Decision 분기도 스위치다
    assert flip('branch.route', True, 6).json()['meta']['rev'] == 7
    assert http.post('/api/chat-logic/switch', json={'path': 'files.on', 'on': True, 'rev': 5}).status_code == 422   # 확인 없는 요청
    assert http.get('/api/chat-logic').json()['meta']['rev'] == 7
