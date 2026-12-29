# -*- coding: utf-8 -*-
"""가치 제안 (VP) 상세 장(L_VS_CORE_n)의 BEFORE · AFTER 인물 — 문장이 말하는 상황을 그림으로 보여 주는 연출 컷을 고른다.

사용자 지시
  2026-12-14 "before / after 가 단순히 표정만 바뀌는게 아니라 각 워딩에 맞는 상황 연출이 중요해. 표정은 중요하지않아!!!"
  2026-12-24 "인물의 연출만 있으면돼 … 연출이라는건 exact match 가 아니라 seamless match 면 돼"
  2026-12-28 "어색하게 서로 다른 asset 을 합쳐서 표현하는게 있는데 다빼. 하나의 에셋으로만 표현하게해. 그리고 업종별 제품,솔루션 별 더 다양하게 케이스 나눠서 최대한 만들어내봐."
  2026-12-29 "사람이 꼭 하나여야 하는게 아니라 서로다른 asset 을 단순 합성한 느낌이 나는것만 정리해야해"

  자산 · 표   app/web/public/assets/vp/people/upper/<id>.webp · app/data/vp_people.json (app/scripts/vertical_standard/vp_people_import.mjs)
              컷 = 한 사람 또는 함께 찍힌 사진(base)에 옷 색 · 방향만 바꾼 차림, 또는 서로 보고 같은 일을 하는 두 사람(base 에 +). 나란히 붙이기만 한 컷은 없다. 컷마다 세울 수 있는 업종(only)과 흔한 업종(inds)이 적혀 있다.
  사례        업종 44 × 그 업종에 놓는 제품/솔루션마다 전 · 후 문장과 그 문장에 세운 컷(corpus — 표준 덱 264줄 · 핵심 메시지 127줄 포함)
  칸          레이아웃의 인물 칸(data-kind="person" · data-body="upper") — 그림 칸 2 · 3(줄 1 의 전 · 후) · 4 · 5(줄 2 의 전 · 후), 문장은 글 칸 7 · 9 · 14 · 16

고르는 차례(need → rank → assign):
  1. 사례에 있는 문장 · 아주 가까운 문장이면 그 문장에 세워 둔 컷.
  2. 새 문장이면 문장에 적힌 사람(역할)과 동작 · 소품(상황)을 읽어, 그 업종에서 그 모습이 보이는 컷에 점수를 준다 — 무게 9 이상인 상황이 보이면 '맞음(ok)', 가까운 상황만 보이면 '비슷(tmp)'.
     그 위에 비슷한 사례의 표(votes)를 더한다 — 말이 닮은 사례 · 같은 업종 × 같은 제품/솔루션의 사례 12줄이 '설 수 있는 자세'에 표를 던진다. 누구의 이야기인지(손님 | 직원) 적혀 있지 않은
     문장이 대부분이라, 낱말 규칙만으로는 처음 보는 문장의 절반만 맞았다(사례를 한 줄씩 빼고 재면 51 → 76%: 작업 폴더 r15/loo.py).
  3. 문장에서 또렷이 읽지 못하면(seamless) 같은 업종 × 같은 제품/솔루션의 사례에 세운 사람을 먼저, 그다음은 그 업종에 흔한 사람이
     전(수고 · 기다림 · 종이 · 발품) / 후(여유 · 확인 · 응대)의 모습으로 선 컷. 칸을 비우지 않는다.
  4. 문장과 부딪치는 자세는 서지 않는다(clash) — 더위를 말하는데 외투 · 큰 화면을 말하는데 휴대폰을 보는 사람 · 카페가 아닌 곳의 바리스타 · 상자를 든 채 설거지. 규칙은 표(rules)에 적혀 있고, 남는 컷이 없을 때만 푼다.
  5. 한 벌(상세 3장 · 12칸) 안에서: 같은 사람(몸 — mems.root)은 한 번만. 후보가 모자라면 같은 장 · 같은 줄에서만 겹치지 않게 풀고, 그래도 없으면 같은 그림만 피한다.
표정은 보지 않는다. 덱 빌더(vertical_standard/build.py) · 자동 구성(poc/vp_flow.py) · 화면(/api/vp-people)이 이 모듈 하나를 쓴다.
"""
from __future__ import annotations

import json
import math
import re
import zlib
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
NAMED = 11   # 문장에 바로 적힌 동작 · 소품의 무게
PAPER = re.compile(r'종이|수기|손으로 적|수첩|점검표|서류|장부|출력|책자|포스터')   # 종이로 하는 일을 말하는 문장
NEAR = 0.8   # 사례 문장과 이만큼 같으면 그 문장에 적어 둔 값을 쓴다
SAME = 0.55   # 지금 놓인 컷을 고를 때의 문장과 이만큼 같으면 고쳐 쓴 문장으로 보고 그 컷을 그대로 둔다
HAND = 60.0   # 사례 문장에 세워 둔 컷의 점수 — 점수로 고른 어떤 컷보다 높다
CASE = 20.0   # 같은 업종 × 같은 제품/솔루션 사례에 세운 컷의 점수(문장을 또렷이 읽지 못했을 때) — '비슷' 후보보다 높다
AWAY = 4.0   # 다른 단계(전 · 후)에 어울리는 컷에서 빼는 점수
SPREAD = 2.0   # '비슷' 후보의 점수에 문장마다 더해 주는 값의 폭
VOTE = 30.0   # 비슷한 사례의 표를 가장 많이 받은 자세의 점수 — 나머지는 표만큼
READ = 0.25   # 표가 있을 때 문장에서 읽은 점수에 곱하는 값(표가 같은 자세들 사이를 가른다)
NEIGHBORS = 12   # 표를 던지는 사례 문장 수
# 사례 문장이 이 문장과 얼마나 가까운가 = 말의 닮음(0 ~ 1) + 같은 제품/솔루션 · 같은 제품 묶음 · 같은 업종 · 같은 업종 묶음
SAME_ITEM, SAME_FAMILY, SAME_VERTICAL, SAME_IND = 0.25, 0.12, 0.35, 0.05
FOREIGN = re.compile(r'외국인|해외|관광객|여행객|여행자')
# 그림에 보이지 않는 상황 → 가장 가까운 상황(사람을 여럿 겹쳐 세운 줄 장면 · 의사 컷은 없다)
ALIAS = {'crowd': 'wait', 'doctor': 'care'}
# 제품 · 솔루션 · 서비스 이름 → 묶음. 사례에 없는 이름이어도 같은 묶음의 문장에서 그 업종 · 그 단계에 흔한 사람을 읽는다
#   ("제품/솔루션 별로 key message 가 있는데 그 모든 경우와 현재 가지고 있는 업종까지 고려해서 그 모든 케이스를 커버" — 2026-12-23)
FAMILY = [(re.compile(rx, re.I), fam) for rx, fam in (
    (r'케어 서비스|케어플러스|구독|유지 ?보수|A/S', 'service'), (r'키오스크|POS|테이블 오더|셀프 주문', 'kiosk'),
    (r'XR|The Wall|더 월|Onyx|시네마 LED|스페이셜|실외 LED|오디오|사운드', 'immersive'),
    (r'사이니지|TV|QLED|이페이퍼|비디오월|모니터|MagicINFO|매직인포|VXT|LYNK|병원 안내|디스플레이', 'display'),
    (r'에어컨|무풍|공기청정|청정환기|환기|Wi-?Fi KIT|중앙 제어기|콘덴싱|공조|냉난방|에어케어', 'air'),
    (r'SmartThings|스마트싱스|b\.?IoT|DMS|에너지|관제', 'ops'), (r'Flip|전자칠판|회의실|SecuThru|CounThru|복합기|프린터', 'collab'),
    (r'헬스|워치|안전관리', 'health'), (r'Knox|녹스|갤럭시 탭|갤럭시 북|스마트폰|태블릿|DeX|클래스룸|현장 업무', 'device'),
    (r'세탁기|건조기|에어드레서|냉장고|식기세척기|인덕션|쇼케이스|청소기', 'appliance'),
)]


def family(tag: Any) -> str:
    """제품 · 솔루션 이름의 묶음(모르면 빈 문자열)"""
    t = str(tag or '')
    return next((fam for rx, fam in FAMILY if rx.search(t)), '')


def item_of(tag: Any) -> str:
    """제품 · 솔루션 이름 → 사례표의 항목(모르면 빈 문자열). 실제 제안서의 이름은 DSS 이름이라 짧은 이름과 다를 수 있다 — 표의 말(items)로 알아본다"""
    t = str(tag or '')
    return next((k for k, rx in doc()['_items'] if rx.search(t)), '') if t else ''


# 문장에서 사람 · 동작을 읽지 못했을 때의 전(BEFORE) 연출 — 역할 묶음마다 '도입 전의 수고'로 어색하지 않게 이어지는 모습(무게는 OK 미만 → '비슷')
SEAM_B = {
    'cust': [('wait', 7), ('worry', 7), ('seek', 7), ('ticket', 6), ('crowd', 6), ('ask', 6), ('arrive', 5), ('home', 4), ('luggage', 4), ('phone', 4)],
    'staff': [('clip', 7), ('board', 7), ('patrol', 6), ('box', 6), ('ask', 6), ('serve', 5), ('guide', 5), ('tablet', 4)],
    'pro': [('clip', 7), ('patrol', 6), ('care', 6), ('ask', 6), ('lecture', 5), ('tablet', 4)],
    'office': [('clip', 7), ('commute', 6), ('laptop', 6), ('patrol', 6), ('meet', 5), ('box', 5), ('phone', 4)],
    'field': [('patrol', 7), ('clip', 7), ('scan', 6), ('box', 6), ('radio', 6), ('fix', 5)],
}


@lru_cache(maxsize=2)
def _doc(stamp: float) -> dict:
    d = json.loads(DATA.read_text(encoding='utf-8'))
    d['_by'] = {p['id']: p for p in d['people']}
    d['_src'] = {p['src']: p for p in d['people']}
    exact: Dict[Tuple[str, str], list] = {}
    by_tag: Dict[Tuple[str, str], list] = {}
    prior: Dict[Tuple[str, str], Counter] = {}
    phase_prior: Dict[Tuple[str, str], Counter] = {}
    fam_prior: Dict[Tuple[str, str, str], Counter] = {}
    grams = []
    case: Dict[Tuple[str, str, str], list] = {}
    d['_items'] = [(k, re.compile(rx, re.I)) for k, _, rx in d.get('items') or []]
    key_of = {name: k for k, name, _ in d.get('items') or []}
    for row in d['corpus']:
        ph, text, role, ind, short, keys, tag = row[:7]   # 여덟째 = 그 문장에 세운 컷
        exact.setdefault((ph, _norm(text)), []).append(row)
        grams.append((_grams(text), row))
        prior.setdefault((ind, d['roles'][role][1]), Counter())[role] += 1
        for where in (short, ind, ''):   # 세부 업종 → 업종 묶음 → 전체
            phase_prior.setdefault((ph, where), Counter())[role] += 1
            if family(tag):
                fam_prior.setdefault((ph, family(tag), where), Counter())[role] += 1
        by_tag.setdefault((ph, key_of.get(tag, tag)), []).append(row)
        case.setdefault((ph, short, key_of.get(tag, tag)), []).append(row)
    d['_exact'], d['_grams'], d['_tag'], d['_case'] = exact, grams, by_tag, case
    d['_shown'] = {k for p in d['people'] for k in p['stage']}   # 그림에 보이는 상황
    d['_prior'] = {k: c.most_common(1)[0][0] for k, c in prior.items()}
    d['_phase_prior'] = {k: c.most_common(1)[0][0] for k, c in phase_prior.items()}   # (단계, 세부 업종 | 업종 묶음 | '') → 그 자리에 가장 흔한 역할
    d['_fam_prior'] = {k: c.most_common(1)[0][0] for k, c in fam_prior.items()}       # (단계, 제품 묶음, 세부 업종 | 업종 묶음 | '') → 가장 흔한 역할
    d['_never'] = {ph: [(re.compile(rx), set(keys)) for rx, keys in rules] for ph, rules in (d.get('never') or {}).items()}
    d['_words'] = [(k, re.compile(rx)) for k, rx in d.get('words') or []]
    d['_rules'] = {}
    for phase, poses, at, kind, rx, unless, why, items in d.get('rules') or []:
        for pose in poses:
            d['_rules'].setdefault(pose, []).append((phase, at, kind, re.compile(rx) if rx else None, re.compile(unless) if unless else None, why, items))
    d['_cue_group'] = {k: g for g, ks in (d.get('cues') or {}).items() for k in ks}
    d['_near'] = _neighbors(d, key_of)
    return d


def _stems(t: Any) -> Counter:
    """말의 앞머리 — 낱말마다 앞 두 글자 · 세 글자. 어미가 달라도 같은 말로 본다: '기다립니다' · '기다리는' → 기다 · 기다리"""
    out: Counter = Counter()
    for w in re.sub(r'[^0-9A-Za-z가-힣 ]', '', re.sub(r'<[^>]+>', ' ', str(t or ''))).split():
        end = re.match(r'(.*?)(습니다|니다)$', w)
        if end and end.group(1):
            w = end.group(1)
            code = ord(w[-1]) - 0xAC00
            if end.group(2) == '니다' and 0 <= code < 11172 and code % 28 == 17:   # 'ㅂ니다' 의 ㅂ 받침을 뗀다(헤맵 → 헤매)
                w = w[:-1] + chr(ord(w[-1]) - 17)
        out[w[:2]] += 1
        if len(w) > 2:
            out[w[:3]] += 1
    return out


def _neighbors(d: dict, key_of: Dict[str, str]) -> dict:
    """사례 문장 → 설 수 있는 자세(여덟째 다음 값)의 찾아보기. 같은 문장을 여러 업종이 쓰면 한 줄로 모은다 — 한 문장은 한 표"""
    uniq: Dict[Tuple[str, str], dict] = {}
    for row in d['corpus']:
        ph, text, _, ind, short, _, tag, pick = row[:8]
        e = uniq.setdefault((ph, _norm(text)), {'ph': ph, 'text': text, 'poses': [], 'short': set(), 'ind': set(), 'item': set(), 'fam': set()})
        for pose in (row[8].split() if len(row) > 8 and row[8] else [d['_by'][pick]['pose']]):
            if pose not in e['poses']:
                e['poses'].append(pose)
        item = key_of.get(tag, tag)
        e['short'].add(short), e['ind'].add(ind), e['item'].add(item), e['fam'].add(family(tag))
        e.setdefault('at', set()).add((short, item))
    rows = list(uniq.values())
    stems = [_stems(e['text']) for e in rows]
    count = Counter(w for f in stems for w in f)
    idf = {w: math.log(1 + len(rows) / n) for w, n in count.items()}   # 드문 말일수록 무겁게
    post: Dict[Tuple[str, str], list] = {}
    at: Dict[Tuple[str, str, str], list] = {}
    for i, f in enumerate(stems):
        size = math.sqrt(sum((n * idf[w]) ** 2 for w, n in f.items())) or 1.0
        for w, n in f.items():
            post.setdefault((rows[i]['ph'], w), []).append((i, n * idf[w] / size))
        for short, item in rows[i]['at']:
            at.setdefault((rows[i]['ph'], short, item), []).append(i)
    return {'rows': rows, 'idf': idf, 'post': post, 'at': at, 'rare': math.log(1 + len(rows))}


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
    return _visible(d, out.items())


def _visible(d: dict, pairs: Iterable[Tuple[str, int]]) -> List[Tuple[str, int]]:
    """그림에 보이지 않는 상황은 가장 가까운 상황으로(ALIAS) — 큰 무게부터"""
    out: Dict[str, int] = {}
    for k, w in pairs:
        k = k if k in d['_shown'] else ALIAS.get(k, k)
        out[k] = max(out.get(k, 0), w)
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
    """사례 문장에 세워 둔 컷"""
    return row[7] if len(row) > 7 and row[7] else None


def need(text: Any, phase: str, ind: str = '', short: str = '', tag: str = '') -> dict:
    """문장이 바라는 연출 — { role, keys [(키, 무게)], by } (by: 'label' 사례에 있는 문장 · 'words' 문장에 적힌 사람과 동작 · 'near' 아주 가까운 사례 문장 ·
    'cue' 문장에 적힌 동작 · 소품 낱말 · 'item' 그 줄의 제품 · 솔루션에서 흔한 값 · 'seamless' 또렷이 못 읽음 · '' 문장이 없음). label · near 는 그 문장에 세워 둔 컷(pick)도 준다"""
    d = doc()
    t = re.sub(r'<[^>]+>', ' ', str(text or '')).strip()
    ph = 'A' if str(phase).upper().startswith('A') else 'B'
    x = {'ind': ind, 'short': short, 'tag': tag}
    none = {'role': None, 'keys': [], 'by': ''}
    if not t:
        return none
    hits = d['_exact'].get((ph, _norm(t)))
    if hits:   # 사례에 있는 문장 — 같은 문장이 여러 업종에 있으면 이 업종 것 · 이 제품 것 먼저, 다른 업종 것이면 이 업종에 세울 수 있는 차림의 컷
        item = item_of(tag)
        order = sorted(hits, key=lambda r: (r[4] != short, r[3] != ind, bool(item) and item_of(r[6]) != item))
        row = order[0] if order[0][4] == short else next((r for r in order if _hand(r) and _allowed(d['_by'][_hand(r)], ind, short)), order[0])
        return {'role': row[2], 'keys': [tuple(k) for k in row[5]], 'by': 'label', 'pick': _hand(row)}
    actor = _actor(t)
    sits = []
    for rx, sit in SITS[ph]:
        if rx.search(t) and sit not in sits:
            sits.append(sit)
        if len(sits) == 2:
            break
    # 가장 가까운 사례 문장(같은 단계) · 그 줄의 제품 · 솔루션에서 흔한 역할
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
    if best is not None and sim >= NEAR and (not role or role == best[2]) and (best[3] == ind or not ind):   # 아주 가까운 같은 업종 묶음의 사례 문장 — 그 문장에 적어 둔 값
        return {'role': best[2], 'keys': [tuple(k) for k in best[5]], 'by': 'near', 'pick': _hand(best)}
    if cues:   # 동작 낱말이 적혀 있다 — 주어가 없으면 그 동작을 하는 쪽(손님 | 직원)의 이 업종에서 흔한 역할로 읽는다(새 문장은 그림에 보이는 동작을 쓴다)
        who = role or _cue_role(d, d['_cue_group'].get(cues[0]), ph, ind, short, tag)
        if who:
            return {'role': who, 'keys': _visible(d, [(k, 11) for k in cues]), 'by': 'cue'}
    if role and not sits:   # 사람은 적혀 있지만 동작이 없다 — 후(AFTER)는 '그 일을 덜어 낸 모습', 전(BEFORE)은 그 사람의 '도입 전 수고'로 이어 준다
        if ph != 'A':
            return _seamless(d, ph, role, t, x, tag)
        return {'role': role, 'keys': [(k, min(w, OK - 1)) for k, w in stages(ph, role, ['ok'], t, x)], 'by': 'words'}
    if sits and not role:   # 동작은 적혀 있고 사람은 없다 — 그 줄의 제품 · 솔루션을 다루는 본보기 문장에서 이 단계에 뚜렷이 흔한 사람
        role = _item_role(d, ph, tag, ind, exclude=_norm(t))
        if role:
            keys = stages(ph, role, sits, t, x)
            if keys and keys[0][1] >= OK:   # 그 사람에게 그 동작이 '맞음'으로 풀릴 때만(짐작에 짐작을 얹지 않는다)
                return {'role': role, 'keys': keys, 'by': 'item'}
    return _seamless(d, ph, role, t, x, tag)   # 또렷이 읽지 못한 문장 — 칸을 비우지 않고 어색하지 않게 이어지는 연출로


def _seamless(d: dict, ph: str, role: Optional[str], t: str, x: dict, tag: str = '') -> dict:
    """문장에서 사람 · 동작을 또렷이 읽지 못했을 때 — 그 업종의 그 단계에 흔한 사람이 전(수고) / 후(여유 · 확인)의 모습으로 선 연출.
    exact match 가 아니라 seamless match(사용자 2026-12-24): 문장의 낱말을 그림에서 찾지 않고, 문장과 어색하지 않게 이어지는지만 본다."""
    ind, short, fam = x.get('ind') or '', x.get('short') or '', family(tag)
    # 누구를 세울지 — 문장에 적힌 사람 → 그 제품 · 솔루션을 다루는 본보기 문장에 흔한 사람 → 같은 제품 묶음의 문장에서 이 업종에 흔한 사람 →
    #   이 업종의 이 단계에 흔한 사람 → 이 업종의 손님 · 직원 · 담당자 → 전체에서 흔한 사람. 앞의 사람에게 이 업종에서 쓸 컷이 없으면 rank 가 다음 사람으로 넘어간다(alts).
    order = [role, _item_role(d, ph, tag, ind)] + [d['_fam_prior'].get((ph, fam, w)) for w in (short, ind) if fam and w] + [d['_phase_prior'].get((ph, w)) for w in (short, ind) if w] \
        + ([d['_fam_prior'].get((ph, fam, ''))] if fam else []) + [d['_prior'].get((ind, g)) for g in ('cust', 'staff', 'office', 'pro', 'field')] + [d['_phase_prior'].get((ph, ''))]
    roles = [r for i, r in enumerate(order) if r and r in d['roles'] and r not in order[:i]]
    if not roles:
        return {'role': None, 'keys': [], 'by': ''}

    def keys_of(r):
        if ph == 'B':
            return _visible(d, SEAM_B.get(d['roles'][r][1], SEAM_B['cust']))
        return [(k, min(w, OK - 1)) for k, w in stages(ph, r, ['ok'], t, x)]

    return {'role': roles[0], 'keys': keys_of(roles[0]), 'by': 'seamless', 'alts': [(r, keys_of(r)) for r in roles[1:]], 'who': role}   # who = 문장에 적힌 사람(없으면 None)


def _cue_role(d: dict, side: Optional[str], ph: str, ind: str, short: str, tag: str) -> Optional[str]:
    """주어 없이 동작만 적힌 문장 — 그 동작을 하는 쪽(손님 | 일하는 사람)의 이 업종 역할.
    일하는 쪽은 이 제품 묶음 · 이 업종의 본보기 문장에 흔한 '일하는 사람'을 먼저 본다(사무실 문장에 카페 직원이 서지 않게)."""
    if side != 'staff':
        return _role_for(side, ind, d)
    fam = family(tag)
    order = [d['_fam_prior'].get((ph, fam, w)) for w in (short, ind) if fam and w] + [d['_phase_prior'].get((ph, w)) for w in (short, ind) if w] \
        + [d['_prior'].get((ind, g)) for g in ('staff', 'office', 'pro', 'field')]
    return next((r for r in order if r and d['roles'][r][1] != 'cust'), None) or _role_for(side, ind, d)


def _item_role(d: dict, ph: str, tag: str, ind: str, exclude: str = '') -> Optional[str]:
    rows = [r for r in d['_tag'].get((ph, item_of(tag) or tag), []) if _norm(r[1]) != exclude] if tag else []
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
def _place(ids: Sequence[str], ind: str, short: str) -> bool:
    """업종 목록에 이 업종이 들어 있는가 — 세부 업종을 모르고 묶음(FB …)만 알면 그 묶음의 업종이 하나라도 있으면 된다"""
    verticals = doc()['verticals']
    if '*' in ids:
        return True
    if short in verticals:
        return short in ids
    return bool(ind) and any(verticals.get(v) == ind for v in ids)


def _allowed(p: dict, ind: str, short: str) -> bool:
    """이 업종에 세울 수 있는 차림인가(only 가 없으면 어디나). 업종을 모르면 어디나 어울리는 차림만"""
    return not p.get('only') or _place(p['only'], ind, short)


def _at_home(p: dict, ind: str, short: str) -> bool:
    """그 업종에 흔히 있는 차림인가"""
    return _place(p['inds'], ind, short)


def clash(pose: str, phase: str, text: Any, ind: str = '', short: str = '', item: str = '') -> str:
    """이 자세가 이 문장과 부딪치는가 — 까닭(부딪치지 않으면 빈 문자열). 규칙은 표에 있다: 'ban' 은 낱말이 있으면, 'only' 는 낱말이 없으면 서지 못한다"""
    ph = 'A' if str(phase).upper().startswith('A') else 'B'
    t = str(text or '')
    for when, at, kind, rx, unless, why, items in doc()['_rules'].get(pose, ()):
        if (when and when != ph) or (items and item not in items) or (at and not _place(at, ind, short)):
            continue
        hit = rx is None or bool(rx.search(t))
        if not hit if kind == 'only' else hit and not (unless and unless.search(t)):
            return why
    return ''


def _pool(d: dict, ph: str, text: str, ind: str, short: str, tag: str, strict: bool = True) -> List[dict]:
    """이 업종에 세울 수 있고 이 문장과 부딪치지 않는 컷(strict 가 아니면 부딪침은 보지 않는다)"""
    item = item_of(tag)
    bad = {pose for pose in d['_rules'] if clash(pose, ph, text, ind, short, item)} if strict else ()
    return [p for p in d['people'] if p['pose'] not in bad and _allowed(p, ind, short)]


def _foreign(p: dict, text: str, ind: str) -> bool:
    """이 문장에 세우지 않는 해외 모델 컷인가 — 문장이 외국인 · 여행객을 말하거나, 호텔의 가운 차림 투숙객일 때만 세운다"""
    return p.get('loc') != 'kr' and not (FOREIGN.search(text) or (p['pose'] == 'gs' and ind == 'HT'))


def _score(p: dict, role: str, keys: Dict[str, int], ph: str, ind: str, short: str, text: str, never: list) -> Optional[dict]:
    if role not in p['roles']:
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
    if _foreign(p, text, ind):
        return None
    s = best * 2 + (1.5 if idx == 0 else 1.2 - min(0.8, idx * 0.08)) + (1 if _at_home(p, ind, short) else 0) + (0.8 if p.get('only') else 0) + (2 if foreign else 0) \
        - (AWAY if p.get('ph') and p['ph'] != ph else 0) \
        - (AWAY if ph == 'B' and p['stage'][0] in ('tablet', 'laptop') and PAPER.search(text) else 0)
    # 첫째 줄: 웃으며 화면을 보는 사람이 수고를 말하는 문장에, 갸웃하는 사람이 나아진 문장에 서지 않게 · 둘째 줄: 종이로 적는다는 문장에 태블릿 · 노트북을 든 사람이 서지 않게
    return {'id': p['id'], 's': round(s, 2), 'fit': 'ok' if kw >= OK else 'tmp', 'key': key}


def _case_cuts(d: dict, ph: str, tag: str, ind: str, short: str, text: str, who: Optional[str]) -> Dict[str, float]:
    """같은 업종 × 같은 제품/솔루션의 사례에 세운 컷 → { 컷 id: 그 사례 문장과 가까운 정도 }. 그 업종의 사례가 없으면 같은 묶음 업종의 사례에서.
    who = 문장에 적힌 사람 — 적혀 있으면 그 사람일 수 있는 컷만"""
    item = item_of(tag)
    if not item:
        return {}
    g, out = _grams(text), {}
    for r in d['_case'].get((ph, short, item)) or [r for r in d['_tag'].get((ph, item), []) if ind and r[3] == ind]:
        p = d['_by'][r[7]]
        if _allowed(p, ind, short) and (not who or who in p['roles']):
            out[p['id']] = max(out.get(p['id'], 0.0), _dice(g, _grams(r[1])))
    return out


def votes(text: Any, phase: str, ind: str = '', short: str = '', tag: str = '') -> Dict[str, float]:
    """비슷한 사례 문장들이 던진 표 — { 자세: 0 ~ 1(가장 많이 받은 자세가 1) }. 말이 닮은 사례와, 말이 달라도 같은 업종 × 같은 제품/솔루션의 사례가 던진다"""
    near = doc()['_near']
    ph = 'A' if str(phase).upper().startswith('A') else 'B'
    item, fam = item_of(tag), family(tag)
    f = _stems(text)
    size = math.sqrt(sum((n * near['idf'].get(w, near['rare'])) ** 2 for w, n in f.items())) or 1.0
    close: Dict[int, float] = {}
    for w, n in f.items():
        for i, x in near['post'].get((ph, w), ()):
            close[i] = close.get(i, 0.0) + n * near['idf'][w] / size * x
    for i in near['at'].get((ph, short, item), ()):
        close.setdefault(i, 0.0)
    order = []
    for i, s in close.items():
        e = near['rows'][i]
        if e['poses']:
            order.append((s + (SAME_ITEM if item and item in e['item'] else SAME_FAMILY if fam and fam in e['fam'] else 0) + (SAME_VERTICAL if short in e['short'] else SAME_IND if ind in e['ind'] else 0), i))
    order.sort(key=lambda x: (-x[0], x[1]))
    out: Dict[str, float] = {}
    for s, i in order[:NEIGHBORS]:
        for j, pose in enumerate(near['rows'][i]['poses']):   # 앞에 적힌 자세가 더 어울린다
            out[pose] = out.get(pose, 0.0) + s * s * 0.9 ** j
    top = max(out.values(), default=0.0)
    return {k: v / top for k, v in out.items()} if top else {}


def rank(text: Any, phase: str, ind: str = '', short: str = '', tag: str = '', want: Optional[dict] = None, strict: bool = True) -> List[dict]:
    """이 문장에 올릴 수 있는 컷 — 점수 큰 것부터 [{ id, s, fit, key }]. 문장이 없으면 빈 목록. strict = 문장과 부딪치는 자세를 뺀다(남는 것이 없으면 빼지 않고 고른다)"""
    d = doc()
    n = want or need(text, phase, ind, short, tag)
    if not n.get('pick') and (not n.get('role') or not n.get('keys')):
        return []
    ph = 'A' if str(phase).upper().startswith('A') else 'B'
    t = re.sub(r'<[^>]+>', ' ', str(text or ''))
    never = d['_never'].get(ph, [])
    hand = d['_by'].get(n.get('pick') or '')   # 사례 문장에 세워 둔 컷(아래에서 다른 사람으로 다시 읽어도 잃지 않게 먼저 적어 둔다)
    pool = _pool(d, ph, t, ind, short, tag, strict)

    def cands(m):
        for role, role_keys in [(m['role'], m['keys'])] + list(m.get('alts') or []):   # alts = seamless 일 때 차례로 세워 볼 다른 사람
            keys = {k: w for k, w in role_keys}
            got = [c for c in (_score(p, role, keys, ph, ind, short, t, never) for p in pool) if c]
            home = [c for c in got if _at_home(d['_by'][c['id']], ind, short)]   # 그 업종에 흔히 있는 차림의 사람이 있으면 그 사람들 가운데서(매장 앞치마 차림이 사무실 문장에 서지 않게)
            named = [c for c in got if keys[c['key']] >= NAMED]                 # 문장에 바로 적힌 동작 · 소품이 보이는 컷
            if named and home and not any(c in named for c in home):              # 흔한 차림의 사람 가운데 그 동작을 하는 컷이 없다 — 세울 수 있는 차림 가운데 그 동작을 하는 컷을 앞에
                return named + home
            if home or got:
                return home or got
        return []

    out = cands(n) if n.get('role') and n.get('keys') else []
    if not any(c['fit'] == 'ok' for c in out) and n.get('by') not in ('seamless', '') and n.get('role') in d['roles'] and n.get('keys'):
        # 읽은 동작(종이에 적는다 · 상자를 나른다 …)을 그 역할의 컷으로는 못 보인다 — 같은 쪽(손님 | 일하는 사람)의, 이 업종에 흔한 차림의 사람이 그 동작을 하는 컷이 있으면 그것을 먼저
        cust = d['roles'][n['role']][1] == 'cust'
        keys = {k: w for k, w in n['keys']}
        best = {}
        for q in pool:
            if '*' in q['inds'] or not _at_home(q, ind, short):
                continue
            r = next((x for x in q['roles'] if (d['roles'][x][1] == 'cust') == cust), None)
            c = _score(q, r, keys, ph, ind, short, t, never) if r else None
            if c and c['fit'] == 'ok' and c['s'] > best.get(c['id'], {'s': -1})['s']:
                best[c['id']] = dict(c, s=round(c['s'] - 2, 2))
        if best:
            out = list(best.values())
    if not out and n.get('by') != 'seamless' and t.strip():   # 읽은 사람 · 동작을 보여 줄 컷이 이 업종에 없다 — 비우지 않고 어색하지 않게 이어지는 연출로(seamless · '비슷')
        n = _seamless(d, ph, n.get('role'), t.strip(), {'ind': ind, 'short': short, 'tag': tag}, tag)
        if n.get('role'):
            out = [dict(c, fit='tmp') for c in cands(n)]
    # 뜻으로 가릴 수 없는 후보들('비슷' — 점수 차이가 SPREAD 안) 가운데서는 문장마다 다른 컷이 나오게 한다. 늘 같은 한 컷이 맨 앞이면 제안서마다 같은 사람이 선다.
    #   문장 · 제품 · 컷 이름으로 정하는 값이라 같은 문장이면 언제나 같은 컷이다.
    spread = lambda pid: SPREAD * (zlib.crc32(f"{t.strip()}|{tag}|{pid}".encode()) % 1000) / 1000   # noqa: E731
    # 같은 자세 · 같은 뜻의 차림이 여럿이면 점수가 같다 — '맞음' 후보에도 작은 차이를 주어 늘 같은 색 옷이 서지 않게 한다
    out = [dict(c, s=round(c['s'] + (spread(c['id']) if c['fit'] == 'tmp' else spread(c['id']) / 4), 2)) for c in out]
    here = {p['id'] for p in pool}
    case = {pid: near for pid, near in _case_cuts(d, ph, tag, ind, short, t, n.get('who')).items() if pid in here}
    if n.get('by') == 'seamless' and case:   # 문장만으로는 누구의 어떤 모습인지 또렷하지 않다 — 이 업종 × 이 제품/솔루션의 사례에 세운 사람이 먼저
        out = [{'id': pid, 's': round(CASE + 10 * near + spread(pid), 2), 'fit': 'tmp', 'key': d['_by'][pid]['stage'][0], 'case': True} for pid, near in case.items()] + [c for c in out if c['id'] not in case]
    elif case:
        out = [dict(c, s=round(c['s'] + 1, 2)) if c['id'] in case else c for c in out]
    # 비슷한 사례의 표 — 문장에서 읽은 점수는 표가 비슷한 자세들 사이를 가르는 값으로 줄인다. 표를 받은 자세의 컷은 읽은 역할과 달라도 후보에 든다
    vote = votes(t, ph, ind, short, tag)
    m = max((vote.get(p['pose'], 0.0) for p in pool), default=0.0)
    if m:
        read = {c['id']: c for c in out}
        out = []
        for p in pool:
            c, got = read.get(p['id']), vote.get(p['pose'], 0.0) / m
            if not c and (not got or _foreign(p, t, ind) or any(rx.search(t) and p['stage'][0] in ks for rx, ks in never)):
                continue
            s = VOTE * got + READ * (c['s'] if c else 0) + (1 if _at_home(p, ind, short) else 0) - (AWAY if p.get('ph') and p['ph'] != ph else 0) + spread(p['id']) / 4
            out.append(dict(c or {'id': p['id'], 'fit': 'tmp', 'key': p['stage'][0]}, s=round(s, 2)))
    out.sort(key=lambda c: -c['s'])
    if hand and _allowed(hand, ind, short):   # 이 문장(같은 · 아주 가까운 사례 문장)에 세워 둔 컷 — 맨 앞에. 점수로 고른 것은 그 컷을 못 쓸 때(이미 쓴 그림)의 다음 후보다
        was = next((c for c in out if c['id'] == hand['id']), None)
        out = [{'id': hand['id'], 's': HAND, 'fit': 'ok', 'key': was['key'] if was else hand['stage'][0], 'hand': True}] + [c for c in out if c['id'] != hand['id']]
    return out if out or not strict else rank(text, phase, ind, short, tag, want, strict=False)


def assign(slots: Sequence[dict], ind: str = '', short: str = '', used: Iterable[str] = ()) -> Dict[Any, Optional[dict]]:
    """한 벌(가치 제안 상세 장들)의 인물 칸을 한꺼번에 채운다.
    slots: [{ key, sheet, row, phase('B'|'A'), text, tag?, keep?(지금 놓인 컷 id) · was?(그 컷을 고를 때의 문장 — 지금 문장이 그 문장을 고쳐 쓴 것이면 그대로 둔다) }]
    used: 이 제안서의 다른 장에 이미 쓴 컷 id. → { key: { id, src, fit, key, s } | None }
    한 벌에 같은 사람(몸)은 한 번 — 옷 색만 다른 같은 사람도 되풀이로 보인다. 후보가 적은 칸부터 채운다(그 칸의 하나뿐인 후보를 다른 칸이 먼저 가져가지 않게). 같은 입력이면 결과가 같다."""
    d = doc()
    by = d['_by']
    cands = {}
    for sl in slots:
        keep = sl.get('keep')
        if keep in by and sl.get('was') and _dice(_grams(sl.get('text')), _grams(sl['was'])) >= SAME:   # 고쳐 쓴 문장 — 놓여 있던 컷 그대로
            cands[sl['key']] = [{'id': keep, 's': 99.0, 'fit': sl.get('fit') or 'ok', 'key': sl.get('stage') or by[keep]['stage'][0], 'held': True}]
            continue
        cands[sl['key']] = rank(sl.get('text'), sl.get('phase'), ind, short, sl.get('tag') or '')
    seen_pic, seen_root = set(), set()   # 이 제안서에 이미 선 그림 · 사람
    in_sheet: Dict[Any, set] = {}        # 장마다 선 사람
    picks: Dict[Any, Optional[dict]] = {}
    rows: Dict[Tuple[Any, Any], list] = {}
    for sl in slots:
        rows.setdefault((sl.get('sheet'), sl.get('row')), []).append(sl['key'])
    mate = {k: next((o for o in ks if o != k), None) for ks in rows.values() for k in ks}
    roots = lambda pid: {m['root'] for m in by[pid]['mems']}   # noqa: E731

    def take(pid, sheet=None):
        seen_pic.update(by[pid]['pics'])
        seen_root.update(roots(pid))
        if sheet is not None:
            in_sheet.setdefault(sheet, set()).update(roots(pid))

    for pid in used:
        if pid in by:
            take(pid)

    def new(c):
        return not any(k in seen_pic for k in by[c['id']]['pics'])

    def fresh(c, sl):   # 한 벌에 같은 사람은 한 번(놓여 있던 컷은 그림만 겹치지 않으면 그대로)
        return new(c) and (c.get('held') or not roots(c['id']) & seen_root)

    def apart(c, sl):   # 후보가 모자란 자리 — 같은 장에서만 같은 사람이 겹치지 않게
        return new(c) and not roots(c['id']) & in_sheet.get(sl.get('sheet'), set())

    def loose(c, sl):   # 그래도 없으면 같은 그림만 피한다(빈 칸보다 되풀이가 낫다)
        return new(c)

    def pen(c, sl):
        other = picks.get(mate.get(sl['key']))
        return (6 if roots(c['id']) & seen_root else 0) + (3 if other and other['key'] == c['key'] else 0)   # 전과 후가 같은 상황이면 대비가 약하다

    def choose(cs, sl, ok):
        best, bs = None, -1e9
        for c in cs:
            if ok(c, sl):
                v = c['s'] - (0 if c.get('held') else pen(c, sl))
                if v > bs:
                    best, bs = c, v
        return best

    def seams(sl, strict):
        """읽은 연출의 후보가 모두 쓰였다 — 그 업종 · 그 단계에 어색하지 않게 이어지는 연출로, 이 업종에 설 수 있는 다음 사람들로 차례로 내려간다.
        strict = 문장과 부딪치는 자세는 뺀다. 그렇게 해도 새 사람이 없을 때만 빼지 않고 다시 본다"""
        ph = 'A' if str(sl.get('phase') or '').upper().startswith('A') else 'B'
        t = re.sub(r'<[^>]+>', ' ', str(sl.get('text') or '')).strip()
        if not t:
            return
        m = _seamless(d, ph, None, t, {'ind': ind, 'short': short, 'tag': sl.get('tag') or ''}, sl.get('tag') or '')
        yield rank(t, ph, ind, short, sl.get('tag') or '', want=m, strict=strict)
        pool = _pool(d, ph, t, ind, short, sl.get('tag') or '', strict)
        for role, role_keys in list(m.get('alts') or []):
            keys = {k: w for k, w in role_keys}
            yield [dict(c, fit='tmp') for c in (_score(p, role, keys, ph, ind, short, t, d['_never'].get(ph, [])) for p in pool) if c]

    # 놓여 있던 컷 · 사례 문장에 세워 둔 컷이 있는 칸을 먼저(그 컷을 점수로 고르는 다른 칸이 먼저 가져가지 않게), 그다음 후보가 적은 칸부터
    def first(i):
        cs = cands[slots[i]['key']]
        return (0 if cs and cs[0].get('held') else 1 if cs and cs[0].get('hand') else 2, len(cs), i)

    for i in sorted(range(len(slots)), key=first):
        sl = slots[i]
        pools = [cands[sl['key']]]
        best = choose(pools[0], sl, fresh)
        for strict in (True, False):
            if best:
                break
            for more in seams(sl, strict):   # 같은 사람을 되풀이하기 전에, 이 업종에 설 수 있는 다른 사람을 먼저 찾는다
                pools.append(more)
                best = choose(more, sl, fresh)
                if best:
                    break
        for ok in (apart, loose):
            best = best or next((b for b in (choose(cs, sl, ok) for cs in pools) if b), None)
        picks[sl['key']] = {**{k: v for k, v in best.items() if k != 'held'}, 'src': by[best['id']]['src']} if best else None
        if best:
            take(best['id'], sl.get('sheet'))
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
    → { picks: { key: { id, src, name, fit, stage } | null } }. 자리 60개 · 문장 200자까지만 읽는다.
    { vertical?, ind?, rank: { phase, text, tag } } → { order: [컷 id] } — 인물 고르기 팝업이 그 칸의 문장 · 제품에 어울리는 차례로 보인다."""
    short = str(body.get('vertical') or '')[:60].replace('bs_std_', '')
    ind = industry(short) or (body.get('ind') if body.get('ind') in (doc().get('inds') or {}) else '') or ''
    if isinstance(body.get('rank'), dict):
        ask = body['rank']
        return {'order': [c['id'] for c in rank(str(ask.get('text') or '')[:200], str(ask.get('phase') or 'B'), ind, short, str(ask.get('tag') or '')[:80])[:200]]}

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
