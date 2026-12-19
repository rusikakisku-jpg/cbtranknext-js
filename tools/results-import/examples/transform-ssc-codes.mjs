// EXAMPLE — post-processing used for SSC fixed-width lists (SSC MTS & Havaldar 2025 List-I).
// Input: records from 02-parse-text.mjs, whose extra_json keys are the PDF headers
// (Record#, FATHERNAME, MOTHERNAME, CAT1, CAT2, CAT3, CATSEL, ALOC_STATE, ALOC_AGE).
// The code legend is copied from the PDF's own footer: "0=EWS, 1=SC, 2=ST, 3=ESM, 4=OH, 5=HH,
// 6=OBC, 7=VH, 8=PWD-OTHERS, 9=UR". ALWAYS re-read the legend of the new PDF and update CODES.
// Usage: node examples/transform-ssc-codes.mjs parsed.json records.json "<post name>" "<status text>"
import fs from 'node:fs';
const [inp, out, post = '', status = ''] = process.argv.slice(2);
const CODES = { 0: 'EWS', 1: 'SC', 2: 'ST', 3: 'ESM', 4: 'OH', 5: 'HH', 6: 'OBC', 7: 'VH', 8: 'PWD-OTHERS', 9: 'UR' };
const dec = v => (v === undefined || v === '' ? '' : CODES[v] ? `${CODES[v]} (${v})` : v);
const r = JSON.parse(fs.readFileSync(inp));
const recs = r.map(x => {
  const e = x.extra || {};
  const extra = {};
  if (e.FATHERNAME) extra["Father's Name"] = e.FATHERNAME;
  if (e.MOTHERNAME) extra["Mother's Name"] = e.MOTHERNAME;
  const other = [e.CAT2, e.CAT3].filter(Boolean).map(dec).join(', ');
  if (other) extra['Other Category (CAT2/CAT3)'] = other;
  if (e.CATSEL) extra['Selected in Category'] = dec(e.CATSEL);
  if (e.ALOC_STATE) extra['Allocated State (code)'] = e.ALOC_STATE;
  if (e.ALOC_AGE) extra['Age Group'] = e.ALOC_AGE;
  return {
    roll_number: x.roll_number, candidate_name: x.candidate_name, category: dec(e.CAT1), gender: '',
    rank_or_merit: x.rank_or_merit, marks: '', status_text: status, post_name: post, remarks: '',
    row_or_serial: e['Record#'] || x.row_or_serial, page_number: x.page_number,
    source_line_snippet: x.source_line_snippet, extra, bbox: x.bbox, dob: '',
  };
});
fs.writeFileSync(out, JSON.stringify(recs));
console.log(recs.length, 'records ->', out);
console.log('first:', JSON.stringify({ ...recs[0], bbox: undefined }));
