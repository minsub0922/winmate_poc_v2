# -*- coding: utf-8 -*-
"""시장 분석 (MI) 인물 칸에 놓을 연출 고르기 — 업종 · 그 칸이 바라는 사람 · 곁의 글.

사용자 지시(2026-12-24): "mi 레이아웃에 인물 연출 사진이 사용되는 요소들이 있어. 현재는 해당 에셋이 너무 부족해서 여러 상황을 커버하지 못해.
현재 우리가 다루는 업종별, 그리고 다양한 상황 (여러 사업제안서 등 검색)을 커버할 수 있도록 에셋을 다각화해."

사용자 지시(2026-12-29): "사람이 꼭 하나여야 하는게 아니라 서로다른 asset 을 단순 합성한 느낌이 나는것만 정리해야해" — 한 사람 · 함께 찍힌 사진 · 서로 보거나 같은 일을 하는 장면. 각자 카메라를 보고 나란히 선 연출은 없다.

  목록 · 표   build/toc/mi_people.txt → app/data/mi_people.json (build/toc/mi_people.mjs) · 그림 app/web/public/assets/mi/people/full | upper
  칸          app/data/mi_layouts.json 의 인물 칸 — body(전신 · 상반신) · want(바라는 사람) · of(그 사람을 이름으로 말하는 글 칸) · near(그 상황을 말하는 글 칸) · box(칸 크기)

고르는 차례(rank → assign):
  1. 그 업종에 서도 되는 연출만 남긴다 — 목록의 업종(main 잘 맞는 곳 · also 어색하지 않은 곳 · * 모든 업종 · not 그 가운데 빼는 곳). old 는 새로 권하지 않는다. ask 가 붙은 연출은 곁의 글이 그 상황을 말할 때만. 다른 업종의 차림(간호복 · 군복 · 가운 …)은 나오지 않는다.
  2. 점수 = 업종 + 칸이 바라는 사람 + 곁의 글에 나오는 낱말(드문 낱말일수록 무겁게) + 칸에 적힌 이름이 말하는 사람으로 보이는 정도(people_search.fit — 설명 자료 app/data/people) + 칸에 크게 들어가는 정도 + 고객마다 다른 작은 흔들림(seed).
  3. 한 장 · 한 제안서 안에서: 같은 사람은 한 번 · 한 장에 같은 자세를 두 번 쓰지 않는다 · 앉은 사람은 선 사람들 옆에 세우지 않는다(글이 부를 때만) · 그 사람을 이름으로 말하는 칸(이해관계자 · 이용자 유형)부터 정한다.
자동 구성(poc/mi_flow.py people) · 화면(/api/mi-people) · 업종 견본(build/toc/build_content.py) · 관리자 인물 고르기가 이 모듈 하나를 쓴다.
"""
from __future__ import annotations

import hashlib
import json
import math
import re
from collections import Counter
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional, Sequence, Tuple

from . import mi_layouts, people_search

DATA = Path(__file__).resolve().parents[1] / 'data' / 'mi_people.json'
SRC = re.compile(r'^/assets/mi/people/(?:(full|upper)/|cut-|person-)([a-z0-9_]+)\.webp$')   # cut- · person- = 2026-12-14 전의 주소(한 폴더)
SIT = frozenset(('sf', 'sm', 'bench'))   # 앉은 자세(벤치 · 휠체어) — 칸마다 통째로 넣으므로, 전신이 여럿 서는 장(6-1)에서는 선 사람만큼 커 보인다
SMALL = .7   # 칸에 통째로 넣었을 때 칸 높이의 이만큼은 차야 한다 — 그보다 작아지는 넓은 무리는 고르지 않는다(app/tests/mi-person-areas-ui.mjs 와 같은 기준)


@lru_cache(maxsize=2)
def _doc(stamp: float) -> dict:
    d = json.loads(DATA.read_text(encoding='utf-8'))
    d['_by'] = {p['id']: p for p in d['people']}
    d['_vids'] = {v: k for k, g in d['groups'].items() for v in g['vids']}
    seen = Counter(w for p in d['people'] for w in {*p['words'], *_head(p)})
    d['_rare'] = {w: min(4.0, math.log(len(d['people']) / n)) for w, n in seen.items()}
    for p in d['people']:
        spread = lambda names: frozenset(v for t in names for v in (d['groups'][t]['vids'] if t in d['groups'] else [t]))   # noqa: E731
        p['_in'] = (spread(p['main']), spread(p['also']))
        p['_only'] = {k: spread(v) for k, v in (p.get('only') or {}).items()}
        p['_not'] = spread(p.get('not') or [])
        p['_terms'] = [(w, _finder(w)) for w in dict.fromkeys([*p['words'], *_head(p)])]
        p['_headset'] = frozenset(_head(p))
    return d


def _head(p: dict) -> List[str]:
    """이름의 앞부분(역할 · 상황)에서 뜻이 있는 낱말"""
    return [w for w in re.findall(r'[0-9A-Za-z가-힣]{2,}', p['role'].split(' — ')[0]) if w not in STOP]


STOP = frozenset('담당 하는 하러 나온 있는 보는 함께 모두 사람 사람들 기다리는 든 둘 셋 넷'.split())


def _finder(word: str):
    # 한글 낱말은 글 안에 그대로 들어 있으면 — 영문 · 숫자(IT · PB · PD …)는 낱말로 떨어져 있을 때만
    return re.compile(r'(?<![0-9A-Za-z])' + re.escape(word) + r'(?![0-9A-Za-z])', re.I) if re.fullmatch(r'[0-9A-Za-z/&]+', word) else re.compile(re.escape(word))


def doc() -> dict:
    return _doc(DATA.stat().st_mtime)


def people() -> List[dict]:
    return doc()['people']


def person(pid: str) -> Optional[dict]:
    return doc()['_by'].get(pid)


def person_of(src: Any) -> Optional[Tuple[str, str]]:
    """그림 주소 → (인물 id, 전신 full | 상반신 upper) — 이 표의 그림이 아니면 None"""
    m = SRC.match(str((src.get('src') if isinstance(src, dict) else src) or '').split('?')[0].split('#')[0])
    if not m:
        return None
    body, pid, gone = m.group(1) or 'full', m.group(2), doc().get('gone') or {}
    pid = gone.get(f'{body}/{pid}') or gone.get(pid) or pid   # 붙인 느낌이 나서 지운 연출 → 그 컷에 있던 한 사람(예전에 저장한 제안서의 주소)
    return (pid, body) if pid in doc()['_by'] else None


def deleted(src: Any) -> bool:
    """지운 연출(또는 그 종류의 그림만 지운 연출)의 주소인가 — 파일이 없다. person_of 가 대신 보일 사람을 준다"""
    m = SRC.match(str((src.get('src') if isinstance(src, dict) else src) or '').split('?')[0].split('#')[0])
    gone = doc().get('gone') or {}
    return bool(m) and (m.group(2) in gone or f"{m.group(1) or 'full'}/{m.group(2)}" in gone)


def picture(pid: str, body: str) -> dict:
    """인물 칸에 넣는 그림 값 — 누끼는 통째로(contain)"""
    p = doc()['_by'][pid]
    return {'src': (p.get(body) or p.get('full') or p['upper'])['src'], 'fit': 'contain', 'keep': True, 'name': p['role']}


# ------------------------------------------------------------------ 업종
def industries(p: dict) -> Tuple[frozenset, frozenset]:
    """(잘 맞는 세부 업종, 어색하지 않은 세부 업종) — '*' 는 모든 업종"""
    return p['_in']


# 앱의 업종 갈래(ind · 세부 업종 id 의 앞 글자) 가운데 이 표의 묶음과 이름이 다른 것
KIN = {'TP': 'CU', 'VN': 'CU', 'SF': 'CU', 'RG': 'CU', 'AD': 'MA', 'MB': 'MA', 'OE': 'TL', 'ID': 'RS', 'MI': 'PB'}


def vertical(name: Any) -> str:
    """세부 업종 id('fb_cafe' · 표준 덱 'bs_std_fb_cafe') 또는 묶음('FB' · 앱의 업종 갈래 'TP') — 모르면 빈 문자열"""
    s = re.sub(r'^bs_(std_)?', '', str(name or ''))
    s = KIN.get(s, s)
    return s if s in doc()['_vids'] or s in doc()['groups'] else ''


def industry_fit(p: dict, vid: Any) -> Optional[float]:
    """그 업종에 서는 점수 — 설 수 없으면 None. 업종을 모르면 어디에나 서는 사람만"""
    main, also = p['_in']
    vid = vertical(vid)
    group = doc()['groups'].get(vid)
    if p['_not'] and (set(group['vids']) <= p['_not'] if group else vid in p['_not']):
        return None
    if group:   # 묶음만 안다 — 그 묶음의 세부 업종 가운데 몇에 맞는가
        share = lambda s: sum(v in s for v in group['vids']) / len(group['vids'])   # noqa: E731
        if share(main):
            return 1.5 + 1.5 * share(main)
        if share(also) >= .5:
            return 1.6 * share(also)
    elif vid and vid in main:
        return 3.0
    elif vid and vid in also:
        return 1.6
    return 1.2 if '*' in main else .5 if '*' in also else None


# ------------------------------------------------------------------ 글
def plain(v: Any) -> str:
    return re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', str((v.get('html') if isinstance(v, dict) else v) or ''))).strip()


# 글이 부르는 말 → 목록이 쓰는 말(목록의 찾는 말에 없는 흔한 이름 — 실제 제안서 · 요구서 1,534줄로 견주어 고름)
SAY = [(re.compile(rx), add) for rx, add in (
    (r'비즈니스|비지니스', '출장 비즈니스'), (r'자녀\s?(가구|가족)|키즈|아동|유아', '가족 아이 부모'), (r'(10|20|30)\s?[·~\-–]?\s?(20|30|40)?\s?대|MZ|젊은', '20대 2030 청년'),
    (r'노년|노인|고령|실버|액티브', '시니어 어르신 고령'), (r'중장년|중년|[456]0\s?대', '중장년 시니어'), (r'혼자|1\s?인|싱글', '1인 1인 가구 혼자 청년'), (r'외래|내원|입원', '환자 외래'),
    (r'총괄|책임자|결정권|C-?level', '운영 책임자 대표 임원'), (r'소유주|건물주|오너|임대인', '대표 투자 건물주'), (r'정보화|전산|IT|디지털|시스템|보안', 'IT 전산 정보 보안'),
    (r'시설|설비|전기|기계|공무', '시설 설비'), (r'구매|재무|자재|계약|예산', '구매 재무'), (r'행정|총무|경영\s?지원|인사', '행정 총무'), (r'감리|안전', '감리 안전'), (r'인테리어|디자인', '설계사 인테리어'),
    (r'유동\s?인구|보행|행인|지나는', '유동 보행자'), (r'구독|요금|비용', '요금'), (r'할머니|할아버지|조부모|노부부|어머님|아버님|은퇴', '시니어 어르신 고령'),
    (r'엄마|아빠|어머니|아버지|자녀|아들|딸|손주|임산부|육아|유모차', '가족 부모 아이 보호자'), (r'호스트|업주|주인|창업|소상공', '점주 사장'), (r'조리|주방|셰프|영양사', '조리 주방 셰프 식당'), (r'서버|홀\s?팀', '홀 직원 식당'),
    (r'의사|전문의|교수진|의료\s?진', '의사 의료진 간호'), (r'약사|약국', '약사 의료진'), (r'휠체어|장애인|교통\s?약자|이동\s?약자|배리어\s?프리|무장애', '휠체어 교통약자 배리어프리'), (r'거동|보행\s?보조|지팡이', '거동 지팡이 휠체어'), (r'환자복|병상|입원', '환자복 입원'),
    (r'콜\s?센터|고객\s?센터|상담원|비대면', '상담원 콜센터 헤드셋'), (r'관제|상황실|모니터링', '관제 원격 모니터링'), (r'헬스|피트니스|체력\s?단련|운동|PT\b', '운동 헬스 회원'), (r'연구|실험|R&D', '연구원 연구소 실험실'), (r'라이더|배달|택배', '배달 배송 기사'), (r'경비|방호|경호', '보안 경비 안전요원'), (r'작업\s?반|현장직|근로자|작업조', '작업자 생산직 현장'),
    (r'봉사자|자원봉사', '봉사자 안내'), (r'취준생|수험생|재학생|원생|수강생', '학생'), (r'세입자|임차|집주인|세대', '입주민 주민'), (r'관광|여행', '관광객 여행객'), (r'조교|강사|튜터|코치', '강사 교육'),
)]


def _said(text: Any, extra: bool = True) -> str:
    s = plain(text)
    return s + (' ' + ' '.join(add for rx, add in SAY if rx.search(s)) if extra and s else '')


# 여럿을 말하는 이름 — 가족 · 친구 · 부서처럼. 이런 말이 없으면 칸에 적힌 이름은 한 사람이다(「재택근무 직장인」에 점심 나온 직장인 둘이 서지 않게)
MANY = re.compile(r'가족|부부|커플|연인|신혼|친구|일행|(?<!치)단체|모임|동료|이웃|동아리|동호회|함께|둘(?!러|레)|셋(?!업|트|톱|팅)|모자(?=$| )|모녀|부녀|남매|자매|형제|(?<!학)부모|아이와|아이를|(?:부모|엄마|아빠|보호자)[와과]|아기|영유아|육아|산모|상견례|하객|인파|(?:(?<!스)팀|부서|조직|위원회|조합)(?=$|[\s·,/]*(?:$|[·,/]))|'
                  r'(?:손님|고객|직원|학생|사람|선수|주민|회원|환자|아이|장병|교사|관객|신도|성도|청년|어르신)들')

BOTH = re.compile(r'(?:학생|아이|어린이|손주|자녀|아기|부모|엄마|아빠|보호자|어르신|환자)(?:와|과)\s')   # 「초등학생과 부모」 — 두 사람을 나란히 부르는 이름


# 어느 업종 · 어느 직업에나 붙는 말 — 이 말 하나가 같다고 그 사람은 아니다(「전기 기사」와 「택배 기사」, 「동물병원 보호자」와 「병원 안내 직원」)
DULL = frozenset('기사 직원 담당 담당자 관리 관리자 운영 매니저 강사 감독 팀장 책임자 요원 회원 손님 고객 사람 병원 호텔 매장 학교 센터 회사 서비스 지원 업무 시설 안내 교육 상담 점검'.split())


def _words_score(p: dict, said: str, dull: float = 1.0) -> float:
    """글에 나오는 이 사람의 낱말 — 드문 낱말일수록 무겁고(긴 낱말도: 「점주」보다 「가맹점주」), 역할 이름의 낱말은 더. 셋까지만 센다(찾는 말이 많은 연출이 유리해지지 않게)"""
    if not said:
        return 0.0
    rare = doc()['_rare']
    got = sorted((rare[w] * (dull if w in DULL else 1) * (1.25 if w in p['_headset'] else 1) * min(1.25, .85 + .075 * len(w)) for w, rx in p['_terms'] if rx.search(said)), reverse=True)
    return sum(g * f for g, f in zip(got, (1, .6, .4)))


# ------------------------------------------------------------------ 고르기
def kinds_in(p: dict, vid: Any) -> str:
    """그 업종에서 이 사람이 맡을 수 있는 칸 글자 — only 가 붙은 글자는 적힌 업종에서만(공사 조끼 = 제조에서는 사용 조직, 은행에서는 시공만)"""
    if not p['_only']:
        return p['kinds']
    vid = vertical(vid)
    here = set((doc()['groups'].get(vid) or {}).get('vids') or [vid])
    return ''.join(k for k in p['kinds'] if k not in p['_only'] or p['_only'][k] & here)


def wanted(kinds: str, want: str) -> Optional[float]:
    """칸이 바라는 사람인가 — 앞 글자를 바랄수록 · 그 사람의 앞 글자일수록 높다"""
    got = [(4 - 1.3 * i) * (1 if kinds[0] == k else .72 if kinds[1:2] == k else .56) for i, k in enumerate(want) if k in kinds]
    return max(got) if got else None


def _room(p: dict, body: str, box: Sequence[float]) -> Tuple[float, float]:
    """(칸 높이를 쓰는 비율, 칸을 채우는 비율)"""
    pic, slot = p[body]['w'] / p[body]['h'], box[0] / box[1]
    return min(1.0, slot / pic), min(slot, pic) / max(slot, pic)


def _jitter(*key: Any) -> float:
    return int(hashlib.md5('|'.join(map(str, key)).encode('utf-8')).hexdigest()[:8], 16) / 0xffffffff


# 이름이 말하는 사람의 갈래(people_search.role_of) → 바라는 칸 글자. 이용자 칸(6-1)에 직원의 이름이 오면 손님이 아니라 직원을 세운다
KIND_OF = {'손님': 'cpn', '직원': 'uo', '현장': 'sduo', '경영진': 'k'}


def rank(slot: dict, vid: Any, seed: Any = '') -> List[Tuple[float, str]]:
    """이 칸에 설 수 있는 연출 [(점수, id)] — 높은 것부터. slot: { body, want, box, text(그 사람을 말하는 글), near(그 상황을 말하는 글), sample? }"""
    text, near, name = _said(slot.get('text')), _said(slot.get('near'), extra=False), plain(slot.get('text'))
    who = people_search.role_of(name, vertical(vid)) if name else None
    want = ''.join(dict.fromkeys(KIND_OF[who['reads'][0]] + slot['want'])) if who and slot['want'][:1] in ('c', 'p') else slot['want']
    rows = []
    for p in people():
        ind = industry_fit(p, vid) if p.get(slot['body']) and not p.get('old') else None
        if ind is None:
            continue
        high, area = _room(p, slot['body'], slot['box'])
        if high >= SMALL:
            rows.append((p, ind, wanted(kinds_in(p, vid), want), _words_score(p, text, .3 if who else 1.0), high, area))
    many = bool(MANY.search(name))
    told = name + ' ' + plain(slot.get('near'))
    named = any(kind is not None and said >= 1.5 for _, _, kind, said, _, _ in rows)
    out = []
    for p, ind, kind, said, high, area in rows:
        if kind is None:   # 칸이 바라는 사람은 아니지만 글이 바로 그 사람을 말한다(6-1 의 「교사」 …) — 바라는 사람 가운데 그런 이가 없을 때만
            if named or said < 3:
                continue
            kind = 0.0
        s = ind + kind + (.9 if who else 1.5) * said + .6 * _words_score(p, near) + 1.4 * high + .8 * area
        shot = people_search.picture('mi/' + p['id']) if who else None
        if who:   # 그 사람으로 보이는가 — 차림이 다른 직업 · 처지를 말하면 깎는다(「전기 기사」에 택배 상자를 든 사람, 「면접 온 사람」에 사원증을 건 직원)
            s += people_search.fit(shot, who, slot['body'])
        is_job = who and shot and who['reads'][0] in ('직원', '현장') and set(who['look']) & set(shot['tags'])   # 이름이 바로 그 차림으로 일하는 사람(「급식 위탁사」 = 조리복 · 앞치마)
        if p.get('ask') and not is_job and not any(w in told for w in p['ask']):
            s -= 12   # 휠체어 · 지팡이 · 조리사 · 상담원 … — 곁의 글이 그 상황을 말할 때만(목록의 ask=). 비슷한 말을 덧붙인 글(SAY)이 아니라 적힌 글 그대로와 견준다 — 「급식 먹는 학생」에 조리사가 서지 않게
        if name and (p['n'] >= 2) != many:   # 이름이 적힌 칸 — 한 사람이면 한 사람 연출, 여럿이면 여럿이 함께 있는 연출부터
            s -= (8.0 if BOTH.search(name) else 3.0) if many else 3.5
        s += .6 if p['id'] == slot.get('sample') else 0
        # 이름이 적힌 칸은 그 사람으로 보이는 정도가 이미 갈라 놓았다 — 비슷하게 맞는 사람들 사이에서는 고객마다 다르게
        out.append((s + (2.6 if who else 1.1) * _jitter(seed, slot.get('sheet'), slot.get('key'), p['id']), p['id']))
    return sorted(out, reverse=True)


def assign(slots: Iterable[dict], vid: Any, used: Iterable[Any] = (), seed: Any = '', worn: Optional[Dict[str, int]] = None) -> Dict[Any, str]:
    """칸마다 한 사람 {칸 key: 인물 id} — slots: rank 의 slot + { key, sheet(같은 장이면 같은 값) }. used: 이 제안서에 이미 놓인 인물(id 나 그림 주소).
    worn: 다른 업종의 견본에 이미 선 횟수 {인물 id: 번} — 견본을 만들 때만(업종마다 다른 사람이 보이게 build/toc/build_content.py 가 준다)"""
    taken = {(person_of(u) or (u,))[0] for u in used if isinstance(u, (str, dict)) and u}
    slots = list(slots)
    ranked = {s['key']: rank(s, vid, seed) for s in slots}
    deck: Counter = Counter(x for pid in taken if person(pid) for x in person(pid)['pose'])
    sheets: Dict[Any, set] = {}
    out: Dict[Any, str] = {}
    # 지금 놓인 사람을 그대로 두는 칸(keep) — 이 업종에 서도 되는 사람이면 먼저 자리를 갖는다
    for s in slots:
        p = person(s.get('keep') or '')
        poses = sheets.setdefault(s.get('sheet'), set())
        if p and p['id'] not in taken and industry_fit(p, vid) is not None and not poses & set(p['pose']):
            out[s['key']] = p['id']
            taken.add(p['id'])
            poses |= set(p['pose'])
            deck.update(p['pose'])
    slots = [s for s in slots if s['key'] not in out]
    crowd = Counter(s.get('sheet') for s in slots if s['body'] == 'full')
    # 글이 사람을 이름으로 말하는 칸부터 · 그 안에서는 고를 수 있는 사람이 적은 칸부터 — 다른 칸이 꼭 맞는 사람을 먼저 가져가지 않게
    for s in sorted(slots, key=lambda s: (not plain(s.get('text')), len(ranked[s['key']]))):
        poses = sheets.setdefault(s.get('sheet'), set())
        best = None
        for score, pid in ranked[s['key']]:
            if pid in taken:
                continue
            pose = person(pid)['pose']
            if poses & set(pose):   # 한 장에 같은 자세 — 옷 색만 다른 같은 그림으로 보인다
                continue
            if s['body'] == 'full' and crowd[s.get('sheet')] > 1 and SIT & set(pose):
                score -= 4   # 선 사람들 옆에는 글이 바로 그 사람(휠체어 이용객 …)을 부를 때만
            score -= 1.4 * sum(min(deck[x], 3) for x in pose) / len(pose) + .7 * min((worn or {}).get(pid, 0), 8)   # 제안서 안에서 자주 나온 자세(· 다른 견본에 선 사람)는 뒤로
            if best is None or score > best[0]:
                best = (score, pid)
        if best is None:
            continue
        pid = best[1]
        out[s['key']] = pid
        taken.add(pid)
        poses |= set(person(pid)['pose'])
        deck.update(person(pid)['pose'])
    return out


def slots_of(f: str, t: Dict[str, Any], sheet: Any, samples: Optional[Dict[str, str]] = None, keep: Optional[Dict[str, Any]] = None, was: Optional[Dict[str, Any]] = None) -> List[dict]:
    """한 장의 인물 칸 — 명세(mi_layouts.json)와 그 장의 글 {칸 번호: 글} 로 rank 가 읽는 모양으로.
    samples: {그림 칸: 업종 견본의 인물 id} · keep: {그림 칸: 지금 놓인 그림} — 그 사람을 말하는 글이 그대로면(was: 고치기 전 글) 지금 사람을 그대로 둔다"""
    sp = (mi_layouts.load().get('layouts') or {}).get(f) or {}
    cell = lambda n, box=t: plain((box or {}).get(str(sp['cells'][n]['i'])))   # noqa: E731
    out = []
    for n, im in (sp.get('imgs') or {}).items():
        if not im.get('body'):
            continue
        k, now = str(im['i']), person_of((keep or {}).get(str(im['i'])))
        same = not im.get('of') or was is None or cell(im['of']) == cell(im['of'], was)
        out.append({'key': (sheet, k), 'sheet': sheet, 'name': n, 'body': im['body'], 'want': im['want'], 'box': im['box'],
                    'text': cell(im['of']) if im.get('of') else '', 'near': ' '.join(filter(None, (cell(x) for x in im.get('near') or []))),
                    'sample': (samples or {}).get(k, ''), 'keep': now[0] if now and same else ''})
    return out


def api(body: dict) -> dict:
    """화면이 묻는다(POST /api/mi-people) — 업종은 vertical(세부 업종), 모르면 ind(업종 갈래)
      { sheets: [{ f, t: {글 칸: 글}, keep?: {그림 칸: 지금 주소}, was?: {글 칸: 고치기 전 글} }], used: [이미 놓인 인물 주소], seed } → { picks: [{ 그림 칸: 그림 값 }] }
      { rank: { f, i: 그림 칸, t } } → { order: [인물 id …] } — 인물 고르기 화면이 어울리는 연출부터 보이게"""
    vid = body.get('vertical') if vertical(body.get('vertical')) else body.get('ind')
    seed = str(body.get('seed') or '')[:200]
    box = lambda x, k: x.get(k) if isinstance(x.get(k), dict) else None   # noqa: E731
    one = body.get('rank')
    if isinstance(one, dict):
        slot = next((s for s in slots_of(str(one.get('f') or ''), box(one, 't') or {}, 0) if s['key'][1] == str(one.get('i'))), None)
        return {'order': [pid for _, pid in rank(slot, vid, seed)] if slot else []}
    sheets = body.get('sheets') if isinstance(body.get('sheets'), list) else []
    rows = [slots_of(str(sh.get('f') or ''), box(sh, 't') or {}, n, None, box(sh, 'keep'), box(sh, 'was')) if isinstance(sh, dict) else [] for n, sh in enumerate(sheets[:60])]
    used = [u for u in (body.get('used') if isinstance(body.get('used'), list) else [])[:400] if isinstance(u, str)]
    got = assign([s for row in rows for s in row], vid, used, seed)
    return {'picks': [{s['key'][1]: picture(got[s['key']], s['body']) for s in row if s['key'] in got} for row in rows]}
