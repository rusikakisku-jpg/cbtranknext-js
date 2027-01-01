/**
 * Pure TypeScript zero-dependency PDF 1.4 builder for embedding compressed JPEG pages.
 * Produces spec-compliant PDFs with exact byte offsets and valid cross-reference tables.
 * Runs 100% in the browser — zero network requests, zero npm dependencies.
 */

export interface PdfJpegPageInput {
  jpegBytes: Uint8Array;
  widthPx: number;
  heightPx: number;
  pageWidthPt: number;
  pageHeightPt: number;
  /** Offset from bottom-left page corner when fitting image inside A4 or custom page. */
  drawXPt?: number;
  drawYPt?: number;
  drawWidthPt?: number;
  drawHeightPt?: number;
  colorSpace: 'DeviceRGB' | 'DeviceGray';
}

const encoder = new TextEncoder();

function encodeAscii(text: string): Uint8Array {
  return encoder.encode(text);
}

function fmtNum(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
}

/**
 * Builds a valid PDF binary containing all provided JPEG pages.
 */
export function buildPdfFromJpegs(pages: PdfJpegPageInput[], title = 'CBTRank Compressed PDF'): Uint8Array {
  if (pages.length === 0) {
    throw new Error('At least one page is required to build a PDF.');
  }

  const chunks: Uint8Array[] = [];
  let cursor = 0;

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    cursor += bytes.length;
  };
  const pushText = (text: string) => {
    pushBytes(encodeAscii(text));
  };

  // Object numbering:
  // 1: Catalog
  // 2: Pages
  // 3: Info
  // For each page i (0-based):
  //   pageObj = 4 + i * 3
  //   imgObj  = 5 + i * 3
  //   contObj = 6 + i * 3
  const totalObjects = 3 + pages.length * 3;
  const offsets: number[] = new Array(totalObjects + 1).fill(0);

  const pageRefs = pages.map((_, i) => `${4 + i * 3} 0 R`).join(' ');
  const safeTitle = title.replace(/[()\\]/g, '').slice(0, 120);

  // Header (binary comment marks file as binary-safe)
  pushBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  // 1: Catalog
  offsets[1] = cursor;
  pushText('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  offsets[2] = cursor;
  pushText(`2 0 obj\n<< /Type /Pages /Kids [ ${pageRefs} ] /Count ${pages.length} >>\nendobj\n`);

  // 3: Info
  offsets[3] = cursor;
  pushText(`3 0 obj\n<< /Title (${safeTitle}) /Producer (CBTRank.com Browser PDF Resizer) >>\nendobj\n`);

  // Pages, Images, and Content Streams
  for (let i = 0; i < pages.length; i++) {
    const p = pages[i];
    const pageObj = 4 + i * 3;
    const imgObj = 5 + i * 3;
    const contObj = 6 + i * 3;

    const pw = Math.max(1, p.pageWidthPt);
    const ph = Math.max(1, p.pageHeightPt);
    const dx = p.drawXPt ?? 0;
    const dy = p.drawYPt ?? 0;
    const dw = p.drawWidthPt ?? pw;
    const dh = p.drawHeightPt ?? ph;

    // Page object
    offsets[pageObj] = cursor;
    pushText(
      `${pageObj} 0 obj\n` +
        `<< /Type /Page /Parent 2 0 R ` +
        `/MediaBox [0 0 ${fmtNum(pw)} ${fmtNum(ph)}] ` +
        `/Resources << /XObject << /Im0 ${imgObj} 0 R >> >> ` +
        `/Contents ${contObj} 0 R >>\nendobj\n`,
    );

    // Image XObject (raw JPEG stream with DCTDecode)
    offsets[imgObj] = cursor;
    pushText(
      `${imgObj} 0 obj\n` +
        `<< /Type /XObject /Subtype /Image ` +
        `/Width ${Math.round(p.widthPx)} /Height ${Math.round(p.heightPx)} ` +
        `/ColorSpace /${p.colorSpace} /BitsPerComponent 8 ` +
        `/Filter /DCTDecode /Length ${p.jpegBytes.length} >>\nstream\n`,
    );
    pushBytes(p.jpegBytes);
    pushText('\nendstream\nendobj\n');

    // Content stream drawing the image onto the page
    const drawStream = `q\n${fmtNum(dw)} 0 0 ${fmtNum(dh)} ${fmtNum(dx)} ${fmtNum(dy)} cm\n/Im0 Do\nQ\n`;
    const drawBytes = encodeAscii(drawStream);
    offsets[contObj] = cursor;
    pushText(`${contObj} 0 obj\n<< /Length ${drawBytes.length} >>\nstream\n`);
    pushBytes(drawBytes);
    pushText('endstream\nendobj\n');
  }

  // Cross-reference table
  const xrefOffset = cursor;
  pushText(`xref\n0 ${totalObjects + 1}\n`);
  pushText('0000000000 65535 f \n');
  for (let i = 1; i <= totalObjects; i++) {
    const padded = String(offsets[i]).padStart(10, '0');
    pushText(`${padded} 00000 n \n`);
  }

  // Trailer
  pushText(
    `trailer\n<< /Size ${totalObjects + 1} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`,
  );

  // Merge chunks into a single Uint8Array
  const result = new Uint8Array(cursor);
  let pos = 0;
  for (const chunk of chunks) {
    result.set(chunk, pos);
    pos += chunk.length;
  }
  return result;
}

/**
 * Parses a human page-range expression like "1-3, 5, 8-10" against totalPages.
 * Returns sorted unique 1-based page numbers, or throws a readable error message.
 */
export function parsePageRange(expr: string, totalPages: number): number[] {
  const trimmed = expr.trim();
  if (!trimmed) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages = new Set<number>();
  const parts = trimmed.split(',');

  for (const part of parts) {
    const token = part.trim();
    if (!token) continue;

    if (/^\d+$/.test(token)) {
      const n = Number(token);
      if (n < 1 || n > totalPages) {
        throw new Error(`Page ${n} is out of range (PDF has ${totalPages} pages).`);
      }
      pages.add(n);
      continue;
    }

    const match = token.match(/^(\d+)\s*-\s*(\d+)$/);
    if (match) {
      const start = Number(match[1]);
      const end = Number(match[2]);
      if (start < 1 || end > totalPages || start > end) {
        throw new Error(`Invalid range "${token}" (PDF has ${totalPages} pages).`);
      }
      for (let i = start; i <= end; i++) pages.add(i);
      continue;
    }

    throw new Error(`Could not understand page range "${token}". Use format like 1-3, 5.`);
  }

  if (pages.size === 0) {
    throw new Error('Please enter at least one valid page number.');
  }

  return Array.from(pages).sort((a, b) => a - b);
}

/**
 * Trigger a browser download for a Blob without leaking object URLs.
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
