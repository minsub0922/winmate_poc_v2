# -*- coding: utf-8 -*-
"""시장 분석 (MI) 인물 연출 — 업종 44 × 칸을 모두 덮는 목록과, 업종 · 칸 · 곁의 글에 맞는 연출 고르기(app/api/mi_people.py).

사용자 지시(2026-12-24): "mi 레이아웃에 인물 연출 사진이 사용되는 요소들이 있어. 현재는 해당 에셋이 너무 부족해서 여러 상황을 커버하지 못해.
현재 우리가 다루는 업종별, 그리고 다양한 상황 (여러 사업제안서 등 검색)을 커버할 수 있도록 에셋을 다각화해."
사용자 지시(2026-12-29): "사람이 꼭 하나여야 하는게 아니라 서로다른 asset 을 단순 합성한 느낌이 나는것만 정리해야해" — 여럿이 나오는 연출은 함께 찍힌 사진이거나, 서로 보고 같은 일을 하는 장면이다.
"""
import json
import re
from collections import Counter
from pathlib import Path

import pytest

from app.api import mi_people as P

ROOT = Path(__file__).resolve().parents[2]
SPEC = json.loads((ROOT / 'app/data/mi_layouts.json').read_text(encoding='utf-8'))['layouts']
SLOTS = [(f, n, im) for f, sp in SPEC.items() for n, im in sp['imgs'].items() if im.get('body')]
VIDS = [v for g in P.doc()['groups'].values() for v in g['vids']]


def slot(f, n, text='', near='', key=None):
    im = SPEC[f]['imgs'][n]
    return {'key': key or f'{f}.{n}', 'sheet': f, 'body': im['body'], 'want': im['want'], 'box': im['box'], 'text': text, 'near': near}


def pick(f, n, vid, text='', near='', **kw):
    got = P.assign([slot(f, n, text, near, key='x')], vid, **kw)
    return P.person(got['x']) if 'x' in got else None


# ------------------------------------------------------------------ 목록
def test_the_table_knows_every_industry_and_every_slot_kind():
    d = P.doc()
    assert len(d['people']) >= 400 and len(VIDS) == 44 and set(d['kinds']) == set('cpnkuodsgez')
    ids = [p['id'] for p in d['people']]
    assert len(ids) == len(set(ids))
    for p in d['people']:
        assert p['kinds'] and set(p['kinds']) <= set(d['kinds']), p['id']
        assert p['main'] and p['pose'] and p['words'] and (p.get('full') or p.get('upper')), p['id']
        assert set(p['main'] + p['also']) <= {'*', *d['groups'], *VIDS}, p['id']
    # 연출의 이름은 역할(또는 상황)과 보이는 것 — 「역할 — 차림 · 든 것」
    assert all(' — ' in p['role'] for p in d['people']), [p['id'] for p in d['people'] if ' — ' not in p['role']]


# 처음부터 함께 찍힌 사진
TOGETHER = {'couple', 'selfie', 'visitors', 'bench', 'baby', 'family', 'cinema', 'movers'}
# 함께 있는 장면 — 옆 사람을 바라보는 자세(오른쪽 R · 왼쪽 L, ~ 는 좌우를 뒤집은 것)
LOOKS_AT = {'lm': 'R', 'gm': 'R', 'lw': 'L', 'gw': 'L', 'tt': 'R'}
# 바라보는 사람 곁에서 자기 일을 하는 자세 — 휴대폰 · 키오스크 · 상자 · 안내 손짓 · 커피를 건넴 · 태블릿 · 휴대폰을 함께 보는 커플. 카메라를 보고 선 사람을 바라보기만 하는 구성은 붙인 것처럼 보였다
BUSY = {'ph', 'ks', 'cr', 'us', 'br', 'ns', 'couple'}
# 함께 찍힌 사람끼리 · 바라보는 사람이 없어도 눈가림 시험을 통과한 짝(왼쪽, 오른쪽) — 작업 폴더 winmatev2-vp-lab/mi16/scene16.mjs 의 SHOT · TESTED 와 같다
PAIRS = {('lm', 'lw'), ('gm', 'gw'), ('pc', 'dr'), ('pc', 'boy'), ('dr', 'boy'), ('gf', 'baby'), ('hq', 'baby'), ('gf', 'hq'), ('tc', 'ld'), ('wr', 'tc'), ('cm', 'ks'), ('hq', 'bk'), ('lw', 'wk')}


def _scenes():
    rows = [[x.strip() for x in line.split('|')] for line in (ROOT / 'build/toc/mi_people.txt').read_text(encoding='utf-8').splitlines() if line.strip() and not line.startswith('#')]
    return rows, [(r[0], [re.fullmatch(r'([a-z]+)(?:-[a-z]+)*(~?)(?:\([^()]*\))?', t.strip()).groups() for t in r[2].split('&')]) for r in rows if '&' in r[2]]


def test_people_in_one_picture_belong_together():
    """여럿이 나오는 연출은 사람 수로 막지 않는다. 막는 것은 단순히 붙인 느낌 — 각자 카메라를 보고 나란히 · 줄로 · 무리로 선 구성( + > < * )이 목록에 없고, 장면마다 모두가 누군가와 이어져 있다(마주 보거나 · 바라보는 사람 곁에서 자기 일을 하거나 · 함께 찍혔거나 · 시험을 통과한 짝)"""
    rows, scenes = _scenes()
    assert len(rows) == len(P.people()) and len(scenes) >= 60
    assert not [r[0] for r in rows if re.search(r'[+<>*]', r[2])]
    assert all('&' in r[2] or re.fullmatch(r'[a-z]+(-[a-z]+)*~?', r[2]) for r in rows)
    at = lambda who: {'R': 'L', 'L': 'R'}[LOOKS_AT[who[0]]] if who[1] and who[0] in LOOKS_AT else LOOKS_AT.get(who[0], '')   # noqa: E731
    tie = lambda a, b: (at(a) == 'R' and (at(b) == 'L' or b[0] in BUSY)) or (at(b) == 'L' and a[0] in BUSY) or (a[0], b[0]) in PAIRS   # noqa: E731
    for pid, who in scenes:
        for i, a in enumerate(who):
            assert any(tie(a, b) if i < j else tie(b, a) for j, b in enumerate(who) if j != i), (pid, a)
    many = {pid for pid, _ in scenes}
    for p in P.people():
        assert (p['n'] > 1) == (p['pose'][0] in TOGETHER or p['id'] in many), (p['id'], p['n'], p['pose'])


def test_nobody_stands_twice_in_one_scene():
    for pid, who in _scenes()[1]:
        pose = P.person(pid)['pose']
        assert len(pose) == len(set(pose)) >= len(who), pid


def test_every_industry_has_people_together_and_people_alone():
    """한 사람만도, 여럿만도 아니다 — 업종마다 함께 있는 연출과 혼자인 연출이 모두 넉넉하다"""
    for vid in VIDS:
        own = [p for p in P.people() if not p.get('old') and P.industry_fit(p, vid) is not None]
        many = sum(p['n'] > 1 for p in own)
        assert many >= 8 and len(own) - many >= 40, (vid, many, len(own))


def test_a_deleted_composite_opens_as_one_of_its_people():
    """지운 연출의 주소를 가진 예전 제안서 — 합성 그림이 다시 나오지도, 깨진 그림이 되지도 않는다"""
    from app.api.poc import mi_flow
    gone, ids = P.doc()['gone'], {p['id'] for p in P.people()}
    assert len(gone) >= 100 and not ids & set(gone) and set(gone.values()) <= ids
    folder = ROOT / 'app/web/public/assets/mi/people'
    for old, now in gone.items():
        body, pid = old.split('/') if '/' in old else ('full', old)
        for b in ([body] if '/' in old else ['full', 'upper']):
            assert not (folder / b / f'{pid}.webp').exists(), (old, b)
            src = f'/assets/mi/people/{b}/{pid}.webp'
            assert P.person_of(src) == (now, b) and P.deleted(src)
            assert (folder.parents[2] / mi_flow.person_src(src, b).lstrip('/')).exists(), src
    assert P.person_of('/assets/mi/people/upper/cu_fan.webp') == ('cu_fan', 'upper')   # 상반신은 그대로, 전신만 지운 연출
    assert not P.deleted('/assets/mi/people/upper/cu_fan.webp') and not P.deleted('/assets/mi/people/upper/home.webp?v=1')
    assert mi_flow.person_src('/assets/mi/people/full/ht_kiosk_help.webp', 'full') == P.person(gone['ht_kiosk_help'])['full']['src']


def test_every_person_slot_says_whom_it_wants():
    assert len(SLOTS) == 21
    for f, n, im in SLOTS:
        assert im['want'] and set(im['want']) <= set(P.doc()['kinds']), (f, n)
        w, h = im['box']
        assert 60 < w < 260 and 120 < h < 260, (f, n, im['box'])
        for cell in im.get('near') or []:
            assert cell in SPEC[f]['cells'], (f, n, cell)


@pytest.mark.parametrize('vid', VIDS)
def test_every_industry_has_several_stagings_for_every_slot(vid):
    """어느 업종의 어느 인물 칸이든 그 업종에 맞고 칸에 크게 들어가는 연출이 다섯 이상, 바탕 자세로도 셋 이상 다르다 — 33명을 돌려 쓰던 때에는 한 사람이 열두 업종에 섰다"""
    for f, n, im in SLOTS:
        fit = [p for p in P.people() if p.get(im['body']) and not p.get('old') and P.industry_fit(p, vid) is not None and im['want'][0] in P.kinds_in(p, vid) and P._room(p, im['body'], im['box'])[0] >= P.SMALL]
        assert len(fit) >= 5, (vid, f, n, len(fit))
        assert len({p['pose'][0] for p in fit}) >= 3, (vid, f, n)


def test_every_industry_has_its_own_people_not_only_the_generic_ones():
    own = Counter(v for p in P.people() for v in P.industries(p)[0] if v != '*')
    assert min(own[v] for v in VIDS) >= 12, sorted((own[v], v) for v in VIDS)[:5]


# ------------------------------------------------------------------ 고르기
@pytest.mark.parametrize('f, n, vid, text, near, want', [
    # 7-2 이해관계자 — 요구서의 조직 · 직무 이름
    ('L_TOC_MI72A', 'zp0', 'fb_cafe', '점포개발팀', '매출 대비 효과', {'k_work_plum', 'k_marketing_f', 'k_consult_m', 'k_lead_camel', 'k_brand_talk', 'k_plan_pair'}),
    ('L_TOC_MI72A', 'zp1', 'ht_large', '프런트 · 객실팀', '업무 편의 · 응대', {'ht_concierge', 'ht_bell', 'k_room_f', 'of_front_char', 'ht_house', 'ht_front_pair'}),
    ('L_TOC_MI72A', 'zp1', 'pb_agency', '민원실 공무원', '업무 편의 · 응대', {'k_buyer_f', 'k_file_gray', 'k_gov_f', 'k_finance_m', 'of_staff_white', 'pb_office_team'}),
    ('L_TOC_MI72A', 'zp1', 'ed_k12', '교사 · 학생', '수업 편의', {'ed_teacher_f', 'ed_teacher_m', 'ed_pupil', 's_remote_f'}),
    ('L_TOC_MI72B', 'zp1', 'of_hq', '시공사', '공기 · 원가', {'mf_lead', 'd_super_m', 'd_civil_m', 'd_worker_m', 'd_electric_m'}),
    ('L_TOC_MI72B', 'zp2', 'rs_apt', '설계사', '배선 · 평면', {'d_arch_f', 'd_arch_m', 'd_arch_f_camel', 'd_arch_m_camel', 'k_space_f'}),
    # 6-1 이용자 유형
    ('L_TOC_MI61', 'gp0', 'ht_mid', '비즈니스', '', {'ht_traveler', 'ht_biz_brown', 'ht_biz_black', 'ht_guest_steel'}),
    ('L_TOC_MI61', 'gp2', 'rs_apt', '1인 가구', '', {'rs_single_f', 'rt_single', 'ma_commuter', 'rs_wait_sky'}),
    ('L_TOC_MI61', 'gp2', 'ed_k12', '학부모', '', {'ed_parent_brown'}),
    ('L_TOC_MI61', 'gp0', 'ed_k12', '초등학생', '', {'ed_pupil'}),
    ('L_TOC_MI61', 'gp0', 'mi_military', '장병', '', {'mil_box', 'mil_tech', 'mil_duty', 'mil_carrier'}),
    ('L_TOC_MI61', 'gp1', 'fn_bank', '시니어', '', {'rs_senior_m', 'fn_elder_gray'}),
    ('L_TOC_MI61', 'gp1', 'rt_hyper', '맞벌이 부부', '', {'rt_dual_couple'}),
    ('L_TOC_MI61', 'gp1', 'rs_senior', '자녀 · 보호자', '', {'rs_child_couple', 'rs_app_beige', 'rs_son_app', 'rs_visit_app'}),
    # 병원의 손님 — 외투 · 카디건을 입은 환자와 보호자
    ('L_TOC_MI72B', 'zp4', 'md_clinic', '환자 보호자', '대기 · 안내', {'md_guard_m', 'md_guard_f', 'md_patient_home', 'md_patient_m', 'md_patient_f', 'md_seat_violet', 'md_bench_teal'}),
    # 2-2 서비스 — 말하는 서비스를 하는 기사
    ('L_TOC_MI22', 'sp', 'md_hospital', '', '원격 관제 운영 대행 없음', {'s_remote_f', 's_call_gray', 's_noc_m', 's_noc_lead'}),
    # 3-1 기다리는 사람은 그 업종의 줄 · 대기
    ('L_TOC_MI31', 'cut', 'ht_large', '', '체크인 대기 18분', {'ht_wait_couple', 'ht_wait_wine', 'ht_traveler'}),
    ('L_TOC_MI31', 'cut', 'md_clinic', '', '접수 · 수납 대기 진료 대기 호출', {'md_bench_teal', 'md_wait_m', 'md_patient_f', 'md_seat_violet', 'md_puzzled_sky', 'md_kiosk_line'}),
    # 6-3 새 경험
    ('L_TOC_MI63', 'cp', 'ed_univ', '', '증명서 무인 발급', {'kiosk', 'ed_kiosk_white', 'rs_kiosk_brown'}),
    # 새로 그린 상황(2026-12-29) — 흰 가운 · 조리복 · 환자복 · 휠체어 · 지팡이 · 헤드셋
    ('L_TOC_MI72A', 'zp0', 'md_tertiary', '병원장', '투자 · 일정', {'md_doctor_chief', 'k_elder_dean', 'k_chair_m'}),
    ('L_TOC_MI72A', 'zp1', 'md_hospital', '진료과장 · 전문의', '진료 시간', {'md_doctor_m', 'md_doctor_f', 'md_doctor_f_navy', 'md_doctor_smile', 'md_doctor_break'}),
    ('L_TOC_MI72A', 'zp1', 'md_clinic', '약사', '복약 상담', {'md_pharmacist'}),
    ('L_TOC_MI72A', 'zp1', 'mf_factory', '연구소 · 품질팀', '시험 · 분석', {'mf_rnd_f', 'ed_lab_head'}),
    ('L_TOC_MI72A', 'zp1', 'ed_k12', '급식 영양사', '위생 점검', {'ed_dietitian', 'rs_dietitian', 'ed_cook_white', 'mf_cook_sky', 'md_meal_gray'}),
    ('L_TOC_MI72A', 'zp1', 'fb_rest', '주방장 · 조리팀', '주문 확인', {'fb_cook_dark'}),
    ('L_TOC_MI72A', 'zp1', 'fn_bank', '비대면 상담 콜센터', '대기 시간', {'fn_call_f', 's_call_sky', 's_call_gray', 'oe_call_f'}),
    ('L_TOC_MI72A', 'zp2', 'pb_transport', '통합 관제실', '상황실 모니터링', {'pb_noc_m', 'mf_noc_lead', 's_noc_m', 's_noc_lead'}),
    ('L_TOC_MI61', 'gp0', 'md_tertiary', '입원 환자', '', {'md_wheel_patient', 'md_wheel_rehab', 'md_wheel_clinic'}),
    ('L_TOC_MI61', 'gp1', 'rs_senior', '지팡이를 짚는 어르신', '', {'rs_elder_cane', 'md_elder_cane', 'pb_elder_cane'}),
    ('L_TOC_MI31', 'cut', 'pb_transport', '', '교통약자 휠체어 승차 대기', {'pb_wheel_m', 'pb_wheel_phone', 'cu_wheel_steel', 'cu_wheel_black'}),
])
def test_the_person_is_the_one_the_words_beside_the_slot_speak_of(f, n, vid, text, near, want):
    for seed in ('가', '나', '다', '라'):
        got = pick(f, n, vid, text, near, seed=seed)
        assert got and got['id'] in want, (f, n, vid, text, got and (got['id'], got['role']))


# 그 업종이 아니면 튀는 차림 · 든 것(자세 이름 = 스튜디오 원본) — 간호복 · 가운 · 팝콘 · 유니폼 · 앞치마 · 선물 · 쇼핑백 · 장바구니 · 캐리어
WEAR = {'fn_bank': {'ns', 'gs', 'pc', 'dr', 'fn', 'br', 'ps', 'gf', 'bs', 'sh', 'gl', 'cinema', 'family', 'visitors', 'selfie', 'boy'},
        'md_hospital': {'gs', 'pc', 'dr', 'fn', 'br', 'ps', 'ow', 'sh', 'gl', 'cinema', 'family', 'selfie'},
        'of_hq': {'ns', 'gs', 'pc', 'dr', 'fn', 'br', 'ps', 'ow', 'gf', 'bs', 'sh', 'hm', 'gl', 'cinema', 'family', 'visitors', 'selfie', 'boy'},
        'mf_factory': {'ns', 'gs', 'pc', 'dr', 'fn', 'br', 'ps', 'ow', 'gf', 'bs', 'sh', 'hm', 'gl', 'cinema', 'family', 'visitors', 'selfie', 'boy', 'baby', 'us'}}


@pytest.mark.parametrize('vid', WEAR)
def test_clothes_of_another_industry_never_stand_in(vid):
    for seed in range(12):
        for f, n, im in SLOTS:
            got = pick(f, n, vid, seed=str(seed))
            # 짐(쇼핑백 · 장바구니)이 보이지 않게 허리 위에서 자른 연출(전신이 없다)은 외투 · 카디건을 입은 방문객일 뿐이다
            odd = WEAR[vid] - ({'sh', 'hm'} if not got.get('full') else set())
            assert got and P.industry_fit(got, vid) is not None and not odd & set(got['pose']), (vid, f, n, got['id'], got['pose'])


def test_a_person_without_a_full_picture_never_stands_in_a_full_slot():
    """짐을 든 사람을 허리 위에서 자른 연출(외투 · 카디건)은 상반신 칸에만 — 전신 칸에 서면 이름과 다른 짐이 보인다"""
    half = {p['id'] for p in P.people() if not p.get('full')}
    assert len(half) >= 25 and {'md_guard_f', 'ed_parent_f'} <= half
    for vid in VIDS:
        for f, n, im in SLOTS:
            ids = {pid for _, pid in P.rank(slot(f, n), vid)}
            assert not (im['body'] == 'full' and ids & half), (vid, f, n)
    assert P.picture('md_guard_f', 'full')['src'].endswith('/upper/md_guard_f.webp')   # 저장된 값이 다른 종류의 칸으로 옮겨 가도 깨진 주소가 되지 않는다


def test_uniforms_stay_in_the_barracks():
    for p in P.people():
        if '전투복' in p['role']:
            assert set(P.industries(p)[0] | P.industries(p)[1]) == {'mi_military'}, p['id']
    assert all(p['id'].startswith('mil_') or '*' in p['main'] + p['also'] or 'PB' in p['main'] + p['also'] or 'mi_military' in P.industries(p)[0] | P.industries(p)[1]
               for p in P.people() if P.industry_fit(p, 'mi_military') is not None)


def test_a_hard_hat_is_the_builder_everywhere_but_the_user_only_in_a_plant():
    """공사 조끼 · 안전모는 「시공」 · 「서비스」 — 「사용 조직」 · 「발주」로는 제조 · 물류에서만(only)"""
    lead = P.person('mf_lead')
    assert 'u' in P.kinds_in(lead, 'mf_factory') and 'u' not in P.kinds_in(lead, 'fn_bank') and 'd' in P.kinds_in(lead, 'fn_bank')
    for vid in ('fn_bank', 'of_hq', 'md_hospital', 'ht_large', 'fb_cafe'):
        for seed in range(8):
            for n in ('zp0', 'zp1'):
                got = pick('L_TOC_MI72A', n, vid, seed=str(seed))
                assert not {'ld', 'wr', 'tc'} >= set(got['pose']), (vid, n, got['id'])


def test_a_sheet_never_shows_the_same_person_or_pose_twice():
    for vid in VIDS:
        for f in ('L_TOC_MI23', 'L_TOC_MI61', 'L_TOC_MI72A', 'L_TOC_MI72B'):
            rows = [slot(f, n) for g, n, _ in SLOTS if g == f]
            got = P.assign(rows, vid, seed=vid)
            assert len(got) == len(rows), (vid, f)
            assert len(set(got.values())) == len(rows)
            poses = Counter(x for pid in got.values() for x in P.person(pid)['pose'])
            assert max(poses.values()) == 1, (vid, f, got)


def test_a_seated_person_does_not_sit_among_standing_ones_unless_the_words_ask():
    """칸마다 통째로 들어가므로 앉은 사람은 선 사람만큼 커 보인다 — 6-1(전신 셋)에는 글이 바로 그 사람을 부를 때만"""
    rows = lambda **t: [slot('L_TOC_MI61', n, t.get(n, '')) for f, n, _ in SLOTS if f == 'L_TOC_MI61']   # noqa: E731
    for vid in VIDS:
        for seed in range(4):
            got = P.assign(rows(), vid, seed=str(seed))
            assert not P.SIT & {x for pid in got.values() for x in P.person(pid)['pose']}, (vid, got)
    asked = P.assign(rows(gp0='휠체어 이용객'), 'pb_transport', seed='가')
    assert '휠체어' in P.person(asked['L_TOC_MI61.gp0'])['role'], asked


WHEEL = {'md_wheel_patient', 'md_wheel_rehab', 'md_wheel_clinic', 'pb_wheel_phone', 'cu_wheel_black', 'rt_wheel_wine', 'ed_wheel_gray', 'pb_wheel_m', 'of_wheel_navy', 'cu_wheel_steel'}
COOK = {'ed_dietitian', 'rs_dietitian', 'ed_cook_white', 'mf_cook_sky', 'fb_cook_dark'}
CALL = {'s_call_gray', 's_call_sky', 's_noc_m', 's_noc_lead', 'pb_noc_m', 'mf_noc_lead'}


@pytest.mark.parametrize('vid, name, never', [
    ('md_clinic', '감기 · 비염 환자', WHEEL), ('md_clinic', '안과 환자', WHEEL), ('md_hospital', '외래 환자', WHEEL), ('md_ltc', '요양보호사', WHEEL),
    ('md_tertiary', '환자 보호자', WHEEL | {'md_elder_cane'}), ('md_ltc', '입소 어르신', {'md_doctor_visit'}), ('md_clinic', '피부과 고객', {'sv_derma_dr'}),
    ('ed_k12', '급식 먹는 학생', COOK), ('ed_k12', '급식 지도 교사', COOK), ('ed_univ', '어학 교수', {'ed_lab_head'}),
    ('rs_officetel', '건물 관리인', CALL), ('mi_military', '관리병', CALL), ('mf_logistics', '단기·교대 근무자', CALL),
])
def test_a_common_word_does_not_call_a_marked_person(vid, name, never):
    """「환자 · 관리 · 급식 · 요양」 같은 흔한 낱말로 휠체어 환자 · 상담원 · 영양사가 서지 않는다 — 공간 자료의 이용자 이름 1,343개로 재서 찾은 것"""
    for body, box in (('full', (108, 196)), ('upper', (130, 230))):
        for seed in range(4):
            top = P.rank(dict(body=body, want='cu', box=box, text=name, near='', key=name), vid, str(seed))[0][1]
            assert top not in never, (body, P.person(top)['role'])


@pytest.mark.parametrize('vid, name, one', [
    ('md_hospital', '입원 환자', WHEEL), ('md_ltc', '재활 환자', WHEEL), ('md_clinic', '휠체어 이용자', WHEEL), ('pb_transport', '교통약자', WHEEL),
    ('fn_hq', '전화 상담원', {'fn_call_f'} | CALL), ('pb_agency', '관제 요원', CALL), ('of_hq', '영양사', COOK), ('md_ltc', '입소 어르신', {'md_elder_cane', 'rs_elder_cane', 'pb_elder_cane'}),
])
def test_the_right_word_still_calls_the_marked_person(vid, name, one):
    for seed in range(4):
        top = P.rank(dict(body='full', want='cu', box=(108, 196), text=name, near='', key=name), vid, str(seed))[0][1]
        assert top in one, P.person(top)['role']


def test_a_marked_situation_stands_only_where_the_words_speak_of_it():
    """휠체어 · 지팡이 · 급식 조리사 · 상담원 — 뜻이 뚜렷한 사람은 곁의 글이 부를 때만(목록의 ask=)"""
    marked = {p['id'] for p in P.people() if p.get('ask')}
    assert {'pb_wheel_phone', 'of_wheel_navy', 'mf_cook_sky', 'pb_elder_cane', 'fn_call_f'} <= marked
    for vid in VIDS:
        for seed in range(3):
            got = P.assign([slot(f, n) for f, n, _ in SLOTS], vid, seed=str(seed))
            assert not marked & set(got.values()), (vid, marked & set(got.values()))


@pytest.mark.parametrize('vid,name,together', [
    ('fb_cafe', '재택근무 직장인', False), ('fb_rest', '바텐더', False), ('rt_hyper', '주류 담당 직원', False), ('md_tertiary', '보호자', False), ('rt_flag', '쇼룸을 둘러보는 손님', False),
    ('vn_cinema', '영화관 매니저', False), ('ed_academy', '재수생', False), ('sv_laundry', '스팀 세탁 담당', False), ('ht_mid', '운영팀장', False),
    ('ht_stay', '가족 여행객', True), ('rs_apt', '신혼부부', True), ('rt_mall', '친구와 온 손님', True), ('tp_park', '아이와 함께 온 가족', True), ('md_hospital', '아기와 부모', True)])
def test_a_slot_that_names_one_person_shows_one_person(vid, name, together):
    """이름이 적힌 칸(6-1 이용자 · 7-2 이해관계자) — 한 사람을 말하면 한 사람, 가족 · 친구처럼 여럿을 말하면 함께 있는 사람들"""
    got = [pick('L_TOC_MI61', 'gp0', vid, name, seed=str(k))['n'] for k in range(12)]
    assert sum((n >= 2) == together for n in got) >= 11, (vid, name, got)


def test_a_deck_does_not_repeat_a_person():
    for vid in ('ht_large', 'fb_cafe', 'rt_hyper', 'md_hospital', 'mf_factory', 'ad_ooh', 'mi_military', 'sv_laundry', 'rg_church'):
        rows = [slot(f, n) for f, n, _ in SLOTS if f not in ('L_TOC_MI11K', 'L_TOC_MI72A')]
        got = P.assign(rows, vid, seed=vid)
        assert len(got) == len(rows) and len(set(got.values())) == len(rows), vid
    used = [P.person(got[rows[0]['key']])['full']['src']]
    again = P.assign(rows[:1], vid, used=used, seed=vid)
    assert again[rows[0]['key']] != got[rows[0]['key']], '이미 이 제안서에 놓인 사람(그림 주소로 알려 준다)은 다시 쓰지 않는다'


def test_the_same_request_gets_the_same_people_and_other_customers_get_others():
    rows = [slot(f, n) for f, n, _ in SLOTS]
    a = P.assign(rows, 'fb_cafe', seed='C 커피')
    assert a == P.assign(rows, 'fb_cafe', seed='C 커피')
    others = [P.assign(rows, 'fb_cafe', seed=f'고객 {i}') for i in range(8)]
    seen = {pid for g in others for pid in g.values()}
    assert len(seen) >= 38, ('고객마다 다른 연출', len(seen))


def test_the_picked_person_fills_the_slot():
    """좁은 칸(7-2B)에 넓은 무리를 넣으면 사람이 콩알만 해진다 — 칸 높이의 70% 이상으로 서는 연출만"""
    for vid in VIDS:
        for f, n, im in SLOTS:
            got = pick(f, n, vid, seed='폭')[im['body']]
            assert min(1, (im['box'][0] / im['box'][1]) / (got['w'] / got['h'])) >= .7, (vid, f, n, got['src'])


def test_an_unknown_industry_still_gets_people_who_fit_anywhere():
    for vid in ('', 'zz_unknown'):
        got = pick('L_TOC_MI13', 'np', vid)
        assert got and '*' in got['main'] + got['also']
    # 묶음만 아는 고객(호텔) — 그 묶음의 사람
    assert P.industry_fit(pick('L_TOC_MI61', 'gp0', 'HT', '가족'), 'ht_large') is not None


def test_src_round_trip():
    p = P.person('barista')
    assert P.person_of(p['upper']['src']) == ('barista', 'upper')
    assert P.person_of({'src': p['full']['src'] + '?v=abc'}) == ('barista', 'full')
    assert P.person_of('/assets/mi/people/cut-ht_guest.webp') == ('ht_guest', 'full')
    assert P.person_of('/assets/mi/people/full/nobody.webp') is None and P.person_of('img/ph/fb-counter-menu.jpg') is None
    assert P.picture('barista', 'upper') == {'src': '/assets/mi/people/upper/barista.webp', 'fit': 'contain', 'keep': True, 'name': p['role']}


def test_api_picks_for_the_sheets_the_browser_sends():
    out = P.api({'vertical': 'bs_std_md_hospital', 'seed': 'M 의료원', 'used': [], 'sheets': [
        {'f': 'L_TOC_MI72B', 't': {str(SPEC['L_TOC_MI72B']['cells'][f'zn{k}']['i']): w for k, w in enumerate(['시행사', '시공사', '설계사', '원무팀', '<b>환자</b>'])}},
        {'f': 'L_TOC_MI31', 't': {}}, {'f': 'L_VS_CORE_1', 't': {}}]})
    a, b, c = out['picks']
    assert sorted(a) == sorted(str(im['i']) for im in SPEC['L_TOC_MI72B']['imgs'].values() if im.get('body')) and len(b) == 1 and c == {}
    assert all(v['src'].startswith('/assets/mi/people/upper/') and v['fit'] == 'contain' and v['name'] for v in a.values())
    roles = [P.person(P.person_of(v['src'])[0]) for v in a.values()]
    assert P.api({}) == {'picks': []} and P.api({'sheets': 'x'}) == {'picks': []}
    assert any('환자' in ' '.join(p['words']) for p in roles), [p['id'] for p in roles]
