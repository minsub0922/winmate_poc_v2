"""레이아웃 관리 상세 → 이미지 칸: 관련 이미지 · 검색 · 썸네일 · 바꾼 이미지 미리보기 · 저장 (admin/layout_images.py; temporary registries)."""
from fastapi import FastAPI
from fastapi.testclient import TestClient
import pytest

from admin.layout_library import layout_library_router
from admin.store import Store
from app.api import layout_flows as flows, layout_library as live

F = 'L_VP_H'


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setenv('WINMATE_LAYOUT_FLOWS', str(tmp_path / 'flows.json'))
    monkeypatch.setenv('WINMATE_LAYOUT_LIBRARY', str(tmp_path / 'library.json'))
    flows._base_cached.cache_clear()
    store = Store(tmp_path / 'admin')
    app = FastAPI()
    app.include_router(layout_library_router(lambda: store, lambda: 'tester'))
    return TestClient(app)


def first_image(http):
    detail = http.get('/api/layout-library/' + F).json()
    return detail, next(s for s in detail['base_slots'] if s['kind'] == 'img' and '.json#' in s['value'])


def test_related_images_put_the_same_slot_and_kind_first(client):
    detail, slot = first_image(client)
    r = client.get(f"/api/layout-library/{F}/images/{slot['id']}", params={'src': slot['value'], 'ratio': 1.6}).json()
    assert r['current']['src'] == slot['value'] and r['total'] > 20 and len(r['items']) == r['page']
    assert slot['value'] not in {x['src'] for x in r['items']}
    assert r['items'][0]['why'], 'the best match says why it is related'
    more = client.get(f"/api/layout-library/{F}/images/{slot['id']}", params={'src': slot['value'], 'ratio': 1.6, 'offset': r['page']}).json()
    assert not {x['src'] for x in more['items']} & {x['src'] for x in r['items']}
    found = client.get(f"/api/layout-library/{F}/images/{slot['id']}", params={'src': slot['value'], 'q': '메뉴보드'}).json()
    assert 0 < found['total'] < r['total'] and '메뉴보드' in found['items'][0]['desc']


def test_thumbnails_read_only_library_images_and_resource_images(client):
    _, slot = first_image(client)
    ok = client.get(f'/api/layout-library/{F}/images/file', params={'src': slot['value']})
    assert ok.status_code == 200 and ok.headers['content-type'].startswith('image/')
    icon = client.get(f'/api/layout-library/{F}/images/file', params={'src': '/assets/toc/icons/s_stp.aisave.comfort.on.png'})
    assert icon.status_code == 200
    for bad in ('app/data/runtime/composer/library.json', '../app/.env', 'https://example.com/a.png', 'app/data/runtime/auth/users.json'):
        assert client.get(f'/api/layout-library/{F}/images/file', params={'src': bad}).status_code in (404, 422), bad


def test_picked_image_previews_then_saves_for_the_app(client):
    detail, slot = first_image(client)
    other = client.get(f"/api/layout-library/{F}/images/{slot['id']}", params={'src': slot['value']}).json()['items'][0]['src']
    draft = {'meta': {}, 't': {}, 'img': {slot['id']: other}, 'modes': {'t': {}, 'img': {}}, 'fill': 'inherit'}
    preview = client.post(f'/api/layout-library/{F}/draft-preview', json={**draft, 'confirmed': True})
    assert preview.status_code == 200 and 'data:image/' in preview.json()['html']
    assert live.load()['items'].get(F) is None, 'a preview stores nothing'
    saved = client.put('/api/layout-library/' + F, json={**draft, 'rev': detail['rev'], 'confirmed': True})
    assert saved.status_code == 200, saved.text
    assert saved.json()['edits']['img'] == {slot['id']: other}
    assert next(s for s in live.slots(saved.json()['html']) if s['kind'] == 'img' and s['id'] == slot['id'])['value'] == other


def test_a_person_slot_offers_only_people_of_its_own_kind(client):
    """인물 칸은 사진 칸과 다른 종류다(사용자 지시 2026-12-14 — "사람 이미지영역은 기존의 다른 사진 영역과 분리 … 전신, 상반신도 구분 … asset 도 구분").
    전신 칸의 관련 이미지 = 전신 인물만, 상반신 칸 = 상반신 인물만 — 사진 라이브러리 · 다른 종류의 인물 · 사물 누끼는 나오지 않는다."""
    seen = {}
    for f, body in (('L_TOC_MI13', 'upper'), ('L_TOC_MI63', 'full')):
        detail = client.get('/api/layout-library/' + f).json()
        people = [s for s in detail['base_slots'] if s['kind'] == 'img' and s.get('person')]
        photos = [s for s in detail['base_slots'] if s['kind'] == 'img' and not s.get('person')]
        assert [s['person'] for s in people] == [body], f
        slot = people[0]
        assert slot['mode'] == 'person' and f'/assets/mi/people/{body}/' in slot['value']
        r = client.get(f"/api/layout-library/{f}/images/{slot['id']}", params={'src': slot['value'], 'ratio': 0.8}).json()
        assert r['person'] == body and r['current']['src'] == slot['value'] and r['total'] >= 20
        assert all(x['src'].startswith(f'/assets/mi/people/{body}/') for x in r['items']), '그 종류의 인물만'
        # 그 칸이 바라는 사람(명세 want: 1-3 = 발주 · 의사결정, 6-3 = 새 경험)이 앞에 — 업종 · 칸 이름으로도 찾는다(2026-12-24)
        want = {'upper': '발주 · 의사결정', 'full': '새 경험'}[body]
        assert all(want in x['kind'] for x in r['items'][:8]), [x['kind'] for x in r['items'][:8]]
        by_kind = client.get(f"/api/layout-library/{f}/images/{slot['id']}", params={'src': slot['value'], 'q': '병의원'}).json()
        assert 0 < by_kind['total'] < r['total']
        assert slot['value'] not in {x['src'] for x in r['items']}
        seen[body] = {x['src'] for x in r['items']}
        found = client.get(f"/api/layout-library/{f}/images/{slot['id']}", params={'src': slot['value'], 'q': '안전모'}).json()
        assert 0 < found['total'] < r['total'] and all('/people/' + body + '/' in x['src'] for x in found['items'])
        none = client.get(f"/api/layout-library/{f}/images/{slot['id']}", params={'src': slot['value'], 'q': '메뉴보드'}).json()
        assert none['total'] == 0, '사진 라이브러리에서 찾지 않는다'
        # 말로 찾는다 — 다 맞는 그림이 앞에(까닭 = 맞은 말), 어느 그림에도 없는 물건이면 비슷한 것이라고 밝힌다(2026-12-29 "이미지 검색이 잘되도록 metadata 잘 정의해서")
        talk = client.get(f"/api/layout-library/{f}/images/{slot['id']}", params={'src': slot['value'], 'q': '태블릿 든 간호사'}).json()
        assert talk['total'] and not talk['near'] and all('nurse' in x['src'] for x in talk['items'][:3]) and {'태블릿', '간호사'} <= set(talk['items'][0]['why']), talk['items'][:3]
        near = client.get(f"/api/layout-library/{f}/images/{slot['id']}", params={'src': slot['value'], 'q': '청소기 미는 직원'}).json()
        assert near['total'] and near['near'] and not r['near']
        thumb = client.get(f'/api/layout-library/{f}/images/file', params={'src': r['items'][0]['src']})
        assert thumb.status_code == 200 and thumb.headers['content-type'].startswith('image/')
        for s in photos:   # 같은 장의 사진 칸은 그대로 사진 라이브러리
            assert 'person' not in client.get(f"/api/layout-library/{f}/images/{s['id']}", params={'src': s['value']}).json()
    assert not seen['full'] & seen['upper']
    # 사진 칸(1-1 의 흐름 사진)에는 인물 자산이 나오지 않는다
    d11 = client.get('/api/layout-library/L_TOC_MI11').json()
    photo = next(s for s in d11['base_slots'] if s['kind'] == 'img' and not s.get('person'))
    got = client.get(f"/api/layout-library/L_TOC_MI11/images/{photo['id']}", params={'src': photo['value'], 'ratio': 1.0}).json()
    assert 'person' not in got and not any('/assets/mi/people/' in x['src'] for x in got['items'])


def test_a_before_after_slot_offers_only_stagings_and_filters_by_industry(client):
    """가치 제안 상세 장의 전 · 후 인물 칸 — 연출 컷(컷 하나 = 사진 한 장)만, 업종을 고르면 그 업종에 세울 수 있는 차림만(사용자 2026-12-28 "업종별 제품,솔루션 별 더 다양하게")"""
    def ask(**params):
        return client.get('/api/layout-library/L_VS_CORE_1/images/2', params={'ratio': 124 / 220, **params}).json()

    every = ask()
    assert every['staging'] and every['total'] >= 380 and len(every['verticals']) == 44 and every['vertical'] == ''
    assert all(x['src'].startswith('/assets/vp/people/upper/') for x in every['items'])
    army, cafe = ask(v='mi_military'), ask(v='fb_cafe')
    assert army['vertical'] == 'mi_military' and 60 <= army['total'] < every['total'] and 100 <= cafe['total'] < every['total']

    def names(v, q):
        return {x['src'].rsplit('/', 1)[1] for x in ask(v=v, q=q)['items']}
    assert any('-mil' in n for n in names('mi_military', '전투복')) and not names('fb_cafe', '전투복')
    assert names('md_hospital', '간호') and not names('fb_cafe', '간호')
    assert ask(v='없는업종')['total'] == every['total']   # 모르는 업종이면 거르지 않는다

