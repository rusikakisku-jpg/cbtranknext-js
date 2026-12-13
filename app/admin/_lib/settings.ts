/**
 * Live website settings managed from the admin Settings page.
 *
 * Stored as key/value rows in the EXISTING D1 `settings` table (the same table
 * api.cbtrank.com/settings already returns), using NEW keys prefixed `cbt_` so no
 * legacy key is ever changed. Every key has a default equal to the website's current
 * behaviour, so nothing on the site changes until a setting is saved.
 * The public site reads them client-side via app/components/SiteLiveSettings.tsx.
 */
import { d1All, d1Batch } from './db';

export const SITE_SETTING_DEFAULTS = {
  cbt_ads_enabled: '1',
} as const;

export type SiteSettingKey = keyof typeof SITE_SETTING_DEFAULTS;
export type SiteSettings = Record<SiteSettingKey, string>;
export const SITE_SETTING_KEYS = Object.keys(SITE_SETTING_DEFAULTS) as SiteSettingKey[];

export async function getSiteSettings(): Promise<SiteSettings> {
  const out: SiteSettings = { ...SITE_SETTING_DEFAULTS };
  const rows = await d1All<{ setting_key: string; setting_value: unknown }>(
    `SELECT setting_key, setting_value FROM settings WHERE setting_key IN (${SITE_SETTING_KEYS.map(() => '?').join(', ')})`,
    SITE_SETTING_KEYS
  );
  for (const r of rows) {
    if ((SITE_SETTING_KEYS as string[]).includes(r.setting_key)) out[r.setting_key as SiteSettingKey] = String(r.setting_value ?? '');
  }
  return out;
}

/** Validate + normalise submitted values (never trusts the browser). */
export function cleanSiteSettings(input: Partial<Record<SiteSettingKey, string>>): SiteSettings {
  return { cbt_ads_enabled: input.cbt_ads_enabled === '0' ? '0' : '1' };
}

/** Upsert only our own `cbt_` keys — every other row of the settings table is left untouched. */
export async function saveSiteSettings(values: SiteSettings): Promise<void> {
  const existing = await d1All<{ setting_key: string }>(
    `SELECT setting_key FROM settings WHERE setting_key IN (${SITE_SETTING_KEYS.map(() => '?').join(', ')})`,
    SITE_SETTING_KEYS
  );
  const have = new Set(existing.map(r => r.setting_key));
  const writes = SITE_SETTING_KEYS.map(k => (have.has(k)
    ? { sql: 'UPDATE settings SET setting_value = ? WHERE setting_key = ?', params: [values[k], k] }
    : { sql: 'INSERT INTO settings (setting_key, setting_value) VALUES (?, ?)', params: [k, values[k]] }));
  await d1Batch(writes); // one round-trip, atomic
}
