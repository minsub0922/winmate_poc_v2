# -*- coding: utf-8 -*-
"""Vertical standard proposal layouts (L_VS_*) — generated HTML (1280x720, data-tb text slots, data-img image slots).
Typography is baked in (data-type-role + font sizes from PROPOSAL_TYPE) so the app's typography pass leaves them untouched."""
import json, html as _h

ROLE = {'fineprint': (10, 1.35), 'utility': (12, 1.35), 'label': (14, 1.35), 'dense': (16, 1.4), 'body': (18, 1.4),
        'heading': (20, 1.3), 'subheading': (24, 1.25), 'title': (32, 1.25), 'metric': (40, 1.2), 'cover': (48, 1.2), 'display': (56, 1.15)}
BLUE, INK, INK2, GRAY, MUTE, LINE, SURF, TINT, DASH, LB = '#1428a0', '#121417', '#3d4452', '#596170', '#8a91a0', '#e2e5ea', '#f5f6f8', '#eaeefb', '#b8bec8', '#9db4ff'
ACC = [('#1428a0', '#eaeefb'), ('#0b7a70', '#e2f3f0'), ('#7342c8', '#f0eafb')]  # 핵심 제안 1 · 2 · 3 accent + tint
MAN = "Manrope, 'Noto Sans KR', sans-serif"
BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
CHEV = '<svg width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="{c}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"></path></svg>'
CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="{c}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink: 0"><path d="M5 12l5 5 9-10"></path></svg>'
ICONS = {  # 24px stroke icons
    'grid': 'M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z', 'bolt': 'M13 3L5 13h6l-1 8 8-10h-6z',
    'remote': 'M7 3h10v18H7z M12 7h.01 M10 11h4 M10 15h4', 'chart': 'M4 20V10 M10 20V4 M16 20v-8 M22 20H2',
    'shield': 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z M8.5 12l2.5 2.5 4.5-5', 'cloud': 'M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.6 1.5A3.5 3.5 0 0 0 7 18z',
    'tv': 'M3 5h18v12H3z M8 21h8', 'clock': 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 7v5l3 2', 'link': 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1 M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
    'user': 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21c1-4 4-6 8-6s7 2 8 6', 'gear': 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z M12 2v3 M12 19v3 M4.9 4.9l2.1 2.1 M17 17l2.1 2.1 M2 12h3 M19 12h3 M4.9 19.1L7 17 M17 7l2.1-2.1',
    'bell': 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4z M10 21h4', 'lock': 'M6 11h12v10H6z M9 11V7a3 3 0 0 1 6 0v4', 'wave': 'M3 12c3-5 6 5 9 0s6 5 9 0',
    'heart': 'M12 20s-7.5-4.6-7.5-10.4A4.3 4.3 0 0 1 12 6.9a4.3 4.3 0 0 1 7.5 2.7C19.5 15.4 12 20 12 20z', 'doc': 'M7 3h7l5 5v13H7z M14 3v5h5 M10 13h6 M10 17h6',
    'scan': 'M4 8V4h4 M16 4h4v4 M20 16v4h-4 M8 20H4v-4 M7 12h10', 'chat': 'M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.5A9 9 0 0 1 4 11.5a8.5 8.5 0 0 1 17 0z',
    'calendar': 'M4 5h16v16H4z M4 10h16 M9 3v4 M15 3v4', 'wrench': 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z',
    'alert': 'M12 3l10 18H2z M12 10v5 M12 18v.5', 'pin': 'M12 21s-7-6.5-7-11.5a7 7 0 0 1 14 0C19 14.5 12 21 12 21z M12 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
    'sun': 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z M12 1v2 M12 21v2 M4.2 4.2l1.4 1.4 M18.4 18.4l1.4 1.4 M1 12h2 M21 12h2 M4.2 19.8l1.4-1.4 M18.4 5.6l1.4-1.4',
    'home': 'M4 11l8-7 8 7 M6 9.5V20h12V9.5', 'cart': 'M3 4h2l2.5 11h11L21 7H6.2 M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2z M18 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
    'print': 'M7 9V3h10v6 M6 18H4v-7h16v7h-2 M7 14h10v7H7z', 'book': 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z M4 19V5', 'layers': 'M12 3l9 5-9 5-9-5z M3 13l9 5 9-5',
    'monitor': 'M3 4h18v12H3z M8 20h8 M12 16v4', 'air': 'M3 8h11a3 3 0 1 0-3-3 M3 12h16a3 3 0 1 1-3 3 M3 16h7', 'phone': 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z M11 18h2',
}


def icon(name, color=BLUE, size=22, width=2):
    return f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="{color}" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round"><path d="{ICONS[name]}"></path></svg>'


def esc(s):
    return _h.escape(str(s), quote=False)


class B:
    """one layout under construction"""

    def __init__(self, f, bg='#ffffff', dark=False):
        self.f, self.parts, self.nt, self.ni, self.bg, self.dark = f, [], 0, 0, bg, dark
        self.roles = {}
        self.keys, self.labels, self.ikeys, self.samples = {}, {}, {}, {}
        self.box_of = {}  # key -> (width, font px, nowrap) for one-line fit checks in the fill builder
        self.gaps = []    # 번호만 남긴 글 칸(요소 없음) — 장을 고쳐도 남은 칸의 번호가 바뀌지 않게(저장된 제안서 · 자동 구성이 번호로 읽는다)

    def skip(self, n=1):
        """글 칸 번호 n개를 요소 없이 건너뛴다 — 예전 장에 있던 칸(열 이름 · 줄 번호 · 단계 2)의 번호를 비워 둔다"""
        for _ in range(n):
            self.gaps.append(self.nt); self.nt += 1

    def _reg(self, i, key, label, sample):
        self.samples[i] = sample
        if key: self.keys[key] = i
        if label: self.labels[i] = sample

    def raw(self, s):
        self.parts.append(s)

    def box(self, x, y, w, h, style='', inner=''):
        # decoration only: never take clicks from the text and picture slots under or around it (overlays sit on photos)
        self.parts.append(f'<div style="position: absolute; left: {x}px; top: {y}px; width: {w}px; height: {h}px; box-sizing: border-box; {style} pointer-events: none;">{inner}</div>')

    def text(self, role, x, y, w, sample, style='', h=None, fixed=False, tag='div', key=None, label=False):
        """absolute text slot — returns its data-tb index (key = semantic name for the fill builder, label = fixed wording)"""
        size, lead = ROLE[role]
        i = self.nt; self.nt += 1
        self._reg(i, key, label, sample)
        if key: self.box_of[key] = (w, size, 'white-space: nowrap' in style)
        hh = f' height: {h}px;' if (h and fixed) else (f' min-height: {h}px;' if h else '')
        st = f'position: absolute; left: {x}px; top: {y}px; width: {w}px;{hh} font-size: {size}px; line-height: {lead}; white-space: pre-line; overflow-wrap: anywhere; word-break: keep-all; min-width: 0; max-width: 100%; {style}'
        self.parts.append(f'<{tag} style="{st}" data-tb="{i}" data-type-role="{role}">{esc(sample)}</{tag}>')
        self.roles[i] = role
        return i

    def ftext(self, role, sample, style='', key=None, label=False):
        """flow (non-absolute) text slot html — caller places it"""
        size, lead = ROLE[role]
        i = self.nt; self.nt += 1
        self._reg(i, key, label, sample)
        self.roles[i] = role
        return i, f'<div style="font-size: {size}px; line-height: {lead}; white-space: pre-line; overflow-wrap: anywhere; word-break: keep-all; min-width: 0; max-width: 100%; {style}" data-tb="{i}" data-type-role="{role}">{esc(sample)}</div>'

    def img(self, x, y, w, h, kind='photo', hint='', radius=12, bg='transparent', fit='cover', pad=0, pos='50% 50%', extra='', key=None):
        i = self.ni; self.ni += 1
        if key: self.ikeys[key] = i
        self.parts.append(
            f'<div style="position: absolute; left: {x}px; top: {y}px; width: {w}px; height: {h}px; box-sizing: border-box; padding: {pad}px; overflow: hidden; border-radius: {radius}px; background: {bg}; {extra}" data-slot="Photo" data-img="{i}" data-kind="{kind}" data-hint="{esc(hint)}">'
            f'<img src="{BLANK}" alt="{esc(hint)}" style="display: block; width: 100%; height: 100%; object-fit: {fit}; object-position: {pos};"></div>')
        return i

    def person(self, x, y, w, h, hint, phase, of, key=None, corner=0):
        """인물 칸 — 사진 칸과 다른 종류(data-slot="Person" · data-kind="person" · data-body="upper" 상반신). 배경 없는 사람 그림만 놓는다(AI 사진 채우기가 건드리지 않는다).
        phase: 'before'(도입 전 — 흑백 · 연하게) | 'after'(도입 후 — 컬러), of: 이 사람이 보여 주는 문장의 글 칸 번호(연출은 그 문장의 상황으로 고른다 — vp_people).
        그림은 칸 안에 통째로(contain) 아래 가운데에 붙는다. 글 칸과 겹치게 놓지 않는다."""
        i = self.ni; self.ni += 1
        if key: self.ikeys[key] = i
        tone = ' filter: grayscale(1); opacity: .76;' if phase == 'before' else ''
        tone = (f' border-bottom-right-radius: {corner}px;' if corner else '') + tone      # corner = 이 칸이 붙어 있는 카드 모서리의 둥글기(그림이 모서리까지 닿아도 각지지 않게)
        self.parts.append(
            f'<div style="position: absolute; left: {x}px; top: {y}px; width: {w}px; height: {h}px; box-sizing: border-box; overflow: hidden; background: transparent;{tone}" '
            f'data-slot="Person" data-img="{i}" data-kind="person" data-body="upper" data-phase="{phase}" data-of="{of}" data-hint="{esc(hint)}">'
            f'<img src="{BLANK}" alt="{esc(hint)}" style="display: block; width: 100%; height: 100%; object-fit: contain; object-position: center bottom;"></div>')
        return i

    def circle(self, x, y, d, label, bg=BLUE, color='#ffffff', fs=14, font=MAN, border=''):
        """static numbered circle (not a text slot)"""
        self.parts.append(f'<div style="position: absolute; left: {x}px; top: {y}px; width: {d}px; height: {d}px; min-width: {d}px; min-height: {d}px; max-width: {d}px; max-height: {d}px; border-radius: 50%; background: {bg}; color: {color}; display: flex; align-items: center; justify-content: center; font-family: {font}; font-size: {fs}px; font-weight: 800; line-height: 1; {border} pointer-events: none;" data-layout-shape="circle">{esc(label)}</div>')

    def html(self):
        col = '#ffffff' if self.dark else INK
        return (f'<div data-proposal-typography="2" style="width: 1280px; height: 720px; position: relative; overflow: hidden; background: {self.bg}; color: {col}; '
                f"font-family: 'Noto Sans KR', system-ui, sans-serif; word-break: keep-all; overflow-wrap: anywhere\">" + ''.join(self.parts) + '</div>')


# ------------------------------------------------------------------ shared pieces
SCHEMA = {}  # f -> {'keys','labels','ikeys','nT','nI','samples'}


def header(b, eb='03 · 공간별 제안', title='제목', sub='부제', sub_lines=1):
    b.text('label', 64, 44, 1000, eb, f'font-weight: 700; letter-spacing: 0.06em; color: {BLUE}; white-space: nowrap;', h=19, key='eb')
    b.text('title', 64, 64, 1152, title, f'font-weight: 700; letter-spacing: -0.02em; color: {INK}; white-space: nowrap;', h=40, key='title')
    b.text('body', 64, 110, 1152, sub, f'color: {GRAY};' + ('white-space: nowrap;' if sub_lines == 1 else ''), h=25 * sub_lines, key='sub')


def footer(b, dark=False):
    b.text('utility', 64, 680, 72, '고객사 로고', f'height: 20px; border-radius: 4px; background: {SURF if not dark else "rgba(255,255,255,.14)"}; text-align: center; color: {GRAY if not dark else "rgba(255,255,255,.85)"}; white-space: nowrap; overflow: hidden; line-height: 20px; box-sizing: border-box;', h=20, fixed=True, key='cust')
    b.text('utility', 148, 682, 760, '업종 · AI 제안', f'color: {GRAY if not dark else "rgba(255,255,255,.8)"}; white-space: nowrap;', h=16, key='foot')
    b.text('utility', 996, 682, 220, 'CONFIDENTIAL · 1', f'font-family: {MAN}; color: {MUTE if not dark else "rgba(255,255,255,.7)"}; text-align: right; white-space: nowrap; letter-spacing: .04em;', h=16, key='page')


def meta(f, code, name, when, p, p2, g, eb, hl, sub, req, ik=None, ih=None, prods=(), sols=()):
    return {'f': f, 'c': 'ST', 'cv': 'ST_VS', 'code': code, 'name': name, 'when': when, 'g': g, 'p': p, 'p2': p2, 'ind': None, 'sol': None,
            'sample': '표준 제안서', 'eb': eb, 'hl': hl, 'sub': sub, 'foot': '', 'ik': ik or [], 'ih': ih or [], 'ph': 0, 'phs': [], 'pc': 0,
            'req': list(req), 'prods': list(prods), 'sols': list(sols)}


G = '표준 제안서 · 업종 공통 · {} — 6장 목차(Overview · AI 업종 · 공간별 제안 · 솔루션 · 도입사례 · Why Samsung)'
OUT = []  # (meta, html)


def add(b, m):
    m['nT'], m['nI'] = b.nt, b.ni
    m['txt'] = ''
    OUT.append((m, b.html()))
    SCHEMA[b.f] = {'keys': dict(b.keys), 'labels': dict(b.labels), 'ikeys': dict(b.ikeys), 'nT': b.nt, 'nI': b.ni, 'samples': dict(b.samples), 'box': dict(b.box_of), 'gaps': list(b.gaps)}


def lab(b, x, y, w, text, color=BLUE, role='label', extra=''):
    """fixed label slot"""
    return b.text(role, x, y, w, text, f'font-weight: 700; color: {color}; white-space: nowrap; {extra}', h=ROLE[role][0] + 5, label=True)


# ------------------------------------------------------------------ 목차
def toc():
    b = B('L_VS_TOC')
    header(b, 'CONTENTS', '목차', '업종 · AI 제안 · 6개 장')
    xs, ys = [64, 456, 848], [156, 404]
    for k in range(6):
        x, y = xs[k % 3], ys[k // 3]
        # 사진 · 제목 · 설명 · 다루는 것(파란 글) — 설명과 다루는 것 사이 구분선 없음, 간격으로만 나눔
        b.img(x, y, 368, 120, 'space', '장 대표 사진', radius=12, key=f'c{k}img')
        b.text('heading', x, y + 134, 52, f'0{k + 1}', f'font-family: {MAN}; font-weight: 800; color: {BLUE}; white-space: nowrap;', h=26, key=f'c{k}no', label=True)
        b.text('heading', x + 36, y + 134, 252, '장 제목', f'font-weight: 800; color: {INK}; white-space: nowrap;', h=26, key=f'c{k}t')
        b.text('label', x + 288, y + 138, 80, 'p.4', f'color: {MUTE}; text-align: right; white-space: nowrap; font-family: {MAN};', h=19, key=f'c{k}p')
        b.text('dense', x, y + 166, 368, '장 설명 한 줄', f'color: {INK2}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;', h=22, key=f'c{k}s')
        b.text('label', x, y + 202, 368, '다루는 것', f'font-weight: 700; color: {BLUE}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;', h=19, key=f'c{k}tags')
    footer(b)
    add(b, meta('L_VS_TOC', 'VS-TOC', '목차 · 사진 카드 6 (6장 고정)', '표준 제안서 둘째 장 — 여섯 장의 제목 · 쪽 · 다루는 것', 'overview', None, G.format('표지 · 목차'),
                'CONTENTS', '목차', '6개 장', ['customer', 'images']))


# ------------------------------------------------------------------ 간지 (rows 1..6)
def divider(n):
    f = f'L_VS_DIV_R{n}'
    b = B(f, bg='#121417', dark=True)
    b.img(0, 0, 1280, 720, 'space', '장 대표 사진 (풀블리드)', radius=0, key='bg')
    top = min(520, 622 - 36 * n)
    b.box(0, top, 1280, 720 - top, 'background: rgba(18,20,23,.80);')
    b.text('utility', 64, 44, 96, '고객사 로고', 'height: 26px; border-radius: 4px; background: rgba(255,255,255,.88); color: #3d4452; text-align: center; line-height: 26px; white-space: nowrap; box-sizing: border-box;', h=26, fixed=True, key='cust')
    b.text('heading', 64, top + 30, 300, '01 / 06', f'font-family: {MAN}; font-weight: 800; color: {LB}; white-space: nowrap;', h=26, key='chapter')
    b.text('cover', 64, top + 60, 700, '장 제목', 'font-weight: 800; color: #ffffff; letter-spacing: -0.02em; white-space: nowrap;', h=58, key='title')
    b.text('body', 64, top + 128, 700, '장 설명', 'color: rgba(255,255,255,.86);', h=25, key='sub')
    b.text('label', 820, top + 30, 396, '이 장에서 다루는 것', f'font-weight: 700; color: {LB}; white-space: nowrap;', h=19, label=True)
    for r in range(n):
        y = top + 58 + 36 * r
        b.box(820, y + 2, 396, 32, 'border-radius: 8px; background: rgba(255,255,255,.1);')
        b.text('label', 830, y + 8, 28, f'0{r + 1}', f'font-family: {MAN}; font-weight: 800; color: {LB}; white-space: nowrap;', h=19, label=True)
        b.text('dense', 858, y + 6, 290, '항목', 'font-weight: 700; color: #ffffff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;', h=22, key=f'r{r}')
        b.text('dense', 1148, y + 6, 60, '4', f'font-family: {MAN}; font-weight: 700; color: rgba(255,255,255,.82); text-align: right; white-space: nowrap;', h=22, key=f'r{r}p')
    b.text('utility', 996, 696, 220, 'CONFIDENTIAL · 1', f'font-family: {MAN}; color: rgba(255,255,255,.7); text-align: right; white-space: nowrap; letter-spacing: .04em;', h=16, key='page')
    add(b, meta(f, f'VS-DIV-{n}', f'간지 · 풀블리드 사진 + 목록 {n}줄', f'장을 여는 간지 — 장 번호 · 제목 · 다루는 것 {n}줄과 쪽', 'cover', None, G.format('간지'),
                '01 / 06', '장 제목', '', ['images']))


# ------------------------------------------------------------------ 01 Overview — Device · Solution · Service
def dss():
    b = B('L_VS_DSS')
    header(b, '01 · OVERVIEW', '업종에 필요한 AI, Device · Solution · Service로 한 번에', '부제')
    b.box(64, 156, 340, 420, f'border-radius: 16px; background: {SURF};')
    b.text('label', 84, 174, 200, 'DEVICE', f'font-family: {MAN}; font-weight: 800; letter-spacing: .08em; color: {BLUE}; white-space: nowrap;', h=19, label=True)
    for r in range(5):
        y = 204 + 72 * r
        b.box(76, y - 2, 316, 66, 'border-radius: 10px; background: #ffffff;')
        b.img(84, y + 2, 76, 58, 'cut', '대표 제품 컷', radius=8, bg='#ffffff', fit='contain', pad=6, key=f'd{r}img')
        b.text('body', 176, y + 18, 210, '디바이스', f'font-weight: 700; color: {INK}; white-space: nowrap;', h=25, key=f'd{r}')
    b.box(876, 156, 340, 420, f'border-radius: 16px; background: {SURF};')
    b.text('label', 896, 174, 200, 'SOLUTION', f'font-family: {MAN}; font-weight: 800; letter-spacing: .08em; color: {BLUE}; white-space: nowrap;', h=19, label=True)
    for r in range(5):
        y = 204 + 72 * r
        b.box(888, y - 2, 316, 66, 'border-radius: 10px; background: #ffffff;')
        b.box(900, y + 27, 8, 8, f'border-radius: 50%; background: {BLUE};')
        b.text('body', 918, y + 18, 280, '솔루션', f'font-weight: 700; color: {INK}; white-space: nowrap;', h=25, key=f's{r}')
    b.box(490, 216, 300, 300, f'border-radius: 50%; background: {TINT};')
    b.box(536, 262, 208, 208, 'border-radius: 50%; background: #ffffff;')
    b.text('subheading', 546, 336, 188, '삼성\nAI 비즈니스', f'font-weight: 800; color: {INK}; text-align: center;', h=60, label=True)
    for (cx, cy) in [(476, 222), (724, 222), (600, 474)]:
        b.box(cx, cy, 80, 80, f'border-radius: 50%; background: {BLUE};')
    b.text('dense', 476, 250, 80, 'Device', f'font-family: {MAN}; font-weight: 800; color: #ffffff; text-align: center; white-space: nowrap;', h=22, label=True)
    b.text('dense', 724, 250, 80, 'Solution', f'font-family: {MAN}; font-weight: 800; color: #ffffff; text-align: center; white-space: nowrap;', h=22, label=True)
    b.text('dense', 600, 502, 80, 'Service', f'font-family: {MAN}; font-weight: 800; color: #ffffff; text-align: center; white-space: nowrap;', h=22, label=True)
    b.box(404, 365, 70, 2, 'background: #c5cde6;')
    b.box(806, 365, 70, 2, 'background: #c5cde6;')
    b.box(64, 592, 1152, 56, f'border-radius: 14px; background: {BLUE};')
    b.text('label', 84, 610, 80, 'SERVICE', f'font-family: {MAN}; font-weight: 800; letter-spacing: .08em; color: {LB}; white-space: nowrap;', h=19, label=True)
    for k in range(3):
        x = 172 + 348 * k
        b.box(x, 602, 336, 36, 'border-radius: 18px; background: rgba(255,255,255,.14);')
        b.text('dense', x, 609, 336, '서비스', 'font-weight: 700; color: #ffffff; text-align: center; white-space: nowrap;', h=22, key=f'v{k}')
    footer(b)
    add(b, meta('L_VS_DSS', 'VS-DSS', 'Device · Solution · Service 도식 (디바이스 컷 5 · 솔루션 5 · 서비스 3)', '01 Overview — 업종에 맞춘 삼성 AI 비즈니스 구성을 한 장에', 'dss', 'overview', G.format('01 Overview'),
                '01 · OVERVIEW', '업종에 필요한 AI, Device · Solution · Service로 한 번에', '', ['products', 'solutions', 'images']))


# ------------------------------------------------------------------ 02 니즈 · 기술 · 제안 3열
# 가치 제안 (VP) 네 장은 2026-12-14 에 다시 그렸다(사용자 지시 2026-12-10 · 12-14 — 내용 흐름은 그대로, 배치만):
#   첫 장: 위쪽 열 이름 줄을 없애고 줄을 키웠다. 상세 3장: 줄마다 [세부 제안 + 제품 · 솔루션 이미지] 한 칸 | BEFORE(흑백 · 연한 글) → AFTER(컬러),
#   BEFORE · AFTER 에는 그 문장의 상황을 보여 주는 배경 없는 실사 사람(인물 칸 — vp_people). 줄 번호(01 · 02)와 가운데 단계 글은 두지 않는다.
#   글 칸 번호는 예전 장 그대로다 — 없앤 칸은 번호만 남긴다(B.skip): 첫 장 3 · 4 · 5(열 이름), 상세 장 3 · 10(줄 번호) · 8 · 15(단계 2).
FAINT = '#868e9b'  # BEFORE 글 — 연하게


def needs():
    b = B('L_VS_NEEDS')
    header(b, '02 · AI 업종', '고객의 세 가지 니즈에 삼성 AI 기술로 답합니다', '부제')
    b.skip(3)  # 열 이름(고객 니즈 · AI 업종 · 핵심 제안) — 두지 않는다
    H, GAP = 156, 12
    for r in range(3):
        y = 152 + (H + GAP) * r
        acc, tint = ACC[r]
        # 고객 니즈 — 큰 따옴표 · Q 번호 · 목소리
        b.box(64, y, 396, H, f'border-radius: 16px; background: {SURF};')
        b.box(404, y + 12, 44, 48, f'font-family: Georgia, serif; font-size: 64px; line-height: 1; font-weight: 700; color: {tint}; text-align: right;', '&#8221;')
        b.text('dense', 88, y + 34, 60, f'Q{r + 1}', f'font-family: {MAN}; font-weight: 800; color: {acc}; white-space: nowrap;', h=22, label=True)
        b.text('heading', 88, y + 62, 336, '“고객의 목소리”', f'font-weight: 700; color: {INK};', h=78, key=f'q{r}')
        b.box(464, y + H / 2 - 11, 24, 22, 'display: flex; align-items: center; justify-content: center;', CHEV.format(s=22, c=acc))
        # AI 기술 — 흰 칸 그림 · 이름 · 설명
        b.box(492, y, 280, H, f'border-radius: 16px; background: {SURF};')
        # (이름 칸 폭 144 — 예전 장(150)과 같은 글자 수가 들어간다: 화면에서 채울 때의 글자 수 한도는 칸 폭 ÷ 글자 크기)
        b.img(504, y + 12, 104, H - 24, 'cut', 'AI 기술 대표 제품 · 솔루션', radius=12, bg='#ffffff', fit='contain', pad=10, key=f't{r}img')
        b.text('heading', 620, y + H / 2 - 13, 144, 'AI 기술', f'font-family: {MAN}; font-weight: 800; color: {INK};', h=26, key=f't{r}')
        b.text('dense', 620, y + H / 2 + 20, 144, '※ 설명', f'color: {GRAY};', h=44, key=f't{r}n')
        b.box(776, y + H / 2 - 11, 24, 22, 'display: flex; align-items: center; justify-content: center;', CHEV.format(s=22, c=acc))
        # 핵심 제안 — 제안 색 카드 · 세부 제안 두 칩
        b.box(804, y, 412, H, f'border-radius: 16px; background: {tint};')
        b.text('subheading', 828, y + 24, 368, '핵심 제안', f'font-weight: 800; color: {acc}; white-space: nowrap;', h=30, key=f'p{r}')
        for c in range(2):
            x = 828 + 188 * c
            b.box(x, y + 76, 176, 56, 'border-radius: 12px; background: #ffffff;')
            b.box(x + 12, y + 96, 16, 16, 'display: flex;', CHECK.format(c=acc))
            # 칩 안 글은 한 줄이든 두 줄이든 세로 가운데
            b.text('dense', x + 34, y + 76, 132, '세부 제안', f'font-weight: 700; color: {INK}; display: flex; align-items: center;', h=56, fixed=True, key=f'p{r}c{c}')
    footer(b)
    add(b, meta('L_VS_NEEDS', 'VS-NEEDS', '니즈 · 기술 · 제안 3열 (니즈 문장 · 기술 컷 · 제안별 색 카드)', '02 AI 업종 첫 장 — 고객 니즈 셋에 삼성 AI 기술과 핵심 제안을 잇는다', 'value', 'challenge', G.format('02 AI 업종'),
                '02 · AI 업종', '고객의 세 가지 니즈에 삼성 AI 기술로 답합니다', '', ['needs', 'products', 'solutions', 'images']))


# ------------------------------------------------------------------ 02 핵심 제안 상세 (accent 1..3)
# 글 칸: 0 장 표식 · 1 제목 · 2 고객 요구사항(첫 장에서 이 제안이 답하는 니즈의 목소리 — 예전 부제 자리) · 줄마다(3 + 7r) 줄 번호(칸 없음) · 세부 제안 ·
#   대표 제품(이미지 밑 검은 글) · 메시지(이 제품 · 솔루션이 하는 일 한 문장 — 예전 설명 + 단계 2) · 단계 1 = BEFORE · 단계 2(칸 없음) · 단계 3 = AFTER · 바닥글 17–19
# 그림 칸: 0 · 1 제품 · 솔루션 이미지(줄 1 · 2), 2 · 3 줄 1 의 BEFORE · AFTER 사람, 4 · 5 줄 2 의 BEFORE · AFTER 사람(인물 칸)
CORE_PERSON = {'x': (772, 1092), 'w': 124, 'top': 20}  # 인물 칸은 글 칸(640–768 · 960–1088) 밖에서 시작한다 — 넓은 그림(여러 사람 장면)이 글을 가리지 않게


def core(k):
    f = f'L_VS_CORE_{k + 1}'
    acc, tint = ACC[k]
    b = B(f)
    b.text('label', 64, 44, 1000, '02 · AI 업종', f'font-weight: 700; letter-spacing: 0.06em; color: {BLUE}; white-space: nowrap;', h=19, key='eb')
    b.text('title', 64, 64, 1152, '핵심 제안 제목', f'font-weight: 700; letter-spacing: -0.02em; color: {INK}; white-space: nowrap;', h=40, key='title')
    b.text('body', 64, 110, 1152, '“고객 요구사항”', f'font-weight: 600; color: {INK2}; white-space: nowrap; overflow-x: clip; text-overflow: ellipsis;', h=25, key='need')
    H, Y0, GAP = 240, 152, 12
    rows = []
    for r in range(2):
        y = Y0 + (H + GAP) * r
        rows.append(y)
        # 세부 제안 + 제품 · 솔루션 이미지 — 한 칸
        b.box(64, y, 528, H, f'border-radius: 16px; background: {tint};')
        b.skip()  # 줄 번호(01 · 02) — 두지 않는다
        # 제목 · 메시지는 한 줄기(제목이 두 줄이 되면 메시지가 따라 내려간다)
        _, title = b.ftext('subheading', '세부 제안', f'font-weight: 800; color: {INK};', key=f'r{r}t')
        # 제품 · 솔루션 이름 — 이미지 밑, 검은 글만
        b.text('body', 348, y + 186, 228, '대표 제품', f'font-weight: 700; color: {INK}; text-align: center; white-space: nowrap; overflow-x: clip; text-overflow: ellipsis;', h=25, key=f'r{r}tag')
        _, msg = b.ftext('body', '이 제품 · 솔루션이 하는 일 한 문장', f'font-weight: 700; color: {acc};', key=f'r{r}d')
        b.raw(f'<div style="position: absolute; left: 88px; top: {y + 26}px; width: 236px; display: flex; flex-direction: column; gap: 14px;">{title}{msg}</div>')
        # 단계 1 → BEFORE
        b.box(616, y, 280, H, f'border-radius: 16px; background: {SURF};')
        b.box(640, y + 24, 120, 18, f'font-family: {MAN}; font-size: 13px; font-weight: 800; letter-spacing: .12em; color: {FAINT}; line-height: 18px; white-space: nowrap;', 'BEFORE')
        b.text('body', 640, y + 50, 128, '도입 전', f'font-weight: 500; color: {FAINT};', h=100, key=f'r{r}s0')
        b.skip()  # 단계 2 — 왼쪽 메시지로 합쳐 칸을 두지 않는다
        # 제품 · 솔루션 이미지
        b.box(348, y + 16, 228, 160, 'border-radius: 14px; background: #ffffff;')
        b.img(348, y + 16, 228, 160, 'cut', '제품 · 솔루션', radius=14, bg='#ffffff', fit='contain', pad=14, key=f'r{r}img')
        b.box(348 + 228 - 46, y + 28, 34, 22, f'border-radius: 11px; background: {acc}; color: #ffffff; font-family: {MAN}; font-size: 12px; font-weight: 800; display: flex; align-items: center; justify-content: center;', 'AI')
        # 단계 3 → AFTER
        b.box(936, y, 280, H, f'border-radius: 16px; background: {tint};')
        b.box(960, y + 24, 120, 18, f'font-family: {MAN}; font-size: 13px; font-weight: 800; letter-spacing: .12em; color: {acc}; line-height: 18px; white-space: nowrap;', 'AFTER')
        b.text('heading', 960, y + 50, 128, '도입 후', f'font-weight: 800; color: {INK};', h=104, key=f'r{r}s2')
        # BEFORE → AFTER 화살표
        b.box(902, y + H / 2 - 14, 28, 28, f'border-radius: 50%; background: {acc}; display: flex; align-items: center; justify-content: center;', CHEV.format(s=16, c='#ffffff'))
    footer(b)
    # 사람 — 그림 칸 번호를 지키려 제품 · 솔루션 이미지(0 · 1) 뒤에 붙인다: 2 · 3 줄 1 의 전 · 후, 4 · 5 줄 2 의 전 · 후
    P = CORE_PERSON
    for r, y in enumerate(rows):
        b.person(P['x'][0], y + P['top'], P['w'], H - P['top'], '도입 전 — 그 문장의 상황을 보여 주는 사람', 'before', b.keys[f'r{r}s0'], key=f'r{r}pb', corner=16)
        b.person(P['x'][1], y + P['top'], P['w'], H - P['top'], '도입 후 — 그 문장의 상황을 보여 주는 사람', 'after', b.keys[f'r{r}s2'], key=f'r{r}pa', corner=16)
    add(b, meta(f, f'VS-CORE-{k + 1}', f'핵심 제안 상세 {k + 1} · 2행 × BEFORE → AFTER (세부 제안 + 제품 · 솔루션 이미지 | 도입 전 · 후 사람)', '02 AI 업종 — 핵심 제안 하나를 세부 제안 둘로, 각각 도입 전(BEFORE) → 도입 후(AFTER)', 'scenario', 'value', G.format('02 AI 업종'),
                '02 · AI 업종', '핵심 제안 상세', '', ['scenario', 'products', 'images']))


# ------------------------------------------------------------------ 03 공간별 제품 시트
SPACE_BOX = {'photo': (64, 136, 544, 512), 'right': (640, 576), 'card_y': 312, 'bottom': 648}


def space_sheet():
    """왼쪽 공간 사진 | 오른쪽 위에서 아래로 — 대표 제품 이름 → key message → 제품 특징 영역(왼쪽 제품 컷 + 오른쪽 특징 2).
    칸 번호는 예전 장 그대로(저장된 제안서 · 목차 템플릿 제품 제안서가 번호로 읽는다): 글 2 = key message(예전 머리 부제와 같은 문장),
    3 = '대표 제품', 4 = 제품 이름, 5~8 = 특징 2개(제목 · 설명), 사진 0 = 제품 컷. 공간 사진은 새 사진 칸 1.
    샘플 글은 칸 설명이자 AI가 쓸 글 길이의 기준(에이전트는 샘플 길이로 글자 수를 잡는다) — 실제 내용 길이에 맞춰 둔다."""
    b = B('L_VS_SPACE')
    px, py, pw, ph = SPACE_BOX['photo']
    rx, rw = SPACE_BOX['right']
    cy, bot = SPACE_BOX['card_y'], SPACE_BOX['bottom']
    b.text('label', 64, 44, 1000, '03 · 공간별 제안 · 01', f'font-weight: 700; letter-spacing: 0.06em; color: {BLUE}; white-space: nowrap;', h=19, key='eb')
    b.text('title', 64, 64, 1152, '공간 이름', f'font-weight: 700; letter-spacing: -0.02em; color: {INK}; white-space: nowrap;', h=40, key='title')
    # key message — 이 공간에서 대표 제품이 하는 일 한두 문장(최대 세 줄). 글 높이만큼 늘어나는 연한 파랑 카드(선 없음)
    b.text('heading', rx, 200, rw, '이 공간에서 대표 제품이 하는 일 — 누가 무엇을 하고 무엇이 나아지는지 한두 문장으로', f'font-weight: 700; color: {INK}; background: {TINT}; border-radius: 12px; padding: 14px 18px; box-sizing: border-box;', h=80, key='msg')
    b.text('label', rx, py, 300, '대표 제품', f'font-weight: 700; letter-spacing: .04em; color: {BLUE}; white-space: nowrap;', h=19, label=True)
    b.text('subheading', rx, py + 22, rw, '제품 이름', f'font-weight: 800; color: {INK}; white-space: nowrap;', h=30, key='prod')
    # 제품 특징 영역 — 왼쪽 제품 컷, 오른쪽 특징 2(번호 · 제목 한 줄 · 설명 세 줄까지)
    b.box(rx, cy, rw, bot - cy, f'background: {SURF}; border-radius: 16px;')
    iw = 208
    b.img(rx + 20, cy + 20, iw, bot - cy - 40, 'cut', '대표 제품 컷', radius=12, bg='#ffffff', fit='contain', pad=18, key='img')
    fx = rx + 20 + iw + 24
    fw = rx + rw - 20 - fx
    for r in range(2):
        y = cy + 36 + 152 * r
        b.circle(fx, y, 28, str(r + 1), fs=14)
        b.text('heading', fx + 38, y + 1, fw - 38, '제품 특징 한 줄 제목', f'font-weight: 800; color: {INK}; white-space: nowrap;', h=26, key=f'f{r}t')
        b.text('dense', fx, y + 38, fw, '이 특징이 공간 운영과 이용자에게 주는 효과를 한두 줄로 설명', f'color: {INK2};', h=67, key=f'f{r}d')
    b.img(px, py, pw, ph, 'space', '공간 사진', radius=16, bg=SURF, key='space')
    footer(b)
    add(b, meta('L_VS_SPACE', 'VS-SPACE', '공간별 대표 제품 · 왼쪽 공간 사진 + 오른쪽 제품 이름 · key message · 제품 컷과 특징 2',
                '03 공간별 제안 — 공간마다 한 장: 공간 사진 옆에 그 공간의 대표 제품 이름, 한두 문장 key message, 제품 컷과 두 가지 특징',
                'products', 'scenario', G.format('03 공간별 제안'), '03 · 공간별 제안', '공간 이름', '', ['spaces', 'products', 'images'],
                ik=['cut', 'space'], ih=['대표 제품 컷', '공간 사진']))


# ------------------------------------------------------------------ 03 공간별 제품 — 한 공간에 제품이 여럿일 때
# 사용자 지시(2026-11-17): 공간별 제품 장 수 = 공간 수, 장 안의 제품 수 = 조감도에서 그 공간에 놓인 제품 수.
# 제품이 하나인 공간은 L_VS_SPACE, 둘 이상인 공간은 이 장(L_VS_SPACE_P<k>) 한 장에 그 공간의 제품 k개를 모두 놓는다.
# 칸: 글 0 장 표식 · 1 공간 이름 · 2 key message(이 공간에서 제품들이 함께 하는 일), 제품마다 [이름 · 특징 nf개(제목 · 설명)], 꼬리말 3
#     사진: 제품마다 제품 컷(0 … k-1), 마지막 칸 k = 공간 사진(왼쪽). 0~2 칸은 L_VS_SPACE 와 같은 뜻이다.
SPACE_P = {2: (2, 1, 2), 3: (3, 1, 2), 4: (2, 2, 2), 5: (3, 2, 1), 6: (3, 2, 1), 7: (4, 2, 1), 8: (4, 2, 1)}  # k: (열, 줄, 제품마다 특징 수)
SPACE_P_MAX = max(SPACE_P)


def space_products(k):
    f = f'L_VS_SPACE_P{k}'
    cols, rows, nf = SPACE_P[k]
    b = B(f)
    px, py, pw, ph = 64, 136, 400, 512
    rx, rw = 488, 728
    b.text('label', 64, 44, 1000, '03 · 공간별 제안 · 01', f'font-weight: 700; letter-spacing: 0.06em; color: {BLUE}; white-space: nowrap;', h=19, key='eb')
    b.text('title', 64, 64, 1152, '공간 이름', f'font-weight: 700; letter-spacing: -0.02em; color: {INK}; white-space: nowrap;', h=40, key='title')
    b.text('heading', rx, py, rw, '이 공간에서 제품들이 함께 하는 일 — 누가 무엇을 하고 무엇이 나아지는지 한두 문장으로', f'font-weight: 700; color: {INK}; background: {TINT}; border-radius: 12px; padding: 14px 18px; box-sizing: border-box;', h=80, key='msg')
    gap, top, bot = 16, 232, 648
    cw = (rw - gap * (cols - 1)) // cols
    chh = (bot - top - gap * (rows - 1)) // rows
    for j in range(k):
        r, c = divmod(j, cols)
        in_row = min(cols, k - r * cols)
        x = rx + c * (cw + gap) + (cols - in_row) * (cw + gap) // 2  # 덜 찬 마지막 줄은 가운데로
        y = top + r * (chh + gap)
        b.box(x, y, cw, chh, f'border-radius: 16px; background: {SURF};')
        one = 'white-space: nowrap; overflow: hidden; text-overflow: ellipsis;'
        if rows == 1:   # 한 줄(제품 2 · 3): 위에 제품 컷, 아래에 이름 · 특징 2
            b.img(x + 16, y + 16, cw - 32, 150, 'cut', '제품 컷', radius=12, bg='#ffffff', fit='contain', pad=14, key=f'p{j}img')
            nrole, nh = ('heading', 26) if k == 2 else ('dense', 22)
            b.text(nrole, x + 16, y + 180, cw - 32, '제품 이름', f'font-weight: 800; color: {INK}; {one}', h=nh, key=f'p{j}n')
            fy = y + 180 + nh + 12
            for q in range(nf):
                b.text('dense', x + 16, fy, cw - 32, '제품 특징 한 줄 제목', f'font-weight: 800; color: {BLUE}; {one}', h=22, key=f'p{j}f{q}t')
                b.text('label', x + 16, fy + 24, cw - 32, '이 특징이 이 공간에 주는 효과를 한두 줄로 설명', f'color: {INK2};', h=57, key=f'p{j}f{q}d')
                fy += 24 + 57 + 12
        elif cols == 2:  # 2 × 2(제품 4): 왼쪽 제품 컷, 오른쪽 이름 · 특징 2
            b.img(x + 12, y + 12, 128, chh - 24, 'cut', '제품 컷', radius=12, bg='#ffffff', fit='contain', pad=10, key=f'p{j}img')
            tx, tw = x + 156, cw - 172
            b.text('dense', tx, y + 14, tw, '제품 이름', f'font-weight: 800; color: {INK}; {one}', h=22, key=f'p{j}n')
            fy = y + 46
            for q in range(nf):
                b.text('label', tx, fy, tw, '제품 특징 한 줄 제목', f'font-weight: 800; color: {BLUE}; {one}', h=19, key=f'p{j}f{q}t')
                b.text('label', tx, fy + 21, tw, '이 특징이 주는 효과를 한두 줄로', f'color: {INK2};', h=38, key=f'p{j}f{q}d')
                fy += 21 + 38 + 8
        else:           # 두 줄(제품 5 ~ 8): 위에 제품 컷, 아래에 이름 · 특징 하나
            b.img(x + 12, y + 12, cw - 24, 84, 'cut', '제품 컷', radius=10, bg='#ffffff', fit='contain', pad=8, key=f'p{j}img')
            b.text('dense', x + 12, y + 106, cw - 24, '제품 이름', f'font-weight: 800; color: {INK}; {one}', h=22, key=f'p{j}n')
            b.text('label', x + 12, y + 132, cw - 24, '제품 특징 한 줄 제목', f'font-weight: 800; color: {BLUE}; {one}', h=19, key=f'p{j}f0t')
            b.text('label', x + 12, y + 153, cw - 24, '이 특징이 주는 효과를 한두 줄로', f'color: {INK2};', h=38, key=f'p{j}f0d')
    b.img(px, py, pw, ph, 'space', '공간 사진', radius=16, bg=SURF, key='space')
    footer(b)
    what = '특징 2' if nf == 2 else '특징 하나'
    add(b, meta(f, f'VS-SPACE-P{k}', f'공간별 제품 · 한 공간 제품 {k}개 — 왼쪽 공간 사진 + key message + 제품마다 컷 · 이름 · {what}',
                f'03 공간별 제안 — 한 공간에 제품이 {k}개일 때 그 공간 한 장: 공간 사진 옆에 그 공간의 제품 {k}개를 모두(조감도에서 그 공간에 놓인 제품과 같은 수)',
                'products', 'scenario', G.format('03 공간별 제안'), '03 · 공간별 제안', '공간 이름', '', ['spaces', 'products', 'images'],
                ik=['cut'] * k + ['space'], ih=['제품 컷'] * k + ['공간 사진']))


# ------------------------------------------------------------------ 03 조감도 (space / building)
def bird(n, building=False):
    f = f'L_VS_BIRD_{"B" if building else "S"}{n}'
    b = B(f)
    header(b, '03 · 공간별 제안', '업종의 N개 공간', '부제')
    b.img(64, 152, 816, 496, 'plan', '표준 건물 조감도' if building else '공간 조감도', radius=16, bg='#f3f5f3', fit='contain', key='img')
    b.box(904, 152, 312, 496, f'border-radius: 16px; background: {SURF};')
    b.text('label', 924, 170, 272, '공간 · 대표 제품', f'font-weight: 700; color: {GRAY}; white-space: nowrap;', h=19, label=True)
    avail = 496 - 52
    rh = min(84, avail // n)
    for r in range(n):
        y = 200 + rh * r
        b.circle(924, y + 2, 24, str(r + 1), fs=12)
        if rh >= 60:
            b.text('dense', 958, y, 238, '공간', f'font-weight: 800; color: {INK}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;', h=22, key=f's{r}')
            b.text('label', 958, y + 24, 238, '제품', f'color: {GRAY}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;', h=19, key=f's{r}p')
        else:
            b.text('dense', 958, y + 1, 238, '공간', f'font-weight: 800; color: {INK}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;', h=22, key=f's{r}')
            b.text('label', 958, y + 22, 238, '제품', f'color: {GRAY}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;', h=19, key=f's{r}p')
    if n <= 4:  # room under a short legend: how the next pages follow the numbers
        ny = 200 + rh * n + 12
        b.text('label', 924, ny + 14, 272, '번호 순서대로 다음 장부터 소개합니다', f'color: {GRAY};', h=648 - 16 - ny - 14, key='note')
    footer(b)
    add(b, meta(f, f'VS-BIRD-{"B" if building else "S"}{n}', ('표준 건물 조감도 · 층별 ' if building else '공간 조감도 · ') + f'{n}개 공간 범례', '03 공간별 제안 첫 장 — ' + ('층마다 공간을 나눈 표준 건물 조감도와 공간 범례' if building else '한 층에 모든 공간을 놓은 공간 조감도와 범례'), 'birdseye', 'dss', G.format('03 공간별 제안'),
                '03 · 공간별 제안', '공간 조감도', '', ['spaces', 'products', 'images']))


# ------------------------------------------------------------------ 03 Map (N spaces)
def grid_of(n):
    if n <= 4: return [n]
    return [(n + 1) // 2, n // 2]


def map_sheet(n):
    f = f'L_VS_MAP_{n}'
    b = B(f)
    header(b, '03 · 공간별 제안', 'AI 업종 Map', '부제')
    rows = grid_of(n)
    gap = 12
    top, bottom = 152, 648
    rh = (bottom - top - gap * (len(rows) - 1)) // len(rows)
    k = 0
    for ri, cnt in enumerate(rows):
        cw = (1152 - gap * (cnt - 1)) / cnt
        y = top + ri * (rh + gap)
        for c in range(cnt):
            x = round(64 + c * (cw + gap))
            w = round(cw)
            b.box(x, y, w, rh, f'border-radius: 14px; background: {SURF};')
            b.circle(x + 14, y + 14, 24, str(k + 1), fs=12)
            b.text('dense', x + 46, y + 14, w - 58, '공간', f'font-weight: 800; color: {INK};', h=22, key=f's{k}')
            # one row (4 spaces or fewer): a taller picture and what the space does, so the card is not left half empty
            single = len(rows) == 1
            ih = min(240, rh - 200) if single else max(70, min(150, rh - 150))
            b.img(x + 14, y + 66, w - 28, ih, 'cut', '대표 제품 컷', radius=10, bg='#ffffff', fit='contain', pad=8, key=f's{k}img')
            b.text('label', x + 14, y + 66 + ih + 10, w - 28, '제품 목록', f'color: {INK2};', h=40, key=f's{k}p')
            if single:
                b.text('dense', x + 14, y + 66 + ih + 68, w - 28, '이 공간에서 하는 일', f'color: {INK};', h=88, key=f's{k}d')
            k += 1
    footer(b)
    add(b, meta(f, f'VS-MAP-{n}', f'업종 Map · 공간 {n}개 × 제품', '03 공간별 제안 마무리 — 공간마다 놓이는 삼성 제품을 한 장에', 'bom', 'dss', G.format('03 공간별 제안'),
                '03 · 공간별 제안', 'AI 업종 Map', '', ['spaces', 'products', 'images']))


# ------------------------------------------------------------------ 05 도입사례
def case_sheet():
    b = B('L_VS_CASE')
    header(b, '05 · 도입사례', '고객사 이름', '업종 · 지역 — 도입 제품 · 솔루션')
    b.img(64, 152, 600, 300, 'case', '사례 대표 사진', radius=16, key='img0')
    for k in range(3):
        x = 64 + 204 * k
        b.img(x, 464, 192, 184, 'case', f'적용 사진 {k + 1}', radius=12, key=f'img{k + 1}')
        b.circle(x + 10, 474, 24, str(k + 1), fs=12)
    b.text('label', 680, 152, 300, '도입 포인트', f'font-weight: 700; color: {BLUE}; white-space: nowrap;', h=19, label=True)
    for k in range(3):
        y = 184 + 140 * k
        b.box(680, y - 12, 536, 132, f'border-radius: 12px; background: {SURF};')
        b.circle(696, y + 2, 24, str(k + 1), fs=12)
        b.text('heading', 730, y, 470, '도입 포인트', f'font-weight: 800; color: {INK};', h=52, key=f'p{k}t')
        b.text('dense', 730, y + 58, 470, '설명', f'color: {INK2};', h=66, key=f'p{k}d')
    b.box(680, 616, 536, 32, f'border-radius: 8px; background: {TINT};')
    b.text('label', 696, 622, 504, '원문 · samsung.com 도입사례', f'color: {BLUE}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;', h=19, key='src')
    footer(b)
    add(b, meta('L_VS_CASE', 'VS-CASE', '도입사례 · 대표 사진 + 적용 사진 3 + 도입 포인트 3', '05 도입사례 — 같은 업종 고객의 공식 도입사례 한 건', 'case', None, G.format('05 도입사례'),
                '05 · 도입사례', '고객사 이름', '', ['cases', 'images']))


def write_module(path):
    metas = [m for m, _ in OUT]
    htmls = {m['f']: h for m, h in OUT}
    head = ('// 표준 제안서 · 업종 공통 레이아웃 (L_VS_*) — vertical_space_product.json 44개 업종의 표준 제안서가 함께 쓰는 장표.\n'
            '// 목차 6장 고정(01 Overview · 02 AI 업종 · 03 공간별 제안 · 04 솔루션 · 05 도입사례 · 06 Why Samsung), 업종마다 내용 · 공간 수 · 솔루션만 다름.\n'
            '// 호텔 AI 스테이(L_AIS_*)를 기준으로 개선: 니즈 열 사진 제거 · 제안별 색 카드 · 선(테두리 · 왼쪽 강조선 · 밑줄 · 구분선) 없이 채운 카드 · 하단 각주 없음 · 상세 장은 가운데 제품/솔루션 이미지만 · 공간별 장 = 왼쪽 공간 사진 + 오른쪽 제품 이름 · key message · 제품 컷과 특징 2.\n'
            '// 04 솔루션은 솔루션마다 다른 레이아웃(L_VS_SOL_*, 23종 — 업종이 달라도 같은 솔루션은 같은 레이아웃), 06 Why Samsung(L_VS_WHY_*)은 모든 업종 같은 내용.\n'
            '// 글자 크기는 PROPOSAL_TYPE 역할(data-type-role)을 미리 넣어 둠(data-proposal-typography="2"). 생성: app/scripts/vertical_standard/gen_layouts.py\n')
    with open(path, 'w', encoding='utf-8') as fh:
        fh.write(head)
        fh.write('export const VSTD_META = ' + json.dumps(metas, ensure_ascii=False, indent=0) + ';\n')
        fh.write('export const VSTD_HTML = ' + json.dumps(htmls, ensure_ascii=False) + ';\n')
