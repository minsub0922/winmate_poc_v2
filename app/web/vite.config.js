import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { localProxyOrigin } from './dev-proxy.js';
import { envPort, inhouseMode } from './ports.js';
import zlib from 'node:zlib';
import { build as esbuild } from 'esbuild';
import { writeLayoutMeta } from './layout-modules.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const api = `http://127.0.0.1:${envPort('WINMATE_API_PORT')}`;
// 건물 조감도 모듈 — 라이브 아티팩트와 같은 esbuild 설정(IIFE · __wmBldMod · minify · es2020)으로 src/building을 묶은 원문.
// BuildingPage가 <script id="wm-bld-js">로 넣어 실행하고, 「HTML 추출」이 이 원문을 그대로 담는다.
function buildingModule() {
  const id = 'virtual:wm-building', resolved = '\0' + id;
  return {
    name: 'winmate-building',
    resolveId: (source) => (source === id ? resolved : null),
    async load(source) {
      if (source !== resolved) return null;
      const out = await esbuild({ absWorkingDir: here, entryPoints: ['src/building/index.js'], bundle: true, format: 'iife', globalName: '__wmBldMod', minify: true, charset: 'utf8', target: 'es2020', legalComments: 'none', write: false, metafile: true, logLevel: 'warning' });
      for (const input of Object.keys(out.metafile.inputs)) this.addWatchFile(path.resolve(here, input));
      const js = out.outputFiles[0].text.trim();
      if (js.toLowerCase().includes('</script')) throw new Error('building module contains </script');
      return 'export default ' + JSON.stringify(js) + ';';
    },
  };
}
export default defineConfig({
  plugins: [react(), buildingModule(), {
    name: 'winmate-inhouse',
    transformIndexHtml() {
      if (inhouseMode()) {
        // Keep pasted URLs, remote thumbnails and imported link previews on this side of the network.
        return [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy',
          content: "connect-src 'self' data: blob:; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data: blob:" }, injectTo: 'head-prepend' }];
      }
    },
  }, {
    name: 'winmate-layout-data',
    buildStart: () => writeLayoutMeta(),
    // 첫 화면(최근 제안서)의 표지만 문서에 담는다 — 나머지 장(layouts.b64)은 장을 그릴 때 받는다(services/catalog.js)
    transformIndexHtml(html) {
      const all = JSON.parse(zlib.gunzipSync(Buffer.from(fs.readFileSync(path.join(here, '../data/layouts.b64'), 'utf8').trim(), 'base64')).toString('utf8'));
      const covers = JSON.stringify(Object.fromEntries(Object.entries(all).filter(([f]) => /^L_C\d+$/.test(f)))).replaceAll('<', '\\u003c');
      return html.replace('<!-- home-covers -->', () => `<script id="wm-covers" type="application/json">${covers}</script>`);
    },
  }, {
    // 새로 배포된 첫 파일의 이름 — 오래 열어 둔 화면이 새 빌드를 알아챈다(platform/web-build.js)
    name: 'winmate-web-entry',
    writeBundle(options, bundle) {
      const entry = Object.values(bundle).find((file) => file.type === 'chunk' && file.isEntry && file.name === 'app');
      if (entry) fs.writeFileSync(path.join(options.dir, 'assets/web-entry.json'), JSON.stringify({ entry: '/' + entry.fileName }) + '\n');
    },
  }],
  server: {
    port: envPort('WINMATE_WEB_PORT'),
    strictPort: true,
    // '/lib/' 처럼 끝까지 적는다 — '/lib' 이면 화면 주소 /library 까지 API 로 넘어간다
    proxy: Object.fromEntries(['/api/', '/img/', '/lib/', '/tokens.css'].map(prefix => [prefix, { target: api, changeOrigin: true, configure(proxy) {
      proxy.on('proxyReq', (outgoing, incoming) => {
        const origin = localProxyOrigin(incoming, api);
        if (origin) outgoing.setHeader('origin', origin);
      });
    } }])),
    fs: { allow: [here, path.join(here, '../data/layouts.b64')] }, // 장 묶음(services/catalog.js) — app/data 의 나머지는 내주지 않는다
  },
  build: {
    // Open tabs can request lazy chunks from their original build hours later.
    // Keep the entire hashed dependency graph when publishing the next build.
    emptyOutDir: false,
    target: ['chrome110', 'safari16', 'firefox115'],
    chunkSizeWarningLimit: 7000,
    rollupOptions: { input: { app: path.join(here, 'index.html'), migration: path.join(here, 'migration.html') } },
  },
});
