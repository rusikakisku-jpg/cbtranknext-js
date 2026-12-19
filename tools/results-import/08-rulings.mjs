// Scan route helper — y-positions (PDF units) of horizontal table rulings on each page image.
// A ruling = a pixel row (±2 px, scans are tilted) that is dark across >60% of the middle 70% of
// the page. Usage: node 08-rulings.mjs <pages-dir rendered at scale 3> <out.json>
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { findChrome } from './lib.mjs';

const [dir, out] = process.argv.slice(2);
const S = 3;
const b = await chromium.launch({ executablePath: findChrome() });
const p = await b.newPage();
const res = {};
for (const f of fs.readdirSync(dir).filter(f => /^page-\d+\.png$/.test(f))) {
  res[parseInt(f.slice(5))] = await p.evaluate(async ({ data, S }) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + data; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const { data: px } = g.getImageData(0, 0, c.width, c.height);
    const W = c.width, x0 = Math.floor(W * 0.15), x1 = Math.floor(W * 0.85);
    const dark = (x, y) => { const i = (y * W + x) * 4; return px[i] + px[i + 1] + px[i + 2] < 420; };
    const rows = [];
    for (let y = 3; y < c.height - 3; y++) {
      let d = 0;
      for (let x = x0; x < x1; x++) if (dark(x, y) || dark(x, y - 1) || dark(x, y + 1) || dark(x, y - 2) || dark(x, y + 2)) d++;
      if (d / (x1 - x0) > 0.6) rows.push(y);
    }
    const lines = [];
    for (const y of rows) { const l = lines[lines.length - 1]; if (l && y - l.y1 <= 6) l.y1 = y; else lines.push({ y0: y, y1: y }); }
    return lines.map(l => (l.y0 + l.y1) / 2 / S);
  }, { data: fs.readFileSync(path.join(dir, f)).toString('base64'), S });
}
await b.close();
fs.writeFileSync(out, JSON.stringify(res));
for (const [k, v] of Object.entries(res)) console.log('page', k, 'rulings', v.length);
