// Scan route helper — split rendered page images into N horizontal strips (with overlap) so every
// row can be read clearly at full resolution. Usage: node 06-crop.mjs <pages-dir> [parts=3]
// Output: <pages-dir>/page-<n>-part<k>.png
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { findChrome } from './lib.mjs';

const [dir, parts = '3'] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: findChrome() });
const p = await b.newPage();
for (const f of fs.readdirSync(dir).filter(f => /^page-\d+\.png$/.test(f))) {
  const outs = await p.evaluate(async ({ data, parts }) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + data; await img.decode();
    const n = +parts, h = Math.ceil(img.height / n), ov = 60, res = [];
    for (let i = 0; i < n; i++) {
      const y = Math.max(0, i * h - ov), hh = Math.min(img.height - y, h + 2 * ov);
      const c = document.createElement('canvas'); c.width = img.width; c.height = hh;
      c.getContext('2d').drawImage(img, 0, y, img.width, hh, 0, 0, img.width, hh);
      res.push(c.toDataURL('image/png'));
    }
    return res;
  }, { data: fs.readFileSync(path.join(dir, f)).toString('base64'), parts });
  outs.forEach((u, i) => fs.writeFileSync(path.join(dir, f.replace('.png', `-part${i + 1}.png`)), Buffer.from(u.split(',')[1], 'base64')));
}
await b.close();
console.log('done');
