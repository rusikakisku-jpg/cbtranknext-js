'use client';

import React, { useRef, useState } from 'react';
import { openPdfFromBytes, type PdfTextItem } from '@/app/results/_lib/pdfjs-client';
import { formatBytes, sanitizeBaseName } from '../_lib/image-utils';
import { downloadBlob, parsePageRange } from '../_lib/pdf-builder';
import { IconAlertTriangle, IconCheck, IconCopy, IconDownload, IconFileText, IconTrash, IconUpload, IconZap } from '../_components/ToolIcons';

export default function PdfToTextClient() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<ArrayBuffer | null>(null);
  const [totalPages, setTotalPages] = useState(0);
  const [pageRange, setPageRange] = useState('');
  const [extracted, setExtracted] = useState('');
  const [copied, setCopied] = useState(false);
  const [working, setWorking] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleLoad = async (f: File) => {
    setErrorMsg('');
    setExtracted('');
    try {
      const buf = await f.arrayBuffer();
      const doc = await openPdfFromBytes(buf.slice(0));
      setTotalPages(doc.numPages);
      await doc.destroy();
      setFile(f);
      setBytes(buf);
      setPageRange('');
    } catch {
      setErrorMsg('Could not read PDF file. Make sure it is not password-protected.');
    }
  };

  const handleExtract = async () => {
    if (!bytes || !file) return;
    setErrorMsg('');
    setWorking(true);
    try {
      const pages = parsePageRange(pageRange, totalPages);
      const doc = await openPdfFromBytes(bytes.slice(0));
      const chunks: string[] = [];
      for (const n of pages) {
        const page = await doc.getPage(n);
        const tc = await page.getTextContent();
        const text = tc.items
          .map((item) => ('str' in item ? (item as PdfTextItem).str : ''))
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();
        chunks.push(`--- Page ${n} ---\n${text || '(No selectable text on this page — scanned image PDF)'}`);
        page.cleanup?.();
      }
      await doc.destroy();
      setExtracted(chunks.join('\n\n'));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to extract text.');
    } finally {
      setWorking(false);
    }
  };

  const wordCount = extracted.trim() ? extracted.trim().split(/\s+/).length : 0;

  return (
    <section className="cbt-tool-card">
      <div className="cbt-tool-card-header">
        <h2 className="cbt-tool-card-title"><IconFileText size={18} /><span>PDF to Text Extractor</span></h2>
        {file && (
          <button type="button" className="cbt-tool-btn cbt-tool-btn--danger cbt-tool-btn--sm" onClick={() => { setFile(null); setBytes(null); setExtracted(''); }}>
            <IconTrash size={14} /><span>Remove</span>
          </button>
        )}
      </div>
      {errorMsg && <div className="cbt-tool-alert cbt-tool-alert--err" style={{ marginBottom: 14 }}><IconAlertTriangle size={18} className="cbt-tool-alert-icon" /><span>{errorMsg}</span></div>}
      <input ref={inputRef} type="file" accept="application/pdf,.pdf" style={{ display: 'none' }} onChange={(e) => e.target.files?.[0] && void handleLoad(e.target.files[0])} />

      {!file ? (
        <div className="cbt-tool-dropzone" role="button" tabIndex={0} onClick={() => inputRef.current?.click()} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}>
          <div className="cbt-tool-dropzone-icon"><IconUpload size={28} /></div>
          <div className="cbt-tool-dropzone-title">Upload PDF to Extract Selectable Text</div>
          <div className="cbt-tool-dropzone-sub">Pull out text from PDF documents instantly, copy to clipboard, or download as a clean .txt file.</div>
          <span className="cbt-tool-btn cbt-tool-btn--primary" style={{ marginTop: 6 }}><IconUpload size={16} /><span>Choose PDF</span></span>
        </div>
      ) : (
        <div className="cbt-tool-stack" style={{ gap: 14 }}>
          <div className="cbt-tool-file-bar" style={{ marginBottom: 0 }}>
            <div className="cbt-tool-file-meta"><strong>{file.name}</strong> • {formatBytes(file.size)} • {totalPages} pages</div>
          </div>
          <div className="cbt-tool-row-2">
            <div className="cbt-tool-field">
              <label className="cbt-tool-label" htmlFor="p2t-range">Page Range (Optional, blank = all)</label>
              <input id="p2t-range" type="text" className="cbt-tool-input" placeholder={`1-${totalPages}`} value={pageRange} onChange={(e) => setPageRange(e.target.value)} />
            </div>
            <div className="cbt-tool-field" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="cbt-tool-btn cbt-tool-btn--primary" style={{ minHeight: 42 }} disabled={working} onClick={() => void handleExtract()}>
                <IconZap size={16} /><span>{working ? 'Extracting...' : 'Extract Text'}</span>
              </button>
            </div>
          </div>
          {extracted && (
            <>
              <div className="cbt-tool-label">
                <span>Extracted Text</span>
                <span className="cbt-tool-label-hint">{wordCount.toLocaleString('en-IN')} words • {extracted.length.toLocaleString('en-IN')} chars</span>
              </div>
              <textarea
                className="cbt-tool-input"
                style={{ minHeight: 280, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '0.84rem', lineHeight: 1.55 }}
                value={extracted}
                onChange={(e) => setExtracted(e.target.value)}
              />
              <div className="cbt-tool-btn-row">
                <button
                  type="button"
                  className="cbt-tool-btn cbt-tool-btn--primary"
                  style={{ flex: 1 }}
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(extracted);
                      setCopied(true);
                      window.setTimeout(() => setCopied(false), 1800);
                    } catch { /* ignore */ }
                  }}
                >
                  {copied ? <IconCheck size={16} /> : <IconCopy size={16} />}
                  <span>{copied ? 'Copied!' : 'Copy All Text'}</span>
                </button>
                <button
                  type="button"
                  className="cbt-tool-btn cbt-tool-btn--success"
                  style={{ flex: 1 }}
                  onClick={() => downloadBlob(new Blob([extracted], { type: 'text/plain;charset=utf-8' }), `cbtrank-${sanitizeBaseName(file.name, 'doc')}.txt`)}
                >
                  <IconDownload size={16} /><span>Download .TXT</span>
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
