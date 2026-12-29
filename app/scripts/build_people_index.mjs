#!/usr/bin/env node
// 인물 그림의 설명 자료 → 검색용 색인. 사용자 지시(2026-12-29): "이미지 검색이 잘되도록 metadata 잘 정의해서"
//   읽는 것  app/data/people/figures.json  원본 사진마다 사람이 눈으로 보고 적은 사실(누구 · 자세 · 하는 일 · 시선 · 표정 · 든 것 · 입은 것 · 철 · 상황)
//            app/data/people/vocab.json    사람들이 쓰는 말 → 자료의 이름 · 역할마다 알아볼 차림
//            build/toc/mi_people.txt · app/data/mi_people.json   시장 분석(MI) 인물 — 이름(역할 — 차림) · 차림(어느 원본을 어떻게 바꿨나) · 업종
//            app/data/vp_people.json       가치 제안(VP) 인물
//   쓰는 것  app/data/people/index.json    그림마다 기록 하나 — 거르고 견주는 항목 + 임베딩에 그대로 넣을 글(text)
//   쓰는 곳  app/api/people_search.py(앱 인물 고르기 · 관리자 관련 이미지의 검색 · 자동 고르기의 역할 읽기)
//   node app/scripts/build_people_index.mjs [--check]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), json = (f) => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const { figures: FIG, changes: CHANGE, together } = json('app/data/people/figures.json'), VOCAB = json('app/data/people/vocab.json'), MI = json('app/data/mi_people.json'), VP = json('app/data/vp_people.json');
const OUT = path.join(root, 'app/data/people/index.json'); const problems = [];
const uniq = (list) => [...new Set(list.filter(Boolean))];

/* 글에서 자료의 이름을 찾는다 — 긴 말부터, 겹치지 않게 */
const PHRASES = []; for (const kind of ['소품', '옷', '색', '겉모습']) for (const [name, say] of Object.entries(VOCAB.terms[kind])) for (const w of uniq([name, ...say])) PHRASES.push([w, kind, name]);
PHRASES.sort((a, b) => b[0].length - a[0].length);
function read(text) {
  let left = String(text || ''); const got = [];
  for (const [w, kind, name] of PHRASES) { if (!left.includes(w)) continue; got.push([kind, name]); left = left.split(w).join('\u0001'); }
  return got;
}
const ROLES = VOCAB.roles.map((r) => [r.name, new RegExp(r.say)]);
const rolesOf = (texts) => uniq(texts.flatMap((t) => ROLES.filter(([, rx]) => rx.test(t)).slice(0, 2).map(([n]) => n)));

/* 업종 이름 — 세부 업종 44 · 묶음 */
const PLACE = Object.fromEntries(VP.names.map((x) => (Array.isArray(x) ? [x[0], x[1]] : ['', '']))); for (const [k, g] of Object.entries(MI.groups)) PLACE[k] = g.name;
const VIDS = Object.values(MI.groups).flatMap((g) => g.vids); const spread = (names) => uniq((names || []).flatMap((n) => (n === '*' ? ['*'] : MI.groups[n] ? MI.groups[n].vids : [n])));
const placeNames = (ids) => (ids.includes('*') ? ['모든 업종'] : uniq(ids.map((v) => PLACE[v] || v)));

/** 원본 하나(차림 글 'hq-gown-senior~')를 읽는다 → { 사실, 바꾼 것 } */
function figure(def, { outfit = '', nobag = false, half = false } = {}) {
  const [base, ...mods] = def.replace(/\(.*?\)|~/g, '').trim().split('-');
  let key = base; if (base === 'hq' && /서류철|서류/.test(outfit)) key = mods.some((m) => m === 'elder' || m === 'senior') || /희끗/.test(outfit) ? 'hq-elder' : 'hq-folder'; else if (base === 'hq' && mods.includes('elder')) key = 'hq-elder';
  if (nobag || half) key = { sh: 'ct', tr: 'cv', hm: 'cd' }[key] || key;
  if (FIG[def.replace(/~/g, '')]) key = def.replace(/~/g, '');
  const f = FIG[key]; if (!f) { problems.push('원본 설명 없음: ' + def); return null; }
  const o = structuredClone({ holding: [], around: [], wearing: [], situations: [], reads: [], low: [], ...f });
  const apply = uniq([...mods.filter((m) => CHANGE[m]), ...(nobag ? ['nobag'] : []), ...(/희끗/.test(outfit) && !mods.some((m) => ['senior', 'elder', 'cane'].includes(m)) && o.people.length === 1 ? ['senior'] : [])]);
  for (const m of apply) { const c = CHANGE[m], cut = (l) => l.filter((x) => !(c.drop || []).includes(x));
    o.holding = [...cut(o.holding), ...(c.holding || [])]; o.around = [...cut(o.around), ...(c.around || [])]; o.wearing = [...cut(o.wearing), ...(c.wearing || [])]; o.low = cut(o.low);
    if (c.posture) o.posture = c.posture; if (c.doing) o.doing = c.doing; if (c.situations) o.situations = m === 'wheel' ? uniq([...o.situations, ...c.situations]) : uniq([...c.situations, ...o.situations.filter((x) => !['이동 · 출퇴근', '여행 · 숙박'].includes(x))]); if (c.reads) o.reads = c.reads;
    if (c.age) o.people = o.people.map((p, i) => (o.people.length === 1 || (key === 'visitors' && i === 0) ? [p[0], c.age, uniq([...(p[2] || '').split(' · '), c.look]).join(' · ')] : p)); }
  if (mods.some((m) => ['gown', 'chef', 'head', 'patient'].includes(m))) delete o.season;
  o.plain = !mods.length;   // 옷 색을 바꾸지 않은 원래 그림
  if (half && o.low.length) { const seen = (l) => l.filter((x) => !o.low.includes(x)); o.holding = seen(o.holding); o.around = seen(o.around); if (o.doing_upper && !mods.some((m) => ['wheel', 'chef', 'head', 'cane'].includes(m))) o.doing = o.doing_upper; o.low = []; }   // 상반신만 있는 그림 — 잘려 나간 것은 적지 않는다
  if (mods.includes('wheel')) o.doing = o.doing.replace('벤치', '휠체어');
  if (mods.includes('gown') && /청진기/.test(outfit)) o.holding.push('청진기');
  if (mods.includes('head')) o.doing = '헤드셋을 끼고 ' + (o.holding.includes('태블릿') ? '태블릿을 든다' : o.holding.includes('노트북') ? '노트북을 든다' : '앞을 본다');
  return { key, base, ...o };
}
const setKey = (l) => [...l].sort().join('+'); const ALIAS = { 'hq-elder': 'hq', 'hq-folder': 'hq' };
/** 여럿이 함께 있는 장면 — 두 사람의 원본으로 사이와 하는 일을 정한다 */
function scene(figs) {
  const bases = figs.map((f) => ALIAS[f.key] || f.base); const row = bases.includes('baby') && bases.length > 1 ? together.rows.find((r) => r[0] === 'baby') : together.rows.find((r) => setKey(r[0].split('+')) === setKey(bases));
  if (!row) { problems.push('함께 있는 장면의 설명 없음: ' + bases.join('+')); return null; }
  const [, relation, doing, gaze, situations, posture] = row, all = (k) => uniq(figs.flatMap((f) => f[k] || []));
  return { people: figs.flatMap((f) => f.people), relation, together: true, posture: posture || (figs.every((f) => f.posture === '앉아 있음') ? '앉아 있음' : figs.some((f) => f.posture === '걷는 중') ? '걷는 중' : '서 있음'), doing, gaze, mood: figs.some((f) => f.mood === '웃음') ? '웃음' : figs[0].mood,
    holding: all('holding'), around: all('around'), wearing: all('wearing'), situations, reads: relation === '직원과 손님' || relation === '직원과 기사' ? ['직원', '손님'] : all('reads'), low: uniq(figs.flatMap((f) => f.low || [])).filter((x) => figs.every((f) => !(f.holding || []).includes(x) || (f.low || []).includes(x))), season: figs.every((f) => f.season === figs[0].season) ? figs[0].season : undefined };
}
const READS = { c: '손님', p: '손님', n: '손님', k: '경영진', u: '직원', o: '직원', s: '현장', d: '현장' };
const SIDE = { cust: '손님', staff: '직원', pro: '직원', office: '직원', field: '현장' };
const josa = (w) => ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '이' : '가');
const who = (p) => [p[2] === '외국인' || /외국인/.test(p[2] || '') ? '외국인' : '', p[1], p[1] === '어린이' ? (p[0] === '여성' ? '여자아이' : '남자아이') : p[1] === '아기' ? '' : p[0]].filter(Boolean).join(' ').replace(/^어린이 /, '');

function record(set, id, name, f, extra) {
  const [role, outfit = ''] = name.split(' — '), seen = read(outfit), of = (kind) => uniq(seen.filter(([k]) => k === kind).map(([, n]) => n));
  const holding = uniq([...f.holding, ...of('소품').filter((x) => !f.around.includes(x) && !['어린이', '아기', '벤치', '키오스크', '커피 머신', '연단', '휠체어'].includes(x))]);
  const wearing = uniq([...of('옷'), ...f.wearing]).filter((x) => !(x === '티셔츠' && of('옷').includes('줄무늬 티셔츠') && f.people.length === 1)); const colors = of('색').length ? of('색') : f.plain && f.colors ? f.colors : of('옷').some((x) => x === '청재킷' || x === '청바지') ? ['파랑'] : f.colors || of('옷').map((x) => ({ '흰 가운': '흰색', 조리복: '흰색', 전투복: '올리브색', 환자복: '하늘색' })[x]).filter(Boolean);
  const badge = holding.includes('사원증') ? [] : wearing.includes('사원증') ? ['사원증'] : [];
  const items = uniq([...holding, ...f.around, ...badge]), n = f.people.length, sexes = uniq(f.people.map((p) => p[0])), ages = uniq(f.people.map((p) => p[1])), looks = uniq(f.people.flatMap((p) => String(p[2] || '').split(' · ')));
  const looksLike = new Set([...ages.map((x) => '나이:' + x), ...items.map((x) => '소품:' + x), ...wearing.map((x) => '옷:' + x), ...(looks.includes('외국인') ? ['겉모습:외국인'] : [])]);
  // 이름이 말하는 역할은 그대로, 그 밖의 역할은 그림에서 알아볼 수 있을 때만(알아볼 차림이 따로 없는 역할은 손님 · 직원이 맞을 때)
  const named = rolesOf([role]), roles = uniq([...named,  ...rolesOf(extra.roleTexts.slice(1)).filter((n) => { const r = VOCAB.roles.find((x) => x.name === n); return r.look.length ? r.look.some((x) => looksLike.has(x)) : r.reads.some((x) => extra.reads.includes(x)) && !extra.loose; })]).filter((r) => n > 1 || !['가족 · 부모', '부부 · 연인'].includes(r)); if (!roles.length && extra.reads.includes('손님')) roles.push('손님 · 이용자');
  const science = roles.some((r) => r === '연구 · 품질' || r === '강사 · 교수'), cook = roles.includes('영양사'); const situations = uniq(f.situations.flatMap((x) => (!wearing.includes('흰 가운') || !['진료', '연구 · 시험'].includes(x) ? [x] : cook ? ['커피 · 조리'] : science ? ['연구 · 시험'] : ['진료'])));
  const tags = uniq([...sexes.map((x) => '성별:' + x), ...ages.map((x) => '나이:' + x), '인원:' + (n === 1 ? '한 명' : n === 2 ? '두 명' : '세 명 이상'), f.relation && Object.hasOwn(VOCAB.terms.사이, f.relation) ? '사이:' + f.relation : '', '자세:' + f.posture, Object.hasOwn(VOCAB.terms.시선, f.gaze) ? '시선:' + f.gaze : '', '표정:' + f.mood,
    ...items.filter((x) => x !== '어린이' && x !== '아기').map((x) => '소품:' + x), ...wearing.filter((x) => x !== '사원증').map((x) => '옷:' + x), ...colors.map((x) => '색:' + x), f.season ? '철:' + f.season : '', ...situations.map((x) => '상황:' + x), ...extra.reads.map((x) => '읽힘:' + x), ...roles.map((x) => '역할:' + x), ...(looks.includes('외국인') ? ['겉모습:외국인'] : [])]);
  for (const t of tags) { const [k, v] = t.split(/:(.*)/s); if (k !== '역할' && !Object.hasOwn(VOCAB.terms[k] || {}, v)) problems.push(`${set}/${id}: 낱말 자료에 없는 이름 ${t}`); }
  const people = f.people.map((p) => who(p) + (p[2] && !/^외국인$/.test(p[2]) ? `(${p[2].replace(/외국인 · /, '')})` : ''));
  const subject = n === 1 ? people[0].replace(/\(.*\)/, '') : people.map((x) => x.replace(/\(.*\)/, '')).join(' · ');
  const caption = (f.together ? `${f.doing}(${subject}).` : `${subject}${josa(subject)} ${f.doing}.`) + (outfit ? ` ${outfit}.` : '');
  const text = [`${role}. ${caption}`, `사람: ${people.join(', ')}${f.relation ? ` (${f.relation})` : ''}.`, `자세 · 시선 · 표정: ${f.posture} · ${f.gaze} · ${f.mood}.`, items.length ? `보이는 것: ${items.join(', ')}.` : '', `옷: ${uniq([...wearing]).join(', ')}${colors.length ? ` (${colors.join(', ')})` : ''}.`, f.season ? `철: ${f.season}.` : '',
    `어울리는 상황: ${situations.join(', ')}.`, `읽히는 사람: ${uniq([...extra.reads, ...roles]).join(', ')}.`, `어울리는 업종: ${uniq([...placeNames(extra.best), ...placeNames(extra.ok)]).slice(0, 24).join(', ')}.`, extra.words?.length ? `찾는 말: ${extra.words.join(', ')}.` : ''].filter(Boolean).join(' ');
  return { id: set + '/' + id, name, src: extra.src, count: n, people, ...(f.relation ? { relation: f.relation } : {}), posture: f.posture, doing: f.doing, gaze: f.gaze, mood: f.mood, items, wearing: wearing.filter((x) => x !== '사원증'), colors, ...(f.season ? { season: f.season } : {}), situations, reads: extra.reads, roles,
    industries: { best: extra.best, ok: extra.ok }, ...(extra.ask?.length ? { ask: extra.ask } : {}), ...(f.low.length && extra.src.upper && extra.src.full ? { below: f.low.map((x) => '소품:' + x) } : {}), words: extra.words || [], tags, caption, text };
}

const list = []; const DEF = new Map(); for (const l of fs.readFileSync(path.join(root, 'build/toc/mi_people.txt'), 'utf8').split('\n')) { if (l.startsWith('#') || !l.includes('|')) continue; const c = l.split('|').map((x) => x.trim()); DEF.set(c[0], [c[2], c[6] || '']); }
for (const p of MI.people) {
  if (p.old) continue; const [def, opt] = DEF.get(p.id) || []; if (!def) { problems.push('목록에 없음: ' + p.id); continue; }
  const outfit = p.role.split(' — ')[1] || '', parts = def.split('&').map((x) => x.trim()), figs = parts.map((d) => figure(d, { outfit: parts.length === 1 ? outfit : '', nobag: /\bnobag\b/.test(opt), half: !p.full })); if (figs.some((f) => !f)) continue;
  const f = figs.length === 1 ? figs[0] : scene(figs); if (!f) continue;
  if (f.people.length !== p.n) problems.push(`${p.id}: 사람 수가 다르다 — 표 ${p.n} · 설명 ${f.people.length}`);
  const only = p.only || {}, reads = uniq([...p.kinds].filter((k) => READS[k] && !only[k] && !('pn'.includes(k) && !f.reads.includes('손님'))).map((k) => READS[k]));
  list.push(record('mi', p.id, p.role, f, { src: Object.fromEntries(['full', 'upper'].filter((b) => p[b]).map((b) => [b, p[b].src])), roleTexts: [p.role.split(' — ')[0], ...p.words.filter((w) => w.length > 1).slice(0, 6)], reads: reads.length ? reads : f.reads, best: spread(p.main), ok: spread(p.also).filter((v) => !spread(p.main).includes(v)), ask: p.ask, words: p.words }));
}
const PAIR = { lmlw: 'lm&lw', gmgw: 'gm&gw', phgw: 'ph&gw', phlw: 'ph&lw', drboy: 'dr&boy', pcboy: 'pc&boy', pcdr: 'pc&dr', gfhq: 'gf-senior&hq-elder', ttph: 'tt&ph', ttlw: 'tt&lw' };
for (const p of VP.people) {
  const defs = (PAIR[p.pose] || p.pose).split('&'), figs = defs.map((d) => figure(d, { outfit: defs.length === 1 ? p.outfit : '' })); if (figs.some((f) => !f)) continue;
  const f = figs.length === 1 ? figs[0] : scene(figs); if (!f) continue; if (f.people.length !== p.n) problems.push(`${p.id}: 사람 수가 다르다 — 표 ${p.n} · 설명 ${f.people.length}`);
  const sides = uniq(p.roles.map((r) => SIDE[(VP.roles[r] || [])[1]])), best = p.inds || [], all = p.only || ['*'];
  list.push(record('vp', p.id, p.name, { ...f, low: [] }, { src: { upper: p.src }, roleTexts: [p.name.split(' — ')[0], ...p.roles.map((r) => (VP.roles[r] || [''])[0])], reads: sides.length ? sides : f.reads, best, ok: all.filter((v) => !best.includes(v)), words: uniq(p.roles.map((r) => (VP.roles[r] || [''])[0])), loose: p.roles.length > 6 }));
}
if (problems.length) { console.error(uniq(problems).slice(0, 40).join('\n')); console.error(`문제 ${uniq(problems).length}개`); process.exit(1); }
const body = '{"version": 1, "about": "인물 그림의 검색용 색인 — app/scripts/build_people_index.mjs 가 만든다(손으로 고치지 않는다). text 는 임베딩에 그대로 넣는 글, tags 는 낱말 자료(vocab.json)의 이름, 나머지는 사람이 읽고 거르는 항목. below 는 상반신 그림에서는 보이지 않는 것.",\n"pictures": [\n' + list.map((r) => JSON.stringify(r)).join(',\n') + '\n]}\n';
if (process.argv.includes('--check')) { const same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === body; console.log(same ? `인물 색인 ${list.length} — 최신` : '인물 색인이 낡았다 — node app/scripts/build_people_index.mjs'); process.exit(same ? 0 : 1); }
fs.writeFileSync(OUT + '.tmp', body); fs.renameSync(OUT + '.tmp', OUT); console.log(`인물 색인 ${list.length}개(MI ${list.filter((r) => r.id.startsWith('mi/')).length} · VP ${list.filter((r) => r.id.startsWith('vp/')).length}) · ${(body.length / 1024).toFixed(0)} KB`);
