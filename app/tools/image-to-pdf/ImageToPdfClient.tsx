'use client';

import React, { useEffect, useRef, useState } from 'react';
import { formatBytes, loadImageFile } from '../_lib/image-utils';
import { buildPdfFromJpegs, downloadBlob, type PdfJpegPageInput } from '../_lib/pdf-builder';
import { uint8ToPdfBlob } from '../_lib/pdflib-client';
import {
  IconAlertTriangle,
  IconArrowDown,
  IconArrowUp,
  IconCheckCircle,
  IconDownload,
  IconFilePlus,
  IconPlus,
  IconRotateCw,
  IconTrash,
  IconUpload,
  IconZap,
} from '../_components/ToolIcons';

interface ImgItem {
  id: string;
  file: File;
  url: string;
  img: HTMLImageElement;
  rotation: number;
}

const A4_W = 595.28;
const A4_H = 841.89;
const LETTER_W = 612;
const LETTER_H = 792;
const TARGET_KB_PRESETS = [0, 50, 100, 150, 200, 300, 500, 1024, 2048];

function canvasToJpegBytes(canvas: HTMLCanvasElement, quality: number): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) reject(new Error('Failed to encode image page.'));
        else resolve(new Uint8Array(await blob.arrayBuffer()));
      },
      'image/jpeg',
      quality,
    );
  });
}

export default function ImageToPdfClient() {
  const [items, setItems] = useState<ImgItem[]>([]);
  const [pageSize, setPageSize] = useState<'a4' | 'letter' | 'fit'>('a4');
  const [orientation, setOrientation] = useState<'auto' | 'portrait' | 'landscape'>('auto');
  const [marginPt, setMarginPt] = useState<number>(18);
  const [grayscale, setGrayscale] = useState<boolean>(false);
  const [targetKb, setTargetKb] = useState<number>(200);
  const [quality, setQuality] = useState<number>(0.78);
  const [isDragging, setIsDragging] = useState(false);
  const [isBuilding, setIsBuilding] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [resultInfo, setResultInfo] = useState<{ blob: Blob; pages: number; hitTarget: boolean | null } | null>(null);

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
    setResultInfo(null);
    const added: ImgItem[] = [];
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
          rotation: 0,
        });
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Skipped unreadable image.');
      }
    }
    if (added.length === 0 && fileList.length > 0) {
      setErrorMsg('Please choose valid image files (JPG, PNG, WEBP, BMP).');
      return;
    }
    setItems((prev) => [...prev, ...added]);
    if (inputRef.current) inputRef.current.value = '';
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    setItems((prev) => {
      const next = [...prev];
      const swap = idx + dir;
      if (swap < 0 || swap >= next.length) return prev;
      [next[idx], next[swap]] = [next[swap], next[idx]];
      return next;
    });
    setResultInfo(null);
  };

  const rotateItem = (id: string) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, rotation: (it.rotation + 90) % 360 } : it)));
    setResultInfo(null);
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const found = prev.find((it) => it.id === id);
      if (found) {
        URL.revokeObjectURL(found.url);
        urlsRef.current.delete(found.url);
      }
      return prev.filter((it) => it.id !== id);
    });
    setResultInfo(null);
  };

  const clearAll = () => {
    items.forEach((it) => {
      URL.revokeObjectURL(it.url);
      urlsRef.current.delete(it.url);
    });
    setItems([]);
    setResultInfo(null);
    setErrorMsg('');
  };

  const buildAttempt = async (maxDim: number, q: number): Promise<Uint8Array> => {
    const pages: PdfJpegPageInput[] = [];
    for (const item of items) {
      const rot = item.rotation;
      const quarter = rot === 90 || rot === 270;
      const rawW = quarter ? item.img.naturalHeight : item.img.naturalWidth;
      const rawH = quarter ? item.img.naturalWidth : item.img.naturalHeight;
      const scale = Math.min(1, maxDim / Math.max(rawW, rawH));
      const cw = Math.max(1, Math.round(rawW * scale));
      const ch = Math.max(1, Math.round(rawH * scale));

      const canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context unavailable.');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, cw, ch);
      ctx.save();
      ctx.translate(cw / 2, ch / 2);
      ctx.rotate((rot * Math.PI) / 180);
      if (grayscale) ctx.filter = 'grayscale(100%)';
      const dw = quarter ? ch : cw;
      const dh = quarter ? cw : ch;
      ctx.drawImage(item.img, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();

      const jpegBytes = await canvasToJpegBytes(canvas, q);
      canvas.width = 0;
      canvas.height = 0;

      if (pageSize === 'fit') {
        pages.push({
          jpegBytes,
          widthPx: cw,
          heightPx: ch,
          pageWidthPt: cw,
          pageHeightPt: ch,
          colorSpace: 'DeviceRGB',
        });
      } else {
        const baseW = pageSize === 'a4' ? A4_W : LETTER_W;
        const baseH = pageSize === 'a4' ? A4_H : LETTER_H;
        const isLandscape = orientation === 'landscape' || (orientation === 'auto' && cw > ch);
        const pw = isLandscape ? baseH : baseW;
        const ph = isLandscape ? baseW : baseH;
        const m = Math.max(0, Math.min(72, marginPt));
        const availW = Math.max(20, pw - m * 2);
        const availH = Math.max(20, ph - m * 2);
        const fitScale = Math.min(availW / cw, availH / ch);
        const drawW = cw * fitScale;
        const drawH = ch * fitScale;
        pages.push({
          jpegBytes,
          widthPx: cw,
          heightPx: ch,
          pageWidthPt: pw,
          pageHeightPt: ph,
          drawXPt: (pw - drawW) / 2,
          drawYPt: (ph - drawH) / 2,
          drawWidthPt: drawW,
          drawHeightPt: drawH,
          colorSpace: 'DeviceRGB',
        });
      }
    }
    return buildPdfFromJpegs(pages, 'CBTRank Images to PDF');
  };

  const handleConvert = async () => {
    if (items.length === 0) return;
    setErrorMsg('');
    setIsBuilding(true);
    try {
      if (targetKb > 0) {
        const targetBytes = targetKb * 1024;
        const attempts = [
          { maxDim: 1800, q: 0.85 },
          { maxDim: 1500, q: 0.72 },
          { maxDim: 1250, q: 0.6 },
          { maxDim: 1050, q: 0.48 },
          { maxDim: 850, q: 0.36 },
          { maxDim: 680, q: 0.25 },
        ];
        let bestBytes: Uint8Array | null = null;
        let hitTarget = false;
        for (const att of attempts) {
          const out = await buildAttempt(att.maxDim, att.q);
          if (!bestBytes || out.length < bestBytes.length) bestBytes = out;
          if (out.length <= targetBytes) {
            bestBytes = out;
            hitTarget = true;
            break;
          }
        }
        if (!bestBytes) throw new Error('Could not build PDF.');
        setResultInfo({ blob: uint8ToPdfBlob(bestBytes), pages: items.length, hitTarget });
      } else {
        const out = await buildAttempt(2000, quality);
        setResultInfo({ blob: uint8ToPdfBlob(out), pages: items.length, hitTarget: null });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'PDF generation failed.');
    } finally {
      setIsBuilding(false);
    }
  };

  return (
    <section className="cbt-tool-card">
      <div className="cbt-tool-card-header">
        <h2 className="cbt-tool-card-title">
          <IconFilePlus size={18} />
          <span>Image to PDF (JPG / PNG / WEBP)</span>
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

      {items.length === 0 ? (
        <div
          className={`cbt-tool-dropzone${isDragging ? ' is-dragging' : ''}`}
          role="button"
          tabIndex={0}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files?.length) void addFiles(e.dataTransfer.files);
          }}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
        >
          <div className="cbt-tool-dropzone-icon"><IconUpload size={28} /></div>
          <div className="cbt-tool-dropzone-title">Upload Multiple Images to Convert to PDF</div>
          <div className="cbt-tool-dropzone-sub">Select one or multiple JPG, PNG, WEBP images, reorder pages, and compress under any exact KB limit.</div>
          <div className="cbt-tool-format-row">
            <span className="cbt-tool-format-pill">JPG</span>
            <span className="cbt-tool-format-pill">PNG</span>
            <span className="cbt-tool-format-pill">WEBP</span>
            <span className="cbt-tool-format-pill">≤ 50KB – 2MB</span>
          </div>
          <span className="cbt-tool-btn cbt-tool-btn--primary" style={{ marginTop: 6 }}>
            <IconUpload size={16} />
            <span>Select Images</span>
          </span>
        </div>
      ) : (
        <div className="cbt-tool-grid-2">
          <div className="cbt-tool-batch-list">
            {items.map((item, idx) => (
              <div key={item.id} className="cbt-tool-batch-item">
                <img src={item.url} alt={item.file.name} className="cbt-tool-batch-thumb" style={{ transform: `rotate(${item.rotation}deg)` }} />
                <div className="cbt-tool-batch-info">
                  <div className="cbt-tool-batch-name">Page {idx + 1} — {item.file.name}</div>
                  <div className="cbt-tool-batch-meta">{item.img.naturalWidth}×{item.img.naturalHeight} px • {formatBytes(item.file.size)}</div>
                </div>
                <div className="cbt-tool-batch-actions">
                  <button type="button" className="cbt-tool-icon-btn" title="Move Up" disabled={idx === 0} onClick={() => moveItem(idx, -1)}><IconArrowUp size={14} /></button>
                  <button type="button" className="cbt-tool-icon-btn" title="Move Down" disabled={idx === items.length - 1} onClick={() => moveItem(idx, 1)}><IconArrowDown size={14} /></button>
                  <button type="button" className="cbt-tool-icon-btn" title="Rotate 90°" onClick={() => rotateItem(item.id)}><IconRotateCw size={14} /></button>
                  <button type="button" className="cbt-tool-icon-btn cbt-tool-icon-btn--danger" title="Remove" onClick={() => removeItem(item.id)}><IconTrash size={14} /></button>
                </div>
              </div>
            ))}
          </div>

          <div className="cbt-tool-stack cbt-tool-sticky-col">
            <div className="cbt-tool-subpanel">
              <div className="cbt-tool-subpanel-title">PDF Settings</div>
              <div className="cbt-tool-stack" style={{ gap: 12 }}>
                <div className="cbt-tool-row-3">
                  <div className="cbt-tool-field">
                    <label className="cbt-tool-label" htmlFor="i2p-size">Page Size</label>
                    <select id="i2p-size" className="cbt-tool-select" value={pageSize} onChange={(e) => setPageSize(e.target.value as 'a4' | 'letter' | 'fit')}>
                      <option value="a4">A4</option>
                      <option value="letter">Letter</option>
                      <option value="fit">Fit Image</option>
                    </select>
                  </div>
                  <div className="cbt-tool-field">
                    <label className="cbt-tool-label" htmlFor="i2p-ori">Orientation</label>
                    <select id="i2p-ori" className="cbt-tool-select" value={orientation} disabled={pageSize === 'fit'} onChange={(e) => setOrientation(e.target.value as 'auto' | 'portrait' | 'landscape')}>
                      <option value="auto">Auto</option>
                      <option value="portrait">Portrait</option>
                      <option value="landscape">Landscape</option>
                    </select>
                  </div>
                  <div className="cbt-tool-field">
                    <label className="cbt-tool-label" htmlFor="i2p-margin">Margin (pt)</label>
                    <input id="i2p-margin" type="number" className="cbt-tool-input" value={marginPt} disabled={pageSize === 'fit'} min={0} max={72} onChange={(e) => setMarginPt(Number(e.target.value) || 0)} />
                  </div>
                </div>

                <div className="cbt-tool-field">
                  <span className="cbt-tool-label">Target PDF Size Limit</span>
                  <div className="cbt-tool-preset-bar" style={{ marginBottom: 4 }}>
                    {TARGET_KB_PRESETS.map((kb) => (
                      <button key={kb} type="button" className={`cbt-tool-chip${targetKb === kb ? ' is-active' : ''}`} onClick={() => setTargetKb(kb)}>
                        {kb === 0 ? 'No Limit' : kb >= 1024 ? `≤ ${kb / 1024} MB` : `≤ ${kb} KB`}
                      </button>
                    ))}
                  </div>
                </div>

                {targetKb === 0 && (
                  <div className="cbt-tool-field">
                    <label className="cbt-tool-label">
                      <span>Image Quality</span>
                      <span className="cbt-tool-label-hint">{Math.round(quality * 100)}%</span>
                    </label>
                    <input type="range" className="cbt-tool-range" min={0.2} max={0.95} step={0.05} value={quality} onChange={(e) => setQuality(parseFloat(e.target.value))} />
                  </div>
                )}

                <label className="cbt-tool-check">
                  <input type="checkbox" checked={grayscale} onChange={(e) => setGrayscale(e.target.checked)} />
                  Grayscale (smaller PDF for documents)
                </label>
              </div>
            </div>

            <button type="button" className="cbt-tool-btn cbt-tool-btn--primary cbt-tool-btn--lg" disabled={isBuilding} onClick={() => void handleConvert()}>
              <IconZap size={18} />
              <span>{isBuilding ? 'Creating PDF...' : `Convert ${items.length} Image${items.length > 1 ? 's' : ''} to PDF`}</span>
            </button>

            {resultInfo && (
              <div className="cbt-tool-stack" style={{ gap: 10 }}>
                <div className={`cbt-tool-alert ${resultInfo.hitTarget === false ? 'cbt-tool-alert--warn' : 'cbt-tool-alert--ok'}`}>
                  <IconCheckCircle size={18} className="cbt-tool-alert-icon" />
                  <span>
                    {resultInfo.hitTarget === false
                      ? `Smallest achievable PDF: ${formatBytes(resultInfo.blob.size)} (${resultInfo.pages} pages). Try Grayscale for smaller size.`
                      : `PDF Ready! ${resultInfo.pages} page${resultInfo.pages > 1 ? 's' : ''} • ${formatBytes(resultInfo.blob.size)}`}
                  </span>
                </div>
                <button
                  type="button"
                  className="cbt-tool-btn cbt-tool-btn--success cbt-tool-btn--lg"
                  onClick={() => downloadBlob(resultInfo.blob, `cbtrank-images-${Math.round(resultInfo.blob.size / 1024)}kb.pdf`)}
                >
                  <IconDownload size={18} />
                  <span>Download PDF ({formatBytes(resultInfo.blob.size)})</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
