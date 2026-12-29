import React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import { Modal, Icon } from './common.jsx';
import {
  criteriaForReview,
  band as bandOf,
  verdictOf
} from '../domain/review/criteria.js';

// Recovered from the published patch; normal source component, never a build-time patch.
export function CriteriaInfo({ r: report, onClose }) {
    const { CRITERIA: CR, CATS, scoring, version } = criteriaForReview(report);
  let jsx = jsxRuntime.jsx, jsxs = jsxRuntime.jsxs, [category, setCategory] = (0, React.useState)(null), [expanded, setExpanded] = (0, React.useState)(() => /* @__PURE__ */ new Set()), selection = Object.fromEntries((report && report.sel || []).map((x) => [x.id, x])), results = report && report.results || {}, applicableCount = CR.filter((x) => selection[x.id] && selection[x.id].applied).length, toggleCriterion = (id) => setExpanded((o) => {
    let n = new Set(o);
    return n.has(id) ? n.delete(id) : n.add(id), n;
  }), importanceDots = (w) => jsx("span", { className: "rv-w", "aria-label": "중요도 " + w, children: [1, 2, 3].map((p) => jsx("i", { className: p <= w ? "on" : "" }, p)) }), criterionStatus = (c) => {
    let a = selection[c.id], x = results[c.id];
    if (!a) return null;
    if (!a.applied) return jsx("span", { className: "wm-ci-s off", children: "미적용" });
    if (!x || x.score == null || x.na) return jsx("span", { className: "wm-ci-s off", children: "해당 없음" });
    let b = bandOf(x.score);
    return jsxs("span", { className: "wm-ci-s b-" + b.k, children: [jsx("b", { className: "num", children: x.score }), b.label] });
  }, bands = [[0, 49], [50, 69], [70, 84], [85, 100]].map(([lo2, hi2]) => ({ lo: lo2, hi: hi2, b: bandOf(lo2), v: verdictOf(lo2) })), totalWeight = CATS.reduce((t, c) => t + c.w, 0), groups = CATS.filter((c) => !category || c.id === category);
  const visibleCriteria = CR.filter((criterion) => !category || criterion.cat === category);
  const allExpanded = visibleCriteria.every((criterion) => expanded.has(criterion.id));
  const toggleVisibleCriteria = () => setExpanded((previous) => {
    const next = new Set(previous);
    for (const { id } of visibleCriteria) {
      if (allExpanded) next.delete(id);
      else next.add(id);
    }
    return next;
  });
  const pickCategory = (event, id) => {
    const section = event.currentTarget.closest(".wm-ci-list");
    const body = section.closest(".mbody");
    const offset = section.getBoundingClientRect().top - body.getBoundingClientRect().top;
    if (offset < 0) body.scrollTop += offset;
    setCategory(id);
  };
  const scoringSections = jsxs(React.Fragment, { children: [jsxs("section", { className: "wm-ci-sec", "aria-label": "점수 계산", children: [jsx("h3", { className: "wm-ci-h", children: "종합 점수는 이렇게 계산해요" }), jsxs("ol", { className: "wm-ci-steps", children: [jsxs("li", { children: [jsx("span", { className: "wm-ci-n num", children: "1" }), jsxs("div", { children: [jsxs("b", { children: ["기준 점수", jsx("span", { className: "num", children: "0~100" })] }), jsx("p", { children: version >= 6 ? "삼성 B2B 제안에서 고객이 지금 결정하는 데 필요한 근거를 확인해요. 기준마다 4개 체크포인트를 0·40·65·85·100점으로 평가해 평균을 내요." : scoring?.level_points ? "현재 제안이 요청하는 결정 범위에서 4개 체크포인트를 평가해요. 0~4단계를 0·40·65·85·100점으로 환산한 평균이 항목 점수예요. 제안에 충분한 수준은 85점이며, 최종 점수에 일괄 가산하거나 평균을 강제로 맞추지 않아요." : scoring ? "각 기준의 4개 체크포인트를 실제 레이아웃 근거로 0~4단계로 평가해요. 합계를 16으로 나누고 100을 곱한 값이 항목 점수예요. 임의 감점이나 목표 점수 분포는 사용하지 않아요." : "WinMate 에이전트가 이 제안서에 맞는 기준을 골라 장 번호와 짧은 인용을 근거로 1 · 2 · 3점을 매기고, 그 점수를 1점→0 · 2점→50 · 3점→100으로 바꿔 보여 줘요. AI가 답하지 못하면 점수를 만들지 않고 다시 시도하게 해요." }), jsx("small", { children: version >= 6 ? "85점은 판단에 필요한 연결과 조건을 갖춘 경우예요. 100점은 서로 다른 근거 두 개를 대조해 제안의 강점을 확인한 경우예요." : scoring?.level_points ? "명시한 합리적 가정·계획도 제안 단계의 근거로 인정해요. 실사·PoC·계약 이후의 권고와 현재 결정에 꼭 필요한 보완을 구분해요." : scoring ? "체크포인트 1단계 개선은 해당 항목 6.25점에 해당해요. 단순 언급·가정과 근거 충족·교차 검증을 구별해요." : "1점(0) 보완 필요 · 2점(50) 보통 · 3점(100) 양호 — 영역 · 종합 점수는 이 값을 중요도로 가중 평균해요" })] })] }), jsxs("li", { children: [jsx("span", { className: "wm-ci-n num", children: "2" }), jsxs("div", { children: [jsxs("b", { children: ["영역 점수", jsx("span", { className: "num", children: "중요도 가중 평균" })] }), jsx("p", { children: "한 영역 안에서 적용된 기준 점수를 기준 중요도(1~3)로 가중 평균해요. 중요도 3인 기준은 1인 기준보다 3배 크게 반영돼요." }), jsxs("small", { className: "wm-ci-wl", children: [importanceDots(1), jsx("span", { children: "1" }), importanceDots(2), jsx("span", { children: "2" }), importanceDots(3), jsx("span", { children: "3" })] })] })] }), jsxs("li", { children: [jsx("span", { className: "wm-ci-n num", children: "3" }), jsxs("div", { children: [jsxs("b", { children: ["종합 점수", jsx("span", { className: "num", children: "영역 가중 평균" })] }), jsx("p", { children: CATS.length + "개 영역 점수를 아래 영역 가중치로 가중 평균해요." + (scoring?.level_points ? "" : " 적용된 기준이 없는 영역은 빼고 남은 가중치로 다시 나눠요.") })] })] })] }), jsx("div", { className: "wm-ci-wts", "aria-label": "영역 가중치", children: CATS.map((c) => jsxs("span", { className: "wm-ci-wt", title: c.name + " " + c.w + "%", style: { flexGrow: c.w, "--hc": "var(--h-" + c.hue + ")", "--hcb": "var(--h-" + c.hue + "-bg)" }, children: [jsx("b", { children: c.short }), jsx("span", { className: "num", children: Math.round(c.w * 100 / totalWeight) + "%" })] }, c.id)) })] }), scoring && <section className="wm-ci-sec rv-scoring-levels" aria-label="체크포인트 단계별 채점 기준">
    <h3 className="wm-ci-h">체크포인트 0~4단계</h3>
    <ol>
      {scoring.levels.map((level) => <li key={level.value}>
        <b>{level.value} · {level.name}{level.points != null ? ` · ${level.points}점` : ""}</b>
        <p>{level.desc}</p>
      </li>)}
    </ol>
    <p>
      {scoring.level_points ? "현재 고객 판단에 충분한 제안을 평가합니다. 명시한 가정·추정·실사 계획은 정상적인 제안 자료이며, 계약 완료·실측 결과를 일괄 요구하지 않습니다." : "가상 자료·목표·추정은 검증된 실적과 구별합니다. 실제 확인하지 못한 화면·외부 자료는 확인했다고 가정하지 않습니다."}
    </p>
  </section>, jsxs("section", { className: "wm-ci-sec", "aria-label": "등급", children: [jsx("h3", { className: "wm-ci-h", children: "점수 등급" }), jsx("div", { className: "wm-ci-bands", children: bands.map((x) => jsxs("div", { className: "wm-ci-band b-" + x.b.k, children: [jsxs("span", { className: "wm-ci-bt", children: [jsx("b", { children: x.b.label }), jsx("span", { className: "num", children: x.lo + "~" + x.hi })] }), jsx("span", { className: "wm-ci-bv", children: x.v })] }, x.lo)) }), jsxs("dl", { className: "wm-ci-notes", children: [jsx("dt", { children: "보완 필요" }), jsx("dd", { children: "70점 미만인 기준 수예요." }), jsx("dt", { children: "먼저 고칠 것" }), jsx("dd", { children: "80점 미만 기준 중 중요도 × 영역 가중치 × (100 − 점수)가 큰 순서로 최대 5개를 골라요." }), jsx("dt", { children: "적용 기준" }), jsx("dd", { children: scoring?.level_points ? "고객의 의사결정과 제안 범위를 고려해 전체 검토 기준을 평가해요." : "고객 요구사항 연결, 수치 · 경쟁사 언급, 파일 형식 같은 조건으로 이 제안서에 맞는 기준만 채점해요. ‘기준 조정 · 다시 평가’에서 직접 넣고 뺄 수 있어요." })] })] })] });
  return jsxs(Modal, { size: "wm-ci", onClose, title: "검토 점수 기준", sub: scoring?.level_points ? `${CATS.length}개 영역의 ${CR.length}개 검토 기준을 제안 범위에 맞춰 평가해요.` : `${CR.length}개 검토 기준 중 제안서에 적용되는 기준을 평가해요.`, bodyClass: "mbody wm-ci-b", children: [report ? scoringSections : <details className="wm-ci-scoring">
    <summary><span>채점 방식과 점수 등급</span><Icon name="chevD" size={16} /></summary>
    <div className="wm-ci-scoring-content">{scoringSections}</div>
  </details>, jsxs("section", { className: "wm-ci-sec wm-ci-list", "aria-label": "평가 기준", children: [<div className="wm-ci-toolbar">
    <div className="wm-ci-lh">
      <h3 className="wm-ci-h">평가 기준 <span className="num">{visibleCriteria.length}</span>개</h3>
      {report?.sel && <span className="faint">이 제안서에 <b className="num">{applicableCount}</b>개 적용</span>}
      <button type="button" className="btn btn-sm" onClick={toggleVisibleCriteria}>
        <Icon name={allExpanded ? "chevU" : "chevD"} size={14} />
        {allExpanded ? "모두 접기" : "모두 펼치기"}
      </button>
    </div>
    <div className="wm-ci-nav" role="group" aria-label="영역">
      <button type="button" className="wm-ci-chip" aria-pressed={!category} onClick={(event) => pickCategory(event, null)}>전체 <span className="num">{CR.length}</span>
      </button>
      {CATS.map((c) => <button key={c.id} type="button" className="wm-ci-chip" aria-pressed={category === c.id} onClick={(event) => pickCategory(event, c.id)}>
        {c.short} <span className="num">{CR.filter((x) => x.cat === c.id).length}</span>
      </button>)}
    </div>
  </div>, groups.map((c) => jsxs("div", { className: "wm-ci-g", style: { "--hc": "var(--h-" + c.hue + ")", "--hcb": "var(--h-" + c.hue + "-bg)" }, children: [jsxs("div", { className: "wm-ci-gh", children: [jsx("span", { className: "wm-ci-gi", children: jsx(Icon, { name: c.icon, size: 14 }) }), jsx("h4", { children: c.name }), jsx("span", { className: "wm-ci-gw num", children: "가중 " + c.w + "%" }), jsx("span", { className: "wm-ci-gd", children: c.desc })] }), jsx("ul", { className: "wm-ci-cl", children: CR.filter((x) => x.cat === c.id).map((x) => {
    let op = expanded.has(x.id), a = selection[x.id], rs = results[x.id];
    return jsxs("li", { className: "wm-ci-c" + (op ? " open" : "") + (a && !a.applied ? " off" : ""), children: [jsxs("button", { type: "button", className: "wm-ci-ch", "aria-expanded": op, onClick: () => toggleCriterion(x.id), children: [jsx("span", { className: "wm-ci-id num", children: x.id }), jsxs("span", { className: "wm-ci-ct", children: [jsxs("span", { className: "wm-ci-cn", children: [jsx("b", { children: x.name }), importanceDots(x.w)] }), jsx("span", { className: "wm-ci-cd", children: x.desc })] }), criterionStatus(x), jsx(Icon, { name: op ? "chevU" : "chevD", size: 15, className: "wm-ci-cv" })] }), op && jsxs("dl", { className: "wm-ci-cx", children: [jsx("dt", { children: "확인할 점" }), jsx("dd", { children: x.check }), x.checkpoints && <React.Fragment>
      <dt>세부 체크포인트 4개</dt>
      <dd>
        <ol className="rv-checkpoint-definitions">
          {x.checkpoints.map((point) => <li key={point.id}>
            <b>{point.name}</b>
            <p>{point.requirement}</p>
            <small>
              {point.kind === "fact" ? scoring?.level_points ? "제공된 고객 맥락·참고 자료와의 정합성을 보는 항목" : "원자료가 필요한 사실·실증 항목" : point.kind === "plan" ? "주요 역할·일정·실행 방향의 충분성을 보는 항목" : point.kind === "visual" ? "실제 화면·측정값으로 확인하는 항목" : "문서 내용과 논리를 확인하는 항목"}
            </small>
          </li>)}
        </ol>
      </dd>
    </React.Fragment>, jsx("dt", { children: "중요도" }), jsx("dd", { children: x.w + " — 영역 점수에 " + x.w + "배로 반영" }), a ? jsx("dt", { children: "이 제안서" }) : null, a ? jsx("dd", { children: (a.applied ? "적용" : "적용 안 함") + " · " + a.why + (a.applied && rs && rs.src === "rule" ? " · 규칙 채점" : "") }) : null] })] }, x.id);
  }) })] }, c.id))] })] });
}
