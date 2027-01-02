'use client';

import React, { useRef, useState } from 'react';
import { openPdfFromBytes } from '@/app/results/_lib/pdfjs-client';
import { formatBytes, sanitizeBaseName } from '../_lib/image-utils';
import { downloadBlob } from '../_lib/pdf-builder';
import { loadPdfLib, uint8ToPdfBlob } from '../_lib/pdflib-client';
import {
  IconAlertTriangle,
  IconArrowDown,
  IconArrowUp,
  IconDownload,
  IconLayers,
  IconPlus,
  IconRotateCw,
  IconTrash,
  IconUpload,
  IconZap,
} from '../_components/ToolIcons';

interface OrgPage {
  id: string;
  srcIndex: number; // 0-based
  origNum: number; // 1-based
  rotate: number; // added degrees (0, 90, 180, 270)
  thumb: string;
}

export default function OrganizePdfClient() {
  const [file, setFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<ArrayBuffer | null>(null);
  const [pages, setPages] = useState<OrgPage[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleLoad = async (f: File) => {
    setErrorMsg('');
    if (!f.name.toLowerCase().endsWith('.pdf') && f.type !== 'application/pdf') {
      setErrorMsg('Please choose a valid PDF file.');
      return;
    }
    setLoading(true);
    try {
      const bytes = await f.arrayBuffer();
      const doc = await openPdfFromBytes(bytes.slice(0));
      const limit = Math.min(doc.numPages, 60);
      const list: OrgPage[] = [];
      for (let i = 1; i <= limit; i++) {
        const page = await doc.getPage(i);
        const vp = page.getViewport({ scale: 0.35 });
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(vp.width));
        c.height = Math.max(1, Math.round(vp.height));
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, c.width, c.height);
          await page.render({ canvasContext: ctx, viewport: vp }).promise;
        }
        list.push({
          id: `${i}-${Math.random().toString(36).slice(2, 7)}`,
          srcIndex: i - 1,
          origNum: i,
          rotate: 0,
          thumb: c.toDataURL('image/jpeg', 0.65),
        });
        c.width = 0;
        c.height = 0;
        page.cleanup?.();
      }
      await doc.destroy();
      setFile(f);
      setPdfBytes(bytes);
      setPages(list);
      if (doc.numPages > 60) {
        setErrorMsg(`Showing first 60 of ${doc.numPages} pages for smooth browser performance.`);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error && /password/i.test(err.message) ? 'PDF is password-protected.' : 'Could not load PDF pages.');
    } finally {
      setLoading(false);
    }
  };

  const move = (idx: number, dir: -1 | 1) => {
    setPages((prev) => {
      const next = [...prev];
      const swap = idx + dir;
      if (swap < 0 || swap >= next.length) return prev;
      [next[idx], next[swap]] = [next[swap], next[idx]];
      return next;
    });
  };

  const handleSave = async () => {
    if (!pdfBytes || !file || pages.length === 0) return;
    setErrorMsg('');
    setSaving(true);
    try {
      const { PDFDocument, degrees } = await loadPdfLib();
      const src = await PDFDocument.load(pdfBytes.slice(0));
      const out = await PDFDocument.create();
      for (const p of pages) {
        const [copied] = await out.copyPages(src, [p.srcIndex]);
        if (p.rotate !== 0) {
          const cur = copied.getRotation()?.angle || 0;
          copied.setRotation(degrees((cur + p.rotate) % 360));
        }
        out.addPage(copied);
      }
      const bytes = await out.save();
      downloadBlob(uint8ToPdfBlob(bytes), `cbtrank-${sanitizeBaseName(file.name, 'doc')}-organized.pdf`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save organized PDF.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="cbt-tool-card">
      <div className="cbt-tool-card-header">
        <h2 className="cbt-tool-card-title">
          <IconLayers size={18} />
          <span>Organize PDF Pages (Reorder, Rotate, Duplicate &amp; Delete)</span>
        </h2>
        {file && (
          <button type="button" className="cbt-tool-btn cbt-tool-btn--danger cbt-tool-btn--sm" onClick={() => { setFile(null); setPdfBytes(null); setPages([]); setErrorMsg(''); }}>
            <IconTrash size={14} />
            <span>Remove</span>
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="cbt-tool-alert cbt-tool-alert--warn" style={{ marginBottom: 14 }} role="alert">
          <IconAlertTriangle size={18} className="cbt-tool-alert-icon" />
          <span>{errorMsg}</span>
        </div>
      )}

      <input ref={inputRef} type="file" accept="application/pdf,.pdf" style={{ display: 'none' }} onChange={(e) => e.target.files?.[0] && void handleLoad(e.target.files[0])} />

      {!file ? (
        <div className="cbt-tool-dropzone" role="button" tabIndex={0} onClick={() => !loading && inputRef.current?.click()} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}>
          <div className="cbt-tool-dropzone-icon"><IconUpload size={28} /></div>
          <div className="cbt-tool-dropzone-title">{loading ? 'Rendering page thumbnails...' : 'Upload PDF to Organize Pages'}</div>
          <div className="cbt-tool-dropzone-sub">Visually reorder, rotate 90°, duplicate, or delete PDF pages losslessly in your browser.</div>
          <span className="cbt-tool-btn cbt-tool-btn--primary" style={{ marginTop: 6 }}>
            <IconUpload size={16} />
            <span>{loading ? 'Loading...' : 'Choose PDF File'}</span>
          </span>
        </div>
      ) : (
        <div className="cbt-tool-stack" style={{ gap: 16 }}>
          <div className="cbt-tool-file-bar" style={{ marginBottom: 0 }}>
            <div className="cbt-tool-file-meta"><strong>{file.name}</strong> • {formatBytes(file.size)} • <strong>{pages.length}</strong> pages remaining</div>
            <button type="button" className="cbt-tool-btn cbt-tool-btn--success" disabled={saving || pages.length === 0} onClick={() => void handleSave()}>
              <IconDownload size={16} />
              <span>{saving ? 'Saving...' : 'Download Organized PDF'}</span>
            </button>
          </div>

          <div className="cbt-tool-batch-list">
            {pages.map((p, idx) => (
              <div key={p.id} className="cbt-tool-batch-item">
                <img src={p.thumb} alt={`Page ${p.origNum}`} className="cbt-tool-batch-thumb" style={{ transform: `rotate(${p.rotate}deg)`, objectFit: 'contain' }} />
                <div className="cbt-tool-batch-info">
                  <div className="cbt-tool-batch-name">Position {idx + 1} (Original Page {p.origNum})</div>
                  <div className="cbt-tool-batch-meta">Rotation: +{p.rotate}°</div>
                </div>
                <div className="cbt-tool-batch-actions">
                  <button type="button" className="cbt-tool-icon-btn" title="Move Up" disabled={idx === 0} onClick={() => move(idx, -1)}><IconArrowUp size={14} /></button>
                  <button type="button" className="cbt-tool-icon-btn" title="Move Down" disabled={idx === pages.length - 1} onClick={() => move(idx, 1)}><IconArrowDown size={14} /></button>
                  <button type="button" className="cbt-tool-icon-btn" title="Rotate 90°" onClick={() => setPages((prev) => prev.map((x) => (x.id === p.id ? { ...x, rotate: (x.rotate + 90) % 360 } : x)))}><IconRotateCw size={14} /></button>
                  <button type="button" className="cbt-tool-icon-btn" title="Duplicate Page" onClick={() => setPages((prev) => [...prev.slice(0, idx + 1), { ...p, id: `${p.origNum}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` }, ...prev.slice(idx + 1)])}><IconPlus size={14} /></button>
                  <button type="button" className="cbt-tool-icon-btn cbt-tool-icon-btn--danger" title="Delete Page" disabled={pages.length === 1} onClick={() => setPages((prev) => prev.filter((x) => x.id !== p.id))}><IconTrash size={14} /></button>
                </div>
              </div>
            ))}
          </div>

          <button type="button" className="cbt-tool-btn cbt-tool-btn--primary cbt-tool-btn--lg" disabled={saving || pages.length === 0} onClick={() => void handleSave()}>
            <IconZap size={18} />
            <span>{saving ? 'Building PDF...' : 'Save Organized PDF'}</span>
          </button>
        </div>
      )}
    </section>
  );
}
