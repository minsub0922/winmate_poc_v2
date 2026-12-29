// 시장 분석 (MI) 인물 연출 — 전신 · 상반신을 폴더 · 표 · 칸 종류에서 모두 따로 둔다 (사용자 지시 2026-12-14:
//   "사람 이미지영역은 기존의 다른 사진 영역과 분리되어야해. 그리고 전신, 상반신도 구분하고 영역도 구분하는데 asset 도 구분이 명확히 되어야해").
// 업종별 · 상황별로 넓힌 목록 (사용자 지시 2026-12-24: "현재 우리가 다루는 업종별, 그리고 다양한 상황 (여러 사업제안서 등 검색)을 커버할 수 있도록 에셋을 다각화해").
//
// 여럿이 나오는 연출의 기준은 사람 수가 아니라 느낌이다 (사용자 지시 2026-12-29: "사람이 꼭 하나여야 하는게 아니라 서로다른 asset 을 단순 합성한 느낌이 나는것만 정리해야해").
//   차림 칸이 「가 & 나」 = 여럿이 함께 있는 장면 — 옆 사람을 보거나 같은 일을 하는 사람끼리만 세우고, 눈가림 시험(진짜 단체 사진과 섞어 새 검토자가 점수)에서 붙인 느낌이 없던 것만 둔다(작업 폴더 scenes16.txt · scene16.mjs).
//   각자 카메라를 보고 나란히 · 줄로 · 무리로 서 있던 예전 구성( + > < * )은 이 스크립트가 거절한다.
//
//   build/toc/mi_people.txt                           연출 목록(손으로 고치는 원본) — id | 이름 | 차림 | 칸 | 업종 | 찾는 말 | (noupper: 상반신 칸에는 쓰지 않는다 · nofull: 전신 칸에는 쓰지 않는다 · ask=낱말,…: 곁의 글이 그 낱말을 말할 때만(빈칸은 _ — 재활_환자) · old: 새로 권하지 않는다)
//   app/web/public/assets/mi/people/full/<id>.webp    전신 — 머리부터 발까지(소품 포함). 전신 칸(data-body="full")에만.
//   app/web/public/assets/mi/people/upper/<id>.webp   상반신 — 머리부터 허리께까지, 아래는 반듯하게 잘린다(칸 아래 끝에 붙여 쓴다). 상반신 칸(data-body="upper")에만.
//   app/web/public/assets/mi/objects/<id>.webp        사물 누끼(키오스크 · 외벽 화면 …) — 인물이 아니다. 인물 칸에 쓰지 않는다.
//   app/data/mi_people.json = app/web/src/domain/templates/mi_people.json   표 — 서버(app/api/mi_people.py 고르기) · 관리자 · 앱(mi_people.js)
//
//   node build/toc/mi_people.mjs                      목록과 그림 파일로 표를 다시 쓴다(이름 · 칸 · 업종 · 찾는 말을 고친 뒤)
//   node build/toc/mi_people.mjs --import [작업 폴더]  작업 폴더에서 목록과 그림을 들여온 뒤 표를 쓴다(기본: 저장소 옆 winmatev2-vp-lab/mi16)
//   node build/toc/mi_people.mjs --check              파일 · 표가 맞는지만 본다(바꾸지 않는다)
//
// 사람은 모두 스튜디오 원본이다 — 얼굴 · 손 · 자세는 사진 그대로(사용자 지시 2026-12-24: "원래 있던 자연스러운 연출 샷들 기반으로 다각화만 해 … 억지스럽게 제품이나 판낼 등을 억지로 넣지마").
//   대부분은 옷 색(전투복 무늬도 옷 색이다) · 머리 희끗함 · 좌우 · 손에 든 짐 지우기 · 함께 있는 사람 · 자르는 자리(짐이 보이지 않는 상반신)만 바꾼 것이다.
//   원본에 없던 상황(흰 가운 · 조리복 · 환자복 · 휠체어 · 지팡이 · 헤드셋)은 옷과 몸에 지니는 것을 우리 코드로 그려 입혔다(사용자 지시 2026-12-29: "이미지는 claude 너가 직접 생성하는거야"
//   — 이미지 생성기 · 외부 API 없음, 팔 · 손은 다시 만들지 않는다). 그리는 코드는 작업 폴더에 있다(winmatev2-vp-lab/mi16 · winmatev2-mi-people-lab/new17 의 README).
// 새 연출을 더할 때: 작업 폴더의 new16.txt(한 사람) · scenes16.txt(함께 있는 장면) · new17/list.txt(새로 그린 상황)에 한 줄 → mkcat.py → renderall.sh → 이 스크립트 --import → (견본에 쓰려면) build/toc/mi_content.json.
// 이미 내보낸 연출의 id 는 지우지 않는다 — 저장된 제안서가 그림 주소로 가리킨다. 그만 권할 연출은 old, 상반신만 그만 쓸 연출은 noupper(파일은 남는다).
//   붙인 느낌이 나서 지운 연출은 작업 폴더의 gone.txt(지운 id → 그 컷에 있던 한 사람의 연출)에 남긴다 — 표의 gone. 그 주소를 가진 제안서를 열면 지운 그림 대신 그 사람이 나온다.
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const sharp = createRequire(path.join(ROOT, 'package.json'))('sharp');
const PUB = path.join(ROOT, 'app/web/public');
const DIR = '/assets/mi/people', OBJ = '/assets/mi/objects';
const LIST = path.join(ROOT, 'build/toc/mi_people.txt');
const LAB = path.resolve(ROOT, '..', 'winmatev2-vp-lab', 'mi16');
const GONE = path.join(ROOT, 'build/toc/mi_people_gone.txt');
export const BODIES = { full: '전신', upper: '상반신' };
/** 칸이 바라는 사람 — 목록의 넷째 칸. 명세의 인물 칸은 want 로 이 글자를 적는다(build/toc/mi_spec.py) */
export const KINDS = { c: '고객 · 이용자', p: '불편 · 기다림', n: '새 경험', k: '발주 · 의사결정', u: '사용 조직', o: '운영 조직', d: '시행 · 시공 · 설계', s: '서비스 기사', g: '성장', e: '효율', z: 'ESG' };
/** 업종 묶음 → 세부 업종(앱의 업종 44) */
export const GROUPS = {
  HT: ['호텔 · 숙박', 'ht_large ht_mid ht_stay'], FB: ['외식 · 카페', 'fb_qsr fb_cafe fb_rest'], RT: ['리테일', 'rt_mall rt_hyper rt_flag rt_small'],
  SV: ['서비스 매장', 'sv_unmanned sv_screen sv_laundry sv_beauty'], TL: ['통신 매장', 'oe_telco'], CU: ['문화 · 여가 · 집회', 'tp_park tp_museum vn_stadium vn_cinema sf_fitness rg_church'],
  OF: ['오피스', 'of_hq of_sme of_cowork'], RS: ['주거', 'rs_apt rs_officetel rs_senior id_partner'], ED: ['학교 · 교육', 'ed_univ ed_k12 ed_academy'],
  PB: ['공공 · 교통 · 국방', 'pb_agency pb_transport mi_military'], MD: ['병의원 · 요양', 'md_tertiary md_hospital md_clinic md_ltc'], MF: ['제조 · 물류', 'mf_factory mf_logistics'],
  FN: ['금융', 'fn_bank fn_hq'], MA: ['미디어 · 광고', 'ad_ooh mb_studio'],
};
/** 업종 묶음 여럿을 한 이름으로 — FAC: 시설팀이 따로 있는 업종(안전모 · 조끼를 입은 사람이 「운영 · 효율 · ESG」에 서는 곳. 카페 · 통신 매장 · 은행 창구에는 서지 않는다) · CIV: 군 시설을 뺀 공공(민원인 · 승객 · 창구 공무원) · HOME: 시니어 레지던스를 뺀 주거(젊은 주민) · BIZ: 정장에 서류 가방을 든 사람이 손님인 곳 */
const ALIAS = { FAC: ['MF', 'PB', 'RS', 'MD', 'ED', 'CU', 'OF', 'HT', 'rt_mall', 'rt_hyper'], CIV: ['pb_agency', 'pb_transport'], HOME: ['rs_apt', 'rs_officetel', 'id_partner'], BIZ: ['FN', 'OF', 'HT', 'oe_telco', 'MF', 'pb_agency', 'pb_transport'] };
const OBJECTS = [
  ['pb_display', '세로형 안내 키오스크'], ['ma_screen', '건물 외벽 LED 화면'], ['ht_bed', '객실 침대'], ['of_blueprint', '안전모와 도면'],
];
// 구성의 앞 글자 = 스튜디오 원본의 자세. 여럿이 함께 찍힌 원본은 그 안의 사람(따로 떼어 쓰는 자세)도 함께 적는다 — 한 장에 같은 자세를 두 번 놓지 않으려고 쓴다
const INSIDE = { cinema: ['pc', 'dr', 'boy'], family: ['girl'], couple: ['ph'], selfie: ['gl'], visitors: ['gf', 'bs'], bench: ['sf', 'sm'] };
/** 2026-12-14 에 내보낸 뒤 그만 쓰기로 한 상반신 — 파일은 남긴다(저장된 제안서가 주소로 가리킨다) */
const RELEASED_UPPER = ['home', 'ht_traveler', 'rt_shopper'];
/** 같은 사진의 다른 이름(사원증 · 짐을 지운 차림) → 원래 자세 — 한 장에 같은 사람이 두 번 서지 않게 */
const SAME = { gm: 'lm', gw: 'lw', cv: 'tr', ct: 'sh', cd: 'hm' };
const COUNT = { cinema: 3, family: 3, baby: 3, couple: 2, selfie: 2, visitors: 2, bench: 2, movers: 2 };

const problems = [];
/** 목록 한 줄 → { id, role, n, kinds, only?, main, also, not?, old?, ask?, words, pose }
 *    only: 그 칸 글자는 이 업종에서만(목록의 u@MF: 공사 조끼를 입은 사람이 은행의 「사용 조직」에 서지 않게) · not: 모든 업종(*)에서 빼는 업종(목록의 * -MF)
 *    ask: 곁의 글이 이 낱말 가운데 하나를 말할 때만 권한다(목록의 ask=휠체어,장애 — 휠체어 · 지팡이 · 급식 조리사 · 상담원처럼 뜻이 뚜렷한 사람이 아무 장에나 서지 않게)
 *    old: 새로 권하지 않는다 — 저장된 제안서가 가리키는 그림이라 표와 파일은 남긴다 */
export function readList(file = LIST) {
  const vids = new Set(Object.values(GROUPS).flatMap(([, v]) => v.split(' ')));
  const seen = new Set(), rows = [];
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim() || line.startsWith('#')) continue;
    const f = line.split('|').map((x) => x.trim());
    if (f.length < 6) { problems.push('칸이 모자란 줄: ' + line.slice(0, 60)); continue; }
    const [id, role, def, kinds, industries, words, opt = ''] = f;
    if (!/^[a-z0-9_]+$/.test(id) || seen.has(id)) problems.push('id 가 겹치거나 모양이 다르다: ' + id);
    seen.add(id);
    const only = {}; let ks = '';
    for (const t of kinds.split(/\s+/)) {
      const [k, at] = t.split('@');
      if (!Object.hasOwn(KINDS, k)) problems.push(`${id}: 없는 칸 글자 ${k}`);
      if (at) (only[k] ||= []).push(...(ALIAS[at] || [at]));
      if (!ks.includes(k)) ks += k;
    }
    const names = industries.split(/[\s;]+/), not = names.filter((x) => x.startsWith('-')).map((x) => x.slice(1));
    const [main, also] = [...industries.split(';'), ''].slice(0, 2).map((s) => s.trim().split(/\s+/).filter((x) => x && !x.startsWith('-')).flatMap((x) => ALIAS[x] || [x]));
    for (const v of [...main, ...also, ...not, ...Object.values(only).flat()]) if (v !== '*' && !Object.hasOwn(GROUPS, v) && !vids.has(v)) problems.push(`${id}: 없는 업종 ${v}`);
    const ask = (/(?:^|\s)ask=(\S+)/.exec(opt)?.[1] || '').split(',').filter(Boolean).map((w) => w.replaceAll('_', ' '));
    if (/[+<>*]/.test(def)) problems.push(`${id}: 나란히 세우기만 한 연출은 쓰지 않는다 — ${def}`);
    // 한 사람(또는 함께 찍힌 사진) = 차림 하나 · 함께 있는 장면 = 차림 & 차림(괄호는 서는 자리 — 작업 폴더의 scene16.mjs 가 읽는다)
    const who = def.split('&').map((t) => /^\s*([a-z]+)(?:-[a-z-]+)?~?(?:\([^()]*\))?\s*$/.exec(t)?.[1]), bases = who.filter(Boolean).map((b) => SAME[b] || b);
    if (who.some((b) => !b)) problems.push(`${id}: 차림을 읽지 못함 — ${def}`);
    if (new Set(bases).size < bases.length) problems.push(`${id}: 한 장면에 같은 사람이 두 번 — ${def}`);
    rows.push({ id, role, n: bases.reduce((n, b) => n + (COUNT[b] || 1), 0), kinds: ks, ...(Object.keys(only).length ? { only } : {}), main, also, ...(not.length ? { not } : {}), ...(/\bold\b/.test(opt) ? { old: true } : {}), ...(ask.length ? { ask } : {}), words: words.split(/\s+/), pose: [...new Set(bases.flatMap((b) => [b, ...(INSIDE[b] || [])]))], noupper: /\bnoupper\b/.test(opt), nofull: /\bnofull\b/.test(opt) });
    if (rows.at(-1).noupper && rows.at(-1).nofull) problems.push(`${id}: 전신도 상반신도 쓰지 않는다`);
  }
  return rows;
}
const size = async (file) => { const m = await sharp(file).metadata(); return { w: m.width, h: m.height }; };
const files = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => !f.startsWith('.')) : []);

/** 지운 연출 → 대신 보일 연출 { 지운 id: id } */
function readGone(ids) {
  const out = {};
  for (const line of fs.existsSync(GONE) ? fs.readFileSync(GONE, 'utf8').split('\n') : []) {
    if (!line.trim() || line.startsWith('#')) continue;
    const [from, to] = line.split('|').map((x) => x.trim());
    if (ids.has(from)) problems.push('지운 연출이 목록에 남아 있다: ' + from);   // 'full/<id>' · 'upper/<id>' = 그 종류의 그림만 지운 연출
    if (!ids.has(to)) problems.push(`지운 연출 ${from} 의 대신할 연출이 목록에 없다: ${to}`);
    out[from] = to;
  }
  return out;
}

function bringIn(lab) {
  fs.copyFileSync(path.join(lab, 'catalog.txt'), LIST); fs.copyFileSync(path.join(lab, 'gone.txt'), GONE);
  const list = readList();
  for (const body of Object.keys(BODIES)) {
    const ids = new Set(list.filter((r) => !(body === 'full' && r.nofull) && !(body === 'upper' && r.noupper && !RELEASED_UPPER.includes(r.id))).map((r) => r.id));
    const from = path.join(lab, 'out', body), to = path.join(PUB, DIR, body);
    fs.mkdirSync(to, { recursive: true });
    for (const f of files(from)) if (ids.has(f.replace(/\.webp$/, ''))) fs.copyFileSync(path.join(from, f), path.join(to, f));
    for (const f of files(to)) if (!ids.has(f.replace(/\.webp$/, ''))) fs.rmSync(path.join(to, f));
  }
}

async function main() {
  const check = process.argv.includes('--check');
  const at = process.argv.indexOf('--import');
  if (at > 0) bringIn(process.argv[at + 1] && !process.argv[at + 1].startsWith('-') ? path.resolve(process.argv[at + 1]) : LAB);
  const list = readList(); const people = []; const rev = crypto.createHash('md5');
  for (const { noupper, nofull, ...p } of list) {
    const row = { ...p };
    for (const body of Object.keys(BODIES)) {
      if ((body === 'upper' && noupper) || (body === 'full' && nofull)) continue;
      const file = path.join(PUB, DIR, body, p.id + '.webp');
      if (!fs.existsSync(file)) { if (body === 'full' || nofull) problems.push(`${BODIES[body]} 파일 없음: ${p.id}`); continue; }
      row[body] = { src: `${DIR}/${body}/${p.id}.webp`, ...(await size(file)) };
      rev.update(p.id + body).update(fs.readFileSync(file));
    }
    if (row.full || row.upper) people.push(row);
  }
  for (const body of Object.keys(BODIES)) { const known = new Set(list.filter((p) => !(body === 'full' && p.nofull)).map((p) => p.id)); for (const f of files(path.join(PUB, DIR, body))) if (!known.has(f.replace(/\.webp$/, ''))) problems.push(`목록에 없는 ${BODIES[body]} 파일: ${body}/${f}`); }
  for (const f of files(path.join(PUB, DIR))) if (!Object.hasOwn(BODIES, f)) problems.push(`people/ 바로 아래에는 파일을 두지 않는다(full · upper 로 나눈다): ${f}`);
  const objects = [];
  for (const [id, name] of OBJECTS) {
    const file = path.join(PUB, OBJ, id + '.webp');
    if (!fs.existsSync(file)) { problems.push(`사물 파일 없음: ${id}`); continue; }
    objects.push({ id, name, src: `${OBJ}/${id}.webp`, ...(await size(file)) });
  }
  // rev: 그림이 하나라도 바뀌면 달라진다 — 같은 이름으로 내용이 바뀐 그림을 브라우저가 예전 것으로 그리지 않게 주소 뒤에 붙인다(mi_people.js miFresh)
  const gone = readGone(new Set(list.map((p) => p.id)));
  const doc = { note: 'build/toc/mi_people.mjs 가 만든다(손으로 고치지 않는다 — 원본은 build/toc/mi_people.txt) — 시장 분석 (MI) 인물 연출: 한 사람 · 함께 찍힌 사진 · 여럿이 함께 있는 장면, 전신(full) · 상반신(upper)은 파일도 칸도 따로, 사물(objects)은 인물이 아니다. gone = 붙인 느낌이 나서 지운 연출 → 대신 보일 연출',
    rev: rev.digest('hex').slice(0, 8), bodies: BODIES, kinds: KINDS, groups: Object.fromEntries(Object.entries(GROUPS).map(([k, [name, v]]) => [k, { name, vids: v.split(' ') }])),
    dir: { full: `${DIR}/full/`, upper: `${DIR}/upper/`, objects: `${OBJ}/` } };
  const lines = (xs) => '[\n' + xs.map((x) => '  ' + JSON.stringify(x)).join(',\n') + '\n ]';
  const text = '{\n' + Object.entries(doc).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + `,\n "gone": ${JSON.stringify(gone)},\n "people": ${lines(people)},\n "objects": ${lines(objects)}\n}\n`;
  for (const out of ['app/data/mi_people.json', 'app/web/src/domain/templates/mi_people.json']) {
    const p = path.join(ROOT, out);
    if (check) { if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== text) problems.push(`표가 낡음: ${out} — node build/toc/mi_people.mjs`); }
    else if (!problems.length) fs.writeFileSync(p, text);
  }
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
  console.log(`인물 연출 ${people.length} · 전신 ${people.filter((p) => p.full).length} · 상반신 ${people.filter((p) => p.upper).length} · 사물 ${objects.length}` + (check ? ' — 맞음' : ''));
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  await main();
  // 검색용 설명 자료 — 새 그림에 설명이 없으면 여기서 멈춘다(app/data/people/README.md)
  execFileSync(process.execPath, [path.join(ROOT, 'app/scripts/build_people_index.mjs'), ...(process.argv.includes('--check') ? ['--check'] : [])], { stdio: 'inherit' });
}
