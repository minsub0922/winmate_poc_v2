# -*- coding: utf-8 -*-
"""인물 그림 찾기 — 설명 자료(app/data/people/)로 검색하고, 이름이 말하는 사람을 읽는다.

사용자 지시(2026-12-29): "이미지 검색이 잘되도록 metadata 잘 정의해서"

  자료   figures.json  원본 사진마다 눈으로 보고 적은 사실 · vocab.json  사람들이 쓰는 말과 역할마다 알아볼 차림 · index.json  그림마다 기록(app/scripts/build_people_index.mjs)
  검색   search(q)     「앉아서 핸드폰 보는 여자」 「호텔 직원 태블릿」 → 다 맞는 그림부터, 없으면 가까운 그림부터. 앱의 인물 고르기 · 관리자의 관련 이미지가 함께 쓴다(POST /api/people-search)
  역할   role_of(name) 「전기 기사」 「가맹점 점장」 「입원 환자」 → 그 사람의 갈래(손님 · 직원 · 현장 · 경영진) · 알아볼 차림 · 나이대
         fit(그림, 역할) 그 사람으로 보이는 정도 — 차림이 다른 직업을 말하면(택배 상자를 든 「전기 기사」) 크게 깎는다. 자동 고르기(mi_people.rank)가 쓴다

자동 고르기의 낱말(mi_people.txt 의 찾는 말 · ask)과는 따로다 — 검색이 잘 되라고 vocab.json 에 비슷한 말을 더해도 자동으로 서는 사람은 낱말 때문에 바뀌지 않는다.
"""
from __future__ import annotations

import json
import re
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

DATA = Path(__file__).resolve().parents[1] / 'data' / 'people'
WEIGHT = {'역할': 3.0, '소품': 3.0, '겉모습': 3.0, '옷': 2.5, '자세': 2.5, '성별': 2.5, '나이': 2.5, '인원': 2.5, '사이': 2.5, '상황': 2.0, '표정': 2.0, '색': 2.0, '업종': 2.0, '시선': 1.5, '철': 1.5, '읽힘': 1.5, '낱말': 1.5, '없음': 3.0}
JOSA = r'(?:은|는|이|가|을|를|의|에|에서|에게|로|으로|와|과|랑|이랑|도|만|든|한|인)?'
# 그림을 가르지 않는 말 — 남은 낱말에서 뺀다
IDLE = frozenset('사람 사진 이미지 그림 컷 인물 연출 모습 장면 있는 하는 입은 입고 들고 들은 드는 보러 하러 찍는 중 때 쓴 쓰고 쓰는 멘 메고 끼고 낀 신은 타고 탄 함께 같이 보는 보고 찾는 찾기 가진 좀 그냥 아무 및 또는 그리고 옷 차림 상반신 전신 고르는 나온 하고 차고 누르는 누르고 미는 끄는 끌고 안고 안은 받는 주는 건네는 온 가는 중인 있고 이용하는 사용하는'.split())
# 홀로는 무슨 일을 하는 사람인지 알 수 없는 끝 낱말 — 앞 낱말과 붙여 읽는다
VAGUE = re.compile(r'^(?:기사|강사|감독|담당|담당자|직원|매니저|관리자|팀|업체|요원|엔지니어|운영자|실장|팀장|책임자|인력|근무자|대행사|용역|전문가|보조|보조원|스태프|봉사자|교사|원장|사장|사장님|대표|업주|프로|코치|상담원|상담사|디자이너|기술자|작업자|인턴|신입|회원|단체|사람|분|회사|센터|부서|팀원|점장|운영팀|지원팀|관리인|관계자|주최자|진행자|위탁사|협력사|파트너사)$')
# 끝 낱말 앞에서 그 사람을 더 좁혀 주는 역할 — 「외국인 승객」 「입원 환자」 「어르신 고객」
# 손에 들거나 끌어서 한눈에 띄는 짐 — 이름이 말하는 짐과 다르면 그 사람으로 보이지 않는다
CARRIED = frozenset('소품:' + x for x in ('상자', '캐리어', '배낭', '장바구니', '쇼핑백', '서류 가방', '공구 가방', '선물', '과일 바구니'))
NARROW = ('이동 약자', '환자(입원 · 재활)', '어르신', '어린이', '가족 · 부모', '부부 · 연인', '여행객 · 외국인')


def _stamp() -> Tuple[float, float]:
    return (DATA / 'index.json').stat().st_mtime, (DATA / 'vocab.json').stat().st_mtime


@lru_cache(maxsize=2)
def _load(stamp: Tuple[float, float]) -> dict:
    vocab, index = (json.loads((DATA / n).read_text(encoding='utf-8')) for n in ('vocab.json', 'index.json'))
    say: Dict[str, set] = {}
    for kind, names in vocab['terms'].items():
        for name, words in names.items():
            for w in (name, *words):
                say.setdefault(w.lower(), set()).add(f'{kind}:{name}')
    for w, tags in vocab['wide'].items():
        say[w.lower()] = set(tags)
    both = {w.lower(): tuple(tags) for w, tags in vocab['both'].items()}
    none = {w.lower(): frozenset(tags) for w, tags in vocab['none'].items()}
    for w in none:
        say[w] = {'없음:' + w}
    for w in both:
        say[w] = set(both[w])
    for place, words in vocab['places'].items():
        for w in words:
            say.setdefault(w.lower(), set()).add('업종:' + place)
    # 한 글자 말(폰 · 탭 · 줄)은 낱말로 떨어져 있을 때만 · 한 글자로 시작하는 말(폰 보는)은 낱말의 처음에서만
    phrases = [(re.compile(r'(?<![0-9a-z가-힣])' + re.escape(w) + JOSA + r'(?![0-9a-z가-힣])' if len(w) == 1 or re.fullmatch(r'[a-z/]{1,3}', w) else (r'(?<![0-9a-z가-힣])' if re.match(r'[가-힣] ', w) else '') + re.escape(w)), frozenset(tags)) for w, tags in say.items()]
    roles = [{**r, 'rx': re.compile(r['say'], re.I), 'allow': frozenset([*r['look'], *r['ok']])} for r in vocab['roles']]
    pics = []
    for n, r in enumerate(index['pictures']):
        tags = frozenset([*r['tags'], *('업종:' + v for v in (*r['industries']['best'], *r['industries']['ok']))])
        pics.append({**r, '_n': n, '_tags': tags, '_upper': tags - set(r.get('below') or []), '_best': frozenset(r['industries']['best']), '_text': (r['name'] + ' ' + ' '.join(r['words']) + ' ' + r['id'].split('/')[1]).lower()})
    shown = frozenset(t for r in pics for t in r['_tags'])
    groups: Dict[str, frozenset] = {}
    for place in vocab['places']:   # 묶음 이름(호텔 · 병원)은 그 묶음의 어느 업종이든
        if place.isupper():
            groups[place] = frozenset()
    return {'both': both, 'none': none, 'at': [(place, re.compile(rx), name) for place, rx, name in vocab['at']], 'grave': re.compile(vocab['grave']), 'fixed': frozenset([*both, *none, *(w.lower() for w in vocab['wide'])]), 'phrases': phrases, 'roles': roles, 'by_role': {r['name']: r for r in roles}, 'pics': pics, 'by': {r['id']: r for r in pics}, 'marks': frozenset(vocab['marks']), 'shown': shown, 'groups': groups}


def doc() -> dict:
    return _load(_stamp())


def picture(pid: str) -> Optional[dict]:
    """그림의 기록 — pid: 'mi/md_nurse' · 'vp/bk-navy'"""
    return doc()['by'].get(pid)


def _spread(tags: frozenset) -> frozenset:
    """업종 묶음(HT · MD …) → 세부 업종"""
    from . import mi_people
    groups = mi_people.doc()['groups']
    return frozenset(x for t in tags for x in (['업종:' + v for v in groups[t[3:]]['vids']] if t.startswith('업종:') and t[3:] in groups else [t]))


# ------------------------------------------------------------------ 검색
def read(q: Any) -> List[dict]:
    """검색어 → 바라는 것 [{ say 그 말, any 자료의 이름(하나만 맞아도 된다) | word 글자 그대로, w 무게 }]. 긴 말부터, 겹치지 않게"""
    text, d = re.sub(r'\s+', ' ', str(q or '').lower()).strip()[:120], doc()
    found = []
    for rx, tags in d['phrases']:
        found += [(m.start(), m.end(), tags) for m in rx.finditer(text)]
    named: List[Tuple[int, int]] = []   # 한 자리에는 한 역할 — 앞에 적힌 역할이 이긴다(「고객센터」는 상담원이지 고객이 아니다)
    for r in d['roles']:
        for m in r['rx'].finditer(text):
            if m.end() - m.start() < 2 or m.group(0).strip() in IDLE or m.group(0).strip() in d['fixed']:
                continue
            tag = '역할:' + r['name']
            end = m.end() + len(re.match(r'[가-힣a-z]*', text[m.end():]).group(0)) if m.end() - m.start() > 1 and not re.match(JOSA[:-1] + r'(?![가-힣a-z])', text[m.end():]) else m.end()   # 「대표」이사 · 「시설」팀장 — 역할은 낱말 끝까지
            if any(m.start() < y and end > x for x, y in named):
                continue
            named.append((m.start(), end))
            found.append((m.start(), end, frozenset([tag]) if tag in d['shown'] else frozenset(r['look']) or frozenset('읽힘:' + x for x in r['reads'][:1])))
            break
    # 같은 자리의 말이 여러 뜻이면(공장 = 상황 · 업종) 뜻을 합친다
    spans: Dict[Tuple[int, int], frozenset] = {}
    for a, b, tags in found:
        spans[(a, b)] = spans.get((a, b), frozenset()) | tags
    spans = {at: frozenset(t for t in tags if t.startswith('없음:')) or tags for at, tags in spans.items()}   # 「안내판」은 안내하는 사람이 아니고 「청소기」는 청소가 아니다
    taken: List[Tuple[int, int, frozenset]] = []
    for (a, b), tags in sorted(spans.items(), key=lambda x: (x[0][0] - x[0][1], x[0][0])):
        if all(b <= x or a >= y for x, y, _ in taken):
            taken.append((a, b, tags))
    taken.sort()
    left, wants = list(text), []
    for a, b, tags in taken:
        word = text[a:b].strip()
        for part in ([frozenset([t]) for t in d['both'][word]] if word in d['both'] else [tags]):
            role = next((d['by_role'][t[3:]] for t in part if t.startswith('역할:')), None)
            wants.append({'say': word, 'any': _spread(part), 'w': max(WEIGHT[t.split(':', 1)[0]] for t in part), 'look': (role or {}).get('look') or [], 'close': next((d['none'][t[3:]] for t in part if t.startswith('없음:')), None)})
        for i in range(a, b):
            left[i] = ' '
        while b < len(left) and re.match(r'[가-힣]', left[b]) and not any(x <= b < y for x, y, _ in taken):   # 말에 붙은 토씨 · 끝말(휴대폰「을」 · 안내「하는」)
            left[b] = ' '
            b += 1
    if any(text[a:b].endswith('들') or text[b:b + 1] == '들' for a, b, tags in taken if any(t.split(':', 1)[0] in ('역할', '성별', '나이', '읽힘') for t in tags)) and not any(t.startswith('인원:') for w in wants for t in w['any']):
        wants.append({'say': '들', 'any': frozenset(('인원:두 명', '인원:세 명 이상')), 'w': 2.0, 'look': [], 'close': None})   # 「학생들」 — 여럿이 나오는 그림
    for w in re.findall(r'[0-9a-z가-힣_]+', ''.join(left)):
        w = re.sub(r'(?:에서|에게|으로|이랑|은|는|이|가|을|를|의|에|로|와|과|도|만)$', '', w) if len(w) > 2 else w
        if len(w) > 1 and w not in IDLE:
            wants.append({'say': w, 'word': w, 'w': WEIGHT['낱말']})
    return wants


def _meets(pic: dict, tags: frozenset, want: dict) -> bool:
    return bool(want['any'] & tags) if 'any' in want else want['word'] in pic['_text'] or want['word'] in pic['caption'].lower()


def _nearer(pic: dict, tags: frozenset, wants: List[dict], hit: List[dict], vertical: str) -> float:
    """같은 정도로 맞는 그림 가운데 앞에 올 것 — 이 업종에 잘 맞는 것 · 한 사람 그림 · 찾는 말이 이름에 바로 있는 것 · 그 역할로 알아볼 차림"""
    s = .15 if vertical and vertical in pic['_best'] else .06 if vertical and '업종:' + vertical in pic['_tags'] else 0.0
    s += .025 if pic['count'] == 1 else 0
    for w in hit:
        asked = w.get('any', frozenset())
        s += .02 * (w['say'] in pic['name']) + .02 * (w['say'] in pic['_text']) + .02 * min(2, len(asked & tags))
        s += .03 * bool(w.get('look') and w['look'][0] in tags) + .03 * any(t.startswith('업종:') and t[3:] in pic['_best'] for t in asked)
    for w in wants:   # 어느 그림에도 없는 물건(청소기 · 도면) — 그 물건을 쓸 만한 사람이 앞에(vocab.json 의 none)
        if w.get('close') is not None:
            s += .05 * (w['say'] in pic['_text']) + .05 * bool(w['close'] & tags)
    if pic['count'] == 1 and '나이:어린이' in tags and any(t.startswith('성별:') for w in hit for t in w.get('any', ())):
        s -= .04   # 「남자」는 어른부터
    return s


def search(q: Any, kind: str = '', body: str = '', vertical: str = '', limit: int = 600) -> List[Tuple[float, str, List[str]]]:
    """검색 [(맞는 정도 0~1, 그림 id, 맞은 말)] — kind: 'mi' | 'vp' | ''(모두) · body: 'full' | 'upper' · vertical: 이 업종에 잘 맞는 그림을 앞에.
    다 맞는 그림이 있으면 그것부터, 몇 없으면 한 가지가 모자란 것까지. 다 맞는 것이 없으면 가장 가까운 것들"""
    wants, out = read(q), []
    if not wants:
        return []
    total = sum(w['w'] for w in wants)
    for pic in doc()['pics']:
        if kind and not pic['id'].startswith(kind + '/') or body and not pic['src'].get(body):
            continue
        tags = pic['_upper'] if body == 'upper' and pic['id'].startswith('mi/') else pic['_tags']
        hit = [w for w in wants if _meets(pic, tags, w)]
        if hit:
            got = sum(w['w'] for w in hit) / total
            near = _nearer(pic, tags, wants, hit, vertical)
            out.append((got, near, pic, [w['say'] for w in hit]))
    if not out:
        return []
    best = max(x[0] for x in out)
    full = [x for x in out if x[0] >= best - 1e-9]
    if best < 1 or len(full) < 8:
        full = [x for x in out if x[0] >= max(.5 if best >= 1 else best - .12, best - .34)]
    full.sort(key=lambda x: (-x[0], -x[1], x[2]['_n']))
    limit = min(limit, max(sum(x[0] >= 1 for x in full), 60))   # 모자란 것은 가까운 60까지만
    return [(round(got, 3), pic['id'], say) for got, _, pic, say in full[:limit]]


def api(body: dict) -> dict:
    """POST /api/people-search { q, kind: 'mi' | 'vp', body: 'full' | 'upper', vertical } → { order: [그림 id(kind 를 뗀 것)], full: 다 맞는 것의 수, read: [읽은 말] }"""
    kind = body.get('kind') if body.get('kind') in ('mi', 'vp') else 'mi'
    rows = search(body.get('q'), kind, body.get('body') if body.get('body') in ('full', 'upper') else '', str(body.get('vertical') or '')[:40])
    return {'order': [pid.split('/', 1)[1] for _, pid, _ in rows], 'full': sum(s >= 1 for s, _, _ in rows), 'read': [w['say'] for w in read(body.get('q'))]}


# ------------------------------------------------------------------ 이름이 말하는 사람
@lru_cache(maxsize=4096)
def _role(stamp: Tuple[float, float], name: str, place: str = '') -> Optional[dict]:
    d, p = _load(stamp), [w for w in re.split(r'[\s·,/()]+', name) if w]
    if not p:
        return None
    hit = lambda t: next((r for r in d['roles'] if r['rx'].search(t)), None)   # noqa: E731
    order = [' '.join(p[-3:]), ' '.join(p[-2:]), name, p[-1]] if VAGUE.match(p[-1]) else [p[-1], ' '.join(p[-2:]), name]   # 「세탁 담당 직원」 「조리 실습 강사」 — 앞의 두 낱말까지
    here = next((d['by_role'][as_] for where, rx, as_ in d['at'] if rx.search(name) and (not where or place and (where == place or where == _group(place)))), None)   # 병원의 교수는 의사, 경기장의 감독은 운동 지도자
    main = here or next((r for r in map(hit, order) if r), None)
    if not main:
        return None
    grave = bool(d['grave'].search(name))
    if grave and main['name'] == '가족 · 부모':   # 「간병하는 가족」 — 활짝 웃는 가족 말고 곁을 지키는 보호자
        main = d['by_role']['보호자 · 문병객']
    held = frozenset(t for rx, tags in d['phrases'] if rx.search(name) for t in tags if t in CARRIED)   # 이름에 적힌 짐(「택배 맡기는 주민」)
    more = [r for r in d['roles'] if r['name'] in NARROW and r is not main and r['rx'].search(name)] if main['reads'][0] == '손님' and not here else []
    look = [x for r in (*more, main) for x in r['look']]
    return {'name': main['name'], 'grave': grave, 'held': held, 'dress': frozenset(x for x in main['allow'] if x.startswith('옷:')) if any(x.startswith('옷:') for x in main['look']) else frozenset(), 'reads': main['reads'], 'look': look, 'allow': main['allow'].union(*(r['allow'] for r in more)) if more else main['allow'], 'age': next((r['age'] for r in (*more, main) if r.get('age')), ''), 'names': [r['name'] for r in (*more, main)]}


def _group(vertical: str) -> str:
    from . import mi_people
    return mi_people.doc()['_vids'].get(vertical, vertical)


def role_of(name: Any, vertical: str = '') -> Optional[dict]:
    """칸에 적힌 이름이 말하는 사람 — 끝 낱말이 그 사람이다(「택배 맡기는 주민」은 주민). vertical: 업종에 따라 달라지는 이름(병원의 「교수」)을 읽는다. 모르면 None"""
    return _role(_stamp(), re.sub(r'\s+', ' ', str(name or '')).strip()[:60], vertical)


def fit(pic: Optional[dict], role: Optional[dict], body: str = '') -> float:
    """그 그림이 그 사람으로 보이는 정도(대략 -9 ~ +8)"""
    if not pic or not role:
        return 0.0
    tags = pic['_upper'] if body == 'upper' else pic['_tags']
    reads = pic['reads']
    # 손님과 직원은 섞지 않는다. 일하는 사람끼리는 가까운 정도로(담당자 자리의 임원은 어색하지 않고, 사무직 자리의 현장 작업자는 어색하다)
    s = 2.0 if role['reads'][0] in reads else 1.0 if set(role['reads']) & set(reads) else -4.0 if '손님' in (role['reads'][0], *reads[:1]) else .5 if '현장' not in (role['reads'][0], *reads) else -1.5
    if role['look']:
        s += 3.0 if role['look'][0] in tags else 2.0 if any(x in tags for x in role['look']) else -1.5 if role['dress'] and not role['dress'] & tags else 0.0   # 정해진 차림이 있는 일(경비 · 간호 · 조리)에 아무 차림
    s += 2.0 if role['names'][0] in pic['roles'] else 1.0 if role['name'] in pic['roles'] else 0.0
    s -= min(6.0, 3.0 * sum(m in tags and m not in role['allow'] for m in doc()['marks']))   # 다른 직업 · 처지를 말하는 차림
    if role.get('grave') and '표정:웃음' in tags:
        s -= 10.0 if '나이:아기' in tags else 4.0
    if role.get('held') and not role['held'] & tags and CARRIED & tags:   # 택배를 맡긴다는데 장바구니를 들었다
        s -= 3.0
    if role['age']:
        s += 1.0 if '나이:' + role['age'] in tags else -.5 if role['age'] == '중년' and '나이:어르신' in tags else -2.0
    return s
