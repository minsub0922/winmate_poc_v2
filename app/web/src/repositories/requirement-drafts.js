import { withDeadline } from "../api/deadline.js";
import { openDatabase } from "./browser.js";
const STORE = "drafts";
const HOUR = 60 * 60 * 1e3;
const PREVIOUS_TTL = 7 * 24 * HOUR;
export const REQUIREMENT_DRAFT_TTL = 3 * 24 * HOUR;
// The requirements editor keeps unsaved input per proposal for the lifetime of this tab.
// History creation reads the same draft before deciding whether a proposal is empty.
const drafts = new Map();
let database, owner;
const storedExpiry = (entry) => (entry.updatedAt ?? entry.expiresAt - PREVIOUS_TTL) + REQUIREMENT_DRAFT_TTL;
function restore(ownerId, signal) {
  return new Promise((resolve, reject) => {
    const request = openDatabase("winmate-requirement-drafts");
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: ["owner", "id"] });
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Requirement draft database is blocked"));
    request.onsuccess = () => {
      const db = request.result;
      if (signal.aborted) {
        db.close();
        return;
      }
      const entries = [];
      const tx = db.transaction(STORE, "readwrite");
      const cursor = tx.objectStore(STORE).openCursor();
      cursor.onsuccess = () => {
        const row = cursor.result;
        if (!row) return;
        const entry = row.value;
        const expiresAt = storedExpiry(entry);
        if (expiresAt <= Date.now()) row.delete();
        else if (entry.owner === ownerId) entries.push({ ...entry, expiresAt });
        row.continue();
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
      tx.oncomplete = () => {
        if (signal.aborted) db.close();
        else resolve({ db, entries });
      };
    };
  });
}
function editStore(edit) {
  try {
    if (database) edit(database.transaction(STORE, "readwrite").objectStore(STORE));
  } catch {
  }
}
function removeExpiredDrafts() {
  const now = Date.now();
  for (const [id, entry] of drafts) if (entry.expiresAt <= now && !entry.draft.attachmentTask) drafts.delete(id);
  editStore((store) => {
    const cursor = store.openCursor();
    cursor.onsuccess = () => {
      const row = cursor.result;
      if (!row) return;
      if (storedExpiry(row.value) <= now) row.delete();
      row.continue();
    };
  });
}
export async function initializeRequirementDrafts(user) {
  const ownerId = user?.username || "";
  try {
    const { db, entries } = await withDeadline((signal) => restore(ownerId, signal), 2e3);
    database = db;
    owner = ownerId;
    for (const entry of entries) drafts.set(entry.id, entry);
    window.setInterval(removeExpiredDrafts, HOUR);
  } catch {
  }
}
export function readRequirementDraft(id) {
  const entry = drafts.get(id);
  if (!entry) return;
  if (entry.expiresAt > Date.now() || entry.draft.attachmentTask) return entry.draft;
  drafts.delete(id);
}
export function keepRequirementDraft(id, draft) {
  const updatedAt = Date.now();
  const expiresAt = updatedAt + REQUIREMENT_DRAFT_TTL;
  drafts.set(id, { expiresAt, draft });
  if (draft.edited) {
    const { attachmentTask, ...snapshot } = draft;
    editStore((store) => store.put({ owner, id, updatedAt, expiresAt, draft: snapshot }));
  }
}
export function discardRequirementDraft(id) {
  drafts.delete(id);
  editStore((store) => store.delete([owner, id]));
}
