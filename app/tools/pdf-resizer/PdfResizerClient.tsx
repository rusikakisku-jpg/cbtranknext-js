'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { openPdfFromBytes, type PdfDocumentProxy } from '@/app/results/_lib/pdfjs-client';
import { formatBytes, sanitizeBaseName } from '../_lib/image-utils';
import {
  buildPdfFromJpegs,
  downloadBlob,
  parsePageRange,
  type PdfJpegPageInput,
} from '../_lib/pdf-builder';
import {
  IconAlertTriangle,
  IconCheckCircle,
  IconDownload,
  IconFileText,
  IconInfo,
  IconLayers,
  IconShield,
  IconSliders,
  IconTarget,
  IconTrash,
  IconUpload,
  IconZap,
} from '../_components/ToolIcons';

type CompressionPreset = 'extreme' | 'recommended' | 'high' | 'target' | 'custom';
type PageFitMode = 'original' | 'a4';
type ColorMode = 'color' | 'grayscale';

interface CompressedResult {
  blob: Blob;
  sizeBytes: number;
  pageCount: number;
  dpiUsed: number;
  qualityUsed: number;
  hitTarget: boolean | null;
  thumbnails: Array<{ pageNum: number; dataUrl: string }>;
  durationMs: number;
}

const A4_WIDTH_PT = 595.28;
const A4_HEIGHT_PT = 841.89;
const MAX_PDF_BYTES = 50 * 1024 * 1024;
const MAX_THUMBNAILS = 8;

const TARGET_PRESETS_KB = [
  { label: '100 KB', kb: 100 },
  { label: '200 KB', kb: 200 },
  { label: '300 KB', kb: 300 },
  { label: '500 KB', kb: 500 },
  { label: '1 MB', kb: 1024 },
  { label: '2 MB', kb: 2048 },
];

const PROFILE_DEFAULTS: Record<'extreme' | 'recommended' | 'high', { dpi: number; quality: number; label: string; desc: string }> = {
  extreme: { dpi: 96, quality: 0.42, label: 'Extreme', desc: 'Smallest file size (96 DPI)' },
  recommended: { dpi: 130, quality: 0.65, label: 'Balanced', desc: 'Best clarity & size (130 DPI)' },
  high: { dpi: 165, quality: 0.80, label: 'High Quality', desc: 'Sharp text for prints (165 DPI)' },
};

function canvasToJpegBytes(canvas: HTMLCanvasElement, quality: number): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          reject(new Error('Could not encode PDF page as JPEG.'));
          return;
        }
        try {
          resolve(new Uint8Array(await blob.arrayBuffer()));
        } catch (err) {
          reject(err);
        }
      },
      'image/jpeg',
      quality,
    );
  });
}

function applyGrayscaleToCanvas(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const imageData = ctx.getImageData(0, 0, width, height);
  const d = imageData.data;
  for (let i = 0; i < d.length; i += 4) {
    const lum = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
    // Gentle paper cleanup boosts readability & compressibility
    const v = lum > 240 ? 255 : lum;
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
  }
  ctx.putImageData(imageData, 0, 0);
}

export default function PdfResizerClient() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<ArrayBuffer | null>(null);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isLoadingMeta, setIsLoadingMeta] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Compression options
  const [preset, setPreset] = useState<CompressionPreset>('recommended');
  const [dpi, setDpi] = useState<number>(130);
  const [quality, setQuality] = useState<number>(0.65);
  const [targetKb, setTargetKb] = useState<number>(200);
  const [colorMode, setColorMode] = useState<ColorMode>('color');
  const [pageFit, setPageFit] = useState<PageFitMode>('original');
  const [pageRange, setPageRange] = useState<string>('');

  // Run state
  const [isCompressing, setIsCompressing] = useState<boolean>(false);
  const [progressPct, setProgressPct] = useState<number>(0);
  const [progressText, setProgressText] = useState<string>('');
  const [result, setResult] = useState<CompressedResult | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pdfDocRef = useRef<PdfDocumentProxy | null>(null);
  const cancelRef = useRef<boolean>(false);

  const destroyDoc = useCallback(async () => {
    if (pdfDocRef.current) {
      try {
        await pdfDocRef.current.destroy();
      } catch {
        // ignore cleanup error
      }
      pdfDocRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      cancelRef.current = true;
      void destroyDoc();
    };
  }, [destroyDoc]);

  const handleLoadFile = useCallback(
    async (file: File) => {
      setErrorMsg('');
      setResult(null);

      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      if (!isPdf) {
        setErrorMsg('Please select a valid PDF file (.pdf).');
        return;
      }
      if (file.size > MAX_PDF_BYTES) {
        setErrorMsg('PDF is larger than 50 MB. Please choose a smaller file for browser processing.');
        return;
      }

      try {
        setIsLoadingMeta(true);
        await destroyDoc();
        const bytes = await file.arrayBuffer();
        const doc = await openPdfFromBytes(bytes.slice(0));
        pdfDocRef.current = doc;
        setPdfFile(file);
        setPdfBytes(bytes);
        setTotalPages(doc.numPages);
        setPageRange('');
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (/password/i.test(msg)) {
          setErrorMsg('This PDF is password-protected. Please unlock it first before compressing.');
        } else {
          setErrorMsg(
            'Could not open this PDF. Please verify the file is valid and check your internet connection (pdf.js loads from CDN on first use).',
          );
        }
        setPdfFile(null);
        setPdfBytes(null);
        setTotalPages(0);
      } finally {
        setIsLoadingMeta(false);
      }
    },
    [destroyDoc],
  );

  const handlePresetChange = (next: CompressionPreset) => {
    setPreset(next);
    setResult(null);
    if (next === 'extreme' || next === 'recommended' || next === 'high') {
      setDpi(PROFILE_DEFAULTS[next].dpi);
      setQuality(PROFILE_DEFAULTS[next].quality);
    }
  };

  const renderAndBuild = useCallback(
    async (
      doc: PdfDocumentProxy,
      pageNumbers: number[],
      renderDpi: number,
      jpegQuality: number,
      opts: {
        colorMode: ColorMode;
        pageFit: PageFitMode;
        captureThumbs: boolean;
        progressBase: number;
        progressSpan: number;
        stageLabel: string;
        title: string;
      },
    ): Promise<{ bytes: Uint8Array; thumbnails: Array<{ pageNum: number; dataUrl: string }> }> => {
      const scale = Math.max(0.5, Math.min(3.5, renderDpi / 72));
      const jpegPages: PdfJpegPageInput[] = [];
      const thumbnails: Array<{ pageNum: number; dataUrl: string }> = [];

      for (let i = 0; i < pageNumbers.length; i++) {
        if (cancelRef.current) {
          throw new Error('CANCELLED');
        }
        const pageNum = pageNumbers[i];
        setProgressText(`${opts.stageLabel} — page ${i + 1} of ${pageNumbers.length}...`);
        setProgressPct(Math.round(opts.progressBase + ((i + 0.5) / pageNumbers.length) * opts.progressSpan));

        const page = await doc.getPage(pageNum);
        const baseViewport = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale });

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          throw new Error('Browser canvas context unavailable.');
        }

        // Solid white background before rendering PDF page
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const renderTask = page.render({ canvasContext: ctx, viewport });
        await renderTask.promise;

        if (opts.colorMode === 'grayscale') {
          applyGrayscaleToCanvas(ctx, canvas.width, canvas.height);
        }

        const jpegBytes = await canvasToJpegBytes(canvas, jpegQuality);

        if (opts.captureThumbs && thumbnails.length < MAX_THUMBNAILS) {
          const thumbMaxW = 240;
          const tScale = Math.min(1, thumbMaxW / canvas.width);
          const tCanvas = document.createElement('canvas');
          tCanvas.width = Math.max(1, Math.round(canvas.width * tScale));
          tCanvas.height = Math.max(1, Math.round(canvas.height * tScale));
          const tctx = tCanvas.getContext('2d');
          if (tctx) {
            tctx.drawImage(canvas, 0, 0, tCanvas.width, tCanvas.height);
            thumbnails.push({ pageNum, dataUrl: tCanvas.toDataURL('image/jpeg', 0.65) });
          }
          tCanvas.width = 0;
          tCanvas.height = 0;
        }

        // Determine PDF page geometry
        let pageWidthPt = baseViewport.width;
        let pageHeightPt = baseViewport.height;
        let drawXPt = 0;
        let drawYPt = 0;
        let drawWidthPt = pageWidthPt;
        let drawHeightPt = pageHeightPt;

        if (opts.pageFit === 'a4') {
          const landscape = baseViewport.width > baseViewport.height;
          pageWidthPt = landscape ? A4_HEIGHT_PT : A4_WIDTH_PT;
          pageHeightPt = landscape ? A4_WIDTH_PT : A4_HEIGHT_PT;
          const fitScale = Math.min(pageWidthPt / baseViewport.width, pageHeightPt / baseViewport.height);
          drawWidthPt = baseViewport.width * fitScale;
          drawHeightPt = baseViewport.height * fitScale;
          drawXPt = (pageWidthPt - drawWidthPt) / 2;
          drawYPt = (pageHeightPt - drawHeightPt) / 2;
        }

        // NOTE: HTML5 canvas JPEG blobs are always 3-channel RGB JPEGs, so ColorSpace must stay DeviceRGB
        jpegPages.push({
          jpegBytes,
          widthPx: canvas.width,
          heightPx: canvas.height,
          pageWidthPt,
          pageHeightPt,
          drawXPt,
          drawYPt,
          drawWidthPt,
          drawHeightPt,
          colorSpace: 'DeviceRGB',
        });

        // Release memory promptly for large PDFs
        canvas.width = 0;
        canvas.height = 0;
        page.cleanup?.();
      }

      const bytes = buildPdfFromJpegs(jpegPages, opts.title);
      return { bytes, thumbnails };
    },
    [],
  );

  const handleCompress = async () => {
    if (!pdfFile || !pdfBytes) return;
    setErrorMsg('');
    setResult(null);
    cancelRef.current = false;

    let selectedPages: number[];
    try {
      selectedPages = parsePageRange(pageRange, totalPages);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid page range.');
      return;
    }

    const startedAt = performance.now();
    try {
      setIsCompressing(true);
      setProgressPct(4);
      setProgressText('Preparing PDF pages...');

      let doc = pdfDocRef.current;
      if (!doc) {
        doc = await openPdfFromBytes(pdfBytes.slice(0));
        pdfDocRef.current = doc;
      }

      const cleanTitle = sanitizeBaseName(pdfFile.name, 'document');

      if (preset === 'target') {
        const targetBytes = Math.max(20, targetKb) * 1024;
        // Progressive attempts from crispest to smallest
        const attempts: Array<{ dpi: number; quality: number }> = [
          { dpi: 150, quality: 0.78 },
          { dpi: 130, quality: 0.65 },
          { dpi: 110, quality: 0.56 },
          { dpi: 96, quality: 0.48 },
          { dpi: 82, quality: 0.40 },
          { dpi: 72, quality: 0.32 },
          { dpi: 64, quality: 0.24 },
          { dpi: 56, quality: 0.18 },
        ];

        let best: { bytes: Uint8Array; dpi: number; quality: number } | null = null;
        let bestThumbs: Array<{ pageNum: number; dataUrl: string }> = [];
        let hitTarget = false;

        for (let idx = 0; idx < attempts.length; idx++) {
          const att = attempts[idx];
          const progressBase = 5 + (idx / attempts.length) * 90;
          const progressSpan = 90 / attempts.length;
          const out = await renderAndBuild(doc, selectedPages, att.dpi, att.quality, {
            colorMode,
            pageFit,
            captureThumbs: idx === 0 || best === null,
            progressBase,
            progressSpan,
            stageLabel: `Optimizing for ≤ ${targetKb} KB (pass ${idx + 1}/${attempts.length})`,
            title: cleanTitle,
          });

          if (out.thumbnails.length > 0) {
            bestThumbs = out.thumbnails;
          }

          if (!best || out.bytes.length < best.bytes.length) {
            best = { bytes: out.bytes, dpi: att.dpi, quality: att.quality };
          }

          if (out.bytes.length <= targetBytes) {
            best = { bytes: out.bytes, dpi: att.dpi, quality: att.quality };
            hitTarget = true;
            break;
          }
        }

        if (!best) throw new Error('Compression failed to generate output.');
        const blob = new Blob([best.bytes.slice()], { type: 'application/pdf' });
        setProgressPct(100);
        setProgressText('Done!');
        setResult({
          blob,
          sizeBytes: blob.size,
          pageCount: selectedPages.length,
          dpiUsed: best.dpi,
          qualityUsed: best.quality,
          hitTarget,
          thumbnails: bestThumbs,
          durationMs: Math.round(performance.now() - startedAt),
        });
      } else {
        const useDpi = preset === 'custom' ? dpi : PROFILE_DEFAULTS[preset].dpi;
        const useQuality = preset === 'custom' ? quality : PROFILE_DEFAULTS[preset].quality;
        const out = await renderAndBuild(doc, selectedPages, useDpi, useQuality, {
          colorMode,
          pageFit,
          captureThumbs: true,
          progressBase: 6,
          progressSpan: 88,
          stageLabel: 'Compressing PDF',
          title: cleanTitle,
        });

        const blob = new Blob([out.bytes.slice()], { type: 'application/pdf' });
        setProgressPct(100);
        setProgressText('Done!');
        setResult({
          blob,
          sizeBytes: blob.size,
          pageCount: selectedPages.length,
          dpiUsed: useDpi,
          qualityUsed: useQuality,
          hitTarget: null,
          thumbnails: out.thumbnails,
          durationMs: Math.round(performance.now() - startedAt),
        });
      }
    } catch (err) {
      if (err instanceof Error && err.message === 'CANCELLED') {
        setProgressText('Cancelled.');
        setProgressPct(0);
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Something went wrong while compressing the PDF.');
      }
    } finally {
      setIsCompressing(false);
    }
  };

  const handleDownload = () => {
    if (!result || !pdfFile) return;
    const base = sanitizeBaseName(pdfFile.name, 'document');
    const kb = Math.round(result.sizeBytes / 1024);
    downloadBlob(result.blob, `cbtrank-${base}-${kb}kb.pdf`);
  };

  const handleReset = async () => {
    cancelRef.current = true;
    await destroyDoc();
    setPdfFile(null);
    setPdfBytes(null);
    setTotalPages(0);
    setResult(null);
    setErrorMsg('');
    setPageRange('');
    setProgressPct(0);
    setProgressText('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const savedPct =
    result && pdfFile && pdfFile.size > 0
      ? Math.round(((pdfFile.size - result.sizeBytes) / pdfFile.size) * 100)
      : 0;

  return (
    <>
      <section className="cbt-tool-card">
        <div className="cbt-tool-alert cbt-tool-alert--info" style={{ marginBottom: 16 }}>
          <IconInfo size={18} className="cbt-tool-alert-icon" />
          <span>
            <strong>How it works:</strong> This tool renders each page securely inside your browser and rebuilds an optimized PDF. Ideal for scanned certificates, marksheets, caste/income docs &amp; application forms. Note: searchable text inside the PDF becomes image-based after compression.
          </span>
        </div>

        {errorMsg && (
          <div className="cbt-tool-alert cbt-tool-alert--err" style={{ marginBottom: 16 }} role="alert">
            <IconAlertTriangle size={18} className="cbt-tool-alert-icon" />
            <span>{errorMsg}</span>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,.pdf"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleLoadFile(file);
          }}
        />

        {!pdfFile ? (
          <div
            className={`cbt-tool-dropzone${isDragging ? ' is-dragging' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void handleLoadFile(file);
            }}
            onClick={() => !isLoadingMeta && fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            aria-label="Upload PDF file"
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && !isLoadingMeta) {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
          >
            <div className="cbt-tool-dropzone-icon">
              <IconUpload size={28} />
            </div>
            <div className="cbt-tool-dropzone-title">
              {isLoadingMeta ? 'Reading PDF metadata...' : 'Upload your PDF Document'}
            </div>
            <div className="cbt-tool-dropzone-sub">
              Drag &amp; drop a PDF here or click to browse. Your marksheets &amp; certificates stay 100% private on your device.
            </div>
            <div className="cbt-tool-format-row">
              <span className="cbt-tool-format-pill">PDF</span>
              <span className="cbt-tool-format-pill">MAX 50 MB</span>
              <span className="cbt-tool-format-pill">LOCAL ONLY</span>
            </div>
            <span className="cbt-tool-btn cbt-tool-btn--primary" style={{ marginTop: 6 }}>
              <IconUpload size={16} />
              <span>{isLoadingMeta ? 'Loading...' : 'Choose PDF File'}</span>
            </span>
          </div>
        ) : (
          <div className="cbt-tool-stack" style={{ gap: 18 }}>
            {/* File Info Bar */}
            <div className="cbt-tool-file-bar">
              <div className="cbt-tool-file-bar-left">
                <span className="cbt-tool-file-icon" style={{ color: '#059669' }}>
                  <IconFileText size={18} />
                </span>
                <div>
                  <div className="cbt-tool-file-name">{pdfFile.name}</div>
                  <div className="cbt-tool-file-meta">
                    Original Size: <strong>{formatBytes(pdfFile.size)}</strong> • Total Pages: <strong>{totalPages}</strong>
                  </div>
                </div>
              </div>
              <div className="cbt-tool-btn-row">
                <button
                  type="button"
                  className="cbt-tool-btn cbt-tool-btn--secondary cbt-tool-btn--sm"
                  disabled={isCompressing}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Change PDF
                </button>
                <button
                  type="button"
                  className="cbt-tool-btn cbt-tool-btn--danger cbt-tool-btn--sm"
                  onClick={() => void handleReset()}
                >
                  <IconTrash size={14} />
                  <span>Remove</span>
                </button>
              </div>
            </div>

            {totalPages > 40 && (
              <div className="cbt-tool-alert cbt-tool-alert--warn">
                <IconAlertTriangle size={18} className="cbt-tool-alert-icon" />
                <span>
                  This PDF has {totalPages} pages. Compressing all pages in-browser may take a little longer on mobile devices — consider using a page range (e.g., <code>1-10</code>).
                </span>
              </div>
            )}

            {/* Compression Profile Selector */}
            <div className="cbt-tool-grid-2-eq">
              <div className="cbt-tool-subpanel">
                <div className="cbt-tool-subpanel-title">
                  <span className="cbt-tool-subpanel-title-left">
                    <IconTarget size={14} />
                    <span>Compression Mode</span>
                  </span>
                </div>
                <div className="cbt-tool-preset-bar" style={{ marginBottom: 12 }}>
                  <button
                    type="button"
                    className={`cbt-tool-chip${preset === 'extreme' ? ' is-active' : ''}`}
                    onClick={() => handlePresetChange('extreme')}
                  >
                    Extreme
                  </button>
                  <button
                    type="button"
                    className={`cbt-tool-chip${preset === 'recommended' ? ' is-active' : ''}`}
                    onClick={() => handlePresetChange('recommended')}
                  >
                    Recommended
                  </button>
                  <button
                    type="button"
                    className={`cbt-tool-chip${preset === 'high' ? ' is-active' : ''}`}
                    onClick={() => handlePresetChange('high')}
                  >
                    High Quality
                  </button>
                  <button
                    type="button"
                    className={`cbt-tool-chip${preset === 'target' ? ' is-active' : ''}`}
                    onClick={() => handlePresetChange('target')}
                  >
                    Target KB/MB
                  </button>
                  <button
                    type="button"
                    className={`cbt-tool-chip${preset === 'custom' ? ' is-active' : ''}`}
                    onClick={() => handlePresetChange('custom')}
                  >
                    Custom
                  </button>
                </div>

                {(preset === 'extreme' || preset === 'recommended' || preset === 'high') && (
                  <p style={{ fontSize: '0.84rem', color: '#475569' }}>
                    <strong>{PROFILE_DEFAULTS[preset].label}:</strong> {PROFILE_DEFAULTS[preset].desc} • JPEG quality {Math.round(PROFILE_DEFAULTS[preset].quality * 100)}%.
                  </p>
                )}

                {preset === 'target' && (
                  <div className="cbt-tool-stack" style={{ gap: 10 }}>
                    <div className="cbt-tool-label">
                      <span>Quick Govt Portal Limits</span>
                      <span className="cbt-tool-label-hint">Auto-optimizes DPI &amp; quality</span>
                    </div>
                    <div className="cbt-tool-preset-bar" style={{ marginBottom: 2 }}>
                      {TARGET_PRESETS_KB.map((item) => (
                        <button
                          key={item.kb}
                          type="button"
                          className={`cbt-tool-chip${targetKb === item.kb ? ' is-active' : ''}`}
                          onClick={() => setTargetKb(item.kb)}
                        >
                          ≤ {item.label}
                        </button>
                      ))}
                    </div>
                    <div className="cbt-tool-field">
                      <label className="cbt-tool-label" htmlFor="pdf-target-kb">Custom Target Size (KB)</label>
                      <input
                        id="pdf-target-kb"
                        type="number"
                        className="cbt-tool-input"
                        min={20}
                        max={20000}
                        value={targetKb}
                        onChange={(e) => setTargetKb(Math.max(20, parseInt(e.target.value || '200', 10)))}
                      />
                    </div>
                  </div>
                )}

                {preset === 'custom' && (
                  <div className="cbt-tool-stack" style={{ gap: 12 }}>
                    <div className="cbt-tool-field">
                      <label className="cbt-tool-label">
                        <span>Resolution (DPI)</span>
                        <span className="cbt-tool-label-hint">{dpi} DPI</span>
                      </label>
                      <input
                        type="range"
                        className="cbt-tool-range"
                        min={60}
                        max={220}
                        step={5}
                        value={dpi}
                        onChange={(e) => setDpi(parseInt(e.target.value, 10))}
                      />
                    </div>
                    <div className="cbt-tool-field">
                      <label className="cbt-tool-label">
                        <span>Image Quality</span>
                        <span className="cbt-tool-label-hint">{Math.round(quality * 100)}%</span>
                      </label>
                      <input
                        type="range"
                        className="cbt-tool-range"
                        min={0.15}
                        max={0.95}
                        step={0.05}
                        value={quality}
                        onChange={(e) => setQuality(parseFloat(e.target.value))}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="cbt-tool-subpanel">
                <div className="cbt-tool-subpanel-title">
                  <span className="cbt-tool-subpanel-title-left">
                    <IconSliders size={14} />
                    <span>Page &amp; Color Settings</span>
                  </span>
                </div>
                <div className="cbt-tool-stack" style={{ gap: 12 }}>
                  <div className="cbt-tool-row-2">
                    <div className="cbt-tool-field">
                      <label className="cbt-tool-label" htmlFor="pdf-color">Color Mode</label>
                      <select
                        id="pdf-color"
                        className="cbt-tool-select"
                        value={colorMode}
                        onChange={(e) => {
                          setColorMode(e.target.value as ColorMode);
                          setResult(null);
                        }}
                      >
                        <option value="color">Color (Original)</option>
                        <option value="grayscale">Grayscale (Smaller Size)</option>
                      </select>
                    </div>

                    <div className="cbt-tool-field">
                      <label className="cbt-tool-label" htmlFor="pdf-fit">Page Size</label>
                      <select
                        id="pdf-fit"
                        className="cbt-tool-select"
                        value={pageFit}
                        onChange={(e) => {
                          setPageFit(e.target.value as PageFitMode);
                          setResult(null);
                        }}
                      >
                        <option value="original">Keep Original Size</option>
                        <option value="a4">Fit to A4 Standard</option>
                      </select>
                    </div>
                  </div>

                  <div className="cbt-tool-field">
                    <label className="cbt-tool-label" htmlFor="pdf-pages">
                      <span>Page Range (Optional)</span>
                      <span className="cbt-tool-label-hint">e.g. 1-3, 5 (All if blank)</span>
                    </label>
                    <input
                      id="pdf-pages"
                      type="text"
                      className="cbt-tool-input"
                      placeholder={`1-${totalPages}`}
                      value={pageRange}
                      onChange={(e) => setPageRange(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Action & Progress */}
            <div className="cbt-tool-btn-row">
              <button
                type="button"
                className="cbt-tool-btn cbt-tool-btn--primary cbt-tool-btn--lg"
                disabled={isCompressing}
                onClick={() => void handleCompress()}
                style={{ flex: 1 }}
              >
                <IconZap size={18} />
                <span>{isCompressing ? 'Compressing PDF...' : 'Compress & Resize PDF'}</span>
              </button>
              {isCompressing && (
                <button
                  type="button"
                  className="cbt-tool-btn cbt-tool-btn--danger cbt-tool-btn--lg"
                  onClick={() => {
                    cancelRef.current = true;
                  }}
                >
                  Cancel
                </button>
              )}
            </div>

            {(isCompressing || (progressPct > 0 && progressPct < 100)) && (
              <div className="cbt-tool-stack" style={{ gap: 6 }}>
                <div className="cbt-tool-label">
                  <span>{progressText}</span>
                  <span className="cbt-tool-tabular">{progressPct}%</span>
                </div>
                <div className="cbt-tool-progress-wrap" role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100}>
                  <div className={`cbt-tool-progress-fill${isCompressing ? ' is-animated' : ''}`} style={{ width: `${progressPct}%` }} />
                </div>
              </div>
            )}

            {/* Result Comparison */}
            {result && (
              <div className="cbt-tool-stack" style={{ gap: 16 }}>
                <div className="cbt-tool-compare-grid">
                  <div className="cbt-tool-stat-box">
                    <div className="cbt-tool-stat-value">{formatBytes(pdfFile.size)}</div>
                    <div className="cbt-tool-stat-label">Original Size</div>
                  </div>
                  <div className="cbt-tool-stat-box cbt-tool-stat-box--highlight">
                    <div className="cbt-tool-stat-value">{formatBytes(result.sizeBytes)}</div>
                    <div className="cbt-tool-stat-label">Compressed Size</div>
                  </div>
                  <div className={`cbt-tool-stat-box${savedPct > 0 ? ' cbt-tool-stat-box--success' : ''}`}>
                    <div className="cbt-tool-stat-value" style={{ color: savedPct > 0 ? '#047857' : '#b45309' }}>
                      {savedPct > 0 ? `-${savedPct}%` : `+${Math.abs(savedPct)}%`}
                    </div>
                    <div className="cbt-tool-stat-label">{savedPct > 0 ? 'Space Saved' : 'Size Change'}</div>
                  </div>
                </div>

                {savedPct > 0 && (
                  <div className="cbt-tool-size-bar">
                    <div className="cbt-tool-label">
                      <span>Compressed Footprint</span>
                      <span className="cbt-tool-label-hint">
                        {Math.max(1, 100 - savedPct)}% of original size
                      </span>
                    </div>
                    <div className="cbt-tool-size-track">
                      <div
                        className="cbt-tool-size-fill"
                        style={{ width: `${Math.max(4, Math.min(100, 100 - savedPct))}%` }}
                      />
                    </div>
                  </div>
                )}

                {savedPct <= 0 && (
                  <div className="cbt-tool-alert cbt-tool-alert--warn">
                    <IconInfo size={18} className="cbt-tool-alert-icon" />
                    <span>
                      Your original PDF is already very small/optimized ({formatBytes(pdfFile.size)}). Try <strong>Extreme</strong> mode, switch to <strong>Grayscale</strong>, or lower DPI if you need a smaller output.
                    </span>
                  </div>
                )}

                {result.hitTarget === false && (
                  <div className="cbt-tool-alert cbt-tool-alert--warn">
                    <IconInfo size={18} className="cbt-tool-alert-icon" />
                    <span>
                      Could not reach ≤ {targetKb} KB without making pages unreadable. Best achieved: <strong>{formatBytes(result.sizeBytes)}</strong>. Try switching to <strong>Grayscale</strong> or keeping fewer pages via Page Range.
                    </span>
                  </div>
                )}

                {result.hitTarget === true && (
                  <div className="cbt-tool-alert cbt-tool-alert--ok">
                    <IconCheckCircle size={18} className="cbt-tool-alert-icon" />
                    <span>
                      Target reached! Your PDF is <strong>{formatBytes(result.sizeBytes)}</strong> (under {targetKb} KB) using {result.dpiUsed} DPI &amp; {Math.round(result.qualityUsed * 100)}% quality.
                    </span>
                  </div>
                )}

                <div className="cbt-tool-meta-list" style={{ justifyContent: 'center' }}>
                  <span>Pages: <strong>{result.pageCount}</strong></span>
                  <span>Resolution: <strong>{result.dpiUsed} DPI</strong></span>
                  <span>Quality: <strong>{Math.round(result.qualityUsed * 100)}%</strong></span>
                  <span>Color: <strong>{colorMode === 'grayscale' ? 'Grayscale' : 'Color'}</strong></span>
                  <span>Time: <strong>{(result.durationMs / 1000).toFixed(1)}s</strong></span>
                </div>

                <button
                  type="button"
                  className="cbt-tool-btn cbt-tool-btn--success cbt-tool-btn--lg"
                  onClick={handleDownload}
                  style={{ width: '100%' }}
                >
                  <IconDownload size={18} />
                  <span className="cbt-tool-tabular">Download Compressed PDF ({formatBytes(result.sizeBytes)})</span>
                </button>

                {result.thumbnails.length > 0 && (
                  <div className="cbt-tool-subpanel">
                    <div className="cbt-tool-subpanel-title">
                      <span>Output Preview ({result.thumbnails.length} of {result.pageCount} pages)</span>
                    </div>
                    <div className="cbt-tool-thumb-grid">
                      {result.thumbnails.map((thumb) => (
                        <div key={thumb.pageNum} className="cbt-tool-thumb-item">
                          <img src={thumb.dataUrl} alt={`Compressed page ${thumb.pageNum} preview`} />
                          <span>Page {thumb.pageNum}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Highlights */}
      <section className="cbt-tool-info-grid">
        <div className="cbt-tool-info-box">
          <div className="cbt-tool-info-icon"><IconShield size={18} /></div>
          <h3>Zero Server Uploads</h3>
          <p>Your marksheets, Aadhaar, caste certificates, and admit cards are compressed locally in your browser — never uploaded anywhere.</p>
        </div>
        <div className="cbt-tool-info-box">
          <div className="cbt-tool-info-icon"><IconTarget size={18} /></div>
          <h3>Auto Target KB Mode</h3>
          <p>Need a certificate under 100 KB, 200 KB, or 500 KB for an exam form? Pick the limit and let the optimizer find the best DPI &amp; quality.</p>
        </div>
        <div className="cbt-tool-info-box">
          <div className="cbt-tool-info-icon"><IconLayers size={18} /></div>
          <h3>Page Range &amp; A4 Fit</h3>
          <p>Select only specific pages (like <code>1-2</code>) and standardize mixed scans onto clean A4 pages in a single click.</p>
        </div>
      </section>

      {/* FAQ */}
      <section className="cbt-tool-card">
        <div className="cbt-tool-card-header">
          <h2 className="cbt-tool-card-title">
            <IconCheckCircle size={18} />
            <span>Frequently Asked Questions</span>
          </h2>
        </div>
        <div className="cbt-tool-faq-list">
          <details className="cbt-tool-faq-item">
            <summary>How do I compress a PDF below 200 KB or 300 KB?</summary>
            <div className="cbt-tool-faq-body">
              Upload your PDF, click &ldquo;Target KB/MB&rdquo;, select &ldquo;≤ 200 KB&rdquo; or &ldquo;≤ 300 KB&rdquo;, optionally switch Color Mode to Grayscale for documents, and hit Compress.
            </div>
          </details>
          <details className="cbt-tool-faq-item">
            <summary>Why did my small text-only PDF get larger after compression?</summary>
            <div className="cbt-tool-faq-body">
              Already tiny vector/text PDFs (e.g., 40 KB) are smaller than rasterized images of the same pages. Use this tool mainly for scanned PDFs and image-heavy certificates; for tiny vector PDFs, keeping the original is best.
            </div>
          </details>
          <details className="cbt-tool-faq-item">
            <summary>Are my documents uploaded to a server?</summary>
            <div className="cbt-tool-faq-body">
              No. PDF reading uses Mozilla pdf.js in your browser and PDF rebuilding uses a local browser generator. Your files never leave your device.
            </div>
          </details>
        </div>
      </section>
    </>
  );
}
