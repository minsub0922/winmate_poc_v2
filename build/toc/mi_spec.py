# 시장 분석 (MI) 21장 + 1-1 키워드형 — 요소마다 고정/채움 · 출처 · 칸 역할 · 숫자 규칙 · 빈 요소 대체 · 장 최소 조건 · 장별 흐름(사용자 지시 2026-12-10).
#   이 파일 하나에서 세 곳을 만든다(python3 build/toc/mi_spec.py):
#     app/data/mi_layouts.json                    — 서버(흐름 기본값 · research · figures 단계) · 관리자(설명)가 읽는 장별 명세
#     app/web/src/domain/templates/slot_modes.json — 칸 모드 줄(고정 fixed · 눈썹 section · 사례 case · 제품 product)  ※ 그 줄만 바꾼다
#     app/data/layout_cells.json                   — 칸 설계(say · split · cells{i:{role, keep, num}})              ※ 그 항목만 바꾼다
#   출처 표시: F 고정 · S 눈썹(덱이 장 번호를 매김) · A AI 작성 · C 고객 입력(적힌 것만) · R 시장 근거(조사 · 감사 통과 값을 잠금) ·
#             K 사례(고른 사례의 공식 결과) · P 제품 · 솔루션(고른 품목) · X 코드 계산(산식 · 개수 · 출처 줄)
#   그림: I 업종 · 공간 사진(scene) · KI 사례 사진(case) · PI 제품 컷(cut)
#        인물 칸은 사진 칸과 다른 종류(사용자 지시 2026-12-14) — HF 인물 · 전신(people/full/ 만) · HU 인물 · 상반신(people/upper/ 만). 칸 모드 img.person:
#        AI 가 사진으로 바꾸지 않고, 같은 종류(전신 · 상반신)의 인물 자산으로만 바꾼다(build/toc/mi_people.mjs → app/data/mi_people.json).
import os, sys, json, re
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)

SRC = {'F': '고정', 'S': '눈썹', 'A': 'AI 작성', 'C': '고객 입력', 'R': '시장 근거', 'K': '사례', 'P': '제품 · 솔루션', 'X': '코드 계산',
       'I': '업종 사진', 'KI': '사례 사진', 'PI': '제품 컷', 'HF': '인물 · 전신', 'HU': '인물 · 상반신'}
BODY_OF = {'HF': 'full', 'HU': 'upper'}   # 인물 칸 출처 → 칸 종류(data-body) = 자산 폴더
# 인물 칸이 바라는 사람(사용자 지시 2026-12-24 "업종별, 그리고 다양한 상황을 커버") — 칸: (칸 글자 — 앞에 있을수록 먼저, 그 상황을 말하는 곁의 글 칸)
#   칸 글자 = 인물 목록(build/toc/mi_people.txt)의 넷째 칸: c 고객 · 이용자 p 불편 · 기다림 n 새 경험 k 발주 · 의사결정 u 사용 조직 o 운영 조직 d 시행 · 시공 · 설계 s 서비스 기사 g 성장 e 효율 z ESG
#   고르기 = app/api/mi_people.py(자동 구성 · 앱 · 견본이 같은 규칙). 그 사람을 이름으로 말하는 칸(이해관계자 · 이용자 유형)은 imgs 의 of 가 맡는다
WANT = {
    'L_TOC_MI11': {'cut': ('cg', [])},
    'L_TOC_MI11K': {'cut': ('cg', [])},
    'L_TOC_MI13': {'np': ('kuo', ['nq'])},
    'L_TOC_MI22': {'sp': ('s', ['sl', 'it2', 'is2'])},
    'L_TOC_MI23': {'vp0': ('g', ['vk0']), 'vp1': ('e', ['vk1']), 'vp2': ('z', ['vk2'])},
    'L_TOC_MI31': {'cut': ('pc', ['sa2', 'sp2', 'sa3', 'sp3', 'a0c', 'a1c'])},
    'L_TOC_MI43': {'g2p': ('pc', ['g2n'])},
    'L_TOC_MI61': {'gp0': ('cu', []), 'gp1': ('cu', []), 'gp2': ('cu', [])},
    'L_TOC_MI63': {'cp': ('n', ['cc', 'en0', 'en1'])},
    'L_TOC_MI72A': {'zp0': ('k', ['zi0']), 'zp1': ('u', ['zi1']), 'zp2': ('o', ['zi2'])},
    'L_TOC_MI72B': {'zp0': ('kd', ['zi0']), 'zp1': ('d', ['zi1']), 'zp2': ('d', ['zi2']), 'zp3': ('ok', ['zi3']), 'zp4': ('cu', ['zi4'])},
}
FB = {'keyword': '숫자 대신 짧은 키워드(2–5자) — 단위 칸은 비움', 'blank': '비움(요소의 나머지는 그대로)', 'drop': '이 요소가 없으면 장을 쓰지 않음'}

# 공통 칸
COMMON = [
    ('eb', 'S', '눈썹 — 덱이 매기는 장 번호 · 파트 이름 · 장 이름'),
    ('title', 'A', '장 제목 — 이 장의 결론 한 문장(고객사에 뜻하는 것, 34자 이내 · 한 줄)'),
    ('code', 'F', '장 코드'),
    ('src', 'X', '출처 줄 — 이 장 숫자의 출처(감사 통과 근거 · 고객 자료 · 사례)를 「기관 · 매체, 연도」로. 숫자가 없으면 「고객 요구서 · 당사 정리」'),
    ('conf', 'F', '쪽 번호(덱이 매김)'),
]


def ins(pre, n, what, sub=None):
    out = [(f'{pre}l', 'F', '시사점 머리말')] + [(f'{pre}n{k}', 'F', '번호') for k in range(n)]
    for k in range(n):
        out.append((f'{pre}t{k}', 'A', f'{what} {k + 1} — 앞 칸들이 보여 준 사실에서 고객사가 할 일 한 줄(20자 이내, 다른 줄과 겹치지 않게)'))
        if sub: out.append((f'{pre}s{k}', 'A', f'{what} {k + 1} 의 근거 · 방법 한 줄(24자 이내)'))
    return out


def rng(n): return range(n)


SPECS = {}


def spec(fid, say, split, cells, imgs, need=None, research=None, flow=None, alt=None):
    SPECS[fid] = {'say': say, 'split': False, 'cells': COMMON + cells, 'imgs': imgs, 'need': need or [], 'research': research, 'flow': flow or {}, 'alt': alt}


# ------------------------------------------------------------------ S1
TREND_CELLS = lambda num: (
    [(f'cn{k}', 'F', '카드 번호') for k in rng(3)]
    + [(f'kw{k}', 'R', f'흐름 {k + 1} 키워드 — 검증한 근거의 지표 · 흐름 이름에서(8자 이내, 다른 카드와 다른 흐름)') for k in rng(3)]
    + ([(f'v{k}', 'R', f'흐름 {k + 1} 의 숫자 — 감사 통과한 시장 수치만', {'num': True, 'fallback': 'keyword'}) for k in rng(3)]
       + [(f'u{k}', 'R', f'흐름 {k + 1} 숫자의 단위(%, 배, 만 명 …)', {'fallback': 'blank'}) for k in rng(3)] if num else [])
    + [(f'l{k}', 'R', f'흐름 {k + 1} 한 줄 — 근거 인용에 있는 사실만으로(30자 이내)') for k in rng(3)]
    + ins('i', 3, '업종 시사점'))
spec('L_TOC_MI11', '고객 업종을 바꾸는 흐름 셋 — 흐름마다 감사 통과한 시장 수치 하나와 고객사에 주는 시사점', True,
     TREND_CELLS(True),
     [(f'ph{k}', 'I', f'흐름 {k + 1} 키워드가 보이는 업종 현장 사진(사람 · 기기 · 공간)') for k in rng(3)] + [('cut', 'HF', '업종의 대표 고객 · 이용자')],
     need=[{'src': 'R', 'cells': ['v0', 'v1', 'v2'], 'min': 2, 'else': 'alt'}],
     research={'want': 'stat', 'n': 3, 'about': '고객 업종 전체의 핵심 지표 셋(셀프 · 디지털 전환율, 이용 행동, 비용 · 에너지 등) — 업계 전체 통계만, 한 회사 이야기는 빼기',
               'map': {'kw': 'name', 'v': 'value', 'u': 'unit', 'l': 'statement'}},
     alt='L_TOC_MI11K',
     flow={'element': '이 요소 = 흐름 카드 하나({entity}). 키워드 · 숫자 · 한 줄은 잠긴 근거 값을 그대로 두고, 빈 칸만 근거 인용의 사실로 씁니다.'})
spec('L_TOC_MI11K', '고객 업종을 바꾸는 흐름 셋 — 큰 키워드와 근거 한 줄(시장 수치가 모자랄 때)', True,
     TREND_CELLS(False),
     [(f'ph{k}', 'I', f'흐름 {k + 1} 키워드가 보이는 업종 현장 사진') for k in rng(3)] + [('cut', 'HF', '업종의 대표 고객 · 이용자')],
     research={'want': 'key', 'n': 3, 'about': '고객 업종을 바꾸는 흐름 셋 — 검증한 흐름 문장', 'map': {'kw': 'keyword', 'l': 'statement'}},
     flow={'element': '이 요소 = 흐름 카드 하나({entity}). 키워드는 6자 안팎의 명사구, 한 줄은 근거 문장에 있는 사실만.'})

spec('L_TOC_MI12', '고객사의 규모 · 사업 구성 · 중기 전략을 고객이 준 숫자로 — 숫자는 적힌 것만', False,
     [(f'k{k}l', 'C', f'지표 {k + 1} 이름(매출 · 점포 수 · 임직원 등 고객 자료에 숫자가 있는 지표)') for k in rng(4)]
     + [(f'k{k}m', 'C', f'지표 {k + 1} 비교 한 마디(업계 평균 · 이전 값 — 자료에 있을 때만, 없으면 빈칸)', {'fallback': 'blank'}) for k in rng(4)]
     + [(f'k{k}v', 'C', f'지표 {k + 1} 값 — 고객 자료에 적힌 숫자만', {'num': True, 'fallback': 'drop'}) for k in rng(4)]
     + [(f'k{k}u', 'C', f'지표 {k + 1} 단위') for k in rng(4)]
     + [('pl', 'C', '사업 구성 머리말(사업 분야 · 매출 비중 등)')]
     + [(f'pv{k}', 'C', f'사업 분야 {k + 1} 비중 — 적힌 숫자만', {'num': True, 'fallback': 'blank'}) for k in rng(3)] + [(f'pu{k}', 'F', '%') for k in rng(3)]
     + [(f'pn{k}', 'C', f'사업 분야 {k + 1} 이름') for k in rng(3)]
     + [('sl', 'F', '머리말')] + [(f'sc{k}', 'C', f'중기 전략 {k + 1}(고객 자료의 전략 · 과제 — 8자 이내)') for k in rng(3)]
     + [('tl', 'C', '당사와의 거래 머리말(거래 건수 — 자료에 있을 때)')] + [(f'tc{k}', 'C', f'당사와 거래한 품목 {k + 1}') for k in rng(3)]
     + ins('i', 2, '고객 시사점'),
     [(f'pp{k}', 'I', f'사업 분야 {k + 1} 이 보이는 고객 현장 사진') for k in rng(3)],
     need=[{'src': 'C', 'cells': ['k0v', 'k1v', 'k2v', 'k3v'], 'min': 4, 'else': 'drop'}])

spec('L_TOC_MI13', '요구서를 사업 개요 · 숨은 니즈 · 성공요건과 대응 방향으로 — 개요는 요구서 그대로, 대응은 고른 품목으로', False,
     [('ol', 'F', '머리말')]
     + [(f'ok{k}', 'F', '개요 항목(배경 · 목적 · 범위 · 일정 · 예산)') for k in rng(5)]
     + [('ov0', 'C', '배경 — 요구서가 말하는 문제(18자 이내)'), ('ov1', 'C', '목적 — 요구서가 말하는 바꿀 것(18자 이내)'), ('ov2', 'C', '범위 — 대상 사업장 · 수량(18자 이내)'),
        ('ov3', 'C', '일정 — 요구서의 기간(없으면 빈칸)', {'fallback': 'blank'}), ('ov4', 'C', '예산 — 요구서의 금액(적힌 숫자만, 없으면 빈칸)', {'num': True, 'fallback': 'blank'})]
     + [('rl', 'F', '머리말')] + [(f'rc{k}', 'C', f'고객이 명시한 요구 {k + 1}(요구서의 요구 · 수량 — 10자 이내)') for k in rng(3)]
     + [('nl', 'F', '머리말'), ('nq', 'A', '숨은 니즈 — 키맨의 목소리로 한 문장(“…싶다”, 한 줄 12자 안팎 · 3줄 이내 — 오른쪽 인물 영역으로 넘어가지 않게, 요구서 밖에서 읽어 낸 바람)')]
     + ins('a', 3, '성공요건(KSF)') + ins('b', 3, 'KSF 대응 방향 — 고른 제품 · 솔루션으로'),
     [('np', 'HU', '숨은 니즈를 말하는 키맨(직무가 보이는 차림)')],
     need=[{'src': 'C', 'cells': ['ov0', 'ov1', 'ov2'], 'min': 3, 'else': 'drop'}])

# ------------------------------------------------------------------ S2
spec('L_TOC_MI21', '고객사 비전과 전략 기둥 셋에 본 사업 과제를 맞물리기 — 비전 · 기둥은 고객 자료에서', False,
     [('vl', 'C', '비전 이름(2030 비전 등 — 고객 자료의 표현)'), ('vs', 'C', '비전 문장 — 고객 자료에 있는 문장 그대로(한 줄)')]
     + [(f'pn{k}', 'C', f'전략 기둥 {k + 1} 이름(4자 안팎)') for k in rng(3)]
     + [(f'pt{k}0', 'A', f'기둥 {k + 1} 에서 본 사업이 맡는 과제(10자 이내)') for k in rng(3)]
     + [(f'pt{k}1', 'C', f'기둥 {k + 1} 의 다른 과제(고객 자료에서, 10자 이내)') for k in rng(3)]
     + [(f'pc{k}', 'F', '본 사업 표시') for k in rng(3)]
     + ins('i', 2, '정렬 시사점', sub=True),
     [('bn', 'I', '고객사 비전을 상징하는 넓은 현장 사진(위에 어둡게 덮음)')],
     need=[{'src': 'C', 'cells': ['vs'], 'min': 1, 'else': 'drop'}])

spec('L_TOC_MI22', 'Device · Solution · Service 가운데 가장 비어 있는 역량(솔루션)을 짚고 공백 셋을 고른 품목으로 잇기', False,
     [('hs', 'F', 'Solution'), ('hk', 'F', '솔루션'), ('hb', 'F', '가장 비어 있음'),
      ('hl', 'A', '비어 있는 솔루션 한 줄 — 무엇이 없어 무엇을 못 하는지(30자 이내)'), ('hnl', 'F', '머리말')]
     + [(f'hn{k}', 'A', f'그 솔루션이 필요한 과제 {k + 1}(6자 이내)') for k in rng(3)]
     + [('ds', 'F', 'Device'), ('dk', 'F', '기기'), ('dv', 'C', '기기 역량 상태 한 마디(갖춤 · 절반만 · 없음 가운데 — 3자 이내, 요구서의 현재 설비로)'), ('dl', 'C', '지금 쓰는 기기 한 줄(요구서에 적힌 설비)')]
     + [('ss', 'F', 'Service'), ('sk', 'F', '서비스'), ('sv', 'A', '서비스 역량 상태 한 마디(갖춤 · 절반만 · 없음 가운데 — 3자 이내)'), ('sl', 'A', '서비스 현황(한 줄 10자 안팎 · 두 줄 이내 — 오른쪽 인물 영역으로 넘어가지 않게)')]
     + ins('i', 3, '역량 공백 — 고른 솔루션 · 서비스 이름으로', sub=True),
     [('hp', 'I', '가장 비어 있는 역량이 드러나는 고객 업무 장면'), ('dp', 'PI', '고객이 이미 쓰는 기기와 같은 종류의 고른 제품 컷', 'dl'), ('sp', 'HU', '설치 · 관제 서비스 기사(안전모 · 태블릿)')])

spec('L_TOC_MI23', '본 사업이 만드는 성장 · 효율 · ESG — 지표마다 지금 → 목표(고객 숫자 · 사례 결과), 구축 사례 둘', False,
     [(f'vn{k}', 'F', '가치 이름') for k in rng(3)]
     + [(f'vk{k}', 'A', f'{["성장", "효율", "ESG"][k]} 지표 이름(10자 이내)') for k in rng(3)]
     + [(f'vb{k}', 'C', f'{["성장", "효율", "ESG"][k]} 지표의 지금 값 — 고객 자료 숫자만', {'num': True, 'fallback': 'blank'}) for k in rng(3)]
     + [(f'va{k}', 'C', f'{["성장", "효율", "ESG"][k]} 지표의 목표 — 고객 목표나 고른 사례의 결과로만', {'num': True, 'fallback': 'keyword'}) for k in rng(3)]
     + [(f'vu{k}', 'C', '단위', {'fallback': 'blank'}) for k in rng(3)]
     + [('ql', 'C', '메시지 출처 머리말(대표 메시지 · 신년사 등)'), ('qq', 'C', '고객사 대표 메시지 — 고객 자료 · 공개 발언 그대로(한 줄 15자 안팎 · 2줄 이내)', {'fallback': 'blank'})]
     + [(f'rx{r}', 'F', '구축 사례 머리말') for r in rng(2)] + [(f'rn{r}', 'K', f'고른 사례 {r + 1} 의 고객 이름') for r in rng(2)]
     + [(f'rv{r}', 'K', f'사례 {r + 1} 의 결과 숫자 — 사례 자료에 있는 것만', {'num': True, 'fallback': 'drop'}) for r in rng(2)]
     + [(f'ru{r}', 'K', '단위') for r in rng(2)] + [(f'rc{r}', 'K', f'사례 {r + 1} 결과의 지표 이름(6자 이내)') for r in rng(2)],
     [(f'vp{k}', 'HU', f'{["성장 · 영업", "효율 · 현장", "ESG · 시설"][k]} 가치를 체감하는 사람(역할이 보이는 차림)') for k in rng(3)]
     + [(f'rp{r}', 'KI', f'고른 사례 {r + 1} 의 현장 사진') for r in rng(2)],
     need=[{'src': 'K', 'cells': ['rv0', 'rv1'], 'min': 2, 'else': 'drop'}],
     flow={'cases': 2})

# ------------------------------------------------------------------ S3
spec('L_TOC_MI31', '운영 다섯 단계 가운데 아픈 두 단계(3 · 4번째)와 그 숫자, 현장 장면과 현장의 말', False,
     [(f'sn{k}', 'F', '단계 번호') for k in rng(5)]
     + [(f'sa{k}', 'A', f'운영 단계 {k + 1} 이름(6자 이내){" — 아픈 단계" if k in (2, 3) else ""}') for k in rng(5)]
     + [(f'sp{k}', 'C', f'단계 {k + 1} 의 아픔 한 마디(숫자가 적혀 있으면 그 숫자로, 10자 이내)') for k in (2, 3)]
     + [('ol', 'F', '머리말')]
     + [(f'a{k}v', 'C', f'운영 숫자 {k + 1} — 고객 자료의 숫자만', {'num': True, 'fallback': 'keyword'}) for k in rng(2)]
     + [(f'a{k}u', 'C', '단위', {'fallback': 'blank'}) for k in rng(2)] + [(f'a{k}c', 'C', f'운영 숫자 {k + 1} 이 뜻하는 것(16자 이내)') for k in rng(2)]
     + [('qt', 'C', '현장의 말 — 요구서 · 인터뷰에 있는 문장(따옴표 안, 22자 이내)', {'fallback': 'blank'}), ('qs', 'C', '말한 사람 — 현장 인터뷰 · 직무'), ('pc', 'F', '현장 사진 표시')]
     + ins('i', 2, '현장 시사점'),
     [('ph', 'I', 'Pain 단계가 일어나는 현장 사진'), ('cut', 'HF', '현장에서 기다리거나 쓰는 고객 · 이용자')])

spec('L_TOC_MI32', '핵심 Pain 하나를 원인 둘 · 하위 원인 넷으로 나누고, 한 해 영향 둘을 키워드로(셈할 값이 없으면 숫자를 쓰지 않음)', False,
     [('tl', 'F', 'Issue Tree'), ('rk', 'F', '핵심 Pain'), ('rn', 'A', '핵심 Pain 이름(8자 이내)'),
      ('rv', 'C', '핵심 Pain 의 숫자 — 고객 자료의 숫자만', {'num': True, 'fallback': 'keyword'}), ('ru', 'C', '단위', {'fallback': 'blank'})]
     + [(f'gt{i}', 'F', '원인 번호') for i in rng(2)] + [(f'gn{i}', 'A', f'원인 {i + 1}(8자 이내, 둘이 겹치지 않게)') for i in rng(2)]
     + [(f'gk{i}{j}', 'A', f'원인 {i + 1} 의 하위 원인 {j + 1}(12자 이내)') for i in rng(2) for j in rng(2)]
     + [('hl', 'F', '한 해 영향')]
     + [(f'iv{k}', 'X', f'한 해 영향 {k + 1} — 숫자는 쓰지 않습니다(셈할 값이 입력에 없음): 영향의 크기 · 방향을 말하는 키워드', {'num': True, 'fallback': 'keyword'}) for k in rng(2)]
     + [(f'iu{k}', 'X', '단위', {'fallback': 'blank'}) for k in rng(2)] + [(f'ic{k}', 'A', f'영향 {k + 1} 이름(10자 이내)') for k in rng(2)]
     + [('fm', 'X', '산식 — 셈한 값이 있을 때만(지금은 셈하지 않으므로 빈칸)', {'fallback': 'blank'})]
     + ins('i', 2, '우선 해결 과제'),
     [])

spec('L_TOC_MI33', '지금 방식(As-Is)과 바뀔 방식(To-Be)을 나란히, 핵심 지표 하나와 해결 원칙 셋', False,
     [('al', 'F', 'As-Is')] + [(f'a{k}', 'A', f'지금 방식 {k + 1}(14자 이내)') for k in rng(3)]
     + [('bl', 'F', 'To-Be')] + [(f'b{k}', 'P', f'바뀔 방식 {k + 1} — 고른 제품 · 솔루션이 하는 일(14자 이내)') for k in rng(3)]
     + [('kl', 'A', '핵심 지표 이름(8자 이내)'), ('kb', 'C', '지금 값 — 고객 숫자만', {'num': True, 'fallback': 'blank'}),
        ('ka', 'C', '목표 — 고객 목표나 사례 결과로만', {'num': True, 'fallback': 'keyword'}), ('ku', 'C', '단위', {'fallback': 'blank'})]
     + [(f'pl{k}', 'F', '해결 원칙') for k in rng(3)] + [(f'pt{k}', 'A', f'해결 원칙 {k + 1}(10자 이내)') for k in rng(3)]
     + [(f'ps{k}', 'A', f'원칙 {k + 1} 의 방법 한 줄(16자 이내)') for k in rng(3)],
     [('ap', 'I', '지금 방식이 보이는 현장 사진(흑백으로 보임)')])

# ------------------------------------------------------------------ S4
spec('L_TOC_MI41', '업계 도입률(지금 → 3년 뒤 전망)과 선도 기업이 갖춘 것 · 귀사에 없는 것', False,
     [('bl', 'R', '도입 지표 이름 — 근거의 지표 이름(무엇의 도입 · 어느 업계, 20자 이내)'),
      ('nl', 'F', '지금'), ('nv', 'R', '지금 도입률 — 감사 통과 수치만', {'num': True, 'fallback': 'drop'}), ('nu', 'R', '단위'),
      ('ll', 'F', '3년 뒤 전망'), ('lv', 'R', '전망 도입률 — 근거에 전망이 있을 때만', {'num': True, 'fallback': 'blank'}), ('lu', 'R', '단위', {'fallback': 'blank'}),
      ('cl', 'A', '비교 대상 머리말(선도 기업 n곳과 비교)')]
     + [(f'pc{k}', 'A', f'비교 대상 {k + 1} — 익명(Global A사 · 국내 OO사)') for k in rng(4)]
     + [('hl', 'A', '선도 기업이 갖춘 것 머리말'), ('hv', 'A', '선도 기업이 갖춘 것(8자 이내)'), ('xl', 'F', '귀사에 아직 없는 것'),
        ('xv', 'C', '귀사에 아직 없는 것 — 요구서의 현재 설비로(14자 이내)')]
     + ins('i', 3, '업계 시사점'),
     [('bc', 'PI', '업계가 도입한 제품과 같은 종류의 고른 제품 컷', 'bl')],
     need=[{'src': 'R', 'cells': ['nv'], 'min': 1, 'else': 'drop'}],
     research={'want': 'adoption', 'n': 1, 'about': '고객 업종에서 이 제안의 핵심 기기 · 솔루션(키오스크 · 사이니지 · 관제 등) 도입률과 전망 — 업계 전체 통계만',
               'map': {'bl': 'name', 'nv': 'value', 'nu': 'unit', 'lv': 'forecast_value', 'lu': 'forecast_unit'}})

spec('L_TOC_MI42', '비슷한 고객 세 곳의 배경 · 적용 · 전후 결과 — 고른 사례의 공식 자료만', True,
     [(f'cn{k}', 'K', f'사례 {k + 1} 고객 이름') for k in rng(3)] + [(f'cx{k}', 'F', '배경 머리말') for k in rng(3)]
     + [(f'cg{k}', 'K', f'사례 {k + 1} 의 배경(14자 이내)') for k in rng(3)]
     + [(f'ca{k}{j}', 'K', f'사례 {k + 1} 에 적용한 것 {j + 1}(제품 · 솔루션, 8자 이내)') for k in rng(3) for j in rng(2)]
     + [(f'ck{k}', 'K', f'사례 {k + 1} 결과 지표 이름') for k in rng(3)]
     + [(f'cw{k}', 'K', f'사례 {k + 1} 도입 전 값 — 사례 자료에 있을 때만', {'num': True, 'fallback': 'blank'}) for k in rng(3)]
     + [(f'cv{k}', 'K', f'사례 {k + 1} 도입 후 값(또는 개선률) — 사례 자료의 숫자만', {'num': True, 'fallback': 'drop'}) for k in rng(3)]
     + [(f'cu{k}', 'K', '단위') for k in rng(3)]
     + ins('i', 3, '공통 성공 요인'),
     [(f'cp{k}', 'KI', f'고른 사례 {k + 1} 의 현장 사진') for k in rng(3)],
     need=[{'src': 'K', 'cells': ['cv0', 'cv1', 'cv2'], 'min': 3, 'else': 'drop'}],
     flow={'cases': 3, 'element': '이 요소 = 사례 하나({entity}). 사례 자료에 있는 배경 · 적용 · 결과만 씁니다.'})

spec('L_TOC_MI43', '선도와 귀사의 격차 둘을 크게, 작은 격차 셋 · 우선순위 셋 · 단계별 따라잡기 둘', False,
     [('g1t', 'F', '격차 표시'), ('g1n', 'A', '가장 큰 격차 이름(8자 이내)'),
      ('g1v', 'A', '격차 점수 차 — 당사 진단 점수가 있을 때만(5점 만점)', {'num': True, 'fallback': 'blank'}), ('g1u', 'F', '점 차이'),
      ('g1ac', 'A', '선도 사진 이름(선도 · 무엇)'), ('g1bc', 'A', '귀사 사진 이름(귀사 · 지금 방식)'),
      ('g2t', 'F', '격차 표시'), ('g2n', 'A', '두 번째 격차 이름(8자 이내)'),
      ('g2v', 'A', '격차 점수 차 — 진단 점수가 있을 때만', {'num': True, 'fallback': 'blank'}), ('g2u', 'F', '점 차이'), ('sl', 'F', '머리말')]
     + [(f'sn{k}', 'A', f'격차가 작은 영역 {k + 1}(6자 이내)') for k in rng(3)] + [(f'ss{k}', 'A', f'영역 {k + 1} 상태(선도와 비슷 · 조금 뒤처짐)') for k in rng(3)]
     + [('pl', 'F', '머리말')] + [(f'pd{k}', 'F', '순위') for k in rng(3)] + [(f'pn{k}', 'A', f'우선순위 {k + 1} 영역(앞의 둘 = 큰 격차)') for k in rng(3)]
     + [(f'pi{k}', 'A', f'영역 {k + 1} 사업 영향(영향 높음 · 중간)') for k in rng(3)]
     + [('cl', 'F', '머리말')] + [(f'cs{k}', 'F', '단계') for k in rng(2)] + [(f'ct{k}', 'P', f'{k + 1}단계 따라잡기 — 고른 품목으로(16자 이내)') for k in rng(2)],
     [('g1a', 'I', '선도 기업의 모습 — 통합 관제 · 연결된 화면'), ('g1b', 'I', '귀사의 지금 모습(흑백)'), ('g2p', 'HU', '두 번째 격차를 겪는 이용자')])

# ------------------------------------------------------------------ S5
spec('L_TOC_MI51', '업종에 걸린 법 · 제도의 연혁 둘과 다가오는 기한 하나, 정책 둘과 지원 규모 — 감사 통과 근거만', False,
     [(f'md{k}', 'R', f'연혁 {k + 1} 날짜(YYYY.MM)') for k in rng(2)] + [(f'mt{k}', 'R', f'연혁 {k + 1} 법 · 제도 이름(12자 이내)') for k in rng(2)]
     + [(f'ml{k}', 'R', f'연혁 {k + 1} 내용 한 줄(16자 이내)') for k in rng(2)]
     + [('hl', 'F', '기한'), ('hd', 'R', '다가오는 기한(YYYY.MM)', {'num': True, 'fallback': 'drop'}), ('ht', 'R', '그 기한에 바뀌는 것(16자 이내)'), ('hs', 'R', '한 줄 설명(20자 이내)')]
     + [(f'p{k}l', 'R', f'정책 {k + 1} — 「정책 ① · 법 이름」') for k in rng(2)] + [(f'p{k}k', 'R', f'정책 {k + 1} 키워드(5자 이내)') for k in rng(2)]
     + [(f'p{k}s', 'R', f'정책 {k + 1} 이 요구하는 것 한 줄(18자 이내)') for k in rng(2)]
     + [('ul', 'R', '지원 규모 머리말'), ('uv', 'R', '지원 규모 숫자 — 근거에 있을 때만', {'num': True, 'fallback': 'keyword'}), ('uu', 'R', '단위', {'fallback': 'blank'}),
        ('us', 'R', '지원 사업 이름 한 줄')]
     + ins('i', 2, '정책 시사점'),
     [],
     need=[{'src': 'R', 'cells': ['hd', 'mt0'], 'min': 2, 'else': 'drop'}],
     research={'want': 'policy', 'n': 4, 'about': '고객 업종 · 제안 품목에 걸린 법 · 제도(시행일 · 의무 · 유예 기한 · 지원 사업) — 정부 · 공공기관 · 주요 언론의 확인된 날짜만',
               'map': {'md': 'date', 'mt': 'law', 'ml': 'statement', 'hd': 'deadline', 'ht': 'what', 'hs': 'statement'}})

spec('L_TOC_MI52', '법 · 제도의 요구 다섯 가운데 고객이 못 채운 둘 · 일부 둘 · 채운 하나와 대응 우선순위', False,
     [('ul', 'F', '미충족'), ('uc', 'X', '미충족 수 — 아래 미충족 요구 줄 가운데 쓴 줄의 수(코드가 셈)', {'num': True}), ('ut', 'X', '「/ n건」 — 쓴 요구 줄 모두의 수(코드가 셈)'),
      ('dl', 'R', '보완 기한 한 마디(▲ YYYY.MM … 전 보완)')]
     + [(f'mr{j}', 'A', f'미충족 요구 {j + 1}(14자 이내 — 5-1 의 법이 요구하는 것 가운데 고객이 아직 없는 것)') for j in rng(2)]
     + [(f'mc{j}', 'A', f'요구 {j + 1} 에 필요한 인증 · 조치(8자 이내)') for j in rng(2)] + [(f'mw{j}', 'R', f'요구 {j + 1} 의 근거 법 이름') for j in rng(2)]
     + [('ps', 'F', '부분'), ('pv', 'X', '부분 충족 수', {'num': True}), ('pu', 'F', '건')]
     + [(f'pr{j}', 'A', f'일부만 갖춘 요구 {j + 1}(10자 이내)') for j in rng(2)] + [(f'pw{j}', 'R', f'요구 {j + 1} 근거 법') for j in rng(2)]
     + [(f'pc{j}', 'P', f'요구 {j + 1} 를 채우는 인증 코드(CC · GS · KC 등 — 고른 제품의 인증)') for j in rng(2)]
     + [('fs', 'F', '충족'), ('fv', 'X', '충족 수', {'num': True}), ('fu', 'F', '건'), ('fr', 'A', '이미 채운 요구(10자 이내)'), ('fw', 'R', '근거 법'), ('fc', 'P', '인증 코드')]
     + ins('i', 3, '대응 우선순위', sub=True),
     [],
     need=[{'src': 'R', 'cells': ['mw0', 'mw1'], 'min': 1, 'else': 'drop'}],
     research={'want': 'policy', 'n': 3, 'about': '5-1 과 같은 법 · 제도의 요구 항목(장비 · 인증 · 기한)', 'map': {'mw': 'law', 'pw': 'law', 'fw': 'law', 'dl': 'deadline'}})

spec('L_TOC_MI53', '늦으면 생길 리스크(법정 제재 · 손실)와 먼저 하면 얻는 기회 셋, 지원사업 둘 · 당사 인증 넷', False,
     [('rl', 'F', '머리말')] + [(f'rk{k}', 'R', f'리스크 {k + 1} 이름(법정 제재 · 손실 — 16자 이내)') for k in rng(2)]
     + [(f'rv{k}', 'R', f'리스크 {k + 1} 숫자 — 법령 · 근거에 있는 값만', {'num': True, 'fallback': 'keyword'}) for k in rng(2)]
     + [(f'ru{k}', 'R', '단위', {'fallback': 'blank'}) for k in rng(2)]
     + [('r3l', 'A', '세 번째 리스크 이름'), ('r3k', 'A', '세 번째 리스크 키워드(4자 이내)'), ('ol', 'F', '머리말')]
     + [(f'od{k}', 'F', '번호') for k in rng(3)] + [(f'ok{k}', 'A', f'기회 {k + 1}(6자 이내)') for k in rng(3)] + [(f'os{k}', 'A', f'기회 {k + 1} 한 줄(16자 이내)') for k in rng(3)]
     + [('sl', 'F', '머리말')] + [(f'sn{k}', 'R', f'지원사업 {k + 1} 이름 — 근거에 있는 것만', {'fallback': 'blank'}) for k in rng(2)]
     + [(f'st{k}', 'R', f'지원사업 {k + 1} 구분(국비 · 지방비 · 규제 특례)', {'fallback': 'blank'}) for k in rng(2)]
     + [('cl', 'F', '머리말')] + [(f'cc{k}', 'P', f'당사 인증 {k + 1} 코드(고른 제품이 가진 KC · GS · CC 등)') for k in rng(4)]
     + [(f'cp{k}', 'P', f'인증 {k + 1} 이름') for k in rng(4)],
     [],
     research={'want': 'policy', 'n': 2, 'about': '5-1 의 법 · 제도를 어겼을 때의 제재(과태료 · 과징금 · 처벌 수준)와 쓸 수 있는 지원 사업',
               'map': {'rk': 'name', 'rv': 'value', 'ru': 'unit', 'sn': 'program', 'st': 'kind'}})

# ------------------------------------------------------------------ S6
spec('L_TOC_MI61', '이용자 구성 셋 · 행동 지표 · 기대 수준 둘 — 시장 근거(또는 고객 자료)의 숫자와 시사점', True,
     [('gl', 'A', '이용자 구성 머리말(End-user · 누구 구성)')] + [(f'gn{k}', 'A', f'이용자 유형 {k + 1}(4자 이내)') for k in rng(3)]
     + [(f'gs{k}', 'R', f'유형 {k + 1} 비중 — 근거 · 고객 자료의 % 만', {'num': True, 'fallback': 'blank'}) for k in rng(3)]
     + [('bl', 'R', '행동 지표 이름(10자 이내)'), ('bv', 'R', '행동 지표 값 — 감사 통과 수치만', {'num': True, 'fallback': 'keyword'}), ('bu', 'R', '단위', {'fallback': 'blank'}), ('el', 'F', '기대 수준')]
     + [(f'en{k}', 'R', f'기대 {k + 1} 이름(14자 이내)') for k in rng(2)]
     + [(f'ev{k}', 'R', f'기대 {k + 1} 값 — 감사 통과 수치만', {'num': True, 'fallback': 'keyword'}) for k in rng(2)]
     + [(f'eu{k}', 'R', '단위', {'fallback': 'blank'}) for k in rng(2)]
     + ins('i', 3, 'End-user 시사점'),
     [(f'gp{k}', 'HF', f'이용자 유형 {k + 1} 을 보여 주는 인물', f'gn{k}') for k in rng(3)] + [('ep', 'I', '이용자가 디지털 기기를 쓰는 장면')],
     need=[{'src': 'R', 'cells': ['bv', 'ev0', 'ev1'], 'min': 1, 'else': 'drop'}],
     research={'want': 'users', 'n': 3, 'about': '고객 업종 이용자(손님 · 환자 · 시민 · 학생 등)의 구성 · 디지털 이용 행동 · 기대 수준 — 조사 통계만',
               'map': {'bl': 'name', 'bv': 'value', 'bu': 'unit', 'en': 'name', 'ev': 'value', 'eu': 'unit'}})

spec('L_TOC_MI62', '이용 여정 다섯 단계 — 세 번째가 결정적 순간, 단계마다 행동 · Pain · DSS 기회(고른 품목)', False,
     [('mc', 'F', 'Moment of Truth'), ('ml', 'A', '결정적 순간 이름 — 「결정적 순간 · 03 단계 이름」'), ('mt', 'A', '결정적 순간이 중요한 이유 한 줄(20자 이내)'),
      ('mv', 'R', '그 순간의 영향 숫자 — 감사 통과 수치만', {'num': True, 'fallback': 'blank'}), ('mu', 'R', '단위', {'fallback': 'blank'}), ('mx', 'R', '그 숫자가 뜻하는 것(14자 이내)', {'fallback': 'blank'})]
     + [(f'h{k}', 'F', '열 머리') for k in rng(4)] + [(f'sn{k}', 'F', '단계 번호') for k in rng(5)]
     + [(f'sa{k}', 'A', f'여정 단계 {k + 1} 이름(6자 이내){" — 결정적 순간" if k == 2 else ""}') for k in rng(5)]
     + [(f'sb{k}', 'A', f'단계 {k + 1} 이용자 행동(10자 이내)') for k in rng(5)] + [('sp0', 'F', '첫 단계는 Pain 없음')]
     + [(f'sp{k}', 'C', f'단계 {k + 1} Pain(숫자가 적혀 있으면 그 숫자로, 10자 이내)') for k in range(1, 5)]
     + [(f'sc{k}', 'P', f'단계 {k + 1} 의 DSS 기회 — 고른 제품 · 솔루션 이름(10자 이내)') for k in rng(5)],
     [('mp', 'I', '결정적 순간이 일어나는 현장 사진(크게)')],
     # 근거 칸(그 순간의 영향 숫자)이 있는데 조사 단계가 없어 늘 비던 장(2026-12-14 검토) — 근거가 없으면 숫자 자리만 비고 장은 선다
     research={'want': 'moment', 'n': 1, 'about': '고객 업종 이용 여정의 결정적 순간(대기 · 주문 · 결제 · 안내)에서의 이탈 · 불만 · 이용 행동 수치 — 조사 통계만',
               'map': {'mv': 'value', 'mu': 'unit', 'mx': 'name'}})

spec('L_TOC_MI63', '경험 컨셉 한 줄과 핵심 경험 둘(고른 품목), 사례 성과 둘', False,
     [('cl', 'F', '경험 컨셉'), ('cc', 'A', '경험 컨셉 — 따옴표 안 한 구절(10자 이내)'), ('cs', 'A', '컨셉이 닿는 범위 한 줄(20자 이내)')]
     + [(f'et{k}', 'F', '핵심 경험 번호') for k in rng(2)] + [(f'en{k}', 'P', f'핵심 경험 {k + 1} — 고른 품목이 만드는 경험(10자 이내)') for k in rng(2)]
     + [(f'el{k}', 'P', f'경험 {k + 1} 을 만드는 방법 한 줄(24자 이내)') for k in rng(2)]
     + [('kl', 'K', '성과 머리말 — 「성과 · 사례 고객 이름」')]
     + [(f'kv{k}', 'K', f'사례 성과 {k + 1} — 사례 자료의 숫자만', {'num': True, 'fallback': 'drop'}) for k in rng(2)]
     + [(f'ku{k}', 'K', '단위') for k in rng(2)] + [(f'kc{k}', 'K', f'성과 {k + 1} 지표 이름(6자 이내)') for k in rng(2)],
     [('cp', 'HF', '새 경험을 쓰는 이용자(기기와 함께)')],
     need=[{'src': 'K', 'cells': ['kv0', 'kv1'], 'min': 2, 'else': 'drop'}],
     flow={'cases': 1})

# ------------------------------------------------------------------ S7
spec('L_TOC_MI71', '고객사 프로필 · 사업 구성 · 대표 사업장 · 최근 소식 — 모두 고객 자료(외부 검색에 고객 이름을 보내지 않음)', False,
     [('cn', 'C', '고객사 이름')]
     + [(f'fk{k}', 'C', f'프로필 항목 {k + 1} 이름(업종 · 설립 · 본사 · 대표 · 임직원 · 매출 — 공공은 기관 · 설치 · 소재 · 기관장 · 인원 · 예산)') for k in rng(6)]
     + [(f'fv{k}', 'C', f'프로필 항목 {k + 1} 값 — 고객 자료에 적힌 것만', {'fallback': 'blank'}) for k in rng(6)]
     + [('ml', 'C', '사업 구성 머리말')] + [(f'mv{k}', 'C', f'사업 분야 {k + 1} 비중 — 적힌 숫자만', {'num': True, 'fallback': 'blank'}) for k in rng(3)]
     + [(f'mu{k}', 'F', '%') for k in rng(3)] + [(f'mn{k}', 'C', f'사업 분야 {k + 1} 이름') for k in rng(3)]
     + [('sl', 'C', '대표 사업장 머리말(대표 사업장 · 무엇)')] + [(f'sn{k}', 'C', f'대표 사업장 {k + 1} 이름') for k in rng(3)]
     + [(f'sv{k}', 'C', f'사업장 {k + 1} 숫자 — 적힌 숫자만', {'num': True, 'fallback': 'drop'}) for k in rng(3)] + [(f'su{k}', 'C', '단위') for k in rng(3)]
     + [('nl', 'F', '최근 소식')] + [(f'nm{k}', 'C', f'소식 {k + 1} 시기(월 · 협력)') for k in rng(4)] + [(f'nt{k}', 'C', f'소식 {k + 1}(14자 이내 — 고객 자료에서)') for k in rng(4)]
     + [('il', 'F', '우리가 이해한 귀사'), ('iv', 'A', '우리가 이해한 귀사 — 정체성 문장(한 줄 11자 안팎 · 두 줄 이내)'), *[(f'ic{k}', 'A', f'귀사 키워드 {k + 1}(5자 이내)') for k in rng(3)]],
     [('ph', 'I', '고객사를 대표하는 사업장 · 사옥 사진')],
     need=[{'src': 'C', 'cells': ['sv0', 'sv1', 'sv2'], 'min': 3, 'else': 'drop'}])

for kind in ('A', 'B'):
    B = kind == 'B'
    n = 5 if B else 3
    cells = ([('kc', 'F', '유형 표시'), ('pn', 'C', '프로젝트 이름(고객사 · 사업장 · 신축/리모델링)')]
             + [(f'bl{k}', 'C', f'규모 지표 {k + 1} 이름(병상 · 층 · 개관 등)') for k in rng(3)]
             + [(f'bv{k}', 'C', f'규모 지표 {k + 1} 값 — 적힌 숫자만', {'num': True, 'fallback': 'drop'}) for k in rng(3)] + [(f'bu{k}', 'C', '단위') for k in rng(3)]
             + [('fa', 'C', '프로젝트 개요 한 줄(위치 · 시설 · 면적 · 사업비 — 적힌 것만)')]
             + [(f'st{k}', 'A' if k != 2 else 'F', f'추진 단계 {k + 1}{" (DSS 투입 — 고정)" if k == 2 else "(4자 이내)"}') for k in rng(4)]
             + [('zl', 'F', '이해관계자 맵')]
             + ([('zg1', 'F', '개발 단계'), ('zg2', 'F', '운영 단계')] if B else [(f'zg{k}', 'F', '조직 묶음(발주 · 사용 · 운영)') for k in rng(3)])
             + [(f'zn{k}', 'C', f'이해관계자 {k + 1}(조직 · 직무 — 요구서의 키맨, {6 if B else 10}자 이내)') for k in rng(n)]
             + [(f'zi{k}', 'A', f'이해관계자 {k + 1} 의 관심({7 if B else 8}자 이내)') for k in rng(n)]
             + [('gl', 'F', '사업 목표'), ('gv', 'C', '사업 목표 한 구절(요구서에서, 12자 이내)'), ('rl', 'F', '현장 요구')]
             + [(f'rc{k}', 'C', f'현장 요구 {k + 1}(요구서에서, 8자 이내)') for k in rng(3)]
             + [('ll', 'F', '입지 · 수요'), ('lv', 'C', '입지 · 수요 한 줄(적힌 것만)', {'fallback': 'blank'})]
             + ins('i', 2, '프로젝트 시사점'))
    spec('L_TOC_MI72' + kind, ('새로 짓는' if B else '운영 중인 자산을 바꾸는') + ' 프로젝트의 규모 · 단계 · 이해관계자 · 목표 — 프로젝트 정보는 요구서 그대로', False, cells,
         [(f'zp{k}', 'HU', f'이해관계자 {k + 1}(직무가 보이는 차림)', f'zn{k}') for k in rng(n)],
         need=[{'src': 'C', 'cells': ['bv0', 'bv1', 'bv2'], 'min': 3, 'else': 'drop'}])


# ------------------------------------------------------------------ 장별 흐름(관리자 「흐름」 기본값 · 서버가 따른다)
SETS = {'S1': ['L_TOC_MI11', 'L_TOC_MI12', 'L_TOC_MI13'], 'S2': ['L_TOC_MI21', 'L_TOC_MI22', 'L_TOC_MI23'], 'S3': ['L_TOC_MI31', 'L_TOC_MI32', 'L_TOC_MI33'],
        'S4': ['L_TOC_MI41', 'L_TOC_MI42', 'L_TOC_MI43'], 'S5': ['L_TOC_MI51', 'L_TOC_MI52', 'L_TOC_MI53'], 'S6': ['L_TOC_MI61', 'L_TOC_MI62', 'L_TOC_MI63'],
        'S7': ['L_TOC_MI71', 'L_TOC_MI72A', 'L_TOC_MI72B']}
SET_NAMES = {'S1': 'Outside-In 표준형', 'S2': '전략 정렬형', 'S3': 'Pain-point 진단형', 'S4': '벤치마크형', 'S5': '정책 · 규제형', 'S6': '고객경험 혁신형', 'S7': '프로파일형'}
SET_WHEN = {'S1': '처음 만나는 고객 · 기본', 'S2': 'C-level · 전사 전략 과제가 있을 때', 'S3': '현장 과제가 분명한 운영 개선', 'S4': '선도 사례 · 경쟁 비교가 필요할 때',
            'S5': '법 · 제도 기한이 걸린 업종(접근성 · 안전 · 탄소)', 'S6': '이용자 경험이 핵심인 공간', 'S7': '특정 고객 · 현장(신축 · 리모델링) 제안'}


# 숫자 줄 — (값 칸, 그 단위 칸, 그 숫자의 이름 칸[, 값이 비면 함께 비는 칸들]). 숫자 출처 확인(app/api/poc/mi_flow.py)이 이 관계로 본다:
#   · 값이 비면 단위도 비운다(고정 단위 「%」 · 「건」 · 「점 차이」 도 — 빈 숫자 옆에 단위만 남지 않게). 한 단위를 두 값이 나눠 쓰면 둘 다 비었을 때.
#   · 고객 숫자는 고객이 쓴 단위 · 그 숫자 곁의 말과 함께 선다(「320개 매장」 이 「연 매출 320 억 원」 으로 서지 않게).
def _r(k, value, unit=None, label=None, also=()):
    return (value.format(k=k), unit and unit.format(k=k), label and label.format(k=k), [a.format(k=k) for a in also])


ROWS = {
    'L_TOC_MI11': [_r(k, 'v{k}', 'u{k}', 'kw{k}') for k in rng(3)],
    'L_TOC_MI12': [_r(k, 'k{k}v', 'k{k}u', 'k{k}l', ['k{k}m']) for k in rng(4)] + [_r(k, 'pv{k}', 'pu{k}', 'pn{k}') for k in rng(3)],
    'L_TOC_MI23': [_r(k, 'vb{k}', 'vu{k}', 'vk{k}') for k in rng(3)] + [_r(k, 'va{k}', 'vu{k}', 'vk{k}') for k in rng(3)] + [_r(k, 'rv{k}', 'ru{k}', 'rc{k}') for k in rng(2)],
    'L_TOC_MI31': [_r(k, 'a{k}v', 'a{k}u', 'a{k}c') for k in rng(2)],
    'L_TOC_MI32': [_r(0, 'rv', 'ru', 'rn')] + [_r(k, 'iv{k}', 'iu{k}', 'ic{k}') for k in rng(2)],
    'L_TOC_MI33': [_r(0, 'kb', 'ku', 'kl'), _r(0, 'ka', 'ku', 'kl')],
    'L_TOC_MI41': [_r(0, 'nv', 'nu', 'bl'), _r(0, 'lv', 'lu')],
    'L_TOC_MI42': [_r(k, 'cv{k}', 'cu{k}', 'ck{k}', ['cw{k}']) for k in rng(3)],
    'L_TOC_MI43': [_r(0, 'g1v', 'g1u', 'g1n'), _r(0, 'g2v', 'g2u', 'g2n')],
    'L_TOC_MI51': [_r(0, 'uv', 'uu', 'us')],
    'L_TOC_MI52': [_r(0, 'pv', 'pu'), _r(0, 'fv', 'fu')],
    'L_TOC_MI53': [_r(k, 'rv{k}', 'ru{k}', 'rk{k}') for k in rng(2)],
    'L_TOC_MI61': [_r(0, 'bv', 'bu', 'bl')] + [_r(k, 'ev{k}', 'eu{k}', 'en{k}') for k in rng(2)] + [_r(k, 'gs{k}', None, 'gn{k}') for k in rng(3)],
    'L_TOC_MI62': [_r(0, 'mv', 'mu', 'mx')],
    'L_TOC_MI63': [_r(k, 'kv{k}', 'ku{k}', 'kc{k}') for k in rng(2)],
    'L_TOC_MI71': [_r(k, 'sv{k}', 'su{k}', 'sn{k}') for k in rng(3)] + [_r(k, 'mv{k}', 'mu{k}', 'mn{k}') for k in rng(3)],
    'L_TOC_MI72A': [_r(k, 'bv{k}', 'bu{k}', 'bl{k}') for k in rng(3)],
    'L_TOC_MI72B': [_r(k, 'bv{k}', 'bu{k}', 'bl{k}') for k in rng(3)],
}
# 값이 서야 서는 글 칸 짝(숫자가 아닌 것) — (값 칸, 그 이름 칸): 7-1 프로필 항목 값 ↔ 항목 이름, 소식 ↔ 시기
PAIRS = {'L_TOC_MI71': [(f'fv{k}', f'fk{k}') for k in rng(6)] + [(f'nt{k}', f'nm{k}') for k in rng(4)]}


def flow_of(fid, sp):
    """장별 흐름 — 입력 → (근거 조사 · 사례) → 문구 → 숫자 출처 확인 → 사진 · 인물 → 검수 → 잠금 → 최종 점검"""
    srcs = {c[1] for c in sp['cells']}; imgs = {i[1] for i in sp['imgs']}; follows = any(len(i) > 3 for i in sp['imgs'])
    rules = []
    if 'C' in srcs: rules.append('고객 숫자는 요구서 · 고객 자료에 적힌 값만(같은 단위)')
    if 'R' in srcs: rules.append('시장 수치 · 법 · 날짜는 조사 단계가 잠근 근거 값만 — 바꾸지 않음')
    if 'K' in srcs: rules.append('사례 칸은 고른 사례의 공식 자료만')
    if 'P' in srcs: rules.append('제품 · 솔루션은 고른 것의 이름 · 기능만(모델 코드 대신 표식)')
    head = f"‘{sp['name']}’ 장 — 이 장이 말할 것: “{sp['say']}”."
    write = head + ' ' + ' · '.join(rules) + ('. ' if rules else '') + '숫자를 못 채운 칸은 그 칸의 대체 모양(짧은 키워드 · 빈칸)을 따르고 지어내지 않습니다.'
    nodes = [{'id': 'collect', 'module': 'collect'}]
    if 'K' in srcs or 'P' in srcs or 'S' in srcs: nodes.append({'id': 'bind', 'module': 'bind'})
    if sp.get('research'):
        r = sp['research']
        nodes.append({'id': 'research', 'module': 'research', 'prompt': f"찾을 근거: {r['about']}. 고객사 이름 · 요구서 문장은 검색어에 넣지 않습니다. "
                      f"원문 대조 · 감사(업계 전체 범위)를 통과한 값만 {r['n']}개까지 골라 칸에 잠급니다."})
    if sp['split']:
        nodes.append({'id': 'split', 'module': 'split'})
        nodes.append({'id': 'element', 'module': 'element', 'prompt': (sp.get('flow') or {}).get('element') or '이 요소 = {entity}. 요소 안 칸만 씁니다.'})
        nodes.append({'id': 'merge', 'module': 'merge', 'prompt': write})
    else:
        nodes.append({'id': 'write', 'module': 'write', 'prompt': write})
    nodes.append({'id': 'shorten', 'module': 'shorten'})
    nodes.append({'id': 'figures', 'module': 'figures', 'prompt': ' · '.join(
        [f"{', '.join(n_['cells'])} 가운데 {n_['min']}칸 이상이 출처({SRC[n_['src']]})로 서야 장을 씀" for n_ in sp['need']] or ['장 최소 조건 없음'])})
    if imgs:
        pic = []   # (인물 · 제품 컷은 모델이 고르지 않는다 — app/api/poc/mi_flow.py picture_slots)
        if imgs & {'I', 'KI'}: pic.append('업종 · 공간 사진은 칸 옆 글이 말하는 장면(남의 상표 · 실제 명소 없이, 덱 안에서 겹치지 않게)')
        if imgs & set(BODY_OF): pic.append('인물 칸은 사진 칸과 따로 — 역할이 차림 · 소품으로 보이는 배경 없는 인물만, ' + ' · '.join(
            f"{SRC[k].split(' · ')[1]} 칸에는 {SRC[k].split(' · ')[1]} 인물" for k in ('HF', 'HU') if k in imgs) + '(사진 · 사물로 바꾸지 않음)'
            + ('. 곁의 글이 말하는 사람(이해관계자 · 이용자 유형)에 맞는 인물을 인물 목록의 역할로 코드가 고른다' if follows and imgs & set(BODY_OF) else ''))
        if 'PI' in imgs: pic.append('제품 컷은 고른 제품의 공식 컷' + (' — 곁의 글이 말하는 종류의 제품' if follows else ''))
        nodes.append({'id': 'pictures', 'module': 'pictures', 'prompt': '. '.join(pic) + '.'})
    nodes += [{'id': 'verify', 'module': 'verify'}, {'id': 'lock', 'module': 'lock'}, {'id': 'final', 'module': 'final'}]
    return nodes


# 고객 숫자 줄(앱 sample-adapt.js · toc_templates.js customerFigureRows) — value: 숫자 칸 이름, text: 함께 비우는 글 칸, core: 장을 세우는 줄 · need: 남아야 할 core 줄 수
FIGURE_ROWS = {
    'L_TOC_MI12': {'need': 4, 'rows': [{'value': f'k{k}v', 'text': [f'k{k}u', f'k{k}m'], 'img': [], 'core': True} for k in range(4)]
                   + [{'value': f'pv{k}', 'text': [f'pu{k}'], 'img': [], 'core': False} for k in range(3)]},
    'L_TOC_MI13': {'need': 0, 'rows': [{'value': 'ov4', 'text': [], 'img': [], 'core': False}]},
    'L_TOC_MI23': {'need': 0, 'rows': [{'value': f'vb{k}', 'text': [], 'img': [], 'core': False} for k in range(3)]},
    'L_TOC_MI31': {'need': 2, 'rows': [{'value': f'a{k}v', 'text': [f'a{k}u'], 'img': [], 'core': True} for k in range(2)]},
    'L_TOC_MI32': {'need': 1, 'rows': [{'value': 'rv', 'text': ['ru'], 'img': [], 'core': True}] + [{'value': f'iv{k}', 'text': [f'iu{k}'], 'img': [], 'core': False} for k in range(2)]
                   + [{'value': 'fm', 'text': [], 'img': [], 'core': False}]},
    'L_TOC_MI33': {'need': 0, 'rows': [{'value': 'kb', 'text': [], 'img': [], 'core': False}]},
    'L_TOC_MI71': {'need': 3, 'rows': [{'value': f'sv{k}', 'text': [f'su{k}'], 'img': [], 'core': True} for k in range(3)]
                   + [{'value': f'mv{k}', 'text': [f'mu{k}'], 'img': [], 'core': False} for k in range(3)]},
    'L_TOC_MI72A': {'need': 3, 'rows': [{'value': f'bv{k}', 'text': [f'bu{k}'], 'img': [], 'core': True} for k in range(3)]},
    'L_TOC_MI72B': {'need': 3, 'rows': [{'value': f'bv{k}', 'text': [f'bu{k}'], 'img': [], 'core': True} for k in range(3)]},
}


def unit_like(nm, named):
    """숫자 칸 nm 옆에 단위 칸이 있는가(v0 → u0 · nv → nu · k0v → k0u · va0 → vu0) — 숫자 줄(ROWS)에서 빠뜨린 줄을 찾는 데만 쓴다"""
    m = re.fullmatch(r'v[ab](\d)', nm)
    if m and f'vu{m.group(1)}' in named: return True
    return any(nm[i] == 'v' and (nm[:i] + 'u' + nm[i + 1:]) in named for i in range(len(nm)))


CERT_CELL = re.compile(r'^(cc|pc|fc|cp)\d?$')


def blank_ok(nm, v):
    """비어도 되는 칸 — 출처가 없으면 비우는 것이 그 칸의 약속(고객 입력 · 「없으면 빈칸」 대체 · 사례에 없는 값 · 인증). 칸 설계의 역할에 「(없으면 빈칸)」이
    붙어 글 쓰는 모델도, 최종 점검도 빈 칸을 결함으로 보지 않는다 — 붙지 않으면 최종 점검이 빈 칸을 모델에게 채우게 한다(2026-12-14 검토)."""
    if v.get('fallback') == 'keyword': return False                       # 숫자가 없으면 키워드를 쓰는 칸
    return v.get('fallback') == 'blank' or v['src'] == 'C' or (v['src'] == 'K' and bool(v.get('num'))) or (v['src'] == 'P' and bool(CERT_CELL.match(nm)))


def capacity():
    """칸의 실측 용량(app/api/layout_capacity.py · app/data/layout_capacity.json — build/toc/mi_capacity.mjs 가 잰다). 패키지를 들이지 않고 그 파일만 읽는다."""
    import importlib.util
    spec_ = importlib.util.spec_from_file_location('layout_capacity', os.path.join(ROOT, 'app/api/layout_capacity.py'))
    mod = importlib.util.module_from_spec(spec_); spec_.loader.exec_module(mod)
    return mod


HINT = re.compile(r'(\d+)자 (이내|안팎)')


def main():
    import layouts
    M, Hs, S = layouts.build()
    meta = {m['f']: m for m in M}
    cap = capacity()
    clamped = []
    out, modes_lines, cells_entries = {}, {}, {}
    for fid, sp in SPECS.items():
        sp['name'] = meta[fid]['name']
        T, I = S[fid]['t'], S[fid]['img']
        named = {}
        for c in sp['cells']:
            nm, src, role = c[:3]; opt = c[3] if len(c) > 3 else {}
            if nm not in T: raise SystemExit(f'{fid}: 칸 이름 {nm} 이 장에 없음')
            # 역할의 「N자 이내」는 그 칸의 실측 한도를 넘지 않는다 — 쓰는 모델이 읽는 안내와 코드의 한도가 서로 다른 숫자가 되지 않게(잰 값이 있을 때)
            room = cap.budget(fid, T[nm], num=bool(opt.get('num'))) if src not in ('F', 'S') else None
            if room is not None and any(int(m.group(1)) > room for m in HINT.finditer(role)):
                clamped.append(f'{fid[6:]}.{nm}')
                role = HINT.sub(lambda m: f'{min(int(m.group(1)), room)}자 {m.group(2)}', role)
            named[nm] = {'i': T[nm], 'src': src, 'role': role, **opt}
        missing = sorted(set(T) - set(named))
        if missing: raise SystemExit(f'{fid}: 명세에 없는 칸 {missing}')
        imgs = {}
        # 장이 그린 인물 칸 종류(data-body) — 명세의 출처(HF 전신 · HU 상반신)와 같아야 한다
        drawn = {int(m.group(1)): m.group(2) for m in re.finditer(r'data-slot="Person" data-img="(\d+)" data-kind="person" data-body="(full|upper)"', Hs[fid])}
        if len(drawn) != len(re.findall(r'data-kind="person"', Hs[fid])): raise SystemExit(f'{fid}: 인물 칸은 data-slot="Person" · data-body 를 함께 갖는다')
        for nm, src, hint, *of in sp['imgs']:
            if nm not in I: raise SystemExit(f'{fid}: 그림 이름 {nm} 이 장에 없음')
            body = BODY_OF.get(src)
            if drawn.get(I[nm]) != body: raise SystemExit(f'{fid} {nm}: 명세는 {SRC[src]}, 장은 {drawn.get(I[nm]) or "사진 칸"}')
            if of and of[0] not in named: raise SystemExit(f'{fid} {nm}: 따르는 글 칸 {of[0]} 이 장에 없음')
            # of: 이 그림이 따르는 글 칸 — 인물은 그 칸이 말하는 사람(이해관계자 · 이용자 유형), 제품 컷은 그 칸이 말하는 종류의 고른 제품
            imgs[nm] = {'i': I[nm], 'src': src, 'hint': hint, **({'body': body} if body else {}), **({'of': of[0]} if of else {})}
            if body:
                want, near = WANT[fid][nm]
                if [c for c in near if c not in named]: raise SystemExit(f'{fid} {nm}: 곁의 글 칸 {near} 이 장에 없음')
                # box: 장에 그려진 칸 크기(가로 · 세로 px) — 폭이 넓은 무리를 좁은 칸에 고르지 않게
                m = re.search(r'<div style="([^"]*)" data-slot="Person" data-img="%d"' % I[nm], Hs[fid])
                wh = [int(float(re.search(r'(?:^|;)\s*%s:\s*([\d.]+)px' % k, m.group(1)).group(1))) for k in ('width', 'height')]
                imgs[nm].update(want=want, near=near, box=wh)
        if {nm for nm, v in imgs.items() if v.get('body')} != set(WANT.get(fid, {})): raise SystemExit(f'{fid}: WANT 와 인물 칸이 다름')
        if set(I) - set(imgs): raise SystemExit(f'{fid}: 명세에 없는 그림 {sorted(set(I) - set(imgs))}')
        # 칸 역할의 「칸 이름」 → 「칸 N」
        for v in named.values():
            v['role'] = v['role']
        rows = []
        for value, unit, label, also in ROWS.get(fid, []):
            for nm in [value, unit, label, *also]:
                if nm and nm not in named: raise SystemExit(f'{fid}: 숫자 줄의 칸 {nm} 이 장에 없음')
            if not named[value].get('num'): raise SystemExit(f'{fid}: 숫자 줄의 값 칸 {value} 은 숫자 칸이어야 한다')
            rows.append({'value': value, 'unit': unit, 'label': label, 'with': also})
        loose = sorted(nm for nm, v in named.items() if v.get('num') and nm not in {r['value'] for r in rows} and unit_like(nm, named))
        if loose: raise SystemExit(f'{fid}: 단위 칸이 있는 숫자 칸인데 숫자 줄에 없음 {loose}')
        pairs = [{'value': a, 'label': b} for a, b in PAIRS.get(fid, [])]
        for pr_ in pairs:
            if pr_['value'] not in named or pr_['label'] not in named: raise SystemExit(f'{fid}: 짝 {pr_} 의 칸이 장에 없음')
        sp_out = {'set': next(k for k, v in SETS.items() if fid in v) if fid != 'L_TOC_MI11K' else 'S1', 'name': sp['name'], 'say': sp['say'], 'split': sp['split'],
                  'cells': {nm: v for nm, v in named.items()}, 'imgs': imgs, 'rows': rows, 'pairs': pairs,
                  'need': [{**n_, 'idx': [T[c] for c in n_['cells']]} for n_ in sp['need']], 'research': sp['research'], 'alt': sp['alt'],
                  'cases': (sp.get('flow') or {}).get('cases', 0), 'flow': flow_of(fid, sp)}
        out[fid] = sp_out
        # 칸 모드 — 고정 · 눈썹 · 사례 · 제품(솔루션) / 그림: 사례 · 제품 · 인물(AI 가 사진으로 바꾸지 않는다 — 같은 종류의 인물 자산으로만)
        mode = {'section': [], 'fixed': [], 'case': [], 'product': [], 'solution': []}
        for nm, v in named.items():
            if v['src'] == 'S': mode['section'].append(v['i'])
            elif v['src'] == 'F' or nm == 'src': mode['fixed'].append(v['i'])   # 출처 줄(X)은 코드가 쓴다 — 모델에게 보내지 않는다(서버 · 앱 채우기 모두)
            elif v['src'] == 'K': mode['case'].append(v['i'])
            elif v['src'] == 'P' and re.match(r'^(cc|pc|fc)\d?$', nm): mode['product'].append(v['i'])
            elif v['src'] == 'P': mode['solution'].append(v['i'])
        line = {k: sorted(v) for k, v in mode.items() if v}
        img = {}
        for nm, v in imgs.items():
            if v['src'] == 'KI': img.setdefault('case', []).append(v['i'])
            elif v['src'] == 'PI': img.setdefault('product', []).append(v['i'])
            elif v['src'] in BODY_OF: img.setdefault('person', []).append(v['i'])
        if img: line['img'] = {k: sorted(v) for k, v in img.items()}
        n_ai = sum(1 for v in named.values() if v['src'] not in ('F', 'S'))
        line['lock'] = 'ai' if n_ai / max(1, len(named)) > 0.2 else 'mostly'
        modes_lines[fid] = line
        # 칸 설계 — 고정은 keep, 숫자는 num, 나머지는 역할
        cells = {}
        for nm, v in named.items():
            if v['src'] in ('S',): continue
            if v['src'] == 'F': cells[str(v['i'])] = {'role': v['role'], 'keep': True}; continue
            role = v['role'] + {'C': ' · 고객 자료에 없는 숫자 · 사실은 쓰지 않음', 'R': ' · 조사 단계가 잠근 값을 그대로', 'K': ' · 고른 사례 자료만',
                                'P': ' · 고른 제품 · 솔루션만', 'X': ' · 코드가 채움', 'A': ''}[v['src']]
            if v.get('fallback') == 'keyword': role += ' (숫자가 없으면 2–5자 키워드)'
            elif blank_ok(nm, v) and '없으면 빈칸' not in role: role += ' (없으면 빈칸)'
            cells[str(v['i'])] = {'role': role, **({'num': True} if v.get('num') else {})}
        cells_entries[fid] = {'cells': dict(sorted(cells.items(), key=lambda kv: int(kv[0]))), 'say': sp['say'], 'split': sp['split']}
    mi_doc = {'version': 1, 'note': '시장 분석 (MI) 표준 7세트 — build/toc/mi_spec.py 가 만든다(손으로 고치지 않는다)', 'sources': SRC, 'fallbacks': FB,
              'sets': [{'id': k, 'name': f'SET {k[1]} · {SET_NAMES[k]}', 'short': SET_NAMES[k], 'when': SET_WHEN[k], 'layouts': v} for k, v in SETS.items()],
              'layouts': out}
    json.dump(mi_doc, open(os.path.join(ROOT, 'app/data/mi_layouts.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    # 앱(toc_templates.js) · 관리자가 읽는 작은 판 — 세트 · 장 이름 · 고객 숫자 줄(샘플을 다른 고객으로 옮길 때 적히지 않은 숫자를 줄째 걷는다)
    kinds = {}
    for fid, sp in out.items():
        k = 'mi' + fid[len('L_TOC_MI'):].lower()
        kinds[k] = {'f': fid, 'name': sp['name'], 'topic': meta[fid]['name'].split(' · ', 1)[1].split(' · ')[0], 'set': sp['set']}
    # 샘플을 다른 고객의 제안서로 옮길 때(앱 proposal-chat/sample-adapt.js): 고객 사실 칸(C — 이름 · 머리말 · 단위 칸 빼고)은 요구사항에 없으면 비우고,
    # AI 작성 칸(A — 제목 · 시사점 …)은 새 고객의 요구사항으로 다시 쓴다
    label = re.compile(r'머리말|단위|이름')
    cells = {fid: {'c': sorted(v['i'] for v in sp['cells'].values() if v['src'] == 'C' and not v.get('num') and not label.search(v['role'])),
                   'a': sorted(v['i'] for v in sp['cells'].values() if v['src'] == 'A')} for fid, sp in out.items()}
    app_doc = {'note': 'build/toc/mi_spec.py 가 만든다 — 시장 분석 (MI) 표준 7세트(세트 · 장 · 고객 숫자 줄 · 샘플을 옮길 때 다시 볼 칸)',
               'sets': [{'id': k.lower(), 'name': f'SET {k[1]} · {SET_NAMES[k]}', 'short': SET_NAMES[k], 'when': SET_WHEN[k],
                         'kinds': ['mi' + f[len('L_TOC_MI'):].lower() for f in v if not f.endswith(('A', 'B'))] + (['mi72'] if k == 'S7' else [])} for k, v in SETS.items()],
               'kinds': kinds, 'figures': FIGURE_ROWS, 'cells': cells}
    open(os.path.join(ROOT, 'app/web/src/domain/templates/mi_sets.json'), 'w', encoding='utf-8').write(json.dumps(app_doc, ensure_ascii=False, indent=1) + '\n')
    # slot_modes.json — MI 줄만 바꾸거나 더한다(다른 줄 · 다른 세션의 줄은 건드리지 않는다)
    p = os.path.join(ROOT, 'app/web/src/domain/templates/slot_modes.json')
    txt = open(p, encoding='utf-8').read()
    for fid, line in modes_lines.items():
        new = f'"{fid}":' + json.dumps(line, ensure_ascii=False, separators=(',', ':')) + ','
        m = re.search(r'^"' + re.escape(fid) + r'":\{.*\},?$', txt, re.M)
        if m: txt = txt[:m.start()] + new + txt[m.end():] if m.group(0).endswith(',') else txt[:m.start()] + new[:-1] + txt[m.end():]
        else:
            anchor = re.search(r'^"L_TOC_[A-Z0-9_]+":\{.*\},$', txt, re.M)
            txt = txt[:anchor.start()] + new + '\n' + txt[anchor.start():]
    json.loads(txt)
    open(p, 'w', encoding='utf-8').write(txt)
    # layout_cells.json — MI 항목만
    p = os.path.join(ROOT, 'app/data/layout_cells.json')
    lc = json.load(open(p, encoding='utf-8'))
    for fid, e in cells_entries.items(): lc[fid] = e
    open(p, 'w', encoding='utf-8').write(json.dumps(lc, ensure_ascii=False, indent=1) + '\n')
    print('mi_layouts', len(out), '· slot_modes', len(modes_lines), '· layout_cells', len(cells_entries),
          '· 실측 한도에 맞춰 줄인 글자 수 안내', len(clamped), ' '.join(clamped[:20]))


if __name__ == '__main__':
    main()
