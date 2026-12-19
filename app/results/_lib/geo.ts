/**
 * Row-location ("bbox") support for result records.
 *
 * Adds ONE nullable-style column `bbox_json` to `result_records` (additive ALTER, never drops
 * or rewrites anything). It holds the candidate row's position on its PDF page as fractions
 * of the page size (0..1), so the public viewer can draw the yellow highlight at any zoom:
 *   {"x":0.06,"y":0.412,"w":0.88,"h":0.018}
 * Records imported earlier (AI / CSV) simply have '' and show the page without a box.
 */
import type { D1DatabaseLike } from './db';

export interface RowBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

let geoReady = false;

export async function ensureResultsGeoSchema(db: D1DatabaseLike): Promise<void> {
  if (geoReady) return;
  try {
    const info = await db.prepare('PRAGMA table_info(result_records)').all();
    const cols = new Set((info.results || []).map(r => String(r.name || '')));
    if (cols.size > 0 && !cols.has('bbox_json')) {
      await db.prepare("ALTER TABLE result_records ADD COLUMN bbox_json TEXT NOT NULL DEFAULT ''").run();
    }
    geoReady = cols.size > 0;
  } catch {
    /* a concurrent request may have added it already — next call re-checks */
  }
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Validate + normalise a box coming from the admin parser. Returns '' when unusable. */
export function serializeRowBox(raw: unknown): string {
  if (!raw || typeof raw !== 'object') return '';
  const b = raw as Record<string, unknown>;
  const x = Number(b.x), y = Number(b.y), w = Number(b.w), h = Number(b.h);
  if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) return '';
  const box: RowBox = {
    x: +clamp01(x).toFixed(5),
    y: +clamp01(y).toFixed(5),
    w: +clamp01(w).toFixed(5),
    h: +clamp01(h).toFixed(5),
  };
  return JSON.stringify(box);
}

export function parseRowBox(raw: unknown): RowBox | null {
  if (!raw) return null;
  try {
    const b = JSON.parse(String(raw)) as Record<string, unknown>;
    const x = Number(b.x), y = Number(b.y), w = Number(b.w), h = Number(b.h);
    if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) return null;
    return { x, y, w, h };
  } catch {
    return null;
  }
}
