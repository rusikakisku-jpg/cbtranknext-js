// STEP 6 — Put a verified result on the site through the admin APIs.
//   1. create the exam as DRAFT (or reuse the exam with the same title)
//   2. upload the PDF to R2 (once)
//   3. import records with highlight boxes in chunks of 1500 (first chunk replaces old rows)
//   4. publish ONLY when PUBLISH=1 (run once without it, verify with 21-live-verify, then publish)
// Usage: node 20-live-import.mjs <config.json>        (see examples/import-config.example.json)
// Env: ADMIN_ORIGIN, ADMIN_PREFIX, CBT_USER, CBT_PASS, optional PUBLISH=1, SKIP_IMPORT=1
import fs from 'node:fs';
import { adminSession } from './lib-admin.mjs';

const cfg = JSON.parse(fs.readFileSync(process.argv[2]));
for (const k of ['title', 'slug', 'stateName', 'boardName', 'resultDate', 'pdfFile', 'pdfUploadName', 'pdfLabel', 'recordsFile']) {
  if (!cfg[k]) throw new Error(`config is missing "${k}"`);
}
const records = JSON.parse(fs.readFileSync(cfg.recordsFile));
const s = await adminSession();
try {
  let exam = (await s.exams()).find(e => e.title === cfg.title);
  if (!exam) {
    const r = await s.post(s.api('results'), {
      action: 'create_exam', title: cfg.title, slug: cfg.slug, stateName: cfg.stateName, boardName: cfg.boardName,
      resultDate: cfg.resultDate, status: 'draft', isLatest: true, description: cfg.description || '',
    });
    if (r.status >= 300 || !r.json.ok) throw new Error('create_exam failed: ' + JSON.stringify(r.json));
    exam = r.json.exam;
    console.log('created DRAFT exam', exam.id, exam.slug);
  } else console.log('reusing exam', exam.id, exam.slug, exam.status);
  if (exam.slug !== cfg.slug) console.log(`WARNING: slug is "${exam.slug}" (wanted "${cfg.slug}") — the slug was already taken; fix it with update_exam`);

  let pdf = ((await s.examDetail(exam.id)).pdfs || [])[0];
  if (!pdf) {
    const up = await s.page.evaluate(async ({ url, id, b64, name, label, official }) => {
      const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
      const fd = new FormData();
      fd.append('resultExamId', String(id));
      fd.append('label', label);
      if (official) fd.append('officialPdfUrl', official);
      fd.append('files', new File([bin], name, { type: 'application/pdf' }));
      const r = await fetch(url, { method: 'POST', body: fd, headers: { Accept: 'application/json' } });
      return { status: r.status, json: await r.json().catch(() => ({})) };
    }, { url: s.api('results'), id: exam.id, b64: fs.readFileSync(cfg.pdfFile).toString('base64'), name: cfg.pdfUploadName, label: cfg.pdfLabel, official: cfg.officialPdfUrl || '' });
    if (up.status !== 201) throw new Error('PDF upload failed: ' + JSON.stringify(up.json));
    pdf = (await s.examDetail(exam.id)).pdfs[0];
    console.log('uploaded PDF', pdf.id, pdf.fileName);
  } else console.log('PDF already attached', pdf.id, pdf.fileName);

  if (process.env.SKIP_IMPORT !== '1') {
    const CHUNK = 1500; // the API accepts at most 2000 rows per request
    for (let i = 0; i < records.length; i += CHUNK) {
      const r = await s.post(s.api('results-parse'), {
        action: 'import_parsed', pdfId: pdf.id, replaceExisting: i === 0, final: i + CHUNK >= records.length,
        note: cfg.importNote || '', records: records.slice(i, i + CHUNK),
      });
      console.log(`import rows ${i + 1}-${Math.min(i + CHUNK, records.length)}:`, r.status, JSON.stringify(r.json));
      if (r.status !== 200 || !r.json.ok) throw new Error('import failed');
    }
  }

  if (process.env.PUBLISH === '1') {
    const cur = (await s.exams()).find(e => e.id === exam.id);
    // update_exam rewrites EVERY field — always send the current values unchanged
    const r = await s.post(s.api('results'), {
      action: 'update_exam', id: cur.id, title: cur.title, slug: cur.slug, stateName: cur.stateName, boardName: cur.boardName,
      resultDate: cur.resultDate, status: 'published', isLatest: cur.isLatest, description: cur.description, sortOrder: cur.sortOrder,
    });
    console.log('publish:', r.status, JSON.stringify(r.json));
  }
  const fin = (await s.exams()).find(e => e.id === exam.id);
  console.log('FINAL', JSON.stringify({ id: fin.id, slug: fin.slug, status: fin.status, pdfCount: fin.pdfCount, recordCount: fin.recordCount }));
  if (fin.recordCount !== records.length) console.log(`WARNING: recordCount ${fin.recordCount} != ${records.length} records in file`);
} finally {
  await s.browser.close();
}
