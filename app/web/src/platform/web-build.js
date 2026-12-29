const ENTRY = /^\/assets\/app-[\w-]+\.js$/;
const LAST_RELOAD = "winmate.web-build.reload";
let checking;
export function newerWebEntry() {
  if (!import.meta.env.PROD) return Promise.resolve(null);
  const loaded = document.querySelector('script[type="module"][src^="/assets/app-"]')?.getAttribute("src");
  if (!ENTRY.test(loaded || "")) return Promise.resolve(null);
  if (!checking) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    checking = fetch("/assets/web-entry.json", { cache: "no-store", signal: controller.signal }).then((response) => response.ok ? response.json() : null).then((result) => {
      const entry = result?.entry;
      return ENTRY.test(entry || "") && entry !== loaded && sessionStorage.getItem(LAST_RELOAD) !== entry ? entry : null;
    }).catch(() => null).finally(() => {
      clearTimeout(timer);
      checking = null;
    });
  }
  return checking;
}
export function reloadWebEntry(entry) {
  if (sessionStorage.getItem(LAST_RELOAD) === entry) return;
  sessionStorage.setItem(LAST_RELOAD, entry);
  window.location.reload();
}
