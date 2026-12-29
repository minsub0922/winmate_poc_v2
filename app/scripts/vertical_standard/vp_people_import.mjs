// 가치 제안 (VP) 상세 장의 BEFORE · AFTER 사람 — 연출 컷 · 업종 × 제품/솔루션 사례 · 표준 덱 배치를 저장소로 들여온다.
//
//   사용자 지시
//     2026-12-14 "before / after 가 단순히 표정만 바뀌는게 아니라 각 워딩에 맞는 상황 연출이 중요해" · "이미지는 실사 이미지야" · 그림 생성 서비스 · 내려받은 모델을 쓰지 않는다
//     2026-12-20 "이미지 사이즈가 극단적으로 작은 것들이 있는데 유사하게 맞춰야해"
//     2026-12-24 "억지스럽게 제품이나 판낼 등을 억지로 넣지마 … 인물의 연출만 있으면돼 … 연출이라는건 exact match 가 아니라 seamless match 면 돼"
//     2026-12-28 "어색하게 서로 다른 asset 을 합쳐서 표현하는게 있는데 다빼. 하나의 에셋으로만 표현하게해. 그리고 업종별 제품,솔루션 별 더 다양하게 케이스 나눠서 최대한 만들어내봐."
//     2026-12-29 "사람이 꼭 하나여야 하는게 아니라 서로다른 asset 을 단순 합성한 느낌이 나는것만 정리해야해"
//   → 한 사람 컷 = 스튜디오 사진 한 장(base)에 옷 색 · 방향만 바꾼 차림. 얼굴 · 물건을 옮겨 붙인 컷은 없다.
//     둘 이상 나오는 컷은 함께 찍힌 사진(couple · baby · selfie)이거나, 서로 보고 같은 일을 하는 두 사람(base 에 + — 동료 · 부부 · 휴대폰을 함께 보는 친구 · 엄마와 아이)이다.
//     뒤의 것은 눈가림 시험(진짜 단체 사진과 섞어 새 검토자가 점수)에서 붙인 느낌이 없던 유형만, 도입 뒤(AFTER)에만 세운다(작업 폴더 r15/pairs15.mjs).
//   → 문장과 부딪치는 자세(rules) — 더위에 외투 · 큰 화면 앞에서 휴대폰 · 카페가 아닌 곳의 바리스타 … 는 사례에도, 새 문장에도 세우지 않는다(app/api/vp_people.py clash).
//   → 사례 = 업종 44 × 그 업종의 공간에 놓는 제품/솔루션마다 전 · 후 문장 한두 쌍과 그 문장에 세운 컷. 표준 덱 264줄 · 핵심 메시지 127줄도 사례다.
//
//   만드는 곳(저장소 밖 작업 폴더): VP_LAB(기본 ../winmatev2-vp-lab) — r15/export.json · r15/out/upper/<id>.webp (r15/export15.mjs)
//   이 스크립트가 쓰는 저장소 파일:
//     app/web/public/assets/vp/people/upper/<id>.webp          연출 컷(상반신 · 배경 없음) — 표에 없는 그림은 지운다
//     app/data/vp_people.json                                 컷 목록 + 상황 사전 + 사례 문장의 본보기 — 서버가 고를 때 쓴다(app/api/vp_people.py)
//     app/web/src/domain/templates/vp_people.json             화면용(인물 고르기 팝업): 컷 목록 · 상황 이름 · 업종 이름만
//     app/web/src/domain/templates/vp_cases.json              화면용(관리자 「전체 파트」 가치 제안 카드의 사례): 업종 × 제품/솔루션마다 문장과 컷
//     app/scripts/vertical_standard/vp_people_rows.json        표준 덱 44종의 줄마다 고른 컷(build.py 가 그대로 넣는다)
//
//   node app/scripts/vertical_standard/vp_people_import.mjs            작업 폴더에서 들여온다
//   node app/scripts/vertical_standard/vp_people_import.mjs --check    저장소 파일끼리 맞는지만 본다(작업 폴더 없이)
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const LAB = path.resolve(process.env.VP_LAB || path.join(ROOT, '..', 'winmatev2-vp-lab'));
const DIR = '/assets/vp/people/upper/';
const PUB = path.join(ROOT, 'app/web/public');
const T = path.join(ROOT, 'app/web/src/domain/templates');
const FILE = { data: path.join(ROOT, 'app/data/vp_people.json'), app: path.join(T, 'vp_people.json'), cases: path.join(T, 'vp_cases.json'), rows: path.join(ROOT, 'app/scripts/vertical_standard/vp_people_rows.json'), space: path.join(ROOT, 'app/data/vertical_space_product.json') };

// 상황(그림에 보이는 동작) · 역할 · 업종 묶음의 이름
const STAGES = { wait: '앉아서 · 서서 기다림', ticket: '번호표 · 종이를 들고 갸웃', arrive: '걸어 들어옴', luggage: '캐리어를 끌고 도착', seek: '길 · 정보를 찾음', ask: '상담 · 문의', kiosk: '화면을 눌러 주문 · 접수', look: '화면 · 무대를 바라봄', phone: '휴대폰으로 확인', rest: '편히 쉼', enjoy: '즐김 · 환호 · 인증', shop: '쇼핑', drink: '음료 · 간식을 받아 듦', home: '장보기 · 집안일', visit: '선물을 들고 방문', family: '가족과 함께', board: '매장 정비', clip: '종이에 수기 기록', box: '상자 · 기기 운반', tray: '조리 · 주방 일', patrol: '현장을 돌며 점검', radio: '무전 · 통화', tablet: '태블릿으로 확인 · 기록', laptop: '노트북 업무', worry: '곤란해함', serve: '응대 · 서빙', guide: '방향 안내', lecture: '강의 · 발표', meet: '회의 · 함께 모임', fix: '수리 · 점검 출동', scan: '단말로 현장 작업', care: '돌봄 · 간호', commute: '출근 · 퇴근 · 이동' };
const ROLES = { 'c.diner': ['식음 매장 손님', 'cust'], 'c.shopper': ['쇼핑 고객', 'cust'], 'c.user': ['시설 이용자', 'cust'], 'c.sport': ['운동 · 레저 이용자', 'cust'], 'c.salon': ['뷰티 고객', 'cust'], 'c.guest': ['투숙객', 'cust'], 'c.visitor': ['방문객 · 관람객', 'cust'], 'c.fan': ['관중 · 관객', 'cust'], 'c.passerby': ['보행자', 'cust'], 'c.resident': ['입주민', 'cust'], 'c.senior': ['어르신', 'cust'], 'c.student': ['학생', 'cust'], 'c.parent': ['학부모 · 보호자', 'cust'], 'c.citizen': ['민원인', 'cust'], 'c.passenger': ['승객', 'cust'], 'c.patient': ['환자 · 내원객', 'cust'], 'c.bank': ['금융 고객', 'cust'],
  's.store': ['매장 직원', 'staff'], 's.barista': ['카페 직원', 'staff'], 's.owner': ['점주 · 점장', 'staff'], 's.server': ['홀 · 서빙 직원', 'staff'], 's.chef': ['조리사', 'staff'], 's.stylist': ['미용사 · 뷰티 직원', 'staff'], 's.hotel': ['호텔 직원', 'staff'], 's.guide': ['안내 · 운영 스태프', 'staff'], 's.trainer': ['트레이너', 'staff'], 's.teacher': ['교사 · 강사', 'pro'], 's.nurse': ['간호 · 요양 인력', 'pro'], 's.doctor': ['의사', 'pro'], 's.bank': ['행원', 'pro'], 's.officer': ['공공 직원', 'pro'],
  'o.worker': ['사무직 직원', 'office'], 'm.hq': ['본사 · 운영 담당자', 'office'], 'm.fac': ['시설 · 설비 관리자', 'office'], 'm.it': ['IT 담당자', 'office'], 'm.control': ['관제 요원', 'office'], 'e.consult': ['상담 · 컨설팅 직원', 'office'], 'f.worker': ['생산 · 현장 근무자', 'field'], 'f.lead': ['현장 · 안전 관리자', 'field'], 'f.logi': ['물류 작업자', 'field'], 'f.tech': ['정비 · 점검 기사', 'field'], 'e.service': ['서비스 엔지니어', 'field'] };
const GROUPS = { cust: '고객 · 이용자', staff: '매장 · 시설 직원', pro: '전문직', office: '사무 · 관리', field: '현장 · 기술' };
const INDS = { FB: '식음', RT: '리테일', SV: '생활 서비스', HT: '숙박', TP: '테마파크 · 전시', VN: '경기장 · 공연 · 집회', AD: '옥외 광고', OF: '오피스', RS: '주거', ID: '인테리어', ED: '교육', PB: '공공 · 교통', MD: '의료', MF: '제조 · 물류', FN: '금융', OE: '통신 매장' };
const GROUP_OF = { fb: 'FB', rt: 'RT', sv: 'SV', ht: 'HT', tp: 'TP', vn: 'VN', sf: 'VN', rg: 'VN', mb: 'VN', ad: 'AD', of: 'OF', rs: 'RS', id: 'ID', ed: 'ED', pb: 'PB', mi: 'PB', md: 'MD', mf: 'MF', fn: 'FN', oe: 'OE' };
// '기다리지 않는다'는 문장에 기다리는 그림을 올리지 않는다 — [문장에 이 말이 있으면, 주된 상황이 이 가운데 하나인 컷은 뺀다] (AFTER 문장에만)
const NEVER = { A: [['기다리지 않|대기 없이|헤매지 않|헛걸음 없이|줄 서기 전|호출 없이|줄 서지 않', ['wait', 'ticket', 'seek', 'worry']]] };
// 문장에 소품 · 동작이 바로 적혀 있으면 그 상황을 맨 앞에 둔다. CUES = 주어가 없는 문장에서 그 낱말이 누구의 동작인지(손님 쪽 | 직원 쪽) — 서버가 그 업종의 흔한 역할로 푼다.
const CUES = { cust: ['wait', 'ticket', 'kiosk', 'look', 'ask', 'worry', 'home', 'luggage', 'enjoy', 'rest', 'phone'], staff: ['clip', 'box', 'tablet', 'laptop', 'patrol', 'fix', 'radio', 'meet'] };
const WORDS = [['wait', '줄이 길|줄이 깁|줄을 섭|줄을 서(?!지)|줄에서|몰리|몰려|붐빕|붐벼|붐비|기다립|기다리(?!지 않)'], ['ticket', '번호표|전단|안내문|브로슈어|고지서를 받|책자로 찾|잡지'], ['clip', '포스터|가격표|메뉴판|게시판|수기|점검표|수첩|손으로 적|종이에 적|종이 차트|종이로|서류|출력|보고서|고지서로|일정표|큐시트|책자와|엑셀'], ['box', '상자|박스|들여와|들여옵|들입니다'], ['kiosk', '키오스크'], ['tablet', '태블릿|제어기'], ['phone', '휴대폰|앱으로|앱에서|전화로|통화'], ['look', '화면을 보|화면에서|화면 앞|영상 앞|영상을 보'], ['laptop', '노트북|리포트로'], ['patrol', '돌며|순찰|찾아가|들러|돌아다니'], ['fix', '기사를 부|출동|엔지니어'], ['ask', '묻습니다|물어봅|물으면|요청합'], ['worry', '말합니다|말이 나|말이 이어|말씀에|민원|불만|요청이'], ['meet', '함께 봅|함께 보고|함께하는|함께 참여|하나로 모|함께 판서'], ['home', '장을 보|장바구니'], ['luggage', '캐리어|체크아웃'], ['radio', '무전'], ['enjoy', '환호|즐깁|사진을 찍'], ['rest', '편하게 머|편히 쉽|편하게 쉽|쾌적하게 쉽']];

const json = (o) => JSON.stringify(o, null, 1) + '\n';
/** 줄마다 한 항목 — 사례 · 컷처럼 긴 표는 한 줄에 하나씩 적어 바뀐 줄만 비교에 보이게 */
const lines = (o, keys) => '{\n' + Object.entries(o).map(([k, v]) => ` ${JSON.stringify(k)}: ` + (keys.includes(k) ? '[\n' + v.map((x) => '  ' + JSON.stringify(x)).join(',\n') + '\n ]' : JSON.stringify(v))).join(',\n') + '\n}\n';
/** 그림의 판 — 컷 id 와 그림 파일 내용으로 만든 여덟 글자. 그림이 하나라도 바뀌면 달라진다(화면이 주소 뒤에 붙인다 — vp_people.js vpFresh) */
const revOf = (people) => { const h = crypto.createHash('sha1'); for (const p of [...people].sort((a, b) => (a.id < b.id ? -1 : 1))) { h.update(p.id); h.update(fs.readFileSync(path.join(PUB, p.src))); } return h.digest('hex').slice(0, 8); };
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
/** 짧은 업종 이름 — 괄호의 부연은 뗀다 */
const short = (s) => s.replace(/\s*\([^)]*\)\s*/g, ' ').trim();

/** 화면용 컷 목록 — 같은 자세의 차림은 상황 · 찾는 말(역할 · 소품 · 동작) · 사람 수가 같으므로 자세마다 한 번만 적는다. 화면은 vp_people.js 가 펴서 쓴다.
 *  people: [id, 자세, 이름, 세울 수 있는 업종, 흔한 업종] — 업종은 verticals 차례의 자리를 켠 수(36진수), '' = 어디나 */
function appDoc(doc) {
  const at = new Map(doc.names.map(([id], i) => [id, i])); const mask = (ids) => (!ids || ids.includes('*') ? '' : ids.reduce((n, id) => n + 2 ** at.get(id), 0).toString(36));
  const poses = {}; for (const p of doc.people) poses[p.pose] ||= { n: p.n, stage: p.stage, words: [...new Set([...p.roles.slice(0, 6).map((r) => doc.roles[r][0]), p.prop, p.act].filter((w) => w && w !== '없음'))] };
  return { note: '화면용 요약 — 고르기 규칙 · 본보기 문장은 app/data/vp_people.json', dir: doc.dir, body: doc.body, rev: doc.rev, size: [doc.people[0].w, doc.people[0].h], stages: doc.stages, verticals: doc.names, poses, people: doc.people.map((p) => [p.id, p.pose, p.name, mask(p.only), mask(p.inds)]) };
}

function check() {
  const errors = [];
  for (const [k, f] of Object.entries(FILE)) if (!fs.existsSync(f)) errors.push(`${k}: 파일 없음 ${f}`);
  if (errors.length) return errors;
  const doc = read(FILE.data); const ids = new Set(doc.people.map((p) => p.id));
  if (lines(appDoc(doc), ['people', 'verticals']) !== fs.readFileSync(FILE.app, 'utf8')) errors.push('templates/vp_people.json 이 app/data/vp_people.json 의 요약과 다르다');
  if (doc.people.every((p) => fs.existsSync(path.join(PUB, p.src))) && revOf(doc.people) !== doc.rev) errors.push('그림이 바뀌었는데 표의 판(rev)이 그대로다 — 들여오기를 다시 한다');
  const roots = {};
  for (const p of doc.people) {
    if (p.src !== DIR + p.id + '.webp') errors.push(`${p.id}: 주소가 다르다 ${p.src}`);
    if (!fs.existsSync(path.join(PUB, p.src))) errors.push(`${p.id}: 그림 파일 없음`);
    if (p.w !== doc.people[0].w || p.h !== doc.people[0].h) errors.push(`${p.id}: 틀의 크기가 다르다`);
    if (!p.base) errors.push(`${p.id}: 원본 사진이 적혀 있지 않다(컷 하나 = 사진 한 장)`);
    for (const k of p.stage) if (!doc.stages[k]) errors.push(`${p.id}: 모르는 상황 ${k}`);
    for (const r of p.roles) if (!doc.roles[r]) errors.push(`${p.id}: 모르는 역할 ${r}`);
    for (const v of [...(p.only || []), ...p.inds]) if (v !== '*' && !doc.verticals[v]) errors.push(`${p.id}: 모르는 업종 ${v}`);
    const key = p.mems.map((m) => m.root).join('+'); if (p.mems.length !== p.n && p.id !== 'baby' && !p.id.startsWith('baby-')) errors.push(`${p.id}: 사람 수와 몸 표시가 다르다`); (roots[p.base] ||= new Set()).add(key);
  }
  { const poses = new Set(doc.people.map((p) => p.pose)); for (const [, ps, at, kind, rx, un] of doc.rules || []) { for (const x of ps) if (!poses.has(x)) errors.push('규칙: 모르는 자세 ' + x); for (const v of at || []) if (!doc.verticals[v]) errors.push('규칙: 모르는 업종 ' + v); if (!['ban', 'only'].includes(kind)) errors.push('규칙: 모르는 종류 ' + kind); new RegExp(rx); new RegExp(un); } if (!(doc.rules || []).length) errors.push('문장과 부딪치는 자세(rules)가 없다'); }
  for (const f of fs.readdirSync(path.join(PUB, DIR))) if (f.endsWith('.webp') && !ids.has(f.slice(0, -5))) errors.push(`표에 없는 그림 파일 ${f}`);
  const poses = new Set(doc.people.map((p) => p.pose));
  for (const [, , role, , sv, keys, , pick, fits] of doc.corpus) { if (!fits || fits.split(' ').some((x) => !poses.has(x))) errors.push('본보기: 설 수 있는 자세가 비었거나 모르는 자세 ' + fits); if (!doc.roles[role]) errors.push('본보기: 모르는 역할 ' + role); if (!doc.verticals[sv]) errors.push('본보기: 모르는 업종 ' + sv); for (const [k] of keys) if (!doc.stages[k]) errors.push('본보기: 모르는 상황 ' + k); if (!ids.has(pick)) errors.push('본보기: 표에 없는 컷 ' + pick); }
  const cs = read(FILE.cases); if (cs.rev !== doc.rev) errors.push('vp_cases.json 의 판이 다르다');
  if (cs.rows.length * 2 !== doc.corpus.length) errors.push('사례 수와 본보기 문장 수가 다르다');
  const by = Object.fromEntries(doc.people.map((p) => [p.id, p]));
  for (const [v, item, , , , bid, , aid] of cs.rows) { if (!cs.items[item]) errors.push('사례: 모르는 제품 ' + item); for (const id of [bid, aid]) if (!by[id]) errors.push('사례: 표에 없는 컷 ' + id); else if (by[id].only && !by[id].only.includes(v)) errors.push(`사례: ${v} 에 세울 수 없는 차림 ${id}`); if (by[bid] && by[aid] && by[bid].mems.some((m) => by[aid].mems.some((n) => n.root === m.root))) errors.push(`사례: ${v} ${item} 전 · 후가 같은 사람 ${bid} ${aid}`); }
  for (const [sid, sheets] of Object.entries(read(FILE.rows).decks)) { const seen = {}; for (const rows of Object.values(sheets)) for (const row of rows) for (const ph of ['B', 'A']) { const p = by[row[ph].id]; if (!p) { errors.push(`${sid}: 표에 없는 컷 ${row[ph].id}`); continue; } for (const m of p.mems) { if (seen[m.root]) errors.push(`${sid}: 같은 사람이 두 번 ${seen[m.root]} ${p.id}`); seen[m.root] = p.id; } } }
  return errors;
}

function build() {
  const src = read(path.join(LAB, 'r15/export.json')); fs.mkdirSync(path.join(PUB, DIR), { recursive: true });
  const people = src.people.map((p) => { fs.copyFileSync(path.join(LAB, 'r15/out/upper', p.id + '.webp'), path.join(PUB, DIR, p.id + '.webp')); return { id: p.id, name: p.name, pose: p.pose, n: p.n, roles: p.roles, inds: p.inds, only: p.only, stage: p.stage, outfit: p.outfit, prop: p.prop, act: p.act, loc: p.loc, view: p.view, pics: [p.id], mems: p.mems, base: p.base, src: DIR + p.id + '.webp', w: p.w, h: p.h, size: p.size, face: p.face, ...(p.ph ? { ph: p.ph } : {}) }; });
  const have = new Set(people.map((p) => p.id)); let gone = 0; for (const f of fs.readdirSync(path.join(PUB, DIR))) if (f.endsWith('.webp') && !have.has(f.slice(0, -5))) { fs.unlinkSync(path.join(PUB, DIR, f)); gone += 1; }
  const space = read(FILE.space); const names = space.verticals.map((v) => [v.id, short(v.name), INDS[GROUP_OF[v.id.split('_')[0]]]]); const verticals = Object.fromEntries(names.map(([id]) => [id, GROUP_OF[id.split('_')[0]]]));
  // 본보기 — [단계, 문장, 역할, 업종 묶음, 업종, [[상황, 무게]], 제품/솔루션 이름, 그 문장에 세운 컷]. 표준 덱의 줄이 앞에 온다(같은 문장이면 앞의 것을 먼저 본다)
  const label = Object.fromEntries(src.items.map(([k, n]) => [k, n])); const corpus = []; for (const c of [...src.cases].sort((a, b) => (a.src === 'deck' ? 0 : 1) - (b.src === 'deck' ? 0 : 1))) for (const ph of ['B', 'A']) corpus.push([ph, c[ph][0], c[ph][2], verticals[c.v], c.v, c[ph][3], label[c.item], c[ph][1], c[ph][4]]);
  const doc = { note: 'app/scripts/vertical_standard/vp_people_import.mjs 가 만든다(손으로 고치지 않는다) — 가치 제안 (VP) 상세 장의 BEFORE · AFTER 연출 컷: 컷 하나 = 사진 한 장, 업종 × 제품/솔루션 사례의 문장마다 세운 사람', dir: DIR, body: 'upper', frame: [124, 220], rev: revOf(people), stages: STAGES, roles: ROLES, groups: GROUPS, inds: INDS, verticals, names, never: NEVER, words: WORDS, cues: CUES, items: src.items, rules: src.rules, people, corpus };
  fs.writeFileSync(FILE.data, lines(doc, ['people', 'corpus', 'items', 'names', 'rules'])); fs.writeFileSync(FILE.app, lines(appDoc(doc), ['people', 'verticals']));
  // 사례 — [업종, 제품/솔루션, 이름(핵심 메시지 · 덱의 줄 이름), 공간, 전 문장, 전 컷, 후 문장, 후 컷, 덱의 장줄]
  const kind = (k) => (k.startsWith('s_') ? '솔루션' : k.startsWith('svc_') ? '서비스' : '제품'); const items = Object.fromEntries(Object.entries(label).filter(([k]) => src.cases.some((c) => c.item === k)).map(([k, n]) => [k, [n, kind(k)]]));
  fs.writeFileSync(FILE.cases, lines({ note: 'vp_people_import.mjs 가 만든다 — 업종 × 제품/솔루션 사례. rows: [업종, 제품/솔루션, 이름, 공간, 전 문장, 전 컷, 후 문장, 후 컷, 표준 덱의 장줄]', rev: doc.rev, items, rows: src.cases.map((c) => [c.v, c.item, c.title, c.space, c.B[0], c.B[1], c.A[0], c.A[1], c.row || '']) }, ['rows']));
  fs.writeFileSync(FILE.rows, json({ note: '표준 덱 44종 · 상세 3장 · 줄마다 BEFORE · AFTER 에 놓는 연출 컷(vp_people_import.mjs). text 는 고를 때의 문장: 문장이 바뀐 줄은 build.py 가 다시 고른다', decks: src.decks }));
  console.log(`연출 ${people.length} · 사진 ${new Set(people.map((p) => p.base)).size}장 · 사례 ${src.cases.length} · 표준 덱 ${Object.keys(src.decks).length} · 지운 예전 그림 ${gone}`);
}

if (!process.argv.includes('--check')) { if (!fs.existsSync(path.join(LAB, 'r15/export.json'))) { console.error(`작업 폴더가 없다: ${LAB} (VP_LAB 로 알려 준다)`); process.exit(1); } build(); }
// 검색용 설명 자료 — 새 그림에 설명이 없으면 여기서 멈춘다(app/data/people/README.md)
execFileSync(process.execPath, [fileURLToPath(new URL('../build_people_index.mjs', import.meta.url)), ...(process.argv.includes('--check') ? ['--check'] : [])], { stdio: 'inherit' });
const errors = check(); if (errors.length) { console.error([...new Set(errors)].slice(0, 40).join('\n')); process.exit(1); }
if (process.argv.includes('--check')) console.log(`vp_people: 최신 · 그림 ${read(FILE.data).people.length}개 · 사례 ${read(FILE.cases).rows.length}개`);
