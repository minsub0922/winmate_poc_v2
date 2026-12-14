import { SOLUTION_THEME } from './solution_palette.js';

// Slot numbers identify the same equipment, controller, and destination in saved proposals.
const {ink:INK,body:BODY,white:WHITE}=SOLUTION_THEME;
const strong={weight:735,color:INK,line:1.28}, body={color:BODY,line:1.4};

function pair(c,slot,values,x,y,w,h,small=false) {
  const title=small?18:21, head=small?27:32;
  c.words(slot,values[0],x,y,w,head,title,strong);
  c.words(slot+1,values[1],x,y+head+3,w,h-head-3,small?16:18,body);
}

function mainNode(c,a,t,photo,x,y,w,h,wide=false) {
  const artwork=photo.fit==='contain';
  c.box(x,y,w,h,artwork?t.wash:t.accent,16);
  const imageW=wide?Math.round(w*.39):w-28;
  const imageH=wide?h-24:Math.min(202,Math.round(h*.43));
  const textW=wide?w-imageW-56:w-48;
  const titleSize=wide?25:26, titleH=wide?40:65;
  c.words(5,a.hub,x+22,y+19,textW,titleH,titleSize,{weight:750,color:artwork?INK:WHITE,line:1.23});
  c.words(6,a.detail,x+22,y+titleH+23,textW,wide?h-titleH-35:h-imageH-titleH-49,wide?18:19,{color:artwork?BODY:WHITE,line:1.42});
  c.picture(photo,wide?x+w-imageW-12:x+14,wide?y+12:y+h-imageH-14,imageW,imageH,'scene');
}

function group(c,a,t,side,x,y,w,h,across=false,showTransfer=true) {
  const output=side==='out', pairs=output?a.outputs:a.inputs, start=output?11:7;
  const pad=18, top=y+49, bottom=y+h-(showTransfer?42:12);
  c.box(x,y,w,h,output?t.wash:t.neutral,15);
  c.words(output?4:3,output?a.right:a.left,x+pad,y+13,w-2*pad,29,18,{color:t.accent,weight:745,line:1.3});
  const span=across?(w-3*pad)/2:w-2*pad, step=(bottom-top)/2;
  for(let i=0;i<2;i++){
    const px=across?x+pad+i*(span+pad):x+pad, py=across?top:top+i*step;
    pair(c,start+2*i,pairs[i],px,py,span,across?bottom-top:step-5,across && span<270);
  }
  if(showTransfer) transfer(c,a,t,output?1:0,x+pad,y+h-33,w-2*pad,29);
}

function transfer(c,a,t,i,x,y,w,h) {
  c.words(15+i,a.transfers[i],x,y,w,h,15,{color:t.accent,weight:700,line:1.3});
}

function wire(c,t,points,arrow=true) {
  for(let i=1;i<points.length;i++){
    const [x1,y1]=points[i-1],[x2,y2]=points[i];
    if(x1===x2 && y1!==y2)c.box(x1-1,Math.min(y1,y2),2,Math.abs(y2-y1),t.accent);
    else if(y1===y2 && x1!==x2)c.box(Math.min(x1,x2),y1-1,Math.abs(x2-x1),2,t.accent);
  }
  if(arrow){
    const [x,y]=points.at(-1),[px,py]=points.at(-2);
    c.arrow(x,y,x>px?'right':x<px?'left':y>py?'down':'up',t.accent);
  }
}

function publishing(c,a,t,photo) {
  // The published VXT visual already shows a workspace feeding groups of players.
  c.picture(photo,56,193,533,465,'scene');
  c.words(5,a.hub,613,191,591,42,29,{weight:745,color:t.accent});
  c.words(6,a.detail,614,239,597,47,18,body);
  group(c,a,t,'in',606,294,618,155,true,false);
  group(c,a,t,'out',606,506,618,155,true,false);
  transfer(c,a,t,0,628,465,211,35);
  transfer(c,a,t,1,957,465,227,35);
  wire(c,t,[[857,477],[937,477]]);
}

function feedback(c,a,t,photo) {
  mainNode(c,a,t,photo,56,193,1168,156,true);
  group(c,a,t,'in',56,379,472,278,true,false);
  group(c,a,t,'out',752,379,472,278,true,false);
  transfer(c,a,t,0,546,403,191,42); transfer(c,a,t,1,546,523,190,47);
  wire(c,t,[[528,455],[689,455],[689,353]]);
  wire(c,t,[[716,349],[716,490],[748,490]]);
  wire(c,t,[[752,577],[532,577]]);
}

function bridge(c,a,t,photo) {
  group(c,a,t,'in',56,205,313,452); group(c,a,t,'out',911,205,313,452);
  c.picture(photo,395,193,490,219,'scene');
  c.box(395,432,490,225,t.accent,16);
  c.words(5,a.hub,420,457,440,46,27,{color:WHITE,weight:750});
  c.words(6,a.detail,420,519,437,119,19,{color:WHITE,line:1.45});
  wire(c,t,[[369,511],[391,511]]); wire(c,t,[[885,511],[907,511]]);
}

function gate(c,a,t,photo) {
  group(c,a,t,'in',56,193,661,184,true,false); group(c,a,t,'out',56,472,661,185,true,false);
  mainNode(c,a,t,photo,775,193,449,464);
  transfer(c,a,t,0,80,400,269,38); transfer(c,a,t,1,401,423,279,37);
  wire(c,t,[[717,281],[744,281],[744,394],[771,394]]);
  wire(c,t,[[775,437],[744,437],[744,548],[721,548]]);
}

function pipeline(c,a,t,photo) {
  group(c,a,t,'in',56,193,733,171,true,false);
  mainNode(c,a,t,photo,56,416,733,241,true);
  group(c,a,t,'out',842,193,382,464);
  transfer(c,a,t,0,83,376,565,30);
  wire(c,t,[[738,364],[738,412]]); wire(c,t,[[789,517],[838,517]]);
}

function distribution(c,a,t,photo) {
  group(c,a,t,'in',56,193,460,225,true,false); mainNode(c,a,t,photo,557,193,667,225,true);
  wire(c,t,[[516,303],[553,303]]);
  transfer(c,a,t,0,74,431,395,31); c.words(4,a.right,56,484,265,34,19,{color:t.accent,weight:740});
  transfer(c,a,t,1,829,484,389,32);
  wire(c,t,[[893,418],[893,465]],false);
  for(let i=0;i<2;i++){
    const x=56+i*596;c.box(x,525,572,132,t.wash,15);pair(c,11+i*2,a.outputs[i],x+20,542,530,106);
    wire(c,t,[[893,465],[x+290,465],[x+290,521]]);
  }
}

// The server schedules two different display installations from the same media.
function playback(c,a,t,photo) {
  group(c,a,t,'in',56,193,653,192,true);
  mainNode(c,a,t,photo,753,193,471,192,true);
  wire(c,t,[[709,290],[749,290]]);
  for(const [x,w,i] of [[56,384,0],[460,764,1]]){
    c.box(x,500,w,157,i?t.wash:t.neutral,16);
    pair(c,11+i*2,a.outputs[i],x+22,523,w-44,117);
  }
  wire(c,t,[[987,385],[987,496]]);
  wire(c,t,[[987,418],[247,418],[247,496]]);
  axis(c,4,a.right,56,448,186,t);
  transfer(c,a,t,1,1032,446,182,34);
}

// The barcode and its app-specific profile meet at the scanner before it sends a value.
function scanner(c,a,t,photo) {
  axis(c,3,a.left,56,193,505,t);
  for(let i=0;i<2;i++){
    const y=231+i*119;
    c.box(56,y,510,109,i?t.neutral:t.wash,14);
    pair(c,7+i*2,a.inputs[i],74,y+12,471,88,true);
  }
  mainNode(c,a,t,photo,661,193,563,274,true);
  for(const y of [285,405]) wire(c,t,[[566,y],[610,y],[610,334]],false);
  wire(c,t,[[610,334],[657,334]]);
  transfer(c,a,t,0,74,468,468,33); transfer(c,a,t,1,718,472,316,33);
  group(c,a,t,'out',56,510,1168,147,true,false);
  wire(c,t,[[1127,467],[1127,506]]);
}

function checkout(c,a,t,photo) {
  group(c,a,t,'in',56,193,1168,136,true,false);
  mainNode(c,a,t,photo,56,378,1168,119,true);
  group(c,a,t,'out',56,535,1168,122,true,false);
  transfer(c,a,t,0,82,341,435,31); transfer(c,a,t,1,82,503,435,30);
  for(const x of [588,1163]){
    wire(c,t,[[x,329],[x,374]]);
    wire(c,t,[[x,497],[x,531]]);
  }
}

function fleet(c,a,t,photo) {
  mainNode(c,a,t,photo,56,193,377,464);
  group(c,a,t,'in',477,193,747,188,true,false);group(c,a,t,'out',477,469,747,188,true,false);
  transfer(c,a,t,0,510,397,330,44);transfer(c,a,t,1,890,415,320,45);
  wire(c,t,[[477,306],[455,306],[455,355],[437,355]]);wire(c,t,[[433,543],[473,543]]);
}

function schedule(c,a,t,photo) {
  mainNode(c,a,t,photo,853,193,371,464);
  group(c,a,t,'in',56,193,743,224,true);group(c,a,t,'out',56,433,743,224,true);
  wire(c,t,[[799,314],[849,314]]);wire(c,t,[[853,542],[803,542]]);
}

function records(c,a,t,photo) {
  group(c,a,t,'in',56,193,360,464);
  mainNode(c,a,t,photo,473,193,751,201,true);
  group(c,a,t,'out',473,451,751,206,true,false);
  transfer(c,a,t,1,505,406,550,30);
  wire(c,t,[[416,345],[469,345]]);wire(c,t,[[1167,394],[1167,447]]);
}

function command(c,a,t,photo) {
  mainNode(c,a,t,photo,56,193,1168,184,true);
  group(c,a,t,'in',56,433,551,224,true);group(c,a,t,'out',673,433,551,224,true);
  wire(c,t,[[297,433],[297,382]]);wire(c,t,[[919,377],[919,429]]);
}

// Facility maps include a third connection/commissioning record; clinical and field
// maps instead have three independently labelled channels. They retain different IDs.
function facilityPair(a,i) {
  return i===2?{input:a.extra.slice(0,2),output:a.extra.slice(2),from:15,to:17}:
    {input:a.inputs[i],output:a.outputs[i],from:7+2*i,to:11+2*i};
}
function axis(c,slot,label,x,y,w,t,height=33) { c.words(slot,label,x,y,w,height,17,{color:t.accent,weight:735,line:1.3}); }

function layers(c,a,t,photo) {
  mainNode(c,a,t,photo,882,193,342,464);
  axis(c,3,a.left,72,197,337,t);axis(c,4,a.right,478,197,351,t);
  for(let i=0;i<3;i++){
    const y=243+i*138,r=facilityPair(a,i);
    c.box(56,y,776,126,i===1?t.neutral:t.wash,14);
    pair(c,r.from,r.input,72,y+14,291,103,true); pair(c,r.to,r.output,478,y+14,329,104,true);
    wire(c,t,[[397,y+48],[459,y+48]]);
  }
  wire(c,t,[[832,438],[878,438]]);
}

function rooms(c,a,t,photo) {
  mainNode(c,a,t,photo,56,193,1168,144,true);
  axis(c,3,a.left,56,371,142,t,65);axis(c,4,a.right,56,531,142,t,65);
  for(let i=0;i<3;i++){
    const x=222+i*339,r=facilityPair(a,i);
    c.box(x,354,324,303,i===1?t.neutral:t.wash,15);
    pair(c,r.from,r.input,x+17,374,290,99,true);pair(c,r.to,r.output,x+17,513,290,127,true);
    wire(c,t,[[x+28,462],[x+28,493]]);
  }
}

function circuits(c,a,t,photo) {
  mainNode(c,a,t,photo,56,193,346,464);
  axis(c,3,a.left,433,196,760,t);axis(c,4,a.right,433,356,760,t);
  for(let i=0;i<2;i++){
    const x=430+i*403,r=facilityPair(a,i);
    c.box(x,231,390,100,t.neutral,13);pair(c,r.from,r.input,x+16,244,360,78,true);
    c.box(x,390,390,117,t.wash,13);pair(c,r.to,r.output,x+16,402,360,99,true);
    wire(c,t,[[x+350,331],[x+350,385]]);
  }
  const r=facilityPair(a,2);c.box(430,527,793,130,t.neutral,14);
  pair(c,r.from,r.input,447,544,287,100,true);pair(c,r.to,r.output,835,544,368,105,true);
  wire(c,t,[[750,577],[813,577]]);
}

function mechanical(c,a,t,photo) {
  axis(c,3,a.left,56,194,303,t);axis(c,4,a.right,887,194,331,t);
  mainNode(c,a,t,photo,427,193,421,464);
  for(let i=0;i<3;i++){
    const y=233+i*145,r=facilityPair(a,i);
    c.box(56,y,343,130,t.neutral,14);pair(c,r.from,r.input,72,y+14,310,109,true);
    c.box(881,y,343,130,t.wash,14);pair(c,r.to,r.output,897,y+14,311,109,true);
    wire(c,t,[[399,y+66],[423,y+66]]);wire(c,t,[[848,y+66],[877,y+66]]);
  }
}

function parallel(c,a,t,photo,vertical) {
  if(vertical)mainNode(c,a,t,photo,56,193,1168,145,true);
  else mainNode(c,a,t,photo,56,193,337,464);
  for(let i=0;i<3;i++){
    const src=i<2?a.inputs[i]:a.extra.slice(1,3), dst=i<2?a.outputs[i]:a.extra.slice(4,6);
    const from=i<2?7+2*i:18, to=i<2?11+2*i:21;
    const l=i<2?(i?a.right:a.left):a.extra[0], r=i<2?a.transfers[i]:a.extra[3];
    if(vertical){
      const x=56+i*396;
      c.box(x,355,376,302,i===1?t.neutral:t.wash,16);
      axis(c,i<2?3+i:17,l,x+18,369,340,t);pair(c,from,src,x+18,402,338,77,true);
      wire(c,t,[[x+336,463],[x+336,492]]);
      axis(c,i<2?15+i:20,r,x+18,502,338,t);pair(c,to,dst,x+18,536,338,109,true);
    }else{
      const y=193+i*156;c.box(412,y,812,146,i===1?t.neutral:t.wash,15);
      axis(c,i<2?3+i:17,l,429,y+11,318,t);pair(c,from,src,429,y+42,308,95,true);
      axis(c,i<2?15+i:20,r,851,y+11,350,t);pair(c,to,dst,851,y+42,354,95,true);
      wire(c,t,[[763,y+65],[831,y+65]]);
    }
  }
}

const maps={publishing,response:feedback,bridge,gate,pipeline,distribution,playback,scanner,checkout,fleet,schedule,records,command,layers,rooms,circuits,mechanical,
  clinical:(c,a,t,p)=>parallel(c,a,t,p,true),workstations:(c,a,t,p)=>parallel(c,a,t,p,false)};
export function drawSolutionMap(c,set,t,photo) { maps[set.composition.map](c,set.architecture,t,photo); }
