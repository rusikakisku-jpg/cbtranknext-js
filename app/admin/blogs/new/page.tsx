import AdminShell from '../../_components/AdminShell';
import BlogForm from '../../_components/BlogForm';
import { requireAdmin } from '../../_lib/auth';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export default async function NewBlogPage() {
  await requireAdmin();
  return (
    <AdminShell section="blogs-new">
      <BlogForm values={{ title: '', slug: '', excerpt: '', category: 'Exam Analysis', author: 'Team CBTRANK', cover_image: '', content: '', status: 'publish', published_at: '' }} />
    </AdminShell>
  );
}
