'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  encodeCanvasWithTargetKb,
  formatBytes,
  getExtensionForFormat,
  padJpegToMinKb,
  type OutputFormat,
} from '../_lib/image-utils';
import { downloadBlob } from '../_lib/pdf-builder';
import { IconDownload, IconPen, IconRotateCcw, IconTrash, IconType } from '../_components/ToolIcons';

type GenMode = 'draw' | 'type';

const FONT_STYLES = [
  { id: 'classic', label: 'Classic Script', css: 'italic 700 {S}px Georgia, "Times New Roman", serif' },
  { id: 'cursive', label: 'Flowing Cursive', css: 'italic 600 {S}px "Brush Script MT", "Segoe Script", cursive' },
  { id: 'formal', label: 'Formal Ink', css: 'italic 500 {S}px "Palatino Linotype", "Book Antiqua", serif' },
  { id: 'clean', label: 'Modern Hand', css: 'italic 600 {S}px "Lucida Handwriting", "Apple Chancery", cursive' },
  { id: 'bold', label: 'Bold Signature', css: 'italic 800 {S}px "Trebuchet MS", Arial, sans-serif' },
  { id: 'minimal', label: 'Clean Initial', css: '500 {S}px "Courier New", monospace' },
];

const INK_COLORS = [
  { color: '#0f172a', label: 'Black Ink' },
  { color: '#0b2f7a', label: 'Blue Ballpen' },
  { color: '#1d4ed8', label: 'Royal Blue' },
];

export default function SignatureGeneratorClient() {
  const [mode, setMode] = useState<GenMode>('draw');
  const [typedName, setTypedName] = useState('Rahul Kumar');
  const [fontId, setFontId] = useState('cursive');
  const [fontSize, setFontSize] = useState(86);
  const [inkColor, setInkColor] = useState('#0f172a');
  const [penWidth, setPenWidth] = useState(4);
  const [outW, setOutW] = useState(400);
  const [outH, setOutH] = useState(160);
  const [transparentBg, setTransparentBg] = useState(false);
  const [format, setFormat] = useState<OutputFormat>('image/jpeg');
  const [targetKb, setTargetKb] = useState(18);
  const [minKb, setMinKb] = useState(10);
  const [padMin, setPadMin] = useState(false);
  const [strokeCount, setStrokeCount] = useState(0);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const padRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const historyRef = useRef<ImageData[]>([]);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);

  const clearPad = () => {
    const c = padRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    historyRef.current = [];
    setStrokeCount(0);
    setResultBlob(null);
  };

  const undoPad = () => {
    const c = padRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx || historyRef.current.length === 0) return;
    const prev = historyRef.current.pop();
    if (prev) ctx.putImageData(prev, 0, 0);
    setStrokeCount((s) => Math.max(0, s - 1));
  };

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = padRef.current!;
    const rect = c.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * c.width,
      y: ((e.clientY - rect.top) / rect.height) * c.height,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = padRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    historyRef.current.push(ctx.getImageData(0, 0, c.width, c.height));
    if (historyRef.current.length > 20) historyRef.current.shift();
    const pt = getCanvasPoint(e);
    lastPtRef.current = pt;
    isDrawingRef.current = true;
    ctx.strokeStyle = inkColor;
    ctx.fillStyle = inkColor;
    ctx.lineWidth = penWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, penWidth / 2, 0, Math.PI * 2);
    ctx.fill();
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !padRef.current || !lastPtRef.current) return;
    const ctx = padRef.current.getContext('2d');
    if (!ctx) return;
    const pt = getCanvasPoint(e);
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = penWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    lastPtRef.current = pt;
  };

  const onPointerUp = () => {
    if (isDrawingRef.current) {
      isDrawingRef.current = false;
      lastPtRef.current = null;
      setStrokeCount((s) => s + 1);
    }
  };

  const buildOutputCanvas = (): HTMLCanvasElement => {
    const c = document.createElement('canvas');
    c.width = Math.max(80, Math.min(2000, outW));
    c.height = Math.max(40, Math.min(1000, outH));
    const ctx = c.getContext('2d')!;
    const useTransparent = transparentBg && format !== 'image/jpeg';
    if (!useTransparent) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, c.width, c.height);
    }

    if (mode === 'draw' && padRef.current) {
      const src = padRef.current;
      const scale = Math.min(c.width / src.width, c.height / src.height);
      const dw = src.width * scale;
      const dh = src.height * scale;
      ctx.drawImage(src, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh);
    } else {
      const font = FONT_STYLES.find((f) => f.id === fontId) || FONT_STYLES[0];
      let sz = fontSize;
      const text = typedName.trim() || 'Signature';
      ctx.fillStyle = inkColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = font.css.replace('{S}', String(sz));
      while (sz > 18 && ctx.measureText(text).width > c.width * 0.9) {
        sz -= 2;
        ctx.font = font.css.replace('{S}', String(sz));
      }
      ctx.fillText(text, c.width / 2, c.height / 2);
    }
    return c;
  };

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      if (mode === 'draw' && strokeCount === 0) {
        setResultBlob(null);
        return;
      }
      const c = buildOutputCanvas();
      const encoded = await encodeCanvasWithTargetKb(c, format, 200, {
        enabled: format !== 'image/png',
        minKb,
        targetKb,
        maxKb: Math.max(targetKb + 5, minKb),
        manualQuality: 0.92,
      });
      let blob = encoded.blob;
      if (format === 'image/jpeg' && padMin && blob.size < minKb * 1024) {
        blob = await padJpegToMinKb(blob, minKb);
      }
      setResultBlob(blob);
    }, 100);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, typedName, fontId, fontSize, inkColor, outW, outH, transparentBg, format, targetKb, minKb, padMin, strokeCount]);

  const handleDownload = async () => {
    const c = buildOutputCanvas();
    const encoded = await encodeCanvasWithTargetKb(c, format, 200, {
      enabled: format !== 'image/png',
      minKb,
      targetKb,
      maxKb: Math.max(targetKb + 5, minKb),
      manualQuality: 0.92,
    });
    let blob = encoded.blob;
    if (format === 'image/jpeg' && padMin && blob.size < minKb * 1024) {
      blob = await padJpegToMinKb(blob, minKb);
    }
    downloadBlob(blob, `cbtrank-signature-${Math.round(blob.size / 1024)}kb.${getExtensionForFormat(format)}`);
  };

  return (
    <section className="cbt-tool-card">
      <div className="cbt-tool-card-header">
        <div className="cbt-tool-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={mode === 'draw'} className={`cbt-tool-tab${mode === 'draw' ? ' is-active' : ''}`} onClick={() => setMode('draw')}>
            <IconPen size={16} />
            <span>Draw Signature</span>
          </button>
          <button type="button" role="tab" aria-selected={mode === 'type'} className={`cbt-tool-tab${mode === 'type' ? ' is-active' : ''}`} onClick={() => setMode('type')}>
            <IconType size={16} />
            <span>Type Signature</span>
          </button>
        </div>
        {resultBlob && <span className="cbt-tool-badge cbt-tool-badge--ok">{formatBytes(resultBlob.size)}</span>}
      </div>

      <div className="cbt-tool-grid-2">
        <div className="cbt-tool-stack">
          {mode === 'draw' ? (
            <div className="cbt-tool-subpanel">
              <div className="cbt-tool-subpanel-title">
                <span>Sign Inside the Box (Mouse / Touch)</span>
                <div className="cbt-tool-btn-row" style={{ width: 'auto' }}>
                  <button type="button" className="cbt-tool-btn cbt-tool-btn--secondary cbt-tool-btn--sm" onClick={undoPad}>
                    <IconRotateCcw size={13} />
                    <span>Undo</span>
                  </button>
                  <button type="button" className="cbt-tool-btn cbt-tool-btn--danger cbt-tool-btn--sm" onClick={clearPad}>
                    <IconTrash size={13} />
                    <span>Clear</span>
                  </button>
                </div>
              </div>
              <canvas
                ref={padRef}
                width={800}
                height={320}
                className="cbt-tool-sign-pad"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
              />
              <div className="cbt-tool-field" style={{ marginTop: 12 }}>
                <label className="cbt-tool-label">
                  <span>Pen Thickness</span>
                  <span className="cbt-tool-label-hint">{penWidth} px</span>
                </label>
                <input type="range" className="cbt-tool-range" min={2} max={12} value={penWidth} onChange={(e) => setPenWidth(Number(e.target.value))} />
              </div>
            </div>
          ) : (
            <div className="cbt-tool-subpanel">
              <div className="cbt-tool-stack" style={{ gap: 12 }}>
                <div className="cbt-tool-field">
                  <label className="cbt-tool-label" htmlFor="sg-name">Your Full Name</label>
                  <input id="sg-name" type="text" className="cbt-tool-input" value={typedName} maxLength={40} onChange={(e) => setTypedName(e.target.value)} placeholder="e.g. Rahul Kumar" />
                </div>
                <div className="cbt-tool-font-grid">
                  {FONT_STYLES.map((f) => (
                    <button key={f.id} type="button" className={`cbt-tool-font-card${fontId === f.id ? ' is-active' : ''}`} onClick={() => setFontId(f.id)}>
                      <div className="cbt-tool-font-sample" style={{ font: f.css.replace('{S}', '22'), color: inkColor }}>
                        {typedName.trim() || 'Signature'}
                      </div>
                      <div className="cbt-tool-font-name">{f.label}</div>
                    </button>
                  ))}
                </div>
                <div className="cbt-tool-field">
                  <label className="cbt-tool-label">
                    <span>Font Size</span>
                    <span className="cbt-tool-label-hint">{fontSize} px</span>
                  </label>
                  <input type="range" className="cbt-tool-range" min={36} max={140} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} />
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="cbt-tool-stack">
          <div className="cbt-tool-subpanel">
            <div className="cbt-tool-subpanel-title">Export Settings</div>
            <div className="cbt-tool-stack" style={{ gap: 12 }}>
              <div className="cbt-tool-field">
                <span className="cbt-tool-label">Ink Color</span>
                <div className="cbt-tool-color-row">
                  {INK_COLORS.map((c) => (
                    <button key={c.color} type="button" title={c.label} className={`cbt-tool-swatch${inkColor === c.color ? ' is-active' : ''}`} style={{ background: c.color }} onClick={() => setInkColor(c.color)} />
                  ))}
                  <input type="color" className="cbt-tool-color-input" value={inkColor} onChange={(e) => setInkColor(e.target.value)} aria-label="Custom ink color" />
                </div>
              </div>

              <div className="cbt-tool-row-2">
                <div className="cbt-tool-field">
                  <label className="cbt-tool-label" htmlFor="sg-w">Width (px)</label>
                  <input id="sg-w" type="number" className="cbt-tool-input" value={outW} min={80} max={2000} onChange={(e) => setOutW(Number(e.target.value) || 400)} />
                </div>
                <div className="cbt-tool-field">
                  <label className="cbt-tool-label" htmlFor="sg-h">Height (px)</label>
                  <input id="sg-h" type="number" className="cbt-tool-input" value={outH} min={40} max={1000} onChange={(e) => setOutH(Number(e.target.value) || 160)} />
                </div>
              </div>

              <div className="cbt-tool-row-3">
                <div className="cbt-tool-field">
                  <label className="cbt-tool-label" htmlFor="sg-fmt">Format</label>
                  <select id="sg-fmt" className="cbt-tool-select" value={format} onChange={(e) => setFormat(e.target.value as OutputFormat)}>
                    <option value="image/jpeg">JPG</option>
                    <option value="image/png">PNG</option>
                    <option value="image/webp">WEBP</option>
                  </select>
                </div>
                <div className="cbt-tool-field">
                  <label className="cbt-tool-label" htmlFor="sg-min">Min KB</label>
                  <input id="sg-min" type="number" className="cbt-tool-input" value={minKb} min={1} max={300} onChange={(e) => setMinKb(Number(e.target.value) || 1)} />
                </div>
                <div className="cbt-tool-field">
                  <label className="cbt-tool-label" htmlFor="sg-tgt">Target KB</label>
                  <input id="sg-tgt" type="number" className="cbt-tool-input" value={targetKb} min={4} max={500} onChange={(e) => setTargetKb(Number(e.target.value) || 18)} />
                </div>
              </div>

              <div className="cbt-tool-btn-row" style={{ gap: 14 }}>
                <label className="cbt-tool-check"><input type="checkbox" checked={transparentBg} disabled={format === 'image/jpeg'} onChange={(e) => setTransparentBg(e.target.checked)} /> Transparent (PNG/WEBP)</label>
                <label className="cbt-tool-check"><input type="checkbox" checked={padMin} disabled={format !== 'image/jpeg'} onChange={(e) => setPadMin(e.target.checked)} /> Boost to Min KB</label>
              </div>
            </div>
          </div>

          <button type="button" className="cbt-tool-btn cbt-tool-btn--success cbt-tool-btn--lg" disabled={mode === 'draw' && strokeCount === 0} onClick={() => void handleDownload()}>
            <IconDownload size={18} />
            <span>Download Signature {resultBlob ? `(${formatBytes(resultBlob.size)})` : ''}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
