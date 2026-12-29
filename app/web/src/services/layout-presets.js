// 레이아웃 구성의 운영 값 — 관리자 「레이아웃 구성 관리」에서 바꾼 값(끄기 · 순서 · 기본 구성 · 이름 · 설명 · 맞는 상황 · 연결 샘플)을
// 앱이 시작할 때 받은 값(/api/bootstrap 의 layout_presets, app/api/layout_presets.py)으로 목차 템플릿 위에 덮는다.
// 이 모듈을 import 하면 한 번 적용된다 — 구성을 쓰는 화면(레이아웃 구성 · 목차 템플릿)이 구성을 읽기 전에 import 한다.
import { getBootstrap } from '../api/bootstrap.js';
import { requestJson } from '../api/client.js';
import { applyTocPresets } from '../domain/templates/toc_templates.js';

let presets = null;
try { presets = getBootstrap().layout_presets || null; } catch { /* 앱 데이터 없이 도는 스크립트 — 코드 기본값 그대로 */ }
export let layoutPresets = applyTocPresets(presets); // { rev, fixed }

/** 앱을 열어 둔 동안 관리자가 바꾼 값을 받아 다시 덮는다 — 앱 탭으로 돌아올 때 바로, 보고 있는 동안은 30초마다. 돌려준 함수를 부르면 멈춘다. */
export function startLayoutPresetsSync(onChange) {
  let pending = false, stopped = false;
  const sync = async () => {
    if (pending || stopped || document.hidden) return;
    pending = true;
    try {
      const next = await requestJson('/api/layout-presets');
      if (stopped || next.rev === layoutPresets.rev) return;
      layoutPresets = applyTocPresets(next);
      onChange?.(layoutPresets.rev);
    } catch { /* 연결이 끊긴 동안은 마지막 값을 그대로 쓴다 */ }
    finally { pending = false; }
  };
  const timer = setInterval(sync, 30000);
  window.addEventListener('focus', sync);
  document.addEventListener('visibilitychange', sync);
  return () => { stopped = true; clearInterval(timer); window.removeEventListener('focus', sync); document.removeEventListener('visibilitychange', sync); };
}
