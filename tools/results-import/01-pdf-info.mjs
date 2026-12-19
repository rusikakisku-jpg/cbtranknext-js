// STEP 1 — What kind of PDF is this?
// Usage: node 01-pdf-info.mjs <file.pdf>
// Prints page count, page size/orientation, selectable-text count per page, the start of page 1
// and the end of the last pages (code legends such as "0=EWS, 1=SC ..." are usually there).
// Verdict: TEXT PDF (use 02-parse-text) or SCAN PDF (use the scan route, section 6 of the guide).
import fs from 'node:fs';
import { openPdf } from './lib.mjs';

const file = process.argv[2];
if (!file) { console.error('Usage: node 01-pdf-info.mjs <file.pdf>'); process.exit(1); }
const doc = await openPdf(file);
const head = fs.readFileSync(file).subarray(0, 8).toString('latin1');
let total = 0;
const perPage = [];
for (let n = 1; n <= doc.numPages; n++) {
  const p = await doc.getPage(n);
  const t = await p.getTextContent();
  const k = t.items.filter(i => i.str && i.str.trim()).length;
  perPage.push(k);
  total += k;
}
const p1 = await doc.getPage(1);
const vp = p1.getViewport({ scale: 1 });
console.log(JSON.stringify({
  file, header: head, bytes: fs.statSync(file).size, pages: doc.numPages,
  pageSize: `${vp.width.toFixed(1)} x ${vp.height.toFixed(1)} pt`, orientation: vp.width > vp.height ? 'LANDSCAPE' : 'PORTRAIT',
  textItemsTotal: total, pagesWithoutText: perPage.filter(k => k === 0).length,
  verdict: total === 0 ? 'SCAN PDF (no selectable text) -> scan route' : perPage.filter(k => k === 0).length > doc.numPages / 2 ? 'MOSTLY SCAN -> scan route' : 'TEXT PDF -> 02-parse-text.mjs',
}, null, 1));
const text = async n => (await (await doc.getPage(n)).getTextContent()).items.map(i => i.str).filter(s => s.trim()).join(' | ');
console.log('\n--- page 1 (start) ---\n' + (await text(1)).slice(0, 1500));
for (const n of [doc.numPages - 1, doc.numPages].filter(n => n >= 2)) {
  console.log(`\n--- page ${n} (end) ---\n` + (await text(n)).slice(-1200));
}
