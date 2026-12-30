import { spatialAssetMatches } from './catalog.js';

export function productMentionQuery(value){
  const text=String(value||'').trimStart().replace(/^＠/,'@');
  return text.startsWith('@')&&!text.slice(1).includes('@')?text.slice(1).trim():null;
}
export function mentionedProductChoices(assets,query,limit=20){
  if(query==null)return [];
  const text=query.trim().toLocaleLowerCase();
  const rank=a=>a.model?.toLocaleLowerCase()===text?0:a.name?.toLocaleLowerCase()===text?1:2;
  return assets.filter(a=>a.productId&&!a.formOf&&a.physical&&a.catalogVisible!==false&&spatialAssetMatches(a,query)) // 타일형 제품의 다른 형태(formOf)는 같은 제품이다 — 기본 형태만
    .sort((a,b)=>rank(a)-rank(b)).slice(0,limit);
}
export function addMentionedProduct(products,asset){
  if(!asset?.productId||!asset.physical)throw new Error('공간에 배치할 제품을 선택해 주세요.');
  return products.some(p=>p.productId===asset.productId)?products:[...products,{productId:asset.productId,quantity:1}];
}
