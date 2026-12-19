/**
 * Isolated Cloudflare D1 helpers for State-Wise Exam Results, PDFs & AI-extracted Records.
 * Uses dedicated tables (`result_exams`, `result_pdfs`, `result_records`) so existing
 * CBTRank tables (`exams`, `blogs`, `user_ranks`, `settings`, `typing_*`) remain 100% untouched.
 */
import { getRequestContext } from '@cloudflare/next-on-pages';

export interface D1Prepared {
  bind: (...values: unknown[]) => D1Prepared;
  all: () => Promise<{ results?: Record<string, unknown>[] }>;
  run: () => Promise<unknown>;
}

export interface D1DatabaseLike {
  prepare: (sql: string) => D1Prepared;
  batch?: (stmts: D1Prepared[]) => Promise<{ results?: Record<string, unknown>[] }[]>;
}

export function getResultsEnv(): Record<string, unknown> {
  try {
    return (getRequestContext().env as unknown as Record<string, unknown>) || {};
  } catch {
    return {};
  }
}

export function pickResultsEnv(key: string): string {
  const env = getResultsEnv();
  const val = env[key] ?? process.env[key];
  return typeof val === 'string' ? val.trim() : '';
}

export function getResultsD1(): D1DatabaseLike | null {
  const env = getResultsEnv();
  const db = env.DB as D1DatabaseLike | undefined;
  return db && typeof db.prepare === 'function' ? db : null;
}

export function normLookupKey(raw: string): string {
  return String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '')
    .trim();
}

export function normDob(raw: string): string {
  const s = String(raw || '').trim();
  if (!s) return '';
  // YYYY-MM-DD -> DD-MM-YYYY canonical digits? Keep YYYYMMDD for reliable cross-format comparison
  const iso = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (iso) {
    return `${iso[1]}${iso[2].padStart(2, '0')}${iso[3].padStart(2, '0')}`;
  }
  const dmy = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (dmy) {
    return `${dmy[3]}${dmy[2].padStart(2, '0')}${dmy[1].padStart(2, '0')}`;
  }
  return s.replace(/[^0-9]/g, '');
}

export function slugifyResultExam(text: string): string {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

let resultsSchemaReady = false;

export async function ensureResultsSchema(db: D1DatabaseLike): Promise<void> {
  if (resultsSchemaReady) return;
  const statements = [
    `CREATE TABLE IF NOT EXISTS result_exams (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      state_name TEXT NOT NULL,
      state_slug TEXT NOT NULL,
      board_name TEXT NOT NULL DEFAULT '',
      result_date TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'published',
      is_latest INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      pdf_count INTEGER NOT NULL DEFAULT 0,
      record_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_result_exams_state ON result_exams(state_slug, status)`,
    `CREATE TABLE IF NOT EXISTS result_pdfs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      result_exam_id INTEGER NOT NULL,
      label TEXT NOT NULL,
      official_pdf_url TEXT NOT NULL,
      stored_pdf_url TEXT NOT NULL DEFAULT '',
      file_name TEXT NOT NULL DEFAULT '',
      file_size INTEGER NOT NULL DEFAULT 0,
      extraction_status TEXT NOT NULL DEFAULT 'pending',
      extracted_count INTEGER NOT NULL DEFAULT 0,
      extraction_note TEXT NOT NULL DEFAULT '',
      ai_provider TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_result_pdfs_exam ON result_pdfs(result_exam_id, id DESC)`,
    `CREATE TABLE IF NOT EXISTS result_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      result_exam_id INTEGER NOT NULL,
      result_pdf_id INTEGER NOT NULL,
      roll_number TEXT NOT NULL,
      roll_number_norm TEXT NOT NULL,
      candidate_name TEXT NOT NULL DEFAULT '',
      dob TEXT NOT NULL DEFAULT '',
      dob_norm TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT '',
      gender TEXT NOT NULL DEFAULT '',
      rank_or_merit TEXT NOT NULL DEFAULT '',
      marks TEXT NOT NULL DEFAULT '',
      status_text TEXT NOT NULL DEFAULT '',
      post_name TEXT NOT NULL DEFAULT '',
      remarks TEXT NOT NULL DEFAULT '',
      page_number INTEGER NOT NULL DEFAULT 0,
      row_or_serial TEXT NOT NULL DEFAULT '',
      source_line_snippet TEXT NOT NULL DEFAULT '',
      extra_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_result_records_exam_roll ON result_records(result_exam_id, roll_number_norm)`,
    `CREATE INDEX IF NOT EXISTS idx_result_records_exam_name ON result_records(result_exam_id, candidate_name)`,
    `CREATE INDEX IF NOT EXISTS idx_result_records_pdf ON result_records(result_pdf_id)`,
  ];

  if (typeof db.batch === 'function') {
    await db.batch(statements.map(sql => db.prepare(sql)));
  } else {
    for (const sql of statements) {
      await db.prepare(sql).run();
    }
  }

  // Safely add sort_order column if table existed from earlier deployment
  try {
    const info = await db.prepare('PRAGMA table_info(result_exams)').all();
    const cols = new Set((info.results || []).map(r => String(r.name || '')));
    if (!cols.has('sort_order')) {
      await db.prepare('ALTER TABLE result_exams ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0').run();
    }
  } catch { /* ignore if PRAGMA unsupported */ }

  resultsSchemaReady = true;
}

export async function recalcResultExamCounts(db: D1DatabaseLike, resultExamId: number): Promise<void> {
  const [pdfRes, recRes] = await Promise.all([
    db.prepare('SELECT COUNT(*) AS c FROM result_pdfs WHERE result_exam_id = ?').bind(resultExamId).all(),
    db.prepare('SELECT COUNT(*) AS c FROM result_records WHERE result_exam_id = ?').bind(resultExamId).all(),
  ]);
  const pdfCount = Number(pdfRes.results?.[0]?.c || 0);
  const recCount = Number(recRes.results?.[0]?.c || 0);
  await db
    .prepare('UPDATE result_exams SET pdf_count = ?, record_count = ?, updated_at = ? WHERE id = ?')
    .bind(pdfCount, recCount, new Date().toISOString(), resultExamId)
    .run();
}

export interface ResultExamRecord {
  id: number;
  title: string;
  slug: string;
  stateName: string;
  stateSlug: string;
  boardName: string;
  resultDate: string;
  description: string;
  status: 'published' | 'draft';
  isLatest: boolean;
  sortOrder: number;
  pdfCount: number;
  recordCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ResultPdfRecord {
  id: number;
  resultExamId: number;
  label: string;
  officialPdfUrl: string;
  storedPdfUrl: string;
  fileName: string;
  fileSize: number;
  extractionStatus: 'pending' | 'extracted' | 'failed';
  extractedCount: number;
  extractionNote: string;
  aiProvider: string;
  createdAt: string;
  updatedAt: string;
}

export interface ResultCandidateRecord {
  id: number;
  resultExamId: number;
  resultPdfId: number;
  rollNumber: string;
  candidateName: string;
  dob: string;
  category: string;
  gender: string;
  rankOrMerit: string;
  marks: string;
  statusText: string;
  postName: string;
  remarks: string;
  pageNumber: number;
  rowOrSerial: string;
  sourceLineSnippet: string;
  extra: Record<string, string>;
  pdfLabel?: string;
  officialPdfUrl?: string;
  storedPdfUrl?: string;
}

export function mapResultExam(r: Record<string, unknown>): ResultExamRecord {
  return {
    id: Number(r.id || 0),
    title: String(r.title || ''),
    slug: String(r.slug || ''),
    stateName: String(r.state_name || 'All India'),
    stateSlug: String(r.state_slug || 'all-india'),
    boardName: String(r.board_name || ''),
    resultDate: String(r.result_date || ''),
    description: String(r.description || ''),
    status: r.status === 'draft' ? 'draft' : 'published',
    isLatest: Number(r.is_latest || 0) === 1,
    sortOrder: Number(r.sort_order || 0),
    pdfCount: Number(r.pdf_count || 0),
    recordCount: Number(r.record_count || 0),
    createdAt: String(r.created_at || ''),
    updatedAt: String(r.updated_at || ''),
  };
}

export function mapResultPdf(r: Record<string, unknown>): ResultPdfRecord {
  const st = String(r.extraction_status || 'pending');
  return {
    id: Number(r.id || 0),
    resultExamId: Number(r.result_exam_id || 0),
    label: String(r.label || ''),
    officialPdfUrl: String(r.official_pdf_url || ''),
    storedPdfUrl: String(r.stored_pdf_url || ''),
    fileName: String(r.file_name || ''),
    fileSize: Number(r.file_size || 0),
    extractionStatus: st === 'extracted' || st === 'failed' ? st : 'pending',
    extractedCount: Number(r.extracted_count || 0),
    extractionNote: String(r.extraction_note || ''),
    aiProvider: String(r.ai_provider || ''),
    createdAt: String(r.created_at || ''),
    updatedAt: String(r.updated_at || ''),
  };
}

export function mapResultCandidate(r: Record<string, unknown>): ResultCandidateRecord {
  let extra: Record<string, string> = {};
  try {
    const parsed = JSON.parse(String(r.extra_json || '{}'));
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      extra = parsed as Record<string, string>;
    }
  } catch { /* ignore */ }
  return {
    id: Number(r.id || 0),
    resultExamId: Number(r.result_exam_id || 0),
    resultPdfId: Number(r.result_pdf_id || 0),
    rollNumber: String(r.roll_number || ''),
    candidateName: String(r.candidate_name || ''),
    dob: String(r.dob || ''),
    category: String(r.category || ''),
    gender: String(r.gender || ''),
    rankOrMerit: String(r.rank_or_merit || ''),
    marks: String(r.marks || ''),
    statusText: String(r.status_text || ''),
    postName: String(r.post_name || ''),
    remarks: String(r.remarks || ''),
    pageNumber: Number(r.page_number || 0),
    rowOrSerial: String(r.row_or_serial || ''),
    sourceLineSnippet: String(r.source_line_snippet || ''),
    extra,
    pdfLabel: r.pdf_label !== undefined ? String(r.pdf_label || '') : undefined,
    officialPdfUrl: r.official_pdf_url !== undefined ? String(r.official_pdf_url || '') : undefined,
    storedPdfUrl: r.stored_pdf_url !== undefined ? String(r.stored_pdf_url || '') : undefined,
  };
}

export async function listPublishedResultExams(): Promise<ResultExamRecord[]> {
  const db = getResultsD1();
  if (!db) return [];
  try {
    await ensureResultsSchema(db);
    const res = await db
      .prepare(
        `SELECT * FROM result_exams
         WHERE status = 'published'
         ORDER BY CASE WHEN sort_order > 0 THEN sort_order ELSE 999999 END ASC, is_latest DESC, id DESC`
      )
      .all();
    return (res.results || []).map(mapResultExam);
  } catch {
    return [];
  }
}

export async function listPublishedResultStates(): Promise<
  Array<{ name: string; slug: string; shortCode: string; regionType: 'central' | 'state' | 'ut' }>
> {
  const db = getResultsD1();
  if (!db) return [];
  try {
    await ensureResultsSchema(db);
    const res = await db
      .prepare(
        `SELECT DISTINCT state_name, state_slug
         FROM result_exams
         WHERE status = 'published' AND TRIM(state_name) != '' AND TRIM(state_slug) != ''
         ORDER BY CASE WHEN state_slug = 'all-india' THEN 0 ELSE 1 END, state_name ASC`
      )
      .all();
    return (res.results || []).map(row => {
      const name = String(row.state_name || '').trim();
      const slug = String(row.state_slug || '').trim().toLowerCase();
      return {
        name,
        slug,
        shortCode: slug === 'all-india' ? 'IN' : name.slice(0, 2).toUpperCase(),
        regionType: slug === 'all-india' ? 'central' : 'state',
      };
    });
  } catch {
    return [];
  }
}

export async function getPublishedResultExamWithPdfs(slug: string): Promise<{
  exam: ResultExamRecord;
  pdfs: ResultPdfRecord[];
} | null> {
  const db = getResultsD1();
  if (!db) return null;
  try {
    await ensureResultsSchema(db);
    const examRes = await db
      .prepare("SELECT * FROM result_exams WHERE slug = ? AND status = 'published' LIMIT 1")
      .bind(slug)
      .all();
    const examRow = examRes.results?.[0];
    if (!examRow) return null;
    const exam = mapResultExam(examRow);
    const pdfRes = await db
      .prepare('SELECT * FROM result_pdfs WHERE result_exam_id = ? ORDER BY id ASC')
      .bind(exam.id)
      .all();
    return {
      exam,
      pdfs: (pdfRes.results || []).map(mapResultPdf),
    };
  } catch {
    return null;
  }
}
