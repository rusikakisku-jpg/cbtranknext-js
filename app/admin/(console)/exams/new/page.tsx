import ExamForm from '../../../_components/ExamForm';
import { requireAdmin } from '../../../_lib/auth';
import { getAdminBases } from '../../../_lib/host';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export default async function NewExamPage() {
  await requireAdmin();
  const { base } = await getAdminBases();
  return (
    <>
      <ExamForm base={base} values={{
        title: '', slug: '', subtitle: '', is_visible: true, is_latest: true, set_on_top: false,
        status: 'active', last_exam_date: '', location_type_id: 'States/UT', location_id: 'All India',
        marks_right: '1', marks_wrong: '0.25', answerkey_login_link: '', description: '',
        external_exam_id: '', youtube_link: '', custom_fields: '[]',
      }} />
    </>
  );
}
