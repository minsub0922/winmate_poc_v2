import { useLayoutEffect, useRef, useState } from 'react';
import { withDeadline } from "../api/deadline.js";

/** Keep the final layout in place while its fonts settle, then reveal it in order. */
export function useHomeEntry() {
  const ref = useRef(null);
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => {
    const controller = new AbortController();
    let frame;
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(async () => {
        ref.current?.getBoundingClientRect();
        await withDeadline(() => document.fonts?.ready, 1e3, { signal: controller.signal }).catch(() => {
        });
        if (!controller.signal.aborted) frame = requestAnimationFrame(() => setReady(true));
      });
    });
    return () => {
      controller.abort();
      cancelAnimationFrame(frame);
    };
  }, []);
  return [ref, ready];
}
