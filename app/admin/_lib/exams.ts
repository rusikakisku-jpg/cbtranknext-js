/**
 * Exams data access for the admin panel — same rules as worker-exams-crud:
 *  - Only ONE exam can be "Set on Top"; setting it forces Visible + Latest.
 *  - Marking "Latest" forces Visible.
 *  - location_id stored as JSON array string, custom_fields as JSON string.
 *  - marks columns resolved across schema variants (marks_right / positive_marks …).
 */
import {
  d1All, d1Run, getTableColumns, hasColumn, resolveColumnName, slugify, nextId, syncSequence, keepIfUnchanged,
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

export async function listExams(search = ''): Promise<ExamRow[]> {
  const q = search.trim();
  if (q) {
    const like = `%${q}%`;
    return d1All<ExamRow>(
      'SELECT * FROM exams WHERE title LIKE ? OR slug LIKE ? ORDER BY set_on_top DESC, is_latest DESC, id DESC',
      [like, like]
    );
  }
  return d1All<ExamRow>('SELECT * FROM exams ORDER BY set_on_top DESC, is_latest DESC, id DESC');
}

export async function getExam(id: number): Promise<ExamRow | null> {
  const rows = await d1All<ExamRow>('SELECT * FROM exams WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
}

export async function countExams(): Promise<{ total: number; visible: number; latest: number }> {
  const r = await d1All<{ total: number; visible: number; latest: number }>(
    'SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN is_visible = 1 THEN 1 ELSE 0 END),0) AS visible, COALESCE(SUM(CASE WHEN is_latest = 1 THEN 1 ELSE 0 END),0) AS latest FROM exams'
  );
  return { total: Number(r[0]?.total || 0), visible: Number(r[0]?.visible || 0), latest: Number(r[0]?.latest || 0) };
}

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
  const dup = await d1All<{ id: number }>('SELECT id FROM exams WHERE slug = ? LIMIT 1', [slug]);
  if (dup.length) throw new Error(`An exam with slug '${slug}' already exists (ID #${dup[0].id}).`);
  if (setOnTop === 1) await d1Run('UPDATE exams SET set_on_top = 0');

  const id = await nextId('exams');
  const now = new Date().toISOString();
  const names = ['id']; const vals: unknown[] = [id];
  for (const [col, val] of Object.entries(data)) {
    if (cols.length === 0 || hasColumn(cols, col)) { names.push(resolveColumnName(cols, col)); vals.push(val); }
  }
  if (cols.includes('created_at')) { names.push('created_at'); vals.push(now); }
  if (cols.includes('updated_at')) { names.push('updated_at'); vals.push(now); }
  await d1Run(`INSERT INTO exams (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`, vals);
  await syncSequence('exams', id);
  const row = await d1All<{ id: number }>('SELECT id FROM exams WHERE slug = ? LIMIT 1', [slug]);
  return row[0]?.id ?? id;
}

export async function updateExam(id: number, input: ExamInput): Promise<void> {
  const existing = await getExam(id);
  if (!existing) throw new Error(`No exam found with ID #${id}.`);
  const cols = await getTableColumns('exams');
  const { data, slug, setOnTop } = buildDataMap(input, cols);
  const dup = await d1All<{ id: number }>('SELECT id FROM exams WHERE slug = ? AND id != ? LIMIT 1', [slug, id]);
  if (dup.length) throw new Error(`Slug '${slug}' is already used by exam ID #${dup[0].id}.`);
  if (setOnTop === 1) await d1Run('UPDATE exams SET set_on_top = 0 WHERE id != ?', [id]);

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
  await d1Run(`UPDATE exams SET ${sets.join(', ')} WHERE id = ?`, vals);
}

export async function toggleExamField(id: number, field: ExamToggleField): Promise<void> {
  if (!(EXAM_TOGGLE_FIELDS as readonly string[]).includes(field)) throw new Error('Invalid toggle field.');
  const cur = await d1All<Record<string, unknown>>(`SELECT ${field} FROM exams WHERE id = ?`, [id]);
  if (!cur.length) throw new Error(`No exam found with ID #${id}.`);
  const newValue = cur[0][field] ? 0 : 1;
  const cols = await getTableColumns('exams');
  const now = new Date().toISOString();
  const withUpdated = (sql: string, params: unknown[]) => {
    if (hasColumn(cols, 'updated_at')) { sql += `, ${resolveColumnName(cols, 'updated_at')} = ?`; params.push(now); }
    return { sql: sql + ' WHERE id = ?', params: [...params, id] };
  };
  if (field === 'set_on_top' && newValue === 1) {
    await d1Run('UPDATE exams SET set_on_top = 0 WHERE id != ?', [id]);
    let sql = 'UPDATE exams SET set_on_top = 1';
    if (hasColumn(cols, 'is_visible')) sql += `, ${resolveColumnName(cols, 'is_visible')} = 1`;
    if (hasColumn(cols, 'is_latest')) sql += `, ${resolveColumnName(cols, 'is_latest')} = 1`;
    const q = withUpdated(sql, []); await d1Run(q.sql, q.params); return;
  }
  if (field === 'is_latest' && newValue === 1) {
    let sql = `UPDATE exams SET ${resolveColumnName(cols, 'is_latest')} = 1`;
    if (hasColumn(cols, 'is_visible')) sql += `, ${resolveColumnName(cols, 'is_visible')} = 1`;
    const q = withUpdated(sql, []); await d1Run(q.sql, q.params); return;
  }
  const q = withUpdated(`UPDATE exams SET ${field} = ?`, [newValue]);
  await d1Run(q.sql, q.params);
}

export async function deleteExam(id: number): Promise<void> {
  const existing = await getExam(id);
  if (!existing) throw new Error(`No exam found with ID #${id}.`);
  await d1Run('DELETE FROM exams WHERE id = ?', [id]);
}
