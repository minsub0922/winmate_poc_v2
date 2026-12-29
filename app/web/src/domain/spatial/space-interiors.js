// 공간별 인테리어 — 벽과 바닥의 마감. 공간 성격마다 하나씩 따로 있다: 벽의 색조와 마감(도장 · 타일 · 루버 · 패널 …), 징두리(벽 아랫단), 포인트 벽, 바닥재.
//   튀지 않게: 벽은 모두 밝고 채도가 낮다. 차이는 색조 한 걸음, 아랫단 한 줄, 뒷벽 한 면, 바닥재의 결로 준다.
//   함께 보이는 공간(한 지도 · 한 업종의 공간들)은 서로 달라야 한다 — 병실 · 로비 · 진료실이 같은 벽이면 방이 아니라 가구로만 구분된다.
//   wall   [마감, 색]            paint · tile · subway · slat · panel · concrete · brick · acoustic · stripe · stone · mirror
//   dado   [마감, 색, 높이 m]     paint · wood · tile · subway · panel   (없으면 걸레받이만 두른다)
//   accent [마감, 색]            뒷벽 한 면만 다르게(포인트 벽) — 안내대 뒤 루버, 침대 머리맡 패브릭, 거실 아트월
//   floor  [바닥재, 색]           plank · tile · tile-small · carpet · carpet-tile · terrazzo · vinyl · concrete · epoxy · rubber · raised · marble · paver · asphalt · grass · deck
//   색은 공간 스타일(STYLES)의 벽 · 바닥 색 쪽으로 조금 당겨 쓴다(render-three.js) — 스타일을 바꾸면 전체 색조가 함께 따라간다.
import {PACK_INTERIORS} from './plans/packs.js';
const I=(wall,floor,dado,accent)=>({wall,floor,...(dado?{dado}:{}),...(accent?{accent}:{})});
// 벽의 색조 — 밝고 채도가 낮은 파스텔. 서로 ΔE 12 안팎은 떨어져야 그늘진 왼쪽 벽에서도 다른 방으로 읽힌다(검사: tools/interior-felt.mjs · spatial-space-characters.mjs)
const WHITE='#f3f1ea',CREAM='#eedfc0',SAND='#e3d3b8',GREIGE='#d8cfbf',TAUPE='#d6c9bb',BLUSH='#ebcfc3',ROSE='#e6d3d8',PEACH='#f0d9c0',BUTTER='#f1e6bd',OLIVE='#dcdcc0',
 MINT='#c7e3d7',SAGE='#cfdfc5',TEAL='#c6dedd',SKY='#d2e0ec',SLATE='#bfccd8',INK='#aebbc7',LILAC='#d6d1e8',FOG='#cfd6da',STONE='#cbcbc4';
// 바닥 — 나무 · 타일 · 카펫 · 비닐
const OAK='#d8c3a2',HONEY='#cbae88',WALNUT='#b39272',ASH='#cdbfa9',MAPLE='#dcc195',TILE='#e2dfd6',TILE_COOL='#d3d9db',CARPET='#c5cbce',CARPET_WARM='#c5b8a6',CARPET_DARK='#a9b3ba',VINYL='#dcd7ca',VINYL_COOL='#d5d9da',TERRAZZO='#dcd9d0';
// 아랫단 · 포인트 벽 — 벽과 뚜렷이 다른 색, 나무
const WOOD='#b99a74',WOOD_LIGHT='#d3b991',WOOD_DARK='#a08263',SLAT='#cdb896',BLUE='#a9bccd',GREEN='#b3cdb0',AQUA='#b9d7d3';
export const INTERIORS={
 plain:I(['paint','#f1efe9'],['tile','#e6e3db']),
 // ── 집 ──
 home:I(['paint',WHITE],['plank',OAK]),
 'home-living':I(['paint',WHITE],['plank',OAK],null,['stone','#ddd6c8']),
 'home-bedroom':I(['paint',BLUSH],['plank',HONEY]),
 'dress-bedroom':I(['paint',ROSE],['plank',ASH],null,['stripe','#dcc6cc']),
 'home-entry':I(['panel',GREIGE],['tile',TILE],['wood',WOOD,.9]),
 'home-study':I(['paint',SAGE],['plank',OAK]),
 'studio-apt':I(['paint',FOG],['plank',ASH],null,['paint',INK]),
 'senior-room':I(['paint',CREAM],['plank',OAK],['wood',WOOD_LIGHT,.9]),
 'home-kitchen':I(['paint',WHITE],['tile-small','#d9d6cc'],['tile',AQUA,1.25]),
 'dining-kitchen':I(['paint',CREAM],['plank',HONEY],null,['slat',SLAT]),
 pantry:I(['paint',MINT],['vinyl',VINYL_COOL],['subway','#f3f1ea',1.25]),
 // ── 세탁 · 설비 ──
 laundry:I(['tile','#dfeaec'],['tile-small','#cbd3d6']),
 'coin-laundry':I(['paint',WHITE],['terrazzo','#d3d6d3'],['tile','#aecbdd',1.2]),
 'laundromat-wait':I(['paint',CREAM],['vinyl',VINYL],['wood',WOOD_LIGHT,.9]),
 'laundry-pay':I(['panel',FOG],['terrazzo','#d3d6d3']),
 'linen-room':I(['tile','#f0e8c9'],['epoxy','#c9cfc9']),
 'garment-care':I(['stripe','#e9d6cc'],['carpet','#c3b3a3']),
 utility:I(['concrete','#c3c3bc'],['concrete','#96968f'],['paint','#8e989c',1]),
 'home-unit':I(['paint',FOG],['concrete','#c3c4c0']),
 'telecom-room':I(['panel',SLATE],['raised','#b9c0c7']),
 'machine-hall':I(['concrete','#bdbdb6'],['epoxy','#b3c0b7']), // 실내에 둔 옥상 설비(기계실 · 옥상)
 // ── 숙박 ──
 hotel:I(['stripe','#eadfcd'],['carpet','#cbbfae'],null,['acoustic','#c9b29a']),
 suite:I(['slat','#d6c5ab'],['carpet','#a9a49b']),
 'vip-lounge':I(['paint','#cbbba8'],['carpet',CARPET_WARM],null,['slat',SLAT]),
 'pb-lounge':I(['slat','#cfbfa8'],['carpet','#b3a898'],['wood',WOOD_DARK,1]),
 'lobby-premium':I(['stone','#e6e0d3'],['marble','#e7e3da']),
 banquet:I(['stripe','#e9d9cc'],['carpet','#c5b3a1'],['wood',WOOD_DARK,.9]),
 'kiosk-zone':I(['paint',CREAM],['tile',TILE],null,['slat',SLAT]),
 dorm:I(['paint',WHITE],['plank',OAK],['paint',GREEN,.9]),
 military:I(['paint',OLIVE],['vinyl','#d5d0be'],['paint','#b3b890',1]),
 'mess-gym':I(['paint','#eef1f0'],['rubber','#b3b6a8'],['panel','#a9af8c',1.1]),
 // ── 의료 · 돌봄 — 환자가 머무는 방은 따뜻하게, 여럿이 드나드는 곳은 돌 · 테라조, 직원 공간은 사무실처럼, 진료 · 처치는 민트 ──
 ward:I(['paint',CREAM],['plank','#dccbaf'],['wood',WOOD_LIGHT,.9]),
 'care-room':I(['paint',PEACH],['plank',HONEY],['wood','#c2a37c',.9]),
 'treatment-room':I(['panel',MINT],['vinyl','#d5e2dc']),
 clinic:I(['paint',WHITE],['vinyl','#e0e6e3'],['panel','#b3d5c8',1]),
 'clinic-wait':I(['paint',WHITE],['terrazzo',TERRAZZO],['wood',WOOD_LIGHT,.9]),
 'hospital-front':I(['stone','#e7e4dc'],['marble','#e5e3db'],null,['slat','#d3c1a5']),
 'nursing-station':I(['paint',SKY],['terrazzo','#d3d6d6'],['paint',BLUE,1]),
 'medical-office':I(['paint',FOG],['carpet-tile','#c3c8ca']),
 operating:I(['panel','#bfdccf'],['epoxy','#b9d0c6']),
 rehab:I(['paint',SAGE],['vinyl','#cfdccb'],['wood','#c9ad8a',.9]),
 care:I(['paint',BLUSH],['vinyl','#e2d8c6'],['paint','#d3b0a3',.9]),
 'community-hall':I(['stripe','#ead9c0'],['carpet',CARPET_WARM],['wood',WOOD,1]),
 // ── 업무 ──
 office:I(['paint',WHITE],['carpet-tile',CARPET]),
 'private-office':I(['paint',GREIGE],['carpet',CARPET_WARM],['wood',WOOD,.9]),
 'back-office':I(['paint',SAGE],['vinyl','#d6d8d3'],['paint','#9ab894',.9]),
 'admin-office':I(['paint',SKY],['vinyl',VINYL_COOL],['wood',WOOD,1]),
 'owner-office':I(['paint',GREIGE],['plank',ASH]),
 'teachers-room':I(['paint',SAGE],['vinyl',VINYL]),
 'station-office':I(['panel',GREIGE],['carpet-tile','#b9c0c6'],['paint',BLUE,1]),
 'call-center':I(['paint',WHITE],['carpet-tile','#b9bccb'],null,['acoustic','#c5c0dd']),
 executive:I(['slat','#d6c4aa'],['carpet','#bdb6ab']),
 'ceo-office':I(['paint',SAND],['plank',WALNUT],null,['slat','#c9b494']),
 'director-office':I(['panel',TAUPE],['carpet','#bfb8ad'],['wood',WOOD_DARK,.9]),
 meeting:I(['paint',SKY],['carpet','#93a0aa'],null,['acoustic','#a3b8cb']),
 boardroom:I(['paint',SLATE],['carpet','#a9a6a0'],['wood',WOOD_DARK,1]),
 'briefing-room':I(['paint',BUTTER],['vinyl',VINYL_COOL],['paint',BLUE,1]),
 'consult-room':I(['paint',SAND],['carpet-tile','#c4bdb0'],['wood',WOOD,.9]),
 'training-room':I(['paint',WHITE],['carpet',CARPET_DARK],null,['acoustic','#a3b8cb']),
 'press-room':I(['paint',SLATE],['carpet','#aeb5bd'],null,['stripe','#a9bcd3']),
 lounge:I(['paint',SAGE],['plank',HONEY]),
 'office-cafe':I(['paint',WHITE],['plank',HONEY],null,['brick','#dfcdb8']),
 'study-lounge':I(['paint',PEACH],['plank',OAK],null,['brick','#e3cdb6']),
 'community-lounge':I(['paint',SAGE],['plank',OAK],['wood','#c2a783',.9]),
 lobby:I(['stone','#e7e5de'],['tile','#e2e1dc']),
 'elevator-hall':I(['stone','#d5d0c6'],['marble','#e4e0d7']),
 control:I(['acoustic','#bcc8d3'],['raised','#b3bbc3']),
 'ops-office':I(['stripe','#d9dfe6'],['carpet-tile','#a3aeb7'],['wood','#c2a680',.9]),
 'plant-control':I(['panel','#b9d6d5'],['raised','#bfc8c9']),
 'command-room':I(['acoustic',INK],['raised','#a7b0b9']),
 'dealing-room':I(['panel',SLATE],['raised','#aab2ba']),
 'sub-control':I(['acoustic',SLATE],['carpet','#aeb2b6'],['panel','#93a3b1',1]),
 'broadcast-room':I(['acoustic',TAUPE],['carpet',CARPET_WARM],['wood',WOOD,.9]),
 studio:I(['acoustic','#b9bbba'],['epoxy','#a5a8a8']),
 'live-studio':I(['acoustic',GREIGE],['plank','#c4ad8c'],null,['brick','#cdbba6']),
 'immersive-room':I(['acoustic','#a9a3c3'],['carpet','#a5a6b3']),
 // ── 제조 · 물류 ──
 factory:I(['panel','#e9ecea'],['epoxy','#a9c7b3']),
 'shipping-dock':I(['panel','#e6e8e4'],['concrete','#b9b7af'],['paint','#dccb8f',1]),
 cleanroom:I(['panel','#e3edf3'],['raised','#cfd9df'],['panel','#b3cbdf',1]),
 lab:I(['paint',MINT],['tile-small','#dfe3e2']),
 'art-storage':I(['panel',FOG],['concrete','#c9cac6']),
 cold:I(['panel','#e6eff2'],['concrete','#c9cccb']),
 'cold-warehouse':I(['stripe','#c9dbe6'],['epoxy','#aebcc5'],['panel','#8fa6ba',1]),
 // ── 교육 · 모임 ──
 school:I(['paint',WHITE],['vinyl',VINYL],['paint',GREEN,.9]),
 classroom:I(['paint',WHITE],['vinyl',VINYL],['paint',BLUE,.9]),
 'k12-class':I(['paint',CREAM],['plank',OAK],['paint',GREEN,.9]),
 'digital-class':I(['paint',WHITE],['carpet-tile','#c8cfc9'],null,['paint','#a3cbc7']),
 'computer-lab':I(['paint',SKY],['carpet-tile','#c3c9cc'],['panel','#9fb4c6',1]),
 'lecture-hall':I(['acoustic',SAND],['plank',HONEY],['wood','#b99a76',1]),
 'academy-front':I(['paint',WHITE],['tile',TILE],null,['paint','#b3cbe0']),
 library:I(['paint',SAGE],['carpet','#c5bfae'],['wood','#c2a680',1]),
 'study-room':I(['paint',CREAM],['carpet-tile','#c9c5b8'],null,['slat',SLAT]),
 'focus-room':I(['stripe',GREIGE],['carpet','#bdb3a5']),
 'print-corner':I(['paint',WHITE],['vinyl',VINYL_COOL],['panel','#b3c0c9',1]),
 hall:I(['slat','#d9c7ab'],['plank','#cfb593'],['wood',WOOD_DARK,1]),
 fellowship:I(['paint',BUTTER],['vinyl',VINYL],['wood','#bfa27e',.9]),
 worship:I(['paint',CREAM],['plank','#c4a57f'],['wood',WOOD_DARK,1.2]),
 'sports-hall':I(['paint',WHITE],['plank',MAPLE],['wood','#c9ad8a',1.2]),
 kids:I(['paint',BUTTER],['vinyl','#e7dfcb'],['paint','#efbf9f',.8]),
 // ── 식음 ──
 cafe:I(['brick','#e3d3bf'],['plank','#c9a983']),
 'cafe-counter':I(['paint',WHITE],['tile','#d9d0c0'],['wood','#b89a76',1]),
 'bakery-display':I(['tile','#efe6d2'],['tile','#dfd3bf']),
 'unmanned-cafe':I(['panel',GREIGE],['terrazzo','#d8d3c7']),
 'snack-zone':I(['paint',BUTTER],['terrazzo','#dcd6c8'],['tile','#e5c79f',1.1]),
 restaurant:I(['paint',SAND],['plank',WALNUT],['wood',WOOD_DARK,1]),
 'private-dining':I(['stripe','#e3d5c3'],['carpet','#b9a995'],['wood','#9c7f62',.9]),
 'breakfast-buffet':I(['paint',BUTTER],['tile','#dfd6c6'],['wood','#bfa381',.9]),
 pub:I(['brick','#d4bfa9'],['plank','#a98a6b']),
 canteen:I(['paint',PEACH],['terrazzo',TERRAZZO],['tile','#f3f1ea',1.2]),
 'food-court':I(['paint',WHITE],['terrazzo','#dbd5c8'],['tile','#e0b99a',1.2]),
 kitchen:I(['subway','#eef0ef'],['tile-small','#c3c5c1']),
 'bakery-kitchen':I(['subway','#ecefec'],['epoxy','#d3d2c9']),
 concession:I(['panel',WHITE],['terrazzo','#d6d4cc'],['paint','#d9b99a',1]),
 'souvenir-shop':I(['paint',PEACH],['plank','#d6c19f'],['wood',WOOD_LIGHT,.8]),
 // ── 판매 · 금융 · 공공 ──
 boutique:I(['paint','#f4f2ee'],['plank','#dccbb0']),
 'flagship-lobby':I(['stone','#e9e5dc'],['marble','#e6e2d9'],null,['slat',SLAT]),
 'fitting-room':I(['stripe',ROSE],['carpet','#cdbfb2']),
 'model-house':I(['panel',WHITE],['tile','#e6e4de'],null,['slat','#d3c0a2']),
 'design-consult':I(['paint',GREIGE],['tile','#ded8cc'],null,['brick','#dfcdb8']),
 showroom:I(['panel','#eef1f2'],['tile','#e3e5e4'],null,['paint','#b3cbe0']),
 'telco-store':I(['panel',WHITE],['tile','#e3e6e6'],null,['paint','#b3cbe0']),
 'telco-counter':I(['paint',SKY],['carpet-tile','#c8ced2'],['panel','#9fb4c6',1]),
 mart:I(['panel',WHITE],['vinyl','#e0ded5']),
 'mart-entrance':I(['paint',WHITE],['terrazzo','#dedcd3'],null,['panel','#b3d1b5']),
 'fresh-market':I(['tile','#dcebd9'],['tile','#dfe2dc']),
 'self-checkout':I(['paint',WHITE],['rubber','#c3c6c4'],['panel',BLUE,1]),
 'food-hall':I(['tile','#efe6d2'],['terrazzo','#ddd6c7']),
 'store-counter':I(['panel',WHITE],['tile','#e2e2dd'],null,['paint','#b3d1b5']),
 'cold-display':I(['panel',SKY],['vinyl','#dcdfdd']),
 'convenience-hall':I(['paint',WHITE],['vinyl','#e0ddd2'],['panel','#c9b99b',1]),
 mall:I(['stone','#ebe8e1'],['marble','#e8e5dd']),
 bank:I(['stone','#e7e1d5'],['marble','#e6e2d8'],['wood','#a88a6b',1]),
 'bank-wait':I(['paint',WHITE],['carpet','#aebfbd'],null,['slat',SLAT]),
 'bank-hall':I(['stone','#e6e1d6'],['marble','#e9e5dc'],null,['stone','#cfc7b8']),
 'bank-branch':I(['panel',WHITE],['tile','#e3dfd4'],null,['paint','#b3cbe0']),
 'atm-zone':I(['panel',FOG],['terrazzo','#d5d5cf']),
 public:I(['paint',WHITE],['tile','#dcdcd6'],['wood',WOOD_LIGHT,1]),
 'ticket-hall':I(['panel',SKY],['tile','#dfe0dc'],['paint','#9fb2c4',1]),
 'ticket-lobby':I(['acoustic',ROSE],['carpet','#bdb6b1'],null,['stripe','#d3bcc3']),
 'unmanned-entry':I(['paint',CREAM],['vinyl','#dcd6c8'],['wood',WOOD_LIGHT,.9]),
 'info-desk':I(['paint',WHITE],['terrazzo','#dad7cd'],null,['slat',SLAT]),
 transit:I(['tile','#e3e8e8'],['terrazzo','#cbcbc6']),
 'subway-passage':I(['tile','#ebe6d6'],['terrazzo','#d0cfc8'],['tile','#b3cbd9',1]),
 'airport-arrival':I(['panel',WHITE],['marble','#e4e5e2']),
 'transit-hall':I(['stone','#e7e6e0'],['tile','#dfdfda']),
 'ride-queue':I(['brick','#dcc9b3'],['concrete','#cfcbc0'],['wood','#b3946f',1]),
 // ── 여가 ──
 theatre:I(['acoustic','#bfb3bd'],['carpet','#a3959f']),
 'show-hall':I(['acoustic','#d3c9e0'],['carpet','#b3afad']),
 skybox:I(['slat','#c9b8a0'],['carpet','#b3ab9f']),
 gym:I(['paint',WHITE],['rubber','#b3b8b7'],['panel',BLUE,1.1]),
 'gx-studio':I(['paint',WHITE],['rubber','#b9bdbc'],null,['mirror','#cfdbe2']),
 'locker-room':I(['tile','#dbe9ea'],['tile-small','#cdd4d3']),
 'gym-front':I(['paint',CREAM],['plank','#cdb793'],null,['slat',SLAT]),
 'golf-play':I(['acoustic','#ccd8c8'],['carpet','#b3c0ad']),
 spa:I(['tile','#e3e6dd'],['plank','#c7ab86']),
 'golf-front':I(['paint',SAND],['carpet','#bfb6a6'],['wood','#b3956f',.9]),
 salon:I(['paint',BLUSH],['tile','#e5ddd0'],['paint','#d3b0a3',.9]),
 'salon-front':I(['paint',WHITE],['plank','#cfb693'],null,['slat','#cfb596']),
 'dressing-room':I(['paint',ROSE],['plank','#cdb89a'],['panel','#c3a3ac',1]),
 pc:I(['acoustic','#b9bccd'],['carpet-tile','#9fa5b3']),
 gallery:I(['paint','#f6f5f2'],['plank','#c9b594']),
 'docent-desk':I(['paint',GREIGE],['carpet','#bdb7ab']),
 // ── 같은 성격의 공간이 한 지도에 둘일 때 둘째가 쓰는 마감(interiorOf 의 nth) ──
 'meeting-alt':I(['paint',WHITE],['carpet-tile','#c3c9c0'],null,['acoustic','#a3cbc7']),
 'kitchen-alt':I(['tile','#eef0ee'],['epoxy','#cfd3cf']),
 'showroom-alt':I(['panel',WHITE],['carpet-tile',CARPET],null,['paint','#b3d1b5']),
 'telco-store-alt':I(['panel',WHITE],['carpet-tile',CARPET],null,['paint','#b3d1b5']),
 // ── 바깥 — 벽이 없다 ──
 paved:I(null,['paver','#c9c8c1']),road:I(null,['asphalt','#b7b8b6']),green:I(null,['grass','#aebf9d']),deck:I(null,['deck','#c7ad8b']),roof:I(null,['concrete','#c6c7c3']),
 // 공간 사이 통로(여러 공간을 한 판에 올린 지도)
 corridor:I(null,['tile','#e3e6e2']),
};
// 2026-12-28 에 더한 공간들의 인테리어 — 공간 성격과 같은 이름(plans/packs.js)
Object.assign(INTERIORS,PACK_INTERIORS);
const group=(id,names)=>names.split(' ').map(name=>[name,id]);
// 제 이름의 인테리어가 따로 없는 공간 성격이 쓰는 것(같은 이름이 있으면 그것이 먼저다 — interiorId)
const BY_CHARACTER=Object.fromEntries([
 ...group('laundry','home-laundry'),...group('utility','plant-room'),...group('hotel','hotel-room'),...group('suite','suite-lounge'),...group('lobby-premium','hotel-front'),...group('military','barracks'),
 ...group('ward','ward-room'),...group('operating','operating-room'),...group('rehab','rehab-room'),...group('care','care-dining'),
 ...group('office','open-office'),...group('executive','exec-office'),...group('meeting','meeting-room'),...group('lounge','office-lounge'),...group('lobby','office-lobby'),
 ...group('control','control-room'),...group('studio','studio-onair'),...group('factory','assembly-line'),...group('cold','cold-storage'),
 ...group('hall','auditorium'),...group('sports-hall','gym-hall'),...group('kids','kids-zone'),...group('cafe','cafe-hall'),...group('pub','pub-bar'),...group('kitchen','commercial-kitchen'),
 ...group('boutique','fashion-store'),...group('showroom','appliance-zone'),...group('mart','mart-aisle'),...group('mall','atrium'),...group('bank','bank-teller'),...group('public','civil-service'),...group('transit','platform'),
 ...group('theatre','cinema'),...group('gym','locker-gym'),...group('spa','spa-fitness'),...group('salon','hair-salon'),...group('pc','pc-cafe'),...group('gallery','exhibition'),
 ...group('road','logistics-yard work-yard school-route river-site'),...group('green','park sports-field'),...group('deck','cafe-terrace'),...group('roof','rooftop-plant'),
]);
// 바깥 인테리어를 쓰는 성격의 공간이 실내에 있을 때
const INDOORS={roof:'machine-hall'};
// 성격을 모르는 공간(예전 구성)은 용도로 고른다
const BY_KIND={office:'office',meeting:'meeting',lounge:'lounge',reception:'lobby',classroom:'school',study:'library',retail:'boutique',dining:'restaurant',kitchen:'home-kitchen',fitness:'gym',bedroom:'home',medical:'clinic',warehouse:'factory',utility:'utility',theatre:'hall'};
/** 이 공간의 인테리어 이름 — room.interior 로 따로 정했으면 그것, 아니면 공간 성격 · 용도에서 고른다 */
export function interiorId(room,paved=false){
 if(INTERIORS[room?.interior])return room.interior;
 const id=INTERIORS[room?.character]?room.character:BY_CHARACTER[room?.character];
 if(room?.outdoor)return INTERIORS[id]&&!INTERIORS[id].wall?id:paved?'paved':'green';
 const found=id||BY_KIND[room?.kind]||'plain';
 return INTERIORS[found].wall?found:INDOORS[found]||BY_KIND[room?.kind]||'plain';
}
/** nth — 같은 인테리어를 쓰는 공간이 그 지도에서 몇 번째인지(0부터). 둘째부터는 '-alt' 마감이 있으면 그것을 쓴다 */
export const interiorOf=(room,paved,nth=0)=>{const id=interiorId(room,paved);return nth&&INTERIORS[id+'-alt']||INTERIORS[id];};
