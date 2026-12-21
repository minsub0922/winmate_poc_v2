// 「전체 파트」 팝업 — 시장 분석(MI) 파트의 계산 부분. 화면 없이 계산만 하므로 node 테스트도 그대로 부른다.
//   사용자 지시 2026-12-02: MI 의 레이아웃은 기본적으로 흐름을 갖지 않는다 — 구성 · 고객에 따라 장을 골라 쓰고, 샘플 시나리오처럼 흐름이 필요한 경우에는 흐름 셋을 쓴다.
//   그리고 목록의 MI 장은 실제 덱이 쓰는 장이어야 한다(목록에만 있고 덱에는 쓰이지 않던 업종 묶음 전용 장 84종은 없앴다).
//   장: 앱이 덱에 넣는 MI 장 그대로(toc_templates.js tocUaSheets — 고객사 분석: 현황 지표 · 사업장 지역 분석 · 과제 / 업종 트렌드: 추이 · 구성비 · 핵심 지표 · 키워드 /
//       경쟁사 비교: 기준별 점수 · 차별점 · 포지셔닝). 장의 틀은 모든 업종이 같고, 내용(지표 이름 · 단위 · 사진 · 트렌드 · 경쟁 기준)은 업종마다 다르다 —
//       파트 이름 오른쪽 드롭다운에서 업종 묶음을 고르면 그 묶음 대표 업종의 내용으로 미리보기를 채운다(fillPreview).
//   흐름 셋: toc_templates.js UA_SETS — 이름 · 장 순서. 카드 아래에 보인다.
//   어느 파트가 여기에 해당하는지는 파트 목록 정의(part-flows.js PART_CATALOG.sector)가 정한다.

/** 장 종류 → 그 장이 드는 표준 세트(7-2 A · B 는 세트의 mi72, 1-1 키워드형은 1-1 의 세트) */
const setOf = (sets, kind) => sets.find(s => s.kinds.includes(kind)) || sets.find(s => (/^mi72[ab]$/.test(kind) && s.kinds.includes('mi72')) || (kind === 'mi11k' && s.kinds.includes('mi11')));

/** 업종 묶음 — 드롭다운 순서. 묶음의 첫 업종이 대표(미리보기 내용) */
export const MI_CLUSTERS = [
  { id: 'FB', name: '외식 · 카페', verticals: ['fb_qsr', 'fb_cafe', 'fb_rest'] },
  { id: 'RT', name: '리테일 · 서비스 매장', verticals: ['rt_mall', 'rt_hyper', 'rt_flag', 'rt_small', 'sv_unmanned', 'sv_screen', 'sv_laundry', 'sv_beauty', 'oe_telco'] },
  { id: 'HT', name: '호텔 · 숙박', verticals: ['ht_large', 'ht_mid', 'ht_stay'] },
  { id: 'CU', name: '문화 · 여가 · 집회 시설', verticals: ['tp_park', 'tp_museum', 'vn_stadium', 'vn_cinema', 'sf_fitness', 'rg_church'] },
  { id: 'OF', name: '오피스', verticals: ['of_hq', 'of_sme', 'of_cowork'] },
  { id: 'RS', name: '주거', verticals: ['rs_apt', 'rs_officetel', 'rs_senior', 'id_partner'] },
  { id: 'ED', name: '학교 · 교육', verticals: ['ed_univ', 'ed_k12', 'ed_academy'] },
  { id: 'PB', name: '공공 · 교통 · 국방', verticals: ['pb_agency', 'pb_transport', 'mi_military'] },
  { id: 'MD', name: '병의원', verticals: ['md_tertiary', 'md_hospital', 'md_clinic', 'md_ltc'] },
  { id: 'MF', name: '제조 · 물류', verticals: ['mf_factory', 'mf_logistics'] },
  { id: 'FN', name: '금융', verticals: ['fn_bank', 'fn_hq'] },
  { id: 'MA', name: '미디어 · 광고', verticals: ['ad_ooh', 'mb_studio'] },
];

/** 간지 — 다루는 항목 수만큼 줄이 있는 표준 간지(L_VS_DIV_R1–6) */
export const dividerOf = n => 'L_VS_DIV_R' + Math.max(1, Math.min(6, n));

const srcOf = v => (v && typeof v === 'object' ? v.src : v) || '';
/** 칸을 채우는 사진(공간 · 현장) — 아이콘 · 제품 컷은 같은 그림이 되풀이될 수 있어 세지 않는다 */
const isPhoto = src => !!src && !src.startsWith('/assets/') && !/^img\/(prod|lib)\//.test(src) && !/^img\/bs\/p-/.test(src) && !/\.png$/i.test(src.split('#')[0]);
const hasZero = t => Object.values(t || {}).some(v => /\[0+\]/.test(typeof v === 'object' && v ? String(v.html || '') : String(v == null ? '' : v)));
/** 장 종류의 짧은 이름 — '고객사 분석 · 현황 지표' → 묶음 '고객사 분석' · 이름 '현황 지표' */
const split = label => { const [group, ...rest] = String(label || '').split(' · '); return { group, name: rest.join(' · ') || group }; };

/**
 * 앱의 목차 모듈(toc_templates.js — 내용이 실린 뒤) → { clusters, byId, sets, sheets(id) }
 *   clusters: [{ id, name, vid(대표 업종), verticals }] — 앱에 없는 업종은 뺀다
 *   sheets(id): 그 묶음 대표 업종의 MI 장 [{ kind, f, label(이름), group(묶음), ov({ t, img } — 그 업종의 내용), zero(자리표시 숫자가 있다) }]
 *     한 카드에 같은 사진이 두 번 보이지 않게, 뒤에 나온 같은 사진은 그 묶음의 다른 현장 사진으로 바꾼다 — 대표 업종의 승인된 현장 사진(venues: 업종 id → 사진 주소,
 *     app/scripts/vertical_standard/venue_photos.json) · 공간 사진 먼저, 그다음 같은 묶음 다른 업종의 것. 바꿀 사진이 없으면 그대로 둔다
 *   sets: [{ id, name, when, kinds }]
 */
export function sectorBook(toc, venues = {}) {
  const known = new Set(toc.tocVerticals().map(v => v.id));
  const clusters = MI_CLUSTERS.map(c => ({ ...c, verticals: c.verticals.filter(v => known.has(v)) })).filter(c => c.verticals.length).map(c => ({ ...c, vid: c.verticals[0] }));
  const byId = Object.fromEntries(clusters.map(c => [c.id, c]));
  const cache = new Map();
  const content = toc.tocContent();
  const sheets = id => {
    const C = byId[id]; if (!C) return [];
    if (!cache.has(id)) {
      const of = vid => { const V = content && content.v[vid]; return [...(venues[vid] || []), ...(V ? [...V.sp.map(x => x.ph), V.cover] : [])]; };
      const pool = [...new Set(C.verticals.flatMap(of).filter(Boolean))];
      const used = new Set();
      const out = toc.tocUaSheets(C.vid).map(x => {
        const img = {};
        for (const [i, v] of Object.entries((x.ov && x.ov.img) || {})) {
          let src = srcOf(v);
          if (isPhoto(src)) {
            if (used.has(src)) src = pool.find(p => !used.has(p)) || src;
            used.add(src);
          }
          img[i] = src;
        }
        // 시장 분석 (MI) 표준 7세트(2026-12-10) — 묶음 = 그 장이 드는 세트(SET 1 · Outside-In 표준형 …), 이름 = 장 코드 · 장 이름
        const set = setOf(toc.UA_SETS || [], x.kind);
        const { group, name } = set ? { group: set.name, name: x.label } : split(x.label);
        // 있으면 넣고 없으면 비우는 숫자 칸(과제마다의 숫자)은 앱의 기본 내용에서 빈칸이다 — 목록의 미리보기에서는 그 자리를 보여 준다(00)
        const t = { ...((x.ov && x.ov.t) || {}) };
        const rows = x.kind === 'pain' && toc.customerFigureRows ? toc.customerFigureRows(x.f) : null;
        for (const r of rows ? rows.rows : []) if (!t[r.value]) t[r.value] = '[00]';
        return { kind: x.kind, f: x.f, label: name, group, ov: { t, img }, zero: hasZero(t) };
      });
      cache.set(id, out);
    }
    return cache.get(id);
  };
  return { clusters, byId, sheets, sets: (toc.UA_SETS || []).map(s => ({ ...s })) };
}

/**
 * MI 파트(part.sector)의 장을 고른 업종 묶음의 것으로 — 간지 + MI 장 전부(정해진 순서 없음 · 묶음별로 모아 보인다) + 흐름 셋.
 *   book 을 아직 못 받았으면 장 없이 돌려준다(pending). names: 업종 id → 이름
 *   파트에 더해지는 값: cluster({ id, name, vid, verticals: [{ id, nm }] }) · sets([{ id, name, when, steps: [{ kind, label }] }]) · sheets
 *   장에 더해지는 값: role(장 이름) · group(고객사 분석 | 업종 트렌드 | 경쟁사 비교) · kind · ov(그 업종의 내용 — 미리보기에 얹는다) · zero · sector(묶음 id) · content
 *     zeroLabel · zeroNote: 미리보기의 00 이 무엇으로 채워지는지 — 고객사 분석은 고객이 준 수치(없으면 비움), 업종 트렌드는 시장 조사로 찾은 값
 *     (구독 장의 「직접 입력」과 다르다 — 그 장들은 작성자가 넣는다)
 *     inSets: 이 장이 드는 흐름 셋 이름
 */
const ZERO = {
  '고객사 분석': { zeroLabel: '숫자 00 · 고객 수치', zeroNote: '미리보기의 00 은 자리표시 — 고객이 준 수치로 채우고, 없으면 비움' },
  '업종 트렌드': { zeroLabel: '숫자 00 · 시장 조사', zeroNote: '미리보기의 00 은 자리표시 — 시장 조사로 찾은 값으로 채움' },
};
export function withSector(part, book, id, names = {}) {
  if (!part || !part.sector) return part;
  if (!book || !book.clusters.length) return { ...part, slots: [], sheets: { min: 0, max: 0 }, pending: true };
  const C = book.byId[id] || book.clusters[0];
  const list = book.sheets(C.id);
  const div = part.slots.find(x => x.fam === 'L_VS_DIV');
  const tplsOf = f => (part.slots.find(x => x.fam === f) || {}).tpls || [];
  const slots = [
    ...(div ? [{ ...div, n: { min: 1, max: 1 }, repN: 1, fixed: false, swapped: 0 }] : []),
    ...list.map(sh => ({ fam: sh.f, f: sh.f, fs: [sh.f], n: { min: 1, max: 1 }, repN: 1, tpls: tplsOf(sh.f), roles: [sh.label], by: '', shape: '', fixed: false, swapped: 0,
      role: sh.label, kind: sh.kind, group: sh.group, ov: sh.ov, zero: sh.zero, sector: C.id,
      ...(sh.zero ? ZERO[sh.group] || {} : {}),
      inSets: book.sets.filter(s => setOf([s], sh.kind)).map(s => s.name),
      content: '업종 · 고객마다 바뀜 — 칸마다 고정 · 채움이 정해져 있고, 숫자는 고객 자료 · 시장 근거 · 사례 · 계산 가운데 출처가 있을 때만(레이아웃 관리 「칸 설계 · 흐름」)' })),
  ].map((x, i) => ({ ...x, step: i + 1 }));
  const labelOf = Object.fromEntries(list.map(sh => [/^mi72[ab]$/.test(sh.kind) ? 'mi72' : sh.kind, sh.label]));
  const sets = book.sets.map(s => ({ id: s.id, name: s.name, when: s.when, steps: s.kinds.map(k => ({ kind: k, label: labelOf[k] || k })) }));
  return { ...part, slots, sets, sheets: { min: div ? 2 : 1, max: slots.length },
    cluster: { id: C.id, name: C.name, vid: C.vid, verticals: C.verticals.map(v => ({ id: v, nm: names[v] || v })) } };
}

/**
 * 미리보기 HTML 에 그 업종의 내용(ov)을 얹는다 — 글 칸(data-tb) · 그림 칸(data-img). 자리표시 [00] 은 00 으로 보인다.
 *   urlOf(주소): 사진 주소 → 화면이 불러올 주소. DOMParser 가 있는 곳(브라우저)에서만 부른다.
 *   값의 줄바꿈(<br>)은 살린다.
 */
const BLANK_IMAGE = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
export function fillPreview(html, ov, urlOf) {
  if (!ov) return html;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  for (const [i, v] of Object.entries(ov.t || {})) {
    const el = doc.querySelector(`[data-tb="${i}"]`); if (!el || v == null) continue;
    // 여러 줄 값({ html: '…<br>…' })은 줄바꿈을 그대로 둔다 — 한 줄로 붙이면 옆 칸(인물 · 카드 끝)을 넘어간다(2026-12-14). 다른 태그는 걷는다
    const lines = String(typeof v === 'object' ? v.html || '' : v).split(/<br\s*\/?>/i).map(x => x.replace(/<[^>]+>/g, '').replace(/\[(0+)\]/g, '$1'));
    el.textContent = lines[0];
    for (const line of lines.slice(1)) { el.appendChild(doc.createElement('br')); el.appendChild(doc.createTextNode(line)); }
  }
  for (const [i, v] of Object.entries(ov.img || {})) {
    const src = srcOf(v);
    const box = doc.querySelector(`[data-img="${i}"]`); const img = box && (box.tagName === 'IMG' ? box : box.querySelector('img'));
    if (!src) {   // 일부러 비운 그림(가치 제안 상세 장에서 맞는 연출이 없는 인물 칸 — { hidden, intentional }): 미리보기의 예시 그림을 남기지 않는다
      if (img && v && typeof v === 'object' && v.hidden) { img.setAttribute('src', BLANK_IMAGE); img.removeAttribute('data-fill'); }
      continue;
    }
    if (img) { img.setAttribute('src', urlOf(src)); img.removeAttribute('data-fill'); }
  }
  // 장이 처음부터 갖고 있는 자리표시(조립기가 채우지 않는 칸 — 연평균 성장률 [00]% …)도 00 으로
  for (const el of doc.querySelectorAll('[data-tb]')) if (!el.children.length && /\[0+\]/.test(el.textContent)) el.textContent = el.textContent.replace(/\[(0+)\]/g, '$1');
  doc.body.setAttribute('data-lpx-numbers', '00'); // 숫자 00 고치기(zeroNumbers)가 다시 손대지 않게 — 연도 · 차례 번호까지 00 이 되지 않는다
  return '<!doctype html>' + doc.documentElement.outerHTML;
}
