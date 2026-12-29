import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { postJson, requestJson } from "../api/client.js";
import { recommendLayoutImages, sheetImageUse } from "./layout-context.js";
import { pictureId, samePicture } from "./picture-identity.js";
import { P } from "./catalog.js";
import { imageFitsSlot } from "./image-identity.js";
import { imageMeetsResolution, measurePhoto, minimumPhotoSize } from "./image-resolution.js";
import { resolveImg } from "../repositories/proposals.js";
const endpoint = "/api/layout-images/recommendations";
const NO_IMAGES = [];
export function useFullSizeRecommendations(images = NO_IMAGES, slot) {
  const { w, h } = minimumPhotoSize(slot) || {};
  const unknown = useMemo(() => w ? images.filter((image) => {
    const value = image.value || image.generatedValue || image;
    return !value.w || !value.h;
  }) : NO_IMAGES, [images, w, h]);
  const [measured, setMeasured] = useState(null);
  useEffect(() => {
    if (!unknown.length) return;
    let current = true;
    Promise.all(unknown.map(async (image) => [image.src, await measurePhoto(resolveImg(image.src) || image.src).catch(() => null)])).then((rows) => {
      if (current) setMeasured({ unknown, sizes: new Map(rows) });
    });
    return () => {
      current = false;
    };
  }, [unknown]);
  const sizes = measured?.unknown === unknown ? measured.sizes : null;
  const fullSize = useMemo(() => {
    if (!w) return images;
    return images.filter((image) => imageMeetsResolution(sizes?.get(image.src) || image, { w, h }));
  }, [images, sizes, w, h]);
  return { images: fullSize, loading: !!unknown.length && !sizes };
}
export function useRankedLayoutImages(p, part, layout, slot) {
  const i = slot?.i;
  const kind = slot?.kind;
  const candidates = layout.ov?.img?.[i]?.recommendations;
  const saved = Array.isArray(candidates) ? candidates : null;
  const current = layout.ov?.img?.[i]?.src || slot?.src;
  const [result, setResult] = useState(null);
  const loaded = result?.layout === layout && result?.i === i;
  const requestSlot = useRef(slot);
  requestSlot.current = slot;
  useEffect(() => {
    if (i == null) return;
    const controller = new AbortController();
    const receive = (images2) => {
      if (!controller.signal.aborted) setResult({ layout, i, images: images2 });
    };
    recommendLayoutImages(p, part, layout, requestSlot.current, controller.signal).then(receive, () => receive([]));
    return () => controller.abort();
  }, [p, part, layout, i]);
  const fresh = loaded ? result.images : null;
  const images = useMemo(() => {
    const occupied = sheetImageUse(layout.f, layout.ov, [i]);
    const seen = /* @__PURE__ */ new Set();
    return [...fresh || [], ...saved || []].filter((image) => {
      const id = pictureId(image.src);
      if (!id || seen.has(id) || occupied.has(id) || samePicture(image.src, current) || !imageFitsSlot(image, kind)) return false;
      seen.add(id);
      return true;
    }).map((image) => {
      const product = image.imageType === "PRODUCT";
      return { src: image.src, desc: image.name, value: image, pid: image.pid, products: image.products, model: P[image.pid]?.model, group: product ? "cut" : "scene", groupName: product ? "제품 컷" : "이미지 라이브러리" };
    });
  }, [fresh, saved, current, layout.f, layout.ov, i, kind]);
  return { images, loading: i != null && !loaded && !images.length };
}
export function useLayoutImageRecommendations(generation) {
  const key = generation ? new URLSearchParams(generation.scope).toString() : "";
  const [snapshot, setSnapshot] = useState(null);
  const [sending, setSending] = useState("");
  const [failed, setFailed] = useState(null);
  const submission = useRef("");
  const activeKey = useRef(key);
  activeKey.current = key;
  const generationRef = useRef(generation);
  generationRef.current = generation;
  const data = snapshot?.key === key ? snapshot : null;
  const pending = !!key && (sending === key || data?.status === "pending");
  useEffect(() => {
    if (!key || sending === key) return;
    const controller = new AbortController();
    let timer, failures = 0;
    const refresh = async () => {
      try {
        const value = await requestJson(`${endpoint}?${key}`, { signal: controller.signal });
        if (controller.signal.aborted) return;
        failures = 0;
        setSnapshot({ key, ...value });
        if (value.status === "pending") timer = setTimeout(refresh, 1800);
      } catch (error) {
        if (controller.signal.aborted) return;
        if ((!error.status || error.status >= 500) && ++failures < 3) {
          timer = setTimeout(refresh, 4e3);
        } else {
          setSnapshot((previous) => previous?.key === key && previous.status === "pending" ? { ...previous, status: "error", error_message: "AI 이미지 생성 상태를 확인하지 못했어요. 다시 시도해 주세요." } : previous);
        }
      }
    };
    void refresh();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [key, sending]);
  const loadPrompt = useCallback(async (signal) => {
    const entry = generationRef.current;
    const result = await postJson(endpoint + "/prompt", { scope: entry.scope, ...entry.context() }, signal);
    return result.prompt;
  }, []);
  const generate = async (prompt) => {
    if (!generation || pending || submission.current === key) return;
    submission.current = key;
    setSending(key);
    setFailed(null);
    try {
      const value = await postJson(endpoint, { scope: generation.scope, ...generation.context(), ...prompt ? { prompt } : {} });
      if (activeKey.current === key) setSnapshot({ key, ...value });
    } catch (error) {
      if (activeKey.current === key) setFailed({ key, message: [422, 503].includes(error.status) && !error.message?.startsWith("[object Object]") ? error.message : "" });
    } finally {
      if (submission.current === key) submission.current = "";
      setSending((previous) => previous === key ? "" : previous);
    }
  };
  const images = useMemo(() => (data?.images || []).map(({ prompt, ...image }) => ({ src: image.src, desc: image.name, generatedValue: image, prompt, group: image.fit === "contain" ? "cut" : "scene", groupName: "AI 생성" })), [data?.images]);
  return { images, pending, error: !!key && !pending && (failed?.key === key || data?.status === "error"), errorMessage: failed?.key === key ? failed.message : data?.error_message, generate, loadPrompt };
}
