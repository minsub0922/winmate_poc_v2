# -*- coding: utf-8 -*-
"""가치 제안 (VP) 상세 장(L_VS_CORE_n)의 BEFORE · AFTER 인물 — 문장이 말하는 상황을 그림으로 보여 주는 연출 컷을 고른다.

사용자 지시(2026-12-14): "before / after 가 단순히 표정만 바뀌는게 아니라 각 워딩에 맞는 상황 연출이 중요해. 표정은 중요하지않아!!!" ·
"다른 모션 동작 이면 다른 사람으로 보는거야. 사람 자체의 다양성이 중요한게 아니라 연출의 이슈야".

  자산 · 표   app/web/public/assets/vp/people/upper/<id>.webp · app/data/vp_people.json (app/scripts/vertical_standard/vp_people_import.mjs)
  칸          레이아웃의 인물 칸(data-kind="person" · data-body="upper") — 그림 칸 2 · 3(줄 1 의 전 · 후) · 4 · 5(줄 2 의 전 · 후), 문장은 글 칸 7 · 9 · 14 · 16

"vp 상세에 before/after 이미지가 부적절한게 너무 많아!! 전부 개선해"(2026-12-14 저녁) → 표준 덱 264줄은 줄마다 손으로 고른 컷을 쓴다(본보기 문장의 여덟째 값).
같은 문장 · 아주 가까운 문장에는 그 컷을 먼저 올리고, 점수로 고르는 것은 그 밖의 새 문장뿐이다.

고르는 차례(need → rank → assign):
  1. 문장이 말하는 사람(역할)과 상황(연출 키 · 무게)을 읽는다 — 표준 덱의 문장이면 손으로 적어 둔 값 그대로(본보기 528문장 · 손으로 고른 컷 포함),
     새 문장이면 문장에 적힌 사람 · 동작 · 소품(사전) → 아주 가까운 본보기 문장 → 그 줄의 제품 · 솔루션에서 흔한 값 차례로. 못 읽으면 고르지 않는다(빈 칸).
  2. 그 역할을 할 수 있고(업종 · 쓰는 곳 제한 포함) 그 상황이 그림에 보이는 컷에 점수를 준다 — 무게 9 이상인 상황이 보이면 '맞음(ok)', 가까운 상황만 보이면 '비슷(tmp)'.
  3. 한 벌 안에서: 같은 그림은 한 번만 · 같은 줄의 전과 후는 서로 다른 연출 · 한 장에 같은 바탕 자세를 같은 방향으로 두 번 쓰지 않는다 ·
     흑백인 BEFORE 끼리는 한 장에 같은 바탕 자세를 같이 올리지 않는다(색 차이가 사라진다).
     손으로 고른 컷 · 놓여 있던 컷은 '같은 그림은 한 번만'만 지킨다(자세 규칙은 손으로 고를 때 이미 보았다 — 혼자 있던 사람이 다음 그림에서 직원과 함께 나오는 줄처럼 일부러 이은 것이 있다).
표정은 보지 않는다. 덱 빌더(vertical_standard/build.py) · 자동 구성(poc/vp_flow.py) · 화면(/api/vp-people)이 이 모듈 하나를 쓴다.
"""
from __future__ import annotations

import json
import re
from collections import Counter
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional, Sequence, Tuple

DATA = Path(__file__).resolve().parents[1] / 'data' / 'vp_people.json'
DIR = '/assets/vp/people/upper/'
CORE = re.compile(r'^L_VS_CORE_\d$')
# 상세 장의 인물 칸: 그림 칸 번호 → (줄, 단계, 그 문장의 글 칸)
CORE_SLOTS = {2: (0, 'B', 7), 3: (0, 'A', 9), 4: (1, 'B', 14), 5: (1, 'A', 16)}
OK = 9   # 이 무게 이상인 상황이 그림에 보이면 그 문장에 맞는 연출
NEAR = 0.8   # 본보기 문장과 이만큼 같으면 그 문장에 적어 둔 값을 쓴다
SAME = 0.55   # 지금 놓인 컷을 고를 때의 문장과 이만큼 같으면 고쳐 쓴 문장으로 보고 그 컷을 그대로 둔다
HAND = 60.0   # 손으로 고른 컷의 점수 — 점수로 고른 어떤 컷보다 높다


@lru_cache(maxsize=2)
def _doc(stamp: float) -> dict:
    d = json.loads(DATA.read_text(encoding='utf-8'))
    d['_by'] = {p['id']: p for p in d['people']}
    d['_src'] = {p['src']: p for p in d['people']}
    exact: Dict[Tuple[str, str], list] = {}
    by_tag: Dict[Tuple[str, str], list] = {}
    prior: Dict[Tuple[str, str], Counter] = {}
    grams = []
    for row in d['corpus']:
        ph, text, role, ind, short, keys, tag = row[:7]   # 여덟째 = 그 문장에 손으로 고른 컷(없을 수 있다)
        exact.setdefault((ph, _norm(text)), []).append(row)
        grams.append((_grams(text), row))
        prior.setdefault((ind, d['roles'][role][1]), Counter())[role] += 1
        by_tag.setdefault((ph, tag), []).append(row)
    d['_exact'], d['_grams'], d['_tag'] = exact, grams, by_tag
    d['_prior'] = {k: c.most_common(1)[0][0] for k, c in prior.items()}
    d['_never'] = {ph: [(re.compile(rx), set(keys)) for rx, keys in rules] for ph, rules in (d.get('never') or {}).items()}
    d['_words'] = [(k, re.compile(rx)) for k, rx in d.get('words') or []]
    d['_cue_group'] = {k: g for g, ks in (d.get('cues') or {}).items() for k in ks}
    return d


def doc() -> dict:
    return _doc(DATA.stat().st_mtime)


def people() -> List[dict]:
    return doc()['people']


def person(pid: str) -> Optional[dict]:
    return doc()['_by'].get(pid)


def person_of(src: Any) -> Optional[dict]:
    """그림 주소 → 연출 컷(이 표의 그림이 아니면 None)"""
    s = str((src.get('src') if isinstance(src, dict) else src) or '').split('?')[0].split('#')[0]
    return doc()['_src'].get(s)


def is_core(f: str) -> bool:
    return bool(CORE.match(str(f or '')))


def industry(short: str) -> str:
    """세부 업종(fb_cafe …) → 업종 묶음(FB …). 모르는 업종이면 빈 문자열"""
    return doc()['verticals'].get(str(short or '').replace('bs_std_', ''), '')


# ------------------------------------------------------------------ 문장 → 상황
def _norm(t: Any) -> str:
    return re.sub(r'[^0-9A-Za-z가-힣]', '', str(t or ''))


def _grams(t: Any) -> frozenset:
    s = _norm(t)
    return frozenset(s[i:i + 2] for i in range(len(s) - 1))


def _dice(a: frozenset, b: frozenset) -> float:
    return 2 * len(a & b) / (len(a) + len(b)) if a and b else 0.0


CROWD = re.compile(r'몰립|몰리는|붐빕|가득|줄이 깁|줄을 섭|줄을 서|길게 줄|대기가 길|크게 늘어')
BOARD = re.compile(r'가격표|가격|행사|프로모션|할인|예약이 시작|지원금|공지|게시|세일|출시|시즌|일정이 바뀝|대회 일정|메뉴가 확정|영상을 틉')
TALK = re.compile(r'강의|수업|발표|예배|교실|체조|입학식|시연')
SIT = re.compile(r'앉습니다|대기실|라운지에')
FOOD_SHORT = {'vn_cinema', 'vn_stadium', 'sv_screen', 'tp_park', 'of_cowork'}


def _before(sit: str, g: str, role: str, t: str, x: dict) -> list:
    cust, field, office, pro = g == 'cust', g == 'field', g == 'office', g == 'pro'
    if sit == 'wait':
        return [('crowd', 10), ('wait', 6), ('ticket', 5)] if CROWD.search(t) else [('wait', 10), ('ticket', 9), ('crowd', 7), ('phone', 4)]
    if sit == 'hot':   # 더위 · 공기는 그림으로 못 보인다 → 그 자리에 있는 사람(비슷)
        if cust:
            return [('crowd', 10), ('wait', 5)] if CROWD.search(t) else [('wait', 5), ('ticket', 4), ('arrive', 4), ('worry', 4)]
        if field:
            return [('scan', 4), ('patrol', 4), ('box', 3)]
        if office:
            return [('laptop', 4), ('commute', 3), ('phone', 3), ('meet', 3), ('look', 3)]
        return [('guide', 4), ('clip', 4), ('patrol', 4), ('serve', 3)]
    if sit == 'arrive':
        return ([('crowd', 10)] if CROWD.search(t) and cust else []) + ([('luggage', 10)] if role in ('c.guest', 'c.passenger') or re.search(r'VIP|귀성|체크인', t) else []) + [
            ('arrive', 10), ('visit', 9 if role == 'c.parent' else 6 if role == 'c.visitor' else 5), ('family', 8 if role in ('c.visitor', 'c.resident', 'c.guest', 'c.fan') else 6), ('shop', 5), ('commute', 6)]
    if sit == 'move':
        return [('commute', 10)] + ([('luggage', 10)] if role == 'c.guest' else []) + [('arrive', 8), ('phone', 6), ('home', 5)]
    if sit == 'seek':
        return [('seek', 10), ('ticket', 9), ('phone', 9), ('ask', 5)]
    if sit == 'ask':
        return [('wait', 10), ('ask', 9), ('ticket', 5)] if SIT.search(t) else [('ask', 10), ('seek', 6), ('visit', 6), ('ticket', 5), ('luggage', 6 if role == 'c.guest' else 0)]
    if sit == 'paper':
        if cust:
            return [('ticket', 10), ('seek', 5), ('wait', 5)]
        if BOARD.search(t):
            return [('board', 10), ('clip', 8), ('ticket', 6), ('laptop', 7 if office else 4)]
        return [('clip', 10), ('ticket', 8), ('board', 7), ('laptop', 7 if office else 5), ('tablet', 4)]
    if sit == 'carry':
        if cust:
            return [('home', 10), ('shop', 7), ('luggage', 6), ('arrive', 4)]
        return [('board', 10), ('box', 9), ('clip', 3)] if BOARD.search(t) else [('box', 10), ('board', 6), ('tray', 6), ('clip', 3)]
    if sit == 'patrol':
        return [('patrol', 10), ('clip', 8), ('fix', 6), ('commute', 4)] + (
            [('laptop', 8), ('tablet', 4)] if office else [('care', 6), ('doctor', 5), ('tablet', 5)] if pro else [] if field else [('serve', 5), ('tablet', 5), ('guide', 5)])
    if sit == 'alert':
        if cust:
            return [('worry', 7), ('home', 5), ('wait', 5), ('ticket', 5), ('phone', 5)]
        if field:
            return [('radio', 10), ('patrol', 8), ('scan', 6), ('tablet', 4)]
        if pro:
            return [('radio', 9), ('phone', 7), ('clip', 6), ('doctor', 5), ('tablet', 5), ('care', 5)]
        return [('radio', 9), ('phone', 7), ('clip', 6), ('patrol', 6), ('laptop', 4), ('tablet', 4)]
    if sit == 'busy':
        return [('clip', 9), ('patrol', 9), ('board', 9), ('tray', 10 if role == 's.chef' else 8), ('box', 8), ('radio', 6), ('serve', 6), ('care', 6), ('guide', 5),
                ('laptop', 9 if office else 5), ('meet', 4), ('tablet', 4)]
    if sit == 'meet':
        return ([('lecture', 10)] if TALK.search(t) or role == 's.teacher' else []) + ([('guide', 10)] if role == 's.guide' else []) + [
            ('meet', 10), ('lecture', 7), ('crowd', 9 if role == 'c.student' else 4), ('laptop', 5)]
    if sit == 'laptop':
        return [('laptop', 10), ('meet', 6)]
    if sit == 'home':
        return [('home', 10), ('family', 9), ('arrive', 4)]
    if sit == 'work':
        return [('scan', 10), ('patrol', 8), ('fix', 7)] if field else [('arrive', 6), ('home', 5), ('wait', 4), ('commute', 4)]
    if sit == 'serve':
        return [('serve', 10), ('tray', 10 if role == 's.chef' else 6), ('guide', 8), ('ask', 7), ('tablet', 4)]
    if sit == 'call':
        return [('radio', 10), ('phone', 9), ('ask', 5)]
    return _after(sit, g, role, t, x)


def _after(sit: str, g: str, role: str, t: str, x: dict) -> list:
    cust, field = g == 'cust', g == 'field'
    ind, short = x.get('ind') or '', x.get('short') or ''
    kiosk = '키오스크' in (x.get('tag') or '') or bool(re.search(r'주문|결제|접수|발급|매표|체크인|예약', t))   # 화면을 '누르는' 문장인지
    food = ind == 'FB' or short in FOOD_SHORT   # 음료 · 간식을 받아 드는 그림이 어울리는 곳
    if sit == 'ok':   # 걱정이 줄어든다 · 사라진다 — 문장에 동작이 없으니, 그 일을 덜어 낸 사람이 여유롭게 일하거나 쉬는 모습
        if cust:
            return [('rest', 9), ('drink', 9 if food or ind == 'SV' else 6), ('enjoy', 9), ('shop', 9 if ind in ('RT', 'OE', 'ID') else 5), ('look', 8), ('family', 8), ('phone', 5)]
        if g == 'staff':
            return [('serve', 9), ('tablet', 9), ('guide', 8)]
        if g == 'pro':
            return [('tablet', 9), ('care', 9), ('doctor', 9), ('serve', 9), ('lecture', 7)]
        if field:
            return [('tablet', 9), ('fix', 9), ('scan', 7)]
        return [('tablet', 9), ('laptop', 9), ('meet', 7), ('commute', 6)]
    if sit == 'tablet':
        return [('ask', 10), ('laptop', 10 if role == 'c.student' else 8), ('phone', 7), ('kiosk', 8 if kiosk else 0)] if cust else [('tablet', 10), ('care', 7), ('doctor', 7), ('fix', 7), ('ask', 7)]
    if sit == 'screen':
        return [('look', 10), ('kiosk', 10 if kiosk else 0), ('phone', 7), ('enjoy', 6), ('rest', 5)] if cust else [('tablet', 9), ('laptop', 9), ('look', 9), ('meet', 7)]
    if sit == 'rest':
        return [('rest', 10), ('drink', 8 if food or ind == 'SV' else 6), ('family', 7), ('look', 6)]
    if sit == 'phone':
        return [('phone', 10), ('scan', 9), ('tablet', 9)] if field else [('phone', 10), ('tablet', 6), ('seek', 4)]
    if sit == 'enjoy':
        return [('enjoy', 10), ('look', 7), ('family', 7), ('drink', 6), ('crowd', 5)]
    if sit == 'order':
        return [('kiosk', 10), ('drink', 9 if food else 5), ('phone', 7), ('ask', 6)]
    if sit == 'laptop':
        return [('laptop', 10), ('tablet', 6), ('meet', 6)]
    if sit == 'serve':
        return [('serve', 10), ('guide', 9), ('ask', 9), ('tablet', 6), ('tray', 6)]
    if sit == 'move':
        return [('commute', 10), ('arrive', 9), ('luggage', 9), ('shop', 5)]
    if sit == 'meet':
        return [('meet', 10), ('lecture', 9), ('look', 5)]
    if sit == 'shop':
        return [('shop', 10), ('drink', 7), ('ask', 6)]
    if sit == 'ask':
        return [('ask', 10), ('tablet', 6), ('serve', 6)]
    if sit == 'fix':
        return [('fix', 10), ('tablet', 6)]
    if sit == 'call':
        return [('radio', 10), ('phone', 9), ('tablet', 5)]
    if sit == 'care':
        return [('care', 10), ('doctor', 7), ('tablet', 7)]
    if sit == 'arrive':
        return [('arrive', 10), ('luggage', 8), ('shop', 6), ('family', 6)]
    if sit == 'home':
        return [('home', 10), ('family', 10), ('rest', 8)]
    if sit == 'paper':
        return [('laptop', 8), ('clip', 7), ('tablet', 7)]
    return []


def stages(ph: str, role: str, sits: Sequence[str], text: str, x: Optional[dict] = None) -> List[Tuple[str, int]]:
    """역할 · 상황 표시 · 문장 → [(연출 키, 무게)] 큰 무게부터. 상황 표시가 여럿이면 합친다(같은 키는 큰 무게)."""
    d = doc()
    g = d['roles'][role][1]
    out: Dict[str, int] = {}
    for s in sits:
        for k, w in (_before if ph == 'B' else _after)(s, g, role, text, x or {}):
            if w > 0 and out.get(k, 0) < w:
                out[k] = w
    for k, rx in d['_words']:   # 문장에 소품 · 동작이 바로 적혀 있으면 그 연출을 가장 앞에
        if rx.search(text):
            out[k] = 11
    return sorted(out.items(), key=lambda kv: -kv[1])


# 문장에 적힌 사람 → 역할(앞에서부터 본다). 값이 묶음 이름(cust · staff …)이면 그 업종에서 가장 흔한 그 묶음의 역할
ACTORS = [(re.compile(rx), role) for rx, role in (
    (r'어르신', 'c.senior'), (r'환자|내원객|초진', 'c.patient'), (r'투숙객', 'c.guest'), (r'입주민|입주자', 'c.resident'), (r'학부모|보호자|면회객', 'c.parent'),
    (r'학생|원생|아이들|모둠', 'c.student'), (r'민원인', 'c.citizen'), (r'승객|귀성객', 'c.passenger'), (r'보행자|지나가던', 'c.passerby'), (r'관중|관객|팬', 'c.fan'),
    (r'관람객|방문객', 'c.visitor'), (r'회원', 'c.sport'), (r'손님|고객|이용자', 'cust'),
    (r'본사', 'm.hq'), (r'관제실|관제 요원|관제사|관제팀', 'm.control'), (r'IT 담당자|IT 담당|전산팀|전산 담당', 'm.it'), (r'안전관리자|반장', 'f.lead'), (r'정비원|정비 인력|시설팀', 'f.tech'), (r'엔지니어', 'e.service'),
    (r'작업자|근무자', 'f.worker'), (r'관리사무소|관리자|시설 담당자|시설 담당|시설 관리자|방재실', 'm.fac'), (r'점주|점장', 's.owner'), (r'간호사|간호 인력|간호조무사|요양보호사|요양 인력|케어 직원', 's.nurse'),
    (r'의사|원장|의료진', 's.doctor'), (r'교사|강사|교수', 's.teacher'), (r'행원', 's.bank'), (r'트레이너', 's.trainer'), (r'셰프|조리사', 's.chef'),
    (r'멤버|입사자|참석자|딜러|임직원', 'o.worker'), (r'간부|당직|공무원', 's.officer'), (r'직원|스태프|크루', 'staff'), (r'담당자|운영팀|마케팅팀', 'office'),
)]
# 문장에 적힌 동작 · 소품 → 상황 표시(전 · 후 따로, 앞에서부터 둘까지). 분명히 적힌 것만 — 애매한 문장은 본보기 문장 · 그 줄의 제품에서 읽는다
SITS = {
    'B': [(re.compile(rx), sit) for rx, sit in (
        (r'알람|경보|이상이 생|오류|고장|멈춥|끊깁|넘어집|미끄러|떨어뜨|파손|(쇼케이스|냉장|냉동|창고|장비|설비)[^.]*온도가 오릅', 'alert'),
        (r'몰립|몰리는|붐빕|줄이 깁|줄을 섭|줄을 서|길게 줄|가득 찹|대기가 길|크게 늘어|기다립|기다리|대기실|일찍 옵|자리에 앉', 'wait'),
        (r'더워|열기|미세먼지|이산화탄소|폭염|연기|온도가 오릅|온도가 다릅', 'hot'),
        (r'들어섭|들어옵|도착합|입장합|방문합', 'arrive'), (r'외출|체크아웃|퇴근|출근', 'move'), (r'찾습니다|궁금해', 'seek'), (r'상담|문의합|빌립', 'ask'),
        (r'출력|서류|보고서|문진|번호표|공지', 'paper'), (r'들여옵|지급합|배치합|쌓입|빨래|세탁물|교체합', 'carry'), (r'점검|순찰|라운딩|살핍', 'patrol'),
        (r'회의|발표|수업|강의|교실', 'meet'), (r'전화|무전|호출', 'call'), (r'요리|복약|저녁을 준비', 'home'),
    )],
    'A': [(re.compile(rx), sit) for rx, sit in (
        (r'수리|출동|정비', 'fix'), (r'주문|결제|예약|발권|접수|체크인|입장합니다|대기 없이|줄이 짧아|대기가 (짧아|줄어)', 'order'),
        (r'쾌적|편하게|편히|머뭅|쉽니다|잡니다|주무십', 'rest'), (r'몰입|즐깁|체험|응원|참여|관람|감상', 'enjoy'), (r'화면을 보|확인합니다|보입니다|고릅니다', 'screen'),
        (r'앱으로|원격으로 (끕|켭|다시)', 'phone'), (r'태블릿|기록|조치합니다|파악합|관리합니다', 'tablet'), (r'송출|업데이트|보고 자료|세팅', 'laptop'),
        (r'공유|회의', 'meet'), (r'응대|서빙', 'serve'), (r'방문해|달려갑', 'care'), (r'구매|계약|매출|할인', 'shop'), (r'상담', 'ask'),
        (r'줄어듭니다|사라집니다|없어집니다|막습니다|지켜집니다|유지됩니다|끝납니다', 'ok'),
    )],
}


def _role_for(found: Optional[str], ind: str, d: dict) -> Optional[str]:
    """문장에서 읽은 역할(또는 묶음) → 이 업종의 역할. 묶음이면 본보기에서 그 업종 · 그 묶음에 가장 흔한 역할"""
    if not found:
        return None
    if found in d['roles']:
        if found == 'f.worker' and ind not in ('MF', 'PB'):   # '근무자' — 공장 · 교통 현장이 아니면 그 업종의 직원
            return d['_prior'].get((ind, 'staff')) or d['_prior'].get((ind, 'field')) or found
        if found == 'm.fac' and ind in ('MF', 'PB') and d['_prior'].get((ind, 'field')):   # 공장 · 교통 현장의 '관리자' = 현장 관리자
            return 'f.lead'
        return found
    return d['_prior'].get((ind, found)) or (d['_prior'].get((ind, 'staff')) if found == 'office' else None)


SUBJECT = r'(?:들)?(?:이|가|은|는|도|께서)(?![가-힣])'


def _actor(t: str) -> Optional[str]:
    """문장의 주어로 적힌 사람 — '고객이 …' · '직원은 …'. '직원 없이' · '환자 정보가' · '고객과' 처럼 주어가 아닌 자리는 읽지 않는다"""
    best, at = None, 10 ** 6
    for rx, role in ACTORS:
        m = re.search('(?:' + rx.pattern + ')' + SUBJECT, t)
        if m and m.start() < at:
            best, at = role, m.start()
    return best


def _hand(row: Sequence) -> Optional[str]:
    """본보기 문장에 손으로 고른 컷"""
    return row[7] if len(row) > 7 and row[7] else None


def need(text: Any, phase: str, ind: str = '', short: str = '', tag: str = '') -> dict:
    """문장이 바라는 연출 — { role, keys [(키, 무게)], by } (by: 'label' 표준 덱 문장 · 'words' 문장에 적힌 사람과 동작 · 'near' 아주 가까운 본보기 문장 ·
    'cue' 문장에 적힌 동작 · 소품 낱말 · 'item' 그 줄의 제품 · 솔루션에서 흔한 값 · '' 못 읽음). label · near 는 그 본보기 문장에 손으로 고른 컷(pick)도 준다"""
    d = doc()
    t = re.sub(r'<[^>]+>', ' ', str(text or '')).strip()
    ph = 'A' if str(phase).upper().startswith('A') else 'B'
    x = {'ind': ind, 'short': short, 'tag': tag}
    none = {'role': None, 'keys': [], 'by': ''}
    if not t:
        return none
    hits = d['_exact'].get((ph, _norm(t)))
    if hits:   # 표준 덱의 문장 — 손으로 적어 둔 값(같은 문장이 여러 업종에 있으면 이 업종 것을 먼저)
        row = next((r for r in hits if r[4] == short), None) or next((r for r in hits if r[3] == ind), None) or hits[0]
        return {'role': row[2], 'keys': [tuple(k) for k in row[5]], 'by': 'label', 'pick': _hand(row)}
    actor = _actor(t)
    sits = []
    for rx, sit in SITS[ph]:
        if rx.search(t) and sit not in sits:
            sits.append(sit)
        if len(sits) == 2:
            break
    # 가장 가까운 본보기 문장(같은 단계) · 그 줄의 제품 · 솔루션에서 흔한 역할
    g = _grams(t)
    best, sim = None, 0.0
    for gr, row in d['_grams']:
        if row[0] != ph:
            continue
        s = _dice(g, gr) + (0.03 if row[4] == short else 0.015 if row[3] == ind else 0)
        if s > sim:
            best, sim = row, s
    role = _role_for(actor, ind, d)
    if sits and role:
        return {'role': role, 'keys': stages(ph, role, sits, t, x), 'by': 'words'}
    cues = [k for k, rx in d['_words'] if rx.search(t)]   # 문장에 적힌 눈에 보이는 동작 · 소품(줄 · 수기 · 포스터 · 태블릿 …)
    if best is not None and sim >= NEAR and (not role or role == best[2]) and (best[3] == ind or not ind):   # 아주 가까운 같은 업종 본보기 문장 — 그 문장에 적어 둔 값
        return {'role': best[2], 'keys': [tuple(k) for k in best[5]], 'by': 'near', 'pick': _hand(best)}
    if cues:   # 동작 낱말이 적혀 있다 — 주어가 없으면 그 동작을 하는 쪽(손님 | 직원)의 이 업종에서 흔한 역할로 읽는다(새 문장은 그림에 보이는 동작을 쓴다)
        who = role or _role_for(d['_cue_group'].get(cues[0]), ind, d)
        if who:
            return {'role': who, 'keys': [(k, 11) for k in cues], 'by': 'cue'}
    if role and not sits:   # 사람은 적혀 있지만 동작이 없다 — 후(AFTER)는 '그 일을 덜어 낸 모습', 전(BEFORE)은 고르지 않는다(상황을 짐작하지 않는다)
        if ph != 'A':
            return none
        return {'role': role, 'keys': [(k, min(w, OK - 1)) for k, w in stages(ph, role, ['ok'], t, x)], 'by': 'words'}
    if sits and not role:   # 동작은 적혀 있고 사람은 없다 — 그 줄의 제품 · 솔루션을 다루는 본보기 문장에서 이 단계에 뚜렷이 흔한 사람
        role = _item_role(d, ph, tag, ind, exclude=_norm(t))
        if role:
            keys = stages(ph, role, sits, t, x)
            if keys and keys[0][1] >= OK:   # 그 사람에게 그 동작이 '맞음'으로 풀릴 때만(짐작에 짐작을 얹지 않는다)
                return {'role': role, 'keys': keys, 'by': 'item'}
    return none


def _item_role(d: dict, ph: str, tag: str, ind: str, exclude: str = '') -> Optional[str]:
    rows = [r for r in d['_tag'].get((ph, tag), []) if _norm(r[1]) != exclude] if tag else []
    if not rows:
        return None
    same = [r for r in rows if r[3] == ind]
    for pool, share in ((same, 0.5), (rows, 0.6)):
        if pool:
            role, n = Counter(r[2] for r in pool).most_common(1)[0]
            if n / len(pool) >= share and (pool is same or len(pool) >= 3):
                return role
    return None


# ------------------------------------------------------------------ 컷 고르기
def _allowed(p: dict, ind: str, short: str) -> bool:
    return not p.get('only') or ind in p['only'] or short in p['only']


def _score(p: dict, role: str, keys: Dict[str, int], ph: str, ind: str, text: str, never: list) -> Optional[dict]:
    if role not in p['roles'] or p.get('view') == 'back' or p.get('wide'):
        return None
    if any(rx.search(text) and p['stage'][0] in ks for rx, ks in never):   # '기다리지 않는다'는 문장에 기다리는 그림은 올리지 않는다
        return None
    best, key, kw = 0.0, None, 0
    for i, k in enumerate(p['stage']):
        w = keys.get(k)
        if not w:
            continue
        v = w * (1 if i == 0 else 0.88 if i == 1 else 0.78)
        if v > best:
            best, key, kw = v, k, w
    if not best:
        return None
    idx = p['roles'].index(role)
    foreign = p.get('loc') != 'kr'
    ok_foreign = '외국인' in text or (p['id'] == 'st-hotel-guest' and ind == 'HT')   # 해외 모델 컷은 문장이 외국인을 말하거나 호텔 투숙객일 때만
    if foreign and not ok_foreign:
        return None
    s = best * 2 + (1.5 if idx == 0 else 1.2 - min(0.8, idx * 0.08)) + (1 if '*' in p['inds'] or ind in p['inds'] else 0) + (0.8 if p.get('only') else 0) \
        + {'A': 0.4, 'B': 0, 'C': -0.7}.get(p.get('grade'), 0) + (2 if foreign else 0)
    return {'id': p['id'], 's': round(s, 2), 'fit': 'ok' if kw >= OK else 'tmp', 'key': key}


def rank(text: Any, phase: str, ind: str = '', short: str = '', tag: str = '', want: Optional[dict] = None) -> List[dict]:
    """이 문장에 올릴 수 있는 컷 — 점수 큰 것부터 [{ id, s, fit, key }]. 문장을 못 읽으면 빈 목록"""
    d = doc()
    n = want or need(text, phase, ind, short, tag)
    if not n.get('pick') and (not n.get('role') or not n.get('keys')):
        return []
    ph = 'A' if str(phase).upper().startswith('A') else 'B'
    t = re.sub(r'<[^>]+>', ' ', str(text or ''))
    keys = {k: w for k, w in n['keys']}
    out = [c for c in (_score(p, n['role'], keys, ph, ind, t, d['_never'].get(ph, [])) for p in d['people'] if _allowed(p, ind, short)) if c]
    out.sort(key=lambda c: -c['s'])
    hand = d['_by'].get(n.get('pick') or '')
    if hand:   # 이 문장(같은 · 아주 가까운 본보기 문장)에 손으로 고른 컷 — 맨 앞에. 점수로 고른 것은 그 컷을 못 쓸 때(이미 쓴 그림)의 다음 후보다
        was = next((c for c in out if c['id'] == hand['id']), None)
        out = [{'id': hand['id'], 's': HAND, 'fit': 'ok', 'key': was['key'] if was else hand['stage'][0], 'hand': True}] + [c for c in out if c['id'] != hand['id']]
    return out


def assign(slots: Sequence[dict], ind: str = '', short: str = '', used: Iterable[str] = ()) -> Dict[Any, Optional[dict]]:
    """한 벌(가치 제안 상세 장들)의 인물 칸을 한꺼번에 채운다.
    slots: [{ key, sheet, row, phase('B'|'A'), text, tag?, keep?(지금 놓인 컷 id) · was?(그 컷을 고를 때의 문장 — 지금 문장이 그 문장을 고쳐 쓴 것이면 그대로 둔다) }]
    used: 이 제안서의 다른 장에 이미 쓴 컷 id. → { key: { id, src, fit, key, s } | None }
    후보가 적은 칸부터 채운다(그 칸의 하나뿐인 후보를 다른 칸이 먼저 가져가지 않게). 같은 입력이면 결과가 같다."""
    d = doc()
    by = d['_by']
    cands = {}
    held = {}
    for sl in slots:
        keep = sl.get('keep')
        if keep in by and sl.get('was') and _dice(_grams(sl.get('text')), _grams(sl['was'])) >= SAME:   # 고쳐 쓴 문장 — 놓여 있던 컷 그대로
            held[sl['key']] = {'id': keep, 's': 99.0, 'fit': sl.get('fit') or 'ok', 'key': sl.get('stage') or by[keep]['stage'][0], 'hand': True}
            cands[sl['key']] = [held[sl['key']]]
            continue
        cands[sl['key']] = rank(sl.get('text'), sl.get('phase'), ind, short, sl.get('tag') or '')
    used_pic = set()
    for pid in used:
        p = by.get(pid)
        if p:
            used_pic.update(p['pics'])
    deck = {'root': set(), 'rd': set(), 'rootB': set(), 'look': set()}
    sheets: Dict[Any, dict] = {}
    picks: Dict[Any, Optional[dict]] = {}
    mate = {}
    rows: Dict[Tuple[Any, Any], list] = {}
    for sl in slots:
        rows.setdefault((sl.get('sheet'), sl.get('row')), []).append(sl['key'])
    for ks in rows.values():
        for k in ks:
            mate[k] = next((o for o in ks if o != k), None)
    rd = lambda m: f"{m['root']}|{m['dir']}"   # noqa: E731

    def sheet_of(sh):
        return sheets.setdefault(sh, {'rd': set(), 'look': set(), 'rootB': set(), 'rootA': set()})

    def free(c, sl):
        p, t = by[c['id']], sheet_of(sl.get('sheet'))
        if any(k in used_pic for k in p['pics']):
            return False
        if c.get('hand'):   # 손으로 고른 컷 · 놓여 있던 컷 — 같은 그림은 한 번만 지킨다(자세 규칙은 손으로 고를 때 보았다)
            return True
        for m in p['mems']:
            if rd(m) in t['rd'] or (sl.get('phase') == 'B' and m['root'] in t['rootB']):
                return False
        other = picks.get(mate.get(sl['key']))
        if other and any(m['root'] == n['root'] for m in p['mems'] for n in by[other['id']]['mems']):
            return False
        return True

    def pen(c, sl):
        if c.get('hand'):
            return 0
        p, t = by[c['id']], sheet_of(sl.get('sheet'))
        v = (8 if p['look'] in t['look'] else 5 if p['look'] in deck['look'] else 0) if p.get('look') else 0
        k = 0.45 if len(p['mems']) > 1 else 1
        for m in p['mems']:
            v += k * (4 if rd(m) in deck['rd'] else 2.5 if m['root'] in deck['root'] else 0)
            if sl.get('phase') == 'B' and m['root'] in deck['rootB']:
                v += 3 * k
            if m['root'] in t['rootA'] or m['root'] in t['rootB']:
                v += 6 * k
        other = picks.get(mate.get(sl['key']))
        if other and other['key'] == c['key']:
            v += 3   # 전과 후가 같은 상황이면 대비가 약하다
        return v

    def take(c, sl):
        p, t = by[c['id']], sheet_of(sl.get('sheet'))
        used_pic.update(p['pics'])
        if p.get('look'):
            deck['look'].add(p['look']); t['look'].add(p['look'])
        for m in p['mems']:
            deck['root'].add(m['root']); deck['rd'].add(rd(m)); t['rd'].add(rd(m))
            if sl.get('phase') == 'B':
                deck['rootB'].add(m['root']); t['rootB'].add(m['root'])
            else:
                t['rootA'].add(m['root'])

    # 놓여 있던 컷 · 손으로 고른 컷이 있는 칸을 먼저(그 컷을 점수로 고르는 다른 칸이 먼저 가져가지 않게), 그다음 후보가 적은 칸부터
    def first(i):
        cs = cands[slots[i]['key']]
        return (0 if cs and cs[0].get('hand') else 1, len(cs), i)

    order = sorted(range(len(slots)), key=first)
    for i in order:
        sl = slots[i]
        best, bs = None, -1e9
        for c in cands[sl['key']]:
            if not free(c, sl):
                continue
            v = c['s'] - pen(c, sl)
            if v > bs:
                best, bs = c, v
        picks[sl['key']] = dict(best, src=by[best['id']]['src']) if best else None
        if best:
            take(best, sl)
    return picks


def picture(pid: str) -> Optional[dict]:
    """인물 칸에 넣는 그림 값 — 누끼는 통째로(contain), 칸의 자리 · 흑백 처리는 레이아웃이 한다"""
    p = person(pid)
    return {'src': p['src'], 'fit': 'contain', 'name': p['name'], 'keep': True} if p else None


def empty() -> dict:
    """맞는 연출이 없는 인물 칸 — 일부러 비워 둔다(「이미지 확인 필요」를 띄우지 않는다)"""
    return {'src': '', 'hidden': True, 'intentional': True, 'name': ''}


def api(body: dict) -> dict:
    """화면의 요청 — { vertical?, ind?, used?: [컷 id · 주소], slots: [{ key, sheet, row, phase, text, tag?, keep?(컷 id · 주소), was? }] }
    → { picks: { key: { id, src, name, fit, stage } | null } }. 자리 60개 · 문장 200자까지만 읽는다."""
    short = str(body.get('vertical') or '')[:60].replace('bs_std_', '')
    ind = industry(short) or (body.get('ind') if body.get('ind') in (doc().get('inds') or {}) else '') or ''

    def pid(v):
        p = person(str(v)) if isinstance(v, str) and person(str(v)) else person_of(v)
        return p['id'] if p else None

    slots = []
    for raw in (body.get('slots') or [])[:60]:
        if not isinstance(raw, dict) or raw.get('key') is None:
            continue
        slots.append({'key': str(raw['key'])[:40], 'sheet': raw.get('sheet'), 'row': raw.get('row'), 'phase': 'A' if str(raw.get('phase') or '').upper().startswith('A') else 'B',
                      'text': str(raw.get('text') or '')[:200], 'tag': str(raw.get('tag') or '')[:80], 'keep': pid(raw.get('keep')), 'was': str(raw.get('was') or '')[:200]})
    used = [x for x in (pid(v) for v in (body.get('used') or [])[:200]) if x]
    got = assign(slots, ind, short, used)
    by = doc()['_by']
    return {'picks': {k: ({'id': c['id'], 'src': c['src'], 'name': by[c['id']]['name'], 'fit': c['fit'], 'stage': c['key']} if c else None) for k, c in got.items()}}
