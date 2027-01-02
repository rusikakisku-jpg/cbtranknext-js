/**
 * Browser-only lazy loader for pdf-lib (served from cdnjs — same pattern as
 * app/results/_lib/pdfjs-client.ts, zero new npm dependencies).
 * Used for lossless Merge PDF & Split PDF so text remains selectable and crisp.
 */
export const PDFLIB_VERSION = '1.17.1';
const PDFLIB_URL = `https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/${PDFLIB_VERSION}/pdf-lib.min.js`;

export interface PdfLibPage {
  getSize: () => { width: number; height: number };
}

export interface PdfLibDocument {
  getPageCount: () => number;
  getPageIndices: () => number[];
  getPages: () => PdfLibPage[];
  copyPages: (src: PdfLibDocument, indices: number[]) => Promise<PdfLibPage[]>;
  addPage: (page: PdfLibPage) => PdfLibPage;
  setTitle: (title: string) => void;
  setProducer: (producer: string) => void;
  save: () => Promise<Uint8Array>;
}

export interface PdfLibApi {
  PDFDocument: {
    create: () => Promise<PdfLibDocument>;
    load: (data: ArrayBuffer | Uint8Array, opts?: { ignoreEncryption?: boolean }) => Promise<PdfLibDocument>;
  };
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
