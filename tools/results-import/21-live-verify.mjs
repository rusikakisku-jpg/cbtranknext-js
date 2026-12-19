// STEP 7 — Read rows back from the site's database (admin API) and compare with the local records.
// Checks the first, last and ~30 evenly spaced rows: roll, name, category, rank, page and extra_json.
// Usage: node 21-live-verify.mjs <config.json>   Env: same as 20-live-import.mjs
import fs from 'node:fs';
import { adminSession } from './lib-admin.mjs';

const cfg = JSON.parse(fs.readFileSync(process.argv[2]));
const recs = JSON.parse(fs.readFileSync(cfg.recordsFile));
const s = await adminSession();
try {
  const exam = (await s.exams()).find(e => e.title === cfg.title);
  if (!exam) throw new Error('exam not found: ' + cfg.title);
  console.log('exam', exam.id, exam.slug, exam.status, 'recordCount', exam.recordCount, '(file:', recs.length + ')');
  const idx = new Set([0, recs.length - 1]);
  for (let k = 0; k < 30; k++) idx.add(Math.min(recs.length - 1, Math.floor((k * recs.length) / 30) + 7));
  let ok = 0, bad = 0;
  for (const i of idx) {
    const w = recs[i];
    const got = ((await s.examDetail(exam.id, w.roll_number)).records || []).find(r => r.rollNumber === w.roll_number);
    const same = got && got.candidateName === (w.candidate_name || '') && got.category === (w.category || '') &&
      got.rankOrMerit === (w.rank_or_merit || '') && got.pageNumber === w.page_number && JSON.stringify(got.extra) === JSON.stringify(w.extra || {});
    if (same) ok++; else { bad++; console.log('DIFF', w.roll_number, JSON.stringify(got || null).slice(0, 300)); }
  }
  console.log(`sample rows matching: ${ok}/${ok + bad}`);
} finally {
  await s.browser.close();
}
