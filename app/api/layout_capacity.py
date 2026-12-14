"""글 칸마다 실제 화면에서 들어가는 양 — ``app/data/layout_capacity.json`` (``build/toc/mi_capacity.mjs`` 가 앱이 그리는 그대로 그려서 잰다).

서버 구성기는 화면을 보지 않는다. 칸 길이 한도를 레이아웃 글의 너비 · 높이 속성에서 어림하던 때(``compose_grounding.slot_budget``: 너비를 모르면 360px,
여러 줄 칸도 한 줄)는 한도가 실제 칸보다 길거나(검사를 다 통과한 글이 말줄임으로 잘림) 훨씬 짧았다(2026-12-14 검토). 잰 값이 있는 레이아웃(지금은
시장 분석 MI 22장)은 이 값이 한도다:

  budget   쓰는 모델에게 주는 글자 수
  fits     이 글이 그 칸에 들어가는가 — 글자 수가 아니라 너비로(한글 1, 숫자 · 영문 · 공백은 그보다 좁다), 여러 줄 칸은 낱말 단위 줄바꿈으로
  trim     들어가는 가장 긴 앞부분(낱말 경계)

칸마다 ``[per, lines, solo]`` — per: 한 줄에 들어가는 양(한글 한 글자 = 1), lines: 줄 수, solo: 옆 칸이 견본 그대로일 때의 한도. per · lines 는
「모든 칸이 한도까지 차도 잘리거나 겹치지 않는」 값이다. 같은 가로 줄에서 너비를 나눠 쓰는 칸들(``rows``)은 한 칸이 짧으면 옆 칸이 그만큼(solo 까지) 더 쓴다.
재지 않은 레이아웃은 값이 없다(None) — 구성기는 전처럼 어림값을 쓴다.
"""
from __future__ import annotations

import json
import math
import re
from functools import lru_cache
from pathlib import Path
from typing import Dict, List, Optional, Tuple

PATH = Path(__file__).resolve().parents[1] / 'data' / 'layout_capacity.json'
EPS = 0.05
BREAK = re.compile(r'<br\s*/?>|\n', re.I)
TAG = re.compile(r'<[^>]+>')
_WIDE = re.compile(r'[ᄀ-ᇿ⺀-鿿ꥠ-꥿가-퟿豈-﫿︰-﹏＀-｠￠-￦]')


@lru_cache(maxsize=2)
def _load(stamp: float) -> dict:
    try:
        doc = json.loads(PATH.read_text(encoding='utf-8'))
    except (OSError, ValueError):
        return {'glyph': {}, 'layouts': {}, 'rows': {}}
    rows: Dict[str, Dict[str, List[str]]] = {}
    for f, entry in (doc.get('layouts') or {}).items():
        rows[f] = {str(i): [str(j) for j in g] for g in entry.get('rows') or [] for i in g}
    return {'glyph': doc.get('glyph') or {}, 'layouts': doc.get('layouts') or {}, 'rows': rows}


def load() -> dict:
    try:
        return _load(PATH.stat().st_mtime)
    except OSError:
        return {'glyph': {}, 'layouts': {}, 'rows': {}}


def cell(f: str, i) -> Optional[Tuple[float, int, float]]:
    """(per, lines, solo) of a measured cell, else None"""
    v = ((load()['layouts'].get(f) or {}).get('cells') or {}).get(str(i))
    if not v:
        return None
    return float(v[0]), int(v[1]), float(v[2] if len(v) > 2 else v[0])


def measured(f: str) -> bool:
    return f in load()['layouts']


def _text(v) -> str:
    v = v.get('html', '') if isinstance(v, dict) else str(v if v is not None else '')
    return v


def _lines(v) -> List[str]:
    """the value as its explicit lines (a ``<br>`` · newline breaks a line), tags off, spaces collapsed"""
    return [re.sub(r'\s+', ' ', TAG.sub('', part)).strip() for part in BREAK.split(_text(v))]


def width(text: str) -> float:
    """the width of ``text`` in Hangul glyphs (한글 한 글자 = 1)"""
    g = load()['glyph']
    digit, lower, upper, wide_upper, space = (g.get(k, d) for k, d in (('digit', 0.66), ('lower', 0.62), ('upper', 0.74), ('wideUpper', 1.0), ('space', 0.25)))
    punct = g.get('punct') or {}
    w = 0.0
    for ch in text or '':
        if _WIDE.match(ch):
            w += 1.0
        elif ch.isdigit():
            w += digit
        elif ch == ' ':
            w += space
        elif ch in punct:
            w += punct[ch]
        elif 'a' <= ch <= 'z':
            w += lower
        elif 'A' <= ch <= 'Z':
            w += wide_upper if ch in 'WM' else upper
        else:
            w += 1.0   # a glyph nobody measured: as wide as a Hangul glyph
    return round(w, 2)


def lines_needed(text: str, per: float) -> Optional[int]:
    """lines ``text`` takes in a cell ``per`` wide — whole words to a line (the sheets wrap with word-break: keep-all); None when a
    word is wider than a line"""
    total = 0
    for part in _lines(text):
        words = part.split(' ') if part else []
        if not words:
            total += 1
            continue
        n, used = 1, 0.0
        for word in words:
            ww = width(word)
            if ww > per + EPS:
                return None
            if used and used + width(' ') + ww > per + EPS:
                n, used = n + 1, ww
            else:
                used = used + (width(' ') if used else 0) + ww
        total += n
    return total


def fits(f: str, i, value, sheet: Optional[dict] = None) -> Optional[bool]:
    """``value`` shows whole in cell ``i`` of layout ``f`` — None for a cell nobody measured.

    ``sheet`` (the sheet's values by cell): a cell of a row group may pass its own share when the row as a whole still fits."""
    c = cell(f, i)
    if c is None:
        return None
    per, lines, solo = c
    parts = _lines(value)
    if not any(parts):
        return True
    if lines > 1:
        need = lines_needed(_text(value), per)
        return need is not None and need <= lines
    if len(parts) > 1:
        return False   # a line break in a one-line cell
    w = width(parts[0])
    if w <= per + EPS:
        return True
    mates = load()['rows'].get(f, {}).get(str(i))
    if not mates or sheet is None or w > solo + EPS:
        return False
    used = share = 0.0
    for j in mates:
        cj = cell(f, j)
        if cj is None:
            return False
        share += cj[0]
        used += w if j == str(i) else width(' '.join(_lines(sheet.get(j, sheet.get(int(j)) if j.isdigit() else None))))
    return used <= share + EPS


def budget(f: str, i, num: bool = False) -> Optional[int]:
    """the number of characters to ask a writer for — None for a cell nobody measured.

    A number cell counts digits; a words cell counts Hangul glyphs (a longer line holds spaces, so a little more); a cell that
    shares its row is told the middle of its own share and what it holds alone."""
    c = cell(f, i)
    if c is None:
        return None
    per, lines, solo = c
    if lines > 1:
        return max(1, int((lines * per - (lines - 1) * 3) / 0.92))
    room = per + 0.5 * (solo - per) if str(i) in load()['rows'].get(f, {}) else per
    if num:
        return max(1, int((room + EPS) / (load()['glyph'].get('digit') or 0.66)))
    return max(1, int(room + EPS) if room < 8 else int(room / 0.92))


_JOINER = re.compile(r'^(및|또는|그리고|혹은|등)$|(하고|하며|이고|이며|하여|해서)$')
_PARTICLE = re.compile(r'(.{2,}?)(을|를|의|와|과|에서|으로|까지|부터)')


def _tidy(cut: str) -> str:
    """a cut phrase does not end on a joining word ('… 관리하고') nor on a case particle ('… 체계를' → '… 체계')"""
    words = cut.split(' ')
    while len(words) > 1 and _JOINER.search(words[-1]):
        words.pop()
    m = _PARTICLE.fullmatch(words[-1]) if words else None
    if m:
        words[-1] = m.group(1)
    return re.sub(r'[\s·,:;/(\[“‘"\'~\-–—]+$', '', ' '.join(words))


def trim(f: str, i, value, sheet: Optional[dict] = None) -> str:
    """the longest head of ``value`` that fits cell ``i`` — whole words first, then characters; '' when nothing fits"""
    text = ' '.join(p for p in _lines(value) if p)
    if fits(f, i, text, sheet) is not False:
        return text
    words = text.split(' ')
    while len(words) > 1:
        words.pop()
        cut = re.sub(r'[\s·,:;/(\[“‘"\'~\-–—]+$', '', ' '.join(words))
        if cut and fits(f, i, cut, sheet):
            return _tidy(cut)
    cut = words[0] if words else ''
    while cut and not fits(f, i, cut, sheet):
        cut = cut[:-1]
    return cut


def over(f: str, values: dict) -> List[str]:
    """the measured cells of a sheet whose value does not fit"""
    return [str(k) for k, v in values.items() if cell(f, k) is not None and fits(f, k, v, values) is False]
