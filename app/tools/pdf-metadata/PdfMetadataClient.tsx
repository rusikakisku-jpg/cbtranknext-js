'use client';

import React, { useRef, useState } from 'react';
import { formatBytes, sanitizeBaseName } from '../_lib/image-utils';
import { downloadBlob } from '../_lib/pdf-builder';
import { loadPdfLib, uint8ToPdfBlob } from '../_lib/pdflib-client';
import { IconAlertTriangle, IconCheckCircle, IconDownload, IconShield, IconTrash, IconUpload } from '../_components/ToolIcons';

export default function PdfMetadataClient() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<ArrayBuffer | null>(null);
  const [pages, setPages] = useState(0);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [subject, setSubject] = useState('');
  const [keywords, setKeywords] = useState('');
  const [creator, setCreator] = useState('');
  const [producer, setProducer] = useState('');
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleLoad = async (f: File) => {
    setErrorMsg('');
    setNotice('');
    try {
      const { PDFDocument } = await loadPdfLib();
      const buf = await f.arrayBuffer();
      const doc = await PDFDocument.load(buf.slice(0));
      setFile(f);
      setBytes(buf);
      setPages(doc.getPageCount());
      setTitle(doc.getTitle() || '');
      setAuthor(doc.getAuthor() || '');
      setSubject(doc.getSubject() || '');
      setKeywords(doc.getKeywords() || '');
      setCreator(doc.getCreator() || '');
      setProducer(doc.getProducer() || '');
    } catch {
      setErrorMsg('Could not open PDF file.');
    }
  };

  const saveMeta = async (clean: boolean) => {
    if (!bytes || !file) return;
    setErrorMsg('');
    setNotice('');
    try {
      const { PDFDocument } = await loadPdfLib();
      const doc = await PDFDocument.load(bytes.slice(0));
      doc.setTitle(clean ? '' : title);
      doc.setAuthor(clean ? '' : author);
      doc.setSubject(clean ? '' : subject);
      doc.setKeywords(clean ? [] : keywords.split(',').map((s) => s.trim()).filter(Boolean));
      doc.setCreator(clean ? '' : creator);
      doc.setProducer(clean ? '' : producer);
      const out = await doc.save();
      downloadBlob(uint8ToPdfBlob(out), `cbtrank-${sanitizeBaseName(file.name, 'doc')}-${clean ? 'clean' : 'meta'}.pdf`);
      if (clean) {
        setTitle('');
        setAuthor('');
        setSubject('');
        setKeywords('');
        setCreator('');
        setProducer('');
        setNotice('All PDF metadata cleared cleanly and downloaded!');
      } else {
        setNotice('Updated PDF metadata saved and downloaded!');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save metadata.');
    }
  };

  return (
    <section className="cbt-tool-card">
      <div className="cbt-tool-card-header">
        <h2 className="cbt-tool-card-title"><IconShield size={18} /><span>PDF Metadata Editor &amp; Cleaner</span></h2>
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
          <div className="cbt-tool-dropzone-title">Upload PDF to View, Edit or Remove Metadata</div>
          <div className="cbt-tool-dropzone-sub">Inspect and edit Title, Author, Subject, Keywords, Creator &amp; Producer — or wipe all metadata for privacy.</div>
          <span className="cbt-tool-btn cbt-tool-btn--primary" style={{ marginTop: 6 }}><IconUpload size={16} /><span>Choose PDF</span></span>
        </div>
      ) : (
        <div className="cbt-tool-stack" style={{ gap: 14 }}>
          <div className="cbt-tool-file-bar" style={{ marginBottom: 0 }}>
            <div className="cbt-tool-file-meta"><strong>{file.name}</strong> • {formatBytes(file.size)} • {pages} pages</div>
          </div>
          <div className="cbt-tool-subpanel">
            <div className="cbt-tool-row-2">
              <div className="cbt-tool-field"><label className="cbt-tool-label">Title</label><input className="cbt-tool-input" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
              <div className="cbt-tool-field"><label className="cbt-tool-label">Author</label><input className="cbt-tool-input" value={author} onChange={(e) => setAuthor(e.target.value)} /></div>
              <div className="cbt-tool-field"><label className="cbt-tool-label">Subject</label><input className="cbt-tool-input" value={subject} onChange={(e) => setSubject(e.target.value)} /></div>
              <div className="cbt-tool-field"><label className="cbt-tool-label">Keywords (comma-separated)</label><input className="cbt-tool-input" value={keywords} onChange={(e) => setKeywords(e.target.value)} /></div>
              <div className="cbt-tool-field"><label className="cbt-tool-label">Creator</label><input className="cbt-tool-input" value={creator} onChange={(e) => setCreator(e.target.value)} /></div>
              <div className="cbt-tool-field"><label className="cbt-tool-label">Producer</label><input className="cbt-tool-input" value={producer} onChange={(e) => setProducer(e.target.value)} /></div>
            </div>
          </div>
          <div className="cbt-tool-btn-row">
            <button type="button" className="cbt-tool-btn cbt-tool-btn--primary cbt-tool-btn--lg" style={{ flex: 1 }} onClick={() => void saveMeta(false)}>
              <IconDownload size={18} /><span>Save Updated Metadata</span>
            </button>
            <button type="button" className="cbt-tool-btn cbt-tool-btn--success cbt-tool-btn--lg" style={{ flex: 1 }} onClick={() => void saveMeta(true)}>
              <IconShield size={18} /><span>Strip All Metadata</span>
            </button>
          </div>
          {notice && <div className="cbt-tool-alert cbt-tool-alert--ok"><IconCheckCircle size={18} className="cbt-tool-alert-icon" /><span>{notice}</span></div>}
        </div>
      )}
    </section>
  );
}
