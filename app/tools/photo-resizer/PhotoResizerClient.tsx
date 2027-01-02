'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  applySignatureEnhance,
  encodeCanvasWithTargetKb,
  formatBytes,
  getExtensionForFormat,
  PHOTO_PRESETS,
  pxToUnit,
  sanitizeBaseName,
  SIGNATURE_PRESETS,
  unitToPx,
  type ExamImagePreset,
  type FitMode,
  type OutputFormat,
  type ResizerMode,
  type SizeUnit,
} from '../_lib/image-utils';
import { downloadBlob } from '../_lib/pdf-builder';
import {
  IconAlertTriangle,
  IconCheck,
  IconCheckCircle,
  IconChevronDown,
  IconDownload,
  IconFlipH,
  IconFlipV,
  IconImage,
  IconInfo,
  IconMove,
  IconPen,
  IconRotateCcw,
  IconRotateCw,
  IconSearch,
  IconShield,
  IconSliders,
  IconSparkles,
  IconSwap,
  IconTarget,
  IconTrash,
  IconUpload,
  IconX,
} from '../_components/ToolIcons';

const BG_SWATCHES = [
  { color: '#ffffff', label: 'White' },
  { color: '#eef4ff', label: 'Light Blue' },
  { color: '#dbeafe', label: 'Sky Blue' },
  { color: '#f1f5f9', label: 'Light Grey' },
];

const DPI_OPTIONS = [72, 96, 150, 200, 300];
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

interface OutputInfo {
  url: string;
  blob: Blob;
  widthPx: number;
  heightPx: number;
  sizeBytes: number;
  qualityUsed: number;
}

export default function PhotoResizerClient() {
  const [mode, setMode] = useState<ResizerMode>('photo');
  const [activePresetId, setActivePresetId] = useState<string>('ssc-photo');
  const [presetOpen, setPresetOpen] = useState<boolean>(false);
  const [presetQuery, setPresetQuery] = useState<string>('');
  const [highlightedIdx, setHighlightedIdx] = useState<number>(0);

  // Source image state
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string>('');
  const [sourceImg, setSourceImg] = useState<HTMLImageElement | null>(null);
  const [sourceMeta, setSourceMeta] = useState<{ w: number; h: number; size: number }>({ w: 0, h: 0, size: 0 });
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Dimension & output settings
  const [unit, setUnit] = useState<SizeUnit>('cm');
  const [widthInput, setWidthInput] = useState<number>(3.5);
  const [heightInput, setHeightInput] = useState<number>(4.5);
  const [dpi, setDpi] = useState<number>(200);
  const [lockAspect, setLockAspect] = useState<boolean>(false);
  const [fitMode, setFitMode] = useState<FitMode>('cover');
  const [background, setBackground] = useState<string>('#ffffff');
  const [format, setFormat] = useState<OutputFormat>('image/jpeg');

  // File size targeting
  const [autoSizeEnabled, setAutoSizeEnabled] = useState<boolean>(true);
  const [minKb, setMinKb] = useState<number>(20);
  const [maxKb, setMaxKb] = useState<number>(50);
  const [targetKb, setTargetKb] = useState<number>(40);
  const [manualQuality, setManualQuality] = useState<number>(0.88);

  // Crop / Transform / Enhancements
  const [zoom, setZoom] = useState<number>(1);
  const [panX, setPanX] = useState<number>(0); // -1 to 1
  const [panY, setPanY] = useState<number>(0); // -1 to 1
  const [rotation, setRotation] = useState<number>(0); // 0, 90, 180, 270
  const [flipH, setFlipH] = useState<boolean>(false);
  const [flipV, setFlipV] = useState<boolean>(false);
  const [grayscale, setGrayscale] = useState<boolean>(false);
  const [enhanceSign, setEnhanceSign] = useState<boolean>(false);
  const [brightness, setBrightness] = useState<number>(100);
  const [contrast, setContrast] = useState<number>(100);

  // Optional Name & Date of Photo stamp (SSC/RRB requirement)
  const [stampEnabled, setStampEnabled] = useState<boolean>(false);
  const [stampName, setStampName] = useState<string>('');
  const [stampDate, setStampDate] = useState<string>('');

  // Processed output state
  const [output, setOutput] = useState<OutputInfo | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const comboRef = useRef<HTMLDivElement | null>(null);
  const comboSearchRef = useRef<HTMLInputElement | null>(null);
  const dragStateRef = useRef<{ active: boolean; startX: number; startY: number; startPanX: number; startPanY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    startPanX: 0,
    startPanY: 0,
  });
  const renderJobRef = useRef<number>(0);
  const prevSourceUrlRef = useRef<string>('');
  const prevOutputUrlRef = useRef<string>('');

  const presets = mode === 'photo' ? PHOTO_PRESETS : SIGNATURE_PRESETS;
  const activePreset = presets.find((p) => p.id === activePresetId) || null;

  const filteredPresets = useMemo(() => {
    const q = presetQuery.trim().toLowerCase();
    if (!q) return presets;
    return presets.filter(
      (p) =>
        p.label.toLowerCase().includes(q) ||
        p.shortLabel.toLowerCase().includes(q) ||
        p.note.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q),
    );
  }, [presets, presetQuery]);

  // Close searchable exam dropdown on outside click or Escape key
  useEffect(() => {
    if (!presetOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (comboRef.current && !comboRef.current.contains(e.target as Node)) {
        setPresetOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPresetOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    window.setTimeout(() => comboSearchRef.current?.focus(), 0);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [presetOpen]);

  useEffect(() => {
    setHighlightedIdx(0);
  }, [presetQuery, mode, presetOpen]);

  const targetWidthPx = useMemo(() => Math.min(2400, unitToPx(widthInput, unit, dpi)), [widthInput, unit, dpi]);
  const targetHeightPx = useMemo(() => Math.min(2400, unitToPx(heightInput, unit, dpi)), [heightInput, unit, dpi]);

  const applyPreset = useCallback((preset: ExamImagePreset) => {
    setActivePresetId(preset.id);
    setUnit(preset.unit);
    setWidthInput(preset.width);
    setHeightInput(preset.height);
    setDpi(preset.dpi);
    setMinKb(preset.minKb);
    setMaxKb(preset.maxKb);
    setTargetKb(preset.targetKb);
    setFormat(preset.format);
    setBackground(preset.background);
    setAutoSizeEnabled(true);
    setLockAspect(false);
    setFitMode(preset.mode === 'signature' ? 'contain' : 'cover');
    setPanX(0);
    setPanY(0);
    setZoom(1);
    if (preset.mode === 'signature') {
      setStampEnabled(false);
    }
  }, []);

  const handleModeChange = (nextMode: ResizerMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setPresetOpen(false);
    setPresetQuery('');
    const defaultPreset = nextMode === 'photo' ? PHOTO_PRESETS[0] : SIGNATURE_PRESETS[0];
    applyPreset(defaultPreset);
    setEnhanceSign(nextMode === 'signature');
  };

  const handleSelectPreset = (preset: ExamImagePreset) => {
    applyPreset(preset);
    setPresetOpen(false);
    setPresetQuery('');
  };

  const handleSelectCustom = () => {
    setActivePresetId('custom');
    setPresetOpen(false);
    setPresetQuery('');
  };

  const handleComboKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const totalOptions = filteredPresets.length + 1; // +1 for Custom option
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIdx((idx) => (idx + 1) % totalOptions);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx((idx) => (idx - 1 + totalOptions) % totalOptions);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (highlightedIdx < filteredPresets.length) {
        handleSelectPreset(filteredPresets[highlightedIdx]);
      } else {
        handleSelectCustom();
      }
    }
  };

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      if (prevSourceUrlRef.current) URL.revokeObjectURL(prevSourceUrlRef.current);
      if (prevOutputUrlRef.current) URL.revokeObjectURL(prevOutputUrlRef.current);
    };
  }, []);

  const handleLoadFile = useCallback((file: File) => {
    setErrorMsg('');
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (JPG, JPEG, PNG, WEBP, or BMP).');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setErrorMsg('Image is larger than 25 MB. Please choose a smaller image.');
      return;
    }

    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      if (prevSourceUrlRef.current) URL.revokeObjectURL(prevSourceUrlRef.current);
      prevSourceUrlRef.current = url;
      setSourceFile(file);
      setSourceUrl(url);
      setSourceImg(img);
      setSourceMeta({ w: img.naturalWidth, h: img.naturalHeight, size: file.size });
      setPanX(0);
      setPanY(0);
      setZoom(1);
      setRotation(0);
      setFlipH(false);
      setFlipV(false);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setErrorMsg('Could not read this image file. Please try another JPG or PNG image.');
    };
    img.src = url;
  }, []);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleLoadFile(file);
  };

  const handleUnitChange = (nextUnit: SizeUnit) => {
    if (nextUnit === unit) return;
    const wPx = unitToPx(widthInput, unit, dpi);
    const hPx = unitToPx(heightInput, unit, dpi);
    setUnit(nextUnit);
    setWidthInput(pxToUnit(wPx, nextUnit, dpi));
    setHeightInput(pxToUnit(hPx, nextUnit, dpi));
  };

  const handleWidthChange = (raw: string) => {
    const val = parseFloat(raw);
    if (!Number.isFinite(val) || val <= 0) {
      setWidthInput(val || 0);
      return;
    }
    setActivePresetId('custom');
    if (lockAspect && widthInput > 0 && heightInput > 0) {
      const ratio = heightInput / widthInput;
      const nextH = unit === 'px' ? Math.max(16, Math.round(val * ratio)) : Number((val * ratio).toFixed(2));
      setHeightInput(nextH);
    }
    setWidthInput(val);
  };

  const handleHeightChange = (raw: string) => {
    const val = parseFloat(raw);
    if (!Number.isFinite(val) || val <= 0) {
      setHeightInput(val || 0);
      return;
    }
    setActivePresetId('custom');
    if (lockAspect && widthInput > 0 && heightInput > 0) {
      const ratio = widthInput / heightInput;
      const nextW = unit === 'px' ? Math.max(16, Math.round(val * ratio)) : Number((val * ratio).toFixed(2));
      setWidthInput(nextW);
    }
    setHeightInput(val);
  };

  const handleSwapDimensions = () => {
    setActivePresetId('custom');
    setWidthInput(heightInput);
    setHeightInput(widthInput);
  };

  // Core image processing pipeline (debounced for smooth slider dragging)
  useEffect(() => {
    if (!sourceImg) return;
    const jobId = ++renderJobRef.current;

    const timer = window.setTimeout(async () => {
      try {
        setIsProcessing(true);

        const outW = Math.max(16, targetWidthPx);
        const outH = Math.max(16, targetHeightPx);

        // Step 1: Draw rotated/flipped/filtered source onto an intermediate canvas
        const isQuarterTurn = rotation === 90 || rotation === 270;
        const rotW = isQuarterTurn ? sourceImg.naturalHeight : sourceImg.naturalWidth;
        const rotH = isQuarterTurn ? sourceImg.naturalWidth : sourceImg.naturalHeight;

        const srcCanvas = document.createElement('canvas');
        srcCanvas.width = rotW;
        srcCanvas.height = rotH;
        const sctx = srcCanvas.getContext('2d');
        if (!sctx) throw new Error('Canvas context unavailable');

        if (format === 'image/jpeg') {
          sctx.fillStyle = background;
          sctx.fillRect(0, 0, rotW, rotH);
        }

        sctx.save();
        sctx.translate(rotW / 2, rotH / 2);
        sctx.rotate((rotation * Math.PI) / 180);
        sctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
        sctx.filter = `brightness(${brightness}%) contrast(${contrast}%)${grayscale ? ' grayscale(100%)' : ''}`;
        sctx.drawImage(sourceImg, -sourceImg.naturalWidth / 2, -sourceImg.naturalHeight / 2);
        sctx.restore();

        if (enhanceSign) {
          applySignatureEnhance(sctx, rotW, rotH);
        }

        // Step 2: Compose final output canvas with fit mode, zoom, pan & optional DOP strip
        const outCanvas = document.createElement('canvas');
        outCanvas.width = outW;
        outCanvas.height = outH;
        const octx = outCanvas.getContext('2d');
        if (!octx) throw new Error('Output canvas context unavailable');

        octx.imageSmoothingEnabled = true;
        octx.imageSmoothingQuality = 'high';

        // Fill background (always solid for JPEG or Contain mode)
        if (format === 'image/jpeg' || fitMode === 'contain' || background !== 'transparent') {
          octx.fillStyle = background;
          octx.fillRect(0, 0, outW, outH);
        }

        const hasStamp = mode === 'photo' && stampEnabled && (stampName.trim() || stampDate.trim());
        const stripH = hasStamp ? Math.max(28, Math.round(outH * (stampName.trim() && stampDate.trim() ? 0.16 : 0.11))) : 0;
        const drawAreaH = Math.max(16, outH - stripH);

        if (fitMode === 'stretch') {
          octx.drawImage(srcCanvas, 0, 0, outW, drawAreaH);
        } else {
          const scaleX = outW / rotW;
          const scaleY = drawAreaH / rotH;
          const baseScale = fitMode === 'cover' ? Math.max(scaleX, scaleY) : Math.min(scaleX, scaleY);
          const finalScale = baseScale * zoom;
          const drawW = rotW * finalScale;
          const drawH = rotH * finalScale;

          const extraX = (outW - drawW) / 2;
          const extraY = (drawAreaH - drawH) / 2;
          const maxShiftX = Math.max(Math.abs(drawW - outW) / 2, outW * 0.4);
          const maxShiftY = Math.max(Math.abs(drawH - drawAreaH) / 2, drawAreaH * 0.4);

          const dx = extraX + panX * maxShiftX;
          const dy = extraY + panY * maxShiftY;

          octx.save();
          octx.beginPath();
          octx.rect(0, 0, outW, drawAreaH);
          octx.clip();
          octx.drawImage(srcCanvas, dx, dy, drawW, drawH);
          octx.restore();
        }

        // Optional Name & Date of Photo stamp bar
        if (hasStamp && stripH > 0) {
          octx.fillStyle = '#ffffff';
          octx.fillRect(0, drawAreaH, outW, stripH);
          octx.fillStyle = '#0f172a';
          octx.fillRect(0, drawAreaH, outW, Math.max(1, Math.round(outH * 0.004)));

          const lines: string[] = [];
          if (stampName.trim()) lines.push(stampName.trim().toUpperCase());
          if (stampDate.trim()) {
            const parts = stampDate.split('-');
            const formattedDate = parts.length === 3 ? `${parts[2]}-${parts[1]}-${parts[0]}` : stampDate;
            lines.push(`DOP: ${formattedDate}`);
          }

          octx.fillStyle = '#000000';
          octx.textAlign = 'center';
          octx.textBaseline = 'middle';
          const lineStep = stripH / (lines.length + 0.35);
          lines.forEach((line, idx) => {
            let fontPx = Math.max(9, Math.round(lineStep * (lines.length === 2 ? 0.62 : 0.56)));
            octx.font = `700 ${fontPx}px Arial, Helvetica, sans-serif`;
            const maxTextW = outW * 0.94;
            while (fontPx > 8 && octx.measureText(line).width > maxTextW) {
              fontPx -= 1;
              octx.font = `700 ${fontPx}px Arial, Helvetica, sans-serif`;
            }
            const y = drawAreaH + (stripH / lines.length) * (idx + 0.5);
            octx.fillText(line, outW / 2, y);
          });
        }

        // Step 3: Encode & optimize to target KB with JFIF DPI metadata
        const encoded = await encodeCanvasWithTargetKb(outCanvas, format, dpi, {
          enabled: autoSizeEnabled,
          targetKb: Math.max(4, targetKb),
          minKb: Math.max(0, minKb),
          maxKb: Math.max(4, maxKb),
          manualQuality,
        });

        if (jobId !== renderJobRef.current) return;

        const outUrl = URL.createObjectURL(encoded.blob);
        if (prevOutputUrlRef.current) URL.revokeObjectURL(prevOutputUrlRef.current);
        prevOutputUrlRef.current = outUrl;

        setOutput({
          url: outUrl,
          blob: encoded.blob,
          widthPx: outW,
          heightPx: outH,
          sizeBytes: encoded.blob.size,
          qualityUsed: encoded.quality,
        });
      } catch (err) {
        if (jobId !== renderJobRef.current) return;
        setErrorMsg(err instanceof Error ? err.message : 'Failed to process image.');
      } finally {
        if (jobId === renderJobRef.current) setIsProcessing(false);
      }
    }, 90);

    return () => window.clearTimeout(timer);
  }, [
    sourceImg,
    targetWidthPx,
    targetHeightPx,
    dpi,
    fitMode,
    background,
    format,
    autoSizeEnabled,
    targetKb,
    minKb,
    maxKb,
    manualQuality,
    zoom,
    panX,
    panY,
    rotation,
    flipH,
    flipV,
    grayscale,
    enhanceSign,
    brightness,
    contrast,
    mode,
    stampEnabled,
    stampName,
    stampDate,
  ]);

  // Pointer drag to reposition image directly inside preview stage
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sourceImg || fitMode === 'stretch') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      startPanX: panX,
      startPanY: panY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    setPanX(Math.max(-1, Math.min(1, Number((dragStateRef.current.startPanX + dx / 130).toFixed(3)))));
    setPanY(Math.max(-1, Math.min(1, Number((dragStateRef.current.startPanY + dy / 130).toFixed(3)))));
  };

  const handlePointerUp = () => {
    dragStateRef.current.active = false;
  };

  const handleDownload = () => {
    if (!output) return;
    const ext = getExtensionForFormat(format);
    const kb = Math.round(output.sizeBytes / 1024);
    const base = sanitizeBaseName(sourceFile?.name || '', mode);
    const presetTag = activePreset ? activePreset.id : `${output.widthPx}x${output.heightPx}`;
    downloadBlob(output.blob, `cbtrank-${base}-${presetTag}-${kb}kb.${ext}`);
  };

  const handleResetAll = () => {
    if (prevSourceUrlRef.current) {
      URL.revokeObjectURL(prevSourceUrlRef.current);
      prevSourceUrlRef.current = '';
    }
    if (prevOutputUrlRef.current) {
      URL.revokeObjectURL(prevOutputUrlRef.current);
      prevOutputUrlRef.current = '';
    }
    setSourceFile(null);
    setSourceUrl('');
    setSourceImg(null);
    setOutput(null);
    setErrorMsg('');
    setPanX(0);
    setPanY(0);
    setZoom(1);
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    setGrayscale(false);
    setBrightness(100);
    setContrast(100);
    setEnhanceSign(mode === 'signature');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Status evaluation against preset KB range
  const sizeKb = output ? output.sizeBytes / 1024 : 0;
  const savedPct = output && sourceMeta.size > 0
    ? Math.round(((sourceMeta.size - output.sizeBytes) / sourceMeta.size) * 100)
    : 0;

  let statusBadge: { cls: string; text: string } | null = null;
  if (output && autoSizeEnabled && format !== 'image/png') {
    if (sizeKb > maxKb + 0.5) {
      statusBadge = { cls: 'cbt-tool-badge--err', text: `Above ${maxKb} KB` };
    } else if (sizeKb < minKb - 0.5) {
      statusBadge = { cls: 'cbt-tool-badge--warn', text: `Below ${minKb} KB` };
    } else {
      statusBadge = { cls: 'cbt-tool-badge--ok', text: `Perfect (${minKb}–${maxKb} KB)` };
    }
  } else if (output) {
    statusBadge = { cls: 'cbt-tool-badge--info', text: formatBytes(output.sizeBytes) };
  }

  return (
    <>
      <section className="cbt-tool-card">
        {/* Photo / Signature Switcher */}
        <div className="cbt-tool-card-header" style={{ borderBottom: 'none', paddingBottom: 0, marginBottom: 14 }}>
          <div className="cbt-tool-tabs" style={{ marginBottom: 0 }} role="tablist" aria-label="Resizer Mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'photo'}
              className={`cbt-tool-tab${mode === 'photo' ? ' is-active' : ''}`}
              onClick={() => handleModeChange('photo')}
            >
              <IconImage size={16} />
              <span>Photo</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signature'}
              className={`cbt-tool-tab${mode === 'signature' ? ' is-active' : ''}`}
              onClick={() => handleModeChange('signature')}
            >
              <IconPen size={16} />
              <span>Signature</span>
            </button>
          </div>

          {sourceFile && (
            <div className="cbt-tool-btn-row">
              <button
                type="button"
                className="cbt-tool-btn cbt-tool-btn--secondary cbt-tool-btn--sm"
                onClick={() => fileInputRef.current?.click()}
              >
                Change Image
              </button>
              <button
                type="button"
                className="cbt-tool-btn cbt-tool-btn--danger cbt-tool-btn--sm"
                onClick={handleResetAll}
              >
                <IconTrash size={14} />
                <span>Remove</span>
              </button>
            </div>
          )}
        </div>

        {/* Searchable Exam Preset Dropdown */}
        <div className="cbt-tool-combo" ref={comboRef}>
          <div className="cbt-tool-label" style={{ marginBottom: 7 }}>
            <span>Select Exam Preset ({mode === 'photo' ? 'Photo' : 'Signature'})</span>
            <button
              type="button"
              className="cbt-tool-combo-custom-link"
              onClick={handleSelectCustom}
            >
              {activePresetId === 'custom' ? 'Using Custom' : 'Use Custom'}
            </button>
          </div>

          <button
            type="button"
            className={`cbt-tool-combo-trigger${presetOpen ? ' is-open' : ''}`}
            aria-haspopup="listbox"
            aria-expanded={presetOpen}
            onClick={() => setPresetOpen((open) => !open)}
          >
            <span className="cbt-tool-combo-trigger-text">
              <span className="cbt-tool-combo-trigger-title">
                {activePreset ? activePreset.label : 'Custom Size & KB Settings'}
              </span>
              <span className="cbt-tool-combo-trigger-meta">
                {activePreset
                  ? activePreset.note
                  : `${widthInput} × ${heightInput} ${unit}, ${dpi} DPI, ${autoSizeEnabled ? `${minKb}–${maxKb} KB` : 'Manual quality'}`}
              </span>
            </span>
            <IconChevronDown size={18} className="cbt-tool-combo-chevron" />
          </button>

          {presetOpen && (
            <div className="cbt-tool-combo-menu" role="listbox" aria-label={`Exam ${mode} presets`}>
              <div className="cbt-tool-combo-search-wrap">
                <IconSearch size={15} className="cbt-tool-combo-search-icon" />
                <input
                  ref={comboSearchRef}
                  type="text"
                  className="cbt-tool-combo-search"
                  placeholder={`Search exam name (SSC, RRB, IBPS, UPSC, NEET, PAN)...`}
                  value={presetQuery}
                  onChange={(e) => setPresetQuery(e.target.value)}
                  onKeyDown={handleComboKeyDown}
                />
                {presetQuery && (
                  <button
                    type="button"
                    className="cbt-tool-combo-clear"
                    aria-label="Clear search"
                    onClick={() => {
                      setPresetQuery('');
                      comboSearchRef.current?.focus();
                    }}
                  >
                    <IconX size={14} />
                  </button>
                )}
              </div>

              <div className="cbt-tool-combo-list">
                {filteredPresets.map((preset, idx) => {
                  const isSelected = activePresetId === preset.id;
                  const isHighlighted = highlightedIdx === idx;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      className={`cbt-tool-combo-option${isSelected ? ' is-selected' : ''}${isHighlighted ? ' is-highlighted' : ''}`}
                      onMouseEnter={() => setHighlightedIdx(idx)}
                      onClick={() => handleSelectPreset(preset)}
                    >
                      <span className="cbt-tool-combo-option-main">
                        <span className="cbt-tool-combo-option-label">{preset.label}</span>
                        <span className="cbt-tool-combo-option-note">{preset.note}</span>
                      </span>
                      {isSelected && <IconCheck size={16} className="cbt-tool-combo-check" />}
                    </button>
                  );
                })}

                {filteredPresets.length === 0 && (
                  <div className="cbt-tool-combo-empty">
                    No exam matched &ldquo;{presetQuery}&rdquo;. Select <strong>Custom</strong> below to enter your own dimensions &amp; KB limit.
                  </div>
                )}

                <button
                  type="button"
                  role="option"
                  aria-selected={activePresetId === 'custom'}
                  className={`cbt-tool-combo-option cbt-tool-combo-option--custom${activePresetId === 'custom' ? ' is-selected' : ''}${highlightedIdx === filteredPresets.length ? ' is-highlighted' : ''}`}
                  onMouseEnter={() => setHighlightedIdx(filteredPresets.length)}
                  onClick={handleSelectCustom}
                >
                  <span className="cbt-tool-combo-option-main">
                    <span className="cbt-tool-combo-option-label">Custom Size &amp; KB Settings</span>
                    <span className="cbt-tool-combo-option-note">Set any width, height, DPI, format &amp; file size manually</span>
                  </span>
                  {activePresetId === 'custom' && <IconCheck size={16} className="cbt-tool-combo-check" />}
                </button>
              </div>
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="cbt-tool-alert cbt-tool-alert--err" style={{ marginBottom: 16 }} role="alert">
            <IconAlertTriangle size={18} className="cbt-tool-alert-icon" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Hidden file input reusable for Change Image */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleLoadFile(file);
          }}
        />

        {/* Dropzone before upload */}
        {!sourceImg ? (
          <div
            className={`cbt-tool-dropzone${isDraggingFile ? ' is-dragging' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingFile(true);
            }}
            onDragLeave={() => setIsDraggingFile(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            aria-label={`Upload ${mode} image`}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
          >
            <div className="cbt-tool-dropzone-icon">
              <IconUpload size={28} />
            </div>
            <div className="cbt-tool-dropzone-title">
              Upload your {mode === 'photo' ? 'Photo' : 'Signature Image'}
            </div>
            <div className="cbt-tool-dropzone-sub">
              Drag &amp; drop here or click to browse. Processed locally in your browser with zero uploads.
            </div>
            <div className="cbt-tool-format-row">
              <span className="cbt-tool-format-pill">JPG</span>
              <span className="cbt-tool-format-pill">JPEG</span>
              <span className="cbt-tool-format-pill">PNG</span>
              <span className="cbt-tool-format-pill">WEBP</span>
              <span className="cbt-tool-format-pill">MAX 25 MB</span>
            </div>
            <span className="cbt-tool-btn cbt-tool-btn--primary" style={{ marginTop: 6 }}>
              <IconUpload size={16} />
              <span>Choose {mode === 'photo' ? 'Photo' : 'Signature'} File</span>
            </span>
          </div>
        ) : (
          <>
            {/* File Info Bar */}
            <div className="cbt-tool-file-bar">
              <div className="cbt-tool-file-bar-left">
                <span className="cbt-tool-file-icon">
                  {mode === 'photo' ? <IconImage size={18} /> : <IconPen size={18} />}
                </span>
                <div>
                  <div className="cbt-tool-file-name">{sourceFile?.name}</div>
                  <div className="cbt-tool-file-meta">
                    Original: {sourceMeta.w} × {sourceMeta.h} px • {formatBytes(sourceMeta.size)}
                  </div>
                </div>
              </div>
              {statusBadge && <span className={`cbt-tool-badge ${statusBadge.cls}`}>{statusBadge.text}</span>}
            </div>

            <div className="cbt-tool-grid-2">
              {/* LEFT: Previews + Download */}
              <div className="cbt-tool-stack cbt-tool-sticky-col">
                <div className="cbt-tool-grid-preview">
                  {/* Original */}
                  <div className="cbt-tool-preview-box">
                    <div className="cbt-tool-preview-head">
                      <span>Original</span>
                      <span>{formatBytes(sourceMeta.size)}</span>
                    </div>
                    <div className="cbt-tool-canvas-stage">
                      <img src={sourceUrl} alt="Original uploaded preview" />
                    </div>
                    <div className="cbt-tool-meta-list">
                      <span><strong>{sourceMeta.w}×{sourceMeta.h}</strong> px</span>
                    </div>
                  </div>

                  {/* Output (interactive drag to reposition) */}
                  <div className="cbt-tool-preview-box cbt-tool-preview-box--output">
                    <div className="cbt-tool-preview-head">
                      <span style={{ color: '#0044cc' }}>Resized Output</span>
                      <span>{isProcessing ? 'Updating...' : output ? formatBytes(output.sizeBytes) : '—'}</span>
                    </div>
                    <div
                      className={`cbt-tool-canvas-stage${fitMode !== 'stretch' ? ' is-draggable' : ''}`}
                      onPointerDown={handlePointerDown}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      onPointerCancel={handlePointerUp}
                      title={fitMode !== 'stretch' ? 'Drag to reposition image' : undefined}
                    >
                      {output && <img src={output.url} alt="Resized output preview" />}
                      {fitMode !== 'stretch' && (
                        <span className="cbt-tool-drag-hint">
                          <IconMove size={12} />
                          <span>Drag to adjust</span>
                        </span>
                      )}
                    </div>
                    <div className="cbt-tool-meta-list">
                      <span><strong>{targetWidthPx}×{targetHeightPx}</strong> px</span>
                      <span><strong>{pxToUnit(targetWidthPx, 'cm', dpi)}×{pxToUnit(targetHeightPx, 'cm', dpi)}</strong> cm</span>
                      <span><strong>{dpi}</strong> DPI</span>
                      {output && savedPct !== 0 && (
                        <span style={{ color: savedPct > 0 ? '#059669' : '#b45309', fontWeight: 700 }}>
                          {savedPct > 0 ? `-${savedPct}% smaller` : `+${Math.abs(savedPct)}%`}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {format === 'image/png' && autoSizeEnabled && (
                  <div className="cbt-tool-alert cbt-tool-alert--warn">
                    <IconInfo size={18} className="cbt-tool-alert-icon" />
                    <span>
                      PNG is lossless, so strict KB targets work best with <strong>JPEG</strong> or <strong>WEBP</strong>. Switch format to JPEG for SSC/RRB/IBPS portals.
                    </span>
                  </div>
                )}

                {output && autoSizeEnabled && format !== 'image/png' && sizeKb < minKb - 0.5 && (
                  <div className="cbt-tool-alert cbt-tool-alert--warn">
                    <IconInfo size={18} className="cbt-tool-alert-icon" />
                    <span>
                      Output is {sizeKb.toFixed(1)} KB (below {minKb} KB minimum) even at max quality because the dimensions are small. Try raising <strong>DPI</strong> or dimensions slightly.
                    </span>
                  </div>
                )}

                {output && autoSizeEnabled && format !== 'image/png' && sizeKb > maxKb + 0.5 && (
                  <div className="cbt-tool-alert cbt-tool-alert--err">
                    <IconAlertTriangle size={18} className="cbt-tool-alert-icon" />
                    <span>
                      Even at minimum JPEG quality, output is {sizeKb.toFixed(1)} KB (above {maxKb} KB). Reduce dimensions or DPI slightly, or enable Grayscale to shrink further.
                    </span>
                  </div>
                )}

                <div className="cbt-tool-btn-row">
                  <button
                    type="button"
                    className="cbt-tool-btn cbt-tool-btn--success cbt-tool-btn--lg"
                    style={{ flex: 1 }}
                    disabled={!output || isProcessing}
                    onClick={handleDownload}
                  >
                    <IconDownload size={18} />
                    <span className="cbt-tool-tabular">
                      Download {mode === 'photo' ? 'Photo' : 'Signature'} ({output ? formatBytes(output.sizeBytes) : '...'})
                    </span>
                  </button>
                </div>

                {/* Transform & Quick Adjust */}
                <div className="cbt-tool-subpanel">
                  <div className="cbt-tool-subpanel-title">
                    <span className="cbt-tool-subpanel-title-left">
                      <IconSliders size={14} />
                      <span>Crop, Rotate &amp; Zoom</span>
                    </span>
                    <button
                      type="button"
                      className="cbt-tool-btn cbt-tool-btn--secondary cbt-tool-btn--sm"
                      style={{ padding: '4px 10px', minHeight: 28, fontSize: '0.73rem' }}
                      onClick={() => {
                        setZoom(1);
                        setPanX(0);
                        setPanY(0);
                        setRotation(0);
                        setFlipH(false);
                        setFlipV(false);
                        setBrightness(100);
                        setContrast(100);
                        setGrayscale(false);
                      }}
                    >
                      Reset Edits
                    </button>
                  </div>

                  <div className="cbt-tool-btn-row" style={{ marginBottom: 14 }}>
                    <button type="button" className="cbt-tool-btn cbt-tool-btn--secondary cbt-tool-btn--sm" onClick={() => setRotation((r) => (r + 270) % 360)}>
                      <IconRotateCcw size={14} />
                      <span>Rotate L</span>
                    </button>
                    <button type="button" className="cbt-tool-btn cbt-tool-btn--secondary cbt-tool-btn--sm" onClick={() => setRotation((r) => (r + 90) % 360)}>
                      <IconRotateCw size={14} />
                      <span>Rotate R</span>
                    </button>
                    <button type="button" className="cbt-tool-btn cbt-tool-btn--secondary cbt-tool-btn--sm" onClick={() => setFlipH((v) => !v)}>
                      <IconFlipH size={14} />
                      <span>Flip H</span>
                    </button>
                    <button type="button" className="cbt-tool-btn cbt-tool-btn--secondary cbt-tool-btn--sm" onClick={() => setFlipV((v) => !v)}>
                      <IconFlipV size={14} />
                      <span>Flip V</span>
                    </button>
                  </div>

                  <div className="cbt-tool-stack" style={{ gap: 10 }}>
                    <div className="cbt-tool-field">
                      <label className="cbt-tool-label">
                        <span>Zoom</span>
                        <span className="cbt-tool-label-hint">{zoom.toFixed(2)}×</span>
                      </label>
                      <input type="range" className="cbt-tool-range" min={0.6} max={3} step={0.05} value={zoom} onChange={(e) => setZoom(parseFloat(e.target.value))} />
                    </div>

                    <div className="cbt-tool-row-2">
                      <div className="cbt-tool-field">
                        <label className="cbt-tool-label">
                          <span>Brightness</span>
                          <span className="cbt-tool-label-hint">{brightness}%</span>
                        </label>
                        <input type="range" className="cbt-tool-range" min={60} max={160} step={2} value={brightness} onChange={(e) => setBrightness(parseInt(e.target.value, 10))} />
                      </div>
                      <div className="cbt-tool-field">
                        <label className="cbt-tool-label">
                          <span>Contrast</span>
                          <span className="cbt-tool-label-hint">{contrast}%</span>
                        </label>
                        <input type="range" className="cbt-tool-range" min={60} max={180} step={2} value={contrast} onChange={(e) => setContrast(parseInt(e.target.value, 10))} />
                      </div>
                    </div>

                    <div className="cbt-tool-btn-row" style={{ gap: 16 }}>
                      <label className="cbt-tool-check">
                        <input type="checkbox" checked={grayscale} onChange={(e) => setGrayscale(e.target.checked)} />
                        Black &amp; White
                      </label>
                      <label className="cbt-tool-check">
                        <input type="checkbox" checked={enhanceSign} onChange={(e) => setEnhanceSign(e.target.checked)} />
                        Clean White Paper (Best for Signature)
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT: Dimension, File Size & Stamp Controls */}
              <div className="cbt-tool-stack">
                <div className="cbt-tool-subpanel">
                  <div className="cbt-tool-subpanel-title">
                    <span className="cbt-tool-subpanel-title-left">
                      <IconImage size={14} />
                      <span>Dimensions &amp; Resolution</span>
                    </span>
                    <button
                      type="button"
                      className="cbt-tool-btn cbt-tool-btn--secondary cbt-tool-btn--sm"
                      style={{ padding: '4px 10px', minHeight: 28, fontSize: '0.73rem' }}
                      onClick={handleSwapDimensions}
                    >
                      <IconSwap size={13} />
                      <span>Swap W/H</span>
                    </button>
                  </div>

                  <div className="cbt-tool-stack" style={{ gap: 12 }}>
                    <div className="cbt-tool-row-2">
                      <div className="cbt-tool-field">
                        <label className="cbt-tool-label" htmlFor="pr-unit">Unit</label>
                        <select
                          id="pr-unit"
                          className="cbt-tool-select"
                          value={unit}
                          onChange={(e) => handleUnitChange(e.target.value as SizeUnit)}
                        >
                          <option value="cm">Centimeters (cm)</option>
                          <option value="mm">Millimeters (mm)</option>
                          <option value="px">Pixels (px)</option>
                        </select>
                      </div>
                      <div className="cbt-tool-field">
                        <label className="cbt-tool-label" htmlFor="pr-dpi">DPI Metadata</label>
                        <select
                          id="pr-dpi"
                          className="cbt-tool-select"
                          value={dpi}
                          onChange={(e) => setDpi(parseInt(e.target.value, 10))}
                        >
                          {DPI_OPTIONS.map((d) => (
                            <option key={d} value={d}>{d} DPI</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="cbt-tool-row-2">
                      <div className="cbt-tool-field">
                        <label className="cbt-tool-label" htmlFor="pr-width">
                          <span>Width ({unit})</span>
                          <span className="cbt-tool-label-hint">{targetWidthPx} px</span>
                        </label>
                        <input
                          id="pr-width"
                          type="number"
                          className="cbt-tool-input"
                          step={unit === 'px' ? 1 : 0.1}
                          min={unit === 'px' ? 16 : 0.5}
                          value={widthInput}
                          onChange={(e) => handleWidthChange(e.target.value)}
                        />
                      </div>
                      <div className="cbt-tool-field">
                        <label className="cbt-tool-label" htmlFor="pr-height">
                          <span>Height ({unit})</span>
                          <span className="cbt-tool-label-hint">{targetHeightPx} px</span>
                        </label>
                        <input
                          id="pr-height"
                          type="number"
                          className="cbt-tool-input"
                          step={unit === 'px' ? 1 : 0.1}
                          min={unit === 'px' ? 16 : 0.5}
                          value={heightInput}
                          onChange={(e) => handleHeightChange(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="cbt-tool-row-2">
                      <div className="cbt-tool-field">
                        <label className="cbt-tool-label" htmlFor="pr-fit">Fit Mode</label>
                        <select
                          id="pr-fit"
                          className="cbt-tool-select"
                          value={fitMode}
                          onChange={(e) => setFitMode(e.target.value as FitMode)}
                        >
                          <option value="cover">Cover (Fill &amp; Crop)</option>
                          <option value="contain">Contain (Fit with BG)</option>
                          <option value="stretch">Stretch to Exact Box</option>
                        </select>
                      </div>
                      <div className="cbt-tool-field">
                        <label className="cbt-tool-label" htmlFor="pr-format">Format</label>
                        <select
                          id="pr-format"
                          className="cbt-tool-select"
                          value={format}
                          onChange={(e) => setFormat(e.target.value as OutputFormat)}
                        >
                          <option value="image/jpeg">JPG / JPEG (Recommended)</option>
                          <option value="image/png">PNG</option>
                          <option value="image/webp">WEBP</option>
                        </select>
                      </div>
                    </div>

                    <label className="cbt-tool-check">
                      <input type="checkbox" checked={lockAspect} onChange={(e) => setLockAspect(e.target.checked)} />
                      Lock aspect ratio while editing dimensions
                    </label>

                    <div className="cbt-tool-field">
                      <span className="cbt-tool-label">Background Color</span>
                      <div className="cbt-tool-color-row">
                        {BG_SWATCHES.map((sw) => (
                          <button
                            key={sw.color}
                            type="button"
                            className={`cbt-tool-swatch${background.toLowerCase() === sw.color ? ' is-active' : ''}`}
                            style={{ backgroundColor: sw.color }}
                            title={sw.label}
                            aria-label={`Set background color to ${sw.label}`}
                            onClick={() => setBackground(sw.color)}
                          />
                        ))}
                        <input
                          type="color"
                          className="cbt-tool-color-input"
                          value={background}
                          onChange={(e) => setBackground(e.target.value)}
                          aria-label="Custom background color"
                        />
                        <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
                          {background.toUpperCase()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Target File Size Box */}
                <div className="cbt-tool-subpanel">
                  <div className="cbt-tool-subpanel-title">
                    <span>Target File Size (KB)</span>
                    <label className="cbt-tool-check" style={{ textTransform: 'none', letterSpacing: 0 }}>
                      <input
                        type="checkbox"
                        checked={autoSizeEnabled}
                        onChange={(e) => setAutoSizeEnabled(e.target.checked)}
                      />
                      Auto Compress
                    </label>
                  </div>

                  {autoSizeEnabled ? (
                    <div className="cbt-tool-stack" style={{ gap: 10 }}>
                      <div className="cbt-tool-row-3">
                        <div className="cbt-tool-field">
                          <label className="cbt-tool-label" htmlFor="pr-minkb">Min KB</label>
                          <input
                            id="pr-minkb"
                            type="number"
                            className="cbt-tool-input"
                            min={1}
                            max={2000}
                            value={minKb}
                            onChange={(e) => {
                              const v = Math.max(1, parseInt(e.target.value || '1', 10));
                              setMinKb(v);
                              if (v > maxKb) setMaxKb(v);
                              if (targetKb < v) setTargetKb(v);
                            }}
                          />
                        </div>
                        <div className="cbt-tool-field">
                          <label className="cbt-tool-label" htmlFor="pr-targetkb">Target KB</label>
                          <input
                            id="pr-targetkb"
                            type="number"
                            className="cbt-tool-input"
                            min={2}
                            max={2000}
                            value={targetKb}
                            onChange={(e) => {
                              const v = Math.max(2, parseInt(e.target.value || '2', 10));
                              setTargetKb(v);
                              if (v > maxKb) setMaxKb(v);
                            }}
                          />
                        </div>
                        <div className="cbt-tool-field">
                          <label className="cbt-tool-label" htmlFor="pr-maxkb">Max KB</label>
                          <input
                            id="pr-maxkb"
                            type="number"
                            className="cbt-tool-input"
                            min={4}
                            max={2000}
                            value={maxKb}
                            onChange={(e) => {
                              const v = Math.max(4, parseInt(e.target.value || '4', 10));
                              setMaxKb(v);
                              if (targetKb > v) setTargetKb(v);
                            }}
                          />
                        </div>
                      </div>
                      {output && format !== 'image/png' && (
                        <div style={{ fontSize: '0.77rem', color: '#64748b' }}>
                          Auto-tuned quality: <strong>{Math.round(output.qualityUsed * 100)}%</strong> • JFIF header set to <strong>{dpi} DPI</strong>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="cbt-tool-field">
                      <label className="cbt-tool-label">
                        <span>Manual Quality</span>
                        <span className="cbt-tool-label-hint">{Math.round(manualQuality * 100)}%</span>
                      </label>
                      <input
                        type="range"
                        className="cbt-tool-range"
                        min={0.1}
                        max={1}
                        step={0.02}
                        value={manualQuality}
                        onChange={(e) => setManualQuality(parseFloat(e.target.value))}
                      />
                    </div>
                  )}
                </div>

                {/* Optional Name & Date of Photo Stamp */}
                {mode === 'photo' && (
                  <div className="cbt-tool-subpanel">
                    <div className="cbt-tool-subpanel-title">
                      <span>Name &amp; Date Stamp (DOP)</span>
                      <label className="cbt-tool-check" style={{ textTransform: 'none', letterSpacing: 0 }}>
                        <input
                          type="checkbox"
                          checked={stampEnabled}
                          onChange={(e) => setStampEnabled(e.target.checked)}
                        />
                        Add Strip
                      </label>
                    </div>
                    {stampEnabled ? (
                      <div className="cbt-tool-row-2">
                        <div className="cbt-tool-field">
                          <label className="cbt-tool-label" htmlFor="pr-stamp-name">Candidate Name</label>
                          <input
                            id="pr-stamp-name"
                            type="text"
                            className="cbt-tool-input"
                            placeholder="e.g. RAHUL KUMAR"
                            maxLength={40}
                            value={stampName}
                            onChange={(e) => setStampName(e.target.value)}
                          />
                        </div>
                        <div className="cbt-tool-field">
                          <label className="cbt-tool-label" htmlFor="pr-stamp-date">Date of Photo</label>
                          <input
                            id="pr-stamp-date"
                            type="date"
                            className="cbt-tool-input"
                            value={stampDate}
                            onChange={(e) => setStampDate(e.target.value)}
                          />
                        </div>
                      </div>
                    ) : (
                      <p style={{ fontSize: '0.8rem', color: '#64748b' }}>
                        Enable this to add a clean white bottom strip with your Name &amp; Date of Photo (required in some SSC, RRB &amp; State PSC forms).
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </section>

      {/* Common Exam Specifications Table */}
      <section className="cbt-tool-card">
        <div className="cbt-tool-card-header">
          <h2 className="cbt-tool-card-title">Common Government Exam Photo &amp; Signature Sizes</h2>
          <span className="cbt-tool-badge cbt-tool-badge--info">Quick Reference</span>
        </div>
        <div className="cbt-tool-table-wrap">
          <table className="cbt-tool-table">
            <thead>
              <tr>
                <th>Exam / Authority</th>
                <th>Photo Size</th>
                <th>Signature Size</th>
                <th>Format</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>SSC (CGL / CHSL / MTS / GD)</strong></td>
                <td>3.5 × 4.5 cm (20–50 KB)</td>
                <td>4.0 × 2.0 cm (10–20 KB)</td>
                <td>JPG / JPEG</td>
              </tr>
              <tr>
                <td><strong>RRB Railway (NTPC / Group D / ALP)</strong></td>
                <td>3.5 × 4.5 cm (30–70 KB)</td>
                <td>4.0 × 2.0 cm (30–70 KB)</td>
                <td>JPG / JPEG</td>
              </tr>
              <tr>
                <td><strong>IBPS / SBI (PO / Clerk)</strong></td>
                <td>200 × 230 px (20–50 KB)</td>
                <td>140 × 60 px (10–20 KB)</td>
                <td>JPG / JPEG</td>
              </tr>
              <tr>
                <td><strong>UPSC (CSE / NDA / CDS)</strong></td>
                <td>350–1000 px square (20–300 KB)</td>
                <td>Wide sign (20–300 KB)</td>
                <td>JPG / JPEG</td>
              </tr>
              <tr>
                <td><strong>NTA (NEET / JEE / CUET)</strong></td>
                <td>3.5 × 4.5 cm (10–200 KB)</td>
                <td>3.5 × 1.5 cm (4–30 KB)</td>
                <td>JPG / JPEG</td>
              </tr>
              <tr>
                <td><strong>PAN Card (NSDL / UTI)</strong></td>
                <td>3.5 × 2.5 cm (≤ 50 KB, 200 DPI)</td>
                <td>4.5 × 2.0 cm (≤ 50 KB, 200 DPI)</td>
                <td>JPEG</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p style={{ fontSize: '0.78rem', color: '#64748b', marginTop: 10 }}>
          * Indicative requirements only. Always verify the exact dimensions and file size limit in your latest official exam notification before uploading.
        </p>
      </section>

      {/* Feature Highlights */}
      <section className="cbt-tool-info-grid">
        <div className="cbt-tool-info-box">
          <div className="cbt-tool-info-icon"><IconShield size={18} /></div>
          <h3>100% Private &amp; Secure</h3>
          <p>Your passport photo and signature are never uploaded to any server. All resizing, cropping, and compression happen inside your own browser.</p>
        </div>
        <div className="cbt-tool-info-box">
          <div className="cbt-tool-info-icon"><IconTarget size={18} /></div>
          <h3>Exact KB + DPI Metadata</h3>
          <p>Auto binary-search compression hits strict exam KB limits cleanly, and writes exact 200 or 300 DPI metadata into JPEG headers.</p>
        </div>
        <div className="cbt-tool-info-box">
          <div className="cbt-tool-info-icon"><IconSparkles size={18} /></div>
          <h3>Clean Signature Paper Mode</h3>
          <p>Took a signature photo on your phone with grey shadows? Turn on Clean White Paper mode to instantly get a crisp white background.</p>
        </div>
      </section>

      {/* FAQs */}
      <section className="cbt-tool-card">
        <div className="cbt-tool-card-header">
          <h2 className="cbt-tool-card-title">
            <IconCheckCircle size={18} />
            <span>Frequently Asked Questions</span>
          </h2>
        </div>
        <div className="cbt-tool-faq-list">
          <details className="cbt-tool-faq-item">
            <summary>How do I resize a photo to 20–50 KB for SSC or IBPS forms?</summary>
            <div className="cbt-tool-faq-body">
              Select the SSC or IBPS preset, upload your photo, drag to center your face if needed, and click Download. Auto Compress automatically tunes JPEG quality so your file lands inside the 20–50 KB range.
            </div>
          </details>
          <details className="cbt-tool-faq-item">
            <summary>Are my photo and signature stored on CBTRank servers?</summary>
            <div className="cbt-tool-faq-body">
              No. This tool runs entirely in your browser using the HTML5 Canvas API. Nothing leaves your phone or computer.
            </div>
          </details>
          <details className="cbt-tool-faq-item">
            <summary>Can I add my Name and Date of Photo (DOP) on the image?</summary>
            <div className="cbt-tool-faq-body">
              Yes! In Photo mode, enable &ldquo;Add Strip&rdquo; under Name &amp; Date Stamp (DOP), enter your name and photo date, and a clean official-style white strip will be added at the bottom automatically.
            </div>
          </details>
          <details className="cbt-tool-faq-item">
            <summary>Does it set the DPI to 200 or 300 for portals that check DPI?</summary>
            <div className="cbt-tool-faq-body">
              Yes. When downloading in JPG/JPEG format, the tool writes the selected DPI density (e.g., 200 DPI or 300 DPI) directly into the JFIF header of your image file.
            </div>
          </details>
        </div>
      </section>
    </>
  );
}
