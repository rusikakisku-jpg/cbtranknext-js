'use client';

import React, { useRef, useState } from 'react';
import { formatBytes, sanitizeBaseName } from '../_lib/image-utils';
import { downloadBlob, parsePageRange } from '../_lib/pdf-builder';
import { hexToRgbFloats, loadPdfLib, uint8ToPdfBlob } from '../_lib/pdflib-client';
import { IconAlertTriangle, IconCheckCircle, IconDownload, IconTrash, IconType, IconUpload } from '../_components/ToolIcons';

export default function WatermarkPdfClient() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<ArrayBuffer | null>(null);
  const [totalPages, setTotalPages] = useState(0);
  const [text, setText] = useState('SELF ATTESTED');
  const [fontSize, setFontSize] = useState(44);
  const [opacity, setOpacity] = useState(0.25);
  const [angle, setAngle] = useState(35);
  const [color, setColor] = useState('#334155');
  const [pageRange, setPageRange] = useState('');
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
      setPageRange('');
    } catch {
      setErrorMsg('Could not open PDF file.');
    }
  };

  const handleApply = async () => {
    if (!bytes || !file || !text.trim()) return;
    setErrorMsg('');
    setDoneMsg('');
    setSaving(true);
    try {
      const targetPages = parsePageRange(pageRange, totalPages);
      const { PDFDocument, StandardFonts, rgb, degrees } = await loadPdfLib();
      const doc = await PDFDocument.load(bytes.slice(0));
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const [r, g, b] = hexToRgbFloats(color);
      const cleanText = text.trim();

      for (const n of targetPages) {
        const page = doc.getPage(n - 1);
        const { width, height } = page.getSize();
        const tw = font.widthOfTextAtSize(cleanText, fontSize);
        const rad = (angle * Math.PI) / 180;
        const x = width / 2 - (tw / 2) * Math.cos(rad);
        const y = height / 2 - (tw / 2) * Math.sin(rad);
        page.drawText(cleanText, {
          x,
          y,
          size: fontSize,
          font,
          color: rgb(r, g, b),
          opacity,
          rotate: degrees(angle),
        });
      }

      const out = await doc.save();
      downloadBlob(uint8ToPdfBlob(out), `cbtrank-${sanitizeBaseName(file.name, 'doc')}-watermarked.pdf`);
      setDoneMsg(`Watermark added to ${targetPages.length} page${targetPages.length > 1 ? 's' : ''}!`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to apply watermark.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="cbt-tool-card">
      <div className="cbt-tool-card-header">
        <h2 className="cbt-tool-card-title"><IconType size={18} /><span>Watermark PDF (Lossless)</span></h2>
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
          <div className="cbt-tool-dropzone-title">Upload PDF to Stamp Watermark</div>
          <div className="cbt-tool-dropzone-sub">Add diagonal text like &ldquo;SELF ATTESTED&rdquo;, &ldquo;CONFIDENTIAL&rdquo;, or custom exam labels cleanly across pages.</div>
          <span className="cbt-tool-btn cbt-tool-btn--primary" style={{ marginTop: 6 }}><IconUpload size={16} /><span>Choose PDF</span></span>
        </div>
      ) : (
        <div className="cbt-tool-stack" style={{ gap: 14 }}>
          <div className="cbt-tool-file-bar" style={{ marginBottom: 0 }}>
            <div className="cbt-tool-file-meta"><strong>{file.name}</strong> • {formatBytes(file.size)} • {totalPages} pages</div>
          </div>
          <div className="cbt-tool-subpanel">
            <div className="cbt-tool-stack" style={{ gap: 12 }}>
              <div className="cbt-tool-field">
                <label className="cbt-tool-label" htmlFor="wm-text">Watermark Text</label>
                <input id="wm-text" type="text" className="cbt-tool-input" value={text} onChange={(e) => setText(e.target.value)} />
              </div>
              <div className="cbt-tool-preset-bar" style={{ marginBottom: 0 }}>
                {['SELF ATTESTED', 'CONFIDENTIAL', 'FOR EXAM ONLY', 'SAMPLE', 'DRAFT'].map((t) => (
                  <button key={t} type="button" className={`cbt-tool-chip${text === t ? ' is-active' : ''}`} onClick={() => setText(t)}>{t}</button>
                ))}
              </div>
              <div className="cbt-tool-row-3">
                <div className="cbt-tool-field"><label className="cbt-tool-label"><span>Size</span><span className="cbt-tool-label-hint">{fontSize}px</span></label><input type="range" className="cbt-tool-range" min={14} max={96} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} /></div>
                <div className="cbt-tool-field"><label className="cbt-tool-label"><span>Opacity</span><span className="cbt-tool-label-hint">{Math.round(opacity * 100)}%</span></label><input type="range" className="cbt-tool-range" min={0.05} max={0.9} step={0.05} value={opacity} onChange={(e) => setOpacity(parseFloat(e.target.value))} /></div>
                <div className="cbt-tool-field"><label className="cbt-tool-label"><span>Angle</span><span className="cbt-tool-label-hint">{angle}°</span></label><input type="range" className="cbt-tool-range" min={-60} max={60} value={angle} onChange={(e) => setAngle(Number(e.target.value))} /></div>
              </div>
              <div className="cbt-tool-row-2">
                <div className="cbt-tool-field"><span className="cbt-tool-label">Color</span><input type="color" className="cbt-tool-color-input" style={{ width: '100%', height: 42 }} value={color} onChange={(e) => setColor(e.target.value)} /></div>
                <div className="cbt-tool-field"><label className="cbt-tool-label" htmlFor="wm-range">Pages (Optional, blank = all)</label><input id="wm-range" type="text" className="cbt-tool-input" placeholder={`1-${totalPages}`} value={pageRange} onChange={(e) => setPageRange(e.target.value)} /></div>
              </div>
            </div>
          </div>
          <button type="button" className="cbt-tool-btn cbt-tool-btn--success cbt-tool-btn--lg" disabled={saving || !text.trim()} onClick={() => void handleApply()}>
            <IconDownload size={18} /><span>{saving ? 'Applying...' : 'Add Watermark & Download PDF'}</span>
          </button>
          {doneMsg && <div className="cbt-tool-alert cbt-tool-alert--ok"><IconCheckCircle size={18} className="cbt-tool-alert-icon" /><span>{doneMsg}</span></div>}
        </div>
      )}
    </section>
  );
}
