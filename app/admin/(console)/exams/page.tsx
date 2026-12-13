import Link from 'next/link';
import Flash from '../../_components/Flash';
import ExamsTable, { type ExamListItem } from '../../_components/ExamsTable';
import { requireAdmin } from '../../_lib/auth';
import { getAdminBases } from '../../_lib/host';
import { listExams, locationToText, marksRightOf, marksWrongOf } from '../../_lib/exams';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export default async function AdminExamsPage({ searchParams }: { searchParams: Promise<{ q?: string; msg?: string; error?: string }> }) {
  await requireAdmin();
  const { base, pub } = await getAdminBases();
  const { q = '', msg, error } = await searchParams;
  let items: ExamListItem[] = []; let dbError = '';
  try {
    items = (await listExams()).map(e => ({
      id: Number(e.id), title: String(e.title ?? ''), slug: String(e.slug ?? ''),
      location: locationToText(e.location_id),
      marks: `+${String(marksRightOf(e))} / −${String(marksWrongOf(e))}`,
      is_visible: e.is_visible ? 1 : 0, is_latest: e.is_latest ? 1 : 0, set_on_top: e.set_on_top ? 1 : 0,
    }));
  } catch (e) { dbError = e instanceof Error ? e.message : 'Database error'; }

  return (
    <div className="admin-card">
      <div className="admin-card-header">
        <div>
          <h2>All Answer Key Exams ({items.length})</h2>
          <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>Search, edit, show/hide or delete the exams shown on cbtrank.com — changes save instantly</div>
        </div>
        <Link href={`${base}/exams/new`} className="btn btn-primary">➕ Create New Exam</Link>
      </div>
      <Flash msg={msg} error={error || dbError} />
      {!dbError && <ExamsTable initial={items} initialQuery={q} base={base} pub={pub} />}
    </div>
  );
}
