'use client';

import React, { useRef, useState } from 'react';
import { formatBytes, sanitizeBaseName } from '../_lib/image-utils';
import { downloadBlob, parsePageRange } from '../_lib/pdf-builder';
import { loadPdfLib, uint8ToPdfBlob } from '../_lib/pdflib-client';
import {
  IconAlertTriangle,
  IconDownload,
  IconFileText,
  IconScissors,
  IconTrash,
  IconUpload,
  IconZap,
} from '../_components/ToolIcons';

type SplitMode = 'extract' | 'remove' | 'every';

interface SplitPart {
  label: string;
  pages: number;
  blob: Blob;
}

export default function SplitPdfClient() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<ArrayBuffer | null>(null);
  const [totalPages, setTotalPages] = useState(0);
  const [mode, setMode] = useState<SplitMode>('extract');
  const [rangeText, setRangeText] = useState('1');
  const [everyN, setEveryN] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [parts, setParts] = useState<SplitPart[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleLoad = async (file: File) => {
    setErrorMsg('');
    setParts([]);
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setErrorMsg('Please select a valid PDF file.');
      return;
    }
    try {
      const { PDFDocument } = await loadPdfLib();
      const bytes = await file.arrayBuffer();
      const doc = await PDFDocument.load(bytes.slice(0));
      setPdfFile(file);
      setPdfBytes(bytes);
      setTotalPages(doc.getPageCount());
      setRangeText(`1-${Math.min(2, doc.getPageCount())}`);
    } catch (err) {
      setErrorMsg(err instanceof Error && /encrypt|password/i.test(err.message) ? 'This PDF is password-protected.' : 'Could not open PDF file.');
    }
  };

  const handleSplit = async () => {
    if (!pdfBytes || !pdfFile) return;
    setErrorMsg('');
    setParts([]);
    setIsProcessing(true);
    try {
      const { PDFDocument } = await loadPdfLib();
      const src = await PDFDocument.load(pdfBytes.slice(0));
      const base = sanitizeBaseName(pdfFile.name, 'doc');
      const created: SplitPart[] = [];

      if (mode === 'extract') {
        const picked = parsePageRange(rangeText, totalPages);
        const out = await PDFDocument.create();
        const copied = await out.copyPages(src, picked.map((n) => n - 1));
        copied.forEach((p) => out.addPage(p));
        created.push({
          label: `${base}-extracted.pdf`,
          pages: copied.length,
          blob: uint8ToPdfBlob(await out.save()),
        });
      } else if (mode === 'remove') {
        const removeSet = new Set(parsePageRange(rangeText, totalPages));
        const keep = Array.from({ length: totalPages }, (_, i) => i + 1).filter((n) => !removeSet.has(n));
        if (keep.length === 0) throw new Error('Cannot remove all pages from the PDF.');
        const out = await PDFDocument.create();
        const copied = await out.copyPages(src, keep.map((n) => n - 1));
        copied.forEach((p) => out.addPage(p));
        created.push({
          label: `${base}-trimmed.pdf`,
          pages: copied.length,
          blob: uint8ToPdfBlob(await out.save()),
        });
      } else {
        const step = Math.max(1, Math.min(totalPages, everyN));
        for (let start = 0; start < totalPages; start += step) {
          const end = Math.min(totalPages, start + step);
          const indices = Array.from({ length: end - start }, (_, k) => start + k);
          const out = await PDFDocument.create();
          const copied = await out.copyPages(src, indices);
          copied.forEach((p) => out.addPage(p));
          created.push({
            label: `${base}-p${start + 1}${end > start + 1 ? `-${end}` : ''}.pdf`,
            pages: copied.length,
            blob: uint8ToPdfBlob(await out.save()),
          });
        }
      }
      setParts(created);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to split PDF.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <section className="cbt-tool-card">
      <div className="cbt-tool-card-header">
        <h2 className="cbt-tool-card-title">
          <IconScissors size={18} />
          <span>Split / Extract / Remove PDF Pages</span>
        </h2>
        {pdfFile && (
          <button
            type="button"
            className="cbt-tool-btn cbt-tool-btn--danger cbt-tool-btn--sm"
            onClick={() => {
              setPdfFile(null);
              setPdfBytes(null);
              setTotalPages(0);
              setParts([]);
              if (inputRef.current) inputRef.current.value = '';
            }}
          >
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
          <div className="cbt-tool-dropzone-title">Upload PDF to Split or Extract Pages</div>
          <div className="cbt-tool-dropzone-sub">Losslessly extract ranges, remove unwanted pages, or split every N pages right inside your browser.</div>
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
            <div className="cbt-tool-preset-bar" style={{ marginBottom: 12 }}>
              <button type="button" className={`cbt-tool-chip${mode === 'extract' ? ' is-active' : ''}`} onClick={() => { setMode('extract'); setParts([]); }}>Extract Pages</button>
              <button type="button" className={`cbt-tool-chip${mode === 'remove' ? ' is-active' : ''}`} onClick={() => { setMode('remove'); setParts([]); }}>Remove Pages</button>
              <button type="button" className={`cbt-tool-chip${mode === 'every' ? ' is-active' : ''}`} onClick={() => { setMode('every'); setParts([]); }}>Split Every N Pages</button>
            </div>

            {mode === 'every' ? (
              <div className="cbt-tool-field">
                <label className="cbt-tool-label" htmlFor="sp-n">Pages Per Output PDF</label>
                <input id="sp-n" type="number" className="cbt-tool-input" min={1} max={Math.max(1, totalPages)} value={everyN} onChange={(e) => setEveryN(Number(e.target.value) || 1)} />
              </div>
            ) : (
              <div className="cbt-tool-field">
                <label className="cbt-tool-label" htmlFor="sp-range">
                  <span>{mode === 'extract' ? 'Pages to Extract' : 'Pages to Remove'}</span>
                  <span className="cbt-tool-label-hint">e.g. 1-3, 5</span>
                </label>
                <input id="sp-range" type="text" className="cbt-tool-input" value={rangeText} onChange={(e) => setRangeText(e.target.value)} placeholder={`1-${totalPages}`} />
              </div>
            )}
          </div>

          <button type="button" className="cbt-tool-btn cbt-tool-btn--primary cbt-tool-btn--lg" disabled={isProcessing} onClick={() => void handleSplit()}>
            <IconZap size={18} />
            <span>{isProcessing ? 'Processing...' : 'Split PDF'}</span>
          </button>

          {parts.length > 0 && (
            <div className="cbt-tool-batch-list">
              {parts.map((p, idx) => (
                <div key={p.label} className="cbt-tool-batch-item">
                  <span className="cbt-tool-file-icon" style={{ color: '#059669' }}><IconFileText size={16} /></span>
                  <div className="cbt-tool-batch-info">
                    <div className="cbt-tool-batch-name">{p.label}</div>
                    <div className="cbt-tool-batch-meta">{p.pages} page{p.pages > 1 ? 's' : ''} • {formatBytes(p.blob.size)}</div>
                  </div>
                  <button
                    type="button"
                    className="cbt-tool-btn cbt-tool-btn--success cbt-tool-btn--sm"
                    onClick={() => downloadBlob(p.blob, p.label)}
                  >
                    <IconDownload size={14} />
                    <span>{parts.length === 1 ? 'Download' : `Part ${idx + 1}`}</span>
                  </button>
                </div>
              ))}
              {parts.length > 1 && (
                <button
                  type="button"
                  className="cbt-tool-btn cbt-tool-btn--success"
                  onClick={() => parts.forEach((p, idx) => window.setTimeout(() => downloadBlob(p.blob, p.label), idx * 250))}
                >
                  <IconDownload size={16} />
                  <span>Download All {parts.length} PDFs</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
