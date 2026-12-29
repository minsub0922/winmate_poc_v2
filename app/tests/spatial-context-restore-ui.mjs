// 3D 연결(WebGL 컨텍스트)이 끊겼다 돌아와도 그림이 그대로인가 — 잠자기에서 깨어나거나, 3D 화면이 16개를 넘어 브라우저가 오래된 것부터 끊었을 때.
//   형상과 그림은 three.js 가 다시 올리지만 그려서 만든 둘레의 빛(render-three.js lightRoom)은 비어 돌아온다. 다시 만들지 않으면 방이 통째로 어두워진다(2026-12-24).
//   서버 없이 렌더러만 묶어 띄운다: node app/tests/spatial-context-restore-ui.mjs   (WebKit 이 깔려 있으면 Safari 엔진도 함께 본다)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {chromium,webkit} from '../web/node_modules/playwright/index.mjs';
const web=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../web'),data=path.resolve(web,'../data/spatial'),esbuild=createRequire(web+'/package.json')('esbuild');
const scene=JSON.parse(fs.readFileSync(data+'/scenes.json','utf8'))['fb-3-compact'],library=fs.readFileSync(data+'/library.json');assert(scene,'the kitchen template exists');
const entry=`import {createSpatialRenderer} from './src/domain/spatial/render-three.js';
const look=async url=>{const i=new Image();i.src=url;await i.decode();const c=document.createElement('canvas');c.width=160;c.height=102;const x=c.getContext('2d');x.drawImage(i,0,0,160,102);const d=x.getImageData(0,0,160,102).data;let s=0;for(let k=0;k<d.length;k+=4)s+=d[k]+d[k+1]+d[k+2];return s/(d.length/4*3);};
window.run=async scene=>{const library=await fetch('/library.json').then(r=>r.json()),host=document.createElement('div');host.style.cssText='position:fixed;left:0;top:0;width:1200px;height:768px';document.body.append(host);let lost=0,restored=0;
 const r=createSpatialRenderer(host,{pixelRatio:1,onError:()=>lost++,onRestore:()=>restored++});r.setScene(scene,library);await r.ready();const shot=()=>look(r.snapshot({w:1200,h:768,pixelRatio:1}).image),before=await shot();
 const gl=host.querySelector('canvas').getContext('webgl2'),ext=gl.getExtension('WEBGL_lose_context');ext.loseContext();await new Promise(q=>setTimeout(q,300));ext.restoreContext();for(let i=0;i<50&&!restored;i++)await new Promise(q=>setTimeout(q,100));
 const after=await shot();r.dispose();await new Promise(q=>setTimeout(q,300));return {before,after,lost,restored,canvases:document.querySelectorAll('canvas').length,released:gl.isContextLost()};};window.ready=true;`;
const js=(await esbuild.build({stdin:{contents:entry,resolveDir:web,loader:'js'},bundle:true,write:false,format:'esm'})).outputFiles[0].text;
const server=http.createServer((q,a)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/run.js'){a.setHeader('content-type','text/javascript');return a.end(js);}if(u==='/library.json')return a.end(library);if(u==='/'){a.setHeader('content-type','text/html');return a.end('<!doctype html><script type="module" src="/run.js"></script>');}
 const file=path.join(web,'public',path.normalize(u));if(file.startsWith(web)&&fs.existsSync(file)&&fs.statSync(file).isFile())return a.end(fs.readFileSync(file));a.statusCode=404;a.end();}).listen(0,'127.0.0.1');
await new Promise(r=>server.once('listening',r));
try{
 for(const [name,open]of [['Chrome',()=>chromium.launch({headless:true,...(process.env.CHROME?{executablePath:process.env.CHROME}:{}),args:['--enable-unsafe-swiftshader']})],...(fs.existsSync(webkit.executablePath())?[['WebKit',()=>webkit.launch({headless:true})]]:[])]){
  const browser=await open();try{const page=await browser.newPage();await page.goto('http://127.0.0.1:'+server.address().port+'/');await page.waitForFunction(()=>window.ready===true);const r=await page.evaluate(s=>window.run(s),scene);
   assert(r.before>120,name+' draws a lit room: '+r.before);assert(Math.abs(r.before-r.after)<1,name+' draws the same picture after the connection comes back: '+r.before.toFixed(1)+' → '+r.after.toFixed(1));
   assert.equal(r.lost,1,name+' tells the view that the connection was lost, once');assert.equal(r.restored,1,name+' tells the view that it came back');assert(r.released&&r.canvases===0,name+' gives the connection back when the view closes');
   console.log('PASS '+name+': a lost 3D connection comes back with the same light, and closing the view releases it');
  }finally{await browser.close();}
 }
}finally{server.close();}
