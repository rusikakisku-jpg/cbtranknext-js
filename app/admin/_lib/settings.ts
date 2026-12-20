/**
 * Live website settings managed from the admin Settings page.
 *
 * Stored as key/value rows in the EXISTING D1 `settings` table (the same table
 * api.cbtrank.com/settings already returns), using NEW keys prefixed `cbt_` so no
 * legacy key is ever changed. Every key has a default equal to the website's current
 * behaviour, so nothing on the site changes until a setting is saved.
 * The public site reads them client-side via app/components/SiteLiveSettings.tsx.
 */
import { d1All, d1Batch, getTableColumns, hasColumn, nextId, resolveColumnName, syncSequence } from './db';

export const SITE_SETTING_DEFAULTS = {
  cbt_ads_enabled: '1',
  cbt_typing_ads_enabled: '0',
  /** Master switch for the whole website: '0' = no ads anywhere (main, /results, /typing). */
  cbt_site_ads_master: '1',
  /** Ads on the /results pages (before this key existed they followed cbt_ads_enabled = ON). */
  cbt_results_ads_enabled: '1',
} as const;

export type SiteSettingKey = keyof typeof SITE_SETTING_DEFAULTS;
export type SiteSettings = Record<SiteSettingKey, string>;
export const SITE_SETTING_KEYS = Object.keys(SITE_SETTING_DEFAULTS) as SiteSettingKey[];

export async function getSiteSettings(): Promise<SiteSettings> {
  const out: SiteSettings = { ...SITE_SETTING_DEFAULTS };
  const cols = await getTableColumns('settings');
  const keyCol = resolveColumnName(cols, 'setting_key', ['key', 'name']);
  const valCol = resolveColumnName(cols, 'setting_value', ['value']);
  const rows = await d1All<Record<string, unknown>>(
    `SELECT ${keyCol} AS setting_key, ${valCol} AS setting_value FROM settings WHERE ${keyCol} IN (${SITE_SETTING_KEYS.map(() => '?').join(', ')})`,
    SITE_SETTING_KEYS
  );
  for (const r of rows) {
    const key = String(r.setting_key ?? '');
    if ((SITE_SETTING_KEYS as string[]).includes(key)) out[key as SiteSettingKey] = String(r.setting_value ?? '');
  }
  return out;
}

/** Validate + normalise submitted values (never trusts the browser). */
export function cleanSiteSettings(input: Partial<Record<SiteSettingKey, string>>): SiteSettings {
  return {
    cbt_ads_enabled: input.cbt_ads_enabled === '0' ? '0' : '1',
    cbt_typing_ads_enabled: input.cbt_typing_ads_enabled === '1' ? '1' : '0',
    cbt_site_ads_master: input.cbt_site_ads_master === '0' ? '0' : '1',
    cbt_results_ads_enabled: input.cbt_results_ads_enabled === '0' ? '0' : '1',
  };
}

/** Upsert only our own `cbt_` keys — every other row of the settings table is left untouched. */
export async function saveSiteSettings(values: SiteSettings): Promise<void> {
  const cols = await getTableColumns('settings');
  const keyCol = resolveColumnName(cols, 'setting_key', ['key', 'name']);
  const valCol = resolveColumnName(cols, 'setting_value', ['value']);
  const existing = await d1All<Record<string, unknown>>(
    `SELECT ${keyCol} AS setting_key FROM settings WHERE ${keyCol} IN (${SITE_SETTING_KEYS.map(() => '?').join(', ')})`,
    SITE_SETTING_KEYS
  );
  const have = new Set(existing.map(r => String(r.setting_key ?? '')));
  const missing = SITE_SETTING_KEYS.filter(k => !have.has(k));
  const includeId = cols.length === 0 || hasColumn(cols, 'id');
  let nextInsertId = missing.length > 0 && includeId ? await nextId('settings') : 0;
  const now = new Date().toISOString();

  const writes = SITE_SETTING_KEYS.map(k => {
    if (have.has(k)) {
      const sets = [`${valCol} = ?`];
      const params: unknown[] = [values[k]];
      if (cols.length > 0 && hasColumn(cols, 'updated_at')) {
        sets.push(`${resolveColumnName(cols, 'updated_at')} = ?`);
        params.push(now);
      }
      params.push(k);
      return { sql: `UPDATE settings SET ${sets.join(', ')} WHERE ${keyCol} = ?`, params };
    }

    const names: string[] = [];
    const params: unknown[] = [];
    if (includeId) {
      names.push(resolveColumnName(cols, 'id'));
      params.push(nextInsertId++);
    }
    names.push(keyCol, valCol);
    params.push(k, values[k]);
    if (cols.length > 0 && hasColumn(cols, 'created_at')) {
      names.push(resolveColumnName(cols, 'created_at'));
      params.push(now);
    }
    if (cols.length > 0 && hasColumn(cols, 'updated_at')) {
      names.push(resolveColumnName(cols, 'updated_at'));
      params.push(now);
    }
    return {
      sql: `INSERT INTO settings (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`,
      params,
    };
  });

  await d1Batch(writes); // one round-trip, atomic
  if (missing.length > 0 && includeId) {
    await syncSequence('settings', nextInsertId - 1);
  }
}
