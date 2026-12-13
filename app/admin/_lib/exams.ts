/**
 * Exams data access for the admin panel — same rules as the LIVE exams worker
 * (worker-exams-crud, version with sequence / answer-key date / cron):
 *  - Only ONE exam can be "Set on Top"; setting it forces Visible + Latest + status 'active'
 *    and gives it a Latest serial number (keeps an existing one).
 *  - Latest ON  → Visible + status 'active' + next serial (MAX(sequence)+1).  Latest OFF → serial 0.
 *  - Visible ON → status 'active'.  Visible OFF → Latest OFF, serial 0, status 'completed'
 *    if the last exam date is before today (IST) else 'upcoming'.
 *  - Latest exams carry serial 1, 2, 3 … (reorderable); every non-latest exam has serial 0.
 *  - "Cron": upcoming exams whose last exam date has passed (IST) become Active + Visible + Latest.
 *  - location_id stored as JSON array string, custom_fields as JSON string.
 *  - marks columns resolved across schema variants (marks_right / positive_marks …).
 * Columns that do not exist in the live table (e.g. sequence) are simply skipped.
 */
import {
  d1All, d1Batch, getTableColumns, hasColumn, resolveColumnName, slugify, syncSequence, keepIfUnchanged,
} from './db';

export type ExamRow = Record<string, unknown> & { id: number; title: string; slug: string };

export const EXAM_STATUSES = ['upcoming', 'active', 'completed'] as const;
export const EXAM_TOGGLE_FIELDS = ['is_visible', 'is_latest', 'set_on_top'] as const;
export type ExamToggleField = (typeof EXAM_TOGGLE_FIELDS)[number];

const RIGHT_ALIASES = ['mark_right', 'positive_marks', 'right_marks'];
const WRONG_ALIASES = ['mark_wrong', 'negative_marks', 'wrong_marks'];

export function normalizeLocationId(loc: unknown): string {
  if (!loc) return '["All India"]';
  if (Array.isArray(loc)) return JSON.stringify(loc);
  if (typeof loc === 'string') {
    const t = loc.trim();
    if (!t) return '["All India"]';
    if (t.startsWith('[') && t.endsWith(']')) {
      try { JSON.parse(t); return t; } catch { /* fall through */ }
    }
    const parts = t.split(',').map(s => s.trim()).filter(Boolean);
    return JSON.stringify(parts.length > 1 ? parts : [t]);
  }
  return JSON.stringify([String(loc)]);
}

export function normalizeCustomFields(val: unknown): string {
  if (!val) return '[]';
  if (Array.isArray(val)) return JSON.stringify(val);
  if (typeof val === 'object') return JSON.stringify([val]);
  if (typeof val === 'string') {
    const t = val.trim();
    if (!t || t === '[]' || t === '{}') return '[]';
    let parsed: unknown;
    try { parsed = JSON.parse(t); } catch { throw new Error('Custom Parameters must be valid JSON (or leave it empty).'); }
    if (!Array.isArray(parsed)) {
      if (parsed && typeof parsed === 'object') parsed = [parsed];
      else throw new Error('Custom Parameters must be a JSON array of field objects.');
    }
    return JSON.stringify(parsed);
  }
  return '[]';
}

/** Human-friendly location text for the form: '["Odisha","Bihar"]' -> 'Odisha, Bihar' */
export function locationToText(raw: unknown): string {
  if (Array.isArray(raw)) return raw.join(', ');
  if (typeof raw === 'string') {
    try { const p = JSON.parse(raw); if (Array.isArray(p)) return p.join(', '); } catch { /* plain */ }
    return raw;
  }
  return '';
}

export function marksRightOf(row: Record<string, unknown>): unknown {
  return row.marks_right ?? row.mark_right ?? row.positive_marks ?? row.right_marks ?? '';
}
export function marksWrongOf(row: Record<string, unknown>): unknown {
  return row.marks_wrong ?? row.mark_wrong ?? row.negative_marks ?? row.wrong_marks ?? '';
}

/* ───────────── dates (IST, same parsing as the worker) ───────────── */
export function parseExamDate(str: unknown): number | null {
  if (!str || typeof str !== 'string') return null;
  const s = str.trim();
  if (!s) return null;
  if (/^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}$/.test(s)) {
    const [y, m, d] = s.split(/[-/.]/).map(n => parseInt(n, 10));
    const t = Date.UTC(y, m - 1, d); return isNaN(t) ? null : t;
  }
  if (/^\d{1,2}[-/.]\d{1,2}[-/.]\d{4}$/.test(s)) {
    const [d, m, y] = s.split(/[-/.]/).map(n => parseInt(n, 10));
    const t = Date.UTC(y, m - 1, d); return isNaN(t) ? null : t;
  }
  const p = Date.parse(s); return isNaN(p) ? null : p;
}
function istToday() {
  const ist = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  const todayStr = ist.toISOString().slice(0, 10);
  const [y, m, d] = todayStr.split('-').map(Number);
  return { todayStr, todayStartUtc: Date.UTC(y, m - 1, d), nowIstIso: ist.toISOString() };
}
export function statusOnHide(lastExamDate: unknown): 'completed' | 'upcoming' {
  const ts = parseExamDate(lastExamDate);
  return ts !== null && ts < istToday().todayStartUtc ? 'completed' : 'upcoming';
}

/* ───────────── list / read ───────────── */
async function hasSequence(): Promise<boolean> {
  const cols = await getTableColumns('exams');
  return cols.length === 0 || hasColumn(cols, 'sequence');
}
export async function examOrderSql(): Promise<string> {
  return (await hasSequence())
    ? 'ORDER BY set_on_top DESC, CASE WHEN is_latest = 1 AND sequence > 0 THEN sequence ELSE 999999 END ASC, id DESC'
    : 'ORDER BY set_on_top DESC, is_latest DESC, id DESC';
}

/** List query — everything the list shows, but no long description HTML (only a has_desc flag). */
async function listColumns(): Promise<string> {
  const cols = await getTableColumns('exams');
  if (!cols.length) return '*';
  const want = ['id', 'title', 'slug', 'subtitle', 'location_id', 'location_type_id', 'is_visible', 'is_latest', 'set_on_top',
    'status', 'sequence', 'last_exam_date', 'answerkey_publish_date', 'external_exam_id', 'answerkey_login_link', 'youtube_link',
    'custom_fields', resolveColumnName(cols, 'marks_right', RIGHT_ALIASES), resolveColumnName(cols, 'marks_wrong', WRONG_ALIASES)];
  const sel = Array.from(new Set(want.filter(c => cols.includes(c))));
  if (cols.includes('description')) sel.push("CASE WHEN TRIM(COALESCE(description, '')) != '' THEN 1 ELSE 0 END AS has_desc");
  return sel.join(', ') || '*';
}

export async function listExams(search = ''): Promise<ExamRow[]> {
  const [sel, order] = await Promise.all([listColumns(), examOrderSql()]);
  const q = search.trim();
  if (q) {
    const like = `%${q}%`;
    return d1All<ExamRow>(`SELECT ${sel} FROM exams WHERE title LIKE ? OR slug LIKE ? ${order}`, [like, like]);
  }
  return d1All<ExamRow>(`SELECT ${sel} FROM exams ${order}`);
}

export async function getExam(id: number): Promise<ExamRow | null> {
  const rows = await d1All<ExamRow>('SELECT * FROM exams WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
}

export async function getExamDescription(id: number): Promise<{ title: string; description: string } | null> {
  const rows = await d1All<{ title: string; description: string }>('SELECT title, description FROM exams WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
}

export const EXAM_COUNT_SQL = 'SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN is_visible = 1 THEN 1 ELSE 0 END),0) AS visible, COALESCE(SUM(CASE WHEN is_latest = 1 THEN 1 ELSE 0 END),0) AS latest FROM exams';
export const EXAM_RECENT_SQL = 'SELECT id, title, is_visible, set_on_top FROM exams ORDER BY set_on_top DESC, is_latest DESC, id DESC LIMIT 6';

/* ───────────── create / update ───────────── */
export interface ExamInput {
  title: string; slug: string; subtitle: string;
  is_visible: boolean; is_latest: boolean; set_on_top: boolean;
  status: string; last_exam_date: string; answerkey_publish_date: string;
  location_type_id: string; location_id: string;
  marks_right: string; marks_wrong: string;
  answerkey_login_link: string; description: string;
  external_exam_id: string; youtube_link: string; custom_fields: string;
}

const MAX_SEQ_SQL = 'SELECT COALESCE(MAX(sequence), 0) AS max_seq FROM exams WHERE is_latest = 1';

function buildDataMap(input: ExamInput, cols: string[]) {
  const title = input.title.trim();
  if (!title) throw new Error('Exam title is required.');
  const slug = (input.slug.trim().toLowerCase() || slugify(title));
  if (!/^[a-z0-9_-]+$/.test(slug)) throw new Error('Slug may only contain a-z, 0-9, - and _.');

  let setOnTop = input.set_on_top ? 1 : 0;
  let isLatest = input.is_latest ? 1 : 0;
  let isVisible = input.is_visible ? 1 : 0;
  if (setOnTop === 1) { isVisible = 1; isLatest = 1; } else if (isLatest === 1) { isVisible = 1; }

  const rawStatus = input.status.trim().toLowerCase();
  const status = (EXAM_STATUSES as readonly string[]).includes(rawStatus) ? rawStatus : 'upcoming';

  let marksRight = 1.0;
  if (input.marks_right.trim() !== '') { const p = parseFloat(input.marks_right); if (!isNaN(p)) marksRight = p; }
  let marksWrong = 0.25;
  if (input.marks_wrong.trim() !== '') { const p = parseFloat(input.marks_wrong); if (!isNaN(p)) marksWrong = Math.abs(p); }

  const rightCol = resolveColumnName(cols, 'marks_right', RIGHT_ALIASES);
  const wrongCol = resolveColumnName(cols, 'marks_wrong', WRONG_ALIASES);

  const data: Record<string, unknown> = {
    title, subtitle: input.subtitle.trim(), slug,
    is_latest: isLatest, is_visible: isVisible, set_on_top: setOnTop,
    status, last_exam_date: input.last_exam_date.trim(), answerkey_publish_date: input.answerkey_publish_date.trim(),
    location_type_id: input.location_type_id.trim() || 'States/UT',
    location_id: normalizeLocationId(input.location_id),
    [rightCol]: marksRight, [wrongCol]: marksWrong,
    answerkey_login_link: input.answerkey_login_link.trim(),
    description: input.description.trim(),
    external_exam_id: input.external_exam_id.trim(),
    youtube_link: input.youtube_link.trim(),
    custom_fields: normalizeCustomFields(input.custom_fields),
  };
  return { data, slug, setOnTop, isLatest };
}

export async function createExam(input: ExamInput): Promise<number> {
  const cols = await getTableColumns('exams');
  const seqCol = cols.length === 0 || hasColumn(cols, 'sequence');
  const { data, slug, setOnTop, isLatest } = buildDataMap(input, cols);
  // Round-trip 1: duplicate check + next id (+ current max serial) together
  const reads: { sql: string; params?: unknown[] }[] = [
    { sql: 'SELECT id FROM exams WHERE slug = ? LIMIT 1', params: [slug] },
    { sql: 'SELECT COALESCE(MAX(id), 0) AS max_id FROM exams' },
  ];
  if (seqCol) reads.push({ sql: MAX_SEQ_SQL });
  const [dup, max, maxSeq] = await d1Batch(reads);
  if (dup.length) throw new Error(`An exam with slug '${slug}' already exists (ID #${dup[0].id}).`);
  let id = parseInt(String(max[0]?.max_id ?? 0), 10) + 1;
  if (!Number.isFinite(id) || id < 1) id = Date.now();
  if (seqCol) data.sequence = isLatest === 1 ? parseInt(String(maxSeq?.[0]?.max_seq ?? 0), 10) + 1 : 0;

  const now = new Date().toISOString();
  const names = ['id']; const vals: unknown[] = [id];
  for (const [col, val] of Object.entries(data)) {
    if (cols.length === 0 || hasColumn(cols, col)) { names.push(resolveColumnName(cols, col)); vals.push(val); }
  }
  if (cols.includes('created_at')) { names.push('created_at'); vals.push(now); }
  if (cols.includes('updated_at')) { names.push('updated_at'); vals.push(now); }
  const writes: { sql: string; params?: unknown[] }[] = [];
  if (setOnTop === 1) writes.push({ sql: 'UPDATE exams SET set_on_top = 0' });
  writes.push({ sql: `INSERT INTO exams (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`, params: vals });
  await d1Batch(writes);
  await syncSequence('exams', id);
  return id;
}

export async function updateExam(id: number, input: ExamInput): Promise<void> {
  const cols = await getTableColumns('exams');
  const seqCol = cols.length === 0 || hasColumn(cols, 'sequence');
  const { data, slug, setOnTop, isLatest } = buildDataMap(input, cols);
  const reads: { sql: string; params?: unknown[] }[] = [
    { sql: 'SELECT * FROM exams WHERE id = ? LIMIT 1', params: [id] },
    { sql: 'SELECT id FROM exams WHERE slug = ? AND id != ? LIMIT 1', params: [slug, id] },
  ];
  if (seqCol) reads.push({ sql: MAX_SEQ_SQL });
  const [cur, dup, maxSeq] = await d1Batch(reads);
  const existing = cur[0];
  if (!existing) throw new Error(`No exam found with ID #${id}.`);
  if (dup.length) throw new Error(`Slug '${slug}' is already used by exam ID #${dup[0].id}.`);
  if (seqCol) {
    // latest → keep its serial (or the next one if it had none); not latest → 0
    const currentSeq = parseInt(String(existing.sequence ?? 0), 10) || 0;
    data.sequence = isLatest === 1 ? (currentSeq > 0 ? currentSeq : parseInt(String(maxSeq?.[0]?.max_seq ?? 0), 10) + 1) : 0;
  }

  const sets: string[] = []; const vals: unknown[] = [];
  for (const [col, val] of Object.entries(data)) {
    if (cols.length === 0 || hasColumn(cols, col)) {
      const actual = resolveColumnName(cols, col);
      sets.push(`${actual} = ?`);
      vals.push(keepIfUnchanged(existing[actual], val));
    }
  }
  if (cols.length === 0 || hasColumn(cols, 'updated_at')) { sets.push(`${resolveColumnName(cols, 'updated_at')} = ?`); vals.push(new Date().toISOString()); }
  vals.push(id);
  const writes: { sql: string; params?: unknown[] }[] = [];
  if (setOnTop === 1) writes.push({ sql: 'UPDATE exams SET set_on_top = 0 WHERE id != ?', params: [id] });
  writes.push({ sql: `UPDATE exams SET ${sets.join(', ')} WHERE id = ?`, params: vals });
  await d1Batch(writes);
}

/* ───────────── quick toggles (worker rules) ───────────── */
export interface ExamFlags { id: number; is_visible: number; is_latest: number; set_on_top: number; status: string; sequence: number }

export async function toggleExamField(id: number, field: ExamToggleField): Promise<ExamFlags> {
  if (!(EXAM_TOGGLE_FIELDS as readonly string[]).includes(field)) throw new Error('Invalid toggle field.');
  const cols = await getTableColumns('exams');
  const has = (c: string) => cols.length === 0 || hasColumn(cols, c);
  const col = (c: string) => resolveColumnName(cols, c);
  const pick = ['id', 'is_visible', 'is_latest', 'set_on_top', ...(has('status') ? ['status'] : []), ...(has('sequence') ? ['sequence'] : []), ...(has('last_exam_date') ? ['last_exam_date'] : [])];
  const [cur, maxSeq] = await d1Batch([
    { sql: `SELECT ${pick.join(', ')} FROM exams WHERE id = ?`, params: [id] },
    ...(has('sequence') ? [{ sql: MAX_SEQ_SQL }] : []),
  ]);
  if (!cur.length) throw new Error(`No exam found with ID #${id}.`);
  const row = cur[0];
  const flags: ExamFlags = {
    id, is_visible: row.is_visible ? 1 : 0, is_latest: row.is_latest ? 1 : 0, set_on_top: row.set_on_top ? 1 : 0,
    status: String(row.status || 'upcoming').toLowerCase(), sequence: parseInt(String(row.sequence ?? 0), 10) || 0,
  };
  const nextSeq = parseInt(String(maxSeq?.[0]?.max_seq ?? 0), 10) + 1;
  const newValue = flags[field] ? 0 : 1;
  const sets: string[] = []; const params: unknown[] = [];
  const set = (c: string, v: unknown) => { if (has(c)) { sets.push(`${col(c)} = ?`); params.push(v); } };
  const writes: { sql: string; params?: unknown[] }[] = [];

  if (field === 'set_on_top' && newValue === 1) {
    writes.push({ sql: 'UPDATE exams SET set_on_top = 0 WHERE id != ?', params: [id] });
    const seq = flags.sequence > 0 ? flags.sequence : nextSeq;
    set('set_on_top', 1); set('is_visible', 1); set('is_latest', 1); set('status', 'active'); set('sequence', seq);
    Object.assign(flags, { set_on_top: 1, is_visible: 1, is_latest: 1, status: 'active', sequence: seq });
  } else if (field === 'is_latest') {
    set('is_latest', newValue);
    if (newValue === 1) {
      set('is_visible', 1); set('status', 'active'); set('sequence', nextSeq);
      Object.assign(flags, { is_latest: 1, is_visible: 1, status: 'active', sequence: nextSeq });
    } else {
      set('sequence', 0);
      Object.assign(flags, { is_latest: 0, sequence: 0 });
    }
  } else if (field === 'is_visible') {
    const status = newValue === 1 ? 'active' : statusOnHide(row.last_exam_date);
    set('is_visible', newValue); set('status', status);
    flags.is_visible = newValue; flags.status = has('status') ? status : flags.status;
    if (newValue === 0) { set('is_latest', 0); set('sequence', 0); flags.is_latest = 0; flags.sequence = 0; }
  } else {
    set(field, newValue); flags[field] = newValue;
  }
  if (has('updated_at')) { sets.push(`${col('updated_at')} = ?`); params.push(new Date().toISOString()); }
  writes.push({ sql: `UPDATE exams SET ${sets.join(', ')} WHERE id = ?`, params: [...params, id] });
  await d1Batch(writes);
  return flags;
}

/** Latest serial order: ids in display order become 1, 2, 3 … (and Latest + Visible); all non-latest → 0. */
export async function reorderLatest(order: number[]): Promise<number> {
  const ids = order.filter(n => Number.isFinite(n) && n > 0);
  if (!ids.length) throw new Error('Empty order.');
  if (!(await hasSequence())) throw new Error("The exams table has no 'sequence' column yet.");
  const cols = await getTableColumns('exams');
  const now = new Date().toISOString();
  const upd = hasColumn(cols, 'updated_at') ? `, ${resolveColumnName(cols, 'updated_at')} = ?` : '';
  await d1Batch([
    ...ids.map((examId, i) => ({ sql: `UPDATE exams SET sequence = ?, is_latest = 1, is_visible = 1${upd} WHERE id = ?`, params: upd ? [i + 1, now, examId] : [i + 1, examId] })),
    { sql: 'UPDATE exams SET sequence = 0 WHERE is_latest = 0 OR is_latest IS NULL' },
  ]);
  return ids.length;
}

/** Same as the worker's scheduled cron: due "upcoming" exams → Active + Visible + Latest with next serials. */
export async function runUpcomingCron(): Promise<{ count: number; today: string; updated: { id: number; title: string; sequence: number }[] }> {
  const cols = await getTableColumns('exams');
  const has = (c: string) => cols.length === 0 || hasColumn(cols, c);
  const { todayStr, todayStartUtc, nowIstIso } = istToday();
  if (!has('status') || !has('last_exam_date')) return { count: 0, today: todayStr, updated: [] };
  const [rows, maxSeq] = await d1Batch([
    { sql: "SELECT id, title, last_exam_date FROM exams WHERE LOWER(status) = 'upcoming' AND last_exam_date IS NOT NULL AND TRIM(last_exam_date) != ''" },
    ...(has('sequence') ? [{ sql: MAX_SEQ_SQL }] : []),
  ]);
  let seq = parseInt(String(maxSeq?.[0]?.max_seq ?? 0), 10) || 0;
  const updated: { id: number; title: string; sequence: number }[] = [];
  const writes: { sql: string; params?: unknown[] }[] = [];
  for (const r of rows) {
    const ts = parseExamDate(r.last_exam_date);
    if (ts !== null && ts < todayStartUtc) {
      seq += 1;
      const parts = ["status = 'active'", 'is_visible = 1', 'is_latest = 1'];
      const p: unknown[] = [];
      if (has('sequence')) { parts.push('sequence = ?'); p.push(seq); }
      if (has('updated_at')) { parts.push('updated_at = ?'); p.push(nowIstIso); }
      writes.push({ sql: `UPDATE exams SET ${parts.join(', ')} WHERE id = ?`, params: [...p, r.id] });
      updated.push({ id: Number(r.id), title: String(r.title), sequence: seq });
    }
  }
  if (writes.length) await d1Batch(writes);
  return { count: updated.length, today: todayStr, updated };
}

/** Delete in ONE round-trip; returns the deleted exam's slug (for cache refresh). */
export async function deleteExam(id: number): Promise<string> {
  const [found] = await d1Batch([
    { sql: 'SELECT slug FROM exams WHERE id = ? LIMIT 1', params: [id] },
    { sql: 'DELETE FROM exams WHERE id = ?', params: [id] },
  ]);
  if (!found.length) throw new Error(`No exam found with ID #${id}.`);
  return String(found[0].slug || '');
}
