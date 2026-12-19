// STEP 8 — Test like a student on the PUBLIC site: API search for given rolls, an unknown roll,
// then a real browser (phone + desktop) that searches, waits for the PDF page and the yellow box,
// and saves screenshots. Google ad / analytics scripts are BLOCKED so tests never create ad traffic.
// Usage: node 22-public-check.mjs <siteOrigin> <slug> <records.json> <outdir> <roll1> [roll2 ...]
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { findChrome } from './lib.mjs';

const [site, slug, recPath, outdir, ...rolls] = process.argv.slice(2);
if (!rolls.length) { console.error('Usage: node 22-public-check.mjs <site> <slug> <records.json> <outdir> <roll> [...]'); process.exit(1); }
fs.mkdirSync(outdir, { recursive: true });
const recs = JSON.parse(fs.readFileSync(recPath));
const search = async roll => (await (await fetch(`${site}/api/results/search`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ examSlug: slug, rollNumber: roll }) })).json());
let fails = 0;
for (const roll of rolls) {
  const j = await search(roll);
  const m = j.matches?.[0] || {};
  const exp = recs.find(x => x.roll_number === roll);
  const ok = exp && m.candidateName === (exp.candidate_name || '') && m.pageNumber === exp.page_number && !!m.rowBox && !!m.highlightPdfUrl && !('dob' in m);
  if (!ok) fails++;
  console.log(ok ? 'OK ' : 'BAD', roll, m.candidateName || '', 'page', m.pageNumber, m.category || '', m.rankOrMerit || '', 'dob' in m ? 'DOB-LEAK!' : '');
}
const nf = await search('000000000000');
console.log('unknown roll ->', nf.matches?.length ?? nf.error, 'matches (must be 0)');
const b = await chromium.launch({ executablePath: findChrome() });
for (const [tag, vp, mobile] of [['mobile', { width: 390, height: 844 }, true], ['desktop', { width: 1280, height: 900 }, false]]) {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });
  await ctx.route(/googlesyndication|doubleclick|googletagmanager|google-analytics|fundingchoices|adservice|monetag/, r => r.abort());
  const p = await ctx.newPage();
  await p.goto(`${site}/results/${slug}`, { waitUntil: 'load' });
  await p.waitForTimeout(800); // let React hydrate before typing (otherwise the form does not search)
  await p.fill('#cbt-res-roll', rolls[0]);
  await p.click('button.cbt-cred-submit');
  await p.waitForSelector('.cbt-pdfhl-box', { state: 'attached', timeout: 120000 });
  await p.waitForTimeout(1500);
  const f = path.join(outdir, `${tag}-${rolls[0]}.png`);
  await p.locator('.cbt-match-card').first().screenshot({ path: f });
  console.log(tag, 'viewer OK ->', f);
  await ctx.close();
}
await b.close();
process.exit(fails ? 1 : 0);
