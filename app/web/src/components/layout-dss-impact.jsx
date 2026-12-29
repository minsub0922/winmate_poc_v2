import React, { useState } from "react";
import { refInfo, TYPE_LABEL } from "../services/catalog.js";
import { applyLayoutDssImpact } from "../services/layout-context.js";
import { contextPending } from "../domain/slides/context-policy.js";
import { Icon, toast } from "./common.jsx";
import { ListTooltip } from "./layout-review-indicator.jsx";
import "../styles/layout-dss-impact.css";
export function LayoutDssImpact({ p, sheet, readOnly = false, onInspect }) {
  const [applying, setApplying] = useState(false);
  const impact = sheet.dssImpact;
  if (!impact) return null;
  const busy = applying || contextPending(sheet);
  const names = (kind, ids) => ids.map((id) => {
    const item = refInfo(`${kind}:${id}`);
    if (!item) return id;
    return kind === "product" && item.short && !item.label.includes(item.short) ? `${item.label} (${item.short})` : item.label;
  }).join(", ");
  const spaceReason = (id) => {
    const before = impact.baseline.spaces.find((space) => space.id === id);
    const after = p.spacePlan?.spaces?.find((space) => String(space.id) === id);
    const previous = before?.products || [];
    const current = (after?.products || []).filter((product) => p.ctx?.products?.includes(product));
    const added = current.filter((product) => !previous.includes(product));
    const removed = previous.filter((product) => !current.includes(product));
    return [after?.name || before?.name || id, "제품 배치 변경", added.length && `${names("product", added)} 배치`, removed.length && `${names("product", removed)} 제외`].filter(Boolean).join(" · ");
  };
  const items = [...Object.entries(impact.removed).filter(([, ids]) => ids.length).map(([kind, ids]) => `${TYPE_LABEL[kind]} 연결 해제 · ${names(kind, ids)}`), ...Object.entries(impact.added).filter(([, ids]) => ids.length).map(([kind, ids]) => `${TYPE_LABEL[kind]} 연결 추가 · ${names(kind, ids)}`), ...impact.spaces.map(spaceReason), "최신 DSS를 반영하려면 이 레이아웃을 수정하세요.", ...impact.kind === "solution" ? ["자동 수정은 연결된 솔루션 레이아웃과 목차를 함께 갱신해요."] : [], ...impact.error ? ["자동 수정을 완료하지 못했어요. 다시 시도할 수 있어요."] : []];
  const apply = async () => {
    setApplying(true);
    try {
      if (await applyLayoutDssImpact(p.id, sheet.uid)) return;
    } catch {
    } finally {
      setApplying(false);
    }
    toast("이 레이아웃에 DSS 변경을 반영하지 못했어요.", "warn");
  };
  return <div className="dss-impact" data-layout-dss-impact={sheet.uid} onMouseEnter={onInspect} onFocus={onInspect} onClick={(event) => event.stopPropagation()} onDragStart={(event) => {
    event.preventDefault();
    event.stopPropagation();
  }}>
    <ListTooltip label="DSS 변경 영향" items={items} className="dss-impact-icon" tooltipClassName="layout-review-tooltip" tooltipProps={{ "data-dss-impact-tooltip": "" }}>
      <Icon name="alert" size={17} stroke={2.3} />
    </ListTooltip>
    {!readOnly && <button type="button" className="dss-impact-apply" disabled={busy} aria-busy={busy || void 0} onClick={apply}>
      {busy ? "수정 중…" : "자동 수정"}
    </button>}
  </div>;
}
export function PartDssImpact({ count }) {
  return count > 0 && <span className="dss-impact-icon dss-impact-part" data-part-dss-impact={count} title={`DSS 변경 영향 · 레이아웃 ${count}장`} aria-hidden="true">
    <Icon name="alert" size={14} stroke={2.4} />
  </span>;
}
