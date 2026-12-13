/** POST /admin/api/exams — _action = save | delete | toggle (admin session required). */
import { NextResponse } from 'next/server';
import { createExam, updateExam, deleteExam, toggleExamField, type ExamToggleField } from '../../_lib/exams';
import { guard, back, hostPath, wantsJson, refreshPublic, errMsg, field, checked } from '../../_lib/http';

export const runtime = 'edge';

export async function POST(req: Request) {
  const denied = await guard(req); if (denied) return denied;
  const fd = await req.formData();
  const act = field(fd, '_action');
  const id = parseInt(field(fd, 'id'), 10);

  if (act === 'save') {
    const input = {
      title: field(fd, 'title'), slug: field(fd, 'slug'), subtitle: field(fd, 'subtitle'),
      is_visible: checked(fd, 'is_visible'), is_latest: checked(fd, 'is_latest'), set_on_top: checked(fd, 'set_on_top'),
      status: field(fd, 'status'), last_exam_date: field(fd, 'last_exam_date'),
      location_type_id: field(fd, 'location_type_id'), location_id: field(fd, 'location_id'),
      marks_right: field(fd, 'marks_right'), marks_wrong: field(fd, 'marks_wrong'),
      answerkey_login_link: field(fd, 'answerkey_login_link'), description: field(fd, 'description'),
      external_exam_id: field(fd, 'external_exam_id'), youtube_link: field(fd, 'youtube_link'),
      custom_fields: field(fd, 'custom_fields'),
    };
    try {
      const isEdit = Number.isFinite(id) && id > 0;
      if (isEdit) await updateExam(id, input); else await createExam(input);
      const slug = input.slug.trim().toLowerCase();
      refreshPublic(['/', '/answerkey', ...(slug ? [`/${slug}/answerkey`] : [])]);
      const to = `/admin/exams?msg=${isEdit ? 'updated' : 'created'}`;
      return wantsJson(req) ? NextResponse.json({ ok: true, redirect: hostPath(req, to) }) : back(req, to);
    } catch (e) {
      return wantsJson(req) ? NextResponse.json({ error: errMsg(e) }, { status: 400 })
        : back(req, `/admin/exams?error=${encodeURIComponent(errMsg(e))}`);
    }
  }

  // toggle / delete — JSON for the instant (no-reload) list UI, redirect for plain form posts
  try {
    if (act === 'delete') {
      const slug = await deleteExam(id);
      refreshPublic(['/', '/answerkey', ...(slug ? [`/${slug}/answerkey`] : [])]);
      return wantsJson(req) ? NextResponse.json({ ok: true, id }) : back(req, '/admin/exams?msg=deleted');
    }
    if (act === 'toggle') {
      const flags = await toggleExamField(id, field(fd, 'field') as ExamToggleField);
      refreshPublic(['/', '/answerkey']);
      return wantsJson(req) ? NextResponse.json({ ok: true, flags }) : back(req, '/admin/exams?msg=toggled');
    }
    throw new Error('Unknown action.');
  } catch (e) {
    return wantsJson(req) ? NextResponse.json({ error: errMsg(e) }, { status: 400 })
      : back(req, `/admin/exams?error=${encodeURIComponent(errMsg(e))}`);
  }
}
