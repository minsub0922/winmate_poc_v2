"""시장 분석 (MI) 표준 장 — 운영 엔진 전체(``compose._auto(grounded=True)``: 근거 · 흐름 · 파트 orchestrator · 표식 · MI 흐름)를 MI 장으로 통과시킨다.

``test_mi_flow.py`` 는 MI 단계만 붙인 시험용 엔진으로 MI 흐름의 판단을 본다. 여기서는 실서버가 쓰는 구성 그대로 — 덱 계획 → 파트 계획 → 쓰기 →
길이 맞춤 → 파트 검토 → 숫자 출처 확인 → 사진 → 파트 검수(고침) → 최종 점검 — 를 가짜 모델로 끝까지 돌려, 장에 실제로 남는 값을 본다
(2026-12-14 검토: 출처 확인이 마지막 단계가 아니어서 뒤의 검수 · 최종 점검이 비운 칸을 다시 채울 수 있었다 — 그 시험이 없었다).

가짜 모델(``Script``)은 단계마다 답을 정한다: ``write(f, 칸 이름, 칸 줄)`` · ``verify(f, 칸들)`` · ``final(프롬프트)``. 정하지 않은 칸은 숫자 없는 짧은 말.
"""
import copy
import json
import re
import sys
import types
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import test_mi_flow as T  # noqa: E402

base, MI_SPEC = T.base, T.MI_SPEC
DIGITS = '영일이삼사오육칠팔구'


def setUpModule():
    base.setUpModule()


def tearDownModule():
    base.tearDownModule()


def word(i: int) -> str:
    """정하지 않은 칸의 값 — 칸마다 다르고 숫자가 없는 짧은 말"""
    return '문구' + ''.join(DIGITS[int(d)] for d in str(i))


def line_json(prompt: str, marker: str):
    for line in (prompt or '').splitlines():
        if line.startswith(marker):
            try:
                return json.loads(line[len(marker):])
            except ValueError:   # 「없음」
                return None
    return None


class Script:
    """운영 엔진의 단계마다 답하는 가짜 모델"""

    def __init__(self, ids, write=None, verify=None, final=None, shorten=None):
        self.ids, self.write, self.verify, self.final, self.shorten = ids, write, verify, final, shorten
        self.log = []

    @staticmethod
    def sheet_of(prompt):
        m = re.search(r'^이 장: (.+?)(?: — | · |$)', prompt or '', re.M)
        name = m.group(1).strip() if m else ''
        for f, sp in MI_SPEC.items():
            if name and (sp['name'] == name or sp['name'].startswith(name.rstrip('…')) or name.startswith(sp['name'])):
                return f
        return None

    def __call__(self, stage, user, schema):
        self.log.append((stage, user))
        props = (schema or {}).get('properties', {})
        if stage == 'auto_plan':
            rids, pids, facts = self.ids['rids'], self.ids['pids'], self.ids['facts']
            return {'thesis': '고객의 과제를 시장 근거로 짚는 제안', 'storyline': '시장 → 고객 → 제안',
                    'requirements': [{'id': r, 'kind': 'need', 'owner': 'x_mi', 'deliverable': '요구에 답하는 내용', 'label': '요구', 'answer': '대응', 'measure': '확인',
                                      'evidence': []} for r in rids],
                    'conflicts': [], 'parts': [{'id': p, 'message': '파트 메시지', 'products': [], 'solutions': [], 'cases': [], 'extra_layouts': []} for p in pids],
                    'scope': [{'ref': k, 'status': 'proposed', 'reason': '제안', 'owner': 'x_mi'} for k in facts], 'open_items': []}
        if stage == 'auto_part_plan':
            if 'directive' in props:
                return {'directive': '이 장의 축', 'points': [], 'items': []}
            if 'columns' in props:
                return {'columns': []}
            return {'message': '시장과 고객을 함께 읽습니다'}
        if stage in ('auto_part_fill', 'auto_part_fill_missing'):
            f = self.sheet_of(user)
            by_i = {c['i']: n for n, c in (MI_SPEC.get(f) or {'cells': {}})['cells'].items()}
            out = []
            for c in line_json(user, '쓸 칸: ') or []:
                v = self.write(f, by_i.get(c['i']), c) if self.write else None
                out.append({'i': c['i'], 'v': word(c['i']) if v is None else v})
            return {'t': out}
        if stage == 'auto_part_shorten':
            rows = line_json(user, '줄일 문구: ') or []
            if self.shorten:
                return {'items': [{'k': r['k'], 'v': self.shorten(r)} for r in rows]}
            return {'items': [{'k': r['k'], 'v': r['v'][:max(1, r['max'])]} for r in rows]}
        if stage == 'auto_part_verify':
            got = self.verify(self.sheet_of(user), line_json(user, '칸(지금 값): ') or []) if self.verify else None
            return got if got is not None else {'coverage': [], 'issues': [], 'fixes': []}
        if stage == 'auto_final_check':
            got = self.final(user) if self.final else None
            return got if got is not None else {'thought': '맞음', 'calls': [], 'fixes': [], 'clear': [], 'images': [], 'done': True}
        if stage in ('auto_sheet_redo', 'auto_final_fix', 'auto_flow_agent'):
            return {'items': []}
        if stage == 'auto_part_review':
            return {'redo': False, 'why': '', 'instruction': '', 'cells': []}
        return None   # 사진: 저장소의 가짜 모델

    def prompts(self, stage, f=None):
        return [p for st, p in self.log if st == stage and (f is None or self.sheet_of(p) == f)]


def run(fs, write=None, verify=None, final=None, shorten=None, pack=None, used=(), **kw):
    """MI 장 ``fs`` 로 된 파트 하나를 운영 엔진으로 구성한다 → (결과, MI 파트, 가짜 모델) — used: 이 제안서의 다른 파트에 이미 놓인 그림"""
    pr, body = T.mi_request(fs, **kw)
    body['used_pictures'] = [*(body.get('used_pictures') or []), *used]
    from app.api.poc import market_research as mr
    saved = (mr.available, mr.collect, mr.trend_sheets)
    if pack is not None:
        mr.available = lambda provider=None: (True, '')
        mr.collect = lambda spec, provider, **k: copy.deepcopy(pack)
        mr.trend_sheets = lambda spec, want, provider, **k: {'ok': False, 'sheets': []}
    try:
        with base.patched_library(T.with_mi):
            engine = base.compose._auto(grounded=True)
            ctx = engine.build_context(copy.deepcopy(pr), base.compose._auto_body(copy.deepcopy(body)))
            script = Script({'rids': [r['id'] for r in ctx['source_rows']], 'pids': [p['id'] for p in ctx['parts']], 'facts': list(ctx['evidence'])},
                            write, verify, final, shorten)
            out = base.compose.run_auto(base.Job(), pr, base.compose._auto_body(body), types.SimpleNamespace(provider=base.Scripted(script)))   # 운영 엔진
    finally:
        mr.available, mr.collect, mr.trend_sheets = saved
    part = next((p for p in out['app_parts'] if p['id'] == 'x_mi'), None)
    return out, part, script


def sheet(part, f):
    return T.sheet(part, f)


def cell(x, f, name):
    return T.cell(x, f, name)


def cells(x, f, names):
    return {n: cell(x, f, n) for n in names}


def issues(x):
    return list((x.get('quality') or {}).get('issues') or [])


def final_findings(script, f):
    """최종 점검의 모델이 받은 「관찰(코드)」 — [{kind, cells, why}]"""
    out = []
    for p in script.prompts('auto_final_check'):
        got = line_json(p, '관찰(코드): ')
        if isinstance(got, list):
            out += got
    return out


class SourceGateIsLastTest(unittest.TestCase):
    """출처 없는 숫자 · 인용 · 견본 사실을 비우는 단계 뒤에 도는 것(파트 검수의 고침 · 최종 점검)이 그 칸을 다시 채우지 못한다."""

    INVENTED = {'a0v': '35', 'a0u': '분', 'a0c': '점심 피크 평균 대기', 'a1v': '4.2', 'a1u': '점', 'a1c': '매장 만족도',
                'qt': '“점심엔 줄이 문 밖까지 섭니다”', 'qs': '강남점 점장 인터뷰'}

    def test_cells_emptied_for_want_of_a_source_stay_empty_through_the_final_check(self):
        f = 'L_TOC_MI31'
        i = {n: str(T.T(f)[n]) for n in self.INVENTED}
        back = {i['a0v']: '35', i['a0u']: '분', i['a1v']: '4.2', i['a1u']: '점', i['qt']: '“점심엔 줄이 문 밖까지 섭니다”', i['qs']: '강남점 점장'}
        handed = []

        def final(prompt):   # 최종 점검의 모델: 빈 칸을 보이는 대로 채운다(지어낸 값)
            found = line_json(prompt, '관찰(코드): ')
            handed.extend(found if isinstance(found, list) else [])
            return {'thought': '빈 칸을 채움', 'calls': [], 'fixes': [{'i': int(k), 'v': v} for k, v in back.items()], 'clear': [], 'images': [], 'done': True}
        out, part, script = run([f], write=lambda f_, n, c: self.INVENTED.get(n), final=final, vid='ht_large')
        x = sheet(part, f)
        self.assertIsNotNone(x)
        # 요구서에 숫자도 인용도 없다 — 지어낸 숫자 · 단위 · 현장의 말 · 말한 사람은 마지막까지 장에 없다
        self.assertEqual(cells(x, f, ['a0v', 'a0u', 'a1v', 'a1u', 'qt', 'qs']), {n: '' for n in ('a0v', 'a0u', 'a1v', 'a1u', 'qt', 'qs')})
        # 비어도 되는 칸(단위 · 현장의 말 · 말한 사람)은 최종 점검에 결함으로 넘어가지 않는다 — 「비었음」으로 모델에게 채우라고 하지 않는다
        # (운영 숫자 칸은 숫자가 없으면 키워드를 쓰는 칸이라 빈 채로는 넘어간다 — 다만 지어낸 숫자는 받지 않는다)
        blank = {i[n] for n in ('a0u', 'a1u', 'qt', 'qs')}
        self.assertFalse([h for h in handed if '비었음' in h.get('why', '') and set(h.get('cells') or []) & blank], handed)
        self.assertFalse([t for t in issues(x) if '비었음' in t and any(f'칸 {k}' in t for k in blank)], issues(x))
        self.assertEqual(cell(x, f, 'src'), '출처: 고객 요구서 · 당사 정리')

    def test_a_part_check_fix_cannot_put_an_unstated_number_on_the_sheet(self):
        f = 'L_TOC_MI31'
        t = T.T(f)

        def verify(f_, cells_):
            if f_ != f:
                return None
            ids = {c['i'] for c in cells_}
            fixes = [x for x in ({'i': t['it0'], 'v': '대기 시간 47% 단축이 먼저'}, {'i': t['a0c'], 'v': '피크 대기 35분'}, {'i': t['sp2'], 'v': '대기 35분'}) if x['i'] in ids]
            return {'coverage': [], 'issues': [{'slots': [x['i'] for x in fixes], 'kind': 'claim', 'reason': '근거 보강'}] if fixes else [], 'fixes': fixes}
        out, part, script = run([f], write=lambda f_, n, c: '' if n in ('a0v', 'a0u', 'a1v', 'a1u', 'qt', 'qs') else None, verify=verify, vid='ht_large')
        x = sheet(part, f)
        got = cells(x, f, ['it0', 'a0c', 'sp2'])
        for n, v in got.items():
            self.assertNotRegex(v, r'47|35', f'{n}: 아무도 말하지 않은 숫자가 검수의 고침으로 들어왔다 — {v!r}')

    def test_a_customer_cell_the_writer_left_empty_as_told_is_not_handed_on_as_a_defect(self):
        f = 'L_TOC_MI31'
        empty = ('a0v', 'a0u', 'a0c', 'a1v', 'a1u', 'a1c', 'qt', 'qs', 'sp2', 'sp3')   # 고객 칸: 요구서에 없으면 빈 문자열(칸 메모가 그렇게 시킨다)
        out, part, script = run([f], write=lambda f_, n, c: '' if n in empty else None, vid='ht_large')
        x = sheet(part, f)
        ids = {str(T.T(f)[n]) for n in empty if n not in ('a0v', 'a1v')}   # (운영 숫자 칸은 숫자가 없으면 키워드를 쓰는 칸 — 빈 채로는 넘어간다)
        handed = final_findings(script, f)
        self.assertFalse([h for h in handed if set(h.get('cells') or []) & ids], handed)
        self.assertFalse([t for t in issues(x) if '최종 점검' in t and any(f'칸 {k})' in t or f'칸 {k},' in t for k in ids)], issues(x))


class CustomerFactTest(unittest.TestCase):
    """고객 칸 — 고객이 쓴 숫자는 고객이 쓴 단위 · 그 숫자 곁의 말과 함께 서고, 고객 글 칸에는 고객이 쓴 말만 선다. 숫자 문자열이 요구서 어딘가에
    있다는 것만 보던 때는 「320개 매장」이 「연 매출 320 억 원」으로, 「영업 15년」이 「영업이익률 15 %」로 섰다(2026-12-14 검토)."""

    F = 'L_TOC_MI12'   # 요구서: 전국 320개 매장 · 직원 1,200명 · 가맹점 250곳 · 영업 15년

    def test_a_stated_number_stands_with_the_customers_own_unit_and_words(self):
        f = 'L_TOC_MI31'   # 운영 숫자 둘 — 모델이 쓰는 줄(값 · 단위 · 그 숫자가 뜻하는 것)
        W = {'a0v': '320', 'a0u': '억 원', 'a0c': '연 매출 규모', 'a1v': '250', 'a1u': '곳', 'a1c': '가맹점 수'}
        out, part, script = run([f], write=lambda f_, n, c: W.get(n), free=T.FIGURES)
        x = sheet(part, f)
        rows = [tuple(cell(x, f, f'a{k}{c}') for c in 'vuc') for k in range(2)]
        self.assertEqual(rows, [('320', '개', '매장'), ('250', '곳', '가맹점 수')])   # 320 은 「320개 매장」의 숫자다 — 「연 매출 320 억 원」이 아니다
        self.assertEqual(cell(x, f, 'src'), '출처: 고객 요구서')

    def test_a_number_under_a_fixed_unit_must_be_stated_in_that_unit(self):
        W = {'pv0': '320', 'pn0': '매장', 'pv1': '15', 'pn1': '영업'}   # 고정 단위 「%」 줄 — 320 은 「개」, 15 는 「년」으로 적힌 숫자다
        out, part, script = run([self.F, 'L_TOC_MI31'], write=lambda f, n, c: W.get(n) if f == self.F else None, free=T.FIGURES)
        x = sheet(part, self.F)
        self.assertEqual(cells(x, self.F, ['pv0', 'pu0', 'pv1', 'pu1']), {'pv0': '', 'pu0': '', 'pv1': '', 'pu1': ''})

    def test_customer_text_cells_hold_only_what_the_customer_said(self):
        W = {'sc0': '해외 진출', 'sc1': '무인 매장 확대', 'sc2': '가격 표기 통일', 'tl': '당사 거래 5건', 'pn0': '음료', 'pn1': '베이커리'}
        out, part, script = run([self.F, 'L_TOC_MI31'], write=lambda f, n, c: W.get(n) if f == self.F else None, free=T.FIGURES)
        x = sheet(part, self.F)
        self.assertEqual(cells(x, self.F, ['sc0', 'sc1', 'sc2', 'tl', 'pn0', 'pn1']),
                         {'sc0': '', 'sc1': '', 'sc2': '가격 표기 통일', 'tl': '', 'pn0': '', 'pn1': ''})


class ResearchSheetTest(unittest.TestCase):
    """근거 장 — 검증한 값 곁의 이름도 근거의 말이고, 근거 없이 쓴 칸은 그렇다고 표시된다."""

    AGES = T._share('카페 방문객 연령대 구성', [('20대', 41), ('30대', 33), ('40대 이상', 26)], '카페 방문객은 20대 41%, 30대 33%, 40대 이상 26%로 구성됐다')
    PAY = T._fact(2, '카페 방문 고객 1회 평균 결제액', '8,700', '원', '카페 방문 고객의 1회 평균 결제액은 8,700원이었다')
    WISH = T._fact(3, '카페 이용 고객의 모바일 주문 선호 응답 비율', '64', '%', '카페 이용 고객의 모바일 주문 선호 응답 비율은 64%였다')
    TWO = (T._fact(1, '외식업 키오스크 주문 비중', '38', '%', '외식업 키오스크 주문 비중은 38%였다'),
           T._fact(2, '외식업 디지털 메뉴보드 도입률', '21', '%', '외식업 디지털 메뉴보드 도입률은 21%였다'))

    def test_the_names_beside_verified_shares_are_the_evidence_names_whatever_the_writer_answers(self):
        f = 'L_TOC_MI61'
        out, part, script = run([f, 'L_TOC_MI31'], pack=T._pack(facts=[self.PAY], shares=[self.AGES]),
                                write=lambda f_, n, c: {'gn0': '직장인', 'gn1': '학생', 'gn2': '가족'}.get(n))
        x = sheet(part, f)
        self.assertIsNotNone(x, part['notes'])
        self.assertEqual(cells(x, f, ['gn0', 'gs0', 'gn1', 'gs1', 'gs2']), {'gn0': '20대', 'gs0': '41%', 'gn1': '30대', 'gs1': '33%', 'gs2': '26%'})
        asked = {c['i'] for p in script.prompts('auto_part_fill', f) for c in line_json(p, '쓸 칸: ') or []}
        self.assertFalse(asked & {T.T(f)[n] for n in ('gn0', 'gn1', 'gn2')}, '비중의 이름은 모델에게 가지 않는다')

    def test_a_name_the_model_shortens_for_a_verified_figure_comes_from_the_evidence(self):
        f = 'L_TOC_MI61'   # 기대 이름 칸은 좁다 — 근거 지표 이름이 길면 모델이 줄여 쓴다
        from app.api import layout_capacity as cap
        self.assertFalse(cap.fits(f, T.T(f)['en0'], self.WISH['metric']))
        for answer, ok in (('모바일 주문 선호', True), ('재방문 의향', False)):
            out, part, script = run([f, 'L_TOC_MI31'], pack=T._pack(facts=[self.PAY, self.WISH]), write=lambda f_, n, c: answer if n == 'en0' else None)
            x = sheet(part, f)
            self.assertIsNotNone(x, part['notes'])
            got = cell(x, f, 'en0')
            self.assertEqual((cell(x, f, 'ev0'), cell(x, f, 'eu0')), ('64', '%'))
            if ok:
                self.assertEqual(got, answer)
            else:   # 근거의 말이 아닌 이름은 근거의 지표 이름(칸에 맞게 줄인 것)으로 바꾼다
                self.assertTrue(got and got != answer and self.WISH['metric'].startswith(got), got)
                self.assertTrue(cap.fits(f, T.T(f)['en0'], got))

    def test_a_card_written_without_evidence_is_marked_and_carries_no_number(self):
        f = 'L_TOC_MI11'   # 검증한 수치 둘 · 검증한 흐름 없음 → 셋째 카드는 근거 없이 쓴다
        W = {'kw2': '무인 매장', 'v2': '확산', 'l2': '무인 매장이 3년 새 2배로 늘었습니다'}
        out, part, script = run([f, 'L_TOC_MI31'], pack=T._pack(facts=self.TWO), write=lambda f_, n, c: W.get(n))
        x = sheet(part, f)
        self.assertIsNotNone(x, part['notes'])
        self.assertEqual((cell(x, f, 'v0'), cell(x, f, 'v1')), ('38', '21'))
        self.assertNotRegex(cell(x, f, 'l2'), r'\d', '근거 없는 칸에 숫자')
        self.assertTrue([t for t in issues(x) if '근거 없이' in t], issues(x))
        self.assertTrue([n for n in part['notes'] if '근거 없이' in n], part['notes'])


class ComputedCellTest(unittest.TestCase):
    """「코드 계산」 칸은 코드가 채운다 — 채울 값이 없는 칸은 숫자 없이 선다(모델에게 셈을 시키지 않는다)."""

    LAWS = (T._trend(1, '접근성 의무', '장애인차별금지법은 무인정보단말기에 음성 안내와 점자를 요구한다'),
            T._trend(2, '개인정보 기준', '개인정보 보호법 시행령은 영상정보 처리 기기 안내판 설치를 요구한다'))

    def test_the_counts_of_the_requirement_sheet_are_counted_from_its_rows(self):
        f = 'L_TOC_MI52'
        W = {'mr0': '음성 안내 미비', 'mr1': '점자 표기 없음', 'pr0': '안내판 일부 설치', 'pr1': '', 'fr': '영상 기기 등록'}
        out, part, script = run([f, 'L_TOC_MI31'], pack=T._pack(trends=self.LAWS), write=lambda f_, n, c: W.get(n))
        x = sheet(part, f)
        self.assertIsNotNone(x, part['notes'])
        self.assertEqual(cells(x, f, ['uc', 'ut', 'pv', 'fv']), {'uc': '2', 'ut': '/ 4건', 'pv': '1', 'fv': '1'})   # 미충족 둘 · 부분 하나 · 충족 하나(쓴 줄 넷)

    def test_the_moment_of_truth_takes_a_verified_behaviour_figure(self):
        f = 'L_TOC_MI62'
        wait = T._fact(1, '주문 대기 5분 초과 시 이탈률', '38', '%', '주문 대기가 5분을 넘으면 카페 이용 고객의 38%가 이탈했다')
        out, part, script = run([f, 'L_TOC_MI31'], pack=T._pack(facts=[wait]))
        x = sheet(part, f)
        self.assertEqual(cells(x, f, ['mv', 'mu']), {'mv': '38', 'mu': '%'})
        self.assertTrue(cell(x, f, 'mx'))
        self.assertIn('example.go.kr', cell(x, f, 'src'))
        out, part, script = run([f, 'L_TOC_MI31'])                     # 근거가 없으면 숫자 자리는 비고 장은 선다
        self.assertEqual(cells(sheet(part, f), f, ['mv', 'mu', 'mx']), {'mv': '', 'mu': '', 'mx': ''})

    def test_a_number_cell_with_no_source_behind_it_stays_empty(self):
        f = 'L_TOC_MI43'   # 격차 점수 — 진단 점수라는 입력이 없다
        out, part, script = run([f, 'L_TOC_MI31'], write=lambda f_, n, c: {'g1v': '2.5', 'g2v': '1.8'}.get(n))
        x = sheet(part, f)
        self.assertEqual(cells(x, f, ['g1v', 'g1u', 'g2v', 'g2u']), {'g1v': '', 'g1u': '', 'g2v': '', 'g2u': ''})   # 고정 단위 「점 차이」도 함께
        asked = {c['i'] for p in script.prompts('auto_part_fill', f) for c in line_json(p, '쓸 칸: ') or []}
        self.assertFalse(asked & {T.T(f)['g1v'], T.T(f)['g2v']}, '출처 없는 숫자 칸은 모델에게 묻지 않는다')


class StandingTest(unittest.TestCase):
    """장이 서는 조건 — 장을 세우는 칸은 쓰기 전에 재료를 세고, 쓴 뒤에도 그 칸이 찼는지 본다."""

    def test_customer_scale_rows_are_filled_from_the_stated_figures_by_code(self):
        f = 'L_TOC_MI12'   # 요구서: 전국 320개 매장 · 직원 1,200명 · 가맹점 250곳 · 영업 15년 — 모델이 숫자 칸에 아무것도 쓰지 않아도 줄은 선다
        out, part, script = run([f, 'L_TOC_MI31'], write=lambda f_, n, c: '' if re.fullmatch(r'k\d[vul]', n or '') else None, free=T.FIGURES)
        x = sheet(part, f)
        self.assertIsNotNone(x, part['notes'])
        rows = sorted(tuple(cell(x, f, f'k{k}{c}') for c in 'lvu') for k in range(4))
        self.assertEqual(rows, sorted([('매장', '320', '개'), ('영업', '15', '년'), ('가맹점', '250', '곳'), ('직원', '1,200', '명')]))

    def test_a_sheet_whose_key_cells_came_out_empty_says_so(self):
        f = 'L_TOC_MI13'   # 장을 세우는 칸: 배경 · 목적 · 범위(요구서가 있으면 선다) — 쓴 글이 고객의 말이 아니어서 비면 알린다
        W = {'ov0': '브랜드 인지도 하락', 'ov1': '해외 진출 가속', 'ov2': '글로벌 300개 거점'}
        out, part, script = run([f, 'L_TOC_MI31'], write=lambda f_, n, c: W.get(n), free=T.FIGURES)
        x = sheet(part, f)
        self.assertIsNotNone(x, part['notes'])
        self.assertEqual(cells(x, f, ['ov0', 'ov1', 'ov2']), {'ov0': '', 'ov1': '', 'ov2': ''})
        self.assertTrue([t for t in issues(x) if '장을 세우는 칸' in t], issues(x))
        self.assertTrue([n for n in part['notes'] if 'MI 1-3' in n and '장을 세우는 칸' in n], part['notes'])

    def test_the_sheet_that_always_stands_carries_its_own_eyebrow(self):
        out, part, script = run(['L_TOC_MI12', 'L_TOC_MI71'])           # 고객 숫자가 없다 → 둘 다 빠지고 1-1 키워드형 한 장
        fs = [x['f'] for x in part['layouts'] if x['f'].startswith('L_TOC_MI')]
        self.assertEqual(fs, ['L_TOC_MI11K'])
        self.assertTrue(cell(sheet(part, 'L_TOC_MI11K'), 'L_TOC_MI11K', 'eb').endswith('산업 트렌드'), cell(sheet(part, 'L_TOC_MI11K'), 'L_TOC_MI11K', 'eb'))

    def test_a_vision_sentence_is_the_customers_own_sentence(self):
        f = 'L_TOC_MI21'
        free = T.NO_FIGURES + ' 우리의 2030 비전은 "누구나 편하게 주문하는 매장"이며 중기 전략 목표로 디지털 전환을 추진한다.'
        W = {'vl': '2030 비전', 'vs': '세계 1위 커피 브랜드로 도약합니다'}
        out, part, script = run([f, 'L_TOC_MI31'], write=lambda f_, n, c: W.get(n), free=free)
        self.assertEqual(cell(sheet(part, f), f, 'vs'), '')
        W['vs'] = '누구나 편하게 주문하는 매장'
        out, part, script = run([f, 'L_TOC_MI31'], write=lambda f_, n, c: W.get(n), free=free)
        self.assertEqual(cell(sheet(part, f), f, 'vs'), '누구나 편하게 주문하는 매장')

    def test_names_that_must_differ_do_not_repeat(self):
        f = 'L_TOC_MI31'   # 운영 단계 다섯 — 레이아웃의 다섯 이름은 서로 다르다
        out, part, script = run([f], write=lambda f_, n, c: '주문' if re.fullmatch(r'sa\d', n or '') else None)
        x = sheet(part, f)
        names = [cell(x, f, f'sa{k}') for k in range(5)]
        self.assertEqual(len([v for v in names if v == '주문']), 1, names)
        self.assertTrue([t for t in issues(x)], issues(x))


def picture(x, f, name):
    """그 장의 그림 칸에 실제로 뜨는 그림 주소(바꾸지 않은 칸은 레이아웃에 구운 그림)"""
    k = str(MI_SPEC[f]['imgs'][name]['i'])
    v = x['ov']['img'].get(k)
    src = (v.get('src') if isinstance(v, dict) else v) or next((im.get('sample') for im in T.MI['layouts'][f]['images'] if str(im['i']) == k), '')
    return str(src or '')


class PictureMatchTest(unittest.TestCase):
    """인물 · 제품 컷은 그 칸 곁의 글이 말하는 사람 · 제품이다 — 이해관계자 이름 · 이용자 유형은 제안서마다 바뀌는데 인물은 늘 업종 견본의 사람이었고,
    제품 컷은 글과 상관없이 고른 제품의 첫째였다(2026-12-14 검토). 사람은 인물 목록(app/data/mi_people.json)에서 업종 · 칸 · 글로(app/api/mi_people.py),
    제품은 고른 제품의 이름 · 분류로 고른다."""

    def person(self, src):
        from app.api import mi_people
        got = mi_people.person_of(src)
        self.assertTrue(got, src)
        return mi_people.person(got[0])

    def test_a_stakeholder_tile_shows_a_person_of_that_role(self):
        f = next(x['f'] for x in T.MI['sheets']['fb_cafe'] if x['f'].startswith('L_TOC_MI72'))
        W = {'zn0': '본사 마케팅팀', 'zn1': '가맹점주', 'zn2': '매장'}
        out, part, script = run([f, 'L_TOC_MI31'], free=T.FIGURES, write=lambda f_, n, c: W.get(n))
        x = sheet(part, f)
        self.assertIsNotNone(x, part['notes'])
        self.assertEqual([cell(x, f, n) for n in ('zn0', 'zn1', 'zn2')], ['본사 마케팅팀', '가맹점주', '매장'])
        got = [picture(x, f, n) for n in ('zp0', 'zp1', 'zp2')]
        self.assertTrue(all(g.startswith('/assets/mi/people/upper/') for g in got), got)
        who = [self.person(g) for g in got]
        self.assertIn('마케팅', who[0]['words'], who[0]['role'])
        self.assertTrue({'점주', '가맹점주'} & set(who[1]['words']), who[1]['role'])
        self.assertIn('매장', who[2]['words'], who[2]['role'])
        poses = [x_ for p in who for x_ in p['pose']]
        self.assertEqual(len(set(poses)), len(poses), ('한 장에 같은 자세가 두 번', got))

    def test_a_persona_figure_follows_its_type_name(self):
        f = 'L_TOC_MI61'
        pay = T._fact(2, '카페 방문 고객 1회 평균 결제액', '8,700', '원', '카페 방문 고객의 1회 평균 결제액은 8,700원이었다')
        W = {'gn0': '가족 손님', 'gn1': '직장인', 'gn2': '여행객'}
        out, part, script = run([f, 'L_TOC_MI31'], pack=T._pack(facts=[pay]), write=lambda f_, n, c: W.get(n))
        x = sheet(part, f)
        self.assertIsNotNone(x, part['notes'])
        got = [picture(x, f, n) for n in ('gp0', 'gp1', 'gp2')]
        self.assertTrue(all(p.startswith('/assets/mi/people/full/') for p in got), got)   # 전신 칸에는 전신 인물
        for src, word in zip(got, ('가족', '직장인', '여행객')):
            self.assertIn(word, self.person(src)['words'], got)

    def test_the_people_of_a_deck_are_all_different_and_of_this_industry(self):
        """시장 분석 한 파트의 인물은 모두 다른 사람 · 이 업종에 서는 연출 — 이미 다른 파트에 놓인 사람(used_pictures)도 다시 쓰지 않는다(2026-12-24)"""
        from app.api import mi_people
        fs = [x['f'] for x in T.MI['sheets']['fb_cafe'] if any(im.get('body') for im in MI_SPEC[x['f']]['imgs'].values()) and not x['f'].endswith(('MI11K', 'MI72B'))]
        seen = {}
        for _ in range(2):
            out, part, script = run(fs, free=T.FIGURES, used=list(seen))
            srcs = [picture(x, x['f'], n) for x in part['layouts'] for n, im in (MI_SPEC.get(x['f']) or {'imgs': {}})['imgs'].items() if im.get('body')]
            self.assertGreaterEqual(len(srcs), 6)
            self.assertEqual(len(set(srcs)), len(srcs), srcs)
            for src in srcs:
                self.assertTrue(mi_people.industry_fit(self.person(src), 'fb_cafe'), src)
            self.assertFalse(set(srcs) & set(seen), '다른 파트에 이미 놓인 사람')
            seen = dict.fromkeys(srcs)

    def test_a_product_cut_is_the_selected_product_the_text_speaks_of(self):
        f = 'L_TOC_MI41'   # 고른 제품: 사이니지 QM55C · 시스템에어컨 360
        k = str(MI_SPEC[f]['imgs']['bc']['i'])
        for metric, want in (('외식업 디지털 메뉴보드 도입률', 'qm55c'), ('외식업 매장 시스템에어컨 설치율', 'ac360')):
            now = T._fact(2, metric, '38', '%', f'2026년 {metric}은 38%였다', '2026')
            out, part, script = run([f, 'L_TOC_MI31'], pack=T._pack(facts=[now]))
            x = sheet(part, f)
            self.assertIsNotNone(x, part['notes'])
            self.assertEqual((x['agent']['img'].get(k) or {}).get('product'), want, metric)


class CaseCardTest(unittest.TestCase):
    """사례 카드 — 이름 · 결과 숫자 · 그 숫자의 이름 · 배경 · 적용한 것 모두 그 카드의 사례 기록에서 코드가 넣는다. 쓰는 모델이 무엇을 답하든 카드에 다른
    사례의 이름이나 지어낸 지표가 서지 않는다(운영 엔진에서는 「이름」 칸의 메모가 「고른 사례 이름 가운데 하나」로 바뀌어, 숫자의 이름 칸에 다른 사례의
    고객 이름이 들어갔다 — 2026-12-14 검토)."""

    WRONG = {'cn0': '대륭강남타워', 'ck0': '대륭강남타워', 'cn1': '대륭강남타워', 'ck1': '만족도', 'cg0': '아무 배경', 'ca00': '아무 제품',
             'kc0': '대륭강남타워', 'kc1': '매출', 'rn0': '대륭강남타워', 'rc0': '대륭강남타워'}

    def test_a_card_shows_its_own_case_whatever_the_writer_answers(self):
        fs = ['L_TOC_MI42', 'L_TOC_MI63', 'L_TOC_MI23', 'L_TOC_MI31']
        out, part, script = run(fs, cases=T.CASES[:3], write=lambda f, n, c: self.WRONG.get(n))
        C = T.MI['cases']
        want = {'4': ('대구상공회의소', '약 30', '%', '', '에너지 비용 절감'), '9': ('백광의약품', '23', '분', '30', '품목 피킹'), '111': ('캐딜락 하우스 서울', '60', '%', '', '매출 상승')}
        x = sheet(part, 'L_TOC_MI42')
        self.assertIsNotNone(x, part['notes'])
        order = x['agent']['mi']['cases']
        self.assertEqual(sorted(order), sorted(T.CASES[:3]))
        def same(got, want_):   # 「약」은 숫자 칸이 좁으면 단위 쪽으로 옮겨 선다(「약 30」+「%」 = 「30」+「% 안팎」) — 버려지지 않는다
            v, u = want_[1], want_[2]
            return got[0] == want_[0] and (got[1:3] == (v, u) or (v.startswith('약 ') and got[1:3] == (v[2:], u + ' 안팎'))) and got[3:] == want_[3:len(got)]
        for k, cid in enumerate(order):   # 카드마다 그 카드의 사례
            got = tuple(cell(x, 'L_TOC_MI42', n + str(k)) for n in ('cn', 'cv', 'cu', 'cw', 'ck'))
            self.assertTrue(same(got, want[cid]), (cid, got, want[cid]))
            self.assertIn(cell(x, 'L_TOC_MI42', f'cg{k}'), C[cid]['needs'] + [C[cid]['type']])           # 배경: 그 사례의 요구에서
            applied = cell(x, 'L_TOC_MI42', f'ca{k}0')
            self.assertTrue(applied and any(applied in str(o) for o in [*C[cid]['offer'], C[cid]['sub'], *C[cid]['prod']]), applied)
        asked = {c['i'] for p in script.prompts('auto_part_fill', 'L_TOC_MI42') for c in line_json(p, '쓸 칸: ') or []}
        self.assertFalse(asked & {c['i'] for c in MI_SPEC['L_TOC_MI42']['cells'].values() if c['src'] == 'K'}, '사례 칸은 모델에게 가지 않는다')
        y = sheet(part, 'L_TOC_MI63')   # 한 사례의 성과 둘 — 결과가 둘인 사례는 대구상공회의소뿐
        self.assertEqual(cells(y, 'L_TOC_MI63', ['kl', 'kc0', 'kc1']), {'kl': '성과 · 대구상공회의소', 'kc0': '에너지 비용 절감', 'kc1': '수도요금 절감'})
        for k, v in enumerate(('약 30', '약 40')):
            self.assertTrue(same(('', cell(y, 'L_TOC_MI63', f'kv{k}'), cell(y, 'L_TOC_MI63', f'ku{k}')), ('', v, '%')), cells(y, 'L_TOC_MI63', [f'kv{k}', f'ku{k}']))
        z = sheet(part, 'L_TOC_MI23')
        for k, cid in enumerate(z['agent']['mi']['cases']):
            self.assertTrue(same(tuple(cell(z, 'L_TOC_MI23', n + str(k)) for n in ('rn', 'rv', 'ru')), want[cid][:3]), cid)
            self.assertIn(cell(z, 'L_TOC_MI23', f'rc{k}'), {want[cid][4], want[cid][4].rsplit(' ', 1)[0], want[cid][4].rsplit(' ', 1)[0].split(' ')[-1]})   # (좁은 칸이면 짧은 이름)

    def test_a_case_whose_numbers_are_product_specs_does_not_stand_as_a_result(self):
        out, part, script = run(['L_TOC_MI63', 'L_TOC_MI31'], cases=['2719'])   # 대륭강남타워 — 「미세먼지 배출 99.999% 차단」
        self.assertIsNone(sheet(part, 'L_TOC_MI63'))
        self.assertIn('MI 6-3', ' '.join(part['notes']))


class LengthTest(unittest.TestCase):
    """글 길이 — 칸마다 실제 화면에서 잰 양이 한도다(app/api/layout_capacity.py). 화면에서 잘릴 글은 장에 남지 않는다."""

    F = 'L_TOC_MI13'
    LONG = '매장마다 다른 가격 표기를 본사에서 한 번에 맞추고 점주의 초기 비용 부담까지 함께 줄이는 운영 체계를 세웁니다'

    def test_the_writer_is_told_the_measured_room_of_each_cell(self):
        from app.api import layout_capacity as cap
        out, part, script = run([self.F], free=T.FIGURES)
        rows = [c for p in script.prompts('auto_part_fill', self.F) for c in line_json(p, '쓸 칸: ') or []]
        self.assertTrue(rows)
        num = {c['i'] for c in MI_SPEC[self.F]['cells'].values() if c.get('num')}
        self.assertEqual({c['i']: c['max'] for c in rows}, {c['i']: cap.budget(self.F, c['i'], num=c['i'] in num) for c in rows})

    def test_text_that_would_be_cut_on_screen_does_not_ship(self):
        from app.api import layout_capacity as cap
        long = ('at0', 'at1', 'rc0', 'rc1', 'rc2', 'ov0', 'nq', 'title')
        out, part, script = run([self.F], free=T.FIGURES, write=lambda f, n, c: self.LONG if n in long else None,
                                shorten=lambda row: row['v'])   # 길이 맞춤 단계의 모델도 줄이지 못한다
        x = sheet(part, self.F)
        values = {k: base.auto_plain(v) for k, v in x['ov']['t'].items()}
        self.assertEqual(cap.over(self.F, values), [], '화면에서 잘리는 칸')
        cut = (x['agent'].get('mi') or {}).get('trimmed') or []
        self.assertTrue({'at0', 'title'} <= set(cut), cut)                       # 줄인 칸은 기록에 남는다
        for n in ('at0', 'title'):
            v = cell(x, self.F, n)
            self.assertTrue(v and self.LONG.startswith(v) and not v.endswith(('를', '을', ' ')), f'{n}: 낱말 경계에서 — {v!r}')
        self.assertTrue([t for t in issues(x) if '줄였' in t], issues(x))        # 사람이 확인하도록 장에 표시

    def test_text_inside_the_room_is_left_as_written(self):
        from app.api import layout_capacity as cap
        said = '가격 표기를 본사에서 한 번에 맞추는 운영 체계'     # 「20자 이내」 안내보다 길지만(26자) 칸에는 들어간다
        self.assertTrue(cap.fits(self.F, T.T(self.F)['at0'], said))
        out, part, script = run([self.F], free=T.FIGURES, write=lambda f, n, c: said if n == 'at0' else None)
        x = sheet(part, self.F)
        self.assertEqual(cell(x, self.F, 'at0'), said)
        self.assertNotIn('at0', (x['agent'].get('mi') or {}).get('trimmed') or [])
        self.assertFalse([p for p in script.prompts('auto_part_shorten') if said in p], '들어가는 글은 길이 맞춤 단계에 가지 않는다')


if __name__ == '__main__':
    unittest.main()
