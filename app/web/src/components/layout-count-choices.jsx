import React from 'react';
import { Modal } from './common.jsx';
import { FitSlide } from '../domain/slides/Slide.jsx';
import { groupVariantKind } from "../domain/templates/layout_count_groups.js";
import { variantFor } from "../services/catalog.js";
import { CountGroupOptions } from './layout-count-group.jsx';
export function CountGroupChoice({ layout, onSelect, onClose, actionLabel = "선택", industry }) {
  const kind = groupVariantKind(layout);
  return <Modal title={layout.name + " · " + kind + " 버전 " + layout.countVariants.length + "종"} onClose={onClose} size="wide">
    <div className="count-choice">
      {kind === "수량별" && <p>필요한 항목 수의 시트를 선택하세요.</p>}
      <CountGroupOptions layout={layout} render={(l) => <FitSlide f={variantFor(l.f, industry)} lazy={layout.countGroup?.by === "industry"} />} onSelect={onSelect} actionLabel={actionLabel} />
    </div>
  </Modal>;
}
