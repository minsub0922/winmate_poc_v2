import React, { useEffect, useRef, useState } from "react";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.js?url";
import { Icon } from "./common.jsx";
function usePdf(href) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    let stopped = false;
    let task;
    import("pdfjs-dist/build/pdf.js").then((library) => {
      if (stopped) return null;
      const pdfjs = library.default || library;
      pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
      task = pdfjs.getDocument({ url: href.split("#")[0], isEvalSupported: false });
      return task.promise;
    }).then((doc) => {
      if (!stopped) setResult({ doc });
    }).catch(() => {
      if (!stopped) setResult({ failed: true });
    });
    return () => {
      stopped = true;
      task?.destroy().catch(() => {
      });
    };
  }, [href]);
  return result;
}
function PdfCanvas({ doc, page, width, title }) {
  const ref = useRef(null);
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    let stopped = false;
    let task;
    const canvas = ref.current;
    doc.getPage(page).then((pdfPage) => {
      if (stopped) return;
      const natural = pdfPage.getViewport({ scale: 1 });
      const viewport = pdfPage.getViewport({ scale: width / natural.width });
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      task = pdfPage.render({ canvasContext: canvas.getContext("2d"), viewport });
      return task.promise.then(() => {
        if (!stopped) setDrawn(true);
      });
    }).catch(() => {
    });
    return () => {
      stopped = true;
      task?.cancel();
    };
  }, [doc, page, width]);
  return <canvas ref={ref} data-pdf-page={drawn ? page : void 0} role="img" aria-label={title} hidden={!drawn} />;
}
export function SourcePdfThumbnail({ source }) {
  const result = usePdf(source.href);
  return result?.doc ? <PdfCanvas doc={result.doc} page={Math.min(source.page, result.doc.numPages)} width={160} title="" /> : <Icon name="file" size={22} />;
}
export function SourcePdf({ source }) {
  const result = usePdf(source.href);
  const [page, setPage] = useState(source.page);
  if (result?.failed) return <iframe src={source.href} title={source.title} referrerPolicy="no-referrer" />;
  const doc = result?.doc;
  if (!doc) return null;
  const current = Math.min(page, doc.numPages);
  return <div className="layout-source-pdf">
    <div className="layout-source-pages">
      <button className="btn btn-sm btn-icon" type="button" aria-label="이전 쪽" disabled={current === 1} onClick={() => setPage(current - 1)}>
        <Icon name="chevL" size={15} />
      </button>
      <span className="num">{current} / {doc.numPages}</span>
      <button className="btn btn-sm btn-icon" type="button" aria-label="다음 쪽" disabled={current === doc.numPages} onClick={() => setPage(current + 1)}>
        <Icon name="chev" size={15} />
      </button>
    </div>
    <div className="layout-source-page">
      <PdfCanvas key={current} doc={doc} page={current} width={1200} title={source.title + " " + current + "쪽"} />
    </div>
  </div>;
}
