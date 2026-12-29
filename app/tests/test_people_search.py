# -*- coding: utf-8 -*-
"""인물 그림의 설명 자료(app/data/people)와 찾기(app/api/people_search.py) — 모든 그림에 빠진 설명이 없고, 사람들이 쓰는 말로 맞는 그림이 앞에 오고, 이름이 말하는 사람을 읽는다.
사용자 지시 2026-12-29: "이미지 검색이 잘되도록 metadata 잘 정의해서" """
import json
import re
import subprocess
from pathlib import Path

import pytest

from app.api import mi_people as M
from app.api import people_search as S

ROOT = Path(__file__).resolve().parents[2]
VP = json.loads((ROOT / 'app/data/vp_people.json').read_text(encoding='utf-8'))
VOCAB = json.loads((ROOT / 'app/data/people/vocab.json').read_text(encoding='utf-8'))
USERS = [(s['vertical'] or {}).get('id') and (s['vertical']['id'], s['id'], u) for s in json.loads((ROOT / 'app/data/spatial/space-index.json').read_text(encoding='utf-8'))['spaces'] for u in s['users']]
USERS = [u for u in USERS if u and M.vertical(u[0])]


# ------------------------------------------------------------------ 설명 자료
def test_every_picture_has_a_complete_record():
    want = {'mi/' + p['id']: p for p in M.people() if not p.get('old')} | {'vp/' + p['id']: p for p in VP['people']}
    got = {r['id']: r for r in S.doc()['pics']}
    assert set(got) == set(want)
    known = {f'{k}:{n}' for k, names in VOCAB['terms'].items() for n in names} | {'역할:' + r['name'] for r in VOCAB['roles']}
    for pid, r in got.items():
        assert r['count'] == want[pid]['n'] == len(r['people']), pid
        assert all(r[k] for k in ('posture', 'doing', 'gaze', 'mood', 'wearing', 'situations', 'reads', 'roles', 'caption', 'text')), pid
        assert set(r['tags']) <= known, (pid, set(r['tags']) - known)
        assert (r['count'] > 1) == bool(r.get('relation')) and len(r['text']) > 120, pid
        assert r['src'] and all((ROOT / 'app/web/public' / s.lstrip('/')).is_file() for s in r['src'].values()), pid


def test_the_index_is_up_to_date():
    out = subprocess.run(['node', str(ROOT / 'app/scripts/build_people_index.mjs'), '--check'], capture_output=True, text=True)
    assert out.returncode == 0, out.stdout + out.stderr


def test_what_the_record_says_is_what_the_picture_name_says():
    """이름에 적힌 물건 · 옷이 기록에 있다 — 태블릿이라고 적힌 그림이 태블릿으로 찾아진다"""
    for word, tag in (('태블릿', '소품:태블릿'), ('캐리어', '소품:캐리어'), ('안전모', '옷:안전모'), ('앞치마', '옷:앞치마'), ('헤드셋', '소품:헤드셋'), ('흰 가운 · 청진기', '소품:청진기'), ('지팡이', '소품:지팡이'), ('쇼핑백', '소품:쇼핑백'), ('희끗한 머리', '나이:어르신'), ('사원증', '소품:사원증')):
        rows = [r for r in S.doc()['pics'] if word in r['name']]
        assert rows and all(tag in r['_tags'] for r in rows), (word, [r['name'] for r in rows if tag not in r['_tags']][:3])


# ------------------------------------------------------------------ 검색
@pytest.mark.parametrize('q,must', [
    ('앉아서 핸드폰 보는 여자', {'자세:앉아 있음', '소품:휴대폰', '성별:여성'}), ('스마트폰', {'소품:휴대폰'}), ('안전모 쓴 기사', {'옷:안전모'}), ('호텔 직원 태블릿', {'소품:태블릿', '읽힘:직원'}),
    ('웃는 가족', {'사이:가족', '표정:웃음'}), ('회색 정장 남자', {'색:회색', '성별:남성'}), ('외국인 관광객', {'겉모습:외국인'}), ('커플', {'사이:부부'}), ('의사', {'옷:흰 가운'}), ('간호사', {'옷:간호복'}), ('요리사', {'옷:조리복'}),
    ('전화 상담원', {'소품:헤드셋'}), ('빨간 코트', {'옷:외투'}), ('박스 나르는 사람', {'소품:상자'}), ('커피 든 직장인 둘', {'소품:커피', '인원:두 명'}), ('할아버지', {'성별:남성', '나이:어르신'}), ('발표하는 교수', {'소품:연단'}),
    ('셀카 찍는 커플', {'상황:사진 · 기념'}), ('키오스크 주문', {'소품:키오스크'}), ('휠체어', {'소품:휠체어'}), ('고민하는 손님', {'표정:난감함'}), ('군인', {'옷:전투복'}), ('고객센터', {'소품:헤드셋'}), ('패딩 입은 청년', {'옷:패딩'}), ('팝콘 든 관객', {'소품:팝콘'}),
    ('현장 소장 조끼', {'옷:안전 조끼'}), ('노트북 든 여자', {'소품:노트북', '성별:여성'}), ('아이', {'나이:어린이'}), ('여행 가방 끄는 남자', {'소품:캐리어', '성별:남성'}), ('바리스타', {'옷:앞치마'})])
def test_everyday_words_find_the_right_pictures_first(q, must):
    rows = S.search(q, 'mi')
    assert len(rows) >= 3 and rows[0][0] == 1, (q, rows[:2])
    for score, pid, _ in rows[:3]:
        assert must <= S.picture(pid)['_tags'], (q, S.picture(pid)['name'], must - S.picture(pid)['_tags'])


def test_a_word_nobody_drew_finds_nothing_and_a_half_match_comes_after():
    assert S.search('우산', 'mi') == [] and S.search('', 'mi') == [] and S.search('사람', 'mi') == []
    rows = S.search('카메라 든 기자', 'mi')   # 카메라를 든 그림은 없다 — 방송 쪽 사람을 가까운 것으로
    assert rows and rows[0][0] < 1 and len(rows) <= 60 and '역할:방송 · 공연 인력' in S.picture(rows[0][1])['_tags']


@pytest.mark.parametrize('q,first', [
    ('청소기 미는 직원', '역할:청소 · 객실 정비 · 세탁'), ('안내판 든 호텔 직원', '역할:안내 직원'), ('도면 보는 디자이너', '역할:설계 · 디자인'), ('계산대 앞 캐셔', '옷:앞치마'), ('모니터 보는 관리자', '소품:노트북'), ('서버실 점검하는 직원', '읽힘:직원')])
def test_a_thing_no_picture_shows_is_never_claimed(q, first):
    """어느 그림에도 없는 물건(vocab.json none) — 다 맞는다고 하지 않고, 그 일을 할 만한 사람을 비슷한 그림으로 보인다(2026-12-29 눈가림 검토: 「청소기」에 앞치마 직원을 맞다고 내세웠다)"""
    got = S.api({'q': q, 'kind': 'mi'})
    assert got['full'] == 0 and got['order'], (q, got['full'])
    assert first in S.picture('mi/' + got['order'][0])['_tags'], (q, S.picture('mi/' + got['order'][0])['name'])


def test_the_list_of_absent_things_is_true():
    """none 에 적은 물건이 보이는 그림이 생기면 여기서 걸린다 — 그때 none 에서 빼고 terms 로 옮긴다"""
    for word in VOCAB['none']:
        shown = [r['id'] for r in S.doc()['pics'] if any(re.search(r'(?<![가-힣])' + re.escape(word) + r'(?![가-힣])', x) for x in [r['name'], *r.get('items', []), *r['wearing']])]
        assert not shown, (word, shown[:3])


def test_a_plural_word_finds_people_together():
    for q in ('직원들', '아이들', '손님들'):
        assert all(S.picture(p)['count'] > 1 for _, p, _ in S.search(q, 'mi')[:6]), q
    assert S.picture(S.search('직원', 'mi')[0][1])['count'] == 1


def test_a_half_body_picture_is_not_found_by_what_it_cuts_off():
    """상반신 그림에서 보이지 않는 캐리어 · 장바구니로는 상반신이 나오지 않는다"""
    full, half = ({p for s, p, _ in S.search('캐리어', 'mi', body) if s == 1} for body in ('full', 'upper'))
    assert len(full) >= 6 and not half


def test_the_industry_of_the_proposal_comes_first():
    for vid, q in (('fb_cafe', '직원'), ('md_hospital', '손님'), ('mf_factory', '남자')):
        rows = S.search(q, 'mi', '', vid)[:5]
        assert sum(vid in S.picture(p)['_best'] for _, p, _ in rows) >= 4, (vid, q, [S.picture(p)['name'] for _, p, _ in rows])


def test_both_sets_are_searched_the_same_way():
    for q in ('안내하는 직원', '간호사', '휴대폰 보는 여자', '상자 든 사람'):
        for kind in ('mi', 'vp'):
            rows = S.search(q, kind)
            assert rows and rows[0][0] == 1 and all(p.startswith(kind + '/') for _, p, _ in rows), (q, kind)
    assert S.api({'q': '간호사', 'kind': 'vp'})['order'][0].startswith('ns-') and S.api({'q': None})['order'] == []


# ------------------------------------------------------------------ 이름이 말하는 사람
@pytest.mark.parametrize('name,role,reads', [
    ('전기 기사', '설비 · 시공 기사', '현장'), ('택배 기사', '배송 · 물류', '현장'), ('카메라 기사', '방송 · 공연 인력', '직원'), ('운전 강사', '운전 · 승무', '직원'), ('학원 강사', '강사 · 교수', '직원'), ('영화관 매니저', '사무직 · 담당자', '직원'),
    ('카페 브랜드 운영 본부장', '경영진', '경영진'), ('가맹점 점장', '점주 · 매장 직원', '직원'), ('미용실 고객', '손님 · 이용자', '손님'), ('택배 맡기는 주민', '주민 · 세대', '손님'), ('공무원', '사무직 · 담당자', '직원'), ('공무원 시험 준비생', '학생', '손님'),
    ('만성 신부전 환자', '환자 · 내원객', '손님'), ('동물병원 보호자', '보호자 · 문병객', '손님'), ('병원장', '병원장', '경영진'), ('물류센터장', '배송 · 물류', '현장'), ('외국인 승객', '승객 · 통근자', '손님'), ('면접 보러 온 사람', '손님 · 이용자', '손님')])
def test_the_last_word_is_the_person(name, role, reads):
    got = S.role_of(name)
    assert got and (got['name'], got['reads'][0]) == (role, reads), (name, got and got['name'])


@pytest.mark.parametrize('name,vertical,role', [
    ('교수', 'md_tertiary', '의사'), ('교수', 'ed_univ', '강사 · 교수'), ('임상 강사', 'md_hospital', '의사'), ('당직 근무자', 'mi_military', '군인'), ('당직 근무자', 'of_hq', '사무직 · 담당자'), ('감독', 'vn_stadium', '운동 지도자'), ('감독', 'mb_studio', '방송 · 공연 인력'),
    ('사내 기술 강사', 'mf_factory', '시설 · 현장 관리자'), ('서버실 관리자', 'of_hq', 'IT · 전산 담당')])
def test_the_same_name_is_another_person_in_another_place(name, vertical, role):
    assert S.role_of(name, vertical)['name'] == role, (name, vertical, S.role_of(name, vertical)['name'])


def test_almost_every_real_name_is_read():
    """공간 설명 자료에 적힌 사람 이름 — 그림을 보고 지은 이름이 아니다"""
    names = {u for _, _, u in USERS}
    unread = [u for u in names if not S.role_of(u)]
    assert len(names) > 900 and len(unread) <= .02 * len(names), unread[:20]
    assert S.role_of('') is None and S.role_of('???') is None


def test_clothes_of_another_job_push_a_picture_back():
    worker, courier, prof, clerk, guest = (S.picture('mi/' + i) for i in ('mf_worker', 'courier', 'ed_prof', 'of_staff_white', 'rt_shopper'))
    electrician, camera, interview = S.role_of('전기 기사'), S.role_of('카메라 기사'), S.role_of('면접 보러 온 사람')
    assert S.fit(worker, electrician) > S.fit(courier, electrician) + 5
    assert S.fit(clerk, camera) > max(S.fit(courier, camera), S.fit(prof, camera))
    assert S.fit(guest, interview) > S.fit(clerk, interview)   # 사원증을 건 사람은 면접을 보러 온 사람이 아니다


@pytest.mark.parametrize('vid,name,tag', [
    ('md_tertiary', '교수', '옷:흰 가운'), ('md_tertiary', '임상 강사', '옷:흰 가운'), ('md_tertiary', '이송 직원', '옷:간호복'), ('mi_military', '당직 근무자', '옷:전투복'), ('fb_qsr', '주문 접수 직원', '옷:앞치마'), ('mf_factory', '클린룸 작업자', '옷:흰 가운'),
    ('mf_factory', '사내 기술 강사', '옷:안전 조끼'), ('vn_stadium', '감독', '옷:폴로셔츠'), ('mi_military', '행정보급관', '옷:전투복')])
def test_a_job_with_a_uniform_gets_the_uniform(vid, name, tag):
    """2026-12-29 눈가림 검토에서 「안 맞다」던 자리 — 커피를 든 사무직이 제복 입는 일에 서 있었다"""
    for seed in range(4):
        got = S.picture('mi/' + M.rank({'body': 'full', 'want': 'cu', 'box': [108, 196], 'text': name, 'near': '', 'key': name}, vid, str(seed))[0][1])
        assert tag in got['_tags'], (vid, name, got['name'])


def test_a_doctor_in_training_is_young():
    """「전공의」 자리에 희끗한 병원장이 서던 것 — 의사 줄을 둘로 나눠 나이만 다르게 읽는다"""
    for name in ('전공의', '레지던트', '수련의'):
        role = S.role_of(name, 'md_tertiary')
        assert role and (role['name'], role['age']) == ('의사', '청년'), (name, role)
        for seed in range(12):
            got = S.picture('mi/' + M.rank({'body': 'full', 'want': 'cu', 'box': [108, 196], 'text': name, 'near': '', 'key': name}, 'md_tertiary', str(seed))[0][1])
            assert {'옷:흰 가운', '나이:청년'} <= got['_tags'], (name, seed, got['name'])
    assert not S.role_of('교수', 'md_tertiary')['age'] and not S.role_of('주치의')['age']


def test_a_grave_name_never_gets_a_beaming_family_and_a_named_thing_is_not_another_thing():
    for vid, name in (('md_hospital', '간병하는 가족'), ('md_tertiary', '암 환자'), ('md_tertiary', '중환자 보호자')):
        for seed in range(4):
            got = S.picture('mi/' + M.rank({'body': 'full', 'want': 'cu', 'box': [108, 196], 'text': name, 'near': '', 'key': name}, vid, str(seed))[0][1])
            assert not ({'나이:아기', '표정:웃음'} <= got['_tags']), (name, got['name'])
    parcel, bag, coffee = S.role_of('택배 맡기는 주민'), S.picture('mi/home'), S.picture('mi/rs_resident_mint')
    assert '소품:장바구니' in bag['tags'] and S.fit(bag, parcel) < S.fit(bag, S.role_of('주민'))
    assert coffee is None or S.fit(coffee, parcel) > S.fit(bag, parcel)
    for seed in range(4):   # 두 사람을 나란히 부르는 이름
        assert S.picture('mi/' + M.rank({'body': 'full', 'want': 'cu', 'box': [108, 196], 'text': '초등학생과 부모', 'near': '', 'key': 'x'}, 'sv_unmanned', str(seed))[0][1])['count'] >= 2


def test_the_automatic_picker_keeps_staff_and_guests_apart():
    """실제 고르기(mi_people.rank)로 이용자 칸에 이름 1,343개를 넣는다 — 2026-12-29 검토에서 직원 이름의 16%에 손님이, 한 사람 이름의 26%에 여럿이 서 있었다"""
    wrong, crowd, n = [], [], 0
    for vid, sid, name in USERS[::3]:
        role = S.role_of(name)
        if not role:
            continue
        got = S.picture('mi/' + M.rank({'body': 'full', 'want': 'cu', 'box': [108, 196], 'text': name, 'near': '', 'key': sid + name}, vid, sid)[0][1])
        n += 1
        if (role['reads'][0] == '손님') != ('손님' in got['reads']) and not set(role['reads']) & set(got['reads']):
            wrong.append((name, got['name']))
        if got['count'] > 1 and not M.MANY.search(name):
            crowd.append((name, got['name']))
    assert n > 400 and len(wrong) <= .02 * n, wrong[:8]
    assert len(crowd) <= .06 * n, crowd[:8]
