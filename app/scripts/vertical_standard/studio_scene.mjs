// 표준 제안서의 공간 목록(이름 · 종류 · 제품) → 공간 조감도 장면. 층 굽기(bake_std.mjs)와 공간 조감도 그림(bird_render.mjs)이 같이 쓴다.
// 조감도 템플릿과 같은 구성(TEMPLATE_COMPOSITION_VERSION) · 같은 크기 · 같은 용도(그 버티컬 공간의 템플릿에서 가져온다)라 같은 공간은 어디서나 같은 모습이다.
// 공간에 들어가지 않는 제품은 빼고 다시 놓는다(오류가 공간과 제품 이름을 말한다).
import {createScene, sceneHash} from '../../web/src/domain/spatial/scene.js';
import {populateScenePeople} from '../../web/src/domain/spatial/people-layout.js';
import {TEMPLATE_COMPOSITION_VERSION, TEMPLATE_VARIANT} from '../../web/src/domain/spatial/template-composition.js';

/** storey — 건물의 한 층으로 쓸 장면(두 층 높이 외벽을 세우지 않는다) */
export function studioScene({id, title, vertical, industry, style, width, depth, rooms, storey}, library) {
  const spaces = library.verticals.find(v => v.id === vertical)?.spaces || [], templates = new Map(library.templates.map(t => [t.id, t]));
  const templateOf = name => templates.get(`v-${spaces.find(s => s.name === name)?.id}-${TEMPLATE_VARIANT}`);
  const use = r => { const own = templateOf(r.name)?.rooms[0]; return own ? {kind: own.kind, spaceProfile: own.spaceProfile, equipmentPolicyVersion: own.equipmentPolicyVersion} : {kind: r.kind}; };
  industry = rooms.map(r => templateOf(r.name)?.industry).find(Boolean) || industry; // 덱의 업종 묶음 코드보다 그 버티컬의 업종이 정확하다
  const names = Object.fromEntries(library.assets.filter(a => a.productId).map(a => [a.productId, a.name]));
  const list = rooms.map(r => ({...r, products: r.products.map(p => ({...p}))})), dropped = [];
  for (let attempt = 0; attempt < 12; attempt++) {
    const template = {id, name: title, industry, scope: 'full', variant: TEMPLATE_VARIANT, custom: true, style, width, depth, compositionVersion: TEMPLATE_COMPOSITION_VERSION,
      rooms: list.map(r => ({key: r.id, name: r.name, ...use(r), purpose: r.purpose || '', geometry: r.geometry, productIds: r.products.map(p => p.productId)})),
      source: {type: 'studio-input', documentId: 'vstd', templateId: null}};
    try {
      const scene = createScene({templateId: id, style, variant: TEMPLATE_VARIANT, populatePeople: false, roomSettings: [], ...(storey ? {storey} : {}),
        placements: list.flatMap(r => r.products.map(p => ({roomId: r.id, productId: p.productId, quantity: p.quantity, placementMode: 'auto'}))),
        provenance: {kind: 'structured-input'}}, {...library, templates: [...library.templates, template]});
      populateScenePeople(scene, library); scene.contentHash = sceneHash(scene);
      return {scene, dropped};
    } catch (e) {
      const msg = String(e.message || e), room = list.find(r => msg.startsWith(r.name + ':'));
      const p = room && ([...room.products].reverse().find(p => names[p.productId] && msg.includes(names[p.productId])) || room.products.at(-1));
      if (!p) throw e;
      if (p.quantity > 1) p.quantity = 1; else room.products.splice(room.products.indexOf(p), 1);
      dropped.push(room.name + ' - ' + (names[p.productId] || p.productId));
    }
  }
  throw new Error('placement failed');
}
