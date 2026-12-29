// These are interactions with the production application's routed pages.
// Do not mount lookalike components or rewrite DOM text/styles for recordings.
import fs from 'node:fs';
import path from 'node:path';
import {EXTRACT_VERSION} from '../web/src/domain/proposals/match-extract.js';
const requirement='전국 320개 매장의 메뉴와 가격을 본사에서 일괄 변경하고 싶습니다. 시간대별 전환과 원격 장애 확인이 필요합니다.';
const clone=value=>structuredClone(value);
export async function recordGuideStep(session,source,step,index,capture){
 // 시나리오는 템플릿 라이브러리 가이드의 뒷부분(section)이다
 const guide={...source,id:step.section||source.id};
 const {page,seed,reset,base}=session;
 let point={x:660,y:390},phase=0;
 const shot=async(label)=>{await page.waitForTimeout(240);await capture(phase++,point,label);};
 // position: where to press inside the element (a scenario card's own button covers the card; its tags sit above it)
 const click=async(locator,position)=>{await locator.scrollIntoViewIfNeeded();const b=await locator.boundingBox();if(b)point=position?{x:b.x+position.x,y:b.y+position.y}:{x:b.x+b.width/2,y:b.y+b.height/2};await locator.click(position?{position}:undefined);};
 const fill=async(locator,value)=>{await locator.scrollIntoViewIfNeeded();const b=await locator.boundingBox();if(b)point={x:b.x+Math.min(110,b.width/2),y:b.y+Math.min(25,b.height/2)};await locator.fill(value);};
 const draft=(stage='req',filled=true,linked=false)=>{const p=clone(seed.blank);p.stage=stage;if(filled){p.title='전국 매장 메뉴보드 전환 제안';p.customer='A 커피';p.ind='FB';p.req.free=[{t:requirement}];p.req.form.project=p.title;p.req.form.customer=p.customer;}if(linked)p.ctx=clone(seed.complete.ctx);return p;};
 const proposal=async(p)=>{for(const last of [false,true]){await reset({name:'proposal',id:p.id},{draft:p});try{await page.locator('#pr-title').waitFor({timeout:last?12000:6000});return;}catch(error){if(last)throw error;}}}; // 막 심은 제안서는 계정 맞추기가 끝나야 열린다 — 한 번 더 연다
 const completed=async()=>{await reset({name:'proposal',id:seed.complete.id});await page.locator('.lcard').first().waitFor();};
 const req=()=>page.getByRole('dialog',{name:'고객 요구사항',exact:true});
 const match=()=>page.getByRole('dialog',{name:'제품 · 솔루션 매칭',exact:true});
 const openMatch=async()=>{await proposal(draft('match',true,true));await match().waitFor();};
 const picker=async()=>{const p=draft('story',true,true);p.parts=[{id:'guide-part',type:'value',name:'운영 가치',items:['본사 일괄 운영','시간대별 메뉴 전환','원격 장애 확인'],form:'list',text:'',done:true,layouts:[]}];await proposal(p);await click(page.getByRole('button',{name:'PPT 레이아웃 추가',exact:true}));await page.locator('#pk-q').waitFor();};
 const detail=async()=>{await completed();await click(page.locator('.lcard').first());await page.locator('.detail-left').waitFor();};
 // 템플릿 라이브러리: the 시트 view (layouts) and the 시나리오 view (route 'scenarios') of one page
 const library=async(name='library')=>{await reset(name==='library'?{name,scope:'sh'}:{name});await page.locator('#tl-q').waitFor();};
 const scenario=async()=>{await reset({name:'scenarios'});await page.locator('#tl-q').waitFor();};
 const summary=async()=>{
  const p=draft('story',true,true);
  await proposal(p);
  await page.evaluate(async id=>{const repo=await import('/src/repositories/proposals.js'),d=await import('/src/domain/proposals/requirement-summary.js'),p=repo.getProposal(id),key=d.requirementSourceKey(p),sources=d.requirementSources(p),source=sources.find(s=>s.id==='free'),point={text:source.text,kind:'fact',refs:[{source_id:'free',quote:source.text}]};repo.update(id,p=>{p.requirementSummary={sourceKey:key,status:'ready',result:{source_key:key,sources,coverage:{complete:true},llm:{effective:'llm',model:'guide-input-example'},summary:{overview:point,...Object.fromEntries(d.SUMMARY_SECTIONS.map(([k])=>[k,['goals','requirements'].includes(k)?[point]:[]]))}}};p.industryInference={sourceKey:key,status:'ready',result:{source_key:key,candidates:[{id:'fb_qsr',name:'외식 프랜차이즈',group:'FB',probability:88,reason:'전국 320개 매장'},{id:'fb_cafe',name:'카페·베이커리 프랜차이즈',group:'FB',probability:8,reason:'메뉴와 가격'},{id:'fb_rest',name:'단독 레스토랑',group:'FB',probability:4,reason:'메뉴'}]}};},{touch:false});},p.id);
 };
 if(guide.id==='scenarios'&&['form','board','sheet','editor'].includes(step.view)){
  await scenario();await fill(page.locator('#tl-q'),'메뉴보드');await click(page.getByRole('button',{name:seed.complete.title+' 상세 보기',exact:true}),{x:40,y:40});await page.locator('.modal.sbv').waitFor();await shot('scenario-storyboard');
  if(['form','board'].includes(step.view)){await click(page.locator('.modal.sbv').getByRole('tab',{name:'Storyboard',exact:true}));await page.locator('.modal.sbv .canvas').waitFor();}
  if(step.view==='form'){await click(page.locator('.modal.sbv .start-node .node'));await page.getByRole('dialog',{name:'고객 요구사항',exact:true}).waitFor();await shot('scenario-requirements');await page.locator('.rq-body').evaluate(el=>el.scrollTop=el.scrollHeight);await shot('scenario-keymen');}
  else if(step.view==='sheet'){for(const label of ['scenario-filled-slide','scenario-next-slide']){await click(page.locator('.modal.sbv').getByRole('button',{name:/^다음/}).first());await shot(label);}}
  else if(step.view==='editor'){await click(page.locator('.modal.sbv').getByRole('button',{name:'활용하기',exact:true}));await page.getByRole('dialog',{name:'이 샘플 버티컬 시나리오를 활용할까요?',exact:true}).waitFor();await shot('scenario-copy-confirmation');await click(page.getByRole('dialog',{name:'이 샘플 버티컬 시나리오를 활용할까요?',exact:true}).getByRole('button',{name:'활용하기',exact:true}));await page.locator('main.main .story .lcard').first().waitFor();await shot('scenario-editable-copy');}
  else{await page.locator('.modal.sbv .canvas').evaluate(el=>el.scrollLeft=600);await shot('scenario-readonly-parts');await click(page.locator('.modal.sbv .col[data-pid] .node').first());await shot('scenario-readonly-part');}
 }else if(guide.id==='history'&&step.view==='requirements'){
  await proposal(draft());await shot('requirements');await click(page.getByRole('button',{name:'이전 히스토리에서 불러오기',exact:true}));await page.locator('.history-reuse').waitFor();await shot('requirement-history-reuse');await click(page.locator('.reuse-item').first());await shot('requirement-history-preview');
 }else if(step.view==='new-proposal'){
  await reset({name:'home'},{draft:draft('req',false)});await page.locator('.home-actions .start').waitFor();await shot('home');
  await click(page.getByRole('button',{name:'새 제안서 시작',exact:true}));await click(page.locator('[data-start-mode="storyboard"]'));await page.locator('#free-ed').waitFor();await shot('empty-requirements');
  await fill(page.locator('#free-ed'),requirement);await shot('requirements-input');
 }else if(step.view==='home'){
  if(step.focus==='login')await session.context.request.post(base+'/api/auth/logout');
  await reset({name:'home'});await page.locator('.home').waitFor();await shot('home');
  if(step.focus==='navigation'){
   await page.locator('.sidebar').hover({position:{x:22,y:120}});await page.waitForTimeout(300);await shot('sidebar-expanded');await page.locator('.sb-tpl').hover();await shot('sidebar-library');
  }else if(step.focus==='login'){
   await click(page.getByRole('button',{name:'새 제안서 시작',exact:true}));await page.locator('[data-login-mode="modal"]').waitFor();await shot('login-prompt');await click(page.getByRole('button',{name:'로그인 닫기',exact:true}));await shot('login-dock');await session.login();
  }else{await page.locator('.home-actions .start').hover();await shot('new-proposal-entry');await page.locator('.main').evaluate(el=>el.scrollTop=400);await shot('home-examples');}
 }else if(step.view==='requirements'){
  await proposal(draft('req',step.focus==='save'));await page.locator('#free-ed').waitFor();await shot('requirements');
  if(step.focus==='request'){
   await fill(page.locator('#pr-title'),'전국 매장 메뉴보드 전환 제안');await click(req().getByRole('tab',{name:/입력 폼/}));await fill(page.locator('#f-customer'),'A 커피');await shot('customer-form');await fill(page.locator('#f-project'),'전국 매장 메뉴보드 전환');await shot('project-form');
  }else if(step.focus==='save'){
   await fill(page.locator('#free-ed'),requirement);await shot('requirements-before-save');await click(req().getByRole('button',{name:'저장',exact:true}));await click(page.getByRole('button',{name:'확인',exact:true}));await req().waitFor({state:'detached'});await shot('matching');
  }else{
   await fill(page.locator('#free-ed'),'전국 320개 매장의 메뉴를 본사에서 변경하고 싶습니다.');await shot('requirements-typed');await fill(page.locator('#free-ed'),requirement);await shot('requirements-completed');
  }
 }else if(step.view==='form'){
  await proposal(draft());await click(req().getByRole('tab',{name:/입력 폼/}));await page.locator('#f-project').waitFor();await shot('form');await fill(page.locator('#f-project'),'전국 매장 메뉴보드 전환');await fill(page.locator('#f-customer'),'A 커피');await shot('form-customer');await fill(req().getByRole('textbox',{name:'키맨 직책',exact:true}).first(),'운영본부장');await shot('form-keyman');
 }else if(step.view==='attachment'){
  await proposal(draft());await shot('attachment-drop');await req().locator('input[type=file]').setInputFiles({name:'고객 요구사항.txt',mimeType:'text/plain',buffer:Buffer.from(requirement)});await page.locator('.fchips').waitFor();await shot('attachment-added');await click(page.getByRole('button',{name:'고객 요구사항.txt 정보 보기',exact:true}));await shot('attachment-original');
 }else if(step.view==='summary'){
  await summary();await page.getByRole('region',{name:'고객 요구사항 요약',exact:true}).waitFor();await shot('summary');await click(page.getByRole('button',{name:/원문 보기/}).first());await shot('summary-source');await click(page.getByRole('dialog',{name:/요구사항 원문/}).getByRole('button',{name:'닫기',exact:true}).last());await click(page.locator('.rq-summary-sections summary'));await shot('summary-sections');
 }else if(step.view==='match'){
  await proposal(draft('match',true,false));await page.getByRole('button',{name:/^제품 추가/}).first().waitFor();await shot('matching');
  await click(page.getByRole('button',{name:/^제품 추가/}).first());await page.locator('#ex-q-in').waitFor();await fill(page.locator('#ex-q-in'),'QM55C');await shot('matching-search');
  await click(page.locator('.ex-row[aria-disabled]:not([aria-disabled=true]),.ex-row:not([aria-disabled]),.ex-tile:not([aria-disabled=true])').first());await page.waitForTimeout(500);await shot('matching-linked');
 }else if(step.view==='compose'){
  await summary();await page.waitForTimeout(400);await page.keyboard.press('Escape');await page.getByRole('button',{name:/구성 생성하기/}).first().waitFor();await shot('compose-ready');
  await click(page.getByRole('button',{name:/구성 생성하기/}).first());await click(page.getByRole('dialog').getByRole('button',{name:'구성 생성하기',exact:true}));await page.locator('.lyt-card[data-tpl]').first().waitFor();await page.waitForTimeout(500);await shot('compose-choices');
  await page.locator('.lyt-card[data-tpl]').first().hover();await shot('compose-hover');
 }else if(step.view==='board'||step.view==='strategy'){
  if(step.partCount===1){await proposal(draft('story',true,true));await page.locator('.end-plus').waitFor();await shot('empty-board');await click(page.getByRole('button',{name:'첫 번째 목차 직접 만들기',exact:true}));await page.locator('#pe-name').waitFor();await shot('part-form');await fill(page.locator('#pe-name'),'고객 요구와 운영 가치');await fill(page.locator('#pe-text'),'본사 일괄 운영\n매장별 장애 대응\n운영 부담 절감');await shot('part-input');}
  else{await completed();await shot('storyboard');if(step.focus==='progress'){await page.locator('.canvas').evaluate(el=>el.scrollLeft=el.scrollWidth);await click(page.getByRole('button',{name:'AI로 나머지 구성',exact:true}));await shot('compose-request');await page.waitForTimeout(900);await shot('compose-job');}else{await page.locator('.canvas').evaluate(el=>el.scrollLeft=Math.min(el.scrollWidth-el.clientWidth,600));await shot('storyboard-parts');await click(page.locator('.col[data-pid] .node').first());await page.locator('#pe-text').waitFor();await shot('part-details');}}
 }else if(step.view==='part'){
  await completed();await click(page.locator('.col[data-pid] .node').nth(1));await page.locator('#pe-text').waitFor();await shot('part-details');
  if(step.focus==='ai'){await click(page.getByRole('button',{name:'AI 제안',exact:true}));await page.getByRole('dialog',{name:'AI 제안',exact:true}).waitFor();await shot('part-ai-proposal');await click(page.getByRole('button',{name:'승인 · 내용에 추가',exact:true}));await shot('part-ai-accepted');}
  else{await fill(page.locator('#pe-text'),'메뉴·가격의 당일 반영\n본사 일괄 배포와 매장별 운영 통제\n파일럿의 검증 조건과 다음 행동');await shot('part-edited');await click(page.getByRole('dialog',{name:'목차 편집',exact:true}).getByRole('button',{name:'저장',exact:true}));await shot('part-completed');}
 }else if(['catalog','filter','picker'].includes(step.view)){
  const picking=step.view==='picker';if(picking)await picker();else await library();await shot(picking?'layout-picker':'layout-library');
  if(step.view==='filter'){await click(page.getByRole('button',{name:'필터',exact:true}));await page.locator('.modal.tlf').waitFor();await shot('layout-filters');await click(page.locator('.tlf-step').first().getByRole('button').nth(1));await shot('layout-filter-selected');}
  else if(step.focus==='favorites'&&picking){await click(page.locator('.pk-fav-toggle'));await page.locator('#pk-favorites').waitFor();await shot('picker-favorites');await click(page.locator('#pk-favorites .pk-favcard').first());await shot('picker-favorite-selected');}
  else{const q=page.locator(picking?'#pk-q':'#tl-q');if(step.focus==='ai')await click(page.getByRole('button',{name:'AI 검색',exact:true}));await fill(q,step.focus==='ai'?'전국 매장 메뉴를 본사에서 일괄 관리하는 운영 흐름':'도입 효과');await shot('layout-search');if(picking){await click(page.locator('.pk-all .pcard,.pk-rec .pcard').first());await shot('layout-selected');}else if(step.focus==='ai'){await q.press('Enter');await shot('layout-ai-request');}else{await click(page.locator('.tl-card').first());await page.locator('.modal.sheet').waitFor();await shot('layout-detail');}}
 }else if(['sheet','editor'].includes(step.view)){
  if(guide.id==='library'||guide.id==='scenarios'||guide.id==='my'){await library();await click(page.locator('.tl-card').first());await page.locator('.modal.sheet').waitFor();}
  else await detail();
  await shot('slide-detail');
  if(step.focus==='viewer'){await click(page.getByRole('button',{name:'닫기',exact:true}).last());await click(page.locator('.lay-toggle'));await page.locator('.viewer').waitFor();await shot('slide-viewer');await click(page.getByRole('button',{name:'PPTX 내보내기',exact:true}));await shot('export-options');}
  else if(step.view==='editor'){const target=page.locator('.ed-live-preview [data-tb]').first();await click(target);await shot('slide-text-selected');await page.keyboard.press('End');await page.keyboard.type(' 제안');await shot('slide-text-edited');}
  else if(guide.id==='library'||guide.id==='scenarios'||guide.id==='my'){await click(page.getByRole('button',{name:'다음 장',exact:true}));await shot('next-layout');await page.locator('.sv-panel').evaluate(el=>el.scrollTop=el.scrollHeight);await shot('layout-metadata');}
  else{const target=page.locator('.detail-left [data-tb],.sv-fit [data-tb]').first();await click(target);await shot('slide-text-context');await page.getByRole('button',{name:/원문|근거|참고/}).first().hover().catch(()=>{});await shot('slide-evidence');}
 }else if(step.view==='scenarios'){
  await scenario();await shot('scenarios');await fill(page.locator('#tl-q'),'메뉴보드');await shot('scenario-search');await click(page.locator('.bsk').first().getByRole('button',{name:/상세 보기$/}),{x:40,y:40});await page.locator('.modal.sbv').waitFor();await shot('scenario-storyboard');
 }else if(step.view==='share'||step.view==='export'){
  await completed();await shot('storyboard');
  if(step.view==='share'){await click(page.locator('.storyboard-share-control button'));await page.getByRole('dialog',{name:'Storyboard 공유',exact:true}).waitFor();await shot('sharing-dialog');await page.getByRole('combobox',{name:'링크 접근 권한',exact:true}).selectOption('edit');await shot('sharing-permission');}
  else{await click(page.locator('.lay-toggle'));await click(page.getByRole('button',{name:'PPTX 내보내기',exact:true}));await shot('export-dialog');await page.getByRole('dialog',{name:'PPTX 내보내기',exact:true}).locator('.mbody').evaluate(el=>el.scrollTop=el.scrollHeight);await shot('export-slides');}
 }else if(step.view==='history'&&guide.id==='spatial'){
  await reset({name:'spatial'});await page.locator('.sp-history-card').first().waitFor({timeout:60000});await page.locator('.sp-history').scrollIntoViewIfNeeded();await shot('spatial-history');await click(page.locator('.sp-history-open').first());await page.locator('.sp-view[data-ready=true]').waitFor({timeout:120000});await click(page.locator('.be-canvas-left button').filter({hasText:/^2D$/}));await page.waitForTimeout(700);await shot('spatial-saved-plan');await fill(page.getByRole('textbox',{name:'조감도 이름',exact:true}),'매장 운영 동선 검토');await shot('spatial-saved-edit');
 }else if(step.view==='history'){
  await completed();await shot('proposal-history');await page.locator('.sidebar').hover({position:{x:20,y:20}});await page.waitForTimeout(400);await click(page.locator('.sidebar').getByRole('button',{name:/제안서 히스토리/}).first());await page.locator('.sb-history-row').first().waitFor();await shot('sidebar-history');await page.locator('.sb-history-row').first().hover();await shot('history-opened');
 }else if(['my','favorites'].includes(step.view)){
  const mine=step.view==='my';await library(mine?'my':'favorites');await shot(mine?'my-templates':'favorites');
  if(mine&&['upload','import'].includes(step.focus)){
   const file=path.resolve('build/fixtures/review_sample.pptx');if(!fs.existsSync(file))throw new Error('Native PPTX fixture is missing');await page.locator('input[data-my-file]').setInputFiles(file);await page.getByRole('button',{name:/장 My에 저장$/}).waitFor({timeout:60000});await shot('pptx-import');await page.getByRole('button',{name:/장 My에 저장$/}).hover();await shot('pptx-import-selection');
  }else{await fill(page.locator('#tl-q'),mine?'매장':'');await shot('personal-search');await click(page.locator(mine?'.tl-card':'.fav-card').first());await page.locator('.modal.sheet').waitFor();await shot('personal-detail');}
 }else if(step.view==='proposal-chat'){
  // 대화는 실제 앱이 저장하는 모양 그대로 심는다(모델 답은 만들지 않는다 — 요약 · 자료 · 장은 저장된 예시 제안서의 것)
  const input=()=>page.locator('main [contenteditable=true]').last();
  const talk=(stage)=>{
   const p=clone(seed.complete),key=p.requirementSummary.sourceKey,at=Date.now()-600000,greeting='안녕하세요, Winmate예요. 어떤 고객에게 무엇을 제안할지 알려 주시면 바로 제안서를 만들어 드릴게요.';
   const say=(id,role,rest)=>({id:'guide-chat-'+id,at:at+id*1000,role,...rest}),ask=stage==='intake'?[]:[say(2,'user',{segs:[{t:requirement}]}),say(3,'assistant',{card:{type:'summary',key}}),say(4,'assistant',{card:{type:'dss',key}})];
   Object.assign(p,{id:'guide-recording-chat-'+stage,mode:'chat',title:'전국 매장 메뉴보드 전환 제안'});p.endPath='/chat/'+p.id;
   p.chat={v:1,greet:0,stage,msgs:[say(1,'assistant',{text:greeting,card:{type:'examples'}}),...ask]};
   if(stage==='done'){p.chat.plan={kind:'basic',at:at+6000};p.chat.msgs.push(say(5,'user',{segs:[{t:'바로 제작'}]}),say(6,'assistant',{card:{type:'compose'}}),say(7,'assistant',{text:'레이아웃 구성을 마쳤어요.',card:{type:'deck'}}));}
   else p.parts=[];
   p.matchExtract={sourceKey:key,at,status:'done',v:EXTRACT_VERSION,refs:[],last:{products:0,solutions:0,spaces:0,placed:0}};
   if(stage==='intake')Object.assign(p,{requirementSummary:null,req:clone(seed.blank).req,ctx:{products:[],solutions:[],cases:[]}});
   return p;
  };
  const open=async(stage)=>{const p=talk(stage);await reset({name:'proposal',id:p.id,mode:'chat'},{proposals:[p,seed.complete]});await input().waitFor();await page.getByText(/제안서를\s+만들어 드릴게요/).first().waitFor();await page.waitForTimeout(900);};
  if(step.focus==='start'){
   await reset({name:'home'});await page.locator('.home-actions .start').hover();await shot('new-proposal-entry');await click(page.locator('.home-actions .start'));await page.locator('[data-start-mode="chat"]').hover();await shot('proposal-start-mode');await click(page.locator('[data-start-mode="chat"]'));await input().waitFor();await page.getByText(/제안서를\s+만들어 드릴게요/).first().waitFor();await page.waitForTimeout(900);await fill(input(),requirement);await shot('proposal-chat-request');
  }else if(step.focus==='attachment'){
   await open('intake');await shot('proposal-chat');await page.locator('main input[type=file]').last().setInputFiles(path.resolve('build/fixtures/review_sample.pptx'));await page.getByText('review_sample',{exact:false}).first().waitFor();await shot('proposal-chat-attachment');await fill(input(),'첨부한 제안서를 활용해서 만들어 주세요.');await shot('proposal-chat-attachment-request');
  }else if(step.focus==='review'){
   await open('ready');await page.getByText('안녕하세요, Winmate예요',{exact:false}).first().scrollIntoViewIfNeeded();await shot('proposal-chat-summary');await page.getByText('DSS 결과입니다',{exact:false}).last().scrollIntoViewIfNeeded();await page.locator('main').evaluate(()=>{const el=[...document.querySelectorAll('main *')].find(e=>e.scrollHeight>e.clientHeight+40&&/auto|scroll/.test(getComputedStyle(e).overflowY));if(el)el.scrollTop=el.scrollHeight;});await page.waitForTimeout(3500);await shot('proposal-chat-dss');await fill(input(),'바로 제작');await shot('proposal-chat-compose');
  }else{
   await open('done');await page.locator('[data-open-deck]').waitFor();await shot('proposal-chat-complete');await click(page.locator('[data-open-deck]'));await page.getByRole('dialog').first().waitFor();await shot('proposal-chat-layouts');await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight');await page.waitForTimeout(500);await shot('proposal-chat-pages');
  }
 }else if(step.view==='review'){
  await reset({name:'reviews'});await page.locator('.rvh').waitFor();await shot('review-history');
  if(['upload','progress'].includes(step.focus)){
   const file=path.resolve('build/fixtures/review_sample.pptx');await page.locator('.rvh input[type=file]').setInputFiles(file);const start=page.getByRole('button',{name:'검토 시작',exact:true});await start.waitFor();if(step.focus==='upload')await shot('review-confirm');await click(start);await page.locator('.rv').waitFor();await shot('review-document');if(step.focus==='progress'){await page.waitForTimeout(500);await shot('review-progress');}
  }else{await click(page.locator('.rvh-card').first());await page.locator('.rv-report').waitFor();await shot('review-report');if(step.focus==='criteria'){await click(page.getByRole('button',{name:'검토 점수 기준 보기',exact:true}));await shot('review-criteria');}else if(step.focus==='retry'){await click(page.getByRole('button',{name:/기준 조정.*다시 평가/}));await shot('review-adjustments');}else{await page.locator(step.focus==='report'?'.rv-priorities':'.rv-deck').scrollIntoViewIfNeeded();await shot('review-evidence');}}
 }else if(step.view==='simulation'){
  if(['setup','profile'].includes(step.focus)){
   await reset({name:'sim'});await page.locator('.ss-go').waitFor();await shot('simulation-setup');await click(page.locator('.ss-go'));const setup=page.getByRole('dialog').first();await setup.waitFor();await page.waitForTimeout(500);
   if(step.focus==='setup'){await shot('simulation-setup-dialog');await click(setup.locator('.srm-source-list button').first());await page.waitForTimeout(500);await shot('simulation-setup-options');}
   else{await click(setup.locator('.srm-source-list button').first());await page.waitForTimeout(500);await page.locator('.srm-level-tabs').scrollIntoViewIfNeeded();await shot('simulation-profile-levels');await click(page.locator('.srm-level-tabs [role=tab]').nth(2));await page.waitForTimeout(300);await shot('simulation-profile-selected');}
  }
  else{await reset({name:'sim',id:seed.sim.id});await page.locator('#sim-ed').waitFor();await shot('simulation-meeting');if(step.focus==='skill-result'){await click(page.getByRole('button',{name:'작업 과정·답변 보기',exact:true}).first());await page.locator('.sim-skill-modal').waitFor();await shot('simulation-skill-result');await click(page.getByRole('button',{name:'이 답변 사용',exact:true}).first());await shot('simulation-draft');}else if(step.focus==='skills'||step.focus==='references'){await fill(page.locator('#sim-ed'),'@');await page.getByRole('listbox').waitFor();await shot('simulation-mentions');await click(page.locator('.mmenu-tabs').getByRole('button',{name:step.focus==='skills'?'스킬':'솔루션',exact:true}));await shot('simulation-reference-options');}else if(step.focus==='feedback'){await click(page.locator('.sim-who'));await shot('simulation-profile');await page.locator('.sim-panel').evaluate(el=>el.scrollTop=300);await shot('simulation-feedback');}else if(step.focus==='debrief'){await click(page.getByRole('button',{name:'미팅 마무리',exact:true}));await shot('simulation-closing');await page.waitForTimeout(350);await shot('simulation-debrief');}else{await fill(page.locator('#sim-ed'),'현재 메뉴 반영 지연을 먼저 확인하고 10개 매장에서 파일럿 검증을 제안합니다.');await shot('simulation-message');await page.locator('.sim-send').hover();await shot('simulation-ready-to-send');}}
 }else if(step.view==='spatial'){
  const ready=(scope=page)=>scope.locator('.sp-view[data-ready=true]').waitFor({timeout:120000}),view=name=>click(page.locator('.be-canvas-left button').filter({hasText:new RegExp('^'+name+'$')}));
  const dialog=page.getByRole('dialog',{name:'조감도 스튜디오 시작',exact:true}),start=async()=>{await click(page.locator('.sp-studio-launch'));await dialog.waitFor();};
  const space=async name=>{const box=dialog.locator('.be-space-box input');await box.fill(name);await box.press('Enter');};
  const object=()=>page.locator('.sp-plan-image [data-object-id]').first();
  if(step.focus==='extract'){
   // 제안서의 조감도 장 → 새 창의 조감도 스튜디오
   await completed();const uid=seed.complete.parts.flatMap(part=>part.layouts).find(layout=>/^L_VS_BIRD/.test(layout.f)).uid;await click(page.locator(`.lcard[data-layout-uid="${uid}"]`));const open=page.getByRole('button',{name:'조감도 스튜디오',exact:true});await open.waitFor({timeout:60000});await page.waitForTimeout(2500);await shot('birdseye-layout');
   await open.hover();await shot('birdseye-open-studio');const [popup]=await Promise.all([page.context().waitForEvent('page'),click(open)]);
   try{await ready(popup);const target=new URL(popup.url()).pathname.split('/').pop();await popup.close();await reset({name:'spatial',id:target});await ready();await page.waitForTimeout(1500);await shot('birdseye-studio');}finally{if(!popup.isClosed())await popup.close();}
  }else{
   await reset({name:'spatial'});await page.locator('.sp-studio-launch').waitFor({timeout:60000});
   if(step.focus==='launch'){await shot('spatial-home');await start();await shot('spatial-start');await click(dialog.locator('[data-industry="FB"]'));await shot('spatial-start-industry');}
   else if(step.focus==='form'){await start();await click(dialog.locator('[data-industry="FB"]'));await space('카운터');await space('좌석 홀');await shot('spatial-start-spaces');await click(dialog.getByRole('button',{name:'시작',exact:true}));await ready();await page.waitForTimeout(1500);await shot('spatial-started-studio');await view('2D');await page.waitForTimeout(800);await shot('spatial-started-plan');}
   else if(step.focus==='building'){await start();await click(dialog.getByRole('tab',{name:/^건물/}));await click(dialog.locator('[data-industry="FB"]'));await shot('building-start');await space('카운터');await space('좌석 홀');await shot('building-start-floors');await click(dialog.getByRole('button',{name:'시작',exact:true}));await page.waitForURL(/building/);await page.waitForTimeout(6000);await shot('building-studio');}
   else{
    await click(page.locator('.sp-history-open').first());await ready();await page.waitForTimeout(1200);
    if(step.focus==='objects'&&index===2){const search=page.getByLabel('오브젝트 검색');await fill(search,'화분');await page.waitForTimeout(700);await shot('spatial-object-search');await click(page.locator('.sp-object-card').first());await shot('spatial-object-chosen');await click(page.getByRole('button',{name:/^선택한 1개 추가/}));await page.waitForTimeout(2500);await shot('spatial-object-added');}
    else if(step.focus==='views'){await view('2D');await page.waitForTimeout(800);await shot('spatial-plan');await view('3D');await ready();await page.waitForTimeout(1200);await shot('spatial-three-dimensional');const box=await page.locator('.sp-view').boundingBox(),x=box.x+box.width*.45,y=box.y+box.height*.5;await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+90,y,{steps:8});await page.mouse.up();point={x:x+90,y};await page.waitForTimeout(700);await shot('spatial-rotated');}
    else if(step.focus==='ai'){const input=page.locator('.sp-prompt [contenteditable=true],.sp-prompt textarea').first();await shot('spatial-studio');await fill(input,'@');await shot('spatial-target-mention');await page.keyboard.press('Escape');await fill(input,'입구 화면을 고객 동선 방향으로 돌려 주세요.');await shot('spatial-edit-request');}
    else{await view('2D');await object().waitFor();await page.waitForTimeout(700);
     if(step.focus==='objects'){
      // 옆 가구와 겹치는 자리로는 옮겨지지 않는다 — 빈자리가 있는 물건을 먼저 찾아 되돌린 뒤 찍는다
      const objects=page.locator('.sp-plan-image [data-object-id]'),undo=page.getByRole('button',{name:'실행 취소',exact:true}),total=await objects.count();let moved=null;
      const drag=async(id,release=true)=>{const rect=await page.locator(`.sp-plan-image [data-object-id="${id}"]`).first().boundingBox(),x=rect.x+rect.width/2,y=rect.y+rect.height/2;await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+20,y+16,{steps:6});point={x:x+20,y:y+16};if(release){await page.mouse.up();await page.waitForTimeout(500);}};
      for(let n=0;n<Math.min(total,24)&&!moved;n++){const id=await objects.nth(n).getAttribute('data-object-id');await drag(id);if(await undo.isEnabled()){await undo.click();await page.waitForTimeout(500);moved=id;}await page.keyboard.press('Escape');}
      if(!moved)throw new Error('No movable object in this plan');
      const notices=page.getByRole('button',{name:'알림 닫기',exact:true});while(await notices.count())await notices.first().click();
      await page.mouse.move(1310,12);await shot('spatial-plan');await drag(moved,false);await shot('spatial-object-dragging');await page.mouse.up();await page.waitForTimeout(500);await shot('spatial-object-moved');}
     else{await shot('spatial-plan');await click(object());await shot('spatial-selected-object');await click(page.locator('.sp-plan-image [data-object-id]').nth(6));await shot('spatial-another-object');}}
   }
  }
 }else throw new Error('No actual application recording for '+guide.id+' / '+step.view);
 if(phase!==3)throw new Error(`${guide.id}/${index+1}: recorded ${phase} screens instead of three`);
}
