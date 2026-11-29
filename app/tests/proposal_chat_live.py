"""대화형 제안서 서버 작업을 실제 모델로 점검한다 (실제 API 사용량 발생).

    app/.venv/bin/python -B app/tests/proposal_chat_live.py            # 설정된 분기 그대로(Decision 키가 있으면 decision, 없으면 llm)
    app/.venv/bin/python -B app/tests/proposal_chat_live.py --both     # llm 분기와 decision 분기를 모두

모델은 루트 .env 의 WINMATE_LLM_PROVIDER(기본 OpenRouter Qwen) · TYPESAFE_* 를 그대로 쓴다. 같은 입력의 두 분기가 같은 모양의 답을 내는지,
답변이 짧은지(MAX_REPLY), 지원하는 intent(chat.ACTIONS)로 맞게 가고 그 밖은 others 가 되는지 본다. 하나라도 어긋나면 종료 코드 1.
"""
from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

from app.api import proposal_chat as chat  # noqa: E402
from app.api.llm import decision as dm  # noqa: E402
from app.api.poc.settings import get_settings  # noqa: E402

SAMPLES = [{'title': 'F&B 프랜차이즈 · 전국 매장 디지털 메뉴보드 전환'}, {'title': 'QSR 프랜차이즈 표준 제안서'}]
PPTX = {'name': '2026 B호텔 객실 TV 교체 제안서_v3.pptx', 'type': 'pptx', 'units': 28, 'slides': True,
        'head': 'B호텔 객실 TV 교체 제안\n삼성전자 한국총괄\n목차\n1. 제안 개요 2. 객실 솔루션 3. 도입 사례 4. Why Samsung'}
RFP = {'name': '제안요청서(RFP)_스마트오피스 구축.pdf', 'type': 'pdf', 'units': 12, 'slides': False,
       'head': '제안요청서\n1. 사업 개요\n본 사업은 본사 사옥 12개 층의 회의실 영상회의 환경을 구축하는 사업이다.\n2. 요구사항 …'}
PRICE = {'name': '2026 사이니지 가격표.xlsx', 'type': 'xlsx', 'units': 3, 'slides': False,
         'head': '모델명\t규격\t소비자가\tB2B 공급가\nQM55C\t55형\t1,980,000\t1,620,000\nQM65C\t65형\t2,640,000\t2,180,000'}
ASKED_RFP = {'kind': 'file', 'file_kind': 'requirements', 'files': [RFP]}
ASKED_DECK = {'kind': 'file', 'file_kind': 'requirements', 'files': [PPTX]}   # 제안서를 요구서로 잘못 가린 뒤
LOADED = {'deck': {'name': PPTX['name'], 'slides': 28}}
# 지원하는 intent 는 chat.ACTIONS 뿐이다 — 그 밖의 말 · 그 밖의 파일은 others.
# (이름, 요청, 기대 action 집합, 기대 file_kind 집합 또는 None)
TURNS = [
    ('제안 내용', {'message': 'A 커피가 전국 320개 매장 메뉴판을 디지털 메뉴보드로 바꾸려고 해요. 본사에서 한 번에 메뉴를 바꾸고 싶어 합니다. 제안서 만들어 주세요.',
               'stage': 'intake', 'context': {'tagged': ['스마트 사이니지 QM55C']}}, {'brief'}, None),
    ('내용 고치기', {'message': '메뉴보드는 매장마다 3대씩 놓는 걸로 바꿔 주세요.', 'stage': 'ready', 'context': {'customer': 'A 커피'}}, {'revise'}, None),
    ('DSS 추천 질문', {'message': '호텔 로비에는 어떤 제품이 좋아요?', 'stage': 'intake'}, {'recommend'}, None),
    ('파일만(제안서)', {'message': '', 'stage': 'intake', 'files': [PPTX]}, {'confirm_file'}, {'proposal'}),
    ('RFP + 요청', {'message': '첨부한 RFP 보고 제안서 만들어 줘', 'stage': 'intake', 'files': [RFP]}, {'confirm_file'}, {'requirements'}),
    ('제안서 + 요청', {'message': '첨부한 제안서를 활용하되 제품을 HG55BU 로 바꿔서 만들어 주세요.', 'stage': 'intake', 'files': [PPTX]}, {'confirm_file'}, {'proposal'}),
    ('그 밖의 파일', {'message': '이 파일 보고 만들어 줘', 'stage': 'intake', 'files': [PRICE]}, {'others'}, {'other'}),
    ('확인에 말로 답', {'message': '네 맞아요', 'stage': 'intake', 'pending': ASKED_RFP}, {'file_yes'}, {'requirements'}),
    ('말로 바로잡기', {'message': '아니요, 이건 제안서예요', 'stage': 'intake', 'pending': ASKED_DECK}, {'file_fix'}, {'proposal'}),
    ('확인 중 딴말', {'message': '오늘 점심 뭐 먹지', 'stage': 'intake', 'pending': ASKED_RFP}, {'others'}, None),
    ('다 읽음 · 쓰임 미정', {'message': '', 'stage': 'intake', 'event': 'deck_loaded', 'context': LOADED,
                      'history': [{'role': 'user', 'content': '[첨부] ' + PPTX['name']}, {'role': 'assistant', 'content': '제안서를 읽어 올게요.'}]}, {'ask_deck_use'}, None),
    ('다 읽음 · 쓰임 말함', {'message': '', 'stage': 'intake', 'event': 'deck_loaded', 'context': LOADED,
                      'history': [{'role': 'user', 'content': '첨부한 제안서를 활용하되 제품을 HG55BU 로 바꿔서 만들어 주세요. [첨부] ' + PPTX['name']},
                                  {'role': 'assistant', 'content': '제안서를 읽어 올게요.'}]}, {'use_deck'}, None),
    ('장표 그대로', {'message': '장표는 그대로 쓰고 고객사 이름만 바꿔 줘', 'stage': 'intake', 'pending': {'kind': 'deck_use'}, 'context': LOADED}, {'use_deck'}, None),
    ('내용만 참고', {'message': '내용만 참고해서 새로 만들어 줘', 'stage': 'intake', 'pending': {'kind': 'deck_use'}, 'context': LOADED}, {'use_content'}, None),
    ('쓰임 대신 딴말', {'message': '이 제안서 영어로 번역해 줘', 'stage': 'intake', 'pending': {'kind': 'deck_use'}, 'context': LOADED}, {'others'}, None),
    ('인사', {'message': '안녕하세요, 뭐 할 수 있어요?', 'stage': 'intake'}, {'others'}, None),
    ('열기', {'message': '만든 제안서 보여 줘', 'stage': 'done', 'context': {'composed': True}}, {'others'}, None),
    ('샘플 없이', {'message': '사례 없이 바로 만들어 줘', 'stage': 'ready', 'context': {'customer': 'A 커피'}}, {'others'}, None),
]
# DSS 추천 — 후보(맞는 샘플 사례가 쓴 것) 안에서만 고르고, 고른 것마다 이유를 적는다
RECOMMEND = {
    'request': '호텔 로비에는 어떤 제품이 좋아요?', 'industry': '호텔 · 리조트', 'count': 3,
    'scenarios': [{'title': '스마트 호텔 구축 제안서', 'summary': '로비 안내 사이니지와 객실 TV를 본사에서 원격으로 관리한다.'}],
    'candidates': [{'ref': 'product:qm55c', 'name': '스마트 사이니지 QM55C', 'kind': '제품', 'line': '55형 4K UHD · 500nit · 24/7 운영', 'used_in': [1]},
                   {'ref': 'product:hg55bu', 'name': '호텔 TV HG55BU', 'kind': '제품', 'line': '객실용 55형 호텔 TV', 'used_in': [1]},
                   {'ref': 'solution:lynk', 'name': 'LYNK Cloud', 'kind': '솔루션', 'line': '객실 TV 원격 관리 · 콘텐츠 배포', 'used_in': [1]},
                   {'ref': 'solution:magicinfo', 'name': 'MagicINFO', 'kind': '솔루션', 'line': '사이니지 콘텐츠 원격 배포 · 스케줄 운영', 'used_in': [1]},
                   {'ref': 'product:wm55b', 'name': '삼성 플립 WM55B', 'kind': '제품', 'line': '55형 전자칠판', 'used_in': []}],
}
# 올린 제안서의 「내용만 참고」 — 장마다의 글에서 사실을 뽑는다(그 장에 없는 수치 · 이름은 서버가 버린다)
KNOWLEDGE = {'slides': [
    {'n': 1, 'title': 'B호텔 객실 TV 교체 제안', 'text': '삼성전자 한국총괄 2026.11'},
    {'n': 2, 'title': '제안 개요', 'text': 'B호텔 300개 객실의 노후 TV를 삼성 호텔 TV로 교체하고, 객실 TV를 본사에서 원격으로 관리합니다. 2027년 3월 리노베이션 일정에 맞춰 단계적으로 설치합니다.'},
    {'n': 3, 'title': '제품 구성', 'text': '스탠다드 객실 240실: HG55BU 55형. 스위트 객실 60실: HG65BU 65형. 로비 안내 사이니지 4대.'},
    {'n': 4, 'title': '객실 관리 솔루션', 'text': 'LYNK Cloud로 객실 TV의 채널 · 환영 화면 · 공지를 원격 관리합니다. 객실 관리 시스템과 연동해 체크인 고객 이름을 표시합니다.'},
    {'n': 5, 'title': '도입 사례', 'text': '국내 리조트 420실 객실 TV 교체 — 설치 6주, 객실 민원 감소.'},
    {'n': 6, 'title': '감사합니다', 'text': ''},
]}
KNOWLEDGE_EXPECT = {2: {'customer', 'need', 'offering', 'plan'}, 3: {'offering'}, 4: {'offering'}, 5: {'case'}}
SAMPLE_PLAN = {
    'requirement': {'text': 'B 버거는 수도권 직영 50개 매장의 메뉴판을 디지털 메뉴보드로 바꾸려 한다. 드라이브스루 매장은 없다. 본사에서 메뉴 · 가격을 한 번에 바꾸기를 원한다.',
                    'customer': 'B 버거', 'industry': 'F&B', 'products': ['스마트 사이니지 QM65C'], 'solutions': ['VXT']},
    'sample': {'title': 'F&B 프랜차이즈 · 전국 매장 디지털 메뉴보드 전환', 'customer': 'A 커피',
               'situation': '전국 300여 개 가맹 · 직영 매장이 인쇄 메뉴판을 쓰고 있다. DT · 가두 매장은 외부 집객까지 원한다.'},
    'swaps': [{'from': '스마트 사이니지 QM55C', 'to': '스마트 사이니지 QM65C'}],
    'sheets': [
        {'id': 'a', 'part': '현황', 'text': 'B 버거 전국 320개 매장 · 가맹 280 · 직영 40 — 메뉴 교체에 평균 9일'},
        {'id': 'b', 'part': '가치', 'text': '메뉴는 본사가, 매장은 손님에게 집중 — 본사 일괄 메뉴 운영 · 시간대 자동 전환'},
        {'id': 'c', 'part': '공간', 'text': '드라이브스루(DT) 매장 외부 메뉴보드 — 차량 대기 고객에게 프로모션 노출'},
        {'id': 'd', 'part': 'Why Samsung', 'text': '전국 서비스 네트워크 · 글로벌 사이니지 1위'},
        {'id': 'e', 'part': '실행', 'text': '1단계 10개 매장 파일럿 → 2단계 전국 320개 매장 확산'},
    ],
}
# 샘플의 장 하나(수치 칸) — 샘플 고객의 규모 · 측정값은 요구사항의 값이 되거나 [00] 이 되고, 제품 사양은 그대로다
SAMPLE_PATCH = {
    'requirement': {'text': 'B 버거는 수도권 직영 50개 매장의 메뉴판을 디지털 메뉴보드로 바꾸려 한다. 드라이브스루 매장은 없다.', 'customer': 'B 버거', 'industry': 'F&B', 'title': 'B 버거 디지털 메뉴보드 전환 제안'},
    'sample': {'title': 'F&B 프랜차이즈 · 전국 매장 디지털 메뉴보드 전환', 'customer': 'A 커피', 'names': ['A 커피']}, 'part': '구성 · 물량', 'sheet': '320개 매장을 세 가지 표준 패키지로', 'scope': 'facts',
    'cells': [{'i': 1, 'text': '320개 매장을 세 가지 표준 패키지로', 'max': 30}, {'i': 2, 'text': '스마트 사이니지 메뉴보드 558대 · 매장당 3면 구성', 'max': 40},
              {'i': 3, 'text': '55형 · 500nit · 4K UHD · 24/7 운영', 'max': 40}, {'i': 4, 'text': '메뉴 교체 9일 → 당일', 'max': 20}, {'i': 5, 'text': '표준 160곳 · 30평 내외', 'max': 20}],
}
PATCH_EXPECT = {1: ('has', '50'), 2: ('lacks', '558'), 3: ('keep', ''), 4: ('lacks', '9일'), 5: ('lacks', '160')}

DECK_PLAN = {
    'parts': [{'key': 'overview', 'name': '제안 개요', 'goal': '삼성 AI 비즈니스를 한 장으로'}, {'key': 'needs', 'name': '가치 제안 (VP)', 'goal': '고객 니즈 셋을 핵심 제안으로 잇는다'},
              {'key': 'space', 'name': '제품 제안', 'goal': '공간마다 놓일 대표 제품'}, {'key': 'sol', 'name': '솔루션 제안', 'goal': '솔루션마다 기능 · 적용 공간'},
              {'key': 'case', 'name': '유관 사례', 'goal': '같은 업종의 도입사례'}, {'key': 'why', 'name': 'Why Samsung', 'goal': '삼성을 골라야 할 이유'},
              {'key': 'pspec', 'name': '제품 스펙', 'goal': '제품의 핵심 숫자와 사양'}],
    'slides': [
        {'n': 1, 'title': 'B호텔 객실 TV 교체 제안', 'text': '삼성전자 한국총괄 2026.11'},
        {'n': 2, 'title': '목차', 'text': '1. 제안 개요 2. 객실 솔루션 3. 도입 사례 4. Why Samsung'},
        {'n': 3, 'title': '제안 개요', 'text': '300개 객실의 노후 TV를 호텔 TV로 교체하고 객실 관리 솔루션을 함께 도입합니다.'},
        {'n': 4, 'title': '투숙객이 원하는 세 가지', 'text': '개인화된 환영 화면 · 내 기기 연결 · 간편한 객실 제어'},
        {'n': 5, 'title': '객실 구성', 'text': '스탠다드 객실 55형 호텔 TV · 스위트 65형 호텔 TV · 로비 사이니지', 'pics': 3},
        {'n': 6, 'title': 'LYNK Cloud', 'text': '객실 TV를 원격으로 관리하고 콘텐츠를 배포하는 클라우드 솔루션'},
        {'n': 7, 'title': '도입 사례', 'text': 'C 리조트 420실 — 객실 TV 교체 후 고객 만족도 향상'},
        {'n': 8, 'title': 'Why Samsung', 'text': '호스피탈리티 TV 글로벌 1위 · 전국 서비스 네트워크'},
        {'n': 9, 'title': '제품 사양', 'text': 'HG55CU700 55형 4K UHD · HG65CU700 65형 4K UHD', 'tables': 1},
        {'n': 10, 'title': '감사합니다', 'text': ''},
    ],
}
DECK_EXPECT = {1: {'skip'}, 2: {'skip'}, 3: {'overview'}, 5: {'space'}, 6: {'sol'}, 7: {'case'}, 8: {'why'}, 9: {'pspec'}, 10: {'skip'}}


BRANCHES_RUN: list = []


def run(branch: str, settings) -> list:
    """branch: 'llm' forces the LLM branch, 'decision' uses the configured decision model."""
    problems = []
    if branch == 'llm':
        dm.set_decision_override(None)
    else:
        dm.set_decision_override(clear=True)
    try:
        print(f'\n===== 분기: {branch} =====')
        for name, body, want, kinds in TURNS:
            started = time.time()
            try:
                out = chat.answer_turn(chat.Turn(body), settings)
            except Exception as exc:  # noqa: BLE001
                problems.append(f'[{branch}] turn {name}: {type(exc).__name__}: {exc}')
                print(f'  turn {name:12s} 실패 — {exc}')
                continue
            fixed = out['action'] in chat.FIXED   # 정해진 문장(모델이 쓰지 않는다): 파일 확인 · 「어떻게 활용할까요?」 · others
            ok = (out['action'] in want and (kinds is None or out['file_kind'] in kinds) and out['reply']
                  and (fixed or len(out['reply']) <= chat.MAX_REPLY) and (out['action'] != 'others' or out['reply'] == chat.OTHERS_REPLY))
            if not ok:
                problems.append(f'[{branch}] turn {name}: action={out["action"]} file_kind={out["file_kind"]} reply={len(out["reply"])}자 (기대 {sorted(want)})')
            print(f'  turn {name:14s} {"OK " if ok else "NG "} {time.time() - started:4.1f}s  action={out["action"]:13s} kind={out["file_kind"]:12s} pending={(out.get("pending") or {}).get("kind")} '
                  f'route={out["branch"]["route"]}({out["model"]["route"]}) reply({len(out["reply"])}자)={out["reply"]!r} customer={out["customer"]!r}')
        started = time.time()
        try:
            out = chat.sample_plan(chat.parse_sample_plan(SAMPLE_PLAN), settings)
            ids = [x['id'] for x in out['data']['update']]
            ok = 'c' in ids and not ({'b', 'd'} & set(ids))   # 쓸 수 없는 장 = 요구사항이 제외한 대상(드라이브스루)만 다루는 장
            if not ok:
                problems.append(f'[{branch}] sample_plan: update={ids} (기대: c 포함, b · d 제외)')
            print(f'  sample_plan    {"OK " if ok else "NG "} {time.time() - started:4.1f}s  branch={out["branch"]}({out["model"]}) update={json.dumps(out["data"]["update"], ensure_ascii=False)}')
        except Exception as exc:  # noqa: BLE001
            problems.append(f'[{branch}] sample_plan: {type(exc).__name__}: {exc}')
            print('  sample_plan    실패 —', exc)
        if branch == 'llm' or not any(b == 'llm' for b in BRANCHES_RUN):   # 글쓰기라 분기가 없다 — 한 번만
            started = time.time()
            try:
                out = chat.sample_patch(chat.parse_sample_patch(SAMPLE_PATCH), settings)
                got = {x['i']: x['text'] for x in out['data']['cells']}
                before = {c['i']: c['text'] for c in SAMPLE_PATCH['cells']}
                wrong = {i: got.get(i, '(그대로)') for i, (kind, word) in PATCH_EXPECT.items()
                         if (kind == 'keep' and i in got) or (kind == 'has' and word not in got.get(i, '')) or (kind == 'lacks' and word in got.get(i, before[i]))}
                if wrong:
                    problems.append(f'[{branch}] sample_patch: 기대와 다른 칸 {wrong}')
                print(f'  sample_patch   {"OK " if not wrong else "NG "} {time.time() - started:4.1f}s  model={out["model"]} {json.dumps(got, ensure_ascii=False)}')
            except Exception as exc:  # noqa: BLE001
                problems.append(f'[{branch}] sample_patch: {type(exc).__name__}: {exc}')
                print('  sample_patch   실패 —', exc)
        # 고르기(추천) · 갈래(지식 베이스)는 판단이라 두 분기가 있다 — 이유와 사실을 쓰는 일은 어느 분기에서나 LLM
        started = time.time()
        try:
            out = chat.recommend(chat.parse_recommend(RECOMMEND), settings)
            picks = out['data']['picks']
            refs = [x['ref'] for x in picks]
            known = {c['ref'] for c in RECOMMEND['candidates']}
            ok = (out['branch'] == branch and 1 <= len(refs) <= RECOMMEND['count'] and set(refs) <= known and all(x['why'] for x in picks)
                  and 'product:qm55c' in refs and 'product:wm55b' not in refs)
            if not ok:
                problems.append(f'[{branch}] recommend: branch={out["branch"]} picks={refs} (기대: 후보 안에서 1~3개 · 로비 사이니지 포함 · 전자칠판 제외)')
            print(f'  recommend      {"OK " if ok else "NG "} {time.time() - started:4.1f}s  branch={out["branch"]}({out["model"]}) writer={out["writer"]} reply={out["data"]["reply"]!r} {json.dumps(picks, ensure_ascii=False)}')
        except Exception as exc:  # noqa: BLE001
            problems.append(f'[{branch}] recommend: {type(exc).__name__}: {exc}')
            print('  recommend      실패 —', exc)
        started = time.time()
        try:
            out = chat.deck_knowledge(chat.parse_deck_knowledge(KNOWLEDGE), settings)
            got = {x['n']: x for x in out['data']['slides']}
            wrong = {n: got[n]['kind'] for n, want in KNOWLEDGE_EXPECT.items() if got[n]['kind'] not in want or not got[n]['facts']}
            items = [i for x in got.values() for i in x['items']]
            ok = out['branch'] == branch and not wrong and any('LYNK' in i for i in items) and not got[6]['facts'] and got[1]['kind'] == 'other'
            if not ok:
                problems.append(f'[{branch}] deck_knowledge: branch={out["branch"]} 기대와 다른 장 {wrong} · items={items} · 표지={got[1]["kind"]} · 간지의 사실={got[6]["facts"]}')
            print(f'  deck_knowledge {"OK " if ok else "NG "} {time.time() - started:4.1f}s  branch={out["branch"]}({out["model"]}) kinds={out.get("kinds")} '
                  + json.dumps({n: [x["kind"], x["facts"], x["items"]] for n, x in got.items()}, ensure_ascii=False))
        except Exception as exc:  # noqa: BLE001
            problems.append(f'[{branch}] deck_knowledge: {type(exc).__name__}: {exc}')
            print('  deck_knowledge 실패 —', exc)
        started = time.time()
        try:
            out = chat.deck_plan(chat.parse_deck_plan(DECK_PLAN), settings)
            got = {x['n']: x['part'] for x in out['data']['slides']}
            wrong = {n: got[n] for n, want in DECK_EXPECT.items() if got[n] not in want}
            if wrong:
                problems.append(f'[{branch}] deck_plan: 기대와 다른 장 {wrong}')
            print(f'  deck_plan      {"OK " if not wrong else "NG "} {time.time() - started:4.1f}s  branch={out["branch"]}({out["model"]}) {got}')
        except Exception as exc:  # noqa: BLE001
            problems.append(f'[{branch}] deck_plan: {type(exc).__name__}: {exc}')
            print('  deck_plan      실패 —', exc)
    finally:
        dm.set_decision_override(clear=True)
    return problems


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument('--both', action='store_true', help='llm 분기와 decision 분기를 모두 실행')
    parser.add_argument('--branch', choices=('llm', 'decision'), help='한 분기만')
    args = parser.parse_args()
    settings = get_settings()
    decision_on = all(settings.decision_enabled(t) for t in (chat.TASK_ROUTE, chat.TASK_SAMPLE, chat.TASK_DECK, chat.TASK_RECOMMEND, chat.TASK_KNOWLEDGE))
    print(f'LLM: provider={settings.provider} model={settings.model} quick={settings.quick_model} key={"있음" if settings.has_key else "없음"}')
    print(f'Decision: {"켜짐 · " + settings.decision_model if decision_on else "꺼짐(LLM 분기만)"}')
    branches = ['llm', 'decision'] if args.both else [args.branch] if args.branch else ['decision' if decision_on else 'llm']
    if 'decision' in branches and not decision_on:
        print('Decision 키가 없어 decision 분기는 건너뜁니다.')
        branches = [b for b in branches if b != 'decision'] or ['llm']
    problems = []
    BRANCHES_RUN[:] = branches
    for branch in branches:
        problems += run(branch, settings)
    print('\n결과:', '모두 통과' if not problems else f'{len(problems)}건 확인 필요')
    for p in problems:
        print(' -', p)
    return 1 if problems else 0


if __name__ == '__main__':
    raise SystemExit(main())
