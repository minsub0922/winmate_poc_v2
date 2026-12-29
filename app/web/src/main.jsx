import { inspecting, inspectNamespace, reloadingAfterInspectExpiry } from "./api/inspect.js";
import {FeedbackPopup,NotificationHost} from './components/feedback-popup.jsx';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { loadBootstrap, getBootstrap } from './api/bootstrap.js';
import { configureSession, showLogin } from './api/session.js';
import { setUnauthorizedHandler } from './api/client.js';
import { startImageStates } from './services/image-state.js';
import { startTelemetry, recordFailure } from './services/telemetry.js';
import { browserStorage, configureUserStorage, useInspectStorage } from './repositories/browser.js';
import { hydrateAccountData } from './repositories/account-sync.js';
import { initializeRequirementDrafts } from "./repositories/requirement-drafts.js";
import { loadSampleReviews } from './repositories/sample-reviews.js';
import './styles/tokens.css';
import './styles/styles.css';
import './styles/cards.css';
import './styles/review.css';
import './styles/part.css';
import './styles/detail.css';
import './styles/peek.css';
import './styles/tags.css';
import './styles/sim.css';
import './styles/prod.css';
import './styles/sbview.css';
import './styles/my.css';
import './styles/layout-context.css';
import './styles/published.css';
import './styles/sharing.css';
import './styles/home-entry.css';
// 늦게 불러오는 화면 여럿이 바탕으로 쓰는 스타일 — 여기서 먼저 놓아야 그 위에 덮어쓰는 파일(birdseye-studio · birdseye-live · proposal-chat …)이
// 어느 화면을 먼저 열었는지와 상관없이 늘 뒤에 온다(같은 우선순위면 나중에 놓인 규칙이 이긴다)
import './styles/spatial.css';
import './styles/birdseye.css';
import './styles/layout-compose.css';
import './styles/part-add.css';
import './styles/match-space.css';

startImageStates();

class AppBoundary extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error) {
    recordFailure(error,{source:'react',feature:'render'});
    // 「/」는 마지막에 보던 화면을 다시 연다. 방금 죽은 화면을 남겨 두면 새로고침해도 홈에 갈 수 없다.
    try { const { route, ...ui } = JSON.parse(browserStorage.getItem('winmate.v2.ui') || '{}'); browserStorage.setItem('winmate.v2.ui', JSON.stringify(ui)); } catch { /* 저장소를 못 쓰면 그대로 둔다 */ }
  }
  render() {
    if (this.state.error) return <><NotificationHost/><FeedbackPopup title="화면을 표시하지 못했어요" message="저장된 기록은 유지됩니다. 새로고침 후 다시 시도해 주세요." actionLabel="다시 시도" onAction={()=>window.location.reload()}/></>;
    return this.props.children;
  }
}
setUnauthorizedHandler(()=>{
  let user;try{user=getBootstrap().user;}catch{}
  if(user?.tracking_enabled && user?.username)window.location.assign('/login.html?next='+encodeURIComponent(location.pathname));
  else showLogin();
});
async function renderAccountApp() {
  // 관리자 열람 탭: the inspected account stays out of this browser's own storage, and the tab records no usage of its own.
  if (inspecting()) useInspectStorage(inspectNamespace());
  const { user } = getBootstrap();
  configureUserStorage(user);
  const accountReady = hydrateAccountData(user, { timeout: inspecting() ? 2e4 : 5e3 });
  const telemetry = !inspecting() && startTelemetry(user, { accountReady }).catch((error) => recordFailure(error, { source: "bootstrap", feature: "activity-history" }));
  void import("./services/catalog.js").catch(() => {
  });
  if (location.pathname === "/my" || location.pathname === "/my/") {
    void import("./repositories/templates.js").then(({ prepareMyTemplates }) => prepareMyTemplates()).catch(() => {
    });
  }
  await Promise.all([accountReady, loadSampleReviews(user), telemetry, !inspecting() && initializeRequirementDrafts(user)]);
  const { default: App } = await import('./App.jsx');
  const root = createRoot(document.getElementById('root'));
  let libraryRevision = getBootstrap().layout_library?.rev || 0;
  const render = () => root.render(<AppBoundary><App libraryRevision={libraryRevision} /></AppBoundary>);
  render();
  if (!inspecting()) void import("./services/simulation-background.js").catch((error) => recordFailure(error, { source: "bootstrap", feature: "simulation-resume" }));
  void import("./services/layout-library-sync.js").then(({ startLayoutLibrarySync }) => {
    startLayoutLibrarySync((rev) => {
      libraryRevision = rev;
      render();
    });
  }).catch((error) => recordFailure(error, { source: "bootstrap", feature: "layout-sync" }));
  // Documents that so far existed only in this browser move to the account after the first screen is ready.
  if (!inspecting()) setTimeout(() => {
    import('./repositories/reviews.js').then(m => m.migrateReviewDocs()).catch(error => recordFailure(error, { source: 'account-sync', feature: 'review-docs' }));
    import('./services/attachment-sources.js').then(m => m.migrateAttachmentSources()).catch(error => recordFailure(error, { source: 'account-sync', feature: 'attachment-sources' }));
  }, 4000);
}
try {
  await loadBootstrap();
  configureSession(getBootstrap().user);
  const templateId = new URLSearchParams(location.search).get("admin-spatial-template");
  if (templateId) {
    const namespace = "winmate.template-studio." + Math.random().toString(36).slice(2) + ":";
    useInspectStorage(namespace, { includeAccountHistory: false });
    window.__winmateInspect = namespace;
    const { TemplateStudio } = await import("./pages/TemplateStudio.jsx");
    createRoot(document.getElementById("root")).render(<AppBoundary><TemplateStudio id={templateId} /></AppBoundary>);
  } else await renderAccountApp();
} catch (error) {
  if (!reloadingAfterInspectExpiry()) {
    recordFailure(error, { source: "bootstrap", feature: "startup" });
    createRoot(document.getElementById("root")).render(<>
      <NotificationHost />
      <FeedbackPopup title="앱을 준비하지 못했어요" message={error.message} actionLabel="다시 시도" onAction={() => window.location.reload()} />
    </>);
  }
}
