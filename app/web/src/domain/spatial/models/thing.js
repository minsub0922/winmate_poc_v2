/**
 * 가구 · 장비 · 소품 하나의 정의. 부품 좌표는 미터, 바닥 가운데가 원점, 앞이 +Z(furniture-kit.js). 크기는 부품에서 잰다.
 * @param kind      놓임과 쓰임을 정하는 종류 — chair · stool · sofa · bench · bed · hospitalbed(사람이 앉거나 눕는다) · desk · table · roundtable · counter · reception · cabinet · island · coffeetable(위에 물건을 올린다) ·
 *                  treadmill · fitness-equipment(올라타는 기구) · rug(밟고 지나가는 얇은 깔개 · 바닥 표시) · shelf · rack · decor(그 밖의 모든 것)
 * @param category  가구 서랍의 묶음 이름 — 책상 · 테이블 | 의자 · 좌석 | 소파 · 라운지 | 벤치 · 연결 좌석 | 공간 구획 · 비품 | 수납 · 진열 · 운반 | 침대 · 휴식 가구 | 러그 · 바닥 매트 | 책 · 문구 · 데스크 소품 | 패브릭 · 생활 장식 | 운동 · 재활 기구 | 음식 · 조리 소품
 * @param industries 업종 코드들('MD ED') · spaces 공간 이름들('응급실|처치실') — 서랍에서 찾는 말
 * @param extra     {supportSurface:'stand'} 처럼 더할 것. 작은 소품을 상판에 올리려면 {placement:{mode:'surface',supports:['desk','table','counter',…]}}
 */
export const thing=(id,name,kind,category,industries,spaces,description,parts,extra={})=>({id:'furniture:'+id,name,kind,category,industries:industries.split(' '),spaces:spaces.split('|'),description,parts:parts.flat(),recipe:'thing-'+id,size:[1,1,1],compositionSpace:'metres',
 physical:true,powered:false,dimensionSource:'designed',license:'CC0-1.0',frontAxis:[0,0,1],keywords:[name,...spaces.split('|'),'공용 가구'],...extra});
