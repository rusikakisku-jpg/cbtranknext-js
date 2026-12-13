'use client';
/**
 * Exam create/edit form — same sections, presets and rules as the live exams worker portal:
 * 1 basic info · 2 marking presets + external exam ID · 3 location type/presets ·
 * 4 official links · 5 status, last exam date, answer-key publish date, Visible/Top/Latest ·
 * 6 custom parameters (presets + JSON format) · 7 description (TinyMCE + templates).
 */
import { useRef, useState } from 'react';
import Link from 'next/link';
import AjaxForm from './AjaxForm';
import RichEditor, { type RichEditorHandle } from './RichEditor';

export interface ExamFormValues {
  id?: number; title: string; slug: string; subtitle: string;
  is_visible: boolean; is_latest: boolean; set_on_top: boolean;
  status: string; last_exam_date: string; answerkey_publish_date: string;
  location_type_id: string; location_id: string;
  marks_right: string; marks_wrong: string; answerkey_login_link: string; description: string;
  external_exam_id: string; youtube_link: string; custom_fields: string;
}

import { STATES_UT_LIST } from '../_lib/exam-presets';
const RRB_ZONES_LIST = 'Ahmedabad, Ajmer, Allahabad (Prayagraj), Bangalore, Bhopal, Bhubaneswar, Bilaspur, Chandigarh, Chennai, Gorakhpur, Guwahati, Jammu-Srinagar, Kolkata, Malda, Mumbai, Muzaffarpur, Patna, Ranchi, Secunderabad, Siliguri, Thiruvananthapuram';
const LOC_TYPES = ['States/UT', 'RRB Zones', 'All India', 'General'];
const MARK_PRESETS: [number, number, string][] = [[1, 0.25, '+1 / −0.25 (SSC)'], [1, 0.33, '+1 / −0.33 (Railway)'], [2, 0.5, '+2 / −0.5 (CGL)'], [3, 1, '+3 / −1 (CHSL)'], [1, 0, '+1 / 0 (No Neg)']];

const CF_PRESETS: Record<string, unknown[]> = {
  trade: [{ id: 'sub_type', label: 'Trade / Branch / Stream', type: 'select', options: ['Electrical Engineering', 'Mechanical Engineering', 'Civil Engineering', 'Electronics & Communication', 'Computer Science / IT'], required: true }],
  ccaa: [
    { id: 'ccaa_qualified', label: 'CCAA Qualified?', type: 'select', options: ['No', 'Yes'], required: false },
    { id: 'nac_percentage', label: 'NAC Percentage', type: 'number', placeholder: 'Enter NAC Percentage (e.g. 80.5)', required: false, depends_on: { field: 'ccaa_qualified', value: 'Yes' } },
  ],
  paper: [{ id: 'sub_type', label: 'Exam Paper', type: 'select', options: ['Paper 1', 'Paper 2'], required: true }],
};

const GUIDELINES_TPL = '<h4>📌 Important Instructions &amp; Guidelines</h4><ul><li><strong>Normalization Method:</strong> Normalization formula will be implemented across multi-shift CBTs.</li><li><strong>Negative Marking:</strong> Negative deduction applies for every wrong answer.</li><li><strong>Objection Tracker:</strong> Candidates can raise queries regarding official keys within the designated window.</li></ul>';
const CUTOFF_TPL = '<h4>📊 Expected Category-wise Safe Cut-off</h4><table style="width:100%; border-collapse:collapse;" border="1"><thead><tr style="background:#1e293b; color:#38bdf8;"><th style="padding:6px 10px;">Category</th><th style="padding:6px 10px;">Expected Score</th><th style="padding:6px 10px;">Safe Score</th></tr></thead><tbody><tr><td style="padding:6px 10px;">UR / General</td><td style="padding:6px 10px;">75 - 80</td><td style="padding:6px 10px;">82+</td></tr><tr><td style="padding:6px 10px;">OBC / EWS</td><td style="padding:6px 10px;">70 - 74</td><td style="padding:6px 10px;">76+</td></tr><tr><td style="padding:6px 10px;">SC / ST</td><td style="padding:6px 10px;">60 - 68</td><td style="padding:6px 10px;">70+</td></tr></tbody></table>';

const isIso = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
function shiftDate(days: number) {
  const d = new Date(); d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Date field: a calendar picker for empty / YYYY-MM-DD values; any other stored format stays editable as text (never wiped). */
function DateField({ id, name, label, value, onChange, presets }: {
  id: string; name: string; label: string; value: string; onChange: (v: string) => void; presets: [string, number | 'clear'][];
}) {
  const [textMode] = useState(() => Boolean(value) && !isIso(value));
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="form-group">
      <label htmlFor={id} className="cbt-label-row">
        <span>{label}</span>
        {!textMode && <button type="button" className="btn btn-secondary btn-sm" onClick={() => { try { ref.current?.showPicker?.(); } catch { ref.current?.focus(); } }}>📅 Calendar</button>}
      </label>
      <input ref={ref} id={id} name={name} type={textMode ? 'text' : 'date'} className="form-control" value={value} onChange={e => onChange(e.target.value)} />
      {textMode && <span className="cbt-form-hint">Stored as “{value}” (kept exactly). Clear it to use the calendar.</span>}
      <div className="cbt-btn-row">
        {presets.map(([lbl, off]) => (
          <button key={lbl} type="button" className="btn btn-secondary btn-sm" onClick={() => onChange(off === 'clear' ? '' : shiftDate(off))}>{lbl}</button>
        ))}
      </div>
    </div>
  );
}

export default function ExamForm({ values, base }: { values: ExamFormValues; base: string }) {
  const v = values;
  const isEdit = Boolean(v.id);
  const editorRef = useRef<RichEditorHandle>(null);

  const [marksR, setMarksR] = useState(v.marks_right);
  const [marksW, setMarksW] = useState(v.marks_wrong);
  const initialType = v.location_type_id || 'States/UT';
  const [locType, setLocType] = useState(LOC_TYPES.includes(initialType) ? initialType : 'Other');
  const [customType, setCustomType] = useState(LOC_TYPES.includes(initialType) ? '' : initialType);
  const [locations, setLocations] = useState(v.location_id);
  const [keyLink, setKeyLink] = useState(v.answerkey_login_link);
  const [yt, setYt] = useState(v.youtube_link);
  const [status, setStatus] = useState(v.status || 'upcoming');
  const [lastDate, setLastDate] = useState(v.last_exam_date);
  const [akDate, setAkDate] = useState(v.answerkey_publish_date);
  const [vis, setVis] = useState(v.is_visible);
  const [top, setTop] = useState(v.set_on_top);
  const [latest, setLatest] = useState(v.is_latest);
  const [cf, setCf] = useState(() => {
    const raw = (v.custom_fields || '').trim();
    if (!raw || raw === '[]') return '';
    try { return JSON.stringify(JSON.parse(raw), null, 2); } catch { return raw; }
  });
  const [cfMsg, setCfMsg] = useState('');
  const [codeMode, setCodeMode] = useState(false);

  const finalLocType = locType === 'Other' ? customType.trim() : locType;

  function onLocTypeChange(t: string) {
    setLocType(t);
    if (t === 'Other') { if ([STATES_UT_LIST, RRB_ZONES_LIST, 'All India'].includes(locations)) setLocations(''); return; }
    if (t === 'States/UT') setLocations(STATES_UT_LIST);
    else if (t === 'RRB Zones') setLocations(RRB_ZONES_LIST);
    else if (t === 'All India') setLocations('All India');
  }
  function locPreset(p: 'States/UT' | 'RRB' | 'All India' | '') {
    if (p === 'States/UT') { setLocations(STATES_UT_LIST); setLocType('States/UT'); }
    else if (p === 'RRB') { setLocations(RRB_ZONES_LIST); setLocType('RRB Zones'); }
    else if (p === 'All India') { setLocations('All India'); setLocType('All India'); }
    else setLocations('');
  }
  function formatCf() {
    if (!cf.trim()) { setCfMsg('Custom fields is empty.'); return; }
    try { setCf(JSON.stringify(JSON.parse(cf), null, 2)); setCfMsg('✓ JSON formatted'); }
    catch (e) { setCfMsg('⚠️ JSON syntax error: ' + (e instanceof Error ? e.message : '')); }
  }

  return (
    <div className="admin-card">
      <div className="admin-card-header">
        <h2>{isEdit ? `✏️ Edit Exam #${v.id}` : '➕ Add New Exam'}</h2>
        <Link href={`${base}/exams`} className="btn btn-secondary btn-sm">← Back to Exams</Link>
      </div>

      <AjaxForm action={`${base}/api/exams`} beforeSubmit={() => {
        const html = editorRef.current?.getHtml();
        const ta = document.getElementById('description') as HTMLTextAreaElement | null;
        if (ta && typeof html === 'string') ta.value = html;
      }}>{pending => (<>
        <input type="hidden" name="_action" value="save" />
        {v.id ? <input type="hidden" name="id" value={v.id} /> : null}
        <input type="hidden" name="location_type_id" value={finalLocType} />

        <div className="cbt-section-title">📋 1. Basic Exam Information</div>
        <div className="form-group">
          <label htmlFor="title">Exam Title *</label>
          <input id="title" name="title" className="form-control" required defaultValue={v.title} placeholder="e.g. RRB NTPC UG 2026 CBT-1" />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="slug">Slug (unique URL)</label>
            <input id="slug" name="slug" className="form-control" defaultValue={v.slug} placeholder="e.g. rrb-ntpc-ug-2026-cbt-1" pattern="[a-z0-9_\-]*" />
            <span className="cbt-form-hint">Page: cbtrank.com/<b>slug</b>/answerkey · leave empty to auto-create from the title</span>
          </div>
          <div className="form-group" style={{ gridColumn: 'span 2' }}>
            <label htmlFor="subtitle">Subtitle / Description Line</label>
            <input id="subtitle" name="subtitle" className="form-control" defaultValue={v.subtitle} placeholder="e.g. Check Your Answer Key & Rank of RRB NTPC UG 2026" />
          </div>
        </div>

        <div className="cbt-section-title">⚖️ 2. Marking Scheme &amp; External Exam ID</div>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="marks_right">Marks for Correct (+)</label>
            <input id="marks_right" name="marks_right" type="number" step="any" className="form-control" required value={marksR} onChange={e => setMarksR(e.target.value)} />
          </div>
          <div className="form-group">
            <label htmlFor="marks_wrong">Marks for Negative (−)</label>
            <input id="marks_wrong" name="marks_wrong" type="number" step="any" className="form-control" required value={marksW} onChange={e => setMarksW(e.target.value)} />
          </div>
          <div className="form-group">
            <label htmlFor="external_exam_id">External Exam ID / Digialm FormId</label>
            <input id="external_exam_id" name="external_exam_id" className="form-control" defaultValue={v.external_exam_id} placeholder="e.g. 100576" />
          </div>
        </div>
        <div className="cbt-btn-row" style={{ marginTop: -6, marginBottom: 16 }}>
          {MARK_PRESETS.map(([r, w, l]) => <button key={l} type="button" className="btn btn-secondary btn-sm" onClick={() => { setMarksR(String(r)); setMarksW(String(w)); }}>{l}</button>)}
        </div>

        <div className="cbt-section-title">🗺️ 3. Location &amp; Region Settings</div>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="loc-type">Location Type</label>
            <select id="loc-type" className="form-control" value={locType} onChange={e => onLocTypeChange(e.target.value)}>
              {LOC_TYPES.map(t => <option key={t} value={t}>{t === 'States/UT' ? 'States / UT' : t}</option>)}
              <option value="Other">Other (Custom Type)</option>
            </select>
          </div>
          {locType === 'Other' && (
            <div className="form-group">
              <label htmlFor="custom-loc-type">Custom Location Type Name *</label>
              <input id="custom-loc-type" className="form-control" required value={customType} onChange={e => setCustomType(e.target.value)} placeholder="e.g. Metro Rail, Banking Circle" />
            </div>
          )}
        </div>
        <div className="form-group">
          <label htmlFor="location_id">Locations (comma-separated)</label>
          <input id="location_id" name="location_id" className="form-control" value={locations} onChange={e => setLocations(e.target.value)} placeholder="Andaman & Nicobar, Andhra Pradesh, …  OR  All India" />
          <div className="cbt-btn-row">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => locPreset('States/UT')}>All 36 States/UTs</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => locPreset('RRB')}>21 RRB Zones</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => locPreset('All India')}>All India</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => locPreset('')}>Clear</button>
          </div>
        </div>

        <div className="cbt-section-title">🔗 4. Official Links &amp; Media</div>
        <div className="form-group">
          <label htmlFor="answerkey_login_link" className="cbt-label-row">
            <span>Official Answer Key Login Link</span>
            {keyLink.trim() && <a className="cbt-label-note" href={keyLink} target="_blank" rel="noopener noreferrer">↗ Open Link</a>}
          </label>
          <input id="answerkey_login_link" name="answerkey_login_link" type="url" className="form-control" value={keyLink} onChange={e => setKeyLink(e.target.value)} placeholder="https://cdn3.digialm.com/EForms/…" />
        </div>
        <div className="form-group">
          <label htmlFor="youtube_link" className="cbt-label-row">
            <span>YouTube Video Solution Link</span>
            {yt.trim() && <a className="cbt-label-note" href={yt} target="_blank" rel="noopener noreferrer">↗ Open Video</a>}
          </label>
          <input id="youtube_link" name="youtube_link" type="url" className="form-control" value={yt} onChange={e => setYt(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" />
        </div>

        <div className="cbt-section-title">⚙️ 5. Exam Status, Last Date &amp; Answer Key Publish Date</div>
        <div className="form-group">
          <label htmlFor="status">Exam Status *</label>
          <select id="status" name="status" className="form-control" value={status} onChange={e => setStatus(e.target.value)}>
            <option value="upcoming">Upcoming</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
          </select>
        </div>
        <div className="form-row">
          <DateField id="last_exam_date" name="last_exam_date" label="Last Exam Date" value={lastDate} onChange={setLastDate}
            presets={[['📅 Today', 0], ['Yesterday', -1], ['7 Days Ago', -7], ['Clear', 'clear']]} />
          <DateField id="answerkey_publish_date" name="answerkey_publish_date" label="Answer Key Publish Date" value={akDate} onChange={setAkDate}
            presets={[['📅 Today', 0], ['Tomorrow', 1], ['+2 Days', 2], ['+7 Days', 7], ['Clear', 'clear']]} />
        </div>
        <div className="form-group">
          <label>Show on Website</label>
          <div className="cbt-check-row cbt-flag-cards">
            <label><input type="checkbox" name="is_visible" checked={vis || top || latest} onChange={e => setVis(e.target.checked)} disabled={top || latest} />
              <span><b>👁️ Visible</b><small>Show in active exam list</small></span></label>
            <label><input type="checkbox" name="set_on_top" checked={top} onChange={e => setTop(e.target.checked)} />
              <span><b>📌 Set On Top</b><small>Pin to top (only one exam)</small></span></label>
            <label><input type="checkbox" name="is_latest" checked={latest || top} onChange={e => setLatest(e.target.checked)} disabled={top} />
              <span><b>⚡ Latest</b><small>Show in Latest (serial order)</small></span></label>
          </div>
          {/* disabled checkboxes are not submitted — send the forced values explicitly */}
          {(top || latest) && <input type="hidden" name="is_visible" value="on" />}
          {top && <input type="hidden" name="is_latest" value="on" />}
        </div>

        <div className="cbt-section-title">🎯 6. Dynamic Custom Parameters (Trade / Branch / CCAA / Extra Fields)</div>
        <div className="form-group">
          <label htmlFor="custom_fields" className="cbt-label-row"><span>Custom Parameters Config (JSON array)</span><span className="cbt-label-note">Auto-rendered on the calculator form</span></label>
          <textarea id="custom_fields" name="custom_fields" className="form-control" rows={6} value={cf} onChange={e => { setCf(e.target.value); setCfMsg(''); }}
            placeholder='e.g. [{"id": "sub_type", "label": "Trade / Branch", "type": "select", "options": ["Electrical", "Civil"], "required": true}]' />
          <div className="cbt-btn-row">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setCf(JSON.stringify(CF_PRESETS.trade, null, 2)); setCfMsg('✓ Trade / Branch preset inserted'); }}>+ Trade / Branch</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setCf(JSON.stringify(CF_PRESETS.ccaa, null, 2)); setCfMsg('✓ CCAA & NAC % preset inserted'); }}>+ CCAA &amp; NAC %</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setCf(JSON.stringify(CF_PRESETS.paper, null, 2)); setCfMsg('✓ Paper 1 / 2 preset inserted'); }}>+ Paper 1 / 2</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={formatCf}>⚡ Format JSON</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setCf(''); setCfMsg('Cleared'); }}>Clear</button>
          </div>
          <span className="cbt-form-hint">{cfMsg || 'For exams with trades/papers (RRB JE, SSC JE, ALP) or conditional fields (Group D CCAA & NAC %).'}</span>
        </div>

        <div className="cbt-section-title">📝 7. Description &amp; Instructions (HTML supported)</div>
        <div className="form-group">
          <div className="cbt-btn-row" style={{ marginTop: 0, marginBottom: 8 }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => editorRef.current?.insertHtml(GUIDELINES_TPL)}>+ Guidelines</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => editorRef.current?.insertHtml(CUTOFF_TPL)}>+ Cut-off Table</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCodeMode(editorRef.current?.toggleCode() ?? false)}>{codeMode ? '📝 Visual Mode' : '💻 HTML Code'}</button>
          </div>
          <RichEditor ref={editorRef} id="description" name="description" defaultValue={v.description} base={base} />
          <span className="cbt-form-hint">Leave empty to show the default marking-scheme box, info cards &amp; FAQ on the exam page.</span>
        </div>

        <div className="cbt-form-actions" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
          <button type="submit" className="btn btn-primary" disabled={pending || (locType === 'Other' && !customType.trim())}>
            {pending ? '⏳ Saving…' : (isEdit ? '💾 Update Exam' : '💾 Create Exam')}
          </button>
          <Link href={`${base}/exams`} className="btn btn-secondary">Cancel</Link>
        </div>
      </>)}</AjaxForm>
    </div>
  );
}
