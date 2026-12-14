# L_TOC_* — 목차 템플릿 sheets. One function per sheet design; variants only where a count changes the drawing.
# 표준 제안서와 이름이 같은 목차(Overview · AI 업종 · 공간별 제안 · 솔루션 · 도입사례 · Why Samsung)와 간지는 표준 제안서 장(L_VS_*)을 쓰므로 여기 없음.
import sys, math, json
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from base import *
from typed import TT  # 글자 역할을 구운 장(목차 사진 카드)

FOOT = '외식 프랜차이즈 · AI 퀵서비스 공간 가치 제안서'
P = {  # sample pictures for the library preview (외식 프랜차이즈)
  'store': 'img/media/g0.json#690', 'counter': 'img/media/g0.json#635', 'hall': 'img/media/g0.json#703', 'kitchen': 'img/media/g0.json#593',
  'office': 'img/media/g1.json#143', 'edu': 'img/media/g0.json#431',
}
CUT = {'sig': 'img/bs/p-qm55c.png', 'kiosk': 'img/bs/p-km24c.png', 'ac': 'img/prod/g01.json#135', 'tab': 'img/prod/g07.json#168', 'fridge': 'img/prod/g06.json#42', 'out': 'img/bs/p-oh55a-s.png'}
ICO = lambda fid, on=True: f'/assets/toc/icons/{fid}.{"on" if on else "off"}.png'
META = []; HTML = {}; SLOTS = {}

def reg(s, name, when, p, p2=None, req=None, g=None, extra=None):
    m = {'f': s.fid, 'c': 'TC', 'code': s.fid[2:].replace('_', '-'), 'name': name, 'when': when, 'g': g or ('목차 템플릿 · ' + name.split(' · ')[0]),
         'p': p, 'p2': p2, 'ind': None, 'sol': None, 'sample': '외식 프랜차이즈', 'eb': s.texts[0] if s.texts else '', 'hl': s.texts[1] if len(s.texts) > 1 else '',
         'sub': '', 'foot': FOOT, 'nT': s.ntb, 'nI': s.nimg, 'ik': sorted(set(s.kinds)), 'ih': s.hints[:12], 'ph': sum(t.count('[') for t in s.texts),
         'phs': sorted(set(x for t in s.texts for x in re.findall(r'\[[^\]]{1,8}\]', t)))[:6], 'pc': s.kinds.count('cut'), 'req': req or [], 'prods': [], 'sols': [],
         'txt': ' '.join(t for t in s.texts if t)[:1600], 'pf': round(min(1.0, s.area / (1280 * 720)), 2), 'toc': True}
    if extra: m.update(extra)
    META.append(m); HTML[s.fid] = s.html(); SLOTS[s.fid] = {'t': s.names, 'img': s.imgnames}
    return s

def pill(s, x, y, n, label, name, dark=True):
    nst = (f'width: 26px; height: 26px; flex-shrink: 0; font-family: {NUMF}; border-radius: 9999px; background: {BLUE}; color: #ffffff; font-size: 13px; font-weight: 800; display: flex; align-items: center; justify-content: center')
    s.raw(f'<div style="position: absolute; left: {f(x)}px; top: {f(y)}px"><div style="display: flex; align-items: center; gap: 9px; height: 36px; padding: 0 14px 0 5px; border-radius: 999px; background: {CAP if dark else "#ffffff"}">'
          + s.tb(nst, str(n), name=name + 'n') + s.tb(f'font-size: 15px; font-weight: 800; color: {"#ffffff" if dark else INK}; white-space: nowrap', label, 'span', name=name) + '</div></div>')

def numunit(s, x, y, w, val, unit, size=64, usize=22, color=BLUE, ucolor=GRAY, vname=None, uname=None, clip=True):
    """big number + unit on one baseline (two text slots inside one flex row).
    clip=False: 줄 상자를 자르지 않는다 — 줄 높이 1.0 인 큰 숫자는 글자 상자가 줄보다 커서, 자르는 상자 안에서는 글자 위아래가 잘린 것으로 잡힌다
    (샘플 시나리오가 쓰는 장: app/tests/vertical-proposals.mjs 의 부모 잘림 검사)."""
    s.raw(f'<div style="position: absolute; left: {f(x)}px; top: {f(y)}px; width: {f(w)}px; display: flex; align-items: baseline; gap: 8px; white-space: nowrap{"; overflow: hidden" if clip else ""}">'
          + s.tb(f'font-family: {NUMF}; font-size: {size}px; font-weight: 800; line-height: 1.0; letter-spacing: -0.03em; color: {color}', val, 'span', name=vname)
          + s.tb(f'font-size: {usize}px; font-weight: 800; line-height: 1.0; color: {ucolor}', unit, 'span', name=uname) + '</div>')

def round_arrow(s, x, y, d=36):
    s.raw(f'<div style="position: absolute; left: {f(x)}px; top: {f(y)}px; width: {d}px; height: {d}px; border-radius: 50%; background: #ffffff; box-shadow: 0 4px 12px rgba(18,20,23,0.16); display: flex; align-items: center; justify-content: center">' + svg_icon('arrow', 18, BLUE, 2.4) + '</div>')

# ------------------------------------------------------------------ 목차 (contents)
def index(n):
    s = TT(f'L_TOC_INDEX{n}'); s.head2('CONTENTS', '목차')  # 샘플 시나리오(구독 도입)도 쓰는 장 — 글자 역할을 구움(typed.py)
    names = ['Overview', '퀵서비스 핵심 기술', '공간별 가치 제안', '도입사례', 'Why Samsung', '실행 계획', '구성 · 수량', '기대 효과', 'Spec', '서비스'][:n]
    pics = [P['store'], P['counter'], P['hall'], P['kitchen'], P['office'], P['edu'], P['store'], P['hall'], P['counter'], P['kitchen']]
    rows = [n] if n <= 4 else [math.ceil(n / 2), n - math.ceil(n / 2)]
    k = 0; Y0 = 132; H = 516; G = 20
    rh = (H - G * (len(rows) - 1)) / len(rows)
    for ri, c in enumerate(rows):
        cw = (1152 - G * (c - 1)) / c; y = Y0 + ri * (rh + G)
        ph = rh - 92
        for ci in range(c):
            x = 64 + ci * (cw + G)
            s.pic(x, y, cw, ph, pics[k], f'{k+1}번째 목차 대표 사진', r=14, name=f'img{k}')
            s.t(x, y + ph + 16, 60, f'{k+1:02d}', 28, 800, BLUE, 1.0, name=f'no{k}', extra=f'font-family: {NUMF}')
            s.t(x + 58, y + ph + 18, cw - 58, names[k], 21, 800, INK, 1.25, name=f'nm{k}', clamp=2)
            k += 1
    s.foot2(FOOT, 2)
    return reg(s, f'목차 · {n}개 목차 사진 카드', f'제안서 첫머리에 목차 {n}개를 사진과 함께 보여 줄 때', 'cover', req=['images'])

# ------------------------------------------------------------------ 핵심 기술 (솔루션 only)
TECH_SAMPLE = [('VXT CMS', '전국 매장 화면을 클라우드로 한 번에', [('s_vxt.create.menu', '메뉴 제작', '템플릿으로 메뉴판을 바로 만듭니다'), ('s_vxt.ops.deploy', '원격 배포', '본사에서 전 매장에 동시에 내보냅니다'), ('s_vxt.rm.alert', '장애 경보', '꺼진 화면을 먼저 찾아 알려 줍니다')]),
               ('SmartThings Pro', '공조 · 가전 · 화면을 한 앱으로', [('s_stp.aisave.comfort', 'AI 절약', '쾌적함은 지키고 낭비 운전은 줄입니다'), ('s_stp.auto.rule', '운영 자동화', '시간 · 센서 조건으로 기기가 움직입니다'), ('s_stp.mgmt.multisite', '통합 관리', '여러 매장을 한 계정에서 봅니다')]),
               ('MagicINFO', '데이터와 연결된 사이니지', [('s_magic.data.realtime', '실시간 데이터', '가격 · 재고가 화면에 바로 반영됩니다'), ('s_magic.insight.pop', '재생 분석', '언제 무엇이 송출됐는지 증빙합니다'), ('s_magic.security.iso', '보안 인증', '국제 보안 인증을 받은 서버입니다')]),
               ('Knox', '매장 태블릿을 업무용으로', [('s_knox.deploy.configure', '일괄 설정', '받는 날부터 매장 화면으로 켜집니다'), ('s_knox.manage.kiosk', '전용 모드', '주문 앱 외 사용을 막습니다'), ('s_knox.ops.remote', '원격 지원', '현장 방문 없이 문제를 고칩니다')])]
def tech(n):
    s = T(f'L_TOC_TECH{n}'); s.head2('02 · 퀵서비스 핵심 기술', 'AI 퀵서비스를 움직이는 핵심 기술 네 가지' if n > 1 else 'AI 퀵서비스를 움직이는 핵심 기술, SmartThings Pro')
    data = TECH_SAMPLE[:n] if n > 1 else [TECH_SAMPLE[1]]
    if n == 1:
        nm, intro, kws = data[0]
        s.box(64, 128, 420, 520, bg=BLUE, r=18)
        s.ico(96, 160, 'layers', size=72, r=20, bg='rgba(255,255,255,0.14)', color='#ffffff')
        s.t(96, 268, 356, nm, 34, 800, '#ffffff', 1.25, name='nm0', clamp=2)
        s.t(96, 368, 356, intro, 21, 600, 'rgba(255,255,255,0.9)', 1.5, name='in0', clamp=3)
        for k, (fid, kw, line) in enumerate(kws):
            y = 128 + k * 176
            s.box(508, y, 708, 160, bg=SURF, r=18)
            s.pic(536, y + 36, 88, 88, ICO(fid), '키워드 아이콘', kind='icon', r=22, name=f'ki0_{k}')
            s.t(652, y + 38, 540, kw, 28, 800, INK, 1.25, name=f'kw0_{k}', nowrap=True)
            s.t(652, y + 86, 540, line, 19, 500, INK2, 1.45, name=f'kl0_{k}', clamp=2)
    else:
        G = 20; W = (1152 - G * (n - 1)) / n
        for i, (nm, intro, kws) in enumerate(data):
            x = 64 + i * (W + G)
            s.box(x, 128, W, 136, bg=BLUE, r=18)
            s.box(x, 246, W, 18, bg=BLUE)
            s.t(x + 26, 150, W - 52, nm, 24 if n <= 2 else (22 if n == 3 else 20), 800, '#ffffff', 1.25, name=f'nm{i}', nowrap=True)
            s.t(x + 26, 190, W - 52, intro, 16, 500, 'rgba(255,255,255,0.88)', 1.45, name=f'in{i}', clamp=2)
            s.box(x, 264, W, 384, bg='#ffffff', r=0, border=f'1px solid {LINE}', extra='border-top: none; border-radius: 0 0 18px 18px')
            big = n == 2
            for k, (fid, kw, line) in enumerate(kws):
                y = 284 + k * 120
                d = 64 if big else 56
                s.pic(x + 22, y + 4, d, d, ICO(fid), '키워드 아이콘', kind='icon', r=16, name=f'ki{i}_{k}')
                s.t(x + 22 + d + 16, y + 4, W - d - 60, kw, 22 if big else 19, 800, INK, 1.3, name=f'kw{i}_{k}', nowrap=True)
                s.t(x + 22 + d + 16, y + (38 if big else 34), W - d - 60, line, 17 if big else 15.5, 500, GRAY, 1.45, name=f'kl{i}_{k}', clamp=2)
    s.foot2(FOOT, 5)
    return reg(s, f'핵심 기술 · 솔루션 {n}개 × 키워드 3', '업종의 핵심 솔루션과 솔루션마다 키워드 세 가지를 한 장으로 소개할 때', 'solution', 'value', ['solutions'])

# ------------------------------------------------------------------ 공간별 가치 제안 (여정 + 솔루션 기능 on/off)
JSOL = [('VXT CMS', '메뉴보드 템플릿 · 스케줄 관리 · 원격 배포', ['s_vxt.create.menu', 's_vxt.ops.schedule', 's_vxt.ops.deploy', 's_vxt.rm.control', 's_vxt.rm.alert', 's_vxt.apps.pos', 's_vxt.rm.multi', 's_vxt.create.template'], [1, 1, 1, 0, 0, 1, 0, 0]),
        ('SmartThings Pro', 'AI 쾌적 제어 · 조건별 자동화', ['s_stp.auto.rule', 's_stp.aisave.comfort', 's_stp.auto.air', 's_stp.aisave.waste', 's_stp.display.remote', 's_stp.energy.report', 's_stp.mgmt.multisite', 's_stp.vertical.store'], [1, 1, 1, 0, 0, 0, 0, 0])]
def journey(m, ns):
    s = T(f'L_TOC_JOURNEY{m}{"" if ns == 2 else "S"}'); s.head2('03 · 공간별 가치 제안', '들어서는 순간부터 앉기까지, 손님의 첫 10분')
    sp = [('매장 입구·쇼윈도', '오픈과 동시에 외부 사이니지가 켜지고, 시간대 프로모션이 지나가는 손님을 매장으로 부릅니다.', P['store']),
          ('주문 카운터', '메뉴보드는 시간대별로 바뀌고 품절 메뉴는 화면에서 자동으로 내려갑니다.', P['counter']),
          ('객석', '피크 시간에는 AI 쾌적 제어로 냉방을 맞추고, 미세먼지가 오르면 공기청정기가 먼저 켜집니다.', P['hall'])][:m]
    if m == 1:
        s.pic(64, 128, 700, 324, sp[0][2], '공간 사진', r=16, name='ph0')
        s.box(784, 128, 432, 324, bg=TINT, r=16)
        s.num2(812, 156, 1, 40, 18)
        s.t(866, 158, 330, sp[0][0], 26, 800, INK, 1.3, name='st0', nowrap=True)
        s.t(812, 228, 380, sp[0][1], 21, 600, INK2, 1.6, name='sc0', clamp=6)
    else:
        W = (1152 - 28 * (m - 1)) / m
        for i, (nm, sc, ph) in enumerate(sp):
            x = 64 + i * (W + 28)
            s.pic(x, 128, W, 214, ph, '공간 사진', r=16, name=f'ph{i}')
            pill(s, x + 12, 128 + 214 - 50, i + 1, nm, f'st{i}')
            s.t(x, 356, W, sc, 17, 600, INK2, 1.55, name=f'sc{i}', clamp=4)
            if i < m - 1: round_arrow(s, x + W - 4, 217)
    BW = (1152 - 16) / 2 if ns == 2 else 1152; per = 8 if ns == 2 else 10
    for j in range(ns):
        bx = 64 + j * (BW + 16); by = 470
        nm, act, fids, on = JSOL[j]
        s.box(bx, by, BW, 178, bg=SURF, r=18)
        if ns == 2:
            s.t(bx + 24, by + 18, BW - 48, nm, 21, 800, INK, 1.3, name=f'sn{j}', nowrap=True)
            s.t(bx + 24, by + 50, BW - 48, act, 15, 700, BLUE, 1.4, name=f'sa{j}', nowrap=True)
            ix, iy, step, d = bx + 24, by + 96, 62, 52
        else:
            s.t(bx + 28, by + 44, 340, nm, 24, 800, INK, 1.3, name=f'sn{j}', nowrap=True)
            s.t(bx + 28, by + 84, 340, act, 16, 700, BLUE, 1.45, name=f'sa{j}', clamp=2)
            ix, iy, step, d = bx + 400, by + 57, 74, 64
        for k in range(per):
            fid = fids[k] if k < len(fids) else None
            src = ICO(fid, bool(on[k])) if fid else BLANK
            s.pic(ix + k * step, iy, d, d, src, '솔루션 기능 아이콘 (이 장에서 쓰는 기능만 색)', kind='icon', r=14, name=f'fi{j}_{k}')
    s.foot2(FOOT, 9)
    return reg(s, f'공간별 가치 제안 · 여정 {m}공간 + 솔루션 {ns} 기능 on/off', '공간 1~3곳을 이용자 여정으로 엮고, 이 장에서 쓰는 솔루션 기능만 켜서 보여 줄 때', 'scenario', 'solution', ['spaces', 'solutions', 'images'])

# ------------------------------------------------------------------ 고객/공간 시나리오 (사용자 지시 2026-11-17)
# 공간마다 한 장(그 공간에 놓이는 제품 0–4 + 그 공간에서 쓰는 솔루션 · 서비스, 다른 공간과 함께 쓰는지) + 활용 맵 한 장(솔루션 · 서비스 × 공간 2–10곳).
# 어느 장을 몇 장 쓸지는 공간 구성으로 정한다 — app/web/src/domain/templates/scenario_plan.js. 빈 줄 · 빈 칸은 글이 없으면 보이지 않게(줄 배경 · 선 없음).
SCN_SP = [('매장 입구·쇼윈도', P['store']), ('주문 카운터', P['counter']), ('객석', P['hall']), ('주방(BOH)', P['kitchen']), ('점주 사무 공간', P['office']),
          ('본사 교육장', P['edu']), ('드라이브스루', P['store']), ('배달 픽업대', P['counter']), ('식자재 창고', P['kitchen']), ('직원 휴게실', P['office'])]
SCN_USE = [('솔루션', 'VXT CMS', [1, 2, 6, 7]), ('솔루션', 'SmartThings Pro', [1, 3, 4, 5, 9]), ('솔루션', 'MagicINFO', [2, 7]), ('솔루션', '갤럭시 탭 POS', [2, 8]),
           ('솔루션', 'Knox', [2, 5, 8]), ('서비스', '삼성케어플러스 SAC', [3, 4, 9]), ('서비스', '삼성케어플러스 비즈니스', [5, 8])]

# 공간별 시나리오 (사용자 지시 2026-11-17 2차 · 3차) — 공간 3곳(나머지는 2곳)을 한 장에.
#   2차: "공간 3개에 대해서 선택된 솔루션, 서비스를 … 고정하고 on/off … 공간별 이미지와 그 공간에 매칭될 제품들을 overlay 로 … 한 공간만 사용하는 경우는 없어"
#   3차: "시트에 솔루션 / 서비스 구분을 하지마. 공간 이미지는 더 커야해. 제품도. 제품 이름은 제품 이미지에 overlay … 유저 시나리오는 공간별로 —
#         어느 공간에서 뭘 하는지, 이 흐름을 자연스러운 → 로 연결 … 어느 공간에 매핑되는지 정보 필요없어 … 기능 표시: 아이콘 배경 없이 밑줄 + 그 밑에 텍스트, 아이콘은 더 크게"
#   칸: 공간 i — ph<i> 사진 · sp<i>/sp<i>n 이름 · 번호 · pc<i>_<j> 제품 컷(3, 사진 아래 밝은 띠 위) · pn<i>_<j> 그 컷에 겹친 제품 이름 · sc<i> 그 공간 시나리오(공간 사이 → 화살표) /
#       솔루션 · 서비스 줄 r(6, 두 칸씩 — 구분 없이 고른 차례) — un<r> 이름 · ui<r>_<k> 기능 아이콘(5, 선 아이콘 + 밑줄 — 켬 파랑 · 끔 회색) · ul<r>_<k> 기능 이름(짧게).
#   빈 칸은 글 · 그림이 없으면 보이지 않는다(밑줄은 아이콘 그림에 들어 있다 — build/toc/icons/make_line_icons.mjs). 기능 이름: app/web/src/domain/templates/feature_labels.json
FLABEL = json.load(open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), '..', '..', 'app', 'web', 'src', 'domain', 'templates', 'feature_labels.json'), encoding='utf-8'))
LICO = lambda fid, on=True: f'/assets/toc/icons/{fid}.line-{"on" if on else "off"}.png'
SCN_SET = {3: [('매장 입구·쇼윈도', P['store'], [(CUT['out'], '실외 사이니지'), (CUT['sig'], '윈도 사이니지')], '지나가는 손님에게 쇼윈도 화면이 시간대 프로모션을 보여 주며 매장 안으로 부릅니다.'),
               ('주문 카운터', P['counter'], [(CUT['sig'], '스마트 사이니지'), (CUT['kiosk'], '키오스크'), (CUT['tab'], '갤럭시 탭')], '들어선 손님은 스스로 바뀌는 메뉴판을 보고 키오스크로 줄 없이 주문합니다.'),
               ('객석', P['hall'], [(CUT['ac'], '시스템에어컨')], '자리에 앉으면 AI 쾌적 제어가 붐비는 시간에도 객석 온도를 알맞게 맞춥니다.')],
           2: [('주방(BOH)', P['kitchen'], [(CUT['fridge'], '업소용 냉장고'), (CUT['ac'], '시스템에어컨')], '주방은 냉장고 온도와 공조를 한 앱으로 지켜 식자재와 직원을 함께 돌봅니다.'),
               ('점주 사무 공간', P['office'], [(CUT['tab'], '갤럭시 탭')], '점주는 사무 공간에서 갤럭시 탭으로 매장 상태와 에너지 리포트를 확인합니다.')]}
SCN_TITLE = {3: '매장 입구 → 주문 카운터 → 객석', 2: '주방(BOH) → 점주 사무 공간'}
SCN_ROWS = [('VXT CMS', ['s_vxt.create.menu', 's_vxt.ops.schedule', 's_vxt.ops.deploy', 's_vxt.rm.alert', 's_vxt.apps.pos'], [1, 1, 1, 1, 0]),
            ('SmartThings Pro', ['s_stp.auto.rule', 's_stp.aisave.comfort', 's_stp.auto.air', 's_stp.display.remote', 's_stp.energy.report'], [1, 1, 0, 1, 0]),
            ('MagicINFO', ['s_magic.server.schedule', 's_magic.data.realtime', 's_magic.insight.pop', 's_magic.insight.sales', 's_magic.device.remote'], [0, 1, 0, 1, 0]),
            ('갤럭시 탭 POS', ['s_pos.order.counter', 's_pos.order.table'], [1, 0]),
            ('삼성케어플러스 SAC', ['svc_sac.maint.check', 'svc_sac.clean.basic', 'svc_sac.smart.remote', 'svc_sac.maint.repair', 'svc_sac.smart.energy'], [1, 0, 1, 0, 0]),
            ('삼성케어플러스 비즈니스', ['svc_mobile.warranty.extend', 'svc_mobile.repair.center', 'svc_mobile.portal.dashboard'], [1, 0, 0])]

def scn_set(m):
    s = TT(f'L_TOC_SCN_S{m}'); s.head2('04 · 고객/공간 시나리오 · 공간별 시나리오 01', SCN_TITLE[m])
    sps = SCN_SET[m]; first = 1 if m == 3 else 4
    G = 44; W = (1152 - G * (m - 1)) / m; Y, PH = 116, 268
    T_ = 96 if m == 3 else 108; GAP = 8  # 제품 컷 칸(정사각) — 사진 아래 밝은 띠에 3칸
    for i, (nm, ph, cuts, line) in enumerate(sps):
        x = 64 + i * (W + G)
        s.pic(x, Y, W, PH, ph, '공간 사진', r=16, name=f'ph{i}')
        pill(s, x + 12, Y + 12, first + i, nm, f'sp{i}')
        bw = 3 * T_ + 2 * GAP + 12; by = Y + PH - 10 - (T_ + 12)
        s.box(x + 10, by, bw, T_ + 12, bg='rgba(255,255,255,0.9)', r=12)  # 제품 컷을 얹는 띠(제품이 없으면 띠만)
        for j in range(3):
            tx = x + 16 + j * (T_ + GAP); ty = by + 6
            cut, pname = cuts[j] if j < len(cuts) else (BLANK, '')
            s.pic(tx, ty, T_, T_, cut, '이 공간의 제품 컷', kind='cut', r=8, bg='transparent', pad=4, name=f'pc{i}_{j}')
            # 제품 이름 — 컷 아래쪽에 겹쳐, 긴 이름은 두 줄로(잘리지 않게: 'Infinite AI 공기청정기' · '상업용 세탁 · 건조기'). 아래에 붙여 놓아 한 줄 이름은 예전 자리 그대로다
            s.raw(s.tb(f'position: absolute; left: {f(tx)}px; top: {f(ty + T_ - 36)}px; width: {f(T_)}px; height: 34px; padding: 0 4px; box-sizing: border-box; '
                       f'display: flex; align-items: flex-end; justify-content: center; text-align: center; font-size: 12px; font-weight: 800; line-height: 1.35; color: {INK}; overflow: hidden; '
                       'text-shadow: 0 0 3px #ffffff, 0 0 3px #ffffff, 0 0 2px #ffffff', pname, name=f'pn{i}_{j}'))
        s.t(x, Y + PH + 10, W, line, 16, 600, INK2, 1.4, name=f'sc{i}', clamp=3)
        if i < m - 1: round_arrow(s, x + W + (G - 36) / 2, Y + PH / 2 - 18)  # 공간 → 다음 공간
    # 고른 솔루션 · 서비스(구분 없이) — 두 칸씩 3줄, 모든 장이 같은 줄 · 이 장의 공간에서 쓰는 기능만 켬
    BY = 470; s.box(64, BY, 1152, 190, bg=SURF, r=16)
    CW = (1112 - 24) / 2; NW = 136; IW, IH, STEP = 68, 36, 78
    for r in range(6):
        cx = 84 + (r % 2) * (CW + 24); ry = BY + 10 + (r // 2) * 60
        nm, fids, on = SCN_ROWS[r] if r < len(SCN_ROWS) else ('', [], [])
        s.t(cx, ry + 6, NW, nm, 16, 800, INK, 1.4, name=f'un{r}', clamp=2)
        for k in range(5):
            fid = fids[k] if k < len(fids) else None
            ix = cx + NW + 8 + k * STEP
            s.pic(ix, ry, IW, IH, LICO(fid, bool(on[k])) if fid else BLANK, '기능 아이콘 (이 장의 공간에서 쓰는 기능만 색)', kind='icon', r=0, name=f'ui{r}_{k}')
            s.t(ix - 4, ry + IH + 1, IW + 8, FLABEL.get(fid, '') if fid else '', 12, 700, GRAY, 1.35, name=f'ul{r}_{k}', nowrap=True, align='center')
    s.vline(84 + CW + 12, BY + 18, 154)
    s.foot2(FOOT, 6)
    return reg(s, f'고객/공간 시나리오 · 공간별 시나리오 · 공간 {m}곳 — 공간 사진 + 제품 겹쳐 보기 + 공간마다 시나리오 → + 솔루션 · 서비스 기능 on/off',
               f'공간 {m}곳을 한 장에 — 공간마다 놓이는 제품을 사진 위에 겹쳐 보이고, 공간마다 하는 일을 → 로 이어, 고른 솔루션 · 서비스에서 이 공간들이 쓰는 기능을 켜서 보여 줄 때',
               'scenario', 'solution', ['spaces', 'products', 'solutions', 'images'], g='목차 템플릿 · 고객/공간 시나리오')

def scn_map(n):
    s = TT(f'L_TOC_SCN_MAP{n}'); s.head2('04 · 고객/공간 시나리오 · 활용 맵', '솔루션 · 서비스는 여러 공간에서 함께 씁니다')
    X0, NW, CW0 = 64, (256 if n <= 7 else 220), 72  # 공간이 많으면 이름 칸을 줄여 공간 칸을 넓힌다
    cx0, cx1 = X0 + NW + 8, 1216 - CW0 - 8
    cw = (cx1 - cx0) / n
    fs = 13 if n <= 7 else 12
    s.label2(X0, 150, '솔루션 · 서비스')
    s.t(1216 - CW0, 150, CW0, '공간 수', 13, 800, MUTE, 1.2, nowrap=True, align='center')
    prods = [3, 4, 2, 4, 2, 3, 2, 1, 2, 1]
    for j in range(n):
        x = cx0 + j * cw
        s.box(x + 3, 128, cw - 6, 512, bg=SURF, r=12)
        s.num2(x + cw / 2 - 14, 140, j + 1, d=28, size=14, name=f'cn{j}')
        # 낱말 안에서 줄을 바꾸지 않는다(글 깨짐 금지) — 두 줄을 넘거나 한 낱말이 칸보다 길면 잘라 숨긴다
        s.t(x + 4, 176, cw - 8, SCN_SP[j][0], fs, 700, INK, 1.3, name=f'cs{j}', clamp=2, align='center', extra='overflow-wrap: normal; word-break: keep-all')
        s.t(x + 6, 214, cw - 12, f'제품 {prods[j]}', 12, 700, MUTE, 1.3, name=f'cp{j}', nowrap=True, align='center')
    s.hline(X0, 240, 1152)
    rows = [(kd, nm, [x for x in nums if x <= n]) for kd, nm, nums in SCN_USE]
    rows = [r for r in rows if r[2]]
    for r in range(8):
        y = 256 + r * 48
        kd, nm, nums = rows[r] if r < len(rows) else ('', '', [])
        s.t(X0, y - 4, NW, kd, 12, 800, BLUE, 1.3, name=f'rk{r}', nowrap=True)  # 종류(솔루션 · 서비스)는 이름 위 작은 줄 — 이름 칸을 넓게
        s.t(X0, y + 12, NW, nm, 17, 800, INK, 1.3, name=f'rn{r}', nowrap=True)
        for j in range(n):
            s.t(cx0 + j * cw, y + 7, cw, '●' if (j + 1) in nums else '', 18, 800, BLUE, 1.3, name=f'rc{r}_{j}', align='center')
        s.t(1216 - CW0, y + 8, CW0, f'{len(nums)}곳' if nm else '', 17, 800, BLUE, 1.3, name=f'rt{r}', nowrap=True, align='center')
    s.foot2(FOOT, 5)
    return reg(s, f'고객/공간 시나리오 · 활용 맵 · 공간 {n}곳 × 솔루션 · 서비스 8줄', '솔루션 · 서비스마다 어느 공간에서 함께 쓰는지 한눈에 — 공간 수에 맞는 장을 골라 쓸 때',
               'scenario', 'solution', ['spaces', 'solutions'], g='목차 템플릿 · 고객/공간 시나리오')

# ------------------------------------------------------------------ 당사의 이해 · 고객사 분석
# 시장 분석(MI) — 고객사 분석 세 장(2026-12-02 다시 그림. 사용자 지시: "mi 는 좀더 fancy … 핵심 이미지랑 요소로 … 요소를 많이 하라는게 아니야.
#   핵심적인 숫자나 고객, 지표, 사업장 지역 분석 등이 중요해"). 장마다 핵심 그림 하나(사진 · 지도) + 큰 숫자 몇 개만 둔다.
#   이미 만든 제안서의 값(ov.t · ov.img 는 칸 번호로 저장된다)이 그대로 맞도록, 기존 장(UAPROF · UAPAIN)은 칸을 만드는 순서를 바꾸지 않는다 — 새 칸은 꼬리말 뒤에 더한다.
NAVY = 'linear-gradient(155deg, #1c36c4 0%, #14269a 46%, #0c1868 100%)'   # 짙은 남색 판(삼성 블루에서 한 단계 깊게)
W78 = 'rgba(255,255,255,0.78)'; W16 = 'rgba(255,255,255,0.16)'
LB = '#9db4ff'   # 남색 판 위의 옅은 파랑(단위 글)
SCRIM = 'linear-gradient(180deg, rgba(8,12,34,0) 34%, rgba(8,12,34,0.82) 64%, rgba(8,12,34,0.94) 100%)'

def ua_profile():
    """고객사 한눈에 — 대표 사진 + 남색 판 위의 큰 숫자 넷"""
    s = TT('L_TOC_UAPROF'); s.head2('01 · 당사의 이해 · 고객사 분석', '외식 프랜차이즈, 지금 이런 규모로 움직입니다')
    s.pic(64, 128, 600, 520, P['store'], '고객 사업장 대표 사진', r=20, name='ph')
    s.box(688, 128, 528, 520, r=20, extra=f'background: {NAVY}')
    tiles = [('전국 매장', '[00]', '개'), ('일 평균 주문', '[00]', '건'), ('피크 대기 시간', '[00]', '분'), ('매장당 화면 수', '[00]', '대')]
    for i, (lb, vl, un) in enumerate(tiles):
        y = 128 + i * 130
        if i: s.box(724, y, 456, 1, bg=W16)
        s.t(724, y + 18, 360, lb, 18, 700, W78, 1.4, name=f'lb{i}', nowrap=True)
        s.pic(1124, y + 37, 56, 56, '/assets/toc/icons/ui-' + ['store', 'chart2', 'clock', 'monitor'][i] + '.png', '지표 아이콘', kind='icon', r=16, name=f'ic{i}', bg='#ffffff', pad=11)
        numunit(s, 724, y + 50, 380, vl, un, 56, 20, color='#ffffff', ucolor=LB, vname=f'vl{i}', uname=f'un{i}', clip=False)
    s.foot2(FOOT, 3)
    return reg(s, '고객사 분석 · 현황 지표 4', '고객사의 규모 · 운영 지표를 숫자 네 개로 보여 줄 때 (값은 고객 자료로 채움)', 'customer', None, ['customer', 'kpis', 'images'], extra={'retired': 'L_TOC_MI71'})  # 시장 분석 (MI) 표준 7세트로 대체(2026-12-10) — HTML 은 남긴다(저장된 제안서는 칸 번호로 값을 찾는다)

def ua_pain():
    """과제 셋 — 사진이 칸을 가득 채우고, 아래 어두운 띠에 숫자(있을 때) · 과제 · 한 줄"""
    s = TT('L_TOC_UAPAIN'); s.head2('01 · 당사의 이해 · 고객사 분석', '외식 프랜차이즈가 풀어야 할 세 가지 과제')
    W = 368
    data = [('피크 시간 주문 대기', '점심 피크에 카운터 줄이 길어져 이탈하는 손님이 생깁니다.', P['counter']),
            ('매장마다 다른 메뉴판', '메뉴 · 가격을 바꿀 때마다 인쇄 · 배송 · 교체가 반복됩니다.', P['store']),
            ('객석 쾌적도와 전기료', '붐비는 시간에는 덥고, 한산할 때는 냉방이 낭비됩니다.', P['hall'])]
    for i, (tt, ln, ph) in enumerate(data):
        x = 64 + i * (W + 24)
        s.pic(x, 128, W, 520, ph, '과제가 드러나는 공간 사진', r=20, name=f'ph{i}')
        s.box(x, 128, W, 520, r=20, extra=f'background: {SCRIM}; pointer-events: none')
        s.raw(s.tb(f'position: absolute; left: {x + 24}px; top: 152px; height: 32px; padding: 0 14px; box-sizing: border-box; border-radius: 999px; background: rgba(12,16,26,0.55); color: #ffffff; '
                   f'font-family: {NUMF}; font-size: 14px; font-weight: 800; letter-spacing: 0.06em; display: flex; align-items: center', f'{i+1:02d}'))
        s.t(x + 28, 500, W - 56, tt, 24, 800, '#ffffff', 1.3, name=f'pt{i}', clamp=2)
        s.t(x + 28, 568, W - 56, ln, 16, 500, 'rgba(255,255,255,0.86)', 1.5, name=f'pl{i}', clamp=2)
    s.foot2(FOOT, 4)
    # 과제를 드러내는 숫자 하나(고객이 준 수치) — 있으면 넣고 없으면 비우는 칸. 새 칸이라 꼬리말 뒤에 만든다.
    #   장의 기본 글은 빈칸이다: 자리표시([00])를 두면 이 장이 「자리표시가 남은 장」이 되어, 숫자를 못 채운 현황 지표 장을 대신하는 레이아웃으로 쓸 수 없고
    #   (앱 placeholders.js alternativeLayouts — 자리표시 없는 레이아웃만 고른다) 숫자 없는 과제 장마다 「수치 칸을 비웠어요」 확인 표시가 붙는다
    for i in range(len(data)):
        x = 64 + i * (W + 24)
        s.t(x + 28, 420, W - 56, '', 56, 800, '#ffffff', 1.3, name=f'pv{i}', extra=f'font-family: {NUMF}; letter-spacing: -0.03em; white-space: nowrap')  # 자르지 않는다(한글 단위는 줄 상자보다 크다)
    return reg(s, '고객 과제 · 사진 3 + 과제 3', '고객이 지금 겪는 과제 세 가지를 장면과 함께 보여 줄 때 (과제마다 숫자 하나를 크게 — 고객이 준 수치가 있을 때)', 'challenge', 'customer', ['challenges', 'images'], extra={'retired': 'L_TOC_MI31'})  # 시장 분석 (MI) 표준 7세트로 대체(2026-12-10) — HTML 은 남긴다(저장된 제안서는 칸 번호로 값을 찾는다)

# 사업장 지역 분석 — 점으로 그린 지도(남한 12 × 22칸) 위에 권역 여섯 곳. 왼쪽 열은 서쪽 권역, 오른쪽 열은 동쪽 권역의 이름 · 수.
KR_MAP = ['.......##...', '...######...', '...######...', '.#########..', '..#########.', '..#########.', '..##########', '.###########', '..##########', '..##########', '..##########',
          '..##########', '.###########', '.##########.', '.##########.', '.########...', '..####......', '..#.........', '............', '............', '.###........', '............']
KR_REGIONS = [('수도권', 3.3, 4.5, 'L'), ('강원', 7.3, 3.7, 'R'), ('충청', 4.0, 8.6, 'L'), ('영남', 9.0, 11.8, 'R'), ('호남', 3.2, 13.5, 'L'), ('제주', 1.8, 20.5, 'R')]

def ua_region():
    """사업장 지역 분석 — 지도 위 권역별 수 + 전국 합계 + 읽을 것 둘 + 대표 사업장 사진"""
    s = TT('L_TOC_UAREGION'); s.head2('01 · 당사의 이해 · 고객사 분석', '매장의 절반 이상이 수도권에 몰려 있습니다')
    s.box(64, 128, 640, 520, r=20, extra=f'background: {NAVY}')
    pitch = 22; ox, oy = 64 + (640 - 12 * pitch) / 2, 128 + (520 - 22 * pitch) / 2
    dots = ''.join(f'<rect x="{c * pitch + 6}" y="{r * pitch + 6}" width="10" height="10" rx="3" fill="rgba(255,255,255,0.26)"></rect>' for r, row in enumerate(KR_MAP) for c, ch in enumerate(row) if ch == '#')
    s.raw(f'<svg style="position: absolute; left: {f(ox)}px; top: {f(oy)}px" width="{12 * pitch}" height="{22 * pitch}" viewBox="0 0 {12 * pitch} {22 * pitch}">{dots}</svg>')
    sample = ['172곳', '14곳', '38곳', '61곳', '29곳', '6곳']
    for i, (nm, gx, gy, side) in enumerate(KR_REGIONS):
        cx = ox + (gx + 0.5) * pitch; cy = oy + (gy + 0.5) * pitch
        s.raw(f'<div style="position: absolute; left: {f(cx - 19)}px; top: {f(cy - 19)}px; width: 38px; height: 38px; border-radius: 50%; background: rgba(157,180,255,0.32)"></div>'
              f'<div style="position: absolute; left: {f(cx - 9)}px; top: {f(cy - 9)}px; width: 18px; height: 18px; border-radius: 50%; background: #ffffff; box-shadow: 0 0 0 3px rgba(12,24,104,0.55)"></div>')
        lx, lw, al = (92, cx - 34 - 92, 'right') if side == 'L' else (cx + 34, 676 - (cx + 34), 'left')
        s.t(lx, cy - 31, lw, nm, 16, 700, W78, 1.4, name=f'rn{i}', nowrap=True, align=al)
        s.t(lx, cy - 8, lw, sample[i], 32, 800, '#ffffff', 1.2, name=f'rv{i}', nowrap=True, align=al, extra=f'font-family: {NUMF}; letter-spacing: -0.02em')
    s.t(736, 134, 480, '전국 매장', 18, 800, GRAY, 1.4, name='tl', nowrap=True)
    numunit(s, 736, 168, 480, '320', '곳', 56, 24, vname='tv', uname='tu', clip=False)
    s.hline(736, 252, 480)
    rows = [('수도권에 54%가 몰려 있습니다', '직영 매장과 드라이브스루가 이 권역에 집중돼 있습니다'), ('영남 · 충청이 그다음입니다', '두 권역을 더하면 전체의 31% — 2차 확산 대상입니다')]
    for k, (tt, ln) in enumerate(rows):
        y = 276 + k * 98
        s.num2(736, y + 1, k + 1, 30, 14)
        s.t(782, y, 434, tt, 20, 800, INK, 1.4, name=f'it{k}', nowrap=True)
        s.t(782, y + 34, 434, ln, 16, 500, INK2, 1.5, name=f'il{k}', clamp=2)
    s.pic(736, 484, 480, 164, P['counter'], '대표 사업장 사진', r=16, name='ph')
    s.foot2(FOOT, 4)
    return reg(s, '고객사 분석 · 사업장 지역 분석', '사업장(매장 · 지점 · 영업점)이 어느 권역에 얼마나 있는지 지도로 보여 줄 때 (값은 고객 자료로 채움)', 'customer', 'market', ['customer', 'kpis', 'images'], extra={'retired': 'L_TOC_MI71'})  # 시장 분석 (MI) 표준 7세트로 대체(2026-12-10) — HTML 은 남긴다(저장된 제안서는 칸 번호로 값을 찾는다)

# ------------------------------------------------------------------ 업종 트렌드 (데이터 타입별)
def tr_line():
    s = T('L_TOC_TRLINE'); s.head2('01 · 당사의 이해 · 업종 트렌드', '셀프 주문 매장은 해마다 늘고 있습니다')
    s.box(64, 128, 768, 520, bg='#ffffff', r=18, border=f'1px solid {LINE}')
    s.t(92, 152, 700, '국내 외식 매장 키오스크 도입 수 · 만 대', 19, 800, INK, 1.3, name='ct', nowrap=True)
    hs = [0.36, 0.45, 0.55, 0.66, 0.79, 0.94]; base = 586; mh = 330
    for k, hh in enumerate(hs):
        x = 116 + k * 118; h = mh * hh
        s.box(x, base - h, 66, h, bg=BLUE if k == len(hs) - 1 else '#c9d2f3', r=8, extra='border-radius: 8px 8px 0 0')
        s.t(x - 20, base - h - 34, 106, '[00]', 19, 800, BLUE if k == len(hs) - 1 else INK2, 1.2, name=f'v{k}', align='center', extra=f'font-family: {NUMF}')
        s.t(x - 20, base + 12, 106, ['2021', '2022', '2023', '2024', '2025', '2026E'][k], 15, 700, GRAY, 1.2, name=f'y{k}', align='center', extra=f'font-family: {NUMF}')
    s.hline(92, base, 712, color=DASH)
    s.box(856, 128, 360, 520, r=20, extra=f'background: {NAVY}')
    s.t(884, 164, 304, '연평균 성장률', 18, 800, W78, 1.3, name='sl', nowrap=True)
    s.t(884, 206, 304, '[00]%', 76, 800, '#ffffff', 1.0, name='sv', extra=f'font-family: {NUMF}; letter-spacing: -0.03em')
    s.box(884, 316, 304, 1, bg=W16)
    s.t(884, 344, 304, '주문 단말은 이제 매장의 기본 설비입니다', 24, 800, '#ffffff', 1.4, name='sd', clamp=4)
    s.foot2(FOOT, 4)
    return reg(s, '업종 트렌드 · 연도별 추이 막대', '업종 지표의 연도별 추이를 막대로 보여 줄 때 (값은 최신 자료로 채움)', 'market', None, ['industry', 'kpis', 'sources'], extra={'retired': 'L_TOC_MI11'})  # 시장 분석 (MI) 표준 7세트로 대체(2026-12-10) — HTML 은 남긴다(저장된 제안서는 칸 번호로 값을 찾는다)

def tr_share():
    s = T('L_TOC_TRSHARE'); s.head2('01 · 당사의 이해 · 업종 트렌드', '주문은 이미 절반 가까이 화면에서 시작됩니다')
    s.box(64, 128, 560, 520, bg='#ffffff', r=18, border=f'1px solid {LINE}')
    segs = [(0.40, BLUE), (0.26, '#5b72e0'), (0.20, '#9aaaf0'), (0.14, '#d3dbfb')]
    cx, cy, R, w = 344, 388, 170, 62
    circ = 2 * math.pi * (R - w / 2); off = 0; arcs = ''
    for frac, col in segs:
        L = circ * frac
        arcs += f'<circle cx="{cx-64}" cy="{cy-128}" r="{R-w/2}" fill="none" stroke="{col}" stroke-width="{w}" stroke-dasharray="{L:.1f} {circ-L:.1f}" stroke-dashoffset="{-off:.1f}" transform="rotate(-90 {cx-64} {cy-128})"></circle>'
        off += L
    s.raw(f'<svg style="position: absolute; left: 64px; top: 128px" width="560" height="520" viewBox="0 0 560 520">{arcs}</svg>')
    s.t(cx - 110, cy - 30, 220, '주문 채널', 20, 800, INK, 1.2, name='cl', align='center')
    s.t(cx - 110, cy + 2, 220, '2026', 26, 800, BLUE, 1.2, name='cy', align='center', extra=f'font-family: {NUMF}')
    labs = ['키오스크 · 테이블 오더', '카운터 대면', '배달 앱', '드라이브스루']
    for k, (frac, col) in enumerate(segs):
        y = 160 + k * 122
        s.box(648, y, 568, 108, bg=SURF, r=16)
        s.box(672, y + 40, 28, 28, bg=col, r=8)
        s.t(718, y + 38, 300, labs[k], 21, 800, INK, 1.4, name=f'lb{k}', nowrap=True)
        s.t(1020, y + 30, 172, '[00]%', 36, 800, BLUE, 1.2, name=f'vl{k}', align='right', extra=f'font-family: {NUMF}')
    s.foot2(FOOT, 4)
    return reg(s, '업종 트렌드 · 구성비 도넛', '시장 · 채널의 구성비를 도넛 하나로 보여 줄 때 (값은 최신 자료로 채움)', 'market', None, ['industry', 'kpis', 'sources'], extra={'retired': 'L_TOC_MI11'})  # 시장 분석 (MI) 표준 7세트로 대체(2026-12-10) — HTML 은 남긴다(저장된 제안서는 칸 번호로 값을 찾는다)

def tr_stat():
    s = T('L_TOC_TRSTAT'); s.head2('01 · 당사의 이해 · 업종 트렌드', '숫자로 보는 외식 프랜차이즈의 지금')
    W = 368
    data = [('매장 인건비 비중', '[00]', '%', P['counter']), ('피크 시간 평균 대기', '[00]', '분', P['store']), ('매장 운영비 중 전력비', '[00]', '%', P['hall'])]
    for i, (lb, vl, un, ph) in enumerate(data):
        x = 64 + i * (W + 24)
        s.box(x, 128, W, 520, bg=SURF, r=18)
        s.pic(x, 128, W, 248, ph, '지표와 연결되는 공간 사진', r=18, name=f'ph{i}')
        s.t(x + 28, 404, W - 56, lb, 22, 800, INK, 1.35, name=f'lb{i}', clamp=2)
        numunit(s, x + 28, 500, W - 56, vl, un, 92, 30, vname=f'vl{i}', uname=f'un{i}')
    s.foot2(FOOT, 5)
    return reg(s, '업종 트렌드 · 핵심 지표 3', '업종의 핵심 숫자 세 개를 크게 보여 줄 때 (값은 최신 자료로 채움)', 'market', None, ['industry', 'kpis', 'sources', 'images'], extra={'retired': 'L_TOC_MI11'})  # 시장 분석 (MI) 표준 7세트로 대체(2026-12-10) — HTML 은 남긴다(저장된 제안서는 칸 번호로 값을 찾는다)

def tr_key():
    """키워드 셋 — 사진이 칸을 가득 채우고, 아래 흰 판에 키워드 · 한 줄 (과제 장의 어두운 띠와 짝을 이루는 밝은 판)"""
    s = TT('L_TOC_TRKEY'); s.head2('01 · 당사의 이해 · 업종 트렌드', '외식 매장을 바꾸는 세 가지 흐름')
    W = 368
    data = [('무인 · 셀프 주문', '주문과 결제는 손님이, 직원은 조리와 서비스에 집중합니다.', P['counter']),
            ('본사 원격 운영', '메뉴 · 가격 · 프로모션을 본사가 한 번에 바꿉니다.', P['store']),
            ('에너지 관리', '전기료가 오르며 매장 냉난방도 데이터로 관리합니다.', P['hall'])]
    for i, (kw, ln, ph) in enumerate(data):
        x = 64 + i * (W + 24)
        s.pic(x, 128, W, 520, ph, '흐름을 보여 주는 장면 사진', r=20, name=f'ph{i}')
        s.box(x + 16, 480, W - 32, 152, bg='rgba(255,255,255,0.95)', r=16, extra='box-shadow: 0 10px 28px rgba(8,12,34,0.22)')
        s.num2(x + 20, 128 + 20, i + 1, 36, 16)
        s.t(x + 40, 502, W - 80, kw, 24, 800, INK, 1.3, name=f'kw{i}', nowrap=True)
        s.t(x + 40, 546, W - 80, ln, 16, 500, INK2, 1.5, name=f'kl{i}', clamp=2)
    s.foot2(FOOT, 6)
    return reg(s, '업종 트렌드 · 키워드 3', '업종을 바꾸는 흐름 세 가지를 키워드와 장면으로 보여 줄 때', 'market', 'insight', ['industry', 'images'], extra={'retired': 'L_TOC_MI11K'})  # 시장 분석 (MI) 표준 7세트로 대체(2026-12-10) — HTML 은 남긴다(저장된 제안서는 칸 번호로 값을 찾는다)

# ------------------------------------------------------------------ 경쟁사 비교
def cp_matrix():
    s = T('L_TOC_CPMATRIX'); s.head2('01 · 당사의 이해 · 경쟁사 비교', '같은 기준으로 비교하면, 차이는 운영에서 납니다')
    cols = [(64, 420), (500, 300), (816, 192), (1024, 192)]
    s.label2(88, 136, '비교 기준')
    s.chip(500, 128, '삼성', name='h1', bg=BLUE, color='#ffffff', size=16, h=36, pad=18)
    s.chip(816, 128, 'A사', name='h2', bg='#e9ecf1', color=INK2, size=16, h=36, pad=18)
    s.chip(1024, 128, 'B사', name='h3', bg='#e9ecf1', color=INK2, size=16, h=36, pad=18)
    crit = [('원격 통합 관리', '전 매장 화면 · 공조를 한 화면에서'), ('콘텐츠 운영', '템플릿 · 스케줄 · 원격 배포'), ('공조 · 에너지', 'AI 쾌적 제어 · 에너지 리포트'), ('보안 · 인증', 'Knox · ISO 27001 인증'), ('설치 · A/S', '전국 서비스망 · 전문 시공')]
    for r_, (cr, sv) in enumerate(crit):
        y = 184 + r_ * 92
        s.box(64, y, 1152, 82, bg=SURF if r_ % 2 == 0 else '#ffffff', r=14)
        s.t(88, y + 26, 396, cr, 20, 800, INK, 1.3, name=f'cr{r_}', nowrap=True)
        s.raw(f'<div style="position: absolute; left: 500px; top: {y+27}px; width: 26px; height: 26px; border-radius: 50%; background: {BLUE}"></div>')
        s.t(538, y + 18, 270, sv, 16, 700, BLUE, 1.4, name=f's{r_}', clamp=2)
        s.t(816, y + 26, 192, '[평가]', 17, 700, MUTE, 1.3, name=f'a{r_}', nowrap=True)
        s.t(1024, y + 26, 192, '[평가]', 17, 700, MUTE, 1.3, name=f'b{r_}', nowrap=True)
    s.foot2(FOOT, 7)
    return reg(s, '경쟁사 비교 · 기준 5 × 공급사 3', '공급사를 같은 기준 다섯 개로 나란히 비교할 때 (경쟁사 값은 조사로 채움)', 'competition', 'why', ['competitors'], extra={'retired': 'L_TOC_MI43'})

def cp_map():
    s = T('L_TOC_CPMAP'); s.head2('01 · 당사의 이해 · 경쟁사 비교', '통합 관리와 확장성, 두 축에서 삼성의 위치')
    s.box(64, 128, 700, 520, bg='#ffffff', r=18, border=f'1px solid {LINE}')
    s.box(414, 148, 330, 230, bg=TINT, r=12)
    s.raw(f'<div style="position: absolute; left: 412px; top: 148px; width: 2px; height: 460px; background: {DASH}"></div>')
    s.raw(f'<div style="position: absolute; left: 96px; top: 378px; width: 648px; height: 2px; background: {DASH}"></div>')
    s.t(96, 614, 640, '통합 관리 범위 →', 16, 800, GRAY, 1.2, name='ax', align='right')
    s.t(96, 150, 300, '↑ 확장 · 연동성', 16, 800, GRAY, 1.2, name='ay')
    for (x, y, d, col, lab, nm) in [(620, 220, 44, BLUE, '삼성', 'p0'), (250, 300, 34, '#aab1bd', 'A사', 'p1'), (520, 470, 34, '#aab1bd', 'B사', 'p2')]:
        s.raw(f'<div style="position: absolute; left: {x}px; top: {y}px; width: {d}px; height: {d}px; border-radius: 50%; background: {col}; box-shadow: 0 4px 12px rgba(18,20,23,0.18)"></div>')
        s.t(x + d + 10, y + d / 2 - 13, 120, lab, 19, 800, BLUE if nm == 'p0' else INK2, 1.3, name=nm, nowrap=True)
    s.box(788, 128, 428, 520, bg=SURF, r=18)
    s.label2(814, 152, '삼성의 위치', BLUE)
    for k, st in enumerate(['매장 화면 · 공조 · 단말을 한 플랫폼으로', '파트너 기기 · POS까지 연동', '전국 서비스망으로 확산이 쉬움']):
        y = 196 + k * 140
        s.ico(814, y, 'check', size=48, r=14, bg='#ffffff')
        s.t(878, y + 4, 316, st, 20, 800, INK, 1.45, name=f'st{k}', clamp=3)
    s.foot2(FOOT, 7)
    return reg(s, '경쟁사 비교 · 포지셔닝 맵', '두 축으로 공급사 포지셔닝을 보여 줄 때 (경쟁사 위치는 조사로 채움)', 'competition', 'why', ['competitors'], extra={'retired': 'L_TOC_MI43'})

# ------------------------------------------------------------------ 경쟁사 비교 (새 장 3) — 점수표 · 차별점 3 · 포지셔닝
# 경쟁사는 익명(경쟁사 A · B · 현재 방식). 평가는 5점 점(●○) — 예시 값, 제안 때 조사로 바꿈. 삼성 칸은 근거 한 줄(제품 · 솔루션 공식 정보).
CPI = lambda k: f'/assets/toc/icons/cp-{k}.png'
DOTS = lambda n: '●' * n + '○' * (5 - n)
CP_ROWS = [('원격 통합 관리', 'layers', '화면 · 공조 한 계정', (5, 3, 2), '기기별 앱 따로', '매장 단위 관리'),
           ('메뉴 · 콘텐츠 운영', 'content', '템플릿 · 원격 편성', (5, 4, 3), '템플릿 적음', 'USB 수동 교체'),
           ('주문 · 결제 연동', 'pay', '키오스크 · POS 연동', (4, 3, 4), '연동 별도 개발', '자사 POS만'),
           ('에너지 · 쾌적', 'energy', 'AI 절약 · 리포트', (5, 2, 2), '공조 미지원', '공조 미지원'),
           ('설치 · A/S', 'service', '전국망 · 영업 외 설치', (5, 3, 3), '대리점 중심', '지역 한정')]
CP_SCORE = lambda col: str(round(sum(r[3][col] for r in CP_ROWS) / (5 * len(CP_ROWS)) * 100))
GRAYDOT = '#a3aab6'

def cp_score():
    s = TT('L_TOC_CPSCORE'); s.head2('01 · 당사의 이해 · 경쟁사 비교', '같은 기준으로 비교하면, 차이는 운영에서 납니다')
    s.box(536, 128, 232, 524, bg=TINT, r=16)                      # 삼성 열 — 머리부터 종합 점수까지 한 띠
    s.box(536, 128, 232, 96, bg=BLUE, r=16)
    s.pic(550, 142, 68, 68, CUT['sig'], '삼성 제안 대표 제품 컷', kind='cut', r=14, name='pc', bg='#ffffff', pad=6)
    s.t(632, 138, 124, '삼성', 24, 800, '#ffffff', 1.3, name='hs', nowrap=True)
    s.t(632, 172, 126, '스마트 사이니지 QMC', 13, 600, 'rgba(255,255,255,0.88)', 1.3, name='hsp', clamp=2)
    for k, (x, nm, tp, ic) in enumerate([(784, '경쟁사 A', '글로벌 디스플레이', 'cube'), (1008, '경쟁사 B', '국내 POS · 사이니지', 'store')]):
        s.box(x, 128, 208, 96, bg=SURF, r=16)
        s.ico(x + 16, 152, ic, size=48, r=14, bg='#ffffff', color=GRAY)
        s.t(x + 76, 144, 120, nm, 20, 800, INK2, 1.3, name=('ha', 'hb')[k], nowrap=True)
        s.t(x + 76, 178, 120, tp, 13.5, 600, MUTE, 1.35, name=('hat', 'hbt')[k], nowrap=True)
    s.t(64, 192, 300, '비교 기준', 14, 800, MUTE, 1.2, name='hc', nowrap=True, extra='letter-spacing: 0.06em')
    for r, (cr, ic, sv, (a, b, c), na, nb) in enumerate(CP_ROWS):
        y = 236 + r * 72
        if r:
            s.hline(64, y - 4, 456); s.hline(784, y - 4, 432)
        s.box(64, y + 11, 44, 44, bg=TINT, r=12)
        s.pic(73, y + 20, 26, 26, CPI(ic), '기준 아이콘', kind='icon', r=0, name=f'ci{r}')
        s.t(124, y + 20, 392, cr, 19, 800, INK, 1.3, name=f'cr{r}', nowrap=True)
        s.t(556, y + 8, 196, DOTS(a), 15, 700, BLUE, 1.3, name=f's{r}d', nowrap=True, extra='letter-spacing: 0.12em')
        s.t(556, y + 35, 200, sv, 14.5, 700, BLUE, 1.35, name=f's{r}', nowrap=True)
        for x, n, note, nm in ((804, b, na, 'a'), (1028, c, nb, 'b')):
            s.t(x, y + 8, 180, DOTS(n), 15, 700, GRAYDOT, 1.3, name=f'{nm}{r}d', nowrap=True, extra='letter-spacing: 0.12em')
            s.t(x, y + 35, 180, note, 14.5, 600, GRAY, 1.35, name=f'{nm}{r}', nowrap=True)
    s.hline(64, 596, 456); s.hline(784, 596, 432)
    s.t(64, 616, 300, '종합 점수', 19, 800, INK, 1.3, name='tl', nowrap=True)
    numunit(s, 556, 606, 196, CP_SCORE(0), '점', size=36, usize=16, vname='st', uname='stu', clip=False)
    numunit(s, 804, 606, 180, CP_SCORE(1), '점', size=36, usize=16, color=GRAY, ucolor=MUTE, vname='at', uname='atu', clip=False)
    numunit(s, 1028, 606, 180, CP_SCORE(2), '점', size=36, usize=16, color=GRAY, ucolor=MUTE, vname='bt', uname='btu', clip=False)
    s.foot2(FOOT, 7)
    return reg(s, '경쟁사 비교 · 기준별 점수표 (기준 5 × 공급사 3)', '고객이 보는 기준 다섯 가지로 삼성과 경쟁사 둘을 점수로 나란히 비교할 때', 'competition', 'why', ['competitors', 'products'], extra={'retired': 'L_TOC_MI43'})  # 시장 분석 (MI) 표준 7세트로 대체(2026-12-10) — HTML 은 남긴다(저장된 제안서는 칸 번호로 값을 찾는다)

CP_WIN = [('5', '개 솔루션 · 한 공급사', '메뉴판 · 공조 · 주문 단말을 한 공급사에서', P['counter'], 'space', (5, 3, 2)),
          ('6', '개 공간 · 한 번에 제안', '주방부터 홀까지 매장 전체를 한 번에', P['store'], 'space', (5, 3, 2)),
          ('500', 'nit', '스마트 사이니지 QMC 밝기', CUT['sig'], 'cut', (5, 4, 3))]

def cp_win():
    s = TT('L_TOC_CPWIN'); s.head2('01 · 당사의 이해 · 경쟁사 비교', '외식 프랜차이즈가 삼성을 고르는 세 가지 이유')
    W = 352
    for i, (v, u, tt, ph, kind, (a, b, c)) in enumerate(CP_WIN):
        x = 64 + i * 400
        s.pic(x, 128, W, 196, ph, '이 차별점이 보이는 장면 사진' if kind == 'space' else '근거 제품 컷', kind=kind, r=16, name=f'ph{i}',
              bg=SURF if kind == 'cut' else None, pad=14 if kind == 'cut' else 0)
        numunit(s, x, 346, W, v, u, size=52, usize=19, vname=f'v{i}', uname=f'u{i}', clip=False)
        s.t(x, 414, W, tt, 21, 800, INK, 1.4, name=f'tt{i}', clamp=2)
        s.box(x, 494, W, 158, bg=SURF, r=14)
        for k, (nm, n, col, dc) in enumerate((('삼성', a, BLUE, BLUE), ('경쟁사 A', b, INK2, GRAYDOT), ('경쟁사 B', c, INK2, GRAYDOT))):
            y = 516 + k * 44
            s.t(x + 22, y, 150, nm, 16, 800, col, 1.3, name=f'n{i}_{k}', nowrap=True)
            s.t(x + 172, y - 1, W - 194, DOTS(n), 17, 700, dc, 1.3, name=f'd{i}_{k}', nowrap=True, align='right', extra='letter-spacing: 0.14em')
    s.foot2(FOOT, 7)
    return reg(s, '경쟁사 비교 · 차별점 3 (사진 + 숫자 + 비교 점)', '경쟁사와 다른 점 세 가지를 사진 · 숫자와 점수 점으로 보여 줄 때', 'competition', 'why', ['competitors', 'images'], extra={'retired': 'L_TOC_MI43'})  # 시장 분석 (MI) 표준 7세트로 대체(2026-12-10) — HTML 은 남긴다(저장된 제안서는 칸 번호로 값을 찾는다)

def cp_pos():
    s = TT('L_TOC_CPPOS'); s.head2('01 · 당사의 이해 · 경쟁사 비교', '통합 관리와 확장성, 두 축에서 삼성의 위치')
    s.box(64, 128, 712, 524, bg='#ffffff', r=18, border=f'1px solid {LINE}')
    s.box(420, 152, 332, 232, bg=TINT, r=12)                        # 앞서는 자리 (오른쪽 위)
    s.raw(f'<div style="position: absolute; left: 420px; top: 152px; width: 0; height: 464px; border-left: 2px dashed {DASH}"></div>')
    s.raw(f'<div style="position: absolute; left: 88px; top: 384px; width: 664px; height: 0; border-top: 2px dashed {DASH}"></div>')
    s.t(100, 160, 300, '↑ 다점포 확장성', 15, 800, GRAY, 1.2, name='ay', nowrap=True)
    s.t(436, 622, 316, '통합 관리 범위 →', 15, 800, GRAY, 1.2, name='ax', nowrap=True, align='right')
    # 현재 방식 → 삼성 (점선 화살표)
    s.raw(f'<svg style="position: absolute; left: 0; top: 0; overflow: visible" width="1" height="1"><defs><marker id="cpar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="{BLUE}"></path></marker></defs>'
          f'<path d="M232 500 C 320 430, 470 330, 566 266" fill="none" stroke="{BLUE}" stroke-width="2.4" stroke-dasharray="7 7" marker-end="url(#cpar)"></path></svg>')
    s.raw(f'<div style="position: absolute; left: 580px; top: 180px; width: 120px; height: 120px; border-radius: 50%; background: #ffffff; box-shadow: 0 0 0 5px {BLUE}, 0 10px 26px rgba(20,40,160,0.22)"></div>')
    s.pic(598, 198, 84, 84, CUT['sig'], '삼성 제안 대표 제품 컷', kind='cut', r=0, name='pc', bg='#ffffff')
    s.chip(598, 318, '삼성', name='pn0', bg=BLUE, color='#ffffff', size=16, h=34, pad=18)
    for (x, y, nm, slot, lt, dashed) in ((176, 232, '경쟁사 A', 'pn1', 'A', False), (548, 452, '경쟁사 B', 'pn2', 'B', False), (176, 480, '현재 방식', 'pn3', '', True)):
        bd = f'border: 2px dashed {GRAY}; background: #ffffff' if dashed else 'background: #c3c9d3'
        s.raw(f'<div style="position: absolute; left: {x}px; top: {y}px; width: 60px; height: 60px; box-sizing: border-box; border-radius: 50%; {bd}"></div>')
        if lt: s.t(x, y + 14, 60, lt, 22, 800, '#ffffff', 1.3, name=slot + 'l', align='center', extra=f'font-family: {NUMF}')
        s.chip(x - 6, y + 70, nm, name=slot, bg='#eef0f3', color=INK2, size=14, h=30, pad=12)
    s.box(800, 128, 416, 524, bg=SURF, r=18)
    s.t(828, 152, 360, '삼성이 앞서는 이유', 15, 800, BLUE, 1.2, name='rh', nowrap=True, extra='letter-spacing: 0.04em')
    for k, (st, ph) in enumerate((('메뉴판 · 공조 · 주문 단말을 한 플랫폼으로', P['counter']), ('POS · 배달 앱 등 파트너 연동', P['store']), ('전국 서비스망으로 새 매장도 빠르게', P['hall']))):
        y = 192 + k * 152
        s.pic(828, y, 140, 112, ph, '이유가 보이는 장면 사진', r=12, name=f'ph{k}')
        s.num2(838, y + 10, k + 1, d=28, size=13)
        s.t(988, y + 16, 204, st, 19, 800, INK, 1.45, name=f'st{k}', clamp=3)
    s.foot2(FOOT, 7)
    return reg(s, '경쟁사 비교 · 포지셔닝 맵 (두 축 + 이유 3)', '두 축 위에 삼성 · 경쟁사 · 현재 방식의 자리를 그리고, 앞서는 이유 셋을 사진으로 보여 줄 때', 'competition', 'why', ['competitors', 'images'], extra={'retired': 'L_TOC_MI43'})  # 시장 분석 (MI) 표준 7세트로 대체(2026-12-10) — HTML 은 남긴다(저장된 제안서는 칸 번호로 값을 찾는다)

# ------------------------------------------------------------------ 파생 목차: 요구사항 · 사양 · 비용 · 일정 · 수량 · 요약 · 효과 · 파일럿
def rfp():
    s = T('L_TOC_RFP'); s.head2('01 · 요구사항 대응', '평가 항목 다섯 가지, 빠짐없이 답합니다')
    s.label2(112, 128, '요구사항'); s.label2(592, 128, '삼성 대응'); s.label2(1000, 128, '근거')
    rows = [('전 매장 메뉴 동시 변경', 'VXT CMS로 본사에서 원격 배포 · 시간대 편성', 'VXT CMS'), ('피크 시간 주문 분산', '키오스크 · 테이블 오더로 주문 창구를 늘림', '키오스크'), ('매장 냉난방 비용 절감', 'AI 쾌적 제어와 비효율 운전 감지', 'SmartThings Pro'), ('단말 보안 · 용도 제한', '주문 태블릿을 전용 모드로 고정', 'Knox'), ('설치 · 유지보수', '야간 설치 · 정기 점검 · 긴급 출동', '케어 서비스')]
    for r_, (rq, rs, ev) in enumerate(rows):
        y = 156 + r_ * 98
        s.box(64, y, 1152, 88, bg=SURF if r_ % 2 == 0 else '#ffffff', r=14)
        s.num2(80, y + 29, r_ + 1, 30, 14)
        s.t(124, y + 18, 440, rq, 20, 800, INK, 1.35, name=f'rq{r_}', clamp=2)
        s.arrow(560, y + 33, 22)
        s.t(592, y + 18, 392, rs, 17, 600, INK2, 1.45, name=f'rs{r_}', clamp=2)
        s.chip(1000, y + 27, ev, name=f'ev{r_}', size=15, h=34, maxw=200)
    s.foot2(FOOT, 3)
    return reg(s, '요구사항 대응 · 평가 항목 5', 'RFP · 평가 항목에 하나씩 대응과 근거를 붙일 때', 'requirements', 'spec', ['customer', 'products', 'solutions'])

def spec():
    s = T('L_TOC_SPEC'); s.head2('03 · 제품 사양', '핵심 제품 세 가지, 사양으로 비교합니다')
    W = 368
    data = [('스마트 사이니지', '스마트 LCD 사이니지', CUT['sig'], [('크기', '43 · 55 · 65형'), ('운영', '24시간 · 16/7'), ('공간', '카운터 · 매장 입구')]),
            ('키오스크', '키오스크', CUT['kiosk'], [('화면', '24형 세로 터치'), ('결제', '카드 · 간편결제'), ('공간', '주문 카운터')]),
            ('360 카세트', '중소건물용 시스템에어컨', CUT['ac'], [('바람', '원형 360° 무풍'), ('제어', 'SmartThings Pro'), ('공간', '객석')])]
    for i, (nm, md, cut, sp) in enumerate(data):
        x = 64 + i * (W + 24)
        s.box(x, 128, W, 520, bg='#ffffff', r=18, border=f'1px solid {LINE}')
        s.pic(x + 24, 148, W - 48, 196, cut, '제품 컷', kind='cut', r=12, name=f'img{i}')
        s.t(x + 24, 362, W - 48, nm, 23, 800, INK, 1.3, name=f'nm{i}', nowrap=True)
        s.t(x + 24, 398, W - 48, md, 16, 700, GRAY, 1.3, name=f'md{i}', nowrap=True)
        for j, (lb, vl) in enumerate(sp):
            y = 446 + j * 64
            s.hline(x + 24, y - 10, W - 48)
            s.t(x + 24, y, 90, lb, 15, 800, MUTE, 1.3, name=f'sl{i}_{j}', nowrap=True)
            s.t(x + 112, y - 2, W - 136, vl, 18, 700, INK, 1.35, name=f'sv{i}_{j}', nowrap=True)
    s.foot2(FOOT, 5)
    return reg(s, '제품 사양 · 제품 3 비교', '핵심 제품 세 가지를 사양 줄로 나란히 비교할 때', 'spec', 'products', ['products', 'images'])

def tco():
    s = T('L_TOC_TCO'); s.head2('04 · 비용 · 구매', '구매 방식 세 가지, 예산에 맞게 고릅니다')
    W = 368
    data = [('일시 구매', 'coin', ['초기 비용 한 번에', '자산으로 보유', '장기 사용에 유리'], '대형 · 본사 직영'),
            ('리스 · 렌탈', 'calendar', ['월 비용으로 분산', '유지보수 포함 가능', '교체 주기 관리'], '초기 비용 부담이 클 때'),
            ('구독 · 서비스', 'cloud', ['솔루션 · 케어 묶음', '사용한 만큼 확장', '운영 부담 최소'], '다점포 · 빠른 확산')]
    for i, (tt, ic, bl, best) in enumerate(data):
        x = 64 + i * (W + 24)
        s.box(x, 128, W, 412, bg=SURF, r=18)
        s.ico(x + 26, 152, ic, size=60, r=18, bg='#ffffff')
        s.t(x + 26, 232, W - 52, tt, 26, 800, INK, 1.3, name=f'ot{i}', nowrap=True)
        for j, b in enumerate(bl):
            y = 290 + j * 52
            s.raw(f'<div style="position: absolute; left: {x+26}px; top: {y+3}px">' + svg_icon('check', 22, BLUE, 2.4) + '</div>')
            s.t(x + 58, y, W - 84, b, 18, 600, INK2, 1.4, name=f'ob{i}_{j}', nowrap=True)
        s.chip(x + 26, 470, best, name=f'oc{i}', bg='#ffffff', size=15, h=36, maxw=W - 52)
    s.box(64, 560, 1152, 88, bg=BLUE, r=18)
    s.t(92, 590, 240, '5년 총소유비용', 18, 800, '#ffffff', 1.3, name='tl', nowrap=True)
    for i, lb in enumerate(['일시 구매 [00]', '리스 · 렌탈 [00]', '구독 · 서비스 [00]']):
        s.t(340 + i * 290, 588, 270, lb, 20, 800, '#ffffff', 1.3, name=f'tv{i}', nowrap=True)
    s.foot2(FOOT, 6)
    return reg(s, '비용 · 구매 방식 3 + 5년 총소유비용', '구매 방식을 비교하고 5년 비용을 한 줄로 보여 줄 때 (금액은 견적으로 채움)', 'cost', None, ['costs'])

def roadmap():
    s = T('L_TOC_ROADMAP'); s.head2('05 · 실행 계획', '실사부터 확산까지, 네 단계로 진행합니다')
    W = (1152 - 3 * 20) / 4
    s.box(64, 252, 1152, 4, bg='#c9d2f3', r=2)
    data = [('실사 · 설계', '[0]주', ['공간별 실측 · 전원 확인', '설치 위치 · 수량 확정', '연동 범위 확정']), ('설치 · 구축', '[0]주', ['영업 외 시간 설치', '솔루션 계정 · 연동 설정', '콘텐츠 · 자동화 등록']),
            ('안정화', '[0]주', ['운영자 교육', '지표 측정 시작', '장애 대응 점검']), ('확산', '[0]주', ['나머지 매장 순차 적용', '정기 점검 · 리포트', '운영 기준 표준화'])]
    for i, (nm, pr, lines) in enumerate(data):
        x = 64 + i * (W + 20)
        s.chip(x, 140, pr, name=f'pp{i}', bg=TINT, size=16, h=36, pad=16)
        s.raw(f'<div style="position: absolute; left: {x}px; top: 238px; width: 32px; height: 32px; border-radius: 50%; background: {BLUE}; border: 4px solid #ffffff; box-sizing: border-box; box-shadow: 0 0 0 2px {BLUE}"></div>')
        s.box(x, 296, W, 352, bg=SURF, r=18)
        s.t(x + 24, 318, 60, f'{i+1:02d}', 26, 800, BLUE, 1.0, extra=f'font-family: {NUMF}')
        s.ico(x + W - 72, 312, ['map', 'wrench', 'pulse', 'rocket'][i], size=48, r=14, bg='#ffffff')
        s.t(x + 24, 368, W - 48, nm, 25, 800, INK, 1.3, name=f'pn{i}', nowrap=True)
        for j, ln in enumerate(lines):
            y = 430 + j * 66
            s.raw(f'<div style="position: absolute; left: {x+24}px; top: {y+4}px">' + svg_icon('check', 20, BLUE, 2.4) + '</div>')
            s.t(x + 52, y, W - 76, ln, 17, 600, INK2, 1.45, name=f'pl{i}_{j}', clamp=2)
    s.foot2(FOOT, 8)
    return reg(s, '실행 계획 · 4단계 로드맵', '실사 · 설치 · 안정화 · 확산 네 단계를 일정과 함께 보여 줄 때', 'execution', None, ['timeline'])

def bom(n):
    s = T(f'L_TOC_BOM{n}'); s.head2('04 · 구성 · 수량', '공간마다 무엇을 몇 대 놓는지 한 표로 봅니다')
    cols = [('스마트 사이니지', CUT['sig']), ('키오스크', CUT['kiosk']), ('360 카세트', CUT['ac']), ('갤럭시 탭', CUT['tab']), ('업소용 냉장고', CUT['fridge'])]
    X0 = 364; CW = (1216 - X0) / 5
    for j, (nm, cut) in enumerate(cols):
        x = X0 + j * CW
        s.pic(x + 18, 128, CW - 36, 82, cut, '제품 컷', kind='cut', r=8, name=f'ci{j}')
        s.t(x + 6, 218, CW - 12, nm, 15.5, 800, INK, 1.3, name=f'cn{j}', align='center', nowrap=True)
    rows = ['매장 입구·쇼윈도', '주문 카운터', '객석', '주방(BOH)', '점주 사무', '교육장', '드라이브스루', '배달 픽업대'][:n]
    rh = min(78, (648 - 258) / n)
    for i, nm in enumerate(rows):
        y = 258 + i * rh
        s.box(64, y, 1152, rh - 6, bg=SURF if i % 2 == 0 else '#ffffff', r=12)
        s.num2(80, y + (rh - 6 - 28) / 2, i + 1, 28, 13)
        s.t(120, y + (rh - 6 - 26) / 2, 236, nm, 17.5, 800, INK, 1.45, name=f'rn{i}', nowrap=True)
        for j in range(5):
            s.t(X0 + j * CW, y + (rh - 6 - 28) / 2, CW, '[0]', 20, 800, BLUE, 1.4, name=f'q{i}_{j}', align='center', extra=f'font-family: {NUMF}')
    s.foot2(FOOT, 9)
    return reg(s, f'구성 · 수량표 · 공간 {n} × 제품 5', '공간별로 놓이는 제품과 수량을 한 표로 정리할 때 (수량은 실사로 채움)', 'bom', 'products', ['spaces', 'products', 'quantities'])

def summary():
    s = T('L_TOC_SUMMARY'); s.head2('01 · 제안 요약', '과제 · 제안 · 효과 · 결정 요청을 한 장으로')
    W = (1152 - 3 * 20) / 4
    heads = [('과제', 'alert'), ('제안', 'gem' if 'gem' in ICONS else 'spark'), ('기대 효과', 'trend'), ('결정 요청', 'flag')]
    body = [['피크 시간 주문 대기', '매장마다 다른 메뉴판', '객석 쾌적도 · 전기료'], ['기다림 없는 주문', '본사 원격 운영', 'AI 쾌적 환경'], ['주문 대기 [00]% ↓', '메뉴 반영 [0]일 → 당일', '매장 전력 [00]% ↓'], ['시범 매장 [0]곳 착수']]
    for i, (hd, ic) in enumerate(heads):
        x = 64 + i * (W + 20)
        last = i == 3
        s.box(x, 128, W, 520, bg=BLUE if last else SURF, r=18)
        s.ico(x + 24, 150, ic, size=56, r=16, bg='rgba(255,255,255,0.16)' if last else '#ffffff', color='#ffffff' if last else BLUE)
        s.t(x + 24, 226, W - 48, hd, 24, 800, '#ffffff' if last else INK, 1.3, name=f'h{i}', nowrap=True)
        for j, ln in enumerate(body[i]):
            y = 290 + j * 104
            if last:
                s.t(x + 24, y, W - 48, ln, 26, 800, '#ffffff', 1.45, name=f'b{i}_{j}', clamp=4)
            else:
                s.box(x + 24, y, W - 48, 88, bg='#ffffff', r=14)
                s.t(x + 42, y + 18, W - 84, ln, 18, 700, INK, 1.45, name=f'b{i}_{j}', clamp=2)
    s.foot2(FOOT, 2)
    return reg(s, '제안 요약 · 과제 → 제안 → 효과 → 요청', '결정권자에게 제안 전체를 네 칸으로 요약할 때', 'overview', 'closing', ['challenges', 'values', 'kpis'])

def kpi():
    s = T('L_TOC_KPI'); s.head2('02 · 기대 효과', '도입 후 달라지는 숫자 네 가지')
    data = [('피크 시간 주문 대기', '분'), ('메뉴 · 가격 반영', '일'), ('매장 전력 사용', 'kWh'), ('메뉴판 교체 작업', '시간')]
    for i, (lb, un) in enumerate(data):
        x = 64 + (i % 2) * 586; y = 128 + (i // 2) * 268
        s.box(x, y, 566, 252, bg=SURF, r=18)
        s.t(x + 30, y + 26, 400, lb, 21, 800, INK, 1.3, name=f'lb{i}', nowrap=True)
        s.chip(x + 404, y + 22, '[00]% 개선', name=f'cg{i}', bg=BLUE, color='#ffffff', size=15, h=34, maxw=140)
        s.t(x + 30, y + 92, 200, '[00]', 52, 800, MUTE, 1.0, name=f'bf{i}', extra=f'font-family: {NUMF}')
        s.t(x + 30, y + 164, 200, '지금', 16, 700, MUTE, 1.2)
        s.raw(f'<div style="position: absolute; left: {x+238}px; top: {y+108}px">' + svg_icon('arrow', 40, BLUE, 2.2) + '</div>')
        s.t(x + 300, y + 84, 240, '[00]', 64, 800, BLUE, 1.0, name=f'af{i}', extra=f'font-family: {NUMF}')
        s.t(x + 300, y + 164, 240, '도입 후 · ' + un, 16, 800, BLUE, 1.2, name=f'un{i}', nowrap=True)
    s.foot2(FOOT, 6)
    return reg(s, '기대 효과 · KPI 4 전후 비교', '도입 전후로 달라지는 지표 네 개를 크게 보여 줄 때 (값은 고객 자료 · 파일럿으로 채움)', 'effect', None, ['kpis'])

def pilot():
    s = T('L_TOC_PILOT'); s.head2('04 · 파일럿 · 확산', '작게 검증하고, 같은 기준으로 넓힙니다')
    W = (1152 - 2 * 24) / 3
    data = [('파일럿', '[0]곳', ['주문 대기 [00]% ↓', '화면 장애 [0]건 이하'], 0), ('1차 확산', '[00]곳', ['설치 속도 주 [0]곳', '운영자 교육 [00]%'], 1), ('전체 확산', '[000]곳', ['권역별 A/S [0]시간 대응', '월간 운영 리포트'], 2)]
    for i, (nm, sc, crit, lv) in enumerate(data):
        x = 64 + i * (W + 24); top = 300 - lv * 76
        s.box(x, top, W, 648 - top, bg=BLUE if i == 2 else (TINT if i == 1 else SURF), r=18)
        col = '#ffffff' if i == 2 else INK
        s.t(x + 28, top + 24, W - 56, f'STEP {i+1}', 15, 800, '#ffffff' if i == 2 else BLUE, 1.2, extra=f'font-family: {NUMF}; letter-spacing: 0.06em')
        s.t(x + 28, top + 54, W - 56, nm, 27, 800, col, 1.3, name=f'pn{i}', nowrap=True)
        s.t(x + 28, top + 100, W - 56, sc, 44, 800, '#ffffff' if i == 2 else BLUE, 1.1, name=f'ps{i}', extra=f'font-family: {NUMF}')
        for j, c in enumerate(crit):
            y = top + 178 + j * 54
            s.raw(f'<div style="position: absolute; left: {x+28}px; top: {y+3}px">' + svg_icon('check', 20, '#ffffff' if i == 2 else BLUE, 2.4) + '</div>')
            s.t(x + 58, y, W - 86, c, 18, 700, col, 1.4, name=f'pc{i}_{j}', nowrap=True)
    s.foot2(FOOT, 7)
    return reg(s, '파일럿 · 확산 3단계 계단', '파일럿에서 전체 확산까지 범위와 성공 기준을 계단으로 보여 줄 때', 'execution', 'effect', ['timeline', 'kpis'])

# ------------------------------------------------------------------ 제품 제안서: Value Props 3 · 제품 가치 상세 · Spec
VPS = [('제품 · 스마트 사이니지 QMC', CUT['sig'], 'cut', '24시간 선명한 4K', '500nit 4K UHD 화면을 24시간 안정적으로 운영합니다.'),
       ('솔루션 · VXT CMS', 'img/media/g0.json#35', 'space', '클라우드 콘텐츠 운영', '매장 화면 콘텐츠를 클라우드로 운영합니다'),
       ('솔루션 · MagicINFO', 'img/media/g0.json#4', 'space', '데이터 연동 콘텐츠', '데이터와 연동한 화면을 안전하게 운영합니다')]
def value_props():
    s = T('L_TOC_VP3'); s.head2('01 · Value Props', '스마트 사이니지 QMC가 외식 프랜차이즈에 주는 세 가지 가치')
    W = 368
    for i, (src, pic, kind, tt, ln) in enumerate(VPS):
        x = 64 + i * (W + 24)
        s.box(x, 128, W, 520, bg='#ffffff', r=18, border=f'1px solid {LINE}')
        s.pic(x + 1, 129, W - 2, 230, pic, '가치를 만드는 제품 컷 · 솔루션 화면', kind='space', r=17, name=f'img{i}', bg=SURF)
        s.chip(x + 24, 380, src, name=f'src{i}', size=13, h=30, pad=12, maxw=W - 48)
        s.t(x + 24, 432, 80, f'{i+1:02d}', 34, 800, BLUE, 1.0, name=f'no{i}', extra=f'font-family: {NUMF}')
        s.t(x + 24, 478, W - 48, tt, 25, 800, INK, 1.3, name=f'tt{i}', clamp=2)
        s.t(x + 24, 554, W - 48, ln, 17, 600, INK2, 1.5, name=f'ln{i}', clamp=3)
    s.foot2(FOOT, 3)
    return reg(s, 'Value Props · 가치 3 (제품 · 솔루션)', '제품 하나와 함께 쓰는 솔루션이 주는 가치 세 가지를 카드로 보여 줄 때', 'value', 'products', ['products', 'solutions', 'images'])

def product_value():
    s = T('L_TOC_PFEAT'); s.head2('02 · Value Prop 상세 · 02', '천장과 하나 되는 디자인')
    s.pic(64, 128, 700, 520, CUT['sig'], '제품 사진 (정면 · 측면)', kind='cut', r=18, name='img', bg=SURF, pad=28)
    s.box(796, 128, 420, 520, bg=TINT, r=18)
    s.t(828, 160, 120, '02', 56, 800, BLUE, 1.0, name='no', extra=f'font-family: {NUMF}')
    s.t(828, 236, 360, 'Value Prop', 15, 800, BLUE, 1.2, name='kick', nowrap=True, extra='letter-spacing: 0.06em')
    s.t(828, 290, 360, 'Ceiling-Fit 디자인과 은은한 엣지 라이팅으로 공간의 분위기를 해치지 않습니다.', 24, 700, INK, 1.5, name='ln', clamp=6)
    s.chip(828, 584, '제품 · Infinite Line 무풍 시스템에어컨', name='src', bg='#ffffff', size=14, h=36, pad=14, maxw=356)
    s.foot2(FOOT, 6)
    return reg(s, 'Value Prop 상세 · 제품 사진 + 가치 한 줄', '제품이 주는 가치 하나를 큰 제품 사진과 한 문장으로 보여 줄 때', 'products', 'value', ['products', 'images'])

def product_spec():
    s = TT('L_TOC_PSPEC'); s.head2('04 · Spec', '스마트 사이니지 QMC, 핵심 사양')
    s.pic(64, 128, 440, 420, CUT['sig'], '제품 컷', kind='cut', r=18, name='img', bg=SURF, pad=24)
    s.t(64, 568, 440, '스마트 사이니지 QMC', 26, 800, INK, 1.3, name='nm', nowrap=True)
    s.t(64, 610, 440, 'LH55QMCEBGCXKR', 16, 700, GRAY, 1.3, name='md', nowrap=True, extra=f'font-family: {NUMF}')
    keys = [('3,840 x 2,160', '해상도'), ('500 nit', '밝기'), ('24/7', '제품 사용 시간')]
    for i, (vl, lb) in enumerate(keys):
        x = 536 + i * 232
        s.box(x, 128, 216, 124, bg=SURF, r=16)
        s.t(x + 22, 148, 188, vl, 26, 800, BLUE, 1.4, name=f'kv{i}', nowrap=True, extra=f'font-family: {NUMF}')
        s.t(x + 22, 204, 180, lb, 15, 700, GRAY, 1.3, name=f'kl{i}', nowrap=True)
    rows = [('대각선 사이즈', '138.7 cm'), ('해상도', '3,840 x 2,160'), ('밝기', '500 nit'), ('명암비', '4,000:1'), ('제품 사용 시간', '24/7'),
            ('베젤 두께', '11.5 mm'), ('운영체제', 'Tizen 7.0'), ('플래시메모리', '16 GB')]
    for j, (lb, vl) in enumerate(rows):
        y = 282 + j * 46
        s.hline(536, y - 8, 680)
        s.t(536, y + 2, 220, lb, 15, 800, MUTE, 1.3, name=f'sl{j}', nowrap=True)
        s.t(772, y, 444, vl, 18, 700, INK, 1.35, name=f'sv{j}', nowrap=True)
    s.hline(536, 282 + 8 * 46 - 8, 680)
    s.foot2(FOOT, 9)
    return reg(s, 'Spec · 제품 하나 (숫자 3 + 사양 8)', '제품 하나의 핵심 숫자와 사양을 한 장으로 보여 줄 때', 'spec', 'products', ['products', 'images'])

# ------------------------------------------------------------------ 서비스 (내용 고정 — 사용자 지시 2026-11-16)
# 솔루션 하위에 있던 서비스 두 가지를 파트로: 삼성케어플러스 SAC · 삼성케어플러스 비즈니스. 내용은 서비스 카탈로그(app/data/vertical_space_solution.json
# solution_catalog svc_sac · svc_mobile — samsung.com/sec/business 원문)의 기능 전부를 그대로 싣는다. 업종마다 바뀌는 칸이 없다(장 번호 눈썹 · 바닥글만).
SVC_PH = {'sac': 'img/media/g0.json#220', 'mobile': 'img/media/g0.json#213'}  # 표준 제안서 서비스 장과 같은 사진

def svc_head(s, ph, hint, name, summary):
    s.pic(64, 128, 400, 372, ph, hint, r=18, name='img')
    s.t(64, 524, 400, name, 24, 800, INK, 1.25, name='nm', nowrap=True)
    s.t(64, 564, 400, summary, 16, 400, INK2, 1.5, name='sm', clamp=3)

def service_sac():
    s = TT('L_TOC_SVC_SAC'); s.head2('07 · 서비스 · 삼성케어플러스 SAC', '삼성케어플러스 SAC — 점검 · 세척 · 원격케어로 공조를 지킵니다')
    svc_head(s, SVC_PH['sac'], '천장 에어컨 점검하는 엔지니어', '삼성케어플러스 · 시스템에어컨',
             '정기점검 · 수리 · 출동 · 단계별 세척 · 원격케어 · 에너지 진단을 묶은 공조 유지관리 서비스 (EHP · GHP · 덕트)')
    groups = [('wrench', '유지보수', [('정기점검', '가동 전 전문 엔지니어 점검, 연 2회 권장'), ('방문수리', '공임 · 부품비 등 수리비 보장'), ('긴급 출동', '48시간 이내 바로출동 · 365 현장출동')]),
              ('wind', '전문세척', [('기본세척', '필터 + 그릴'), ('핵심세척', '기본 + 판넬 + 드레인판'), ('종합세척', '핵심 + 송풍팬 + 열교환기')]),
              ('remote', '스마트 케어', [('원격케어', 'SmartThings Pro 실시간 원격관제'), ('에너지 진단', '면허 보유 전문 인력 현장 정밀 진단')])]
    W = (720 - 2 * 16) / 3
    for gi, (ic, gname, feats) in enumerate(groups):
        x = 496 + gi * (W + 16)
        s.box(x, 128, W, 520, bg=SURF, r=16)
        s.ico(x + 20, 148, ic, size=48, r=14)
        s.t(x + 20, 210, W - 40, gname, 20, 800, BLUE, 1.25, name=f'g{gi}', nowrap=True)
        for fi, (fname, fdesc) in enumerate(feats):
            y = 258 + fi * 128
            s.hline(x + 20, y, W - 40)
            s.t(x + 20, y + 16, W - 40, fname, 18, 800, INK, 1.3, name=f'f{gi}_{fi}', nowrap=True)
            s.t(x + 20, y + 46, W - 40, fdesc, 16, 400, INK2, 1.45, name=f'd{gi}_{fi}', clamp=3)
    s.foot2(FOOT, 10)
    return reg(s, '서비스 · 삼성케어플러스 SAC (유지보수 · 전문세척 · 스마트 케어)', '솔루션과 함께 쓰는 시스템에어컨 유지관리 서비스를 고정된 내용으로 보여 줄 때 — 업종과 상관없이 같은 장',
               'solution', None, ['images'], g='목차 템플릿 · 서비스')

def service_mobile():
    s = TT('L_TOC_SVC_MOBILE'); s.head2('07 · 서비스 · 삼성케어플러스 비즈니스', '삼성케어플러스 비즈니스 — 업무 기기 수리 걱정을 덜어 줍니다')
    svc_head(s, SVC_PH['mobile'], '엔지니어의 휴대폰 분해 수리', '삼성케어플러스 비즈니스',
             '업무용 스마트폰 · 태블릿의 무상수리 보증 기간을 늘리고 수리 이력을 대시보드로 관리하는 서비스')
    rows = [('보증', '무상수리 보증 기간 연장', '기본 보증 이후까지 무상수리 보증을 늘립니다 · 기간은 견적 때 확정'),
            ('보증', '횟수 제한 없는 무상수리', '보증 기간 동안 횟수 제한 없이 무상수리 (고객 과실 · 침수 · 낙하 등 제외)'),
            ('수리', '공인 서비스센터 정품 수리', '별도 서류 · 청구 절차 없이 공인 서비스센터에서 정품으로 수리'),
            ('관리', '기기 현황 · 수리 이력 대시보드', '삼성녹스 닷컴에서 기기 현황과 수리 진행을 한눈에 확인')]
    H = (520 - 3 * 12) / 4
    for i, (grp, name, desc) in enumerate(rows):
        y = 128 + i * (H + 12)
        s.box(496, y, 720, H, bg=SURF, r=14)
        s.t(520, y + 30, 64, f'{i + 1:02d}', 32, 800, BLUE, 1.0, name=f'no{i}', extra=f'font-family: {NUMF}')
        s.chip(600, y + 18, grp, name=f'g{i}', size=14, h=28, pad=12)
        s.t(600, y + 54, 592, name, 20, 800, INK, 1.3, name=f'f{i}', nowrap=True)
        s.t(600, y + 84, 592, desc, 16, 400, INK2, 1.4, name=f'd{i}', nowrap=True)
    s.foot2(FOOT, 11)
    return reg(s, '서비스 · 삼성케어플러스 비즈니스 (보증 · 수리 · 관리)', '솔루션과 함께 쓰는 업무 기기 보증연장 서비스를 고정된 내용으로 보여 줄 때 — 업종과 상관없이 같은 장',
               'solution', None, ['images'], g='목차 템플릿 · 서비스')

# ------------------------------------------------------------------ 제품 제안 (CV) — 크로스 버티컬 (2026-12-08)
# 사용자 지시: "크로스 버티컬 요구사항 — 복합단지 라던지 백화점,병원,호텔 이런 업종이 한번에 있는 경우 … admin 에 제품 제안(CV) 파트 …
#   먼저 버티컬 조감도 — 버티컬 관련 건물 여러개를 하나의 조감도로. 기존 공간별 조감도 보다는 조감도 영역을 더 크게하고 우측에는 버티컬 별 공간 리스트업.
#   그리고 공간별 제안이 아닌 버티컬별 제안 — 각 건물 조감도를 하나씩 따고 이 내부가 비치게(층마다 공간조감도 보이게) 왼쪽에 배치하고, 공간별 제품이 설명되도록
#   우측에 제품을 배치하고 공간별 key message 만 컨텐츠로(제품 하나하나 설명할 자리는 없으니)."
#   그림: app/scripts/vertical_cross/render.mjs (건물 외관을 한 대지에 놓은 조감도 site-*.webp · 층별 투시도 <버티컬>.cut*.webp) · 규칙: app/web/src/domain/templates/cross_vertical.js
#   그림 칸의 종류는 plan(그림 · 도면) — 앱이 사진으로 바꾸지 않는다. 서버 구성기는 이 장을 앱이 조립한 그대로 쓴다(fixed_content.json assembled)
CVC = json.load(open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), '..', '..', 'app', 'web', 'src', 'domain', 'templates', 'toc_content.json'), encoding='utf-8'))['v']
CV_NAME = {'rt_mall': '백화점·쇼핑몰', 'ht_large': '대형 호텔·리조트', 'md_tertiary': '상급종합병원', 'of_hq': '대기업 사옥', 'ht_mid': '비즈니스 호텔', 'rs_apt': '아파트', 'rt_hyper': '대형마트', 'ed_k12': '초·중·고', 'md_hospital': '중소 병원',
           'sv_laundry': '코인빨래방', 'id_partner': '인테리어 쇼룸', 'mb_studio': '방송 스튜디오', 'tp_museum': '전시관·박물관', 'fb_qsr': '외식 프랜차이즈',
           'fn_hq': '금융 본점', 'pb_agency': '공공기관 청사', 'ed_univ': '대학 캠퍼스', 'oe_telco': '통신사 매장', 'rg_church': '종교시설', 'md_clinic': '의원·클리닉', 'sv_beauty': '뷰티·미용실', 'vn_cinema': '영화관·공연장'}
CV_SET = {2: ('tower', ['of_hq', 'ht_mid'], '복합 빌딩'), 3: ('complex', ['rt_mall', 'ht_large', 'md_tertiary'], '복합단지'), 4: ('town', ['rs_apt', 'rt_hyper', 'ed_k12', 'md_hospital'], '복합 개발 지구')}
CV_BG = '#f3f5f3'  # 그림 뒤 판 — 표준 제안서 조감도 그림과 같은 바탕

def cv_bird(n):
    sid, vids, site = CV_SET[n]
    s = TT(f'L_TOC_CVBIRD_{n}'); s.head2('03 · 버티컬별 제안 · 버티컬 조감도', f'{site} — 버티컬 {n}곳을 한 대지에')
    # 조감도 — 표준 공간 조감도 장(816 × 496)보다 크게
    s.pic(64, 120, 844, 532, f'/assets/vertical-cv/site-{sid}.webp', '버티컬 조감도 — 버티컬마다 건물 한 채씩 한 대지에', kind='plan', r=16, fit='contain', bg=CV_BG, name='img')
    # 오른쪽 — 버티컬마다 공간 목록
    X, W = 928, 288
    s.box(X, 120, W, 532, bg=SURF, r=16)
    s.t(X + 18, 136, W - 36, '버티컬 · 공간', 14, 700, GRAY, 1.35, nowrap=True)
    top, bh = 166, (532 - 46 - 12) / n
    small = n >= 4
    lines = {2: 8, 3: 5, 4: 4}[n]
    for j, vid in enumerate(vids):
        y = top + j * bh
        if j: s.hline(X + 18, y - 6, W - 36)
        sp = [x['n'] for x in CVC[vid]['sp']]
        s.num2(X + 18, y + 4, j + 1, d=24, size=12)
        s.t(X + 50, y + 3, W - 68 - 52, CV_NAME[vid], 18, 800, INK, 1.4, name=f'v{j}', nowrap=True)
        s.t(X + W - 18 - 52, y + 7, 52, f'{len(sp)}곳', 14, 700, BLUE, 1.35, name=f'v{j}c', nowrap=True, align='right')
        s.t(X + 18, y + 36, W - 36, ', '.join(sp), 12 if small else 14, 400, INK2, 1.5, name=f'v{j}s', clamp=lines)
    s.foot2(FOOT, 5)
    return reg(s, f'제품 제안 (CV) · 버티컬 조감도 · 버티컬 {n}곳 — 큰 조감도 + 버티컬마다 공간 목록',
               f'요구사항이 서로 다른 업종의 시설 {n}곳을 함께 다룰 때(복합단지) — 버티컬마다 건물 한 채씩 한 대지에 놓은 조감도와, 오른쪽에 버티컬마다 다루는 공간을 늘어놓을 때',
               'products', 'birdseye', ['spaces', 'images'], g='목차 템플릿 · 제품 제안 (CV)')

# ------------------------------------------------------------------ 버티컬별 제안 — 투시도 모양마다 다른 구성 (사용자 지시 2026-12-08 2차 · 3차)
# 2차: "버티컬별 제안 쪽 레이아웃이 너무 별로야. 조감도 영역을 좀 늘리고 우측은 기존 공간별 제안처럼 ui 디자인해. 영역을 감싸는 느낌으로 유사하게해.
#  그리고 공간별 키 메시지를 좀 잘보이게해 … 가능한 공간 조감도의 형태에 따라도 레이아웃 구성이 좀 바뀌게해. 예를들면 거의 정사각형 형태지만
#  가로로 3개가 배치돼서 긴 경우도 있어. 이런걸 구분하도록해."
# 3차: "버티컬별 제안에 투명하게 표시된 공간은 뭐지? 모든 공간에는 제품배치가 있고 그래서 우측에 다 소개가 되어야해. 누락된게 많아.
#  그렇지 않다면 기존 건물 조감도내의 공간 조감도 자체를 먼저 개선해." → 그림은 외벽 없이 층마다 공간 조감도만(render.mjs), 방마다 번호 핀,
#  층 묶음 장은 그 층만 그리고, 장의 공간 = 그림에 그려진 공간 전부(vertical_cv.json v[vid].sheets — 공간이 6곳을 넘는 건물만 층 묶음 둘).
#  그래서 장의 공간 수 · 모양은 버티컬 자료가 정한다 — 레이아웃은 44곳의 장에 실제로 나오는 (모양, 공간 수)만 둔다(app/tests/cross-vertical.mjs 가 견준다)
# 모양 = 그 장 그림의 가로 : 세로(sheets[].w / h). 고르는 곳: cross_vertical.js cvShape(같은 문턱)
#   T 세로형(< 0.9 — 3층을 띄운 묶음): 왼쪽 세로로 긴 그림 칸 · 오른쪽 넓은 공간 카드
#   S 정사각형(0.9–1.7 — 2층): 왼쪽 넓은 그림 칸 · 오른쪽 공간 카드
#   W 가로형(≥ 1.7 — 한 층): 위에 가로로 긴 그림 띠 · 아래에 공간 카드가 나란히(공간 5곳은 카드의 제품을 목록으로) · 공간이 6곳이면 정사각형 구성
# 공간 카드 — 표준 제안서 공간별 제안 장(L_VS_SPACE_P*)의 말투: 회색 카드가 한 공간을 감싸고, key message 는 연한 파랑 칸에 굵게(글 높이만큼),
#   제품 컷은 흰 칸 + 이름. 카드가 낮을수록(공간이 많을수록) 제품 칸을 눕힌다(컷 왼쪽 · 이름 오른쪽).
#   key message 칸의 안쪽 여백은 같은 색 테두리로 준다 — padding 이면 말줄임(clamp)으로 숨긴 다음 줄 윗부분이 아래 여백에 비친다.
CV_TALL, CV_WIDE = 0.9, 1.7
CV_SHAPES = {'T': (4, 5), 'S': (3, 4, 5, 6), 'W': (2, 3, 4, 5)}
CV_SHAPE_NAME = {'T': '세로형 건물', 'S': '정사각형 건물', 'W': '가로형 건물'}
CVM = json.load(open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), '..', '..', 'app', 'web', 'src', 'domain', 'templates', 'vertical_cv.json'), encoding='utf-8'))['v']
# 견본 — 그 (모양, 공간 수)가 실제로 나오는 장 하나(그림에 그려진 공간 전부를 싣는다). 관리자 「전체 파트」 카드에 나란히 보일 때
#   같은 건물 그림이 되풀이되지 않게 장마다 다른 버티컬(사용자 지시 2026-11-16 "비록 예시지만 동일 이미지를 재사용하지 마")
CV_PROP_V = {
    ('T', 4): ('fn_hq', 'cut'), ('T', 5): ('ed_univ', 'cut2'),
    ('S', 3): ('id_partner', 'cut'), ('S', 4): ('oe_telco', 'cut'), ('S', 5): ('vn_cinema', 'cut'), ('S', 6): ('fb_qsr', 'cut'),
    ('W', 2): ('rt_hyper', 'cut2'), ('W', 3): ('sv_laundry', 'cut'), ('W', 4): ('md_clinic', 'cut'), ('W', 5): ('rs_apt', 'cut2'),
}

def cv_shape(w, h, k):
    """그 장 그림의 모양 — cross_vertical.js cvShape 와 같은 규칙"""
    ar = w / h
    if ar >= CV_WIDE and k <= max(CV_SHAPES['W']): return 'W'
    return 'T' if ar < CV_TALL else 'S'

# 공간 카드 모양 — P 안쪽 여백 · d 번호 · ns 공간 이름 · ms key message 글자(역할 크기) · ml 줄 높이 · mb 칸 테두리(위아래, 양옆) · tiles 제품 칸
#   grid: 오른쪽에 세운 제품 칸 2 × 2 / row: 오른쪽에 세운 제품 칸 넷 한 줄 / chips: 오른쪽에 눕힌 제품 칸 2 × 2(컷 왼쪽 · 이름 오른쪽) — 낮은 카드 /
#   stack: 이름 · key message 아래에 세운 제품 칸 넷 한 줄 / stackchips: 그 아래에 눕힌 제품 칸 2 × 2 / list: 그 아래에 제품 넷을 한 줄씩(컷 · 이름)
CV_CARD = {
    'grid':  dict(P=18, d=28, ns=20, ms=18, ml=1.4, mb=(12, 14), tiles='grid'),
    'row3':  dict(P=14, d=26, ns=18, ms=16, ml=1.4, mb=(8, 12), tiles='row'),
    'row4':  dict(P=12, d=24, ns=16, ms=16, ml=1.3, mb=(6, 10), tiles='row'),
    'chip5': dict(P=10, d=22, ns=16, ms=16, ml=1.3, mb=(5, 10), tiles='chips', cw=52),
    'chip6': dict(P=8, d=20, ns=14, ms=14, ml=1.3, mb=(4, 8), tiles='chips', cw=44),
    'col3':  dict(P=14, d=26, ns=18, ms=16, ml=1.35, mb=(7, 10), tiles='stack', lines=2),
    'col4':  dict(P=12, d=24, ns=16, ms=14, ml=1.35, mb=(6, 9), tiles='stackchips', cw=44, lines=3),
    'col5':  dict(P=12, d=22, ns=16, ms=14, ml=1.35, mb=(6, 9), tiles='list', lines=3),
}
CV_TW = 88        # 세운 제품 칸 너비 — 이름(12px) 두 줄이 들어가는 너비: '상업용 세탁' / '· 건조기' · 'Infinite AI' / '공기청정기'
CV_NAME_H = 34    # 세운 제품 칸 아래 이름 두 줄 + 틈
CV_ITEM_H, CV_ITEM_GAP = 30, 4   # 목록 제품 한 줄(컷 칸 30 × 30 + 이름 한 줄)

# 제품이 없는 칸 — 견본에서는 칸째 숨겨 굽는다(흰 칸이 빈 자리로 남지 않게). 실제 제안서는 앱이 칸마다 값을 보낸다: 제품이면 그 컷(칸이 보인다),
#   없으면 바탕까지 지우는 빈 그림(toc_templates.js crossPartSheets) — 그래서 굽힌 숨김은 견본에만 남는다
CV_EMPTY = 'visibility: hidden'

def cv_tile(s, x, y, w, ch, i, q, pr):
    """세운 제품 칸 — 흰 칸에 컷, 아래 이름(두 줄까지)"""
    s.pic(x, y, w, ch, pr[1] if pr else BLANK, '이 공간에 놓이는 제품 컷', kind='cut', r=10, bg='#ffffff', pad=6, name=f'p{i}_{q}', extra='' if pr else CV_EMPTY)
    s.t(x - 4, y + ch + 3, w + 8, pr[0] if pr else '', 12, 700, INK, 1.3, name=f'pn{i}_{q}', align='center', clamp=2)

def cv_chip(s, x, y, cw, nw, h, i, q, pr):
    """눕힌 제품 칸 — 왼쪽 흰 칸에 컷, 오른쪽 이름(두 줄까지, 칸 높이 가운데)"""
    s.pic(x, y, cw, h, pr[1] if pr else BLANK, '이 공간에 놓이는 제품 컷', kind='cut', r=8, bg='#ffffff', pad=4, name=f'p{i}_{q}', extra='' if pr else CV_EMPTY)
    s.t(x + cw + 7, y + max(0, (h - 30) / 2), nw, pr[0] if pr else '', 12, 700, INK, 1.25, name=f'pn{i}_{q}', clamp=2)

def cv_item(s, x, y, w, i, q, pr):
    """목록 제품 한 줄 — 왼쪽 흰 칸에 컷, 오른쪽 이름 한 줄"""
    h = CV_ITEM_H
    s.pic(x, y, h, h, pr[1] if pr else BLANK, '이 공간에 놓이는 제품 컷', kind='cut', r=6, bg='#ffffff', pad=3, name=f'p{i}_{q}', extra='' if pr else CV_EMPTY)
    s.t(x + h + 8, y + (h - 17) / 2, w - h - 8, pr[0] if pr else '', 12, 700, INK, 1.35, name=f'pn{i}_{q}', nowrap=True)

def cv_card(s, x, y, w, h, i, no, sp, mode):
    """공간 카드 하나 — 회색 카드가 그 공간을 감싼다: 번호(= 투시도의 핀) · 공간 이름 · key message(연한 파랑 칸, 굵게) · 제품 컷 넷(흰 칸 + 이름)"""
    C = CV_CARD[mode]; P, d, ns, ms, ml = C['P'], C['d'], C['ns'], C['ms'], C['ml']
    prs = (list(sp['pr']) + [None] * 4)[:4]
    s.box(x, y, w, h, bg=SURF, r=16 if h >= 150 else 12)
    ix, iy, iw, ih = x + P, y + P, w - 2 * P, h - 2 * P
    # 제품 칸의 자리 — 오른쪽(grid · row · chips) 또는 key message 아래(stack · stackchips · list)
    below = C['tiles'] in ('stack', 'stackchips', 'list')
    if C['tiles'] == 'grid':
        tw = 112; bw = 2 * tw + 12
    elif C['tiles'] == 'row':
        tw = CV_TW; bw = 4 * tw + 3 * 8
    elif C['tiles'] == 'chips':
        nw = 84; bw = 2 * (C['cw'] + 7 + nw) + 8
    else:
        bw = 0
    textw = iw if not bw else iw - bw - (20 if C['tiles'] == 'grid' else 14)   # 글 칸(이름 · key message) — 카드 왼쪽, 제품 칸은 오른쪽 끝
    nl = round(ns * 1.3)
    s.num2(ix, iy + (nl - d) / 2, no, d=d, size=max(12, round(d * 0.46)), name=f'n{i}')
    s.t(ix + d + 9, iy, textw - d - 9, sp['n'], ns, 800, INK, 1.3, name=f's{i}', nowrap=True)
    my = iy + nl + (8 if P >= 14 else 4)
    by, bx = C['mb']
    # key message 가 들어갈 높이 — 글 칸 아래 끝까지(제품 칸이 아래면 그 위까지 — 정한 줄 수)
    msg_room = C['lines'] * round(ms * ml) + 2 * by if below else iy + ih - my
    lines = max(1, int((msg_room - 2 * by + 1) // (ms * ml)))
    s.t(ix, my, textw, sp.get('ss') or '', ms, 700, INK, ml, name=f'm{i}', clamp=lines,
        extra=f'background: {TINT}; border: solid {TINT}; border-width: {by}px {bx}px; border-radius: 10px; box-sizing: border-box')
    top = my + msg_room + (12 if C['tiles'] == 'stack' else 8)   # 아래 제품 칸이 시작하는 높이
    # 제품 칸
    if C['tiles'] == 'grid':
        rh = (ih - 12) / 2; ch = rh - CV_NAME_H
        for q in range(4):
            r, c = divmod(q, 2)
            cv_tile(s, ix + iw - bw + c * (tw + 12), iy + r * (rh + 12), tw, ch, i, q, prs[q])
    elif C['tiles'] == 'row':
        ch = min(110, ih - CV_NAME_H)
        ty = iy + (ih - CV_NAME_H - ch) / 2
        for q in range(4):
            cv_tile(s, ix + iw - bw + q * (tw + 8), ty, tw, ch, i, q, prs[q])
    elif C['tiles'] == 'chips':
        chh = (ih - 6) / 2
        for q in range(4):
            r, c = divmod(q, 2)
            cv_chip(s, ix + iw - bw + c * (C['cw'] + 7 + nw + 8), iy + r * (chh + 6), C['cw'], nw, chh, i, q, prs[q])
    elif C['tiles'] == 'stackchips':
        cwid = (iw - 8) / 2; chh = (iy + ih - top - 6) / 2
        for q in range(4):
            r, c = divmod(q, 2)
            cv_chip(s, ix + c * (cwid + 8), top + r * (chh + 6), C['cw'], cwid - C['cw'] - 7, chh, i, q, prs[q])
    elif C['tiles'] == 'list':
        for q in range(4):
            cv_item(s, ix, top + q * (CV_ITEM_H + CV_ITEM_GAP), iw, i, q, prs[q])
    else:  # stack — key message 아래에 세운 제품 칸 넷 한 줄
        stw = (iw - 3 * 8) / 4
        ch = iy + ih - top - CV_NAME_H
        for q in range(4):
            cv_tile(s, ix + q * (stw + 8), top, stw, ch, i, q, prs[q])

# 가로형 장 — 아래 카드 줄의 높이(카드 안: 이름 · key message 정한 줄 수 · 제품 칸) → 그림 띠 높이 = 532 − 16 − 카드 높이
def cv_band_card_h(mode):
    C = CV_CARD[mode]
    nl = round(C['ns'] * 1.3); gap = 8 if C['P'] >= 14 else 4
    msg = C['lines'] * round(C['ms'] * C['ml']) + 2 * C['mb'][0]
    tiles = {'stack': 12 + 52 + CV_NAME_H, 'stackchips': 8 + 2 * 46 + 6, 'list': 8 + 4 * CV_ITEM_H + 3 * CV_ITEM_GAP}[C['tiles']]
    return 2 * C['P'] + nl + gap + msg + tiles

def cv_prop(shape, k):
    vid, pic = CV_PROP_V[(shape, k)]; V = CVC[vid]
    sheet = next(x for x in CVM[vid]['sheets'] if x['pic'] == pic)
    nos = sheet['spaces']
    assert len(nos) == k and cv_shape(sheet['w'], sheet['h'], k) == shape, (shape, k, vid, pic, len(nos), sheet['w'], sheet['h'])
    s = TT(f'L_TOC_CVPROP_{shape}{k}'); s.head2('03 · 버티컬별 제안 · 01', f'{CV_NAME[vid]} — 공간마다 놓이는 제품')
    src = f'/assets/vertical-cv/{vid}.{pic}.webp'
    hint = '건물 층별 투시도 — 층마다 공간 조감도, 방마다 공간 번호 핀'
    sps = [(n, V['sp'][n - 1]) for n in nos]
    if shape == 'W':
        # 위 — 가로로 긴 그림 띠(한 층에 공간이 나란한 투시도), 아래 — 공간 카드가 나란히
        mode = {2: 'grid', 3: 'col3', 4: 'col4', 5: 'col5'}[k]
        ch = 216 if mode == 'grid' else cv_band_card_h(mode)
        PH = 532 - 16 - ch
        s.pic(64, 120, 1152, PH, src, hint, kind='plan', r=16, fit='contain', bg=CV_BG, name='img')
        s.chip(80, 136, f'버티컬 1 · {CV_NAME[vid]}', name='v', bg=CAP, color='#ffffff', size=14, h=32, pad=14)
        y0 = 120 + PH + 16; gap = 16
        cw = (1152 - gap * (k - 1)) / k
        for i, (no, sp) in enumerate(sps):
            cv_card(s, 64 + i * (cw + gap), y0, cw, ch, i, no, sp, mode)
    else:
        # 왼쪽 — 층별 투시도(세로형은 좁고 길게, 정사각형은 넓게), 오른쪽 — 공간 카드 k장
        PW = 460 if shape == 'T' else 480
        s.pic(64, 120, PW, 532, src, hint, kind='plan', r=16, fit='contain', bg=CV_BG, name='img')
        s.chip(80, 136, f'버티컬 1 · {CV_NAME[vid]}', name='v', bg=CAP, color='#ffffff', size=14, h=32, pad=14)
        X = 64 + PW + 24; W = 1216 - X
        gap = {3: 14, 4: 12, 5: 10, 6: 6}[k]
        ch = (532 - gap * (k - 1)) / k
        mode = {3: 'row3', 4: 'row4', 5: 'chip5', 6: 'chip6'}[k]
        for i, (no, sp) in enumerate(sps):
            cv_card(s, X, 120 + i * (ch + gap), W, ch, i, no, sp, mode)
    s.foot2(FOOT, 6)
    look = {'T': '왼쪽 세로로 긴 층별 투시도', 'S': '왼쪽 넓은 층별 투시도', 'W': '위에 가로로 긴 층별 투시도 띠'}[shape]
    return reg(s, f'제품 제안 (CV) · 버티컬별 제안 · {CV_SHAPE_NAME[shape]} · 공간 {k}곳 — {look} + 공간 카드(제품 컷 · key message)',
               f'크로스 버티컬 제안에서 버티컬 하나(공간이 많으면 층 묶음 하나)를 한 장으로 — 그 그림이 {CV_SHAPE_NAME[shape][:-3]}일 때({look}), 그림에 그려진 공간 {k}곳 모두 카드 하나씩: 놓이는 제품(컷 · 이름)과 key message 한 문장',
               'products', 'scenario', ['spaces', 'products', 'images'], g='목차 템플릿 · 제품 제안 (CV)')

def build():
    for n in range(4, 11): index(n)  # 목차 4–10칸 — 10칸은 상세 제안(파트 10개 · 서비스 파트를 더해, 2026-11-16)
    for n in (1, 2, 3, 4): tech(n)
    for m in (1, 2, 3):
        for ns in (1, 2): journey(m, ns)
    ua_profile(); ua_pain(); tr_line(); tr_share(); tr_stat(); tr_key(); cp_matrix(); cp_map()
    rfp(); spec(); tco(); roadmap()
    for n in range(3, 9): bom(n)
    summary(); kpi(); pilot()
    value_props(); product_value(); product_spec()
    cp_score(); cp_win(); cp_pos()
    service_sac(); service_mobile()
    for m in (2, 3): scn_set(m)  # 고객/공간 시나리오 — 공간별 시나리오(공간 3곳 · 나머지 2곳) · 활용 맵(공간 2–10곳), 2026-11-17
    for n in range(2, 11): scn_map(n)
    ua_region()  # 사업장 지역 분석 (2026-12-02)
    for n in (2, 3, 4): cv_bird(n)  # 제품 제안 (CV) — 버티컬 조감도(버티컬 2–4곳) · 버티컬별 제안(공간 1–6곳), 2026-12-08
    for shape, ks in CV_SHAPES.items():  # 버티컬별 제안 — 그림 모양(세로형 · 정사각형 · 가로형) × 공간 수(실제로 나오는 것만), 2026-12-08 2차 · 3차
        for k in ks: cv_prop(shape, k)
    import mi; mi.build(reg)  # 시장 분석 (MI) 표준 7세트 21장 + 1-1 키워드형(2026-12-10, build/toc/mi.py)
    return META, HTML, SLOTS

if __name__ == '__main__':
    M, H, S = build()
    print(len(M), 'layouts')
