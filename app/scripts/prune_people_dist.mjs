#!/usr/bin/env node
// 지운 인물 그림은 서비스에서도 사라지게 — 웹 빌드 뒤에 한 번(app/start.sh). node app/scripts/prune_people_dist.mjs [public] [dist]
// 웹 빌드는 예전 파일을 지우지 않는다(app/web/vite.config.js emptyOutDir: false — 열어 둔 화면이 예전 묶음 조각을 부를 수 있게). 그래서 public 에서 지운 연출 컷이 dist 에 남아
//   같은 주소로 계속 내려갔다. 인물 그림 폴더(시장 분석 · 가치 제안)만 public 과 맞춘다 — 이름에 판이 붙지 않는 그림이라 예전 화면이 따로 부를 것이 없다.
//   지운 주소를 가진 예전 제안서는 앱 · 서버가 대신 보일 연출로 바꿔 그린다(mi_people.js · mi_people.py gone).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'web');
export const FOLDERS = ['assets/mi/people/full', 'assets/mi/people/upper', 'assets/vp/people/upper'];
/** dist 의 인물 그림 가운데 public 에 없는 것을 지운다 → 지운 파일 이름 */
export function prune(from = path.join(WEB, 'public'), to = path.join(WEB, 'dist')) {
  const gone = [];
  for (const dir of FOLDERS) {
    if (!fs.existsSync(path.join(from, dir)) || !fs.existsSync(path.join(to, dir))) continue;   // 원본 폴더를 못 찾으면 아무것도 지우지 않는다
    const keep = new Set(fs.readdirSync(path.join(from, dir)));
    if (!keep.size) continue;
    for (const f of fs.readdirSync(path.join(to, dir))) if (/\.webp$/.test(f) && !keep.has(f)) { fs.rmSync(path.join(to, dir, f)); gone.push(dir + '/' + f); }
  }
  return gone;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const gone = prune(...process.argv.slice(2, 4).map((p) => path.resolve(p)));
  if (gone.length) console.log(`지운 인물 그림 ${gone.length}개를 웹 빌드에서도 뺐습니다`);
}
