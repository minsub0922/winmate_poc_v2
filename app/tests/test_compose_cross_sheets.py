"""제품 제안 (CV) 파트 — 크로스 버티컬(사용자 지시 2026-12-08: "복합단지 라던지 백화점,병원,호텔 이런 업종이 한번에 있는 경우 … 제품 제안(CV) 파트 …
버티컬 조감도 → 버티컬별 제안(왼쪽 건물 투시도 · 우측 공간별 제품 + 공간별 key message)").

이 파트는 앱이 조립해 보낸다(고객이 고른 제품을 버티컬의 공간에 놓고 key message 까지 써서 — app/web/src/services/cross-vertical.js).
서버 구성기는 받은 그대로 쓴다(fixed_content.json "assembled"): 글을 다시 쓰지 않고, 그림을 다시 고르지 않고(같은 제품 컷이 여러 공간에 되풀이돼도),
같은 레이아웃이 여러 장이어도 빼지 않으며, 쪽 번호 · 장 번호 · 꼬리말만 덱에 맞춘다. 그러면서도 내용 고정 목록(앱의 자물쇠)에는 들지 않는다.

offline — test_compose_auto 의 fixture library 와 fake provider 를 그대로 쓰고, 새 장(L_TOC_CVBIRD_2–4 · L_TOC_CVPROP_<T|S|W><공간 수> — 그림 모양 × 공간 수, 실제로 나오는 10장)을
목차 장 생성기(build/toc/layouts.py)에서 만들어 그 library 에 더한다.
"""
import copy
import importlib.util
import json
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1].parent
HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location('test_compose_auto_base_cv', HERE / 'test_compose_auto.py')
base = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(base)

NEW = [f'L_TOC_CVBIRD_{n}' for n in (2, 3, 4)] + [f'L_TOC_CVPROP_{sh}{k}' for sh, ks in (('T', (4, 5)), ('S', (3, 4, 5, 6)), ('W', (2, 3, 4, 5))) for k in ks]


def _generated():
    gen = str(ROOT / 'build' / 'toc')
    sys.path.insert(0, gen)
    try:
        for m in ('layouts', 'base', 'typed'):
            sys.modules.pop(m, None)
        import layouts
        M, H, S = layouts.build()
        return {m['f']: (m, H[m['f']], S[m['f']]) for m in M if m['f'] in NEW}
    finally:
        sys.path.remove(gen)
        for m in ('layouts', 'base', 'typed'):
            sys.modules.pop(m, None)


MADE = {}


def setUpModule():
    base.setUpModule()
    S = base._STATE
    MADE.update(_generated())
    lib = S['data']['library']
    lib['layouts'].update(S['library'].build_layouts({'layouts': [m for m, _, _ in MADE.values()]}, {f: h for f, (_, h, _) in MADE.items()}))
    for f, (_, _, slots) in MADE.items():
        lib['toc_slots'][f] = slots
        # 실제 라이브러리는 정리한 HTML(layout_cleanup.js — 바닥 구분선 아래의 로고 · 덱 이름 · CONFIDENTIAL 을 걷는다)로 만든다: 바닥글 칸은 장의 글 칸에 없다
        lib['layouts'][f]['texts'] = [t for t in lib['layouts'][f]['texts'] if t['i'] not in (slots['t']['logo'], slots['t']['foot'], slots['t']['conf'])]
    for cache in (S['pictures']._VX, S['pictures']._PIDX, S['pictures']._IDX, S['fill']._IDX, S['fill']._BRAND):
        cache.clear()


def tearDownModule():
    base.tearDownModule()


SITE = 'u:site-abc'
CUT_A, CUT_B = 'img/prod/g00.json#25', 'img/prod/g07.json#156'   # 같은 컷이 여러 공간에 되풀이된다
MESSAGES = ['로비에 들어서면 오늘의 안내가 먼저 보입니다.', '객실마다 직바람 없이 쾌적하게 머뭅니다.', '진료 대기 순서를 화면으로 바로 확인합니다.']


def sheet(f, values, images):
    """a sheet as the app sends it — cells by name (칸 이름 → 번호는 생성기의 TOC_SLOTS)"""
    S = MADE[f][2]
    return {'f': f, 'role': '', 't': {str(S['t'][k]): v for k, v in values.items()}, 'img': {str(S['img'][k]): v for k, v in images.items()}}


def cross_part():
    """간지 + 버티컬 조감도(버티컬 2곳) + 버티컬별 제안 두 장(같은 레이아웃 L_TOC_CVPROP_W2 를 두 번 — 공간 2곳짜리 장)"""
    d = base._STATE['data']
    space = next(p for p in d['body']['parts'] if p.get('toc') == 'space')
    div = copy.deepcopy(space['exemplar'][0])
    div['f'] = 'L_VS_DIV_R3'
    div['t'].update({'2': '버티컬별 제안', '3': '2개 버티컬 — 버티컬마다 건물 한 채, 공간마다 놓이는 제품', '6': '버티컬 조감도', '7': '11', '9': '비즈니스 호텔', '10': '12', '12': '중소 병원', '13': '13'})
    cut = lambda src, name: {'src': src, 'fit': 'contain', 'keep': True, 'name': name}
    blank = {'src': '/assets/toc/icons/blank.png', 'fit': 'contain'}   # 제품이 없는 칸 — 앱은 keep 없이 보내 칸을 자리째 비운다(toc_templates.js sheet().drop)
    bird = sheet('L_TOC_CVBIRD_2', {'eb': '03 · 버티컬별 제안 · 버티컬 조감도', 'title': 'A 복합단지 — 버티컬 2곳 · 공간 3곳', 'v0': '비즈니스 호텔', 'v0c': '2곳', 'v0s': '로비·프런트, 객실',
                                    'v1': '중소 병원', 'v1c': '1곳', 'v1s': '로비·원무', 'foot': 'A 복합단지 · 기본 제안서', 'conf': 'CONFIDENTIAL · 11'},
                 {'img': {'src': SITE, 'fit': 'contain', 'keep': True}})
    hotel = sheet('L_TOC_CVPROP_W2', {'eb': '03 · 버티컬별 제안 · 01', 'title': '비즈니스 호텔 — 공간마다 놓이는 제품', 'v': '버티컬 1 · 비즈니스 호텔',
                                     'n0': '1', 's0': '로비·프런트', 'm0': MESSAGES[0], 'pn0_0': '스마트 사이니지 QM55C', 'pn0_1': '컬러 이페이퍼', 'pn0_2': '', 'pn0_3': '',
                                     'n1': '2', 's1': '객실', 'm1': MESSAGES[1], 'pn1_0': '스마트 사이니지 QM55C', 'pn1_1': '', 'pn1_2': '', 'pn1_3': '',
                                     'foot': 'A 복합단지 · 기본 제안서', 'conf': 'CONFIDENTIAL · 12'},
                  {'img': {'src': '/assets/vertical-cv/ht_mid.cut.webp', 'fit': 'contain', 'keep': True}, 'p0_0': cut(CUT_B, '스마트 사이니지 QM55C'), 'p0_1': cut(CUT_A, '컬러 이페이퍼'), 'p0_2': blank, 'p0_3': blank,
                   'p1_0': cut(CUT_B, '스마트 사이니지 QM55C'), 'p1_1': blank, 'p1_2': blank, 'p1_3': blank})
    clinic = sheet('L_TOC_CVPROP_W2', {'eb': '03 · 버티컬별 제안 · 02', 'title': '중소 병원 — 공간마다 놓이는 제품', 'v': '버티컬 2 · 중소 병원',
                                      'n0': '1', 's0': '로비·원무', 'm0': MESSAGES[2], 'pn0_0': '스마트 사이니지 QM55C', 'pn0_1': '', 'pn0_2': '', 'pn0_3': '',
                                      'n1': '', 's1': '', 'm1': '', 'pn1_0': '', 'pn1_1': '', 'pn1_2': '', 'pn1_3': '',
                                      'foot': 'A 복합단지 · 기본 제안서', 'conf': 'CONFIDENTIAL · 13'},
                   {'img': {'src': '/assets/vertical-cv/md_hospital.cut.webp', 'fit': 'contain', 'keep': True}, 'p0_0': cut(CUT_B, '스마트 사이니지 QM55C'), 'p0_1': blank, 'p0_2': blank, 'p0_3': blank,
                    'p1_0': blank, 'p1_1': blank, 'p1_2': blank, 'p1_3': blank})
    return {'id': 'x_cv', 'type': 'products', 'name': '제품 제안 (CV)', 'toc': 'spacecv', 'goal': '', 'items': [], 'deck': False, 'src': None, 'layout_candidates': [],
            'exemplar': [div, bird, hotel, clinic]}


class Recording(base.Provider):
    def __init__(self):
        super().__init__()
        self.prompts = []

    def generate_json(self, *, stage, user=None, **kw):
        self.prompts.append(str(user or ''))
        return super().generate_json(stage=stage, user=user, **kw)


def compose_with(engine=None, parts=('s_cafe_std_0', 's_cafe_std_1', 's_cafe_std_2')):
    pr, body = base.request(parts=list(parts))
    part = cross_part()
    body['parts'].append(part)
    body['space_plan'] = None            # 크로스 버티컬 제안은 한 버티컬의 공간 구성을 보내지 않아도 된다
    body['template'] = {**body['template'], 'id': 'basiccv', 'name': '기본 제안 (CV)', 'cross': ['ht_mid', 'md_hospital']}
    pr['parts'].append({'id': part['id'], 'type': part['type'], 'name': part['name'], 'items': [], 'deck': False, 'layouts': []})
    rec = Recording()
    if engine is None:
        out, job = base.run_req(pr, body, provider=rec)
    else:
        import types
        job = base.Job()
        out = base.compose.run_auto(job, pr, base.compose._auto_body(body), types.SimpleNamespace(provider=rec), engine=engine)
    return out, part, rec


def T(x, name):
    return x['ov']['t'].get(str(MADE[x['f']][2]['t'][name]))


def I(x, name):
    return (x['ov']['img'].get(str(MADE[x['f']][2]['img'][name])) or {})


class CrossPartTest(unittest.TestCase):
    def check(self, out, sent, rec):
        got = next(p for p in out['app_parts'] if p['id'] == 'x_cv')['layouts']
        self.assertEqual([x['f'] for x in got], [x['f'] for x in sent['exemplar']], '보낸 장 그대로 · 같은 레이아웃이 두 번이어도 빼지 않는다')
        div, bird, hotel, clinic = got
        # 버티컬 조감도 — 그림(앱이 그려 올린 것) · 버티컬 이름 · 공간 수 · 공간 목록 그대로
        self.assertEqual(I(bird, 'img').get('src'), SITE)
        self.assertFalse(I(bird, 'img').get('hidden'))
        self.assertEqual([T(bird, k) for k in ('title', 'v0', 'v0c', 'v0s', 'v1', 'v1c', 'v1s')],
                         ['A 복합단지 — 버티컬 2곳 · 공간 3곳', '비즈니스 호텔', '2곳', '로비·프런트, 객실', '중소 병원', '1곳', '로비·원무'])
        # 버티컬별 제안 — 건물 투시도 · 공간 번호 · 이름 · key message · 제품 이름 · 컷 그대로(같은 컷이 되풀이돼도 숨기지 않는다)
        self.assertEqual(I(hotel, 'img').get('src'), '/assets/vertical-cv/ht_mid.cut.webp')
        self.assertEqual(I(clinic, 'img').get('src'), '/assets/vertical-cv/md_hospital.cut.webp')
        self.assertEqual([T(hotel, 'm0'), T(hotel, 'm1'), T(clinic, 'm0')], MESSAGES, 'key message 는 앱이 쓴 그대로 — 서버가 다시 쓰지 않는다')
        self.assertEqual([T(hotel, k) for k in ('v', 'n0', 's0', 'pn0_0', 'pn0_1', 'n1', 's1', 'pn1_0')],
                         ['버티컬 1 · 비즈니스 호텔', '1', '로비·프런트', '스마트 사이니지 QM55C', '컬러 이페이퍼', '2', '객실', '스마트 사이니지 QM55C'])
        for x, key in ((hotel, 'p0_0'), (hotel, 'p0_1'), (hotel, 'p1_0'), (clinic, 'p0_0')):
            self.assertFalse(I(x, key).get('hidden'), f'{x["f"]} {key} 숨기지 않는다')
        self.assertEqual([I(hotel, 'p0_0').get('src'), I(hotel, 'p1_0').get('src'), I(clinic, 'p0_0').get('src')], [CUT_B, CUT_B, CUT_B], '같은 제품 컷이 세 공간에')
        self.assertEqual(I(hotel, 'p0_1').get('src'), CUT_A)
        # 빈 칸은 빈 채로 — 자리표시도, 지어낸 글도 없다
        self.assertEqual([T(clinic, k) for k in ('n1', 's1', 'm1', 'pn1_0')], ['', '', '', ''])
        for x in got:
            for v in x['ov']['t'].values():
                self.assertNotRegex(str(v), r'\[0+\]|확인 필요')
        # 쪽 번호가 덱을 따라 이어진다 · 장 번호(눈썹)는 이 덱에서의 이 파트 차례
        pages = [int(re.search(r'CONFIDENTIAL · (\d+)$', next(v for v in x['ov']['t'].values() if isinstance(v, str) and v.startswith('CONFIDENTIAL'))).group(1)) for x in got]
        self.assertEqual(pages, list(range(pages[0], pages[0] + 4)))
        self.assertEqual([T(x, 'conf') for x in got[1:]], [f'CONFIDENTIAL · {n}' for n in pages[1:]])
        self.assertEqual(len({T(x, 'foot') for x in got[1:]}), 1, '꼬리말(덱 이름)은 모든 장이 같다')
        # 장 번호는 이 덱에서의 차례 · 파트 이름은 Storyboard 의 이름(다른 파트와 같은 규칙) · 장 차례(01 · 02)는 앱이 매긴 그대로
        no = T(bird, 'eb')[:2]
        self.assertRegex(no, r'^\d{2}$')
        self.assertEqual([T(bird, 'eb'), T(hotel, 'eb'), T(clinic, 'eb')], [f'{no} · 제품 제안 (CV) · 버티컬 조감도', f'{no} · 제품 제안 (CV) · 01', f'{no} · 제품 제안 (CV) · 02'])
        self.assertEqual(div['ov']['t']['1'][:2], no, '간지의 장 번호도 같다')
        # 이 파트의 글은 모델에게 쓰게 하지 않는다(글쓰기 질문에 이 파트의 장이 없다)
        self.assertFalse(any(MESSAGES[0] in p or '버티컬 1 · 비즈니스 호텔' in p for p in rec.prompts), '앱이 조립한 장을 모델에게 다시 쓰게 하지 않는다')
        self.assertEqual(next(p for p in out['app_parts'] if p['id'] == 'x_cv').get('notes') or [], [])

    def test_the_part_comes_back_as_sent(self):
        out, sent, rec = compose_with()
        self.check(out, sent, rec)

    def test_the_app_hooks_leave_the_part_alone(self):
        """production runs the grounded engine (requirement coverage · admin flow order · part orchestrator) on top of this one —
        its hooks ask the same rules: the part owns no requirement, and its sheets are a legal flow however many verticals there are"""
        from app.api.poc import compose_grounding as g
        engine = base.compose._auto(grounded=True)
        part = cross_part()
        self.assertTrue(engine.fixed_part(part), '운영 엔진도 받은 그대로 쓰는 파트로 본다')
        self.assertEqual(g.candidates(engine, part), [], '다른 레이아웃 후보를 찾지 않는다')
        self.assertEqual([g.flow_family(engine, x['f']) for x in part['exemplar']], ['divider', 'cross_bird', 'cross_prop', 'cross_prop'])
        self.assertIn('cross_prop', g.REPEATED_STEPS)
        # 버티컬별 제안이 견본보다 많아도(버티컬 넷 · 층 묶음 둘씩) 흐름을 어기지 않는다 — 같은 순서의 같은 장이다
        many = [{'f': 'L_VS_DIV_R5'}, {'f': 'L_TOC_CVBIRD_2'}] + [{'f': f} for f in ('L_TOC_CVPROP_T4', 'L_TOC_CVPROP_S6', 'L_TOC_CVPROP_W3', 'L_TOC_CVPROP_W2', 'L_TOC_CVPROP_T5')]
        self.assertEqual(len(g.enforce_flow(engine, part, many)), len(many))
        with self.assertRaises(ValueError):   # 버티컬 조감도가 두 장이거나 순서가 뒤집히면 어긴 것이다
            g.enforce_flow(engine, part, [{'f': 'L_VS_DIV_R3'}, {'f': 'L_TOC_CVPROP_W2'}, {'f': 'L_TOC_CVBIRD_2'}])

    def test_rules(self):
        auto = base._STATE['auto']
        rules = json.loads((ROOT / 'app/web/src/domain/templates/fixed_content.json').read_text(encoding='utf-8'))
        # 앱이 조립한 파트 · 장 — 서버는 받은 그대로 쓰지만 내용 고정 목록(앱의 자물쇠 · 요소별 AI 채우기 금지)에는 들지 않는다
        self.assertEqual(set(auto.ASSEMBLED_TOCS), set(rules['assembled']['parts']), 'spacecv')
        self.assertNotIn('spacecv', rules['parts'])
        self.assertNotIn('spacecv', auto.FIXED_TOCS)
        self.assertTrue(auto.fixed_part({'toc': 'spacecv', 'type': 'products'}))
        self.assertFalse(auto.fixed_part({'toc': 'space', 'type': 'products'}))
        for f in NEW:
            self.assertTrue(auto.assembled_sheet(f) and auto.fixed_sheet(f), f)
            self.assertFalse(any(re.search(r, f) for r in rules['sheets']), f + ' 는 내용 고정 장이 아니다')
        for f in ('L_TOC_SCN_S3', 'L_VS_SPACE_P3', 'L_VS_BIRD_S3', 'L_TOC_CVPROP_', 'L_TOC_CVPROP_4', 'L_TOC_CVPROP_X4', 'L_TOC_CVBIRD_10X'):  # 예전 장 이름(L_TOC_CVPROP_<k>)은 없다
            self.assertFalse(auto.assembled_sheet(f), f)
        self.assertTrue(all(auto.REPEATABLE.match(f) for f in NEW if 'CVPROP' in f), '버티컬마다 한 장 — 같은 장이 여러 번')

    def test_library(self):
        """the new sheets are in the app's layout module, with cell modes (이름 · 번호 · 공간 목록은 고정, 제품 이름 · 컷은 제품 칸)"""
        text = (ROOT / 'app/web/src/domain/templates/toc_layouts.js').read_text(encoding='utf-8')
        modes = json.loads((ROOT / 'app/web/src/domain/templates/slot_modes.json').read_text(encoding='utf-8'))['layouts']
        for f in NEW:
            self.assertIn(f'"{f}"', text, f)
            self.assertIn(f, modes, f)
            self.assertEqual(modes[f]['lock'], 'mostly', f)
            self.assertEqual(modes[f]['section'], [0], f)
            S = MADE[f][2]
            if 'CVPROP' in f:
                k = int(f[-1])
                self.assertEqual(modes[f]['product'], sorted(S['t'][f'pn{i}_{j}'] for i in range(k) for j in range(4)), f)
                self.assertEqual(modes[f]['img']['product'], sorted(S['img'][f'p{i}_{j}'] for i in range(k) for j in range(4)), f)
                ai = [S['t']['title']] + [S['t'][f'm{i}'] for i in range(k)]
                self.assertFalse(set(ai) & set(modes[f]['fixed'] + modes[f]['product']), f + ' — 제목 · key message 는 AI 가 쓸 수 있는 칸')
            # 그림 칸의 종류: 조감도 · 건물 투시도는 plan(앱이 사진으로 바꾸지 않는다)
            html = MADE[f][1]
            self.assertRegex(html, r'data-img="0" data-kind="plan"', f)


if __name__ == '__main__':
    unittest.main()
