/** POST /admin/api/blogs — _action = save | delete | toggle (admin session required). */
import { NextResponse } from 'next/server';
import { createBlog, updateBlog, deleteBlog, toggleBlogStatus } from '../../_lib/blogs';
import { guard, back, hostPath, wantsJson, refreshPublic, errMsg, field } from '../../_lib/http';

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
      return wantsJson(req) ? NextResponse.json({ ok: true, redirect: hostPath(req, to) }) : back(req, to);
    } catch (e) {
      return wantsJson(req) ? NextResponse.json({ error: errMsg(e) }, { status: 400 })
        : back(req, `/admin/blogs?error=${encodeURIComponent(errMsg(e))}`);
    }
  }

  // toggle / delete — JSON for the instant (no-reload) list UI, redirect for plain form posts
  try {
    if (act === 'delete') {
      const slug = await deleteBlog(id);
      refreshPublic(['/', '/blog', ...(slug ? [`/blog/${slug}`] : [])]);
      return wantsJson(req) ? NextResponse.json({ ok: true, id }) : back(req, '/admin/blogs?msg=deleted');
    }
    if (act === 'toggle') {
      const status = await toggleBlogStatus(id);
      refreshPublic(['/', '/blog']);
      return wantsJson(req) ? NextResponse.json({ ok: true, status }) : back(req, '/admin/blogs?msg=toggled');
    }
    throw new Error('Unknown action.');
  } catch (e) {
    return wantsJson(req) ? NextResponse.json({ error: errMsg(e) }, { status: 400 })
      : back(req, `/admin/blogs?error=${encodeURIComponent(errMsg(e))}`);
  }
}
