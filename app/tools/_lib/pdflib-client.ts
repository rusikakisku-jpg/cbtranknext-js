/**
 * Browser-only lazy loader for pdf-lib (served from cdnjs — same pattern as
 * app/results/_lib/pdfjs-client.ts, zero new npm dependencies).
 * Used for lossless PDF editing (merge, split, rotate, organize, sign,
 * watermark, page numbers, N-Up, metadata, text-to-PDF, increase size).
 */
export const PDFLIB_VERSION = '1.17.1';
const PDFLIB_URL = `https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/${PDFLIB_VERSION}/pdf-lib.min.js`;

export interface PdfLibColor {
  type: string;
}

export interface PdfLibRotation {
  type: string;
  angle: number;
}

export interface PdfLibFont {
  widthOfTextAtSize: (text: string, size: number) => number;
  heightAtSize: (size: number) => number;
}

export interface PdfLibImage {
  width: number;
  height: number;
  scale: (factor: number) => { width: number; height: number };
}

export interface PdfLibEmbeddedPage {
  width: number;
  height: number;
}

export interface PdfLibPage {
  getSize: () => { width: number; height: number };
  getRotation: () => { angle: number };
  setRotation: (rotation: PdfLibRotation) => void;
  drawText: (
    text: string,
    opts?: {
      x?: number;
      y?: number;
      size?: number;
      font?: PdfLibFont;
      color?: PdfLibColor;
      rotate?: PdfLibRotation;
      opacity?: number;
      lineHeight?: number;
    },
  ) => void;
  drawImage: (
    image: PdfLibImage,
    opts?: {
      x?: number;
      y?: number;
      width?: number;
      height?: number;
      opacity?: number;
    },
  ) => void;
  drawPage: (
    page: PdfLibEmbeddedPage,
    opts?: {
      x?: number;
      y?: number;
      width?: number;
      height?: number;
    },
  ) => void;
  drawRectangle: (opts?: {
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    borderColor?: PdfLibColor;
    borderWidth?: number;
    color?: PdfLibColor;
    opacity?: number;
    borderOpacity?: number;
  }) => void;
}

export interface PdfLibDocument {
  getPageCount: () => number;
  getPageIndices: () => number[];
  getPages: () => PdfLibPage[];
  getPage: (index: number) => PdfLibPage;
  copyPages: (src: PdfLibDocument, indices: number[]) => Promise<PdfLibPage[]>;
  embedPdf: (src: PdfLibDocument, indices: number[]) => Promise<PdfLibEmbeddedPage[]>;
  embedFont: (font: string) => Promise<PdfLibFont>;
  embedPng: (bytes: ArrayBuffer | Uint8Array) => Promise<PdfLibImage>;
  embedJpg: (bytes: ArrayBuffer | Uint8Array) => Promise<PdfLibImage>;
  addPage: (pageOrSize?: PdfLibPage | [number, number]) => PdfLibPage;
  getTitle: () => string | undefined;
  getAuthor: () => string | undefined;
  getSubject: () => string | undefined;
  getKeywords: () => string | undefined;
  getCreator: () => string | undefined;
  getProducer: () => string | undefined;
  setTitle: (title: string) => void;
  setAuthor: (author: string) => void;
  setSubject: (subject: string) => void;
  setKeywords: (keywords: string[]) => void;
  setCreator: (creator: string) => void;
  setProducer: (producer: string) => void;
  save: () => Promise<Uint8Array>;
}

export interface PdfLibApi {
  PDFDocument: {
    create: () => Promise<PdfLibDocument>;
    load: (data: ArrayBuffer | Uint8Array, opts?: { ignoreEncryption?: boolean }) => Promise<PdfLibDocument>;
  };
  StandardFonts: {
    Helvetica: string;
    HelveticaBold: string;
    TimesRoman: string;
    TimesRomanBold: string;
    Courier: string;
  };
  rgb: (r: number, g: number, b: number) => PdfLibColor;
  degrees: (angle: number) => PdfLibRotation;
}

let loadPromise: Promise<PdfLibApi> | null = null;

export function loadPdfLib(): Promise<PdfLibApi> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('pdf-lib is browser-only'));
  }
  const win = window as unknown as { PDFLib?: PdfLibApi };
  if (win.PDFLib) {
    return Promise.resolve(win.PDFLib);
  }
  if (!loadPromise) {
    loadPromise = new Promise<PdfLibApi>((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>('script[data-cbtrank-pdflib="1"]');
      if (existing) {
        existing.addEventListener('load', () => {
          if (win.PDFLib) resolve(win.PDFLib);
          else reject(new Error('pdf-lib loaded but API missing.'));
        });
        existing.addEventListener('error', () => {
          loadPromise = null;
          reject(new Error('Could not load pdf-lib from CDN. Please check internet connection.'));
        });
        return;
      }

      const script = document.createElement('script');
      script.src = PDFLIB_URL;
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.dataset.cbtrankPdflib = '1';
      script.onload = () => {
        if (win.PDFLib) {
          resolve(win.PDFLib);
        } else {
          loadPromise = null;
          reject(new Error('pdf-lib loaded but API missing.'));
        }
      };
      script.onerror = () => {
        loadPromise = null;
        script.remove();
        reject(new Error('Could not load pdf-lib from CDN. Please check internet connection.'));
      };
      document.head.appendChild(script);
    });
  }
  return loadPromise;
}

/** Convert Uint8Array safely into a Blob under strict TS 5.9.3 */
export function uint8ToPdfBlob(bytes: Uint8Array): Blob {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy], { type: 'application/pdf' });
}

/** Convert #rrggbb hex string to [r, g, b] floats in 0..1 */
export function hexToRgbFloats(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [0.06, 0.09, 0.16];
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ];
}
