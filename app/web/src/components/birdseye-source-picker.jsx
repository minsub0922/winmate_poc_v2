import React, { useEffect, useMemo, useState } from "react";
import { Modal } from "./common.jsx";
import { currentStoryboardBirdseye } from "../domain/spatial/storyboard-layout.js";
import { loadSpatialHistory, getSpatialHistory, loadSpatialLibrary, loadSpatialTemplateWithAssets } from "../services/spatial.js";
import { spatialTemplateCatalog } from "../domain/spatial/template-catalog.js";
import { SpatialMapCard } from "./spatial-library.jsx";
import { resolveImg } from "../repositories/proposals.js";
import "../styles/spatial.css";
import "../styles/birdseye.css";
export function BirdseyeSourcePicker({ proposal, sheet, onPick, onClose }) {
  const current = useMemo(() => currentStoryboardBirdseye(proposal, sheet), [proposal, sheet]);
  const [tab, setTab] = useState(current ? "current" : "history"), [history, setHistory] = useState(null), [library, setLibrary] = useState(null);
  const [query, setQuery] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    loadSpatialHistory({ page: 1, pageSize: 48 }).then((v) => {
      if (active) setHistory(v.items.filter((r) => !r.example && r.preview));
    }, (e) => {
      if (active) {
        setHistory([]);
        setError(e.message);
      }
    });
    loadSpatialLibrary().then((v) => {
      if (active) setLibrary(v);
    }, (e) => {
      if (active) setError(e.message);
    });
    return () => {
      active = false;
    };
  }, []);
  const choose = async (item) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const record = item.id ? await getSpatialHistory(item.id) : null;
      const scene = record?.scene || item.binding?.scene;
      if (!scene) throw new Error("조감도 장면을 찾지 못했어요.");
      const assets = record?.scene ? await loadSpatialLibrary(scene.assetRevision) : item.binding.library;
      await onPick({ scene, library: assets, historyId: item.id, binding: item.binding, sourceType: tab === "current" ? "storyboard" : "history" });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const chooseTemplate = async (template) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const { scene, assets } = await loadSpatialTemplateWithAssets(template, library);
      await onPick({ scene, library: assets, templateId: template.id, sourceType: "template" });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const matches = (item) => !query.trim() || item.title.toLowerCase().includes(query.trim().toLowerCase());
  const records = (tab === "current" ? [current].filter(Boolean) : history || []).filter(matches);
  const templates = useMemo(() => spatialTemplateCatalog(library, { scope: "full", query }), [library, query]);
  return <Modal title="조감도 선택" size="wide sp-storyboard-picker" onClose={() => {
    if (!busy) onClose();
  }} footer={<button className="btn" disabled={busy} onClick={onClose}>닫기</button>}>
    <div className="seg" role="group" aria-label="조감도 선택 범위">
      {current && <button type="button" disabled={busy} aria-pressed={tab === "current"} onClick={() => setTab("current")}>현재 Storyboard 조감도</button>}
      <button type="button" disabled={busy} aria-pressed={tab === "history"} onClick={() => setTab("history")}>내 조감도 히스토리</button>
      <button type="button" disabled={busy} aria-pressed={tab === "templates"} onClick={() => setTab("templates")}>조감도 템플릿</button>
    </div>
    <div className="sp-filterbar">
      <input className="input" aria-label="조감도 검색" placeholder="조감도 이름 검색" value={query} disabled={busy} onChange={(e) => setQuery(e.target.value)} />
    </div>
    {error && <p role="alert">{error}</p>}
    {tab !== "templates" && tab === "history" && !history ? <p role="status">조감도 히스토리를 불러오는 중…</p> : tab !== "templates" && <div className="sp-map-grid">
      {records.map((r, i) => <article className="sp-map-card be-layout-source" key={r.id || i} data-history-id={r.id || "embedded"}>
        <div className="be-layout-source-thumb">
          {r.thumbnail || r.id ? <img loading="lazy" alt={r.title} src={r.thumbnail ? resolveImg(r.thumbnail) || r.thumbnail : "/api/spatial/history/" + encodeURIComponent(r.id) + "/preview.webp"} /> : null}
        </div>
        <div className="be-layout-source-caption">
          <div><h3>{r.title}</h3><p>{r.rooms}개 공간 · 제품 {r.products}개</p></div>
          <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => choose(r)}>사용하기</button>
        </div>
      </article>)}
      {!records.length && <p role="status">선택할 조감도가 없어요.</p>}
    </div>}
    {tab === "templates" && (!library ? <p role="status">조감도 템플릿을 불러오는 중…</p> : <div className="sp-map-grid">
      {templates.map((t) => <SpatialMapCard key={t.id} template={t} library={library} onOpen={chooseTemplate} openLabel="사용하기" defaultView="3d" disabled={busy} />)}
    </div>)}
  </Modal>;
}
