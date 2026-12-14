import ShiftsExplorer from '../../_components/ShiftsExplorer';
import { requireAdmin } from '../../_lib/auth';
import { getAdminBases } from '../../_lib/host';
import { getExamShifts, type ShiftsData } from '../../_lib/shifts';
import { listAnalyticsExams } from '../../_lib/analytics';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export default async function AdminShiftsPage({ searchParams }: { searchParams: Promise<{ exam_id?: string; id?: string }> }) {
  await requireAdmin();
  const { base } = await getAdminBases();
  const sp = await searchParams;
  const examId = (sp.exam_id || sp.id || '').trim().slice(0, 120);
  let data: ShiftsData | null = null; let error = '';
  let exams: { exam_id: string; candidates: number; title: string }[] = [];
  try {
    [data, exams] = await Promise.all([examId ? getExamShifts(examId) : Promise.resolve(null), listAnalyticsExams().catch(() => [])]);
  } catch (e) {
    const m = e instanceof Error ? e.message : 'Database error';
    error = /no such table/i.test(m) ? "Table 'user_ranks' not found in D1" : m;
  }
  return <ShiftsExplorer key={examId || '-'} base={base} initial={data} initialExamId={examId} initialError={error} exams={exams} />;
}
