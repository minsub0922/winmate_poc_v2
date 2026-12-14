"""시장 분석 (MI) 표준 7세트 — 장별 명세를 읽는다(사용자 지시 2026-12-10).

명세는 ``app/data/mi_layouts.json`` 하나다. ``build/toc/mi_spec.py`` 가 만든다(손으로 고치지 않는다).
  layouts[f] = {set, name, say, cells{이름: {i, src, role, num?, fallback?}}, imgs{이름: {i, src, hint}}, need[], research, alt, cases, flow[]}
  src: F 고정 · S 눈썹 · A AI 작성 · C 고객 입력 · R 시장 근거 · K 사례 · P 제품 · 솔루션 · X 코드 계산 / 그림 I · KI · PI · 인물 칸 HF(전신) · HU(상반신 — imgs 의 body)
읽는 곳: 흐름 기본값(app/api/layout_flows.py) · 서버 구성기의 근거 조사 · 숫자 출처 확인(app/api/poc/mi_flow.py) · 관리자 설명.
``WINMATE_MI_LAYOUTS`` 로 다른 파일을 가리킬 수 있다(시험).
"""
from __future__ import annotations

import json
import os
from functools import lru_cache
from pathlib import Path
from typing import Optional

PATH = Path(__file__).resolve().parents[1] / 'data' / 'mi_layouts.json'
EMPTY = {'layouts': {}, 'sets': [], 'sources': {}, 'fallbacks': {}}


def path() -> Path:
    return Path(os.environ.get('WINMATE_MI_LAYOUTS') or PATH)


@lru_cache(maxsize=4)
def _load(p: str, mtime: float) -> dict:
    try:
        data = json.loads(Path(p).read_text(encoding='utf-8'))
        return data if isinstance(data, dict) and isinstance(data.get('layouts'), dict) else EMPTY
    except (OSError, ValueError):
        return EMPTY


def load() -> dict:
    p = path()
    try:
        return _load(str(p), p.stat().st_mtime)
    except OSError:
        return EMPTY


def layout(f: str) -> Optional[dict]:
    return (load().get('layouts') or {}).get(str(f or ''))


def is_mi(f: str) -> bool:
    return str(f or '').startswith('L_TOC_MI') and layout(f) is not None


def sets() -> list:
    return list(load().get('sets') or [])


def cells(f: str, src: str) -> dict:
    """{칸 번호(str): 칸 명세} — 출처가 src 인 칸"""
    sp = layout(f) or {}
    return {str(c['i']): {'name': n, **c} for n, c in (sp.get('cells') or {}).items() if c.get('src') == src}


def by_index(f: str) -> dict:
    sp = layout(f) or {}
    return {str(c['i']): {'name': n, **c} for n, c in (sp.get('cells') or {}).items()}
