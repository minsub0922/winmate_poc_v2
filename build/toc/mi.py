# 시장 분석 (MI) 표준 7세트 — 21장 + 1-1 키워드형 (사용자 지시 2026-12-10)
#   설계: docs/superpowers/specs/2026-12-10-mi-standard-layouts-design.md · 장별 고정/채움 · 흐름: app/data/mi_layouts.json
#   모양은 같은 날 사용자가 본 시안(카드형 · 초점 하나 · 인물 윗몸 누끼) 그대로. 업종이 바뀌어도 칸은 그대로 — 견본 내용은 mi_content.json(업종 12묶음 더미 고객).
#   규칙: 보이는 글은 모두 이름 있는 칸(data-tb) · 그림은 종류가 있는 칸(data-img · data-kind: scene · case · cut · person). 구조가 정하는 자리
#   (3-1 아픈 단계 = 3 · 4번째, 6-2 결정적 순간 = 3번째 줄, 2-1 기둥마다 첫 과제 = 본 사업, 4-3 우선순위 앞의 둘 = 영향 높음, 7-2 세 번째 단계 = DSS 투입)는 장이 정한다.
#   인물 칸은 사진 칸과 다른 종류다(사용자 지시 2026-12-14 — "사람 이미지영역은 기존의 다른 사진 영역과 분리 … 전신, 상반신도 구분하고 영역도 구분 … asset 도 구분"):
#     사진 칸 data-slot="Photo" · 인물 칸 data-slot="Person" data-kind="person" data-body="full"(전신) | "upper"(상반신).
#     전신 칸에는 people/full/ 의 그림만, 상반신 칸에는 people/upper/ 의 그림만(build/toc/mi_people.mjs — 표 app/data/mi_people.json). 사물 누끼(objects/)는 인물 칸에 쓰지 않는다.
#     그림은 칸 안에 통째로 들어가 아래 가운데에 붙는다(잘리지 않는다). 상반신 칸의 아래 끝은 카드 · 타일의 아래 끝 — 반듯하게 잘린 허리선이 거기 놓인다.
#     인물 칸은 어떤 글 칸과도 겹치지 않는다. 인물 옆의 글은 자기 칸 폭 안에서 줄을 바꾼다(글이 길어져도 인물 위로 올라가지 않는다 — app/tests/mi-person-areas-ui.mjs).
#   비면 자리째 숨는 칸(알약 · 도장 — data-blank="hide"): 글이 없으면 바탕만 남지 않는다(앱 styles.css · 관리자 미리보기 문서의 :empty 규칙).
import os, re, json, math
from base import BLUE, INK, INK2, GRAY, MUTE, DASH, NUMF, f, esc, GIF
from typed import TT

CARD, ITINT, WT, WHITE, WARN, LIGHT = '#f4f5f8', '#e8ebf7', '#fbeeeb', '#ffffff', '#c8412b', '#c3cad8'
P, G, BT, BB = 24, 16, 132, 640          # 카드 안쪽 여백 · 카드 사이 · 본문 위 · 아래
H = BB - BT
UNIT = {56: 24, 48: 20, 40: 18, 32: 16, 24: 14}
BODY = {'full': '전신', 'upper': '상반신'}   # 인물 칸 종류 = 인물 자산 폴더(build/toc/mi_people.mjs)
PART = '당사의 이해'
HERE = os.path.dirname(os.path.abspath(__file__))
CONTENT = json.load(open(os.path.join(HERE, 'mi_content.json'), encoding='utf-8'))
BASE = 'HT'   # 레이아웃에 굽는 견본(시안 기본 업종)
LICON = {
    'shield': 'M12 3l8 3v6c0 4.4-3.4 8.3-8 9-4.6-.7-8-4.6-8-9V6z M9 12l2 2 4-4', 'doc': 'M6 3h9l4 4v14H6z M14 3v5h5 M9 13h7 M9 17h7',
    'lock': 'M6 11h12v9H6z M8 11V8a4 4 0 0 1 8 0v3 M12 15v2', 'user': 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21c0-4.2 3.6-6.5 8-6.5s8 2.3 8 6.5',
    'link': 'M10 14a4.5 4.5 0 0 0 6.4 0l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2 M14 10a4.5 4.5 0 0 0-6.4 0l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2',
    'steps': 'M3 20h5v-5h5v-5h5V5h3', 'phone': 'M8 2.5h8a1.5 1.5 0 0 1 1.5 1.5v16a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 20V4A1.5 1.5 0 0 1 8 2.5z M11 18h2',
    'kiosk': 'M6 2.5h12v12H6z M9 6.5h6 M9 9.5h6 M12 14.5v5 M8 21.5h8', 'tv': 'M3 4.5h18v12H3z M8 20.5h8 M12 16.5v4',
    'leaf': 'M4 20c1-9 6-15 16-16-1 10-7 15-16 16z M4 20l8-8', 'bell': 'M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z M10 21h4',
    'trend': 'M3 17l6-6 4 4 8-8 M15 7h6v6', 'clock': 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2',
    'code': 'M8.5 8l-4 4 4 4 M15.5 8l4 4-4 4 M13.5 6l-3 12', 'cal': 'M4 6.5h16v14H4z M4 10.5h16 M8.5 3.5v5 M15.5 3.5v5',
    'check': 'M5 12.5l4.5 4.5L19 7.5',
}
ARW = (f'<svg width="18" height="14" viewBox="0 0 18 14" fill="none" stroke="{DASH}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" '
       'style="flex: none; align-self: center"><path d="M1 7h15 M11 2l5 5-5 5"></path></svg>')
ARW_W = ('<svg width="18" height="14" viewBox="0 0 18 14" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" '
         'style="flex: none; align-self: center"><path d="M1 7h15 M11 2l5 5-5 5"></path></svg>')


def cols(ratios, x0=64, w=1152, gap=G):
    u = (w - gap * (len(ratios) - 1)) / sum(ratios); out = []; x = x0
    for r in ratios: out.append((x, u * r)); x += u * r + gap
    return out


def tw(s, size):   # Noto Sans KR 글 폭 어림(한글 1em)
    w = 0.0
    for ch in re.sub(r'<[^>]+>', '', str(s)):
        o = ord(ch)
        if 0xAC00 <= o <= 0xD7A3 or 0x3130 <= o <= 0x318F: w += 1.0
        elif ch == ' ': w += 0.24
        elif ch in '·,.': w += 0.3
        elif ch.isdigit(): w += 0.56
        elif ch.isupper(): w += 0.66
        elif ch.isalpha(): w += 0.54
        else: w += 0.5
    return w * size


def nlines(s, size, w):
    if not s: return 0
    return sum(max(1, math.ceil(tw(seg, size) / max(1.0, w))) for seg in re.split(r'<br\s*/?>', str(s)))


def chipw(s, size=12, pad=10): return tw(s, size) + 2 * pad + 2


def pad(items, n):
    """칩 줄은 칸 수가 정해져 있다 — 견본이 모자라면 빈 칸으로 채운다(칸 번호가 업종마다 같게)"""
    items = list(items)[:n]
    return items + [''] * (n - len(items))


def tri(x, y, s=12, col=WARN): return f'<path d="M{x + s / 2:.1f} {y:.1f} L{x + s:.1f} {y + s * .9:.1f} L{x:.1f} {y + s * .9:.1f} Z" fill="{col}"></path>'


def chev(cx, cy, r=13, col=GRAY):
    return (f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r}" fill="{WHITE}"></circle>'
            f'<path d="M{cx - 3:.1f} {cy - 5:.1f} l5 5 -5 5" fill="none" stroke="{col}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>')


def hb(cx, cy, lv, r=8, col=BLUE, empty=MUTE):
    """●◐ — 2 충족 · 1 부분"""
    if lv >= 2: return f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r}" fill="{col}"></circle>'
    ring = f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r - .75}" fill="#fff" stroke="{col if lv else empty}" stroke-width="1.5"></circle>'
    return ring + (f'<path d="M{cx:.1f} {cy - r:.1f} A{r} {r} 0 0 0 {cx:.1f} {cy + r:.1f} Z" fill="{col}"></path>' if lv == 1 else '')


class MI(TT):
    """MI 장 — 보이는 글은 모두 이름 있는 칸, 그림은 종류가 있는 칸. 머리: 눈썹(eb, 장 번호는 덱이 매김) · 제목 · 장 코드, 바닥: 출처 · 쪽 번호."""
    def __init__(self, fid, code, topic):
        super().__init__(fid)
        self.code, self.topic = code, topic
        self.raw_t, self.raw_img = [], []   # 칸 번호 순서의 원래 값(업종 견본을 칸 이름으로 내보낼 때)
        self.bodies, self.person_boxes = {}, []   # 그림 칸 번호 → 인물 종류(full · upper · '') · 인물 칸 상자(검사용)

    def tb(self, style, content, tag='div', plain_text=None, name=None):
        self.raw_t.append(content)
        return super().tb(style, content, tag, plain_text, name)

    # ---------- 글 ----------
    def tx(self, x, y, w, s, size, weight=500, color=INK, lh=1.35, align='left', extra='', wrap=False, name=None, ell=True, clamp=None):
        """글 칸. 한 줄 칸(wrap=False)은 폭을 넘으면 말줄임(ell) — 옆 영역(인물 · 이웃 칸 · 카드 밖)으로 넘어가지 않는다(build/toc/base.py T.t 의 nowrap 과 같은 관례).
        clamp: 여러 줄 칸의 줄 수 한도"""
        ws = 'white-space: normal; word-break: keep-all; overflow-wrap: break-word' if wrap else 'white-space: nowrap'
        # 가로만 자른다(overflow-x: clip) — 큰 글자 칸은 줄 상자가 글꼴 높이보다 낮아, 세로까지 자르면(hidden) 글자 아래(영문 g · y · 쉼표)가 깎인다(app/tests/fixtures/slide-geometry.mjs 의 clipped)
        if ell and not wrap: ws += '; overflow-x: clip; text-overflow: ellipsis'
        if clamp and wrap: ws += f'; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: {clamp}; overflow: hidden'
        st = (f'position: absolute; left: {f(x)}px; top: {f(y)}px; width: {f(w)}px; font-size: {size}px; font-weight: {weight}; line-height: {lh}; '
              f'color: {color}; text-align: {align}; {ws}') + (f'; {extra}' if extra else '')
        self.raw(self.tb(st, s, name=name))

    def span(self, style, s, name): return self.tb(style, s, 'span', name=name)

    def tbh(self, style, s, tag='div', name=None):
        """비면 자리째 숨는 칸(알약 · 도장) — 글이 없을 때 바탕만 남지 않게"""
        return self.tb(style, s, tag, name=name).replace(' data-tb="', ' data-blank="hide" data-tb="', 1)

    def head(self, title):
        self.raw(self.tb(f'position: absolute; left: 64px; top: 44px; width: 900px; min-height: 19px; font-size: 14px; font-weight: 700; line-height: 1.35; letter-spacing: 0.06em; '
                         f'color: {BLUE}; white-space: nowrap', f'01 · {PART} · {self.topic}', name='eb'))
        self.raw(self.tb(f'position: absolute; left: 64px; top: 64px; width: 1152px; min-height: 40px; font-size: 32px; font-weight: 700; line-height: 1.25; letter-spacing: -0.02em; '
                         f'color: {INK}; white-space: nowrap; overflow-x: clip; text-overflow: ellipsis', title, name='title'))
        self.tx(1016, 44, 200, self.code, 14, 800, MUTE, 1.35, 'right', extra=f'font-family: {NUMF}; letter-spacing: .06em', name='code')

    def foot(self, src, page):
        # 출처 줄은 MI 장의 내용이다(layout_cleanup.js 가 MI 장의 하단 출처는 남긴다). 쪽 번호는 CONFIDENTIAL · n → 덱이 쪽 번호로 바꾼다
        self.tx(64, 674, 920, ('출처: ' + src) if src else '', 12, 500, MUTE, 1.35, name='src')
        self.tx(1016, 674, 200, f'CONFIDENTIAL · {page}', 12, 500, MUTE, 1.35, 'right', extra=f'font-family: {NUMF}', name='conf')

    def lab(self, x, y, w, s, color=GRAY, name=None): self.tx(x, y, w, s, 14, 700, color, 1.35, extra='letter-spacing: .02em', name=name)

    def bigkw(self, x, y, w, s, size=40, color=INK, name=None, wrap=False, ell=True, clamp=None):
        self.tx(x, y, w, s, size, 800, color, 1.25, extra='letter-spacing: -0.02em', wrap=wrap, name=name, ell=ell, clamp=clamp)

    def idx(self, x, y, n, color=BLUE, name=None): self.tx(x, y, 40, f'{n:02d}', 14, 800, color, extra=f'font-family: {NUMF}; letter-spacing: .06em', name=name)

    def disc(self, x, y, n, d=30, fill=BLUE, color=WHITE, size=14, name=None):
        self.raw(self.tb(f'position: absolute; left: {f(x)}px; top: {f(y)}px; width: {d}px; height: {d}px; border-radius: 9999px; background: {fill}; color: {color}; '
                         f'font-family: {NUMF}; font-size: {size}px; font-weight: 800; display: flex; align-items: center; justify-content: center', str(n), name=name))

    # 넘침 막기(2026-12-14): 한 줄 칸 · 알약 · 숫자 줄은 글이 길어져도 자기 폭 안에서 말줄임으로 끝난다 — 이웃 칸 · 인물 영역 · 카드 밖으로 나가지 않는다.
    #   숫자 줄은 가로만 자른다(overflow-x: clip — 줄 높이 1 인 숫자의 쉼표 꼬리가 세로로 잘리지 않게). 숫자 칸의 오른쪽 여유(NPAD)는 좁힌 자간 때문에 마지막 글자 끝이 깎이지 않게.
    def chip(self, x, y, s, fill=BLUE, color=WHITE, size=12, h=26, pad=10, weight=700, name=None, right=None, maxw=None):
        at = f'right: {f(1280 - right)}px' if right is not None else f'left: {f(x)}px'
        self.raw(self.tbh(f'position: absolute; {at}; top: {f(y)}px; box-sizing: border-box; height: {h}px; line-height: {h}px; padding: 0 {pad}px; border-radius: 9999px; background: {fill}; color: {color}; '
                          f'font-size: {size}px; font-weight: {weight}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis' + (f'; max-width: {f(maxw)}px' if maxw else ''), s, name=name))

    def chips(self, x, y, w, items, fill=WHITE, color=INK, size=14, weight=700, gap=8, h=34, pad=14, names=(), rows=2):
        """알약 줄 — 넘치면 다음 줄(rows 줄까지), 알약 하나가 줄보다 길면 말줄임. rows=1: 줄을 바꾸지 않고 알약들이 폭을 나눠 쓴다(말줄임)"""
        one = rows == 1
        cs = ''.join(self.tbh(f'display: block; flex: {"0 1 auto; min-width: 0" if one else "none"}; box-sizing: border-box; max-width: 100%; height: {h}px; line-height: {h}px; padding: 0 {pad}px; border-radius: 9999px; background: {fill}; color: {color}; '
                              f'font-size: {size}px; font-weight: {weight}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis', s, 'span', names[k] if k < len(names) else None)
                     for k, s in enumerate(items))
        self.raw(f'<div style="position: absolute; left: {f(x)}px; top: {f(y)}px; width: {f(w)}px; max-height: {rows * h + (rows - 1) * gap}px; overflow: hidden; display: flex; flex-wrap: {"nowrap" if one else "wrap"}; gap: {gap}px">{cs}</div>')

    def pill2(self, x, y, a, b, fill=WHITE, color=INK, size=12, h=26, pad=10, names=(None, None), maxw=None):
        """알약 하나에 글 둘(고정 머리말 + 채우는 이름) — '구축 사례 · OO교통 3호선'"""
        st = f'font-size: {size}px; font-weight: 700; color: {color}; white-space: nowrap'
        self.raw(f'<div style="position: absolute; left: {f(x)}px; top: {f(y)}px; box-sizing: border-box; height: {h}px; padding: 0 {pad}px; border-radius: 9999px; background: {fill}; '
                 f'display: flex; align-items: center; gap: 4px' + (f'; max-width: {f(maxw)}px' if maxw else '') + '">'
                 + self.span(st + '; flex: none', a, names[0]) + self.span(st + '; min-width: 0; overflow: hidden; text-overflow: ellipsis', b, names[1]) + '</div>')

    def row2(self, x, y, w, a, b, size=12, weight=600, color=GRAY, names=(None, None)):
        st = f'font-size: {size}px; font-weight: {weight}; line-height: 1.35; color: {color}; white-space: nowrap'
        self.raw(f'<div style="position: absolute; left: {f(x)}px; top: {f(y)}px; width: {f(w)}px; display: flex; gap: 4px">'
                 + self.span(st + '; flex: none', a, names[0]) + self.span(st + '; min-width: 0; overflow: hidden; text-overflow: ellipsis', b, names[1]) + '</div>')

    # ---------- 숫자 ----------
    NPAD = '; padding-right: .06em; margin-right: -.06em; min-width: 0; overflow-x: clip; text-overflow: ellipsis'   # 숫자 칸 — 폭이 모자라면 말줄임

    def num(self, x, y, w, v, u, size=56, color=BLUE, ucolor=GRAY, usize=None, align='left', vname=None, uname=None):
        usz = min(usize, UNIT.get(size, 24)) if usize else UNIT.get(size, 14)
        jc = {'left': 'flex-start', 'center': 'center', 'right': 'flex-end'}[align]
        self.raw(f'<div style="position: absolute; left: {f(x)}px; top: {f(y)}px; width: {f(w)}px; display: flex; align-items: baseline; justify-content: {jc}; '
                 f'gap: {8 if size >= 40 else 6}px; white-space: nowrap; overflow-x: clip">'
                 + self.span(f'font-family: {NUMF}; font-size: {size}px; font-weight: 800; line-height: 1; letter-spacing: -0.03em; color: {color}' + self.NPAD, v, vname)
                 + self.span(f'font-size: {usz}px; font-weight: 800; line-height: 1; color: {ucolor}; flex: none', u, uname) + '</div>')

    def ba(self, x, y, w, before, after, u, size=40, bsize=24, color=BLUE, names=(None, None, None)):
        """지금 → 목표 — 앞 숫자는 회색 · 작게, 뒤 숫자는 파랑 · 크게(단위는 뒤에만)"""
        usz = UNIT.get(size, 14)
        self.raw(f'<div style="position: absolute; left: {f(x)}px; top: {f(y)}px; width: {f(w)}px; height: {size}px; display: flex; align-items: baseline; gap: 10px; white-space: nowrap; overflow-x: clip">'
                 + self.span(f'font-family: {NUMF}; font-size: {bsize}px; font-weight: 800; line-height: 1; letter-spacing: -0.02em; color: {GRAY}; flex: none', before, names[0]) + ARW
                 + self.span(f'font-family: {NUMF}; font-size: {size}px; font-weight: 800; line-height: 1; letter-spacing: -0.03em; color: {color}' + self.NPAD, after, names[1])
                 + self.span(f'font-size: {usz}px; font-weight: 800; line-height: 1; color: {GRAY}; margin-left: -4px; flex: none', u, names[2]) + '</div>')

    def ba_w(self, x, y, w, before, after, u, size=48, bsize=24, names=(None, None, None)):
        usz = UNIT.get(size, 14)
        self.raw(f'<div style="position: absolute; left: {f(x)}px; top: {f(y)}px; width: {f(w)}px; height: {size}px; display: flex; align-items: baseline; gap: 10px; white-space: nowrap; overflow-x: clip">'
                 + self.span(f'font-family: {NUMF}; font-size: {bsize}px; font-weight: 800; line-height: 1; color: rgba(255,255,255,.6); flex: none', before, names[0]) + ARW_W
                 + self.span(f'font-family: {NUMF}; font-size: {size}px; font-weight: 800; line-height: 1; letter-spacing: -0.03em; color: {WHITE}' + self.NPAD, after, names[1])
                 + self.span(f'font-size: {usz}px; font-weight: 800; line-height: 1; color: rgba(255,255,255,.75); margin-left: -4px; flex: none', u, names[2]) + '</div>')

    def numcap(self, x, y, w, v, u, size, color, cap, csize=14, names=(None, None, None)):
        usz = UNIT.get(size, 14)
        self.raw(f'<div style="position: absolute; left: {f(x)}px; top: {f(y)}px; width: {f(w)}px; display: flex; align-items: baseline; gap: 6px; white-space: nowrap; overflow-x: clip">'
                 + self.span(f'font-family: {NUMF}; font-size: {size}px; font-weight: 800; line-height: 1; letter-spacing: -0.03em; color: {color}; flex: none', v, names[0])
                 + self.span(f'font-size: {usz}px; font-weight: 800; line-height: 1; color: {GRAY}; flex: none', u, names[1])
                 + self.span(f'margin-left: 8px; font-size: {csize}px; font-weight: 700; line-height: 1.2; color: {INK2}; min-width: 0; overflow: hidden; text-overflow: ellipsis', cap, names[2]) + '</div>')

    # ---------- 판 · 그림 ----------
    def card(self, x, y, w, h, fill=CARD, r=20, extra=''):
        rr = f'{f(r)}px' if isinstance(r, (int, float)) else r
        self.raw(f'<div style="position: absolute; left: {f(x)}px; top: {f(y)}px; width: {f(w)}px; height: {f(h)}px; border-radius: {rr}; background: {fill}'
                 + (f'; {extra}' if extra else '') + '"></div>')

    def svg(self, inner):
        self.raw(f'<svg style="position: absolute; left: 0; top: 0; overflow: visible; pointer-events: none" width="1280" height="720" viewBox="0 0 1280 720">{inner}</svg>')

    def icon(self, x, y, nm, size=36, color=BLUE):
        self.raw(f'<svg style="position: absolute; left: {f(x)}px; top: {f(y)}px" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="{color}" stroke-width="1.8" '
                 f'stroke-linecap="round" stroke-linejoin="round"><path d="{LICON[nm]}"></path></svg>')

    def _slot(self, x, y, w, h, kind, hint, box, img, name, slot='Photo', body=''):
        i = self.nimg; self.nimg += 1
        if name: self.imgnames[name] = i
        self.raw_img.append(re.search(r'(?:data-fill|src)="([^"]+)"', img.replace(f'src="{GIF}" ', '')).group(1))
        self.raw(f'<div style="position: absolute; left: {f(x)}px; top: {f(y)}px"><div style="position: relative; width: {f(w)}px; height: {f(h)}px; box-sizing: border-box; overflow: hidden; {box}" '
                 f'data-slot="{slot}" data-img="{i}" data-kind="{kind}"' + (f' data-body="{body}"' if body else '') + f' data-hint="{esc(hint)}">{img}</div></div>')
        self.hints.append(hint); self.kinds.append(kind); self.pids.append(''); self.bodies[i] = body
        if body: self.person_boxes.append((name, x, y, w, h))
        self.area += w * h * (0.5 if kind in ('cut', 'person') else 1.0)
        return i

    @staticmethod
    def _src(src):
        packed = bool(re.search(r'\.json#\d+$', src or ''))
        return f'src="{GIF}" data-fill="{src}"' if packed else f'src="{esc(src or GIF)}"'

    def photo(self, x, y, w, h, src, hint, kind='scene', pos='50% 50%', r=20, gray=False, name=None):
        rr = f'{f(r)}px' if isinstance(r, (int, float)) else r
        box = f'border-radius: {rr}; background: #e4e7ee' + ('; filter: grayscale(1) contrast(.9) brightness(1.08)' if gray else '')
        return self._slot(x, y, w, h, kind, hint, box, f'<img {self._src(src)} alt="{esc(hint)}" style="display: block; width: 100%; height: 100%; object-fit: cover; object-position: {pos};">', name)

    def cut(self, x, y, w, h, src, hint, align='center', name=None):
        """제품 컷 — 칸 안에 contain, 바닥에 붙임(배경 없음)"""
        return self._slot(x, y, w, h, 'cut', hint, 'background: transparent',
                          f'<img {self._src(src)} alt="{esc(hint)}" style="display: block; width: 100%; height: 100%; object-fit: contain; object-position: {align} bottom;">', name)

    def person(self, x, y, w, h, src, hint, body, top=0, r=0, fill='transparent', name=None):
        """인물 칸 — 사진 칸과 다른 종류(data-slot="Person"). body: 'full' 전신 · 'upper' 상반신 — 칸도 자산도 따로(people/full/ · people/upper/).
        그림은 칸 안에 통째로(contain) 아래 가운데에 붙는다. top: 칸 위쪽 여백(머리가 카드 끝에 닿지 않게).
        상반신 칸은 아래 끝을 카드 · 타일의 아래 끝에 맞춰 부른다(허리선이 그 끝에 놓인다). 글 칸과 겹치게 놓지 않는다."""
        if body not in BODY: raise ValueError(f'{self.fid}: 인물 칸 종류는 full · upper — {body!r}')
        if f'/people/{body}/' not in src: raise ValueError(f'{self.fid} {name}: {BODY[body]} 칸에는 people/{body}/ 의 그림만 — {src}')
        rr = f'{f(r)}px' if isinstance(r, (int, float)) else r
        box = f'border-radius: {rr}; background: {fill}' + (f'; padding-top: {f(top)}px' if top else '')
        return self._slot(x, y, w, h, 'person', f'{hint} · {BODY[body]}', box,
                          f'<img src="{esc(src)}" alt="{esc(hint)}" style="display: block; width: 100%; height: 100%; object-fit: contain; object-position: center bottom;">', name,
                          slot='Person', body=body)

    # ---------- 묶음 ----------
    def icard(self, x, y, w, h, items, label='시사점', solid=False, size=18, gap=None, horiz=False, top=60, maxgap=56, pre='i', bottom=24):
        """시사점 카드 — 연파랑(또는 파랑) 판 + 머리말 + 번호 원 + 한 줄(+ 작은 한 줄).
        bottom: 글 영역이 끝나는 곳(카드 아래 끝에서) — 카드 아래에 인물 칸을 둘 때 그 높이 + 여백. 줄 사이(gap · maxgap)는 글이 길어지면 14px 까지 줄어든다."""
        bg = BLUE if solid else ITINT
        lc = 'rgba(255,255,255,.72)' if solid else BLUE
        tc = WHITE if solid else INK
        sc = 'rgba(255,255,255,.8)' if solid else INK2
        d = 26
        dst = f'background: {WHITE}; color: {BLUE}' if solid else f'background: {BLUE}; color: {WHITE}'
        self.card(x, y, w, h, bg); self.lab(x + P, y + 22, w - 2 * P, label, lc, name=pre + 'l')
        rows, pairs = [], []
        for k, it in enumerate(items):
            ti, sub = it if isinstance(it, (list, tuple)) else (it, None)
            pairs.append((ti, sub))
            body = self.tb(f'font-size: {size}px; font-weight: 700; line-height: 1.4; color: {tc}', ti, name=f'{pre}t{k}')
            if sub is not None:
                body += self.tb(f'margin-top: 4px; font-size: 14px; font-weight: 500; line-height: 1.5; color: {sc}', sub, name=f'{pre}s{k}')
            disc = self.tb(f'flex: none; width: {d}px; height: {d}px; border-radius: 9999px; {dst}; font-family: {NUMF}; font-size: 13px; font-weight: 800; display: flex; '
                           f'align-items: center; justify-content: center; margin-top: {(size * 1.4 - d) / 2:.1f}px', str(k + 1), name=f'{pre}n{k}')
            rows.append(f'<div style="display: flex; gap: 12px; align-items: flex-start; {"flex: 1; min-width: 0" if horiz else "flex: none"}">{disc}'
                        f'<div style="flex: 1; min-width: 0; word-break: keep-all; overflow-wrap: break-word">{body}</div></div>')
        yy = y + top
        if horiz:
            self.raw(f'<div style="position: absolute; left: {f(x + P)}px; top: {f(yy)}px; width: {f(w - 2 * P)}px; display: flex; gap: 32px">{"".join(rows)}</div>')
            return
        avail = y + h - bottom - yy
        g = gap if gap is not None else maxgap
        spacer = f'<div style="flex: 0 1 {g:.0f}px; min-height: 14px"></div>'
        self.raw(f'<div style="position: absolute; left: {f(x + P)}px; top: {f(yy)}px; width: {f(w - 2 * P)}px; height: {f(avail)}px; display: flex; flex-direction: column; overflow: hidden">{spacer.join(rows)}</div>')

    def kcard(self, x, y, w, h, lb, v, u, meta=None, size=40, fill=CARD, color=BLUE, pre='k'):
        self.card(x, y, w, h, fill)
        cut = '; min-width: 0; overflow: hidden; text-overflow: ellipsis'
        self.raw(f'<div style="position: absolute; left: {f(x + P)}px; top: {f(y + 18)}px; width: {f(w - 2 * P)}px; display: flex; align-items: baseline; justify-content: space-between; gap: 8px; white-space: nowrap">'
                 + self.span(f'font-size: 14px; font-weight: 700; line-height: 1.35; letter-spacing: .02em; color: {GRAY}' + cut, lb, pre + 'l')
                 + self.span(f'font-size: 12px; font-weight: 600; line-height: 1.35; color: {MUTE}' + cut, meta or '', pre + 'm') + '</div>')
        self.num(x + P, y + h - 16 - size, w - 2 * P, v, u, size, color, GRAY, vname=pre + 'v', uname=pre + 'u')

    def kv(self, x, y, k, v, kw=64, w=300, ks=14, vs=16, names=(None, None)):
        self.tx(x, y + (vs - ks) * .7, kw, k, ks, 600, GRAY, name=names[0]); self.tx(x + kw, y, w - kw, v, vs, 700, INK, name=names[1])

    def pain(self, x, y, txt, name=None):
        self.svg(tri(x, y + 3)); self.tx(x + 17, y, 120, txt, 12, 800, WARN, 1.35, extra='letter-spacing: .04em', name=name)

    def status(self, x, y, st, name=None):
        lv, col = {'충족': (2, BLUE), '부분': (1, INK2)}[st]
        self.svg(hb(x + 7, y + 10, lv, 7, col, col)); self.tx(x + 22, y, 90, st, 14, 800, col, 1.35, name=name)

    def seal(self, cx, y, code, cap, names=(None, None), capw=120):
        self.raw(self.tbh(f'position: absolute; left: {f(cx - 28)}px; top: {f(y)}px; box-sizing: border-box; width: 56px; height: 56px; line-height: 56px; padding: 0 6px; border-radius: 50%; '
                          f'box-shadow: inset 0 0 0 1.5px {BLUE}; text-align: center; font-family: {NUMF}; font-size: 14px; font-weight: 800; color: {BLUE}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis',
                          code, name=names[0]))
        self.tx(cx - capw / 2, y + 64, capw, cap, 12, 500, GRAY, 1.35, 'center', name=names[1])

    def steps_row(self, x, y, w, items, hi, h=36, pre='st'):
        """단계 칩 + 꺾쇠(투입 단계만 파랑)"""
        gap = 28; cw = (w - gap * (len(items) - 1)) / len(items); g = ''
        for k, it in enumerate(items):
            cx = x + k * (cw + gap); on = k == hi
            self.raw(self.tb(f'position: absolute; left: {f(cx)}px; top: {f(y)}px; box-sizing: border-box; width: {f(cw)}px; height: {h}px; line-height: {h}px; padding: 0 10px; border-radius: 9999px; '
                             f'background: {BLUE if on else WHITE}; color: {WHITE if on else INK}; font-size: 14px; font-weight: {800 if on else 700}; text-align: center; white-space: nowrap; '
                             'overflow: hidden; text-overflow: ellipsis', it, name=f'{pre}{k}'))
            if k: g += (f'<path d="M{cx - gap / 2 - 3:.1f} {y + h / 2 - 5:.1f} l5 5 -5 5" fill="none" stroke="{GRAY}" stroke-width="2" stroke-linecap="round" '
                        f'stroke-linejoin="round"></path>')
        self.svg(g)


def _d(D, key):
    return (D or CONTENT[BASE])[key]


# ================================================================== S1 Outside-In 표준형
def mi11(D=None):
    d = _d(D, 's11'); s = MI('L_TOC_MI11', 'MI 1-1', '산업 트렌드'); s.head(d['title'])
    cs = cols([1, 1, 1, 1.1])
    for k, ((x, w), (src, pos, _tall, kw, v, u, line)) in enumerate(zip(cs, d['cards'])):
        s.card(x, BT, w, H)
        s.photo(x, BT, w, 280, src, '트렌드 키워드가 보이는 업종 현장 사진', 'scene', pos, '20px 20px 0 0', name=f'ph{k}')
        s.idx(x + P, BT + 306, k + 1, name=f'cn{k}')
        s.tx(x + P + 30, BT + 301, w - 2 * P - 30, kw, 20, 800, INK, name=f'kw{k}')
        s.num(x + P, BT + 346, w - 2 * P, v, u, 48, BLUE, vname=f'v{k}', uname=f'u{k}')
        s.tx(x + P, BT + 410, w - 2 * P, line, 16, 500, INK2, 1.5, wrap=True, clamp=3, name=f'l{k}')
    x, w = cs[3]
    s.icard(x, BT, w, H, d['ins'], '업종 시사점', size=20, maxgap=40, bottom=176 + 16)
    s.person(x + 40, BB - 176, w - 80, 176, d['cut'], '업종의 대표 고객 · 이용자', 'full', name='cut')
    s.foot(d['src'], 4)
    return s


def mi11k(D=None):
    """1-1 키워드형 — 감사 통과한 시장 수치가 둘보다 적을 때: 카드마다 큰 키워드 + 한 줄"""
    d = _d(D, 's11'); s = MI('L_TOC_MI11K', 'MI 1-1', '산업 트렌드'); s.head(d['title'])
    cs = cols([1, 1, 1, 1.1])
    for k, ((x, w), (src, pos, _tall, kw, _v, _u, line)) in enumerate(zip(cs, d['cards'])):
        s.card(x, BT, w, H)
        s.photo(x, BT, w, 280, src, '트렌드 키워드가 보이는 업종 현장 사진', 'scene', pos, '20px 20px 0 0', name=f'ph{k}')
        s.idx(x + P, BT + 304, k + 1, name=f'cn{k}')
        s.bigkw(x + P, BT + 332, w - 2 * P, kw, 32, INK, wrap=True, clamp=2, name=f'kw{k}')
        s.tx(x + P, BT + 424, w - 2 * P, line, 16, 500, INK2, 1.5, wrap=True, clamp=3, name=f'l{k}')
    x, w = cs[3]
    s.icard(x, BT, w, H, d['ins'], '업종 시사점', size=20, maxgap=40, bottom=176 + 16)
    s.person(x + 40, BB - 176, w - 80, 176, d['cut'], '업종의 대표 고객 · 이용자', 'full', name='cut')
    s.foot(d['src'], 4)
    return s


def mi12(D=None):
    d = _d(D, 's12'); s = MI('L_TOC_MI12', 'MI 1-2', '고객사 현황 진단'); s.head(d['title'])
    (x1, w1), (x2, w2), (x3, w3) = cols([.66, 1.54, 1])
    kh = (H - 3 * G) / 4
    for k, (lb, v, u, meta) in enumerate(d['kpi']):
        s.kcard(x1, BT + k * (kh + G), w1, kh, lb, v, u, meta, pre=f'k{k}')
    s.card(x2, BT, w2, H); s.lab(x2 + P, BT + 22, w2 - 2 * P, d['port_label'], name='pl')
    pw = (w2 - 2 * P - 24) / 3; ph = 318
    for k, (src, pos, nm, pct) in enumerate(d['port']):
        px = x2 + P + k * (pw + 12)
        s.photo(px, BT + 60, pw, ph, src, '이 사업 분야가 보이는 고객 현장 사진', 'scene', pos, 14, name=f'pp{k}')
        s.num(px, BT + 60 + ph + 22, pw, pct, '%', 40, BLUE if k == 0 else INK, vname=f'pv{k}', uname=f'pu{k}')
        s.tx(px, BT + 60 + ph + 72, pw, nm, 16, 700, INK2, name=f'pn{k}')
    sh = 280   # 거래 품목 알약이 두 줄이 되어도 카드 안(250 → 280)
    s.card(x3, BT, w3, sh); s.lab(x3 + P, BT + 22, w3 - 2 * P, '중기 전략', name='sl')
    s.chips(x3 + P, BT + 56, w3 - 2 * P, pad(d['strat'], 3), names=[f'sc{k}' for k in range(3)])
    s.lab(x3 + P, BT + 156, w3 - 2 * P, d['trade_label'], name='tl')
    s.chips(x3 + P, BT + 188, w3 - 2 * P, pad(d['trade'], 3), WHITE, INK2, 14, 600, names=[f'tc{k}' for k in range(3)])
    s.icard(x3, BT + sh + G, w3, H - sh - G, d['ins'], '고객 시사점')
    s.foot(d['src'], 5)
    return s


def mi13(D=None):
    d = _d(D, 's13'); s = MI('L_TOC_MI13', 'MI 1-3', '사업기회 이해 · 성공요건'); s.head(d['title'])
    (x1, w1), (x2, w2) = cols([1.2, 1])
    s.card(x1, BT, w1, H); s.lab(x1 + P, BT + 22, 200, '사업 개요', name='ol')
    for k, (kk, vv) in enumerate(d['kv']):
        s.kv(x1 + P, BT + 58 + k * 34, kk, vv, 64, w1 - 2 * P, names=(f'ok{k}', f'ov{k}'))
    s.lab(x1 + P, BT + 246, 140, '고객 명시 요구', name='rl')
    s.chips(x1 + P + 120, BT + 238, w1 - 2 * P - 120, pad(d['req'], 3), names=[f'rc{k}' for k in range(3)], rows=1)
    cy = BT + 296; chh = BB - P - cy
    s.card(x1 + P, cy, w1 - 2 * P, chh, WHITE, 16)
    npw = 190; npx = x1 + w1 - P - 24 - npw        # 인물 영역(카드 오른쪽) — 글 영역은 그 왼쪽에서 끝난다
    s.person(npx, cy, npw, chh, d['need_cut'], '숨은 니즈를 말하는 키맨(역할이 보이는 차림)', 'upper', top=14, name='np')
    s.lab(x1 + 2 * P, cy + 26, 200, '숨은 니즈', BLUE, name='nl')
    s.tx(x1 + 2 * P, cy + 60, npx - 16 - (x1 + 2 * P), d['need'], 24, 800, INK, 1.4, wrap=True, clamp=3, name='nq')
    kh = (H - G) / 2
    s.icard(x2, BT, w2, kh, d['ksf'], '성공요건 · KSF', pre='a')
    s.icard(x2, BT + kh + G, w2, kh, d['resp'], 'KSF별 대응 방향', solid=True, pre='b')
    s.foot(d['src'], 6)
    return s


# ================================================================== S2 전략 정렬형
PILLAR_ICONS = ['user', 'steps', 'leaf']


def mi21(D=None):
    d = _d(D, 's21'); s = MI('L_TOC_MI21', 'MI 2-1', '고객사 비전 · 전략 체계'); s.head(d['title'])
    cs = cols([1, 1, 1, 1]); xL = cs[0][0]; wL = cs[2][0] + cs[2][1] - xL
    bh = 220
    s.photo(xL, BT, wL, bh, d['banner'][0], '고객사 비전을 상징하는 넓은 현장 사진(어둡게 덮음)', 'scene', d['banner'][1], 20, name='bn')
    s.card(xL, BT, wL, bh, 'rgba(10,18,52,.52)', 20, 'pointer-events: none')
    s.lab(xL + 36, BT + 54, 300, d['vlabel'], 'rgba(255,255,255,.78)', name='vl')
    s.tx(xL + 36, BT + 86, wL - 72, d['vision'], 40, 800, WHITE, 1.3, extra='letter-spacing: -0.02em', name='vs')
    py = BT + bh + G; ph = BB - py
    for p_, ((x, w), (_ic, nm, tasks)) in enumerate(zip(cs, d['pillars'])):
        s.card(x, py, w, ph); s.icon(x + P, py + 26, PILLAR_ICONS[p_], 30, BLUE)
        s.tx(x + P + 44, py + 29, w - 2 * P - 44, nm, 20, 800, INK, name=f'pn{p_}')
        for j, (tk, _on) in enumerate(tasks):
            on = j == 0   # 기둥마다 첫 과제가 본 사업(장 구조)
            yy = py + 96 + j * 64
            s.card(x + 16, yy, w - 32, 52, WHITE, 12)
            s.tx(x + 32, yy + 15, w - 64 - (66 if on else 0), tk, 16, 700 if on else 500, BLUE if on else INK2, 1.35, name=f'pt{p_}{j}')
            if on: s.chip(x + w - 32 - 60, yy + 13, '본 사업', name=f'pc{p_}')
    x, w = cs[3]
    s.icard(x, BT, w, H, d['ins'], '정렬 시사점', size=20)
    s.foot(d['src'], 7)
    return s


def mi22(D=None):
    d = _d(D, 's22'); s = MI('L_TOC_MI22', 'MI 2-2', '전략과제별 요구 역량'); s.head(d['title'])
    (x1, w1), (x2, w2) = cols([3, 1])
    hw = 470; sx = x1 + hw + G; sw = w1 - hw - G; ph = 260
    s.card(x1, BT, hw, H, WT)
    s.photo(x1, BT, hw, ph, d['hero'][0], '가장 비어 있는 역량이 드러나는 고객 업무 장면', 'scene', d['hero'][1], '20px 20px 0 0', name='hp')
    s.tx(x1 + P, BT + ph + 22, 120, 'Solution', 14, 800, BLUE, 1.35, extra=f'font-family: {NUMF}; letter-spacing: .02em', name='hs')
    s.tx(x1 + P + 84, BT + ph + 22, 80, '솔루션', 14, 700, GRAY, name='hk')
    s.svg(tri(x1 + P, BT + ph + 66, 24, WARN))
    s.bigkw(x1 + P + 36, BT + ph + 50, hw - 2 * P - 36, '가장 비어 있음', 40, WARN, name='hb')
    s.tx(x1 + P, BT + ph + 114, hw - 2 * P, d['hero_line'], 16, 500, INK2, name='hl')
    s.tx(x1 + P, BT + ph + 164, 200, '필요한 과제', 12, 700, MUTE, name='hnl')
    s.chips(x1 + P + 76, BT + ph + 157, hw - 2 * P - 76, pad(d['hero_need'], 3), WHITE, INK2, 12, 700, 6, 28, 10, names=[f'hn{k}' for k in range(3)])
    ch = (H - G) / 2
    dsrc, dst, dline = d['dev']
    s.card(sx, BT, sw, ch)
    s.cut(sx + sw - P - 196, BT + 28, 196, 116, dsrc, '고객이 이미 쓰는 기기(선택 제품 컷)', 'right', name='dp')
    s.tx(sx + P, BT + 24, 90, 'Device', 14, 800, BLUE, 1.35, extra=f'font-family: {NUMF}; letter-spacing: .02em', name='ds')
    s.tx(sx + P + 64, BT + 24, 60, '기기', 14, 700, GRAY, name='dk')
    s.bigkw(sx + P, BT + 60, 140, dst, 40, INK, name='dv')
    s.tx(sx + P, BT + 172, sw - 2 * P, dline, 14, 500, INK2, name='dl')
    vy = BT + ch + G
    ssrc, sst, sline = d['svc']
    s.card(sx, vy, sw, ch)
    spw = 170; stw = sw - P - spw - 4 - 12        # 인물 영역(카드 오른쪽 아래) · 글 영역 폭
    s.person(sx + sw - spw - 4, vy, spw, ch, ssrc, '설치 · 관제 서비스 기사(안전모 · 태블릿)', 'upper', top=16, r='0 0 16px 0', name='sp')
    s.tx(sx + P, vy + 24, 90, 'Service', 14, 800, BLUE, 1.35, extra=f'font-family: {NUMF}; letter-spacing: .02em', name='ss')
    s.tx(sx + P + 66, vy + 24, 60, '서비스', 14, 700, GRAY, name='sk')
    s.bigkw(sx + P, vy + 60, stw, sst, 40, INK, name='sv', ell=True)
    s.tx(sx + P, vy + 124, stw, sline, 14, 500, INK2, 1.5, wrap=True, clamp=4, name='sl')
    s.icard(x2, BT, w2, H, d['ins'], '역량 공백', size=20)
    s.foot(d['src'], 8)
    return s


VALUE_NAMES, VALUE_ICONS = ['성장', '효율', 'ESG'], ['trend', 'clock', 'leaf']
VALUE_HINTS = ['성장 가치를 누리는 고객 · 영업 담당(역할이 보이는 차림)', '효율을 체감하는 현장 직원(역할이 보이는 차림)', 'ESG 를 맡은 시설 · 운영 담당(안전모 등)']


def mi23(D=None):
    d = _d(D, 's23'); s = MI('L_TOC_MI23', 'MI 2-3', '본 사업의 전략적 가치'); s.head(d['title'])
    cs = cols([1, 1, 1]); th = 246; pw = 150
    for k, ((x, w), (_ic, _nm, kn, b, a, u, src)) in enumerate(zip(cs, d['vals'])):
        s.card(x, BT, w, th)
        s.person(x + w - pw - 4, BT, pw, th, src, VALUE_HINTS[k], 'upper', top=18, r='0 0 16px 0', name=f'vp{k}')
        vz = w - P - pw - 4 - 8                        # 글 영역 폭 — 인물 영역 왼쪽에서 끝난다
        s.icon(x + P, BT + 26, VALUE_ICONS[k], 32, BLUE); s.tx(x + P + 46, BT + 29, 120, VALUE_NAMES[k], 20, 800, INK, name=f'vn{k}')
        s.tx(x + P, BT + 108, vz, kn, 14, 700, GRAY, name=f'vk{k}', ell=True)
        s.ba(x + P, BT + 144, vz, b, a, u, 48, 24, names=(f'vb{k}', f'va{k}', f'vu{k}'))
    by = BT + th + G; bh = BB - by
    (xm, wm), (xr1, wr1), (xr2, wr2) = cols([2, 1, 1])
    s.card(xm, by, wm, bh, ITINT); s.lab(xm + P, by + 24, wm - 2 * P, d['qlabel'], BLUE, name='ql')
    s.tx(xm + P, by + 76, wm - 2 * P, d['quote'], 32, 800, INK, 1.35, extra='letter-spacing: -0.02em', wrap=True, clamp=2, name='qq')
    for r, ((x, w), (src, pos, nm, v, u, cap)) in enumerate(zip([(xr1, wr1), (xr2, wr2)], d['refs'])):
        ph = 166
        s.card(x, by, w, bh)
        s.photo(x, by, w, ph, src, '고른 구축 사례의 현장 사진', 'case', pos, '20px 20px 0 0', name=f'rp{r}')
        s.pill2(x + 12, by + 12, '구축 사례 ·', nm, names=(f'rx{r}', f'rn{r}'), maxw=w - 24)
        s.numcap(x + P, by + ph + 22, w - 2 * P, v, u, 32, BLUE, cap, names=(f'rv{r}', f'ru{r}', f'rc{r}'))
    s.foot(d['src'], 9)
    return s


# ================================================================== S3 Pain-point 진단형
def mi31(D=None):
    d = _d(D, 's31'); s = MI('L_TOC_MI31', 'MI 3-1', '현장 As-Is 진단'); s.head(d['title'])
    cs = cols([1, 1, 1, 1, 1]); xL = cs[0][0]; wL = cs[3][0] + cs[3][1] - xL
    sg = 12; sw = (wL - sg * 4) / 5; sh = 132; g = ''
    for k, (nm, pn) in enumerate(d['steps']):
        x = xL + k * (sw + sg); hot = k in (2, 3)   # 아픈 단계 = 3 · 4번째(장 구조)
        s.card(x, BT, sw, sh, WT if hot else CARD)
        s.idx(x + 20, BT + 22, k + 1, WARN if hot else MUTE, name=f'sn{k}')
        s.tx(x + 20, BT + 46, sw - 30, nm, 20, 800, INK, name=f'sa{k}')
        if hot: s.pain(x + 20, BT + 94, pn or '', name=f'sp{k}')
    for k in range(4): g += chev(xL + (k + 1) * (sw + sg) - sg / 2, BT + sh / 2)
    s.svg(g)
    by = BT + sh + G; bh = BB - by; ws = 330
    s.card(xL, by, ws, bh); s.lab(xL + P, by + 24, ws - 2 * P, '단계별 운영 현황', name='ol')
    (v1, u1, c1), (v2, u2, c2) = d['stats']
    s.num(xL + P, by + 78, ws - 2 * P, v1, u1, 48, BLUE, vname='a0v', uname='a0u'); s.tx(xL + P, by + 134, ws - 2 * P, c1, 14, 600, INK2, name='a0c')
    s.num(xL + P, by + 208, ws - 2 * P, v2, u2, 48, BLUE, vname='a1v', uname='a1u'); s.tx(xL + P, by + 264, ws - 2 * P, c2, 14, 600, INK2, name='a1c')
    px = xL + ws + G; pw = wL - ws - G
    s.photo(px, by, pw, bh, d['photo'][0], 'Pain 단계가 일어나는 현장 사진', 'scene', d['photo'][1], 20, name='ph')
    qy = by + bh - 20 - 92
    s.card(px + 20, qy, 360, 92, WHITE, 14)
    s.tx(px + 40, qy + 18, 320, d['quote'][0], 16, 700, INK, 1.4, name='qt')
    s.tx(px + 40, qy + 54, 320, d['quote'][1], 12, 600, GRAY, name='qs')
    s.chip(px + 20, by + 20, '현장 사진', 'rgba(255,255,255,.92)', INK, name='pc')
    x, w = cs[4]
    s.icard(x, BT, w, H, d['ins'], '현장 시사점', bottom=186 + 16)
    s.person(x + 16, BB - 186, w - 32, 166, d['cut'], '현장에서 기다리거나 쓰는 고객 · 이용자', 'full', name='cut')
    s.foot(d['src'], 10)
    return s


def mi32(D=None):
    d = _d(D, 's32'); s = MI('L_TOC_MI32', 'MI 3-2', 'Pain-point 원인과 영향도'); s.head(d['title'])
    (x1, w1), (x2, w2) = cols([1.3, 1])
    s.card(x1, BT, w1, H); s.lab(x1 + P, BT + 22, 200, 'Issue Tree', name='tl')
    rx, rw, rh = x1 + P, 150, 132; rcy = BT + 274; ry = rcy - rh / 2
    rn, rv, ru = d['root']
    s.card(rx, ry, rw, rh, BLUE, 16); s.tx(rx + 20, ry + 24, rw - 40, '핵심 Pain', 12, 700, 'rgba(255,255,255,.75)', name='rk')
    s.tx(rx + 20, ry + 44, rw - 40, rn, 16, 800, WHITE, name='rn')
    s.num(rx + 20, ry + 78, rw - 40, rv, ru, 32, WHITE, 'rgba(255,255,255,.8)', vname='rv', uname='ru')
    l1x, l1w, l1h = rx + rw + 32, 158, 80
    l2x = l1x + l1w + 32; l2w = x1 + w1 - P - l2x; l2h = 56
    g = []
    for i, (_tag, nm, kids) in enumerate(d['tree']):
        cy = rcy + (-1 if i == 0 else 1) * 128; y0 = cy - l1h / 2
        s.card(l1x, y0, l1w, l1h, WHITE, 14)
        s.tx(l1x + 18, y0 + 15, l1w - 36, f'원인 {i + 1}', 12, 700, MUTE, name=f'gt{i}')
        s.tx(l1x + 18, y0 + 36, l1w - 36, nm, 18, 800, INK, name=f'gn{i}')
        g.append(f'<path d="M{rx + rw:.1f} {rcy:.1f} H{rx + rw + 16:.1f} V{cy:.1f} H{l1x:.1f}" fill="none" stroke="{DASH}" stroke-width="1.5"></path>')
        for j, kd in enumerate(kids):
            ky = cy + (-1 if j == 0 else 1) * 36; k0 = ky - l2h / 2
            s.card(l2x, k0, l2w, l2h, WHITE, 12); s.tx(l2x + 18, k0 + 17, l2w - 36, kd, 14, 600, INK2, name=f'gk{i}{j}')
            g.append(f'<path d="M{l1x + l1w:.1f} {cy:.1f} H{l1x + l1w + 16:.1f} V{ky:.1f} H{l2x:.1f}" fill="none" stroke="{DASH}" stroke-width="1.5"></path>')
    s.svg(''.join(g))
    th = 260
    s.card(x2, BT, w2, th); s.lab(x2 + P, BT + 22, 200, '한 해 영향', name='hl')
    hw = (w2 - 2 * P) / 2
    for k, (v, u, cap) in enumerate(d['impact']):
        s.num(x2 + P + k * hw, BT + 72, hw, v, u, 48, BLUE, vname=f'iv{k}', uname=f'iu{k}')
        s.tx(x2 + P + k * hw, BT + 128, hw, cap, 14, 600, INK2, name=f'ic{k}')
    s.tx(x2 + P, BT + th - 50, w2 - 2 * P, d['formula'], 12, 600, MUTE, name='fm')
    s.icard(x2, BT + th + G, w2, H - th - G, d['ins'], '우선 해결 과제')
    s.foot(d['src'], 11)
    return s


PR_ICONS = ['user', 'link', 'leaf']


def mi33(D=None):
    d = _d(D, 's33'); s = MI('L_TOC_MI33', 'MI 3-3', 'To-Be 방향성'); s.head(d['title'])
    (x1, w1), (x2, w2) = cols([1, 1]); th = 300; pw = 220
    s.card(x1, BT, w1, th)
    s.photo(x1 + w1 - pw, BT, pw, th, d['asis_img'][0], '지금 방식(As-Is)이 보이는 현장 사진 — 흑백', 'scene', d['asis_img'][1], '0 20px 20px 0', gray=True, name='ap')
    s.lab(x1 + P, BT + 24, 200, 'As-Is', name='al')
    for k, t_ in enumerate(d['asis']):
        s.tx(x1 + P, BT + 88 + k * 52, w1 - pw - 2 * P, t_, 18, 600, GRAY, 1.4, name=f'a{k}')
    s.card(x2, BT, w2, th, BLUE); s.lab(x2 + P, BT + 24, 200, 'To-Be', 'rgba(255,255,255,.75)', name='bl')
    for k, t_ in enumerate(d['tobe']):
        s.tx(x2 + P, BT + 88 + k * 52, w2 - 2 * P - 200, t_, 18, 700, WHITE, 1.4, name=f'b{k}')
    kx = x2 + w2 - P - 190; kl, kb, ka, ku = d['kpi']
    s.card(kx - 16, BT + 76, 206, 136, 'rgba(255,255,255,.1)', 14)
    s.tx(kx + 4, BT + 96, 180, kl, 12, 700, 'rgba(255,255,255,.75)', name='kl')
    s.ba_w(kx + 4, BT + 132, 180, kb, ka, ku, names=('kb', 'ka', 'ku'))
    cx = x1 + w1 + G / 2; cy = BT + th / 2
    s.svg(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="22" fill="{WHITE}"></circle><path d="M{cx - 8:.1f} {cy:.1f} h15 M{cx + 1:.1f} {cy - 7:.1f} l7 7 -7 7" fill="none" stroke="{BLUE}" '
          f'stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"></path>')
    py = BT + th + G; ph = BB - py
    for k, ((x, w), (_ic, ti, li)) in enumerate(zip(cols([1, 1, 1]), d['pr'])):
        s.card(x, py, w, ph); s.icon(x + P, py + 28, PR_ICONS[k], 32, BLUE)
        s.tx(x + P + 48, py + 34, w - 2 * P - 48, '해결 원칙', 12, 700, MUTE, name=f'pl{k}')
        s.tx(x + P, py + 88, w - 2 * P, ti, 20, 800, INK, name=f'pt{k}')
        s.tx(x + P, py + 122, w - 2 * P, li, 14, 500, GRAY, name=f'ps{k}')
    s.foot(d['src'], 12)
    return s


# ================================================================== S4 벤치마크형
def mi41(D=None):
    d = _d(D, 's41'); s = MI('L_TOC_MI41', 'MI 4-1', '업계 도입 현황'); s.head(d['title'])
    (x1, w1), (x2, w2) = cols([1.5, 1]); th = 356
    s.card(x1, BT, w1, th, BLUE)
    s.cut(x1 + w1 - 200, BT + 24, 160, th - 24, d['bcut'], '업계가 도입한 제품(선택 제품 컷)', 'center', name='bc')
    s.tx(x1 + 32, BT + 30, 420, d['blabel'], 14, 700, 'rgba(255,255,255,.75)', name='bl')
    s.tx(x1 + 32, BT + 128, 160, '지금', 14, 700, 'rgba(255,255,255,.75)', name='nl')
    s.num(x1 + 32, BT + 156, 200, d['now'], '%', 56, WHITE, 'rgba(255,255,255,.8)', vname='nv', uname='nu')
    s.svg(f'<path d="M{x1 + 214} {BT + 184} h44 M{x1 + 248} {BT + 174} l10 10 -10 10" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"></path>')
    s.tx(x1 + 284, BT + 128, 160, '3년 뒤 전망', 14, 700, 'rgba(255,255,255,.75)', name='ll')
    s.num(x1 + 284, BT + 156, 200, d['later'], '%', 56, WHITE, 'rgba(255,255,255,.8)', vname='lv', uname='lu')
    s.card(x2, BT, w2, th); s.lab(x2 + P, BT + 22, w2 - 2 * P, d['clabel'], name='cl')
    s.chips(x2 + P, BT + 52, w2 - 2 * P, pad(d['peers'], 4), WHITE, INK2, 12, 700, 6, 26, 10, names=[f'pc{k}' for k in range(4)])
    s.tx(x2 + P, BT + 118, w2 - 2 * P, d['have_label'], 12, 700, GRAY, name='hl')
    s.bigkw(x2 + P, BT + 140, w2 - 2 * P, d['have'], 40, BLUE, name='hv')
    s.svg(tri(x2 + P, BT + 228, 12, WARN)); s.tx(x2 + P + 18, BT + 224, w2 - 2 * P, '귀사에 아직 없는 것', 12, 700, WARN, name='xl')
    s.bigkw(x2 + P, BT + 246, w2 - 2 * P, d['lack'], 32, INK, name='xv')
    s.icard(64, BT + th + G, 1152, H - th - G, d['ins'], '업계 시사점', horiz=True)
    s.foot(d['src'], 13)
    return s


def mi42(D=None):
    d = _d(D, 's42'); s = MI('L_TOC_MI42', 'MI 4-2', 'Best Practice 심층'); s.head(d['title'])
    cs = cols([1, 1, 1]); ch = 384; ph = 180   # 결과 숫자 아래에 여백 18(사진 196 → 180)
    for k, ((x, w), (src, pos, nm, bg, ap, (kn, b, a, u))) in enumerate(zip(cs, d['cases'])):
        s.card(x, BT, w, ch)
        s.photo(x, BT, w, ph, src, '고른 사례 고객의 현장 사진', 'case', pos, '20px 20px 0 0', name=f'cp{k}')
        s.tx(x + P, BT + ph + 16, w - 2 * P, nm, 20, 800, INK, name=f'cn{k}')
        s.row2(x + P, BT + ph + 48, w - 2 * P, '배경 ·', bg, names=(f'cx{k}', f'cg{k}'))
        s.chips(x + P, BT + ph + 72, w - 2 * P, pad(ap, 2), WHITE, BLUE, 12, 700, 6, 28, 10, names=[f'ca{k}{j}' for j in range(2)], rows=1)
        s.tx(x + P, BT + ph + 110, w - 2 * P, kn, 12, 700, MUTE, name=f'ck{k}')
        s.ba(x + P, BT + ph + 138, w - 2 * P, b, a, u, 48, 24, names=(f'cw{k}', f'cv{k}', f'cu{k}'))
    s.icard(64, BT + ch + G, 1152, H - ch - G, d['ins'], '공통 성공 요인', horiz=True, top=50)
    s.foot(d['src'], 14)
    return s


def mi43(D=None):
    d = _d(D, 's43'); s = MI('L_TOC_MI43', 'MI 4-3', '고객사 Gap 분석'); s.head(d['title'])
    (x1, w1), (x2, w2) = cols([1.2, 1]); gh = 300
    g1n, g1v, (i1, p1, c1), (i2, p2, c2) = d['g1']
    s.card(x1, BT, w1, gh)
    s.chip(x1 + P, BT + 24, '▲ 격차 큼 · 1', WT, WARN, 12, name='g1t')
    s.bigkw(x1 + P, BT + 62, 250, g1n, 32, INK, name='g1n')
    s.num(x1 + P, BT + 150, 250, g1v, '점 차이', 56, BLUE, vname='g1v', uname='g1u')
    px = x1 + 300; pw = w1 - 300 - 16; pph = (gh - 32 - 12) / 2
    s.photo(px, BT + 16, pw, pph, i1, '선도 기업의 모습 — 통합 관제 · 연결된 화면', 'scene', p1, 14, name='g1a')
    s.chip(px + 12, BT + 28, c1, WHITE, BLUE, name='g1ac', maxw=pw - 24)
    s.photo(px, BT + 16 + pph + 12, pw, pph, i2, '귀사의 지금 모습 — 흑백', 'scene', p2, 14, gray=True, name='g1b')
    s.chip(px + 12, BT + 40 + pph, c2, WHITE, INK2, name='g1bc', maxw=pw - 24)
    by = BT + gh + G; bh = BB - by; hw = (w1 - G) / 2
    g2n, g2v, g2c = d['g2']
    s.card(x1, by, hw, bh)
    gpw = 112; gz = hw - P - gpw - 4 - 10          # 인물 영역(카드 오른쪽 아래) · 글 영역 폭
    s.person(x1 + hw - gpw - 4, by, gpw, bh, g2c, '두 번째 격차를 겪는 이용자', 'upper', top=14, r='0 0 16px 0', name='g2p')
    s.chip(x1 + P, by + 22, '▲ 격차 큼 · 2', WT, WARN, 12, name='g2t')
    # 이름(두 줄까지)은 위, 숫자는 아래 — 이름이 길어져도 숫자와 겹치지 않고 인물 쪽으로 넘어가지 않는다
    s.raw(f'<div style="position: absolute; left: {f(x1 + P)}px; top: {f(by + 58)}px; width: {f(gz)}px; height: {f(bh - 58 - 16)}px; display: flex; flex-direction: column; justify-content: space-between">'
          + s.tb(f'font-size: 24px; font-weight: 800; line-height: 1.25; letter-spacing: -0.02em; color: {INK}; word-break: keep-all; overflow-wrap: break-word; '
                 'display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden', g2n, name='g2n')
          + '<div style="display: flex; align-items: baseline; gap: 8px; white-space: nowrap; overflow-x: clip">'
          + s.span(f'font-family: {NUMF}; font-size: 48px; font-weight: 800; line-height: 1; letter-spacing: -0.03em; color: {BLUE}' + s.NPAD, g2v, 'g2v')
          + s.span(f'font-size: 20px; font-weight: 800; line-height: 1; color: {GRAY}; flex: none', '점 차이', 'g2u') + '</div></div>')
    sx = x1 + hw + G
    s.card(sx, by, hw, bh); s.lab(sx + P, by + 22, hw - 2 * P, '격차가 작은 영역', name='sl')
    for k, (nm, st) in enumerate(d['small']):
        yy = by + 56 + k * 42
        s.card(sx + 12, yy, hw - 24, 36, WHITE, 10)
        s.tx(sx + P + 4, yy + 8, 130, nm, 14, 800, INK, name=f'sn{k}')
        s.tx(sx + hw - P - 104, yy + 9, 100, st, 12, 600, GRAY, 1.35, 'right', name=f'ss{k}')
    th = 260
    s.card(x2, BT, w2, th); s.lab(x2 + P, BT + 22, w2 - 2 * P, '우선순위 · 격차 × 사업 영향', name='pl')
    for k, (nm, imp, _hi) in enumerate(d['prio']):
        hi_ = k < 2   # 앞의 둘이 영향 높음(장 구조)
        yy = BT + 62 + k * 62
        s.card(x2 + 12, yy, w2 - 24, 52, WHITE, 12)
        s.disc(x2 + P + 4, yy + 13, k + 1, 26, BLUE if hi_ else LIGHT, WHITE, 13, name=f'pd{k}')
        s.tx(x2 + P + 44, yy + 14, w2 - 2 * P - 44 - 4 - 110 - 12, nm, 18, 700, INK, name=f'pn{k}')
        s.chip(0, yy + 13, imp, BLUE if hi_ else CARD, WHITE if hi_ else INK2, name=f'pi{k}', right=x2 + w2 - P - 4, maxw=110)
    cy0 = BT + th + G; chh = BB - cy0
    s.card(x2, cy0, w2, chh, ITINT); s.lab(x2 + P, cy0 + 24, 300, '단계별 Catch-up', BLUE, name='cl')
    for k, (st, tx_) in enumerate(zip(['1단계', '2단계'], d['catch'])):
        yy = cy0 + 74 + k * 60
        s.chip(x2 + P, yy, st, BLUE if k == 0 else WHITE, WHITE if k == 0 else BLUE, 14, 34, 14, name=f'cs{k}')
        s.tx(x2 + P + 90, yy + 2, w2 - 2 * P - 90, tx_, 20, 800, INK, name=f'ct{k}')
    s.foot(d['src'], 15)
    return s


# ================================================================== S5 정책 · 규제형
def mi51(D=None):
    d = _d(D, 's51'); s = MI('L_TOC_MI51', 'MI 5-1', '정책 · 규제 동향'); s.head(d['title'])
    mh = 212; c3 = cols([1, 1, 1.6]); g = ''
    for k, ((x, w), (dt, ti, li)) in enumerate(zip(c3[:2], d['ms'])):
        s.card(x, BT, w, mh)
        s.tx(x + P, BT + 28, 160, dt, 24, 800, BLUE, 1.35, extra=f'font-family: {NUMF}', name=f'md{k}')
        s.tx(x + P, BT + 84, w - 2 * P, ti, 20, 800, INK, 1.35, name=f'mt{k}')
        s.tx(x + P, BT + 120, w - 2 * P, li, 14, 500, INK2, name=f'ml{k}')
    x, w = c3[2]; _hl, hd, ht, hline, _hic = d['hero']
    s.card(x, BT, w, mh, BLUE); s.icon(x + w - P - 84, BT + 40, 'cal', 84, 'rgba(255,255,255,.35)')
    s.tx(x + P, BT + 26, 300, '기한', 14, 700, 'rgba(255,255,255,.75)', name='hl')
    s.tx(x + P, BT + 50, 300, hd, 56, 800, WHITE, 1.35, extra=f'font-family: {NUMF}', name='hd')
    s.tx(x + P, BT + 134, w - 2 * P - 100, ht, 24, 800, WHITE, 1.35, name='ht')
    s.tx(x + P, BT + 174, w - 2 * P, hline, 14, 500, 'rgba(255,255,255,.8)', name='hs')
    for k in (1, 2): g += chev(c3[k][0] - G / 2, BT + mh / 2, 14)
    s.svg(g)
    cs = cols([1, 1, 1, 1]); by = BT + mh + G; bh = BB - by
    for k, ((x, w), (_ics, lb, kw, line)) in enumerate(zip(cs[:2], [d['p1'], d['p2']])):
        s.card(x, by, w, bh); s.icon(x + P, by + 24, ['doc', 'shield'][k], 32, BLUE)
        s.tx(x + P, by + 78, w - 2 * P, lb, 12, 700, MUTE, name=f'p{k}l')
        s.bigkw(x + P, by + 102, w - 2 * P, kw, 48, INK, name=f'p{k}k')
        s.tx(x + P, by + 172, w - 2 * P, line, 14, 600, INK2, name=f'p{k}s')
    x, w = cs[2]; sl, sv, su, sline = d['sup']
    s.card(x, by, w, bh); s.lab(x + P, by + 26, w - 2 * P, sl, name='ul')
    s.num(x + P, by + 96, w - 2 * P, sv, su, 56, BLUE, vname='uv', uname='uu')
    s.tx(x + P, by + 172, w - 2 * P, sline, 14, 600, INK2, name='us')
    x, w = cs[3]
    s.icard(x, by, w, bh, d['ins'], '정책 시사점')
    s.foot(d['src'], 16)
    return s


def mi52(D=None):
    d = _d(D, 's52'); s = MI('L_TOC_MI52', 'MI 5-2', '고객 영향 · 요구사항'); s.head(d['title'])
    (x1, w1), (x2, w2) = cols([3, 1])
    hw = 520
    s.card(x1, BT, hw, H, WT); s.svg(tri(x1 + P, BT + 28, 13)); s.lab(x1 + P + 20, BT + 24, 200, '미충족', WARN, name='ul')
    s.raw(f'<div style="position: absolute; left: {f(x1 + P)}px; top: {f(BT + 54)}px; max-width: 160px; display: flex; align-items: baseline; gap: 10px; white-space: nowrap; overflow-x: clip">'
          + s.span(f'font-family: {NUMF}; font-size: 56px; font-weight: 800; line-height: 1; letter-spacing: -0.03em; color: {WARN}', str(len(d['unmet'])), 'uc')
          + s.span(f'font-family: {NUMF}; font-size: 24px; font-weight: 800; line-height: 1; color: {GRAY}', f'/ {d["total"]}건', 'ut') + '</div>')
    s.chip(0, BT + 62, '▲ ' + d['deadline'], WARN, WHITE, 14, 36, 16, name='dl', right=x1 + hw - P, maxw=hw - 2 * P - 170)
    for j, (_ic, rq) in enumerate(d['unmet']):
        yy = BT + 136 + j * 186
        s.card(x1 + 16, yy, hw - 32, 170, WHITE, 18)
        s.card(x1 + 40, yy + 49, 72, 72, ITINT, 36); s.icon(x1 + 56, yy + 65, ['shield', 'doc'][j], 40, BLUE)
        s.bigkw(x1 + 132, yy + 48, hw - 188, rq, 24, INK, name=f'mr{j}')
        st1 = f'display: inline-flex; align-items: center; height: 28px; padding: 0 12px; border-radius: 9999px; background: {BLUE}; color: {WHITE}; font-size: 12px; font-weight: 700; white-space: nowrap'
        st2 = f'display: inline-flex; align-items: center; height: 28px; padding: 0 12px; border-radius: 9999px; background: {CARD}; color: {INK2}; font-size: 12px; font-weight: 700; white-space: nowrap'
        s.raw(f'<div style="position: absolute; left: {f(x1 + 132)}px; top: {f(yy + 94)}px; width: {f(hw - 188)}px; display: flex; flex-wrap: wrap; gap: 8px">'
              + s.span(st1, d['unmet_cert'], f'mc{j}') + s.span(st2, d['unmet_law'], f'mw{j}') + '</div>')
    sx = x1 + hw + G; sw = w1 - hw - G; ph_ = 300
    s.card(sx, BT, sw, ph_); s.status(sx + P, BT + 26, '부분', name='ps')
    s.num(sx + P, BT + 58, 200, str(len(d['partial'])), '건', 40, INK, vname='pv', uname='pu')
    for j, (_ic, rq, law, cert) in enumerate(d['partial']):
        yy = BT + 126 + j * 84
        s.card(sx + 12, yy, sw - 24, 72, WHITE, 14); s.icon(sx + P + 4, yy + 20, ['lock', 'code'][j], 30, BLUE)
        s.tx(sx + P + 48, yy + 14, sw - 2 * P - 48 - 4 - 60 - 8, rq, 16, 800, INK, name=f'pr{j}')
        s.tx(sx + P + 48, yy + 40, sw - 2 * P - 48 - 4 - 60 - 8, law, 12, 500, GRAY, name=f'pw{j}')
        s.chip(0, yy + 23, cert, CARD, INK2, name=f'pc{j}', right=sx + sw - P - 4, maxw=60)
    cy = BT + ph_ + G; chh = BB - cy
    _mic, mrq, mlaw, mcert = d['met']
    s.card(sx, cy, sw, chh); s.status(sx + P, cy + 26, '충족', name='fs')
    s.num(sx + P, cy + 58, 200, '1', '건', 40, BLUE, vname='fv', uname='fu')
    s.card(sx + 12, cy + 112, sw - 24, 64, WHITE, 14); s.icon(sx + P + 4, cy + 128, 'check', 30, BLUE)
    s.tx(sx + P + 48, cy + 124, sw - 2 * P - 48 - 4 - 60 - 8, mrq, 16, 800, INK, name='fr')
    s.tx(sx + P + 48, cy + 148, sw - 2 * P - 48 - 4 - 60 - 8, mlaw, 12, 500, GRAY, name='fw')
    s.chip(0, cy + 131, mcert, CARD, INK2, name='fc', right=sx + sw - P - 4, maxw=60)
    s.icard(x2, BT, w2, H, d['ins'], '대응 우선순위', size=20, gap=72)
    s.foot(d['src'], 17)
    return s


def mi53(D=None):
    d = _d(D, 's53'); s = MI('L_TOC_MI53', 'MI 5-3', '대응 전략 · 기회'); s.head(d['title'])
    cs = cols([1, 1, 1])
    x, w = cs[0]
    s.card(x, BT, w, H, WT); s.svg(tri(x + P, BT + 28, 13)); s.lab(x + P + 20, BT + 24, w - 2 * P - 20, '늦으면 · 미대응 리스크', WARN, name='rl')
    for k, (lb, v, u) in enumerate(d['risks']):
        yy = BT + 80 + k * 138
        s.tx(x + P, yy, w - 2 * P, lb, 14, 700, INK2, name=f'rk{k}')
        s.num(x + P, yy + 30, w - 2 * P, v, u, 56, WARN, vname=f'rv{k}', uname=f'ru{k}')
    rl, rk = d['risk3']
    s.tx(x + P, BT + 356, w - 2 * P, rl, 14, 700, INK2, name='r3l')
    s.bigkw(x + P, BT + 384, w - 2 * P, rk, 48, WARN, name='r3k')
    x, w = cs[1]
    s.card(x, BT, w, H, BLUE); s.lab(x + P, BT + 24, w - 2 * P, '먼저 하면 · 선제 대응 기회', 'rgba(255,255,255,.78)', name='ol')
    for k, (kw, li) in enumerate(d['opps']):
        yy = BT + 80 + k * 138
        s.disc(x + P, yy + 6, k + 1, 30, WHITE, BLUE, 14, name=f'od{k}')
        s.bigkw(x + P + 46, yy, w - 2 * P - 46, kw, 32, WHITE, name=f'ok{k}')
        s.tx(x + P + 46, yy + 50, w - 2 * P - 46, li, 14, 600, 'rgba(255,255,255,.82)', name=f'os{k}')
    ax = x - G / 2; ay = BT + H / 2
    s.svg(f'<circle cx="{ax:.1f}" cy="{ay:.1f}" r="22" fill="{WHITE}"></circle><path d="M{ax - 8:.1f} {ay:.1f} h15 M{ax + 1:.1f} {ay - 7:.1f} l7 7 -7 7" fill="none" stroke="{BLUE}" '
          f'stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"></path>')
    x, w = cs[2]; th = (H - G) / 2
    s.card(x, BT, w, th); s.lab(x + P, BT + 24, w - 2 * P, '활용 가능 지원사업', name='sl')
    for k, (nm, tg) in enumerate(d['sup']):
        yy = BT + 66 + k * 76
        s.card(x + 12, yy, w - 24, 64, WHITE, 12)
        s.tx(x + P + 4, yy + 20, w - 2 * P - 8 - 96 - 10, nm, 16, 800, INK, name=f'sn{k}')
        s.chip(0, yy + 19, tg, CARD, INK2, name=f'st{k}', right=x + w - P - 4, maxw=96)
    by = BT + th + G
    s.card(x, by, w, th); s.lab(x + P, by + 24, w - 2 * P, '당사 인증 · 조달', name='cl')
    for k, (cd, cap) in enumerate(d['seals']):
        s.seal(x + P + 32 + k * ((w - 2 * P - 64) / 3), by + 84, cd, cap, names=(f'cc{k}', f'cp{k}'), capw=(w - 2 * P - 64) / 3 - 6)
    s.foot(d['src'], 18)
    return s


# ================================================================== S6 고객경험 혁신형
EXP_ICONS = ['clock', 'user']
EXPS_ICONS = [['kiosk', 'phone'], ['tv', 'bell']]


def mi61(D=None):
    d = _d(D, 's61'); s = MI('L_TOC_MI61', 'MI 6-1', 'End-user 변화'); s.head(d['title'])
    cs = cols([1, 1, 1])
    x, w = cs[0]; th = 312
    s.card(x, BT, w, th); s.lab(x + P, BT + 22, w - 2 * P, d['seg_label'], name='gl')
    pw = (w - 2 * P) / 3
    for k, (src, nm, sh_) in enumerate(d['personas']):
        px = x + P + k * pw
        s.person(px, BT + 58, pw, 196, src, '이용자 유형을 보여 주는 인물', 'full', name=f'gp{k}')
        s.raw(f'<div style="position: absolute; left: {f(px)}px; top: {f(BT + 266)}px; width: {f(pw)}px; display: flex; justify-content: center; gap: 4px; white-space: nowrap; overflow: hidden">'
              + s.span(f'font-size: 14px; font-weight: 700; line-height: 1.35; color: {INK}', nm, f'gn{k}')
              + s.span(f'font-family: {NUMF}; font-size: 14px; font-weight: 800; line-height: 1.35; color: {BLUE}', f'{sh_}%', f'gs{k}') + '</div>')
    by = BT + th + G; bh = BB - by
    bl, bv, bu, _bic = d['beh']
    s.card(x, by, w, bh); s.lab(x + P, by + 22, w - 2 * P, bl, name='bl')
    s.num(x + P, by + 74, w - 2 * P, bv, bu, 56, BLUE, vname='bv', uname='bu'); s.icon(x + w - P - 60, by + 70, 'phone', 60, BLUE)
    x, w = cs[1]
    s.card(x, BT, w, H); s.lab(x + P, BT + 22, w - 2 * P, '기대 수준', name='el')
    for k, (_ic, nm, v, u) in enumerate(d['exp']):
        yy = BT + 64 + k * 124
        s.icon(x + P, yy, EXP_ICONS[k], 28, BLUE); s.tx(x + P + 40, yy + 4, w - 2 * P - 40, nm, 16, 700, INK, name=f'en{k}')
        s.num(x + P, yy + 42, 160, v, u, 48, BLUE, vname=f'ev{k}', uname=f'eu{k}')
    s.photo(x + 16, BT + 320, w - 32, H - 320 - 16, d['exp_img'][0], '이용자가 디지털 기기를 쓰는 장면', 'scene', d['exp_img'][1], 14, name='ep')
    x, w = cs[2]
    s.icard(x, BT, w, H, d['ins'], 'End-user 시사점', size=20)
    s.foot(d['src'], 19)
    return s


def mi62(D=None):
    d = _d(D, 's62'); s = MI('L_TOC_MI62', 'MI 6-2', '고객 여정별 기회'); s.head(d['title'])
    lw = 488
    s.photo(64, BT, lw, H, d['mot_img'][0], '결정적 순간이 일어나는 현장 사진(크게)', 'scene', d['mot_img'][1], 20, name='mp')
    s.chip(84, BT + 20, 'Moment of Truth', BLUE, WHITE, 12, name='mc')
    py = BT + 58
    s.card(84, py, lw - 40, 176, WHITE, 16)
    s.tx(108, py + 22, lw - 88, d['mot_label'], 12, 700, BLUE, name='ml')
    s.tx(108, py + 48, lw - 88, d['mot_text'], 20, 800, INK, 1.35, name='mt')
    mv, mu, mc = d['mot_v']
    s.raw(f'<div style="position: absolute; left: 108px; top: {f(py + 98)}px; width: {f(lw - 88)}px; display: flex; align-items: baseline; gap: 8px; white-space: nowrap; overflow-x: clip">'
          + s.span(f'font-family: {NUMF}; font-size: 48px; font-weight: 800; line-height: 1; letter-spacing: -0.03em; color: {BLUE}' + s.NPAD, mv, 'mv')
          + s.span(f'font-size: 20px; font-weight: 800; line-height: 1; color: {GRAY}; flex: none', mu, 'mu')
          + s.span(f'margin-left: 10px; font-size: 12px; font-weight: 600; line-height: 1.35; color: {GRAY}; flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis', mc, 'mx') + '</div>')
    rx = 64 + lw + G; rw = 1216 - rx
    cx = [rx + 24, rx + 190, rx + 344, rx + 484]   # 단계 · 행동 · Pain · DSS 기회 — DSS 알약(10자)까지 줄 카드 안에 들어가게
    for k, (c, hd) in enumerate(zip(cx, ['단계', '행동', 'Pain', 'DSS 기회'])): s.tx(c, BT + 4, 140, hd, 12, 700, MUTE, name=f'h{k}')
    rh = (H - 32 - 4 * 10) / 5
    MOT = 2   # 결정적 순간 = 세 번째 줄(장 구조)
    for k, (nm, act, pn, dss) in enumerate(d['stages']):
        yy = BT + 32 + k * (rh + 10); mot = k == MOT; tc = WHITE if mot else INK
        s.card(rx, yy, rw, rh, BLUE if mot else CARD, 16)
        s.idx(cx[0], yy + rh / 2 - 10, k + 1, 'rgba(255,255,255,.75)' if mot else BLUE, name=f'sn{k}')
        s.tx(cx[0] + 30, yy + rh / 2 - 13, cx[1] - cx[0] - 30 - 8, nm, 18, 800, tc, name=f'sa{k}')
        s.tx(cx[1], yy + rh / 2 - 10, cx[2] - cx[1] - 8, act, 14, 600, 'rgba(255,255,255,.85)' if mot else INK2, name=f'sb{k}')
        if k:
            s.svg(tri(cx[2], yy + rh / 2 - 6, 12, WHITE if mot else WARN))
            s.tx(cx[2] + 18, yy + rh / 2 - 10, cx[3] - cx[2] - 18 - 8, pn or '', 14, 800, WHITE if mot else WARN, name=f'sp{k}')
        else:   # 첫 줄은 Pain 없음(장 구조)
            s.tx(cx[2], yy + rh / 2 - 10, 40, '—', 14, 600, LIGHT, name='sp0')
        s.chip(cx[3], yy + rh / 2 - 15, dss, WHITE, BLUE, 13, 30, 12, name=f'sc{k}', maxw=rx + rw - 16 - cx[3])
    s.foot(d['src'], 20)
    return s


def mi63(D=None):
    d = _d(D, 's63'); s = MI('L_TOC_MI63', 'MI 6-3', '경험 혁신 방향'); s.head(d['title'])
    bh = 262
    s.card(64, BT, 1152, bh); s.lab(64 + 40, BT + 52, 300, '경험 컨셉', BLUE, name='cl')
    cpx = 1216 - 310
    s.tx(64 + 40, BT + 88, cpx - 24 - 104, d['concept'], 56, 800, INK, 1.2, extra='letter-spacing: -0.03em', name='cc', ell=True)
    s.tx(64 + 40, BT + 172, 720, d['sub'], 18, 500, GRAY, name='cs', ell=True)
    s.person(cpx, BT + 8, 250, bh - 8, d['cut'], '새 경험을 쓰는 이용자(기기와 함께)', 'full', name='cp')
    cs = cols([1, 1, 1]); by = BT + bh + G; bh2 = BB - by
    for k, ((x, w), (_ics, ti, li)) in enumerate(zip(cs[:2], d['exps'])):
        s.card(x, by, w, bh2)
        for j, ic in enumerate(EXPS_ICONS[k]): s.icon(x + P + j * 40, by + 26, ic, 30, BLUE)
        s.tx(x + w - P - 100, by + 32, 100, ['핵심 경험 ①', '핵심 경험 ②'][k], 12, 700, MUTE, 1.35, 'right', name=f'et{k}')
        s.tx(x + P, by + 88, w - 2 * P, ti, 20, 800, INK, name=f'en{k}')
        s.tx(x + P, by + 122, w - 2 * P, li, 14, 500, INK2, 1.5, wrap=True, clamp=4, name=f'el{k}')
    x, w = cs[2]; hw = (w - 2 * P) / 2
    s.card(x, by, w, bh2); s.lab(x + P, by + 24, w - 2 * P, d['klabel'], name='kl')
    for k, (v, u, cap) in enumerate(d['kpis']):
        s.num(x + P + k * hw, by + 72, hw, v, u, 48, BLUE, vname=f'kv{k}', uname=f'ku{k}')
        s.tx(x + P + k * hw, by + 128, hw, cap, 14, 600, INK2, name=f'kc{k}')
    s.foot(d['src'], 21)
    return s


# ================================================================== S7 프로파일형
def mi71(D=None):
    d = _d(D, 's71'); s = MI('L_TOC_MI71', 'MI 7-1', '어카운트 프로파일'); s.head(d['title'])
    (x1, w1), (x2, w2), (x3, w3) = cols([1.1, 1.2, 1])
    s.photo(x1, BT, w1, H, d['photo'][0], '고객사를 대표하는 사업장 · 사옥 사진', 'scene', d['photo'][1], 20, name='ph')
    ph_ = 262; py = BB - 16 - ph_
    s.card(x1 + 16, py, w1 - 32, ph_, WHITE, 16)
    s.tx(x1 + 40, py + 20, w1 - 80, d['name'], 24, 800, INK, name='cn')
    for k, (kk, vv) in enumerate(d['profile']):
        s.kv(x1 + 40, py + 66 + k * 30, kk, vv, 64, w1 - 80, 14, 16, names=(f'fk{k}', f'fv{k}'))
    th = 246
    s.card(x2, BT, w2, th); s.lab(x2 + P, BT + 22, w2 - 2 * P, d['mix_label'], name='ml')
    tw3 = (w2 - 2 * P) / 3
    for k, (nm, v) in enumerate(d['mix']):
        s.num(x2 + P + k * tw3, BT + 70, tw3, v, '%', 48 if k == 0 else 40, BLUE if k == 0 else INK, vname=f'mv{k}', uname=f'mu{k}')
        s.tx(x2 + P + k * tw3, BT + 132, tw3, nm, 16, 700, INK2, name=f'mn{k}')
    by = BT + th + G; bh = BB - by
    s.card(x2, by, w2, bh); s.lab(x2 + P, by + 22, w2 - 2 * P, d['sites_label'], name='sl')
    for k, (nm, v, u) in enumerate(d['sites']):
        yy = by + 58 + k * 58
        s.card(x2 + 12, yy, w2 - 24, 50, WHITE, 12)
        s.tx(x2 + P + 4, yy + 13, w2 - 2 * P - 4 - 150 - 8, nm, 18, 800, INK, name=f'sn{k}')
        s.num(x2 + w2 - P - 150, yy + 9, 140, v, u, 32, BLUE if k == 0 else INK, align='right', vname=f'sv{k}', uname=f'su{k}')
    th3 = 260
    s.card(x3, BT, w3, th3); s.lab(x3 + P, BT + 22, w3 - 2 * P, '최근 소식', name='nl')
    for k, (mo, tx_) in enumerate(d['news']):
        yy = BT + 58 + k * 48
        s.card(x3 + 12, yy, w3 - 24, 40, WHITE, 10)
        s.tx(x3 + P + 4, yy + 11, 48, mo, 12, 800, BLUE if k < 3 else MUTE, name=f'nm{k}')
        s.tx(x3 + P + 56, yy + 10, w3 - 2 * P - 60, tx_, 14, 600, INK, name=f'nt{k}')
    iy = BT + th3 + G; ih = BB - iy
    s.card(x3, iy, w3, ih, ITINT); s.lab(x3 + P, iy + 24, w3 - 2 * P, '우리가 이해한 귀사', BLUE, name='il')
    s.bigkw(x3 + P, iy + 56, w3 - 2 * P, d['identity'], 24, INK, name='iv', wrap=True, clamp=2)
    s.chips(x3 + P, iy + 136, w3 - 2 * P, pad(d['chips'], 3), WHITE, BLUE, 14, 700, names=[f'ic{k}' for k in range(3)])
    s.foot(d['src'], 22)
    return s


A_GROUPS = ['발주 조직', '사용 조직', '운영 조직']


def _s72(D, kind):
    D = D or CONTENT[BASE]
    d = D['s72'] if D['s72']['kind'] == kind else D.get('s72' + kind)
    if d is None: return None
    B = kind == 'B'
    s = MI('L_TOC_MI72' + kind, 'MI 7-2', '프로젝트(현장) 프로파일'); s.head(d['title'])
    (x1, w1), (x2, w2) = cols([1.2, 1]); th = 300
    s.card(x1, BT, w1, th)
    tg = 'B · 개발 · 시공형' if B else 'A · 자가 자산형'
    s.chip(x1 + P, BT + 24, tg, BLUE, WHITE, 12, name='kc')
    s.tx(x1 + P + chipw(tg) + 12, BT + 22, w1 - 2 * P - chipw(tg) - 12, d['name'], 20, 800, INK, name='pn')
    bw = (w1 - 2 * P) / 3
    for k, (lb, v, u) in enumerate(d['big']):
        s.tx(x1 + P + k * bw, BT + 68, bw, lb, 12, 700, GRAY, name=f'bl{k}')
        s.num(x1 + P + k * bw, BT + 98, bw, v, u, 56, BLUE if k == 0 else INK, vname=f'bv{k}', uname=f'bu{k}')
    s.tx(x1 + P, BT + 172, w1 - 2 * P, d['facts'], 14, 600, INK2, name='fa')
    steps = list(d['steps']); steps[2] = 'DSS 투입'   # 세 번째 단계 = DSS 투입(장 구조)
    s.steps_row(x1 + P, BT + 228, w1 - 2 * P, steps, 2, pre='st')
    s.card(x2, BT, w2, th); s.lab(x2 + P, BT + 22, w2 - 2 * P, '이해관계자 맵', name='zl')
    if B:
        sw_ = (w2 - 2 * P) / 5
        s.chip(x2 + P, BT + 50, d.get('g1', '개발 단계'), WHITE, INK2, 12, 24, 10, name='zg1')
        s.chip(x2 + P + 3 * sw_, BT + 50, d.get('g2', '운영 단계'), WHITE, INK2, 12, 24, 10, name='zg2')
        for k, (src, nm, it) in enumerate(d['stake']):
            px = x2 + P + k * sw_
            s.person(px + 3, BT + 84, sw_ - 6, 144, src, '이해관계자(역할이 보이는 차림)', 'upper', top=10, r=14, fill=WHITE, name=f'zp{k}')
            s.tx(px, BT + 238, sw_, nm, 14, 800, INK, 1.35, 'center', name=f'zn{k}', ell=True)
            s.tx(px, BT + 258, sw_, it, 12, 500, GRAY, 1.35, 'center', name=f'zi{k}', ell=True)
    else:
        sw_ = (w2 - 2 * P) / 3
        for k, (src, _grp, nm, it) in enumerate(d['stake']):
            px = x2 + P + k * sw_
            s.person(px + 4, BT + 56, sw_ - 8, 150, src, '이해관계자(역할이 보이는 차림)', 'upper', top=10, r=14, fill=WHITE, name=f'zp{k}')
            s.tx(px, BT + 214, sw_, A_GROUPS[k], 12, 700, BLUE, 1.35, 'center', name=f'zg{k}')
            s.tx(px, BT + 232, sw_, nm, 14, 800, INK, 1.35, 'center', name=f'zn{k}', ell=True)
            s.tx(px, BT + 254, sw_, it, 12, 500, GRAY, 1.35, 'center', name=f'zi{k}', ell=True)
    by = BT + th + G; bh = BB - by
    s.card(x1, by, w1, bh)
    s.tx(x1 + P, by + 30, 80, '사업 목표', 12, 700, MUTE, name='gl'); s.bigkw(x1 + P + 84, by + 20, w1 - 2 * P - 84, d['goal'], 24, INK, name='gv')
    s.tx(x1 + P, by + 84, 80, '현장 요구', 12, 700, MUTE, name='rl')
    s.chips(x1 + P + 84, by + 74, w1 - 2 * P - 84, pad(d['req'], 3), WHITE, INK, 14, 700, 8, 32, 12, names=[f'rc{k}' for k in range(3)], rows=1)
    s.tx(x1 + P, by + 136, 80, '입지 · 수요', 12, 700, MUTE, name='ll'); s.tx(x1 + P + 84, by + 133, w1 - 2 * P - 84, d['loc'], 14, 600, INK2, name='lv')
    s.icard(x2, by, w2, bh, d['ins'], '프로젝트 시사점')
    s.foot(d['src'], 23)
    return s


def mi72a(D=None): return _s72(D, 'A')
def mi72b(D=None): return _s72(D, 'B')


SETS = {'S1': 'SET 1 · Outside-In 표준형', 'S2': 'SET 2 · 전략 정렬형', 'S3': 'SET 3 · Pain-point 진단형', 'S4': 'SET 4 · 벤치마크형',
        'S5': 'SET 5 · 정책 · 규제형', 'S6': 'SET 6 · 고객경험 혁신형', 'S7': 'SET 7 · 프로파일형'}
# (함수, 이름, 세트, p, p2, req, 쓰는 경우)
SHEETS = [
    (mi11, 'MI 1-1 · 산업 트렌드', 'S1', 'market', 'insight', ['industry', 'sources', 'images'], '업종을 바꾸는 흐름 셋을 감사 통과한 시장 수치 · 현장 사진으로 열 때'),
    (mi11k, 'MI 1-1 · 산업 트렌드 · 키워드형', 'S1', 'market', 'insight', ['industry', 'images'], '시장 수치가 모자랄 때 — 흐름 셋을 큰 키워드와 한 줄로'),
    (mi12, 'MI 1-2 · 고객사 현황 진단', 'S1', 'customer', 'market', ['customer', 'kpis', 'images'], '고객사의 규모 · 사업 구성 · 중기 전략을 고객이 준 숫자로 짚을 때'),
    (mi13, 'MI 1-3 · 사업기회 이해 · 성공요건', 'S1', 'requirements', 'customer', ['customer', 'needs', 'keymen', 'solutions'], '요구서(RFP)를 사업 개요 · 숨은 니즈 · 성공요건과 대응 방향으로 정리할 때'),
    (mi21, 'MI 2-1 · 고객사 비전 · 전략 체계', 'S2', 'customer', 'insight', ['customer', 'values', 'images'], '고객사 비전 · 전략 기둥에 본 사업 과제를 맞물릴 때(비전이 주어졌을 때)'),
    (mi22, 'MI 2-2 · 전략과제별 요구 역량', 'S2', 'challenge', 'customer', ['customer', 'challenges', 'products', 'solutions', 'images'], 'Device · Solution · Service 가운데 가장 비어 있는 역량을 짚을 때'),
    (mi23, 'MI 2-3 · 본 사업의 전략적 가치', 'S2', 'effect', 'customer', ['customer', 'kpis', 'cases', 'images'], '성장 · 효율 · ESG 가치를 지표와 구축 사례로 보여 줄 때'),
    (mi31, 'MI 3-1 · 현장 As-Is 진단', 'S3', 'challenge', 'user', ['customer', 'challenges', 'kpis', 'images'], '운영 단계 가운데 아픈 단계와 그 숫자를 현장 사진과 함께 짚을 때'),
    (mi32, 'MI 3-2 · Pain-point 원인과 영향도', 'S3', 'challenge', 'insight', ['customer', 'challenges', 'kpis'], '핵심 Pain 의 원인을 나누고 한 해 영향을 적힌 값으로 셈할 때'),
    (mi33, 'MI 3-3 · To-Be 방향성', 'S3', 'insight', 'challenge', ['customer', 'challenges', 'solutions', 'images'], '지금 방식과 바뀔 방식을 나란히 두고 해결 원칙 셋으로 묶을 때'),
    (mi41, 'MI 4-1 · 업계 도입 현황', 'S4', 'market', 'competition', ['industry', 'sources', 'products'], '업계 도입률과 전망, 선도 기업이 갖춘 것과 귀사에 없는 것을 보여 줄 때'),
    (mi42, 'MI 4-2 · Best Practice 심층', 'S4', 'case', 'market', ['cases', 'images'], '비슷한 고객 세 곳의 배경 · 적용 · 전후 결과를 나란히 보여 줄 때'),
    (mi43, 'MI 4-3 · 고객사 Gap 분석', 'S4', 'competition', 'customer', ['customer', 'challenges', 'images'], '선도와 귀사의 격차를 크기 · 우선순위 · 단계로 정리할 때'),
    (mi51, 'MI 5-1 · 정책 · 규제 동향', 'S5', 'market', 'insight', ['industry', 'sources'], '업종에 걸린 법 · 제도의 연혁과 다가오는 기한을 보여 줄 때(감사 근거가 있을 때)'),
    (mi52, 'MI 5-2 · 고객 영향 · 요구사항', 'S5', 'requirements', 'challenge', ['customer', 'sources', 'needs'], '법 · 제도가 요구하는 것 가운데 미충족 · 부분 · 충족을 짚을 때'),
    (mi53, 'MI 5-3 · 대응 전략 · 기회', 'S5', 'insight', 'market', ['sources', 'products'], '늦으면 생길 리스크와 먼저 하면 얻을 기회, 지원사업 · 인증을 정리할 때'),
    (mi61, 'MI 6-1 · End-user 변화', 'S6', 'user', 'market', ['industry', 'users', 'sources', 'images'], '이용자 구성 · 행동 · 기대 수준의 변화를 보여 줄 때'),
    (mi62, 'MI 6-2 · 고객 여정별 기회', 'S6', 'user', 'scenario', ['users', 'challenges', 'solutions', 'images'], '이용 여정 다섯 단계에서 결정적 순간과 DSS 기회를 짚을 때'),
    (mi63, 'MI 6-3 · 경험 혁신 방향', 'S6', 'user', 'insight', ['users', 'solutions', 'cases', 'images'], '경험 컨셉 한 줄과 핵심 경험 둘, 사례 성과로 방향을 정할 때'),
    (mi71, 'MI 7-1 · 어카운트 프로파일', 'S7', 'customer', 'overview', ['customer', 'kpis', 'images'], '고객사 프로필 · 사업 구성 · 대표 사업장 · 최근 소식을 한 장으로'),
    (mi72a, 'MI 7-2 · 프로젝트 프로파일 · A 자가 자산형', 'S7', 'customer', 'requirements', ['project', 'keymen', 'quantities', 'images'], '운영 중인 자산을 바꾸는 프로젝트(리모델링 · 증설) — 발주 · 사용 · 운영 조직'),
    (mi72b, 'MI 7-2 · 프로젝트 프로파일 · B 개발 · 시공형', 'S7', 'customer', 'requirements', ['project', 'keymen', 'quantities', 'images'], '새로 짓는 프로젝트(신축 · 착공 · 개관 예정) — 개발 단계 · 운영 단계 이해관계자'),
]
IDS = [fn().fid for fn, *_ in SHEETS]


def build(reg):
    """build/toc/layouts.py build() 에서 부른다 — 21장 + 키워드형을 목차 템플릿 장으로 등록"""
    for fn, name, st, p, p2, req, when in SHEETS:
        reg(fn(), name, when, p, p2, req, g=f'시장 분석 (MI) · {SETS[st]}', extra={'mi': st, 'sample': '호텔 · 리조트'})


def samples(code):
    """업종 하나의 견본 — {cust, kind, sheets: {fid: {t: {칸 이름: 값}, img: {그림 이름: 주소}}}} · 레이아웃에 구운 기본 견본(호텔)과 같은 값은 뺀다.
    앱의 MI 장 빌더(toc_templates.js UA)가 이 값을 칸 이름으로 넣는다(toc_content.json mi[업종 묶음])."""
    D = CONTENT[code]; out = {}
    for fn, *_ in SHEETS:
        s = fn(D)
        if s is None: continue
        b = fn()
        by_i = {i: n for n, i in s.names.items()}
        t = {}
        for i, v in enumerate(s.raw_t):
            n = by_i.get(i)
            if not n or n in ('eb', 'conf') or (b is not None and b.raw_t[i] == v): continue
            t[n] = v
        img = {n: {'src': s.raw_img[i], 'kind': s.kinds[i], **({'body': s.bodies[i]} if s.bodies.get(i) else {})} for n, i in s.imgnames.items() if b is None or b.raw_img[i] != s.raw_img[i]}
        out[s.fid] = {'t': t, 'img': img}
    return {'cust': D['cust'], 'name': D['name'], 'kind': D['s72']['kind'], 'sheets': out}


def texts(code):
    """업종 하나의 견본 — 장마다 모든 글 {fid: {칸 번호: 글}}(기본 견본과 같은 값도) — 인물 고르기가 곁의 글을 읽는다(build_content.py)"""
    D = CONTENT[code]
    return {s.fid: {str(i): v for i, v in enumerate(s.raw_t)} for s in (fn(D) for fn, *_ in SHEETS) if s is not None}


def render(code):
    """업종 하나의 견본으로 그린 장 {fid: html} — 시안과 맞대어 보는 용도(python3 build/toc/mi.py <업종> <out.json>)"""
    D = CONTENT[code]; out = {}
    for fn, *_ in SHEETS:
        s = fn(D)
        if s is not None: out[s.fid] = s.html()
    return out


if __name__ == '__main__':
    import sys
    code, out = sys.argv[1], sys.argv[2]
    json.dump(render(code), open(out, 'w'), ensure_ascii=False)
    print(code, 'sheets', len(render(code)))
