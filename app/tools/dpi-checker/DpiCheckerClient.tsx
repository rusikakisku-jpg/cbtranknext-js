'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  formatBytes,
  injectJpegDpi,
  inspectJpegMetadata,
  loadImageFile,
  sanitizeBaseName,
  stripJpegMetadataLossless,
  type JpegMetadataInfo,
} from '../_lib/image-utils';
import { downloadBlob } from '../_lib/pdf-builder';
import { IconCheckCircle, IconDownload, IconShield, IconTrash, IconUpload } from '../_components/ToolIcons';

export default function DpiCheckerClient() {
  const [file, setFile] = useState<File | null>(null);
  const [rawBytes, setRawBytes] = useState<Uint8Array | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [dims, setDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [meta, setMeta] = useState<JpegMetadataInfo | null>(null);
  const [newDpi, setNewDpi] = useState(200);
  const [notice, setNotice] = useState('');

  const inputRef = useRef<HTMLInputElement | null>(null);
  const prevUrlRef = useRef('');

  useEffect(() => {
    return () => {
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
    };
  }, []);

  const handleLoad = async (f: File) => {
    setNotice('');
    if (!f.type.startsWith('image/')) return;
    const { img, url } = await loadImageFile(f);
    const bytes = new Uint8Array(await f.arrayBuffer());
    if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
    prevUrlRef.current = url;
    setFile(f);
    setRawBytes(bytes);
    setPreviewUrl(url);
    setDims({ w: img.naturalWidth, h: img.naturalHeight });
    setMeta(inspectJpegMetadata(bytes));
  };

  const handleSetDpi = async () => {
    if (!rawBytes || !file) return;
    const copy = new Uint8Array(rawBytes.byteLength);
    copy.set(rawBytes);
    const srcBlob = new Blob([copy], { type: 'image/jpeg' });
    const updated = await injectJpegDpi(srcBlob, newDpi);
    downloadBlob(updated, `cbtrank-${sanitizeBaseName(file.name, 'image')}-${newDpi}dpi.jpg`);
    setNotice(`Downloaded JPEG with ${newDpi} DPI metadata applied (zero pixel loss).`);
  };

  const handleStripMetadata = () => {
    if (!rawBytes || !file) return;
    if (meta?.isJpeg) {
      const cleaned = stripJpegMetadataLossless(rawBytes);
      const copy = new Uint8Array(cleaned.byteLength);
      copy.set(cleaned);
      const blob = new Blob([copy], { type: 'image/jpeg' });
      const removed = Math.max(0, rawBytes.length - cleaned.length);
      downloadBlob(blob, `cbtrank-${sanitizeBaseName(file.name, 'image')}-clean.jpg`);
      setNotice(`Removed ${formatBytes(removed)} of EXIF/GPS/comment metadata losslessly!`);
    } else {
      // Re-encode non-JPEG via canvas to strip metadata cleanly
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        c.getContext('2d')?.drawImage(img, 0, 0);
        c.toBlob((b) => {
          if (b) {
            downloadBlob(b, `cbtrank-${sanitizeBaseName(file.name, 'image')}-clean.png`);
            setNotice('Re-encoded cleanly without metadata.');
          }
        }, 'image/png');
      };
      img.src = previewUrl;
    }
  };

  const effDpiX = meta?.dpiX || 96;
  const effDpiY = meta?.dpiY || 96;
  const cmW = ((dims.w / effDpiX) * 2.54).toFixed(2);
  const cmH = ((dims.h / effDpiY) * 2.54).toFixed(2);
  const inW = (dims.w / effDpiX).toFixed(2);
  const inH = (dims.h / effDpiY).toFixed(2);

  return (
    <section className="cbt-tool-card">
      <div className="cbt-tool-card-header">
        <h2 className="cbt-tool-card-title">
          <IconShield size={18} />
          <span>DPI Checker, EXIF Viewer &amp; Metadata Cleaner</span>
        </h2>
        {file && (
          <button type="button" className="cbt-tool-btn cbt-tool-btn--danger cbt-tool-btn--sm" onClick={() => { setFile(null); setRawBytes(null); setMeta(null); setNotice(''); }}>
            <IconTrash size={14} />
            <span>Remove</span>
          </button>
        )}
      </div>

      <input ref={inputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => e.target.files?.[0] && void handleLoad(e.target.files[0])} />

      {!file ? (
        <div className="cbt-tool-dropzone" role="button" tabIndex={0} onClick={() => inputRef.current?.click()} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}>
          <div className="cbt-tool-dropzone-icon"><IconUpload size={28} /></div>
          <div className="cbt-tool-dropzone-title">Check Image DPI &amp; Hidden Metadata</div>
          <div className="cbt-tool-dropzone-sub">Inspect real JFIF DPI, physical print size (cm/inch), EXIF/GPS/ICC segments, fix DPI to 200/300, or strip metadata losslessly.</div>
          <span className="cbt-tool-btn cbt-tool-btn--primary" style={{ marginTop: 6 }}>
            <IconUpload size={16} />
            <span>Choose Image</span>
          </span>
        </div>
      ) : (
        <div className="cbt-tool-grid-2">
          <div className="cbt-tool-preview-box">
            <div className="cbt-tool-preview-head">
              <span>{file.name}</span>
              <span>{formatBytes(file.size)}</span>
            </div>
            <div className="cbt-tool-canvas-stage">
              <img src={previewUrl} alt="Inspected image preview" />
            </div>
          </div>

          <div className="cbt-tool-stack">
            <div className="cbt-tool-kv-grid">
              <div className="cbt-tool-kv-card">
                <div className="cbt-tool-kv-label">Pixel Dimensions</div>
                <div className="cbt-tool-kv-value">{dims.w} × {dims.h} px</div>
              </div>
              <div className="cbt-tool-kv-card">
                <div className="cbt-tool-kv-label">Detected DPI</div>
                <div className="cbt-tool-kv-value">
                  {meta?.dpiX ? `${meta.dpiX} × ${meta.dpiY} DPI` : 'Not set (≈96 DPI)'}
                </div>
              </div>
              <div className="cbt-tool-kv-card">
                <div className="cbt-tool-kv-label">Print Size (cm)</div>
                <div className="cbt-tool-kv-value">{cmW} × {cmH} cm</div>
              </div>
              <div className="cbt-tool-kv-card">
                <div className="cbt-tool-kv-label">Print Size (inch)</div>
                <div className="cbt-tool-kv-value">{inW} × {inH} in</div>
              </div>
            </div>

            <div className="cbt-tool-subpanel">
              <div className="cbt-tool-subpanel-title">Detected Metadata Segments</div>
              {meta?.segments && meta.segments.length > 0 ? (
                <div className="cbt-tool-meta-list" style={{ flexDirection: 'column', gap: 5 }}>
                  {meta.segments.map((s) => (
                    <span key={s}>• <strong>{s}</strong></span>
                  ))}
                  {meta.metadataBytes > 0 && (
                    <span style={{ color: '#b45309', marginTop: 4 }}>Extra metadata size: <strong>{formatBytes(meta.metadataBytes)}</strong></span>
                  )}
                </div>
              ) : (
                <p style={{ fontSize: '0.83rem', color: '#059669', fontWeight: 600 }}>No extra EXIF/GPS/XMP metadata detected.</p>
              )}
            </div>

            {meta?.isJpeg && (
              <div className="cbt-tool-subpanel">
                <div className="cbt-tool-subpanel-title">Change JPEG DPI (Lossless)</div>
                <div className="cbt-tool-btn-row">
                  <select className="cbt-tool-select" style={{ flex: 1 }} value={newDpi} onChange={(e) => setNewDpi(Number(e.target.value))}>
                    <option value={72}>72 DPI</option>
                    <option value={96}>96 DPI</option>
                    <option value={150}>150 DPI</option>
                    <option value={200}>200 DPI (Exam Standard)</option>
                    <option value={300}>300 DPI (Print HD)</option>
                  </select>
                  <button type="button" className="cbt-tool-btn cbt-tool-btn--primary" onClick={() => void handleSetDpi()}>
                    <IconDownload size={16} />
                    <span>Set &amp; Save</span>
                  </button>
                </div>
              </div>
            )}

            <button type="button" className="cbt-tool-btn cbt-tool-btn--success cbt-tool-btn--lg" onClick={handleStripMetadata}>
              <IconShield size={18} />
              <span>Strip EXIF / GPS Metadata &amp; Download</span>
            </button>

            {notice && (
              <div className="cbt-tool-alert cbt-tool-alert--ok">
                <IconCheckCircle size={18} className="cbt-tool-alert-icon" />
                <span>{notice}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
