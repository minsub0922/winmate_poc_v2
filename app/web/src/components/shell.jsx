import { filterCountLayouts, groupCountLayouts } from "../domain/templates/layout_count_groups.js";
import React from "react";
import { useStore } from "../repositories/proposals.js";
import { Icon, TemplateIcon, toast } from "./common.jsx";
import { LAYOUTS, CASES, ACTIVE_PRODUCTS, SOLUTIONS, indsOf } from "../services/catalog.js";
import { useReviews } from '../repositories/reviews.js';
import { useMy } from '../repositories/templates.js';
import { useFavs, liveFavs } from '../repositories/favorites.js';
import { SimIcon } from './sim-icon.jsx';
import { useHomeEntry } from '../hooks/useHomeEntry.js';
import { ProfileButton } from './ProfileButton.jsx';
import { GuideButton } from './guides/GuideButton.jsx';
import { SidebarHistory } from './sidebar-history.jsx';
import { CustomerVoiceButton } from './customer-voice.jsx';
import { HomeFeatures } from "./home-features.jsx";

export function Sidebar({ route, proposalMode, go, onNew, open, setOpen }) {
  const list = useStore((s) => s.proposals);
  const nRev = useReviews((s) => s.history.length);
  const mine = useMy();
  const favourites = liveFavs(useFavs());
  const tx = (x) => <span className="sb-tx">{x}</span>; // labels fade in when the collapsed icon rail widens on hover
  return <aside className={"sidebar" + (open ? " open" : "")} aria-label="사이드바">
    <div className="sb-main">
      <button className="sb-brand" onClick={() => go({ name: "home" })}>
        <span className="sb-logo">W</span>
        <span className="sb-word">WinMate</span>
      </button>
      <button className="sb-new" aria-haspopup="dialog" onClick={onNew}>
        <Icon name="plus" size={16} stroke={2.4} />
        {tx("새 제안서 시작")}
      </button>
      <button className="sb-home sb-tpl" aria-current={route.name === "library" || route.name === "scenarios" ? "page" : void 0} onClick={() => go({ name: "library" })}>
        <TemplateIcon />
        {tx("템플릿 라이브러리")}
      </button>
      <button className="sb-home sb-spatial" aria-label="공간 조감도" aria-current={route.name === "spatial" || route.name === "building" ? "page" : void 0} onClick={() => go({ name: "spatial" })}>
        <Icon name="building" />
        {tx("공간 조감도")}
        <span className="sb-spatial-format sb-tx">2D · 3D</span>
        <span className="sb-beta sb-tx">BETA</span>
      </button>
      <button type="button" className="sb-home sb-quote" aria-disabled="true" aria-label="견적서 (준비 중)" title="견적서 — 준비 중" onClick={() => toast("견적서는 준비 중이에요.")}>
        <Icon name="won" />
        {tx("견적서")}
        <span className="sb-soon sb-tx">준비 중</span>
      </button>
      <button type="button" className="sb-home sb-rv" aria-label="제안서 검토" aria-current={route.name === "reviews" || route.name === "review" ? "page" : void 0} onClick={() => go({ name: "reviews" })}>
        <Icon name="clipCheck" />
        {tx("제안서 검토")}
        <span className="sb-count num sb-tx">{nRev}</span>
      </button>
      <button className="sb-home sb-sim" aria-current={route.name === "sim" ? "page" : void 0} onClick={() => go({ name: "sim" })}>
        <SimIcon name="chat" />
        {tx("제안 시뮬레이션")}
        <span className="sb-beta sb-tx">BETA</span>
      </button>
      <div className="sb-div" aria-hidden="true" />
      <SidebarHistory list={list} route={route} go={go} sidebarOpen={open} />
    </div>
    <nav className="sb-personal" aria-label="개인 자료">
      <button type="button" className="sb-personal-button sb-my" aria-label="My 템플릿" aria-current={route.name === "my" ? "page" : void 0} onClick={() => go({ name: "my" })}>
        <Icon name="user" size={16} />
        <span className="sb-personal-label">My 템플릿</span>
        <span className="sb-count num sb-personal-count">{mine.length}</span>
      </button>
      <button type="button" className="sb-personal-button sb-fav" aria-label="찜" aria-current={route.name === "favorites" ? "page" : void 0} onClick={() => go({ name: "favorites" })}>
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 20.5s-7.5-4.6-7.5-10.4A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.7c0 5.8-7.5 10.4-7.5 10.4z" fill={route.name === "favorites" ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        </svg>
        <span className="sb-personal-label">찜</span>
        <span className="sb-count num sb-personal-count">{favourites.length}</span>
      </button>
    </nav>
    <GuideButton route={route} proposalMode={proposalMode} onOpen={() => setOpen(false)} />
    <CustomerVoiceButton route={route} />
    <ProfileButton />
  </aside>;
}

const HOME_METRICS = [{ icon: "panel", label: "준비된 제안서 레이아웃", key: "layouts" }, { icon: "building", label: "버티컬 특화 레이아웃", key: "industry_layouts" }, { icon: "product", label: "등록된 B2B 제품", key: "products" }, { icon: "solution", label: "B2B 솔루션/서비스", key: "solutions" }, { icon: "book", label: "업종별 도입사례", key: "cases" }];

const HOME_METRIC_ICONS = {
  panel: <><rect x="2.5" y="3.5" width="19" height="14" rx="2" /><path d="M6 7h4v7H6zM13 7h5M13 10.5h5M13 14h3M12 17.5v3M8.5 20.5h7" /></>,
  building: <><path d="M3 21h18M5 21V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v16M15 10h4a1 1 0 0 1 1 1v10M8 8h4M8 12h4M9 21v-5h3v5M18 14v1M18 18v1" /><path d="m19 2 .7 1.8 1.8.7-1.8.7L19 7l-.7-1.8-1.8-.7 1.8-.7Z" fill="currentColor" stroke="none" /></>,
  product: <><path d="M14 17.5H4a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 4 3.5h14A1.5 1.5 0 0 1 19.5 5v3M9 17.5v3M6 20.5h6M6 7h7M6 10h4" /><rect x="15" y="9" width="6.5" height="12" rx="1.5" /><path d="M17.5 18.5h1.5" /></>,
  solution: <><path d="M12 8v3.5M5.5 15v-2a1.5 1.5 0 0 1 1.5-1.5h10a1.5 1.5 0 0 1 1.5 1.5v2" /><rect x="8.5" y="2" width="7" height="6" rx="1.5" /><rect x="2" y="15" width="7" height="6" rx="1.5" /><rect x="15" y="15" width="7" height="6" rx="1.5" /><path d="m10.5 5 1 1 2-2M4 18h3M17 18h3" /></>,
  book: <><path d="M8 6V4a1.5 1.5 0 0 1 1.5-1.5h5A1.5 1.5 0 0 1 16 4v2" /><rect x="2.5" y="6" width="19" height="15" rx="2" /><path d="M6.5 17v-3M10.5 17v-5M14.5 17v-2M6.5 10.5l4-2 4 2L18 9M17 7.5 18 9l-1 1.5" /></>,
};

function MetricIcon({ name }) {
  return (
    <svg className="home-metric-icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {HOME_METRIC_ICONS[name]}
    </svg>
  );
}

function MetricLaurel({ side }) {
  return (
    <svg className={'home-metric-laurel ' + side} width="22" height="58" viewBox="0 0 24 64" fill="currentColor" aria-hidden="true">
      <path d="M21 61C5 52 2 29 18 5" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <path d="M17 10C13 9 13 5 17 1c2 4 2 6 0 9ZM13 17C8 16 8 11 11 7c3 4 4 7 2 10ZM9 25C4 23 3 19 5 14c4 3 6 7 4 11ZM7 34C2 32 0 28 1 23c5 3 7 6 6 11ZM8 43C2 42 0 38 0 33c5 2 8 5 8 10ZM12 52C6 53 3 49 2 44c5 1 9 3 10 8ZM18 59C13 62 9 59 6 55c5-1 9 0 12 4Z" />
      <path d="M14 16c0-5 4-7 8-7-1 5-4 8-8 7ZM10 24c0-5 4-7 8-8-1 5-4 8-8 8ZM8 33c1-5 4-7 9-7-2 5-5 7-9 7ZM9 42c1-5 4-7 8-7-2 5-4 7-8 7ZM12 50c0-5 3-8 7-9 0 5-3 8-7 9ZM18 58c-2-4 0-8 4-11 1 5 0 9-4 11Z" />
    </svg>
  );
}

export function Home({ go, onNew }) {
  const [homeRef, entryReady] = useHomeEntry();
  const counts = { layouts: groupCountLayouts(LAYOUTS).length, industry_layouts: filterCountLayouts(LAYOUTS, (l) => indsOf(l).length > 0).length, products: ACTIVE_PRODUCTS.length, solutions: SOLUTIONS.length, cases: CASES.length };
  return <div className="home" ref={homeRef} data-home-ready={entryReady} aria-busy={!entryReady}>
    <div className="home-in">
      <div className="home-intro">
        <ul className="home-metrics" aria-label="제안서에 활용할 수 있는 자료">
          {HOME_METRICS.map(({ icon, label, key }) => <li className="home-metric" key={icon}>
            <MetricLaurel side="left" />
            <div className="home-metric-body">
              <MetricIcon name={icon} />
              <span className="home-metric-label">{label}</span>
              <span className="home-metric-count">{counts[key].toLocaleString("ko-KR")}</span>
            </div>
            <MetricLaurel side="right" />
          </li>)}
        </ul>
        <header className="home-hero">
          <h1>고객 요건 이해부터 <em>제안서까지</em>, 한 흐름에서</h1>
          <p>
            <span className="home-hero-summary">WinMate AI와 함께 세운 제안 전략에 맞춰 제안서 레이아웃을 자동으로 구성합니다.</span>
            <span className="home-hero-tagline">기획은 더 깊게, 제안서 작성은 더 빠르게.</span>
          </p>
        </header>
      </div>
      <div className="home-actions">
        <button className="start" aria-haspopup="dialog" onClick={onNew}>
          <span className="start-ic"><Icon name="plus" size={26} stroke={2.4} /></span>
          <span className="start-t">
            <b>새 제안서 시작</b>
            <span className="start-d">WinMate로 <b>고객 요건 분석</b>부터 <b>전략 수립</b>, <b>제안서 설계</b>까지 한 번에 진행합니다.</span>
          </span>
        </button>
      </div>
      <HomeFeatures go={go} />
      <footer className="home-footer"><span>WinMate. B2B 제안 에이전트.</span></footer>
    </div>
  </div>;
}
