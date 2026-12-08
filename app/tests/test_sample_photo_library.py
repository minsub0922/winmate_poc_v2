"""예전 샘플 덱의 사진은 사진 재료로 남는다 (app/data/sample_photo_library.json → composer library build_images 6b).

2026-12-01: 샘플 버티컬 시나리오를 관리자 구성으로 다시 조립하면서 손으로 짠 덱(bs01–bs20 · 고객 제안 bs_v_*)이 없어졌다. 서버 구성기의
사진 풀은 「샘플 덱에 쓰인 사진」도 재료로 삼기 때문에, 그대로 두면 그 덱에만 쓰이던 사진 244장(공간 · 화면 사진)이 실제 제안서의 사진
후보에서 빠진다 — 업종에 따라 후보의 20% 안팎. 그 사진들을 목록으로 남겨 풀에 그대로 둔다.
  app/.venv/bin/python -m pytest app/tests/test_sample_photo_library.py -q
"""
import json
import os
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))
os.environ.setdefault('PYTHONDONTWRITEBYTECODE', '1')
sys.dont_write_bytecode = True
PHOTOS = ROOT / 'app' / 'data' / 'sample_photo_library.json'
LIBRARY = ROOT / 'app' / 'data' / 'runtime' / 'composer' / 'library.json'
STATIC = ROOT / 'app' / 'data' / 'static'


def photos():
    return json.loads(PHOTOS.read_text(encoding='utf-8'))['photos']


def composer_library():
    os.environ.setdefault('WM_COMPOSER_DATA', str(LIBRARY.parent))
    from app.api.poc.adapters import compose
    compose._auto()  # puts the composer package on the path (no library build)
    from composer import library
    return library


class Catalog:
    """the picture catalog's ``add`` only (ImageCatalog needs the whole app catalog) — records what the builder hands it."""

    def __init__(self):
        self.items = {}

    def add(self, src, **kw):
        self.items[src] = kw
        return kw


class SamplePhotoList(unittest.TestCase):
    def test_every_photo_has_an_address_a_caption_and_a_file(self):
        rows = photos()
        self.assertEqual(len(rows), 244)
        self.assertEqual(len({r['src'] for r in rows}), len(rows), 'one row per picture')
        packs = {}
        for r in rows:
            self.assertTrue(r['names'] and all(isinstance(n, str) and n.strip() for n in r['names']), r['src'])
            self.assertTrue(r['from'], r['src'])
            m = re.fullmatch(r'(img/[a-z]+/[A-Za-z0-9_-]+\.json)#(\d+)', r['src'])
            if m:  # a picture inside a pack
                if m.group(1) not in packs:
                    packs[m.group(1)] = json.loads((STATIC / m.group(1)).read_text(encoding='utf-8'))['images']
                self.assertLess(int(m.group(2)), len(packs[m.group(1)]), r['src'])
            else:
                self.assertTrue((STATIC / r['src']).is_file(), r['src'])

    def test_industry_is_a_known_code(self):
        library = composer_library()
        self.assertTrue(all(r.get('ind') in library.IND_CODES for r in photos() if 'ind' in r))

    def test_builder_adds_them_with_caption_and_industry(self):
        library = composer_library()
        rows = photos()
        cat = Catalog()
        cards = [{'id': 'bs01', 'ind': 'FB'}]  # a sample that is still there — the industry comes from its file family
        n = library.add_sample_photos(cat, cards, products={})
        self.assertEqual(n, len(rows))
        self.assertEqual(set(cat.items), {r['src'] for r in rows})
        one = cat.items['img/bs/bs01-6-0.jpg']
        self.assertEqual(one['names'], ['전 매장 배포 · 적용 확인 대시보드'])
        self.assertEqual(one['inds'], {'FB': 1.0})
        self.assertEqual(one['group'], library._group_of_src('img/bs/bs01-6-0.jpg'))
        # a sample that no longer exists (bs11 · bs18): the industry the list kept for it
        gone = next(r for r in rows if re.match(r'img/bs/bs18-', r['src']) and r.get('ind'))
        self.assertEqual(cat.items[gone['src']]['inds'], {gone['ind']: 1.0})
        # a whole-picture frame was a product cut; everything else is left to the catalog (a scene)
        contain = next(r for r in rows if r.get('fit') == 'contain' and not r.get('kind'))
        self.assertEqual(cat.items[contain['src']]['kind'], 'product')
        cover = next(r for r in rows if r.get('fit') == 'cover' and not r.get('kind'))
        self.assertIsNone(cat.items[cover['src']]['kind'])

    def test_unknown_products_are_left_out(self):
        import tempfile
        library = composer_library()
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / 'photos.json'
            p.write_text(json.dumps({'photos': [{'src': 'img/bs/bs01-6-0.jpg', 'names': ['대시보드'], 'products': ['qm55c', 'gone-product']}, {'names': ['주소 없음']}]}), encoding='utf-8')
            cat = Catalog()
            self.assertEqual(library.add_sample_photos(cat, [], products={'qm55c': {}}, path=p), 1)
            self.assertEqual(cat.items['img/bs/bs01-6-0.jpg']['products'], ['qm55c'])
            self.assertEqual(library.add_sample_photos(Catalog(), [], products={}, path=Path(d) / 'missing.json'), 0)


@unittest.skipUnless(LIBRARY.exists(), 'composer library not built')
class SamplePhotosInTheLibrary(unittest.TestCase):
    def test_built_library_keeps_every_photo(self):
        library = composer_library()
        if library._built_version() < library.VERSION:
            self.skipTest('the library on disk was built by older code')
        images = json.loads(LIBRARY.read_text(encoding='utf-8'))['images']
        rows = photos()
        missing = [r['src'] for r in rows if r['src'] not in images]
        self.assertEqual(missing, [])
        for r in rows:
            it = images[r['src']]
            self.assertTrue(set(r['names']) <= set(it['names']), r['src'])
            if r.get('ind'):
                self.assertGreaterEqual(it['inds'].get(r['ind'], 0), 0.8, r['src'])


if __name__ == '__main__':
    unittest.main()
