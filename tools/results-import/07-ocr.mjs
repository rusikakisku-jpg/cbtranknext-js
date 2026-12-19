// Scan route helper — free OCR (tesseract.js, runs locally) of rendered page images.
// OCR is NEVER the source of truth for scans: it is only used to (a) cross-check the visual
// transcription and (b) anchor row positions. Usage: node 07-ocr.mjs <pages-dir> <scale-used>
// Output: <pages-dir>/ocr.json  = [{page, words:[{t, c(confidence), x0,y0,x1,y1 in PDF units}]}]
import Tesseract from 'tesseract.js';
import fs from 'node:fs';
import path from 'node:path';

const [dir, scale = '3'] = process.argv.slice(2);
const worker = await Tesseract.createWorker('eng');
await worker.setParameters({ preserve_interword_spaces: '1' });
const out = [];
const files = fs.readdirSync(dir).filter(f => /^page-\d+\.png$/.test(f)).sort((a, b) => parseInt(a.slice(5)) - parseInt(b.slice(5)));
for (const f of files) {
  const { data } = await worker.recognize(path.join(dir, f), {}, { blocks: true });
  const words = [];
  for (const b of data.blocks || []) for (const p of b.paragraphs) for (const l of p.lines) for (const w of l.words) {
    words.push({ t: w.text, c: Math.round(w.confidence), x0: w.bbox.x0 / +scale, y0: w.bbox.y0 / +scale, x1: w.bbox.x1 / +scale, y1: w.bbox.y1 / +scale });
  }
  out.push({ page: parseInt(f.slice(5)), words });
  console.log(f, 'words', words.length);
}
await worker.terminate();
fs.writeFileSync(path.join(dir, 'ocr.json'), JSON.stringify(out));
