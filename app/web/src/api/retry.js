export function completionRetryable(error) {
  if (error?.retryable === false || ["cancelled", "auth_required", "auth_failed", "request_forbidden", "gateway_forbidden", "not_granted", "sampling_disabled", "bad_request", "blocked", "no_api_key"].includes(error?.code) || [401, 403].includes(error?.status)) return false;
  return ["network", "timeout", "response_incomplete", "rate_limited", "upstream_unavailable"].includes(error?.code) || error?.code === "upstream_error" && (error.retryable === true || [408, 429, 500, 502, 503, 504].includes(error.status));
}
export function waitForCompletionRetry(attempt, signal, maxDelay = 3e3) {
  return new Promise((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      reject(Object.assign(new Error("요청을 취소했습니다."), { code: "cancelled" }));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", abort);
      resolve();
    }, Math.min(maxDelay, 1e3 * 2 ** (attempt - 1)));
    signal?.addEventListener("abort", abort, { once: true });
    if (signal?.aborted) abort();
  });
}
