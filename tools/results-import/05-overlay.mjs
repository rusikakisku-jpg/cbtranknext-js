// STEP 5 — Visual check: draw EVERY record's highlight box on its rendered page, with the record's
// roll number written in red next to the box. Open the images and confirm each label sits on the
// row that prints the same roll number.
// Usage: node 05-overlay.mjs <rendered-pages-dir> <records.json> <outdir> [pages e.g. "1,131,143"]
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { findChrome } from './lib.mjs';

const [dir, recPath, outDir, pagesArg] = process.argv.slice(2);
const recs = JSON.parse(fs.readFileSync(recPath));
fs.mkdirSync(outDir, { recursive: true });
const all = [...new Set(recs.map(r => r.page_number))].sort((a, b) => a - b);
const pages = pagesArg ? pagesArg.split(',').map(Number) : all;
const b = await chromium.launch({ executablePath: findChrome() });
const p = await b.newPage();
for (const page of pages) {
  const f = path.join(dir, `page-${page}.png`);
  if (!fs.existsSync(f)) { console.log('skip (not rendered):', f); continue; }
  const boxes = recs.filter(r => r.page_number === page && r.bbox).map(r => ({ ...r.bbox, roll: r.roll_number }));
  const url = await p.evaluate(async ({ data, boxes }) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + data; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const fs = Math.max(10, Math.round(c.width / 80));
    boxes.forEach((bx, i) => {
      g.fillStyle = i % 2 ? 'rgba(255,221,0,0.45)' : 'rgba(0,200,255,0.30)';
      g.fillRect(bx.x * c.width, bx.y * c.height, bx.w * c.width, bx.h * c.height);
      g.fillStyle = '#c00'; g.font = `${fs}px monospace`;
      g.fillText(bx.roll, Math.min(c.width - fs * 7, (bx.x + bx.w) * c.width + 2), (bx.y + bx.h) * c.height - 2);
    });
    return c.toDataURL('image/png');
  }, { data: fs.readFileSync(f).toString('base64'), boxes });
  fs.writeFileSync(path.join(outDir, `overlay-${page}.png`), Buffer.from(url.split(',')[1], 'base64'));
  console.log(`page ${page}: ${boxes.length} boxes -> overlay-${page}.png`);
}
await b.close();
