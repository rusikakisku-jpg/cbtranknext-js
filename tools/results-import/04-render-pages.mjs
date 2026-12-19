// Render PDF pages to PNG with pdf.js inside Chromium (same renderer the website uses).
// Usage: node 04-render-pages.mjs <file.pdf> <outdir> [scale=1.5] [pages e.g. "2,3,10-12"]
// scale 1.5 = review images; scale 3 = OCR / pixel measurements. Files: <outdir>/page-<n>.png
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { findChrome, TOOLS_DIR } from './lib.mjs';

const [file, outdir, scale = '1.5', pagesArg] = process.argv.slice(2);
if (!file || !outdir) { console.error('Usage: node 04-render-pages.mjs <file.pdf> <outdir> [scale] [pages]'); process.exit(1); }
fs.mkdirSync(outdir, { recursive: true });
const b = await chromium.launch({ executablePath: findChrome(), args: ['--allow-file-access-from-files'] });
const p = await b.newPage();
const blank = path.join(outdir, '.blank.html');
fs.writeFileSync(blank, '<html><body></body></html>');
await p.goto('file://' + path.resolve(blank));
const lib = 'file://' + path.join(TOOLS_DIR, 'node_modules/pdfjs-dist/build/');
await p.evaluate(async ({ lib, data }) => {
  const pdfjs = await import(lib + 'pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = lib + 'pdf.worker.mjs';
  window.__doc = await pdfjs.getDocument({ data: Uint8Array.from(atob(data), c => c.charCodeAt(0)) }).promise;
}, { lib, data: fs.readFileSync(file).toString('base64') });
const total = await p.evaluate(() => window.__doc.numPages);
let pages = Array.from({ length: total }, (_, i) => i + 1);
if (pagesArg) {
  const s = new Set();
  for (const part of pagesArg.split(',')) { const m = part.trim().match(/^(\d+)(?:-(\d+))?$/); if (m) for (let i = +m[1]; i <= +(m[2] || m[1]); i++) if (i <= total) s.add(i); }
  pages = [...s].sort((a, b) => a - b);
}
for (const n of pages) {
  const url = await p.evaluate(async ({ n, scale }) => {
    const pg = await window.__doc.getPage(n);
    const vp = pg.getViewport({ scale });
    const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
    await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    return c.toDataURL('image/png');
  }, { n, scale: +scale });
  fs.writeFileSync(path.join(outdir, `page-${n}.png`), Buffer.from(url.split(',')[1], 'base64'));
}
fs.rmSync(blank, { force: true });
await b.close();
console.log(`rendered ${pages.length} page(s) at scale ${scale} -> ${outdir}`);
