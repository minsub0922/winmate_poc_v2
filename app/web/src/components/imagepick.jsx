import { GROUPS, KIND_GROUP, KIND_NAME, rankImages, relatedImages, imageProducts, fileToStoredImage, suggestImages, useImageWeights } from '../services/images.js';
export { GROUPS, KIND_GROUP, KIND_NAME, rankImages, fileToStoredImage, suggestImages };
import React, { useEffect, useMemo, useState, useRef } from 'react';
import { DeleteButton, Icon, Modal, toast } from './common.jsx';
import { searchImages } from '../services/search.js';
import { useImagePeek } from './imagepeek.jsx';
import { useImageLibrary } from '../services/image-library.js';
import { PImg } from '../services/products.js';
import { isPersonSlot, personBody, personOf, personSlotName, peopleOf, searchPeople, miFresh, personGroup, personFits, rankMiPeople, PERSON_BODIES, PERSON_GROUPS, PERSON_KINDS } from '../domain/templates/mi_people.js';
import { isVpPersonSlot, vpSlotName, vpPeople, vpPersonOf, vpPicture, vpFresh, vpHome, rankVpPeople, searchVpPeople, VP_STAGES, VP_VERTICALS } from '../domain/templates/vp_people.js';
import '../styles/image-picker.css';

export const IMAGE_PAGE_SIZE = 21;
/* =========================================================
   Image picker — search catalog images or drop a file
   ========================================================= */
export function ImagePicker(props) {
  // 인물 칸은 사진 칸과 다른 종류다 — 사진 라이브러리가 아니라 그 칸 종류(전신 · 상반신)의 인물만 고른다 (사용자 지시 2026-12-14)
  // 가치 제안 상세 장의 전 · 후 인물 칸은 그 문장의 상황을 보여 주는 연출 컷만 고른다(vp_people.js)
  return isVpPersonSlot(props.slot) ? <StagingPicker {...props} /> : isPersonSlot(props.slot) ? <PersonPicker {...props} /> : <PhotoPicker {...props} />;
}
/* 연출 고르기 — 가치 제안 상세 장의 BEFORE · AFTER 인물 칸(domain/templates/vp_people.js · 자산 /assets/vp/people/upper).
   이 제안서의 업종에 세울 수 있는 차림만, 그 줄의 문장 · 제품에 어울리는 차례로 보인다(place: { vertical, ind, f, i, t } — 자동 구성과 같은 고르기).
   업종 · 상황(상담 · 태블릿으로 확인 …)으로 거르고, 역할 · 차림 · 소품 · 동작으로 찾는다. 표정으로 고르지 않는다 */
function StagingPicker({ slot, current, place, onPick, onClose }) {
  const own = VP_VERTICALS.some(([id]) => id === place?.vertical) ? place.vertical : '';
  const [q, setQ] = useState('');
  const [stage, setStage] = useState('');
  const [vertical, setVertical] = useState(own);
  const [order, setOrder] = useState([]);
  const placeKey = JSON.stringify(place || null);
  useEffect(() => {
    setOrder([]);
    if (!place?.f) return;
    const asking = new AbortController();
    rankVpPeople(place, { signal: asking.signal }).then(setOrder).catch(() => {});
    return () => asking.abort();
  }, [placeKey]);
  const all = useMemo(() => {
    const at = new Map(order.map((id, n) => [id, n])), rows = vpPeople();
    if (!at.size && !vertical) return rows;
    return rows.map((p, n) => [p, at.has(p.id) ? at.get(p.id) : (vpHome(p, vertical) ? 1e4 : 2e4) + n]).sort((a, b) => a[1] - b[1]).map(([p]) => p);
  }, [order, vertical]);
  const stages = useMemo(() => Object.keys(VP_STAGES).filter((k) => vpPeople().some((p) => p.stage.includes(k))), []);
  const groups = useMemo(() => [...new Set(VP_VERTICALS.map((v) => v[2]))].map((g) => [g, VP_VERTICALS.filter((v) => v[2] === g)]), []);
  const list = useMemo(() => searchVpPeople(all, q, { stage, vertical }), [all, q, stage, vertical]);
  const now = vpPersonOf(current?.src);
  return (
    <Modal size="wide image-picker person-picker" onClose={onClose} title="인물 넣기" sub={vpSlotName(slot) + ' 칸 — 연출 ' + list.length + '컷'}
      footer={<>
        <span className="sp" />
        {current && <DeleteButton className="btn btn-ghost btn-danger" onClick={() => onPick(null)}><Icon name="trash" size={14} />인물 비우기</DeleteButton>}
        <button className="btn" onClick={onClose}>닫기</button>
      </>}>
      <div className="pk-bar">
        <div className="pk-search"><label className="sr" htmlFor="vp-q">연출 검색</label><input id="vp-q" data-autofocus className="input" value={q} placeholder="역할 · 차림 · 소품 (예: 손님, 태블릿, 안전모)" onChange={(e) => setQ(e.target.value)} /></div>
        <label className="pk-stage"><span className="sr">업종</span>
          <select className="input" aria-label="업종으로 거르기" value={vertical} onChange={(e) => setVertical(e.target.value)}>
            <option value="">모든 업종</option>
            {groups.map(([g, rows]) => <optgroup key={g} label={g}>{rows.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</optgroup>)}
          </select>
        </label>
        <label className="pk-stage"><span className="sr">상황</span>
          <select className="input" aria-label="상황으로 거르기" value={stage} onChange={(e) => setStage(e.target.value)}>
            <option value="">모든 상황</option>
            {stages.map((k) => <option key={k} value={k}>{VP_STAGES[k]}</option>)}
          </select>
        </label>
      </div>
      <div className="imgrid" data-person-body="upper" data-person-set="vp">
        {list.map((person) => <button key={person.id} className="imgopt" aria-label={person.name} aria-pressed={!!now && now.id === person.id} data-person-id={person.id}
          onClick={() => onPick(vpPicture(person))}>
          <span className="th"><img src={vpFresh(person.src)} alt={person.name} loading="lazy" style={{ objectFit: 'contain', objectPosition: 'center bottom' }} /></span>
          <span className="c">{person.name}</span>
          <span className="g">{person.stage.slice(0, 2).map((k) => VP_STAGES[k]).join(' / ')}</span>
        </button>)}
        {!list.length && <div className="pk-empty" style={{ gridColumn: '1 / -1' }}>맞는 연출이 없어요.</div>}
      </div>
    </Modal>
  );
}
/* 인물 고르기 — 전신 칸에는 전신 인물만, 상반신 칸에는 상반신 인물만(domain/templates/mi_people.js · 자산 /assets/mi/people/full · upper).
   이 제안서의 업종 · 그 칸 · 곁의 글에 어울리는 연출부터 보인다(place: { vertical, ind, seed, f, i, t } — 자동 구성과 같은 고르기). 업종 · 상황으로 거르고 역할 · 차림으로 찾는다 */
function PersonPicker({ slot, current, place, onPick, onClose }) {
  const body = personBody(slot);
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('');
  const [kind, setKind] = useState('');
  const [order, setOrder] = useState([]);
  const placeKey = JSON.stringify(place || null);
  useEffect(() => {
    setOrder([]);
    if (!place?.f) return;
    const asking = new AbortController();
    rankMiPeople(place, { signal: asking.signal }).then(setOrder).catch(() => {});
    return () => asking.abort();
  }, [placeKey]);
  const all = useMemo(() => {
    const home = personGroup(place?.vertical) || personGroup(place?.ind), at = new Map(order.map((id, n) => [id, n]));
    const rows = peopleOf(body);
    if (!home && !order.length) return rows;
    return rows.map((p, n) => [p, at.has(p.id) ? at.get(p.id) : (home && personFits(p, home) ? 1e4 : 2e4) + n]).sort((a, b) => a[1] - b[1]).map(([p]) => p);
  }, [body, order, placeKey]);
  const list = useMemo(() => searchPeople(all, q, { group, kind }), [all, q, group, kind]);
  const now = personOf(current?.src);
  return (
    <Modal size="wide image-picker person-picker" onClose={onClose} title="인물 넣기" sub={personSlotName(slot) + ' 칸 — ' + PERSON_BODIES[body] + ' 연출 ' + all.length + '컷'}
      footer={<>
        <span className="sp" />
        {current && <DeleteButton className="btn btn-ghost btn-danger" onClick={() => onPick(null)}><Icon name="trash" size={14} />인물 비우기</DeleteButton>}
        <button className="btn" onClick={onClose}>닫기</button>
      </>}>
      <div className="pk-bar">
        <div className="pk-search"><label className="sr" htmlFor="pp-q">인물 검색</label><input id="pp-q" data-autofocus className="input" value={q} placeholder="역할 · 차림 (예: 직원, 안전모, 투숙객)" onChange={(e) => setQ(e.target.value)} /></div>
        <label className="pk-stage"><span className="sr">업종</span>
          <select className="input" aria-label="업종으로 거르기" value={group} onChange={(e) => setGroup(e.target.value)}>
            <option value="">모든 업종</option>
            {Object.entries(PERSON_GROUPS).map(([k, g]) => <option key={k} value={k}>{g.name}</option>)}
          </select>
        </label>
        <label className="pk-stage"><span className="sr">상황</span>
          <select className="input" aria-label="상황으로 거르기" value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="">모든 상황</option>
            {Object.entries(PERSON_KINDS).map(([k, name]) => <option key={k} value={k}>{name}</option>)}
          </select>
        </label>
      </div>
      <div className="imgrid" data-person-body={body}>
        {list.map((person) => <button key={person.id} className="imgopt" aria-label={person.role} aria-pressed={!!now && now.id === person.id} data-person-id={person.id}
          onClick={() => onPick({ src: person.src, name: person.role, fit: 'contain', keep: true })}>
          <span className="th"><img src={miFresh(person.src)} alt={person.role} loading="lazy" style={{ objectFit: 'contain', objectPosition: 'center bottom' }} /></span>
          <span className="c">{person.role}</span>
          <span className="g">{PERSON_KINDS[kind || person.kinds[0]]}{person.n > 1 ? ' · ' + person.n + '명' : ''}</span>
        </button>)}
        {!list.length && <div className="pk-empty" style={{ gridColumn: '1 / -1' }}>맞는 인물이 없어요.</div>}
      </div>
    </Modal>
  );
}
function PhotoPicker({ slot, current, models = [], context = {}, contextText = '', onPick, onClose }) {
  const peek = useImagePeek();
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('');
  const [page, setPage] = useState({ key: '["",""]', count: IMAGE_PAGE_SIZE });
  const contextKey = JSON.stringify(context), modelKey = JSON.stringify(models);
  const libraryContext = useMemo(() => ({ ...context, products: [...new Set([...(context.products || []), ...imageProducts(current)])] }), [contextKey, current]);
  const library = useImageLibrary(libraryContext);
  const [fit, setFit] = useState((current && current.fit) || (slot && KIND_GROUP[slot.kind] === 'cut' ? 'contain' : 'cover'));
  const [over, setOver] = useState(false);
  const fileRef = useRef(null);
  const gridRef = useRef(null), sentinelRef = useRef(null);
  const weights = useImageWeights();
  const related = useMemo(() => relatedImages(library.images, { current, models, productIds: context.products || [], kind: slot?.kind, hint: slot?.hint, contextText, weights }),
    [library.images, current, modelKey, contextKey, slot?.kind, slot?.hint, contextText, weights]);
  const ordered = useMemo(() => {
    const first = new Set(related.map(image => image.src));
    return [...related, ...library.images.filter(image => !first.has(image.src))];
  }, [related, library.images]);
  const query = q.trim().toLowerCase();
  const queryKey = JSON.stringify([query, group]);
  const list = useMemo(() => query || group ? searchImages(ordered, query, group) : ordered, [ordered, query, group]);
  const relatedCount = group ? related.filter(image => image.group === group).length : related.length;
  const count = page.key === queryKey ? page.count : IMAGE_PAGE_SIZE;
  const visible = list.slice(0, count), hasMore = visible.length < list.length;
  useEffect(() => {
    if (!hasMore || library.loading) return;
    const root = gridRef.current?.closest('.mbody'), sentinel = sentinelRef.current;
    if (!root || !sentinel) return;
    const start = root.scrollTop;
    let requested = false;
    const next = (gesture = false) => {
      if (requested || (!gesture && root.scrollTop <= start) || root.scrollHeight - root.scrollTop - root.clientHeight > 48) return;
      requested = true;
      setPage(previous => previous.key !== queryKey ? previous : { key: queryKey, count: Math.min(previous.count + IMAGE_PAGE_SIZE, list.length) });
    };
    const onScroll = () => next();
    const onWheel = event => { if (event.deltaY > 0) next(true); };
    const onKey = event => {
      if (event.target.closest('input,textarea,select,[contenteditable="true"]')) return;
      if (['End', 'PageDown', 'ArrowDown', ' '].includes(event.key)) next(true);
    };
    const observer = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) next(); }, { root, threshold: .01 });
    observer.observe(sentinel); root.addEventListener('scroll', onScroll, { passive: true }); root.addEventListener('wheel', onWheel, { passive: true }); root.addEventListener('keydown', onKey);
    return () => { observer.disconnect(); root.removeEventListener('scroll', onScroll); root.removeEventListener('wheel', onWheel); root.removeEventListener('keydown', onKey); };
  }, [count, queryKey, list, hasMore, library.loading]);
  const changeSearch = (value, category = group) => {
    setQ(value); setGroup(category); setPage({ key: JSON.stringify([value.trim().toLowerCase(), category]), count: IMAGE_PAGE_SIZE });
    const root = gridRef.current?.closest('.mbody'); if (root) root.scrollTop = 0;
  };
  const take = async (file) => { const r = await fileToStoredImage(file); if (!r) { toast('이미지 파일만 넣을 수 있어요', 'warn'); return; } onPick({ ...r, fit }); };
  return (
    <Modal size="wide image-picker" onClose={onClose} title="이미지 넣기" sub={((current?.name || slot?.hint) ? '“' + (current?.name || slot?.hint) + '” 자리 · ' : '') + (slot && KIND_NAME[slot.kind] ? KIND_NAME[slot.kind] + ' 칸' : '이미지 칸')}
      footer={<>
        <div className="seg" role="group" aria-label="맞춤">
          <button aria-pressed={fit === 'cover'} onClick={() => setFit('cover')}>칸 채우기</button>
          <button aria-pressed={fit === 'contain'} onClick={() => setFit('contain')}>전체 보이기</button>
        </div>
        <span className="sp" />
        {current && <DeleteButton className="btn btn-ghost btn-danger" onClick={() => onPick(null)}><Icon name="trash" size={14} />이미지 비우기</DeleteButton>}
        <button className="btn" onClick={onClose}>닫기</button>
      </>}>
      <div className={'dropzone' + (over ? ' over' : '')} style={{ padding: '16px 18px', flexDirection: 'row', justifyContent: 'center', gap: "var(--space-14px)" }}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files && e.dataTransfer.files[0]); }}>
        <Icon name="upload" size={22} />
        <span style={{ textAlign: 'left' }}><b style={{ fontSize: "var(--text-14px)" }}>내 이미지 끌어다 놓기</b><br /><span className="faint" style={{ fontSize: "var(--text-12px)" }}>PNG · JPG · WEBP — 큰 사진은 1600px로 줄여서 이 브라우저에 보관해요</span></span>
        <button className="btn btn-sm" onClick={() => fileRef.current && fileRef.current.click()}>파일 고르기</button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => take(e.target.files && e.target.files[0])} />
      </div>
      <div className="pk-bar">
        <div className="pk-search"><label className="sr" htmlFor="im-q">이미지 검색</label><input id="im-q" data-autofocus className="input" value={q} placeholder="모델명 · 장면 (예: QM55C, 드라이브스루, 매장)" onChange={(e) => changeSearch(e.target.value)} /></div>
      </div>
      <div className="seg image-picker-filters" role="group" aria-label="분류">{GROUPS.map(([key, label]) =>
        <button key={key} type="button" aria-pressed={group === key} onClick={() => changeSearch(q, key)}>{label}</button>)}</div>
      {library.loading && <p role="status">제품별 이미지 연결 정보를 불러오는 중이에요.</p>}
      {library.error && <p role="alert">{library.error} 현재 제공되는 제품 사진에서 찾고 있어요.</p>}
      <div ref={gridRef} className="imgrid">
        {visible.map((im, index) => <React.Fragment key={im.src}>
          {!query && relatedCount > 0 && index === relatedCount && <div className="image-picker-divider" role="separator" />}
          <button className="imgopt" aria-label={im.desc} data-image-id={im.pid} {...peek.bind(im)} onClick={() => onPick({ src: im.src, name: im.desc, fit, pid: im.pid, products: im.products || [], keep: true })}>
            <span className="th"><PImg src={im.src} alt={im.desc} loading="lazy" style={{ objectFit: im.group === 'cut' ? 'contain' : 'cover' }} /></span>
            <span className="c">{im.desc}</span>
            <span className="g">{im.groupName}{im.model ? ' · ' + im.model : ''}{models.includes(String(im.model).toUpperCase()) ? ' · 연결 제품' : ''}</span>
          </button>
        </React.Fragment>)}
        {!library.loading && !list.length && <div className="pk-empty" style={{ gridColumn: '1 / -1' }}>맞는 이미지가 없어요. 파일을 직접 넣어 보세요.</div>}
      </div>
      {hasMore && <div ref={sentinelRef} className="image-picker-next" aria-hidden="true" />}
      {peek.node}
    </Modal>
  );
}

