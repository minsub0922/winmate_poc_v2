"""시장 분석 (MI) 표준 장 — 서버 구성기 안에서 도는 장별 흐름(사용자 지시 2026-12-10 「고정할 요소 · 채울 요소를 나누고 레이아웃별 agentic flow」,
2026-12-14 「요소들 퀄리티를 보장할 수 있는 흐름」 검토 뒤 고침).

운영 엔진(``adapters/compose._auto(grounded=True)``)의 맨 바깥 훅으로 붙는다. 장마다의 명세는 ``app/data/mi_layouts.json``(``build/toc/mi_spec.py`` 가 만든다)
— 칸마다 출처 F 고정 · S 눈썹 · A AI 작성 · C 고객 입력 · R 시장 근거 · K 사례 · P 제품 · 솔루션 · X 코드 계산, 그림마다 I 업종 사진 · KI 사례 사진 ·
PI 제품 컷 · HF 인물 전신 · HU 인물 상반신, 숫자 줄(rows: 값 · 단위 · 이름) · 짝(pairs), 장을 세우는 칸(need), 시장 조사(research), 대체 장(alt).
칸의 길이는 실제 화면에서 잰 양이다(``app/api/layout_capacity.py`` ← ``build/toc/mi_capacity.mjs``). 관리자 「레이아웃 관리」의 흐름 단계가 여기서 돈다:

  bind      코드가 넣는 칸 — 사례 칸(K)은 모두 그 카드의 사례 기록에서(고객 이름 · 그 고객에게서 나온 결과 숫자 · 그 숫자의 이름 · 배경 · 적용한 것).
            제품 사양 · 자사 시험 수치는 결과가 아니다. 장을 세우는 고객 숫자 줄(1-2 · 7-1 · 7-2)은 고객이 쓴 숫자 · 단위 · 그 숫자 곁의 말.
            인증 칸은 고른 제품 자료에 적힌 인증만. 출처가 없는 숫자 칸(4-3 진단 점수)은 비운다.
  research  시장 근거(R) — 덱 계획과 나란히 근거 묶음(``market_research.collect``: 계획 → 검색 → 추리기 → 추출 → 원문 대조 → 감사)을 모은다.
            감사를 통과한 근거만, 그 값이 서는 자리와 뜻이 맞을 때 건다(「지금」= 최근의 도입 수치 · 「기한」= 의무가 시작되는 앞날 · 「기대 수준」= 기대를 물은
            수치 · 「이용자 구성」= 누구의 구성). 값 곁의 이름 · 법 이름 · 날짜도 근거의 말에서. 고객사 이름 · 요구서 문장은 바깥 검색에 보내지 않는다.
  figures   숫자 출처 확인 — 쓰기 전: 장을 세우는 칸(need)의 출처가 모자라면 장을 빼거나 대체 장으로. 쓴 뒤(``after_fill``): 출처 없는 숫자 · 고객이 쓰지
            않은 말 · 요구서에 없는 인용을 비우고, 고객 숫자는 고객이 쓴 단위 · 말과 함께 서게 하고, 값이 빈 줄의 단위 · 이름을 비우고, 셈하는 칸을 채운다.
            **두 번 돈다** — 쓰기 뒤와 파트의 맨 마지막(파트 검수의 고침 · 최종 점검 뒤). 정한 칸은 닫아(잠금) 뒤 단계가 다시 채우지 못한다.
            마지막에는 칸에 넘치는 글을 낱말 경계에서 줄이고, 쓴 뒤에 장을 세우는 칸이 비었으면 알린다.
  write     A 칸 · 고객 글 칸만 모델이 쓴다 — 칸마다 명세의 역할을 메모로(``notes``), 길이 한도는 실측 용량. 고정(F) · 눈썹(S)은 slot_modes 가 지킨다.
  pictures  인물 칸은 사진으로 바꾸지 않는다 — 곁의 글이 말하는 사람(이해관계자 · 이용자 유형)에 맞는 인물을 인물 목록의 역할로 코드가 고르고(없으면 업종
            견본의 사람), 주소는 칸 종류에 맞는 파일(전신 칸 → people/full · 상반신 칸 → people/upper). 제품 컷(PI)은 곁의 글이 말하는 종류의 고른 제품.
            사례 사진(KI)은 그 칸의 사례 사진.
  출처 줄   그 장 숫자의 출처(감사 통과 근거의 발행처 · 연도 / 고른 사례 / 고객 요구서) — 코드가 쓴다(X), 마지막 값으로.

한 장의 판단 · 값은 ``sl['mi']`` 에 남는다(흐름 기록 · 시험이 읽는다: cells · cases · emptied · bound · trimmed · repeats · short · unverified · people).
조사가 실패해도(키 없음 · 네트워크 · 시간 초과) 파트는 실패하지 않는다. 시험: app/tests/test_mi_flow.py(MI 단계만 붙인 엔진) ·
app/tests/test_mi_flow_production.py(운영 엔진 전체를 가짜 모델로 끝까지).
"""
from __future__ import annotations

import json
import re
import threading
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Sequence, Tuple

from .. import layout_capacity, mi_layouts

WAIT = 240   # 근거 묶음을 기다리는 최대 시간(초) — 넘으면 근거 없음으로 본다(장을 빼거나 대체 모양)
_LOCK = threading.RLock()
KEYWORD = '숫자 칸 — 출처에 숫자가 없으면 숫자 대신 이 줄의 핵심을 2–5자 키워드로(숫자 · 단위 없이). 숫자를 지어내지 않습니다.'
# 조사 계획에 넘기는 장의 뜻(템플릿이 보여 주려던 지표) — want 마다 근거의 꼴
HINT_KIND = {'stat': 'stat', 'adoption': 'stat', 'users': 'stat', 'moment': 'stat', 'key': 'key', 'policy': 'key'}
# 근거를 장에 나눠 줄 때 — 지표 이름 · 인용에 이 말이 있는 근거만 그 장으로
WORDS = {
    'adoption': re.compile(r'도입|보급|설치|사용률|이용률|활용률|보유율|전환율'),
    'users': re.compile(r'이용자|이용객|고객|소비자|방문객|관광객|투숙객|환자|학생|시민|세대|가구|선호|만족|경험|응답'),
    'penalty': re.compile(r'과태료|과징금|벌금|처벌|제재|영업\s?정지'),
    'program': re.compile(r'지원\s?사업|보조금|바우처|융자|특례|지원금'),
    'policy': re.compile(r'법|제도|시행|의무|규제|정책|고시|개정|기준|인증'),
    'forecast': re.compile(r'전망|예상|예측|20[3-9]\d'),
}
# 사례 기록의 결과 숫자 — 결과 단위가 붙은 숫자(온도 · 출력 같은 사양 숫자는 결과가 아니다)
RESULT = re.compile(r'(?<![\d.,])(\d[\d,]*(?:\.\d+)?)\s?(%p|%|배|억\s?원|만\s?원|천\s?원|원|만\s?명|천\s?명|명|시간|분|초|일|개월|건|회|kWh|MWh|톤)(?![가-힣A-Za-z])')
CERT = re.compile(r'\b(KC|GS|CC|ISO\s?\d{4,5}|DCI|UL|CE|TTA|에너지\s?효율\s?1\s?등급|녹색\s?인증|조달\s?우수)\b')
# 고객이 준 숫자로만 서는 줄 — 값 칸이 비면 그 줄(이름 · 단위 · 비교)을 함께 비운다
ROW = {
    'L_TOC_MI12': lambda n: (m := re.fullmatch(r'k(\d)v', n)) and [f'k{m.group(1)}{x}' for x in 'lum'],
    'L_TOC_MI13': lambda n: (m := re.fullmatch(r'ov(\d)', n)) and [f'ok{m.group(1)}'],
    'L_TOC_MI71': lambda n: (m := re.fullmatch(r'sv(\d)', n)) and [f'sn{m.group(1)}', f'su{m.group(1)}'],
    'L_TOC_MI72A': lambda n: (m := re.fullmatch(r'bv(\d)', n)) and [f'bl{m.group(1)}', f'bu{m.group(1)}'],
    'L_TOC_MI72B': lambda n: (m := re.fullmatch(r'bv(\d)', n)) and [f'bl{m.group(1)}', f'bu{m.group(1)}'],
}
# 고객 숫자로 서는 장 — 그 장의 숫자가 무엇의 숫자인가(규모 숫자 · 아무 숫자)
SCALE_SHEETS = ('L_TOC_MI12', 'L_TOC_MI71')
VISION = re.compile(r'비전|중기|중장기|전략|목표|로드맵|20[2-3]\d\s?년까지')


def spec(f: str) -> Optional[dict]:
    return mi_layouts.layout(f)


def _s(x: Any, n: int = 200) -> str:
    return re.sub(r'\s+', ' ', str(x if x is not None else '')).strip()[:n]


def unit_of(name: str, cells: dict) -> Optional[str]:
    """값 칸의 단위 칸 이름 — v0 → u0 · nv → nu · k0v → k0u · va0/vb0 → vu0 (없으면 None)"""
    m = re.fullmatch(r'v[ab](\d)', name)
    if m and f'vu{m.group(1)}' in cells:
        return f'vu{m.group(1)}'
    for i in range(len(name) - 1, -1, -1):
        if name[i] == 'v':
            u = name[:i] + 'u' + name[i + 1:]
            if u in cells:
                return u
    return None


# ================================================================================================ 고른 사례(K)
# 사례 기록(proof)의 줄 가운데 「그 고객에게서 나온 결과」만 결과 숫자다. 기록에는 제품 사양 · 자사 시험 수치 · 사업장 규모가 함께 적혀 있어,
# 결과 단위가 붙은 첫 숫자를 그대로 쓰면 「미세먼지 99.999% 차단」 · 「DCI-P3 100%」 · 「최대 100,000시간 사용」 이 고객의 성과로 섰다(2026-12-14 검토).
OUTCOME = re.compile(r'절감|단축|상승|증가|감소|개선|향상|줄(?:어|였|임|인)|늘(?:어|었|린)|적음|만에|완판|임대율|→')
NOT_RESULT = re.compile(r'자사\s?(?:시험|실험)|시험\s?결과|실험치|시험치|검증|기준\)|코스|DCI|색재현|㎛|필터|정격|성능|소비전력|출수|밝기|베젤|무게|광효율|유량|흡입력|블레이드'
                        r'|배터리|수용|사용 가능|모델 대비|대당|예상|전망')
OUTCOME_VERBS = ('절감', '단축', '상승', '증가', '감소', '개선', '향상')
_NUMBER = r'\d[\d,]*(?:\.\d+)?'
_FILLER = {'약', '최대', '최소', '평균', '당시', '전년', '기존', '이상', '이하'}


def _label_tokens(head: str) -> List[str]:
    """숫자 앞의 말에서 그 숫자가 세는 것 — 비교 대상(… 대비) 앞은 버리고, 숫자 · 한 글자 · 꾸밈말을 뺀 낱말"""
    tokens = [t for t in re.findall(r'[^\s()]+', head)]
    if '대비' in tokens:
        tokens = tokens[len(tokens) - tokens[::-1].index('대비'):]
    return [t for t in tokens if not re.search(r'\d', t) and len(t) > 1 and t not in _FILLER]


def case_figure(line: Any) -> Optional[dict]:
    """한 줄의 결과 숫자 — {value(꾸밈말 「약 · 최대」 포함), unit, before(「30분→23분」의 앞 값), label(그 숫자의 이름), text} · 결과가 아니면 None"""
    line = _s(line, 200)
    mark = OUTCOME.search(line)
    if not mark or NOT_RESULT.search(line):
        return None
    nums = list(RESULT.finditer(line))
    if not nums:
        return None
    before = ''
    arrow = line.find('→')
    after = next((m for m in nums if m.start() > arrow), None) if arrow >= 0 else None
    if after is not None:                      # 「30분→23분」: 뒤가 결과, 앞이 도입 전
        pick = after
        left = re.search(rf'({_NUMBER})\s?\S{{0,3}}\s?$', line[:arrow])
        before = left.group(1) if left else ''
        head = line[:left.start()] if left else line[:arrow]
    else:
        pick = next((m for m in reversed(nums) if m.end() <= mark.start()), nums[0])   # 결과를 말하는 낱말 바로 앞의 숫자
        head = line[:pick.start()]
    pre = re.search(r'(약|최대|최소)\s*$', line[:pick.start()])
    post = re.match(r'\s?(이상|이하|이내)', line[pick.end():])
    unit = re.sub(r'\s+', '', pick.group(2))
    unit = re.sub(r'^(억|만|천)(원|명)$', r'\1 \2', unit)
    if mark.group(0) == '만에':
        base = ' '.join(re.findall(r'[^\s()]+', line[mark.end():])[:3])
    else:
        tokens = _label_tokens(head) or _label_tokens(line[:nums[0].start()])
        base = ' '.join(tokens[-2:])
    verb = mark.group(0) if mark.group(0) in OUTCOME_VERBS else ''
    return {'value': (pre.group(1) + ' ' if pre else '') + pick.group(1), 'unit': unit + (' ' + post.group(1) if post else ''), 'before': before,
            'label': f'{base} {verb}'.strip(), 'base': base, 'text': _s(line, 120), 'num': pick.group(1), 'qual': pre.group(1) if pre else ''}


def case_figures(case: dict) -> List[dict]:
    """사례 기록의 결과 숫자들 — 그 고객에게서 나온 결과만(``case_figure``)"""
    return [fig for fig in (case_figure(line) for line in case.get('proof') or []) if fig]


def chosen_cases(auto, ctx: dict, pp: dict, n: int, per: int = 1) -> List[dict]:
    """이 장이 쓰는 사례 — 이 파트에 배정된 사례 → 이 제안서가 고른 사례 순서, 결과 숫자가 per 개 이상인 것만 n 개"""
    lib = auto.load()
    C = lib.get('cases') or {}
    ids = list(dict.fromkeys(str(x) for x in [*(pp.get('cases_own') or pp.get('cases') or []), *(ctx.get('cases') or [])]))
    out = []
    for cid in ids:
        rec = C.get(cid)
        if not rec:
            continue
        figs = case_figures(rec)
        if len(figs) >= per:
            out.append({'id': cid, 'rec': rec, 'figs': figs})
        if len(out) == n:
            break
    return out


# ================================================================================================ 시장 근거(R)
def research_sheets(ctx: dict) -> List[dict]:
    """요청의 파트에 든 MI 장 중 시장 조사가 있는 장(덱 순서) — [{'part', 'x', 'spec'}]"""
    out = []
    for p in ctx.get('parts') or []:
        if p.get('deck'):
            continue
        for x in p.get('exemplar') or []:
            sp = spec(x.get('f'))
            if sp and sp.get('research'):
                out.append({'part': p, 'x': x, 'spec': sp})
    return out


def research_spec(auto, ctx: dict, found: List[dict]) -> dict:
    """조사 요청 — 업종 · 요구사항 · 고른 품목(공개 정보, market.spec_of 그대로)과 MI 장이 보여 주려는 것(hints)"""
    base = auto.mkt.spec_of(ctx, [])
    hints, seen = [], set()
    for it in found:
        r = it['spec']['research']
        key = (r['want'], r['about'])
        if key in seen:
            continue
        seen.add(key)
        hints.append({'kind': HINT_KIND.get(r['want'], 'stat'), 'title': _s(r['about'], 120), 'labels': []})
    return {**base, 'hints': hints[:8]}


def research_start(auto, ctx: dict, hook: Optional[Callable], log: Callable[[str], Any]) -> Optional[dict]:
    """MI 시장 근거 조사를 시작한다(덱 계획과 나란히) — hook.collect(spec) 가 근거 묶음을 돌려준다(adapters/compose.research)."""
    found = research_sheets(ctx)
    collect = getattr(hook, 'collect', None) if hook is not None else None
    if not found or collect is None:
        return None
    spec_ = research_spec(auto, ctx, found)
    log(f"시장 분석 (MI) — 시장 근거 조사 시작({len(found)}장: {' · '.join(dict.fromkeys(it['spec']['name'].split(' · ')[0] for it in found))})")
    pool = ThreadPoolExecutor(max_workers=1, thread_name_prefix='mi-research')
    return {'future': pool.submit(collect, spec_), 'pool': pool, 'lock': threading.Lock(), 'pack': None, 'used': set(), 'spec': spec_}


def research_pack(job: Optional[dict], log: Callable[[str], Any]) -> dict:
    """근거 묶음(한 번만 기다린다) — 실패 · 시간 초과는 빈 묶음, 취소만 예외."""
    if not job:
        return {'ok': False, 'message': '시장 자료 검색을 쓸 수 없어요.'}
    with job['lock']:
        if job['pack'] is None:
            try:
                pack = job['future'].result(timeout=WAIT)
            except Exception as exc:  # noqa: BLE001
                if type(exc).__name__ in ('JobCancelled', 'Cancelled'):
                    raise
                pack = {'ok': False, 'message': '시장 자료 조사가 제시간에 끝나지 않았어요.' if type(exc).__name__ == 'TimeoutError' else f'시장 자료 조사 오류({type(exc).__name__})'}
            finally:
                job['pool'].shutdown(wait=False)
            job['pack'] = pack if isinstance(pack, dict) else {'ok': False, 'message': '시장 자료 조사 결과를 읽지 못했어요.'}
            n = sum(len(job['pack'].get(k) or []) for k in ('facts', 'trends', 'shares', 'series'))
            log(f"시장 분석 (MI) — 근거 묶음 {'근거 ' + str(n) + '건' if job['pack'].get('ok', True) and n else '없음(' + _s(job['pack'].get('message'), 60) + ')'}")
        return job['pack']


def _mr():
    from . import market_research
    return market_research


def _pool(pack: dict, kind: str, used: set) -> List[dict]:
    """그 꼴로 장에 실을 수 있는 근거(감사 통과 · 업계 전체 · 5년 안), 같은 지표는 한 번 — 이미 다른 장에 쓴 근거는 빼고"""
    mr = _mr()
    group = {'stat': 'facts', 'key': 'trends', 'share': 'shares'}[kind]
    rows = [x for x in pack.get(group) or [] if isinstance(x, dict) and x.get('id') not in used and mr.usable(kind, x)]
    if kind == 'stat':
        rows.sort(key=lambda x: (0 if x.get('topic') else 1, 0 if x.get('period') else 1))
    out, seen = [], set()
    for x in rows:
        sig = mr.norm(x.get('metric') or x.get('keyword') or x.get('subject') or x['id'])
        if sig in seen:
            continue
        seen.add(sig)
        out.append(x)
    return out


def _ev(pack: dict, x: dict, note: str = '') -> List[dict]:
    try:
        return [_mr()._evidence(pack, x, note)]
    except Exception:  # noqa: BLE001 — a source the pack does not list: the value stays, without its card
        return []


def _when(x: dict) -> str:
    return f"{x['period']} 기준" if x.get('period') else ''


def _blob(x: dict) -> str:
    return ' '.join(str(x.get(k) or '') for k in ('metric', 'keyword', 'statement', 'subject', 'quote'))


def _today():
    import datetime
    return datetime.date.today()


_DATE = re.compile(r'(20\d\d)\s?년(?:\s?(1[0-2]|0?[1-9])\s?월)?|(20\d\d)\.\s?(1[0-2]|0?[1-9])(?![\d.%]|\s?%)')
_STARTS = re.compile(r'\s?(?:\d{1,2}\s?일)?\s?(?:까지|부터|이후|부로|시행|적용|의무)')
_LAW_END = re.compile(r'(.*(?:법률|특별법|법|시행령|시행규칙))(?:에|의|을|를|이|가|은|는|과|와|도|으로|로|에서|에는|상)?$')
_NOT_LAW = ('방법', '용법', '기법', '공법', '요법', '불법', '위법', '적법', '합법', '입법', '사법', '문법', '수법', '해법', '비법')
BEHAVIOUR = re.compile(r'이용|사용|주문|예약|결제|구매|검색|체류|재방문|방문\s?(?:빈도|횟수|주기)|앱|모바일|키오스크|셀프|비대면|온라인')
EXPECT = re.compile(r'기대|선호|만족|의향|중요|원한다|원하는|응답|불만|요구')
MACRO = re.compile(r'물가|금리|환율|GDP|경제\s?성장|인구|출생|고용|실업|임금|관광객\s?수|입국')
SEGMENT = re.compile(r'연령|세대별|성별|직업|유형|계층|구성|분포|국적|가구|고객층|이용층')
ADOPT = re.compile(r'도입|보급|설치|사용률|이용률|활용률|보유율|전환율')


def dates_in(text: str) -> List[Tuple[str, int]]:
    """글의 날짜 — [(YYYY.MM 또는 YYYY, 끝 자리)]. 달은 「N월」이나 「YYYY.MM」으로 적힌 1–12 만(「2025년 100인」 · 「2024년 3개 부처」의 숫자는 달이 아니다)."""
    out = []
    for m in _DATE.finditer(text or ''):
        year, month = (m.group(1), m.group(2)) if m.group(1) else (m.group(3), m.group(4))
        out.append((f'{year}.{int(month):02d}' if month else year, m.end()))
    return out


def _ym(label: str) -> Tuple[int, int]:
    year, _, month = label.partition('.')
    return int(year), int(month or 0)


def due_date(text: str) -> Optional[str]:
    """다가오는 기한 — 「…부터 · 까지 · 시행 · 적용 · 의무」가 바로 붙은, 아직 오지 않은 날짜(문장 맨 앞의 연도가 아니다)"""
    today = _today()
    for label, end in dates_in(text):
        year, month = _ym(label)
        if _STARTS.match((text or '')[end:end + 16]) and (year, month or 12) >= (today.year, today.month):
            return label
    return None


def past_date(text: str) -> Optional[str]:
    """연혁의 날짜 — 이미 지난 첫 날짜"""
    today = _today()
    return next((label for label, _ in dates_in(text) if (_ym(label)[0], _ym(label)[1] or 1) <= (today.year, today.month)), None)


def law_name(t: dict) -> str:
    """근거에 적힌 법 · 제도 이름 — 인용(없으면 문장)에서 읽는다: 「장애인차별금지법」 · 「개인정보 보호법 시행령」 · 「무인정보단말기 접근성 고시」. 없으면 빈 문자열
    (흐름 키워드는 법 이름이 아니다)."""
    for text in (t.get('quote'), t.get('statement')):
        words = re.findall(r'[가-힣A-Za-z0-9·]+', str(text or ''))
        for j, w in enumerate(words):
            m = _LAW_END.fullmatch(w)
            if m and len(m.group(1)) >= 3 and not m.group(1).endswith(_NOT_LAW) and not m.group(1).endswith(('시행령', '시행규칙')):
                name = m.group(1)
                if len(name) <= 3 and j and not re.search(r'\d', words[j - 1]):
                    name = f'{words[j - 1]} {name}'                     # 「개인정보 보호법」
                if j + 1 < len(words) and re.match(r'시행령|시행규칙', words[j + 1]):
                    name += ' ' + re.match(r'시행령|시행규칙', words[j + 1]).group(0)
                return name
            if re.fullmatch(r'(고시|조례|지침)(?:에|의|을|를|이|가|은|는|로|으로)?', w) and j >= 2 and not re.search(r'\d', words[j - 1] + words[j - 2]):
                return f"{words[j - 2]} {words[j - 1]} {re.match(r'고시|조례|지침', w).group(0)}"
    return ''


class _Material(dict):
    """모델이 근거를 보고 줄여 쓸 칸의 메모 {칸 이름: 메모} — ``basis``: 그 칸의 바탕 글(근거의 지표 이름 · 문장). 채운 뒤 쓴 글이 바탕 글의 말에서 왔는지 본다."""

    def __init__(self, *a, **k):
        super().__init__(*a, **k)
        self.basis: Dict[str, str] = {}


def _year(x: dict) -> Optional[int]:
    m = re.search(r'20\d\d', str(x.get('period') or '')) or re.search(r'20\d\d', str(x.get('quote') or ''))
    return int(m.group(0)) if m else None


def research_values(pack: dict, f: str, sp: dict, used: set) -> Tuple[Dict[str, str], Dict[str, list], Dict[str, str]]:
    """이 장의 근거 칸 값(검증된 표기 그대로) · 칸마다 근거 · 모델이 근거를 보고 줄여 쓸 칸의 재료(메모) — 쓴 근거는 used 에 넣는다.

    값은 근거 그대로이고, 그 값이 서는 자리(고정 머리말 「지금」 · 「기한」 · 「기대 수준」 · 「이용자 구성」)와 뜻이 맞는 근거만 건다. 이름 · 문장은 칸에
    들어가면(실측 용량) 그대로, 길면 모델이 줄여 쓰게 재료로 넘긴다(줄여 쓴 글이 근거의 말에서 왔는지는 채운 뒤에 본다)."""
    want = sp['research']['want']
    cells = sp['cells']
    v: Dict[str, str] = {}
    ev: Dict[str, list] = {}
    material = _Material()
    basis = material.basis
    if not pack or pack.get('ok') is False:
        return v, ev, material
    stats, trends = _pool(pack, 'stat', used), _pool(pack, 'key', used)

    def take(x):
        used.add(x['id'])
        return x

    def fit(name: str, text: Any) -> Optional[str]:
        text = _s(text, 400)
        if not text or name not in cells:
            return None
        return text if layout_capacity.fits(f, cells[name]['i'], text) is not False else None

    def room(name: str) -> int:
        return layout_capacity.budget(f, cells[name]['i']) or 12

    def words(name: str, source: str, what: str) -> None:
        """글 칸 — 근거의 말이 들어가면 그대로, 길면 모델이 줄여 쓰게 재료로(바탕 글을 함께 남긴다)"""
        if name not in cells:
            return
        got = fit(name, source)
        if got:
            v[name] = got
        elif _s(source):
            material[name] = f"{what} “{_s(source, 120)}” — {room(name)}자 이내로 줄여 씁니다(새 사실 · 숫자 없이)"
            basis[name] = _s(source, 200)

    def stat_card(x: dict, val: str, unit: str, line: str = '', kw: str = '') -> None:
        d = x.get('disp') or [x.get('value'), x.get('unit')]
        v[val], v[unit] = str(d[0]), str(d[1] or '')
        ev[val] = _ev(pack, x, _when(x))
        dated = _s(x['metric'] + (f" ({x['period']})" if x.get('period') and str(x['period']) not in x['metric'] else ''), 200)
        if line:
            got = fit(line, dated) or fit(line, x['metric'])
            if got:
                v[line] = got
            else:
                material[line] = f"근거 지표 ‘{_s(x['metric'], 60)}’ — {room(line)}자 이내로 줄여 씁니다(새 사실 · 숫자 없이)"
                basis[line] = _s(x['metric'], 200)
        if kw:
            words(kw, x['metric'], '근거 지표')

    def trend_card(t: dict, kw: str, line: str = '') -> None:
        if kw:
            words(kw, t.get('keyword'), '근거 흐름')
        if line:
            words(line, t.get('statement'), '근거 문장')
            ev[line] = _ev(pack, t)

    if want == 'stat':   # 1-1 산업 트렌드: 카드 셋 — 감사 통과 수치(모자라면 셋째 카드는 흐름 키워드)
        pick = [x for x in stats if not WORDS['penalty'].search(_blob(x))][:3]
        for i, x in enumerate(pick):
            stat_card(take(x), f'v{i}', f'u{i}', f'l{i}', f'kw{i}')
        for i in range(len(pick), 3):
            t = next((t for t in trends if t['id'] not in used), None)
            if t is None or len(pick) < 2:
                break
            trend_card(take(t), f'kw{i}', f'l{i}')
            material[f'v{i}'] = f"근거 흐름 ‘{_s(t.get('keyword'), 30)}’ 을 2–5자 키워드로(숫자 없이)"
            v[f'u{i}'] = ''
    elif want == 'key':   # 1-1 키워드형: 흐름 셋 — 키워드 · 근거 문장
        for i, t in enumerate(trends[:3]):
            trend_card(take(t), f'kw{i}', f'l{i}')
    elif want == 'adoption':   # 4-1: 고정 머리말 「지금」 아래 = 최근의 도입 수치(필수) · 「3년 뒤 전망」 아래 = 앞으로 올 해의 전망(있을 때만)
        this = _today().year
        adopt = [x for x in stats if ADOPT.search(x.get('metric') or '')]
        now = next((x for x in adopt if not WORDS['forecast'].search(_blob(x)) and _year(x) and this - 3 <= _year(x) <= this), None)
        if now:
            stat_card(take(now), 'nv', 'nu', 'bl')
            unit = (now.get('disp') or [None, None])[1]
            ahead = next((y for y in adopt if y['id'] not in used and WORDS['forecast'].search(_blob(y)) and (_year(y) or 0) > this
                          and (y.get('disp') or [None, None])[1] == unit), None)
            if ahead:
                d = ahead.get('disp')
                v['lv'], v['lu'] = str(d[0]), str(d[1] or '')
                ev['lv'] = _ev(pack, take(ahead), _when(ahead))
    elif want == 'users':   # 6-1: 행동 지표 하나 · 기대 둘 · 구성 셋 — 이용자의 숫자라도 뜻이 맞는 자리에만(물가 · 관광객 수 같은 거시 지표는 아니다)
        us = [x for x in stats if WORDS['users'].search(_blob(x)) and not MACRO.search(x.get('metric') or '')]
        expect = [x for x in us if EXPECT.search(f"{x.get('metric') or ''} {x.get('quote') or ''}")]
        behave = [x for x in us if x not in expect and BEHAVIOUR.search(x.get('metric') or '')]
        if behave:
            stat_card(take(behave[0]), 'bv', 'bu', 'bl')
        for i, x in enumerate(expect[:2]):
            stat_card(take(x), f'ev{i}', f'eu{i}', f'en{i}')
        share = next((h for h in _pool(pack, 'share', used) if len(h.get('items') or []) >= 3 and SEGMENT.search(h.get('subject') or '')
                      and WORDS['users'].search(_blob(h))), None)
        if share:   # 「이용자 유형」의 구성 — 비중과 그 이름은 한 근거에서 함께(이름은 근거의 이름 그대로 · 칸에 맞게)
            take(share)
            for i, it in enumerate(share['items'][:3]):
                v[f'gs{i}'] = f"{it.get('value')}%"
                label = _s(it.get('label'), 30)
                parts = label.split(' ')
                v[f'gn{i}'] = next((o for o in (label, parts[0], parts[-1]) if fit(f'gn{i}', o)), None) or layout_capacity.trim(f, cells[f'gn{i}']['i'], label)
            ev['gs0'] = _ev(pack, share)
    elif want == 'moment':   # 6-2: 결정적 순간의 영향 — 이용 행동 · 기대의 수치 하나(거시 지표는 아니다). 없으면 숫자 자리는 빈다.
        x = next((x for x in stats if not MACRO.search(x.get('metric') or '')
                  and (BEHAVIOUR.search(f"{x.get('metric') or ''} {x.get('quote') or ''}") or EXPECT.search(f"{x.get('metric') or ''} {x.get('quote') or ''}"))), None)
        if x:
            stat_card(take(x), 'mv', 'mu', 'mx')
    elif want == 'policy':
        pol = [t for t in trends if WORDS['policy'].search(_blob(t))]
        said = lambda t: f"{t.get('quote') or ''} {t.get('statement') or ''}"   # noqa: E731
        f_ = sp.get('_f') or f
        if f_ == 'L_TOC_MI51':
            due = next(((t, due_date(said(t))) for t in pol if due_date(said(t))), None)
            if due:   # 기한: 의무가 시작되는 날 · 그 기한에 바뀌는 것
                t, d = due
                v['hd'] = d
                ev['hd'] = _ev(pack, take(t))
                trend_card(t, 'ht', 'hs')
            hist = sorted(((t, past_date(said(t))) for t in pol if t['id'] not in used and past_date(said(t))), key=lambda z: _ym(z[1]))[:2]
            for i, (t, d) in enumerate(hist):   # 연혁: 지난 일, 오래된 것부터 — 이름은 근거에 적힌 법 · 제도 이름(없으면 흐름 이름)
                v[f'md{i}'] = d
                ev[f'md{i}'] = _ev(pack, take(t))
                words(f'mt{i}', law_name(t) or t.get('keyword'), '근거의 법 · 제도')
                words(f'ml{i}', t.get('statement'), '근거 문장')
            for i, t in enumerate([t for t in pol if t['id'] not in used][:2]):
                take(t)
                words(f'p{i}k', t.get('keyword'), '근거 흐름')
                words(f'p{i}s', t.get('statement'), '근거 문장')
                ev[f'p{i}s'] = _ev(pack, t)
                law = law_name(t)
                v[f'p{i}l'] = next((o for o in (f"정책 {'①②'[i]} · {law}" if law else '', f"정책 {'①②'[i]}") if o and fit(f'p{i}l', o)), f"정책 {'①②'[i]}")
            sup = next((x for x in stats if WORDS['program'].search(_blob(x))), None)
            if sup:
                stat_card(take(sup), 'uv', 'uu', 'us')
        elif f_ == 'L_TOC_MI52':
            laws = [(t, law_name(t)) for t in pol if t['id'] not in used]
            for name, (t, law) in zip(['mw0', 'mw1', 'pw0', 'pw1', 'fw'], [(t, law) for t, law in laws if law][:5]):   # 근거 법 이름 — 근거에 적힌 이름만
                got = fit(name, law) or layout_capacity.trim(f, cells[name]['i'], law)
                if got:
                    v[name] = got
                    ev[name] = _ev(pack, take(t))
            due = next(((t, due_date(said(t))) for t in pol if due_date(said(t))), None)
            if due:
                v['dl'] = f'▲ {due[1]} 전 보완'
                ev['dl'] = _ev(pack, due[0])
        elif f_ == 'L_TOC_MI53':
            pen = [x for x in stats if WORDS['penalty'].search(_blob(x))][:2]
            for i, x in enumerate(pen):
                stat_card(take(x), f'rv{i}', f'ru{i}', f'rk{i}')
            progs = [t for t in trends if t['id'] not in used and WORDS['program'].search(_blob(t))][:2]
            for i, t in enumerate(progs):
                got = fit(f'sn{i}', t.get('keyword'))
                if got:
                    v[f'sn{i}'] = got
                    ev[f'sn{i}'] = _ev(pack, take(t))
    return v, ev, material


# ================================================================================================ 장 계획(compose_part 뒤 · 쪽 번호 앞)
def _have(auto, ctx: dict, sl: dict, need: dict, research: Dict[str, str], cases: List[dict]) -> int:
    """장을 세우는 칸 중 출처가 선 칸 수"""
    src, cells, f = need['src'], need['cells'], sl['f']
    if src == 'R':
        return sum(1 for n in cells if (research or {}).get(n))
    if src == 'K':
        if f == 'L_TOC_MI63':   # 한 사례의 성과 둘
            return max((len(c['figs']) for c in cases), default=0)
        return len(cases)
    if src == 'C':
        sp = spec(f) or {}
        if all((sp['cells'].get(n) or {}).get('num') for n in cells):
            facts = auto.profile_facts(ctx) if f in SCALE_SHEETS else (ctx.get('facts') or [])
            return len(facts)
        text = ' '.join(x for x in [ctx.get('req_text') or '', ctx.get('summary') or ''] if x)
        if f == 'L_TOC_MI21':
            return len(cells) if VISION.search(text) else 0
        return len(cells) if len(text) >= 200 else 0   # 사업 개요: 요구서가 있으면 배경 · 목적 · 범위는 선다
    return len(cells)


def _alt_exemplar(auto, ctx: dict, f_alt: str, near: dict) -> Optional[dict]:
    """대체 장의 견본 — 앱이 보낸 이 업종의 견본(mi_alts) → 같은 업종 표준 견본 → 레이아웃 기본값"""
    got = (ctx.get('mi_alts') or {}).get(f_alt)
    if got:
        return got
    try:
        lx = auto._lib_exemplar(f_alt, ctx['ind'], lambda e: True)
    except Exception:  # noqa: BLE001
        lx = None
    return lx or {'f': f_alt, 't': {}, 'img': {}}


def _swap(auto, ctx: dict, sl: dict, f_alt: str) -> dict:
    """같은 세트의 대체 장으로 — 대체 장의 견본(사진 · 고정 문구)을 받고, 눈썹은 그대로 옮긴다"""
    alt = _alt_exemplar(auto, ctx, f_alt, sl)
    sp_old, sp_new = spec(sl['f']), spec(f_alt)
    t = {k: v for k, v in (alt.get('t') or {}).items() if str(k).isdigit()}
    eb_old, eb_new = sp_old['cells'].get('eb'), sp_new['cells'].get('eb')
    if eb_old and eb_new and str(eb_old['i']) in (sl.get('ex_t') or {}):
        # 눈썹 「번호 · 파트 · 장 이름」 — 번호 · 파트는 옮기고 장 이름은 대체 장의 것(빠진 장의 이름이 남지 않게)
        parts = _plain(auto, sl['ex_t'][str(eb_old['i'])]).split(' · ')
        topic = (sp_new['name'].split(' · ') + [''])[1]
        t[str(eb_new['i'])] = ' · '.join(parts[:-1] + [topic]) if len(parts) >= 3 and topic else sl['ex_t'][str(eb_old['i'])]
    out = dict(sl)
    out.update(f=f_alt, ex_t=t, ex_img=dict(alt.get('img') or {}), role=sp_new['name'], alt_of=sl['f'], bind_same=False, lock={}, notes={})
    out.pop('_slots', None)
    out['adapt'] = list(sl.get('adapt') or []) + [f"{sp_old['name']} → {sp_new['name']}"]
    return out


def plan_sheet(auto, ctx: dict, part: dict, pp: dict, sl: dict, pack: Optional[dict], used: set, taken: Sequence[str]) -> Optional[dict]:
    """한 장의 계획 — None 이면 이 장을 쓰지 않는다(파트 노트에 이유)."""
    sp = spec(sl['f'])
    sp = {**sp, '_f': sl['f']}
    research, ev, material = ({}, {}, {})
    if sp.get('research'):
        snap = set(used)
        research, ev, material = research_values(pack or {}, sl['f'], sp, used)
    cases = chosen_cases(auto, ctx, pp, sp.get('cases') or 0, 2 if sl['f'] == 'L_TOC_MI63' else 1) if sp.get('cases') else []
    for need in sp.get('need') or []:
        have = _have(auto, ctx, sl, need, research, cases)
        if have >= need['min']:
            continue
        if sp.get('research'):
            used.intersection_update(snap)   # 이 장이 잡았던 근거는 다른 장이 쓸 수 있다
        src = {'C': '고객이 준 숫자', 'K': '결과 숫자가 있는 고른 사례', 'R': '감사를 통과한 시장 근거'}.get(need['src'], need['src'])
        if need['else'] == 'alt' and sp.get('alt') and sp['alt'] not in taken:
            part.setdefault('notes', []).append(f"{sp['name']} → {spec(sp['alt'])['name']} — {src}가 {have}개(필요 {need['min']}개)")
            return plan_sheet(auto, ctx, part, pp, _swap(auto, ctx, sl, sp['alt']), pack, used, taken)
        part.setdefault('notes', []).append(f"{sp['name']} 장 제외 — {src}가 {have}개(필요 {need['min']}개)")
        return None
    cells = sp['cells']
    lib = auto.load()
    # 업종 견본은 호텔 견본(레이아웃에 구운 값)과 다른 칸만 보낸다(toc_templates.js miSheet) — 견본에 없는 칸은 레이아웃의 글을 견본으로 삼아
    # 다시 쓴다(구성기는 견본에 없는 칸을 「레이아웃 글 그대로」로 잠근다: 호텔 더미 고객의 말이 남지 않게). 고정(F) · 눈썹(S)은 slot_modes 가 지킨다.
    texts = {str(t['i']): t.get('text', '') for t in (lib['layouts'].get(sl['f']) or {}).get('texts', [])}
    ex_t = dict(sl.get('ex_t') or {})
    for name, c in cells.items():
        k = str(c['i'])
        if k not in ex_t and k in texts and c['src'] not in ('F', 'S'):
            ex_t[k] = texts[k]
    lock, notes = dict(sl.get('lock') or {}), dict(sl.get('notes') or {})
    market: set = set()
    evidence: Dict[str, list] = {}
    products = list(dict.fromkeys([*(pp.get('products') or []), *(ctx.get('products') or [])]))
    solutions = list(dict.fromkeys([*(pp.get('solutions') or []), *(ctx.get('solutions') or [])]))
    item_names = [(lib.get('products_all') or {}).get(q, {}).get('name') or q for q in products[:6]] + \
                 [(lib.get('solutions') or {}).get(q, {}).get('name') or q for q in solutions[:4]]
    certs = _certs(lib, products)
    trace: Dict[str, str] = {}
    unverified: List[str] = []

    def put(name: str, value: str, why: str) -> None:
        c = cells.get(name)
        if c is not None:
            lock[str(c['i'])] = value
            trace[name] = why

    for name, c in cells.items():
        k, src = str(c['i']), c['src']
        role = c['role']
        if src in ('F', 'S') or name in ('src', 'conf'):
            continue
        if src == 'R' or name in research or name in material:   # (근거의 값 · 이름은 그 칸의 출처 표시가 AI 작성이어도 근거대로 — 6-1 비중의 이름)
            if name in research:
                put(name, research[name], 'research')
                market.add(k)
                if name in ev and ev[name]:
                    evidence[k] = ev[name]
            elif name in material:
                notes[k] = f'{role} · {material[name]}'
                trace[name] = 'research-material'
            elif c.get('num') and c.get('fallback') == 'keyword':
                notes[k] = f'{role} · {KEYWORD}'
                trace[name] = 'keyword'
            elif c.get('num') or c.get('fallback') == 'blank' or name in research_units(cells, research):
                put(name, '', 'blank')
            else:
                notes[k] = f'{role} · 검증한 근거가 없는 칸 — 업종 일반의 말로, 숫자 · 기관 · 법 이름 없이'
                trace[name] = 'no-evidence'
                unverified.append(name)
            continue
        if src == 'K':
            continue   # 아래 사례 칸
        if src == 'X':
            if sl['f'] in COUNTS and name in COUNTS[sl['f']]:
                put(name, '', 'computed')   # 쓴 줄을 세어 채운다(채운 뒤 — ``_computed``)
            elif c.get('num') and c.get('fallback') == 'keyword':
                notes[k] = f'{role} · 고객이 적은 값으로 셈할 수 있을 때만 그 결과, 아니면 {KEYWORD}'
                trace[name] = 'keyword'
            else:
                put(name, '', 'blank')   # 산식 · 단위: 셈하지 않은 칸은 비운다
            continue
        if src == 'P':
            if re.match(r'(cc|pc|fc)\d?$', name):
                code = certs.pop(0) if certs else None
                put(name, code[0] if code else '', 'cert' if code else 'blank')
                partner = {'cc': 'cp'}.get(name[:2])
                if partner and f'{partner}{name[2:]}' in cells:
                    put(f'{partner}{name[2:]}', code[1] if code else '', 'cert' if code else 'blank')
            elif not re.match(r'cp\d$', name) or sl['f'] != 'L_TOC_MI53':
                notes[k] = f"{role} · 고른 품목에서: {', '.join(item_names) or '(고른 품목 없음 — 빈 문자열)'}"
                trace[name] = 'items'
            continue
        if src == 'C':
            if c.get('num') and c.get('fallback') == 'keyword':
                notes[k] = f'{role} · {KEYWORD}'
            elif c.get('num'):
                notes[k] = f'{role} · 숫자 칸 — 이 고객이 준 수치만(단위는 옆 칸), 없으면 빈 문자열'
            else:
                notes[k] = f'{role} · 요구서 · 고객 자료에 적힌 것만 — 없으면 빈 문자열(지어내지 않음)'
            trace[name] = 'customer'
            continue
        if c.get('num'):
            put(name, '', 'blank')   # AI 가 쓰는 숫자 칸 — 그 숫자의 출처가 되는 입력이 없다(4-3 진단 점수): 지어낸 숫자가 서지 않게 비운다
            continue
        notes[k] = role   # A
        trace[name] = 'ai'
    if cells.get('cn', {}).get('src') == 'C' and _s(ctx.get('customer')):
        put('cn', _s(ctx['customer'], 40), 'customer-name')   # 고객사 이름은 요청의 고객 이름 그대로
    _scale_rows(auto, ctx, sl, sp, put, notes, trace)
    # 사례 칸(K) — 고른 사례의 기록 그대로
    if sp.get('cases'):
        _case_cells(sl['f'], cells, cases, put, notes, trace)
    # 제품 컷(PI) — 고른 제품 순서로
    img_bind = dict(sl.get('img_bind') or {})
    pi = [n for n, im in (sp.get('imgs') or {}).items() if im['src'] == 'PI']
    for n, q in zip(pi, products):
        img_bind[str(sp['imgs'][n]['i'])] = {'product': q}
    out = dict(sl)
    out.update(ex_t=ex_t, lock=lock, notes=notes, img_bind=img_bind, bind_same=False,
               bind={**(sl.get('bind') or {}), 'kind': 'generic', 'products': products[:5], 'solutions': solutions[:5], **({'cases': [c['id'] for c in cases]} if cases else {})})
    if market:
        out['market'] = set(out.get('market') or ()) | market
    if evidence:
        out['evidence'] = {**(out.get('evidence') or {}), **evidence}
    if sp.get('research'):
        ok = bool(market)
        meta = {k: (pack or {}).get(k) for k in ('queries', 'at', 'engine') if (pack or {}).get(k)}
        out['research'] = {'ok': ok, 'kind': sp['research']['want'], 'was': sp['research']['want'],
                           'why': '감사를 통과한 시장 근거로 채움' if ok else _s((pack or {}).get('message') or '검증한 시장 근거가 없어 근거 칸을 대체 모양으로 둠', 200), **meta}
        if not ok:
            part.setdefault('notes', []).append(f"{sp['name']} — 검증한 시장 근거가 없어 근거 칸은 숫자 없이 썼어요(키워드 · 빈칸) — 확인해 주세요.")
    out['mi'] = {'cells': trace, 'cases': [c['id'] for c in cases], 'set': sp['set']}
    basis = {n: b for n, b in (getattr(material, 'basis', None) or {}).items() if trace.get(n) == 'research-material'}
    if basis:
        out['mi']['basis'] = basis          # 모델이 줄여 쓰는 칸의 바탕 글(근거의 말) — 채운 뒤 쓴 글이 여기서 왔는지 본다
    if unverified and market:
        # 검증한 근거로 선 장 안에 근거 없이 쓰는 칸이 있다 — 출처 줄이 그 칸까지 덮는 것처럼 보이지 않게 알린다(장의 확인할 점 · 파트 노트)
        out['mi']['unverified'] = unverified
        part.setdefault('notes', []).append(f"{sp['name']} — 검증한 근거 없이 쓴 칸이 있어요(칸 {', '.join(str(cells[n]['i']) for n in unverified)}) — 확인해 주세요.")
    out['mi_cases'] = [c['id'] for c in cases]
    return out


COUNTS = {'L_TOC_MI52': {'uc': ('mr0', 'mr1'), 'pv': ('pr0', 'pr1'), 'fv': ('fr',), 'ut': ('mr0', 'mr1', 'pr0', 'pr1', 'fr')}}   # 셈하는 칸 → 세는 줄


def _scale_facts(auto, ctx: dict, f: str) -> List[dict]:
    """고객 숫자로 서는 장의 재료 — 규모 숫자(매장 · 인원 · 업력) 또는 고객이 쓴 숫자 모두(``_have`` 가 세는 것과 같은 목록)"""
    return list(auto.profile_facts(ctx) if f in SCALE_SHEETS else (ctx.get('facts') or []))


def _scale_rows(auto, ctx: dict, sl: dict, sp: dict, put, notes: dict, trace: dict) -> None:
    """장을 세우는 고객 숫자 줄(1-2 지표 · 7-1 사업장 · 7-2 규모)은 고객이 쓴 숫자를 코드가 넣는다 — 값 · 단위 · 그 숫자 곁의 말(이름).

    장을 세울 때는 「고객이 쓴 숫자가 몇 개인가」만 세고 그 숫자를 칸에 넣는 일은 모델에게 맡겼는데, 모델이 넣지 않거나 다른 이름 · 단위로 넣으면 장은
    선 채로 줄이 비거나 틀렸다(2026-12-14 검토). 센 그 숫자를 그대로 넣는다. 이름을 곁의 말에서 못 찾은 줄만 이름을 모델이 쓴다(채운 뒤 다시 본다)."""
    cells, f = sp['cells'], sl['f']
    rows = {r['value']: r for r in sp.get('rows') or []}
    for need in sp.get('need') or []:
        if need['src'] != 'C' or not all(n in rows and cells[n].get('num') for n in need['cells']):
            continue
        for name, fact in zip(need['cells'], _scale_facts(auto, ctx, f)):
            row = rows[name]
            put(name, fact['raw'], 'customer-fact')
            if row.get('unit') and cells[row['unit']]['src'] != 'F':
                put(row['unit'], fact['unit'], 'customer-fact')
            ln = row.get('label')
            if not ln:
                continue
            noun = fact_noun(fact)
            if noun and layout_capacity.fits(f, cells[ln]['i'], noun) is not False:
                put(ln, noun, 'customer-fact')
            else:
                notes[str(cells[ln]['i'])] = (f"이 줄의 숫자 {fact['raw']}{fact['unit']} 은 고객이 쓴 “{_s(fact.get('text'), 60)}” 의 숫자 — 그 숫자가 세는 것의 이름만"
                                              f"({layout_capacity.budget(f, cells[ln]['i']) or 6}자 이내, 다른 지표 이름을 짓지 않음)")
                trace[ln] = 'customer-fact-label'


def _computed(sl: dict, sp: dict, t: dict, val) -> List[str]:
    """코드가 셈하는 칸 — 5-2: 미충족 · 부분 · 충족 줄 가운데 실제로 쓴 줄의 수와 「/ n건」(쓴 요구 줄 모두). 0 이면 빈칸. → 값을 정한 칸"""
    plan = COUNTS.get(sl['f'])
    if not plan:
        return []
    cells, done = sp['cells'], []
    for name, of in plan.items():
        if name not in cells:
            continue
        n = sum(1 for x in of if x in cells and val(x))
        t[str(cells[name]['i'])] = (f'/ {n}건' if name == 'ut' else str(n)) if n else ''   # (레이아웃의 꼴: 「2 / 5건」)
        done.append(name)
    return done


def research_units(cells: dict, research: Dict[str, str]) -> set:
    """근거 값이 없는 값 칸의 단위 칸 — 비운다"""
    out = set()
    for n, c in cells.items():
        if c.get('num') and n not in research:
            u = unit_of(n, cells)
            if u:
                out.add(u)
    return out


def _plain(auto, v) -> str:
    try:
        return auto.plain(v)
    except Exception:  # noqa: BLE001
        return v.get('html', '') if isinstance(v, dict) else str(v or '')


def _certs(lib: dict, products: Sequence[str]) -> List[Tuple[str, str]]:
    """고른 제품 자료에 적힌 인증 — [(코드, 제품 이름)] (없으면 빈 목록 — 인증 칸은 비운다)"""
    out, seen = [], set()
    P = lib.get('products_all') or {}
    for q in products:
        p = P.get(q) or {}
        blob = ' '.join(str(x) for x in [p.get('spec'), p.get('specs'), p.get('kw')] if x)
        for m in CERT.finditer(blob):
            code = re.sub(r'\s+', ' ', m.group(1))
            if code not in seen:
                seen.add(code)
                out.append((code, _s(p.get('name') or q, 14)))
    return out


def _name_options(name: str) -> List[str]:
    """고객 이름을 줄이는 차례 — 그대로 → 괄호 · ㈜ 없이 → 뒤 낱말을 하나씩 뺀 것(이름에 다른 말을 더하지 않는다)"""
    full = _s(name, 60)
    bare = _s(re.sub(r'\(.*?\)|㈜|\(주\)|주식회사', ' ', full), 60)
    words = bare.split(' ')
    return list(dict.fromkeys([full, bare] + [' '.join(words[:n]) for n in range(len(words) - 1, 0, -1)]))


def _case_cells(f: str, cells: dict, cases: List[dict], put, notes: dict, trace: dict) -> None:
    """사례 칸은 모두 그 카드의 사례 기록에서 코드가 넣는다(잠금) — 고객 이름 · 결과 숫자 · 단위 · 도입 전 값 · 숫자의 이름 · 배경 · 적용한 것.
    쓰는 모델에게 가지 않으므로 카드에 다른 사례의 이름이나 지어낸 지표가 설 수 없다. 칸에 들어가는 꼴(실측 용량)을 차례로 고른다."""
    def place(name: str, options: Sequence[str], why: str = 'case', row: Optional[dict] = None) -> str:
        if name not in cells:
            return ''
        i = cells[name]['i']
        options = [o for o in (_s(o, 80) for o in options) if o]
        got = next((o for o in options if layout_capacity.fits(f, i, o, {**(row or {}), str(i): o}) is not False), None)
        got = got if got is not None else (layout_capacity.trim(f, i, options[0]) if options else '')
        put(name, got, why)
        if row is not None:
            row[str(i)] = got
        return got

    def figure(fig: dict, value: str, unit: str, label: str, before: str = '') -> None:
        # 숫자 · 단위 · 도입 전 값은 한 줄에서 자리를 나눠 쓴다 — 단위가 짧으면 숫자가 그만큼 더 쓴다(「약 30」+「%」)
        # 「약 · 최대」는 숫자의 뜻이다 — 숫자 칸에 함께 못 들어가면 단위 쪽으로 옮긴다(「약 30」+「%」 → 「30」+「% 안팎」). 버리지 않는다.
        row = {str(cells[n]['i']): v for n, v in ((unit, fig['unit']), (before, fig.get('before') or '')) if n and n in cells}
        got = place(value, [fig['value'], fig['value'].replace(' ', ''), fig.get('num') or fig['value'].split(' ')[-1]], row=row)
        moved = {'약': ' 안팎', '최대': ' 까지', '최소': ' 이상'}.get(fig.get('qual') or '') if fig.get('qual') and fig['qual'] not in got else ''
        place(unit, [fig['unit'] + moved, fig['unit'], fig['unit'].split(' ')[0]] if moved else [fig['unit'], fig['unit'].split(' ')[0]], row=row)
        if before:
            place(before, [fig.get('before') or ''], row=row)
        place(label, [fig['label'], fig['base'], fig['base'].split(' ')[-1]])

    if f == 'L_TOC_MI23':
        for i, c in enumerate(cases[:2]):
            place(f'rn{i}', _name_options(c['rec'].get('cust')))
            figure(c['figs'][0], f'rv{i}', f'ru{i}', f'rc{i}')
    elif f == 'L_TOC_MI42':
        for i, c in enumerate(cases[:3]):
            rec = c['rec']
            place(f'cn{i}', _name_options(rec.get('cust')))
            figure(c['figs'][0], f'cv{i}', f'cu{i}', f'ck{i}', f'cw{i}')
            place(f'cg{i}', [*(rec.get('needs') or []), rec.get('type') or ''])                       # 배경: 그 사례의 요구(들어가는 첫 줄)
            offers = [re.sub(r'\(.*?\)', '', str(o)).strip() for o in rec.get('offer') or []]         # 적용한 것: 제안 품목 → 사례의 제품 · 솔루션 이름
            names = [*offers, *str(rec.get('sub') or '').split(', '), *(rec.get('prod') or []), *(rec.get('sol') or [])]
            fit = [o for o in dict.fromkeys(_s(o, 60) for o in names if o)
                   if any(layout_capacity.fits(f, cells[n]['i'], o) is not False for n in (f'ca{i}0', f'ca{i}1') if n in cells)]
            for j in range(2):
                place(f'ca{i}{j}', fit[j:j + 1])
    elif f == 'L_TOC_MI63' and cases:
        c = cases[0]
        place('kl', [f'성과 · {o}' for o in _name_options(c['rec'].get('cust'))])
        for i, fig in enumerate(c['figs'][:2]):
            figure(fig, f'kv{i}', f'ku{i}', f'kc{i}')


def prepare(auto, ctx: dict, part: dict, pp: dict, out: List[dict]) -> List[dict]:
    """compose_part 가 고른 장 중 MI 장의 계획 — 장 빼기 · 대체 장 · 칸 잠금 · 칸 메모(쪽 번호를 매기기 전)."""
    mis = [s for s in out if spec(s['f'])]
    if not mis:
        return out
    job = ctx.get('_mi_job')
    needs_pack = any((spec(s['f']) or {}).get('research') for s in mis)
    pack = research_pack(job, ctx.get('_mi_log') or (lambda m: None)) if (needs_pack and job) else None
    used = job['used'] if job else ctx.setdefault('_mi_used', set())
    taken = [s['f'] for sls in (ctx.get('slides_by') or {}).values() for s in sls] + [s['f'] for s in out]
    # 근거를 나눠 받는 순서: 좁은 장(도입 · 이용자 · 제재 · 정책)이 먼저, 1-1 은 남은 근거로
    order = sorted(range(len(out)), key=lambda j: {'adoption': 0, 'users': 1, 'moment': 2, 'policy': 3, 'stat': 4, 'key': 5}.get(((spec(out[j]['f']) or {}).get('research') or {}).get('want'), 5))
    planned: Dict[int, Optional[dict]] = {}
    with _LOCK:
        for j in order:
            sl = out[j]
            if not spec(sl['f']):
                continue
            planned[j] = plan_sheet(auto, ctx, part, pp, sl, pack, used, taken)
    kept = [planned[j] if j in planned else s for j, s in enumerate(out) if j not in planned or planned[j] is not None]
    if not any(spec(s['f']) for s in kept):
        # 파트의 MI 장이 모두 빠졌다 — 늘 서는 장 하나(1-1 키워드형: 근거가 있으면 근거, 없으면 숫자 없는 흐름 키워드)
        f_k = 'L_TOC_MI11K'
        if f_k not in taken:
            base = _swap(auto, ctx, mis[0], f_k)
            k = plan_sheet(auto, ctx, part, pp, base, pack, used, taken)
            if k is not None:
                at = next((n + 1 for n, s in enumerate(kept) if s.get('kind') == 'divider'), 0)
                kept.insert(at, k)
                part.setdefault('notes', []).append('시장 분석 (MI) — 고른 장이 모두 근거 부족이라 1-1 키워드형 한 장으로 구성')
    return kept


# ================================================================================================ 쪽 번호 뒤 · 채운 뒤
def source_line(auto, ctx: dict, sl: dict, t: Optional[dict] = None) -> str:
    """출처 줄 — 감사 통과 근거의 발행처(연도) · 고른 사례 · 고객 요구서. 숫자가 없으면 「고객 요구서 · 당사 정리」"""
    parts: List[str] = []
    seen = set()
    for items in (sl.get('evidence') or {}).values():
        for e in items or []:
            who = _s(e.get('host') or e.get('title'), 30)
            year = str(e.get('published') or '')[:4]
            label = who + (f', {year}' if re.fullmatch(r'20\d\d', year) else '')
            if who and who not in seen:
                seen.add(who)
                parts.append(label)
    if sl.get('mi_cases'):
        parts.append('삼성전자 구축 사례')
    sp = spec(sl['f']) or {}
    if t is not None:
        used_c = any(c['src'] == 'C' and c.get('num') and _s(_plain(auto, t.get(str(c['i'])))) for c in sp.get('cells', {}).values())
        if used_c:
            parts.append('고객 요구서')
    if not parts:
        return '출처: 고객 요구서 · 당사 정리'
    return '출처: ' + ' · '.join(parts[:3])


def after_number(auto, ctx: dict, slides_by: Dict[str, List[dict]]) -> None:
    """쪽 번호를 매긴 뒤 — 출처 줄은 덱 이름(바닥글)이 아니라 이 장의 출처(잠금)"""
    for sls in slides_by.values():
        for sl in sls:
            sp = spec(sl['f'])
            if not sp or sl.get('keep') or sl.get('fixed'):
                continue
            c = sp['cells'].get('src')
            if c:
                sl.setdefault('lock', {})[str(c['i'])] = source_line(auto, ctx, sl)


def _norm(text: str) -> str:
    return re.sub(r'[\s·,.:;“”"\'‘’()\[\]~\-–—]', '', str(text or ''))


QUOTE_CELLS = {'L_TOC_MI31': ('qt', 'qs'), 'L_TOC_MI23': ('qq', 'ql'), 'L_TOC_MI21': ('vs', 'vl')}   # 고객이 쓴 문장 그대로여야 하는 칸 · 함께 서는 칸


def _close(ctx: dict, part: dict, s: int, sl: dict, keys: set, t: Optional[dict] = None) -> None:
    """출처 확인이 정한 칸은 닫는다 — 지금 값(비운 칸은 빈 값)으로 잠그고(뒤 단계가 잠금을 다시 얹는다), 뒤에 쓰는 단계(파트 검수의 고침 · 최종 점검)가
    고칠 수 있는 칸 목록에서 뺀다. 닫지 않으면 최종 점검이 비운 칸을 「레이아웃에 내용이 있는 칸이 비었음」으로 보고 모델에게 채우게 했다(2026-12-14 검토)."""
    if not keys:
        return
    lock = sl.setdefault('lock', {})
    for k in keys:
        lock[k] = (t or {}).get(k, '') if t is not None else ''
    for box, at in ((ctx.get('_part_checks') or {}, 2), (ctx.get('_final') or {}, 1)):
        pending = box.get(part.get('id'))
        editable = pending[at] if pending else None
        if isinstance(editable, dict) and editable.get(s):
            editable[s] = [x for x in editable[s] if str(x.get('i')) not in keys]


# ---------------------------------------------------------------- 고객이 쓴 말 · 숫자
_JOSA = re.compile(r'(에서|으로|까지|부터|에게|마다|이나|에는|의|을|를|이|가|은|는|에|로|과|와|도|만)$')
_NOT_COUNTED = {'전국', '국내', '해외', '전체', '총', '약', '현재', '모두', '합계', '각', '매', '연', '월', '일', '평균', '최대', '최소', '이상', '이하', '상황', '기준'}
OPTION_ROLE = re.compile(r'가운데')          # 「갖춤 · 절반만 · 없음 가운데」 — 정해진 말에서 고르는 칸(고객의 말이 아니다)
HEAD_ROLE = re.compile(r'머리말|단위')


def _words(text: str) -> List[str]:
    """글의 내용 낱말(조사 떼고 두 글자 이상, 숫자만인 낱말 제외)"""
    out = []
    for w in re.findall(r'[가-힣A-Za-z0-9]+', text or ''):
        if re.fullmatch(r'[\d]+', w):
            continue
        w = _JOSA.sub('', w) if len(w) > 2 else w
        if len(w) >= 2:
            out.append(w)
    return out


def supported(text: str, heard: str) -> bool:
    """고객 글 칸의 말이 고객이 쓴 말에서 왔는가 — 내용 낱말의 절반 이상(적어도 하나)이 요구서 · 요약 · 고객 자료에 있다.
    (「가격 표기 통일」 ← 「가격 표기를 … 맞추려」 는 선다 · 「해외 진출」 · 「무인 매장 확대」 처럼 고객이 쓰지 않은 말은 서지 않는다)"""
    words = _words(text)
    if not words:
        return not _norm(text) or _norm(text) in heard
    hits = sum(1 for w in words if w in heard)
    return hits >= 1 and hits * 2 >= len(words)


def fact_noun(fact: dict) -> str:
    """고객이 쓴 숫자가 세는 것 — 그 숫자 바로 곁의 말: 「직원 1,200명」 → 직원 · 「전국 320개 매장」 → 매장 · 「영업 15년의」 → 영업 (못 찾으면 빈 문자열)"""
    words = str(fact.get('text') or '').split()
    key = f"{fact.get('raw') or ''}{fact.get('unit') or ''}"
    j = next((n for n, w in enumerate(words) if key and key in w), None)
    if j is None:
        return ''
    clean = lambda w: _JOSA.sub('', re.sub(r'[^가-힣A-Za-z]', '', w)) if len(re.sub(r'[^가-힣A-Za-z]', '', w)) > 2 else re.sub(r'[^가-힣A-Za-z]', '', w)   # noqa: E731
    glued = re.sub(r'[^가-힣A-Za-z]', '', words[j][:words[j].index(key)])
    if len(glued) >= 2:
        return glued                                   # 「영업12년」
    tail = words[j][words[j].index(key) + len(key):]
    prev_raw = words[j - 1] if j else ''
    prev = re.sub(r'[^가-힣A-Za-z]', '', prev_raw)
    if len(prev) >= 2 and prev not in _NOT_COUNTED and not re.search(r'[,.:;]$', prev_raw) and not (len(prev) > 2 and _JOSA.search(prev)):
        return prev                                    # 「직원 1,200명」 · 「가맹점 250곳을」
    nxt = clean(words[j + 1]) if not tail and j + 1 < len(words) else ''
    return nxt if len(nxt) >= 2 and nxt not in _NOT_COUNTED else ''   # 「전국 320개 매장,」


def _fixed_text(auto, f: str, i: int) -> str:
    try:
        return _s(next((x.get('text') for x in auto.load()['layouts'][f]['texts'] if x['i'] == i), ''), 40)
    except Exception:  # noqa: BLE001
        return ''


def _customer_rows(auto, ctx: dict, sl: dict, sp: dict, t: dict, locked: set) -> Tuple[List[str], List[str]]:
    """고객 숫자 줄 — 고객이 쓴 숫자는 고객이 쓴 단위 · 그 숫자 곁의 말과 함께 선다 → (비운 칸, 코드가 고쳐 넣은 칸)

    「숫자 문자열이 요구서 어딘가에 있다」만 보면 「320개 매장」이 「연 매출 320 억 원」으로 선다. 값이 고객이 쓴 숫자면(``ctx['facts']``: 숫자 · 단위 · 곁의 말)
    단위 칸은 그 단위로 맞추고(고정 단위가 다르면 값을 비운다), 이름 칸은 그 숫자 곁의 말을 담고 있어야 한다(아니면 그 말로 바꾼다 — 못 찾으면 줄을 비운다)."""
    cells, f = sp['cells'], sl['f']
    place = getattr(auto, '_PLACE_UNITS', {'개', '개소', '곳'})
    emptied, bound = [], []
    val = lambda n: _s(_plain(auto, t.get(str(cells[n]['i']))), 200)   # noqa: E731

    def same_unit(u: str, text: str) -> bool:
        x = re.sub(r'\s', '', text or '')
        return bool(x) and (x.startswith(u) or (u in place and any(x.startswith(p) for p in place)))

    for row in sp.get('rows') or []:
        vn, un, ln = row['value'], row.get('unit'), row.get('label')
        c = cells[vn]
        k = str(c['i'])
        if c['src'] != 'C' or k in locked:
            continue
        m = re.fullmatch(r'\s*(?:약\s*)?([\d,]+(?:\.\d+)?)\s*', val(vn))
        if not m:
            continue
        n = m.group(1).replace(',', '').rstrip('.')
        facts = [x for x in ctx.get('facts') or [] if x.get('n') == n]
        if not facts:
            continue   # (단위와 함께 뽑히지 않은 숫자 — 숫자 자체는 앞 단계가 확인했다)
        uk = str(cells[un]['i']) if un else None
        fixed_unit = bool(un) and cells[un]['src'] == 'F'
        unit_now = (_fixed_text(auto, f, cells[un]['i']) if fixed_unit else val(un)) if un else ''
        fact = next((x for x in facts if same_unit(x['unit'], unit_now)), facts[0])
        if un and not same_unit(fact['unit'], unit_now):
            if fixed_unit or uk in locked:
                t[k] = ''                                    # 그 단위로 적힌 숫자가 아니다
                emptied.append(vn)
                continue
            t[uk] = fact['unit']
            bound.append(un)
        if ln and cells[ln]['src'] in ('C', 'A') and str(cells[ln]['i']) not in locked:
            label, noun = val(ln), fact_noun(fact)
            near = set(fact.get('tokens') or ())
            if noun and (noun in label or (len(label) >= 2 and label in noun)):
                pass
            elif noun:
                t[str(cells[ln]['i'])] = noun
                bound.append(ln)
            elif not any(w in tok or tok in w for w in _words(label) for tok in near):
                t[k] = ''                                    # 이 숫자가 무엇의 숫자인지 고객의 말에서 찾지 못했다
                emptied.append(vn)
    return emptied, bound


def after_fill(auto, ctx: dict, part: dict, slides: List[dict], last: bool = False) -> None:
    """채운 뒤(figures) — 출처 없는 숫자 · 고객이 쓰지 않은 말을 비우고, 비어 버린 값 칸의 단위 · 그 줄을 비우고, 출처 줄을 쓴 숫자대로 다시 쓴다.

    두 번 돈다: 쓰기 · 파트 검토 뒤(사진 · 파트 검수가 이 값을 본다)와, 파트의 맨 마지막(``last`` — 파트 검수의 고침 · 최종 점검 뒤). 정한 칸은 닫아
    두므로(``_close``) 뒤 단계가 다시 채우지 못하고, 뒤 단계가 다른 칸에 넣은 출처 없는 값은 마지막에 한 번 더 걸린다. 마지막에는 칸에 넘치는 글도 줄인다(``_fit``).

    고객 칸(C)의 견본은 다른(더미) 고객의 사실이다. 고객 칸에 남는 것은 고객이 쓴 것뿐:
      숫자 칸     고객이 적은 숫자만 — 그 숫자는 고객이 쓴 단위 · 그 숫자 곁의 말과 함께(``_customer_rows``). 근거(R) · 계산(X) 칸의 숫자는 잠근 값만.
      글 칸       내용 낱말의 절반 이상이 요구서 · 요약에 있는 말(``supported``) · 글 속의 숫자도 고객이 적은 숫자 · 인용(현장의 말 · 대표 메시지)은 요구서의 문장 그대로.
      이름 · 단위  값이 비면 함께 비운다(숫자 줄 · 짝 — 명세의 rows · pairs). 고정 단위(% · 건)도 빈 숫자 옆에 혼자 남지 않는다."""
    try:
        said = ' '.join([auto.ctxm.requirement_text(ctx['inp'], 100000) or '', ctx.get('summary') or ''])
    except Exception:  # noqa: BLE001
        said = ' '.join([ctx.get('req_text') or '', ctx.get('summary') or ''])
    heard = _norm(' '.join([said, str(ctx.get('customer') or ''), str(ctx.get('title') or '')]))
    for s, sl in enumerate(slides):
        sp = spec(sl['f'])
        if not sp or sl.get('keep') or sl.get('fixed'):
            continue
        t = sl.get('t')
        if not isinstance(t, dict):
            continue
        cells = sp['cells']
        emptied: List[str] = []
        before = dict(t)
        locked = set((sl.get('lock') or {})) | set(sl.get('market') or ())
        ex = sl.get('ex_t') or {}
        val = lambda n: _s(_plain(auto, t.get(str(cells[n]['i']))), 400)   # noqa: E731
        rows, pairs = sp.get('rows') or [], sp.get('pairs') or []
        quoted = QUOTE_CELLS.get(sl['f']) or ()
        label_of = {r['label']: r['value'] for r in rows if r.get('label')}
        paired = {p['label'] for p in pairs}

        def empty(name: str) -> None:
            if name in cells and (val(name) or str(cells[name]['i']) not in t):
                t[str(cells[name]['i'])] = ''
                emptied.append(name)

        # 1) 칸마다 — 숫자 칸의 숫자, 고객 글 칸의 말
        for name, c in cells.items():
            k = str(c['i'])
            if k in locked:
                continue
            v = val(name)
            if not v:
                continue
            bad = False
            if c.get('num') and c['src'] in ('C', 'R', 'X') and re.search(r'\d', v):
                # 고객 숫자 칸은 고객이 적은 숫자만 · 근거(R) · 계산(X) 칸은 잠근 값만(여기 온 숫자는 검증되지 않은 숫자)
                bad = c['src'] != 'C' or not auto.stated_figure(ctx, v, unit=True)
            elif c.get('num') and c['src'] in ('C', 'R', 'X'):
                bad = c.get('fallback') != 'keyword'                              # 숫자 칸의 글 — 키워드로 대신하는 칸이 아니면 숫자이거나 빈 칸
            elif c['src'] == 'C' and not c.get('num') and name not in quoted:
                ref = _s(_plain(auto, ex.get(k)), 400)
                if re.search(r'\d', v) and not auto.stated_figure(ctx, v, unit=True):
                    bad = True                                                    # 글 속의 숫자도 고객이 적은 숫자만(「당사 거래 5건」)
                elif bool(ref) and _norm(v) == _norm(ref) and _norm(v) not in heard:
                    bad = True                                                    # 견본 고객의 사실을 그대로
                elif HEAD_ROLE.search(c['role']) or OPTION_ROLE.search(c['role']) or name in paired or (name in label_of and val(label_of[name])):
                    bad = False                                                   # 머리말 · 단위 · 고르는 말 · 값과 함께 보는 이름
                else:
                    bad = not supported(v, heard)                                 # 고객이 쓰지 않은 말
            if bad:
                empty(name)
        # 2) 고객 숫자 줄 — 고객이 쓴 단위 · 그 숫자 곁의 말과 함께
        gone, bound = _customer_rows(auto, ctx, sl, sp, t, locked)
        emptied.extend(gone)
        # 2-1) 근거 칸 — 근거 없이 쓴 칸에는 숫자가 없고, 근거를 보고 줄여 쓴 이름은 근거의 말이다(아니면 근거의 말을 칸에 맞게 줄여 넣는다)
        mi = sl.get('mi') or {}
        for name in mi.get('unverified') or []:
            if name in cells and str(cells[name]['i']) not in locked and re.search(r'\d', val(name)):
                empty(name)
        for name, basis in (mi.get('basis') or {}).items():
            k = str(cells[name]['i']) if name in cells else None
            if k and k not in locked and val(name) and not supported(val(name), _norm(basis)):
                t[k] = layout_capacity.trim(sl['f'], cells[name]['i'], basis)
                bound.append(name)
        # 3) 인용 — 요구서 · 고객 자료에 없는 인용은 쓰지 않는다(말한 사람 · 머리말도 함께). 인용이 없으면 말한 사람도 없다.
        if quoted:
            qn, sn = quoted
            q = cells.get(qn)
            if q and str(q['i']) not in locked:
                v = _norm(re.sub(r'[“”"‘’]', '', val(qn)))
                if not v or v not in heard:
                    empty(qn)
                    empty(sn)
        # 3-1) 코드가 셈하는 칸(쓴 줄의 수) · 서로 달라야 하는 이름
        counted = _computed(sl, sp, t, val)
        repeats = _repeats(auto, sl, sp, t, locked, val)
        for name in repeats:
            t[str(cells[name]['i'])] = ''
        # 4) 값이 서야 서는 이름(짝) · 값이 비면 단위와 그 줄
        for pr in pairs:
            if not val(pr['value']):
                empty(pr['label'])
        figure = lambda n: bool(re.search(r'\d', val(n)))   # noqa: E731
        for row in rows:
            name, c = row['value'], cells[row['value']]
            if row.get('unit') and not any(figure(r['value']) for r in rows if r.get('unit') == row['unit']):
                empty(row['unit'])                                               # (고정 단위도 — 빈 숫자 · 키워드 옆에 단위만 남지 않게)
            if c['src'] not in ('C', 'K', 'R', 'X') or val(name):
                continue
            lose = ROW.get(sl['f'])
            for n in ((lose(name) or []) if (lose and c.get('fallback') == 'drop') else []):
                empty(n)
        for name, c in cells.items():   # (숫자 줄에 없는 숫자 칸의 단위 — 이름으로 찾는다)
            if c.get('num') and c['src'] in ('C', 'K', 'R', 'X') and not val(name) and name not in {r['value'] for r in rows}:
                u = unit_of(name, cells)
                if u:
                    empty(u)
        if emptied or bound:
            done = sl.setdefault('mi', {}).setdefault('emptied', [])
            done.extend(n for n in emptied if n not in done)
            if bound:
                kept = sl['mi'].setdefault('bound', [])
                kept.extend(n for n in bound if n not in kept)
            _close(ctx, part, s, sl, {str(cells[n]['i']) for n in [*emptied, *bound] if n in cells}, t)
        if counted:
            _close(ctx, part, s, sl, {str(cells[n]['i']) for n in counted}, t)
        if repeats:   # 같은 말이 되풀이된 이름 — 처음에는 비워 두어 뒤 단계(최종 점검)가 다른 말로 쓰게 하고, 마지막에도 같으면 닫는다
            kept = sl.setdefault('mi', {}).setdefault('repeats', [])
            kept.extend(n for n in repeats if n not in kept)
            if last:
                _close(ctx, part, s, sl, {str(cells[n]['i']) for n in repeats}, t)
        short = _short(sp, val)
        if short and not last:
            sl.setdefault('mi', {})['short'] = short
            note = (f"{sp['name']} — 장을 세우는 칸 {short['need']}개 가운데 {short['have']}개만 채워졌어요(고객 자료에 없는 내용은 비웠습니다) — "
                    '이 장을 빼거나 값을 넣어 주세요.')
            if note not in (part.get('notes') or []):
                part.setdefault('notes', []).append(note)
        c = cells.get('src')
        if c:
            line = source_line(auto, ctx, sl, t)
            t[str(c['i'])] = line
            sl.setdefault('lock', {})[str(c['i'])] = line
        if last:
            _fit(auto, sl, sp, t)
            loose = [str(cells[n]['i']) for n in (sl.get('mi') or {}).get('unverified') or [] if n in cells and val(n)]
            flags = ([f"검증한 근거 없이 쓴 칸 — 확인 (칸 {', '.join(loose)})"] if loose else [])
            if short:
                flags.append(f"장을 세우는 칸이 비었음 — {short['need']}개 가운데 {short['have']}개(이 장을 빼거나 값을 넣어 주세요)")
            if repeats:
                flags.append(f"같은 말이 되풀이되어 비운 칸 — 확인 (칸 {', '.join(str(cells[n]['i']) for n in repeats)})")
            if flags and isinstance(sl.get('quality'), dict):
                q = sl['quality']
                q['issues'] = list(dict.fromkeys(list(q.get('issues') or []) + flags))
                q['status'] = 'review'
        if last and t != before and isinstance(sl.get('quality'), dict):
            try:   # (검수 뒤에 바뀐 글이 아니다 — 이 단계가 정한 값까지가 검수한 글)
                from .compose_grounding import fingerprint
                sl['quality']['textKey'] = fingerprint(t)
            except Exception:  # noqa: BLE001
                pass


def _short(sp: dict, val) -> Optional[dict]:
    """장을 세우는 칸(need) 가운데 쓴 뒤에 실제로 찬 칸이 모자라면 {need, have} — 쓰기 전에는 재료의 수만 셌다"""
    for need in sp.get('need') or []:
        have = sum(1 for n in need['cells'] if n in sp['cells'] and val(n))
        if have < need['min']:
            return {'need': need['min'], 'have': have, 'cells': list(need['cells'])}
    return None


def _repeats(auto, sl: dict, sp: dict, t: dict, locked: set, val) -> List[str]:
    """서로 달라야 하는 이름이 되풀이된 칸 — 같은 묶음(칸 이름에서 숫자만 다른 칸들: 단계 이름 다섯 · 원인 둘 · 시사점 셋)의 레이아웃 글이 서로 다르면
    쓴 글도 서로 달라야 한다(등급처럼 같은 말이 되풀이되는 묶음은 레이아웃 글도 되풀이된다). 구성기의 되풀이 검사는 8자부터라 4–8자 이름은 걸리지 않았다."""
    cells = sp['cells']
    try:
        baked = {x['i']: _s(x.get('text')) for x in auto.load()['layouts'][sl['f']]['texts']}
    except Exception:  # noqa: BLE001
        return []
    groups: Dict[str, List[str]] = {}
    for name, c in cells.items():
        if c['src'] in ('F', 'S') or c.get('num') or HEAD_ROLE.search(c['role']) or not re.search(r'\d', name):
            continue
        groups.setdefault(re.sub(r'\d', '#', name), []).append(name)
    out: List[str] = []
    for names in groups.values():
        samples = [x for x in (_norm(baked.get(cells[n]['i'])) for n in names) if x]
        if len(names) < 2 or len(samples) < 2 or len(set(samples)) < len(samples):
            continue
        seen: set = set()
        for n in sorted(names, key=lambda n: cells[n]['i']):
            v = _norm(val(n))
            if len(v) < 2:
                continue
            if v in seen and str(cells[n]['i']) not in locked:
                out.append(n)
            seen.add(v)
    return out


def _fit(auto, sl: dict, sp: dict, t: dict) -> None:
    """파트의 맨 마지막 — 칸에 들어가지 않는 글(실측 용량: app/api/layout_capacity.py)은 낱말 경계에서 줄인다. 쓰는 단계는 그 칸의 한도를 받고,
    길이 맞춤 · 최종 점검이 넘는 글을 다시 쓰지만, 그래도 남은 글이 화면에서 말줄임으로 조용히 잘리거나 PPT 에서 옆 칸을 덮지 않게 한다. 줄인 칸은
    장의 기록(``mi.trimmed``)과 확인할 점(quality.issues)에 남긴다. 숫자 칸은 줄이지 않는다(잘린 숫자는 다른 숫자다) — 확인할 점으로만 남긴다."""
    f = sl['f']
    names = {str(c['i']): n for n, c in sp['cells'].items()}
    cut, wide = [], []
    for k in layout_capacity.over(f, t):
        c = sp['cells'].get(names.get(k) or '')
        if c is None or c['src'] in ('F', 'S'):
            continue
        if c.get('num'):
            wide.append(k)
            continue
        new = layout_capacity.trim(f, k, t.get(k), t)
        if new != _s(_plain(auto, t.get(k)), 2000):
            t[k] = new
            if k in (sl.get('lock') or {}):
                sl['lock'][k] = new
            cut.append(k)
    if cut:
        done = sl.setdefault('mi', {}).setdefault('trimmed', [])
        done.extend(names[k] for k in cut if names[k] not in done)
    q = sl.get('quality')
    if isinstance(q, dict) and (cut or wide):
        notes = ([f"칸에 넘치는 글을 줄였음 — 확인 (칸 {', '.join(cut)})"] if cut else []) + ([f"숫자가 칸보다 김 — 확인 (칸 {', '.join(wide)})"] if wide else [])
        q['issues'] = list(dict.fromkeys(list(q.get('issues') or []) + notes))
        q['status'] = 'review'


PEOPLE = Path(__file__).resolve().parents[2] / 'data' / 'mi_people.json'   # 인물 누끼 표(build/toc/mi_people.mjs) — 전신 · 상반신은 파일도 칸도 따로
_PERSON_SRC = re.compile(r'^/assets/mi/people/(?:(full|upper)/|cut-|person-)([a-z0-9_]+)\.webp$')


@lru_cache(maxsize=2)
def _people(stamp: float) -> Dict[str, dict]:
    try:
        return {p['id']: p for p in json.loads(PEOPLE.read_text(encoding='utf-8')).get('people') or []}
    except (OSError, ValueError):
        return {}


def person_src(src: Any, body: str) -> str:
    """인물 칸의 그림 주소를 칸 종류(full 전신 · upper 상반신)에 맞는 같은 사람의 파일로 — 다른 종류의 파일 · 예전 주소(전신 · 상반신이 한 폴더이던 때)가 오면 바로잡는다.
    인물 자산이 아니거나 그 사람의 그 종류 파일이 없으면 그대로."""
    s = str((src.get('src') if isinstance(src, dict) else src) or '')
    m = _PERSON_SRC.match(s)
    try:
        row = _people(PEOPLE.stat().st_mtime).get(m.group(2)) if m else None
    except OSError:
        row = None
    return (row.get(body) or row.get('full') or {}).get('src') or s if row else s


# 글이 말하는 사람 → 어울리는 인물(앞 줄부터 본다 · 줄 안에서는 앞 인물부터) — 인물 목록(app/data/mi_people.json)의 id
PERSON_HINTS = [(re.compile(rx), ids) for rx, ids in (
    (r'가족|아이|부모|키즈', ('ht_family', 'cu_family', 'rs_family')),
    (r'커플|연인|신혼|데이트', ('ht_couple', 'ma_night', 'rs_family')),
    (r'출장|비즈니스', ('ht_traveler', 'work')),
    (r'직장인|회사원|오피스', ('ma_lunch', 'work', 'of_worker')),
    (r'관광|여행|외국인', ('tour', 'ht_traveler', 'ht_couple')),
    (r'통근|유동', ('ma_commuter',)),
    (r'팬|관객|관람', ('cu_fan', 'cu_family')),
    (r'주민|입주|주부|시니어|어르신', ('home', 'rs_family')),
    (r'쇼핑|소비자', ('rt_shopper', 'puzzled')),
    (r'환자|보호자', ('md_visitors',)),
    (r'투숙|숙박', ('ht_guest', 'ht_traveler', 'ht_couple')),
    (r'점주|가맹|사장님|자영업|오너', ('owner',)),
    (r'대표|임원|총지배인|원장|이사|본부장|경영|CEO|의사\s?결정|발주', ('hq', 'supervisor', 'work')),
    (r'본사|마케팅|기획|영업|구매|재무|총무|전략', ('hq', 'fn_banker', 'of_worker', 'work')),
    (r'IT|전산|정보|시스템|보안|디지털', ('of_worker', 'pb_tech')),
    (r'시설|설비|유지\s?보수|엔지니어|기술|안전', ('mf_worker', 'pb_tech', 'mf_lead')),
    (r'시공|설치|공사|건설|소장', ('mf_lead', 'pb_tech')),
    (r'간호|의료|의사|병동', ('md_nurse',)),
    (r'교수|교사|강사|교직|학교', ('ed_prof',)),
    (r'운영|매니저|관리자|지배인|점장|팀장|책임|총괄', ('supervisor', 'cu_usher', 'owner')),
    (r'매장|직원|크루|스태프|프런트|안내|창구', ('poster', 'barista', 'cu_usher', 'fn_banker')),
    (r'배송|물류|택배', ('courier', 'rs_movers')),
    (r'고객|손님|이용자|방문객', ('puzzled', 'rt_shopper', 'tour')),
)]


def _person_id(src: Any) -> str:
    m = _PERSON_SRC.match(str((src.get('src') if isinstance(src, dict) else src) or ''))
    return m.group(2) if m else ''


def _people_now() -> Dict[str, dict]:
    try:
        return _people(PEOPLE.stat().st_mtime)
    except OSError:
        return {}


def pick_person(label: str, body: str, taken: set) -> str:
    """글이 말하는 사람에 어울리는 인물(그 칸 종류의 파일이 있고 이 장에서 아직 쓰지 않은 사람) — 못 찾으면 빈 문자열(견본 그대로)"""
    people, label = _people_now(), _s(label, 60)
    if not label:
        return ''
    free = lambda pid: pid in people and people[pid].get(body) and pid not in taken   # noqa: E731
    for rx, ids in PERSON_HINTS:
        if rx.search(label):
            got = next((pid for pid in ids if free(pid)), None)
            if got:
                return got
    score, pid = max(((sum(1 for w in p.get('words') or [] if w in label), pid) for pid, p in people.items() if free(pid)), default=(0, ''))
    return pid if score else ''


def people_for(sl: dict, sp: dict, samples: Dict[str, str]) -> Dict[str, str]:
    """이 장의 인물 칸마다 그 칸의 사람 {칸 번호: 인물 id} — 곁의 글(명세 of)이 말하는 사람, 없으면 견본의 사람. 한 장에 같은 사람은 한 번."""
    t = sl.get('t') or {}
    text = lambda n: re.sub(r'<[^>]+>', ' ', str((t.get(str(sp['cells'][n]['i'])) or {}).get('html', '') if isinstance(t.get(str(sp['cells'][n]['i'])), dict)   # noqa: E731
                                                 else t.get(str(sp['cells'][n]['i'])) or '')).strip()
    slots = [(str(im['i']), im) for im in (sp.get('imgs') or {}).values() if im.get('body')]
    out = {k: samples.get(k, '') for k, im in slots if not im.get('of')}
    taken = {v for v in out.values() if v}
    for k, im in slots:
        if not im.get('of'):
            continue
        got = pick_person(text(im['of']), im['body'], taken) or (samples.get(k, '') if samples.get(k, '') not in taken else '')
        if not got:   # 견본의 사람을 앞 칸이 가져갔다 — 아직 쓰지 않은, 그 종류의 파일이 있는 사람
            got = next((pid for pid, p in _people_now().items() if p.get(im['body']) and pid not in taken), samples.get(k, ''))
        out[k] = got
        taken.add(got)
    return out


def pick_product(auto, text: str, products: Sequence[str]) -> Optional[str]:
    """글이 말하는 종류의 고른 제품 — 제품의 이름 · 분류 · 키워드가 글에 가장 많이 나오는 것(하나도 없으면 None: 고른 차례대로)"""
    text = _s(text, 300)
    lib = auto.load().get('products_all') or {}
    best, score = None, 0
    for q in products:
        p = lib.get(q) or {}
        kw = p.get('kw') if isinstance(p.get('kw'), list) else re.findall(r'[가-힣A-Za-z0-9]+', str(p.get('kw') or ''))
        words = {w for w in [*_words(' '.join(str(p.get(k) or '') for k in ('name', 'cat', 'sc', 'fam'))), *kw] if len(str(w)) >= 2}
        n = sum(1 for w in words if str(w) in text)
        if n > score:
            best, score = q, n
    return best


def picture_slots(sl: dict, result: List[dict], ctx: Optional[dict] = None, auto=None) -> List[dict]:
    """그림 칸 — 인물 칸(전신 · 상반신)은 사진으로 바꾸지 않고 인물 자산으로만: 곁의 글이 말하는 사람(이해관계자 · 이용자 유형)에 맞는 인물, 그런 글이 없으면
    견본의 사람(칸 종류에 맞는 파일로). 제품 컷(PI)은 곁의 글이 말하는 종류의 고른 제품. 사례 사진(KI)은 그 칸의 사례(rp0 → 첫 사례)."""
    sp = spec(sl['f'])
    if not sp:
        return result
    by_i = {str(im['i']): (n, im) for n, im in (sp.get('imgs') or {}).items()}
    cases = sl.get('mi_cases') or []
    samples = {str(slot.get('key')): _person_id((sl.get('ex_img') or {}).get(str(slot.get('key'))) or slot.get('orig') or slot.get('osrc') or _baked(auto, sl['f'], slot.get('key')))
               for slot in result if (by_i.get(str(slot.get('key')), (None, {}))[1] or {}).get('body')}
    who = people_for(sl, sp, samples)
    people = _people_now()
    for slot in result:
        n, im = by_i.get(str(slot.get('key')), (None, None))
        if not im:
            continue
        key = str(slot.get('key'))
        if im.get('body'):   # 인물 칸 — 사진으로 바꾸지 않는다. 주소는 칸 종류(전신 · 상반신)의 인물 파일
            slot['kind'] = 'keep'
            chosen = who.get(key) or ''
            if chosen and chosen != samples.get(key) and (people.get(chosen) or {}).get(im['body']):
                pic = {'src': people[chosen][im['body']]['src'], 'fit': 'contain', 'keep': True}
                sl.setdefault('ex_img', {})[key] = pic
                sl.setdefault('img', {})[key] = dict(pic)   # (레이아웃에 구운 그림이던 칸에도 — 그림 단계는 견본의 그림에서 시작한다)
                slot['orig'], slot['osrc'] = pic, pic['src']
                sl.setdefault('mi', {}).setdefault('people', {})[n] = chosen
                continue
            for box in (sl.get('ex_img') or {}, sl.get('img') or {}):
                cur = box.get(key)
                want = person_src(cur, im['body']) if cur else ''
                if want and want != (cur.get('src') if isinstance(cur, dict) else cur):
                    box[key] = {**cur, 'src': want} if isinstance(cur, dict) else want
            if slot.get('orig'):
                slot['orig'] = (sl.get('ex_img') or {}).get(key, slot['orig'])
                slot['osrc'] = person_src(slot['orig'], im['body'])
        elif im['src'] == 'KI':
            m = re.search(r'(\d)$', n)
            k = int(m.group(1)) if m else 0
            if k < len(cases):
                slot['kind'], slot['bind'] = 'case', {'case': cases[k]}
            else:
                slot['kind'] = 'keep'
        elif im['src'] == 'PI' and im.get('of') and auto is not None and ctx is not None:
            cell_ = sp['cells'].get(im['of'])
            said = (sl.get('t') or {}).get(str(cell_['i'])) if cell_ else ''
            said = re.sub(r'<[^>]+>', ' ', str(said.get('html', '') if isinstance(said, dict) else said or ''))
            products = list(dict.fromkeys([*((sl.get('bind') or {}).get('products') or []), *(ctx.get('products') or [])]))
            q = pick_product(auto, said, products)
            if q:   # 글이 말하는 종류의 제품 — 없으면 앞 단계가 정한 대로(고른 차례)
                slot['kind'], slot['bind'] = 'product', {'product': q, 'by': 'plan'}
                sl.setdefault('img_bind', {})[key] = {'product': q}
    return result


def _baked(auto, f: str, key: Any) -> str:
    """레이아웃에 구운 그림(견본이 바꾸지 않은 칸)"""
    try:
        return next((im.get('sample') or '' for im in auto.load()['layouts'][f].get('images') or [] if str(im['i']) == str(key)), '')
    except Exception:  # noqa: BLE001
        return ''


# ================================================================================================ 설치
def clean_alts(raw: Any) -> Dict[str, dict]:
    """요청의 ``mi.alts`` — 대체 장의 이 업종 견본 {f: {'f', 't', 'img'}} (MI 장만 · 형식이 틀린 것은 버린다)"""
    out: Dict[str, dict] = {}
    alts = raw.get('alts') if isinstance(raw, dict) else None
    if not isinstance(alts, dict):
        return out
    for f, x in list(alts.items())[:6]:
        if not spec(f) or not isinstance(x, dict):
            continue
        t = {str(k): (str(v)[:1200] if not isinstance(v, dict) else {'html': str(v.get('html') or '')[:2000]})
             for k, v in (x.get('t') or {}).items() if v is not None and str(k).isdigit()} if isinstance(x.get('t'), dict) and len(x['t']) <= 120 else {}
        img = {}
        for k, v in (x.get('img') or {}).items() if isinstance(x.get('img'), dict) and len(x['img']) <= 40 else []:
            if isinstance(v, str) and v:
                img[str(k)] = {'src': v[:600], 'keep': True}
            elif isinstance(v, dict) and (v.get('src') or v.get('hidden')):
                img[str(k)] = {kk: vv for kk, vv in v.items() if isinstance(vv, (str, int, float, bool)) and len(str(vv)) <= 600}
        out[f] = {'f': f, 't': t, 'img': img}
    return out


def install(auto) -> None:
    """구성기에 MI 흐름을 붙인다 — 다른 훅들(흐름 · orchestrator · 표식) 다음에, 맨 바깥으로."""
    with _LOCK:
        if getattr(auto, '_mi_flow', False):
            return
        auto._mi_flow = True
        # 고객 숫자 칸(C · 숫자 · keyword 대체가 아닌 칸): 구성기의 숫자 검사 — 고객이 적은 숫자만, 아니면 비움
        for f, sp in (mi_layouts.load().get('layouts') or {}).items():
            names = [n for n, c in sp['cells'].items() if c['src'] == 'C' and c.get('num') and c.get('fallback') != 'keyword']
            if names:
                auto.CUSTOMER_FIGURES[f] = re.compile('|'.join(re.escape(n) for n in names))
        build, compose, number, fill_text = auto.build_context, auto.compose_part, auto.number_deck, auto.fill_part_text
        mkt_start = auto.mkt.start

        def build_context(pr, body):
            ctx = build(pr, body)
            ctx['mi_alts'] = clean_alts(body.get('mi'))
            return ctx

        def start(ctx, hook, log):
            job = mkt_start(ctx, hook, log)
            ctx['_mi_log'] = log
            try:
                ctx['_mi_job'] = research_start(auto, ctx, hook, log)
            except Exception as exc:  # noqa: BLE001 — research is optional; the sheets fall back to their shapes
                if type(exc).__name__ in ('JobCancelled', 'Cancelled'):
                    raise
                ctx['_mi_job'] = None
            return job

        def compose_part(ctx, part, pp, reg, reserved=()):
            out = compose(ctx, part, pp, reg, reserved)
            return prepare(auto, ctx, part, pp, out)

        def number_deck(ctx, plan, slides_by):
            number(ctx, plan, slides_by)
            after_number(auto, ctx, slides_by)

        def fill_part_text(ctx, plan, part, pp, slides, llm):
            fill_text(ctx, plan, part, pp, slides, llm)
            after_fill(auto, ctx, part, slides)

        layout_out = auto._layout_out

        def out_layout(sl):
            out = layout_out(sl)
            if sl.get('mi'):   # 장마다 MI 흐름의 판단(칸마다 출처 · 고른 사례 · 비운 칸) — 흐름 기록 · 시험이 읽는다
                out.setdefault('agent', {})['mi'] = sl['mi']
            return out

        linked = getattr(auto, 'enforce_linked', None)

        def enforce_linked(ctx, part, slides):
            # 파트의 마지막 단계(가드 · 파트 검수의 고침 · 최종 점검) 뒤에 숫자 출처 확인을 한 번 더 — 출처 확인이 마지막에 쓰는 단계다
            result = linked(ctx, part, slides)
            after_fill(auto, ctx, part, slides, last=True)
            return result

        auto.build_context, auto.compose_part, auto.number_deck, auto.fill_part_text = build_context, compose_part, number_deck, fill_part_text
        if linked is not None:
            auto.enforce_linked = enforce_linked
        auto._layout_out = out_layout
        auto.mkt.start = start
        _install_pictures(auto)


def _install_pictures(auto) -> None:
    from composer import pictures  # noqa: WPS433 — on sys.path once adapters/compose imported the composer
    if getattr(pictures, '_mi_flow', False):
        return
    pictures._mi_flow = True
    type_slots = pictures.type_slots

    def slots(slide, part, ctx):
        return picture_slots(slide, type_slots(slide, part, ctx), ctx, auto)
    pictures.type_slots = slots
