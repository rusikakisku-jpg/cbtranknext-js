/**
 * Structured Sarkari post metadata & layout mode serializer for cbtranknext-js blogs.
 * Stored inside a safe HTML comment at the end of `blogs.content` so zero D1 schema
 * changes are required while remaining 100% compatible with RichEditor, excerpt stripping,
 * and worker-blogs-crud.
 */

export type BlogDetailLayout = 'blog_2col' | 'classic';

export interface PostDateItem {
  event: string;
  date: string;
}

export interface PostFeeItem {
  category: string;
  fee: string;
}

export interface PostVacancyItem {
  post_name: string;
  total_post: string;
  eligibility: string;
}

export interface PostCategoryTable {
  columns: string[];
  rows: string[][];
}

export interface PostAgeCategoryItem {
  category: string;
  min_age: string;
  max_age: string;
}

export interface PostAgeLimit {
  as_on?: string;
  relaxation?: string;
  categories?: PostAgeCategoryItem[];
}

export interface PostLinkItem {
  label: string;
  url: string;
  btn_text?: string;
}

export interface BlogPostMeta {
  layout: BlogDetailLayout;
  department?: string;
  post_date?: string;
  last_date?: string;
  total_vacancy?: string;
  short_desc?: string;
  notification_pdf?: string;
  admit_card_url?: string;
  result_url?: string;
  important_dates?: PostDateItem[];
  application_fee?: PostFeeItem[];
  vacancy_details?: PostVacancyItem[];
  category_details?: PostCategoryTable | Array<Record<string, string>>;
  age_limit?: PostAgeLimit;
  how_to_apply?: string;
  links?: PostLinkItem[];
  apply_online_url?: string;
  official_website_url?: string;
}

const META_COMMENT_RE = /\s*<!--\s*CBTRANK_POST_META:([\s\S]*?)-->\s*/g;

export function defaultBlogPostMeta(): BlogPostMeta {
  return {
    layout: 'blog_2col',
    department: '',
    post_date: '',
    last_date: '',
    total_vacancy: '',
    short_desc: '',
    notification_pdf: '',
    admit_card_url: '',
    result_url: '',
    important_dates: [],
    application_fee: [],
    vacancy_details: [],
    category_details: { columns: ['Post Name', 'UR', 'EWS', 'OBC', 'SC', 'ST', 'Total'], rows: [] },
    age_limit: { as_on: '', relaxation: '', categories: [] },
    how_to_apply: '',
    links: [],
    apply_online_url: '',
    official_website_url: '',
  };
}

function cleanStr(v: unknown): string {
  return typeof v === 'string' ? v.trim() : '';
}

export function normalizeCategoryDetails(
  raw?: PostCategoryTable | Array<Record<string, string>> | null
): PostCategoryTable {
  if (!raw) {
    return { columns: ['Post Name', 'UR', 'EWS', 'OBC', 'SC', 'ST', 'Total'], rows: [] };
  }
  if (!Array.isArray(raw) && Array.isArray(raw.columns) && Array.isArray(raw.rows)) {
    const columns = raw.columns.map(c => cleanStr(c)).filter(Boolean);
    const colCount = columns.length || 1;
    const rows = raw.rows
      .filter(Array.isArray)
      .map(r => Array.from({ length: colCount }, (_, i) => cleanStr(r[i])))
      .filter(r => r.some(Boolean));
    return { columns: columns.length ? columns : ['Post Name', 'Total'], rows };
  }
  if (Array.isArray(raw) && raw.length > 0) {
    const columns = ['Post Name', 'UR', 'EWS', 'OBC', 'SC', 'ST', 'Total'];
    const rows = raw
      .map(item => [
        cleanStr(item.post_name || item['Post Name']),
        cleanStr(item.ur || item.UR),
        cleanStr(item.ews || item.EWS),
        cleanStr(item.obc || item.OBC),
        cleanStr(item.sc || item.SC),
        cleanStr(item.st || item.ST),
        cleanStr(item.total || item.Total),
      ])
      .filter(r => r.some(Boolean));
    return { columns, rows };
  }
  return { columns: ['Post Name', 'UR', 'EWS', 'OBC', 'SC', 'ST', 'Total'], rows: [] };
}

export function sanitizeBlogPostMeta(input: Partial<BlogPostMeta> | null | undefined): BlogPostMeta {
  const m = input || {};
  const layout: BlogDetailLayout = m.layout === 'classic' ? 'classic' : 'blog_2col';

  const important_dates = Array.isArray(m.important_dates)
    ? m.important_dates
        .map(d => ({ event: cleanStr(d?.event), date: cleanStr(d?.date) }))
        .filter(d => d.event || d.date)
    : [];

  const application_fee = Array.isArray(m.application_fee)
    ? m.application_fee
        .map(f => ({ category: cleanStr(f?.category), fee: cleanStr(f?.fee) }))
        .filter(f => f.category || f.fee)
    : [];

  const vacancy_details = Array.isArray(m.vacancy_details)
    ? m.vacancy_details
        .map(v => ({
          post_name: cleanStr(v?.post_name),
          total_post: cleanStr(v?.total_post),
          eligibility: cleanStr(v?.eligibility),
        }))
        .filter(v => v.post_name || v.total_post || v.eligibility)
    : [];

  const catTable = normalizeCategoryDetails(m.category_details);
  const category_details: PostCategoryTable | undefined =
    catTable.rows.length > 0 ? catTable : undefined;

  const rawAge = m.age_limit || {};
  const ageCategories = Array.isArray(rawAge.categories)
    ? rawAge.categories
        .map(c => ({
          category: cleanStr(c?.category),
          min_age: cleanStr(c?.min_age),
          max_age: cleanStr(c?.max_age),
        }))
        .filter(c => c.category || c.min_age || c.max_age)
    : [];
  const ageAsOn = cleanStr(rawAge.as_on);
  const ageRelaxation = cleanStr(rawAge.relaxation);
  const age_limit: PostAgeLimit | undefined =
    ageAsOn || ageRelaxation || ageCategories.length > 0
      ? {
          ...(ageAsOn ? { as_on: ageAsOn } : {}),
          ...(ageRelaxation ? { relaxation: ageRelaxation } : {}),
          ...(ageCategories.length > 0 ? { categories: ageCategories } : {}),
        }
      : undefined;

  const links = Array.isArray(m.links)
    ? m.links
        .map(l => ({
          label: cleanStr(l?.label),
          url: cleanStr(l?.url),
          ...(cleanStr(l?.btn_text) ? { btn_text: cleanStr(l?.btn_text) } : {}),
        }))
        .filter(l => l.label && l.url)
    : [];

  const out: BlogPostMeta = { layout };
  const strFields: Array<keyof Pick<
    BlogPostMeta,
    | 'department'
    | 'post_date'
    | 'last_date'
    | 'total_vacancy'
    | 'short_desc'
    | 'notification_pdf'
    | 'admit_card_url'
    | 'result_url'
    | 'how_to_apply'
    | 'apply_online_url'
    | 'official_website_url'
  >> = [
    'department',
    'post_date',
    'last_date',
    'total_vacancy',
    'short_desc',
    'notification_pdf',
    'admit_card_url',
    'result_url',
    'how_to_apply',
    'apply_online_url',
    'official_website_url',
  ];

  for (const key of strFields) {
    const val = cleanStr(m[key]);
    if (val) out[key] = val;
  }
  if (important_dates.length > 0) out.important_dates = important_dates;
  if (application_fee.length > 0) out.application_fee = application_fee;
  if (vacancy_details.length > 0) out.vacancy_details = vacancy_details;
  if (category_details) out.category_details = category_details;
  if (age_limit) out.age_limit = age_limit;
  if (links.length > 0) out.links = links;

  return out;
}

export function hasStructuredSarkariContent(meta: BlogPostMeta): boolean {
  return Boolean(
    meta.department ||
      meta.post_date ||
      meta.last_date ||
      meta.total_vacancy ||
      meta.short_desc ||
      meta.notification_pdf ||
      meta.admit_card_url ||
      meta.result_url ||
      meta.how_to_apply ||
      meta.apply_online_url ||
      meta.official_website_url ||
      (meta.important_dates && meta.important_dates.length > 0) ||
      (meta.application_fee && meta.application_fee.length > 0) ||
      (meta.vacancy_details && meta.vacancy_details.length > 0) ||
      normalizeCategoryDetails(meta.category_details).rows.length > 0 ||
      Boolean(
        meta.age_limit &&
          (meta.age_limit.as_on ||
            meta.age_limit.relaxation ||
            (meta.age_limit.categories && meta.age_limit.categories.length > 0))
      ) ||
      (meta.links && meta.links.length > 0)
  );
}

/**
 * Extracts `BlogPostMeta` and returns clean HTML with the metadata comment stripped.
 */
export function extractBlogPostMeta(rawContent: string): { cleanHtml: string; meta: BlogPostMeta } {
  const source = typeof rawContent === 'string' ? rawContent : '';
  let parsedMeta: BlogPostMeta = { layout: 'blog_2col' };

  const cleanHtml = source
    .replace(META_COMMENT_RE, (_full, payload: string) => {
      try {
        const parsed = JSON.parse(payload.trim()) as Partial<BlogPostMeta>;
        parsedMeta = sanitizeBlogPostMeta(parsed);
      } catch {
        // Ignore malformed metadata comment; preserve safe fallback
      }
      return '\n';
    })
    .trim();

  return { cleanHtml, meta: parsedMeta };
}

/**
 * Serializes metadata inside an HTML-safe comment at the end of `cleanHtml`.
 * Leaves plain `blog_2col` posts without Sarkari fields completely untouched.
 */
export function embedBlogPostMeta(cleanHtml: string, rawMeta: BlogPostMeta): string {
  const stripped = (cleanHtml || '').replace(META_COMMENT_RE, '').trim();
  const cleanMeta = sanitizeBlogPostMeta(rawMeta);

  if (cleanMeta.layout === 'blog_2col' && !hasStructuredSarkariContent(cleanMeta)) {
    return stripped;
  }

  const safeJson = JSON.stringify(cleanMeta)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/--/g, '\\u002d\\u002d');

  return stripped
    ? `${stripped}\n<!--CBTRANK_POST_META:${safeJson}-->`
    : `<!--CBTRANK_POST_META:${safeJson}-->`;
}
