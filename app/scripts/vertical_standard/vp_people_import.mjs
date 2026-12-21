// 가치 제안 (VP) 상세 장의 BEFORE · AFTER 사람 — 연출 컷 · 상황 사전 · 표준 덱 배치를 저장소로 들여온다.
//
//   사용자 지시(2026-12-14): "before / after 가 단순히 표정만 바뀌는게 아니라 각 워딩에 맞는 상황 연출이 중요해. 표정은 중요하지않아!!!" ·
//     "다른 모션 동작 이면 다른 사람으로 보는거야. 사람 자체의 다양성이 중요한게 아니라 연출의 이슈야" · "이미지는 실사 이미지야. 실제 사람." ·
//     "누끼 따서 만들지 말고 전부 너가 만들어"(사진에서 오린 사람 · 그림 생성 서비스 · 내려받은 모델을 쓰지 않는다)
//   → 컷은 모두 2026-12-09 스튜디오 원본(초록 배경 사람 35컷)에서 코드로 만든 것이다: 원본 · 단체 컷에서 한 사람만 떼어 낸 새 동작 ·
//     차림 색 · 소품 색 · 머리색 · 방향을 바꾼 새 역할 · 여러 사람을 한 장면으로 합친 장면(몇 개인지는 실행하면 찍힌다).
//   "vp 상세에 before/after 이미지가 부적절한게 너무 많아!! 전부 개선해. 필요하면 새로 생성해"(2026-12-14 저녁)
//   → 표준 덱 264줄의 전 · 후 컷은 점수로 고르지 않고 줄마다 손으로 골랐다(작업 폴더 lib/picks.txt — 그 문장의 주인공이 그 업종에 실제로 있을 사람 · 차림 · 소품인지,
//     문장의 상황이 그림에 보이는지, 한 줄의 전 → 후가 한 이야기로 이어지는지). 본보기 문장마다 그 컷을 같이 싣는다 — 같은 · 아주 가까운 문장을 서버가 고를 때 먼저 올린다.
//
//   만드는 곳(저장소 밖 작업 폴더 — 원본 사진 · 얼굴 찾기 도구 · 장면 조립 · 줄마다 손으로 적은 역할/상황 표시):
//     VP_LAB(기본 ../winmatev2-vp-lab) — lib/spec.mjs(컷 목록) · lib/stage.mjs(상황 사전) · lib/rowspec.txt(줄마다 역할 · 상황) · lib/picks.txt(줄마다 손으로 고른 컷) · lib/build_lib.mjs(배치 · 검사) → site/people.json
//   이 스크립트는 그 결과를 읽어 저장소 파일 네 가지를 쓴다:
//     app/web/public/assets/vp/people/upper/<id>.webp          연출 컷(상반신 · 배경 없음) — 상세 장의 인물 칸(data-kind="person" · data-body="upper")에만
//     app/data/vp_people.json                                 컷 목록(역할 · 업종 · 그림에 보이는 상황 …) + 상황 사전 + 문장 → 상황 · 손으로 고른 컷 본보기(표준 덱 528문장) — 서버가 고를 때 쓴다(app/api/vp_people.py)
//     app/web/src/domain/templates/vp_people.json             화면용(인물 고르기 팝업): 컷 목록과 상황 이름만 — 본보기 문장 · 고르기 규칙은 싣지 않는다(고르기는 서버가 한다)
//     app/scripts/vertical_standard/vp_people_rows.json        표준 덱 44종의 줄마다 고른 컷(build.py 가 그대로 넣는다) — 문장이 바뀐 줄은 build.py 가 다시 고른다
//
//   node app/scripts/vertical_standard/vp_people_import.mjs            작업 폴더에서 들여온다
//   node app/scripts/vertical_standard/vp_people_import.mjs --check    저장소 파일끼리 맞는지만 본다(작업 폴더 없이)
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const LAB = path.resolve(process.env.VP_LAB || path.join(ROOT, '..', 'winmatev2-vp-lab'));
const DIR = '/assets/vp/people/upper/';
// 표에서 뺀 컷의 그림 파일은 지우지 않는다 — 이미 만들어진 제안서가 그 주소를 가리키고 있다(표에서 빠졌으니 새로 고르지는 않는다).
//   2026-12-15: 흰 외투(의사 가운으로 읽히지 않음) · 같은 얼굴이 둘인 생산 라인 장면 · 무늬만 입힌 근무복 · 카디건 장병 · 그 둘의 장면
const RETIRED = new Set(['dv-doctor-m', 'sc-line', 'dv-soldier-tablet', 'dv-soldier-brief', 'sc-soldiers', 'dv-towel-staff', 'dv-laundry-resident', 'dv-soldier-laundry', 'dv-owner-tablet',
  'sp-selfie-man', 'sp-selfie-woman', 'sc-fans', 'sc-nurse-patient', 'dv-pupil-f', 'dv-soldier-guide',
  // 2026-12-20(10차) — 사람 칸과 같은 틀로 다시 뽑으면서 뺀 컷: 가슴께 · 허리께에서 잘라 틀 안에서 공중에 뜨는 컷(얼굴만 남긴 컷) · 칸에 들어가지 않는 넓은 단체 원본 · 옆으로 늘어놓은 옛 장면 ·
  //   다른 업종의 차림으로 읽힌 컷(색만 바꾼 수술복) · 얼룩진 색 바꿈 · 그려 넣은 소품. 새 장면은 틀 안에서 가까이 겹쳐 세운 것으로 다시 만들었다(sc-*).
  'dv-clinic-staff', 'dv-coat-f', 'dv-cook', 'dv-crew-tablet', 'dv-doctor-f', 'dv-fitness-member', 'dv-guest-tablet', 'dv-kiosk-2', 'dv-logi-phone',
  'dv-member-f', 'dv-member-m2', 'dv-park-staff', 'dv-pupil-m', 'dv-salon-guest', 'dv-salon-guest-2', 'dv-senior-home-f', 'dv-senior-snack-m', 'dv-senior-talk-m',
  'dv-senior-tea-f', 'dv-senior-walk-f', 'dv-server-tray', 'dv-sign-worker', 'dv-student-f', 'dv-student-m', 'dv-talk-m', 'dv-teacher', 'dv-trainer',
  'dv-viewer-f', 'dv-viewer-m', 'dv-watch-f', 'dv-watch-m', 'dv-xr-fan', 'sc-ask-admin', 'sc-ask-desk', 'sc-ask-owner', 'sc-bell',
  'sc-briefing', 'sc-call-server', 'sc-care', 'sc-class', 'sc-class-tablet', 'sc-consult-bank', 'sc-consult-clinic', 'sc-counter-rush', 'sc-crew',
  'sc-dock', 'sc-field-pair', 'sc-flag-consult', 'sc-frontdesk', 'sc-gym', 'sc-handout', 'sc-it-handover', 'sc-kiosk-line', 'sc-kitchen',
  'sc-look', 'sc-members', 'sc-office-pair', 'sc-patients', 'sc-promo', 'sc-round', 'sc-salon', 'sc-senior-pair', 'sc-seniors',
  'sc-serve-counter', 'sc-shop-ask', 'sc-store-check', 'sc-students', 'sc-team', 'sc-team-2', 'sc-travelers', 'sc-waitroom', 'sp-basket-man',
  'sp-gift-woman', 'st-bench-couple', 'st-cinema-family', 'st-lunch-pair', 'st-movers', 'st-travel-family']);
const PUB = path.join(ROOT, 'app/web/public');
const OUT = [path.join(ROOT, 'app/data/vp_people.json'), path.join(ROOT, 'app/web/src/domain/templates/vp_people.json')];
const ROWS = path.join(ROOT, 'app/scripts/vertical_standard/vp_people_rows.json');
export const KINDS = { studio: '스튜디오', single: '새 동작', new: '새 역할', scene: '여러 사람 장면' };
// '기다리지 않는다'는 문장에 기다리는 그림을 올리지 않는다 — [문장에 이 말이 있으면, 주된 상황이 이 가운데 하나인 컷은 뺀다] (AFTER 문장에만)
const NEVER = { A: [['기다리지 않|대기 없이|헤매지 않|헛걸음 없이|줄 서기 전|호출 없이|줄 서지 않', ['wait', 'crowd', 'ticket', 'seek', 'worry']]] };
// 문장에 소품 · 동작이 바로 적혀 있으면 그 상황을 맨 앞에 둔다(lib/stage.mjs WORDS 와 같다).
//   2026-12-14 밤부터 BEFORE · AFTER 문장은 그 자리의 그림에 보이는 동작을 말하게 쓴다(줄 · 기다림 · 포스터 · 수기 · 서류 · 상자 · 키오스크 · 태블릿 · 휴대폰 · 화면 …) → 이 낱말이 곧 연출이다.
//   CUES_OF = 주어가 없는 문장에서 그 낱말이 누구의 동작인지(손님 쪽 | 직원 쪽) — 서버가 그 업종의 흔한 역할로 푼다.
const CUES_OF = { cust: ['crowd', 'wait', 'ticket', 'kiosk', 'look', 'ask', 'worry', 'home', 'luggage', 'enjoy', 'rest', 'phone'], staff: ['board', 'clip', 'box', 'tablet', 'laptop', 'patrol', 'fix', 'radio', 'meet'] };
const WORDS = [['crowd', '줄이 길|줄이 깁|줄을 섭|줄을 서(?!지)|줄에서|몰리|몰려|붐빕|붐벼|붐비'], ['wait', '기다립|기다리(?!지 않)'], ['ticket', '번호표|전단|안내문|브로슈어|고지서를 받|책자로 찾|잡지'], ['board', '포스터|가격표|메뉴판|현수막|게시판|갈아 끼|갈아 붙|패널'], ['clip', '수기|점검표|수첩|손으로 적|종이에 적|종이 차트|종이로|서류|출력|보고서|고지서로|일정표|큐시트|책자와|엑셀'], ['box', '상자|박스|들여와|들여옵|들입니다'], ['kiosk', '키오스크'], ['tablet', '태블릿|제어기'], ['phone', '휴대폰|앱으로|앱에서|전화로|통화'], ['look', '화면을 보|화면에서|화면 앞|영상 앞|영상을 보'], ['laptop', '노트북|리포트로'], ['patrol', '돌며|순찰|찾아가|들러|돌아다니'], ['fix', '기사를 부|출동|엔지니어'], ['ask', '묻습니다|물어봅|물으면|요청합'], ['worry', '말합니다|말이 나|말이 이어|말씀에|민원|불만|요청이'], ['meet', '함께 봅|함께 보고|함께하는|함께 참여|하나로 모|함께 판서'], ['home', '장을 보|장바구니'], ['luggage', '캐리어|체크아웃'], ['radio', '무전'], ['enjoy', '환호|즐깁|사진을 찍'], ['rest', '편하게 머|편히 쉽|편하게 쉽|쾌적하게 쉽']];

const json = (o) => JSON.stringify(o, null, 1) + '\n';
/** 그림의 판 — 컷 id 와 그림 파일 내용으로 만든 여덟 글자. 그림이 하나라도 바뀌면 달라진다(화면이 주소 뒤에 붙인다 — vp_people.js vpFresh) */
const revOf = (people) => { const h = crypto.createHash('sha1'); for (const p of [...people].sort((a, b) => (a.id < b.id ? -1 : 1))) { h.update(p.id); h.update(fs.readFileSync(path.join(PUB, p.src))); } return h.digest('hex').slice(0, 8); };
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

/** 화면용 요약 — 컷마다 이름 · 종류 · 사람 수 · 보이는 상황 · 찾는 말(역할 · 차림 · 소품 · 동작) · 그림 */
function appDoc(doc) {
  return { note: doc.note + ' (화면용 요약 — 고르기 규칙 · 본보기 문장은 app/data/vp_people.json)', dir: doc.dir, body: doc.body, rev: doc.rev, kinds: doc.kinds, stages: doc.stages,
    people: doc.people.map((p) => ({ id: p.id, name: p.name, kind: p.kind, n: p.n, stage: p.stage,
      words: [...new Set([...p.roles.map((r) => doc.roles[r][0]), p.outfit, p.prop, p.act].filter(Boolean))], src: p.src, w: p.w, h: p.h })) };
}

function check() {
  const errors = [];
  const [a, b] = OUT.map((p) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : ''));
  if (!a) errors.push('app/data/vp_people.json 없음');
  if (!a) return errors;
  if (json(appDoc(JSON.parse(a))) !== b) errors.push('templates/vp_people.json 이 app/data/vp_people.json 의 요약과 다르다');
  const doc = JSON.parse(a); const ids = new Set(doc.people.map((p) => p.id));
  if (doc.people.every((p) => fs.existsSync(path.join(PUB, p.src))) && revOf(doc.people) !== doc.rev) errors.push('그림이 바뀌었는데 표의 판(rev)이 그대로다 — 들여오기를 다시 한다');
  for (const p of doc.people) {
    const file = path.join(PUB, p.src);
    if (p.src !== DIR + p.id + '.webp') errors.push(`${p.id}: 주소가 다르다 ${p.src}`);
    if (!fs.existsSync(file)) errors.push(`${p.id}: 그림 파일 없음`);
    for (const k of p.stage) if (!doc.stages[k]) errors.push(`${p.id}: 모르는 상황 ${k}`);
    for (const r of p.roles) if (!doc.roles[r]) errors.push(`${p.id}: 모르는 역할 ${r}`);
  }
  const files = fs.existsSync(path.join(PUB, DIR)) ? fs.readdirSync(path.join(PUB, DIR)).filter((f) => f.endsWith('.webp')).map((f) => f.slice(0, -5)) : [];
  for (const f of files) if (!ids.has(f) && !RETIRED.has(f)) errors.push(`표에 없는 그림 파일 ${f}.webp`);
  for (const [, , role, , , keys, , pick] of doc.corpus) { if (!doc.roles[role]) errors.push('본보기: 모르는 역할 ' + role); for (const [k] of keys) if (!doc.stages[k]) errors.push('본보기: 모르는 상황 ' + k); if (pick && !ids.has(pick)) errors.push('본보기: 표에 없는 컷 ' + pick); }
  if (fs.existsSync(ROWS)) for (const [sid, sheets] of Object.entries(read(ROWS).decks)) for (const rows of Object.values(sheets)) for (const row of rows) for (const ph of ['B', 'A']) { const id = row[ph] && row[ph].id; if (id && !ids.has(id)) errors.push(`${sid}: 표에 없는 컷 ${id}`); }
  else errors.push('vp_people_rows.json 없음');
  return errors;
}

async function build() {
  const src = read(path.join(LAB, 'site/people.json'));
  const { ONLY } = await import(pathToFileURL(path.join(LAB, 'lib/meta.mjs')).href);
  const { needStages } = await import(pathToFileURL(path.join(LAB, 'lib/stage.mjs')).href);
  const V = src.vocab;
  // ── 컷
  fs.mkdirSync(path.join(PUB, DIR), { recursive: true });
  const people = src.people.map((p) => {
    fs.copyFileSync(path.join(LAB, 'site', p.u.src), path.join(PUB, DIR, p.id + '.webp'));
    return { id: p.id, name: p.name, kind: p.kind, n: p.n, roles: p.roles, inds: p.inds, only: ONLY[p.only] || null, stage: p.stage, outfit: p.outfit, prop: p.prop, act: p.act,
      loc: p.loc, view: p.view, wide: !!p.wide, grade: p.grade, pics: p.pics, look: p.look || null, mems: p.mems.map((m) => ({ root: m.root, dir: m.dir })), origin: p.origin,
      src: DIR + p.id + '.webp', w: p.u.w, h: p.u.h, face: p.u.face, faceMin: p.u.faceMin };      // face = 사람 칸(124×220)에서 앞사람의 얼굴 높이(px) — 모든 컷이 같은 틀 · 비슷한 크기(2026-12-20)
  });
  const have = new Set(people.map((p) => p.id));
  for (const f of fs.readdirSync(path.join(PUB, DIR))) if (f.endsWith('.webp') && !have.has(f.slice(0, -5)) && !RETIRED.has(f.slice(0, -5))) fs.unlinkSync(path.join(PUB, DIR, f));
  // ── 문장 → 상황 본보기(표준 덱의 전 · 후 문장 528개: 손으로 적은 역할 · 상황 표시를 연출 키와 무게로 푼 것) · 표준 덱 배치
  const corpus = []; const decks = {}; const verticals = {};
  for (const v of src.verticals) {
    verticals[v.short] = v.ind;
    const sheets = (decks[v.sid] = {});
    for (const r of v.rows) {
      const row = { title: r.title };
      for (const ph of ['B', 'A']) {
        const x = r[ph]; const keys = x.keys || needStages(ph, x.role, x.sits, x.text, { ind: v.ind, short: v.short, tag: r.item });      // 손으로 고른 줄은 고른 컷이 보여 주는 상황(작업 폴더 build_lib)
        const pick = x.picks[0];
        corpus.push([ph, x.text, x.role, v.ind, v.short, keys, r.item, pick ? pick.id : null]);      // 여덟째 = 이 문장에 손으로 고른 컷
        row[ph] = { text: x.text, id: pick ? pick.id : null, fit: pick ? pick.fit : 'none', key: pick ? pick.key : null };
      }
      (sheets[r.sheet] ||= [])[r.row - 1] = row;
    }
  }
  const doc = {
    note: 'app/scripts/vertical_standard/vp_people_import.mjs 가 만든다(손으로 고치지 않는다) — 가치 제안 (VP) 상세 장의 BEFORE · AFTER 연출 컷: 문장이 말하는 상황(stages)을 그림으로 보여 주는 배경 없는 실사 사람. 표정이 아니라 동작 · 소품 · 차림으로 고른다',
    dir: DIR, body: 'upper', frame: [124, 220], rev: revOf(people), kinds: KINDS, stages: V.stages, roles: V.roles, groups: V.roleGroups, inds: V.inds, verticals,
    never: NEVER, words: WORDS, cues: CUES_OF, people, corpus,
  };
  fs.writeFileSync(OUT[0], json(doc));
  fs.writeFileSync(OUT[1], json(appDoc(doc)));
  fs.writeFileSync(ROWS, json({ note: '표준 덱 44종 · 상세 3장 · 줄마다 BEFORE · AFTER 에 놓는 연출 컷(작업 폴더의 배치 결과 — vp_people_import.mjs). text 는 고를 때의 문장: 문장이 바뀐 줄은 build.py 가 다시 고른다. id 가 null 이면 맞는 연출이 없어 비워 둔 자리', decks }));
  const fit = { ok: 0, tmp: 0, none: 0 }; for (const s of Object.values(decks)) for (const rows of Object.values(s)) for (const row of rows) for (const ph of ['B', 'A']) fit[row[ph].fit]++;
  console.log(`연출 ${people.length} · 본보기 문장 ${corpus.length} · 표준 덱 ${Object.keys(decks).length} — 자리 ${fit.ok + fit.tmp + fit.none}: 맞음 ${fit.ok} · 비슷 ${fit.tmp} · 빈 ${fit.none}`);
}

if (process.argv.includes('--check')) {
  const errors = check();
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
  console.log('vp_people: 최신 · 그림 ' + read(OUT[0]).people.length + '개');
} else {
  if (!fs.existsSync(path.join(LAB, 'site/people.json'))) { console.error(`작업 폴더가 없다: ${LAB} (VP_LAB 로 알려 준다)`); process.exit(1); }
  await build();
  const errors = check();
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
}
