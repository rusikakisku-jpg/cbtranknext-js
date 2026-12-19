// Scan route helper — text rows inside ONE narrow column strip (best: a numeric column such as
// "Merit Serial") of each page image. Every table gives [header blob, one blob per candidate row].
// Usage: node 09-ink-blobs.mjs <pages-dir rendered at scale 3> <out.json> <xFrom> <xTo>  (PDF units)
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { findChrome } from './lib.mjs';

const [dir, out, xa, xb] = process.argv.slice(2);
if (!xa || !xb) { console.error('Usage: node 09-ink-blobs.mjs <dir> <out.json> <xFrom> <xTo>'); process.exit(1); }
const b = await chromium.launch({ executablePath: findChrome() });
const p = await b.newPage();
const res = {};
for (const f of fs.readdirSync(dir).filter(f => /^page-\d+\.png$/.test(f))) {
  res[parseInt(f.slice(5))] = await p.evaluate(async ({ data, xa, xb }) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + data; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const S = 3, x0 = Math.round(xa * S), x1 = Math.round(xb * S), W = c.width;
    const { data: px } = g.getImageData(0, 0, c.width, c.height);
    const prof = [];
    for (let y = 0; y < c.height; y++) {
      let d = 0;
      for (let x = x0; x < x1; x++) { const i = (y * W + x) * 4; if (px[i] + px[i + 1] + px[i + 2] < 360) d++; }
      prof.push(d / (x1 - x0));
    }
    const blobs = []; let cur = null;
    for (let y = 0; y < prof.length; y++) {
      if (prof[y] > 0.02 && prof[y] < 0.75) { if (cur && y - cur.y1 <= 2) cur.y1 = y; else { if (cur) blobs.push(cur); cur = { y0: y, y1: y }; } }
    }
    if (cur) blobs.push(cur);
    return blobs.filter(b => b.y1 - b.y0 >= 14 && b.y1 - b.y0 <= 45).map(b => ({ y0: b.y0 / S, y1: b.y1 / S }));
  }, { data: fs.readFileSync(path.join(dir, f)).toString('base64'), xa: +xa, xb: +xb });
}
await b.close();
fs.writeFileSync(out, JSON.stringify(res));
for (const [k, v] of Object.entries(res)) console.log('page', k, 'blobs', v.length);
