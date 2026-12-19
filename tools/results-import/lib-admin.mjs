// Admin-console session for the import scripts (browser login, then same-origin fetch()).
// Environment:
//   ADMIN_ORIGIN  https://<admin subdomain>  (see app/admin/_lib/host.ts)   | local: http://localhost:8811
//   ADMIN_PREFIX  ''  on the admin subdomain                                 | local: /admin
//   CBT_USER / CBT_PASS  admin login (NEVER write them into files or commits)
import { chromium } from 'playwright-core';
import { findChrome } from './lib.mjs';

export async function adminSession() {
  const origin = process.env.ADMIN_ORIGIN;
  const prefix = process.env.ADMIN_PREFIX ?? '';
  if (!origin || !process.env.CBT_USER || !process.env.CBT_PASS) {
    throw new Error('Set ADMIN_ORIGIN, ADMIN_PREFIX (\'\' live, /admin local), CBT_USER, CBT_PASS');
  }
  const browser = await chromium.launch({ executablePath: findChrome() });
  const page = await (await browser.newContext()).newPage();
  await page.goto(`${origin}${prefix}/login`, { waitUntil: 'domcontentloaded' });
  await page.fill('#username', process.env.CBT_USER);
  await page.fill('#password', process.env.CBT_PASS);
  await Promise.all([page.waitForURL(u => !u.toString().includes('/login'), { timeout: 45000 }).catch(() => {}), page.click('button[type=submit]')]);
  if (page.url().includes('/login')) { await browser.close(); throw new Error('LOGIN FAILED (wrong credentials or host)'); }
  const api = p => `${prefix}/api/${p}`;
  const getJson = url => page.evaluate(async u => (await (await fetch(u, { cache: 'no-store', headers: { Accept: 'application/json' } })).json()), url);
  const post = (url, body) => page.evaluate(async ({ url, body }) => {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) });
    return { status: r.status, json: await r.json().catch(() => ({})) };
  }, { url, body });
  const exams = async () => (await getJson(api('results'))).exams || [];
  const examDetail = (id, q = '') => getJson(`${api('results')}?examId=${id}${q ? `&q=${encodeURIComponent(q)}` : ''}`);
  return { browser, page, api, getJson, post, exams, examDetail };
}
