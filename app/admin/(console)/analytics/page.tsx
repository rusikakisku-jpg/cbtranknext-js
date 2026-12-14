import Link from 'next/link';
import AnalyticsReport from '../../_components/AnalyticsReport';
import { requireAdmin } from '../../_lib/auth';
import { getAdminBases } from '../../_lib/host';
import { getStrictExamAnalytics, listAnalyticsExams } from '../../_lib/analytics';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

type SP = { exam_id?: string; title?: string; custom_title?: string; font_size?: string; title_font_size?: string; size?: string; toppers?: string; top?: string; toppers_limit?: string };

const errText = (e: unknown) => {
  const m = e instanceof Error ? e.message : 'Database error';
  return /no such table/i.test(m) ? `Table not found in D1 (${m.replace(/^.*no such table:\s*/i, '')})` : m;
};

export default async function AdminAnalyticsPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAdmin();
  const { base } = await getAdminBases();
  const sp = await searchParams;
  const examId = (sp.exam_id || '').trim().slice(0, 120);

  if (examId) {
    let data: Awaited<ReturnType<typeof getStrictExamAnalytics>> | null = null; let error = '';
    try { data = await getStrictExamAnalytics(examId); } catch (e) { error = errText(e); }
    if (data && data.matched) {
      const fontRaw = (sp.font_size || sp.title_font_size || sp.size || '').trim();
      const topRaw = (sp.toppers || sp.top || sp.toppers_limit || '').trim();
      const toppers = /^\d+$/.test(topRaw) ? Math.min(100, Math.max(1, Number(topRaw))) : 10;
      return <AnalyticsReport key={examId} data={data} base={base} initialTitle={(sp.title || sp.custom_title || '').trim()}
        initialFontSize={/^\d+$/.test(fontRaw) ? fontRaw : ''} initialToppers={toppers} />;
    }
    return (
      <div className="admin-card" style={{ maxWidth: 560, margin: '0 auto', textAlign: 'center' }}>
        <h2 style={{ color: '#dc2626', marginBottom: 10 }}>⚠️ Exact Exam ID Not Found</h2>
        <p style={{ color: '#64748b', marginBottom: 16 }}>{error || <>No candidate records found matching exact exam_id: <b>{examId}</b> in user_ranks or ssc_cbe_users_ranks.</>}</p>
        <Link href={`${base}/analytics`} className="btn btn-secondary">← Back to Search</Link>
      </div>
    );
  }

  let exams: Awaited<ReturnType<typeof listAnalyticsExams>> = []; let error = '';
  try { exams = await listAnalyticsExams(); } catch (e) { error = errText(e); }
  return (
    <div className="admin-card cbt-an-search">
      <div className="admin-card-header">
        <div>
          <h2>📈 Exam Deep Analytics</h2>
          <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>Candidates, male/female, toppers, shift difficulty, marks distribution &amp; category breakdown — PDF / Print ready.</div>
        </div>
      </div>
      <form method="GET" action={`${base}/analytics`} className="cbt-sub-search" style={{ marginBottom: 16 }}>
        <span aria-hidden>🔍</span>
        <input className="form-control" name="exam_id" list="an-exam-ids" placeholder="Exact exam_id (e.g. 1258O26337) or exam slug" required />
        <datalist id="an-exam-ids">{exams.map(e => <option key={e.exam_id} value={e.exam_id}>{e.title}</option>)}</datalist>
        <button type="submit" className="btn btn-primary btn-sm">View Report</button>
      </form>
      {error && <div className="cbt-note err" style={{ marginBottom: 12 }}>⚠️ {error}</div>}
      {exams.length > 0 && (
        <>
          <div className="cbt-section-title">Exams with submissions ({exams.length})</div>
          <div className="cbt-an-list">
            {exams.map(e => (
              <Link key={e.exam_id} href={`${base}/analytics?exam_id=${encodeURIComponent(e.exam_id)}`} className="cbt-an-item">
                <span className="t">{e.title || e.exam_id}</span>
                <span className="m"><code>{e.exam_id}</code><b>👥 {e.candidates.toLocaleString('en-IN')}</b></span>
              </Link>
            ))}
          </div>
        </>
      )}
      {!error && !exams.length && <div className="cbt-sub-empty"><b>No submissions in user_ranks yet.</b><span>You can still search an exam slug or an ssc_cbe_users_ranks exam_id above.</span></div>}
    </div>
  );
}
