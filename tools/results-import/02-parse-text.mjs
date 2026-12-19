// STEP 3 (text PDFs) — Parse with the SAME parser the admin uses (app/admin/_lib/pdf-table-parse.ts).
// Usage: node 02-parse-text.mjs <file.pdf> <out-records.json> [--roll "<regex>"] [--pages "1-40,45"]
// Writes import-ready records (roll, name, ..., page_number, bbox, extra) and prints the detected
// columns, counts, warnings, and the first/last rows so you can compare them with the PDF.
import fs from 'node:fs';
import { openPdf, pageItems, loadRepoParser, arg } from './lib.mjs';

const [file, out] = process.argv.slice(2);
if (!file || !out) { console.error('Usage: node 02-parse-text.mjs <file.pdf> <out.json> [--roll regex] [--pages 1-5]'); process.exit(1); }
const { parseResultPages, toImportRecords } = await loadRepoParser();
const doc = await openPdf(file);
let pages = Array.from({ length: doc.numPages }, (_, i) => i + 1);
const pr = arg('pages');
if (pr) {
  const s = new Set();
  for (const part of pr.split(',')) {
    const m = part.trim().match(/^(\d+)(?:-(\d+))?$/);
    if (m) for (let i = +m[1]; i <= +(m[2] || m[1]); i++) if (i <= doc.numPages) s.add(i);
  }
  pages = [...s].sort((a, b) => a - b);
}
const raw = [];
for (const n of pages) raw.push(await pageItems(doc, n));
const res = parseResultPages(raw, { rollPattern: arg('roll') });
const recs = toImportRecords(res, {});
fs.writeFileSync(out, JSON.stringify(recs, null, 1));
console.log(JSON.stringify({ mode: res.mode, stats: res.stats, warnings: res.warnings, columns: res.columns.map(c => `group ${c.group}: "${c.header}" -> ${c.field}`), records: recs.length }, null, 1));
console.log('\nFIRST 3:'); recs.slice(0, 3).forEach(r => console.log(' ', JSON.stringify({ ...r, bbox: undefined })));
console.log('LAST 3:'); recs.slice(-3).forEach(r => console.log(' ', JSON.stringify({ ...r, bbox: undefined })));
console.log(`\nSaved ${recs.length} records -> ${out}`);
