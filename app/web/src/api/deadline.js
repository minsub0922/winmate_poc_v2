export async function withDeadline(run, timeout, { signal, message = "서버 응답이 지연되고 있어요. 다시 시도해 주세요." } = {}) {
  if (signal?.aborted) throw signal.reason;
  const controller = new AbortController();
  const cancel = () => controller.abort(signal.reason);
  signal?.addEventListener("abort", cancel, { once: true });
  let timer;
  const renew = () => {
    clearTimeout(timer);
    if (!controller.signal.aborted) timer = setTimeout(() => {
      controller.abort(Object.assign(new Error(message), { code: "request_timeout" }));
    }, timeout);
  };
  renew();
  const cancelled = new Promise((_, reject) => {
    controller.signal.addEventListener("abort", () => reject(controller.signal.reason), { once: true });
  });
  try {
    return await Promise.race([Promise.resolve().then(() => run(controller.signal, renew)), cancelled]);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", cancel);
  }
}
