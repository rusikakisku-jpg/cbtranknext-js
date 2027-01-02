'use client';

import React, { useRef, useState } from 'react';
import { formatBytes } from '../_lib/image-utils';
import { downloadBlob, parsePageRange } from '../_lib/pdf-builder';
import { loadPdfLib, uint8ToPdfBlob } from '../_lib/pdflib-client';
import {
  IconAlertTriangle,
  IconArrowDown,
  IconArrowUp,
  IconCheckCircle,
  IconDownload,
  IconFilePlus,
  IconFileText,
  IconPlus,
  IconTrash,
  IconUpload,
  IconZap,
} from '../_components/ToolIcons';

interface PdfItem {
  id: string;
  file: File;
  bytes: ArrayBuffer;
  pageCount: number;
  range: string;
}

export default function MergePdfClient() {
  const [items, setItems] = useState<PdfItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isMerging, setIsMerging] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [resultBlob, setResultBlob] = useState<{ blob: Blob; pages: number } | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const addFiles = async (fileList: FileList | File[]) => {
    setErrorMsg('');
    setResultBlob(null);
    const pdfs = Array.from(fileList).filter((f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'));
    if (pdfs.length === 0) {
      setErrorMsg('Please select valid PDF files.');
      return;
    }

    setIsLoading(true);
    try {
      const { PDFDocument } = await loadPdfLib();
      const added: PdfItem[] = [];
      for (const file of pdfs) {
        const bytes = await file.arrayBuffer();
        const doc = await PDFDocument.load(bytes.slice(0), { ignoreEncryption: false });
        added.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file,
          bytes,
          pageCount: doc.getPageCount(),
          range: '',
        });
      }
      setItems((prev) => [...prev, ...added]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error && /encrypt|password/i.test(err.message)
          ? 'One of the PDFs is password-protected. Unlock it first before merging.'
          : err instanceof Error
            ? err.message
            : 'Could not read PDF file.',
      );
    } finally {
      setIsLoading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const move = (idx: number, dir: -1 | 1) => {
    setItems((prev) => {
      const next = [...prev];
      const swap = idx + dir;
      if (swap < 0 || swap >= next.length) return prev;
      [next[idx], next[swap]] = [next[swap], next[idx]];
      return next;
    });
    setResultBlob(null);
  };

  const handleMerge = async () => {
    if (items.length < 2) {
      setErrorMsg('Please add at least 2 PDF files to merge.');
      return;
    }
    setErrorMsg('');
    setIsMerging(true);
    try {
      const { PDFDocument } = await loadPdfLib();
      const merged = await PDFDocument.create();
      let total = 0;

      for (const item of items) {
        const pageNums = parsePageRange(item.range, item.pageCount);
        const src = await PDFDocument.load(item.bytes.slice(0));
        const copied = await merged.copyPages(src, pageNums.map((n) => n - 1));
        copied.forEach((p) => merged.addPage(p));
        total += copied.length;
      }

      merged.setTitle('CBTRank Merged PDF');
      merged.setProducer('CBTRank.com Browser PDF Merger');
      const outBytes = await merged.save();
      setResultBlob({ blob: uint8ToPdfBlob(outBytes), pages: total });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to merge PDFs.');
    } finally {
      setIsMerging(false);
    }
  };

  return (
    <section className="cbt-tool-card">
      <div className="cbt-tool-card-header">
        <h2 className="cbt-tool-card-title">
          <IconFilePlus size={18} />
          <span>Merge PDF (Lossless — Keeps Text Selectable)</span>
        </h2>
        {items.length > 0 && (
          <div className="cbt-tool-btn-row" style={{ width: 'auto' }}>
            <button type="button" className="cbt-tool-btn cbt-tool-btn--secondary cbt-tool-btn--sm" onClick={() => inputRef.current?.click()}>
              <IconPlus size={14} />
              <span>Add PDFs</span>
            </button>
            <button type="button" className="cbt-tool-btn cbt-tool-btn--danger cbt-tool-btn--sm" onClick={() => { setItems([]); setResultBlob(null); setErrorMsg(''); }}>
              <IconTrash size={14} />
              <span>Clear</span>
            </button>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="cbt-tool-alert cbt-tool-alert--err" style={{ marginBottom: 14 }} role="alert">
          <IconAlertTriangle size={18} className="cbt-tool-alert-icon" />
          <span>{errorMsg}</span>
        </div>
      )}

      <input ref={inputRef} type="file" accept="application/pdf,.pdf" multiple style={{ display: 'none' }} onChange={(e) => e.target.files && void addFiles(e.target.files)} />

      {items.length === 0 ? (
        <div className="cbt-tool-dropzone" role="button" tabIndex={0} onClick={() => !isLoading && inputRef.current?.click()} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}>
          <div className="cbt-tool-dropzone-icon"><IconUpload size={28} /></div>
          <div className="cbt-tool-dropzone-title">{isLoading ? 'Loading PDFs...' : 'Select 2 or More PDFs to Merge'}</div>
          <div className="cbt-tool-dropzone-sub">Combine marksheets, certificates, and documents losslessly — original quality and searchable text stay intact.</div>
          <span className="cbt-tool-btn cbt-tool-btn--primary" style={{ marginTop: 6 }}>
            <IconUpload size={16} />
            <span>{isLoading ? 'Loading...' : 'Choose PDF Files'}</span>
          </span>
        </div>
      ) : (
        <div className="cbt-tool-stack" style={{ gap: 14 }}>
          <div className="cbt-tool-batch-list">
            {items.map((item, idx) => (
              <div key={item.id} className="cbt-tool-batch-item">
                <span className="cbt-tool-file-icon" style={{ color: '#059669' }}><IconFileText size={18} /></span>
                <div className="cbt-tool-batch-info">
                  <div className="cbt-tool-batch-name">{idx + 1}. {item.file.name}</div>
                  <div className="cbt-tool-batch-meta">{item.pageCount} page{item.pageCount > 1 ? 's' : ''} • {formatBytes(item.file.size)}</div>
                </div>
                <input
                  type="text"
                  className="cbt-tool-input"
                  style={{ width: 130, minHeight: 34, padding: '6px 10px', fontSize: '0.8rem' }}
                  placeholder={`Pages (1-${item.pageCount})`}
                  value={item.range}
                  onChange={(e) => {
                    const val = e.target.value;
                    setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, range: val } : x)));
                    setResultBlob(null);
                  }}
                />
                <div className="cbt-tool-batch-actions">
                  <button type="button" className="cbt-tool-icon-btn" title="Move Up" disabled={idx === 0} onClick={() => move(idx, -1)}><IconArrowUp size={14} /></button>
                  <button type="button" className="cbt-tool-icon-btn" title="Move Down" disabled={idx === items.length - 1} onClick={() => move(idx, 1)}><IconArrowDown size={14} /></button>
                  <button type="button" className="cbt-tool-icon-btn cbt-tool-icon-btn--danger" title="Remove" onClick={() => { setItems((prev) => prev.filter((x) => x.id !== item.id)); setResultBlob(null); }}><IconTrash size={14} /></button>
                </div>
              </div>
            ))}
          </div>

          <button type="button" className="cbt-tool-btn cbt-tool-btn--primary cbt-tool-btn--lg" disabled={isMerging || items.length < 2} onClick={() => void handleMerge()}>
            <IconZap size={18} />
            <span>{isMerging ? 'Merging PDFs...' : `Merge ${items.length} PDFs`}</span>
          </button>

          {resultBlob && (
            <div className="cbt-tool-stack" style={{ gap: 10 }}>
              <div className="cbt-tool-alert cbt-tool-alert--ok">
                <IconCheckCircle size={18} className="cbt-tool-alert-icon" />
                <span>Merged cleanly! <strong>{resultBlob.pages} pages</strong> • {formatBytes(resultBlob.blob.size)}</span>
              </div>
              <button type="button" className="cbt-tool-btn cbt-tool-btn--success cbt-tool-btn--lg" onClick={() => downloadBlob(resultBlob.blob, `cbtrank-merged-${resultBlob.pages}p.pdf`)}>
                <IconDownload size={18} />
                <span>Download Merged PDF ({formatBytes(resultBlob.blob.size)})</span>
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
