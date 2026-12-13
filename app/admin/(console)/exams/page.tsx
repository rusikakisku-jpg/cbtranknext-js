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
    items = (await listExams()).map(e => {
      const str = (v: unknown) => (v === null || v === undefined ? '' : String(v));
      let customCount = 0;
      try { const cf = JSON.parse(str(e.custom_fields) || '[]'); customCount = Array.isArray(cf) ? cf.length : 0; } catch { customCount = 0; }
      const st = str(e.status).trim().toLowerCase();
      return {
        id: Number(e.id), title: str(e.title), slug: str(e.slug), subtitle: str(e.subtitle),
        location: locationToText(e.location_id), locationType: str(e.location_type_id) || 'States/UT',
        marks: `+${str(marksRightOf(e))} / −${str(marksWrongOf(e))}`,
        is_visible: e.is_visible ? 1 : 0, is_latest: e.is_latest ? 1 : 0, set_on_top: e.set_on_top ? 1 : 0,
        status: ['upcoming', 'active', 'completed'].includes(st) ? st : 'upcoming',
        sequence: e.is_latest ? (parseInt(str(e.sequence), 10) || 0) : 0,
        last_exam_date: str(e.last_exam_date).trim(), answerkey_publish_date: str(e.answerkey_publish_date).trim(),
        external_exam_id: str(e.external_exam_id), key_link: str(e.answerkey_login_link), youtube: str(e.youtube_link),
        has_desc: Number(e.has_desc || 0) === 1, custom_count: customCount,
      };
    });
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
