'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  canvasToBlob,
  formatBytes,
  injectJpegDpi,
  loadImageFile,
} from '../_lib/image-utils';
import { buildPdfFromJpegs, downloadBlob } from '../_lib/pdf-builder';
import { uint8ToPdfBlob } from '../_lib/pdflib-client';
import { IconDownload, IconFileText, IconPrinter, IconTrash, IconUpload } from '../_components/ToolIcons';

interface PaperSize {
  id: string;
  label: string;
  wMm: number;
  hMm: number;
}

interface PhotoSize {
  id: string;
  label: string;
  wMm: number;
  hMm: number;
}

const PAPERS: PaperSize[] = [
  { id: 'a4', label: 'A4 Sheet (210 × 297 mm)', wMm: 210, hMm: 297 },
  { id: '4x6', label: '4 × 6 inch Photo Paper', wMm: 101.6, hMm: 152.4 },
  { id: '5x7', label: '5 × 7 inch Photo Paper', wMm: 127, hMm: 177.8 },
  { id: 'letter', label: 'US Letter (215.9 × 279.4 mm)', wMm: 215.9, hMm: 279.4 },
];

const PHOTO_SIZES: PhotoSize[] = [
  { id: '35x45', label: '3.5 × 4.5 cm (India / SSC / Passport)', wMm: 35, hMm: 45 },
  { id: '35x35', label: '3.5 × 3.5 cm (Square)', wMm: 35, hMm: 35 },
  { id: '2x2', label: '2 × 2 inch (US Visa / Stamp)', wMm: 50.8, hMm: 50.8 },
  { id: '30x40', label: '3.0 × 4.0 cm (Compact)', wMm: 30, hMm: 40 },
];

const MM_TO_PT = 72 / 25.4;

export default function PassportSheetClient() {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState('');
  const [paperId, setPaperId] = useState('4x6');
  const [photoSizeId, setPhotoSizeId] = useState('35x45');
  const [copies, setCopies] = useState(8);
  const [autoFill, setAutoFill] = useState(false);
  const [gapMm, setGapMm] = useState(3);
  const [marginMm, setMarginMm] = useState(5);
  const [showBorder, setShowBorder] = useState(true);
  const [dpi, setDpi] = useState(300);
  const [bgColor, setBgColor] = useState('#ffffff');

  const [previewUrl, setPreviewUrl] = useState('');
  const [placedCount, setPlacedCount] = useState(0);
  const [sheetInfo, setSheetInfo] = useState<{ wPx: number; hPx: number }>({ wPx: 0, hPx: 0 });

  const inputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prevUrlRef = useRef('');
  const prevPreviewRef = useRef('');

  useEffect(() => {
    return () => {
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
      if (prevPreviewRef.current) URL.revokeObjectURL(prevPreviewRef.current);
    };
  }, []);

  const handleLoad = async (f: File) => {
    if (!f.type.startsWith('image/')) return;
    const { img: loaded, url } = await loadImageFile(f);
    if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
    prevUrlRef.current = url;
    setImg(loaded);
    setFileName(f.name);
  };

  useEffect(() => {
    if (!img) return;
    const paper = PAPERS.find((p) => p.id === paperId) || PAPERS[1];
    const pSize = PHOTO_SIZES.find((p) => p.id === photoSizeId) || PHOTO_SIZES[0];
    const pxPerMm = dpi / 25.4;

    const wPx = Math.round(paper.wMm * pxPerMm);
    const hPx = Math.round(paper.hMm * pxPerMm);
    const pwPx = Math.round(pSize.wMm * pxPerMm);
    const phPx = Math.round(pSize.hMm * pxPerMm);
    const gapPx = Math.round(gapMm * pxPerMm);
    const marginPx = Math.round(marginMm * pxPerMm);

    const cols = Math.max(1, Math.floor((wPx - marginPx * 2 + gapPx) / (pwPx + gapPx)));
    const rows = Math.max(1, Math.floor((hPx - marginPx * 2 + gapPx) / (phPx + gapPx)));
    const maxSlots = cols * rows;
    const toPlace = autoFill ? maxSlots : Math.max(1, Math.min(maxSlots, copies));

    const c = document.createElement('canvas');
    c.width = wPx;
    c.height = hPx;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, wPx, hPx);

    const usedCols = Math.min(cols, toPlace);
    const usedRows = Math.ceil(toPlace / cols);
    const gridW = usedCols * pwPx + (usedCols - 1) * gapPx;
    const gridH = usedRows * phPx + (usedRows - 1) * gapPx;
    const startX = Math.round((wPx - gridW) / 2);
    const startY = Math.round(marginPx + Math.max(0, (hPx - marginPx * 2 - gridH) / 2));

    let count = 0;
    for (let r = 0; r < rows && count < toPlace; r++) {
      for (let col = 0; col < cols && count < toPlace; col++) {
        const x = startX + col * (pwPx + gapPx);
        const y = startY + r * (phPx + gapPx);

        // Cover-crop photo neatly into slot
        const scale = Math.max(pwPx / img.naturalWidth, phPx / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, pwPx, phPx);
        ctx.clip();
        ctx.drawImage(img, x + (pwPx - dw) / 2, y + (phPx - dh) / 2, dw, dh);
        ctx.restore();

        if (showBorder) {
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = Math.max(1, Math.round(pxPerMm * 0.25));
          ctx.strokeRect(x, y, pwPx, phPx);
        }
        count++;
      }
    }

    canvasRef.current = c;
    setPlacedCount(count);
    setSheetInfo({ wPx, hPx });

    // Generate lightweight preview URL
    c.toBlob((b) => {
      if (!b) return;
      const u = URL.createObjectURL(b);
      if (prevPreviewRef.current) URL.revokeObjectURL(prevPreviewRef.current);
      prevPreviewRef.current = u;
      setPreviewUrl(u);
    }, 'image/jpeg', 0.78);
  }, [img, paperId, photoSizeId, copies, autoFill, gapMm, marginMm, showBorder, dpi, bgColor]);

  const handleDownloadJpg = async () => {
    const c = canvasRef.current;
    if (!c) return;
    const raw = await canvasToBlob(c, 'image/jpeg', 0.94);
    const final = await injectJpegDpi(raw, dpi);
    downloadBlob(final, `cbtrank-passport-sheet-${paperId}-${placedCount}pcs-${dpi}dpi.jpg`);
  };

  const handleDownloadPdf = async () => {
    const c = canvasRef.current;
    if (!c) return;
    const paper = PAPERS.find((p) => p.id === paperId) || PAPERS[1];
    const raw = await canvasToBlob(c, 'image/jpeg', 0.92);
    const bytes = new Uint8Array(await raw.arrayBuffer());
    const pdfBytes = buildPdfFromJpegs(
      [
        {
          jpegBytes: bytes,
          widthPx: c.width,
          heightPx: c.height,
          pageWidthPt: paper.wMm * MM_TO_PT,
          pageHeightPt: paper.hMm * MM_TO_PT,
          colorSpace: 'DeviceRGB',
        },
      ],
      `Passport Sheet (${placedCount} photos)`,
    );
    downloadBlob(uint8ToPdfBlob(pdfBytes), `cbtrank-passport-sheet-${paperId}-${placedCount}pcs.pdf`);
  };

  return (
    <section className="cbt-tool-card">
      <div className="cbt-tool-card-header">
        <h2 className="cbt-tool-card-title">
          <IconPrinter size={18} />
          <span>Passport Photo Sheet Maker (A4 / 4×6 Print Grid)</span>
        </h2>
        {img && (
          <button type="button" className="cbt-tool-btn cbt-tool-btn--danger cbt-tool-btn--sm" onClick={() => { setImg(null); setPreviewUrl(''); }}>
            <IconTrash size={14} />
            <span>Remove</span>
          </button>
        )}
      </div>

      <input ref={inputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => e.target.files?.[0] && void handleLoad(e.target.files[0])} />

      {!img ? (
        <div className="cbt-tool-dropzone" role="button" tabIndex={0} onClick={() => inputRef.current?.click()} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}>
          <div className="cbt-tool-dropzone-icon"><IconUpload size={28} /></div>
          <div className="cbt-tool-dropzone-title">Upload Passport Photo for Print Sheet</div>
          <div className="cbt-tool-dropzone-sub">Automatically arrange 6, 8, 12, or 30+ copies onto A4, 4×6, or 5×7 printable sheets at 300 DPI.</div>
          <span className="cbt-tool-btn cbt-tool-btn--primary" style={{ marginTop: 6 }}>
            <IconUpload size={16} />
            <span>Choose Photo</span>
          </span>
        </div>
      ) : (
        <div className="cbt-tool-grid-2">
          <div className="cbt-tool-stack">
            <div className="cbt-tool-subpanel">
              <div className="cbt-tool-subpanel-title">Print Sheet Settings</div>
              <div className="cbt-tool-stack" style={{ gap: 12 }}>
                <div className="cbt-tool-field">
                  <label className="cbt-tool-label" htmlFor="ps-paper">Paper Size</label>
                  <select id="ps-paper" className="cbt-tool-select" value={paperId} onChange={(e) => setPaperId(e.target.value)}>
                    {PAPERS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                  </select>
                </div>
                <div className="cbt-tool-field">
                  <label className="cbt-tool-label" htmlFor="ps-size">Single Photo Size</label>
                  <select id="ps-size" className="cbt-tool-select" value={photoSizeId} onChange={(e) => setPhotoSizeId(e.target.value)}>
                    {PHOTO_SIZES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                  </select>
                </div>
                <div className="cbt-tool-row-3">
                  <div className="cbt-tool-field">
                    <label className="cbt-tool-label" htmlFor="ps-copies">Copies</label>
                    <input id="ps-copies" type="number" className="cbt-tool-input" disabled={autoFill} min={1} max={60} value={copies} onChange={(e) => setCopies(Number(e.target.value) || 8)} />
                  </div>
                  <div className="cbt-tool-field">
                    <label className="cbt-tool-label" htmlFor="ps-gap">Gap (mm)</label>
                    <input id="ps-gap" type="number" className="cbt-tool-input" min={0} max={20} value={gapMm} onChange={(e) => setGapMm(Number(e.target.value) || 0)} />
                  </div>
                  <div className="cbt-tool-field">
                    <label className="cbt-tool-label" htmlFor="ps-margin">Margin (mm)</label>
                    <input id="ps-margin" type="number" className="cbt-tool-input" min={0} max={25} value={marginMm} onChange={(e) => setMarginMm(Number(e.target.value) || 0)} />
                  </div>
                </div>
                <div className="cbt-tool-row-2">
                  <div className="cbt-tool-field">
                    <label className="cbt-tool-label" htmlFor="ps-dpi">Print DPI</label>
                    <select id="ps-dpi" className="cbt-tool-select" value={dpi} onChange={(e) => setDpi(Number(e.target.value))}>
                      <option value={200}>200 DPI</option>
                      <option value={300}>300 DPI (Studio Print)</option>
                    </select>
                  </div>
                  <div className="cbt-tool-field">
                    <span className="cbt-tool-label">Sheet Background</span>
                    <input type="color" className="cbt-tool-color-input" style={{ width: '100%', height: 42 }} value={bgColor} onChange={(e) => setBgColor(e.target.value)} />
                  </div>
                </div>
                <div className="cbt-tool-btn-row" style={{ gap: 14 }}>
                  <label className="cbt-tool-check"><input type="checkbox" checked={autoFill} onChange={(e) => setAutoFill(e.target.checked)} /> Auto Fill Sheet</label>
                  <label className="cbt-tool-check"><input type="checkbox" checked={showBorder} onChange={(e) => setShowBorder(e.target.checked)} /> Cut Border Lines</label>
                </div>
              </div>
            </div>

            <div className="cbt-tool-btn-row">
              <button type="button" className="cbt-tool-btn cbt-tool-btn--success cbt-tool-btn--lg" style={{ flex: 1 }} onClick={() => void handleDownloadJpg()}>
                <IconDownload size={18} />
                <span>Download JPG</span>
              </button>
              <button type="button" className="cbt-tool-btn cbt-tool-btn--primary cbt-tool-btn--lg" style={{ flex: 1 }} onClick={() => void handleDownloadPdf()}>
                <IconFileText size={18} />
                <span>Download PDF</span>
              </button>
            </div>
          </div>

          <div className="cbt-tool-preview-box cbt-tool-preview-box--output">
            <div className="cbt-tool-preview-head">
              <span style={{ color: '#0044cc' }}>Sheet Preview ({placedCount} photos)</span>
              <span>{sheetInfo.wPx}×{sheetInfo.hPx} px</span>
            </div>
            <div className="cbt-tool-canvas-stage" style={{ minHeight: 300 }}>
              {previewUrl && <img src={previewUrl} alt={`Passport sheet of ${fileName}`} style={{ maxHeight: 380 }} />}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
