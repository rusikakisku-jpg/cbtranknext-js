'use client';
/** Blog create/edit form — same admin-card / form-row look as the odishaaspirants post form. */
import Link from 'next/link';
import AjaxForm from './AjaxForm';

export interface BlogFormValues {
  id?: number; title: string; slug: string; excerpt: string; category: string; author: string;
  cover_image: string; content: string; status: string; published_at: string;
}

export default function BlogForm({ values, base }: { values: BlogFormValues; base: string }) {
  const v = values;
  return (
    <div className="admin-card">
      <div className="admin-card-header">
        <h2>{v.id ? `Edit Article: ${v.title}` : 'Write New Blog Article'}</h2>
        <Link href={`${base}/blogs`} className="btn btn-secondary btn-sm">← Back to Blogs</Link>
      </div>


      <AjaxForm action={`${base}/api/blogs`}>{pending => (<>
        <input type="hidden" name="_action" value="save" />
        {v.id ? <input type="hidden" name="id" value={v.id} /> : null}

        <div className="form-row">
          <div className="form-group" style={{ gridColumn: 'span 2' }}>
            <label htmlFor="title">Article Title *</label>
            <input id="title" name="title" className="form-control" required defaultValue={v.title} />
          </div>
          <div className="form-group">
            <label htmlFor="slug">URL Slug</label>
            <input id="slug" name="slug" className="form-control" defaultValue={v.slug} placeholder="auto from title" pattern="[a-z0-9_\-]*" />
            <span className="cbt-form-hint">Page: cbtrank.com/blog/<b>slug</b></span>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="category">Category</label>
            <input id="category" name="category" className="form-control" defaultValue={v.category || 'Exam Analysis'} />
          </div>
          <div className="form-group">
            <label htmlFor="author">Author</label>
            <input id="author" name="author" className="form-control" defaultValue={v.author || 'Team CBTRANK'} />
          </div>
          <div className="form-group">
            <label htmlFor="status">Status</label>
            <select id="status" name="status" className="form-control" defaultValue={v.status === 'draft' ? 'draft' : 'publish'}>
              <option value="publish">Published (Live)</option>
              <option value="draft">Draft (Hidden)</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="published_at">Publish Date</label>
            <input id="published_at" name="published_at" className="form-control" defaultValue={v.published_at} placeholder="YYYY-MM-DD (auto)" />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="cover_image">Cover Image URL</label>
          <input id="cover_image" name="cover_image" className="form-control" defaultValue={v.cover_image} placeholder="https://upload.cbtrank.com/image.png  or  image.png" />
        </div>

        <div className="form-group">
          <label htmlFor="excerpt">Short Excerpt</label>
          <textarea id="excerpt" name="excerpt" className="form-control" rows={3} defaultValue={v.excerpt} />
        </div>

        <div className="form-group">
          <label htmlFor="content">Article Content (HTML) *</label>
          <textarea id="content" name="content" className="form-control" rows={16} defaultValue={v.content} />
        </div>

        <div className="cbt-form-actions" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? 'Saving…' : (v.id ? '💾 Update Article' : '🚀 Publish Article')}
          </button>
          <Link href={`${base}/blogs`} className="btn btn-secondary">Cancel</Link>
        </div>
      </>)}</AjaxForm>
    </div>
  );
}
