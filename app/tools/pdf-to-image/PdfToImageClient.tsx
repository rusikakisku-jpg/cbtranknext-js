'use client';

import React, { useEffect, useRef, useState } from 'react';
import { openPdfFromBytes, type PdfDocumentProxy } from '@/app/results/_lib/pdfjs-client';
import { formatBytes, getExtensionForFormat, sanitizeBaseName, type OutputFormat } from '../_lib/image-utils';
import { downloadBlob, parsePageRange } from '../_lib/pdf-builder';
import {
  IconAlertTriangle,
  IconDownload,
  IconFileText,
  IconImage,
  IconTrash,
  IconUpload,
  IconZap,
} from '../_components/ToolIcons';

interface RenderedPage {
  pageNum: number;
  blob: Blob;
  url: string;
  width: number;
  height: number;
}

export default function PdfToImageClient() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [totalPages, setTotalPages] = useState(0);
  const [dpi, setDpi] = useState(150);
  const [format, setFormat] = useState<OutputFormat>('image/jpeg');
  const [quality, setQuality] = useState(0.9);
  const [pageRange, setPageRange] = useState('');
  const [isRendering, setIsRendering] = useState(false);
  const [progress, setProgress] = useState(0);
  const [pages, setPages] = useState<RenderedPage[]>([]);
  const [errorMsg, setErrorMsg] = useState('');

  const inputRef = useRef<HTMLInputElement | null>(null);
  const docRef = useRef<PdfDocumentProxy | null>(null);
  const urlsRef = useRef<Set<string>>(new Set());

  const revokeAll = () => {
    urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    urlsRef.current.clear();
  };

  useEffect(() => {
    return () => {
      revokeAll();
      void docRef.current?.destroy().catch(() => {});
    };
  }, []);

  const handleLoad = async (file: File) => {
    setErrorMsg('');
    revokeAll();
    setPages([]);
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setErrorMsg('Please select a valid PDF file.');
      return;
    }
    try {
      await docRef.current?.destroy().catch(() => {});
      const bytes = await file.arrayBuffer();
      const doc = await openPdfFromBytes(bytes);
      docRef.current = doc;
      setPdfFile(file);
      setTotalPages(doc.numPages);
      setPageRange('');
    } catch (err) {
      setErrorMsg(err instanceof Error && /password/i.test(err.message) ? 'This PDF is password-protected.' : 'Could not open PDF file.');
    }
  };

  const handleConvert = async () => {
    if (!docRef.current || !pdfFile) return;
    setErrorMsg('');
    revokeAll();
    setPages([]);

    let selected: number[];
    try {
      selected = parsePageRange(pageRange, totalPages);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid page range.');
      return;
    }

    setIsRendering(true);
    setProgress(0);
    const out: RenderedPage[] = [];
    try {
      const scale = dpi / 72;
      for (let i = 0; i < selected.length; i++) {
        const pageNum = selected[i];
        const page = await docRef.current.getPage(pageNum);
        const vp = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(vp.width));
        canvas.height = Math.max(1, Math.round(vp.height));
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas context unavailable.');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;

        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error('Could not encode page.'))),
            format,
            format === 'image/png' ? undefined : quality,
          );
        });
        const url = URL.createObjectURL(blob);
        urlsRef.current.add(url);
        out.push({ pageNum, blob, url, width: canvas.width, height: canvas.height });
        canvas.width = 0;
        canvas.height = 0;
        page.cleanup?.();
        setProgress(Math.round(((i + 1) / selected.length) * 100));
      }
      setPages(out);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to convert PDF pages.');
    } finally {
      setIsRendering(false);
    }
  };

  const handleDownloadAll = () => {
    const base = sanitizeBaseName(pdfFile?.name || '', 'page');
    const ext = getExtensionForFormat(format);
    pages.forEach((p, idx) => {
      window.setTimeout(() => {
        downloadBlob(p.blob, `cbtrank-${base}-page-${p.pageNum}.${ext}`);
      }, idx * 240);
    });
  };

  const handleReset = () => {
    revokeAll();
    void docRef.current?.destroy().catch(() => {});
    docRef.current = null;
    setPdfFile(null);
    setTotalPages(0);
    setPages([]);
    setProgress(0);
    setErrorMsg('');
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <section className="cbt-tool-card">
      <div className="cbt-tool-card-header">
        <h2 className="cbt-tool-card-title">
          <IconImage size={18} />
          <span>PDF to JPG / PNG / WEBP</span>
        </h2>
        {pdfFile && (
          <button type="button" className="cbt-tool-btn cbt-tool-btn--danger cbt-tool-btn--sm" onClick={handleReset}>
            <IconTrash size={14} />
            <span>Remove</span>
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="cbt-tool-alert cbt-tool-alert--err" style={{ marginBottom: 14 }} role="alert">
          <IconAlertTriangle size={18} className="cbt-tool-alert-icon" />
          <span>{errorMsg}</span>
        </div>
      )}

      <input ref={inputRef} type="file" accept="application/pdf,.pdf" style={{ display: 'none' }} onChange={(e) => e.target.files?.[0] && void handleLoad(e.target.files[0])} />

      {!pdfFile ? (
        <div className="cbt-tool-dropzone" role="button" tabIndex={0} onClick={() => inputRef.current?.click()} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}>
          <div className="cbt-tool-dropzone-icon"><IconUpload size={28} /></div>
          <div className="cbt-tool-dropzone-title">Upload PDF to Export Pages as Images</div>
          <div className="cbt-tool-dropzone-sub">Extract high-resolution JPG, PNG, or WEBP images from any PDF page securely in your browser.</div>
          <span className="cbt-tool-btn cbt-tool-btn--primary" style={{ marginTop: 6 }}>
            <IconUpload size={16} />
            <span>Choose PDF File</span>
          </span>
        </div>
      ) : (
        <div className="cbt-tool-stack" style={{ gap: 16 }}>
          <div className="cbt-tool-file-bar">
            <div className="cbt-tool-file-bar-left">
              <span className="cbt-tool-file-icon" style={{ color: '#059669' }}><IconFileText size={18} /></span>
              <div>
                <div className="cbt-tool-file-name">{pdfFile.name}</div>
                <div className="cbt-tool-file-meta">{formatBytes(pdfFile.size)} • {totalPages} pages</div>
              </div>
            </div>
          </div>

          <div className="cbt-tool-subpanel">
            <div className="cbt-tool-row-3">
              <div className="cbt-tool-field">
                <label className="cbt-tool-label" htmlFor="p2i-fmt">Output Format</label>
                <select id="p2i-fmt" className="cbt-tool-select" value={format} onChange={(e) => setFormat(e.target.value as OutputFormat)}>
                  <option value="image/jpeg">JPG / JPEG</option>
                  <option value="image/png">PNG (Lossless)</option>
                  <option value="image/webp">WEBP</option>
                </select>
              </div>
              <div className="cbt-tool-field">
                <label className="cbt-tool-label" htmlFor="p2i-dpi">Resolution (DPI)</label>
                <select id="p2i-dpi" className="cbt-tool-select" value={dpi} onChange={(e) => setDpi(Number(e.target.value))}>
                  <option value={96}>96 DPI (Fast)</option>
                  <option value={150}>150 DPI (Standard)</option>
                  <option value={200}>200 DPI (High)</option>
                  <option value={300}>300 DPI (Print HD)</option>
                </select>
              </div>
              <div className="cbt-tool-field">
                <label className="cbt-tool-label" htmlFor="p2i-range">Pages (Optional)</label>
                <input id="p2i-range" type="text" className="cbt-tool-input" placeholder={`1-${totalPages}`} value={pageRange} onChange={(e) => setPageRange(e.target.value)} />
              </div>
            </div>
            {format !== 'image/png' && (
              <div className="cbt-tool-field" style={{ marginTop: 12 }}>
                <label className="cbt-tool-label">
                  <span>Quality</span>
                  <span className="cbt-tool-label-hint">{Math.round(quality * 100)}%</span>
                </label>
                <input type="range" className="cbt-tool-range" min={0.4} max={1} step={0.05} value={quality} onChange={(e) => setQuality(parseFloat(e.target.value))} />
              </div>
            )}
          </div>

          <button type="button" className="cbt-tool-btn cbt-tool-btn--primary cbt-tool-btn--lg" disabled={isRendering} onClick={() => void handleConvert()}>
            <IconZap size={18} />
            <span>{isRendering ? `Converting... ${progress}%` : 'Convert PDF Pages to Images'}</span>
          </button>

          {isRendering && (
            <div className="cbt-tool-progress-wrap"><div className="cbt-tool-progress-fill is-animated" style={{ width: `${progress}%` }} /></div>
          )}

          {pages.length > 0 && (
            <div className="cbt-tool-stack" style={{ gap: 14 }}>
              <div className="cbt-tool-card-header" style={{ marginBottom: 0, paddingBottom: 8 }}>
                <span className="cbt-tool-badge cbt-tool-badge--ok">{pages.length} image{pages.length > 1 ? 's' : ''} ready</span>
                <button type="button" className="cbt-tool-btn cbt-tool-btn--success cbt-tool-btn--sm" onClick={handleDownloadAll}>
                  <IconDownload size={14} />
                  <span>Download All</span>
                </button>
              </div>
              <div className="cbt-tool-thumb-grid">
                {pages.map((p) => (
                  <div key={p.pageNum} className="cbt-tool-thumb-item">
                    <img src={p.url} alt={`Page ${p.pageNum}`} />
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#334155', marginBottom: 5 }}>
                      Page {p.pageNum} • {formatBytes(p.blob.size)}
                    </div>
                    <button
                      type="button"
                      className="cbt-tool-btn cbt-tool-btn--secondary cbt-tool-btn--sm"
                      style={{ width: '100%', padding: '5px 8px', minHeight: 30, fontSize: '0.74rem' }}
                      onClick={() => downloadBlob(p.blob, `cbtrank-${sanitizeBaseName(pdfFile.name, 'page')}-p${p.pageNum}.${getExtensionForFormat(format)}`)}
                    >
                      <IconDownload size={12} />
                      <span>Save</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
