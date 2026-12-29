"""시장 분석 (MI) 표준 장의 흐름 — 서버 구성기 안의 장별 흐름(app/api/poc/mi_flow.py), offline: 가짜 모델 · compose_auto 라이브러리 + MI 장.

  고정 · 채움   고정 칸(F)은 모델에게 가지 않고, 채울 칸(A · C · 줄여 쓰는 R · K)은 칸마다 명세의 역할을 메모로 받는다 · 호텔 견본(값이 레이아웃에
                구워진 업종 — 앱은 눈썹만 보낸다)도 다시 쓴다 · 출처 줄은 코드가 쓴다(덱 이름이 아니라)
  figures       고객 숫자가 모자란 장은 빠진다(파트 노트) · 1-1 은 시장 근거가 모자라면 1-1 키워드형 · 고객 숫자 칸은 적힌 숫자만(아니면 그 줄을 비움)
  research      근거 묶음의 감사 통과 수치는 칸에 그대로(잠금 · 칸마다 근거) · 출처 줄은 근거의 발행처
  bind          사례 칸은 고른 사례 기록 그대로 · 사례 사진 칸은 그 칸의 사례
  pictures      인물 칸(전신 · 상반신 — 사진 칸과 다른 종류)은 견본의 사람 그대로 · 주소는 칸 종류에 맞는 인물 파일로(전신 칸 → people/full · 상반신 칸 → people/upper)

다시 만들기(fixtures/mi_flow.json): ``node app/tests/fixtures/mi_flow.build.mjs`` (그 파일 머리말 — 구성기 라이브러리를 새로 만든 뒤)
"""
import copy
import json
import re
import sys
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import test_compose_auto as base  # noqa: E402

MI = json.loads((HERE / 'fixtures' / 'mi_flow.json').read_text(encoding='utf-8'))
CASES = list(MI['cases'])
NO_FIGURES = ('A 커피는 전국 매장의 종이 메뉴판을 디지털 메뉴보드로 바꾸고, 매장마다 다른 가격 표기를 본사에서 한 번에 맞추려 한다. '
              '가맹점주의 초기 비용 부담을 줄이는 방식이 필요하고, 냉난방 전력도 함께 관리하고 싶다. 본사 마케팅팀이 콘텐츠를 만들고 '
              '매장은 화면을 켜기만 하면 되는 운영을 원한다. 시범 매장에서 먼저 확인한 뒤 전국으로 넓힐 계획이다.')
FIGURES = ('A 커피는 전국 320개 매장, 직원 1,200명, 가맹점 250곳을 운영하는 영업 15년의 카페 프랜차이즈다. '
           '종이 메뉴판을 디지털 메뉴보드로 바꾸고 가격 표기를 본사에서 한 번에 맞추려 한다. ' + NO_FIGURES)


def setUpModule():
    base.setUpModule()


def tearDownModule():
    base.tearDownModule()


def with_mi(lib):
    lib['layouts'].update(copy.deepcopy(MI['layouts']))
    lib['toc_slots'].update(copy.deepcopy(MI['toc_slots']))
    lib['cases'].update(copy.deepcopy(MI['cases']))
    base.with_profiles(lib)


def mi_request(fs, vid='fb_cafe', free=NO_FIGURES, cases=()):
    """표지 + 시장 분석(MI) 파트 하나 — 견본은 앱이 조립해 보내는 그대로(tocUaSheets: 업종 견본은 호텔 견본과 다른 칸만)."""
    sheets = {x['f']: x for x in MI['sheets'][vid]}

    def mut(pr, body):
        pr['ctx'].update(products=['qm55c', 'ac360'], solutions=['magicinfo'], cases=list(cases))
        pr['req'] = {'free': [{'t': free}], 'form': {'project': '', 'customer': 'A 커피', 'target': '', 'note': '', 'keymen': []}, 'files': []}
        body['space_plan'] = None
        div = next(x for x in base._STATE['data']['extra_parts']['effect']['exemplar'] if x['f'].startswith('L_VS_DIV_'))
        body['parts'] = [p for p in body['parts'] if p['deck']]
        head = {**copy.deepcopy(div), 'role': '간지 · 01 당사의 이해', 't': {**div['t'], '2': '당사의 이해', '6': '시장 분석'}}
        ex = [{'f': f, 'role': sheets[f]['label'], 't': copy.deepcopy(sheets[f]['t']), 'img': copy.deepcopy(sheets[f]['img'])} for f in fs]
        part = {'id': 'x_mi', 'type': 'customer', 'name': '당사의 이해', 'toc': 'ua', 'goal': '', 'items': [head['role'], *(x['role'] for x in ex)], 'src': None,
                'deck': False, 'exemplar': [head, *ex]}
        body['parts'].append(part)
        pr['parts'].append({'id': part['id'], 'type': part['type'], 'name': part['name'], 'items': [], 'deck': False, 'layouts': []})
    return base.wide_request(mut)


def mi_engine():
    """구성기 엔진 하나에 MI 흐름만 붙인 것 — 운영 엔진(grounded)의 덱 계획은 가짜 모델이 맞출 수 없는 계약이라, MI 흐름의 판단은 이 엔진으로 본다
    (운영 엔진에 붙는지 · 흐름 규칙이 MI 장을 막지 않는지는 GroundedEngineTest)."""
    import importlib.util
    name = 'composer.mi_flow_test_auto'
    if name not in sys.modules:
        from composer import auto as historical, library
        from app.api.poc.layout_library import install as install_library
        from app.api.poc import mi_flow
        spec = importlib.util.spec_from_file_location(name, historical.__file__)
        mod = importlib.util.module_from_spec(spec)
        sys.modules[name] = mod
        spec.loader.exec_module(mod)
        install_library(library, mod)
        mi_flow.install(mod)
    return sys.modules[name]


def run(fs, provider=None, **kw):
    import types
    pr, body = mi_request(fs, **kw)
    with base.patched_library(with_mi):
        prov = provider or base.Scripted(lambda stage, user, schema: None)
        job = base.Job()
        out = base.compose.run_auto(job, pr, base.compose._auto_body(body), types.SimpleNamespace(provider=prov), engine=mi_engine())
    part = next(p for p in out['app_parts'] if p['id'] == 'x_mi')
    return out, part, prov, job


def sheet(part, f):
    return next((x for x in part['layouts'] if x['f'] == f), None)


def T(f):
    return MI['toc_slots'][f]['t']


def cell(x, f, name):
    return base.auto_plain(x['ov']['t'].get(str(T(f)[name]), ''))


def rows_of(prov, part, f):
    """모델이 이 장에서 쓰라고 받은 칸 — {칸 번호: 줄}(문구 단계의 [s=n] 묶음 중 이 장의 것)"""
    s_no = next(n for n, x in enumerate(part['layouts']) if x['f'] == f)
    out = {}
    for st, user in prov.prompts:
        if st == 'auto_text':
            for s_, row in base.prompt_rows(user):
                if s_ == s_no:
                    out[row['i']] = row
    return out


class FixedFillTest(unittest.TestCase):
    def test_fixed_cells_are_not_written_and_fill_cells_carry_their_role(self):
        out, part, prov, _ = run(['L_TOC_MI31'], vid='ht_large')
        x = sheet(part, 'L_TOC_MI31')
        self.assertIsNotNone(x)
        cells = MI_SPEC['L_TOC_MI31']['cells']
        rows = rows_of(prov, part, 'L_TOC_MI31')
        self.assertTrue(rows, '현장 As-Is 장이 문구 단계에 간다')
        fixed = {c['i'] for c in cells.values() if c['src'] in ('F', 'S')}
        fill = {c['i']: c for n, c in cells.items() if c['src'] == 'A'}
        self.assertFalse(fixed & set(rows), '고정 칸 · 눈썹은 모델에게 가지 않는다')
        # 호텔 견본(앱은 눈썹만 보낸다)이어도 채울 칸은 모두 모델에게 간다 — 칸마다 명세의 역할을 메모로.
        # (두 글자 이하의 견본 말 — 단계 이름 '예약' · '도착' — 은 구성기가 늘 그대로 둔다: 업종의 말이지 고객의 말이 아니다)
        layout_text = {t['i']: t.get('text') or '' for t in MI['layouts']['L_TOC_MI31']['texts']}
        got = [i for i in fill if i in rows]
        self.assertEqual(sorted(set(fill) - set(rows)), sorted(i for i in fill if len(layout_text.get(i, '')) <= 2))
        some = next(i for i in got if i != cells['title']['i'])
        self.assertIn(fill[some]['role'][:12], rows[some].get('안내') or '')   # (문구 단계의 칸 줄에서 메모는 '안내')
        # 견본(호텔 더미 고객)의 숫자 · 인용은 남지 않는다 — 요구서에 없는 운영 숫자 · 현장의 말 · 말한 사람은 비우고 단위도 함께
        self.assertEqual([cell(x, 'L_TOC_MI31', n) for n in ('a0v', 'a0u', 'a1v', 'a1u', 'qt', 'qs')], [''] * 6)
        self.assertTrue({'a0v', 'a1v', 'qt'} <= set(x['agent']['mi'].get('emptied') or []))
        # 출처 줄은 코드가 쓴다 — 숫자가 없으면 「고객 요구서 · 당사 정리」(덱 이름이 아니다)
        self.assertEqual(cell(x, 'L_TOC_MI31', 'src'), '출처: 고객 요구서 · 당사 정리')
        self.assertEqual(x['agent']['mi']['set'], 'S3')


class FiguresTest(unittest.TestCase):
    def test_sheets_without_customer_figures_are_left_out_and_the_trend_turns_keyword(self):
        out, part, _, _ = run(['L_TOC_MI11', 'L_TOC_MI12', 'L_TOC_MI71', 'L_TOC_MI31'])
        fs = [x['f'] for x in part['layouts']]
        self.assertNotIn('L_TOC_MI12', fs)
        self.assertNotIn('L_TOC_MI71', fs)
        self.assertIn('L_TOC_MI31', fs)
        # 시장 근거가 없다(검색을 쓸 수 없는 가짜 모델) — 1-1 은 1-1 키워드형으로
        self.assertNotIn('L_TOC_MI11', fs)
        k = sheet(part, 'L_TOC_MI11K')
        self.assertIsNotNone(k)
        self.assertEqual(k['agent'].get('alt_of'), 'L_TOC_MI11')
        notes = ' '.join(part['notes'])
        self.assertIn('MI 1-2 · 고객사 현황 진단 장 제외', notes)
        self.assertIn('MI 7-1 · 어카운트 프로파일 장 제외', notes)
        self.assertIn('MI 1-1 · 산업 트렌드 → MI 1-1 · 산업 트렌드 · 키워드형', notes)

    def test_customer_figure_cells_hold_stated_figures_or_their_row_is_emptied(self):
        out, part, _, _ = run(['L_TOC_MI12', 'L_TOC_MI31'], free=FIGURES)
        x = sheet(part, 'L_TOC_MI12')
        self.assertIsNotNone(x, part['notes'])
        stated = {'320', '1200', '1,200', '250', '15'}
        for k in range(4):
            v = cell(x, 'L_TOC_MI12', f'k{k}v')
            if v:
                self.assertIn(v.replace(' ', ''), stated, f'k{k}v={v}')
            else:   # 숫자가 없는 줄은 이름 · 단위 · 비교도 비운다
                self.assertEqual([cell(x, 'L_TOC_MI12', f'k{k}{s}') for s in 'lum'], ['', '', ''])


class KeywordSampleTest(unittest.TestCase):
    def test_the_keyword_sheet_takes_the_industry_sample_the_app_sent(self):
        k = next(x for x in MI['sheets']['fb_cafe'] if x['f'] == 'L_TOC_MI11K')
        pr, body = mi_request(['L_TOC_MI11', 'L_TOC_MI31'])
        body['mi'] = {'alts': {'L_TOC_MI11K': {'f': k['f'], 't': k['t'], 'img': k['img']}}}
        import types
        with base.patched_library(with_mi):
            prov = base.Scripted(lambda stage, user, schema: None)
            out = base.compose.run_auto(base.Job(), pr, base.compose._auto_body(body), types.SimpleNamespace(provider=prov), engine=mi_engine())
        part = next(p for p in out['app_parts'] if p['id'] == 'x_mi')
        x = sheet(part, 'L_TOC_MI11K')
        self.assertIsNotNone(x)
        norm = base._STATE['pictures'].norm_src
        cut = str(MI['toc_slots']['L_TOC_MI11K']['img']['cut'])
        from app.api import mi_people   # 인물은 견본에서 시작해 이 업종 · 이 칸에 맞는 연출로 고른다(2026-12-24)
        got = mi_people.person_of(norm(x['ov']['img'].get(cut)))
        self.assertTrue(got and got[1] == 'full' and mi_people.industry_fit(mi_people.person(got[0]), 'fb_cafe'), got)
        with self.assertRaises(Exception):
            base.compose._auto_body({**body, 'mi': {'alts': {f'L_TOC_MI{i}': {} for i in range(7)}}})


class ResearchTest(unittest.TestCase):
    PACK = {
        'ok': True, 'sources': [{'id': 's1', 'title': '외식산업 경영실태조사', 'url': 'https://example.go.kr/a', 'host': 'example.go.kr', 'published': '2025-03-02', 'tier': 1}],
        'facts': [{'id': f'f{i}', 'metric': m, 'value': v, 'unit': u, 'disp': [v, u], 'period': '2024', 'quote': q, 'src': 's1', 'tier': 1, 'scope': 'market', 'topic': 't1'}
                  for i, (m, v, u, q) in enumerate([('키오스크 주문 비중', '38', '%', '키오스크 주문 비중은 38%였다'),
                                                    ('디지털 메뉴보드 도입률', '21', '%', '디지털 메뉴보드 도입률은 21%'),
                                                    ('매장당 인건비 비중', '27', '%', '인건비 비중이 27%')])],
        'trends': [], 'shares': [], 'series': [],
    }

    def test_audited_figures_are_locked_into_the_trend_sheet_with_their_evidence(self):
        from app.api.poc import market_research as mr
        saved = (mr.available, mr.collect, mr.trend_sheets)
        mr.available = lambda provider=None: (True, '')
        mr.collect = lambda spec, provider, **kw: copy.deepcopy(self.PACK)
        mr.trend_sheets = lambda spec, want, provider, **kw: {'ok': False, 'sheets': []}
        try:
            out, part, _, _ = run(['L_TOC_MI11', 'L_TOC_MI31'])
        finally:
            mr.available, mr.collect, mr.trend_sheets = saved
        x = sheet(part, 'L_TOC_MI11')
        self.assertIsNotNone(x, part['notes'])
        self.assertEqual([cell(x, 'L_TOC_MI11', f'v{i}') for i in range(3)], ['38', '21', '27'])
        self.assertEqual([cell(x, 'L_TOC_MI11', f'u{i}') for i in range(3)], ['%', '%', '%'])
        self.assertEqual(cell(x, 'L_TOC_MI11', 'l0'), '키오스크 주문 비중 (2024)')
        self.assertTrue(x['research']['ok'])
        self.assertIn(str(T('L_TOC_MI11')['v0']), x['ev'])
        self.assertEqual(cell(x, 'L_TOC_MI11', 'src'), '출처: example.go.kr, 2025')


class CaseTest(unittest.TestCase):
    def test_case_cells_come_from_the_chosen_cases_and_their_pictures(self):
        out, part, _, _ = run(['L_TOC_MI42', 'L_TOC_MI31'], cases=CASES[:3])
        x = sheet(part, 'L_TOC_MI42')
        self.assertIsNotNone(x, part['notes'])
        self.assertEqual(x['agent']['mi']['cases'], CASES[:3])
        from app.api.poc import mi_flow
        for i, cid in enumerate(CASES[:3]):
            fig = mi_flow.case_figures(MI['cases'][cid])[0]
            self.assertEqual((cell(x, 'L_TOC_MI42', f'cv{i}'), cell(x, 'L_TOC_MI42', f'cu{i}')), (fig['value'], fig['unit']))
            self.assertEqual(cell(x, 'L_TOC_MI42', f'cw{i}'), fig.get('before') or '')   # 도입 전 값 — 기록에 「30분→23분」처럼 적혀 있을 때만
        meta = x['agent']['img']
        I = MI['toc_slots']['L_TOC_MI42']['img']
        for i in range(3):
            m = meta.get(str(I[f'cp{i}'])) or {}
            self.assertIn(m.get('kind'), ('case', None), m)
        self.assertIn('삼성전자 구축 사례', cell(x, 'L_TOC_MI42', 'src'))

    def test_a_case_sheet_without_enough_cases_is_left_out(self):
        out, part, _, _ = run(['L_TOC_MI42', 'L_TOC_MI31'], cases=CASES[:1])
        self.assertIsNone(sheet(part, 'L_TOC_MI42'))
        self.assertIn('MI 4-2 · Best Practice 심층 장 제외', ' '.join(part['notes']))


class CaseFigureTest(unittest.TestCase):
    """사례의 결과 숫자 — 그 고객에게서 나온 결과만. 제품 사양 · 자사 시험 수치 · 사업장 규모는 결과가 아니다(218개 사례의 숫자 74개 가운데 54개쯤이
    그런 숫자였다 — 2026-12-14 검토). 숫자의 이름(지표)도 그 기록의 말에서 코드가 뽑는다."""

    def figs(self, *proof):
        from app.api.poc import mi_flow
        return [(f['value'], f['unit'], f.get('before') or '', f['label']) for f in mi_flow.case_figures({'proof': list(proof)})]

    def test_what_happened_at_the_customer_is_a_result_named_in_its_own_words(self):
        self.assertEqual(self.figs('팝업스토어 운영 당시 전년 대비 매출 60% 상승'), [('60', '%', '', '매출 상승')])
        self.assertEqual(self.figs('중앙공조 대비 에너지 비용 약 30% 절감'), [('약 30', '%', '', '에너지 비용 절감')])
        self.assertEqual(self.figs('수도요금 연 약 270만 원(약 40%) 절감'), [('약 40', '%', '', '수도요금 절감')])
        self.assertEqual(self.figs('9개 거래처 80개 품목 피킹 30분→23분'), [('23', '분', '30', '품목 피킹')])
        self.assertEqual(self.figs('계약 시작 8일 만에 완판'), [('8', '일', '', '완판')])
        self.assertEqual(self.figs('오픈 4개월 만에 단골 다수 확보'), [('4', '개월', '', '단골 다수 확보')])
        self.assertEqual(self.figs('준공 전 사전 임대율 100%'), [('100', '%', '', '사전 임대율')])
        self.assertEqual(self.figs('월 전기세·안전관리비 약 400만원(미도입 육묘장 대비 약 270만원 적음)'), [('약 270', '만 원', '', '전기세·안전관리비')])

    def test_product_specs_lab_results_and_site_sizes_are_not_results(self):
        for line in ('미세먼지 배출 99.999% 차단', '4K·DCI-P3 100% 색재현', '최대 100,000시간 사용 가능', '에어컨 단독 대비 에너지 최대 40% 절감(자사 시험)',
                     '1Way 무풍 운전 시 일반 운전 대비 전력 최대 61% 절감(자사 실험치)', '영하 25℃에서 난방 성능 100% 유지', '일평균 최소 2-300명 방문 매장 운영',
                     '그랜드볼룸 최대 1,800명 수용', '35℃ 출수 시 소비전력 대비 약 4.9배 난방 에너지(12kW 삼상 기준)', '세탁 36분·건조 45분(표준 코스)',
                     '월 37만명 이상 방문', '기존 4way 대비 유량 25% 증가', 'IER 시리즈 무게 IF-H 대비 약 7% 감소', '투자비 회수 5~8년 예상', '득묘 생산성 크게 향상'):
            self.assertEqual(self.figs(line), [], line)

    def test_a_case_counts_when_it_has_a_result(self):
        from app.api.poc import mi_flow
        self.assertEqual({c: len(mi_flow.case_figures(MI['cases'][c])) for c in CASES}, {'4': 2, '9': 1, '111': 1, '3310': 1, '2719': 0})


def _fact(i, metric, value, unit, quote, period='2024'):
    return {'id': f'f{i}', 'metric': metric, 'value': value, 'unit': unit, 'disp': [value, unit], 'period': period, 'quote': quote, 'src': 's1', 'tier': 1, 'scope': 'market', 'topic': 't1'}


def _trend(i, keyword, quote):
    return {'id': f't{i}', 'keyword': keyword, 'statement': quote, 'quote': quote, 'src': 's1', 'tier': 1, 'scope': 'market', 'topic': 'p1'}


def _share(subject, items, quote):
    return {'id': 'h1', 'subject': subject, 'period': '2024', 'src': 's1', 'tier': 1, 'scope': 'market', 'topic': 't1', 'quote': quote,
            'items': [{'label': a, 'value': str(b), 'num': float(b)} for a, b in items]}


def _pack(facts=(), trends=(), shares=()):
    return {'ok': True, 'sources': [{'id': 's1', 'title': '조사', 'url': 'https://example.go.kr/1', 'host': 'example.go.kr', 'published': '2025-03-02', 'tier': 1}],
            'facts': list(facts), 'trends': list(trends), 'shares': list(shares), 'series': []}


class ResearchPlacementTest(unittest.TestCase):
    """검증한 근거를 장의 칸에 거는 일 — 값은 근거 그대로이고, 그 값 곁의 이름 · 날짜 · 머리말(고정 「지금」 · 「기한」 · 「이용자 구성」)과도 맞아야 한다.
    근거의 낱말 하나(고객 · 비중 · 20XX년)로 자리를 정하던 때는 「소비자 물가 상승률」이 기대 수준에, 2021년 통계가 「지금」에, 「2025년 100인 미만」이
    2025.10 으로 섰다(2026-12-14 검토)."""

    def values(self, f, pack, today=(2025, 6)):
        import datetime
        from unittest.mock import patch
        from app.api.poc import mi_flow
        with patch.object(mi_flow, '_today', lambda: datetime.date(today[0], today[1], 1)):
            return mi_flow.research_values(pack, f, {**mi_flow.spec(f), '_f': f}, set())

    POLICY = (_trend(1, '키오스크 접근성 의무', '2021년 1월 개정된 장애인차별금지법에 따라 2026년 1월 28일부터 기존 키오스크에도 접근성 의무가 적용된다'),
              _trend(2, '무인정보단말기 고시', '2025년 100인 미만 사업장까지 무인정보단말기 접근성 고시 적용이 시행된다'),
              _trend(3, '개인정보 기준 강화', '2024년 3개 부처가 합동으로 개인정보 보호법 시행령 개정을 예고했다'))

    def test_a_deadline_is_the_date_the_duty_starts_and_a_month_is_a_month(self):
        from app.api.poc import mi_flow
        self.assertEqual([d for d, _ in mi_flow.dates_in('2021년 1월 개정된 법에 따라 2026년 1월 28일부터 의무')], ['2021.01', '2026.01'])
        self.assertEqual([d for d, _ in mi_flow.dates_in('2025년 100인 미만 사업장까지 · 2024년 3개 부처 · 2024.13')], ['2025', '2024'])
        v, ev, _ = self.values('L_TOC_MI51', _pack(trends=self.POLICY))
        self.assertEqual(v.get('hd'), '2026.01')                               # 의무가 시작되는 날(「2021년 1월 개정」이 아니다)
        self.assertEqual([v.get('md0'), v.get('md1')], ['2024', '2025'])        # 연혁: 지난 일, 오래된 것부터(「100인」 · 「3개」는 달이 아니다)
        self.assertTrue(ev.get('hd'))

    def test_a_date_that_has_passed_is_not_a_coming_deadline(self):
        v, _, _ = self.values('L_TOC_MI51', _pack(trends=self.POLICY), today=(2026, 12))
        self.assertNotIn('hd', v)

    def test_law_names_are_read_from_the_quote(self):
        from app.api.poc import mi_flow
        self.assertEqual(mi_flow.law_name(self.POLICY[0]), '장애인차별금지법')
        self.assertEqual(mi_flow.law_name(self.POLICY[1]), '무인정보단말기 접근성 고시')
        self.assertEqual(mi_flow.law_name(self.POLICY[2]), '개인정보 보호법 시행령')
        self.assertEqual(mi_flow.law_name(_trend(9, '모듈러', '모듈러 공법으로 시공 방법을 바꿨다')), '')
        rule = _trend(4, '접근성 기준', '무인정보단말기 접근성 고시는 화면 높이와 음성 안내를 요구한다')   # (날짜 없는 근거 — 정책 카드로 간다)
        v, _, _ = self.values('L_TOC_MI51', _pack(trends=[*self.POLICY, rule]))
        self.assertEqual(v.get('p0l'), '정책 ① · 무인정보단말기 접근성 고시')

    def test_user_figures_go_where_their_meaning_fits(self):
        facts = (_fact(1, '방한 외래 관광객 수', '1,637', '만 명', '2024년 방한 외래 관광객은 1,637만 명으로 집계됐다'),
                 _fact(2, '카페 방문 고객 1회 결제액', '8,700', '원', '카페 방문 고객의 1회 평균 결제액은 8,700원이었다'),
                 _fact(3, '소비자 물가 상승률', '2.3', '%', '소비자 물가 상승률은 2.3%였다'),
                 _fact(4, '모바일 주문 선호 응답', '64', '%', '카페 이용 고객의 64%가 모바일 주문을 선호한다고 응답했다'))
        channels = _share('카페 이용 고객 주문 채널', [('매장 키오스크', 52), ('모바일 앱', 31), ('직원 대면', 17)], '카페 이용 고객의 주문 채널은 매장 키오스크 52%, 모바일 앱 31%, 직원 대면 17%였다')
        v, _, _ = self.values('L_TOC_MI61', _pack(facts=facts, shares=[channels]))
        self.assertEqual((v.get('bv'), v.get('bu')), ('8,700', '원'))             # 행동 지표: 이용 행동의 수치(관광객 수 · 물가는 행동이 아니다)
        self.assertEqual((v.get('ev0'), v.get('eu0')), ('64', '%'))               # 기대 수준: 선호 · 기대를 물은 수치
        self.assertNotIn('ev1', v)
        self.assertNotIn('gs0', v)                                                # 주문 채널 비중은 「이용자 유형」의 구성이 아니다
        ages = _share('카페 방문객 연령대 구성', [('20대', 41), ('30대', 33), ('40대 이상', 26)], '카페 방문객은 20대 41%, 30대 33%, 40대 이상 26%로 구성됐다')
        v, ev, _ = self.values('L_TOC_MI61', _pack(facts=facts, shares=[ages]))
        self.assertEqual([v.get(f'gs{k}') for k in range(3)], ['41%', '33%', '26%'])   # 장의 칸이 「41%」 꼴이다
        self.assertEqual(v.get('gn0'), '20대')                                    # 비중의 이름은 근거의 이름 그대로(모델이 따로 짓지 않는다)
        self.assertTrue(v.get('gn2') and v['gn2'] in '40대 이상')

    def test_now_is_a_recent_adoption_figure_and_the_forecast_a_later_year(self):
        v, _, _ = self.values('L_TOC_MI41', _pack(facts=[_fact(1, '1인 가구 비중', '33.4', '%', '2021년 1인 가구 비중은 33.4%였다', '2021')]))
        self.assertNotIn('nv', v)                                                 # 「비중」은 도입률이 아니다
        old = _fact(1, '외식업 키오스크 도입률', '12', '%', '2019년 외식업 키오스크 도입률은 12%였다', '2019')
        self.assertNotIn('nv', self.values('L_TOC_MI41', _pack(facts=[old]))[0])   # 「지금」 아래에 오래된 해의 수치는 서지 않는다
        now = _fact(2, '외식업 키오스크 도입률', '38', '%', '2024년 외식업 키오스크 도입률은 38%였다', '2024')
        ahead = _fact(3, '외식업 키오스크 도입률 전망', '55', '%', '2028년에는 외식업 키오스크 도입률이 55%에 이를 전망이다', '2028')
        past = _fact(4, '키오스크 도입률 전망', '30', '%', '2022년에는 도입률이 30%에 이를 전망이었다', '2022')
        v, _, _ = self.values('L_TOC_MI41', _pack(facts=[now, past, ahead]))
        self.assertEqual((v.get('nv'), v.get('lv')), ('38', '55'))                # 전망은 앞으로 올 해의 수치


class StatedTextTest(unittest.TestCase):
    """고객이 쓴 것 — 첨부 파일의 뒤쪽(2,500자 너머)에 적힌 숫자 · 문장도 고객이 쓴 것이다. 프롬프트에 싣는 글은 파일마다 2,500자에서 끊지만,
    「고객이 적은 숫자인가 · 요구서에 있는 문장인가」를 보는 쪽까지 그 끊은 글을 봐서 뒤쪽의 참 숫자가 지워졌다(2026-12-14 검토)."""

    def test_everything_the_customer_attached_counts_as_stated(self):
        from composer import context
        body = '가' * 2800 + ' 전국 매장은 437곳이며 “아침마다 줄이 문 밖까지 선다”고 한다.'
        inp = {'title': '메뉴보드', 'customer': 'A 커피', 'free_text': '', 'keymen': [], 'note': '', 'files': [{'name': 'rfp.txt', 'text': body}]}
        self.assertNotIn('437곳', context.requirement_text(inp))            # 프롬프트용(짧게)
        full = context.requirement_text(inp, 100000)                         # 「고객이 쓴 것 모두」
        self.assertIn('437곳', full)
        self.assertIn('아침마다 줄이 문 밖까지 선다', full)


class PictureTest(unittest.TestCase):
    def test_a_person_slot_shows_someone_of_this_industry_and_this_slot(self):
        """3-1 의 인물은 불편 · 기다림(명세 want 'pc') — 견본 한 사람이 모든 제안서에 서지 않고, 이 업종 · 이 칸에 맞는 연출에서 고른다(2026-12-24)"""
        from app.api import mi_people
        out, part, _, _ = run(['L_TOC_MI31'])
        x = sheet(part, 'L_TOC_MI31')
        im = MI_SPEC['L_TOC_MI31']['imgs']['cut']
        pid, body = mi_people.person_of(base._STATE['pictures'].norm_src(x['ov']['img'].get(str(im['i']))))
        p = mi_people.person(pid)
        self.assertEqual(body, 'full')
        self.assertTrue(set(p['kinds']) & set(im['want']) and mi_people.industry_fit(p, 'fb_cafe'), p)
        self.assertEqual(x['agent']['mi']['people'], {'cut': pid})   # 흐름 기록에 남는다

    def test_a_person_slot_takes_only_a_person_file_of_its_own_kind(self):
        """인물 칸은 사진 칸과 다른 종류다(사용자 지시 2026-12-14) — 전신 칸에는 people/full, 상반신 칸에는 people/upper 의 그림만.
        예전 주소(전신 · 상반신이 한 폴더이던 때) · 다른 종류의 파일이 견본으로 와도 같은 사람의 맞는 파일로 바로잡는다. 사진으로는 바꾸지 않는다."""
        from app.api.poc import mi_flow
        self.assertEqual(mi_flow.person_src('/assets/mi/people/cut-ht_guest.webp', 'upper'), '/assets/mi/people/upper/ht_guest.webp')
        self.assertEqual(mi_flow.person_src({'src': '/assets/mi/people/upper/barista.webp', 'fit': 'contain'}, 'full'), '/assets/mi/people/full/barista.webp')
        self.assertEqual(mi_flow.person_src('/assets/mi/people/person-cu_family.webp', 'upper'), '/assets/mi/people/full/cu_family.webp', '상반신 파일이 없는 사람은 전신 파일')
        self.assertEqual(mi_flow.person_src('/assets/mi/people/upper/home.webp', 'upper'), '/assets/mi/people/upper/home.webp', '목록에서 뺀 상반신도 저장된 제안서의 것은 그대로')
        self.assertEqual(mi_flow.person_src('img/ph/fb-counter-menu.jpg', 'upper'), 'img/ph/fb-counter-menu.jpg', '인물 자산이 아니면 그대로')
        # 장마다: 명세의 인물 칸 = 라이브러리의 person 칸 = 칸 모드 person, 견본 그림은 그 종류의 폴더
        for f, sp in MI_SPEC.items():
            L = MI['layouts'][f]
            kinds = {str(im['i']): im['kind'] for im in L['images']}
            for n, im in sp['imgs'].items():
                k = str(im['i'])
                self.assertEqual(kinds[k] == 'person', bool(im.get('body')), f'{f} {n}')
                if im.get('body'):
                    self.assertEqual(im['src'], {'full': 'HF', 'upper': 'HU'}[im['body']], f'{f} {n}')
                    self.assertEqual((L['modes'].get('img') or {}).get(k), 'person', f'{f} {n}: 칸 모드')
                    sample = next(x['sample'] for x in L['images'] if str(x['i']) == k)
                    self.assertIn(f"/assets/mi/people/{im['body']}/", sample, f'{f} {n}')
        # 구성 결과: 예전 주소 · 다른 종류의 견본이 와도 그 칸 종류의 인물, 사진으로 바뀌지 않는다
        sheets = {x['f']: x for x in MI['sheets']['fb_cafe']}
        saved = copy.deepcopy(sheets['L_TOC_MI13']['img'])
        np = str(MI_SPEC['L_TOC_MI13']['imgs']['np']['i'])
        try:
            sheets['L_TOC_MI13']['img'][np] = {'src': '/assets/mi/people/person-barista.webp', 'fit': 'cover', 'keep': True}   # 예전 주소(전신 파일) · 상반신 칸
            out, part, _, _ = run(['L_TOC_MI13'])
        finally:
            sheets['L_TOC_MI13']['img'] = saved
        x = sheet(part, 'L_TOC_MI13')
        self.assertTrue(base._STATE['pictures'].norm_src(x['ov']['img'].get(np)).startswith('/assets/mi/people/upper/'))


class GroundedEngineTest(unittest.TestCase):
    def test_the_production_engine_carries_the_mi_flow_outermost(self):
        engine = base.compose._auto(grounded=True)
        self.assertTrue(getattr(engine, '_mi_flow', False))
        self.assertTrue(engine.CUSTOMER_FIGURES['L_TOC_MI12'].fullmatch('k0v'))
        self.assertIn('mi_flow', engine.fill_part_text.__code__.co_filename, '파트 검토 · 다시 쓰기 뒤에 빈 줄 · 출처 줄을 정한다')
        self.assertIn('mi_flow', engine.compose_part.__code__.co_filename, '흐름 규칙(preserve · enforce) 뒤에 장을 빼거나 바꾼다')


MI_SPEC = json.loads((HERE.parents[1] / 'app' / 'data' / 'mi_layouts.json').read_text(encoding='utf-8'))['layouts']

if __name__ == '__main__':
    unittest.main()
