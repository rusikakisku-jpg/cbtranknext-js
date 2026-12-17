'use client';
import { useRef, useState } from 'react';
import { assetsApi } from './media';
import {
  type BlogDetailLayout,
  type BlogPostMeta,
  type PostAgeCategoryItem,
  type PostDateItem,
  type PostFeeItem,
  type PostLinkItem,
  type PostVacancyItem,
  normalizeCategoryDetails,
} from '../../utils/blogPostMeta';

interface Props {
  base: string;
  meta: BlogPostMeta;
  onChange: (next: BlogPostMeta) => void;
}

type DocField = 'notification_pdf' | 'admit_card_url' | 'result_url';

export default function SarkariPostFields({ base, meta, onChange }: Props) {
  const api = assetsApi(base);
  const [showBuilders, setShowBuilders] = useState(true);
  const [busyDoc, setBusyDoc] = useState<DocField | ''>('');
  const [docHint, setDocHint] = useState<Partial<Record<DocField, string>>>({});
  const notifFileRef = useRef<HTMLInputElement>(null);
  const admitFileRef = useRef<HTMLInputElement>(null);
  const resultFileRef = useRef<HTMLInputElement>(null);

  const patch = (partial: Partial<BlogPostMeta>) => onChange({ ...meta, ...partial });

  const setLayout = (layout: BlogDetailLayout) => patch({ layout });

  const uploadDoc = async (field: DocField, file?: File) => {
    if (!file) return;
    setBusyDoc(field);
    setDocHint(h => ({ ...h, [field]: 'Uploading file to R2…' }));
    try {
      const r = await api.upload(file);
      patch({ [field]: r.url } as Partial<BlogPostMeta>);
      setDocHint(h => ({ ...h, [field]: `✓ Uploaded to R2: ${r.url}` }));
    } catch (e) {
      setDocHint(h => ({ ...h, [field]: '⚠️ ' + (e instanceof Error ? e.message : 'Upload failed') }));
    }
    setBusyDoc('');
  };

  // --- Important Dates ---
  const dates: PostDateItem[] = meta.important_dates || [];
  const updateDate = (idx: number, key: keyof PostDateItem, val: string) =>
    patch({ important_dates: dates.map((d, i) => (i === idx ? { ...d, [key]: val } : d)) });
  const addDate = () => patch({ important_dates: [...dates, { event: '', date: '' }] });
  const removeDate = (idx: number) => patch({ important_dates: dates.filter((_, i) => i !== idx) });

  // --- Application Fees ---
  const fees: PostFeeItem[] = meta.application_fee || [];
  const updateFee = (idx: number, key: keyof PostFeeItem, val: string) =>
    patch({ application_fee: fees.map((f, i) => (i === idx ? { ...f, [key]: val } : f)) });
  const addFee = () => patch({ application_fee: [...fees, { category: '', fee: '' }] });
  const removeFee = (idx: number) => patch({ application_fee: fees.filter((_, i) => i !== idx) });

  // --- Age Limit ---
  const age = meta.age_limit || { as_on: '', relaxation: '', categories: [] };
  const ageCats: PostAgeCategoryItem[] = age.categories || [];
  const updateAgeField = (k: 'as_on' | 'relaxation', val: string) =>
    patch({ age_limit: { ...age, [k]: val } });
  const updateAgeCat = (idx: number, k: keyof PostAgeCategoryItem, val: string) =>
    patch({
      age_limit: {
        ...age,
        categories: ageCats.map((c, i) => (i === idx ? { ...c, [k]: val } : c)),
      },
    });
  const addAgeCat = () =>
    patch({
      age_limit: {
        ...age,
        categories: [...ageCats, { category: '', min_age: '', max_age: '' }],
      },
    });
  const removeAgeCat = (idx: number) =>
    patch({
      age_limit: {
        ...age,
        categories: ageCats.filter((_, i) => i !== idx),
      },
    });

  // --- Vacancy Details ---
  const vacancies: PostVacancyItem[] = meta.vacancy_details || [];
  const updateVacancy = (idx: number, k: keyof PostVacancyItem, val: string) =>
    patch({ vacancy_details: vacancies.map((v, i) => (i === idx ? { ...v, [k]: val } : v)) });
  const addVacancy = () =>
    patch({ vacancy_details: [...vacancies, { post_name: '', total_post: '', eligibility: '' }] });
  const removeVacancy = (idx: number) =>
    patch({ vacancy_details: vacancies.filter((_, i) => i !== idx) });

  // --- Category-Wise Matrix ---
  const catTable = normalizeCategoryDetails(meta.category_details);
  const setCatTable = (columns: string[], rows: string[][]) =>
    patch({ category_details: { columns, rows } });
  const addCatColumn = () => {
    const columns = [...catTable.columns, `Col ${catTable.columns.length + 1}`];
    const rows = catTable.rows.map(r => [...r, '']);
    setCatTable(columns, rows);
  };
  const updateCatColName = (colIdx: number, val: string) => {
    const columns = catTable.columns.map((c, i) => (i === colIdx ? val : c));
    setCatTable(columns, catTable.rows);
  };
  const removeCatColumn = (colIdx: number) => {
    if (catTable.columns.length <= 1) return;
    const columns = catTable.columns.filter((_, i) => i !== colIdx);
    const rows = catTable.rows.map(r => r.filter((_, i) => i !== colIdx));
    setCatTable(columns, rows);
  };
  const addCatRow = () => {
    const newRow = Array.from({ length: catTable.columns.length }, () => '');
    setCatTable(catTable.columns, [...catTable.rows, newRow]);
  };
  const updateCatCell = (rowIdx: number, colIdx: number, val: string) => {
    const rows = catTable.rows.map((r, ri) =>
      ri === rowIdx ? r.map((cell, ci) => (ci === colIdx ? val : cell)) : r
    );
    setCatTable(catTable.columns, rows);
  };
  const removeCatRow = (rowIdx: number) => {
    setCatTable(catTable.columns, catTable.rows.filter((_, i) => i !== rowIdx));
  };

  // --- Custom Important Links ---
  const links: PostLinkItem[] = meta.links || [];
  const updateLink = (idx: number, k: keyof PostLinkItem, val: string) =>
    patch({ links: links.map((l, i) => (i === idx ? { ...l, [k]: val } : l)) });
  const addLink = () =>
    patch({ links: [...links, { label: '', btn_text: 'Click Here', url: '' }] });
  const removeLink = (idx: number) =>
    patch({ links: links.filter((_, i) => i !== idx) });

  return (
    <div className="cbt-sarkari-wrap">
      <style>{`
        .cbt-sarkari-wrap {
          margin: 18px 0;
        }
        .cbt-layout-picker-card {
          background: #f8fafc;
          border: 1px solid #cbd5e1;
          border-radius: 10px;
          padding: 16px;
          margin-bottom: 18px;
        }
        .cbt-layout-picker-title {
          font-size: 15px;
          font-weight: 800;
          color: #0f172a;
          margin: 0 0 4px 0;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .cbt-layout-picker-desc {
          font-size: 12.5px;
          color: #475569;
          margin: 0 0 14px 0;
          line-height: 1.5;
        }
        .cbt-layout-selector-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }
        @media screen and (max-width: 720px) {
          .cbt-layout-selector-grid {
            grid-template-columns: 1fr;
          }
        }
        .cbt-layout-option-card {
          position: relative;
          display: block;
          cursor: pointer;
          border: 2px solid #cbd5e1;
          border-radius: 10px;
          padding: 14px;
          background: #ffffff;
          transition: all 0.2s ease;
          margin: 0;
        }
        .cbt-layout-option-card:hover {
          border-color: #0284c7;
        }
        .cbt-layout-option-card.active {
          border-color: #0b4f6c;
          background: #f0f9ff;
          box-shadow: 0 0 0 3px rgba(11, 79, 108, 0.14);
        }
        .cbt-layout-option-header {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          margin-bottom: 10px;
        }
        .cbt-layout-option-title {
          font-size: 13.5px;
          font-weight: 800;
          color: #0f172a;
          margin-bottom: 2px;
        }
        .cbt-layout-option-badge {
          display: inline-block;
          font-size: 10px;
          font-weight: 700;
          padding: 2px 7px;
          border-radius: 4px;
          background: #e2e8f0;
          color: #334155;
        }
        .cbt-layout-option-badge.cbt {
          background: #dbeafe;
          color: #1d4ed8;
        }
        .cbt-layout-wireframe {
          background: #f8fafc;
          border: 1px solid #cbd5e1;
          border-radius: 6px;
          padding: 8px;
          height: 62px;
          display: flex;
          gap: 6px;
          margin-bottom: 8px;
        }
        .cbt-layout-wireframe.classic {
          flex-direction: column;
          justify-content: center;
          align-items: center;
        }
        .cbt-wf-block {
          background: #cbd5e1;
          border-radius: 3px;
        }
        .cbt-wf-accent {
          background: #0b4f6c;
          border-radius: 3px;
          opacity: 0.78;
        }
        .cbt-layout-option-summary {
          font-size: 11.5px;
          color: #64748b;
          line-height: 1.45;
        }
        .cbt-sarkari-panel {
          border: 1px solid #cbd5e1;
          border-radius: 10px;
          background: #ffffff;
          overflow: hidden;
        }
        .cbt-sarkari-panel-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
          padding: 12px 16px;
          background: #f1f5f9;
          border-bottom: 1px solid #cbd5e1;
        }
        .cbt-sarkari-panel-head h3 {
          margin: 0;
          font-size: 14.5px;
          font-weight: 800;
          color: #0f172a;
        }
        .cbt-sarkari-panel-body {
          padding: 16px;
        }
        .cbt-builder-section {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 14px;
          margin-bottom: 14px;
        }
        .cbt-builder-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 8px;
          margin-bottom: 10px;
          flex-wrap: wrap;
        }
        .cbt-builder-title {
          font-size: 13.5px;
          font-weight: 700;
          color: #0f172a;
          margin: 0;
        }
        .cbt-builder-row {
          display: flex;
          gap: 8px;
          align-items: center;
          margin-bottom: 8px;
        }
        .cbt-builder-grid-3 {
          display: grid;
          grid-template-columns: 1fr 120px 1.4fr auto;
          gap: 8px;
          align-items: center;
          margin-bottom: 8px;
        }
        .cbt-builder-grid-links {
          display: grid;
          grid-template-columns: 1.2fr 130px 1.8fr auto;
          gap: 8px;
          align-items: center;
          margin-bottom: 8px;
        }
        .cbt-builder-grid-age {
          display: grid;
          grid-template-columns: 1.4fr 110px 110px auto;
          gap: 8px;
          align-items: center;
          margin-bottom: 8px;
        }
        .cbt-doc-input-row {
          display: flex;
          gap: 8px;
          align-items: center;
        }
        @media screen and (max-width: 768px) {
          .cbt-builder-grid-3,
          .cbt-builder-grid-links,
          .cbt-builder-grid-age,
          .cbt-doc-input-row {
            grid-template-columns: 1fr !important;
            flex-direction: column;
            align-items: stretch;
          }
        }
        .cbt-matrix-scroll {
          overflow-x: auto;
          border: 1px solid #cbd5e1;
          border-radius: 6px;
          background: #ffffff;
        }
        .cbt-matrix-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 560px;
        }
        .cbt-matrix-table th,
        .cbt-matrix-table td {
          border: 1px solid #e2e8f0;
          padding: 6px;
          text-align: left;
        }
        .cbt-matrix-table th {
          background: #f1f5f9;
        }
      `}</style>

      {/* 1. Post / Full Blog Detail Page Layout (2 UI Modes) */}
      <div className="cbt-layout-picker-card">
        <div className="cbt-layout-picker-title">
          <span>📰 Post / Full Blog Detail Page Layout (2 UI Modes)</span>
        </div>
        <p className="cbt-layout-picker-desc">
          Choose how this post/blog detail page displays on the frontend. Both Classic Sarkari posts and rich Blog articles automatically adapt to your selected layout.
        </p>
        <div className="cbt-layout-selector-grid">
          <label
            className={`cbt-layout-option-card${meta.layout === 'classic' ? ' active' : ''}`}
            onClick={() => setLayout('classic')}
          >
            <input
              type="radio"
              name="_cbt_ui_layout_choice"
              value="classic"
              checked={meta.layout === 'classic'}
              onChange={() => setLayout('classic')}
              style={{ position: 'absolute', opacity: 0, pointerEvents: 'none' }}
            />
            <div className="cbt-layout-option-header">
              <div style={{ fontSize: 18, lineHeight: 1 }}>📄</div>
              <div>
                <div className="cbt-layout-option-title">Classic Sarkari Single-Column</div>
                <span className="cbt-layout-option-badge">Default Style</span>
              </div>
            </div>
            <div className="cbt-layout-wireframe classic">
              <div className="cbt-wf-accent" style={{ width: '74%', height: 8, marginBottom: 4 }} />
              <div style={{ display: 'flex', gap: 4, width: '74%', marginBottom: 4 }}>
                <div className="cbt-wf-block" style={{ flex: 1, height: 18 }} />
                <div className="cbt-wf-block" style={{ flex: 1, height: 18 }} />
              </div>
              <div className="cbt-wf-block" style={{ width: '74%', height: 10 }} />
            </div>
            <div className="cbt-layout-option-summary">
              Traditional centered single-column layout with full-width Important Dates, Application Fee, Vacancy tables, and Links.
            </div>
          </label>

          <label
            className={`cbt-layout-option-card${meta.layout === 'blog_2col' ? ' active' : ''}`}
            onClick={() => setLayout('blog_2col')}
          >
            <input
              type="radio"
              name="_cbt_ui_layout_choice"
              value="blog_2col"
              checked={meta.layout === 'blog_2col'}
              onChange={() => setLayout('blog_2col')}
              style={{ position: 'absolute', opacity: 0, pointerEvents: 'none' }}
            />
            <div className="cbt-layout-option-header">
              <div style={{ fontSize: 18, lineHeight: 1 }}>📰</div>
              <div>
                <div className="cbt-layout-option-title">2-Column Blog + Sidebar Layout</div>
                <span className="cbt-layout-option-badge cbt">CBTRank Style</span>
              </div>
            </div>
            <div className="cbt-layout-wireframe">
              <div style={{ flex: 2.2, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div className="cbt-wf-accent" style={{ width: '80%', height: 8 }} />
                <div className="cbt-wf-block" style={{ flex: 1 }} />
              </div>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div className="cbt-wf-block" style={{ height: 10 }} />
                <div className="cbt-wf-block" style={{ flex: 1 }} />
              </div>
            </div>
            <div className="cbt-layout-option-summary">
              Modern 2-column magazine layout: Full blog/post content on the left + Right sidebar with Search, Recent Posts, Popular Posts &amp; Share bar.
            </div>
          </label>
        </div>
      </div>

      {/* 2. OdishaAspirants /posts/new Structured Sarkari Notification Builders */}
      <div className="cbt-sarkari-panel">
        <div className="cbt-sarkari-panel-head">
          <div>
            <h3>🏛️ Sarkari Notification / Structured Post Builders</h3>
            <span style={{ fontSize: 12, color: '#64748b' }}>
              Optional structured tables (Important Dates, Fees, Vacancy, Category Matrix, Age Limit, Links &amp; R2 PDFs)
            </span>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setShowBuilders(s => !s)}
          >
            {showBuilders ? '▾ Hide Structured Fields' : '▸ Show Structured Fields'}
          </button>
        </div>

        {showBuilders && (
          <div className="cbt-sarkari-panel-body">
            {/* Basic Notification Metadata */}
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="cbt_department">Department / Board</label>
                <input
                  id="cbt_department"
                  className="form-control"
                  value={meta.department || ''}
                  onChange={e => patch({ department: e.target.value })}
                  placeholder="e.g. SSC / RRB / IBPS / OPSC / OSSSC"
                />
              </div>
              <div className="form-group">
                <label htmlFor="cbt_total_vacancy">Total Vacancies Badge</label>
                <input
                  id="cbt_total_vacancy"
                  className="form-control"
                  value={meta.total_vacancy || ''}
                  onChange={e => patch({ total_vacancy: e.target.value })}
                  placeholder="e.g. 1,450 Posts or Various Posts"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="cbt_post_date">Post Date / Update Text</label>
                <input
                  id="cbt_post_date"
                  className="form-control"
                  value={meta.post_date || ''}
                  onChange={e => patch({ post_date: e.target.value })}
                  placeholder="e.g. 17 Dec 2026 | 10:30 AM"
                />
              </div>
              <div className="form-group">
                <label htmlFor="cbt_last_date">Last Date</label>
                <input
                  id="cbt_last_date"
                  className="form-control"
                  value={meta.last_date || ''}
                  onChange={e => patch({ last_date: e.target.value })}
                  placeholder="e.g. 31 Dec 2026"
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="cbt_short_desc">Short Description / Sarkari Overview Box</label>
              <textarea
                id="cbt_short_desc"
                className="form-control"
                rows={2}
                value={meta.short_desc || ''}
                onChange={e => patch({ short_desc: e.target.value })}
                placeholder="Brief notification overview displayed in the structured Brief Information card…"
              />
            </div>

            {/* R2 Document Uploads / URLs */}
            <div className="cbt-builder-section">
              <div className="cbt-builder-head">
                <h4 className="cbt-builder-title">📁 Official Documents (Cloudflare R2 Upload or URL)</h4>
              </div>

              <div className="form-group">
                <label htmlFor="cbt_notification_pdf">Official Notification PDF URL</label>
                <div className="cbt-doc-input-row">
                  <input
                    id="cbt_notification_pdf"
                    className="form-control"
                    value={meta.notification_pdf || ''}
                    onChange={e => patch({ notification_pdf: e.target.value })}
                    placeholder="https://upload.cbtrank.com/notification.pdf or external PDF URL"
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={busyDoc === 'notification_pdf'}
                    onClick={() => notifFileRef.current?.click()}
                    style={{ whiteSpace: 'nowrap' }}
                  >
                    {busyDoc === 'notification_pdf' ? '⏳ Uploading…' : '📤 Upload PDF to R2'}
                  </button>
                  <input
                    ref={notifFileRef}
                    type="file"
                    accept=".pdf,.doc,.docx,image/*"
                    hidden
                    onChange={e => {
                      uploadDoc('notification_pdf', e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </div>
                {docHint.notification_pdf && <span className="cbt-form-hint">{docHint.notification_pdf}</span>}
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="cbt_admit_card_url">Admit Card PDF / Download URL</label>
                  <div className="cbt-doc-input-row">
                    <input
                      id="cbt_admit_card_url"
                      className="form-control"
                      value={meta.admit_card_url || ''}
                      onChange={e => patch({ admit_card_url: e.target.value })}
                      placeholder="https://..."
                    />
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={busyDoc === 'admit_card_url'}
                      onClick={() => admitFileRef.current?.click()}
                      style={{ whiteSpace: 'nowrap' }}
                    >
                      {busyDoc === 'admit_card_url' ? '⏳' : '📤 R2'}
                    </button>
                    <input
                      ref={admitFileRef}
                      type="file"
                      accept=".pdf,.doc,.docx,image/*"
                      hidden
                      onChange={e => {
                        uploadDoc('admit_card_url', e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </div>
                  {docHint.admit_card_url && <span className="cbt-form-hint">{docHint.admit_card_url}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="cbt_result_url">Result / Merit List PDF / URL</label>
                  <div className="cbt-doc-input-row">
                    <input
                      id="cbt_result_url"
                      className="form-control"
                      value={meta.result_url || ''}
                      onChange={e => patch({ result_url: e.target.value })}
                      placeholder="https://..."
                    />
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={busyDoc === 'result_url'}
                      onClick={() => resultFileRef.current?.click()}
                      style={{ whiteSpace: 'nowrap' }}
                    >
                      {busyDoc === 'result_url' ? '⏳' : '📤 R2'}
                    </button>
                    <input
                      ref={resultFileRef}
                      type="file"
                      accept=".pdf,.doc,.docx,image/*"
                      hidden
                      onChange={e => {
                        uploadDoc('result_url', e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </div>
                  {docHint.result_url && <span className="cbt-form-hint">{docHint.result_url}</span>}
                </div>
              </div>
            </div>

            {/* Important Dates & Application Fee Builders */}
            <div className="form-row">
              <div className="cbt-builder-section">
                <div className="cbt-builder-head">
                  <h4 className="cbt-builder-title">📅 Important Dates</h4>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={addDate}>
                    + Add Date Row
                  </button>
                </div>
                {dates.length === 0 && (
                  <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>
                    No dates added yet. Click &ldquo;+ Add Date Row&rdquo; to add Application Begin, Last Date, Exam Date, etc.
                  </p>
                )}
                {dates.map((d, idx) => (
                  <div key={idx} className="cbt-builder-row dynamic-row dynamic-row-dates">
                    <input
                      className="form-control"
                      placeholder="Event (e.g. Application Begin)"
                      value={d.event}
                      onChange={e => updateDate(idx, 'event', e.target.value)}
                    />
                    <input
                      className="form-control"
                      placeholder="Date (e.g. 01-01-2026)"
                      value={d.date}
                      onChange={e => updateDate(idx, 'date', e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => removeDate(idx)}
                      title="Remove Row"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>

              <div className="cbt-builder-section">
                <div className="cbt-builder-head">
                  <h4 className="cbt-builder-title">💳 Application Fee</h4>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={addFee}>
                    + Add Fee Row
                  </button>
                </div>
                {fees.length === 0 && (
                  <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>
                    No fee rows added yet. Click &ldquo;+ Add Fee Row&rdquo; to specify General / OBC / SC / ST fees.
                  </p>
                )}
                {fees.map((f, idx) => (
                  <div key={idx} className="cbt-builder-row dynamic-row dynamic-row-fees">
                    <input
                      className="form-control"
                      placeholder="Category (e.g. General / OBC)"
                      value={f.category}
                      onChange={e => updateFee(idx, 'category', e.target.value)}
                    />
                    <input
                      className="form-control"
                      placeholder="Fee (e.g. Rs. 100/- or Exempted)"
                      value={f.fee}
                      onChange={e => updateFee(idx, 'fee', e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => removeFee(idx)}
                      title="Remove Row"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Age Limit Builder */}
            <div className="cbt-builder-section">
              <div className="cbt-builder-head">
                <h4 className="cbt-builder-title">🎂 Age Limit Details</h4>
                <button type="button" className="btn btn-secondary btn-sm" onClick={addAgeCat}>
                  + Add Age Category
                </button>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="cbt_age_as_on">Age Limit As On Date</label>
                  <input
                    id="cbt_age_as_on"
                    className="form-control"
                    value={age.as_on || ''}
                    onChange={e => updateAgeField('as_on', e.target.value)}
                    placeholder="e.g. 01-01-2026"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="cbt_age_relaxation">Age Relaxation Note</label>
                  <input
                    id="cbt_age_relaxation"
                    className="form-control"
                    value={age.relaxation || ''}
                    onChange={e => updateAgeField('relaxation', e.target.value)}
                    placeholder="e.g. Age Relaxation Extra as per Recruitment Rules"
                  />
                </div>
              </div>
              {ageCats.map((c, idx) => (
                <div key={idx} className="cbt-builder-grid-age dynamic-row">
                  <input
                    className="form-control"
                    placeholder="Category (e.g. UR / SEBC / SC / ST)"
                    value={c.category}
                    onChange={e => updateAgeCat(idx, 'category', e.target.value)}
                  />
                  <input
                    className="form-control"
                    placeholder="Min Age (21)"
                    value={c.min_age}
                    onChange={e => updateAgeCat(idx, 'min_age', e.target.value)}
                  />
                  <input
                    className="form-control"
                    placeholder="Max Age (38)"
                    value={c.max_age}
                    onChange={e => updateAgeCat(idx, 'max_age', e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => removeAgeCat(idx)}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>

            {/* Vacancy Details Builder */}
            <div className="cbt-builder-section">
              <div className="cbt-builder-head">
                <h4 className="cbt-builder-title">📊 Vacancy Details &amp; Eligibility</h4>
                <button type="button" className="btn btn-secondary btn-sm" onClick={addVacancy}>
                  + Add Vacancy Row
                </button>
              </div>
              {vacancies.length === 0 && (
                <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>
                  Add post names, total post counts, and educational qualification requirements.
                </p>
              )}
              {vacancies.map((v, idx) => (
                <div key={idx} className="cbt-builder-grid-3 dynamic-row dynamic-row-vac">
                  <input
                    className="form-control"
                    placeholder="Post Name"
                    value={v.post_name}
                    onChange={e => updateVacancy(idx, 'post_name', e.target.value)}
                  />
                  <input
                    className="form-control"
                    placeholder="Total Posts"
                    value={v.total_post}
                    onChange={e => updateVacancy(idx, 'total_post', e.target.value)}
                  />
                  <input
                    className="form-control"
                    placeholder="Eligibility / Qualification"
                    value={v.eligibility}
                    onChange={e => updateVacancy(idx, 'eligibility', e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => removeVacancy(idx)}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>

            {/* Category-Wise Vacancy Distribution Matrix */}
            <div className="cbt-builder-section">
              <div className="cbt-builder-head">
                <h4 className="cbt-builder-title">📋 Category-Wise Vacancy Distribution</h4>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={addCatColumn}>
                    + Add Column
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={addCatRow}>
                    + Add Row
                  </button>
                </div>
              </div>
              <div className="cbt-matrix-scroll">
                <table className="cbt-matrix-table">
                  <thead>
                    <tr>
                      {catTable.columns.map((col, ci) => (
                        <th key={ci}>
                          <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                            <input
                              className="form-control"
                              style={{ minWidth: 72, padding: '4px 6px', fontSize: 12, fontWeight: 700 }}
                              value={col}
                              onChange={e => updateCatColName(ci, e.target.value)}
                            />
                            {catTable.columns.length > 1 && (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                style={{ padding: '2px 6px', fontSize: 11 }}
                                onClick={() => removeCatColumn(ci)}
                                title="Remove Column"
                              >
                                ×
                              </button>
                            )}
                          </div>
                        </th>
                      ))}
                      <th style={{ width: 42 }}>Del</th>
                    </tr>
                  </thead>
                  <tbody>
                    {catTable.rows.length === 0 ? (
                      <tr>
                        <td colSpan={catTable.columns.length + 1} style={{ textAlign: 'center', fontSize: 12, color: '#64748b', padding: 12 }}>
                          No category rows yet. Click &ldquo;+ Add Row&rdquo; to build a category breakdown table.
                        </td>
                      </tr>
                    ) : (
                      catTable.rows.map((row, ri) => (
                        <tr key={ri}>
                          {catTable.columns.map((_, ci) => (
                            <td key={ci}>
                              <input
                                className="form-control"
                                style={{ minWidth: 68, padding: '4px 6px', fontSize: 12 }}
                                value={row[ci] || ''}
                                onChange={e => updateCatCell(ri, ci, e.target.value)}
                                placeholder={ci === 0 ? 'Post Name' : '0'}
                              />
                            </td>
                          ))}
                          <td>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => removeCatRow(ri)}
                            >
                              ✕
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* How to Apply Steps */}
            <div className="form-group">
              <label htmlFor="cbt_how_to_apply">📝 How to Apply (Steps / Instructions)</label>
              <textarea
                id="cbt_how_to_apply"
                className="form-control"
                rows={4}
                value={meta.how_to_apply || ''}
                onChange={e => patch({ how_to_apply: e.target.value })}
                placeholder={'1. Visit the official website\n2. Click on Online Registration / Apply Online\n3. Fill application form & pay fee\n4. Print final submitted form'}
              />
            </div>

            {/* Useful Important Links Builder */}
            <div className="cbt-builder-section" style={{ marginBottom: 0 }}>
              <div className="cbt-builder-head">
                <h4 className="cbt-builder-title">🔗 Some Useful Important Links</h4>
                <button type="button" className="btn btn-secondary btn-sm" onClick={addLink}>
                  + Add Link Row
                </button>
              </div>
              {links.map((l, idx) => (
                <div key={idx} className="cbt-builder-grid-links dynamic-row dynamic-row-links">
                  <input
                    className="form-control"
                    placeholder="Link Label (e.g. Download Syllabus)"
                    value={l.label}
                    onChange={e => updateLink(idx, 'label', e.target.value)}
                  />
                  <input
                    className="form-control"
                    placeholder="Button Text"
                    value={l.btn_text || ''}
                    onChange={e => updateLink(idx, 'btn_text', e.target.value)}
                  />
                  <input
                    className="form-control"
                    placeholder="https://..."
                    value={l.url}
                    onChange={e => updateLink(idx, 'url', e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => removeLink(idx)}
                  >
                    ✕
                  </button>
                </div>
              ))}
              <div className="form-row" style={{ marginTop: links.length ? 10 : 0 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="cbt_apply_online_url">Apply Online URL</label>
                  <input
                    id="cbt_apply_online_url"
                    className="form-control"
                    value={meta.apply_online_url || ''}
                    onChange={e => patch({ apply_online_url: e.target.value })}
                    placeholder="https://..."
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="cbt_official_website_url">Official Website URL</label>
                  <input
                    id="cbt_official_website_url"
                    className="form-control"
                    value={meta.official_website_url || ''}
                    onChange={e => patch({ official_website_url: e.target.value })}
                    placeholder="https://..."
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
