'use client';

import React, { useRef, useState } from 'react';
import { formatBytes, sanitizeBaseName } from '../_lib/image-utils';
import { downloadBlob, parsePageRange } from '../_lib/pdf-builder';
import { loadPdfLib, uint8ToPdfBlob } from '../_lib/pdflib-client';
import { IconAlertTriangle, IconCheckCircle, IconDownload, IconRotateCw, IconTrash, IconUpload } from '../_components/ToolIcons';

export default function RotatePdfClient() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<ArrayBuffer | null>(null);
  const [totalPages, setTotalPages] = useState(0);
  const [angle, setAngle] = useState<90 | 180 | 270>(90);
  const [scope, setScope] = useState<'all' | 'odd' | 'even' | 'custom'>('all');
  const [customRange, setCustomRange] = useState('');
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
      setCustomRange(`1-${doc.getPageCount()}`);
    } catch {
      setErrorMsg('Could not open PDF. Make sure it is valid and not password-protected.');
    }
  };

  const handleRotate = async () => {
    if (!bytes || !file) return;
    setErrorMsg('');
    setDoneMsg('');
    setSaving(true);
    try {
      let targetNums: number[];
      if (scope === 'all') targetNums = Array.from({ length: totalPages }, (_, i) => i + 1);
      else if (scope === 'odd') targetNums = Array.from({ length: totalPages }, (_, i) => i + 1).filter((n) => n % 2 === 1);
      else if (scope === 'even') targetNums = Array.from({ length: totalPages }, (_, i) => i + 1).filter((n) => n % 2 === 0);
      else targetNums = parsePageRange(customRange, totalPages);

      const { PDFDocument, degrees } = await loadPdfLib();
      const doc = await PDFDocument.load(bytes.slice(0));
      for (const n of targetNums) {
        const page = doc.getPage(n - 1);
        const cur = page.getRotation()?.angle || 0;
        page.setRotation(degrees((cur + angle) % 360));
      }
      const out = await doc.save();
      downloadBlob(uint8ToPdfBlob(out), `cbtrank-${sanitizeBaseName(file.name, 'doc')}-rotated.pdf`);
      setDoneMsg(`Rotated ${targetNums.length} page${targetNums.length > 1 ? 's' : ''} by ${angle}° losslessly!`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Rotation failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="cbt-tool-card">
      <div className="cbt-tool-card-header">
        <h2 className="cbt-tool-card-title"><IconRotateCw size={18} /><span>Rotate PDF (Lossless)</span></h2>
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
          <div className="cbt-tool-dropzone-title">Upload PDF to Rotate Pages</div>
          <div className="cbt-tool-dropzone-sub">Rotate all, odd, even, or specific PDF pages by 90°, 180°, or 270° with zero quality loss.</div>
          <span className="cbt-tool-btn cbt-tool-btn--primary" style={{ marginTop: 6 }}><IconUpload size={16} /><span>Choose PDF</span></span>
        </div>
      ) : (
        <div className="cbt-tool-stack" style={{ gap: 16 }}>
          <div className="cbt-tool-file-bar" style={{ marginBottom: 0 }}>
            <div className="cbt-tool-file-meta"><strong>{file.name}</strong> • {formatBytes(file.size)} • {totalPages} pages</div>
          </div>
          <div className="cbt-tool-subpanel">
            <div className="cbt-tool-stack" style={{ gap: 12 }}>
              <div className="cbt-tool-field">
                <span className="cbt-tool-label">Rotation Angle</span>
                <div className="cbt-tool-preset-bar" style={{ marginBottom: 0 }}>
                  {([90, 180, 270] as const).map((a) => (
                    <button key={a} type="button" className={`cbt-tool-chip${angle === a ? ' is-active' : ''}`} onClick={() => setAngle(a)}>
                      {a === 90 ? '90° Clockwise' : a === 180 ? '180° Flip' : '90° Anti-Clockwise (270°)'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="cbt-tool-field">
                <span className="cbt-tool-label">Apply To</span>
                <div className="cbt-tool-preset-bar" style={{ marginBottom: 0 }}>
                  {(['all', 'odd', 'even', 'custom'] as const).map((s) => (
                    <button key={s} type="button" className={`cbt-tool-chip${scope === s ? ' is-active' : ''}`} onClick={() => setScope(s)}>
                      {s === 'all' ? 'All Pages' : s === 'odd' ? 'Odd Pages' : s === 'even' ? 'Even Pages' : 'Custom Range'}
                    </button>
                  ))}
                </div>
              </div>
              {scope === 'custom' && (
                <div className="cbt-tool-field">
                  <label className="cbt-tool-label" htmlFor="rot-range">Page Range (e.g. 1-3, 5)</label>
                  <input id="rot-range" type="text" className="cbt-tool-input" value={customRange} onChange={(e) => setCustomRange(e.target.value)} />
                </div>
              )}
            </div>
          </div>
          <button type="button" className="cbt-tool-btn cbt-tool-btn--success cbt-tool-btn--lg" disabled={saving} onClick={() => void handleRotate()}>
            <IconDownload size={18} /><span>{saving ? 'Rotating...' : 'Rotate & Download PDF'}</span>
          </button>
          {doneMsg && <div className="cbt-tool-alert cbt-tool-alert--ok"><IconCheckCircle size={18} className="cbt-tool-alert-icon" /><span>{doneMsg}</span></div>}
        </div>
      )}
    </section>
  );
}
