'use client';

import React, { useRef, useState } from 'react';
import { formatBytes, sanitizeBaseName } from '../_lib/image-utils';
import { downloadBlob } from '../_lib/pdf-builder';
import { loadPdfLib, uint8ToPdfBlob } from '../_lib/pdflib-client';
import { IconAlertTriangle, IconCheckCircle, IconDownload, IconHash, IconTrash, IconUpload } from '../_components/ToolIcons';

type Pos = 'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-center' | 'top-right' | 'top-left';
type NumFmt = 'n' | 'page-n' | 'n-of-t' | 'page-n-of-t';

export default function AddPageNumbersClient() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<ArrayBuffer | null>(null);
  const [totalPages, setTotalPages] = useState(0);
  const [position, setPosition] = useState<Pos>('bottom-center');
  const [numFmt, setNumFmt] = useState<NumFmt>('page-n-of-t');
  const [startNum, setStartNum] = useState(1);
  const [fontSize, setFontSize] = useState(11);
  const [marginPt, setMarginPt] = useState(24);
  const [skipFirst, setSkipFirst] = useState(false);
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

  const handleApply = async () => {
    if (!bytes || !file) return;
    setErrorMsg('');
    setDoneMsg('');
    setSaving(true);
    try {
      const { PDFDocument, StandardFonts, rgb } = await loadPdfLib();
      const doc = await PDFDocument.load(bytes.slice(0));
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const count = doc.getPageCount();
      const endNum = startNum + count - 1 - (skipFirst ? 1 : 0);

      for (let i = 0; i < count; i++) {
        if (skipFirst && i === 0) continue;
        const n = startNum + i - (skipFirst ? 1 : 0);
        const label =
          numFmt === 'n'
            ? `${n}`
            : numFmt === 'page-n'
              ? `Page ${n}`
              : numFmt === 'n-of-t'
                ? `${n} / ${endNum}`
                : `Page ${n} of ${endNum}`;

        const page = doc.getPage(i);
        const { width, height } = page.getSize();
        const tw = font.widthOfTextAtSize(label, fontSize);
        const isTop = position.startsWith('top');
        const y = isTop ? height - marginPt : marginPt;
        const x = position.endsWith('left') ? marginPt : position.endsWith('right') ? width - tw - marginPt : (width - tw) / 2;

        page.drawText(label, { x, y, size: fontSize, font, color: rgb(0.2, 0.25, 0.33) });
      }

      const out = await doc.save();
      downloadBlob(uint8ToPdfBlob(out), `cbtrank-${sanitizeBaseName(file.name, 'doc')}-numbered.pdf`);
      setDoneMsg('Page numbers added losslessly and downloaded!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to add page numbers.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="cbt-tool-card">
      <div className="cbt-tool-card-header">
        <h2 className="cbt-tool-card-title"><IconHash size={18} /><span>Add Page Numbers to PDF</span></h2>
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
          <div className="cbt-tool-dropzone-title">Upload PDF to Insert Page Numbers</div>
          <div className="cbt-tool-dropzone-sub">Choose position, format (&ldquo;Page 1 of N&rdquo; or &ldquo;1&rdquo;), starting number, and optionally skip the cover page.</div>
          <span className="cbt-tool-btn cbt-tool-btn--primary" style={{ marginTop: 6 }}><IconUpload size={16} /><span>Choose PDF</span></span>
        </div>
      ) : (
        <div className="cbt-tool-stack" style={{ gap: 14 }}>
          <div className="cbt-tool-file-bar" style={{ marginBottom: 0 }}>
            <div className="cbt-tool-file-meta"><strong>{file.name}</strong> • {formatBytes(file.size)} • {totalPages} pages</div>
          </div>
          <div className="cbt-tool-subpanel">
            <div className="cbt-tool-stack" style={{ gap: 12 }}>
              <div className="cbt-tool-row-2">
                <div className="cbt-tool-field">
                  <label className="cbt-tool-label" htmlFor="pn-pos">Position</label>
                  <select id="pn-pos" className="cbt-tool-select" value={position} onChange={(e) => setPosition(e.target.value as Pos)}>
                    <option value="bottom-center">Bottom Center</option>
                    <option value="bottom-right">Bottom Right</option>
                    <option value="bottom-left">Bottom Left</option>
                    <option value="top-center">Top Center</option>
                    <option value="top-right">Top Right</option>
                    <option value="top-left">Top Left</option>
                  </select>
                </div>
                <div className="cbt-tool-field">
                  <label className="cbt-tool-label" htmlFor="pn-fmt">Number Format</label>
                  <select id="pn-fmt" className="cbt-tool-select" value={numFmt} onChange={(e) => setNumFmt(e.target.value as NumFmt)}>
                    <option value="page-n-of-t">Page 1 of N</option>
                    <option value="n-of-t">1 / N</option>
                    <option value="page-n">Page 1</option>
                    <option value="n">1</option>
                  </select>
                </div>
              </div>
              <div className="cbt-tool-row-3">
                <div className="cbt-tool-field"><label className="cbt-tool-label" htmlFor="pn-start">Start At</label><input id="pn-start" type="number" className="cbt-tool-input" min={1} value={startNum} onChange={(e) => setStartNum(Math.max(1, Number(e.target.value) || 1))} /></div>
                <div className="cbt-tool-field"><label className="cbt-tool-label" htmlFor="pn-size">Font Size (pt)</label><input id="pn-size" type="number" className="cbt-tool-input" min={7} max={32} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value) || 11)} /></div>
                <div className="cbt-tool-field"><label className="cbt-tool-label" htmlFor="pn-m">Margin (pt)</label><input id="pn-m" type="number" className="cbt-tool-input" min={10} max={80} value={marginPt} onChange={(e) => setMarginPt(Number(e.target.value) || 24)} /></div>
              </div>
              <label className="cbt-tool-check"><input type="checkbox" checked={skipFirst} onChange={(e) => setSkipFirst(e.target.checked)} /> Skip first page (cover page)</label>
            </div>
          </div>
          <button type="button" className="cbt-tool-btn cbt-tool-btn--success cbt-tool-btn--lg" disabled={saving} onClick={() => void handleApply()}>
            <IconDownload size={18} /><span>{saving ? 'Numbering...' : 'Add Page Numbers & Download'}</span>
          </button>
          {doneMsg && <div className="cbt-tool-alert cbt-tool-alert--ok"><IconCheckCircle size={18} className="cbt-tool-alert-icon" /><span>{doneMsg}</span></div>}
        </div>
      )}
    </section>
  );
}
