/** POST /admin/api/blogs — _action = save | delete | toggle (admin session required). */
import { NextResponse } from 'next/server';
import { createBlog, updateBlog, deleteBlog, toggleBlogStatus, getBlog } from '../../_lib/blogs';
import { guard, back, wantsJson, refreshPublic, errMsg, field } from '../../_lib/http';

export const runtime = 'edge';

export async function POST(req: Request) {
  const denied = await guard(req); if (denied) return denied;
  const fd = await req.formData();
  const act = field(fd, '_action');
  const id = parseInt(field(fd, 'id'), 10);

  if (act === 'save') {
    const input = {
      title: field(fd, 'title'), slug: field(fd, 'slug'), excerpt: field(fd, 'excerpt'), category: field(fd, 'category'),
      author: field(fd, 'author'), cover_image: field(fd, 'cover_image'), content: field(fd, 'content'),
      status: field(fd, 'status'), published_at: field(fd, 'published_at'),
    };
    try {
      const isEdit = Number.isFinite(id) && id > 0;
      if (isEdit) await updateBlog(id, input); else await createBlog(input);
      const slug = input.slug.trim().toLowerCase();
      refreshPublic(['/', '/blog', ...(slug ? [`/blog/${slug}`] : [])]);
      const to = `/admin/blogs?msg=${isEdit ? 'updated' : 'created'}`;
      return wantsJson(req) ? NextResponse.json({ ok: true, redirect: to }) : back(req, to);
    } catch (e) {
      return wantsJson(req) ? NextResponse.json({ error: errMsg(e) }, { status: 400 })
        : back(req, `/admin/blogs?error=${encodeURIComponent(errMsg(e))}`);
    }
  }

  let q = act === 'delete' ? 'msg=deleted' : 'msg=toggled';
  try {
    if (act === 'delete') {
      const bl = await getBlog(id);
      await deleteBlog(id);
      refreshPublic(['/', '/blog', ...(bl ? [`/blog/${bl.slug}`] : [])]);
    } else if (act === 'toggle') {
      await toggleBlogStatus(id);
      refreshPublic(['/', '/blog']);
    } else {
      throw new Error('Unknown action.');
    }
  } catch (e) { q = `error=${encodeURIComponent(errMsg(e))}`; }
  return back(req, `/admin/blogs?${q}`);
}
