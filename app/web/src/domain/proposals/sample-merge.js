// 샘플 버티컬 시나리오 활용 — 샘플의 목차 · 장 · 사진은 그대로 쓰되, 샘플 고객에게만 맞는 것은 남기지 않기 위한 계산(순수 — DOM · 서버 없음).
//   제품: 샘플에 있는 제품은 다 쓴다. 사용자의 제품과 품목이 겹치는 샘플 제품만 사용자의 제품으로 바꾼다(사용자의 요구가 우선).
//         품목이 겹치지 않는 사용자의 제품은 연결만 더한다(장은 바꾸지 않는다).
//   이름: 샘플 고객의 이름(회사 · 브랜드 · 현장)은 모두 이 제안서의 고객 이름으로 — 조사도 받침에 맞춘다(renamer).
//   덱:   표지의 제목 · 날짜, 바닥글의 덱 이름은 이 제안서의 것으로(coverPlan · deckFooter).
//   수치: 샘플 고객의 규모 · 수량 · 일정이 든 칸은 서버(chat.sample_patch)가 요구사항의 값으로 바꾸거나 [00]으로 답하고, 여기서 수치 없는 글로 정리한다(settleUnknown).
// 고칠 칸을 묻는 일과 적용은 services/proposal-chat/sample-adapt.js.
import { stripPlaceholders, unitOnly } from '../slides/placeholders.js';

/**
 * 샘플 제품 + 사용자 제품 → { products, swaps: [{ from, to }], added: [id] }
 *   kindsOf(id) → 그 제품의 품목 키 목록(제품군 id · 분류). 키를 하나라도 함께 가지면 같은 품목이다.
 *   같은 품목의 샘플 제품이 사용자 제품보다 많으면 남는 샘플 제품도 마지막 사용자 제품으로 바뀐다(사용자가 고른 것이 그 품목의 답이다).
 */
export function mergeSampleProducts(sampleIds, userIds, kindsOf) {
  const sample = [...new Set(sampleIds || [])], mine = [...new Set(userIds || [])];
  const inSample = new Set(sample);
  const fresh = mine.filter((id) => !inSample.has(id)); // 샘플에 없는 사용자 제품 — 바꿔 넣을 후보
  const kinds = new Map([...sample, ...fresh].map((id) => [id, new Set((kindsOf(id) || []).filter(Boolean))]));
  const shares = (a, b) => { for (const k of kinds.get(a)) if (kinds.get(b).has(k)) return true; return false; };
  const products = [], swaps = [], used = new Set();
  const push = (id) => { if (!products.includes(id)) products.push(id); };
  for (const sid of sample) {
    const fit = fresh.filter((id) => shares(sid, id));
    if (!fit.length) { push(sid); continue; }
    const to = fit.find((id) => !used.has(id)) || fit[fit.length - 1];
    used.add(to); swaps.push({ from: sid, to }); push(to);
  }
  const added = fresh.filter((id) => !used.has(id));
  for (const id of added) push(id);
  return { products, swaps, added };
}

/** ids 를 순서대로 합친다(중복 없이) */
export const unionIds = (...lists) => [...new Set(lists.flatMap((l) => l || []))];

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** 낱말 바꾸기 규칙 [[찾을 말, 바꿀 말]] → 한 번에 바꾸는 함수(긴 말부터 — 'A 커피 본사'가 'A 커피'보다 먼저). 바꿀 것이 없으면 null */
export function replacer(pairs) {
  const list = (pairs || []).filter(([a, b]) => a && b != null && a !== b).sort((x, y) => y[0].length - x[0].length);
  if (!list.length) return null;
  const table = new Map(list);
  const re = new RegExp(list.map(([a]) => escapeRe(a)).join('|'), 'g');
  return (text) => String(text).replace(re, (hit) => table.get(hit));
}
/** 장의 글 칸 값(문자열 또는 { html }) 안의 낱말을 바꾼다 — 바뀐 것이 없으면 같은 값을 그대로 돌려준다 */
export function replaceIn(value, swap) {
  if (!swap || value == null) return value;
  if (typeof value === 'string') { const next = swap(value); return next === value ? value : next; }
  if (typeof value === 'object' && typeof value.html === 'string') {
    // 태그 이름 · 속성은 건드리지 않고 글만
    const next = value.html.replace(/(^|>)([^<]+)/g, (all, lead, text) => lead + swap(text));
    return next === value.html ? value : { ...value, html: next };
  }
  return value;
}

const compact = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9가-힣]/g, '');
/** 글에 그 제품이 나오는가 — 모델 코드(4자 이상) 또는 제품 이름 전체가 글에 있다 */
export function mentionsProduct(text, product) {
  if (!product) return false;
  const body = compact(text);
  const codes = [product.model, ...(product.models || [])].map(compact).filter((c) => c.length >= 4);
  if (codes.some((c) => body.includes(c))) return true;
  const name = compact(product.name);
  return name.length >= 8 && body.includes(name);
}

/** 제안서 이름 — 사용자가 지은 이름이 없으면 고객사 + 샘플 제목(샘플 고객사 이름은 뺀다) */
export function adaptedTitle({ current, customer, sampleTitle, sampleCustomer }) {
  const own = String(current || '').trim();
  if (own && own !== '새 제안서') return own;
  let title = String(sampleTitle || '').trim();
  if (sampleCustomer) title = title.split(sampleCustomer).join('').replace(/^[\s·—-]+|[\s·—-]+$/g, '').trim();
  return [String(customer || '').trim(), title].filter(Boolean).join(' · ') || '새 제안서';
}

// ---------------------------------------------------------------- 이름: 샘플 고객 → 이 제안서의 고객
const isHangul = (ch) => { const c = ch.charCodeAt(0); return c >= 0xAC00 && c <= 0xD7A3; };
/** 낱말이 받침으로 끝나는가 — true | false | null(한글 · 숫자로 끝나지 않아 알 수 없음). rieul: ㄹ 받침인가 */
export function endsWithBatchim(word, rieul = false) {
  const s = String(word || '').replace(/[\s)\]"'”’]+$/g, ''); const ch = s[s.length - 1];
  if (!ch) return null;
  if (isHangul(ch)) { const k = (ch.charCodeAt(0) - 0xAC00) % 28; return rieul ? k === 8 : k !== 0; }
  if (/[0-9]/.test(ch)) return rieul ? '178'.includes(ch) : '013678'.includes(ch); // 영 일 삼 육 칠 팔 — 일 · 칠 · 팔은 ㄹ
  return null;
}
const JOSA = [['은', '는'], ['이', '가'], ['을', '를'], ['과', '와'], ['으로', '로']]; // [받침 뒤, 받침 없는 말 뒤]
const AFTER_JOSA = /[\s,.·:;!?)\]”’"'…—–-]/;
/** name 바로 뒤의 글(tail) 앞머리가 조사면 name 의 받침에 맞는 조사 → { josa, skip(원래 조사의 글자 수) } | null(조사가 아니거나 받침을 알 수 없음) */
export function josaFor(name, tail) {
  const batchim = endsWithBatchim(name);
  if (batchim == null || !tail) return null;
  for (const pair of JOSA) for (const form of pair) {
    if (!tail.startsWith(form)) continue;
    const next = tail[form.length];
    if (next && !AFTER_JOSA.test(next)) continue; // 조사가 아니라 다음 낱말의 첫 글자(「이용」 · 「가맹」)
    const josa = pair[0] === '으로' ? (batchim && !endsWithBatchim(name, true) ? '으로' : '로') : batchim ? pair[0] : pair[1];
    return { josa, skip: form.length };
  }
  return null;
}
/** name 바로 뒤의 글의 조사를 name 의 받침에 맞게 고친다 — ('한빛은행', '는 본사와 …') → '은 본사와 …' */
export function josaAfter(name, tail) {
  const fix = josaFor(name, tail);
  return fix ? fix.josa + tail.slice(fix.skip) : tail;
}
/** 샘플 고객 이름에서 찾을 수 있는 별칭 — 이름 전체와 앞에서부터의 낱말 묶음(「루미아 시네마 사업부」 → 「루미아 시네마」 · 「루미아」), 그리고 따로 적어 둔 이름(extra). 긴 것부터 */
export function customerAliases(full, extra = []) {
  const name = String(full || '').trim();
  const words = name.split(/\s+/).filter(Boolean);
  const out = [name, ...(extra || [])];
  for (let k = words.length - 1; k >= 1; k--) { const head = words.slice(0, k).join(' '); if (head.replace(/\s/g, '').length >= 2) out.push(head); }
  return [...new Set(out.filter((x) => x && x.replace(/\s/g, '').length >= 2))].sort((a, b) => b.length - a.length);
}
// 업종 표준 제안서는 고객 자리에 업종 이름을 쓴다(「카페·베이커리의 5개 공간」). 업종을 말하는 곳(「AI 카페」 · 「카페·베이커리 사례」)은 그대로 두고
// 고객을 가리키는 곳만 바꾼다 — 칸의 끝 · 줄 끝이거나 구분 기호 · 조사가 바로 뒤에 올 때(composer auto.py swap_cust 와 같은 규칙).
const GENERIC_AFTER = /^(?:$|\n|\s*[,.:·—–]|의|은|는|이|가|에|와|과|도|를|을|만)/;
/**
 * 샘플 고객의 이름들(aliases)을 이 제안서의 고객 이름(to)으로 바꾸는 함수 — 뒤따르는 조사도 맞춘다. 바꿀 것이 없으면 null.
 * generic: 업종 이름이 고객 자리에 든 샘플(업종 표준 제안서) — 고객을 가리키는 곳만.
 */
export function renamer(aliases, to, { generic = false } = {}) {
  const target = String(to || '').trim();
  const list = [...new Set((aliases || []).map((a) => String(a || '').trim()).filter((a) => a && a !== target && !target.includes(a)))].sort((a, b) => b.length - a.length);
  if (!target || !list.length) return null;
  const re = new RegExp(list.map(escapeRe).join('|'), 'g');
  return (text) => {
    const source = String(text);
    let out = '', at = 0, m;
    re.lastIndex = 0;
    while ((m = re.exec(source))) {
      const end = m.index + m[0].length, tail = source.slice(end);
      // 업종을 말하는 곳(「AI 카페」 · 「카페·베이커리 사례」)은 건너뛴다
      if (generic && (/AI\s?$/.test(source.slice(Math.max(0, m.index - 3), m.index)) || !GENERIC_AFTER.test(tail))) continue;
      const fix = josaFor(target, tail);
      out += source.slice(at, m.index) + target + (fix ? fix.josa : '');
      at = end + (fix ? fix.skip : 0);
      re.lastIndex = at;
    }
    return at ? out + source.slice(at) : source;
  };
}

// ---------------------------------------------------------------- 덱의 이름: 바닥글 · 표지
const DEFAULT_TITLES = new Set(['', '새 제안서', '제안서']);
/** 바닥글의 덱 이름 — 고객 이름은 한 번만: 제목이 고객 이름을 품고 있으면 제목 그대로(composer auto.py deck_footer 와 같은 규칙) */
export function deckFooter(customer, title, fallback = '') {
  const c = String(customer || '').trim(); let t = String(title || '').trim();
  if (DEFAULT_TITLES.has(t) || t === c) t = String(fallback || '').trim();
  if (c && t && t.includes(c)) return t;
  return [c, t].filter(Boolean).join(' · ');
}
/** 제목에서 맨 앞의 고객 이름을 뗀다(표지에 고객 이름 칸이 따로 있을 때) — 'C 커피 디지털 메뉴보드 전환 제안' → '디지털 메뉴보드 전환 제안' */
export function titleWithoutCustomer(title, customer) {
  const t = String(title || '').trim(), c = String(customer || '').trim();
  if (!c || !t.startsWith(c)) return t;
  return t.slice(c.length).replace(/^[\s·—–:,-]+/, '').trim() || t;
}
/** 긴 제목을 두 줄로 — 가운데에 가장 가까운 띄어쓰기에서 나눈다(짧으면 한 줄) */
export function twoLines(text, single = 12) {
  const t = String(text || '').trim();
  if ([...t].length <= single || !t.includes(' ')) return [t];
  const mid = t.length / 2; let best = -1;
  for (let i = t.indexOf(' '); i >= 0; i = t.indexOf(' ', i + 1)) if (best < 0 || Math.abs(i - mid) < Math.abs(best - mid)) best = i;
  return [t.slice(0, best).trim(), t.slice(best + 1).trim()].filter(Boolean);
}
const escapeHtml = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
/** 여러 줄 글을 칸 값으로 — 한 줄이면 문자열, 여러 줄이면 { html }(줄바꿈은 <br/>) */
export const linesValue = (lines) => (lines.length > 1 ? { html: lines.map(escapeHtml).join('<br/>') } : lines[0] || '');
const COVER_DATE = /^(20\d\d)\.\s?(\d{1,2})(?:\.\s?(\d{1,2}))?$/;
const COVER_FIXED = /^(?:SAMSUNG|BUSINESS PROPOSAL|CONFIDENTIAL.*|삼성전자.*|고객사\s*로고)$/i;
/**
 * 표지의 칸을 이 제안서의 것으로 — cells: [{ i, text, fs(글자 크기) }](그린 순서), aliases: 샘플 고객의 이름들.
 * → { set: { [i]: 값 }, title: i | null, tagline: i | null }
 *   제목(가장 큰 글자): 샘플이 제목 안에 고객 이름을 적었으면 「고객 이름 / 제안 이름」 두 줄, 고객 이름 칸이 따로 있으면 제안 이름만.
 *   날짜: 오늘(샘플이 일까지 적었으면 일까지). tagline: 제목 아래의 한 줄 — 샘플의 문장이라 서버가 요구사항으로 다시 쓴다.
 */
export function coverPlan(cells, { aliases = [], customer = '', title = '', now = new Date() } = {}) {
  const set = {};
  const names = new Set(aliases);
  const body = [];
  for (const cell of cells || []) {
    const text = String(cell.text || '').trim();
    const date = COVER_DATE.exec(text);
    if (date) { set[cell.i] = `${now.getFullYear()}. ${String(now.getMonth() + 1).padStart(2, '0')}` + (date[3] ? `. ${String(now.getDate()).padStart(2, '0')}` : ''); continue; }
    if (COVER_FIXED.test(text)) continue;
    if (names.has(text)) { if (customer) set[cell.i] = customer; continue; }
    body.push({ ...cell, text });
  }
  if (!body.length) return { set, title: null, tagline: null };
  const head = body.reduce((a, b) => ((b.fs || 0) > (a.fs || 0) ? b : a), body[0]);
  const named = [...names].some((n) => head.text.includes(n)); // 샘플이 제목 안에 고객 이름을 적었다
  const own = String(title || '').trim();
  if (own && !DEFAULT_TITLES.has(own)) {
    const rest = titleWithoutCustomer(own, customer);
    set[head.i] = linesValue(named && customer ? [customer, ...(rest === own && own.includes(customer) ? [] : [rest])] : twoLines(rest));
  }
  const after = body.slice(body.indexOf(head) + 1).find((c) => (c.fs || 0) < (head.fs || 0) && [...c.text].length >= 8);
  return { set, title: head.i, tagline: after ? after.i : null };
}

// ---------------------------------------------------------------- 수치: 샘플 고객의 규모 · 수량 · 일정
// 번호 · 쪽 표시 · 모델 코드뿐인 칸은 볼 것이 없다 — 그 밖에 숫자가 든 칸은 서버가 샘플 고객의 수치인지 본다
const NUMBERING = /^(?:Q?\d{1,2}|STEP\s?\d{1,2}|\d{1,2}\s*\/\s*\d{1,2}|pp?\.\s?\d+(?:\s?[–-]\s?\d+)?|CONFIDENTIAL\s*·\s*\d+|\d{1,2}\s*·\s*[^\d]*)$/i;
const MODEL_CODE = /[A-Za-z]{1,}[-\s]?\d+[A-Za-z0-9-]*|\d+[A-Za-z]{2,}\d*/g;
// 장에 크게 적힌 숫자 하나(KPI) — '46' · '8.6' · '82%' · '3.2일'. 차례 번호('01' · '3')와는 글자 크기와 앞의 0 으로 가른다
const BIG_NUMBER = /^[~약]?\s?(\d[\d,.]*)\s?(?:%|%p|일|건|곳|대|명|시간|분|주|개월|년|배|점|원|만\s?원|억|조)?$/;
/** 이 칸이 큰 숫자 하나인가 — fs: 그 칸의 글자 크기(px). 한 자리 수와 0 으로 시작하는 수는 차례 번호다 */
export function isBigFigure(text, fs = 0) {
  const m = BIG_NUMBER.exec(String(text || '').trim());
  if (!m || fs < 24) return false;
  return !/^0\d/.test(m[1]) && (m[1].replace(/[,.]/g, '').length >= 2 || /[^\d\s]/.test(String(text).trim().replace(m[1], '')));
}
/** 이 칸에 사실로서의 숫자가 있는가(샘플 고객의 수치일 수 있다) */
export function hasFigure(text) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  if (!/\d/.test(t) || NUMBERING.test(t)) return false;
  return /\d/.test(t.replace(MODEL_CODE, ' '));
}
/**
 * 서버가 고쳐 쓴 칸들(rows: [{ i, text }] — 모르는 수치는 [00])을 수치 없는 글로 정리한다 → Map(i → 글). order: 장의 칸 [{ i, text, fs? }](그린 순서).
 * 수치만 있던 칸은 빈 글이 되고, 그 수치에 딸린 바로 다음 칸도 함께 비운다 — 단위뿐인 칸('명' · '만 원'), 큰 숫자 아래의 작은 이름표('전 매장 반영 소요').
 */
// 수치가 빠진 뒤 남는 꼬리 — 수치를 세던 말만 남은 마디('매장당' · '층마다' · '약')와 끝에 걸린 이음표('지금 → 바라는 모습 —')
const DANGLING_PIECE = /^(?:[가-힣]{1,4}(?:당|마다)|약|총|평균|최대|최소|기준|이상|이하|내외)$/;
// 수치와 그 수치가 세던 말뿐인 마디('[00]개 객실층' · '약 [00]곳') — 수치가 없으면 마디째 뜻이 없다(앞에 이름이 오는 '메뉴보드 [00]대'는 이름이 남는다)
const COUNT_ONLY_PIECE = /^(?:약|총|전체|전)?\s*\[00\]\S{0,3}(?:\s?[가-힣]{1,5})?$/;
/** 서버가 고쳐 쓴 글 → 수치 없는 글: 자리표시([00])와 그 수치만 세던 말을 걷고, 끝에 걸린 이음표('지금 → 바라는 모습 —')를 정리한다 */
export function withoutUnknown(text) {
  let out = String(text || '');
  if (out.includes('[00]')) {
    // 마디(가운뎃점 · 줄표로 나뉜 구절)마다 본다 — 뺀 마디 앞의 구분 기호도 함께 뺀다
    const parts = out.split(/(\s*·\s*|\s+[—–]\s+)/);
    const kept = [];
    for (let k = 0; k < parts.length; k += 2) {
      const piece = parts[k].trim();
      if (COUNT_ONLY_PIECE.test(piece)) continue;
      const clean = piece.includes('[00]') ? stripPlaceholders(piece) : piece;
      if (!clean || DANGLING_PIECE.test(clean)) continue;
      kept.push([k > 0 ? parts[k - 1] : '', clean]);
    }
    out = kept.map(([sep, piece], n) => (n ? sep : '') + piece).join('');
  }
  out = out.replace(/\s*[—–]\s*$/, '').replace(/^\s*[—–]\s*/, '').replace(/\(\s*\)/g, '').replace(/\s+/g, ' ').trim();
  return /[가-힣A-Za-z0-9]/.test(out) ? out : '';
}
const SOURCE_NOTE = /인터뷰|조사|실측|기록|출처|자료|기준$/; // 샘플 고객을 조사했다는 문구 — 통째로 사라져도 된다
/** 칸이 통째로 비게 됐을 때 남길 이름 — 「무풍 에어컨 4Way · 22대 · 층마다 2대」의 맨 앞 마디(수치가 아닌 제품 · 공간 이름). 없으면 '' */
function leadingName(text, excluded = []) {
  const pieces = String(text || '').split(/\s*·\s*/);
  const lead = (pieces[0] || '').trim();
  if (pieces.length < 2 || !lead || hasFigure(lead) || SOURCE_NOTE.test(lead) || excluded.some((w) => lead.includes(w))) return '';
  return lead;
}
export function settleUnknown(rows, order = [], { excluded = [] } = {}) {
  const out = new Map();
  const at = new Map(order.map((c, k) => [Number(c.i), k]));
  for (const row of rows || []) {
    const k = at.get(Number(row.i));
    const me = k == null ? null : order[k], next = k == null ? null : order[k + 1];
    // 모델이 이름까지 지워 칸이 통째로 비면 맨 앞의 이름은 남긴다(수치만 있던 칸 · 조사 문구 · 제외한 대상은 그대로 비운다)
    const text = withoutUnknown(String(row.text || '')) || (me ? leadingName(me.text, excluded) : '');
    out.set(Number(row.i), text);
    if (text) continue;
    if (!next || out.has(Number(next.i))) continue;
    const caption = me && [...String(me.text)].length <= 10 && (next.fs || 0) < (me.fs || 0) && [...String(next.text)].length <= 24 && !/\d/.test(next.text);
    if (unitOnly(next.text) || caption) out.set(Number(next.i), '');
  }
  return out;
}

// ---------------------------------------------------------------- 규모 수치: 요구사항이 말하지 않은 것은 남기지 않는다
// 대수 · 매장 수 · 객실 수 같은 설치 규모는 제품의 사양이 아니라 그 고객의 사실이다 — 샘플 고객의 값이 한 칸이라도 남으면 틀린 제안서가 된다.
// 서버가 고쳐 쓴 뒤에도 남은 규모 수치 가운데 요구사항이 같은 종류의 값으로 말하지 않은 것은 걷어 낸다(모델이 놓친 칸의 안전망).
const SCALE = { // 종류 → 단위(같은 종류끼리만 요구사항의 값과 견준다 — 객실 300실이 에어컨 300대를 뜻하지는 않는다)
  site: ['개 매장', '개 지점', '개 점포', '개 영업점', '개 점', '곳'],
  room: ['개 객실', '객실', '실', '세대', '병상', '호실'],
  device: ['대'],
  block: ['개 객실층', '개 병동', '개 단지', '개 동', '개 층', '개교', '학급'],
};
const SCALE_UNITS = Object.entries(SCALE).flatMap(([kind, units]) => units.map((u) => [u.replace(/\s/g, ''), kind, u.replace(/ /g, '\\s?')])).sort((a, b) => b[0].length - a[0].length); // 긴 단위부터
const SCALE_RE = new RegExp('(\\d[\\d,]*)\\s?(' + SCALE_UNITS.map((u) => u[2]).join('|') + ')', 'g');
const scaleClass = (unit) => (SCALE_UNITS.find((u) => u[0] === String(unit).replace(/\s/g, '')) || ['', ''])[1];
const MAJOR = /^\s?(?:가치|핵심|과제|전략|원칙|니즈|기둥|포인트|이유|혁신|트렌드|특징|강점|요소|보험|기업|브랜드)/; // '3대 가치' — 대수가 아니다
/** 요구사항이 말한 규모 — Set('site:120' · 'room:300' · 'device:4') */
export function statedScale(requirementText) {
  const out = new Set();
  for (const m of String(requirementText || '').matchAll(SCALE_RE)) out.add(scaleClass(m[2]) + ':' + m[1].replace(/,/g, ''));
  return out;
}
/** 글에 남은 규모 수치 가운데 요구사항(stated)이 말하지 않은 것을 [00] 으로 바꾼다 — 바꾼 것이 없으면 같은 글 */
export function maskUnstatedScale(text, stated) {
  const source = String(text || '');
  return source.replace(SCALE_RE, (hit, n, unit, at) => {
    const before = source[at - 1] || '', after = source.slice(at + hit.length);
    if (/[\dA-Za-z.~–-]/.test(before)) return hit;                         // 모델 코드 · 범위의 일부(QM55 · 4~14)
    if (unit === '대' && (MAJOR.test(after) || /^[0-9]/.test(after))) return hit;   // 3대 가치 · 1대1
    if (/^[가-힣]/.test(after) && !/^(?:의|를|을|은|는|이|가|에|와|과|도|로|만|씩|당|까지|부터|으로|에서|규모|기준|이상|이하|내외)/.test(after)) return hit; // 다른 낱말의 일부(실시간 · 대기 · 곳곳)
    return stated.has(scaleClass(unit) + ':' + n.replace(/,/g, '')) ? hit : '[00]' + unit;
  });
}

// ---------------------------------------------------------------- 고객 숫자 칸: 요구사항이 말하지 않은 숫자는 남기지 않는다
// 시장 분석(MI)의 현황 지표 · 사업장 지역 분석 · 과제 장은 숫자를 한 칸에 따로 둔다(단위는 옆 칸 — '320' | '곳'). 그 칸의 숫자는 제품 사양이 아니라
// 그 고객의 사실이라, 샘플 고객의 값이 남으면 틀린 제안서가 된다. 단위가 옆 칸에 있어 위의 규모 수치 안전망이 보지 못하므로 칸을 정해 따로 본다
// (어느 칸인지는 toc_templates.js customerFigureCells). 서버가 고쳐 쓴 뒤에도 남은 숫자 가운데 요구사항 글에 없는 것은 걷어 낸다.
/** 요구사항 글에 적힌 숫자들 — Set('320' · '50' · '4.5') */
export function statedNumbers(requirementText) {
  return new Set((String(requirementText || '').match(/\d[\d,]*(?:\.\d+)?/g) || []).map((n) => n.replace(/,/g, '')));
}
/** 고객 숫자 칸의 글 — 요구사항(numbers)이 말하지 않은 숫자가 들어 있으면 '[00]'(알 수 없음 — settleUnknown 이 비운다), 아니면 같은 글 */
export function maskUnstatedFigure(text, numbers) {
  const source = String(text || '');
  const found = source.match(/\d[\d,]*(?:\.\d+)?/g) || [];
  return found.length && !found.every((n) => numbers.has(n.replace(/,/g, ''))) ? '[00]' : source;
}
