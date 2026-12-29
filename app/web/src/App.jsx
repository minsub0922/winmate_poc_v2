import { LoginPrompt } from './components/LoginPrompt.jsx';
import {FeedbackPopup} from './components/feedback-popup.jsx';
import { requireLogin, sessionSnapshot, useSession, showLogin } from './api/session.js';
import React, { useEffect, useRef, useState, lazy, Suspense } from "react";
import { useStore, createProposal, update, getProposal, getProposals, allProposals, onProposalChange, loadUi, saveUi, loadImages } from "./repositories/proposals.js";
import { accountSyncReady, accountSyncSettled } from './repositories/account-sync.js';
import { withDeadline } from "./api/deadline.js";
import { loadLayoutHtml } from './services/catalog.js';
import { Sidebar } from './components/shell.jsx';
import Home from './pages/HomePage.jsx';
import { Toasts, Icon } from './components/common.jsx';
import { NewProposalStart } from './components/new-proposal-start.jsx';
import { newChat, nextGreeting } from './domain/proposals/chat.js';
import { contextPending, briefRunning } from "./domain/slides/context-policy.js";
import { chatLogic, loadChatLogic } from "./services/proposal-chat/logic.js";
import { prepareMyTemplates } from "./repositories/templates.js";
import { historyId, isProposalRoute, pathRoute, proposalRoute, routePath, sharedIdentity } from "./services/shared-path.js";
import { connectShared, prepareHistorySharing } from './services/sharing.js';
import { needsMyTemplates, registerSharedAssets } from "./services/shared-assets.js";
import { recordFailure, recordScreen } from "./services/telemetry.js";
import { inspecting } from "./api/inspect.js";
import { InspectBar } from './components/inspect-bar.jsx';
function deferredPage(load, name) {
  let loading;
  const preload = () => loading ||= load().then((module) => ({ default: module[name] }));
  return { Component: lazy(preload), preload };
}
const libraryPage = deferredPage(() => import("./pages/LibraryHub.jsx"), "LibraryHub");
const historyPage = deferredPage(() => import("./pages/HistoryPage.jsx"), "HistoryPage");
const pages = { proposal: deferredPage(() => import("./pages/ProposalPage.jsx"), "ProposalScreen"), chat: deferredPage(() => import("./pages/ProposalChatPage.jsx"), "ProposalChat"), shared: deferredPage(() => import("./pages/SharedPage.jsx"), "SharedPage"), library: libraryPage, scenarios: libraryPage, my: deferredPage(() => import("./pages/MyTemplatesPage.jsx"), "MyTemplatesPage"), favorites: deferredPage(() => import("./pages/FavoritesPage.jsx"), "FavoritesPage"), toc: deferredPage(() => import("./pages/TocTemplatesPage.jsx"), "TocTemplatesPage"), review: deferredPage(() => import("./pages/ReviewPage.jsx"), "ReviewScreen"), reviews: deferredPage(() => import("./pages/ReviewPage.jsx"), "ReviewHistory"), sim: deferredPage(() => import("./pages/SimulationPage.jsx"), "SimPage"), spatial: deferredPage(() => import("./pages/SpatialPage.jsx"), "SpatialPage"), building: deferredPage(() => import("./pages/BuildingPage.jsx"), "BuildingPage") };
const routesWithoutSlides = /* @__PURE__ */ new Set(["home", "my", "spatial", "building"]);
const routesWithAccountTemplates = /* @__PURE__ */ new Set(["my", "favorites"]);
let imagesLoading, slidesLoading;
const prepareImages = () => imagesLoading ||= withDeadline(loadImages, 2500).catch(() => {
});
function prepareSlides() {
  return slidesLoading ||= Promise.all([withDeadline(loadLayoutHtml, 1e4), prepareImages(), import("./services/layout-presets.js")]).catch((error) => {
    slidesLoading = null;
    throw error;
  });
}
const hasPendingSlides = (p) => (!p._share || p._share.isOwner) && p.parts?.some((part) => part.layouts?.some((x) => contextPending(x) || briefRunning(x)));
function addressRoute() {
  const route = pathRoute();
  if ((!route || route.name === "home" || route.name === "toc") && new URLSearchParams(window.location.search).has("toc")) return { name: "toc", link: true };
  return route || { name: "home" };
}
function resolveProposalRoute(route, p = isProposalRoute(route) && getProposal(route.id)) {
  if (!isProposalRoute(route) || !p) return route;
  if (inspecting()) {
    return route.name === "chat" && !Array.isArray(p.chat?.msgs) ? { ...route, name: "proposal" } : route;
  }
  const { name } = proposalRoute(p);
  return name === route.name ? route : { ...route, name };
}

export default function App() {
  const { guest } = useSession();
  // 새 제안서 시작 → 먼저 방식(대화 | 스토리보드)을 고른다(components/new-proposal-start.jsx). 고르면 그때 제안서를 만든다.
  const [slidesReady, setSlidesReady] = useState(false);
  const [templatesReady, setTemplatesReady] = useState(false);
  const [templateError, setTemplateError] = useState(null);
  const [, setPresetRevision] = useState(0);
  const [err, setErr] = useState(null);
  const [sb, setSb] = useState(false);
  const [choosingMode, setChoosingMode] = useState(false);
  const creating = useRef(false);
  const [locationRoute, setRoute] = useState(addressRoute);
  const p = useStore(() => isProposalRoute(locationRoute) ? getProposal(locationRoute.id) || null : null);
  const route = React.useMemo(() => resolveProposalRoute(locationRoute, p), [locationRoute, p]);
  const page = isProposalRoute(route) && !p ? historyPage : pages[route.name];
  const Page = page?.Component;
  const needsSlides = !routesWithoutSlides.has(route.name);
  const personalTemplatesPage = routesWithAccountTemplates.has(route.name);
  const needsTemplates = personalTemplatesPage || needsMyTemplates(p);
  const ready = (!needsSlides || slidesReady) && (!needsTemplates || templatesReady);
  const slideError = (e) => setErr(String(e?.message || e));
  useEffect(() => {
    for (const proposal of sessionSnapshot().guest ? [] : getProposals()) registerSharedAssets(proposal);
    prepareImages().then(() => {
      for (const proposal of sessionSnapshot().guest ? [] : getProposals()) {
        const identity = sharedIdentity(proposal);
        if (identity && !inspecting()) connectShared(identity.id, { id: proposal.id });
      }
      if (!sessionSnapshot().guest && !inspecting()) void prepareHistorySharing(getProposals());
    }).catch((error) => recordFailure(error, { source: "bootstrap", feature: "history-sharing" }));
  }, []);
  useEffect(() => {
    if (!needsTemplates || templatesReady) return;
    prepareMyTemplates().then((error) => setTemplateError(error?.message || null)).catch((error) => setTemplateError(String(error?.message || error))).finally(() => setTemplatesReady(true));
  }, [needsTemplates, templatesReady]);
  useEffect(() => {
    if (needsSlides && !slidesReady) prepareSlides().then(() => setSlidesReady(true)).catch(slideError);
  }, [needsSlides, slidesReady]);
  useEffect(() => {
    void page?.preload().catch(() => {
    });
  }, [page]);
  useEffect(() => {
    if (guest || inspecting() || slidesReady) return;
    const resume = (p2) => {
      if (hasPendingSlides(p2)) void prepareSlides().then(() => setSlidesReady(true)).catch((error) => recordFailure(error, { source: "bootstrap", feature: "pending-layouts" }));
    };
    const pending = allProposals().find(hasPendingSlides);
    if (pending) resume(pending);
    return onProposalChange(resume);
  }, [guest, slidesReady]);
  useEffect(() => {
    if (!slidesReady) return;
    let stopped = false;
    const cleanup = [];
    const start = (load, startSync, feature) => load.then((module) => {
      if (!stopped) cleanup.push(startSync(module));
    }).catch((error) => recordFailure(error, { source: "bootstrap", feature }));
    void start(import("./services/layout-presets.js"), (m) => m.startLayoutPresetsSync(setPresetRevision), "layout-presets");
    if (!guest && !inspecting()) {
      void start(import("./services/layout-context.js"), (m) => m.startLayoutContextSync(), "layout-context");
      void start(import("./services/layout-brief.js"), (m) => m.startLayoutBriefSync(), "layout-brief");
    }
    return () => {
      stopped = true;
      for (const dispose of cleanup) dispose?.();
    };
  }, [slidesReady, guest]);
  const go = (r, { replace = false } = {}) => {
    r = resolveProposalRoute(r);
    const method = replace ? 'replaceState' : 'pushState';
    window.history[method]({ winmateRoute: r }, '', routePath(r));
    setRoute(r);
 setSb(false);
    setChoosingMode(false);
 saveUi({ ...loadUi(), route: r });
    const main = document.querySelector('.main');
    if (main) main.scrollTop = 0;
};
  useEffect(() => {
    if (!route.link) saveUi({ ...loadUi(), route });
    const pop = () => {
      const next = addressRoute();
      setRoute(next);
      setSb(false);
      setChoosingMode(false);
      saveUi({ ...loadUi(), route: next });
    };
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);
  useEffect(()=>recordScreen(route),[route.name,route.id,route.token]);
  const onNew = () => {
    if (creating.current || !requireLogin()) return;
    setChoosingMode(true);
    void loadChatLogic({ force: true });
    void pages.chat.preload().catch(() => {
    });
    if (!slidesReady) void prepareSlides().then(() => setSlidesReady(true)).catch(() => {
    });
};
  const startProposal = async (mode) => {
    if (creating.current || !requireLogin()) return;
    creating.current = true;
    setChoosingMode(false);
    try {
      if (!accountSyncSettled()) await accountSyncReady("proposals");
      const logic = mode === "chat" ? chatLogic() : null;
      const id = createProposal();
      if (!id) return;
      if (logic) {
        const greeting = nextGreeting(loadUi().chatGreet, logic.greetings.length);
        update(id, (draft) => {
          draft.mode = "chat";
          draft.chat = newChat(greeting, Date.now(), logic.greetings);
        }, { touch: false });
        saveUi({ ...loadUi(), chatGreet: greeting });
      }
      const previous = historyId();
      go({ name: "proposal", id }, { replace: !!previous && !getProposal(previous) });
    } finally {
      creating.current = false;
    }
};
  useEffect(() => {
    window.history.replaceState({ ...window.history.state, winmateRoute: route }, "", routePath(route) + window.location.search + window.location.hash);
    if (route !== locationRoute) {
      setRoute(route);
      if (!route.link) saveUi({ ...loadUi(), route });
    }
  }, [route, locationRoute]);
  return <div className="app" data-app-ready={ready} onClickCapture={(e) => {
    if (e.target.closest("[data-login-required]") && !requireLogin()) {
      e.preventDefault();
      e.stopPropagation();
    }
  }}>
    <Sidebar route={route} proposalMode={p && route.name === "proposal" ? "storyboard" : void 0} go={go} onNew={onNew} open={sb} setOpen={setSb} />
    {sb && <div className="sb-scrim" onClick={() => setSb(false)} />}
    <main className="main">
      <div className="mob-top">
        <button className="btn btn-ghost btn-icon" onClick={() => setSb(true)} aria-label="메뉴 열기"><Icon name="menu" size={18} /></button>
        <span className="sb-word" style={{ fontSize: 17 }}>WinMate</span>
        {guest && <button className="btn btn-sm mobile-profile" onClick={showLogin} aria-label="유저 프로필">로그인</button>}
      </div>
      {personalTemplatesPage && templateError && <FeedbackPopup message={"계정에 저장한 레이아웃을 불러오지 못했어요. " + templateError} />}
      <Suspense fallback={null}>
        {err ? <FeedbackPopup title="레이아웃을 불러오지 못했어요" message={err} actionLabel="다시 불러오기" onAction={() => window.location.reload()} /> : !ready ? null : Page ? <Page key={isProposalRoute(route) || route.name === "review" ? route.id : route.token} route={route} id={route.id} token={route.token} saved={route.saved} p={p} go={go} /> : <Home go={go} onNew={onNew} />}
      </Suspense>
    </main>
    {!guest && choosingMode && <NewProposalStart onPick={startProposal} onClose={() => setChoosingMode(false)} />}
    <LoginPrompt home={route.name === "home"} />
    <InspectBar />
    <Toasts />
  </div>;
}
