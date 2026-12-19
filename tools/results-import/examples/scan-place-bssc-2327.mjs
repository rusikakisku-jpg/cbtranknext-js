// EXAMPLE (scan route) — exactly how BSSC Advt 01/23 (2327.pdf, 7 scanned pages, 195 rows) was placed.
// Copy and edit the TABLES / P2 config for a new scanned PDF.
// Inputs:
//   manual.tsv  — the visual transcription, one row per candidate, TAB separated:
//                 post(I|S)  category  serial  roll  NAME  merit  GENDER  remarks
//   blobs.json  — from 09-ink-blobs.mjs (Merit Serial strip 335..378 PDF units)
//   ocr.json    — from 07-ocr.mjs (only used to cross-check positions)
// Usage: node examples/scan-place-bssc-2327.mjs manual.tsv blobs.json ocr.json records.json
import fs from 'node:fs';
const [tsvPath, blobsPath, ocrPath, outPath] = process.argv.slice(2);
const PH = 842; // page height in PDF units (A4 portrait); width 596
const blobs = JSON.parse(fs.readFileSync(blobsPath));
const ocr = Object.fromEntries(JSON.parse(fs.readFileSync(ocrPath)).map(p => [p.page, p.words]));
const rows = fs.readFileSync(tsvPath, 'utf8').split('\n').filter(Boolean).map(l => {
  const [p, cat, sl, roll, name, merit, gender, remarks] = l.split('\t');
  return { p, post: p === 'I' ? 'Instructor (Stenographer)' : 'Stenographer', cat, sl: +sl, roll, name, merit, gender, remarks: (remarks || '').trim() };
});
// Tables in page order: [page, post, category, first serial, last serial] — read off the page images.
const TABLES = [
  [2, 'I', 'UR', 1, 3], [2, 'I', 'BC', 1, 1], [2, 'I', 'EBC', 1, 1], [2, 'I', 'SC', 1, 2], [2, 'S', 'UR', 1, 16],
  [3, 'S', 'UR', 17, 32], [3, 'S', 'EWS', 1, 8], [3, 'S', 'BC', 1, 22],
  [4, 'S', 'BC', 23, 39], [4, 'S', 'EBC', 1, 33],
  [5, 'S', 'EBC', 34, 65], [5, 'S', 'SC', 1, 17],
  [6, 'S', 'SC', 18, 29], [6, 'S', 'ST', 1, 2], [6, 'S', 'WBC', 1, 13],
];
// Page 2 had taller rows and Hindi paragraphs in the strip, so its row bands were taken from the
// ruling lines (08-rulings.mjs) and confirmed against the page image by eye.
const S_UR = [571.0, 585.0, 599.0, 613.0, 627.5, 642.0, 656.3, 670.5, 684.7, 698.5, 712.7, 726.5, 741.2, 755.7, 770.0, 784.0, 798.3];
const P2 = {
  'I|UR': [[200.2, 220.3], [220.3, 240.8], [240.8, 261.3]],
  'I|BC': [[318.0, 340.3]],
  'I|EBC': [[394.7, 416.0]],
  'I|SC': [[467.7, 487.3], [487.3, 501.3]],
  'S|UR': S_UR.slice(0, -1).map((y, i) => [y, S_UR[i + 1]]),
};
const clusters = page => {
  const b = blobs[page].map(x => ({ ...x, yc: (x.y0 + x.y1) / 2 }));
  const cl = []; let cur = [];
  for (const x of b) { if (cur.length && x.yc - cur[cur.length - 1].yc > 22) { cl.push(cur); cur = []; } cur.push(x); }
  if (cur.length) cl.push(cur);
  return cl;
};
const band = new Map();
const problems = [];
for (const page of [...new Set(TABLES.map(t => t[0]))].filter(p => p !== 2)) {
  const cl = clusters(page); let ci = 0;
  for (const [, p, cat, a, z] of TABLES.filter(t => t[0] === page)) {
    const n = z - a + 1;
    while (ci < cl.length && cl[ci].length < n + 1) ci++;
    if (ci >= cl.length) { problems.push(`page ${page}: no blob cluster for ${p} ${cat}`); continue; }
    const data = cl[ci++].slice(1, n + 1); // first blob of a cluster = column header
    const pitch = data.length > 1 ? (data[data.length - 1].yc - data[0].yc) / (data.length - 1) : 14;
    data.forEach((d, i) => band.set(rows.find(x => x.p === p && x.cat === cat && x.sl === a + i), [d.yc - pitch / 2, d.yc + pitch / 2]));
  }
}
for (const [key, list] of Object.entries(P2)) {
  const [p, cat] = key.split('|');
  list.forEach(([y0, y1], i) => band.set(rows.find(x => x.p === p && x.cat === cat && x.sl === i + 1), [y0, y1]));
}
const pageOf = r => TABLES.find(t => t[1] === r.p && t[2] === r.cat && r.sl >= t[3] && r.sl <= t[4])[0];
let agree = 0, disagree = 0, unchecked = 0;
for (const r of rows) {
  const b = band.get(r);
  if (!b) { problems.push(`no band: ${r.roll}`); continue; }
  const hits = ocr[pageOf(r)].filter(w => w.t.replace(/[^0-9]/g, '') === r.roll);
  if (!hits.length) { unchecked++; continue; }
  const yc = (hits[0].y0 + hits[0].y1) / 2;
  if (yc >= b[0] && yc <= b[1]) agree++; else { disagree++; problems.push(`OCR puts ${r.roll} at y=${yc.toFixed(1)}, band ${b[0].toFixed(1)}-${b[1].toFixed(1)}`); }
}
const records = rows.map(r => {
  const b = band.get(r);
  return {
    roll_number: r.roll, candidate_name: r.name, category: r.cat, gender: r.gender, rank_or_merit: r.merit,
    post_name: r.post, remarks: r.remarks, row_or_serial: String(r.sl), page_number: pageOf(r),
    source_line_snippet: `${r.sl} ${r.roll} ${r.name} ${r.merit} ${r.gender}${r.remarks ? ' ' + r.remarks : ''}`,
    extra: {}, dob: '', marks: '', status_text: '',
    // full table width (left/right table borders measured on the page image)
    bbox: b ? { x: 0.118, y: (b[0] + 0.8) / PH, w: 0.855, h: (b[1] - b[0] - 1.6) / PH } : null,
  };
});
console.log(JSON.stringify({ total: records.length, placed: records.filter(r => r.bbox).length, ocrAgree: agree, ocrDisagree: disagree, ocrUnchecked: unchecked }));
for (const p of problems) console.log('PROBLEM', p);
fs.writeFileSync(outPath, JSON.stringify(records, null, 1));
