'use client';

/**
 * Shows the ORIGINAL result PDF page (rendered by pdf.js, untouched) with a yellow highlight
 * over the candidate's row, scrolled into view. Download = that page as a PNG with the
 * highlight and a source line. Only the needed byte ranges of the PDF are fetched.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { openPdfByUrl, type PdfDocumentProxy } from '../../_lib/pdfjs-client';
import './result-pdf-highlight.css';

interface RowBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

const docCache = new Map<string, Promise<PdfDocumentProxy>>();
function getDoc(url: string) {
  let p = docCache.get(url);
  if (!p) {
    p = openPdfByUrl(url);
    p.catch(() => docCache.delete(url));
    docCache.set(url, p);
  }
  return p;
}

export default function ResultPdfHighlight({
  pdfUrl,
  pageNumber,
  rowBox,
  rollNumber,
  pdfLabel,
}: {
  pdfUrl: string;
  pageNumber: number;
  rowBox: RowBox | null;
  rollNumber: string;
  pdfLabel?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [totalPages, setTotalPages] = useState(0);
  // Phones: open at 2x so the row text is readable; the view auto-scrolls to the highlight.
  const [zoom, setZoom] = useState(() => (typeof window !== 'undefined' && window.innerWidth < 640 ? 2 : 1));
  const renderSeq = useRef(0);

  const render = useCallback(async () => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const seq = ++renderSeq.current;
    setState('loading');
    try {
      const doc = await getDoc(pdfUrl);
      setTotalPages(doc.numPages);
      const page = await doc.getPage(Math.min(Math.max(1, pageNumber), doc.numPages));
      const base = page.getViewport({ scale: 1 });
      const cssWidth = Math.max(200, wrap.clientWidth - 2) * zoom;
      const scale = cssWidth / base.width;
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const vp = page.getViewport({ scale: scale * dpr });
      if (seq !== renderSeq.current) return;
      canvas.width = Math.floor(vp.width);
      canvas.height = Math.floor(vp.height);
      canvas.style.width = `${Math.floor(vp.width / dpr)}px`;
      canvas.style.height = `${Math.floor(vp.height / dpr)}px`;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas not supported');
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      if (seq === renderSeq.current) setState('ready');
    } catch {
      if (seq === renderSeq.current) setState('error');
    }
  }, [pdfUrl, pageNumber, zoom]);

  useEffect(() => {
    render();
  }, [render]);

  // Bring the highlighted row into view once the page is painted.
  useEffect(() => {
    if (state !== 'ready') return;
    const sc = scrollRef.current;
    const bx = boxRef.current;
    if (!sc || !bx) return;
    sc.scrollTop = Math.max(0, bx.offsetTop - sc.clientHeight / 2 + bx.offsetHeight / 2);
    // keep the start of the row (roll number side) visible when zoomed
    sc.scrollLeft = zoom > 1 ? Math.max(0, bx.offsetLeft - 8) : 0;
  }, [state, zoom]);

  const download = () => {
    const src = canvasRef.current;
    if (!src || state !== 'ready') return;
    const footer = Math.round(src.width * 0.045);
    const out = document.createElement('canvas');
    out.width = src.width;
    out.height = src.height + footer;
    const ctx = out.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(src, 0, 0);
    if (rowBox) {
      ctx.fillStyle = 'rgba(255, 221, 0, 0.42)';
      ctx.fillRect(rowBox.x * src.width, rowBox.y * src.height, rowBox.w * src.width, rowBox.h * src.height);
      ctx.strokeStyle = 'rgba(234, 88, 12, 0.95)';
      ctx.lineWidth = Math.max(2, src.width / 600);
      ctx.strokeRect(rowBox.x * src.width, rowBox.y * src.height, rowBox.w * src.width, rowBox.h * src.height);
    }
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, src.height, out.width, footer);
    ctx.fillStyle = '#fff';
    ctx.font = `${Math.round(footer * 0.42)}px Arial, sans-serif`;
    ctx.textBaseline = 'middle';
    const text = `${pdfLabel ? `${pdfLabel} • ` : ''}Page ${pageNumber}${totalPages ? ` of ${totalPages}` : ''} • Roll No ${rollNumber} • via cbtrank.com (unofficial copy — official PDF is final)`;
    ctx.fillText(text.slice(0, 160), footer * 0.4, src.height + footer / 2);
    out.toBlob(blob => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `result-${rollNumber}-page-${pageNumber}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }, 'image/png');
  };

  return (
    <div className="cbt-pdfhl" ref={wrapRef}>
      <div className="cbt-pdfhl-bar">
        <span>
          📄 Original PDF — Page {pageNumber}
          {totalPages ? ` of ${totalPages}` : ''}
        </span>
        <span className="cbt-pdfhl-tools">
          <button type="button" onClick={() => setZoom(z => Math.max(1, +(z - 0.5).toFixed(1)))} disabled={zoom <= 1} aria-label="Zoom out">−</button>
          <button type="button" onClick={() => setZoom(z => Math.min(3, +(z + 0.5).toFixed(1)))} disabled={zoom >= 3} aria-label="Zoom in">+</button>
          <button type="button" onClick={download} disabled={state !== 'ready'}>⬇ Download page</button>
        </span>
      </div>
      <div className="cbt-pdfhl-scroll" ref={scrollRef}>
        <div className="cbt-pdfhl-page">
          <canvas ref={canvasRef} aria-label={`Result PDF page ${pageNumber}`} />
          {rowBox && state === 'ready' && (
            <div
              ref={boxRef}
              className="cbt-pdfhl-box"
              style={{
                left: `${rowBox.x * 100}%`,
                top: `${rowBox.y * 100}%`,
                width: `${rowBox.w * 100}%`,
                height: `${rowBox.h * 100}%`,
              }}
              aria-label="Your row"
            />
          )}
          {state === 'loading' && <div className="cbt-pdfhl-msg">Loading PDF page {pageNumber}…</div>}
          {state === 'error' && (
            <div className="cbt-pdfhl-msg">
              Could not load the PDF preview. <button type="button" onClick={render}>Retry</button>
            </div>
          )}
        </div>
      </div>
      {!rowBox && state === 'ready' && (
        <div className="cbt-pdfhl-note">Your record is on this page — look for Roll No <strong>{rollNumber}</strong>.</div>
      )}
    </div>
  );
}
