/** POST /api/settings (setup.cbtrank.com) — save live website settings (admin session required). */
import { NextResponse } from 'next/server';
import { cleanSiteSettings, saveSiteSettings, SITE_SETTING_KEYS, type SiteSettingKey } from '../../_lib/settings';
import { guard, back, hostPath, wantsJson, refreshPublic, errMsg, field } from '../../_lib/http';

export const runtime = 'edge';

export async function POST(req: Request) {
  const denied = await guard(req); if (denied) return denied;
  const fd = await req.formData();
  const raw: Partial<Record<SiteSettingKey, string>> = {};
  for (const k of SITE_SETTING_KEYS) raw[k] = field(fd, k);
  // checkboxes are only sent when ticked
  raw.cbt_ads_enabled = fd.get('cbt_ads_enabled') ? '1' : '0';
  raw.cbt_typing_ads_enabled = fd.get('cbt_typing_ads_enabled') ? '1' : '0';
  try {
    await saveSiteSettings(cleanSiteSettings(raw));
    refreshPublic(['/']);
    const to = '/admin/settings?msg=updated';
    return wantsJson(req) ? NextResponse.json({ ok: true, redirect: hostPath(req, to) }) : back(req, to);
  } catch (e) {
    return wantsJson(req) ? NextResponse.json({ error: errMsg(e) }, { status: 400 })
      : back(req, `/admin/settings?error=${encodeURIComponent(errMsg(e))}`);
  }
}
