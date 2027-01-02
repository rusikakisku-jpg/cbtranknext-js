'use client';

import React, { useEffect, useRef, useState } from 'react';
import { openPdfFromBytes, type PdfDocumentProxy } from '@/app/results/_lib/pdfjs-client';
import { formatBytes, sanitizeBaseName } from '../_lib/image-utils';
import { downloadBlob } from '../_lib/pdf-builder';
import { loadPdfLib, uint8ToPdfBlob } from '../_lib/pdflib-client';
import { IconAlertTriangle, IconCheckCircle, IconDownload, IconPen, IconRotateCcw, IconTrash, IconUpload } from '../_components/ToolIcons';

export default function SignPdfClient() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<ArrayBuffer | null>(null);
  const [totalPages, setTotalPages] = useState(0);
  const [pageNum, setPageNum] = useState(1);
  const [pageImg, setPageImg] = useState('');
  const [pageAspect, setPageAspect] = useState(0.707);

  // Signature state (PNG data URL)
  const [sigDataUrl, setSigDataUrl] = useState('');
  const [posX, setPosX] = useState(65); // % from left
  const [posY, setPosY] = useState(82); // % from top
  const [sigWidthPct, setSigWidthPct] = useState(26);
  const [inkColor, setInkColor] = useState('#0b2f7a');
  const [applyAll, setApplyAll] = useState(false);

  const [saving, setSaving] = useState(false);
  const [doneMsg, setDoneMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const sigInputRef = useRef<HTMLInputElement | null>(null);
  const padRef = useRef<HTMLCanvasElement | null>(null);
  const docRef = useRef<PdfDocumentProxy | null>(null);
  const drawingRef = useRef(false);
  const lastRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    return () => {
      void docRef.current?.destroy().catch(() => {});
    };
  }, []);

  const renderPagePreview = async (doc: PdfDocumentProxy, n: number) => {
    const page = await doc.getPage(n);
    const vp = page.getViewport({ scale: 1.2 });
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(vp.width));
    c.height = Math.max(1, Math.round(vp.height));
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, c.width, c.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
    }
    setPageAspect(c.width / c.height);
    setPageImg(c.toDataURL('image/jpeg', 0.8));
    c.width = 0;
    c.height = 0;
    page.cleanup?.();
  };

  const handleLoadPdf = async (f: File) => {
    setErrorMsg('');
    setDoneMsg('');
    try {
      await docRef.current?.destroy().catch(() => {});
      const buf = await f.arrayBuffer();
      const doc = await openPdfFromBytes(buf.slice(0));
      docRef.current = doc;
      setPdfFile(f);
      setPdfBytes(buf);
      setTotalPages(doc.numPages);
      setPageNum(doc.numPages); // default to last page (where signatures usually go)
      await renderPagePreview(doc, doc.numPages);
    } catch {
      setErrorMsg('Could not open PDF file. Ensure it is not password-protected.');
    }
  };

  useEffect(() => {
    if (docRef.current && pageNum >= 1 && pageNum <= totalPages) {
      void renderPagePreview(docRef.current, pageNum);
    }
  }, [pageNum, totalPages]);

  const getPadPt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = padRef.current!;
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height };
  };

  const savePadToSig = () => {
    if (padRef.current) setSigDataUrl(padRef.current.toDataURL('image/png'));
  };

  const clearPad = () => {
    if (padRef.current) {
      const ctx = padRef.current.getContext('2d');
      ctx?.clearRect(0, 0, padRef.current.width, padRef.current.height);
    }
    setSigDataUrl('');
  };

  const handleUploadSig = (f: File) => {
    if (!f.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setSigDataUrl(reader.result);
    };
    reader.readAsDataURL(f);
  };

  const handleApplyAndDownload = async () => {
    if (!pdfBytes || !pdfFile || !sigDataUrl) {
      setErrorMsg('Please upload a PDF and draw or upload a signature first.');
      return;
    }
    setErrorMsg('');
    setDoneMsg('');
    setSaving(true);
    try {
      const { PDFDocument } = await loadPdfLib();
      const doc = await PDFDocument.load(pdfBytes.slice(0));
      const sigRes = await fetch(sigDataUrl);
      const sigBuf = await sigRes.arrayBuffer();
      const isPng = sigDataUrl.startsWith('data:image/png');
      const sigImage = isPng ? await doc.embedPng(sigBuf) : await doc.embedJpg(sigBuf);

      const indices = applyAll ? doc.getPageIndices() : [Math.max(0, Math.min(doc.getPageCount() - 1, pageNum - 1))];
      for (const idx of indices) {
        const page = doc.getPage(idx);
        const { width, height } = page.getSize();
        const drawW = (sigWidthPct / 100) * width;
        const drawH = drawW * (sigImage.height / sigImage.width);
        const x = (posX / 100) * width - drawW / 2;
        const y = height - (posY / 100) * height - drawH / 2;
        page.drawImage(sigImage, { x, y, width: drawW, height: drawH });
      }

      const out = await doc.save();
      downloadBlob(uint8ToPdfBlob(out), `cbtrank-${sanitizeBaseName(pdfFile.name, 'doc')}-signed.pdf`);
      setDoneMsg('Signed PDF downloaded losslessly!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not sign PDF.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="cbt-tool-card">
      <div className="cbt-tool-card-header">
        <h2 className="cbt-tool-card-title"><IconPen size={18} /><span>Sign PDF (Draw or Upload Signature)</span></h2>
        {pdfFile && (
          <button type="button" className="cbt-tool-btn cbt-tool-btn--danger cbt-tool-btn--sm" onClick={() => { setPdfFile(null); setPdfBytes(null); setPageImg(''); setDoneMsg(''); }}>
            <IconTrash size={14} /><span>Remove PDF</span>
          </button>
        )}
      </div>

      {errorMsg && <div className="cbt-tool-alert cbt-tool-alert--err" style={{ marginBottom: 14 }}><IconAlertTriangle size={18} className="cbt-tool-alert-icon" /><span>{errorMsg}</span></div>}
      <input ref={pdfInputRef} type="file" accept="application/pdf,.pdf" style={{ display: 'none' }} onChange={(e) => e.target.files?.[0] && void handleLoadPdf(e.target.files[0])} />
      <input ref={sigInputRef} type="file" accept="image/png,image/jpeg" style={{ display: 'none' }} onChange={(e) => e.target.files?.[0] && handleUploadSig(e.target.files[0])} />

      {!pdfFile ? (
        <div className="cbt-tool-dropzone" role="button" tabIndex={0} onClick={() => pdfInputRef.current?.click()} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && pdfInputRef.current?.click()}>
          <div className="cbt-tool-dropzone-icon"><IconUpload size={28} /></div>
          <div className="cbt-tool-dropzone-title">Upload PDF to Add Your Signature</div>
          <div className="cbt-tool-dropzone-sub">Draw your signature or upload a PNG/JPG signature image and position it anywhere on any PDF page.</div>
          <span className="cbt-tool-btn cbt-tool-btn--primary" style={{ marginTop: 6 }}><IconUpload size={16} /><span>Choose PDF</span></span>
        </div>
      ) : (
        <div className="cbt-tool-grid-2">
          <div className="cbt-tool-stack">
            <div className="cbt-tool-subpanel">
              <div className="cbt-tool-subpanel-title">
                <span>1. Draw or Upload Signature</span>
                <div className="cbt-tool-btn-row" style={{ width: 'auto' }}>
                  <button type="button" className="cbt-tool-btn cbt-tool-btn--secondary cbt-tool-btn--sm" onClick={() => sigInputRef.current?.click()}>Upload Image</button>
                  <button type="button" className="cbt-tool-btn cbt-tool-btn--danger cbt-tool-btn--sm" onClick={clearPad}><IconRotateCcw size={13} /><span>Clear</span></button>
                </div>
              </div>
              <canvas
                ref={padRef}
                width={600}
                height={180}
                className="cbt-tool-sign-pad"
                style={{ height: 140 }}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  drawingRef.current = true;
                  lastRef.current = getPadPt(e);
                }}
                onPointerMove={(e) => {
                  if (!drawingRef.current || !padRef.current || !lastRef.current) return;
                  const ctx = padRef.current.getContext('2d')!;
                  const pt = getPadPt(e);
                  ctx.strokeStyle = inkColor;
                  ctx.lineWidth = 4;
                  ctx.lineCap = 'round';
                  ctx.beginPath();
                  ctx.moveTo(lastRef.current.x, lastRef.current.y);
                  ctx.lineTo(pt.x, pt.y);
                  ctx.stroke();
                  lastRef.current = pt;
                }}
                onPointerUp={() => { drawingRef.current = false; lastRef.current = null; savePadToSig(); }}
              />
              <div className="cbt-tool-color-row" style={{ marginTop: 10 }}>
                {['#0f172a', '#0b2f7a', '#1d4ed8'].map((c) => (
                  <button key={c} type="button" className={`cbt-tool-swatch${inkColor === c ? ' is-active' : ''}`} style={{ background: c }} onClick={() => setInkColor(c)} />
                ))}
                <span style={{ fontSize: '0.78rem', color: '#64748b' }}>Sign ink color</span>
              </div>
            </div>

            <div className="cbt-tool-subpanel">
              <div className="cbt-tool-subpanel-title">2. Position &amp; Size</div>
              <div className="cbt-tool-stack" style={{ gap: 10 }}>
                <div className="cbt-tool-row-2">
                  <div className="cbt-tool-field">
                    <label className="cbt-tool-label" htmlFor="spdf-page">Page ({totalPages} total)</label>
                    <input id="spdf-page" type="number" className="cbt-tool-input" min={1} max={totalPages} value={pageNum} onChange={(e) => setPageNum(Math.max(1, Math.min(totalPages, Number(e.target.value) || 1)))} />
                  </div>
                  <div className="cbt-tool-field">
                    <label className="cbt-tool-label"><span>Size</span><span className="cbt-tool-label-hint">{sigWidthPct}%</span></label>
                    <input type="range" className="cbt-tool-range" min={10} max={60} value={sigWidthPct} onChange={(e) => setSigWidthPct(Number(e.target.value))} />
                  </div>
                </div>
                <div className="cbt-tool-row-2">
                  <div className="cbt-tool-field">
                    <label className="cbt-tool-label"><span>Horizontal (X)</span><span className="cbt-tool-label-hint">{posX}%</span></label>
                    <input type="range" className="cbt-tool-range" min={10} max={90} value={posX} onChange={(e) => setPosX(Number(e.target.value))} />
                  </div>
                  <div className="cbt-tool-field">
                    <label className="cbt-tool-label"><span>Vertical (Y)</span><span className="cbt-tool-label-hint">{posY}%</span></label>
                    <input type="range" className="cbt-tool-range" min={8} max={92} value={posY} onChange={(e) => setPosY(Number(e.target.value))} />
                  </div>
                </div>
                <label className="cbt-tool-check"><input type="checkbox" checked={applyAll} onChange={(e) => setApplyAll(e.target.checked)} /> Apply signature to all pages</label>
              </div>
            </div>

            <button type="button" className="cbt-tool-btn cbt-tool-btn--success cbt-tool-btn--lg" disabled={saving || !sigDataUrl} onClick={() => void handleApplyAndDownload()}>
              <IconDownload size={18} /><span>{saving ? 'Signing PDF...' : 'Sign & Download PDF'}</span>
            </button>
            {doneMsg && <div className="cbt-tool-alert cbt-tool-alert--ok"><IconCheckCircle size={18} className="cbt-tool-alert-icon" /><span>{doneMsg}</span></div>}
          </div>

          <div className="cbt-tool-preview-box cbt-tool-preview-box--output">
            <div className="cbt-tool-preview-head">
              <span style={{ color: '#0044cc' }}>Page {pageNum} Placement Preview</span>
              <span>{formatBytes(pdfFile.size)}</span>
            </div>
            <div style={{ position: 'relative', width: '100%', aspectRatio: String(pageAspect), background: '#ffffff', borderRadius: 8, overflow: 'hidden', border: '1px solid #cbd5e1', cursor: 'crosshair' }}
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                setPosX(Math.round(((e.clientX - r.left) / r.width) * 100));
                setPosY(Math.round(((e.clientY - r.top) / r.height) * 100));
              }}
            >
              {pageImg && <img src={pageImg} alt={`PDF page ${pageNum}`} style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', pointerEvents: 'none' }} />}
              {sigDataUrl && (
                <img
                  src={sigDataUrl}
                  alt="Signature overlay"
                  style={{
                    position: 'absolute',
                    left: `${posX}%`,
                    top: `${posY}%`,
                    width: `${sigWidthPct}%`,
                    transform: 'translate(-50%, -50%)',
                    pointerEvents: 'none',
                    border: '1.5px dashed #2563eb',
                    borderRadius: 4,
                  }}
                />
              )}
            </div>
            <p style={{ fontSize: '0.76rem', color: '#64748b', textAlign: 'center' }}>Tap or click anywhere on the page to place your signature.</p>
          </div>
        </div>
      )}
    </section>
  );
}
