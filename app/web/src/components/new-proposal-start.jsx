// 새 제안서 시작 — 방식을 고르는 팝업. 「새 제안서 시작」(사이드바 · 홈)을 누르면 먼저 뜬다.
//   대화        말하거나 파일을 올리면 요약 → 구성 → 장표까지 이어서 만든다(pages/ProposalChatPage.jsx). 빠르고 간편하게 만들 때.
//   스토리보드   지금까지의 방식 — 고객 요구사항 → 제품 · 솔루션 · 서비스 매칭 → 레이아웃 구성 → 목차를 단계마다 직접 정한다.
// 두 방식은 같은 제안서 기록을 만든다 — 대화로 시작한 제안서도 Storyboard 에서 그대로 이어 고칠 수 있다.
import React from 'react';
import { Modal } from "./common.jsx";
import "../styles/new-proposal-start.css";

const START_MODES = [{ id: "chat", image: "/assets/home/proposal-start-chat.webp", tag: "쉽게", name: "대화", desc: "내용을 말하거나 파일을 올리면 요약 · 구성 · 레이아웃까지 빠르게 만들어요" }, { id: "storyboard", image: "/assets/home/proposal-start-storyboard.webp", tag: "자세하게", name: "스토리보드", desc: "요구사항 · 매칭 · 구성 · 목차를 단계마다 직접 정하며 만들어요" }];
function trapTab(event) {
  if (event.key !== "Tab") return;
  const buttons = event.currentTarget.querySelectorAll("button");
  const first = buttons[0], last = buttons[buttons.length - 1];
  const from = event.shiftKey ? first : last;
  if (document.activeElement !== from) return;
  event.preventDefault();
  (event.shiftKey ? last : first).focus();
}

export function NewProposalStart({ onPick, onClose }) {
  return <Modal size="nps-modal" title="새 제안서 시작" sub="어떤 방식으로 만들까요?" onClose={onClose} onKeyDown={trapTab}>
    <div className="nps" role="group" aria-label="제안서 제작 방식">
      {START_MODES.map((m, i) => <button key={m.id} type="button" className="nps-opt" data-start-mode={m.id} data-autofocus={i === 0 ? "" : void 0} onClick={() => onPick(m.id)}>
        <span className="nps-art">
          <img className="nps-image" src={m.image} alt="" decoding="async" />
          <span className="nps-tag">{m.tag}</span>
        </span>
        <span className="nps-copy"><b className="nps-label">{m.name}</b><span className="nps-desc">{m.desc}</span></span>
      </button>)}
    </div>
  </Modal>;
}
