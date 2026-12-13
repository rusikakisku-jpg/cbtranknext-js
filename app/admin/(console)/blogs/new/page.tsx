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
      <BlogForm base={base} values={{ title: '', slug: '', excerpt: '', category: 'Exam Analysis', author: 'Team CBTRANK', cover_image: '', content: '', status: 'publish', published_at: '' }} />
    </>
  );
}
