#!/usr/bin/env node
// 샘플 버티컬 시나리오(업종 표준 제안서 44종을 뺀 나머지) 조립 — 시나리오 하나 = 관리자 구성 × 업종 × 고객 자료.
//   node app/scripts/build_sample_scenarios.mjs [--check]
//   원본 자료   app/data/sample_scenarios.json                                  (손으로 고치는 파일)
//   만드는 것   app/web/src/domain/templates/sample_scenarios.json              (손으로 고치지 않는다)
// 사용자 지시 2026-12-01: "모든 파트는 앞으로 admin 에서 관리 · 관리되지 않는 파트는 다 삭제" — 샘플이 직접 지어 쓰던 파트(시장과 고객 · 효과와 실행 계획 …)를 없애고
//   모든 덱을 관리자 「전체 파트」의 파트만으로, 파트 안 장 흐름 그대로 조립한다(앱의 조립기 toc_templates.js composeSample · ensureTocScenario 를 그대로 돌린다).
//   업종 표준 파트(제안 개요 · 가치 제안 · 제품 제안 · 솔루션 제안 · 유관 사례 · Why Samsung · 서비스 제안 · 고객/공간 시나리오 · 제품 스펙)는 그 업종의 내용 그대로,
//   고객마다 다른 것은 표지 · 당사의 이해(과제 · 현황 지표) · 기대 효과(지표) · 실행 계획(단계)뿐이다.
// 규칙(app/tests/vertical-proposals.mjs · sample-scenarios.mjs):
//   · 표지 묶음에는 표지 한 장만 — 목차 장은 첫 파트 묶음 앞('목차 · 01 …')
//   · 채움은 장의 모든 칸을 갖는다 — 조립기가 정하지 않은 칸은 장의 기본 글 · 사진. 일부러 비운 칸(공간별 시나리오의 남는 줄)은 빈 채로 둔다
//   · 파트(단계)마다 toc = 관리자 파트 키, 이름 = 관리자 목록 이름
// 다시 만든 뒤: node app/scripts/dedupe_scenario_images.mjs → node app/scripts/audit_scenario_images.mjs (덱 안에서 같은 사진을 두 번 쓰지 않는다)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const T = path.join(ROOT, 'app/web/src/domain/templates');
const SRC = path.join(ROOT, 'app/data/sample_scenarios.json');
const OUT = path.join(T, 'sample_scenarios.json');
const check = process.argv.includes('--check');

const toc = await import(path.join(T, 'toc_templates.js'));
const { tplOf, partLabel } = await import(path.join(T, 'part_catalog.js'));
const { FILLS, FILL_CUSTOMER } = await import(path.join(T, 'scenario_fills.js'));
const { STORY } = await import(path.join(T, 'scenario_story.js'));
const { SUBS_HTML, SUBS_SLOTS } = await import(path.join(T, 'subs_layouts.js'));
const { TOC_HTML, TOC_SLOTS } = await import(path.join(T, 'toc_layouts.js'));
const { VSTD_HTML } = await import(path.join(T, 'vertical_std_layouts.js'));
const HTMLS = { ...VSTD_HTML, ...TOC_HTML, ...SUBS_HTML };
const content = JSON.parse(fs.readFileSync(path.join(T, 'toc_content.json'), 'utf8'));
toc.useTocContent(content);
const spec = JSON.parse(fs.readFileSync(SRC, 'utf8'));
const errors = []; const notes = [];
const pad = (n) => String(n).padStart(2, '0');

/* ---------- 채움 완성 — 조립기가 정하지 않은 칸은 장의 기본 글 · 사진 ---------- */
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };
const plain = (h) => h.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, k) => ENT[k]);
const DEFAULTS = {};
function defaults(f) {
  if (DEFAULTS[f]) return DEFAULTS[f];
  const html = HTMLS[f]; if (!html) return null;
  const t = {}; const img = {}; const kinds = {};
  for (const m of html.matchAll(/<(\w+)\b([^>]*\bdata-tb="(\d+)"[^>]*)>([\s\S]*?)<\/\1>/g)) if (!/data-img=/.test(m[2])) t[m[3]] = plain(m[4]);
  for (const m of html.matchAll(/<div\b([^>]*\bdata-img="(\d+)"[^>]*)>\s*<img\b([^>]*)>/g)) {
    const a = m[3]; const fill = /\bdata-fill="([^"]+)"/.exec(a)?.[1]; const src = /\bsrc="([^"]+)"/.exec(a)?.[1];
    const kind = /\bdata-kind="([^"]+)"/.exec(m[1])?.[1];
    // 인물 칸(person)은 누끼를 통째로 보인다(contain) — cover 로 두면 인물이 칸에 맞춰 잘린다(2026-12-14)
    img[m[2]] = { src: fill || (src && !src.startsWith('data:') ? src : ''), fit: kind === 'cut' || kind === 'icon' || kind === 'person' ? 'contain' : 'cover', keep: true };
    kinds[m[2]] = kind || '';
  }
  return (DEFAULTS[f] = { t, img, kinds });
}
// 일부러 비우는 칸이 있는 장 — 공간별 시나리오 · 활용 맵(공간 · 솔루션 수보다 남는 줄 · 칸은 비워 보이지 않게 한다, build/toc/README.md) ·
//   구독 제품 묶음(모델 이름이 정해지지 않은 품목 — 장의 기본 글(다른 제품의 모델)을 넣지 않는다)
//   기대 효과(기준 값이 없는 지표 — 기준 이름만 적는다)
const MAY_BLANK = /^L_TOC_SCN_|^L_SUB_PKG\d$|^L_TOC_UAPAIN$|^L_TOC_UAREGION$|^L_TOC_MI/; // 과제의 숫자 칸 · 사업장이 없는 권역은 빈다 · 시장 분석 (MI) 표준 장은 출처 없는 숫자 · 비교 칸이 빈다(2026-12-10)
function complete(o, where) {
  const d = defaults(o.f); if (!d) return o; // 표지 · 업종 표준 장(이미 모든 칸이 차 있다)
  const t = {}; const img = {};
  for (const [i, v] of Object.entries(d.t)) {
    t[i] = o.t && i in o.t ? o.t[i] : v;
    const s = typeof t[i] === 'string' ? t[i] : (t[i] && t[i].html) || '';
    if (!String(s).trim() && !MAY_BLANK.test(o.f)) errors.push(`${where} ${o.f}: 글 칸 ${i} 비어 있음`);
  }
  for (const [i, v] of Object.entries(d.img)) {
    const x = o.img && o.img[i];
    // 인물 칸은 그 문장에 맞는 연출이 없으면 일부러 비워 둔다({ hidden, intentional } — 가치 제안 상세 장의 BEFORE · AFTER 사람, vp_people) — 다른 그림 칸은 모두 차 있어야 한다
    const blank = !!x && x.hidden === true && x.intentional === true && d.kinds[i] === 'person';
    img[i] = blank || (x && x.src) ? x : v;
    if (!img[i].src && !blank) errors.push(`${where} ${o.f}: 사진 칸 ${i} 비어 있음`);
  }
  for (const i of Object.keys(o.t || {})) if (!(i in d.t)) errors.push(`${where} ${o.f}: 없는 글 칸 ${i}`);
  return { ...o, t, img };
}

/* ---------- 사진 겹침 — 시장 분석 · 구독 장의 현장 사진이 다른 본문 장과 겹치면 이 업종의 승인된 현장 사진으로 ---------- */
// 조립기는 시장 분석(고객 과제 · 업종 트렌드 · 경쟁 비교) · 구독 장의 사진 칸을 그 업종의 공간 사진으로 채운다 — 같은 사진이 제품 제안 · 고객/공간 시나리오의
// 공간 장에도 나온다(실제 제안서는 서버의 사진 단계가 다시 고르지만, 샘플은 이 덱 그대로 보인다). 사용자 규칙: 한 제안서에 같은 사진을 두 번 쓰지 않는다.
//   공간 장의 사진은 그 공간의 사진이라 그대로 두고, 시장 분석 · 구독 장 쪽을 바꾼다 — 그 업종의 승인된 현장 사진(app/scripts/vertical_standard/venue_photos.json,
//   2026-11-18 사진 검토에서 업종마다 고른 것) 가운데 이 덱이 아직 쓰지 않은 것, 그 칸의 글과 설명이 가장 가까운 것부터.
//   같은 사진인지는 주소가 아니라 그림으로 본다(app/data/picture_ids.json). 제품 컷 · 아이콘 · 구독 공식 그림(/assets/…)은 건드리지 않는다.
const VENUE = JSON.parse(fs.readFileSync(path.join(ROOT, 'app/scripts/vertical_standard/venue_photos.json'), 'utf8'));
const SAME = new Map();
for (const g of JSON.parse(fs.readFileSync(path.join(ROOT, 'app/data/picture_ids.json'), 'utf8')).groups) for (const a of g) SAME.set(a, g[0]);
const pic = (src) => SAME.get(src) || src;
const CAPTION = new Map(); // 사진 주소 → 설명 — 도입사례 사진은 사진 기록(app/data/media.json)의 설명, 그 밖은 업종 표준 제안서가 그 사진에 붙인 이름
const SITE = new Map();    // 사진 주소 → 현장(도입사례 번호) — 한 장에 같은 현장의 비슷한 사진이 나란히 놓이지 않게
for (const [cid, c] of Object.entries(JSON.parse(fs.readFileSync(path.join(ROOT, 'app/data/media.json'), 'utf8')).case)) {
  for (const [n, , desc, , , , pack] of c.g || []) { const a = `img/media/g${pack}.json#${n}`; CAPTION.set(a, desc); SITE.set(a, 'case:' + cid); }
}
for (const [id, pages] of Object.entries(FILLS)) if (id.startsWith('bs_std_')) for (const o of pages) for (const im of Object.values(o.img || {})) if (im && im.src && im.name && !CAPTION.has(im.src)) CAPTION.set(im.src, im.name);
const siteOf = (a) => SITE.get(a) || a.replace(/#\d+$/, '').replace(/-[^-/]*$/, ''); // 묶음 파일 · 파일 이름 앞부분이 같으면 같은 현장으로 본다
const SWAPPABLE = /^L_TOC_(UAPAIN|UAPROF|UAREGION|TRKEY|TRSTAT|CPPOS|CPWIN)$|^L_TOC_MI|^L_SUB_/;
const CHROME = /^L_C0\d$|^L_TOC_INDEX\d+$|^L_VS_TOC$|^L_VS_DIV_R\d$/;
const DIVIDER = /^L_VS_DIV_R\d$/; const INDEX = /^L_TOC_INDEX\d+$|^L_VS_TOC$/;
const DIMS = JSON.parse(fs.readFileSync(path.join(ROOT, 'app/data/picture_dims.json'), 'utf8')); // 사진 주소 → [너비, 높이]
// 현장 사진 — 제품 컷(contain) · 아이콘 · 구독 공식 그림(/assets/subs …)은 아니다. 실제 고객의 공식 현장 사진(/assets/account-cases/)은 현장 사진이다
const scene = (im) => !!(im && im.src && im.fit !== 'contain' && (!im.src.startsWith('/assets/') || im.src.startsWith('/assets/account-cases/')) && !/\/icons\//.test(im.src));
const grams = (s) => { const t = String(s || '').replace(/[^0-9A-Za-z가-힣]/g, ''); const g = new Set(); for (let i = 0; i < t.length - 1; i++) g.add(t.slice(i, i + 2)); return g; };
const near = (a, b) => { const x = grams(a); let n = 0; for (const g of grams(b)) if (x.has(g)) n++; return n; };
/** 그 사진 칸 옆의 글(과제 · 키워드 · 지표 이름) — 칸 이름의 번호가 같은 글 칸 */
function captionOf(o, slot) {
  const S = TOC_SLOTS[o.f] || SUBS_SLOTS[o.f]; if (!S) return '';
  const name = Object.keys(S.img || {}).find((k) => String(S.img[k]) === String(slot)) || '';
  const no = (/(\d+)$/.exec(name) || [])[1];
  const keys = no == null ? ['title'] : ['pt', 'pl', 'kw', 'kl', 'lb', 'st', 'tt', 'vt', 'vl', 'pn'].map((k) => k + no);
  return keys.map((k) => (S.t[k] != null ? o.t[S.t[k]] : '')).filter((v) => typeof v === 'string').join(' ');
}
function distinctPhotos(fills, vid, id, fixed = new Set(), { dividers = false } = {}) {
  const uses = []; // 본문 · 표지 · 목차 · 간지의 모든 현장 사진
  // fixed: 원본 자료가 주소로 정해 준 사진(실제 고객의 공식 사진 · 장을 보고 고른 사진) — 바꾸지 않는다
  fills.forEach((o, k) => { for (const [slot, im] of Object.entries(o.img || {})) if (scene(im)) uses.push({ k, slot, o, key: pic(im.src), chrome: CHROME.test(o.f), swap: SWAPPABLE.test(o.f) && !fixed.has(im.src) }); });
  const taken = new Set(uses.map((u) => u.key));
  const body = uses.filter((u) => !u.chrome);
  const pool = (VENUE[vid] || []).filter((a, i, all) => all.indexOf(a) === i);
  // 이 업종의 사진이 다 떨어졌을 때 — 같은 업종 묶음(금융 · 의료 · 공공 …)의 다른 업종이 승인받은 사진. 업종 트렌드 · 경쟁 비교 · 구독 장에만 쓴다
  //   (고객 과제 사진은 그 고객의 업종 사진이어야 한다 — 없으면 겹친 채로 둔다)
  const group = content.v[vid].g;
  const wider = content.order.filter((v) => v !== vid && content.v[v].g === group).flatMap((v) => VENUE[v] || []).filter((a, i, all) => all.indexOf(a) === i && !pool.includes(a));
  let changed = 0; const left = [];
  const seen = new Map(); // 그림 → 그 그림을 남기는 자리
  // 공간 장 등 바꾸지 않는 자리가 먼저 그 그림을 갖는다
  for (const u of body.filter((x) => !x.swap)) if (!seen.has(u.key)) seen.set(u.key, u);
  for (const u of body.filter((x) => x.swap)) {
    if (!seen.has(u.key)) { seen.set(u.key, u); continue; }
    const cap = captionOf(u.o, u.slot);
    let free = pool.filter((a) => !taken.has(pic(a)));
    if (!free.length && /^L_SUB_/.test(u.o.f)) {
      // 구독 장 — 그 칸에 장이 원래 갖고 있는 구독 공식 그림으로 되돌린다(덱의 다른 곳에 없을 때)
      const own = (defaults(u.o.f).img[u.slot] || {}).src;
      if (own && !taken.has(pic(own))) { u.o.img[u.slot] = { ...defaults(u.o.f).img[u.slot] }; taken.add(pic(own)); seen.set(pic(own), u); changed++; continue; }
    }
    if (!free.length && u.o.f !== 'L_TOC_UAPAIN') free = wider.filter((a) => !taken.has(pic(a)));
    if (!free.length) { left.push(`#${u.k + 1} ${u.o.f}`); continue; }
    // 그 칸의 글과 설명이 가까운 것 → 이 장에 아직 없는 현장의 것 → 승인 목록의 차례
    const here = new Set(Object.values(u.o.img || {}).filter(scene).map((im) => siteOf(im.src)));
    const best = free.map((a, i) => ({ a, i, n: near(cap, CAPTION.get(a) || ''), dup: here.has(siteOf(a)) ? 1 : 0 })).sort((x, y) => y.n - x.n || x.dup - y.dup || x.i - y.i)[0].a;
    const { pos: _pos, ...old } = u.o.img[u.slot];
    u.o.img[u.slot] = { ...old, src: best, ...(CAPTION.get(best) ? { name: CAPTION.get(best) } : {}) };
    taken.add(pic(best)); seen.set(pic(best), u); changed++;
  }
  // 간지(파트 첫 장) — 간지 사진이 본문 장의 사진과 같으면 이 업종의 아직 쓰지 않은 승인 사진으로 바꾼다(dividers).
  //   간지는 화면 전체 배경이라 가로로 넓고 큰 사진부터 고른다. 다른 업종의 사진은 쓰지 않는다 — 남은 사진이 없으면 그대로 둔다.
  //   목차 장의 그 파트 사진은 간지 사진과 같은 것이므로 함께 바꾼다. 원본 자료가 정해 준 사진(실제 고객의 공식 사진)은 그대로.
  if (dividers) {
    const inBody = new Set(body.map((u) => pic(u.o.img[u.slot].src)));
    const wide = (a) => { const d = DIMS[a]; if (!d) return [0, 0]; const r = d[0] / d[1]; return [r >= 1.3 && r <= 2.4 ? 1 : 0, d[0]]; };
    for (const u of uses.filter((x) => DIVIDER.test(x.o.f))) {
      const from = u.o.img[u.slot].src;
      if (fixed.has(from) || !inBody.has(pic(from))) continue;
      const free = pool.filter((a) => !taken.has(pic(a))).map((a, i) => ({ a, i, w: wide(a) })).sort((x, y) => y.w[0] - x.w[0] || y.w[1] - x.w[1] || x.i - y.i);
      if (!free.length) { left.push(`#${u.k + 1} ${u.o.f}`); continue; }
      const best = free[0].a;
      for (const v of uses.filter((x) => x === u || (INDEX.test(x.o.f) && x.o.img[x.slot].src === from))) { const { pos: _pos, ...old } = v.o.img[v.slot]; v.o.img[v.slot] = { ...old, src: best }; }
      taken.add(pic(best)); changed++;
    }
  }
  if (left.length) notes.push(`${id}: 겹친 사진을 바꿀 승인된 현장 사진이 모자람 — ${left.join(' · ')}`);
  return changed;
}

/* ---------- 덱 → 샘플 시나리오 모양 ---------- */
// 표지 묶음에는 표지 한 장만, 목차 장은 첫 파트 묶음 앞으로. 파트 이름은 관리자 목록 이름(제안 개요 · 시장 분석 (MI) …)
function shape(flow0, fills0, id) {
  const [open, ...parts] = flow0;
  const cover = open.slides[0]; const index = open.slides.slice(1);
  const n = parts.length;
  const flow = [{ key: 'open', name: '표지', goal: '제안서와 고객을 소개한다', slides: [{ f: cover.f, role: '표지 · 제안서와 프로젝트 소개' }] }];
  const story = {};
  parts.forEach((g, i) => {
    const label = partLabel(g.toc);
    const name = `${i === 0 ? '목차 · ' : ''}${pad(i + 1)} ${label}`;
    const slides = [...(i === 0 ? index.map((x) => ({ f: x.f, role: `${n}개 파트 목차 · 사진 카드` })) : []), ...g.slides.map((x) => ({ f: x.f, role: x.role }))];
    flow.push({ key: g.key, name, goal: g.goal, toc: g.toc, slides });
    story[name] = { type: toc.TOCS[g.toc].type, items: slides.map((x) => x.role).slice(0, 8) };
  });
  const fills = fills0.map((o, k) => complete(structuredClone(o), `${id}#${k + 1}`));
  if (flow.reduce((a, g) => a + g.slides.length, 0) !== fills.length) errors.push(`${id}: 장 수와 채움 수가 다름`);
  return { flow, fills, story, names: parts.map((g) => partLabel(g.toc)) };
}
const noPlaceholder = (s) => String(s || '').replace(/\s*\[0+\]\S*/g, '').replace(/\s{2,}/g, ' ').trim();
const minutes = (n) => Math.max(10, Math.round((n * 1.2) / 5) * 5);

const out = { about: '샘플 버티컬 시나리오(업종 표준 제안서 44종을 뺀 나머지) — 관리자 구성 × 업종 × 고객 자료로 조립한 덱. app/scripts/build_sample_scenarios.mjs 가 app/data/sample_scenarios.json 에서 만든다. 손으로 고치지 말 것.',
  // 비워 둘 수 있는 글 칸이 있는 장(정규식) — 그 밖의 장은 모든 글 칸 · 사진 칸이 차 있다(app/tests/vertical-proposals.mjs 가 이 값으로 확인한다)
  mayBlank: MAY_BLANK.source,
  scenarios: [], fills: {}, story: {}, customers: {} };
const seen = new Set(); const photoSwaps = {};
const DIVIDER_KINDS = new Set(['new', 'renew', 'compete', 'scale', 'brief']);
for (const x of spec.samples) {
  const id = x.id;
  if (seen.has(id)) { errors.push(`${id}: 같은 id 가 두 번`); continue; } seen.add(id);
  const T0 = tplOf(x.tid);
  if (!T0) { errors.push(`${id}: 구성 ${x.tid} 을(를) 찾지 못함`); continue; }
  const V0 = content.v[x.vid]; const D0 = toc.stdDeck(x.vid);
  if (!V0 || !D0) { errors.push(`${id}: 업종 ${x.vid} 을(를) 찾지 못함`); continue; }
  const std = D0.s; // 그 업종 표준 제안서 — 제품 · 솔루션 · 사례 목록과 (auto) 이야기
  let deck; let narr; let keymen; let note; let customer;
  if (x.auto) {
    // 구성 × 업종 그대로 — 이야기도 그 업종 표준 제안서에서 만든다(조립기가 올려 둔 시나리오)
    const s0 = toc.ensureTocScenario(x.tid, x.vid);
    if (!s0) { errors.push(`${id}: 조립 실패`); continue; }
    deck = shape(s0.flow, FILLS[s0.id], id);
    photoSwaps[id] = distinctPhotos(deck.fills, x.vid, id);
    customer = FILL_CUSTOMER[s0.id];
    const st = STORY[s0.id] || {};
    keymen = structuredClone(st.keymen || []);
    if (x.need && keymen.length) { // 이 구성을 고른 이유(구독 요구) — 예산을 쥔 키맨, 없으면 비중이 가장 큰 키맨의 요구에 한 줄
      const fin = keymen.findIndex((k) => /재무|구매|예산|경영지원|총무|행정/.test(k[0]));
      const k = fin >= 0 ? fin : keymen.reduce((a, m, i) => (m[1] > keymen[a][1] ? i : a), 0);
      keymen[k] = [keymen[k][0], keymen[k][1], [...keymen[k][2], x.need]];
    }
    note = T0.desc;
    narr = { title: x.title || s0.title, short: deck.names.join(' → '), situation: s0.situation, signals: s0.signals, audience: s0.audience, criteria: s0.criteria, thesis: s0.thesis, diff: s0.diff, tone: s0.tone,
      messages: s0.messages, ask: noPlaceholder(s0.ask), next: s0.next, prep: s0.prep, kpis: s0.kpis, objections: s0.objections, fit: T0.desc, avoid: s0.avoid };
  } else {
    const V = {};
    // 과제 사진 — 사진 주소면 그 사진(실제 고객의 공식 사진), 아니면 그 과제가 드러나는 업종 공간(이름의 일부)의 사진. 한 장에 같은 사진을 두 번 쓰지 않는다
    const painPhoto = (key, i) => {
      if (!key) return (V0.pains[i] && V0.pains[i][2]) || V0.cover;
      if (/^(\/|img\/)/.test(key)) return key;
      const sp = V0.sp.find((s0) => s0.n.includes(key));
      if (!sp) { errors.push(`${id}: 과제 사진의 공간 '${key}' 을(를) ${x.vid} 에서 찾지 못함 — ${V0.sp.map((s0) => s0.n).join(' / ')}`); return V0.cover; }
      return sp.ph;
    };
    if (x.pains) {
      if (x.pains.length !== 3) errors.push(`${id}: 과제는 셋`);
      V.pains = x.pains.map((p, i) => [p[0], p[1], painPhoto(p[2], i), p[3] || '']); // p[3]: 과제를 드러내는 숫자 하나(있을 때)
      const figs = x.pains.filter((p) => p[3]).length; if (figs && figs !== 3) errors.push(`${id}: 과제의 숫자는 셋 모두에 있거나 모두 없어야 한다`);
      if (new Set(V.pains.map((p) => p[2])).size !== 3) errors.push(`${id}: 과제 사진이 겹침`);
    }
    if (x.photo) V.cover = x.photo; // 당사의 이해 간지 · 목차 장의 사진(실제 고객의 공식 사진)
    if (x.painTitle) V.painTitle = x.painTitle;
    if (x.prof) V.prof = x.prof;
    if (x.region) { // 사업장 지역 분석 — 권역 여섯 곳의 수가 합계와 맞아야 한다
      const R = x.region; const sum = (R.regions || []).reduce((a, v) => a + (Number(v) || 0), 0);
      if (!R.regions || R.regions.length !== toc.UA_REGIONS.length) errors.push(`${id}: 지역 분석의 권역은 ${toc.UA_REGIONS.length}곳(${toc.UA_REGIONS.join(' · ')})`);
      else if (sum !== Number(R.total)) errors.push(`${id}: 지역 분석의 권역 합(${sum})이 합계(${R.total})와 다름`);
      if (!R.insights || R.insights.length !== 2) errors.push(`${id}: 지역 분석의 읽을 것은 둘`);
      V.region = R;
    }
    const made = toc.composeSample({ tid: x.tid, vid: x.vid, cust: x.customer, ua: x.ua, V, G: x.G, cover: x.cover ? { f: x.cover.f, t: x.cover.t, img: x.cover.img } : null });
    if (!made) { errors.push(`${id}: 조립 실패`); continue; }
    // 내용이 없는데 장이 들어간 경우 — 자리표시([00])인 업종 기본 내용이 샘플에 남지 않게
    const kinds = made.T.tocs.includes('ua') ? made.T.ua || [] : [];
    if (kinds.includes('prof') && !x.prof) errors.push(`${id}: 현황 지표 장이 있는데 지표(prof)가 없음`);
    if (kinds.includes('region') && !x.region) errors.push(`${id}: 사업장 지역 분석 장이 있는데 자료(region)가 없음`);
    if (kinds.includes('pain') && !x.pains) errors.push(`${id}: 고객 과제 장이 있는데 과제가 없음`);
    deck = shape(made.flow, made.fills, id);
    const given = [x.photo, x.prof && x.prof[2], x.region && x.region.photo, ...(x.pains || []).map((p) => p[2])].filter((a) => typeof a === 'string' && /^(\/|img\/)/.test(a));
    // 간지 사진까지 겹치지 않게 하는 것은 2026-12-02 에 손본 종류(신규 · 교체 · 경쟁 · 확산 · 첫 미팅)만 — 운영 효율 · 서비스 제안 샘플은 그대로 둔다(사용자 지시: 그 종류는 제외)
    photoSwaps[id] = distinctPhotos(deck.fills, x.vid, id, new Set(given), { dividers: DIVIDER_KINDS.has(x.req) });
    customer = x.customer; keymen = x.keymen; note = x.note;
    narr = Object.fromEntries(['title', 'short', 'situation', 'signals', 'audience', 'criteria', 'thesis', 'diff', 'tone', 'messages', 'ask', 'next', 'prep', 'kpis', 'objections', 'fit', 'avoid'].map((k) => [k, x[k]]));
    for (const [k, v] of Object.entries(narr)) if (v == null || (typeof v === 'string' && !v.trim())) errors.push(`${id}: ${k} 없음`);
  }
  if (!keymen || !keymen.length || keymen.reduce((n, k) => n + k[1], 0) !== 100) errors.push(`${id}: 키맨 비중 합이 100 이 아님`);
  const text = JSON.stringify(deck.fills);
  if (/\[0+\]|\[확인 필요\]/.test(text)) errors.push(`${id}: 자리표시([00] · [확인 필요])가 남음 — ` + (text.match(/[^"]{0,24}\[0+\][^"]{0,12}/) || [''])[0]);
  const s = {
    id, req: x.req, ind: std.ind || x.ind || null, strategy: x.strategy, ending: x.ending, minutes: minutes(deck.fills.length),
    ...narr, logic: deck.names, flow: deck.flow,
    products: [...std.products], solutions: [...std.solutions], cases: [...std.cases],
    toc: x.tid, tocV: x.vid, coverRevision: 'single-photo-cover-v1',
    ...(x.auto && std.vs ? { vs: std.vs } : {}),
    // 구독 샘플이 쓰는 구독 항목(이 업종의 패키지 + B2B 삼성 AI 구독 + B2B 블루패스) — 대화형 제안서의 DSS 추천이 읽는다(services/proposal-chat/recommend.js)
    ...(x.req === 'subs' && V0.sub ? { subs: [V0.sub.pkg, 'sub_b2b_ai', 'sub_bluepass_b2b'].filter(Boolean) } : {}),
  };
  if (x.req === 'subs' && !deck.fills.some((o) => /^L_SUB_/.test(o.f))) errors.push(`${id}: 구독 샘플인데 구독 장이 없음`);
  out.scenarios.push(s); out.fills[id] = deck.fills; out.story[id] = { keymen, note, parts: deck.story }; out.customers[id] = customer;
}

const summary = out.scenarios.map((s) => `${s.id.padEnd(24)} ${s.req.padEnd(8)} ${String(s.toc).padEnd(28)} ${s.tocV.padEnd(13)} ${String(out.fills[s.id].length).padStart(2)}장  ${s.logic.join(' → ')}`);
if (errors.length) { console.error(summary.join('\n')); console.error(`\n✗ 오류 ${errors.length}\n  ` + errors.slice(0, 60).join('\n  ')); process.exit(1); }
const json = JSON.stringify(out);
if (check) {
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (cur !== json) { console.error('✗ sample_scenarios.json 이 원본 자료와 다릅니다 — node app/scripts/build_sample_scenarios.mjs'); process.exit(1); }
  console.log(`✓ 샘플 ${out.scenarios.length}개 — 원본 자료와 같음`);
} else {
  fs.writeFileSync(OUT, json);
  console.log(summary.join('\n'));
  console.log(`사진 겹침 — 시장 분석 · 구독 장 · 간지 ${Object.values(photoSwaps).reduce((a, n) => a + n, 0)}칸을 승인된 현장 사진으로 바꿈` + (notes.length ? '\n  ' + notes.join('\n  ') : ''));
  console.log(`✓ 샘플 ${out.scenarios.length}개 → ${path.relative(ROOT, OUT)} (${Math.round(json.length / 1024)} KB)`);
}
