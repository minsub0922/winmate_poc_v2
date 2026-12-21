# -*- coding: utf-8 -*-
"""가치 제안 (VP) 상세 장의 BEFORE · AFTER 사람 — 연출 컷 표 · 문장 → 상황 · 고르기 규칙 (app/api/vp_people.py).

사용자 지시(2026-12-14 저녁): "vp 상세에 before/after 이미지가 부적절한게 너무 많아!! 전부 개선해. 필요하면 새로 생성해"
→ 표준 덱 264줄은 줄마다 손으로 고른 컷을 쓴다(본보기 문장의 여덟째 값) · 맞는 연출이 없어 비운 자리는 없다 · 점수로 고르는 것은 새로 쓴 문장뿐이다.
같은 날 밤: "여전히 너무 맞지 않아. before/after 메시지부터 이미지까지 적절하지않아" · "필요하면 인물 이미지는 더 생성해! 메시지랑 맞아야해"
→ 문장을 다시 썼다: BEFORE = 그 제품이 없을 때의 수고 · 불편, AFTER = 도입 뒤 달라진 모습, 둘 다 그 자리의 그림에 보이는 동작을 말한다.
  새 문장은 적힌 동작 낱말(줄 · 수기 · 포스터 · 태블릿 …)로 읽는다 — 주어가 없어도 그 동작을 하는 쪽의 흔한 역할로."""
import json
from pathlib import Path

from app.api import vp_people as V

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / 'app/web/public'
ROWS = json.loads((ROOT / 'app/scripts/vertical_standard/vp_people_rows.json').read_text(encoding='utf-8'))['decks']
DECKS = json.loads((ROOT / 'app/web/src/domain/templates/standard_vertical_scenarios.json').read_text(encoding='utf-8'))


def test_every_cut_has_its_picture_and_known_vocabulary():
    d = V.doc()
    assert len(d['people']) == 145 and len(d['corpus']) == 528 and len(d['verticals']) == 44
    assert all(len(row) == 8 and row[7] in d['_by'] for row in d['corpus'])   # 본보기 문장마다 손으로 고른 컷
    for p in d['people']:
        assert p['src'] == V.DIR + p['id'] + '.webp' and (PUBLIC / p['src'].lstrip('/')).is_file(), p['id']
        assert p['stage'] and all(k in d['stages'] for k in p['stage']) and all(r in d['roles'] for r in p['roles']), p['id']
        assert p['kind'] in d['kinds'] and p['mems'] and p['pics']
    # 화면용 요약은 같은 컷을 같은 차례로 — 고르기 규칙 · 본보기 문장은 싣지 않는다
    app = json.loads((ROOT / 'app/web/src/domain/templates/vp_people.json').read_text(encoding='utf-8'))
    assert [p['id'] for p in app['people']] == [p['id'] for p in d['people']] and 'corpus' not in app and app['stages'] == d['stages']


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
    원인 — 인물 칸(124×220)은 그림을 통째로 넣어 보여 준다. 가로세로가 제각각인 그림을 넣으면 넓은 그림(여러 명 · 소파 · 벤치)일수록 사람이 작아진다(얼굴 12.7px ~ 47.3px).
    → 모든 컷은 칸과 같은 비율의 한 가지 틀이고, 앞에 선 사람의 얼굴 높이가 칸에서 26 ~ 32px, 장면 속 뒷사람도 22px 아래로 내려가지 않는다."""
    d = V.doc()
    fw, fh = d['frame']
    sizes = set()
    for p in d['people']:
        w, h = _webp_size(PUBLIC / p['src'].lstrip('/'))
        assert (w, h) == (p['w'], p['h']) and w * fh == h * fw, (p['id'], w, h)      # 칸과 같은 비율 → 칸을 꽉 채운다
        sizes.add((w, h))
        assert 26 <= p['face'] <= 32, (p['id'], p['face'])
        assert 22 <= p['faceMin'] <= p['face'], (p['id'], p['faceMin'])
    assert len(sizes) == 1, sizes
    faces = sorted(p['face'] for p in d['people'])
    assert faces[-1] / faces[0] <= 1.25      # 가장 큰 사람과 가장 작은 사람의 차이(예전 3.7배)


def test_a_standard_sentence_reads_as_it_was_labelled():
    row = ROWS['bs_std_fb_qsr']['1'][0]['B']   # 셀프 주문 키오스크의 BEFORE — 카운터 줄
    text, want = row['text'], row['id']
    assert '줄' in text
    n = V.need(text, 'B', 'FB', 'fb_qsr', '삼성 키오스크')
    assert n['by'] == 'label' and n['role'] in V.person(want)['roles'] and n['keys'][0] == ('crowd', 10)   # 그 문장이 바라는 것 = 손으로 고른 컷이 보여 주는 것
    assert n['pick'] == want
    got = V.rank(text, 'B', 'FB', 'fb_qsr', '삼성 키오스크')
    top = got[0]
    assert top['id'] == want and top['hand'] and top['fit'] == 'ok' and V.person(top['id'])['kind'] == 'scene'   # 줄 = 여러 사람 장면
    assert len(got) > 3 and not any(c.get('hand') for c in got[1:]) and len({c['id'] for c in got}) == len(got)   # 그 뒤는 점수로 고른 다음 후보


def test_a_sentence_very_close_to_a_standard_one_gets_the_cut_chosen_by_hand_for_it():
    row = ROWS['bs_std_md_tertiary']['2'][1]   # 간호 태블릿 업무 — 종이 차트 → 병상 옆 태블릿
    near = row['B']['text'].replace('입력합니다', '입력하곤 합니다')
    assert near != row['B']['text']
    n = V.need(near, 'B', 'MD', 'md_tertiary', '갤럭시 탭')
    assert n['by'] == 'near' and n['pick'] == row['B']['id']
    assert V.rank(near, 'B', 'MD', 'md_tertiary', '갤럭시 탭')[0]['id'] == row['B']['id']
    exact = V.rank(row['A']['text'], 'A', 'MD', 'md_tertiary', '갤럭시 탭')[0]
    assert exact['id'] == row['A']['id'] and exact['hand']
    # 같은 문장이 여러 업종에 있으면 그 업종에서 고른 컷
    seen, checked = {}, 0
    for sid, sheets in ROWS.items():
        for rows in sheets.values():
            for r in rows:
                for ph in ('B', 'A'):
                    seen.setdefault((ph, r[ph]['text']), {})[sid] = r[ph]['id']
    for (ph, text), by in seen.items():
        if len(set(by.values())) > 1:
            for sid, pid in by.items():
                short = sid.replace('bs_std_', '')
                assert V.rank(text, ph, V.industry(short), short)[0]['id'] == pid, (sid, text)
                checked += 1
    assert checked >= 2


def test_a_new_sentence_is_read_from_its_subject_and_action():
    n = V.need('환자가 접수 창구 앞에서 오래 기다립니다', 'B', 'MD', 'md_hospital', '삼성 키오스크')
    assert n['by'] == 'words' and n['role'] == 'c.patient' and dict(n['keys'])['wait'] >= 10
    got = V.rank('환자가 접수 창구 앞에서 오래 기다립니다', 'B', 'MD', 'md_hospital', '삼성 키오스크')
    assert got and got[0]['fit'] == 'ok' and 'wait' in V.person(got[0]['id'])['stage']
    # 주어가 아닌 자리의 사람은 읽지 않는다: '직원 없이' 는 직원의 장면이 아니다
    assert V._actor('직원 없이 바로 객실로 갑니다') is None and V._actor('환자 정보가 안전하게 지켜집니다') is None
    assert V._actor('행원이 고객 서류를 출력합니다') == 's.bank' and V._actor('고객과 직원이 막힘없이 소통합니다') == 'staff'


def test_an_unreadable_sentence_gets_no_picture():
    assert V.need('', 'B')['by'] == '' and V.rank('', 'A') == []
    assert V.rank('여름철 매장이 무척 덥습니다', 'B', 'FB', 'fb_cafe', '360 시스템에어컨') == []   # 사람도 동작도 적혀 있지 않다 — 짐작하지 않는다
    assert V.rank('알 수 없는 문장입니다', 'B', 'FB', 'fb_cafe') == []


def test_a_sentence_without_a_subject_is_read_from_the_action_it_names():
    # 새 문장은 그림에 보이는 동작을 적는다 — 주어가 없어도 그 동작을 하는 쪽(손님 | 직원)의 이 업종에서 흔한 역할로 읽는다
    new = '재고 수량을 수기로 세어 장부에 옮깁니다'   # 표준 덱에 없는 문장
    n = V.need(new, 'B', 'FB', 'fb_qsr', 'SmartThings Pro')
    assert n['by'] == 'cue' and dict(n['keys']).get('clip') == 11 and V.doc()['roles'][n['role']][1] != 'cust'
    top = V.rank(new, 'B', 'FB', 'fb_qsr', 'SmartThings Pro')[0]
    assert set(V.person(top['id'])['stage']) & {'clip', 'patrol'}
    n = V.need('덥다는 불만이 자리마다 나옵니다', 'B', 'FB', 'fb_cafe', '360 시스템에어컨')
    assert n['by'] == 'cue' and V.doc()['roles'][n['role']][1] == 'cust' and dict(n['keys']).get('worry') == 11
    top = V.rank('키오스크에서 바로 주문합니다', 'A', 'FB', 'fb_qsr', '삼성 키오스크')[0]
    assert V.person(top['id'])['stage'][0] == 'kiosk'
    # 부정문은 그 동작으로 읽지 않는다
    assert 'wait' not in dict(V.need('기다리지 않고 바로 받아 갑니다', 'A', 'FB', 'fb_qsr')['keys'])


def test_no_waiting_picture_for_a_sentence_about_not_waiting():
    got = V.rank('손님이 기다리지 않고 바로 주문합니다', 'A', 'FB', 'fb_qsr', '삼성 키오스크')
    assert got and all(V.person(c['id'])['stage'][0] not in ('wait', 'crowd', 'ticket', 'seek', 'worry') for c in got)


def test_cuts_stay_inside_their_industry():
    for c in V.rank('환자가 진료 대기실에 앉습니다', 'B', 'MD', 'md_clinic'):
        p = V.person(c['id'])
        assert not p['only'] or 'MD' in p['only'] or 'md_clinic' in p['only'], c
    # 의사 · 간호 컷은 식음 매장 문장에 오르지 않는다
    ids = {c['id'] for c in V.rank('직원이 매장을 돌며 점검합니다', 'B', 'FB', 'fb_cafe')}
    assert ids and not ids & {'dv-doctor-m', 'dv-doctor-f', 'st-nurse', 'dv-care-worker'}


def _slots(deck):
    out = []
    for sheet, rows in sorted(deck.items()):
        for r, row in enumerate(rows):
            for ph in ('B', 'A'):
                out.append({'key': (sheet, r, ph), 'sheet': sheet, 'row': r, 'phase': ph, 'text': row[ph]['text'], 'tag': '',
                            'keep': row[ph]['id'], 'was': row[ph]['text'], 'fit': row[ph]['fit'], 'stage': row[ph]['key']})
    return out


def test_every_standard_deck_chosen_from_scratch_is_the_table_chosen_by_hand():
    for sid, deck in ROWS.items():
        short = sid.replace('bs_std_', '')
        slots = [dict(s, keep=None, was='') for s in _slots(deck)]   # 놓아 둔 컷 없이 문장만으로 고른다
        got = V.assign(slots, V.industry(short), short)
        assert {k: c and c['id'] for k, c in got.items()} == {s['key']: s['keep'] for s in _slots(deck)}, sid
        pics = [k for c in got.values() if c for k in V.person(c['id'])['pics']]
        assert len(pics) == len(set(pics)) == sum(len(V.person(s['keep'])['pics']) for s in _slots(deck)), sid   # 한 벌에 같은 그림은 한 번 · 빈 자리 없음


def test_cuts_chosen_by_hand_are_not_dropped_by_the_pose_rules():
    # 일부러 이은 줄 — 혼자 있던 사람(전)이 후 그림에서 직원 · 일행과 함께 나온다(같은 바탕 자세가 전 · 후에 있다)
    found = [(sid, sheet, r) for sid, sheets in ROWS.items() for sheet, rows in sheets.items() for r, row in enumerate(rows)
             if {m['root'] for m in V.person(row['B']['id'])['mems']} & {m['root'] for m in V.person(row['A']['id'])['mems']}]
    assert found
    sid, sheet, r = found[0]
    short, row = sid.replace('bs_std_', ''), ROWS[sid][sheet][r]
    got = V.assign(_slots(ROWS[sid]), V.industry(short), short)
    assert got[(sheet, r, 'B')]['id'] == row['B']['id'] and got[(sheet, r, 'A')]['id'] == row['A']['id']
    # 그래도 이미 쓴 그림은 다시 쓰지 않는다
    again = V.assign(_slots(ROWS[sid]), V.industry(short), short, used=[row['B']['id']])
    assert again[(sheet, r, 'B')] is None or again[(sheet, r, 'B')]['id'] != row['B']['id']


def test_new_sentences_never_show_a_picture_twice_and_a_row_never_the_same_pose_on_both_sides():
    texts = [('손님이 카운터 앞에 길게 줄을 섭니다', '손님이 키오스크로 직접 주문합니다'), ('직원이 종이 점검표에 손으로 기록합니다', '직원이 태블릿으로 바로 기록합니다'),
             ('고객이 매장 입구에서 길을 찾습니다', '고객이 화면을 보고 매장으로 이동합니다'), ('점주가 매장을 돌며 점검합니다', '점주가 휴대폰으로 원격 확인합니다')]
    slots = [{'key': (i // 2, i % 2, ph), 'sheet': i // 2, 'row': i % 2, 'phase': ph, 'text': t, 'tag': ''} for i, pair in enumerate(texts) for ph, t in zip('BA', pair)]
    got = V.assign(slots, 'RT', 'rt_mall')
    assert sum(1 for c in got.values() if c) >= 6 and not any(c and c.get('hand') for c in got.values())
    pics = [k for c in got.values() if c for k in V.person(c['id'])['pics']]
    assert len(pics) == len(set(pics))
    for (sheet, r, ph), c in got.items():
        other = got.get((sheet, r, 'A' if ph == 'B' else 'B'))
        if c and other:
            assert not {m['root'] for m in V.person(c['id'])['mems']} & {m['root'] for m in V.person(other['id'])['mems']}, (sheet, r)


def test_a_reworded_sentence_keeps_its_cut_and_a_new_one_is_chosen_again():
    slots = _slots(ROWS['bs_std_fb_cafe'])
    first = slots[0]
    slots[0] = dict(first, text='늘 ' + first['text'])          # 조금 고쳐 쓴 문장
    slots[1] = dict(slots[1], text='손님이 키오스크로 직접 주문하고 결제합니다')              # 새로 쓴 문장
    got = V.assign(slots, 'FB', 'fb_cafe')
    assert got[first['key']]['id'] == first['keep']
    assert got[slots[1]['key']] and V.person(got[slots[1]['key']]['id'])['stage'][0] == 'kiosk'
    same = V.assign(slots, 'FB', 'fb_cafe')
    assert {k: c and c['id'] for k, c in got.items()} == {k: c and c['id'] for k, c in same.items()}   # 같은 입력이면 같은 결과


def test_the_standard_decks_carry_the_placed_cuts():
    fills = DECKS['fills']
    empty = 0
    for sid, sheets in ROWS.items():
        cores = {x['f']: x for x in fills[sid] if V.is_core(x['f'])}
        assert len(cores) == 3, sid
        seen = []
        for sheet, rows in sheets.items():
            fill = cores['L_VS_CORE_' + sheet]
            assert not set(fill['t']) & {'3', '8', '10', '15'} and fill['t']['2'].startswith('“'), (sid, sheet)
            for i, (row, ph, cell) in V.CORE_SLOTS.items():
                want, im = rows[row][ph], fill['img'][str(i)]
                assert fill['t'][str(cell)] == want['text'], (sid, sheet, i)
                if want['id']:
                    assert im == V.picture(want['id']), (sid, sheet, i)
                    seen += V.person(want['id'])['pics']
                else:
                    assert im == V.empty(), (sid, sheet, i)
                    empty += 1
        assert len(seen) == len(set(seen)), sid   # 한 벌에 같은 그림은 한 번
    assert empty == 0   # 맞는 연출이 없어 비운 자리는 없다(2026-12-14 저녁 — 줄마다 손으로 골랐다)


def test_the_screen_request_is_bounded_and_answers_by_key():
    r = V.api({'vertical': 'bs_std_fb_cafe', 'used': ['/assets/vp/people/upper/sc-queue.webp'], 'slots': [
        {'key': 'a', 'sheet': 0, 'row': 0, 'phase': 'B', 'text': '점심 피크에 손님이 몰립니다', 'tag': '삼성 키오스크'},
        {'key': 'b', 'sheet': 0, 'row': 0, 'phase': 'after', 'text': '손님이 키오스크로 직접 주문합니다', 'tag': '삼성 키오스크'},
        {'key': 'c', 'sheet': 0, 'row': 1, 'phase': 'B', 'text': '알 수 없는 문장입니다'}, {'no': 'key'}, 'junk']})
    assert set(r['picks']) == {'a', 'b', 'c'} and r['picks']['c'] is None
    assert r['picks']['a']['id'] != 'sc-queue' and r['picks']['a']['src'].startswith(V.DIR)   # 이미 쓴 컷은 다시 쓰지 않는다
    assert r['picks']['b']['stage'] == 'kiosk' and r['picks']['b']['name']
    assert V.api({})['picks'] == {} and len(V.api({'slots': [{'key': str(n), 'text': 'x'} for n in range(200)]})['picks']) == 60
