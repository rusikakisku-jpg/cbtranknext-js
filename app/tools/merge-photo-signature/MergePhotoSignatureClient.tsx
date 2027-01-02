'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  applySignatureEnhance,
  encodeCanvasWithTargetKb,
  formatBytes,
  getExtensionForFormat,
  loadImageFile,
  padJpegToMinKb,
  type OutputFormat,
} from '../_lib/image-utils';
import { downloadBlob } from '../_lib/pdf-builder';
import {
  IconAlertTriangle,
  IconDownload,
  IconImage,
  IconPen,
  IconSliders,
  IconTrash,
  IconUpload,
} from '../_components/ToolIcons';

type MergeLayout = 'vertical' | 'horizontal';

export default function MergePhotoSignatureClient() {
  const [photoImg, setPhotoImg] = useState<HTMLImageElement | null>(null);
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoName, setPhotoName] = useState('');
  const [signImg, setSignImg] = useState<HTMLImageElement | null>(null);
  const [signUrl, setSignUrl] = useState('');
  const [signName, setSignName] = useState('');

  const [layout, setLayout] = useState<MergeLayout>('vertical');
  const [widthPx, setWidthPx] = useState(400);
  const [photoHeightPx, setPhotoHeightPx] = useState(460);
  const [signHeightPx, setSignHeightPx] = useState(140);
  const [gapPx, setGapPx] = useState(10);
  const [borderPx, setBorderPx] = useState(2);
  const [borderColor, setBorderColor] = useState('#0f172a');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [cleanSign, setCleanSign] = useState(true);
  const [format, setFormat] = useState<OutputFormat>('image/jpeg');
  const [dpi, setDpi] = useState(200);
  const [autoKb, setAutoKb] = useState(true);
  const [minKb, setMinKb] = useState(20);
  const [targetKb, setTargetKb] = useState(45);
  const [maxKb, setMaxKb] = useState(80);
  const [padToMin, setPadToMin] = useState(false);

  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [outputUrl, setOutputUrl] = useState('');
  const [outDims, setOutDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [errorMsg, setErrorMsg] = useState('');

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const signInputRef = useRef<HTMLInputElement | null>(null);
  const prevPhotoRef = useRef('');
  const prevSignRef = useRef('');
  const prevOutRef = useRef('');

  useEffect(() => {
    return () => {
      if (prevPhotoRef.current) URL.revokeObjectURL(prevPhotoRef.current);
      if (prevSignRef.current) URL.revokeObjectURL(prevSignRef.current);
      if (prevOutRef.current) URL.revokeObjectURL(prevOutRef.current);
    };
  }, []);

  const handleUpload = async (file: File, kind: 'photo' | 'sign') => {
    setErrorMsg('');
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (JPG, PNG, WEBP).');
      return;
    }
    try {
      const { img, url } = await loadImageFile(file);
      if (kind === 'photo') {
        if (prevPhotoRef.current) URL.revokeObjectURL(prevPhotoRef.current);
        prevPhotoRef.current = url;
        setPhotoImg(img);
        setPhotoUrl(url);
        setPhotoName(file.name);
      } else {
        if (prevSignRef.current) URL.revokeObjectURL(prevSignRef.current);
        prevSignRef.current = url;
        setSignImg(img);
        setSignUrl(url);
        setSignName(file.name);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load image.');
    }
  };

  useEffect(() => {
    if (!photoImg || !signImg) {
      setOutputBlob(null);
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        const w = Math.max(120, Math.min(2000, widthPx));
        const pH = Math.max(80, Math.min(2000, photoHeightPx));
        const sH = Math.max(50, Math.min(1200, signHeightPx));
        const gap = Math.max(0, Math.min(80, gapPx));
        const b = Math.max(0, Math.min(20, borderPx));

        const totalW = layout === 'vertical' ? w + b * 2 : w + Math.round(w * 0.7) + gap + b * 2;
        const totalH = layout === 'vertical' ? pH + sH + gap + b * 2 : Math.max(pH, sH) + b * 2;

        const canvas = document.createElement('canvas');
        canvas.width = totalW;
        canvas.height = totalH;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, totalW, totalH);

        // Prepare signature canvas optionally enhanced
        const sCanvas = document.createElement('canvas');
        sCanvas.width = signImg.naturalWidth;
        sCanvas.height = signImg.naturalHeight;
        const sctx = sCanvas.getContext('2d');
        if (sctx) {
          sctx.fillStyle = '#ffffff';
          sctx.fillRect(0, 0, sCanvas.width, sCanvas.height);
          sctx.drawImage(signImg, 0, 0);
          if (cleanSign) applySignatureEnhance(sctx, sCanvas.width, sCanvas.height);
        }

        const drawCover = (img: CanvasImageSource, iw: number, ih: number, x: number, y: number, bw: number, bh: number) => {
          const scale = Math.max(bw / iw, bh / ih);
          const dw = iw * scale;
          const dh = ih * scale;
          ctx.save();
          ctx.beginPath();
          ctx.rect(x, y, bw, bh);
          ctx.clip();
          ctx.drawImage(img, x + (bw - dw) / 2, y + (bh - dh) / 2, dw, dh);
          ctx.restore();
        };

        const drawContain = (img: CanvasImageSource, iw: number, ih: number, x: number, y: number, bw: number, bh: number) => {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(x, y, bw, bh);
          const pad = 6;
          const scale = Math.min((bw - pad * 2) / iw, (bh - pad * 2) / ih);
          const dw = iw * scale;
          const dh = ih * scale;
          ctx.drawImage(img, x + (bw - dw) / 2, y + (bh - dh) / 2, dw, dh);
        };

        if (layout === 'vertical') {
          drawCover(photoImg, photoImg.naturalWidth, photoImg.naturalHeight, b, b, w, pH);
          drawContain(sCanvas, sCanvas.width, sCanvas.height, b, b + pH + gap, w, sH);
          if (gap > 0) {
            ctx.fillStyle = borderColor;
            ctx.fillRect(b, b + pH + Math.floor(gap / 2), w, Math.max(1, Math.min(2, gap)));
          }
        } else {
          const signBoxW = Math.round(w * 0.7);
          const boxH = Math.max(pH, sH);
          drawCover(photoImg, photoImg.naturalWidth, photoImg.naturalHeight, b, b, w, boxH);
          drawContain(sCanvas, sCanvas.width, sCanvas.height, b + w + gap, b, signBoxW, boxH);
        }

        if (b > 0) {
          ctx.strokeStyle = borderColor;
          ctx.lineWidth = b * 2;
          ctx.strokeRect(0, 0, totalW, totalH);
        }

        const encoded = await encodeCanvasWithTargetKb(canvas, format, dpi, {
          enabled: autoKb,
          minKb: Math.max(1, minKb),
          targetKb: Math.max(5, targetKb),
          maxKb: Math.max(5, maxKb),
          manualQuality: 0.88,
        });

        let finalBlob = encoded.blob;
        if (format === 'image/jpeg' && padToMin && finalBlob.size < minKb * 1024) {
          finalBlob = await padJpegToMinKb(finalBlob, minKb);
        }

        const url = URL.createObjectURL(finalBlob);
        if (prevOutRef.current) URL.revokeObjectURL(prevOutRef.current);
        prevOutRef.current = url;

        setOutputBlob(finalBlob);
        setOutputUrl(url);
        setOutDims({ w: totalW, h: totalH });
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to merge photo and signature.');
      }
    }, 90);

    return () => window.clearTimeout(timer);
  }, [photoImg, signImg, layout, widthPx, photoHeightPx, signHeightPx, gapPx, borderPx, borderColor, bgColor, cleanSign, format, dpi, autoKb, minKb, targetKb, maxKb, padToMin]);

  const handleDownload = () => {
    if (!outputBlob) return;
    const ext = getExtensionForFormat(format);
    const kb = Math.round(outputBlob.size / 1024);
    downloadBlob(outputBlob, `cbtrank-photo-sign-merged-${kb}kb.${ext}`);
  };

  return (
    <section className="cbt-tool-card">
      <div className="cbt-tool-card-header">
        <h2 className="cbt-tool-card-title">
          <IconImage size={18} />
          <span>Merge Photo &amp; Signature</span>
        </h2>
        <span className="cbt-tool-badge cbt-tool-badge--info">Exam Form Ready</span>
      </div>

      {errorMsg && (
        <div className="cbt-tool-alert cbt-tool-alert--err" style={{ marginBottom: 14 }} role="alert">
          <IconAlertTriangle size={18} className="cbt-tool-alert-icon" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Upload Row */}
      <div className="cbt-tool-grid-2-eq" style={{ marginBottom: 18 }}>
        <div className="cbt-tool-subpanel">
          <div className="cbt-tool-subpanel-title">
            <span className="cbt-tool-subpanel-title-left">
              <IconImage size={14} />
              <span>1. Upload Photo</span>
            </span>
            {photoImg && (
              <button
                type="button"
                className="cbt-tool-icon-btn cbt-tool-icon-btn--danger"
                aria-label="Remove photo"
                onClick={() => {
                  setPhotoImg(null);
                  setPhotoUrl('');
                  setPhotoName('');
                  if (photoInputRef.current) photoInputRef.current.value = '';
                }}
              >
                <IconTrash size={14} />
              </button>
            )}
          </div>
          <input ref={photoInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => e.target.files?.[0] && void handleUpload(e.target.files[0], 'photo')} />
          {!photoUrl ? (
            <div className="cbt-tool-dropzone" style={{ padding: '24px 12px' }} role="button" tabIndex={0} onClick={() => photoInputRef.current?.click()} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && photoInputRef.current?.click()}>
              <div className="cbt-tool-dropzone-icon" style={{ width: 48, height: 48 }}><IconUpload size={22} /></div>
              <div className="cbt-tool-dropzone-title" style={{ fontSize: '0.96rem' }}>Select Photo</div>
              <div className="cbt-tool-dropzone-sub" style={{ fontSize: '0.8rem' }}>JPG, PNG or WEBP</div>
            </div>
          ) : (
            <div className="cbt-tool-batch-item" style={{ background: '#ffffff' }}>
              <img src={photoUrl} alt="Selected photo" className="cbt-tool-batch-thumb" />
              <div className="cbt-tool-batch-info">
                <div className="cbt-tool-batch-name">{photoName}</div>
                <div className="cbt-tool-batch-meta">{photoImg?.naturalWidth}×{photoImg?.naturalHeight} px</div>
              </div>
              <button type="button" className="cbt-tool-btn cbt-tool-btn--secondary cbt-tool-btn--sm" onClick={() => photoInputRef.current?.click()}>Change</button>
            </div>
          )}
        </div>

        <div className="cbt-tool-subpanel">
          <div className="cbt-tool-subpanel-title">
            <span className="cbt-tool-subpanel-title-left">
              <IconPen size={14} />
              <span>2. Upload Signature</span>
            </span>
            {signImg && (
              <button
                type="button"
                className="cbt-tool-icon-btn cbt-tool-icon-btn--danger"
                aria-label="Remove signature"
                onClick={() => {
                  setSignImg(null);
                  setSignUrl('');
                  setSignName('');
                  if (signInputRef.current) signInputRef.current.value = '';
                }}
              >
                <IconTrash size={14} />
              </button>
            )}
          </div>
          <input ref={signInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => e.target.files?.[0] && void handleUpload(e.target.files[0], 'sign')} />
          {!signUrl ? (
            <div className="cbt-tool-dropzone" style={{ padding: '24px 12px' }} role="button" tabIndex={0} onClick={() => signInputRef.current?.click()} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && signInputRef.current?.click()}>
              <div className="cbt-tool-dropzone-icon" style={{ width: 48, height: 48 }}><IconUpload size={22} /></div>
              <div className="cbt-tool-dropzone-title" style={{ fontSize: '0.96rem' }}>Select Signature</div>
              <div className="cbt-tool-dropzone-sub" style={{ fontSize: '0.8rem' }}>JPG, PNG or WEBP</div>
            </div>
          ) : (
            <div className="cbt-tool-batch-item" style={{ background: '#ffffff' }}>
              <img src={signUrl} alt="Selected signature" className="cbt-tool-batch-thumb" style={{ objectFit: 'contain' }} />
              <div className="cbt-tool-batch-info">
                <div className="cbt-tool-batch-name">{signName}</div>
                <div className="cbt-tool-batch-meta">{signImg?.naturalWidth}×{signImg?.naturalHeight} px</div>
              </div>
              <button type="button" className="cbt-tool-btn cbt-tool-btn--secondary cbt-tool-btn--sm" onClick={() => signInputRef.current?.click()}>Change</button>
            </div>
          )}
        </div>
      </div>

      {/* Settings + Preview */}
      <div className="cbt-tool-grid-2">
        <div className="cbt-tool-stack">
          <div className="cbt-tool-subpanel">
            <div className="cbt-tool-subpanel-title">
              <span className="cbt-tool-subpanel-title-left">
                <IconSliders size={14} />
                <span>Layout &amp; Target Size</span>
              </span>
            </div>
            <div className="cbt-tool-stack" style={{ gap: 12 }}>
              <div className="cbt-tool-tabs" style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
                <button type="button" className={`cbt-tool-tab${layout === 'vertical' ? ' is-active' : ''}`} onClick={() => setLayout('vertical')}>Top &amp; Bottom</button>
                <button type="button" className={`cbt-tool-tab${layout === 'horizontal' ? ' is-active' : ''}`} onClick={() => setLayout('horizontal')}>Side by Side</button>
              </div>

              <div className="cbt-tool-row-3">
                <div className="cbt-tool-field">
                  <label className="cbt-tool-label" htmlFor="mg-w">Photo W (px)</label>
                  <input id="mg-w" type="number" className="cbt-tool-input" value={widthPx} min={120} max={2000} onChange={(e) => setWidthPx(Number(e.target.value) || 400)} />
                </div>
                <div className="cbt-tool-field">
                  <label className="cbt-tool-label" htmlFor="mg-ph">Photo H (px)</label>
                  <input id="mg-ph" type="number" className="cbt-tool-input" value={photoHeightPx} min={80} max={2000} onChange={(e) => setPhotoHeightPx(Number(e.target.value) || 460)} />
                </div>
                <div className="cbt-tool-field">
                  <label className="cbt-tool-label" htmlFor="mg-sh">Sign H (px)</label>
                  <input id="mg-sh" type="number" className="cbt-tool-input" value={signHeightPx} min={50} max={1200} onChange={(e) => setSignHeightPx(Number(e.target.value) || 140)} />
                </div>
              </div>

              <div className="cbt-tool-row-3">
                <div className="cbt-tool-field">
                  <label className="cbt-tool-label" htmlFor="mg-gap">Gap (px)</label>
                  <input id="mg-gap" type="number" className="cbt-tool-input" value={gapPx} min={0} max={80} onChange={(e) => setGapPx(Number(e.target.value) || 0)} />
                </div>
                <div className="cbt-tool-field">
                  <label className="cbt-tool-label" htmlFor="mg-border">Border (px)</label>
                  <input id="mg-border" type="number" className="cbt-tool-input" value={borderPx} min={0} max={20} onChange={(e) => setBorderPx(Number(e.target.value) || 0)} />
                </div>
                <div className="cbt-tool-field">
                  <label className="cbt-tool-label" htmlFor="mg-dpi">DPI</label>
                  <select id="mg-dpi" className="cbt-tool-select" value={dpi} onChange={(e) => setDpi(Number(e.target.value))}>
                    <option value={150}>150</option>
                    <option value={200}>200</option>
                    <option value={300}>300</option>
                  </select>
                </div>
              </div>

              <div className="cbt-tool-row-2">
                <div className="cbt-tool-field">
                  <label className="cbt-tool-label" htmlFor="mg-fmt">Format</label>
                  <select id="mg-fmt" className="cbt-tool-select" value={format} onChange={(e) => setFormat(e.target.value as OutputFormat)}>
                    <option value="image/jpeg">JPG / JPEG</option>
                    <option value="image/png">PNG</option>
                    <option value="image/webp">WEBP</option>
                  </select>
                </div>
                <div className="cbt-tool-field">
                  <span className="cbt-tool-label">Colors (BG / Border)</span>
                  <div className="cbt-tool-color-row">
                    <input type="color" className="cbt-tool-color-input" value={bgColor} onChange={(e) => setBgColor(e.target.value)} aria-label="Background color" />
                    <input type="color" className="cbt-tool-color-input" value={borderColor} onChange={(e) => setBorderColor(e.target.value)} aria-label="Border color" />
                  </div>
                </div>
              </div>

              <div className="cbt-tool-row-3">
                <div className="cbt-tool-field">
                  <label className="cbt-tool-label" htmlFor="mg-minkb">Min KB</label>
                  <input id="mg-minkb" type="number" className="cbt-tool-input" value={minKb} min={1} max={1000} onChange={(e) => setMinKb(Number(e.target.value) || 1)} />
                </div>
                <div className="cbt-tool-field">
                  <label className="cbt-tool-label" htmlFor="mg-targetkb">Target KB</label>
                  <input id="mg-targetkb" type="number" className="cbt-tool-input" value={targetKb} min={5} max={2000} onChange={(e) => setTargetKb(Number(e.target.value) || 40)} />
                </div>
                <div className="cbt-tool-field">
                  <label className="cbt-tool-label" htmlFor="mg-maxkb">Max KB</label>
                  <input id="mg-maxkb" type="number" className="cbt-tool-input" value={maxKb} min={5} max={2000} onChange={(e) => setMaxKb(Number(e.target.value) || 80)} />
                </div>
              </div>

              <div className="cbt-tool-btn-row" style={{ gap: 14 }}>
                <label className="cbt-tool-check"><input type="checkbox" checked={cleanSign} onChange={(e) => setCleanSign(e.target.checked)} /> Clean Signature Paper</label>
                <label className="cbt-tool-check"><input type="checkbox" checked={autoKb} onChange={(e) => setAutoKb(e.target.checked)} /> Auto Target KB</label>
                <label className="cbt-tool-check"><input type="checkbox" checked={padToMin} onChange={(e) => setPadToMin(e.target.checked)} /> Boost to Min KB</label>
              </div>
            </div>
          </div>
        </div>

        <div className="cbt-tool-stack cbt-tool-sticky-col">
          <div className="cbt-tool-preview-box cbt-tool-preview-box--output">
            <div className="cbt-tool-preview-head">
              <span style={{ color: '#0044cc' }}>Merged Output</span>
              <span>{outputBlob ? formatBytes(outputBlob.size) : 'Waiting for both files'}</span>
            </div>
            <div className="cbt-tool-canvas-stage" style={{ minHeight: 260 }}>
              {outputUrl ? (
                <img src={outputUrl} alt="Merged photo and signature preview" />
              ) : (
                <p style={{ fontSize: '0.84rem', color: '#64748b', textAlign: 'center' }}>Upload both a Photo and a Signature to preview the merged file.</p>
              )}
            </div>
            {outDims.w > 0 && (
              <div className="cbt-tool-meta-list">
                <span><strong>{outDims.w} × {outDims.h}</strong> px</span>
                <span><strong>{dpi}</strong> DPI</span>
                <span><strong>{outputBlob ? formatBytes(outputBlob.size) : ''}</strong></span>
              </div>
            )}
          </div>

          <button type="button" className="cbt-tool-btn cbt-tool-btn--success cbt-tool-btn--lg" disabled={!outputBlob} onClick={handleDownload}>
            <IconDownload size={18} />
            <span>Download Merged Image {outputBlob ? `(${formatBytes(outputBlob.size)})` : ''}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
