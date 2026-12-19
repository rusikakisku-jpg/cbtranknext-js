// Make the same "highlighted page" PNG the website's Download button makes, for one roll number.
// Usage: node 24-mark-page.mjs <rendered page-N.png> <records.json> <roll> <out.png> "<label>" <totalPages>
// (render the page first with 04-render-pages.mjs at scale 3 for an HD image)
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import { findChrome } from './lib.mjs';

const [img, recPath, roll, out, label = '', total = ''] = process.argv.slice(2);
const r = JSON.parse(fs.readFileSync(recPath)).find(x => x.roll_number === roll);
if (!r) { console.error('roll not found in records:', roll); process.exit(1); }
if (!r.bbox) { console.error('record has no highlight box'); process.exit(1); }
const b = await chromium.launch({ executablePath: findChrome() });
const p = await b.newPage();
const url = await p.evaluate(async ({ data, r, label, total }) => {
  const im = new Image(); im.src = 'data:image/png;base64,' + data; await im.decode();
  const W = im.width, H = im.height, footer = Math.round(W * 0.045);
  const c = document.createElement('canvas'); c.width = W; c.height = H + footer;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0);
  const bx = r.bbox;
  g.fillStyle = 'rgba(255, 221, 0, 0.42)'; g.fillRect(bx.x * W, bx.y * H, bx.w * W, bx.h * H);
  g.strokeStyle = 'rgba(234, 88, 12, 0.95)'; g.lineWidth = Math.max(2, W / 600); g.strokeRect(bx.x * W, bx.y * H, bx.w * W, bx.h * H);
  g.fillStyle = '#0f172a'; g.fillRect(0, H, W, footer);
  g.fillStyle = '#fff'; g.textBaseline = 'middle';
  const text = `${label ? label + ' • ' : ''}Page ${r.page_number}${total ? ' of ' + total : ''} • Roll No ${r.roll_number} • via cbtrank.com (unofficial copy — official PDF is final)`;
  const pad = footer * 0.4; let size = Math.round(footer * 0.42);
  g.font = `${size}px Arial, sans-serif`;
  while (size > 10 && g.measureText(text).width > W - 2 * pad) { size--; g.font = `${size}px Arial, sans-serif`; }
  g.fillText(text, pad, H + footer / 2);
  return c.toDataURL('image/png');
}, { data: fs.readFileSync(img).toString('base64'), r, label, total });
fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await b.close();
console.log(`${roll}: ${r.candidate_name} (page ${r.page_number}) -> ${out}`);
