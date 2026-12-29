// 인물 그림 찾기 — 서버의 설명 자료로 찾는다(app/api/people_search.py · app/data/people). 「앉아서 핸드폰 보는 여자」처럼 말로 찾고,
//   다 맞는 그림이 앞에, 없으면 가까운 그림부터 온다. 시장 분석(mi) · 가치 제안(vp) 인물 고르기(components/imagepick.jsx)가 함께 쓴다.
import { useEffect, useState } from 'react';
import { postJson } from '../api/client.js';

const WAIT = 160;

/** 찾은 그림 { order: 어울리는 차례의 id, near: 다 맞는 그림이 없어 비슷한 것만 있는가 }. 묻는 중이거나 묻지 못했으면 null(화면은 표에 적힌 말로 찾은 목록을 보인다) */
export function useFoundPeople(query, { kind, body = '', vertical = '' }) {
  const q = String(query || '').trim();
  const [found, setFound] = useState(null);
  useEffect(() => {
    if (!q) return undefined;
    const asking = new AbortController();
    const timer = setTimeout(() => {
      postJson('/api/people-search', { q, kind, body, vertical }, asking.signal).then((r) => { if (Array.isArray(r?.order)) setFound({ q, order: r.order, near: r.full === 0 && r.order.length > 0 }); }).catch(() => {});
    }, WAIT);
    return () => { clearTimeout(timer); asking.abort(); };
  }, [q, kind, body, vertical]);
  return q && found?.q === q ? found : null;
}

/** 목록을 찾은 차례로 — 찾지 못한 것은 뺀다 */
export function inFoundOrder(rows, order) {
  const by = new Map(rows.map((p) => [p.id, p]));
  return order.map((id) => by.get(id)).filter(Boolean);
}
