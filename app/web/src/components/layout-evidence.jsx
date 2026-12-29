import React, { useEffect, useRef, useState } from "react";
import { Icon, Modal } from "./common.jsx";
import { Thumb } from "./Thumbs.jsx";
import { linkTags } from "../services/links.js";
import { PImg, loadProductDetail } from "../services/products.js";
import { SourcePdf, SourcePdfThumbnail } from "./layout-source-pdf.jsx";
import { elementEvidence, sourceDocuments } from "../domain/slides/layout-evidence.js";
function WebThumbnail({ href }) {
  const [preview, setPreview] = useState("");
  useEffect(() => {
    if (new URL(href).origin === window.location.origin) return;
    let active = true;
    linkTags.resolve(href, { icon: true }).then((metadata) => {
      if (active) setPreview(metadata.img || metadata.icon);
    }).catch(() => {
    });
    return () => {
      active = false;
    };
  }, [href]);
  return preview ? <PImg src={preview} alt="" loading="lazy" compact /> : <Icon name="link" size={22} />;
}
export function useLayoutEvidence(sheet, originals) {
  const [selected, setSelected] = useState({ uid: sheet.uid, element: null });
  const [panelOpen, setPanelOpen] = useState(false);
  if (selected.uid !== sheet.uid) setSelected({ uid: sheet.uid, element: null });
  const selection = selected.uid === sheet.uid ? selected.element : null;
  const select = (element) => setSelected({ uid: sheet.uid, element });
  const evidence = panelOpen && selection ? elementEvidence(sheet, selection, originals[selection.key.slice(1)]) : [];
  return { selection, select, evidence, panelOpen, setPanelOpen };
}
export function LayoutEvidence({ evidence }) {
  const ids = [...new Set(evidence.filter((e) => e.k === "product").map((e) => e.ref))].join(",");
  const [details, setDetails] = useState({});
  const [viewer, setViewer] = useState(null);
  const list = useRef(null);
  useEffect(() => {
    if (!ids) return;
    let active = true;
    Promise.all(ids.split(",").map(async (id) => [id, await loadProductDetail(id)])).then((entries) => {
      if (active) setDetails(Object.fromEntries(entries));
    });
    return () => {
      active = false;
    };
  }, [ids]);
  const sources = /* @__PURE__ */ new Map();
  for (const entry of evidence) for (const source of sourceDocuments(entry, details[entry.ref])) {
    sources.set(source.href, source);
  }
  const hasSources = sources.size > 0;
  useEffect(() => {
    if (hasSources && window.matchMedia("(max-width: 1100px)").matches) list.current?.scrollIntoView({ block: "nearest" });
  }, [hasSources]);
  return <>
    {hasSources && <ul ref={list} className="layout-source-list">
      {[...sources.values()].map((source) => {
    const contents = <>
          <span className="layout-source-thumb" aria-hidden="true">
            {source.thumb ? <PImg src={source.thumb} alt="" loading="lazy" compact /> : source.pdf ? <SourcePdfThumbnail source={source} /> : source.tag ? <Thumb r={source.tag} /> : <WebThumbnail href={source.href} />}
          </span>
          <span><b>{source.title}</b>{source.page && <small>{source.page}쪽</small>}</span>
        </>;
    return <li key={source.href}>
          {source.document ? <button type="button" onClick={() => setViewer(source)}>{contents}</button> : <a href={source.href} target="_blank" rel="noopener noreferrer">{contents}</a>}
        </li>;
  })}
    </ul>}
    {viewer && <Modal size="layout-source-viewer" title={viewer.title} sub={viewer.page + "쪽"} bodyClass="layout-source-document" onKeyDown={(event) => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) event.stopPropagation();
  }} onClose={() => setViewer(null)}>
      {viewer.pdf ? <SourcePdf source={viewer} /> : <iframe src={viewer.href} title={viewer.title} referrerPolicy="no-referrer" />}
    </Modal>}
  </>;
}
