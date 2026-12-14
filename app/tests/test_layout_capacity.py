"""글 칸의 실측 용량(app/api/layout_capacity.py · app/data/layout_capacity.json — build/toc/mi_capacity.mjs 가 잰다).

서버 구성기는 화면을 보지 않는다 — 칸 길이 한도가 어림값이던 때는 글 칸 339개 가운데 91칸이 실제 칸보다 길게 허용됐다(2026-12-14 검토).
이제 시장 분석 (MI) 장은 칸마다 잰 값이 한도다: 쓰는 모델에게 주는 글자 수 · 「이 글이 들어가는가」 판정 · 마지막 줄이기.
  app/.venv/bin/python -m pytest app/tests/test_layout_capacity.py -q
"""
import json
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app.api import layout_capacity as cap  # noqa: E402

SPEC = json.loads((ROOT / 'app/data/mi_layouts.json').read_text(encoding='utf-8'))['layouts']
FIXTURE = json.loads((ROOT / 'app/tests/fixtures/mi_flow.json').read_text(encoding='utf-8'))


def plain(v) -> str:
    v = v.get('html', '') if isinstance(v, dict) else str(v or '')
    return re.sub(r'<(?!br)[^>]+>', '', v)


class MeasuredTest(unittest.TestCase):
    def test_every_fill_cell_of_the_mi_sheets_has_a_measured_capacity(self):
        missing = [f'{f}.{n}' for f, sp in SPEC.items() for n, c in sp['cells'].items()
                   if c['src'] not in ('F', 'S') and n != 'conf' and cap.cell(f, c['i']) is None]
        self.assertEqual(missing, [])
        self.assertIsNone(cap.cell('L_NOT_MEASURED', 1), '재지 않은 레이아웃은 값이 없다(구성기는 어림값을 쓴다)')

    def test_width_counts_hangul_as_one_and_narrow_glyphs_as_less(self):
        self.assertEqual(cap.width('가나다'), 3)
        self.assertLess(cap.width('1,200'), 3.5)
        self.assertLess(cap.width('abc'), cap.width('가나다'))
        self.assertGreater(cap.width('가 나'), 2)
        self.assertEqual(cap.width(''), 0)

    def test_the_samples_the_sheets_were_drawn_with_fit_their_own_cells(self):
        """재는 모델이 실제 화면과 맞는가 — 호텔(장에 구운 글) · 카페 견본은 화면에서 잘리지 않는 글이다(mi-person-areas-ui 가 본다)"""
        bad = []
        for f, entry in FIXTURE['layouts'].items():
            baked = {str(t['i']): t.get('text') or '' for t in entry['texts'] if not t.get('img')}
            for vid in FIXTURE['sheets']:
                over = next((x for x in FIXTURE['sheets'][vid] if x['f'] == f), None)
                if over is None:
                    continue
                values = {**baked, **{k: plain(v) for k, v in (over.get('t') or {}).items()}}
                for k, v in values.items():
                    if cap.cell(f, k) is not None and v.strip() and cap.fits(f, k, v, values) is False:
                        bad.append((vid, f, k, v, cap.cell(f, k)))
        self.assertEqual(bad, [])


class FitTest(unittest.TestCase):
    F = 'L_TOC_MI13'

    def i(self, name):
        return SPEC[self.F]['cells'][name]['i']

    def test_a_one_line_cell_holds_what_its_measured_width_holds(self):
        per = cap.cell(self.F, self.i('ov0'))[0]
        self.assertTrue(cap.fits(self.F, self.i('ov0'), '가' * int(per)))
        self.assertFalse(cap.fits(self.F, self.i('ov0'), '가' * (int(per) + 2)))
        self.assertTrue(cap.fits(self.F, self.i('ov0'), ('가나다 ' * 40).strip()[:int(per) + 2]), '공백이 있는 글은 같은 글자 수라도 더 좁다')

    def test_cells_of_one_row_share_its_width(self):
        """같은 줄의 알약 셋 — 한 칸이 자기 몫을 넘어도 옆 칸이 짧으면 들어가고, 셋이 모두 길면 넘친다"""
        a, b, c = (self.i(n) for n in ('rc0', 'rc1', 'rc2'))
        share, solo = cap.cell(self.F, a)[0], cap.cell(self.F, a)[2]
        self.assertGreater(solo, share + 1)
        long = '가' * (int(share) + 2)
        self.assertTrue(cap.fits(self.F, a, long, {str(a): long, str(b): '가나', str(c): '가나'}))
        full = {str(k): '가' * int(cap.cell(self.F, k)[0]) for k in (a, b, c)}
        self.assertFalse(cap.fits(self.F, a, long, {**full, str(a): long}))
        self.assertFalse(cap.fits(self.F, a, '가' * (int(solo) + 1), {str(a): '', str(b): '', str(c): ''}), '옆 칸이 비어도 혼자 잴 때의 한도는 넘지 못한다')

    def test_a_wrapping_cell_counts_lines_by_whole_words(self):
        k = self.i('nq')
        per, lines = cap.cell(self.F, k)[:2]
        self.assertGreater(lines, 1)
        word = '가' * (int(per) - 1)
        self.assertTrue(cap.fits(self.F, k, ' '.join([word] * lines)))
        self.assertFalse(cap.fits(self.F, k, ' '.join([word] * (lines + 1))))
        self.assertFalse(cap.fits(self.F, k, '가' * (int(per) + 3)), '한 줄보다 긴 낱말은 줄을 바꿀 수 없다')
        self.assertTrue(cap.fits(self.F, k, f'{word}<br>{word}'), '줄바꿈 표시는 줄을 나눈다')

    def test_the_budget_is_inside_the_cell_and_a_trim_always_fits(self):
        for f, sp in SPEC.items():
            for n, c in sp['cells'].items():
                if c['src'] in ('F', 'S') or n == 'conf':
                    continue
                b = cap.budget(f, c['i'], num=bool(c.get('num')))
                self.assertGreaterEqual(b, 1, f'{f}.{n}')
                text = ('매장 운영을 한 화면에서 관리하고 고객 대기를 줄이는 방법을 제안합니다 ' * 6)[:b].strip() if not c.get('num') else '9' * b
                if cap.fits(f, c['i'], text) is False:
                    cut = cap.trim(f, c['i'], text)
                    self.assertTrue(cut and cap.fits(f, c['i'], cut), f'{f}.{n}: {text!r} → {cut!r}')

    def test_every_length_hint_of_the_spec_is_inside_the_budget(self):
        """칸 역할의 「N자 이내」(쓰는 모델이 읽는 안내)와 코드의 한도가 서로 다른 숫자가 아니다"""
        cells_json = json.loads((ROOT / 'app/data/layout_cells.json').read_text(encoding='utf-8'))
        bad = []
        for f, sp in SPEC.items():
            for n, c in sp['cells'].items():
                role = ((cells_json[f]['cells'].get(str(c['i'])) or {}).get('role')) or ''
                m = re.search(r'(\d+)\s*자\s*(이내|안팎)', role)
                if m and c['src'] not in ('F', 'S') and int(m.group(1)) > cap.budget(f, c['i'], num=bool(c.get('num'))):
                    bad.append((f, n, int(m.group(1)), cap.budget(f, c['i'])))
        self.assertEqual(bad, [])


if __name__ == '__main__':
    unittest.main()
