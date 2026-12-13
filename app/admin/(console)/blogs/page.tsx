import Link from 'next/link';
import Flash from '../../_components/Flash';
import BlogsTable, { type BlogListItem } from '../../_components/BlogsTable';
import { requireAdmin } from '../../_lib/auth';
import { getAdminBases } from '../../_lib/host';
import { listBlogs, isPublished } from '../../_lib/blogs';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export default async function AdminBlogsPage({ searchParams }: { searchParams: Promise<{ q?: string; msg?: string; error?: string }> }) {
  await requireAdmin();
  const { base, pub } = await getAdminBases();
  const { q = '', msg, error } = await searchParams;
  let items: BlogListItem[] = []; let dbError = '';
  try {
    items = (await listBlogs()).map(b => ({
      id: Number(b.id), title: String(b.title ?? ''), slug: String(b.slug ?? ''),
      category: String(b.category || 'Syllabus & Exam pattern'), views: Number(b.views || 0),
      cover: (() => { const c = String(b.cover_image || b.image || '').trim(); return !c ? '' : /^(https?:|data:)/i.test(c) ? c : `https://upload.cbtrank.com/${c.replace(/^\/+/, '')}`; })(),
      date: String(b.published_at || b.publish_date || '').split(/[ T]/)[0], live: isPublished(b),
    }));
  } catch (e) { dbError = e instanceof Error ? e.message : 'Database error'; }

  return (
    <div className="admin-card">
      <div className="admin-card-header">
        <div>
          <h2>All Blog Articles ({items.length})</h2>
          <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>Write, edit, publish/unpublish or delete articles — changes save instantly</div>
        </div>
        <Link href={`${base}/blogs/new`} className="btn btn-primary">✍️ Write New Article</Link>
      </div>
      <Flash msg={msg} error={error || dbError} />
      {!dbError && <BlogsTable initial={items} initialQuery={q} base={base} pub={pub} />}
    </div>
  );
}
