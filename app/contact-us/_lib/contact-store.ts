/**
 * Contact-form messages in Cloudflare D1 (binding "DB").
 * Uses its OWN table `contact_messages` (created on first use with CREATE TABLE IF NOT EXISTS);
 * no existing table is read or changed.
 *
 * Privacy: only the message the visitor typed, the page it was sent from, the browser name and a
 * one-way hash of the IP (for spam limits) are stored — never the raw IP.
 */
import { getRequestContext } from '@cloudflare/next-on-pages';

interface D1Stmt {
  bind: (...v: unknown[]) => D1Stmt;
  all: () => Promise<{ results?: Record<string, unknown>[] }>;
  run: () => Promise<{ meta?: { last_row_id?: number; changes?: number } }>;
}
interface D1Like {
  prepare: (sql: string) => D1Stmt;
  batch?: (s: D1Stmt[]) => Promise<unknown>;
}

export const CONTACT_STATUSES = ['new', 'read', 'replied', 'spam'] as const;
export type ContactStatus = (typeof CONTACT_STATUSES)[number];

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  pageUrl: string;
  userAgent: string;
  country: string;
  status: ContactStatus;
  emailStatus: string;
  emailNote: string;
  createdAt: string;
  updatedAt: string;
}

export function contactEnv(): Record<string, unknown> {
  try {
    return (getRequestContext().env as unknown as Record<string, unknown>) || {};
  } catch {
    return {};
  }
}

export function pickContactEnv(key: string): string {
  const v = contactEnv()[key] ?? process.env[key];
  return typeof v === 'string' ? v.trim() : '';
}

export function contactDb(): D1Like {
  const d = contactEnv().DB as D1Like | undefined;
  if (!d || typeof d.prepare !== 'function') throw new Error('Cloudflare D1 binding "DB" is not available.');
  return d;
}

let schemaReady = false;
export async function ensureContactSchema(db: D1Like): Promise<void> {
  if (schemaReady) return;
  const sql = [
    `CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL,
      page_url TEXT NOT NULL DEFAULT '',
      user_agent TEXT NOT NULL DEFAULT '',
      country TEXT NOT NULL DEFAULT '',
      ip_hash TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'new',
      email_status TEXT NOT NULL DEFAULT 'pending',
      email_note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_contact_messages_status ON contact_messages(status, id DESC)`,
    `CREATE INDEX IF NOT EXISTS idx_contact_messages_ip ON contact_messages(ip_hash, created_at)`,
  ];
  if (typeof db.batch === 'function') await db.batch(sql.map(s => db.prepare(s)));
  else for (const s of sql) await db.prepare(s).run();
  schemaReady = true;
}

const str = (v: unknown) => String(v ?? '');
export function mapContact(r: Record<string, unknown>): ContactMessage {
  const st = str(r.status) as ContactStatus;
  return {
    id: Number(r.id || 0),
    name: str(r.name),
    email: str(r.email),
    subject: str(r.subject),
    message: str(r.message),
    pageUrl: str(r.page_url),
    userAgent: str(r.user_agent),
    country: str(r.country),
    status: (CONTACT_STATUSES as readonly string[]).includes(st) ? st : 'new',
    emailStatus: str(r.email_status),
    emailNote: str(r.email_note),
    createdAt: str(r.created_at),
    updatedAt: str(r.updated_at),
  };
}

export async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function insertContact(input: {
  name: string; email: string; subject: string; message: string;
  pageUrl: string; userAgent: string; country: string; ipHash: string;
}): Promise<number> {
  const db = contactDb();
  await ensureContactSchema(db);
  const now = new Date().toISOString();
  const res = await db
    .prepare(
      `INSERT INTO contact_messages (name, email, subject, message, page_url, user_agent, country, ip_hash, status, email_status, email_note, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new', 'pending', '', ?, ?)`
    )
    .bind(input.name, input.email, input.subject, input.message, input.pageUrl, input.userAgent, input.country, input.ipHash, now, now)
    .run();
  return Number(res.meta?.last_row_id || 0);
}

/** Messages from the same (hashed) IP in the last `minutes` — used for spam limits. */
export async function recentFromIp(ipHash: string, minutes: number): Promise<number> {
  const db = contactDb();
  await ensureContactSchema(db);
  const since = new Date(Date.now() - minutes * 60_000).toISOString();
  const r = await db.prepare('SELECT COUNT(*) AS c FROM contact_messages WHERE ip_hash = ? AND created_at >= ?').bind(ipHash, since).all();
  return Number(r.results?.[0]?.c || 0);
}

export async function setEmailResult(id: number, status: 'sent' | 'failed' | 'skipped', note: string): Promise<void> {
  const db = contactDb();
  await db
    .prepare('UPDATE contact_messages SET email_status = ?, email_note = ?, updated_at = ? WHERE id = ?')
    .bind(status, note.slice(0, 300), new Date().toISOString(), id)
    .run();
}

export async function getContact(id: number): Promise<ContactMessage | null> {
  const db = contactDb();
  await ensureContactSchema(db);
  const r = await db.prepare('SELECT * FROM contact_messages WHERE id = ? LIMIT 1').bind(id).all();
  return r.results?.[0] ? mapContact(r.results[0]) : null;
}

export async function listContacts(opts: { status?: string; q?: string; page?: number; perPage?: number }): Promise<{
  messages: ContactMessage[]; total: number; page: number; totalPages: number; counts: Record<string, number>;
}> {
  const db = contactDb();
  await ensureContactSchema(db);
  const perPage = Math.min(100, Math.max(5, opts.perPage || 20));
  const where: string[] = [];
  const params: unknown[] = [];
  if (opts.status && (CONTACT_STATUSES as readonly string[]).includes(opts.status)) {
    where.push('status = ?');
    params.push(opts.status);
  }
  const q = (opts.q || '').trim().slice(0, 100);
  if (q) {
    where.push("(name LIKE ? ESCAPE '\\' OR email LIKE ? ESCAPE '\\' OR subject LIKE ? ESCAPE '\\' OR message LIKE ? ESCAPE '\\')");
    const like = `%${q.replace(/[%_]/g, m => '\\' + m)}%`;
    params.push(like, like, like, like);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const totalRes = await db.prepare(`SELECT COUNT(*) AS c FROM contact_messages ${whereSql}`).bind(...params).all();
  const total = Number(totalRes.results?.[0]?.c || 0);
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const page = Math.min(Math.max(1, opts.page || 1), totalPages);
  const rows = await db
    .prepare(`SELECT * FROM contact_messages ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`)
    .bind(...params, perPage, (page - 1) * perPage)
    .all();
  const countRes = await db.prepare('SELECT status, COUNT(*) AS c FROM contact_messages GROUP BY status').all();
  const counts: Record<string, number> = { all: 0, new: 0, read: 0, replied: 0, spam: 0 };
  for (const r of countRes.results || []) {
    counts[str(r.status)] = Number(r.c || 0);
    counts.all += Number(r.c || 0);
  }
  return { messages: (rows.results || []).map(mapContact), total, page, totalPages, counts };
}

export async function setContactStatus(id: number, status: ContactStatus): Promise<void> {
  const db = contactDb();
  await ensureContactSchema(db);
  await db.prepare('UPDATE contact_messages SET status = ?, updated_at = ? WHERE id = ?').bind(status, new Date().toISOString(), id).run();
}

export async function markAllRead(): Promise<number> {
  const db = contactDb();
  await ensureContactSchema(db);
  const r = await db.prepare("UPDATE contact_messages SET status = 'read', updated_at = ? WHERE status = 'new'").bind(new Date().toISOString()).run();
  return Number(r.meta?.changes || 0);
}

export async function deleteContact(id: number): Promise<void> {
  const db = contactDb();
  await ensureContactSchema(db);
  await db.prepare('DELETE FROM contact_messages WHERE id = ?').bind(id).run();
}
