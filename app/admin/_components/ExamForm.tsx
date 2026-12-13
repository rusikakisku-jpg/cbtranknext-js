'use client';
/** Exam create/edit form — layout follows odishaaspirants admin/post-form.ejs (admin-card + form-row/form-group). */
import Link from 'next/link';
import AjaxForm from './AjaxForm';

export interface ExamFormValues {
  id?: number; title: string; slug: string; subtitle: string;
  is_visible: boolean; is_latest: boolean; set_on_top: boolean;
  status: string; last_exam_date: string; location_type_id: string; location_id: string;
  marks_right: string; marks_wrong: string; answerkey_login_link: string; description: string;
  external_exam_id: string; youtube_link: string; custom_fields: string;
}

export default function ExamForm({ values, base }: { values: ExamFormValues; base: string }) {
  const v = values;
  return (
    <div className="admin-card">
      <div className="admin-card-header">
        <h2>{v.id ? `Edit Exam: ${v.title}` : 'Create New CBTRank Exam (Answer Key Page)'}</h2>
        <Link href={`${base}/exams`} className="btn btn-secondary btn-sm">← Back to Exams</Link>
      </div>


      <AjaxForm action={`${base}/api/exams`}>{pending => (<>
        <input type="hidden" name="_action" value="save" />
        {v.id ? <input type="hidden" name="id" value={v.id} /> : null}

        <div className="form-row">
          <div className="form-group" style={{ gridColumn: 'span 2' }}>
            <label htmlFor="title">Exam Title *</label>
            <input id="title" name="title" className="form-control" required defaultValue={v.title}
              placeholder="e.g. SSC CGL 2026 Tier-1" />
          </div>
          <div className="form-group">
            <label htmlFor="slug">URL Slug</label>
            <input id="slug" name="slug" className="form-control" defaultValue={v.slug} placeholder="auto from title"
              pattern="[a-z0-9_\-]*" />
            <span className="cbt-form-hint">Page: cbtrank.com/<b>slug</b>/answerkey</span>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="subtitle">Subtitle</label>
          <input id="subtitle" name="subtitle" className="form-control" defaultValue={v.subtitle}
            placeholder="e.g. Check Your Answer Key & Rank of SSC CGL 2026" />
        </div>

        <div className="form-group">
          <label>Visibility on Website</label>
          <div className="cbt-check-row">
            <label><input type="checkbox" name="is_visible" defaultChecked={v.is_visible} /> 👁️ Visible</label>
            <label><input type="checkbox" name="is_latest" defaultChecked={v.is_latest} /> 🆕 Latest (auto-visible)</label>
            <label><input type="checkbox" name="set_on_top" defaultChecked={v.set_on_top} /> ⭐ Set on Top (only one exam)</label>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="status">Exam Status</label>
            <select id="status" name="status" className="form-control" defaultValue={v.status || 'upcoming'}>
              <option value="upcoming">Upcoming</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="last_exam_date">Last Exam Date</label>
            <input id="last_exam_date" name="last_exam_date" className="form-control" defaultValue={v.last_exam_date} placeholder="e.g. 2026-12-20" />
          </div>
          <div className="form-group">
            <label htmlFor="marks_right">Marks per Correct</label>
            <input id="marks_right" name="marks_right" type="number" step="any" className="form-control" defaultValue={v.marks_right} placeholder="1" />
          </div>
          <div className="form-group">
            <label htmlFor="marks_wrong">Negative per Wrong</label>
            <input id="marks_wrong" name="marks_wrong" type="number" step="any" className="form-control" defaultValue={v.marks_wrong} placeholder="0.25" />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="location_type_id">Location Type</label>
            <select id="location_type_id" name="location_type_id" className="form-control" defaultValue={v.location_type_id || 'States/UT'}>
              <option value="States/UT">States / UT</option>
              <option value="RRB Zones">RRB Zones</option>
              {v.location_type_id && !['States/UT', 'RRB Zones'].includes(v.location_type_id) && (
                <option value={v.location_type_id}>{v.location_type_id}</option>
              )}
            </select>
          </div>
          <div className="form-group" style={{ gridColumn: 'span 2' }}>
            <label htmlFor="location_id">Locations (comma separated)</label>
            <input id="location_id" name="location_id" className="form-control" defaultValue={v.location_id} placeholder="All India  —  or  Odisha, Bihar" />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="answerkey_login_link">Official Answer Key Login Link</label>
          <input id="answerkey_login_link" name="answerkey_login_link" type="url" className="form-control" defaultValue={v.answerkey_login_link} placeholder="https://..." />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="external_exam_id">External Exam ID</label>
            <input id="external_exam_id" name="external_exam_id" className="form-control" defaultValue={v.external_exam_id} />
          </div>
          <div className="form-group" style={{ gridColumn: 'span 2' }}>
            <label htmlFor="youtube_link">YouTube Link</label>
            <input id="youtube_link" name="youtube_link" type="url" className="form-control" defaultValue={v.youtube_link} placeholder="https://youtube.com/..." />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="description">Description (HTML allowed — shown on the exam page)</label>
          <textarea id="description" name="description" className="form-control" rows={8} defaultValue={v.description} />
          <span className="cbt-form-hint">Leave empty to show the default marking-scheme box, info cards &amp; FAQ.</span>
        </div>

        <div className="form-group">
          <label htmlFor="custom_fields">Custom Fields (JSON)</label>
          <textarea id="custom_fields" name="custom_fields" className="form-control" rows={4} defaultValue={v.custom_fields || '[]'} />
          <span className="cbt-form-hint">Advanced. Keep <code>[]</code> if not needed.</span>
        </div>

        <div className="cbt-form-actions" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? 'Saving…' : (v.id ? '💾 Update Exam' : '🚀 Create Exam')}
          </button>
          <Link href={`${base}/exams`} className="btn btn-secondary">Cancel</Link>
        </div>
      </>)}</AjaxForm>
    </div>
  );
}
