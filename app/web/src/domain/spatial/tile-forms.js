// 타일형 사이니지(LED 캐비닛 · 비디오월 패널)의 형태.
//   제품 하나가 낱장이고 설치할 때는 늘 여러 장을 이어 붙인다 — 그래서 오브젝트(자산)부터 낱장이 아니라 이어 붙인 한 면이다(asset.tile 에 낱장의 크기와 근거).
//   형태마다 오브젝트가 하나다: 기본 형태가 product:<id>, 나머지는 product:<id>~<가로>x<세로>(asset.formOf 가 기본 형태). 같은 제품(productId)이고 크기 · 부품만 다르다.
//   형태를 자산으로 두었으므로 크기를 읽는 코드(배치 · 겹침 검사 · 서버 검증 · 사람 연출)는 달라질 것이 없다. 달라지는 것은 「같은 제품인가」를 assetId 로 보던 곳뿐이다 — 아래 셋을 쓴다.
//   만드는 곳: app/scripts/build_spatial_products.py · 판정과 형태 표: app/data/spatial/tile-displays.json
const FORM='~';
/** 형태와 상관없이 그 제품의 기본 오브젝트 id — product:vm55b~3x2 → product:vm55b */
export const baseAssetId=assetId=>{const at=assetId.indexOf(FORM);return at<0?assetId:assetId.slice(0,at);};
/** 오브젝트의 assetId(product:…)에서 제품 id */
export const productIdOf=assetId=>baseAssetId(assetId).slice(8);
/** 형태만 다른 같은 제품인가 */
export const sameProduct=(a,b)=>baseAssetId(a)===baseAssetId(b);
/** 그 형태의 자산(assets: id → 자산). 없는 형태면 null */
export const tileForm=(assets,asset,key)=>assets[asset.tile?.forms?.[key]]||null;
/** 형태 이름을 작은 것부터 */
export const tileFormKeys=(assets,asset)=>Object.keys(asset.tile.forms).filter(key=>tileForm(assets,asset,key))
 .sort((a,b)=>{const p=tileForm(assets,asset,a),q=tileForm(assets,asset,b);return p.size[0]*p.size[1]-q.size[0]*q.size[1]||p.tile.rows-q.tile.rows;});
/** 한 줄 띠가 아닌 형태 가운데 가장 작은 것 — 「가장 작은 면」이 필요할 때(넓이로만 보면 띠 형태가 가장 작지만 폭은 가장 넓다) */
export const tileSmallest=(assets,asset)=>{const keys=tileFormKeys(assets,asset);return keys.find(key=>!tileForm(assets,asset,key).tile.strip)||keys[0];};
/** 설계가 바라는 낱장 수(cols × rows — 소수여도 된다)에 가까운 순서로 늘어놓은 형태 × 덩어리 수.
 *  maxWidth · maxHeight 를 넘는 것은 빼고, within 이면 바라는 수보다 커지지 않는 것만(받침에 맞춰 짠 자리).
 *  어긋난 만큼을 미터로 재고(가로 한 장 = 낱장의 폭), 같으면 덩어리가 적은 쪽 · 그래도 같으면 넓은 쪽.
 *  한 줄 띠 형태(tile.strip)는 한 줄을 바랄 때만 넣는다. 한 줄을 바라는 자리(슬롯머신 위 · 시세판 위)는 높이가 모자란 곳이라 줄 수가 어긋나는 것을 두 배로 친다. */
export function tileShapes(assets,asset,cols,rows,{maxWidth=Infinity,maxHeight=Infinity,within=false}={}){
 const [uw,uh]=asset.tile.unit,one=rows<1.5&&cols>=1.5,out=[]; // 한 줄 = 옆으로 두 장 이상(한 장을 바라는 것은 띠를 바라는 것이 아니다)
 for(const key of tileFormKeys(assets,asset)){
  const form=tileForm(assets,asset,key).tile;if(form.strip&&!one)continue;
  for(let ux=1;ux<=6;ux++)for(let uy=1;uy<=3;uy++){
   const c=ux*form.cols,r=uy*form.rows;
   if(c*uw>maxWidth+1e-6||r*uh>maxHeight+1e-6||within&&(c>cols+1e-6||r>rows+1e-6))continue;
   out.push({form:key,cols:ux,rows:uy,c,r,cost:Math.abs(c-cols)*uw+Math.abs(r-rows)*uh*(one?2:1)+(ux*uy-1)*.05});
  }
 }
 return out.sort((a,b)=>Math.abs(a.cost-b.cost)>1e-9?a.cost-b.cost:b.c*b.r-a.c*a.r);
}
/** 그 가운데 가장 가까운 것. 어느 형태도 들어가지 않으면 띠가 아닌 가장 작은 형태 하나 — 놓을 수 있는지는 부르는 쪽이 본다 */
export function tileShape(assets,asset,cols,rows,options){
 const best=tileShapes(assets,asset,cols,rows,options)[0];
 return best?{form:best.form,cols:best.cols,rows:best.rows}:{form:tileSmallest(assets,asset),cols:1,rows:1};
}
