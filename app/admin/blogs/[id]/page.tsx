import { notFound } from 'next/navigation';
import AdminShell from '../../_components/AdminShell';
import BlogForm from '../../_components/BlogForm';
import Flash from '../../_components/Flash';
import { requireAdmin } from '../../_lib/auth';
import { getBlog, isPublished } from '../../_lib/blogs';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

const str = (v: unknown) => (v === null || v === undefined ? '' : String(v));

export default async function EditBlogPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = parseInt((await params).id, 10);
  if (!Number.isFinite(id)) notFound();
  let blog = null; let dbError = '';
  try { blog = await getBlog(id); } catch (e) { dbError = e instanceof Error ? e.message : 'Database error'; }
  if (!blog && !dbError) notFound();

  return (
    <AdminShell section="blogs-edit">
      {dbError || !blog ? <Flash error={dbError} /> : (
        <BlogForm values={{
          id: blog.id, title: str(blog.title), slug: str(blog.slug), excerpt: str(blog.excerpt),
          category: str(blog.category), author: str(blog.author || blog.author_name),
          cover_image: str(blog.cover_image || blog.image), content: str(blog.content || blog.description),
          status: isPublished(blog) ? 'publish' : 'draft', published_at: str(blog.published_at || blog.publish_date),
        }} />
      )}
    </AdminShell>
  );
}
