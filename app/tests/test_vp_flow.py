# -*- coding: utf-8 -*-
"""가치 제안 (VP) 파트의 마지막 단계 — 요구사항 인용 옮기기 · 예전 칸 정리 · BEFORE · AFTER 사람 고르기 (app/api/poc/vp_flow.py)."""
import json
from pathlib import Path
from types import SimpleNamespace

from app.api import vp_people
from app.api.poc import vp_flow

ROOT = Path(__file__).resolve().parents[2]
DECKS = json.loads((ROOT / 'app/web/src/domain/templates/standard_vertical_scenarios.json').read_text(encoding='utf-8'))['fills']


def part(sid='bs_std_fb_cafe'):
    """표준 덱의 가치 제안 장들을 견본으로 가진 한 파트 — 문구는 견본 그대로 시작한다"""
    out = []
    for x in DECKS[sid]:
        if x['f'] == 'L_VS_NEEDS' or vp_people.is_core(x['f']):
            out.append({'f': x['f'], 'kind': 'generic', 't': dict(x['t']), 'ex_t': dict(x['t']), 'ex_img': dict(x['img']), 'img': dict(x['img'])})
    return out


def test_the_need_quote_comes_from_the_needs_sheet_and_old_cells_are_dropped():
    slides = part()
    needs, core2 = slides[0], slides[2]
    needs['t'].update({'14': '“주문 줄이 길어 점심 손님을 놓치고 싶지 않아요.”', '4': '구현 수단', '3': '고객 니즈'})
    core2['t'].update({'2': '모델이 쓴 부제', '8': '예전 단계 2', '3': '01'})
    vp_flow.texts(slides)
    assert core2['t']['2'] == '“주문 줄이 길어 점심 손님을 놓치고 싶지 않아요.”' and not set(core2['t']) & {'3', '8', '10', '15'}
    assert not set(needs['t']) & {'3', '4', '5'}
    assert slides[1]['t']['2'] == needs['t']['7'] and slides[3]['t']['2'] == needs['t']['21']
    vp_flow.texts(slides)   # 몇 번 불러도 같다
    assert core2['t']['2'] == '“주문 줄이 길어 점심 손님을 놓치고 싶지 않아요.”'


def test_the_column_the_composer_chose_wins_and_a_bare_quote_gets_its_marks():
    slides = part()
    slides[0]['t']['21'] = '매장을 열고 닫는 일을 쉽게 하고 싶어요.'
    slides[1]['col'] = 2
    vp_flow.texts(slides)
    assert slides[1]['t']['2'] == '“매장을 열고 닫는 일을 쉽게 하고 싶어요.”'


def test_without_a_needs_sheet_the_quote_is_emptied_not_left_from_the_exemplar():
    slides = [sl for sl in part() if sl['f'] != 'L_VS_NEEDS']
    vp_flow.texts(slides)
    assert all(sl['t']['2'] == '' for sl in slides)


def test_kept_and_fixed_sheets_are_not_touched():
    slides = part()
    slides[1]['keep'] = True
    slides[1]['t']['2'] = '그대로 둘 글'
    before = json.dumps(slides[1], ensure_ascii=False, sort_keys=True)
    vp_flow.texts(slides)
    vp_flow.people({'vertical': 'fb_cafe'}, slides)
    assert json.dumps(slides[1], ensure_ascii=False, sort_keys=True) == before


def test_people_on_kept_sheets_and_other_parts_are_not_used_again():
    slides = part()
    slides[2]['keep'] = True                                    # 그대로 두는 장의 사람
    held = {vp_people.person_of(v)['id'] for v in slides[2]['img'].values() if vp_people.person_of(v)}
    core = slides[1]
    core['t']['7'] = '점심시간에 손님이 계산대 앞에 길게 줄을 섭니다'   # 줄 장면 — 그대로 두는 장에 이미 있는 줄 장면 컷은 못 쓴다
    vp_flow.people({'vertical': 'fb_cafe', 'used_pictures': ['/assets/vp/people/upper/sc-crowd.webp', 'img/bs/p-qm55c.png']}, slides)
    got = vp_people.person_of(core['img']['2'])
    assert got and got['id'] not in held and got['id'] != 'sc-crowd'


def test_unchanged_sentences_keep_the_exemplar_people():
    slides = part()
    vp_flow.people({'vertical': 'fb_cafe'}, slides)
    for sl in slides[1:]:
        for i in vp_people.CORE_SLOTS:
            was = sl['ex_img'][str(i)]
            if was.get('src'):
                assert sl['img'][str(i)] == was and sl['img_meta'][str(i)]['kept'] is True, (sl['f'], i)


def test_a_new_sentence_gets_a_cut_for_its_situation_and_a_plain_one_gets_a_seamless_cut():
    slides = part()
    core = slides[1]
    core['t']['7'] = '점심시간에 손님이 계산대 앞에 길게 줄을 섭니다'      # 새로 쓴 BEFORE
    core['t']['9'] = '운영 효율이 개선됩니다'                              # 사람도 동작도 없는 AFTER
    vp_flow.people({'vertical': 'fb_cafe'}, slides)
    got = vp_people.person_of(core['img']['2'])
    assert got and core['img_meta']['2']['stage'] in ('crowd', 'wait') and core['img_meta']['2']['fit'] == 'ok'   # 줄을 선 장면이 보이는 컷
    after = vp_people.person_of(core['img']['3'])   # 사람도 동작도 없는 문장 — 비우지 않고 그 업종의 '도입 후' 모습으로 잇는다(2026-12-24 seamless match)
    assert after and after['id'] != got['id'] and core['img_meta']['3']['fit'] == 'tmp'
    pics = [k for sl in slides[1:] for i in vp_people.CORE_SLOTS for p in [vp_people.person_of(sl['img'][str(i)])] if p for k in p['pics']]
    assert len(pics) == len(set(pics))   # 한 파트에 같은 그림은 한 번


def test_install_runs_after_the_text_step_and_after_the_last_step_of_a_part():
    calls = []
    slides = part()
    slides[2]['t']['2'] = '모델이 쓴 부제'

    def fill_part_text(ctx, plan, part_, pp, slides_, llm):
        calls.append('text')

    def enforce_linked(ctx, part_, slides_):
        calls.append('linked')
        slides_[1]['t']['7'] = '직원이 매장을 돌며 가격표를 교체합니다'   # 마지막 단계(검수)가 문장을 고쳤다
        return 3

    auto = SimpleNamespace(fill_part_text=fill_part_text, enforce_linked=enforce_linked)
    vp_flow.install(auto)
    vp_flow.install(auto)   # 두 번 붙여도 한 번만
    auto.fill_part_text({'vertical': 'fb_cafe'}, {}, {}, {}, slides, None)
    assert calls == ['text'] and slides[2]['t']['2'] == slides[0]['t']['14']
    assert auto.enforce_linked({'vertical': 'fb_cafe'}, {}, slides) == 3 and calls == ['text', 'linked']
    got = vp_people.person_of(slides[1]['img']['2'])
    # 고쳐 쓴 문장으로 다시 고른다 — 그 문장이 말하는 상황(무게 9 이상: 판 · 가격표 교체 / 물건 운반)이 보이는 컷. 견본 문장에 손으로 골라 둔 컷이 아니다
    shown = {k for k, w in vp_people.need('직원이 매장을 돌며 가격표를 교체합니다', 'B', 'FB', 'fb_cafe')['keys'] if w >= vp_people.OK}
    assert got and slides[1]['img_meta']['2']['why'] == 'vp_people' and set(got['stage']) & shown and slides[1]['img_meta']['2']['stage'] in shown
    assert got['id'] != vp_people.person_of(slides[1]['ex_img']['2'])['id'] and not slides[1]['img_meta']['2']['kept']
