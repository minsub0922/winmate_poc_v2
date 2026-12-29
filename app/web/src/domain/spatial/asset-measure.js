// 자산의 형상 변환 · 크기 · 올려놓는 높이를 부품에서 잰다 — 라이브러리 빌드(build_spatial_library.mjs)와 실험 도구가 같은 규칙을 쓴다.
import {spatialRecipeTransform,spatialPartGeometry,spatialPartPosition} from './part-geometry.js';
const SEATED=new Set(['sofa','bed','hospitalbed','chair','taskchair']);
/**
 * 올려놓는 높이(supportSurfaceHeight) — 사람이 앉거나 눕는 높이, 물건을 올리는 높이.
 *   부품에 surface 표시가 있으면 그 윗면이다(쿠션 위에 놓인 장식 쿠션 · 책상 위 가림판에 흔들리지 않는다).
 *   표시가 없는 의자 · 소파 · 침대는 가운데를 덮는 부품 가운데 가장 높은 윗면으로 잰다.
 */
export function measureAsset(asset,parts,transform=spatialRecipeTransform(parts)){
  asset.geometryTransform=transform;
  if(asset.compositionSpace==='metres')asset.size=transform.scale.map(n=>1/n);
  if(asset.productId)return asset;
  const tagged=parts.filter(p=>p.surface);
  if(tagged.length||SEATED.has(asset.kind)||asset.supportSurface==='tray'){
    const tops=[];
    for(const part of tagged.length?tagged:parts){const geometry=spatialPartGeometry(part,asset.size,asset.geometryTransform);geometry.computeBoundingBox();const pos=spatialPartPosition(part,asset),bounds=geometry.boundingBox;
      if(tagged.length||bounds.min.x+pos[0]<=asset.size[0]*.25&&bounds.max.x+pos[0]>=-asset.size[0]*.25&&bounds.min.z+pos[2]<=0&&bounds.max.z+pos[2]>=0)tops.push(bounds.max.y+pos[1]);geometry.dispose();}
    if(tops.length)asset.supportSurfaceHeight=Math.max(...tops);
  }
  return asset;
}
