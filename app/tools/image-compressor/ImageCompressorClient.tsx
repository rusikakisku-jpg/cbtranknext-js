'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  encodeCanvasWithTargetKb,
  formatBytes,
  getExtensionForFormat,
  loadImageFile,
  padJpegToMinKb,
  sanitizeBaseName,
  type OutputFormat,
} from '../_lib/image-utils';
import { downloadBlob } from '../_lib/pdf-builder';
import {
  IconAlertTriangle,
  IconDownload,
  IconMinimize,
  IconPlus,
  IconTrash,
  IconUpload,
  IconZap,
} from '../_components/ToolIcons';

interface BatchItem {
  id: string;
  file: File;
  url: string;
  img: HTMLImageElement;
  outBlob: Blob | null;
  outW: number;
  outH: number;
}

const QUICK_KB = [5, 10, 15, 20, 30, 50, 100, 150, 200, 300, 500, 1024];

export default function ImageCompressorClient() {
  const [items, setItems] = useState<BatchItem[]>([]);
  const [targetKb, setTargetKb] = useState(50);
  const [minKb, setMinKb] = useState(20);
  const [increaseIfSmaller, setIncreaseIfSmaller] = useState(false);
  const [format, setFormat] = useState<OutputFormat>('image/jpeg');
  const [dpi, setDpi] = useState(200);
  const [maxDim, setMaxDim] = useState(0); // 0 = keep original dimensions
  const [isWorking, setIsWorking] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const inputRef = useRef<HTMLInputElement | null>(null);
  const urlsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const urls = urlsRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
    };
  }, []);

  const addFiles = async (fileList: FileList | File[]) => {
    setErrorMsg('');
    const added: BatchItem[] = [];
    for (const file of Array.from(fileList)) {
      if (!file.type.startsWith('image/')) continue;
      try {
        const { img, url } = await loadImageFile(file);
        urlsRef.current.add(url);
        added.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file,
          url,
          img,
          outBlob: null,
          outW: img.naturalWidth,
          outH: img.naturalHeight,
        });
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Skipped unreadable file.');
      }
    }
    if (added.length > 0) setItems((prev) => [...prev, ...added]);
    if (inputRef.current) inputRef.current.value = '';
  };

  const processAll = async () => {
    if (items.length === 0) return;
    setErrorMsg('');
    setIsWorking(true);
    try {
      const updated: BatchItem[] = [];
      for (const item of items) {
        const iw = item.img.naturalWidth;
        const ih = item.img.naturalHeight;
        let outW = iw;
        let outH = ih;
        if (maxDim > 0 && Math.max(iw, ih) > maxDim) {
          const s = maxDim / Math.max(iw, ih);
          outW = Math.max(16, Math.round(iw * s));
          outH = Math.max(16, Math.round(ih * s));
        }

        const c = document.createElement('canvas');
        c.width = outW;
        c.height = outH;
        const ctx = c.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable.');
        if (format === 'image/jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, outW, outH);
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(item.img, 0, 0, outW, outH);

        const encoded = await encodeCanvasWithTargetKb(c, format, dpi, {
          enabled: true,
          minKb: increaseIfSmaller ? minKb : 1,
          targetKb,
          maxKb: targetKb,
          manualQuality: 0.85,
        });

        let finalBlob = encoded.blob;
        if (increaseIfSmaller && format === 'image/jpeg' && finalBlob.size < minKb * 1024) {
          finalBlob = await padJpegToMinKb(finalBlob, minKb);
        }

        c.width = 0;
        c.height = 0;
        updated.push({ ...item, outBlob: finalBlob, outW, outH });
      }
      setItems(updated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Compression failed.');
    } finally {
      setIsWorking(false);
    }
  };

  const downloadAll = () => {
    const ext = getExtensionForFormat(format);
    items.forEach((it, idx) => {
      if (!it.outBlob) return;
      window.setTimeout(() => {
        downloadBlob(it.outBlob!, `cbtrank-${sanitizeBaseName(it.file.name, 'image')}-${Math.round(it.outBlob!.size / 1024)}kb.${ext}`);
      }, idx * 240);
    });
  };

  const clearAll = () => {
    items.forEach((it) => {
      URL.revokeObjectURL(it.url);
      urlsRef.current.delete(it.url);
    });
    setItems([]);
    setErrorMsg('');
  };

  const readyCount = items.filter((it) => it.outBlob !== null).length;

  return (
    <section className="cbt-tool-card">
      <div className="cbt-tool-card-header">
        <h2 className="cbt-tool-card-title">
          <IconMinimize size={18} />
          <span>Bulk Image Compressor &amp; Increase KB</span>
        </h2>
        {items.length > 0 && (
          <div className="cbt-tool-btn-row" style={{ width: 'auto' }}>
            <button type="button" className="cbt-tool-btn cbt-tool-btn--secondary cbt-tool-btn--sm" onClick={() => inputRef.current?.click()}>
              <IconPlus size={14} />
              <span>Add Images</span>
            </button>
            <button type="button" className="cbt-tool-btn cbt-tool-btn--danger cbt-tool-btn--sm" onClick={clearAll}>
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

      <input ref={inputRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={(e) => e.target.files && void addFiles(e.target.files)} />

      <div className="cbt-tool-subpanel" style={{ marginBottom: 16 }}>
        <div className="cbt-tool-stack" style={{ gap: 12 }}>
          <div className="cbt-tool-field">
            <span className="cbt-tool-label">Quick Target Size (KB)</span>
            <div className="cbt-tool-preset-bar" style={{ marginBottom: 0 }}>
              {QUICK_KB.map((kb) => (
                <button key={kb} type="button" className={`cbt-tool-chip${targetKb === kb ? ' is-active' : ''}`} onClick={() => { setTargetKb(kb); if (minKb > kb) setMinKb(Math.max(1, Math.round(kb * 0.5))); }}>
                  {kb >= 1024 ? `${kb / 1024} MB` : `${kb} KB`}
                </button>
              ))}
            </div>
          </div>

          <div className="cbt-tool-row-3">
            <div className="cbt-tool-field">
              <label className="cbt-tool-label" htmlFor="ic-target">Max Target KB</label>
              <input id="ic-target" type="number" className="cbt-tool-input" value={targetKb} min={2} max={10240} onChange={(e) => setTargetKb(Number(e.target.value) || 50)} />
            </div>
            <div className="cbt-tool-field">
              <label className="cbt-tool-label" htmlFor="ic-fmt">Format</label>
              <select id="ic-fmt" className="cbt-tool-select" value={format} onChange={(e) => setFormat(e.target.value as OutputFormat)}>
                <option value="image/jpeg">JPG / JPEG</option>
                <option value="image/webp">WEBP</option>
                <option value="image/png">PNG</option>
              </select>
            </div>
            <div className="cbt-tool-field">
              <label className="cbt-tool-label" htmlFor="ic-dpi">DPI Metadata</label>
              <select id="ic-dpi" className="cbt-tool-select" value={dpi} onChange={(e) => setDpi(Number(e.target.value))}>
                <option value={96}>96 DPI</option>
                <option value={150}>150 DPI</option>
                <option value={200}>200 DPI</option>
                <option value={300}>300 DPI</option>
              </select>
            </div>
          </div>

          <div className="cbt-tool-row-2">
            <div className="cbt-tool-field">
              <label className="cbt-tool-label" htmlFor="ic-dim">Max Side px (0 = keep original)</label>
              <input id="ic-dim" type="number" className="cbt-tool-input" value={maxDim} min={0} max={6000} onChange={(e) => setMaxDim(Number(e.target.value) || 0)} />
            </div>
            <div className="cbt-tool-field">
              <label className="cbt-tool-label" htmlFor="ic-min">Minimum KB (for Increase Size)</label>
              <input id="ic-min" type="number" className="cbt-tool-input" value={minKb} min={1} max={10240} disabled={!increaseIfSmaller} onChange={(e) => setMinKb(Number(e.target.value) || 1)} />
            </div>
          </div>

          <label className="cbt-tool-check">
            <input type="checkbox" checked={increaseIfSmaller} onChange={(e) => setIncreaseIfSmaller(e.target.checked)} />
            Increase Image Size to Minimum KB (pads JPEG cleanly when below portal limit)
          </label>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="cbt-tool-dropzone" role="button" tabIndex={0} onClick={() => inputRef.current?.click()} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}>
          <div className="cbt-tool-dropzone-icon"><IconUpload size={28} /></div>
          <div className="cbt-tool-dropzone-title">Upload 1 or Multiple Images</div>
          <div className="cbt-tool-dropzone-sub">Compress photos to exact KB (5KB–1MB) or increase small images safely to meet minimum upload requirements.</div>
          <span className="cbt-tool-btn cbt-tool-btn--primary" style={{ marginTop: 6 }}>
            <IconUpload size={16} />
            <span>Select Images</span>
          </span>
        </div>
      ) : (
        <div className="cbt-tool-stack" style={{ gap: 14 }}>
          <div className="cbt-tool-btn-row">
            <button type="button" className="cbt-tool-btn cbt-tool-btn--primary cbt-tool-btn--lg" disabled={isWorking} onClick={() => void processAll()} style={{ flex: 1 }}>
              <IconZap size={18} />
              <span>{isWorking ? 'Processing...' : `Process ${items.length} Image${items.length > 1 ? 's' : ''}`}</span>
            </button>
            {readyCount > 0 && (
              <button type="button" className="cbt-tool-btn cbt-tool-btn--success cbt-tool-btn--lg" onClick={downloadAll}>
                <IconDownload size={18} />
                <span>Download All ({readyCount})</span>
              </button>
            )}
          </div>

          <div className="cbt-tool-batch-list">
            {items.map((it) => {
              const pct = it.outBlob ? Math.round(((it.file.size - it.outBlob.size) / it.file.size) * 100) : 0;
              return (
                <div key={it.id} className="cbt-tool-batch-item">
                  <img src={it.url} alt={it.file.name} className="cbt-tool-batch-thumb" />
                  <div className="cbt-tool-batch-info">
                    <div className="cbt-tool-batch-name">{it.file.name}</div>
                    <div className="cbt-tool-batch-meta">
                      {formatBytes(it.file.size)} → <strong>{it.outBlob ? formatBytes(it.outBlob.size) : 'Pending'}</strong>
                      {it.outBlob && ` (${pct > 0 ? `-${pct}%` : pct < 0 ? `+${Math.abs(pct)}%` : '0%'})`} • {it.outW}×{it.outH} px
                    </div>
                  </div>
                  <div className="cbt-tool-batch-actions">
                    {it.outBlob && (
                      <button
                        type="button"
                        className="cbt-tool-btn cbt-tool-btn--success cbt-tool-btn--sm"
                        onClick={() => downloadBlob(it.outBlob!, `cbtrank-${sanitizeBaseName(it.file.name, 'image')}-${Math.round(it.outBlob!.size / 1024)}kb.${getExtensionForFormat(format)}`)}
                      >
                        <IconDownload size={13} />
                        <span>Save</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="cbt-tool-icon-btn cbt-tool-icon-btn--danger"
                      onClick={() => {
                        URL.revokeObjectURL(it.url);
                        urlsRef.current.delete(it.url);
                        setItems((prev) => prev.filter((x) => x.id !== it.id));
                      }}
                    >
                      <IconTrash size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
