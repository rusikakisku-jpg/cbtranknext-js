'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  canvasToBlob,
  formatBytes,
  loadImageFile,
} from '../_lib/image-utils';
import { downloadBlob } from '../_lib/pdf-builder';
import {
  IconCrop,
  IconDownload,
  IconEyeOff,
  IconMerge,
  IconPlus,
  IconRotateCcw,
  IconTrash,
  IconType,
  IconUpload,
} from '../_components/ToolIcons';

type EditorTab = 'border' | 'watermark' | 'censor' | 'collage';
type CensorStyle = 'pixelate' | 'blur' | 'blackout';

interface RectBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export default function PhotoEditorClient() {
  const [tab, setTab] = useState<EditorTab>('border');
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState('');

  // Border / Round / Circle Crop
  const [borderPx, setBorderPx] = useState(14);
  const [borderColor, setBorderColor] = useState('#ffffff');
  const [radiusPct, setRadiusPct] = useState(0);
  const [circleCrop, setCircleCrop] = useState(false);

  // Watermark / Text
  const [wmText, setWmText] = useState('CBTRANK.COM');
  const [wmSize, setWmSize] = useState(36);
  const [wmColor, setWmColor] = useState('#0f172a');
  const [wmOpacity, setWmOpacity] = useState(0.55);
  const [wmPosition, setWmPosition] = useState<'center' | 'bottom-right' | 'bottom-center' | 'top-left'>('bottom-right');
  const [wmRotate, setWmRotate] = useState(0);

  // Censor / Blur / Pixelate
  const [censorStyle, setCensorStyle] = useState<CensorStyle>('pixelate');
  const [boxes, setBoxes] = useState<RectBox[]>([]);
  const censorCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawStartRef = useRef<{ x: number; y: number } | null>(null);
  const [tempBox, setTempBox] = useState<RectBox | null>(null);

  // Collage / Join Images
  const [collageImgs, setCollageImgs] = useState<Array<{ id: string; img: HTMLImageElement; url: string; name: string }>>([]);
  const [collageDir, setCollageDir] = useState<'horizontal' | 'vertical'>('horizontal');
  const [collageGap, setCollageGap] = useState(8);
  const [collageBg, setCollageBg] = useState('#ffffff');

  const [previewUrl, setPreviewUrl] = useState('');
  const [outSize, setOutSize] = useState(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const collageInputRef = useRef<HTMLInputElement | null>(null);
  const mainCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const prevPreviewRef = useRef('');
  const urlsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const urls = urlsRef.current;
    return () => {
      if (prevPreviewRef.current) URL.revokeObjectURL(prevPreviewRef.current);
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
    };
  }, []);

  const handleLoadMain = async (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const { img: loaded, url } = await loadImageFile(file);
    urlsRef.current.add(url);
    setImg(loaded);
    setFileName(file.name);
    setBoxes([]);
  };

  const handleAddCollage = async (fileList: FileList) => {
    const added: Array<{ id: string; img: HTMLImageElement; url: string; name: string }> = [];
    for (const f of Array.from(fileList)) {
      if (!f.type.startsWith('image/')) continue;
      const { img: loaded, url } = await loadImageFile(f);
      urlsRef.current.add(url);
      added.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, img: loaded, url, name: f.name });
    }
    setCollageImgs((prev) => [...prev, ...added].slice(0, 6));
    if (collageInputRef.current) collageInputRef.current.value = '';
  };

  // Render Border / Watermark / Collage canvas
  useEffect(() => {
    if (tab === 'censor') return;

    if (tab === 'collage') {
      if (collageImgs.length === 0) {
        setPreviewUrl('');
        return;
      }
      const gap = Math.max(0, collageGap);
      let cw = 0;
      let ch = 0;
      if (collageDir === 'horizontal') {
        const targetH = Math.min(900, Math.max(...collageImgs.map((x) => x.img.naturalHeight)));
        const widths = collageImgs.map((x) => Math.round((x.img.naturalWidth / x.img.naturalHeight) * targetH));
        cw = widths.reduce((a, b) => a + b, 0) + gap * (collageImgs.length - 1);
        ch = targetH;
        const c = document.createElement('canvas');
        c.width = Math.max(1, cw);
        c.height = Math.max(1, ch);
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = collageBg;
        ctx.fillRect(0, 0, c.width, c.height);
        let x = 0;
        collageImgs.forEach((it, idx) => {
          ctx.drawImage(it.img, x, 0, widths[idx], targetH);
          x += widths[idx] + gap;
        });
        mainCanvasRef.current = c;
        c.toBlob((b) => {
          if (!b) return;
          const u = URL.createObjectURL(b);
          if (prevPreviewRef.current) URL.revokeObjectURL(prevPreviewRef.current);
          prevPreviewRef.current = u;
          setPreviewUrl(u);
          setOutSize(b.size);
        }, 'image/png');
      } else {
        const targetW = Math.min(900, Math.max(...collageImgs.map((x) => x.img.naturalWidth)));
        const heights = collageImgs.map((x) => Math.round((x.img.naturalHeight / x.img.naturalWidth) * targetW));
        cw = targetW;
        ch = heights.reduce((a, b) => a + b, 0) + gap * (collageImgs.length - 1);
        const c = document.createElement('canvas');
        c.width = Math.max(1, cw);
        c.height = Math.max(1, ch);
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = collageBg;
        ctx.fillRect(0, 0, c.width, c.height);
        let y = 0;
        collageImgs.forEach((it, idx) => {
          ctx.drawImage(it.img, 0, y, targetW, heights[idx]);
          y += heights[idx] + gap;
        });
        mainCanvasRef.current = c;
        c.toBlob((b) => {
          if (!b) return;
          const u = URL.createObjectURL(b);
          if (prevPreviewRef.current) URL.revokeObjectURL(prevPreviewRef.current);
          prevPreviewRef.current = u;
          setPreviewUrl(u);
          setOutSize(b.size);
        }, 'image/png');
      }
      return;
    }

    if (!img) {
      setPreviewUrl('');
      return;
    }

    const c = document.createElement('canvas');
    const ctx = c.getContext('2d')!;

    if (tab === 'border') {
      const b = circleCrop ? 0 : Math.max(0, borderPx);
      const baseW = circleCrop ? Math.min(img.naturalWidth, img.naturalHeight) : img.naturalWidth;
      const baseH = circleCrop ? baseW : img.naturalHeight;
      c.width = baseW + b * 2;
      c.height = baseH + b * 2;

      if (circleCrop) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(c.width / 2, c.height / 2, baseW / 2, 0, Math.PI * 2);
        ctx.clip();
        const sx = (img.naturalWidth - baseW) / 2;
        const sy = (img.naturalHeight - baseH) / 2;
        ctx.drawImage(img, sx, sy, baseW, baseH, 0, 0, baseW, baseH);
        ctx.restore();
      } else {
        ctx.fillStyle = borderColor;
        ctx.fillRect(0, 0, c.width, c.height);
        const r = Math.min(baseW, baseH) * (radiusPct / 100);
        if (r > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(b + r, b);
          ctx.lineTo(b + baseW - r, b);
          ctx.quadraticCurveTo(b + baseW, b, b + baseW, b + r);
          ctx.lineTo(b + baseW, b + baseH - r);
          ctx.quadraticCurveTo(b + baseW, b + baseH, b + baseW - r, b + baseH);
          ctx.lineTo(b + r, b + baseH);
          ctx.quadraticCurveTo(b, b + baseH, b, b + baseH - r);
          ctx.lineTo(b, b + r);
          ctx.quadraticCurveTo(b, b, b + r, b);
          ctx.closePath();
          ctx.clip();
          ctx.drawImage(img, b, b, baseW, baseH);
          ctx.restore();
        } else {
          ctx.drawImage(img, b, b, baseW, baseH);
        }
      }
    } else if (tab === 'watermark') {
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      ctx.drawImage(img, 0, 0);
      const txt = wmText.trim();
      if (txt) {
        ctx.save();
        ctx.globalAlpha = wmOpacity;
        ctx.fillStyle = wmColor;
        ctx.font = `700 ${wmSize}px Inter, Arial, sans-serif`;
        ctx.textBaseline = 'middle';
        let tx = c.width / 2;
        let ty = c.height / 2;
        if (wmPosition === 'center') {
          ctx.textAlign = 'center';
        } else if (wmPosition === 'bottom-right') {
          ctx.textAlign = 'right';
          tx = c.width - 24;
          ty = c.height - Math.max(28, wmSize);
        } else if (wmPosition === 'bottom-center') {
          ctx.textAlign = 'center';
          ty = c.height - Math.max(28, wmSize);
        } else {
          ctx.textAlign = 'left';
          tx = 24;
          ty = Math.max(28, wmSize);
        }
        ctx.translate(tx, ty);
        ctx.rotate((wmRotate * Math.PI) / 180);
        ctx.fillText(txt, 0, 0);
        ctx.restore();
      }
    }

    mainCanvasRef.current = c;
    c.toBlob((b) => {
      if (!b) return;
      const u = URL.createObjectURL(b);
      if (prevPreviewRef.current) URL.revokeObjectURL(prevPreviewRef.current);
      prevPreviewRef.current = u;
      setPreviewUrl(u);
      setOutSize(b.size);
    }, 'image/png');
  }, [tab, img, borderPx, borderColor, radiusPct, circleCrop, wmText, wmSize, wmColor, wmOpacity, wmPosition, wmRotate, collageImgs, collageDir, collageGap, collageBg]);

  // Render interactive Blur/Pixelate/Blackout censor canvas
  useEffect(() => {
    if (tab !== 'censor' || !img || !censorCanvasRef.current) return;
    const c = censorCanvasRef.current;
    const maxW = 900;
    const scale = Math.min(1, maxW / img.naturalWidth);
    c.width = Math.max(1, Math.round(img.naturalWidth * scale));
    c.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0, c.width, c.height);

    const allBoxes = tempBox ? [...boxes, tempBox] : boxes;
    allBoxes.forEach((b) => {
      const rx = Math.round(Math.min(b.x, b.x + b.w));
      const ry = Math.round(Math.min(b.y, b.y + b.h));
      const rw = Math.max(4, Math.round(Math.abs(b.w)));
      const rh = Math.max(4, Math.round(Math.abs(b.h)));
      if (censorStyle === 'blackout') {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(rx, ry, rw, rh);
      } else if (censorStyle === 'blur') {
        ctx.save();
        ctx.beginPath();
        ctx.rect(rx, ry, rw, rh);
        ctx.clip();
        ctx.filter = 'blur(12px)';
        ctx.drawImage(img, 0, 0, c.width, c.height);
        ctx.restore();
      } else {
        // Pixelate effect via tiny offscreen downscale/upscale
        const block = Math.max(8, Math.round(Math.min(rw, rh) / 6));
        const tiny = document.createElement('canvas');
        tiny.width = Math.max(1, Math.ceil(rw / block));
        tiny.height = Math.max(1, Math.ceil(rh / block));
        const tctx = tiny.getContext('2d')!;
        tctx.drawImage(c, rx, ry, rw, rh, 0, 0, tiny.width, tiny.height);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(tiny, 0, 0, tiny.width, tiny.height, rx, ry, rw, rh);
        ctx.restore();
      }
    });
  }, [tab, img, boxes, tempBox, censorStyle]);

  const getCensorPt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = censorCanvasRef.current!;
    const rect = c.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * c.width,
      y: ((e.clientY - rect.top) / rect.height) * c.height,
    };
  };

  const handleDownload = async () => {
    const targetCanvas = tab === 'censor' ? censorCanvasRef.current : mainCanvasRef.current;
    if (!targetCanvas) return;
    const blob = await canvasToBlob(targetCanvas, 'image/png');
    downloadBlob(blob, `cbtrank-edited-${tab}.png`);
  };

  return (
    <section className="cbt-tool-card">
      <div className="cbt-tool-card-header">
        <div className="cbt-tool-preset-bar" style={{ marginBottom: 0 }}>
          <button type="button" className={`cbt-tool-chip${tab === 'border' ? ' is-active' : ''}`} onClick={() => setTab('border')}>
            <IconCrop size={14} />
            <span>Border &amp; Circle</span>
          </button>
          <button type="button" className={`cbt-tool-chip${tab === 'watermark' ? ' is-active' : ''}`} onClick={() => setTab('watermark')}>
            <IconType size={14} />
            <span>Watermark Text</span>
          </button>
          <button type="button" className={`cbt-tool-chip${tab === 'censor' ? ' is-active' : ''}`} onClick={() => setTab('censor')}>
            <IconEyeOff size={14} />
            <span>Blur / Censor</span>
          </button>
          <button type="button" className={`cbt-tool-chip${tab === 'collage' ? ' is-active' : ''}`} onClick={() => setTab('collage')}>
            <IconMerge size={14} />
            <span>Join / Collage</span>
          </button>
        </div>
      </div>

      <input ref={inputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => e.target.files?.[0] && void handleLoadMain(e.target.files[0])} />
      <input ref={collageInputRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={(e) => e.target.files && void handleAddCollage(e.target.files)} />

      {tab === 'collage' ? (
        <div className="cbt-tool-stack" style={{ gap: 16 }}>
          <div className="cbt-tool-subpanel">
            <div className="cbt-tool-row-3">
              <div className="cbt-tool-field">
                <label className="cbt-tool-label" htmlFor="ed-cdir">Direction</label>
                <select id="ed-cdir" className="cbt-tool-select" value={collageDir} onChange={(e) => setCollageDir(e.target.value as 'horizontal' | 'vertical')}>
                  <option value="horizontal">Side by Side</option>
                  <option value="vertical">Top to Bottom</option>
                </select>
              </div>
              <div className="cbt-tool-field">
                <label className="cbt-tool-label" htmlFor="ed-cgap">Gap (px)</label>
                <input id="ed-cgap" type="number" className="cbt-tool-input" min={0} max={60} value={collageGap} onChange={(e) => setCollageGap(Number(e.target.value) || 0)} />
              </div>
              <div className="cbt-tool-field">
                <span className="cbt-tool-label">Background</span>
                <input type="color" className="cbt-tool-color-input" style={{ width: '100%', height: 42 }} value={collageBg} onChange={(e) => setCollageBg(e.target.value)} />
              </div>
            </div>
            <div className="cbt-tool-btn-row" style={{ marginTop: 12 }}>
              <button type="button" className="cbt-tool-btn cbt-tool-btn--primary cbt-tool-btn--sm" onClick={() => collageInputRef.current?.click()}>
                <IconPlus size={14} />
                <span>Add Images ({collageImgs.length}/6)</span>
              </button>
              {collageImgs.length > 0 && (
                <button type="button" className="cbt-tool-btn cbt-tool-btn--danger cbt-tool-btn--sm" onClick={() => setCollageImgs([])}>
                  <IconTrash size={14} />
                  <span>Clear</span>
                </button>
              )}
            </div>
          </div>

          {previewUrl && (
            <>
              <div className="cbt-tool-canvas-stage" style={{ minHeight: 260 }}>
                <img src={previewUrl} alt="Collage preview" />
              </div>
              <button type="button" className="cbt-tool-btn cbt-tool-btn--success cbt-tool-btn--lg" onClick={() => void handleDownload()}>
                <IconDownload size={18} />
                <span>Download Collage ({formatBytes(outSize)})</span>
              </button>
            </>
          )}
        </div>
      ) : !img ? (
        <div className="cbt-tool-dropzone" role="button" tabIndex={0} onClick={() => inputRef.current?.click()} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}>
          <div className="cbt-tool-dropzone-icon"><IconUpload size={28} /></div>
          <div className="cbt-tool-dropzone-title">Upload Image to Edit</div>
          <div className="cbt-tool-dropzone-sub">Add borders, circle crop, text watermark, or blur/pixelate sensitive info (Aadhaar, Roll No, Phone) securely in your browser.</div>
          <span className="cbt-tool-btn cbt-tool-btn--primary" style={{ marginTop: 6 }}>
            <IconUpload size={16} />
            <span>Choose Image</span>
          </span>
        </div>
      ) : (
        <div className="cbt-tool-grid-2">
          <div className="cbt-tool-stack">
            <div className="cbt-tool-file-bar" style={{ marginBottom: 0 }}>
              <span className="cbt-tool-file-name">{fileName}</span>
              <button type="button" className="cbt-tool-btn cbt-tool-btn--secondary cbt-tool-btn--sm" onClick={() => inputRef.current?.click()}>Change</button>
            </div>

            {tab === 'border' && (
              <div className="cbt-tool-subpanel">
                <div className="cbt-tool-stack" style={{ gap: 12 }}>
                  <label className="cbt-tool-check"><input type="checkbox" checked={circleCrop} onChange={(e) => setCircleCrop(e.target.checked)} /> Circle Crop (DP / Avatar)</label>
                  {!circleCrop && (
                    <>
                      <div className="cbt-tool-field">
                        <label className="cbt-tool-label"><span>Border Thickness</span><span className="cbt-tool-label-hint">{borderPx} px</span></label>
                        <input type="range" className="cbt-tool-range" min={0} max={80} value={borderPx} onChange={(e) => setBorderPx(Number(e.target.value))} />
                      </div>
                      <div className="cbt-tool-field">
                        <label className="cbt-tool-label"><span>Rounded Corners</span><span className="cbt-tool-label-hint">{radiusPct}%</span></label>
                        <input type="range" className="cbt-tool-range" min={0} max={40} value={radiusPct} onChange={(e) => setRadiusPct(Number(e.target.value))} />
                      </div>
                      <div className="cbt-tool-field">
                        <span className="cbt-tool-label">Border Color</span>
                        <input type="color" className="cbt-tool-color-input" style={{ width: '100%', height: 40 }} value={borderColor} onChange={(e) => setBorderColor(e.target.value)} />
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {tab === 'watermark' && (
              <div className="cbt-tool-subpanel">
                <div className="cbt-tool-stack" style={{ gap: 12 }}>
                  <div className="cbt-tool-field">
                    <label className="cbt-tool-label" htmlFor="ed-wm">Watermark Text</label>
                    <input id="ed-wm" type="text" className="cbt-tool-input" value={wmText} onChange={(e) => setWmText(e.target.value)} />
                  </div>
                  <div className="cbt-tool-row-2">
                    <div className="cbt-tool-field">
                      <label className="cbt-tool-label" htmlFor="ed-wmpos">Position</label>
                      <select id="ed-wmpos" className="cbt-tool-select" value={wmPosition} onChange={(e) => setWmPosition(e.target.value as 'center' | 'bottom-right' | 'bottom-center' | 'top-left')}>
                        <option value="bottom-right">Bottom Right</option>
                        <option value="bottom-center">Bottom Center</option>
                        <option value="center">Center</option>
                        <option value="top-left">Top Left</option>
                      </select>
                    </div>
                    <div className="cbt-tool-field">
                      <span className="cbt-tool-label">Color</span>
                      <input type="color" className="cbt-tool-color-input" style={{ width: '100%', height: 42 }} value={wmColor} onChange={(e) => setWmColor(e.target.value)} />
                    </div>
                  </div>
                  <div className="cbt-tool-field">
                    <label className="cbt-tool-label"><span>Size</span><span className="cbt-tool-label-hint">{wmSize} px</span></label>
                    <input type="range" className="cbt-tool-range" min={14} max={140} value={wmSize} onChange={(e) => setWmSize(Number(e.target.value))} />
                  </div>
                  <div className="cbt-tool-row-2">
                    <div className="cbt-tool-field">
                      <label className="cbt-tool-label"><span>Opacity</span><span className="cbt-tool-label-hint">{Math.round(wmOpacity * 100)}%</span></label>
                      <input type="range" className="cbt-tool-range" min={0.1} max={1} step={0.05} value={wmOpacity} onChange={(e) => setWmOpacity(parseFloat(e.target.value))} />
                    </div>
                    <div className="cbt-tool-field">
                      <label className="cbt-tool-label"><span>Rotate</span><span className="cbt-tool-label-hint">{wmRotate}°</span></label>
                      <input type="range" className="cbt-tool-range" min={-45} max={45} value={wmRotate} onChange={(e) => setWmRotate(Number(e.target.value))} />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {tab === 'censor' && (
              <div className="cbt-tool-subpanel">
                <div className="cbt-tool-stack" style={{ gap: 12 }}>
                  <p style={{ fontSize: '0.82rem', color: '#475569' }}>
                    Drag on the image preview to hide sensitive details (Aadhaar, Roll No, Mobile).
                  </p>
                  <div className="cbt-tool-preset-bar" style={{ marginBottom: 0 }}>
                    <button type="button" className={`cbt-tool-chip${censorStyle === 'pixelate' ? ' is-active' : ''}`} onClick={() => setCensorStyle('pixelate')}>Pixelate</button>
                    <button type="button" className={`cbt-tool-chip${censorStyle === 'blur' ? ' is-active' : ''}`} onClick={() => setCensorStyle('blur')}>Blur</button>
                    <button type="button" className={`cbt-tool-chip${censorStyle === 'blackout' ? ' is-active' : ''}`} onClick={() => setCensorStyle('blackout')}>Blackout</button>
                  </div>
                  <div className="cbt-tool-btn-row">
                    <button type="button" className="cbt-tool-btn cbt-tool-btn--secondary cbt-tool-btn--sm" disabled={boxes.length === 0} onClick={() => setBoxes((b) => b.slice(0, -1))}>
                      <IconRotateCcw size={14} />
                      <span>Undo Box</span>
                    </button>
                    <button type="button" className="cbt-tool-btn cbt-tool-btn--danger cbt-tool-btn--sm" disabled={boxes.length === 0} onClick={() => setBoxes([])}>
                      <IconTrash size={14} />
                      <span>Clear All</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            <button type="button" className="cbt-tool-btn cbt-tool-btn--success cbt-tool-btn--lg" onClick={() => void handleDownload()}>
              <IconDownload size={18} />
              <span>Download Edited PNG</span>
            </button>
          </div>

          <div className="cbt-tool-preview-box cbt-tool-preview-box--output">
            <div className="cbt-tool-preview-head">
              <span style={{ color: '#0044cc' }}>{tab === 'censor' ? 'Drag to Blur / Hide Areas' : 'Live Preview'}</span>
              {tab !== 'censor' && outSize > 0 && <span>{formatBytes(outSize)}</span>}
            </div>
            {tab === 'censor' ? (
              <div className="cbt-tool-censor-stage">
                <canvas
                  ref={censorCanvasRef}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    const pt = getCensorPt(e);
                    drawStartRef.current = pt;
                    setTempBox({ x: pt.x, y: pt.y, w: 1, h: 1 });
                  }}
                  onPointerMove={(e) => {
                    if (!drawStartRef.current) return;
                    const pt = getCensorPt(e);
                    setTempBox({
                      x: drawStartRef.current.x,
                      y: drawStartRef.current.y,
                      w: pt.x - drawStartRef.current.x,
                      h: pt.y - drawStartRef.current.y,
                    });
                  }}
                  onPointerUp={() => {
                    if (tempBox && (Math.abs(tempBox.w) > 6 || Math.abs(tempBox.h) > 6)) {
                      setBoxes((prev) => [...prev, tempBox]);
                    }
                    drawStartRef.current = null;
                    setTempBox(null);
                  }}
                />
              </div>
            ) : (
              <div className="cbt-tool-canvas-stage" style={{ minHeight: 260 }}>
                {previewUrl && <img src={previewUrl} alt="Edited preview" />}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
