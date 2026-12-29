import { isChatProposal } from "../domain/proposals/chat.js";
const TOKEN = /^[A-Za-z0-9_-]{32,64}$/;
const PATH = /^\/s\/([A-Za-z0-9_-]{32,64})\/?$/;
const HISTORY = /^\/(chat|storyboard)\/([^/]+)\/?$/;

export const historyPath = id => '/storyboard/' + encodeURIComponent(id);
export const isProposalRoute = (route) => route?.name === "proposal" || route?.name === "chat";
export const proposalRoute = (p) => ({ name: isChatProposal(p) && (!p._share || p._share.isOwner && p._share.canEdit !== false) ? "chat" : "proposal", id: p.id });
export function historyId(pathname = window.location.pathname) {
    const match = HISTORY.exec(pathname);
  try {
    return match ? decodeURIComponent(match[2]) : null;
  } catch {
    return null;
  }
}
const TAB_PATHS = { home: "/", library: "/library", my: "/my", favorites: "/favorites", toc: "/toc", reviews: "/reviews", review: "/reviews", sim: "/simulation", spatial: "/spatial", building: "/building" };
const RECORD_TABS = /* @__PURE__ */ new Set(["review", "sim", "spatial", "building"]);
export function routePath(route) {
  if (route.name === "proposal" && route.id) return historyPath(route.id);
  if (route.name === "chat" && route.id) return "/chat/" + encodeURIComponent(route.id);
  if (route.name === "shared" && route.token) return "/s/" + route.token;
  if (route.name === "scenarios" || route.name === "library" && route.scope === "sc") return "/library/scenarios";
  if (route.name === "library" && route.scope === "sh") return "/library/sheets";
  const path = TAB_PATHS[route.name] || "/";
  return path + (RECORD_TABS.has(route.name) && route.id ? "/" + encodeURIComponent(route.id) : "");
}
export function pathRoute(pathname = window.location.pathname) {
  const id = historyId(pathname);
  if (id) return { name: pathname.startsWith("/chat/") ? "chat" : "proposal", id };
  const token = PATH.exec(pathname)?.[1];
  if (token) return { name: "shared", token };
  const path = pathname.replace(/\/$/, "") || "/";
  if (path === "/library/scenarios") return { name: "library", scope: "sc" };
  if (path === "/library/sheets") return { name: "library", scope: "sh" };
  const record = /^\/(reviews|simulation|spatial|building)\/([^/]+)$/.exec(path);
  if (record) {
    try {
      return { name: { reviews: "review", simulation: "sim", spatial: "spatial", building: "building" }[record[1]], id: decodeURIComponent(record[2]) };
    } catch {
      return null;
    }
  }
  const tab = Object.entries(TAB_PATHS).find(([name, value]) => name !== "review" && value === path);
  return tab ? { name: tab[0] } : null;
}

export function spatialId(pathname = window.location.pathname) {
  const match = /^\/spatial(?:\/([^/]+))?\/?$/.exec(pathname);
  try { return match ? { name: 'spatial', ...(match[1] ? { id: decodeURIComponent(match[1]) } : {}) } : null; } catch { return null; }
}

/** A history keeps its local ID; its shared original has a stable ID and endpoint. */
export function sharedIdentity(value) {
  const meta = typeof value === 'string' ? { token: value } : value?._share || value;
  if (!meta) return null;
  const token = [meta.token, PATH.exec(meta.endPath || '')?.[1], meta.endPath && meta.id].find(x => typeof x === 'string' && TOKEN.test(x));
  return token ? { id: token, token, endPath: '/s/' + token } : null;
}

export const sharedToken = () => PATH.exec(window.location.pathname)?.[1] || null;
export const storyboardUrl = value => {
  const share = sharedIdentity(value);
  return share ? new URL(share.endPath, window.location.origin).href : '';
};
