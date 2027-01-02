'use client';

import React, { useRef, useState } from 'react';
import { formatBytes, sanitizeBaseName } from '../_lib/image-utils';
import { downloadBlob } from '../_lib/pdf-builder';
import { loadPdfLib, uint8ToPdfBlob } from '../_lib/pdflib-client';
import { IconAlertTriangle, IconCheckCircle, IconDownload, IconPrinter, IconTrash, IconUpload } from '../_components/ToolIcons';

type PerSheet = 2 | 4 | 6 | 9;

export default function PdfNUpClient() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<ArrayBuffer | null>(null);
  const [totalPages, setTotalPages] = useState(0);
  const [perSheet, setPerSheet] = useState<PerSheet>(4);
  const [paper, setPaper] = useState<'a4' | 'letter'>('a4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('landscape');
  const [gapPt, setGapPt] = useState(12);
  const [showBorder, setShowBorder] = useState(true);
  const [saving, setSaving] = useState(false);
  const [doneMsg, setDoneMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleLoad = async (f: File) => {
    setErrorMsg('');
    setDoneMsg('');
    try {
      const { PDFDocument } = await loadPdfLib();
      const buf = await f.arrayBuffer();
      const doc = await PDFDocument.load(buf.slice(0));
      setFile(f);
      setBytes(buf);
      setTotalPages(doc.getPageCount());
    } catch {
      setErrorMsg('Could not open PDF file.');
    }
  };

  const handleBuild = async () => {
    if (!bytes || !file) return;
    setErrorMsg('');
    setDoneMsg('');
    setSaving(true);
    try {
      const { PDFDocument, rgb } = await loadPdfLib();
      const src = await PDFDocument.load(bytes.slice(0));
      const out = await PDFDocument.create();
      const indices = src.getPageIndices();
      const embedded = await out.embedPdf(src, indices);

      const baseW = paper === 'a4' ? 595.28 : 612;
      const baseH = paper === 'a4' ? 841.89 : 792;
      const pageW = orientation === 'landscape' ? baseH : baseW;
      const pageH = orientation === 'landscape' ? baseW : baseH;

      const cols = perSheet === 2 ? (orientation === 'landscape' ? 2 : 1) : perSheet === 4 ? 2 : perSheet === 6 ? (orientation === 'landscape' ? 3 : 2) : 3;
      const rows = Math.ceil(perSheet / cols);
      const margin = 18;
      const cellW = (pageW - margin * 2 - gapPt * (cols - 1)) / cols;
      const cellH = (pageH - margin * 2 - gapPt * (rows - 1)) / rows;

      for (let start = 0; start < embedded.length; start += perSheet) {
        const sheet = out.addPage([pageW, pageH]);
        for (let slot = 0; slot < perSheet && start + slot < embedded.length; slot++) {
          const ep = embedded[start + slot];
          const c = slot % cols;
          const r = Math.floor(slot / cols);
          const x0 = margin + c * (cellW + gapPt);
          const y0 = pageH - margin - (r + 1) * cellH - r * gapPt;
          const scale = Math.min(cellW / ep.width, cellH / ep.height);
          const dw = ep.width * scale;
          const dh = ep.height * scale;
          const dx = x0 + (cellW - dw) / 2;
          const dy = y0 + (cellH - dh) / 2;
          sheet.drawPage(ep, { x: dx, y: dy, width: dw, height: dh });
          if (showBorder) {
            sheet.drawRectangle({ x: x0, y: y0, width: cellW, height: cellH, borderColor: rgb(0.75, 0.8, 0.88), borderWidth: 0.7 });
          }
        }
      }

      const outBytes = await out.save();
      downloadBlob(uint8ToPdfBlob(outBytes), `cbtrank-${sanitizeBaseName(file.name, 'doc')}-${perSheet}up.pdf`);
      setDoneMsg(`Created ${Math.ceil(embedded.length / perSheet)}-sheet ${perSheet}-in-1 PDF losslessly!`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to build N-Up PDF.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="cbt-tool-card">
      <div className="cbt-tool-card-header">
        <h2 className="cbt-tool-card-title"><IconPrinter size={18} /><span>Multiple Pages Per Sheet (N-Up PDF)</span></h2>
        {file && (
          <button type="button" className="cbt-tool-btn cbt-tool-btn--danger cbt-tool-btn--sm" onClick={() => { setFile(null); setBytes(null); setDoneMsg(''); }}>
            <IconTrash size={14} /><span>Remove</span>
          </button>
        )}
      </div>
      {errorMsg && <div className="cbt-tool-alert cbt-tool-alert--err" style={{ marginBottom: 14 }}><IconAlertTriangle size={18} className="cbt-tool-alert-icon" /><span>{errorMsg}</span></div>}
      <input ref={inputRef} type="file" accept="application/pdf,.pdf" style={{ display: 'none' }} onChange={(e) => e.target.files?.[0] && void handleLoad(e.target.files[0])} />

      {!file ? (
        <div className="cbt-tool-dropzone" role="button" tabIndex={0} onClick={() => inputRef.current?.click()} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}>
          <div className="cbt-tool-dropzone-icon"><IconUpload size={28} /></div>
          <div className="cbt-tool-dropzone-title">Upload PDF for Multi-Page Print Layout</div>
          <div className="cbt-tool-dropzone-sub">Combine 2, 4, 6, or 9 pages onto each A4/Letter sheet losslessly — perfect for notes, handouts &amp; admit cards.</div>
          <span className="cbt-tool-btn cbt-tool-btn--primary" style={{ marginTop: 6 }}><IconUpload size={16} /><span>Choose PDF</span></span>
        </div>
      ) : (
        <div className="cbt-tool-stack" style={{ gap: 14 }}>
          <div className="cbt-tool-file-bar" style={{ marginBottom: 0 }}>
            <div className="cbt-tool-file-meta"><strong>{file.name}</strong> • {formatBytes(file.size)} • {totalPages} pages → <strong>{Math.ceil(totalPages / perSheet)}</strong> sheet{Math.ceil(totalPages / perSheet) > 1 ? 's' : ''}</div>
          </div>
          <div className="cbt-tool-subpanel">
            <div className="cbt-tool-stack" style={{ gap: 12 }}>
              <div className="cbt-tool-field">
                <span className="cbt-tool-label">Pages Per Sheet</span>
                <div className="cbt-tool-preset-bar" style={{ marginBottom: 0 }}>
                  {([2, 4, 6, 9] as PerSheet[]).map((n) => (
                    <button key={n} type="button" className={`cbt-tool-chip${perSheet === n ? ' is-active' : ''}`} onClick={() => setPerSheet(n)}>
                      {n} Pages / Sheet
                    </button>
                  ))}
                </div>
              </div>
              <div className="cbt-tool-row-3">
                <div className="cbt-tool-field"><label className="cbt-tool-label">Paper</label><select className="cbt-tool-select" value={paper} onChange={(e) => setPaper(e.target.value as 'a4' | 'letter')}><option value="a4">A4</option><option value="letter">Letter</option></select></div>
                <div className="cbt-tool-field"><label className="cbt-tool-label">Orientation</label><select className="cbt-tool-select" value={orientation} onChange={(e) => setOrientation(e.target.value as 'portrait' | 'landscape')}><option value="landscape">Landscape</option><option value="portrait">Portrait</option></select></div>
                <div className="cbt-tool-field"><label className="cbt-tool-label">Gap (pt)</label><input type="number" className="cbt-tool-input" min={0} max={40} value={gapPt} onChange={(e) => setGapPt(Number(e.target.value) || 0)} /></div>
              </div>
              <label className="cbt-tool-check"><input type="checkbox" checked={showBorder} onChange={(e) => setShowBorder(e.target.checked)} /> Draw border around each page slot</label>
            </div>
          </div>
          <button type="button" className="cbt-tool-btn cbt-tool-btn--success cbt-tool-btn--lg" disabled={saving} onClick={() => void handleBuild()}>
            <IconDownload size={18} /><span>{saving ? 'Generating...' : 'Build & Download N-Up PDF'}</span>
          </button>
          {doneMsg && <div className="cbt-tool-alert cbt-tool-alert--ok"><IconCheckCircle size={18} className="cbt-tool-alert-icon" /><span>{doneMsg}</span></div>}
        </div>
      )}
    </section>
  );
}
