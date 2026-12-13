/**
 * Blogs data access for the admin panel — same rules as worker-blogs-crud:
 *  - author/author_name, cover_image/image, content/description are written in pairs.
 *  - status is 'publish' or 'draft'; published_at / publish_date filled on publish.
 *  - Relative cover paths are expanded to the R2 public domain (upload.cbtrank.com).
 * Improvement vs the worker: editing a post NEVER resets its view counter.
 */
import {
  d1All, d1Batch, getTableColumns, hasColumn, resolveColumnName, slugify, syncSequence, keepIfUnchanged,
} from './db';
import { getAdminEnv } from './env';

export type BlogRow = Record<string, unknown> & { id: number; title: string; slug: string };

/** Same defaults & category list as the live blogs worker (worker-blogs-crud). */
export const BLOG_DEFAULT_CATEGORY = 'Syllabus & Exam pattern';
export const BLOG_DEFAULT_AUTHOR = 'Mangal';
export const BLOG_CATEGORIES = ['Syllabus & Exam pattern', 'Exam date Out', 'City Intimation Out', 'Answerkey Out', 'Admit Card Out'] as const;

export function formatCoverUrl(raw: string): string {
  const t = (raw || '').trim();
  if (!t) return '';
  if (/^(https?:|data:)/i.test(t)) return t;
  return `${getAdminEnv().r2PublicDomain}/${t.replace(/^\/+/, '')}`;
}

export function isPublished(row: Record<string, unknown>): boolean {
  const s = String(row.status || '').toLowerCase();
  return s === 'publish' || s === 'published';
}

export async function listBlogs(search = ''): Promise<BlogRow[]> {
  const q = search.trim();
  const cols = 'id, title, slug, status, views, category';
  const extra = await getTableColumns('blogs');
  const pick = [cols];
  for (const c of ['author', 'author_name', 'published_at', 'publish_date', 'cover_image', 'image']) if (extra.includes(c)) pick.push(c);
  const select = `SELECT ${pick.join(', ')} FROM blogs`;
  if (q) {
    const like = `%${q}%`;
    return d1All<BlogRow>(`${select} WHERE title LIKE ? OR slug LIKE ? ORDER BY id DESC`, [like, like]);
  }
  return d1All<BlogRow>(`${select} ORDER BY id DESC`);
}

export async function getBlog(id: number): Promise<BlogRow | null> {
  const rows = await d1All<BlogRow>('SELECT * FROM blogs WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
}

export const BLOG_COUNT_SQL = "SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN LOWER(status) IN ('publish','published') THEN 1 ELSE 0 END),0) AS published, COALESCE(SUM(views),0) AS views FROM blogs";
export const BLOG_RECENT_SQL = 'SELECT id, title, status FROM blogs ORDER BY id DESC LIMIT 6';

export interface BlogInput {
  title: string; slug: string; excerpt: string; category: string; author: string;
  cover_image: string; content: string; status: string; published_at: string;
}

function fieldsFor(input: BlogInput, prevPublished: string | null) {
  const title = input.title.trim();
  if (!title) throw new Error('Blog title is required.');
  const slug = input.slug.trim().toLowerCase() || slugify(title);
  if (!/^[a-z0-9_-]+$/.test(slug)) throw new Error('Slug may only contain a-z, 0-9, - and _.');
  const status = input.status.toLowerCase() === 'draft' ? 'draft' : 'publish';
  const nowIso = new Date().toISOString();
  const today = nowIso.split('T')[0];
  let publishedAt = input.published_at.trim();
  if (publishedAt.length === 10) {
    // date picker gives YYYY-MM-DD (worker stores 'YYYY-MM-DD 00:00:00');
    // if it is the already-stored day, keep the stored value exactly
    const prevDay = prevPublished ? prevPublished.split(/[T ]/)[0] : '';
    publishedAt = prevPublished && prevDay === publishedAt ? prevPublished : publishedAt + ' 00:00:00';
  }
  if (status === 'publish' && !publishedAt) publishedAt = prevPublished || nowIso;
  const publishDate = publishedAt
    ? (publishedAt.includes('T') ? publishedAt.split('T')[0] : publishedAt.split(' ')[0])
    : (status === 'publish' ? today : '');
  const author = input.author.trim() || BLOG_DEFAULT_AUTHOR;
  const cover = formatCoverUrl(input.cover_image);
  const content = input.content.trim();
  return {
    slug,
    fields: [
      { key: 'title', val: title, aliases: [] as string[] },
      { key: 'slug', val: slug, aliases: [] },
      { key: 'excerpt', val: input.excerpt.trim(), aliases: [] },
      { key: 'category', val: input.category.trim() || BLOG_DEFAULT_CATEGORY, aliases: [] },
      { key: 'author', val: author, aliases: ['author_name'] },
      { key: 'author_name', val: author, aliases: ['author'] },
      { key: 'cover_image', val: cover, aliases: ['image', 'coverImage', 'thumbnail'] },
      { key: 'image', val: cover, aliases: ['cover_image', 'coverImage', 'thumbnail'] },
      { key: 'content', val: content, aliases: ['description'] },
      { key: 'description', val: content, aliases: ['content'] },
      { key: 'status', val: status, aliases: [] },
      { key: 'published_at', val: publishedAt, aliases: ['publish_date'] },
      { key: 'publish_date', val: publishDate, aliases: ['published_at'] },
    ],
  };
}

export async function createBlog(input: BlogInput): Promise<number> {
  const cols = await getTableColumns('blogs');
  const { slug, fields } = fieldsFor(input, null);
  // Round-trip 1: duplicate-slug check + next id together
  const [dup, max] = await d1Batch([
    { sql: 'SELECT id FROM blogs WHERE slug = ? LIMIT 1', params: [slug] },
    { sql: 'SELECT COALESCE(MAX(id), 0) AS max_id FROM blogs' },
  ]);
  if (dup.length) throw new Error(`A blog with slug '${slug}' already exists (ID #${dup[0].id}).`);
  let id = parseInt(String(max[0]?.max_id ?? 0), 10) + 1;
  if (!Number.isFinite(id) || id < 1) id = Date.now();
  const now = new Date().toISOString();
  const names = ['id']; const vals: unknown[] = [id]; const handled = new Set<string>(['id']);
  const add = (col: string, val: unknown) => { const l = col.toLowerCase(); if (!handled.has(l)) { handled.add(l); names.push(col); vals.push(val); } };
  for (const f of fields) if (hasColumn(cols, f.key, f.aliases)) add(resolveColumnName(cols, f.key, f.aliases), f.val);
  if (hasColumn(cols, 'views')) add(resolveColumnName(cols, 'views'), 0);
  if (hasColumn(cols, 'created_at')) add(resolveColumnName(cols, 'created_at'), now);
  if (hasColumn(cols, 'updated_at')) add(resolveColumnName(cols, 'updated_at'), now);
  // Round-trip 2: insert
  await d1Batch([{ sql: `INSERT INTO blogs (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`, params: vals }]);
  await syncSequence('blogs', id);
  return id;
}

export async function updateBlog(id: number, input: BlogInput): Promise<void> {
  const cols = await getTableColumns('blogs');
  const slugGuess = input.slug.trim().toLowerCase() || slugify(input.title.trim());
  // Round-trip 1: current row + duplicate-slug check together
  const [cur, dup] = await d1Batch([
    { sql: 'SELECT * FROM blogs WHERE id = ? LIMIT 1', params: [id] },
    { sql: 'SELECT id FROM blogs WHERE slug = ? AND id != ? LIMIT 1', params: [slugGuess, id] },
  ]);
  const existing = cur[0];
  if (!existing) throw new Error(`No blog found with ID #${id}.`);
  const prev = (existing.published_at || existing.publish_date) ? String(existing.published_at || existing.publish_date) : null;
  const { slug, fields } = fieldsFor(input, prev);
  if (dup.length && slug === slugGuess) throw new Error(`Slug '${slug}' is already used by blog ID #${dup[0].id}.`);
  const sets: string[] = []; const vals: unknown[] = []; const handled = new Set<string>();
  const add = (col: string, val: unknown) => { const l = col.toLowerCase(); if (!handled.has(l)) { handled.add(l); sets.push(`${col} = ?`); vals.push(val); } };
  for (const f of fields) {
    if (hasColumn(cols, f.key, f.aliases)) {
      const actual = resolveColumnName(cols, f.key, f.aliases);
      add(actual, keepIfUnchanged(existing[actual], f.val));
    }
  }
  if (hasColumn(cols, 'updated_at')) add(resolveColumnName(cols, 'updated_at'), new Date().toISOString());
  vals.push(id);
  // Round-trip 2: update
  await d1Batch([{ sql: `UPDATE blogs SET ${sets.join(', ')} WHERE id = ?`, params: vals }]);
}

/** Flips publish ↔ draft (same as the worker). Returns the new status. */
export async function toggleBlogStatus(id: number): Promise<string> {
  const cols = await getTableColumns('blogs');
  const cur = await d1All<Record<string, unknown>>('SELECT id, status FROM blogs WHERE id = ? LIMIT 1', [id]);
  if (!cur.length) throw new Error(`No blog found with ID #${id}.`);
  const newStatus = isPublished(cur[0]) ? 'draft' : 'publish';
  const nowIso = new Date().toISOString();
  let sql = 'UPDATE blogs SET status = ?'; const params: unknown[] = [newStatus];
  if (newStatus === 'publish') {
    if (hasColumn(cols, 'published_at')) { sql += `, ${resolveColumnName(cols, 'published_at')} = ?`; params.push(nowIso); }
    if (hasColumn(cols, 'publish_date')) { sql += `, ${resolveColumnName(cols, 'publish_date')} = ?`; params.push(nowIso.split('T')[0]); }
  }
  if (hasColumn(cols, 'updated_at')) { sql += `, ${resolveColumnName(cols, 'updated_at')} = ?`; params.push(nowIso); }
  await d1Batch([{ sql: sql + ' WHERE id = ?', params: [...params, id] }]);
  return newStatus;
}

/** Delete in ONE round-trip; returns the deleted blog's slug (for cache refresh). */
export async function deleteBlog(id: number): Promise<string> {
  const [found] = await d1Batch([
    { sql: 'SELECT slug FROM blogs WHERE id = ? LIMIT 1', params: [id] },
    { sql: 'DELETE FROM blogs WHERE id = ?', params: [id] },
  ]);
  if (!found.length) throw new Error(`No blog found with ID #${id}.`);
  return String(found[0].slug || '');
}
