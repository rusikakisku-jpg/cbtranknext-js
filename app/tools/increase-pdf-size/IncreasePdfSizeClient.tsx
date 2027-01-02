'use client';

import React, { useRef, useState } from 'react';
import { formatBytes, sanitizeBaseName } from '../_lib/image-utils';
import { downloadBlob } from '../_lib/pdf-builder';
import { loadPdfLib, uint8ToPdfBlob } from '../_lib/pdflib-client';
import { IconAlertTriangle, IconCheckCircle, IconDownload, IconMaximize, IconTrash, IconUpload } from '../_components/ToolIcons';

export default function IncreasePdfSizeClient() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<ArrayBuffer | null>(null);
  const [targetKb, setTargetKb] = useState(100);
  const [working, setWorking] = useState(false);
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleLoad = async (f: File) => {
    setErrorMsg('');
    setNotice('');
    try {
      const buf = await f.arrayBuffer();
      const { PDFDocument } = await loadPdfLib();
      await PDFDocument.load(buf.slice(0));
      setFile(f);
      setBytes(buf);
      setTargetKb(Math.max(50, Math.ceil(f.size / 1024) + 50));
    } catch {
      setErrorMsg('Could not open PDF file.');
    }
  };

  const handleIncrease = async () => {
    if (!bytes || !file) return;
    setErrorMsg('');
    setNotice('');
    setWorking(true);
    try {
      const { PDFDocument } = await loadPdfLib();
      const doc = await PDFDocument.load(bytes.slice(0));
      const desired = Math.max(10, targetKb) * 1024;
      const baseBytes = await doc.save();

      if (baseBytes.length >= desired) {
        downloadBlob(uint8ToPdfBlob(baseBytes), `cbtrank-${sanitizeBaseName(file.name, 'doc')}-${Math.round(baseBytes.length / 1024)}kb.pdf`);
        setNotice(`Your PDF is already ${formatBytes(baseBytes.length)} (≥ ${targetKb} KB). Downloaded as-is.`);
        return;
      }

      // Safely inflate via valid PDF Info Keywords metadata string (rebuilds exact valid xref!)
      const needed = desired - baseBytes.length;
      const existing = doc.getKeywords() || '';
      const padding = '0'.repeat(Math.min(10 * 1024 * 1024, Math.max(1, needed - 8)));
      doc.setKeywords(existing ? [existing, padding] : [padding]);
      const padded = await doc.save();
      downloadBlob(uint8ToPdfBlob(padded), `cbtrank-${sanitizeBaseName(file.name, 'doc')}-${Math.round(padded.length / 1024)}kb.pdf`);
      setNotice(`Increased cleanly from ${formatBytes(file.size)} to ${formatBytes(padded.length)} with zero visual quality change!`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to increase PDF size.');
    } finally {
      setWorking(false);
    }
  };

  return (
    <section className="cbt-tool-card">
      <div className="cbt-tool-card-header">
        <h2 className="cbt-tool-card-title"><IconMaximize size={18} /><span>Increase PDF Size in KB</span></h2>
        {file && (
          <button type="button" className="cbt-tool-btn cbt-tool-btn--danger cbt-tool-btn--sm" onClick={() => { setFile(null); setBytes(null); setNotice(''); }}>
            <IconTrash size={14} /><span>Remove</span>
          </button>
        )}
      </div>
      {errorMsg && <div className="cbt-tool-alert cbt-tool-alert--err" style={{ marginBottom: 14 }}><IconAlertTriangle size={18} className="cbt-tool-alert-icon" /><span>{errorMsg}</span></div>}
      <input ref={inputRef} type="file" accept="application/pdf,.pdf" style={{ display: 'none' }} onChange={(e) => e.target.files?.[0] && void handleLoad(e.target.files[0])} />

      {!file ? (
        <div className="cbt-tool-dropzone" role="button" tabIndex={0} onClick={() => inputRef.current?.click()} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}>
          <div className="cbt-tool-dropzone-icon"><IconUpload size={28} /></div>
          <div className="cbt-tool-dropzone-title">Upload Small PDF to Increase Size</div>
          <div className="cbt-tool-dropzone-sub">Meet portal minimum KB requirements safely — valid PDF structure &amp; crisp original pages preserved.</div>
          <span className="cbt-tool-btn cbt-tool-btn--primary" style={{ marginTop: 6 }}><IconUpload size={16} /><span>Choose PDF</span></span>
        </div>
      ) : (
        <div className="cbt-tool-stack" style={{ gap: 14 }}>
          <div className="cbt-tool-file-bar" style={{ marginBottom: 0 }}>
            <div className="cbt-tool-file-meta"><strong>{file.name}</strong> • Current Size: <strong>{formatBytes(file.size)}</strong></div>
          </div>
          <div className="cbt-tool-subpanel">
            <div className="cbt-tool-preset-bar" style={{ marginBottom: 12 }}>
              {[50, 100, 150, 200, 300, 500, 1024].map((kb) => (
                <button key={kb} type="button" className={`cbt-tool-chip${targetKb === kb ? ' is-active' : ''}`} onClick={() => setTargetKb(kb)}>
                  {kb >= 1024 ? `${kb / 1024} MB` : `${kb} KB`}
                </button>
              ))}
            </div>
            <div className="cbt-tool-field">
              <label className="cbt-tool-label" htmlFor="inc-pdf-kb">Target Minimum Size (KB)</label>
              <input id="inc-pdf-kb" type="number" className="cbt-tool-input" min={10} max={10000} value={targetKb} onChange={(e) => setTargetKb(Number(e.target.value) || 100)} />
            </div>
          </div>
          <button type="button" className="cbt-tool-btn cbt-tool-btn--success cbt-tool-btn--lg" disabled={working} onClick={() => void handleIncrease()}>
            <IconDownload size={18} /><span>{working ? 'Processing...' : `Increase to ≥ ${targetKb} KB & Download`}</span>
          </button>
          {notice && <div className="cbt-tool-alert cbt-tool-alert--ok"><IconCheckCircle size={18} className="cbt-tool-alert-icon" /><span>{notice}</span></div>}
        </div>
      )}
    </section>
  );
}
