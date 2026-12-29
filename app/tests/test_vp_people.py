# -*- coding: utf-8 -*-
"""가치 제안 (VP) 상세 장의 BEFORE · AFTER 사람 — 연출 컷 표 · 업종 × 제품/솔루션 사례 · 문장 → 상황 · 고르기 규칙 (app/api/vp_people.py).

사용자 지시(2026-12-28): "어색하게 서로 다른 asset 을 합쳐서 표현하는게 있는데 다빼. 하나의 에셋으로만 표현하게해. 그리고 업종별 제품,솔루션 별 더 다양하게 케이스 나눠서 최대한 만들어내봐."
사용자 지시(2026-12-29): "사람이 꼭 하나여야 하는게 아니라 서로다른 asset 을 단순 합성한 느낌이 나는것만 정리해야해"
→ 컷 = 한 사람(또는 함께 찍힌 사진) × 차림, 또는 서로 보고 같은 일을 하는 두 사람. 사례는 업종 44 × 그 업종에 놓는 제품/솔루션 전부에 있다."""
import json
from collections import Counter, defaultdict
from pathlib import Path

from app.api import vp_people as V

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / 'app/web/public'
T = ROOT / 'app/web/src/domain/templates'
ROWS = json.loads((ROOT / 'app/scripts/vertical_standard/vp_people_rows.json').read_text(encoding='utf-8'))['decks']
DECKS = json.loads((T / 'standard_vertical_scenarios.json').read_text(encoding='utf-8'))
CASES = json.loads((T / 'vp_cases.json').read_text(encoding='utf-8'))
# 사람 연출이 뜻을 갖지 않는 부품 · 해외 전용 분류
NO_CASE = {'g_storage', 'g_network', 'g_medical', 'supply', 'mob_acc', 'kit_acc'}


def roots(pid):
    return {m['root'] for m in V.person(pid)['mems']}


# 둘이 함께 있는 컷 — 마주 보며 이야기하거나 · 휴대폰을 함께 보거나 · 아이와 나란히 걷거나 · 같은 작업복으로 붙어 선 짝. 눈가림 시험에서 붙인 느낌이 없던 유형만(작업 폴더 winmatev2-vp-lab/r15/pairs15.mjs)
WITH = {'lunchm+lunchw', 'lunchm+lunchw-gmgw', 'couplew+lunchw', 'couplew+lunchw-phlw', 'drinks+boy', 'popcorn+boy', 'popcorn+drinks', 'tech+worker', 'gift+hq', 'tourist+couplew', 'tourist+lunchw'}


def test_a_cut_is_one_photo_or_two_people_who_belong_together():
    d = V.doc()
    assert len(d['people']) >= 380
    bodies, people = defaultdict(set), {}
    for p in d['people']:
        assert p['base'] and p['src'] == V.DIR + p['id'] + '.webp' and (PUBLIC / p['src'].lstrip('/')).is_file(), p['id']
        assert p['pics'] == [p['id']]   # 여러 컷을 겹쳐 만든 장면이면 다른 컷 이름이 함께 적힌다
        bodies[p['base']].add(tuple(m['root'] for m in p['mems']))
        people.setdefault(p['base'], p['n'])
        assert people[p['base']] == p['n'], p['id']
    # 같은 바탕에는 언제나 같은 사람들 — 얼굴을 옮긴 컷이 없다
    assert all(len(b) == 1 for b in bodies.values()), {k: v for k, v in bodies.items() if len(v) > 1}
    # 둘 이상 나오는 것은 함께 찍힌 사진 셋(일행 · 아이와 부부 · 사진을 찍는 연인)과 함께 있는 짝뿐이다. 짝은 도입 뒤(AFTER)에만 선다
    assert {b for b, n in people.items() if n > 1} == {'couple', 'baby', 'selfie'} | WITH
    pair = {p['id'] for p in d['people'] if p['base'] in WITH}
    assert all(p['ph'] == 'A' for p in d['people'] if p['id'] in pair)
    assert not [r for r in CASES['rows'] if r[5] in pair] and 100 <= sum(r[7] in pair for r in CASES['rows']) <= .2 * len(CASES['rows'])
    # 같은 두 사람(옷 색만 다른 동료 · 부부)은 업종마다 둘까지 — 되풀이되는 그림으로 보이지 않게. 같은 컷은 업종마다 한 번
    for v in d['verticals']:
        here = [r[7] for r in CASES['rows'] if r[0] == v and r[7] in pair]
        assert sum(V.person(x)['base'].startswith('lunchm+lunchw') for x in here) <= 2 and len(here) == len(set(here)), (v, here)
    # 예전 컷(두 컷을 겹친 장면 sc-* · 얼굴을 옮긴 역할 dv-*)의 그림도 남지 않았다
    files = {f.stem for f in (PUBLIC / V.DIR.lstrip('/')).glob('*.webp')}
    assert files == set(d['_by'])
    assert not [f for f in files if f.startswith(('sc-', 'dv-', 'st-', 'sp-'))]


def test_the_table_uses_known_words_and_the_screen_gets_only_a_summary():
    d = V.doc()
    assert len(d['verticals']) == 44 and len(d['corpus']) == 2 * len(CASES['rows'])
    for p in d['people']:
        assert p['stage'] and all(k in d['stages'] for k in p['stage']) and all(r in d['roles'] for r in p['roles']), p['id']
        assert all(v == '*' or v in d['verticals'] for v in p['inds'] + (p['only'] or [])), p['id']
    app = json.loads((T / 'vp_people.json').read_text(encoding='utf-8'))
    assert [row[0] for row in app['people']] == [p['id'] for p in d['people']] and 'corpus' not in app and app['stages'] == d['stages'] and app['rev'] == d['rev'] == CASES['rev']


def _webp_size(path):
    """WebP 그림의 가로 · 세로(px) — 머리말만 읽는다"""
    b = path.read_bytes()[:40]
    assert b[:4] == b'RIFF' and b[8:12] == b'WEBP', path
    kind = b[12:16]
    if kind == b'VP8X':
        return 1 + int.from_bytes(b[24:27], 'little'), 1 + int.from_bytes(b[27:30], 'little')
    if kind == b'VP8L':
        n = int.from_bytes(b[21:25], 'little')
        return 1 + (n & 0x3FFF), 1 + ((n >> 14) & 0x3FFF)
    return int.from_bytes(b[26:28], 'little') & 0x3FFF, int.from_bytes(b[28:30], 'little') & 0x3FFF


def test_every_picture_shares_one_frame_and_a_similar_person_size():
    """사용자(2026-12-20): "이미지 사이즈가 극단적으로 작은 것들이 있는데 유사하게 맞춰야해"
    인물 칸(124×220)은 그림을 통째로 넣어 보여 준다 → 모든 컷은 칸과 같은 비율의 한 가지 틀이고, 사람 크기(키에서 잰 얼굴 높이 기준 size, 칸 px)가 서로 비슷하다."""
    d = V.doc()
    fw, fh = d['frame']
    sizes = {_webp_size(PUBLIC / p['src'].lstrip('/')) for p in d['people']}
    assert len(sizes) == 1 and all(w * fh == h * fw for w, h in sizes), sizes
    grown = [p['size'] for p in d['people'] if p['pose'] not in ('girl', 'boy') and '+' not in p['base']]
    assert max(grown) / min(grown) <= 1.35, (min(grown), max(grown))
    # 둘이 함께 있는 컷은 폭이 넓어 조금 작다 — 한 사람 컷의 보통 크기(32)보다 20% 넘게 작아지지 않는다
    assert min(p['size'] for p in d['people'] if '+' in p['base']) >= .8 * 32


def test_every_industry_has_a_case_for_every_product_and_solution_it_uses():
    product = json.loads((ROOT / 'app/data/vertical_space_product.json').read_text(encoding='utf-8'))
    solution = json.loads((ROOT / 'app/data/vertical_space_solution.json').read_text(encoding='utf-8'))
    want = {(v['id'], p) for v in product['verticals'] for s in v['spaces'] for p in s['products'] if p not in NO_CASE}
    want |= {(v['id'], p['solution']) for v in solution['verticals'] for s in v['spaces'] for p in s['solutions']}
    have = Counter((r[0], r[1]) for r in CASES['rows'])
    assert not sorted(want - set(have))[:20]
    assert len(want) >= 900 and len(CASES['rows']) >= 1900 and sum(1 for n in have.values() if n >= 2) >= 0.95 * len(have)   # 거의 모든 조합에 둘 이상
    # 같은 업종 안에서 같은 문장이 되풀이되지 않는다
    for short in V.doc()['verticals']:
        texts = [t for r in CASES['rows'] if r[0] == short for t in (r[4], r[6])]
        assert len(texts) - len(set(texts)) <= 2, (short, [t for t, n in Counter(texts).items() if n > 1])


def test_people_in_cases_belong_to_the_industry_and_change_between_before_and_after():
    d = V.doc()
    used = Counter()
    for v, item, _, _, before, b, after, a, _ in CASES['rows']:
        for pid in (b, a):
            assert V._allowed(V.person(pid), d['verticals'][v], v), (v, item, pid)
        assert not roots(b) & roots(a), (v, item, b, a)   # 전과 후는 서로 다른 사람
        assert before != after
        used.update((b, a))
    assert len(used) >= 0.97 * len(d['people'])   # 만들어 둔 차림은 거의 모두 어딘가에 선다
    # 업종마다 서로 다른 컷이 넉넉히 선다
    for short in d['verticals']:
        cuts = [c for r in CASES['rows'] if r[0] == short for c in (r[5], r[7])]
        assert len(set(cuts)) >= min(24, 0.6 * len(cuts)), (short, len(set(cuts)), len(cuts))


def test_a_case_sentence_gets_the_person_placed_for_it():
    row = ROWS['bs_std_fn_bank']['1'][1]['B']   # 대기 순서 화면의 BEFORE — 번호표를 들고 기다리는 고객
    n = V.need(row['text'], 'B', 'FN', 'fn_bank', '스마트 사이니지')
    assert '번호표' in row['text'] and n['by'] == 'label' and n['pick'] == row['id'] and n['role'] in V.person(row['id'])['roles']
    got = V.rank(row['text'], 'B', 'FN', 'fn_bank', '스마트 사이니지')
    assert got[0]['id'] == row['id'] and got[0]['hand'] and got[0]['fit'] == 'ok'
    assert len(got) >= 3 and not any(c.get('hand') for c in got[1:]) and len({c['id'] for c in got}) == len(got)
    # 같은 문장이 여러 업종에 있으면 그 업종에 세운 컷 — 업종마다 차림이 다르다
    seen = defaultdict(dict)
    for v, item, _, _, before, b, _, _, _ in CASES['rows']:
        seen[(item, before)][v] = b
    many = [(k, by) for k, by in seen.items() if len(by) >= 6]
    assert many
    for (item, text), by in many:
        assert len(set(by.values())) >= 0.6 * len(by), (text, by)
        for v, pid in list(by.items())[:4]:
            assert V.rank(text, 'B', V.industry(v), v, CASES['items'][item][0])[0]['id'] == pid, (v, text)
    # 그 업종에 없는 문장이면 다른 업종의 컷 가운데 이 업종에 세울 수 있는 차림만
    for v in ('mf_factory', 'mi_military', 'fb_cafe', 'md_ltc'):
        for (item, text), _ in many[:6]:
            assert all(V._allowed(V.person(c['id']), V.industry(v), v) for c in V.rank(text, 'B', V.industry(v), v)), (v, text)


def test_a_sentence_very_close_to_a_case_gets_its_person():
    row = ROWS['bs_std_md_tertiary']['2'][1]   # 간호 태블릿 업무 — 기록하러 자리를 비운 간호사 → 병상 옆 태블릿
    near = row['B']['text'].replace('기다립니다', '기다리곤 합니다')
    assert near != row['B']['text']
    n = V.need(near, 'B', 'MD', 'md_tertiary', '갤럭시 탭')
    assert n['by'] == 'near' and n['pick'] == row['B']['id'] and V.rank(near, 'B', 'MD', 'md_tertiary', '갤럭시 탭')[0]['id'] == row['B']['id']


def test_product_names_of_real_proposals_find_their_cases():
    d = V.doc()
    for key, name, _ in d['items']:
        assert V.item_of(name) == key, (name, V.item_of(name))
    for name, key in (('삼성 스마트 사이니지 QMC 시리즈', 'lcd_std'), ('삼성 옥외 사이니지 OHA', 'lcd_out'), ('무풍 시스템에어컨 4Way', 'sac_sm'), ('비스포크 AI 콤보 세탁기', 'wash'), ('갤럭시 탭 S11 Ultra', 'tab'), ('삼성 녹스 매니지', 's_knox'),
                      ('SmartThings Pro 에너지', 's_stp'), ('LED 조명 평판등', 'light'), ('더 월 IWC', 'led_in'), ('비즈니스 TV BEF-H', 'btv'), ('', ''), ('알 수 없는 제품', '')):
        assert V.item_of(name) == key, (name, V.item_of(name))


def test_a_new_sentence_is_read_from_its_subject_and_action():
    n = V.need('환자가 접수 창구 앞에서 오래 기다립니다', 'B', 'MD', 'md_hospital', '삼성 키오스크')
    assert n['by'] == 'words' and n['role'] == 'c.patient' and dict(n['keys'])['wait'] >= 10
    got = V.rank('환자가 접수 창구 앞에서 오래 기다립니다', 'B', 'MD', 'md_hospital', '삼성 키오스크')
    assert got and got[0]['fit'] == 'ok' and 'wait' in V.person(got[0]['id'])['stage']
    # 줄을 선다는 문장 — 여럿이 몰린 장면은 없다(사람을 겹쳐 세우지 않는다) → 기다리는 사람
    top = V.rank('손님이 카운터 앞에 길게 줄을 섭니다', 'B', 'RT', 'rt_mall')[0]
    assert top['fit'] == 'ok' and 'wait' in V.person(top['id'])['stage'] and V.person(top['id'])['n'] == 1
    # 주어가 아닌 자리의 사람은 읽지 않는다: '직원 없이' 는 직원의 장면이 아니다
    assert V._actor('직원 없이 바로 객실로 갑니다') is None and V._actor('환자 정보가 안전하게 지켜집니다') is None
    assert V._actor('행원이 고객 서류를 출력합니다') == 's.bank' and V._actor('고객과 직원이 막힘없이 소통합니다') == 'staff'


def test_a_sentence_without_a_subject_is_read_from_the_action_it_names():
    new = '재고 수량을 수기로 세어 장부에 옮깁니다'   # 사례에 없는 문장
    n = V.need(new, 'B', 'FB', 'fb_qsr', 'SmartThings Pro')
    assert n['by'] == 'cue' and dict(n['keys']).get('clip') == 11 and V.doc()['roles'][n['role']][1] != 'cust'
    top = V.person(V.rank(new, 'B', 'FB', 'fb_qsr', 'SmartThings Pro')[0]['id'])
    assert set(top['stage']) & {'clip', 'patrol'} and top['stage'][0] != 'tablet'   # 종이로 적는다는 문장에 태블릿을 든 사람이 서지 않는다
    n = V.need('덥다는 불만이 자리마다 나옵니다', 'B', 'FB', 'fb_cafe', '360 시스템에어컨')
    assert n['by'] == 'cue' and V.doc()['roles'][n['role']][1] == 'cust' and dict(n['keys']).get('worry') == 11
    top = V.rank('키오스크에서 바로 주문합니다', 'A', 'FB', 'fb_qsr', '삼성 키오스크')[0]
    assert V.person(top['id'])['stage'][0] == 'kiosk'
    # 부정문은 그 동작으로 읽지 않는다
    assert 'wait' not in dict(V.need('기다리지 않고 바로 받아 갑니다', 'A', 'FB', 'fb_qsr')['keys'])


def test_a_plain_sentence_gets_the_people_of_the_same_industry_and_product():
    # 2026-12-24 — "연출이라는건 exact match 가 아니라 seamless match 면 돼": 사람도 동작도 적혀 있지 않은 문장도 칸을 비우지 않는다.
    assert V.need('', 'B')['by'] == '' and V.rank('', 'A') == []   # 문장이 없으면 고르지 않는다
    for text, ph, short, tag in (('여러모로 아쉬움이 남습니다', 'B', 'fb_cafe', '360 시스템에어컨'), ('운영 효율이 개선됩니다', 'A', 'fb_cafe', 'SmartThings Pro'), ('현장 관리 수준이 높아집니다', 'A', 'mf_factory', '안전관리 솔루션'), ('번거로움이 계속됩니다', 'B', 'md_hospital', '스마트 사이니지')):
        n, got = V.need(text, ph, V.industry(short), short, tag), V.rank(text, ph, V.industry(short), short, tag)
        assert n['by'] == 'seamless' and got and all(c['fit'] == 'tmp' for c in got), (text, n)
        fits = {pose for r in V.doc()['corpus'] if r[0] == ph and r[4] == short and r[6] == tag for pose in r[8].split()}
        assert V.person(got[0]['id'])['pose'] in fits, (text, got[0], fits)   # 이 업종 × 이 제품의 사례에 설 수 있는 사람이 먼저
    n = V.need('알 수 없는 문장입니다', 'B', 'FB', 'fb_cafe', '')
    assert n['by'] == 'seamless' and V.rank('알 수 없는 문장입니다', 'B', 'FB', 'fb_cafe', '')   # 제품을 몰라도 그 업종에 흔한 사람


def test_a_sentence_never_seen_before_gets_a_person_that_suits_it():
    """새 문장은 비슷한 사례의 표로 고른다 — 사례 문장을 하나씩 지우고(처음 보는 문장인 것처럼) 골라도 그 문장에 설 수 있다고 적어 둔 자세가 대체로 나온다"""
    d = V.doc()
    near = {(e['ph'], V._norm(e['text'])): e for e in d['_near']['rows']}
    rows = [r for r in d['corpus'] if len(r[8].split()) > 1][::9]
    assert len(rows) >= 300
    hit = 0
    for ph, text, _, ind, short, _, tag, _, fits in rows:
        e = near[(ph, V._norm(text))]
        held, e['poses'] = e['poses'], []
        try:
            vote = V.votes(text, ph, ind, short, tag)
        finally:
            e['poses'] = held
        pool = {p['pose'] for p in V._pool(d, ph, text, ind, short, tag)}
        top = max((x for x in vote if x in pool), key=lambda x: vote[x], default=None)
        hit += top in fits.split()
    assert hit / len(rows) >= 0.68, hit / len(rows)
    # 누구의 이야기인지 적혀 있지 않아도 사례에서 읽는다 — 헤매는 손님 자리에 안내 직원이, 병상 옆 기록 자리에 사무직이 서지 않는다
    pose = lambda text, ph, short, tag: V.person(V.rank(text, ph, V.industry(short), short, tag)[0]['id'])['pose']   # noqa: E731
    assert pose('매장 위치를 몰라 헤맵니다', 'B', 'rt_mall', '삼성 키오스크') in ('cd', 'cv', 'pz', 'hm', 'cm')
    assert pose('침상 옆에서 바로 기록합니다', 'A', 'md_hospital', '갤럭시 탭') == 'ns'
    assert pose('지시서를 태블릿으로 받습니다', 'A', 'mf_factory', '갤럭시 탭') in ('tc', 'sv')


def test_every_industry_and_item_gets_a_person_for_before_and_after():
    # "제품/솔루션 별로 key message 가 있는데 그 모든 경우와 현재 가지고 있는 업종까지 고려해서 그 모든 케이스를 커버"(2026-12-23) —
    #   제품 · 솔루션 · 서비스 전부 × 업종 44개 × 전 · 후: 사람 · 동작이 적히지 않은 문장이어도, 그 업종에 세울 수 있는 차림의 컷이 하나는 나온다.
    d = V.doc()
    empty = []
    for short, ind in d['verticals'].items():
        for _, tag, _ in d['items']:
            for ph, text in (('B', f'{tag} 도입 전에는 불편이 큽니다'), ('A', f'{tag} 도입 뒤에는 한결 수월합니다')):
                got = V.rank(text, ph, ind, short, tag)
                if not got:
                    empty.append((short, tag, ph))
                assert all(V._allowed(V.person(c['id']), ind, short) for c in got), (short, tag, ph)
    assert not empty, empty[:8]


def test_a_whole_deck_of_plain_sentences_is_filled_with_different_people():
    # 한 벌(상세 3장 · 6줄 · 12칸)을 사람 · 동작이 없는 문장으로만 채워도 12칸이 모두 서로 다른 사람으로 찬다(옷 색만 다른 같은 사람도 되풀이로 본다) — 업종 44개 모두
    d = V.doc()
    for short, ind in d['verticals'].items():
        tags = [row[6] for row in d['corpus'] if row[4] == short and row[0] == 'B'][:6]
        slots = [{'key': f'{i}{ph}', 'sheet': i // 2, 'row': i % 2, 'phase': ph, 'text': f'{tag} 도입 ' + ('전에는 불편이 큽니다' if ph == 'B' else '뒤에는 한결 수월합니다'), 'tag': tag} for i, tag in enumerate(tags) for ph in 'BA']
        picks = V.assign(slots, ind, short)
        assert len(slots) == 12 and all(picks[sl['key']] for sl in slots), (short, [k for k, v in picks.items() if not v])
        bodies = [m['root'] for sl in slots for m in V.person(picks[sl['key']]['id'])['mems']]
        assert len(bodies) == len(set(bodies)), (short, [b for b, n in Counter(bodies).items() if n > 1])


def test_a_pose_that_fights_the_sentence_is_not_placed():
    """독립 검토(2026-12-28)에서 나온 부딪침 — 더위를 말하는데 외투, 큰 화면을 말하는데 휴대폰을 보는 사람, 카페가 아닌 곳의 바리스타, 상자를 든 채 설거지 … 는 표의 규칙(rules)으로 막는다"""
    d = V.doc()
    # 사례에 세운 컷은 모두 규칙을 지킨다(표준 덱의 줄은 사람이 하나씩 보고 정한 것이라 뺀다)
    for v, item, _, _, before, b, after, a, deck in CASES['rows']:
        if not deck:
            for ph, text, pid in (('B', before, b), ('A', after, a)):
                assert not V.clash(V.person(pid)['pose'], ph, text, d['verticals'][v], v, item), (v, item, text, pid)
    # 새 문장도 같은 규칙으로 고른다
    def poses(text, ph, short, tag=''):
        got = V.rank(text, ph, V.industry(short), short, tag)
        assert got, (text, short)
        return {V.person(c['id'])['pose'] for c in got}
    winter = {'cm', 'cv', 'tr', 'ct', 'cd', 'hm', 'sh'}
    assert not poses('한여름이면 대기실이 몹시 덥습니다', 'B', 'pb_agency', '360 시스템에어컨') & winter
    assert not poses('붐벼도 매장이 내내 시원합니다', 'A', 'rt_mall', '무풍 시스템에어컨') & winter
    assert not poses('로비의 큰 화면에 안내가 또렷하게 뜹니다', 'A', 'rt_mall', '스마트 사이니지') & {'ph', 'couple', 'sf', 'cm'}   # 화면 대신 휴대폰을 보는 사람
    assert 'br' not in poses('데운 음식을 바로 냅니다', 'A', 'fb_rest', '전자레인지') and 'br' in poses('손님께 음료를 바로 건넵니다', 'A', 'fb_cafe', 'SmartThings Pro')
    assert not poses('젖은 식기를 손으로 닦습니다', 'B', 'of_hq', '식기세척기') & {'cr', 'wk', 'us'}   # 두 손이 찬 사람 · 안내하는 손짓
    assert not poses('어디서나 업무를 바로 봅니다', 'A', 'of_hq', '갤럭시 북') & {'sv', 'bk', 'tc'}      # 노트북 이야기에 태블릿
    assert not poses('대피한 사람을 바로 확인합니다', 'A', 'mf_factory', '안전관리 솔루션') & {'lm', 'lw', 'of', 'bk'}   # 위급한 때 커피 · 웃음
    assert not poses('아이들이 수업에 집중합니다', 'A', 'ed_k12', '공기청정기') & {'gw', 'gm', 'dr', 'boy'}
    # 업종을 몰라도 문장만으로 막을 수 있는 것은 막고, 업종이 있어야 아는 규칙은 넘어간다
    assert V.clash('cm', 'B', '여름이면 매장이 덥습니다') and not V.clash('gs', 'A', '편히 쉽니다') and V.clash('gs', 'A', '편히 쉽니다', 'OF', 'of_hq') and not V.clash('gs', 'A', '편히 쉽니다', 'HT', 'ht_mid')


def test_no_waiting_picture_for_a_sentence_about_not_waiting():
    got = V.rank('손님이 기다리지 않고 바로 주문합니다', 'A', 'FB', 'fb_qsr', '삼성 키오스크')
    assert got and all(V.person(c['id'])['stage'][0] not in ('wait', 'ticket', 'seek', 'worry') for c in got)


def test_outfits_stay_inside_their_industry():
    d = V.doc()
    text = '직원이 매장을 돌며 점검합니다'
    for short, ind in d['verticals'].items():
        for c in V.rank(text, 'B', ind, short) + V.rank('이용자가 편하게 머뭅니다', 'A', ind, short):
            p = V.person(c['id'])
            assert not p['only'] or short in p['only'], (short, p['id'])
    poses = lambda short: {V.person(c['id'])['pose'] for ph in 'BA' for t in (text, '직원이 태블릿으로 확인합니다') for c in V.rank(t, ph, V.industry(short), short)}   # noqa: E731
    assert 'ns' not in poses('fb_cafe') and 'wr' not in poses('of_hq') and 'br' not in poses('fn_bank')   # 간호 차림 · 작업복 · 바리스타
    # 전투복은 군 시설에서만, 군 시설 문장에 매장 앞치마는 서지 않는다
    mil = [p for p in d['people'] if '-mil' in p['id']]
    assert mil and all(p['only'] == ['mi_military'] for p in mil) and not poses('mi_military') & {'ow', 'ps', 'br', 'ns'}
    # 세부 업종을 모르고 묶음만 알면 그 묶음의 업종에 세울 수 있는 차림까지, 아무것도 모르면 어디나 어울리는 차림만
    assert all(not V.person(c['id'])['only'] or any(d['verticals'][v] == 'FB' for v in V.person(c['id'])['only']) for c in V.rank(text, 'B', 'FB', ''))
    assert V.rank('손님이 기다립니다', 'B') and all(not V.person(c['id'])['only'] for c in V.rank('손님이 기다립니다', 'B'))


def _slots(deck):
    return [{'key': (sheet, r, ph), 'sheet': sheet, 'row': r, 'phase': ph, 'text': row[ph]['text'], 'tag': '', 'keep': row[ph]['id'], 'was': row[ph]['text'], 'fit': row[ph]['fit'], 'stage': row[ph]['key']}
            for sheet, rows in sorted(deck.items()) for r, row in enumerate(rows) for ph in ('B', 'A')]


def test_every_standard_deck_shows_twelve_different_people_and_can_be_chosen_again():
    distinct = set()
    for sid, deck in ROWS.items():
        short = sid.replace('bs_std_', '')
        ids = [s['keep'] for s in _slots(deck)]
        bodies = [m['root'] for pid in ids for m in V.person(pid)['mems']]
        assert len(ids) == 12 and len(bodies) == len(set(bodies)), (sid, [b for b, n in Counter(bodies).items() if n > 1])   # 한 벌에 같은 사람은 한 번
        distinct |= set(ids)
        got = V.assign([dict(s, keep=None, was='') for s in _slots(deck)], V.industry(short), short)   # 놓아 둔 컷 없이 문장만으로 골라도 표 그대로
        assert {k: c and c['id'] for k, c in got.items()} == {s['key']: s['keep'] for s in _slots(deck)}, sid
    assert len(distinct) >= 280   # 표준 덱 44종에 서로 다른 컷(예전 83)


def test_new_sentences_never_show_the_same_person_twice():
    texts = [('손님이 카운터 앞에 길게 줄을 섭니다', '손님이 키오스크로 직접 주문합니다'), ('직원이 종이 점검표에 손으로 기록합니다', '직원이 태블릿으로 바로 기록합니다'),
             ('고객이 매장 입구에서 길을 찾습니다', '고객이 화면을 보고 매장으로 이동합니다'), ('점주가 매장을 돌며 점검합니다', '점주가 휴대폰으로 원격 확인합니다')]
    slots = [{'key': (i // 2, i % 2, ph), 'sheet': i // 2, 'row': i % 2, 'phase': ph, 'text': t, 'tag': ''} for i, pair in enumerate(texts) for ph, t in zip('BA', pair)]
    got = V.assign(slots, 'RT', 'rt_mall')
    assert all(got.values()) and not any(c.get('hand') for c in got.values())
    bodies = [m['root'] for c in got.values() for m in V.person(c['id'])['mems']]
    assert len(bodies) == len(set(bodies))
    # 이 제안서의 다른 장에 이미 선 사람도 다시 서지 않는다(옷 색이 달라도)
    first = got[(0, 0, 'B')]['id']
    again = V.assign(slots, 'RT', 'rt_mall', used=[first])
    assert not any(roots(first) & roots(c['id']) for c in again.values())


def test_a_reworded_sentence_keeps_its_cut_and_a_new_one_is_chosen_again():
    slots = _slots(ROWS['bs_std_fb_cafe'])
    first = slots[0]
    slots[0] = dict(first, text='늘 ' + first['text'])          # 조금 고쳐 쓴 문장
    slots[1] = dict(slots[1], text='손님이 키오스크로 직접 주문하고 결제합니다')              # 새로 쓴 문장
    got = V.assign(slots, 'FB', 'fb_cafe')
    assert got[first['key']]['id'] == first['keep'] and V.person(got[slots[1]['key']]['id'])['stage'][0] == 'kiosk'
    same = V.assign(slots, 'FB', 'fb_cafe')
    assert {k: c and c['id'] for k, c in got.items()} == {k: c and c['id'] for k, c in same.items()}   # 같은 입력이면 같은 결과


def test_the_standard_decks_carry_the_placed_cuts():
    fills = DECKS['fills']
    for sid, sheets in ROWS.items():
        cores = {x['f']: x for x in fills[sid] if V.is_core(x['f'])}
        assert len(cores) == 3, sid
        for sheet, rows in sheets.items():
            fill = cores['L_VS_CORE_' + sheet]
            assert not set(fill['t']) & {'3', '8', '10', '15'} and fill['t']['2'].startswith('“'), (sid, sheet)
            for i, (row, ph, cell) in V.CORE_SLOTS.items():
                want = rows[row][ph]
                assert fill['t'][str(cell)] == want['text'] and fill['img'][str(i)] == V.picture(want['id']), (sid, sheet, i)   # 빈 자리는 없다


def test_the_screen_request_is_bounded_and_answers_by_key():
    r = V.api({'vertical': 'bs_std_fb_cafe', 'used': [V.DIR + 'cm-navy.webp'], 'slots': [
        {'key': 'a', 'sheet': 0, 'row': 0, 'phase': 'B', 'text': '점심 피크에 손님이 몰립니다', 'tag': '삼성 키오스크'},
        {'key': 'b', 'sheet': 0, 'row': 0, 'phase': 'after', 'text': '손님이 키오스크로 직접 주문합니다', 'tag': '삼성 키오스크'},
        {'key': 'c', 'sheet': 0, 'row': 1, 'phase': 'B', 'text': '알 수 없는 문장입니다'}, {'no': 'key'}, 'junk']})
    assert set(r['picks']) == {'a', 'b', 'c'} and r['picks']['c'] and r['picks']['c']['fit'] == 'tmp'   # 읽지 못한 문장도 비우지 않는다(seamless)
    assert V.person(r['picks']['a']['id'])['pose'] != 'cm' and r['picks']['a']['src'].startswith(V.DIR)   # 이미 선 사람은 다시 쓰지 않는다
    assert r['picks']['b']['stage'] == 'kiosk' and r['picks']['b']['name']
    assert V.api({})['picks'] == {} and len(V.api({'slots': [{'key': str(n), 'text': 'x'} for n in range(200)]})['picks']) == 60


def test_the_picker_asks_for_the_order_of_one_cell():
    row = ROWS['bs_std_md_hospital']['1'][0]
    order = V.api({'vertical': 'md_hospital', 'rank': {'phase': 'B', 'text': row['B']['text'], 'tag': '병원 안내 솔루션'}})['order']
    assert order[0] == row['B']['id'] and len(order) == len(set(order)) >= 5 and all(V.person(i) for i in order)
    assert V.api({'rank': {'text': ''}}) == {'order': []}
