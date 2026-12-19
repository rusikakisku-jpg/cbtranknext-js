// Shared helpers for the results-import tools.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const TOOLS_DIR = path.dirname(fileURLToPath(import.meta.url));
export const REPO_DIR = path.resolve(TOOLS_DIR, '../..');

/** Chromium for Playwright: $CHROME_PATH, else the newest ~/.cache/ms-playwright/chromium-* build. */
export function findChrome() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
  const base = path.join(os.homedir(), '.cache', 'ms-playwright');
  const dirs = fs.existsSync(base) ? fs.readdirSync(base).filter(d => /^chromium-\d+$/.test(d)).sort().reverse() : [];
  for (const d of dirs) {
    for (const sub of ['chrome-linux64/chrome', 'chrome-linux/chrome', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-win/chrome.exe']) {
      const p = path.join(base, d, sub);
      if (fs.existsSync(p)) return p;
    }
  }
  throw new Error('Chromium not found. Run: npx -y playwright@1.57.0 install chromium  (or set CHROME_PATH)');
}

/** Matrix product used to turn pdf.js text transforms into page coordinates. */
export const mul = (a, b) => [
  a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1],
  a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3],
  a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5],
];

export async function openPdf(file) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  return pdfjs.getDocument({ data: new Uint8Array(fs.readFileSync(file)), isEvalSupported: false, verbosity: 0 }).promise;
}

/** Text items of one page in TOP-LEFT page units — exactly what the admin parser card produces. */
export async function pageItems(doc, n) {
  const p = await doc.getPage(n);
  const vp = p.getViewport({ scale: 1 });
  const tc = await p.getTextContent();
  const items = [];
  for (const it of tc.items) {
    if (!('str' in it) || !it.str) continue;
    const t = mul(vp.transform, it.transform);
    const fh = Math.hypot(t[2], t[3]) || it.height;
    items.push({ str: it.str, x: t[4], y: t[5] - fh * 0.85, w: it.width * vp.scale, h: fh * 1.05 });
  }
  return { pageNumber: n, width: vp.width, height: vp.height, items };
}

/** Bundle the website's own parser (app/admin/_lib/pdf-table-parse.ts) so offline results = admin results. */
export async function loadRepoParser() {
  const esbuild = await import('esbuild');
  const out = path.join(os.tmpdir(), `cbt-parser-${process.pid}.mjs`);
  await esbuild.build({
    entryPoints: [path.join(REPO_DIR, 'app/admin/_lib/pdf-table-parse.ts')],
    bundle: true, format: 'esm', outfile: out, logLevel: 'warning',
  });
  const mod = await import(out);
  fs.rmSync(out, { force: true });
  return mod;
}

export function arg(name, fallback = undefined) {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
}
