// Responsive audit of a result page AFTER a search, at many screen widths (ads blocked).
// Usage: node 23-responsive-audit.mjs <siteOrigin> <slug> <roll> <outdir>   [WIDTHS=320,360,...]
// Prints per width: page overflow (must be 0), viewer width, PDF canvas size, detail-grid columns.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { findChrome } from './lib.mjs';

const [BASE, SLUG, ROLL, OUT] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const widths = (process.env.WIDTHS || '320,360,375,390,414,480,600,768,820,1024,1280,1440,1920').split(',').map(Number);
const b = await chromium.launch({ executablePath: findChrome() });
for (const w of widths) {
  const ctx = await b.newContext({ viewport: { width: w, height: w < 700 ? 800 : 900 }, deviceScaleFactor: w < 700 ? 2 : 1, isMobile: w < 700, hasTouch: w < 700 });
  await ctx.route(/googlesyndication|doubleclick|googletagmanager|google-analytics|fundingchoices|adservice|monetag/, r => r.abort());
  const p = await ctx.newPage();
  await p.goto(`${BASE}/results/${SLUG}`, { waitUntil: 'load' });
  await p.waitForTimeout(800);
  await p.fill('#cbt-res-roll', ROLL);
  await p.click('button.cbt-cred-submit');
  await p.waitForSelector('.cbt-pdfhl-box', { state: 'attached', timeout: 120000 });
  await p.waitForTimeout(1200);
  const m = await p.evaluate(() => {
    const W = window.innerWidth;
    let over = 0;
    for (const el of document.querySelectorAll('main *')) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || el.closest('.cbt-pdfhl-scroll')) continue;
      if (r.right > W + 1 || r.left < -1) over++;
    }
    const c = document.querySelector('.cbt-pdfhl canvas')?.getBoundingClientRect();
    const v = document.querySelector('.cbt-pdfhl')?.getBoundingClientRect();
    const g = document.querySelector('.cbt-match-grid');
    return { docWidth: document.documentElement.scrollWidth, W, overflowingElements: over, viewerWidth: Math.round(v?.width || 0), canvas: c ? `${Math.round(c.width)}x${Math.round(c.height)}` : null, gridCols: g ? getComputedStyle(g).gridTemplateColumns.split(' ').length : 0 };
  });
  console.log(w, JSON.stringify(m));
  await p.locator('.cbt-cred-body').screenshot({ path: path.join(OUT, `w${w}.png`) });
  await ctx.close();
}
await b.close();
