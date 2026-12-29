import React, { useEffect, useMemo, useRef, useState } from "react";
import { Icon, Modal, TemplateIcon } from "./common.jsx";
import { STYLES } from "../domain/spatial/geometry.js";
import { roomStyle } from "../domain/spatial/room-ops.js";
import { roomTemplateChoices } from "../domain/spatial/room-template.js";
import { retrieveRoomTemplates } from "../services/spatial-template-search.js";
import { roomTemplatePlanImage } from "../services/spatial.js";
import "../styles/spatial-room-menu.css";
const TEMPLATE_PAGE_SIZE = 12;
function RoomTemplateThumbnail({ template, library, priority }) {
  const [needsPlan, setNeedsPlan] = useState(false), [plan, setPlan] = useState(null);
  useEffect(() => {
    if (!needsPlan) return;
    const controller = new AbortController();
    roomTemplatePlanImage(template, library, controller.signal).then((src2) => {
      if (!controller.signal.aborted) setPlan(src2);
    }).catch(() => {
    });
    return () => controller.abort();
  }, [needsPlan, template, library]);
  const src = needsPlan ? plan : "/api/spatial/templates/" + encodeURIComponent(template.id) + "/preview.webp?managed=1&cached=1&rev=" + encodeURIComponent(library.sourceHash);
  return <div className="sp-room-template-preview">
    {src && <img src={src} alt="" decoding="async" loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : void 0} onError={needsPlan ? void 0 : () => setNeedsPlan(true)} />}
  </div>;
}
export function SpatialRoomMenu({ scene, room, library, step = "root", onStep, onClose, onAction, onDelete, disabled = false }) {
  const [query, setQuery] = useState(""), [confirmation, setConfirmation] = useState(null);
  const [limit, setLimit] = useState(TEMPLATE_PAGE_SIZE);
  const list = useRef(null), loadMore = useRef(null);
  const [semantic, setSemantic] = useState(null);
  const name = query.trim() || room.name;
  const key = JSON.stringify([library.sourceHash, scene.industry, room.id, name, room.customPurpose, query.trim()]);
  const searchNeeded = step === "template" && !!(query.trim() || !room.templateCandidates?.length);
  useEffect(() => {
    if (!searchNeeded) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(18e3)]);
      retrieveRoomTemplates(library, [{ id: room.id, name, industry: scene.industry, context: query.trim() ? void 0 : room.customPurpose }], { signal, rerank: !query.trim() }).catch(() => /* @__PURE__ */ new Map()).then((result) => {
        if (controller.signal.aborted) return;
        const ids = result.get(room.id) || [];
        setSemantic({ key, ids });
        if (ids.length) {
          setLimit(TEMPLATE_PAGE_SIZE);
          if (list.current) list.current.scrollTop = 0;
        }
      });
    }, query.trim() ? 320 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchNeeded, library, scene.industry, room.id, room.customPurpose, name, key, query]);
  const semanticIds = semantic?.key === key ? semantic.ids : void 0;
  const searching = searchNeeded && !semanticIds;
  const choices = useMemo(() => step === "template" ? roomTemplateChoices(scene, room, library, query, semanticIds) : [], [scene, room, library, query, step, semanticIds]);
  const hasMore = choices.length > limit;
  useEffect(() => {
    if (!hasMore || !list.current || !loadMore.current) return;
    if (typeof IntersectionObserver === "undefined") {
      setLimit(choices.length);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        setLimit((count) => count + TEMPLATE_PAGE_SIZE);
      }
    }, { root: list.current, rootMargin: "240px 0px" });
    observer.observe(loadMore.current);
    return () => observer.disconnect();
  }, [hasMore, limit, choices.length]);
  const search = (value) => {
    setQuery(value);
    setLimit(TEMPLATE_PAGE_SIZE);
    if (list.current) list.current.scrollTop = 0;
  };
  const confirm = () => {
    const operation = confirmation;
    setConfirmation(null);
    onClose();
    onAction({ ...operation, roomId: room.id });
  };
  return <>
    {step === "template" ? <div className="sp-room-templates">
      <div className="sp-room-menu-heading">
        <button type="button" className="be-icon-tab" aria-label="뒤로" onClick={() => onStep("root")}>
          <Icon name="arrowL" size={14} />
        </button>
        <strong>{room.name} 템플릿</strong>
      </div>
      <input autoFocus type="search" aria-label="공간 템플릿 검색" placeholder="공간 템플릿 검색" value={query} onChange={(e) => search(e.target.value)} />
      <ul ref={list} aria-label="공간 템플릿 목록" aria-busy={searching || void 0}>
        {choices.slice(0, limit).map(({ template, industry }, index) => <li key={template.id}>
          <button type="button" data-room-template={template.id} disabled={disabled} onClick={() => setConfirmation({ action: "template", templateId: template.id, name: template.name })}>
            <RoomTemplateThumbnail key={library.sourceHash} template={template} library={library} priority={index < 2} />
            <span className="sp-room-template-caption"><small>{industry}</small><strong>{template.rooms[0].name}</strong></span>
          </button>
        </li>)}
        {hasMore && <li ref={loadMore} aria-hidden="true" className="sp-room-template-more" />}
      </ul>
      {!choices.length && (searching ? <div className="sp-room-templates-empty" role="status" aria-label="공간 템플릿 검색 중"><span className="spin" /></div> : <p className="sp-room-templates-empty">검색 결과가 없어요.</p>)}
    </div> : step === "style" ? <>
      <div className="sp-room-menu-heading">
        <button type="button" className="be-icon-tab" aria-label="뒤로" onClick={() => onStep("root")}>
          <Icon name="arrowL" size={14} />
        </button>
        <strong>{room.name} 스타일</strong>
      </div>
      {Object.entries(STYLES).map(([key2, style]) => {
    const current = roomStyle(scene, room) === key2;
    return <button key={key2} type="button" role="menuitemradio" aria-checked={current} disabled={disabled || current} onClick={() => setConfirmation({ action: "style", style: key2 })}>
          <span className="be-style-swatch" aria-hidden="true" style={{ background: `linear-gradient(135deg,${style.floor} 0 50%,${style.wood} 50% 75%,${style.fabric} 75%)` }} />
          {style.name}
          {current && <Icon name="check" size={13} />}
        </button>;
  })}
    </> : <>
      <div className="sp-room-menu-heading"><strong>{room.name}</strong><small>{STYLES[roomStyle(scene, room)].name}</small></div>
      <button type="button" role="menuitem" disabled={disabled} onClick={() => onStep("style")}>
        <Icon name="palette" size={15} />공간 스타일 변경</button>
      <button type="button" role="menuitem" disabled={disabled} onClick={() => onStep("template")}>
        <TemplateIcon size={15} />공간 템플릿 변경</button>
      {onDelete && <button type="button" role="menuitem" className="is-danger" disabled={disabled} onClick={onDelete}>
        <Icon name="trash" size={15} />공간 삭제</button>}
    </>}
    {confirmation && <Modal title={confirmation.action === "template" ? "공간 템플릿을 바꿀까요?" : "공간 스타일을 바꿀까요?"} size="narrow be-style-confirm" onClose={() => setConfirmation(null)} footer={<>
        <button type="button" className="btn" data-autofocus onClick={() => setConfirmation(null)}>취소</button>
        <button type="button" className="btn btn-primary" disabled={disabled} onClick={confirm}>변경</button>
      </>}>
      {confirmation.action === "template" ? <p>{room.name} 공간에 <strong>{confirmation.name}</strong> 템플릿을 적용합니다. 선택한 제품과 수량은 유지하고, 템플릿에 없는 제품은 자동으로 배치합니다.</p> : <p>{room.name} 공간의 바닥 · 벽 · 가구 마감을 <strong>{STYLES[confirmation.style].name}</strong>(으)로 바꿉니다. 배치는 그대로예요.</p>}
    </Modal>}
  </>;
}
