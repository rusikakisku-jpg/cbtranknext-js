import Link from 'next/link';
import AdminShell from '../_components/AdminShell';
import Flash from '../_components/Flash';
import ConfirmButton from '../_components/ConfirmButton';
import { requireAdmin } from '../_lib/auth';
import { listExams, locationToText, marksRightOf, marksWrongOf, type ExamRow } from '../_lib/exams';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

function Toggle({ exam, field, label }: { exam: ExamRow; field: 'is_visible' | 'is_latest' | 'set_on_top'; label: string }) {
  const on = Boolean(exam[field]);
  return (
    <form action="/admin/api/exams" method="post">
      <input type="hidden" name="_action" value="toggle" />
      <input type="hidden" name="id" value={exam.id} />
      <input type="hidden" name="field" value={field} />
      <button type="submit" className={`cbt-toggle-pill ${on ? 'on' : 'off'} ${field === 'set_on_top' ? 'top' : ''}`} title={`Click to turn ${on ? 'OFF' : 'ON'}`}>
        {on ? '●' : '○'} {label}
      </button>
    </form>
  );
}

export default async function AdminExamsPage({ searchParams }: { searchParams: Promise<{ q?: string; msg?: string; error?: string }> }) {
  await requireAdmin();
  const { q = '', msg, error } = await searchParams;
  let exams: ExamRow[] = []; let dbError = '';
  try { exams = await listExams(q); } catch (e) { dbError = e instanceof Error ? e.message : 'Database error'; }

  return (
    <AdminShell section="exams">
      <div className="admin-card">
        <div className="admin-card-header">
          <div>
            <h2>All Answer Key Exams ({exams.length})</h2>
            <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>Search, edit, show/hide or delete the exams shown on cbtrank.com</div>
          </div>
          <Link href="/admin/exams/new" className="btn btn-primary">➕ Create New Exam</Link>
        </div>

        <Flash msg={msg} error={error || dbError} />

        <form method="GET" action="/admin/exams" className="admin-filter-form" style={{ display: 'flex', gap: 10, marginBottom: 22, flexWrap: 'wrap', background: '#f8fafc', padding: 14, borderRadius: 8, border: '1px solid #e2e8f0', alignItems: 'center' }}>
          <input type="text" name="q" className="form-control" style={{ maxWidth: 300 }} placeholder="🔍 Search title or slug..." defaultValue={q} />
          <button type="submit" className="btn btn-primary btn-sm" style={{ padding: '9px 16px' }}>Filter Results</button>
          {q && <Link href="/admin/exams" className="btn btn-secondary btn-sm" style={{ padding: '8px 14px' }}>Reset</Link>}
        </form>

        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th style={{ width: 50 }}>ID</th>
                <th>Exam Title</th>
                <th style={{ width: 150 }}>Location</th>
                <th style={{ width: 90 }}>Marks</th>
                <th style={{ width: 230 }}>Show on Website</th>
                <th style={{ width: 170, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {exams.map(e => (
                <tr key={e.id}>
                  <td style={{ fontWeight: 600, color: '#64748b' }}>#{e.id}</td>
                  <td>
                    <a href={`/${e.slug}/answerkey`} target="_blank" rel="noopener" style={{ fontWeight: 600, color: '#0f172a', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span>{String(e.title)}</span><span style={{ fontSize: 11, color: '#94a3b8' }}>↗</span>
                    </a>
                    <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>/{e.slug}/answerkey</div>
                  </td>
                  <td style={{ fontSize: 12.5, color: '#475569' }}>{locationToText(e.location_id) || '-'}</td>
                  <td style={{ fontSize: 12.5, color: '#475569' }}>+{String(marksRightOf(e))} / −{String(marksWrongOf(e))}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      <Toggle exam={e} field="is_visible" label="Visible" />
                      <Toggle exam={e} field="is_latest" label="Latest" />
                      <Toggle exam={e} field="set_on_top" label="Top" />
                    </div>
                  </td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }} className="cbt-actions-cell">
                    <a href={`/${e.slug}/answerkey`} target="_blank" rel="noopener" className="btn btn-secondary btn-sm" style={{ marginRight: 3 }}>View</a>
                    <Link href={`/admin/exams/${e.id}`} className="btn btn-secondary btn-sm" style={{ marginRight: 3 }}>Edit</Link>
                    <form action="/admin/api/exams" method="post">
                      <input type="hidden" name="_action" value="delete" />
                      <input type="hidden" name="id" value={e.id} />
                      <ConfirmButton message={`Permanently delete "${e.title}"? This cannot be undone.`} className="btn btn-danger btn-sm">Delete</ConfirmButton>
                    </form>
                  </td>
                </tr>
              ))}
              {!exams.length && (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 35, color: '#64748b' }}>{dbError ? 'Could not load exams.' : 'No exams found matching your search.'}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
