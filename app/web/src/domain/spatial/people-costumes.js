// Original, simplified clothing. Each cue has geometry and travels with its actor.
const colors={doctor:'#f4f6f0',nurse:'#47989b',patient:'#b9d6dd',teacher:'#987057',lecturer:'#536882',student:'#d6a849',office:'#617387',presenter:'#3b526b',barista:'#ab835b',chef:'#f8f5e9',waiter:'#f0ece1',receptionist:'#344c6d',housekeeper:'#729aa8',concierge:'#344c6d',retailer:'#5f856a',shopper:'#d7a265',worker:'#edb83c',inspector:'#dae063',courier:'#59828c',banker:'#334e72',clerk:'#536b80',customer:'#ac967d',guide:'#6e9c8a',security:'#3e536c',cleaner:'#619290',trainer:'#557f86',performer:'#48546a',designer:'#a77862',caregiver:'#ab9bba',librarian:'#856a88',researcher:'#eef1e9',pharmacist:'#eef5e8',dentist:'#d9e9e8',baker:'#f4e8d0',artist:'#bd8061',gardener:'#6f8960',mechanic:'#537387'};
const skin=['#d8ad8d','#ad775b','#e2bea3','#86593f','#c08b69'];
const hair=['#3a302b','#242c2d','#746052','#493e3b','#b9b6aa','#644f3f'];
Object.assign(colors,{senior:'#8c7b8f',soldier:'#6f7758',technician:'#487985',electrician:'#d3a54a',laundry:'#6d9ca1',coatkeeper:'#8b6e89',coldstore:'#637e99',operator:'#5a7391',crew:'#6f8794',surgeon:'#6aa79b',cleanroom:'#a8c9de',parkcrew:'#d9803f',athlete:'#2f5f9a'});
const label={glasses:'테 안경',goggles:'보호 안경',hardhat:'안전모',toque:'높은 조리 모자',bakerCap:'베이커 모자',cap:'챙 모자',nurseCap:'의료 캡',peakedCap:'제복 모자',bellCap:'벨 캡',beret:'베레모',sunhat:'넓은 챙 작업 모자',headband:'스포츠 헤어밴드',stethoscope:'청진기',mask:'의료 마스크',badge:'명찰',lanyard:'목걸이 명찰',scarf:'접객 스카프',bowtie:'나비넥타이',tie:'넥타이',toolbelt:'공구 벨트',gloves:'작업 장갑',whistle:'호루라기',watch:'손목시계',wristband:'환자 손목 띠',pencil:'귀에 꽂은 연필',headset:'통화용 헤드셋',hood:'방진 후드',beanie:'방한 비니',fireHelmet:'소방 헬멧',captainCap:'제복 정모',veil:'면사포',towelHat:'양머리 수건',swimCap:'수영모',belt:'도복 띠',stole:'영대',bouquet:'부케',schoolbag:'책가방',mitt:'야구 글러브',epaulettes:'어깨 견장',armband:'완장'};
// 새 자세(people-figures.js)만 쓰는 넓은 색 — 예전 연출 164종의 모습은 그대로 둔다
const WIDE=['#d5a94f','#b87663','#6c9299','#927c9f','#9caa7c','#7f9f8b','#4f7f9c','#c98a9a','#7a6a58','#5f8f7d','#d28a4e','#8593b8'];
const BUSINESS=['#617387','#8a6f5c','#4f7f8a','#8d6474','#6d7f5f','#a08c70','#4a5b78','#7f8b95'];
/**
 * 2026-12-28 새 공간의 직종 — 차림을 표 한 줄로 적는다: 상의 · 하의 색 · 옷(style) · 모자 · 소지품. 여러 색이면 사람마다 다른 색을 입는다.
 *   shorts: 반바지와 맨다리(선수 · 운동 회원) · bare: 팔과 다리가 드러나는 차림(수영복 · 찜질복) · bald: 민머리 · kid: 머리가 큰 어린이 몸(놓을 때 scale 로 키를 정한다)
 */
export const UNIFORMS={
 child:{shirt:['#e0a63f','#d9694a','#5f9fc4','#7fb069','#c987a8','#8e7cc3'],pants:['#4a6076','#6a5a50','#4c6059'],style:['hoodie','striped-shirt','shirt'],kid:true},
 pupil:{shirt:['#e0a63f','#5f9fc4','#d9694a','#7fb069','#f0f0ea'],pants:['#4a6076','#6a5a50','#3f4a58'],style:['hoodie','shirt','striped-shirt'],kid:true,accessories:['schoolbag']},
 paramedic:{shirt:'#d2603f',pants:'#2f3b46',style:'coveralls',accessories:['badge','gloves']},
 vet:{shirt:'#3f7f86',pants:'#3f7f86',style:'scrubs',accessories:['badge','stethoscope']},
 therapist:{shirt:['#e8eef0','#dfe8e2'],pants:'#3b5163',style:'shirt',accessories:['lanyard']},
 mother:{shirt:['#e6b9c0','#cfb9d6','#b9cfd6'],pants:['#d9a9b2','#bfa6c9','#a5bfc8'],style:'cardigan',hair:['bob','ponytail','bun','braid']},
 police:{shirt:'#8fb0cf',pants:'#27384d',style:'vest',hat:'peakedCap',capColor:'#27384d',accessories:['badge']},
 firefighter:{shirt:'#b89a5e',pants:'#a88a52',style:'turnout',hat:'fireHelmet',accessories:['gloves']},
 judge:{shirt:'#2a2b30',pants:'#2a2b30',style:'robe',accessories:['tie']},
 pilot:{shirt:'#f2f3f1',pants:'#26313f',style:'shirt',hat:'captainCap',accessories:['tie','epaulettes']},
 cabincrew:{shirt:['#3f5f86','#8a4a5a'],pants:'#2a3a52',style:'jacket',accessories:['scarf']},
 postman:{shirt:'#c9473a',pants:'#3a444d',style:'vest',hat:'cap',accessories:['lanyard']},
 itamae:{shirt:'#f4f3ee',pants:'#39434c',style:'apron',hat:'headband'},
 bride:{shirt:'#fbf8f2',pants:'#fbf8f2',style:'dress',hat:'veil',accessories:['bouquet']},
 groom:{shirt:'#2b3038',pants:'#2b3038',style:'jacket',accessories:['bowtie'],hair:['short']},
 mourner:{shirt:'#26282b',pants:'#26282b',style:'jacket',accessories:['tie','armband']},
 monk:{shirt:'#8f918c',pants:'#7f817d',style:'robe',bald:true},
 priest:{shirt:'#f0ece0',pants:'#f0ece0',style:'robe',accessories:['stole']},
 gamer:{shirt:['#2f4a8a','#b3403c'],pants:'#2b3036',style:'striped-shirt',accessories:['headset']},
 swimmer:{shirt:['#27466e','#9c3f4a','#2f6f6a'],pants:null,style:'shirt',hat:'swimCap',bare:true},
 lifeguard:{shirt:'#d9573f',pants:'#c94a35',style:'shirt',hat:'cap',accessories:['whistle'],shorts:true},
 athlete:{shirt:['#2f5f9a','#c9473a'],pants:'#f0eee6',style:'striped-shirt',shorts:true},
 ballplayer:{shirt:['#f3f1ea','#3f5f8f'],pants:'#eeece4',style:'shirt',hat:'cap',capColor:'#27406b',accessories:['mitt']},
 runner:{shirt:['#4f7f9c','#c98a9a','#5f8f7d','#d28a4e','#8e7cc3'],pants:['#2b3640','#3a3f52'],style:'shirt',shorts:true,accessories:['watch']},
 bather:{shirt:['#e4c06a','#5f7f9f'],pants:['#e4c06a','#5f7f9f'],style:'shirt',hat:'towelHat'},
 martial:{shirt:'#f6f5f0',pants:'#f6f5f0',style:'dobok',accessories:['belt']},
 caddie:{shirt:'#e6dcc4',pants:'#7a6f60',style:'vest',hat:'sunhat',accessories:['gloves']},
 farmer:{shirt:['#6f8f5a','#8a7a4f'],pants:'#4f5a64',style:'coveralls',hat:'sunhat',accessories:['gloves']},
 skier:{shirt:['#3f77b5','#c9573f','#4f8f7a'],pants:'#2f3840',style:'parka',hat:'beanie',accessories:['gloves']},
 croupier:{shirt:'#3a3a40',pants:'#26282b',style:'waistcoat',accessories:['bowtie']},
 driver:{shirt:'#5b6f86',pants:'#39434c',style:'vest',hat:'cap',accessories:['lanyard']},
 parader:{shirt:['#d84f86','#7a5bbf'],pants:'#f6efd6',style:'jacket',hat:'bellCap',capColor:'#d84f86',accessories:['bowtie']},
};
const among=(value,n)=>Array.isArray(value)?value[n%value.length]:value;
export function peopleAppearance(role,{variant=0,look=0,pose='stand',glasses,hairstyle,palette}={}){
 const n=Math.abs(variant|0),accessories=[];
 let shirt=colors[role]||colors.customer,pants='#354650',style='shirt',hat=null;
 if(['teacher','librarian','designer'].includes(role))style=n%2?'cardigan':'waistcoat';
 if(['office','banker','presenter','lecturer','receptionist','concierge','performer'].includes(role))style='jacket';
 if(['nurse','caregiver','dentist'].includes(role))style='scrubs';
 if(['doctor','researcher','pharmacist'].includes(role)){style='coat';accessories.push('badge');}
 if(['barista','chef','baker','waiter','retailer','housekeeper','artist'].includes(role))style='apron';
 if(['worker','inspector','courier','guide','gardener'].includes(role))style='vest';
 if(['mechanic','cleaner'].includes(role))style='coveralls';
 if(['technician','electrician'].includes(role)){style='coveralls';hat='hardhat';accessories.push('goggles','toolbelt','gloves','badge');}
 if(['laundry','coatkeeper'].includes(role)){style='apron';hat=role==='laundry'?'cap':null;accessories.push('lanyard');}
 if(role==='coldstore'){style=palette==='wide'?'parka':'jacket';hat=palette==='wide'?'beanie':'cap';accessories.push('gloves','badge');}
 // 자리에서 일하거나 쉬는 사람은 안전모를 쓰지 않는다 — 관제 요원 · 작업복 차림의 생산직 · 수술 의료진 · 방진복 · 테마파크 직원
 if(role==='operator')accessories.push('lanyard','headset');
 if(role==='crew'){style='coveralls';accessories.push('badge');}
 if(role==='surgeon'){style='surgical';pants=shirt;hat='nurseCap';accessories.push('mask','gloves');}
 if(role==='cleanroom'){style='cleansuit';pants=shirt;hat='hood';accessories.push('mask','gloves');}
 if(role==='athlete'){style='striped-shirt';pants='#eceae2';}
 if(role==='parkcrew'){hat='cap';accessories.push('lanyard');pants='#4a5058';}
 if(['customer','shopper','student'].includes(role)){shirt=['#d5a94f','#b87663','#6c9299','#927c9f','#9caa7c','#c6a17c'][n%6];style=['cardigan','hoodie','striped-shirt'][n%3];pants=['#455968','#645652','#4c6059'][n%3];
  if(palette==='wide'){shirt=WIDE[(n*5+(n>>2))%WIDE.length];style=['cardigan','hoodie','striped-shirt','shirt'][(n>>1)%4];pants=['#455968','#645652','#4c6059','#39434c','#7a6f60'][(n*3)%5];}}
 if(palette==='wide'&&role==='office'){shirt=BUSINESS[(n*3)%BUSINESS.length];style=['jacket','shirt','cardigan','jacket'][(n>>1)%4];pants=['#354650','#4a4440','#3d4a44'][n%3];}
 if(role==='senior'){shirt=['#8c7b8f','#7f8f74','#a57f66','#6f8596'][n%4];style=['cardigan','waistcoat','shirt'][n%3];pants=['#5d5750','#4a5058'][n%2];}
 if(role==='soldier'){style='coveralls';hat=n%2&&palette!=='wide'?'cap':null;pants='#5b6249';accessories.push('watch');}
 if(role==='patient'){style='gown';pants=shirt;accessories.push('wristband');}
 if(role==='doctor')accessories.push('stethoscope');
 if(role==='nurse'&&palette!=='wide')hat='nurseCap'; // 병동 간호사는 모자를 쓰지 않는다 — 수술모로 읽힌다(독립 검토 2026-12-28)
 // 청록 옷 한 벌을 간호사 · 트레이너 · 세탁 직원이 함께 입으면 옷만으로 누구인지 알 수 없다 — 새 자세에서는 직종마다 색을 나눈다
 if(palette==='wide'){if(role==='nurse'){shirt=['#6db3b5','#8fb3d6','#5f9ea8'][n%3];pants=shirt;accessories.push('badge');}if(role==='trainer')shirt=['#3d4852','#e6e3da','#4f8f7a'][n%3];if(role==='laundry')shirt='#a9927a';if(role==='caregiver'){shirt=['#c79ab0','#b8a2c9'][n%2];pants=shirt;}}
 if(role==='chef')hat='toque';
 if(role==='baker')hat='bakerCap';
 if(['barista','courier','cleaner'].includes(role))hat='cap';
 if(['worker','inspector'].includes(role)){hat='hardhat';accessories.push('goggles','toolbelt','gloves');}
 if(role==='security'){hat='peakedCap';accessories.push('badge','tie');}
 if(role==='concierge'){hat='bellCap';accessories.push('tie');}
 if(role==='artist'){hat='beret';accessories.push('pencil');}
 if(role==='gardener'){hat='sunhat';accessories.push('gloves','toolbelt');}
 if(role==='mechanic')accessories.push('goggles','toolbelt','gloves');
 if(role==='researcher')accessories.push('goggles','gloves');
 if(role==='dentist')accessories.push('mask');
 if(role==='trainer'){hat=palette==='wide'?(n%2?null:'headband'):n%2?'cap':'headband';accessories.push('whistle','watch');} // 붉은 티에 챙 모자는 택배 기사로 읽힌다
 if(role==='waiter'||role==='performer')accessories.push('bowtie');
 if(role==='receptionist')accessories.push('scarf');
 if(['banker','office','presenter','lecturer'].includes(role))accessories.push('tie');
 if(['teacher','librarian','designer','clerk','guide','retailer','nurse','caregiver','housekeeper','courier'].includes(role))accessories.push('lanyard');
 const uniform=role==='athlete'&&palette!=='wide'?null:UNIFORMS[role]; // 예전 연출의 선수는 그대로
 if(uniform){const k=n*5+(n>>2);shirt=among(uniform.shirt,k);pants=uniform.pants===null?skin[n%skin.length]:among(uniform.pants,k)||pants;style=among(uniform.style,k);hat=uniform.hat||null;accessories.push(...(uniform.accessories||[]));}
 if(glasses??(uniform?uniform.glasses:['doctor','teacher','lecturer','librarian','pharmacist','designer','banker'].includes(role)||n%4===1))if(!accessories.includes('goggles'))accessories.push('glasses');
 if(hat)accessories.push(hat);
 const clothing={shirt:'셔츠',cardigan:'가디건',waistcoat:'조끼와 셔츠',jacket:'재킷과 셔츠',scrubs:'스크럽 유니폼',coat:'긴 실험·진료 가운',apron:'포켓 앞치마',vest:'작업·안내 조끼',coveralls:'포켓 작업복',gown:'줄무늬 환자복',hoodie:'후드 상의','striped-shirt':'줄무늬 상의',surgical:'수술 가운',cleansuit:'방진복',parka:'누빔 방한복',robe:'긴 예복',dress:'웨딩드레스',turnout:'방화복',dobok:'도복'}[style];
 const young=palette==='wide'&&['student','soldier','performer','barista','parkcrew','crew','athlete'].includes(role),dark=hair.filter(c=>c!=='#b9b6aa'); // 학생 · 장병은 흰머리가 없다
 return {role,variant:n,pose,shirt,pants,skin:skin[n%skin.length],hair:uniform?.bald?skin[n%skin.length]:role==='senior'?['#b9b6aa','#d3d0c6','#8f8c84'][n%3]:palette==='wide'||young?dark[n%dark.length]:hair[n%hair.length],hairstyle:hairstyle||(role==='soldier'||uniform?.bald?'short':uniform?.hair?among(uniform.hair,n+look):['short','bob','bun','curly','braid','ponytail'][(n+look)%6]),style,hat,...(uniform?.bare?{bare:true}:{}),...(uniform?.shorts?{shorts:true}:{}),...(uniform?.kid?{kid:true}:{}),accessories,accessoryLabels:accessories.map(a=>label[a]),wardrobe:[clothing],cues:[clothing,...accessories.map(a=>label[a])]};
}
export function peopleCostumeParts(profile,{B,S,C,segment,head,chest,hip,right,upright=false,neat=false}){
 const {role,style,shirt,hair,hairstyle,accessories:acc,hat}=profile,out=[];
 const add=(type,...parts)=>out.push(...parts.map(p=>({...p,accessoryType:type})));
 const cloth=(...p)=>out.push(...p.map(p=>({...p,clothingType:style})));
 const fine=(x,y,z,w,h,d,m)=>B(x,y,z,w,h,d,m,{cornerRadius:.002});
 const ring=(x,y,z,rx,ry,r,m)=>({shape:'torus',position:[x,y,z],size:[rx,ry,r],material:m});
 // Hair silhouettes vary independently of profession; hats keep their occupational shape.
 if(!hat&&hairstyle==='bob')add('hair',S(-.08,head-.015,-.02,.038,.125,.08,hair),S(.08,head-.015,-.02,.038,.125,.08,hair),B(0,head-.04,-.074,.17,.17,.045,hair));
 if(!hat&&hairstyle==='bun')add('hair',S(0,head+.065,-.105,.065,.065,.055,hair));
 if(!hat&&hairstyle==='ponytail')add('hair',S(0,head-.06,-.11,.042,.13,.04,hair));
 if(!hat&&hairstyle==='braid')for(let i=0;i<4;i++)add('hair',S(i%2?.012:-.012,head-.015-i*.047,-.105,.032,.036,.032,hair));
 if(!hat&&hairstyle==='curly')for(const x of [-.062,0,.062])for(const z of [-.05,.025])add('hair',S(x,head+.09,z,.047,.045,.045,hair));
 if(['jacket','cardigan','waistcoat','coat'].includes(style)){
  cloth(neat?B(0,chest+.145,.123,.13,.17,.014,'#f1eee6'):B(0,chest+.08,.123,.16,.3,.014,'#eeeae0'),B(-.1,chest+.105,.139,.09,.23,.02,shirt,{rotate:[0,0,.24]}),B(.1,chest+.105,.139,.09,.23,.02,shirt,{rotate:[0,0,-.24]}));
  for(const yy of [chest,chest-.07,chest-.14])cloth(S(0,yy,.146,.009,.009,.005,'#cec4b0'));
 }
 if(style==='coat'){
  cloth(B(-.145,chest-.15,.025,.06,.58,.25,shirt),B(.145,chest-.15,.025,.06,.58,.25,shirt),B(-.105,chest-.14,.145,.09,.085,.012,'#dce2d9'));
  if(role==='doctor')cloth(B(0,chest+.07,.146,.07,.18,.016,'#529396'));
  if(role==='pharmacist')cloth(B(-.095,chest+.13,.153,.065,.045,.012,'#5b9a66'));
 }
 if(style==='hoodie')cloth(S(0,chest+.2,-.09,.18,.095,.09,shirt),B(0,chest-.12,.13,.21,.075,.014,'#e4d9c2'),fine(-.035,chest+.1,.137,.009,.16,.009,'#e9e1ce'),fine(.035,chest+.1,.137,.009,.16,.009,'#e9e1ce'));
 if(style==='striped-shirt')for(const yy of [-.13,-.04,.05,.14])cloth(B(0,chest+yy,.121,.32,.018,.01,'#e8e2d4'));
 if(style==='scrubs'||style==='coveralls')cloth(B(0,chest+.18,.124,.09,.07,.012,'#e1e4d9',{rotate:[0,0,Math.PI/4]}),B(-.095,chest-.06,.126,.085,.09,.012,'#b5cfcb'),fine(0,chest-.02,.132,.012,.33,.008,'#d6d6bf'));
 if(style==='apron'){
  const apron=role==='barista'?'#60442e':role==='artist'?'#6d888b':role==='retailer'?'#3f6851':role==='baker'?'#b28c68':'#b8aa90';
  cloth(B(0,chest-.15,.138,.31,.48,.025,apron),B(0,chest+.09,.136,.14,.18,.022,apron),B(0,chest-.18,.155,.22,.11,.014,'#d3bd99'),fine(0,chest-.18,.165,.01,.1,.004,apron));
  for(const sx of [-1,1])cloth(segment([sx*.055,chest+.18,.12],[sx*.13,chest+.22,-.06],.014,apron));
  if(role==='artist')for(const [x,m]of [[-.07,'#b97b56'],[.02,'#d9b94c'],[.09,'#668f77']])cloth(S(x,chest-.12,.168,.025,.035,.007,m));
 }
 if(style==='vest'){
  const vest=role==='police'?'#27384d':role==='driver'?'#39434c':shirt;
  for(const sx of [-1,1])cloth(B(sx*.125,chest,.128,.07,.43,.023,vest),B(sx*.115,chest-.1,.147,.08,.09,.012,'#d9d1b2'));
  if(['worker','inspector','courier'].includes(role))for(const yy of [chest-.08,chest+.03])cloth(fine(0,yy,.157,.36,.028,.008,'#f3f0c5'));
 }
 if(['technician','electrician'].includes(role))for(const yy of [chest-.08,chest+.03])cloth(fine(0,yy,.157,.36,.028,.008,'#f3f0c5'));
 if(role==='coldstore')for(const yy of [-.14,-.04,.06,.16])cloth(fine(0,chest+yy,.151,.32,.012,.012,'#a7b8c6'));
 if(style==='surgical')cloth(B(0,chest-.19,.128,.34,.62,.022,shirt),B(0,chest+.03,.142,.3,.02,.008,'#4f8c82'),B(0,chest+.2,.115,.16,.05,.03,'#4f8c82'));
 if(style==='cleansuit')cloth(fine(0,chest-.02,.127,.012,.42,.008,'#c3d0d4'),B(-.09,chest+.07,.126,.07,.05,.01,'#dbe5e8'),B(0,chest+.215,0,.24,.07,.2,shirt));
 if(style==='parka'){for(const yy of [-.17,-.07,.03,.13])cloth(fine(0,chest+yy,.128,.36,.014,.012,'#4d6780'));cloth(fine(0,chest-.02,.133,.014,.42,.008,'#d9dcd2'),S(0,chest+.21,-.03,.17,.075,.13,'#cfc4ac'));}
 // 긴 예복 · 드레스 — 서 있을 때만 발목까지 내려온다(앉으면 의자를 뚫고 나온다)
 if(style==='robe'){cloth(B(0,chest+.17,.118,.13,.12,.014,role==='judge'?'#8a2f3a':'#eee9dc'),B(-.105,chest-.01,.122,.05,.44,.012,role==='monk'?'#a4663f':role==='judge'?'#8a2f3a':'#e6dfcb'));
  if(role==='monk')cloth(segment([-.17,chest+.2,.1],[.15,chest-.18,.13],.03,'#a4663f'));
  if(upright)cloth(C(0,hip-.36,0,.24,.76,shirt,{top:.72}),C(0,hip-.735,0,.246,.02,role==='judge'?'#8a2f3a':'#d9d2c0'));}
 if(style==='dress'){cloth(B(0,chest-.02,.12,.24,.012,.012,'#e6dccb'),C(0,hip+.05,0,.18,.03,'#e6dccb'));if(upright)cloth(C(0,hip-.4,-.05,.42,.86,shirt,{top:.38}),C(0,hip-.815,-.05,.428,.025,'#efe8da'));}
 if(style==='turnout'){for(const yy of [-.17,-.02])cloth(fine(0,chest+yy,.121,.365,.034,.012,'#e6d94a'),fine(0,chest+yy,.127,.365,.012,.008,'#e9ebe6'));cloth(B(0,chest-.03,.123,.03,.42,.014,'#3a3f45'),B(0,hip-.02,0,.375,.16,.27,shirt,{cornerRadius:.03}),fine(0,hip-.08,.138,.37,.03,.008,'#e6d94a'));}
 if(style==='dobok')cloth(segment([-.1,chest+.2,.12],[.05,chest-.05,.13],.014,'#2f3640'),segment([.1,chest+.2,.12],[-.05,chest-.05,.13],.014,'#2f3640'),B(0,hip-.02,.01,.36,.17,.27,shirt,{cornerRadius:.03}));
 if(style==='gown')for(const yy of [-.13,-.03,.07,.17])cloth(B(0,chest+yy,.122,.33,.012,.009,'#739ca8'));
 if(acc.includes('glasses')||acc.includes('goggles')){
  const goggles=acc.includes('goggles'),m=goggles?'#a6ced0':'#394542',r=goggles?.008:.004;
  add(goggles?'goggles':'glasses',ring(-.043,head+.018,.101,.035,.028,r,m),ring(.043,head+.018,.101,.035,.028,r,m),fine(0,head+.02,.104,.018,.007,.008,m),segment([-.08,head+.018,.1],[-.096,head+.025,-.02],.004,m),segment([.08,head+.018,.1],[.096,head+.025,-.02],.004,m));
  if(goggles)add('goggles',fine(0,head+.02,-.091,.16,.022,.01,'#687c7d'));
 }
 if(acc.includes('stethoscope'))add('stethoscope',segment([-.07,chest+.18,.15],[-.1,chest-.02,.16],.009,'#334b50'),segment([.07,chest+.18,.15],[.1,chest-.02,.16],.009,'#334b50'),segment([-.1,chest-.02,.16],[0,chest-.09,.16],.009,'#334b50'),segment([.1,chest-.02,.16],[0,chest-.09,.16],.009,'#334b50'),C(0,chest-.09,.177,.025,.012,'silver',{rotate:[Math.PI/2,0,0]}));
 if(acc.includes('badge'))add('badge',B(.1,chest+.08,.163,.055,.07,.009,'#f7f2e6'),fine(.1,chest+.098,.17,.043,.014,.005,'#528392'));
 if(acc.includes('lanyard'))add('lanyard',segment([-.065,chest+.21,.133],[0,chest-.02,.158],.007,'#bba970'),segment([.065,chest+.21,.133],[0,chest-.02,.158],.007,'#bba970'),B(0,chest-.055,.16,.065,.08,.012,'#f4eee0'),fine(0,chest-.043,.168,.049,.018,.005,'#587e8d'));
 if(acc.includes('tie'))add('tie',B(0,chest+.02,.166,.035,.25,.014,role==='security'?'#25344a':'#b38b5a'),S(0,chest+.16,.169,.026,.024,.012,'#b38b5a'));
 if(acc.includes('bowtie'))add('bowtie',B(-.032,chest+.16,.151,.055,.04,.016,'#554d44',{rotate:[0,0,-.25]}),B(.032,chest+.16,.151,.055,.04,.016,'#554d44',{rotate:[0,0,.25]}));
 if(acc.includes('scarf'))add('scarf',B(0,chest+.205,.11,.22,.05,.07,'#c99b68'),B(.06,chest+.13,.15,.065,.15,.02,'#c99b68',{rotate:[0,0,-.35]}));
 if(acc.includes('mask'))add('mask',B(0,head-.045,.09,.15,.075,.03,'#a1c8c8'),segment([-.078,head-.025,.1],[-.095,head-.01,-.01],.003,'#e1e6dc'),segment([.078,head-.025,.1],[.095,head-.01,-.01],.003,'#e1e6dc'));
 if(acc.includes('toolbelt'))add('toolbelt',B(0,hip+.035,.01,.36,.055,.28,'#685442'),B(-.16,hip-.04,.16,.1,.14,.08,'#967957'),B(.17,hip-.035,.13,.1,.14,.075,'#967957'),segment([.18,hip-.08,.18],[.18,hip+.13,.18],.012,'#788b8b'),B(.18,hip+.12,.18,.11,.035,.035,'#788b8b'));
 if(acc.includes('whistle'))add('whistle',segment([-.07,chest+.2,.13],[0,chest-.04,.15],.005,'#d6c797'),segment([.07,chest+.2,.13],[0,chest-.04,.15],.005,'#d6c797'),B(0,chest-.055,.16,.026,.035,.02,'silver'));
 if(acc.includes('watch')||acc.includes('wristband'))add(acc.includes('watch')?'watch':'wristband',B(right[1][0],right[1][1]-.034,right[1][2],.074,.02,.067,role==='patient'?'#f3eee2':'#465966'));
 if(acc.includes('belt'))add('belt',B(0,chest-.19,.01,.372,.045,.262,['#2f3640','#3f6fae','#c9573f','#d9b94c'][profile.variant%4]),segment([-.03,chest-.2,.14],[-.07,chest-.36,.15],.014,['#2f3640','#3f6fae','#c9573f','#d9b94c'][profile.variant%4]),segment([.03,chest-.2,.14],[.06,chest-.35,.15],.014,['#2f3640','#3f6fae','#c9573f','#d9b94c'][profile.variant%4]));
 if(acc.includes('stole'))add('stole',...[-1,1].map(sx=>B(sx*.085,chest-.03,.128,.05,.46,.012,'#7d8f5e')),S(0,chest+.2,-.06,.15,.04,.08,'#7d8f5e'));
 if(acc.includes('epaulettes'))add('epaulettes',...[-1,1].map(sx=>B(sx*.165,chest+.222,0,.075,.014,.06,'#26313f')),...[-1,1].map(sx=>fine(sx*.165,chest+.232,.014,.06,.004,.01,'#d8b75c')));
 if(acc.includes('armband'))add('armband',B(-.19,chest+.05,0,.05,.05,.13,'#e9e6dc'));
 if(acc.includes('schoolbag')){const m=['#c9473a','#3f6fae','#5f8f5a','#e0a63f'][(profile.variant||0)%4];add('schoolbag',B(0,chest+.02,-.2,.27,.34,.15,m,{cornerRadius:.05}),B(0,chest-.06,-.285,.2,.14,.03,'#f2ead8',{cornerRadius:.015}),...[-1,1].map(s=>B(s*.105,chest+.08,.125,.035,.28,.014,m,{cornerRadius:.006})));}
 if(acc.includes('bouquet'))add('bouquet',S(0,chest-.2,.25,.085,.075,.075,'#f3e6e8'),...[[-.045,.03,'#e6b9c3'],[.04,.035,'#f6efe2'],[0,.055,'#d99aa8'],[.05,-.015,'#e6b9c3'],[-.05,-.02,'#f6efe2']].map(([x,y,m])=>S(x,chest-.2+y,.3,.03,.028,.026,m)),C(0,chest-.3,.23,.016,.12,'#6f8f5a'));
 if(acc.includes('pencil'))add('pencil',segment([.1,head-.04,.015],[.1,head+.09,.025],.006,'#d5b05f'));
 if(hat==='hardhat')add(hat,S(0,head+.11,0,.119,.075,.113,role==='worker'?'#edb03f':'#e7ece3'),C(0,head+.095,0,.137,.018,role==='worker'?'#edb03f':'#e7ece3'),fine(0,head+.174,0,.018,.02,.15,'#d7d4b6'));
 if(hat==='toque'||hat==='bakerCap')add(hat,C(0,head+.125,0,.105,.05,'#f6f0df'),S(0,head+(hat==='toque'?.235:.17),0,.125,hat==='toque'?.12:.065,.112,'#f6f0df'));
 if(hat==='nurseCap')add(hat,S(0,head+.105,0,.105,.047,.095,'#6caaa8'),B(0,head+.106,.083,.11,.032,.012,'#e3ebe3'));
 if(['cap','peakedCap'].includes(hat)){const cap=UNIFORMS[role]?.capColor||shirt;add(hat,S(0,head+.09,-.005,.105,.055,.097,cap),B(0,head+.085,.105,.17,.018,.13,cap));}
 if(hat==='bellCap')add(hat,C(0,head+.12,0,.102,.08,profile.capColor||'#344c6d'),C(0,head+.16,0,.104,.013,'#c6aa68'),fine(0,head+.115,.104,.028,.035,.012,'#c6aa68'));
 if(hat==='beret')add(hat,S(-.026,head+.11,0,.13,.046,.108,'#53666b'),C(-.026,head+.16,0,.009,.025,'#53666b'));
 if(hat==='sunhat')add(hat,C(0,head+.09,0,.185,.022,'#bea570'),S(0,head+.13,-.01,.105,.065,.095,'#c5ac79'),C(0,head+.106,0,.108,.023,'#6d7958'));
 if(hat==='hood')add(hat,S(0,head+.015,-.022,.122,.158,.112,shirt),B(0,head+.115,.05,.17,.05,.07,shirt),B(0,head-.12,.0,.2,.07,.17,shirt));
 if(hat==='beanie')add(hat,S(0,head+.09,-.005,.107,.08,.1,'#8a4f45'),C(0,head+.062,0,.104,.045,'#a5655a'));
 if(acc.includes('headset'))add('headset',ring(0,head+.03,0,.108,.118,.009,'#2b3439'),...[-1,1].map(s=>S(s*.1,head,0,.018,.034,.03,'#2b3439')),segment([-.1,head-.02,.02],[-.04,head-.07,.12],.005,'#2b3439'));
 if(hat==='fireHelmet')add(hat,S(0,head+.095,-.005,.128,.088,.128,'#e6d23f'),C(0,head+.075,0,.15,.02,'#e6d23f'),B(0,head+.13,.0,.02,.075,.24,'#c9b52f',{cornerRadius:.006}),B(0,head+.115,.125,.07,.06,.016,'#c8cdd0'),B(0,head-.03,-.095,.2,.13,.02,'#4a4f55'));
 if(hat==='captainCap')add(hat,C(0,head+.125,0,.125,.045,'#f4f4f1'),C(0,head+.09,0,.1,.04,'#26313f'),B(0,head+.075,.105,.16,.014,.09,'#1d232b'),fine(0,head+.098,.1,.03,.026,.012,'#d8b75c'));
 if(hat==='veil')add(hat,S(0,head+.1,-.02,.085,.05,.08,hair),B(0,head-.14,-.13,.26,.52,.014,'#f8f5ee',{rotate:[.12,0,0]}),...[-.05,0,.05].map(x=>S(x,head+.12,.03,.022,.018,.02,'#f6efe2')));
 if(hat==='towelHat')add(hat,C(0,head+.075,0,.103,.055,'#f1ece2'),...[-1,1].flatMap(s=>[S(s*.115,head+.06,0,.05,.045,.045,'#f1ece2'),S(s*.125,head+.06,.012,.026,.024,.04,'#dcd3c4')]));
 if(hat==='swimCap')add(hat,S(0,head+.06,-.008,.1,.085,.096,['#e9edf0','#3f77b5','#d9b94c'][profile.variant%3]),...[-1,1].map(s=>S(s*.036,head+.012,.092,.026,.016,.012,'#2b3a48')));
 if(hat==='headband')add(hat,C(0,head+.065,0,.099,.035,'#dbcba7'));
 return out;
}
