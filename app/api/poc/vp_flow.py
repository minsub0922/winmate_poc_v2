# -*- coding: utf-8 -*-
"""가치 제안 (VP) 파트의 코드가 맡는 일 — 구성기의 마지막 단계에 붙는다(app/api/poc/adapters/compose.py).

상세 장(L_VS_CORE_n, 2026-12-14 에 다시 그린 장 — app/scripts/vertical_standard/layouts.py core):
  1. 고객 요구사항(글 칸 2) = 같은 파트 니즈 장(L_VS_NEEDS)에서 이 제안이 답하는 니즈의 고객 목소리 그대로. 모델이 쓰지 않는다(칸 모드 고정) —
     니즈 장이 다 쓰인 뒤 코드가 옮긴다. 니즈 장이 없는 파트면 비운다(견본의 다른 고객 목소리를 남기지 않는다).
  2. BEFORE · AFTER 사람(그림 칸 2 · 3 · 4 · 5, 인물 칸) = 그 줄의 전 · 후 문장이 말하는 상황을 보여 주는 연출 컷(app/api/vp_people.py).
     사진 단계는 인물 칸을 견본 그대로 두므로(사진으로 바꾸지 않는다), 문구가 모두 정해진 뒤(가드 · 파트 검수 · 최종 점검 뒤) 여기서 고른다:
     견본 문장을 조금 고쳐 쓴 줄은 견본의 컷 그대로, 새로 쓴 줄은 그 문장에 적힌 사람 · 동작으로, 읽을 수 없는 문장은 비운다(틀린 그림보다 빈 칸).
     한 파트의 상세 장들은 함께 고른다 — 같은 그림은 한 번만, 같은 줄의 전과 후는 서로 다른 연출.
  3. 예전 장의 칸(니즈 장 3 · 4 · 5 열 이름, 상세 장 3 · 10 줄 번호 · 8 · 15 단계 2)에 남은 값은 걷어 낸다(요소가 없는 칸).
"""
from __future__ import annotations

import re
import threading
from typing import Any, Dict, List

from .. import vp_people

_LOCK = threading.Lock()
NEEDS = 'L_VS_NEEDS'
DEAD = {'needs': ('3', '4', '5'), 'core': ('3', '8', '10', '15')}   # 번호만 남은 칸(요소 없음)


def _plain(v: Any) -> str:
    return re.sub(r'<[^>]+>', ' ', str((v.get('html') if isinstance(v, dict) else v) or '')).strip()


def _column(sl: dict) -> int:
    """이 상세 장이 푸는 니즈 장의 열(0 · 1 · 2) — 구성기가 정한 열(col)이 있으면 그 열, 없으면 장 이름의 번호"""
    if sl.get('col') is not None:
        return int(sl['col'])
    m = re.search(r'(\d)$', sl['f'])
    return int(m.group(1)) - 1 if m else 0


def _open(sl: dict) -> bool:
    return not sl.get('keep') and not sl.get('fixed')


def texts(slides: List[dict]) -> None:
    """요구사항 인용을 니즈 장에서 옮기고 예전 칸의 값을 걷어 낸다 — 문구 단계가 끝날 때마다(몇 번 불러도 같다)"""
    needs = next((sl for sl in slides if sl['f'] == NEEDS and sl.get('t')), None)
    for sl in slides:
        t = sl.get('t')
        if not isinstance(t, dict) or not _open(sl):
            continue
        if sl['f'] == NEEDS:
            for k in DEAD['needs']:
                t.pop(k, None)
        elif vp_people.is_core(sl['f']):
            for k in DEAD['core']:
                t.pop(k, None)
            quote = _plain((needs.get('t') or {}).get(str(7 + 7 * _column(sl)))) if needs else ''
            if quote and not re.match(r'^[“"]', quote):
                quote = '“' + quote.strip('”"') + '”'
            t['2'] = quote


def people(ctx: dict, slides: List[dict]) -> None:
    """상세 장들의 BEFORE · AFTER 사람을 마지막 문구에 맞춰 고른다(사진 단계 뒤 · 파트의 마지막 단계)"""
    cores = [sl for sl in slides if vp_people.is_core(sl['f']) and _open(sl) and isinstance(sl.get('t'), dict)]
    if not cores:
        return
    short = str(ctx.get('vertical') or '')
    ind = vp_people.industry(short) or (ctx.get('ind') if ctx.get('ind') in (vp_people.doc().get('inds') or {}) else '') or ''
    slots, where = [], {}
    for n, sl in enumerate(cores):
        t, ex_t, ex_img = sl['t'], sl.get('ex_t') or {}, sl.get('ex_img') or {}
        for i, (row, ph, cell) in vp_people.CORE_SLOTS.items():
            kept = vp_people.person_of(ex_img.get(str(i)))
            key = (n, i)
            where[key] = sl
            slots.append({'key': key, 'sheet': n, 'row': row, 'phase': ph, 'text': _plain(t.get(str(cell))), 'tag': _plain(t.get(str(5 + 7 * row))),
                          'keep': kept and kept['id'], 'was': _plain(ex_t.get(str(cell))) if kept else ''})
    # 이 제안서에 이미 놓인 연출 컷은 다시 쓰지 않는다 — 다시 쓰지 않는 장(그대로 두는 · 내용 고정 장)의 사람과, 이번에 다시 만들지 않는 파트의 그림(요청이 알려 준다)
    used = [p['id'] for sl in slides if sl not in cores for v in (sl.get('img') or sl.get('ex_img') or {}).values() for p in [vp_people.person_of(v)] if p]
    used += [p['id'] for src in ctx.get('used_pictures') or [] for p in [vp_people.person_of(src)] if p]
    picks = vp_people.assign(slots, ind, short, used)
    for (n, i), sl in where.items():
        got = picks.get((n, i))
        img, meta = sl.setdefault('img', {}), sl.setdefault('img_meta', {})
        slot = next(x for x in slots if x['key'] == (n, i))
        if got:
            img[str(i)] = vp_people.picture(got['id'])
            meta[str(i)] = {'kind': 'person', 'why': 'vp_people', 'stage': got['key'], 'fit': got['fit'], 'kept': got['id'] == slot.get('keep') and got['s'] >= 99}
        else:   # 맞는 연출이 없다 — 일부러 비운다
            img[str(i)] = vp_people.empty()
            meta[str(i)] = {'kind': 'person', 'why': 'vp_people', 'fit': 'none', 'note': '이 문장의 상황을 보여 주는 연출이 없어 비움'}


def install(auto) -> None:
    """구성기에 붙인다 — 문구 단계 뒤에 요구사항 인용 · 예전 칸 정리, 파트의 마지막 단계(enforce_linked) 뒤에 한 번 더 + 사람 고르기."""
    with _LOCK:
        if getattr(auto, '_vp_flow', False):
            return
        auto._vp_flow = True
        fill_text = auto.fill_part_text
        linked = getattr(auto, 'enforce_linked', None)

        def fill_part_text(ctx, plan, part, pp, slides, llm):
            fill_text(ctx, plan, part, pp, slides, llm)
            texts(slides)

        auto.fill_part_text = fill_part_text
        if linked is not None:
            def enforce_linked(ctx, part, slides):
                result = linked(ctx, part, slides)
                texts(slides)
                people(ctx, slides)
                return result
            auto.enforce_linked = enforce_linked
