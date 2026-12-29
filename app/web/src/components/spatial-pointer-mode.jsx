import React from "react";
import "../styles/spatial-pointer-mode.css";
const modes = [{ value: "rotate", label: "회전", title: "빈 곳을 끌면 시점을 돌려요" }, { value: "pan", label: "이동", title: "빈 곳을 끌면 화면을 옮겨요" }];
export function SpatialPointerMode({ mode, onChange, disabled = false }) {
  return <div className="sp-pointer-mode" role="tablist" aria-label="마우스 끌기 동작">
    {modes.map(({ value, label, title }) => <button key={value} type="button" role="tab" aria-selected={mode === value} title={title} disabled={disabled} onClick={() => onChange(value)}>
      {label}
    </button>)}
  </div>;
}
