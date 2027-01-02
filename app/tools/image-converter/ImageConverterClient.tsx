'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  canvasToBlob,
  formatBytes,
  imageToIcoBlob,
  injectJpegDpi,
  loadImageFile,
  sanitizeBaseName,
} from '../_lib/image-utils';
import { downloadBlob } from '../_lib/pdf-builder';
import {
  IconDownload,
  IconPlus,
  IconRefresh,
  IconTrash,
  IconUpload,
  IconZap,
} from '../_components/ToolIcons';

type TargetFormat = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/x-icon';

interface ConvItem {
  id: string;
  file: File;
  url: string;
  img: HTMLImageElement;
  outBlob: Blob | null;
}

export default function ImageConverterClient() {
  const [items, setItems] = useState<ConvItem[]>([]);
  const [target, setTarget] = useState<TargetFormat>('image/jpeg');
  const [quality, setQuality] = useState(0.92);
  const [bgColor, setBgColor] = useState('#ffffff');
  const [isWorking, setIsWorking] = useState(false);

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
    const added: ConvItem[] = [];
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
        });
      } catch {
        // skip invalid
      }
    }
    if (added.length > 0) setItems((prev) => [...prev, ...added]);
    if (inputRef.current) inputRef.current.value = '';
  };

  const extOf = (fmt: TargetFormat) => {
    if (fmt === 'image/png') return 'png';
    if (fmt === 'image/webp') return 'webp';
    if (fmt === 'image/x-icon') return 'ico';
    return 'jpg';
  };

  const convertAll = async () => {
    setIsWorking(true);
    try {
      const updated: ConvItem[] = [];
      for (const it of items) {
        const c = document.createElement('canvas');
        c.width = it.img.naturalWidth;
        c.height = it.img.naturalHeight;
        const ctx = c.getContext('2d')!;
        if (target === 'image/jpeg') {
          ctx.fillStyle = bgColor;
          ctx.fillRect(0, 0, c.width, c.height);
        }
        ctx.drawImage(it.img, 0, 0);

        let blob: Blob;
        if (target === 'image/x-icon') {
          blob = await imageToIcoBlob(c, [16, 32, 48]);
        } else {
          blob = await canvasToBlob(c, target, target === 'image/png' ? undefined : quality);
          if (target === 'image/jpeg') blob = await injectJpegDpi(blob, 200);
        }
        c.width = 0;
        c.height = 0;
        updated.push({ ...it, outBlob: blob });
      }
      setItems(updated);
    } finally {
      setIsWorking(false);
    }
  };

  return (
    <section className="cbt-tool-card">
      <div className="cbt-tool-card-header">
        <h2 className="cbt-tool-card-title">
          <IconRefresh size={18} />
          <span>Image Format Converter (JPG / PNG / WEBP / ICO)</span>
        </h2>
        {items.length > 0 && (
          <div className="cbt-tool-btn-row" style={{ width: 'auto' }}>
            <button type="button" className="cbt-tool-btn cbt-tool-btn--secondary cbt-tool-btn--sm" onClick={() => inputRef.current?.click()}>
              <IconPlus size={14} />
              <span>Add</span>
            </button>
            <button type="button" className="cbt-tool-btn cbt-tool-btn--danger cbt-tool-btn--sm" onClick={() => { items.forEach((it) => { URL.revokeObjectURL(it.url); urlsRef.current.delete(it.url); }); setItems([]); }}>
              <IconTrash size={14} />
              <span>Clear</span>
            </button>
          </div>
        )}
      </div>

      <input ref={inputRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={(e) => e.target.files && void addFiles(e.target.files)} />

      <div className="cbt-tool-subpanel" style={{ marginBottom: 16 }}>
        <div className="cbt-tool-row-3">
          <div className="cbt-tool-field">
            <label className="cbt-tool-label" htmlFor="conv-fmt">Convert To</label>
            <select id="conv-fmt" className="cbt-tool-select" value={target} onChange={(e) => { setTarget(e.target.value as TargetFormat); setItems((prev) => prev.map((x) => ({ ...x, outBlob: null }))); }}>
              <option value="image/jpeg">JPG / JPEG</option>
              <option value="image/png">PNG (Lossless)</option>
              <option value="image/webp">WEBP</option>
              <option value="image/x-icon">ICO Favicon (16/32/48)</option>
            </select>
          </div>
          <div className="cbt-tool-field">
            <label className="cbt-tool-label">
              <span>Quality</span>
              <span className="cbt-tool-label-hint">{Math.round(quality * 100)}%</span>
            </label>
            <input type="range" className="cbt-tool-range" min={0.3} max={1} step={0.02} disabled={target === 'image/png' || target === 'image/x-icon'} value={quality} onChange={(e) => setQuality(parseFloat(e.target.value))} />
          </div>
          <div className="cbt-tool-field">
            <span className="cbt-tool-label">BG Fill (for JPG)</span>
            <input type="color" className="cbt-tool-color-input" style={{ width: '100%', height: 42 }} value={bgColor} disabled={target !== 'image/jpeg'} onChange={(e) => setBgColor(e.target.value)} />
          </div>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="cbt-tool-dropzone" role="button" tabIndex={0} onClick={() => inputRef.current?.click()} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}>
          <div className="cbt-tool-dropzone-icon"><IconUpload size={28} /></div>
          <div className="cbt-tool-dropzone-title">Upload Images to Convert</div>
          <div className="cbt-tool-dropzone-sub">Batch convert PNG, WEBP, BMP, JFIF, GIF, or JPG into JPG, PNG, WEBP, or multi-size ICO favicons.</div>
          <span className="cbt-tool-btn cbt-tool-btn--primary" style={{ marginTop: 6 }}>
            <IconUpload size={16} />
            <span>Select Images</span>
          </span>
        </div>
      ) : (
        <div className="cbt-tool-stack" style={{ gap: 14 }}>
          <div className="cbt-tool-btn-row">
            <button type="button" className="cbt-tool-btn cbt-tool-btn--primary cbt-tool-btn--lg" disabled={isWorking} onClick={() => void convertAll()} style={{ flex: 1 }}>
              <IconZap size={18} />
              <span>{isWorking ? 'Converting...' : `Convert ${items.length} File${items.length > 1 ? 's' : ''} to ${extOf(target).toUpperCase()}`}</span>
            </button>
            {items.some((x) => x.outBlob) && (
              <button
                type="button"
                className="cbt-tool-btn cbt-tool-btn--success cbt-tool-btn--lg"
                onClick={() => items.forEach((it, idx) => it.outBlob && window.setTimeout(() => downloadBlob(it.outBlob!, `${sanitizeBaseName(it.file.name, 'image')}.${extOf(target)}`), idx * 240))}
              >
                <IconDownload size={18} />
                <span>Download All</span>
              </button>
            )}
          </div>
          <div className="cbt-tool-batch-list">
            {items.map((it) => (
              <div key={it.id} className="cbt-tool-batch-item">
                <img src={it.url} alt={it.file.name} className="cbt-tool-batch-thumb" />
                <div className="cbt-tool-batch-info">
                  <div className="cbt-tool-batch-name">{it.file.name}</div>
                  <div className="cbt-tool-batch-meta">{it.img.naturalWidth}×{it.img.naturalHeight} px • {formatBytes(it.file.size)} {it.outBlob ? `→ ${extOf(target).toUpperCase()} (${formatBytes(it.outBlob.size)})` : ''}</div>
                </div>
                {it.outBlob && (
                  <button type="button" className="cbt-tool-btn cbt-tool-btn--success cbt-tool-btn--sm" onClick={() => downloadBlob(it.outBlob!, `${sanitizeBaseName(it.file.name, 'image')}.${extOf(target)}`)}>
                    <IconDownload size={13} />
                    <span>Save</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
