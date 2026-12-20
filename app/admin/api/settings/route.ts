/** POST /api/settings (setup.cbtrank.com) — save live website settings (admin session required). */
import { NextResponse } from 'next/server';
import { cleanSiteSettings, getSiteSettings, saveSiteSettings, SITE_SETTING_KEYS, type SiteSettingKey } from '../../_lib/settings';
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
    // The two newer switches are read as checkboxes only when the form that has them was used
    // (hidden marker). A form opened before they existed keeps their CURRENT saved values, so it
    // can never switch every ad OFF (or back ON) by accident.
    if (fd.get('cbt_ads_form_v2') === '1') {
      raw.cbt_site_ads_master = fd.get('cbt_site_ads_master') ? '1' : '0';
      raw.cbt_results_ads_enabled = fd.get('cbt_results_ads_enabled') ? '1' : '0';
    } else {
      const current = await getSiteSettings();
      raw.cbt_site_ads_master = current.cbt_site_ads_master;
      raw.cbt_results_ads_enabled = current.cbt_results_ads_enabled;
    }
    await saveSiteSettings(cleanSiteSettings(raw));
    refreshPublic(['/']);
    const to = '/admin/settings?msg=updated';
    return wantsJson(req) ? NextResponse.json({ ok: true, redirect: hostPath(req, to) }) : back(req, to);
  } catch (e) {
    return wantsJson(req) ? NextResponse.json({ error: errMsg(e) }, { status: 400 })
      : back(req, `/admin/settings?error=${encodeURIComponent(errMsg(e))}`);
  }
}
