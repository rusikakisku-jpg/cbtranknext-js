import { notFound } from 'next/navigation';
import ExamForm from '../../../_components/ExamForm';
import Flash from '../../../_components/Flash';
import { requireAdmin } from '../../../_lib/auth';
import { getAdminBases } from '../../../_lib/host';
import { getExam, locationToText, marksRightOf, marksWrongOf } from '../../../_lib/exams';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

const str = (v: unknown) => (v === null || v === undefined ? '' : String(v));

export default async function EditExamPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { base } = await getAdminBases();
  const id = parseInt((await params).id, 10);
  if (!Number.isFinite(id)) notFound();
  let exam = null; let dbError = '';
  try { exam = await getExam(id); } catch (e) { dbError = e instanceof Error ? e.message : 'Database error'; }
  if (!exam && !dbError) notFound();

  return (
    <>
      {dbError || !exam ? <Flash error={dbError} /> : (
        <ExamForm base={base} values={{
          id: exam.id, title: str(exam.title), slug: str(exam.slug), subtitle: str(exam.subtitle),
          is_visible: Boolean(exam.is_visible), is_latest: Boolean(exam.is_latest), set_on_top: Boolean(exam.set_on_top),
          status: str(exam.status).trim().toLowerCase() || 'upcoming', last_exam_date: str(exam.last_exam_date), answerkey_publish_date: str(exam.answerkey_publish_date),
          location_type_id: str(exam.location_type_id) || 'States/UT', location_id: locationToText(exam.location_id),
          marks_right: str(marksRightOf(exam)), marks_wrong: str(marksWrongOf(exam)),
          answerkey_login_link: str(exam.answerkey_login_link), description: str(exam.description),
          external_exam_id: str(exam.external_exam_id), youtube_link: str(exam.youtube_link),
          custom_fields: str(exam.custom_fields ?? exam.customfields ?? exam.extra_fields) || '[]',
        }} />
      )}
    </>
  );
}
