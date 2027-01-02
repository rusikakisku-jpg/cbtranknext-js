/**
 * Shared browser-side image & exam preset utilities for /tools/photo-resizer.
 * Zero external dependencies — uses native HTML5 Canvas + binary JFIF header patching.
 */

export type ResizerMode = 'photo' | 'signature';
export type SizeUnit = 'px' | 'cm' | 'mm';
export type OutputFormat = 'image/jpeg' | 'image/png' | 'image/webp';
export type FitMode = 'cover' | 'contain' | 'stretch';

export interface ExamImagePreset {
  id: string;
  label: string;
  shortLabel: string;
  mode: ResizerMode;
  unit: SizeUnit;
  width: number;
  height: number;
  dpi: number;
  minKb: number;
  maxKb: number;
  targetKb: number;
  format: OutputFormat;
  background: string;
  note: string;
}

export const PHOTO_PRESETS: ExamImagePreset[] = [
  {
    id: 'ssc-photo',
    label: 'SSC (CGL / CHSL / MTS / GD)',
    shortLabel: 'SSC',
    mode: 'photo',
    unit: 'cm',
    width: 3.5,
    height: 4.5,
    dpi: 200,
    minKb: 20,
    maxKb: 50,
    targetKb: 40,
    format: 'image/jpeg',
    background: '#ffffff',
    note: '3.5 × 4.5 cm, 20–50 KB, JPEG',
  },
  {
    id: 'rrb-photo',
    label: 'RRB Railway (NTPC / Group D / ALP)',
    shortLabel: 'RRB Railway',
    mode: 'photo',
    unit: 'cm',
    width: 3.5,
    height: 4.5,
    dpi: 200,
    minKb: 30,
    maxKb: 70,
    targetKb: 50,
    format: 'image/jpeg',
    background: '#ffffff',
    note: '3.5 × 4.5 cm, 30–70 KB, JPEG',
  },
  {
    id: 'ibps-photo',
    label: 'IBPS / SBI (PO / Clerk)',
    shortLabel: 'IBPS / SBI',
    mode: 'photo',
    unit: 'px',
    width: 200,
    height: 230,
    dpi: 200,
    minKb: 20,
    maxKb: 50,
    targetKb: 38,
    format: 'image/jpeg',
    background: '#ffffff',
    note: '200 × 230 px, 20–50 KB, JPEG',
  },
  {
    id: 'upsc-photo',
    label: 'UPSC (CSE / NDA / CDS)',
    shortLabel: 'UPSC',
    mode: 'photo',
    unit: 'px',
    width: 550,
    height: 550,
    dpi: 200,
    minKb: 20,
    maxKb: 300,
    targetKb: 120,
    format: 'image/jpeg',
    background: '#ffffff',
    note: 'Square 550 × 550 px (350–1000 px), 20–300 KB',
  },
  {
    id: 'nta-photo',
    label: 'NTA (NEET / JEE / CUET)',
    shortLabel: 'NTA / NEET',
    mode: 'photo',
    unit: 'cm',
    width: 3.5,
    height: 4.5,
    dpi: 200,
    minKb: 10,
    maxKb: 200,
    targetKb: 80,
    format: 'image/jpeg',
    background: '#ffffff',
    note: '3.5 × 4.5 cm, 10–200 KB, JPG/JPEG',
  },
  {
    id: 'pan-photo',
    label: 'PAN Card (NSDL / UTI)',
    shortLabel: 'PAN Card',
    mode: 'photo',
    unit: 'cm',
    width: 3.5,
    height: 2.5,
    dpi: 200,
    minKb: 10,
    maxKb: 50,
    targetKb: 35,
    format: 'image/jpeg',
    background: '#ffffff',
    note: '3.5 × 2.5 cm, 200 DPI, up to 50 KB',
  },
  {
    id: 'passport-photo',
    label: 'Passport Size Standard',
    shortLabel: 'Passport',
    mode: 'photo',
    unit: 'cm',
    width: 3.5,
    height: 4.5,
    dpi: 300,
    minKb: 20,
    maxKb: 200,
    targetKb: 90,
    format: 'image/jpeg',
    background: '#ffffff',
    note: '3.5 × 4.5 cm at 300 DPI, 20–200 KB',
  },
];

export const SIGNATURE_PRESETS: ExamImagePreset[] = [
  {
    id: 'ssc-sign',
    label: 'SSC Signature',
    shortLabel: 'SSC',
    mode: 'signature',
    unit: 'cm',
    width: 4.0,
    height: 2.0,
    dpi: 200,
    minKb: 10,
    maxKb: 20,
    targetKb: 16,
    format: 'image/jpeg',
    background: '#ffffff',
    note: '4.0 × 2.0 cm, 10–20 KB, JPEG',
  },
  {
    id: 'rrb-sign',
    label: 'RRB Railway Signature',
    shortLabel: 'RRB Railway',
    mode: 'signature',
    unit: 'cm',
    width: 4.0,
    height: 2.0,
    dpi: 200,
    minKb: 30,
    maxKb: 70,
    targetKb: 45,
    format: 'image/jpeg',
    background: '#ffffff',
    note: '4.0 × 2.0 cm, 30–70 KB, JPEG',
  },
  {
    id: 'ibps-sign',
    label: 'IBPS / SBI Signature',
    shortLabel: 'IBPS / SBI',
    mode: 'signature',
    unit: 'px',
    width: 140,
    height: 60,
    dpi: 200,
    minKb: 10,
    maxKb: 20,
    targetKb: 15,
    format: 'image/jpeg',
    background: '#ffffff',
    note: '140 × 60 px, 10–20 KB, JPEG',
  },
  {
    id: 'upsc-sign',
    label: 'UPSC Signature',
    shortLabel: 'UPSC',
    mode: 'signature',
    unit: 'px',
    width: 550,
    height: 300,
    dpi: 200,
    minKb: 20,
    maxKb: 300,
    targetKb: 60,
    format: 'image/jpeg',
    background: '#ffffff',
    note: 'Wide signature, 20–300 KB, JPEG',
  },
  {
    id: 'nta-sign',
    label: 'NTA (NEET / JEE / CUET) Sign',
    shortLabel: 'NTA / NEET',
    mode: 'signature',
    unit: 'cm',
    width: 3.5,
    height: 1.5,
    dpi: 200,
    minKb: 4,
    maxKb: 30,
    targetKb: 18,
    format: 'image/jpeg',
    background: '#ffffff',
    note: '3.5 × 1.5 cm, 4–30 KB, JPG/JPEG',
  },
  {
    id: 'pan-sign',
    label: 'PAN Card Signature',
    shortLabel: 'PAN Card',
    mode: 'signature',
    unit: 'cm',
    width: 4.5,
    height: 2.0,
    dpi: 200,
    minKb: 10,
    maxKb: 50,
    targetKb: 25,
    format: 'image/jpeg',
    background: '#ffffff',
    note: '4.5 × 2.0 cm, 200 DPI, up to 50 KB',
  },
];

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function unitToPx(value: number, unit: SizeUnit, dpi: number): number {
  const safeDpi = Math.max(36, Math.min(600, dpi || 200));
  const safeVal = Math.max(0.1, value || 1);
  if (unit === 'px') return Math.max(16, Math.round(safeVal));
  if (unit === 'cm') return Math.max(16, Math.round((safeVal / 2.54) * safeDpi));
  return Math.max(16, Math.round((safeVal / 25.4) * safeDpi));
}

export function pxToUnit(px: number, unit: SizeUnit, dpi: number): number {
  const safeDpi = Math.max(36, Math.min(600, dpi || 200));
  if (unit === 'px') return Math.round(px);
  if (unit === 'cm') return Number(((px / safeDpi) * 2.54).toFixed(2));
  return Number(((px / safeDpi) * 25.4).toFixed(1));
}

export function getExtensionForFormat(format: OutputFormat): string {
  if (format === 'image/png') return 'png';
  if (format === 'image/webp') return 'webp';
  return 'jpg';
}

export function sanitizeBaseName(name: string, fallback: string): string {
  const stripped = name.replace(/\.[^/.]+$/, '').trim();
  const clean = stripped
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return clean || fallback;
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  format: OutputFormat,
  quality?: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not encode image in this format.'));
      },
      format,
      format === 'image/png' ? undefined : quality,
    );
  });
}

/**
 * Patches or inserts a JFIF APP0 DPI density header inside a JPEG Blob
 * so portals inspecting DPI metadata see the exact target DPI (e.g. 200 / 300).
 */
export async function injectJpegDpi(blob: Blob, dpi: number): Promise<Blob> {
  const safeDpi = Math.max(36, Math.min(1200, Math.round(dpi || 200)));
  const buf = new Uint8Array(await blob.arrayBuffer());
  // Must start with JPEG SOI (0xFF 0xD8)
  if (buf.length < 20 || buf[0] !== 0xff || buf[1] !== 0xd8) {
    return blob;
  }

  // Case 1: Standard JFIF APP0 marker already present at offset 2
  if (
    buf[2] === 0xff &&
    buf[3] === 0xe0 &&
    buf[6] === 0x4a && // 'J'
    buf[7] === 0x46 && // 'F'
    buf[8] === 0x49 && // 'I'
    buf[9] === 0x46 && // 'F'
    buf[10] === 0x00
  ) {
    const out = buf.slice();
    out[13] = 1; // units = pixels per inch
    out[14] = (safeDpi >> 8) & 0xff;
    out[15] = safeDpi & 0xff;
    out[16] = (safeDpi >> 8) & 0xff;
    out[17] = safeDpi & 0xff;
    return new Blob([out], { type: 'image/jpeg' });
  }

  // Case 2: Insert a clean 18-byte JFIF APP0 segment right after SOI
  const jfif = new Uint8Array([
    0xff, 0xe0, // APP0
    0x00, 0x10, // length 16
    0x4a, 0x46, 0x49, 0x46, 0x00, // "JFIF\0"
    0x01, 0x01, // version 1.1
    0x01, // units: DPI
    (safeDpi >> 8) & 0xff,
    safeDpi & 0xff,
    (safeDpi >> 8) & 0xff,
    safeDpi & 0xff,
    0x00, 0x00, // no thumbnail
  ]);

  const out = new Uint8Array(buf.length + jfif.length);
  out.set(buf.slice(0, 2), 0);
  out.set(jfif, 2);
  out.set(buf.slice(2), 2 + jfif.length);
  return new Blob([out], { type: 'image/jpeg' });
}

export interface CompressResult {
  blob: Blob;
  quality: number;
  usedFallbackPadding: boolean;
}

/**
 * Compresses a canvas to fit inside [minKb, maxKb] (targeting <= targetKb)
 * using binary search on JPEG/WEBP quality. If an exam requires a minimum KB
 * and a JPEG is smaller than minKb, we try maximum quality first and report cleanly.
 */
export async function encodeCanvasWithTargetKb(
  canvas: HTMLCanvasElement,
  format: OutputFormat,
  dpi: number,
  options: {
    enabled: boolean;
    targetKb: number;
    minKb: number;
    maxKb: number;
    manualQuality: number;
  },
): Promise<CompressResult> {
  if (format === 'image/png') {
    const blob = await canvasToBlob(canvas, format);
    return { blob, quality: 1, usedFallbackPadding: false };
  }

  const finalize = async (raw: Blob): Promise<Blob> =>
    format === 'image/jpeg' ? injectJpegDpi(raw, dpi) : raw;

  if (!options.enabled) {
    const raw = await canvasToBlob(canvas, format, options.manualQuality);
    return { blob: await finalize(raw), quality: options.manualQuality, usedFallbackPadding: false };
  }

  const desiredMaxBytes = Math.max(2048, options.maxKb * 1024);
  const desiredTargetBytes = Math.min(desiredMaxBytes, Math.max(2048, options.targetKb * 1024));
  const desiredMinBytes = Math.max(0, options.minKb * 1024);

  // Start with quick max-quality check: if already <= target, return highest crisp quality
  let highBlob = await finalize(await canvasToBlob(canvas, format, 0.98));
  if (highBlob.size <= desiredMaxBytes && (highBlob.size >= desiredMinBytes || highBlob.size <= desiredTargetBytes)) {
    return { blob: highBlob, quality: 0.98, usedFallbackPadding: false };
  }

  // Binary search quality between 0.08 and 0.98
  let low = 0.08;
  let high = 0.98;
  let bestBlob = highBlob;
  let bestQuality = 0.98;
  let bestUnderMax: { blob: Blob; quality: number } | null = null;

  for (let i = 0; i < 9; i++) {
    const mid = (low + high) / 2;
    const candidate = await finalize(await canvasToBlob(canvas, format, mid));

    if (candidate.size <= desiredMaxBytes) {
      if (!bestUnderMax || Math.abs(candidate.size - desiredTargetBytes) < Math.abs(bestUnderMax.blob.size - desiredTargetBytes)) {
        bestUnderMax = { blob: candidate, quality: mid };
      }
      // Also prefer staying above minKb while close to targetKb
      if (candidate.size < desiredTargetBytes) {
        low = mid;
      } else {
        high = mid;
      }
    } else {
      high = mid;
    }

    if (Math.abs(candidate.size - desiredTargetBytes) < Math.abs(bestBlob.size - desiredTargetBytes)) {
      bestBlob = candidate;
      bestQuality = mid;
    }
  }

  if (bestUnderMax) {
    return { blob: bestUnderMax.blob, quality: Number(bestUnderMax.quality.toFixed(2)), usedFallbackPadding: false };
  }

  // Last resort: lowest quality
  const minRaw = await finalize(await canvasToBlob(canvas, format, 0.06));
  if (minRaw.size < bestBlob.size) {
    return { blob: minRaw, quality: 0.06, usedFallbackPadding: false };
  }

  return { blob: bestBlob, quality: Number(bestQuality.toFixed(2)), usedFallbackPadding: false };
}

/**
 * Adds clean white-paper background enhancement for phone-clicked signatures
 * so dark shadows turn crisp white while ink strokes stay bold and legible.
 */
export function applySignatureEnhance(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const imageData = ctx.getImageData(0, 0, width, height);
  const d = imageData.data;
  for (let i = 0; i < d.length; i += 4) {
    const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    if (lum > 185) {
      // Push light paper & shadows to pure white
      d[i] = 255;
      d[i + 1] = 255;
      d[i + 2] = 255;
    } else {
      // Darken ink smoothly for crisp readability
      const factor = Math.max(0.25, lum / 185) * 0.72;
      d[i] = Math.round(d[i] * factor);
      d[i + 1] = Math.round(d[i + 1] * factor);
      d[i + 2] = Math.round(d[i + 2] * factor);
    }
  }
  ctx.putImageData(imageData, 0, 0);
}

/**
 * Loads an image File into an HTMLImageElement and returns both image + objectURL.
 * Caller is responsible for revoking objectURL when done.
 */
export function loadImageFile(file: File): Promise<{ img: HTMLImageElement; url: string }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Could not read image "${file.name}".`));
    };
    img.src = url;
  });
}

/**
 * Safely pads a JPEG Blob up to at least `minKb` using valid JPEG COM (0xFF 0xFE)
 * comment segments inserted right before SOS (0xFF 0xDA).
 * Preserves 100% pixel quality & compatibility — powers "Increase Image Size in KB".
 */
export async function padJpegToMinKb(blob: Blob, minKb: number): Promise<Blob> {
  const targetBytes = Math.max(0, Math.round(minKb * 1024));
  if (blob.size >= targetBytes) return blob;

  const buf = new Uint8Array(await blob.arrayBuffer());
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) {
    return blob;
  }

  // Find SOS marker (0xFF 0xDA) or insert right after SOI if not found
  let insertAt = 2;
  let i = 2;
  while (i + 3 < buf.length) {
    if (buf[i] !== 0xff) break;
    const marker = buf[i + 1];
    if (marker === 0xda || marker === 0xd9) {
      insertAt = i;
      break;
    }
    if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd8)) {
      i += 2;
      continue;
    }
    const segLen = (buf[i + 2] << 8) | buf[i + 3];
    if (segLen < 2) break;
    i += 2 + segLen;
    insertAt = i;
  }

  const needed = targetBytes - buf.length;
  const segments: Uint8Array[] = [];
  let remaining = needed;

  while (remaining > 0) {
    // Each COM segment has 4 bytes overhead: FF FE len_hi len_lo
    if (remaining <= 4) break;
    const payloadLen = Math.min(65531, remaining - 4);
    const segLen = payloadLen + 2;
    const seg = new Uint8Array(4 + payloadLen);
    seg[0] = 0xff;
    seg[1] = 0xfe;
    seg[2] = (segLen >> 8) & 0xff;
    seg[3] = segLen & 0xff;
    // Fill with ASCII spaces (0x20) — harmless comment text
    seg.fill(0x20, 4);
    segments.push(seg);
    remaining -= seg.length;
  }

  if (segments.length === 0) return blob;

  const totalExtra = segments.reduce((sum, s) => sum + s.length, 0);
  const out = new Uint8Array(buf.length + totalExtra);
  out.set(buf.slice(0, insertAt), 0);
  let pos = insertAt;
  for (const seg of segments) {
    out.set(seg, pos);
    pos += seg.length;
  }
  out.set(buf.slice(insertAt), pos);
  return new Blob([out], { type: 'image/jpeg' });
}

export interface JpegMetadataInfo {
  isJpeg: boolean;
  hasJfif: boolean;
  dpiX: number | null;
  dpiY: number | null;
  densityUnit: 'dpi' | 'dpcm' | 'ratio' | 'none';
  hasExif: boolean;
  hasXmp: boolean;
  hasIcc: boolean;
  hasIptc: boolean;
  hasComments: boolean;
  metadataBytes: number;
  segments: string[];
}

/**
 * Inspects binary JPEG APP/COM segments directly in the browser without dependencies.
 */
export function inspectJpegMetadata(bytes: Uint8Array): JpegMetadataInfo {
  const info: JpegMetadataInfo = {
    isJpeg: bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8,
    hasJfif: false,
    dpiX: null,
    dpiY: null,
    densityUnit: 'none',
    hasExif: false,
    hasXmp: false,
    hasIcc: false,
    hasIptc: false,
    hasComments: false,
    metadataBytes: 0,
    segments: [],
  };

  if (!info.isJpeg) return info;

  let i = 2;
  while (i + 3 < bytes.length) {
    if (bytes[i] !== 0xff) break;
    const marker = bytes[i + 1];
    if (marker === 0xda || marker === 0xd9) break;
    if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd8)) {
      i += 2;
      continue;
    }
    const segLen = (bytes[i + 2] << 8) | bytes[i + 3];
    if (segLen < 2 || i + 2 + segLen > bytes.length) break;

    const segStart = i;
    const payload = bytes.slice(i + 4, i + 2 + segLen);

    if (marker === 0xe0 && payload.length >= 12) {
      const sig = String.fromCharCode(payload[0], payload[1], payload[2], payload[3], payload[4]);
      if (sig === 'JFIF\0') {
        info.hasJfif = true;
        const unit = payload[7];
        const x = (payload[8] << 8) | payload[9];
        const y = (payload[10] << 8) | payload[11];
        if (unit === 1) {
          info.densityUnit = 'dpi';
          info.dpiX = x;
          info.dpiY = y;
        } else if (unit === 2) {
          info.densityUnit = 'dpcm';
          info.dpiX = Math.round(x * 2.54);
          info.dpiY = Math.round(y * 2.54);
        } else {
          info.densityUnit = 'ratio';
          info.dpiX = x;
          info.dpiY = y;
        }
        info.segments.push('APP0 (JFIF Density)');
      }
    } else if (marker === 0xe1) {
      const header = String.fromCharCode(...payload.slice(0, Math.min(28, payload.length)));
      if (header.startsWith('Exif\0')) {
        info.hasExif = true;
        info.segments.push('APP1 (EXIF / Camera & GPS)');
      } else if (header.includes('http://ns.adobe.com/xap')) {
        info.hasXmp = true;
        info.segments.push('APP1 (XMP Metadata)');
      } else {
        info.segments.push('APP1 (Extended Metadata)');
      }
      info.metadataBytes += 2 + segLen;
    } else if (marker === 0xe2) {
      const header = String.fromCharCode(...payload.slice(0, Math.min(12, payload.length)));
      if (header.startsWith('ICC_PROFILE')) {
        info.hasIcc = true;
        info.segments.push('APP2 (ICC Color Profile)');
      } else {
        info.segments.push('APP2 (Extension)');
      }
      info.metadataBytes += 2 + segLen;
    } else if (marker === 0xed) {
      info.hasIptc = true;
      info.segments.push('APP13 (IPTC / Photoshop)');
      info.metadataBytes += 2 + segLen;
    } else if (marker >= 0xe3 && marker <= 0xef) {
      info.segments.push(`APP${marker - 0xe0} (Metadata)`);
      info.metadataBytes += 2 + segLen;
    } else if (marker === 0xfe) {
      info.hasComments = true;
      info.segments.push('COM (Comment Segment)');
      info.metadataBytes += 2 + segLen;
    }

    i = segStart + 2 + segLen;
  }

  return info;
}

/**
 * Losslessly removes EXIF/GPS/XMP/ICC/IPTC/COM metadata from a JPEG while
 * preserving pixels and JFIF DPI density untouched.
 */
export function stripJpegMetadataLossless(bytes: Uint8Array): Uint8Array {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return bytes;
  }

  const kept: Uint8Array[] = [bytes.slice(0, 2)];
  let i = 2;
  while (i + 3 < bytes.length) {
    if (bytes[i] !== 0xff) {
      kept.push(bytes.slice(i));
      break;
    }
    const marker = bytes[i + 1];
    if (marker === 0xda || marker === 0xd9) {
      kept.push(bytes.slice(i));
      break;
    }
    if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd8)) {
      kept.push(bytes.slice(i, i + 2));
      i += 2;
      continue;
    }
    const segLen = (bytes[i + 2] << 8) | bytes[i + 3];
    if (segLen < 2 || i + 2 + segLen > bytes.length) {
      kept.push(bytes.slice(i));
      break;
    }
    // Strip APP1–APP15 (0xE1–0xEF) and COM (0xFE); keep APP0 (JFIF) and image data
    const shouldStrip = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;
    if (!shouldStrip) {
      kept.push(bytes.slice(i, i + 2 + segLen));
    }
    i += 2 + segLen;
  }

  const total = kept.reduce((s, c) => s + c.length, 0);
  const out = new Uint8Array(total);
  let pos = 0;
  for (const chunk of kept) {
    out.set(chunk, pos);
    pos += chunk.length;
  }
  return out;
}

/**
 * Generates a real multi-resolution Windows .ico file containing embedded PNG frames.
 */
export async function imageToIcoBlob(
  sourceCanvas: HTMLCanvasElement,
  sizes: number[] = [16, 32, 48],
): Promise<Blob> {
  const frames: Array<{ size: number; data: Uint8Array }> = [];

  for (const size of sizes) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    if (!ctx) continue;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const scale = Math.min(size / sourceCanvas.width, size / sourceCanvas.height);
    const dw = sourceCanvas.width * scale;
    const dh = sourceCanvas.height * scale;
    ctx.drawImage(sourceCanvas, (size - dw) / 2, (size - dh) / 2, dw, dh);
    const pngBlob = await canvasToBlob(c, 'image/png');
    frames.push({ size, data: new Uint8Array(await pngBlob.arrayBuffer()) });
  }

  if (frames.length === 0) {
    throw new Error('Could not generate ICO frames.');
  }

  const headerSize = 6 + frames.length * 16;
  const totalBytes = headerSize + frames.reduce((s, f) => s + f.data.length, 0);
  const out = new Uint8Array(totalBytes);
  const view = new DataView(out.buffer);

  // ICONDIR header
  view.setUint16(0, 0, true); // reserved
  view.setUint16(2, 1, true); // type: 1 = ICO
  view.setUint16(4, frames.length, true); // image count

  let offset = headerSize;
  frames.forEach((frame, idx) => {
    const entryOff = 6 + idx * 16;
    view.setUint8(entryOff + 0, frame.size >= 256 ? 0 : frame.size);
    view.setUint8(entryOff + 1, frame.size >= 256 ? 0 : frame.size);
    view.setUint8(entryOff + 2, 0); // palette colors
    view.setUint8(entryOff + 3, 0); // reserved
    view.setUint16(entryOff + 4, 1, true); // planes
    view.setUint16(entryOff + 6, 32, true); // bits per pixel
    view.setUint32(entryOff + 8, frame.data.length, true); // data size
    view.setUint32(entryOff + 12, offset, true); // data offset
    out.set(frame.data, offset);
    offset += frame.data.length;
  });

  return new Blob([out], { type: 'image/x-icon' });
}
