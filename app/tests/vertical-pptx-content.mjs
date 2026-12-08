// Confirm that every authored field and presenter note survives editable PPTX export.
//   '모든 칸' = 정리된 레이아웃에 남아 있는 칸. 레이아웃 정리(layout_cleanup.js, 2026-11-12)는 바닥글(고객사 로고 · 덱 이름 · CONFIDENTIAL)과 각주를
//   지우고 쪽 번호만 남긴다 — 그 칸에 저장된 값은 화면에도 PPTX에도 그릴 곳이 없다(저장 값은 그대로 둔다). 남은 칸은 KB 의 레이아웃 HTML 로 안다
//   (화면 · PPTX · Agent KB 가 같은 HTML — node app/scripts/export_agent_data.mjs. KB 가 레이아웃보다 오래됐으면 다시 내보내라고 멈춘다).
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import zlib from 'node:zlib';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const require=createRequire(path.join(root,'app/web/package.json')),JSZip=require('jszip');
const read=async p=>JSON.parse(await fs.readFile(path.join(root,p),'utf8'));
// 업종 표준 제안서 44 + 관리자 구성으로 조립한 샘플 30 — app/tests/vertical-proposals.mjs(PROPOSAL_EXPORT=1)가 내보낸 PPTX 를 읽는다(같은 자료 해시)
const std=await read('app/web/src/domain/templates/standard_vertical_scenarios.json'),samples=await read('app/web/src/domain/templates/sample_scenarios.json');
const report={dataSha256:createHash('sha256').update(JSON.stringify({std,samples})).digest('hex'),decks:0,slides:0,texts:0,fields:0,removedCells:0,missing:[],notesMissing:[]};
const kbHtml=JSON.parse(zlib.gunzipSync(await fs.readFile(path.resolve(root,process.env.WM_KB_DIR||'app/data/runtime/kb','layout_html.json.gz'))).toString('utf8')),cells=new Map();
const cellsOf=f=>{if(!cells.has(f)){if(typeof kbHtml[f]!=='string')throw new Error('KB 에 레이아웃 '+f+' 가 없습니다 — node app/scripts/export_agent_data.mjs 로 KB 를 다시 내보낸 뒤 실행하세요');cells.set(f,new Set([...kbHtml[f].matchAll(/data-tb="(\d+)"/g)].map(m=>m[1])));}return cells.get(f);};
const unescape=s=>s.replace(/&(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);/gi,v=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'"}[v]??String.fromCodePoint(v.startsWith('&#x')?parseInt(v.slice(3,-1),16):parseInt(v.slice(2,-1),10))));
const norm=s=>String(s).normalize('NFC').replace(/\s/g,'');
const runs=xml=>[...xml.matchAll(/<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>/g)].map(m=>unescape(m[1]));
for(const [id,pages] of Object.entries({...std.fills,...samples.fills})){
 const zip=await JSZip.loadAsync(await fs.readFile(path.join(root,'output/rebuild-existing/decks',id+'.pptx')));
 report.decks++;
 for(let i=0;i<pages.length;i++){
  const slide=await zip.file('ppt/slides/slide'+(i+1)+'.xml').async('string'),texts=runs(slide),joined=norm(texts.join(''));
  report.slides++;report.texts+=texts.length;
  for(const [field,value] of Object.entries(pages[i].t)){
   if(!cellsOf(pages[i].f).has(field)){report.removedCells++;continue;} // 정리된 레이아웃에 없는 칸(바닥글 · 각주)
   report.fields++;
   const plain=typeof value==='object'?unescape(value.html.replace(/<[^>]*>/g,'')):String(value);
   if(norm(plain).length>2&&!joined.includes(norm(plain)))report.missing.push({id,page:i+1,field,text:plain});
  }
  const note=pages[i].notes;
  if(note){const file=zip.file('ppt/notesSlides/notesSlide'+(i+1)+'.xml');if(!file||!norm(runs(await file.async('string')).join('')).includes(norm(note)))report.notesMissing.push({id,page:i+1});}
 }
}
await fs.writeFile(path.join(root,'output/rebuild-existing/pptx-content.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));assert.deepEqual(report.missing,[]);assert.deepEqual(report.notesMissing,[]);
