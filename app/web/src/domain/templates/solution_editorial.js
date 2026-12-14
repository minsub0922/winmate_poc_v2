import { SOLUTION_THEME } from './solution_palette.js';

// Introductory spreads use one primary visual. Component and feature descriptions
// keep the same editable slot numbers when the format or the source image changes.
const {ink:INK,body:BODY}=SOLUTION_THEME;

function entry(c,point,x,y,w,h,{ink=INK,body=BODY,size=23,detail=18}={}) {
  const titleH=Math.ceil(size*1.42);
  c.words(point.titleSlot,point.title,x,y,w,titleH,size,{color:ink,weight:735,line:1.26});
  c.words(point.bodySlot,point.body,x,y+titleH+6,w,h-titleH-6,detail,{color:body,line:1.46});
}

function stack(c,points,t,x,y,w,step) {
  points.forEach((point,i)=>entry(c,point,x,y+i*step,w,step-9,{ink:t.accent}));
}

function columns(c,points,t,x,y,w,h,gap=30) {
  const width=(w-gap*2)/3;
  points.forEach((p,i)=>entry(c,p,x+i*(width+gap),y,width,h,{ink:t.accent,size:22}));
}

export function drawEditorial(c,kind,points,t,photo) {
  const [first,second,third]=points;
  const image=(x,y,w,h)=>c.picture(photo,x,y,w,h,'scene');
  switch(kind) {
    case 'cloud':
      image(525,41,698,414);
      c.box(56,475,1168,187,t.wash,18);
      columns(c,points,t,83,499,1115,144,39);
      break;
    case 'plate':
      // A manufacturer's wiring diagram or dashboard occupies one uninterrupted field.
      image(56,195,743,465);
      c.box(820,195,404,465,t.wash,16);
      stack(c,points,t,844,218,354,143);
      break;
    case 'screens':
      image(56,190,1168,271);
      c.box(56,478,1168,180,t.wash,16);
      columns(c,points,t,79,500,1122,148);
      break;
    case 'console':
      c.box(56,193,695,462,t.neutral,16);
      image(70,207,667,434);
      stack(c,points,t,788,209,424,146);
      break;
    case 'dispatch':
      image(56,193,505,462);
      c.box(592,196,632,136,t.wash,14);
      entry(c,first,613,213,585,119,{ink:t.accent,size:25});
      entry(c,second,611,357,585,131);
      entry(c,third,611,510,585,139);
      break;
    case 'handset':
      c.box(56,193,528,462,t.neutral,16);
      image(71,205,498,438);
      stack(c,points,t,628,203,576,149);
      break;
    case 'zones':
      image(56,196,599,267);
      c.box(56,475,599,182,t.wash,16);
      entry(c,first,78,496,555,148,{ink:t.accent});
      entry(c,second,697,225,506,194,{size:25});
      entry(c,third,697,447,506,197,{size:25});
      break;
    case 'workbench':
      c.box(56,194,429,463,t.neutral,16);
      stack(c,points,t,79,215,381,143);
      image(508,196,716,459);
      break;
    case 'room':
      image(56,193,749,340);
      c.box(56,543,749,117,t.wash,14);
      entry(c,first,77,555,706,92,{ink:t.accent,size:21,detail:17});
      entry(c,second,846,226,359,192,{size:24});
      entry(c,third,846,447,359,204,{size:24});
      break;
    case 'fleet':
      image(56,193,660,328);
      c.box(56,536,660,121,t.wash,14);
      entry(c,first,76,550,619,96,{ink:t.accent,size:21,detail:17});
      entry(c,second,753,219,452,191,{size:25});
      entry(c,third,753,434,452,205,{size:25});
      break;
    case 'process':
      image(56,193,694,290);
      c.box(56,497,694,160,t.wash,16);
      entry(c,first,80,517,647,127,{ink:t.accent});
      entry(c,second,790,224,412,189);
      entry(c,third,790,445,412,194);
      break;
    case 'ledger':
      c.box(56,193,496,464,t.wash,16);
      stack(c,points,t,80,216,447,143);
      image(577,202,647,448);
      break;
    case 'gate':
      image(56,193,623,464);
      c.box(709,193,515,149,t.wash,16);
      entry(c,first,730,210,474,125,{ink:t.accent,size:25});
      entry(c,second,729,367,472,137);
      entry(c,third,729,520,472,135);
      break;
    case 'plant':
      image(56,193,646,464);
      c.box(723,193,501,464,t.neutral,16);
      stack(c,points,t,749,215,448,144);
      break;
    default: throw Error('Unknown solution composition '+kind);
  }
}
