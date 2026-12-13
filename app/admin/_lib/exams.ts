/**
 * Exams data access for the admin panel — same rules as worker-exams-crud:
 *  - Only ONE exam can be "Set on Top"; setting it forces Visible + Latest.
 *  - Marking "Latest" forces Visible.
 *  - location_id stored as JSON array string, custom_fields as JSON string.
 *  - marks columns resolved across schema variants (marks_right / positive_marks …).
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
    try { return JSON.stringify(JSON.parse(t)); } catch { throw new Error('Custom Fields must be valid JSON (or leave it empty).'); }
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

/** Light list query — only the columns the list/dashboard show (no long descriptions). */
async function listColumns(): Promise<string> {
  const cols = await getTableColumns('exams');
  if (!cols.length) return '*';
  const want = ['id', 'title', 'slug', 'subtitle', 'location_id', 'is_visible', 'is_latest', 'set_on_top', 'status',
    resolveColumnName(cols, 'marks_right', RIGHT_ALIASES), resolveColumnName(cols, 'marks_wrong', WRONG_ALIASES)];
  return Array.from(new Set(want.filter(c => cols.includes(c)))).join(', ') || '*';
}

const EXAM_ORDER = 'ORDER BY set_on_top DESC, is_latest DESC, id DESC';

export async function listExams(search = ''): Promise<ExamRow[]> {
  const sel = await listColumns();
  const q = search.trim();
  if (q) {
    const like = `%${q}%`;
    return d1All<ExamRow>(`SELECT ${sel} FROM exams WHERE title LIKE ? OR slug LIKE ? ${EXAM_ORDER}`, [like, like]);
  }
  return d1All<ExamRow>(`SELECT ${sel} FROM exams ${EXAM_ORDER}`);
}

export async function getExam(id: number): Promise<ExamRow | null> {
  const rows = await d1All<ExamRow>('SELECT * FROM exams WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
}

export const EXAM_COUNT_SQL = 'SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN is_visible = 1 THEN 1 ELSE 0 END),0) AS visible, COALESCE(SUM(CASE WHEN is_latest = 1 THEN 1 ELSE 0 END),0) AS latest FROM exams';
export const EXAM_RECENT_SQL = `SELECT id, title, is_visible, set_on_top FROM exams ${EXAM_ORDER} LIMIT 6`;

export interface ExamInput {
  title: string; slug: string; subtitle: string;
  is_visible: boolean; is_latest: boolean; set_on_top: boolean;
  status: string; last_exam_date: string;
  location_type_id: string; location_id: string;
  marks_right: string; marks_wrong: string;
  answerkey_login_link: string; description: string;
  external_exam_id: string; youtube_link: string; custom_fields: string;
}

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
    status, last_exam_date: input.last_exam_date.trim(),
    location_type_id: input.location_type_id.trim() || 'States/UT',
    location_id: normalizeLocationId(input.location_id),
    [rightCol]: marksRight, [wrongCol]: marksWrong,
    answerkey_login_link: input.answerkey_login_link.trim(),
    description: input.description.trim(),
    external_exam_id: input.external_exam_id.trim(),
    youtube_link: input.youtube_link.trim(),
    custom_fields: normalizeCustomFields(input.custom_fields),
  };
  return { data, slug, setOnTop };
}

export async function createExam(input: ExamInput): Promise<number> {
  const cols = await getTableColumns('exams');
  const { data, slug, setOnTop } = buildDataMap(input, cols);
  // Round-trip 1: duplicate-slug check + next id together
  const [dup, max] = await d1Batch([
    { sql: 'SELECT id FROM exams WHERE slug = ? LIMIT 1', params: [slug] },
    { sql: 'SELECT COALESCE(MAX(id), 0) AS max_id FROM exams' },
  ]);
  if (dup.length) throw new Error(`An exam with slug '${slug}' already exists (ID #${dup[0].id}).`);
  let id = parseInt(String(max[0]?.max_id ?? 0), 10) + 1;
  if (!Number.isFinite(id) || id < 1) id = Date.now();

  const now = new Date().toISOString();
  const names = ['id']; const vals: unknown[] = [id];
  for (const [col, val] of Object.entries(data)) {
    if (cols.length === 0 || hasColumn(cols, col)) { names.push(resolveColumnName(cols, col)); vals.push(val); }
  }
  if (cols.includes('created_at')) { names.push('created_at'); vals.push(now); }
  if (cols.includes('updated_at')) { names.push('updated_at'); vals.push(now); }
  // Round-trip 2: (reset other "top") + insert, atomically
  const writes: { sql: string; params?: unknown[] }[] = [];
  if (setOnTop === 1) writes.push({ sql: 'UPDATE exams SET set_on_top = 0' });
  writes.push({ sql: `INSERT INTO exams (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`, params: vals });
  await d1Batch(writes);
  await syncSequence('exams', id);
  return id;
}

export async function updateExam(id: number, input: ExamInput): Promise<void> {
  const cols = await getTableColumns('exams');
  const { data, slug, setOnTop } = buildDataMap(input, cols);
  // Round-trip 1: current row + duplicate-slug check together
  const [cur, dup] = await d1Batch([
    { sql: 'SELECT * FROM exams WHERE id = ? LIMIT 1', params: [id] },
    { sql: 'SELECT id FROM exams WHERE slug = ? AND id != ? LIMIT 1', params: [slug, id] },
  ]);
  const existing = cur[0];
  if (!existing) throw new Error(`No exam found with ID #${id}.`);
  if (dup.length) throw new Error(`Slug '${slug}' is already used by exam ID #${dup[0].id}.`);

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
  // Round-trip 2: (reset other "top") + update, atomically
  const writes: { sql: string; params?: unknown[] }[] = [];
  if (setOnTop === 1) writes.push({ sql: 'UPDATE exams SET set_on_top = 0 WHERE id != ?', params: [id] });
  writes.push({ sql: `UPDATE exams SET ${sets.join(', ')} WHERE id = ?`, params: vals });
  await d1Batch(writes);
}

export interface ExamFlags { id: number; is_visible: number; is_latest: number; set_on_top: number }

/** Same rules as the worker. Returns the exam's new flags (for instant UI update). */
export async function toggleExamField(id: number, field: ExamToggleField): Promise<ExamFlags> {
  if (!(EXAM_TOGGLE_FIELDS as readonly string[]).includes(field)) throw new Error('Invalid toggle field.');
  const cols = await getTableColumns('exams');
  const cur = await d1All<Record<string, unknown>>('SELECT id, is_visible, is_latest, set_on_top FROM exams WHERE id = ?', [id]);
  if (!cur.length) throw new Error(`No exam found with ID #${id}.`);
  const flags: ExamFlags = {
    id, is_visible: cur[0].is_visible ? 1 : 0, is_latest: cur[0].is_latest ? 1 : 0, set_on_top: cur[0].set_on_top ? 1 : 0,
  };
  const newValue = flags[field] ? 0 : 1;
  const now = new Date().toISOString();
  const tail = (sql: string, params: unknown[]) => {
    if (hasColumn(cols, 'updated_at')) { sql += `, ${resolveColumnName(cols, 'updated_at')} = ?`; params.push(now); }
    return { sql: sql + ' WHERE id = ?', params: [...params, id] };
  };
  const writes: { sql: string; params?: unknown[] }[] = [];
  if (field === 'set_on_top' && newValue === 1) {
    writes.push({ sql: 'UPDATE exams SET set_on_top = 0 WHERE id != ?', params: [id] });
    let sql = 'UPDATE exams SET set_on_top = 1';
    if (hasColumn(cols, 'is_visible')) sql += `, ${resolveColumnName(cols, 'is_visible')} = 1`;
    if (hasColumn(cols, 'is_latest')) sql += `, ${resolveColumnName(cols, 'is_latest')} = 1`;
    writes.push(tail(sql, []));
    Object.assign(flags, { set_on_top: 1, is_visible: 1, is_latest: 1 });
  } else if (field === 'is_latest' && newValue === 1) {
    let sql = `UPDATE exams SET ${resolveColumnName(cols, 'is_latest')} = 1`;
    if (hasColumn(cols, 'is_visible')) sql += `, ${resolveColumnName(cols, 'is_visible')} = 1`;
    writes.push(tail(sql, []));
    Object.assign(flags, { is_latest: 1, is_visible: 1 });
  } else {
    writes.push(tail(`UPDATE exams SET ${field} = ?`, [newValue]));
    flags[field] = newValue;
  }
  await d1Batch(writes);
  return flags;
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
