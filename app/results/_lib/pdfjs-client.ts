/**
 * Browser-only loader for Mozilla pdf.js (served from cdnjs, same approach the admin already
 * uses for TinyMCE — no new npm dependency, nothing added to the server bundle).
 * Loaded lazily only on pages that actually render or parse a PDF.
 */
export const PDFJS_VERSION = '4.10.38';
const PDFJS_BASE = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}`;

/* Minimal structural types for the parts of pdf.js we use. */
export interface PdfTextItem {
  str: string;
  transform: number[];
  width: number;
  height: number;
}
export interface PdfViewport {
  width: number;
  height: number;
  transform: number[];
}
export interface PdfPageProxy {
  getViewport: (opts: { scale: number }) => PdfViewport;
  getTextContent: () => Promise<{ items: Array<PdfTextItem | { type: string }> }>;
  render: (opts: { canvasContext: CanvasRenderingContext2D; viewport: PdfViewport }) => { promise: Promise<void>; cancel: () => void };
  cleanup?: () => void;
}
export interface PdfDocumentProxy {
  numPages: number;
  getPage: (n: number) => Promise<PdfPageProxy>;
  destroy: () => Promise<void>;
}
interface PdfJsLib {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument: (src: Record<string, unknown>) => { promise: Promise<PdfDocumentProxy> };
}

let libPromise: Promise<PdfJsLib> | null = null;

export function loadPdfJs(): Promise<PdfJsLib> {
  if (typeof window === 'undefined') return Promise.reject(new Error('pdf.js is browser-only'));
  if (!libPromise) {
    libPromise = (import(/* webpackIgnore: true */ `${PDFJS_BASE}/pdf.min.mjs`) as Promise<PdfJsLib>)
      .then(lib => {
        lib.GlobalWorkerOptions.workerSrc = `${PDFJS_BASE}/pdf.worker.min.mjs`;
        return lib;
      })
      .catch(err => {
        libPromise = null; // allow retry after a network hiccup
        throw err;
      });
  }
  return libPromise;
}

/** Open a PDF by URL using HTTP range requests (only the needed bytes are downloaded). */
export async function openPdfByUrl(url: string): Promise<PdfDocumentProxy> {
  const lib = await loadPdfJs();
  return lib.getDocument({
    url,
    disableAutoFetch: true,
    disableStream: true,
    rangeChunkSize: 65536,
    isEvalSupported: false,
  }).promise;
}

/** Open a PDF from bytes already in memory (admin parser). */
export async function openPdfFromBytes(data: ArrayBuffer): Promise<PdfDocumentProxy> {
  const lib = await loadPdfJs();
  return lib.getDocument({ data: new Uint8Array(data), isEvalSupported: false }).promise;
}
