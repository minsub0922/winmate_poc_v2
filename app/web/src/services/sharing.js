import { fetchResource } from '../api/client.js';
import { getProposal, onProposalChange, resolveImg, sharedProposal } from '../repositories/proposals.js';
import { documentChanges, applyDocumentChanges, recoverPhotoEdits, restoreUnchangedPhotos, withoutNewPhotoSelections, isPhotoPath } from "./share-patch.js";
import { packSharedAssets, registerSharedAssets } from './shared-assets.js';
import { getBootstrap } from '../api/bootstrap.js';
import { sharedIdentity, sharedToken } from './shared-path.js';
import { createShareHttp } from './share-http.js';
import { browserStorage } from '../repositories/browser.js';
import { historyRemoved } from '../repositories/history-preferences.js';
import { accountSyncActive, accountSyncReady, accountSyncSettled } from "../repositories/account-sync.js";
import { acknowledgePhotoDrafts, restorePhotoDrafts } from "../repositories/photo-drafts.js";
import { isRemovedLayout, isPriorDefaultProposal } from '../domain/templates/migrate_removed_layouts.js';
import { needsCoverRefresh } from '../domain/templates/refresh_proposal_cover.js';
import { recoverComposeProgress, replaceComposeParts, jobForPart } from "../domain/proposals/compose-progress.js";

const sessions = new Map();
const preparing = new Map();
const OUTBOX = 'winmate.v2.shared-drafts';
let outbox;
try { outbox = JSON.parse(browserStorage.getItem(OUTBOX) || '{}'); if (!outbox || typeof outbox !== 'object' || Array.isArray(outbox)) outbox = {}; } catch { outbox = {}; }
const saveOutbox = () => { try { browserStorage.setItem(OUTBOX, JSON.stringify(outbox)); } catch { /* Local proposal still retains edits. */ } };
function projectAccountOnly(document, proposal, published) {
  const recovery = proposal?._share?.composeRecovery;
  return recovery ? replaceComposeParts(document, published || recovery.public, recovery.partIds, { project: true }) : document;
}

export function portableDocument(proposal, published, { chat = false } = {}) {
  const document = projectAccountOnly(proposal, proposal, published);
  const copy = JSON.parse(JSON.stringify(document, (key, value) => {
    if (["_share", "sample", "adaptation", "removedLayoutArchive", "coverArchive"].includes(key) || chat && key === "blob") return void 0;
    if (typeof value === "string" && value.startsWith("u:")) return resolveImg(value) || value;
    return value;
  }));
  delete copy.id;
 delete copy.endPath;
 delete copy._share;
 delete copy.sample;
 delete copy.exportedAt;
  if (copy.mode === "chat") {
    if (!chat) {
      delete copy.mode;
      delete copy.chat;
    } else {
      delete copy.chat.session;
      delete copy.chat.pending;
    }
  }
  return copy;
}

const api = createShareHttp(fetchResource);
export async function publishChat(proposal) {
  const current = getProposal(proposal.id) || proposal;
  const document = await packSharedAssets(portableDocument(current, void 0, { chat: true }));
  return api("/api/storyboards/chat", { source: current.id, document });
}
function rebaseComposeEdits(base, local, shared, options) {
  const recovered = recoverComposeProgress(shared, local);
  if (recovered === shared) return null;
  const parts = new Set(recovered.parts.filter((part, index) => jobForPart(recovered, part.id) !== jobForPart(shared, part.id) || recovered.layoutPlan.parts[part.id] !== shared.layoutPlan.parts?.[part.id] || part !== shared.parts[index]).map((part) => "@" + part.id));
  const jobs = new Set([...parts].map((id) => jobForPart(recovered, id.slice(1))));
  const changes = documentChanges(base, local).filter(({ path: [root, field, id] }) => {
    if (root === "parts") return !(parts.has(field) && id === "layouts");
    if (root === "agent") return !(field === "jobs" && jobs.has(id));
    if (root !== "layoutPlan") return true;
    if (["parts", "notes", "partJobs"].includes(field)) return id != null && !parts.has("@" + id);
    if (field === "jobs") return id != null && !jobs.has(id);
    return field != null && !["jobId", "requestedPartIds", "phase", "status", "error", "failureScope", "validation"].includes(field);
  });
  return applyDocumentChanges(recovered, changes, options);
}
function rebaseEdits(base, local, snapshot, options) {
  const ordinary = withoutNewPhotoSelections(local, base);
  const shared = snapshot.document;
  const recovered = snapshot.isOwner && rebaseComposeEdits(base, ordinary, shared, options) || applyDocumentChanges(shared, documentChanges(base, ordinary), options);
  return recoverPhotoEdits(recovered, local);
}

class SharedSession {
  constructor(token, id) {
    this.token = token;
    this.id = id;
    this.listeners = /* @__PURE__ */ new Set();
    this.state = { status: "loading", snapshot: null, error: "", conflict: false };
    this.base = null;
    this.desired = null;
    this.sending = false;
    this.polling = false;
    const saved = outbox[token];
    if (saved) {
      this.base = saved.base;
      this.desired = saved.document;
      this.id = saved.id || id;
      this.openingRevision = saved.openingRevision;
    } else {
      const local = id && getProposal(id);
      if (sharedIdentity(local)?.id === token) {
        this.base = this.desired = portableDocument(local);
        this.openingRevision = local._share.revision;
      }
    }
  }
  subscribe(fn) {
    this.listeners.add(fn);
    fn(this.state);
    return () => this.listeners.delete(fn);
  }
  publish(patch) {
    this.state = { ...this.state, ...patch };
    for (const fn of this.listeners) fn(this.state);
  }
  dirty() {
    return this.base && this.desired && this.base !== this.desired && documentChanges(this.base, this.desired).length > 0;
  }
  remember() {
    if (this.dirty()) outbox[this.token] = { base: this.base, document: this.desired, id: this.id, openingRevision: this.openingRevision };
    else delete outbox[this.token];
    saveOutbox();
  }
  install(snapshot) {
    const document = this.desired || snapshot.document;
    registerSharedAssets(document);
    const current = this.id && getProposal(this.id);
    if (current && current._share?.id === snapshot.token && current._share?.endPath === "/s/" + snapshot.token && current._share?.token === snapshot.token && (JSON.stringify(portableDocument(current)) === JSON.stringify(document) || !this.dirty() && (current.coverRevision && needsCoverRefresh(document) || current.authoringRevision && (isPriorDefaultProposal(document) || document.parts?.some((p) => p.layouts?.some((x) => isRemovedLayout(x.f)))))) && current._share?.revision === snapshot.revision && current._share?.canEdit === snapshot.canEdit && current._share?.permission === snapshot.permission && current._share?.isOwner === snapshot.isOwner) {
      this.publish({ snapshot, proposalId: this.id });
      return;
    }
    const proposal = sharedProposal(snapshot, this.id, document);
    this.id = proposal.id;
    this.publish({ snapshot, proposalId: this.id });
  }
  accept(snapshot) {
    if (!accountSyncSettled()) {
      if (!this.deferred || snapshot.revision >= this.deferred.revision) this.deferred = snapshot;
      if (!this.deferring) this.deferring = accountSyncReady().then(() => {
        const next = this.deferred;
        this.deferred = null;
        this.deferring = null;
        if (next) this.accept(next);
      });
      return;
    }
    if (snapshot.revision < (this.state.snapshot?.revision || 0)) return;
    if (!snapshot.isOwner) {
      this.base = this.desired = snapshot.document;
      this.install(snapshot);
      this.publish({ status: "synced", error: "", conflict: false, httpStatus: null });
      return;
    }
    const id = this.id || snapshot.sourceId || "shared-" + this.token;
    const local = snapshot.isOwner && getProposal(id);
    if (local?._share?.composeRecovery && !this.sending && this.base) {
      this.base = projectAccountOnly(this.base, local, snapshot.document);
      this.desired = projectAccountOnly(this.desired, local, snapshot.document);
    }
    if (snapshot.canEdit && !this.sending && this.dirty()) {
      try {
        this.desired = rebaseEdits(this.base, this.desired, snapshot, snapshot.revision === this.openingRevision ? { force: isPhotoPath } : void 0);
        this.base = snapshot.document;
        if (this.state.conflict) this.publish({ conflict: false });
      } catch {
        this.desired = restoreUnchangedPhotos(this.desired, this.base, snapshot.document);
      }
    }
    if (this.openingRevision !== void 0) {
      this.openingRevision = void 0;
      this.remember();
    }
    if (!this.dirty() && !this.sending) {
      this.base = snapshot.document;
      this.desired = snapshot.document;
    }
    if (!this.sending && snapshot.canEdit) {
      let restored = recoverPhotoEdits(this.desired, snapshot.document);
      if (local) {
        const account = portableDocument(restorePhotoDrafts(local), snapshot.document);
        restored = recoverPhotoEdits(recoverComposeProgress(restored, account), account);
      }
      this.desired = restored;
      this.remember();
    }
    this.install(snapshot);
    if (!this.dirty()) this.publish({ status: "synced", error: "", conflict: false, httpStatus: null });
    else if (!snapshot.canEdit) this.publish({ status: "blocked", error: "읽기전용으로 변경되었어요. 저장되지 않은 내 변경은 기기에 보관돼요." });
    else if (!this.state.conflict && !this.sending) this.schedule();
  }
  schedule() {
    clearTimeout(this.timer);
    this.publish({ status: "saving", error: "" });
    this.timer = setTimeout(() => this.flush(), 350);
  }
  changed(proposal) {
    if (!accountSyncSettled()) return;
    this.desired = portableDocument(proposal, this.state.snapshot?.document);
    this.remember();
    if (!this.state.snapshot) {
      if (this.state.status !== "offline") this.publish({ status: "loading" });
      return;
    }
    if (!this.dirty()) {
      clearTimeout(this.timer);
      this.publish({ status: "synced", error: "", conflict: false });
    } else if (!this.state.conflict) this.schedule();
  }
  async flush() {
    clearTimeout(this.timer);
    if (this.sending || this.state.conflict) return;
    const local = this.id && getProposal(this.id);
    if (local?._share?.composeRecovery) {
      const published = this.state.snapshot?.document;
      if (!published) return;
      this.base = projectAccountOnly(this.base, local, published);
      this.desired = projectAccountOnly(this.desired, local, published);
    }
    if (!this.dirty()) {
      this.publish({ status: "synced", error: "" });
      this.remember();
      return;
    }
    this.sending = true;
    let sent;
    try {
      const desired = this.desired;
      sent = await packSharedAssets(desired);
      this.desired = applyDocumentChanges(sent, documentChanges(desired, this.desired));
      const snapshot = await api("/api/storyboards/" + this.token, { operations: documentChanges(this.base, sent) }, "PATCH");
      const later = documentChanges(sent, this.desired);
      let rebased;
      try {
        rebased = later.length ? rebaseEdits(sent, this.desired, snapshot) : snapshot.document;
      } catch (error) {
        this.base = sent;
        this.install(snapshot);
        this.remember();
        this.publish({ status: "conflict", error: error.message, conflict: true });
        return;
      }
      this.base = snapshot.document;
      this.desired = rebased;
      this.composeConflictRevision = void 0;
      if (!(snapshot.isOwner && accountSyncActive())) acknowledgePhotoDrafts(snapshot.document, this.id);
      this.install(snapshot);
      this.remember();
      this.publish({ status: this.dirty() ? "saving" : "synced", error: "", conflict: false });
    } catch (error) {
      if (error.status === 409) {
        const latest = error.latest || await api("/api/storyboards/" + this.token).catch(() => null);
        if (latest?.canEdit && this.composeConflictRevision !== latest.revision) {
          try {
            const recovered = rebaseEdits(this.base, this.desired, latest);
            this.composeConflictRevision = latest.revision;
            this.base = latest.document;
            this.desired = recovered;
            this.install(latest);
            this.remember();
            this.publish({ status: this.dirty() ? "saving" : "synced", error: "", conflict: false });
            return;
          } catch {
          }
        }
        if (latest) {
          this.desired = recoverPhotoEdits(restoreUnchangedPhotos(this.desired, this.base, latest.document), latest.document);
          this.install(latest);
        }
        this.publish({ status: "conflict", error: error.message, conflict: true });
      } else if (error.status === 403) {
        const latest = await api("/api/storyboards/" + this.token).catch(() => null);
        if (latest) this.install(latest);
        this.publish({ status: "blocked", error: "읽기전용으로 변경되어 내 변경이 저장되지 않았어요. 내 변경은 기기에 보관돼요." });
      } else this.publish({ status: "offline", error: error.message, httpStatus: error.status });
      this.remember();
    } finally {
      this.sending = false;
      if (this.dirty() && this.state.status === "saving") this.schedule();
    }
  }
  refresh() {
    if (this.refreshing) return this.refreshing;
    if (this.sending) return Promise.resolve();
    this.polling = true;
    this.refreshing = this.performRefresh().finally(() => {
      this.polling = false;
      this.refreshing = null;
    });
    return this.refreshing;
  }
  async performRefresh() {
    try {
      const current = this.state.snapshot;
      const version = current ? `${current.revision}-${current.permission}-${current.isOwner ? 1 : 0}-${current.hasEdited ? 1 : 0}` : "";
      const snapshot = await api("/api/storyboards/" + this.token + (version ? "?version=" + version : ""));
      if (!this.sending) {
        if (snapshot) this.accept(snapshot);
        else if (!this.dirty()) this.publish({ status: "synced", error: "", httpStatus: null });
        else if (current?.canEdit && !this.state.conflict) this.schedule();
      }
    } catch (error) {
      this.publish({ status: "offline", error: error.message, httpStatus: error.status });
    }
  }
  start(snapshot) {
    if (snapshot) this.accept(snapshot);
    else this.refresh();
    if (!this.interval) this.interval = setInterval(() => {
      if (this.listeners.size || this.dirty()) void this.refresh();
      else if (!this.sending && historyRemoved(this.id, this.token)) {
        clearInterval(this.interval);
        this.interval = null;
        if (sessions.get(this.token) === this) sessions.delete(this.token);
      }
    }, 1500);
  }
  async resolve(keepMine) {
    const latest = await api("/api/storyboards/" + this.token);
    if (!keepMine) {
      this.base = latest.document;
      this.desired = latest.document;
    } else {
      const changes = documentChanges(this.base, this.desired);
      this.base = latest.document;
      this.desired = applyDocumentChanges(latest.document, changes, { force: true });
    }
    this.publish({ conflict: false, error: "" });
    this.install(latest);
    this.remember();
    if (this.dirty()) this.schedule();
    else this.publish({ status: "synced" });
  }
}

export function connectShared(token, { id, snapshot, recoveredDraft } = {}) {
  let session = sessions.get(token);
  if (!session) {
    session = new SharedSession(token, id); sessions.set(token, session);
    if (recoveredDraft) {
      session.base = snapshot.document; session.desired = recoveredDraft;
      session.publish({ status:'conflict', conflict:true, error:'기기에 보관된 내용과 서버 원본이 달라요. 두 내용을 보존했어요. 반영할 내용을 선택해 주세요.' });
      session.remember();
    }
    session.start(snapshot);
  } else if (session.state.snapshot && !getProposal(session.id) && sharedToken() === token) {
    // The owner can follow an existing link immediately after removing its history entry.
    session.install(session.state.snapshot);
  }
  return session;
}

export function ensureShared(proposal) {
  if (!preparing.has(proposal.id)) preparing.set(proposal.id, prepareShare(proposal).finally(() => preparing.delete(proposal.id)));
  return preparing.get(proposal.id);
}

function authenticatedOwner(proposal) {
  const user = getBootstrap().user;
  return !!user?.username && user.auth_enabled === true && !user.guest && proposal._share?.isOwner !== false;
}

async function prepareShare(proposal) {
  proposal = getProposal(proposal.id) || proposal;
  let stale;
  const identity = sharedIdentity(proposal);
  if (identity) {
    const session2 = connectShared(identity.id, { id: proposal.id });
    if (session2.state.snapshot && !["loading", "offline"].includes(session2.state.status)) return session2;
    await session2.refresh();
    if (session2.state.httpStatus !== 404 || !authenticatedOwner(proposal)) return session2;
    stale = session2;
  }
  const current = getProposal(proposal.id) || proposal;
  const before = portableDocument(current);
  const document = stale?.dirty() ? stale.desired : before;
  let snapshot, packed;
  if (authenticatedOwner(proposal)) {
    try {
      snapshot = await api("/api/history/" + encodeURIComponent(proposal.id) + "?own=true");
    } catch (error) {
      if (error.status !== 404) throw error;
    }
  }
  // Resolve an existing original before touching uploads or sending a large request.
  if (!snapshot || stale) packed = await packSharedAssets(document);
  if (!snapshot) snapshot = await api('/api/storyboards', { source:proposal.id, document:packed });
  const latest = getProposal(proposal.id);
  const pending = latest ? documentChanges(before, portableDocument(latest)) : [];
  const different = stale && documentChanges(snapshot.document, packed).some(change => !['createdAt','updatedAt'].includes(change.path[0]));
  const session = connectShared(snapshot.token, { id:proposal.id, snapshot, recoveredDraft:different ? packed : undefined });
  if (pending.length) {
    session.desired = applyDocumentChanges(session.desired || snapshot.document, pending, { force:true });
    session.install(snapshot); session.remember();
    if (!session.state.conflict) session.schedule();
  }
  if (stale && stale !== session) {
    clearInterval(stale.interval); clearTimeout(stale.timer); sessions.delete(stale.token);
    delete outbox[stale.token]; saveOutbox();
    if (window.location.pathname === '/s/' + stale.token) window.history.replaceState(window.history.state, '', '/s/' + snapshot.token);
  }
  return session;
}

/** Every owned history receives its stable server identity, without blocking the UI. */
export async function prepareHistorySharing(proposals) {
  const queue = proposals.filter(authenticatedOwner);
  const results = [];
  await Promise.all(Array.from({ length:Math.min(2,queue.length) }, async () => {
    while (queue.length) {
      const proposal = queue.shift();
      try { const session = await ensureShared(getProposal(proposal.id) || proposal); results.push({ id:proposal.id, status:session.state.status }); }
      catch { results.push({ id:proposal.id, status:'offline' }); }
    }
  }));
  return results;
}

export const prepareSampleSharing = prepareHistorySharing;

onProposalChange((proposal, previous, options) => {
  if (options?.remote) return;
  const identity = sharedIdentity(proposal);
  if (identity) connectShared(identity.id, { id: proposal.id }).changed(proposal);
});

window.addEventListener('online', () => { for (const session of sessions.values()) session.refresh(); });
window.addEventListener('beforeunload', event => {
  if ([...sessions.values()].some(session => session.dirty())) { event.preventDefault(); event.returnValue = ''; }
});
