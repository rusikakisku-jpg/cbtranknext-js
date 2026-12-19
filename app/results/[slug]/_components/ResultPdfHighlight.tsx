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
  // null = automatic: on narrow screens open the page about 640px wide so the row text is
  // readable (the view auto-scrolls to the highlight); on wider screens fit the page width.
  const [zoom, setZoom] = useState<number | null>(null);
  const [autoZoom, setAutoZoom] = useState(1);
  const renderSeq = useRef(0);
  const effZoom = zoom ?? autoZoom;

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
      const fitWidth = Math.max(200, wrap.clientWidth - 2);
      // Automatic zoom so the printed text is readable: about 1.1 CSS px per PDF point on phones
      // and 0.9 on larger screens. A4 portrait pages fit the viewer on desktop (no zoom); wide
      // landscape lists (SSC) open zoomed and scroll sideways.
      const phone = window.innerWidth < 720;
      const target = (phone ? 1.1 : 0.9) * base.width;
      const auto = Math.min(4, Math.max(1, Math.round((target / fitWidth) * 4) / 4));
      if (zoom === null) setAutoZoom(auto);
      const cssWidth = fitWidth * (zoom ?? auto);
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
    sc.scrollLeft = effZoom > 1 ? Math.max(0, bx.offsetLeft - 8) : 0;
  }, [state, effZoom]);

  // Re-fit when the screen is rotated / resized (only while the zoom is automatic).
  useEffect(() => {
    if (zoom !== null) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    let lastW = wrapRef.current?.clientWidth || 0;
    const onResize = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        const w = wrapRef.current?.clientWidth || 0;
        if (Math.abs(w - lastW) > 24) {
          lastW = w;
          render();
        }
      }, 250);
    };
    window.addEventListener('resize', onResize);
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', onResize);
    };
  }, [zoom, render]);

  const [saving, setSaving] = useState(false);
  // Download = the page rendered fresh at a fixed high resolution (same quality on every
  // device), with the highlight and a source line that always fits the width.
  const download = async () => {
    if (state !== 'ready' || saving) return;
    setSaving(true);
    try {
      const doc = await getDoc(pdfUrl);
      const page = await doc.getPage(Math.min(Math.max(1, pageNumber), doc.numPages));
      const base = page.getViewport({ scale: 1 });
      const vp = page.getViewport({ scale: 1800 / base.width });
      const src = document.createElement('canvas');
      src.width = Math.floor(vp.width);
      src.height = Math.floor(vp.height);
      const sctx = src.getContext('2d');
      if (!sctx) return;
      await page.render({ canvasContext: sctx, viewport: vp }).promise;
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
      ctx.textBaseline = 'middle';
      const text = `${pdfLabel ? `${pdfLabel} • ` : ''}Page ${pageNumber}${totalPages ? ` of ${totalPages}` : ''} • Roll No ${rollNumber} • via cbtrank.com (unofficial copy — official PDF is final)`;
      const pad = footer * 0.4;
      let size = Math.round(footer * 0.42);
      ctx.font = `${size}px Arial, sans-serif`;
      while (size > 10 && ctx.measureText(text).width > out.width - 2 * pad) {
        size -= 1;
        ctx.font = `${size}px Arial, sans-serif`;
      }
      ctx.fillText(text, pad, src.height + footer / 2);
      await new Promise<void>(resolve =>
        out.toBlob(blob => {
          if (blob) {
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `result-${rollNumber}-page-${pageNumber}.png`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 4000);
          }
          resolve();
        }, 'image/png')
      );
      page.cleanup?.();
    } catch {
      /* the on-screen page is still available */
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="cbt-pdfhl" ref={wrapRef}>
      <div className="cbt-pdfhl-bar">
        <span>
          📄 Original PDF — Page {pageNumber}
          {totalPages ? ` of ${totalPages}` : ''}
        </span>
        <span className="cbt-pdfhl-tools">
          <button type="button" onClick={() => setZoom(Math.max(1, +(effZoom - 0.5).toFixed(2)))} disabled={effZoom <= 1} aria-label="Zoom out">−</button>
          <button type="button" onClick={() => setZoom(Math.min(4, +(effZoom + 0.5).toFixed(2)))} disabled={effZoom >= 4} aria-label="Zoom in">+</button>
          {effZoom > 1 && (
            <button type="button" onClick={() => setZoom(1)} aria-label="Fit full page width">Fit</button>
          )}
          <button type="button" onClick={download} disabled={state !== 'ready' || saving}>
            {saving ? 'Preparing…' : (
              <>
                ⬇ Download<span className="cbt-pdfhl-wide"> page</span>
              </>
            )}
          </button>
        </span>
      </div>
      {effZoom > 1 && state === 'ready' && (
        <div className="cbt-pdfhl-hint">Swipe ← → to see the full row</div>
      )}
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
