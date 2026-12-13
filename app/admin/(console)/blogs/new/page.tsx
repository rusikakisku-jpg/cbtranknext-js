import BlogForm from '../../../_components/BlogForm';
import { requireAdmin } from '../../../_lib/auth';
import { getAdminBases } from '../../../_lib/host';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export default async function NewBlogPage() {
  await requireAdmin();
  const { base } = await getAdminBases();
  return (
    <>
      <BlogForm base={base} values={{ title: '', slug: '', excerpt: '', category: 'Syllabus & Exam pattern', author: 'Mangal', cover_image: '', content: '', status: 'publish', published_at: '' }} />
    </>
  );
}
