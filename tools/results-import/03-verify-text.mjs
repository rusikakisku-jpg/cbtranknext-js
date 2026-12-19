// STEP 4 (text PDFs) — Independent checks of parsed records against the RAW PDF text.
// Usage: node 03-verify-text.mjs <file.pdf> <records.json> [--roll "<regex>"] [--serial <field|extraKey>]
//  --roll    regex for ONE roll-number token (default: 5+ digits, letters / - allowed)
//  --serial  record field (e.g. row_or_serial) or extra key (e.g. "Record#") that must run 1..N
// Checks: every roll-like token printed in the PDF is in the records (and vice versa), each record's
// page_number is the page where its roll is printed, no duplicate rolls, serial has no gaps,
// no empty names (when the PDF has names), every record has a highlight box.
import fs from 'node:fs';
import { openPdf, arg } from './lib.mjs';

const [file, recPath] = process.argv.slice(2);
const rollRe = new RegExp(arg('roll', '^(?=[A-Z0-9/-]*\\d{5})[A-Z0-9][A-Z0-9/-]{4,24}$'), 'i');
const serialKey = arg('serial');
const recs = JSON.parse(fs.readFileSync(recPath));
const doc = await openPdf(file);
const raw = new Map(); // roll -> page
for (let n = 1; n <= doc.numPages; n++) {
  const t = await (await doc.getPage(n)).getTextContent();
  for (const i of t.items) for (const tok of String(i.str || '').split(/\s+/)) if (tok && rollRe.test(tok) && !raw.has(tok.toUpperCase())) raw.set(tok.toUpperCase(), n);
}
const mine = new Map(recs.map(r => [String(r.roll_number).toUpperCase(), r]));
const missing = [...raw.keys()].filter(k => !mine.has(k));
const extra = [...mine.keys()].filter(k => !raw.has(k));
const wrongPage = [...raw].filter(([k, n]) => mine.get(k) && mine.get(k).page_number !== n);
const dups = recs.length - mine.size;
let gaps = 'not checked';
if (serialKey) {
  const val = r => (r[serialKey] !== undefined ? r[serialKey] : r.extra?.[serialKey]);
  const bad = recs.filter((r, i) => String(val(r)) !== String(i + 1));
  gaps = bad.length ? `${bad.length} rows out of sequence (first: ${JSON.stringify(val(bad[0]))})` : 'OK 1..' + recs.length;
}
const noName = recs.filter(r => !r.candidate_name).length;
const noBox = recs.filter(r => !r.bbox).length;
console.log(JSON.stringify({
  records: recs.length,
  rollLikeTokensInPdf: raw.size,
  missingFromRecords: missing.length, missingSample: missing.slice(0, 10),
  notInPdfText: extra.length, notInPdfSample: extra.slice(0, 10),
  wrongPage: wrongPage.length, duplicateRolls: dups,
  serial: gaps, emptyNames: noName, missingHighlightBox: noBox,
}, null, 1));
console.log('\nNOTE: "missingFromRecords" may include roll-like numbers that are not candidates (dates, codes, page footers).',
  'Look at each one in the PDF before accepting. A clean list has missing=0, notInPdfText=0, wrongPage=0.');
