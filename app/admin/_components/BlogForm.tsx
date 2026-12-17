'use client';
/**
 * Blog create/edit form — same fields & behaviour as the live blogs worker portal
 * (auto slug, category list + custom, author "Mangal", R2 cover upload / URL import /
 * assets picker, excerpt counter, TinyMCE editor with HTML mode, templates, preview,
 * publish date picker) in the odishaaspirants admin-card look.
 */
import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import AjaxForm from './AjaxForm';
import AssetsModal, { type AssetsMode } from './AssetsModal';
import RichEditor, { type RichEditorHandle } from './RichEditor';
import SarkariPostFields from './SarkariPostFields';
import { assetsApi, assetInsertHtml, escapeHtml } from './media';
import { type BlogPostMeta, embedBlogPostMeta, extractBlogPostMeta, hasStructuredSarkariContent } from '../../utils/blogPostMeta';

export interface BlogFormValues {
  id?: number; title: string; slug: string; excerpt: string; category: string; author: string;
  cover_image: string; content: string; status: string; published_at: string;
}

const CATEGORIES = ['Syllabus & Exam pattern', 'Exam date Out', 'City Intimation Out', 'Answerkey Out', 'Admit Card Out'];

const slugify = (t: string) => (t || '').toString().toLowerCase().trim()
  .replace(/\s+/g, '-').replace(/[^\w-]+/g, '').replace(/-{2,}/g, '-').replace(/^-+|-+$/g, '');

const GUIDE_TPL = [
  '<h2>1. Overview &amp; Important Dates</h2>',
  '<p>Detailed explanation of examination phases, notification release, and application procedures.</p>',
  '<h2>2. Eligibility Criteria</h2>',
  '<ul>',
  '  <li><strong>Educational Qualification:</strong> Degree or equivalent from recognized board.</li>',
  '  <li><strong>Age Limit:</strong> 18 to 30 years (category relaxations applicable).</li>',
  '</ul>',
  '<h2>3. Expected Cut-Off &amp; Shift Analysis</h2>',
  '<p>Review previous year normalized cut-off scores on CBTRank Calculator to calibrate your target score.</p>',
].join('\n');

const CUTOFF_TPL = [
  '<h2>Category-Wise Expected Cut-Off Marks</h2>',
  '<table style="width: 100%; border-collapse: collapse; border: 1px solid #334155;">',
  '<thead><tr style="background: #1e293b; color: #fff;"><th style="padding: 8px; border: 1px solid #334155;">Category</th><th style="padding: 8px; border: 1px solid #334155;">Expected Raw Score</th><th style="padding: 8px; border: 1px solid #334155;">Normalized Range</th></tr></thead>',
  '<tbody>',
  '<tr><td style="padding: 8px; border: 1px solid #334155;">UR / General</td><td style="padding: 8px; border: 1px solid #334155;">135 - 142</td><td style="padding: 8px; border: 1px solid #334155;">145 - 152</td></tr>',
  '<tr><td style="padding: 8px; border: 1px solid #334155;">OBC</td><td style="padding: 8px; border: 1px solid #334155;">128 - 134</td><td style="padding: 8px; border: 1px solid #334155;">138 - 144</td></tr>',
  '<tr><td style="padding: 8px; border: 1px solid #334155;">EWS</td><td style="padding: 8px; border: 1px solid #334155;">124 - 130</td><td style="padding: 8px; border: 1px solid #334155;">134 - 140</td></tr>',
  '<tr><td style="padding: 8px; border: 1px solid #334155;">SC / ST</td><td style="padding: 8px; border: 1px solid #334155;">112 - 120</td><td style="padding: 8px; border: 1px solid #334155;">120 - 128</td></tr>',
  '</tbody></table>',
].join('');

const R2_DOMAIN = 'https://upload.cbtrank.com';
const coverUrl = (raw: string) => {
  const t = (raw || '').trim();
  if (!t) return '';
  if (/^(https?:|data:)/i.test(t)) return t;
  return `${R2_DOMAIN}/${t.replace(/^\/+/, '')}`;
};
const today = () => new Date().toISOString().split('T')[0];

export default function BlogForm({ values, base }: { values: BlogFormValues; base: string }) {
  const v = values;
  const isEdit = Boolean(v.id);
  const api = assetsApi(base);
  const parsedInitial = useMemo(() => extractBlogPostMeta(v.content), [v.content]);
  const editorRef = useRef<RichEditorHandle>(null);
  const contentRef = useRef<string>(parsedInitial.cleanHtml);

  const [postMeta, setPostMeta] = useState<BlogPostMeta>(() => parsedInitial.meta);
  const [title, setTitle] = useState(v.title);
  const [slug, setSlug] = useState(v.slug);
  const [slugManual, setSlugManual] = useState(isEdit);
  const initialCat = v.category || CATEGORIES[0];
  const [catChoice, setCatChoice] = useState(CATEGORIES.includes(initialCat) ? initialCat : 'Other');
  const [customCat, setCustomCat] = useState(CATEGORIES.includes(initialCat) ? '' : initialCat);
  const [cover, setCover] = useState(v.cover_image);
  const [coverHint, setCoverHint] = useState('');
  const [coverBusy, setCoverBusy] = useState('');
  const [excerpt, setExcerpt] = useState(v.excerpt);
  const [status, setStatus] = useState(v.status === 'draft' ? 'draft' : 'publish');
  const initialDate = (v.published_at || '').split(/[T ]/)[0] || (v.status === 'draft' ? '' : today());
  const [pubDate, setPubDate] = useState(initialDate);
  const [codeMode, setCodeMode] = useState(false);
  const [assets, setAssets] = useState<{ open: boolean; mode: AssetsMode }>({ open: false, mode: 'manage' });
  const [preview, setPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const category = catChoice === 'Other' ? customCat.trim() : catChoice;

  function onTitle(t: string) { setTitle(t); if (!slugManual) setSlug(slugify(t)); }

  async function uploadCover(file?: File) {
    if (!file) return;
    setCoverBusy('upload'); setCoverHint('Converting to WebP & uploading to R2…');
    try { const r = await api.upload(file); setCover(r.url); setCoverHint(`✓ Uploaded to R2: ${r.url}`); }
    catch (e) { setCoverHint('⚠️ ' + (e instanceof Error ? e.message : 'Upload failed')); }
    setCoverBusy(''); if (fileRef.current) fileRef.current.value = '';
  }

  async function importCover() {
    const url = cover.trim();
    if (!url) { setCoverHint('⚠️ Paste an image URL in the cover field first.'); return; }
    if (url.startsWith(R2_DOMAIN)) { setCoverHint('✓ This image is already on your R2 domain.'); return; }
    setCoverBusy('import'); setCoverHint('Importing image into R2…');
    try { const r = await api.action({ action: 'import', url }); setCover(r.url); setCoverHint(`✓ Imported to R2: ${r.url}`); }
    catch (e) { setCoverHint('⚠️ ' + (e instanceof Error ? e.message : 'Import failed')); }
    setCoverBusy('');
  }

  function insertTemplate(html: string) { editorRef.current?.insertHtml(html); }

  function openPreview() {
    const html = extractBlogPostMeta(editorRef.current?.getHtml() ?? contentRef.current).cleanHtml;
    const c = coverUrl(cover);
    const dateTag = status === 'publish' ? `• 📅 ${pubDate || 'Today'}` : '• 📝 Draft';
    const layoutTag = postMeta.layout === 'classic' ? '📄 Classic Sarkari Single-Column' : '📰 2-Column Blog + Sidebar';
    const metaBadges = [
      postMeta.department ? `<span class="cbt-cat-chip" style="background:#0b4f6c;color:#fff;">🏛️ ${escapeHtml(postMeta.department)}</span>` : '',
      postMeta.total_vacancy ? `<span class="cbt-cat-chip" style="background:#ecfdf5;color:#065f46;">📌 ${escapeHtml(postMeta.total_vacancy)}</span>` : '',
      postMeta.last_date ? `<span class="cbt-cat-chip" style="background:#fef2f2;color:#b91c1c;">⏰ Last Date: ${escapeHtml(postMeta.last_date)}</span>` : '',
    ].filter(Boolean).join('');
    setPreview(
      (c ? `<img src="${escapeHtml(c)}" alt="Cover" style="width:100%;max-height:280px;object-fit:cover;border-radius:10px;margin-bottom:16px;" />` : '')
      + `<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px;"><span class="cbt-cat-chip">${escapeHtml(category || 'Other')}</span>`
      + `<span class="cbt-cat-chip" style="background:#e0f2fe;color:#0369a1;">${escapeHtml(layoutTag)}</span>`
      + metaBadges
      + `<span style="font-size:12px;color:#64748b;">By ${escapeHtml((document.getElementById('author') as HTMLInputElement | null)?.value || 'Mangal')}</span>`
      + `<span style="font-size:12px;color:#0284c7;">${escapeHtml(dateTag)}</span></div>`
      + `<h1 style="font-size:24px;font-weight:800;margin:0 0 14px;">${escapeHtml(title || 'Untitled Article')}</h1>`
      + (postMeta.short_desc ? `<p style="background:#f8fafc;border-left:4px solid #0b4f6c;padding:10px 14px;border-radius:6px;margin-bottom:14px;"><strong>Overview:</strong> ${escapeHtml(postMeta.short_desc)}</p>` : '')
      + (html || (hasStructuredSarkariContent(postMeta)
        ? '<p style="color:#0369a1;background:#f0f9ff;padding:10px 14px;border-radius:8px;">Structured Sarkari tables (Important Dates, Fees, Vacancy, Links) will render on the live post page.</p>'
        : '<p style="color:#94a3b8;">(No content written yet)</p>'))
    );
  }

  return (
    <div className="admin-card">
      <div className="admin-card-header">
        <h2>{isEdit ? `✏️ Edit Article #${v.id}` : '✍️ Add New Blog Article'}</h2>
        <Link href={`${base}/blogs`} className="btn btn-secondary btn-sm">← Back to Blogs</Link>
      </div>

      <AjaxForm action={`${base}/api/blogs`} beforeSubmit={() => {
        const html = editorRef.current?.getHtml() ?? contentRef.current;
        const ta = document.getElementById('content') as HTMLTextAreaElement | null;
        if (ta && typeof html === 'string') ta.value = embedBlogPostMeta(html, postMeta);
      }}>{pending => (<>
        <input type="hidden" name="_action" value="save" />
        {v.id ? <input type="hidden" name="id" value={v.id} /> : null}
        <input type="hidden" name="category" value={category} />

        <div className="form-group">
          <label htmlFor="title">Article Title * <span className="cbt-label-note">(auto-generates a clean slug)</span></label>
          <input id="title" name="title" className="form-control" required value={title} onChange={e => onTitle(e.target.value)}
            placeholder="e.g. How Normalization & Percentile Score Works in CBT Exams" />
        </div>

        <div className="form-group">
          <label htmlFor="slug" className="cbt-label-row">
            <span>URL Slug *</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setSlugManual(false); setSlug(slugify(title)); }}>Regenerate</button>
          </label>
          <input id="slug" name="slug" className="form-control" required value={slug} pattern="[a-z0-9_\-]*"
            onChange={e => { setSlugManual(true); setSlug(e.target.value.toLowerCase()); }} placeholder="e.g. how-cbt-rank-normalization-works" />
          <span className="cbt-form-hint">Public URL: https://cbtrank.com/blog/<b>{slug || 'your-slug'}</b></span>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="cat-select">Category</label>
            <select id="cat-select" className="form-control" value={catChoice} onChange={e => setCatChoice(e.target.value)}>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              <option value="Other">Other (Custom Category)</option>
            </select>
          </div>
          {catChoice === 'Other' && (
            <div className="form-group">
              <label htmlFor="custom-cat">Custom Category Name *</label>
              <input id="custom-cat" className="form-control" required value={customCat} onChange={e => setCustomCat(e.target.value)} placeholder="e.g. Cut-Off Predictions" />
            </div>
          )}
          <div className="form-group">
            <label htmlFor="author">Author Name</label>
            <input id="author" name="author" className="form-control" defaultValue={v.author || 'Mangal'} placeholder="Mangal" />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="cover_image" className="cbt-label-row"><span>Cover Image (Cloudflare R2)</span><span className="cbt-label-note">upload.cbtrank.com</span></label>
          <input id="cover_image" name="cover_image" className="form-control" value={cover} onChange={e => { setCover(e.target.value); setCoverHint(''); }}
            placeholder="https://upload.cbtrank.com/your-image.webp  or paste any image URL" />
          <div className="cbt-btn-row">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAssets({ open: true, mode: 'cover' })}>🖼️ Choose from Assets</button>
            <button type="button" className="btn btn-secondary btn-sm" disabled={!!coverBusy} onClick={() => fileRef.current?.click()}>{coverBusy === 'upload' ? '⏳ Uploading…' : '📤 Upload to R2'}</button>
            <button type="button" className="btn btn-secondary btn-sm" disabled={!!coverBusy} onClick={importCover}>{coverBusy === 'import' ? '⏳ Importing…' : '📥 Import URL to R2'}</button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={e => uploadCover(e.target.files?.[0])} />
          </div>
          <div className="cbt-cover-preview">
            {coverUrl(cover)
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={coverUrl(cover)} alt="Cover preview" onError={() => setCoverHint('⚠️ Preview failed to load — check the URL.')} />
              : null}
            <span className="cbt-form-hint">{coverHint || 'Upload an image to R2 (auto WebP) or paste an image URL.'}</span>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="excerpt" className="cbt-label-row">
            <span>Excerpt / Meta Summary (optional)</span>
            <span className="cbt-label-note" style={{ color: excerpt.length > 160 ? '#dc2626' : undefined }}>{excerpt.length} / 160</span>
          </label>
          <textarea id="excerpt" name="excerpt" className="form-control" rows={3} value={excerpt} onChange={e => setExcerpt(e.target.value)}
            placeholder="1-2 sentence summary for Google search preview & social sharing…" />
        </div>

        <SarkariPostFields base={base} meta={postMeta} onChange={setPostMeta} />

        <div className="form-group">
          <div className="cbt-label-row" style={{ marginBottom: 6 }}>
            <label htmlFor="content" style={{ margin: 0 }}>Article Body / Content <span className="cbt-label-note">(optional if using structured Sarkari fields)</span></label>
          </div>
          <div className="cbt-btn-row" style={{ marginTop: 0, marginBottom: 8 }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCodeMode(editorRef.current?.toggleCode() ?? false)}>{codeMode ? '🎨 Visual Editor' : '💻 HTML Code'}</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAssets({ open: true, mode: 'editor' })}>🖼️ Insert Asset</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => insertTemplate(GUIDE_TPL)}>📋 Guide Template</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => insertTemplate(CUTOFF_TPL)}>📊 Cut-off Template</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={openPreview}>👁️ Preview</button>
          </div>
          <RichEditor ref={editorRef} id="content" name="content" defaultValue={parsedInitial.cleanHtml} base={base} />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="status">Publication Status</label>
            <select id="status" name="status" className="form-control" value={status}
              onChange={e => { setStatus(e.target.value); if (e.target.value === 'publish' && !pubDate) setPubDate(today()); }}>
              <option value="publish">🚀 Published (Live on cbtrank.com/blog)</option>
              <option value="draft">📝 Draft (Internal Only)</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="published_at" className="cbt-label-row">
              <span>Publish Date</span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPubDate(today())}>Today</button>
            </label>
            <input id="published_at" name="published_at" type="date" className="form-control" value={pubDate} onChange={e => setPubDate(e.target.value)} />
            <span className="cbt-form-hint">{status === 'publish' ? 'Live display date of the article' : 'Draft: the date applies once published'}</span>
          </div>
        </div>

        <div className="cbt-form-actions" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
          <button type="submit" className="btn btn-primary" disabled={pending || (catChoice === 'Other' && !customCat.trim())}>
            {pending ? '⏳ Saving…' : (isEdit ? '💾 Update Article' : '💾 Create Article')}
          </button>
          <Link href={`${base}/blogs`} className="btn btn-secondary">Cancel</Link>
        </div>
      </>)}</AjaxForm>

      <AssetsModal base={base} mode={assets.mode} open={assets.open} onClose={() => setAssets(a => ({ ...a, open: false }))}
        onPickCover={url => { setCover(url); setCoverHint(`✓ Cover set: ${url}`); }}
        onInsert={a => editorRef.current?.insertHtml(assetInsertHtml(a))} />

      {preview !== null && (
        <div className="cbt-modal-overlay" role="dialog" aria-modal="true" aria-label="Article preview" onMouseDown={e => { if (e.target === e.currentTarget) setPreview(null); }}>
          <div className="cbt-modal-box cbt-modal-wide">
            <div className="cbt-modal-head">
              <h3>👁️ Live Preview</h3>
              <button type="button" className="cbt-modal-x" onClick={() => setPreview(null)} aria-label="Close">✕</button>
            </div>
            <div className="cbt-modal-body cbt-article-preview" dangerouslySetInnerHTML={{ __html: preview }} />
          </div>
        </div>
      )}
    </div>
  );
}
