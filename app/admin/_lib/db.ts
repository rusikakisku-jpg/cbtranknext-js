/**
 * Thin D1 helpers + schema-tolerant column resolution, ported 1:1 from the existing
 * CBTRank CRUD workers (worker-exams-crud / worker-blogs-crud) so the admin panel writes
 * data in exactly the same shape the live site already reads.
 * NOTE: the admin panel never runs CREATE/ALTER TABLE — it never changes the DB schema.
 */
import { getD1 } from './env';

export class AdminDbError extends Error {}

function db() {
  const d = getD1();
  if (!d) {
    throw new AdminDbError(
      "Cloudflare D1 binding 'DB' is not available. Add it in wrangler.toml ([[d1_databases]] binding = \"DB\") and redeploy."
    );
  }
  return d;
}

export async function d1All<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  const stmt = params.length ? db().prepare(sql).bind(...params) : db().prepare(sql);
  const res = await stmt.all();
  return ((res && res.results) || []) as T[];
}

export async function d1Run(sql: string, params: unknown[] = []): Promise<void> {
  const stmt = params.length ? db().prepare(sql).bind(...params) : db().prepare(sql);
  await stmt.run();
}

/** Several statements in ONE database round-trip (atomic). Falls back to sequential. */
export async function d1Batch(list: { sql: string; params?: unknown[] }[]): Promise<Record<string, unknown>[][]> {
  const d = db();
  const stmts = list.map(q => (q.params && q.params.length ? d.prepare(q.sql).bind(...q.params) : d.prepare(q.sql)));
  if (typeof d.batch === 'function') {
    const res = await d.batch(stmts);
    return res.map(r => (r && r.results) || []);
  }
  const out: Record<string, unknown>[][] = [];
  for (const st of stmts) out.push(((await st.all()).results || []) as Record<string, unknown>[]);
  return out;
}

/* Table columns rarely change → cache per worker instance for 10 minutes
   (saves one database round-trip on almost every admin request). */
const COLS_TTL_MS = 10 * 60 * 1000;
const colsCache = new Map<string, { cols: string[]; at: number }>();

export type AdminTableName = 'exams' | 'blogs' | 'settings';

export async function getTableColumns(table: AdminTableName): Promise<string[]> {
  const hit = colsCache.get(table);
  if (hit && Date.now() - hit.at < COLS_TTL_MS) return hit.cols;
  try {
    const info = await d1All<{ name: string }>(`PRAGMA table_info(${table})`);
    const cols = info.map(c => c.name);
    if (cols.length) colsCache.set(table, { cols, at: Date.now() });
    return cols;
  } catch {
    return [];
  }
}

export function hasColumn(cols: string[], name: string, aliases: string[] = []): boolean {
  if (!Array.isArray(cols) || cols.length === 0) return true;
  const targets = [name, ...aliases].map(s => s.toLowerCase());
  return cols.some(c => targets.includes(String(c).toLowerCase()));
}

export function resolveColumnName(cols: string[], primary: string, aliases: string[] = []): string {
  if (!Array.isArray(cols) || cols.length === 0) return primary;
  const targets = [primary, ...aliases].map(s => s.toLowerCase());
  for (const t of targets) for (const c of cols) if (String(c).toLowerCase() === t) return c;
  return primary;
}

export function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/** Keep the AUTOINCREMENT sequence in sync after an explicit-id insert (same as the workers). */
export async function syncSequence(table: AdminTableName, id: number): Promise<void> {
  try {
    await d1Run(
      `INSERT OR REPLACE INTO sqlite_sequence (name, seq) VALUES ('${table}', MAX(COALESCE((SELECT seq FROM sqlite_sequence WHERE name = '${table}'), 0), ?))`,
      [id]
    );
  } catch {
    /* sqlite_sequence may not exist — safe to ignore */
  }
}

export async function nextId(table: AdminTableName): Promise<number> {
  try {
    const r = await d1All<{ max_id: number | string | null }>(`SELECT COALESCE(MAX(id), 0) AS max_id FROM ${table}`);
    const n = parseInt(String(r[0]?.max_id ?? 0), 10) + 1;
    return Number.isFinite(n) && n > 0 ? n : 1;
  } catch {
    return Date.now();
  }
}

/**
 * Edit-safety: if a submitted value means the same thing as what is already stored
 * (only formatting differs — CRLF vs LF, surrounding spaces, JSON spacing), keep the
 * stored value byte-for-byte. Saving a form without changes therefore never rewrites data.
 */
export function keepIfUnchanged(stored: unknown, next: unknown): unknown {
  if (stored === null || stored === undefined) return next;
  if (typeof stored === 'number' || typeof next === 'number') {
    return Number(stored) === Number(next) && String(stored).trim() !== '' ? stored : next;
  }
  const a = String(stored).replace(/\r\n?/g, '\n').trim();
  const b = String(next).replace(/\r\n?/g, '\n').trim();
  if (a === b) return stored;
  if ((a.startsWith('[') || a.startsWith('{')) && (b.startsWith('[') || b.startsWith('{'))) {
    try { if (JSON.stringify(JSON.parse(a)) === JSON.stringify(JSON.parse(b))) return stored; } catch { /* not JSON */ }
  }
  return next;
}
