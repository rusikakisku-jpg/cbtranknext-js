'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ALL_RESULT_STATES } from '../../results/_lib/states';
import type {
  ResultCandidateRecord,
  ResultExamRecord,
  ResultPdfRecord,
} from '../../results/_lib/db';
import './results-admin.css';
import './results-admin-pro.css';
import ResultsPdfParser from './ResultsPdfParser';

interface RecordDraft {
  id?: number;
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
  pageNumber: string;
  rowOrSerial: string;
  sourceLineSnippet: string;
}

export default function ResultsManager({ base }: { base: string }) {
  const apiUrl = `${base}/api/results`;

  const [exams, setExams] = useState<ResultExamRecord[]>([]);
  const [selectedExamId, setSelectedExamId] = useState<number | null>(null);
  const [selectedExam, setSelectedExam] = useState<ResultExamRecord | null>(null);
  const [pdfs, setPdfs] = useState<ResultPdfRecord[]>([]);
  const [records, setRecords] = useState<ResultCandidateRecord[]>([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [recordSearch, setRecordSearch] = useState('');

  const [aiConfigured, setAiConfigured] = useState(false);
  const [r2Connected, setR2Connected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyMsg, setBusyMsg] = useState('');
  const [okMsg, setOkMsg] = useState('');
  const [errMsg, setErrMsg] = useState('');

  // Create / Edit Exam form
  const [showExamForm, setShowExamForm] = useState(false);
  const [editingExamId, setEditingExamId] = useState<number | null>(null);
  const [examTitle, setExamTitle] = useState('');
  const [examSlug, setExamSlug] = useState('');
  const [examState, setExamState] = useState('Odisha');
  const [examBoard, setExamBoard] = useState('');
  const [examDate, setExamDate] = useState('');
  const [examSortOrder, setExamSortOrder] = useState('');
  const [examStatus, setExamStatus] = useState<'published' | 'draft'>('published');
  const [examLatest, setExamLatest] = useState(true);
  const [stateFilter, setStateFilter] = useState('all');

  // PDF Upload / URL add
  const [uploadFiles, setUploadFiles] = useState<FileList | null>(null);
  const [uploadLabel, setUploadLabel] = useState('');
  const [uploadOfficialUrl, setUploadOfficialUrl] = useState('');
  const [urlBulkText, setUrlBulkText] = useState('');
  const [urlBulkLabel, setUrlBulkLabel] = useState('');
  const [pageHints, setPageHints] = useState<Record<number, string>>({});

  // Bulk Import CSV/JSON
  const [importPdfId, setImportPdfId] = useState<number>(0);
  const [importText, setImportText] = useState('');
  const [importReplace, setImportReplace] = useState(false);

  // Manual Record Editor
  const [recordDraft, setRecordDraft] = useState<RecordDraft | null>(null);

  const loadExamList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(apiUrl, { cache: 'no-store' });
      const json = (await res.json()) as {
        ok?: boolean;
        exams?: ResultExamRecord[];
        aiConfigured?: boolean;
        r2Connected?: boolean;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setErrMsg(json.error || 'Failed to load result exams.');
        return;
      }
      setExams(json.exams || []);
      setAiConfigured(Boolean(json.aiConfigured));
      setR2Connected(Boolean(json.r2Connected));
    } catch {
      setErrMsg('Network error loading result exams.');
    } finally {
      setLoading(false);
    }
  }, [apiUrl]);

  const loadExamDetail = useCallback(
    async (examId: number, q = '', p = 1) => {
      try {
        const params = new URLSearchParams({ examId: String(examId), page: String(p) });
        if (q.trim()) params.set('q', q.trim());
        const res = await fetch(`${apiUrl}?${params.toString()}`, { cache: 'no-store' });
        const json = (await res.json()) as {
          ok?: boolean;
          exam?: ResultExamRecord;
          pdfs?: ResultPdfRecord[];
          records?: ResultCandidateRecord[];
          totalRecords?: number;
          page?: number;
          totalPages?: number;
          aiConfigured?: boolean;
          r2Connected?: boolean;
          error?: string;
        };
        if (!res.ok || !json.ok) {
          setErrMsg(json.error || 'Failed to load exam details.');
          return;
        }
        setSelectedExam(json.exam || null);
        const list = json.pdfs || [];
        setPdfs(list);
        setRecords(json.records || []);
        setTotalRecords(json.totalRecords || 0);
        setPage(json.page || 1);
        setTotalPages(json.totalPages || 1);
        setAiConfigured(Boolean(json.aiConfigured));
        setR2Connected(Boolean(json.r2Connected));
        if (list.length > 0 && !list.some(x => x.id === importPdfId)) {
          setImportPdfId(list[0].id);
        }
      } catch {
        setErrMsg('Network error loading exam details.');
      }
    },
    [apiUrl, importPdfId]
  );

  useEffect(() => {
    loadExamList();
  }, [loadExamList]);

  useEffect(() => {
    if (selectedExamId) {
      loadExamDetail(selectedExamId, recordSearch, page);
    }
  }, [selectedExamId, page, loadExamDetail, recordSearch]);

  const openNewExam = () => {
    setEditingExamId(null);
    setExamTitle('');
    setExamSlug('');
    setExamState(stateFilter !== 'all' ? stateFilter : 'Odisha');
    setExamBoard('');
    setExamDate('');
    setExamSortOrder('');
    setExamStatus('published');
    setExamLatest(true);
    setShowExamForm(true);
    setOkMsg('');
    setErrMsg('');
  };

  const openEditExam = (ex: ResultExamRecord) => {
    setEditingExamId(ex.id);
    setExamTitle(ex.title);
    setExamSlug(ex.slug);
    setExamState(ex.stateName);
    setExamBoard(ex.boardName);
    setExamDate(ex.resultDate);
    setExamSortOrder(ex.sortOrder > 0 ? String(ex.sortOrder) : '');
    setExamStatus(ex.status);
    setExamLatest(ex.isLatest);
    setShowExamForm(true);
    setOkMsg('');
    setErrMsg('');
  };

  const availableStates = Array.from(new Set(exams.map(e => e.stateName).filter(Boolean))).sort((a, b) =>
    a === 'All India' ? -1 : b === 'All India' ? 1 : a.localeCompare(b)
  );
  const displayedExams = stateFilter === 'all' ? exams : exams.filter(e => e.stateName === stateFilter);
  // Premium UI helpers (display only): quick name search over the visible list + headline stats.
  const [examQuery, setExamQuery] = useState('');
  const examQueryNorm = examQuery.trim().toLowerCase();
  const listedExams = examQueryNorm
    ? displayedExams.filter(e => `${e.title} ${e.stateName} ${e.boardName} ${e.slug}`.toLowerCase().includes(examQueryNorm))
    : displayedExams;
  const stats = {
    exams: exams.length,
    published: exams.filter(e => e.status === 'published').length,
    drafts: exams.filter(e => e.status === 'draft').length,
    pdfs: exams.reduce((n, e) => n + (e.pdfCount || 0), 0),
    records: exams.reduce((n, e) => n + (e.recordCount || 0), 0),
  };
  // Public result pages live on the main site (the admin may run on its own subdomain).
  const publicOrigin =
    typeof window !== 'undefined' && /^setup\./i.test(window.location.hostname) ? 'https://cbtrank.com' : '';
  const jumpTo = (id: string) => {
    if (typeof document === 'undefined') return;
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  // Full-width list: after an exam is picked, bring its details (rendered below the list) into view.
  const scrollToDetailRef = useRef(false);
  useEffect(() => {
    if (!scrollToDetailRef.current || !selectedExam || selectedExam.id !== selectedExamId) return;
    scrollToDetailRef.current = false;
    const t = setTimeout(() => jumpTo('res-exam-detail'), 60);
    return () => clearTimeout(t);
  }, [selectedExam, selectedExamId]);

  const handleMoveExam = async (examId: number, direction: -1 | 1) => {
    const idx = displayedExams.findIndex(e => e.id === examId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= displayedExams.length) return;

    const reorderedSlice = [...displayedExams];
    const [moved] = reorderedSlice.splice(idx, 1);
    reorderedSlice.splice(targetIdx, 0, moved);
    const orderedIds = reorderedSlice.map(e => e.id);

    // Update UI immediately
    if (stateFilter === 'all') {
      setExams(reorderedSlice.map((e, i) => ({ ...e, sortOrder: i + 1 })));
    } else {
      const orderMap = new Map(orderedIds.map((idVal, i) => [idVal, i + 1]));
      setExams(prev =>
        prev
          .map(e => (orderMap.has(e.id) ? { ...e, sortOrder: orderMap.get(e.id)! } : e))
          .sort((a, b) => {
            const ao = a.sortOrder > 0 ? a.sortOrder : 999999;
            const bo = b.sortOrder > 0 ? b.sortOrder : 999999;
            return ao !== bo ? ao - bo : b.id - a.id;
          })
      );
    }

    setBusyMsg('Saving exam position...');
    setOkMsg('');
    setErrMsg('');
    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reorder_exams', orderedIds }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setErrMsg(json.error || 'Could not save new exam order.');
        await loadExamList();
        return;
      }
      setOkMsg('Exam display order updated!');
      await loadExamList();
    } catch {
      setErrMsg('Network error while saving exam order.');
      await loadExamList();
    } finally {
      setBusyMsg('');
    }
  };

  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setOkMsg('');
    setErrMsg('');
    setBusyMsg('Saving exam...');
    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: editingExamId ? 'update_exam' : 'create_exam',
          id: editingExamId,
          title: examTitle,
          slug: examSlug,
          stateName: examState,
          boardName: examBoard,
          resultDate: examDate,
          sortOrder: examSortOrder ? parseInt(examSortOrder, 10) || 0 : 0,
          status: examStatus,
          isLatest: examLatest,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; exam?: ResultExamRecord; error?: string };
      if (!res.ok || !json.ok) {
        setErrMsg(json.error || 'Could not save exam.');
        return;
      }
      setShowExamForm(false);
      setOkMsg(editingExamId ? 'Exam updated.' : 'Exam created successfully!');
      await loadExamList();
      if (json.exam?.id) {
        setSelectedExamId(json.exam.id);
        setPage(1);
      } else if (editingExamId) {
        await loadExamDetail(editingExamId, recordSearch, page);
      }
    } finally {
      setBusyMsg('');
    }
  };

  const handleDeleteExam = async (ex: ResultExamRecord) => {
    if (!confirm(`Delete "${ex.title}" and ALL its PDFs and extracted result records?`)) return;
    setBusyMsg('Deleting exam...');
    setOkMsg('');
    setErrMsg('');
    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete_exam', id: ex.id }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setErrMsg(json.error || 'Failed to delete exam.');
        return;
      }
      setOkMsg('Exam deleted.');
      if (selectedExamId === ex.id) {
        setSelectedExamId(null);
        setSelectedExam(null);
        setPdfs([]);
        setRecords([]);
      }
      await loadExamList();
    } finally {
      setBusyMsg('');
    }
  };

  const handleUploadPdfs = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExamId || !uploadFiles || uploadFiles.length === 0) return;
    setBusyMsg(`Uploading ${uploadFiles.length} PDF(s) to R2...`);
    setOkMsg('');
    setErrMsg('');
    try {
      const fd = new FormData();
      fd.set('resultExamId', String(selectedExamId));
      if (uploadLabel.trim()) fd.set('label', uploadLabel.trim());
      if (uploadOfficialUrl.trim()) fd.set('officialPdfUrl', uploadOfficialUrl.trim());
      Array.from(uploadFiles).forEach(f => fd.append('files', f));
      const res = await fetch(apiUrl, { method: 'POST', body: fd });
      const json = (await res.json()) as { ok?: boolean; uploadedCount?: number; error?: string };
      if (!res.ok || !json.ok) {
        setErrMsg(json.error || 'PDF upload failed.');
        return;
      }
      setUploadFiles(null);
      setUploadLabel('');
      setUploadOfficialUrl('');
      setOkMsg(`Uploaded ${json.uploadedCount || 0} PDF file(s) to R2 successfully.`);
      await loadExamList();
      await loadExamDetail(selectedExamId, recordSearch, page);
    } finally {
      setBusyMsg('');
    }
  };

  const handleAddPdfUrls = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExamId || !urlBulkText.trim()) return;
    setBusyMsg('Saving official PDF URL(s)...');
    setOkMsg('');
    setErrMsg('');
    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_pdf_url',
          resultExamId: selectedExamId,
          label: urlBulkLabel,
          urls: urlBulkText,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; addedCount?: number; error?: string };
      if (!res.ok || !json.ok) {
        setErrMsg(json.error || 'Could not add PDF URL.');
        return;
      }
      setUrlBulkText('');
      setUrlBulkLabel('');
      setOkMsg(`Added ${json.addedCount || 0} official PDF link(s).`);
      await loadExamList();
      await loadExamDetail(selectedExamId, recordSearch, page);
    } finally {
      setBusyMsg('');
    }
  };

  const handleAiExtract = async (pdf: ResultPdfRecord) => {
    if (!selectedExamId) return;
    setBusyMsg(`Analyzing "${pdf.label}" with AI... This may take 15–30 seconds.`);
    setOkMsg('');
    setErrMsg('');
    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'extract_pdf_ai',
          pdfId: pdf.id,
          pageHint: pageHints[pdf.id] || '',
          replaceExisting: true,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        inserted?: number;
        totalForPdf?: number;
        note?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setErrMsg(json.error || 'AI extraction failed.');
        await loadExamDetail(selectedExamId, recordSearch, page);
        return;
      }
      setOkMsg(`AI extracted ${json.inserted || 0} record(s) from "${pdf.label}"! ${json.note || ''}`);
      await loadExamList();
      await loadExamDetail(selectedExamId, recordSearch, 1);
    } finally {
      setBusyMsg('');
    }
  };

  const handleDeletePdf = async (pdf: ResultPdfRecord) => {
    if (!selectedExamId || !confirm(`Delete PDF "${pdf.label}" and all its extracted records?`)) return;
    setBusyMsg('Deleting PDF...');
    setOkMsg('');
    setErrMsg('');
    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete_pdf', pdfId: pdf.id }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setErrMsg(json.error || 'Could not delete PDF.');
        return;
      }
      setOkMsg('PDF removed.');
      await loadExamList();
      await loadExamDetail(selectedExamId, recordSearch, 1);
    } finally {
      setBusyMsg('');
    }
  };

  const handleImportRecords = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExamId || !importPdfId || !importText.trim()) return;
    setBusyMsg('Importing candidate rows...');
    setOkMsg('');
    setErrMsg('');
    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'import_records',
          pdfId: importPdfId,
          rawText: importText,
          replaceExisting: importReplace,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; inserted?: number; error?: string };
      if (!res.ok || !json.ok) {
        setErrMsg(json.error || 'Import failed.');
        return;
      }
      setImportText('');
      setOkMsg(`Imported ${json.inserted || 0} candidate row(s) successfully!`);
      await loadExamList();
      await loadExamDetail(selectedExamId, recordSearch, 1);
    } finally {
      setBusyMsg('');
    }
  };

  const handleSaveRecordDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recordDraft || !selectedExamId) return;
    setBusyMsg('Saving candidate record...');
    setOkMsg('');
    setErrMsg('');
    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_record',
          ...recordDraft,
          resultExamId: selectedExamId,
          pageNumber: parseInt(recordDraft.pageNumber || '0', 10) || 0,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setErrMsg(json.error || 'Could not save record.');
        return;
      }
      setRecordDraft(null);
      setOkMsg('Candidate record saved.');
      await loadExamList();
      await loadExamDetail(selectedExamId, recordSearch, page);
    } finally {
      setBusyMsg('');
    }
  };

  const handleDeleteRecord = async (rec: ResultCandidateRecord) => {
    if (!selectedExamId || !confirm(`Delete record for Roll No "${rec.rollNumber}"?`)) return;
    setBusyMsg('Deleting record...');
    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete_record', id: rec.id }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setErrMsg(json.error || 'Could not delete record.');
        return;
      }
      setOkMsg('Record deleted.');
      await loadExamList();
      await loadExamDetail(selectedExamId, recordSearch, page);
    } finally {
      setBusyMsg('');
    }
  };

  return (
    <div className="res-pro">
      <div className="admin-card res-pro-hero" style={{ paddingBottom: 16, marginBottom: 18 }}>
        <div className="admin-card-header" style={{ marginBottom: 0, borderBottom: 'none', paddingBottom: 0 }}>
          <div>
            <div className="res-pro-eyebrow">Results Console</div>
            <h2>📋 Exam Results &amp; AI PDF Manager</h2>
            <div className="res-pro-sub" style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
              Add state-wise exams, upload single/multiple result PDFs, extract candidate data with AI (with exact PDF page &amp; row proof), and manage verified records.
            </div>
            <div className="res-adm-status-bar">
              <span className={`res-adm-chip ${r2Connected ? 'ok' : 'warn'}`}>
                {r2Connected ? '✓ R2 PDF Storage Connected' : '⚠ R2 Not Connected'}
              </span>
              <span className={`res-adm-chip ${aiConfigured ? 'ok' : 'warn'}`}>
                {aiConfigured ? '✓ Gemini AI Extractor Ready' : '⚠ Add GEMINI_API_KEY in Pages Secrets for AI Extraction'}
              </span>
            </div>
          </div>
          <button type="button" className="btn btn-primary res-pro-cta" onClick={openNewExam}>
            + Add Result Exam
          </button>
        </div>
        <div className="res-pro-stats" aria-label="Results overview">
          <div className="res-pro-stat"><span>Total Exams</span><strong>{stats.exams.toLocaleString('en-IN')}</strong></div>
          <div className="res-pro-stat ok"><span>Published</span><strong>{stats.published.toLocaleString('en-IN')}</strong></div>
          <div className="res-pro-stat muted"><span>Drafts</span><strong>{stats.drafts.toLocaleString('en-IN')}</strong></div>
          <div className="res-pro-stat"><span>Result PDFs</span><strong>{stats.pdfs.toLocaleString('en-IN')}</strong></div>
          <div className="res-pro-stat accent"><span>Searchable Records</span><strong>{stats.records.toLocaleString('en-IN')}</strong></div>
        </div>
      </div>

      {busyMsg && <div className="res-adm-alert ok">⏳ {busyMsg}</div>}
      {okMsg && <div className="res-adm-alert ok">✓ {okMsg}</div>}
      {errMsg && <div className="res-adm-alert err">⚠ {errMsg}</div>}

      {showExamForm && (
        <div className="res-adm-card res-pro-form-card" style={{ marginBottom: 18 }}>
          <h3>{editingExamId ? '✏️ Edit Result Exam' : '➕ Add New State-Wise Result Exam'}</h3>
          <form onSubmit={handleSaveExam}>
            <div className="res-adm-row-2">
              <div className="res-adm-field">
                <label>Exam Title *</label>
                <input
                  value={examTitle}
                  onChange={e => setExamTitle(e.target.value)}
                  placeholder="e.g., OSSC CHSL Final Result 2026"
                  required
                />
              </div>
              <div className="res-adm-field">
                <label>State / UT *</label>
                <select value={examState} onChange={e => setExamState(e.target.value)}>
                  {ALL_RESULT_STATES.map(st => (
                    <option key={st.slug} value={st.name}>{st.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="res-adm-row-2">
              <div className="res-adm-field">
                <label>Custom Slug (optional, SEO URL)</label>
                <input
                  value={examSlug}
                  onChange={e => setExamSlug(e.target.value)}
                  placeholder="auto-generated-from-title"
                />
              </div>
              <div className="res-adm-field">
                <label>Recruitment Board (optional)</label>
                <input
                  value={examBoard}
                  onChange={e => setExamBoard(e.target.value)}
                  placeholder="e.g., OSSC / OSSSC / SSC / RRB"
                />
              </div>
            </div>
            <div className="res-adm-row-2">
              <div className="res-adm-field">
                <label>Result Date (optional)</label>
                <input
                  value={examDate}
                  onChange={e => setExamDate(e.target.value)}
                  placeholder="e.g., 19 Dec 2026"
                />
              </div>
              <div className="res-adm-field">
                <label>Visibility Status</label>
                <select value={examStatus} onChange={e => setExamStatus(e.target.value === 'draft' ? 'draft' : 'published')}>
                  <option value="published">Published (Live on /results)</option>
                  <option value="draft">Draft (Hidden)</option>
                </select>
              </div>
            </div>
            <div className="res-adm-row-2">
              <div className="res-adm-field">
                <label>Display Position (optional, 1 = top)</label>
                <input
                  type="number"
                  min={1}
                  value={examSortOrder}
                  onChange={e => setExamSortOrder(e.target.value)}
                  placeholder="Auto (bottom)"
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', paddingTop: 18 }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                  <input type="checkbox" checked={examLatest} onChange={e => setExamLatest(e.target.checked)} />
                  Show &ldquo;Latest&rdquo; badge
                </label>
              </div>
            </div>
            <div className="res-adm-actions">
              <button type="submit" className="btn btn-primary" disabled={Boolean(busyMsg)}>
                {editingExamId ? 'Update Exam' : 'Create Exam'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setShowExamForm(false)}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="res-adm-grid">
        {/* Left: State-Wise Exams List */}
        <aside className="res-adm-card res-pro-list" id="res-exam-list">
          <h3>Added Result Exams <span className="res-pro-count">{displayedExams.length}</span></h3>
          <div className="res-pro-search">
            <span aria-hidden>🔍</span>
            <input
              type="search"
              value={examQuery}
              onChange={e => setExamQuery(e.target.value)}
              placeholder="Search exam, state, board…"
              aria-label="Search exams"
            />
          </div>
          {availableStates.length > 0 && (
            <div className="res-adm-field">
              <label htmlFor="res-adm-state-filter">Filter by State (to reorder)</label>
              <select
                id="res-adm-state-filter"
                value={stateFilter}
                onChange={e => setStateFilter(e.target.value)}
              >
                <option value="all">All States ({exams.length})</option>
                {availableStates.map(st => (
                  <option key={st} value={st}>
                    {st} ({exams.filter(e => e.stateName === st).length})
                  </option>
                ))}
              </select>
            </div>
          )}
          {loading ? (
            <div style={{ fontSize: 13, color: '#64748b' }}>Loading exams...</div>
          ) : displayedExams.length === 0 ? (
            <div style={{ fontSize: 13, color: '#64748b', lineHeight: 1.5 }}>
              No result exams added yet. Click <strong>+ Add Result Exam</strong> to create your first state-wise exam.
            </div>
          ) : listedExams.length === 0 ? (
            <div className="res-pro-empty">No exam matches “{examQuery}”.</div>
          ) : (
            <div className="res-pro-list-scroll">
            {listedExams.map(ex => {
              // position + reorder always use the real (state-filtered) order, never the search result
              const idx = displayedExams.findIndex(e => e.id === ex.id);
              return (
              <div key={ex.id} className="res-adm-exam-wrap">
                <button
                  type="button"
                  className={`res-adm-exam-item${selectedExamId === ex.id ? ' active' : ''}`}
                  onClick={() => {
                    scrollToDetailRef.current = true;
                    setSelectedExamId(ex.id);
                    setPage(1);
                    setRecordSearch('');
                    setRecordDraft(null);
                    setOkMsg('');
                    setErrMsg('');
                  }}
                >
                  <strong>
                    <span className="res-adm-pos-badge">#{idx + 1}</span>
                    {ex.title}
                  </strong>
                  <small>
                    {ex.stateName} • {ex.pdfCount} PDF{ex.pdfCount === 1 ? '' : 's'} • {ex.recordCount} row{ex.recordCount === 1 ? '' : 's'} • {ex.status}
                  </small>
                  <span className="res-pro-pills">
                    <span className={`res-pro-pill ${ex.status === 'published' ? 'ok' : 'muted'}`}>{ex.status === 'published' ? '● Published' : '○ Draft'}</span>
                    {ex.isLatest && <span className="res-pro-pill new">Latest</span>}
                    <span className="res-pro-pill">{ex.recordCount.toLocaleString('en-IN')} rows</span>
                  </span>
                </button>
                {!examQueryNorm && (
                <div className="res-adm-order-btns">
                  <button
                    type="button"
                    className="res-adm-order-btn"
                    title="Move up"
                    aria-label={`Move ${ex.title} up`}
                    disabled={idx === 0 || Boolean(busyMsg)}
                    onClick={() => handleMoveExam(ex.id, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="res-adm-order-btn"
                    title="Move down"
                    aria-label={`Move ${ex.title} down`}
                    disabled={idx === displayedExams.length - 1 || Boolean(busyMsg)}
                    onClick={() => handleMoveExam(ex.id, 1)}
                  >
                    ↓
                  </button>
                </div>
                )}
              </div>
              );
            })}
            </div>
          )}
        </aside>

        {/* Right: Selected Exam PDFs + AI Extraction + Candidate Records */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, minWidth: 0 }}>
          {!selectedExam ? (
            <div className="res-adm-card res-pro-placeholder" style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>
              <div className="res-pro-placeholder-icon" aria-hidden>📄</div>
              Select an exam above (or create a new one) to upload single/multiple PDFs, run AI extraction, and manage candidate records.
            </div>
          ) : (
            <>
              <div className="res-adm-card res-pro-exam-head" id="res-exam-detail">
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
                  <div style={{ minWidth: 0 }}>
                    <div className="res-pro-chips">
                      <span className={`res-pro-pill ${selectedExam.status === 'published' ? 'ok' : 'muted'}`}>{selectedExam.status === 'published' ? '● Published' : '○ Draft'}</span>
                      {selectedExam.isLatest && <span className="res-pro-pill new">Latest</span>}
                      <span className="res-pro-pill">📍 {selectedExam.stateName}</span>
                      {selectedExam.boardName && <span className="res-pro-pill">🏛️ {selectedExam.boardName}</span>}
                      {selectedExam.resultDate && <span className="res-pro-pill">📅 {selectedExam.resultDate}</span>}
                    </div>
                    <h3 style={{ marginBottom: 4 }}>{selectedExam.title}</h3>
                    <div style={{ fontSize: 12.5, color: '#64748b' }}>
                      State: <strong>{selectedExam.stateName}</strong> • Public URL:{' '}
                      <a href={`${publicOrigin}/results/${selectedExam.slug}`} target="_blank" rel="noopener" style={{ color: '#2563eb' }}>
                        /results/{selectedExam.slug} ↗
                      </a>
                    </div>
                    <div className="res-pro-mini-stats">
                      <span><strong>{selectedExam.pdfCount}</strong> PDF{selectedExam.pdfCount === 1 ? '' : 's'}</span>
                      <span><strong>{selectedExam.recordCount.toLocaleString('en-IN')}</strong> searchable rows</span>
                    </div>
                  </div>
                  <div className="res-adm-actions">
                    <button type="button" className="btn btn-secondary res-pro-back" onClick={() => jumpTo('res-exam-list')}>
                      ↑ All Exams
                    </button>
                    <a className="btn btn-primary" href={`${publicOrigin}/results/${selectedExam.slug}`} target="_blank" rel="noopener">
                      View Live Page ↗
                    </a>
                    <button type="button" className="btn btn-secondary" onClick={() => openEditExam(selectedExam)}>
                      Edit Exam
                    </button>
                    <button type="button" className="btn btn-secondary res-pro-danger" onClick={() => handleDeleteExam(selectedExam)}>
                      Delete Exam
                    </button>
                  </div>
                </div>
                <nav className="res-pro-steps" aria-label="Sections">
                  <button type="button" onClick={() => jumpTo('res-step-upload')}><b>1</b> Upload PDFs</button>
                  <button type="button" onClick={() => jumpTo('res-step-pdfs')}><b>2</b> Attached PDFs</button>
                  <button type="button" onClick={() => jumpTo('res-step-parser')}><b>2b</b> Free Parser</button>
                  {pdfs.length > 0 && <button type="button" onClick={() => jumpTo('res-step-import')}><b>3</b> CSV / JSON</button>}
                  <button type="button" onClick={() => jumpTo('res-step-records')}><b>4</b> Records</button>
                </nav>
              </div>

              {/* Upload Multiple PDFs to R2 */}
              <div className="res-adm-card res-pro-section" id="res-step-upload">
                <h3><span className="res-pro-step">1</span> Upload Single or Multiple Result PDFs (Cloudflare R2)</h3>
                <form onSubmit={handleUploadPdfs}>
                  <div className="res-adm-row-2">
                    <div className="res-adm-field">
                      <label>Select PDF File(s) *</label>
                      <input
                        type="file"
                        multiple
                        accept=".pdf,application/pdf"
                        onChange={e => setUploadFiles(e.target.files)}
                        required
                      />
                    </div>
                    <div className="res-adm-field">
                      <label>Label / Part Name (optional)</label>
                      <input
                        value={uploadLabel}
                        onChange={e => setUploadLabel(e.target.value)}
                        placeholder="e.g., Merit List / Shortlisted Roll Nos"
                      />
                    </div>
                  </div>
                  <div className="res-adm-field">
                    <label>Official Board PDF URL (optional, for single PDF verification link)</label>
                    <input
                      value={uploadOfficialUrl}
                      onChange={e => setUploadOfficialUrl(e.target.value)}
                      placeholder="https://official-board.gov.in/.../result.pdf"
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={Boolean(busyMsg) || !uploadFiles?.length}>
                    Upload PDF(s) to R2
                  </button>
                </form>

                <hr style={{ border: 'none', borderTop: '1px solid #e2e8f0', margin: '18px 0' }} />

                <h3>Or Add Official Board PDF URL(s) Directly</h3>
                <form onSubmit={handleAddPdfUrls}>
                  <div className="res-adm-field">
                    <label>Paste 1 or Multiple PDF URLs (one URL per line)</label>
                    <textarea
                      rows={3}
                      value={urlBulkText}
                      onChange={e => setUrlBulkText(e.target.value)}
                      placeholder={'https://example.gov.in/result-part-1.pdf\nhttps://example.gov.in/result-part-2.pdf'}
                    />
                  </div>
                  <div className="res-adm-row-2">
                    <div className="res-adm-field">
                      <label>Label Prefix (optional)</label>
                      <input
                        value={urlBulkLabel}
                        onChange={e => setUrlBulkLabel(e.target.value)}
                        placeholder="e.g., Official Merit List"
                      />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 12 }}>
                      <button type="submit" className="btn btn-secondary" disabled={Boolean(busyMsg) || !urlBulkText.trim()}>
                        Add PDF URL(s)
                      </button>
                    </div>
                  </div>
                </form>
              </div>

              {/* Attached PDFs + AI Extraction Trigger */}
              <div className="res-adm-card res-pro-section" id="res-step-pdfs">
                <h3><span className="res-pro-step">2</span> Attached Result PDFs &amp; AI Extraction <span className="res-pro-count">{pdfs.length}</span></h3>
                {pdfs.length === 0 ? (
                  <div style={{ fontSize: 13, color: '#64748b' }}>
                    No PDFs attached yet. Upload PDF file(s) or add official PDF URL(s) above.
                  </div>
                ) : (
                  pdfs.map(pdf => (
                    <div key={pdf.id} className="res-adm-pdf-row">
                      <div className="res-adm-pdf-meta">
                        <strong>{pdf.label}</strong>
                        <span>
                          Status: <b>{pdf.extractionStatus.toUpperCase()}</b> • Rows: <b>{pdf.extractedCount}</b>
                          {pdf.aiProvider ? ` • Source: ${pdf.aiProvider}` : ''}
                        </span>
                        <span>
                          Official:{' '}
                          <a href={pdf.officialPdfUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#2563eb' }}>
                            {pdf.officialPdfUrl}
                          </a>
                        </span>
                        {pdf.extractionNote && <span style={{ color: '#475569' }}>Note: {pdf.extractionNote}</span>}
                      </div>
                      <div className="res-adm-actions">
                        <input
                          type="text"
                          value={pageHints[pdf.id] || ''}
                          onChange={e => setPageHints(prev => ({ ...prev, [pdf.id]: e.target.value }))}
                          placeholder="Pages (e.g. 1-5)"
                          style={{ width: 112, padding: '6px 8px', fontSize: 12, borderRadius: 7, border: '1px solid #cbd5e1' }}
                        />
                        <button
                          type="button"
                          className="btn btn-primary"
                          disabled={Boolean(busyMsg)}
                          onClick={() => handleAiExtract(pdf)}
                        >
                          ✨ Extract with AI
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          disabled={Boolean(busyMsg)}
                          onClick={() => handleDeletePdf(pdf)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Free pdf.js parser: exact rows + row position for the public highlight */}
              <div id="res-step-parser" className="res-pro-anchor" />
              <ResultsPdfParser
                key={selectedExamId}
                base={base}
                pdfs={pdfs}
                onImported={async () => {
                  await loadExamList();
                  if (selectedExamId) await loadExamDetail(selectedExamId, recordSearch, 1);
                }}
              />

              {/* Bulk CSV / JSON Import (great for huge 100+ page merit lists) */}
              {pdfs.length > 0 && (
                <div className="res-adm-card res-pro-section" id="res-step-import">
                  <h3><span className="res-pro-step">3</span> Bulk Import CSV / JSON Rows (For Large PDFs)</h3>
                  <form onSubmit={handleImportRecords}>
                    <div className="res-adm-row-2">
                      <div className="res-adm-field">
                        <label>Attach to PDF</label>
                        <select value={importPdfId} onChange={e => setImportPdfId(Number(e.target.value))}>
                          {pdfs.map(p => (
                            <option key={p.id} value={p.id}>{p.label}</option>
                          ))}
                        </select>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', paddingTop: 18 }}>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
                          <input type="checkbox" checked={importReplace} onChange={e => setImportReplace(e.target.checked)} />
                          Replace existing rows for this PDF
                        </label>
                      </div>
                    </div>
                    <div className="res-adm-field">
                      <label>CSV (Header: roll_number,candidate_name,dob,category,marks,status_text,page_number,row_or_serial,source_line_snippet) or JSON Array</label>
                      <textarea
                        rows={4}
                        value={importText}
                        onChange={e => setImportText(e.target.value)}
                        placeholder={'roll_number,candidate_name,dob,category,marks,status_text,page_number,row_or_serial\n2401001234,Rahul Kumar,1999-05-12,UR,152.5,Selected,3,14'}
                      />
                    </div>
                    <button type="submit" className="btn btn-secondary" disabled={Boolean(busyMsg) || !importText.trim()}>
                      Import Candidate Rows
                    </button>
                  </form>
                </div>
              )}

              {/* Candidate Records Viewer & Mistake Fix Editor */}
              <div className="res-adm-card res-pro-section" id="res-step-records">
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, alignItems: 'center', marginBottom: 12 }}>
                  <h3 style={{ margin: 0 }}><span className="res-pro-step">4</span> Stored Result Records <span className="res-pro-count">{totalRecords.toLocaleString('en-IN')}</span></h3>
                  <div className="res-adm-actions">
                    <input
                      type="search"
                      value={recordSearch}
                      onChange={e => {
                        setRecordSearch(e.target.value);
                        setPage(1);
                      }}
                      placeholder="Search roll no / name..."
                      className="res-pro-record-search"
                      style={{ padding: '6px 10px', fontSize: 12.5, borderRadius: 7, border: '1px solid #cbd5e1' }}
                    />
                    {pdfs.length > 0 && (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() =>
                          setRecordDraft({
                            resultPdfId: pdfs[0].id,
                            rollNumber: '',
                            candidateName: '',
                            dob: '',
                            category: '',
                            gender: '',
                            rankOrMerit: '',
                            marks: '',
                            statusText: '',
                            postName: '',
                            remarks: '',
                            pageNumber: '1',
                            rowOrSerial: '',
                            sourceLineSnippet: '',
                          })
                        }
                      >
                        + Add Row
                      </button>
                    )}
                  </div>
                </div>

                {recordDraft && (
                  <form onSubmit={handleSaveRecordDraft} style={{ border: '1px solid #bfdbfe', background: '#eff6ff', borderRadius: 10, padding: 14, marginBottom: 14 }}>
                    <h3 style={{ marginBottom: 10 }}>{recordDraft.id ? `Edit Record #${recordDraft.id}` : 'Add Candidate Record'}</h3>
                    <div className="res-adm-row-2">
                      <div className="res-adm-field">
                        <label>Roll Number *</label>
                        <input value={recordDraft.rollNumber} onChange={e => setRecordDraft({ ...recordDraft, rollNumber: e.target.value })} required />
                      </div>
                      <div className="res-adm-field">
                        <label>Candidate Name</label>
                        <input value={recordDraft.candidateName} onChange={e => setRecordDraft({ ...recordDraft, candidateName: e.target.value })} />
                      </div>
                      <div className="res-adm-field">
                        <label>DOB</label>
                        <input value={recordDraft.dob} onChange={e => setRecordDraft({ ...recordDraft, dob: e.target.value })} placeholder="YYYY-MM-DD or DD-MM-YYYY" />
                      </div>
                      <div className="res-adm-field">
                        <label>Category</label>
                        <input value={recordDraft.category} onChange={e => setRecordDraft({ ...recordDraft, category: e.target.value })} />
                      </div>
                      <div className="res-adm-field">
                        <label>Marks / Score</label>
                        <input value={recordDraft.marks} onChange={e => setRecordDraft({ ...recordDraft, marks: e.target.value })} />
                      </div>
                      <div className="res-adm-field">
                        <label>Rank / Merit</label>
                        <input value={recordDraft.rankOrMerit} onChange={e => setRecordDraft({ ...recordDraft, rankOrMerit: e.target.value })} />
                      </div>
                      <div className="res-adm-field">
                        <label>Status</label>
                        <input value={recordDraft.statusText} onChange={e => setRecordDraft({ ...recordDraft, statusText: e.target.value })} placeholder="Selected / Qualified" />
                      </div>
                      <div className="res-adm-field">
                        <label>Post Name</label>
                        <input value={recordDraft.postName} onChange={e => setRecordDraft({ ...recordDraft, postName: e.target.value })} />
                      </div>
                      <div className="res-adm-field">
                        <label>PDF Page Number</label>
                        <input type="number" min={0} value={recordDraft.pageNumber} onChange={e => setRecordDraft({ ...recordDraft, pageNumber: e.target.value })} />
                      </div>
                      <div className="res-adm-field">
                        <label>Serial / Row No in PDF</label>
                        <input value={recordDraft.rowOrSerial} onChange={e => setRecordDraft({ ...recordDraft, rowOrSerial: e.target.value })} />
                      </div>
                    </div>
                    <div className="res-adm-field">
                      <label>Exact PDF Line Snippet</label>
                      <textarea rows={2} value={recordDraft.sourceLineSnippet} onChange={e => setRecordDraft({ ...recordDraft, sourceLineSnippet: e.target.value })} />
                    </div>
                    <div className="res-adm-actions">
                      <button type="submit" className="btn btn-primary" disabled={Boolean(busyMsg)}>Save Record</button>
                      <button type="button" className="btn btn-secondary" onClick={() => setRecordDraft(null)}>Cancel</button>
                    </div>
                  </form>
                )}

                <div className="res-adm-table-wrap res-pro-table-wrap">
                  <table className="res-adm-table">
                    <thead>
                      <tr>
                        <th>Roll No</th>
                        <th>Name</th>
                        <th>Cat / Marks / Status</th>
                        <th>PDF Proof (Page &amp; Row)</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {records.length === 0 ? (
                        <tr>
                          <td colSpan={5} style={{ textAlign: 'center', color: '#64748b', padding: 20 }}>
                            No records stored yet. Run AI extraction or import CSV/JSON rows above.
                          </td>
                        </tr>
                      ) : (
                        records.map(r => (
                          <tr key={r.id}>
                            <td><strong>{r.rollNumber}</strong></td>
                            <td>
                              {r.candidateName || '—'}
                              {r.dob && <div style={{ fontSize: 11, color: '#64748b' }}>DOB: {r.dob}</div>}
                            </td>
                            <td>
                              {[r.category, r.marks ? `Marks: ${r.marks}` : '', r.statusText].filter(Boolean).join(' • ') || '—'}
                            </td>
                            <td>
                              <div style={{ fontSize: 11.5, fontWeight: 700, color: '#1e3a8a' }}>
                                Page {r.pageNumber || '—'}{r.rowOrSerial ? ` • Row ${r.rowOrSerial}` : ''}
                              </div>
                              {r.sourceLineSnippet && <div className="res-adm-snippet">{r.sourceLineSnippet}</div>}
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: 6 }}>
                                <button
                                  type="button"
                                  className="btn btn-secondary"
                                  style={{ padding: '4px 8px', fontSize: 11 }}
                                  onClick={() =>
                                    setRecordDraft({
                                      id: r.id,
                                      resultPdfId: r.resultPdfId,
                                      rollNumber: r.rollNumber,
                                      candidateName: r.candidateName,
                                      dob: r.dob,
                                      category: r.category,
                                      gender: r.gender,
                                      rankOrMerit: r.rankOrMerit,
                                      marks: r.marks,
                                      statusText: r.statusText,
                                      postName: r.postName,
                                      remarks: r.remarks,
                                      pageNumber: String(r.pageNumber || 0),
                                      rowOrSerial: r.rowOrSerial,
                                      sourceLineSnippet: r.sourceLineSnippet,
                                    })
                                  }
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-secondary"
                                  style={{ padding: '4px 8px', fontSize: 11 }}
                                  onClick={() => handleDeleteRecord(r)}
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {totalPages > 1 && (
                  <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 12, fontSize: 12.5 }}>
                    <button type="button" className="btn btn-secondary" disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>
                      ← Prev
                    </button>
                    <span style={{ alignSelf: 'center' }}>Page {page} of {totalPages}</span>
                    <button type="button" className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))}>
                      Next →
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
