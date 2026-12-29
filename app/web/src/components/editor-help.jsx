import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './common.jsx';

/** Detailed editing instructions appear only on hover, keyboard focus or an explicit tap. */
export function EditorHelp({ draft, autoSave = false }) {
  const [anchor, setAnchor] = useState(null);
  const button = useRef(null), panel = useRef(null), timer = useRef(null);
  const show = () => { clearTimeout(timer.current); setAnchor(button.current.getBoundingClientRect()); };
  const hide = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setAnchor(null), 140); };
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!anchor) return;
    const scroll = e => { if (!(e.target instanceof Node) || !panel.current?.contains(e.target)) setAnchor(null); };
    const outside = e => { if (!button.current?.contains(e.target) && !panel.current?.contains(e.target)) setAnchor(null); };
    const resize = () => setAnchor(null);
    window.addEventListener('scroll', scroll, true); window.addEventListener('resize', resize); document.addEventListener('pointerdown', outside);
    return () => { window.removeEventListener('scroll', scroll, true); window.removeEventListener('resize', resize); document.removeEventListener('pointerdown', outside); };
  }, [!!anchor]);
  const width = Math.min(420, window.innerWidth - 24);
  const top = anchor ? Math.max(12, Math.min(anchor.bottom + 10, window.innerHeight - 80)) : 0;
  return <>
    <button ref={button} type="button" className="btn btn-sm btn-icon ed-help-button" aria-label="고치는 법" aria-describedby={anchor ? "layout-editor-help" : void 0} onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide} onClick={show} onKeyDown={(e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      setAnchor(null);
    }
  }}>
      <Icon name="alert" size={17} />
    </button>
    {anchor && createPortal(<div ref={panel} id="layout-editor-help" className="ed-help-popup" role="tooltip" aria-label="레이아웃 수정 방법" style={{ width, left: Math.max(12, Math.min(anchor.right - width, window.innerWidth - width - 12)), top, maxHeight: Math.max(60, Math.min(650, window.innerHeight - top - 12)) }} onMouseEnter={() => clearTimeout(timer.current)} onMouseLeave={hide}>
      <h3>레이아웃 수정 방법</h3>
      <dl>
        <dt>선택 · 이동</dt>
        <dd>마우스를 올리면 선택할 요소가 점선으로 미리 표시돼요. 누르면 선택되고, 끌면 위치가 바뀌어요. 방향키는 1px, Shift와 방향키는 10px씩 이동해요.</dd>
        <dt>크기 · 위치</dt>
        <dd>선택 테두리의 조절점을 끌거나 오른쪽 속성에서 위치와 크기를 조정해요.</dd>
        <dt>글 수정</dt>
        <dd>선택한 글을 한 번 더 누르거나 두 번 누르면 입력할 수 있어요. 오른쪽 ‘글 고치기’도 사용할 수 있어요. Enter는 줄바꿈, Esc는 글 편집 끝내기예요.</dd>
        <dt>이미지 교체</dt>
        <dd>이미지 칸을 선택하고 오른쪽 ‘이미지 바꾸기’를 누르세요. 라이브러리 또는 내 파일에서 사진을 고르고 맞춤 방식을 정할 수 있어요.</dd>
        <dt>색상 · 배경</dt>
        <dd>오른쪽 속성에서 글·도형·배경색을 바꿔요. 선택을 해제하면 전체 색상 바꾸기와 배경 사진·효과를 조절할 수 있어요.</dd>
        <dt>추가 · 삭제 · 복원</dt>
        <dd>오른쪽 하단 에이전트에 이동·추가·수정·교체를 요청할 수 있어요. 입력창 위에서 결과를 확인할 수 있어요. ‘글 상자’와 ‘이미지 칸’으로 요소를 추가하고, 선택 후 {autoSave ? "Delete" : "Delete 또는 Backspace"}로 삭제할 수 있어요. 되돌리기와 다시 하기로 편집을 취소하거나 복원해요.</dd>
        <dt>저장</dt>
        <dd>{autoSave ? "편집 내용은 현재 제안서 장에 자동으로 저장돼요." : draft ? "‘저장’을 누르면 복원 목록에 수정 내용이 반영돼요." : "‘저장’을 누르면 수정 내용이 현재 제안서 장에 반영돼요."}</dd>
      </dl>
    </div>, document.body)}
  </>;
}
