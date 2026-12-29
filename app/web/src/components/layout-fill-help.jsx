import React, { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
export function LayoutFillHelp() {
  const [anchor, setAnchor] = useState(null);
  const button = useRef(null), panel = useRef(null), timer = useRef(null);
  const id = useId();
  const cancelHide = () => clearTimeout(timer.current);
  const show = () => {
    cancelHide();
    setAnchor(button.current.getBoundingClientRect());
  };
  const hide = () => {
    cancelHide();
    timer.current = setTimeout(() => setAnchor(null), 160);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!anchor) return;
    const close = () => {
      cancelHide();
      setAnchor(null);
    };
    const outside = (e) => {
      if (!button.current?.contains(e.target) && !panel.current?.contains(e.target)) close();
    };
    const scroll = (e) => {
      if (!(e.target instanceof Node) || !panel.current?.contains(e.target)) close();
    };
    const key = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        close();
      }
    };
    window.addEventListener("keydown", key, true);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", scroll, true);
    document.addEventListener("pointerdown", outside);
    return () => {
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", scroll, true);
      document.removeEventListener("pointerdown", outside);
    };
  }, [!!anchor]);
  const width = Math.min(440, window.innerWidth - 24), top = anchor ? anchor.bottom + 8 : 0;
  return <>
    <button ref={button} type="button" className="btn btn-ghost btn-icon layout-fill-help-button" aria-label="AI 채움 안내" aria-expanded={!!anchor} aria-describedby={anchor ? id : void 0} onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide} onClick={show}>
      <span aria-hidden="true">!</span>
    </button>
    {anchor && createPortal(<div ref={panel} id={id} role="tooltip" aria-label="AI 채움 상세 안내" tabIndex={0} className="layout-fill-help-popup" style={{ width, top, left: Math.max(12, Math.min(anchor.right - width, window.innerWidth - width - 12)), maxHeight: Math.max(60, window.innerHeight - top - 12) }} onMouseEnter={cancelHide} onMouseLeave={hide} onFocus={cancelHide} onBlur={hide}>
      <h3>AI는 필요한 내용만 채워요</h3>
      <dl>
        <dt>변경하는 내용</dt>
        <dd>레이아웃마다 지정된 제목·본문·설명 칸만 AI에 전달해요. 고객명·제품명·모델·수량은 확인된 자료에서 연결해요.</dd>
        <dt>그대로 보존하는 요소</dt>
        <dd>선·도형·아이콘·순번·고정 문구·주석은 AI 채움으로 바꾸지 않아요. 고정 영역에 직접 수정한 내용과 서식도 보존해요.</dd>
        <dt>요구사항과 제공 물품 반영</dt>
        <dd>고객 요구사항, 선택한 제품·솔루션, 공간별 구성과 수량, 이 목차의 목적을 함께 살펴요. 제공하지 않는 물품을 만들어 넣지 않고 남는 제품 카드는 비워요.</dd>
        <dt>앞 레이아웃과 중복 줄이기</dt>
        <dd>앞 레이아웃에서 실제로 설명한 제품은 소개를 반복하기보다 이번 장에 필요한 적용·비교 내용을 써요. 아직 작성하지 않은 레이아웃과 예시 문구는 설명 완료로 세지 않고, 여러 장을 함께 채울 때도 소개할 역할을 나눠요.</dd>
        <dt>자료가 부족할 때</dt>
        <dd>근거 없는 수치·사양·성과는 만들지 않아요. 필요한 값이 없으면 해당 칸을 비우고 별도 확인 항목으로 알려요. 확인 메모는 PPT 본문에 넣지 않아요.</dd>
        <dt>수정 범위와 결과 확인</dt>
        <dd>전체 채움과 선택 영역 채움에 같은 기준을 적용해요. 지정 밖의 수정이나 검증에 실패한 응답은 적용하지 않고 기존 레이아웃을 유지해요.</dd>
      </dl>
      <p>템플릿과 샘플 버티컬 시나리오의 예시는 참고용이에요. 내 제안서에서는 Storyboard 목차의 ‘레이아웃 추가’에서 선택하면 현재 고객 맥락에 맞춰 채워져요.</p>
    </div>, document.body)}
  </>;
}
