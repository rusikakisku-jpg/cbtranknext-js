/**
 * Email notification for a new contact-form message — same Cloudflare Email Service setup the
 * /typing emails already use (no 3rd-party service):
 *   1. SEND_EMAIL / EMAIL binding (if bound), else
 *   2. Cloudflare Email Service REST API with the Pages secrets
 *      CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_EMAIL_API_TOKEN.
 * Optional secrets/vars:
 *   CONTACT_NOTIFY_EMAIL  where notifications go   (default contact.cbtrank@gmail.com)
 *   CONTACT_EMAIL_FROM    sender                    (default: EMAIL_FROM, TYPING_EMAIL_FROM,
 *                                                    else "CBTRank Contact <noreply@cbtrank.com>")
 */
import { contactEnv, pickContactEnv, type ContactMessage } from './contact-store';

export interface NotifyResult {
  sent: boolean;
  reason?: string;
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function parseFrom(raw: string): { name: string; email: string } {
  const m = raw.match(/^(.*?)<([^>]+)>$/);
  return m ? { name: m[1].trim() || 'CBTRank Contact', email: m[2].trim() } : { name: 'CBTRank Contact', email: raw.trim() };
}

export function istTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }) + ' IST';
  } catch {
    return iso;
  }
}

function build(msg: ContactMessage, adminUrl: string): { subject: string; html: string; text: string } {
  const subject = `New contact message #${msg.id} from ${msg.name}`.slice(0, 150);
  const replyHref = `mailto:${encodeURIComponent(msg.email)}?subject=${encodeURIComponent(`Re: ${msg.subject || 'Your message to CBTRank'}`)}`;
  const row = (k: string, v: string) =>
    `<tr><td style="padding:6px 12px 6px 0;color:#64748b;font-size:13px;white-space:nowrap;vertical-align:top">${k}</td><td style="padding:6px 0;font-size:14px;color:#0f172a;word-break:break-word">${v}</td></tr>`;
  const html = `<!DOCTYPE html><html><body style="margin:0;background:#f1f5f9;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#fff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden">
<tr><td style="background:#0f172a;padding:18px 24px;color:#fff;font-size:17px;font-weight:800">📩 New Contact Message — CBTRank</td></tr>
<tr><td style="padding:22px 24px">
<table role="presentation" cellspacing="0" cellpadding="0">
${row('Name', esc(msg.name))}
${row('Email', `<a href="mailto:${esc(msg.email)}" style="color:#2563eb">${esc(msg.email)}</a>`)}
${msg.subject ? row('Subject', esc(msg.subject)) : ''}
${row('Received', esc(istTime(msg.createdAt)))}
${msg.pageUrl ? row('Page', esc(msg.pageUrl)) : ''}
${msg.country ? row('Country', esc(msg.country)) : ''}
</table>
<div style="margin:16px 0 0;padding:14px 16px;background:#f8fafc;border:1px solid #e2e8f0;border-left:4px solid #2563eb;border-radius:8px;font-size:14px;line-height:1.6;color:#0f172a;white-space:pre-wrap;word-break:break-word">${esc(msg.message)}</div>
<table role="presentation" cellspacing="0" cellpadding="0" style="margin-top:20px"><tr>
<td style="padding-right:10px"><a href="${esc(replyHref)}" style="display:inline-block;background:#2563eb;color:#fff;text-decoration:none;font-weight:700;font-size:14px;padding:11px 18px;border-radius:8px">Reply to ${esc(msg.name)}</a></td>
<td><a href="${esc(adminUrl)}" style="display:inline-block;background:#fff;color:#2563eb;border:1px solid #93c5fd;text-decoration:none;font-weight:700;font-size:14px;padding:10px 16px;border-radius:8px">Open in Admin</a></td>
</tr></table>
</td></tr>
<tr><td style="padding:12px 24px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:11px;color:#94a3b8">Sent automatically by the cbtrank.com contact form. Message #${msg.id}.</td></tr>
</table></td></tr></table></body></html>`;
  const text = `New contact message #${msg.id} — CBTRank\n\nName: ${msg.name}\nEmail: ${msg.email}\n${msg.subject ? `Subject: ${msg.subject}\n` : ''}Received: ${istTime(msg.createdAt)}\n${msg.pageUrl ? `Page: ${msg.pageUrl}\n` : ''}\n${msg.message}\n\nReply: ${msg.email}\nAdmin: ${adminUrl}\n`;
  return { subject, html, text };
}

async function rest(accountId: string, token: string, body: Record<string, unknown>): Promise<{ ok: boolean; status: number; reason: string }> {
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/email/sending/send`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const j = (await res.json().catch(() => ({}))) as { success?: boolean; errors?: Array<{ code?: number; message?: string }> };
  if (res.ok && j.success !== false) return { ok: true, status: res.status, reason: '' };
  const e = j.errors?.[0];
  return { ok: false, status: res.status, reason: `cloudflare_http_${res.status}${e ? `: ${e.code ?? ''} ${e.message ?? ''}`.trimEnd() : ''}` };
}

export async function sendContactNotification(msg: ContactMessage, adminUrl: string): Promise<NotifyResult> {
  const to = pickContactEnv('CONTACT_NOTIFY_EMAIL') || 'contact.cbtrank@gmail.com';
  const from = parseFrom(
    pickContactEnv('CONTACT_EMAIL_FROM') || pickContactEnv('EMAIL_FROM') || pickContactEnv('TYPING_EMAIL_FROM') || 'CBTRank Contact <noreply@cbtrank.com>'
  );
  const { subject, html, text } = build(msg, adminUrl);

  // 1. native binding
  const env = contactEnv();
  const binding = (env.SEND_EMAIL ?? env.EMAIL) as { send?: (m: Record<string, unknown>) => Promise<unknown> } | undefined;
  if (binding && typeof binding.send === 'function') {
    try {
      await binding.send({ from: { email: from.email, name: from.name }, to, subject, html, text, replyTo: msg.email });
      return { sent: true, reason: 'binding' };
    } catch (e) {
      return { sent: false, reason: `binding_failed: ${e instanceof Error ? e.message : 'error'}` };
    }
  }

  // 2. REST API
  const accountId = pickContactEnv('CLOUDFLARE_ACCOUNT_ID') || pickContactEnv('CF_ACCOUNT_ID');
  const token = pickContactEnv('CLOUDFLARE_EMAIL_API_TOKEN') || pickContactEnv('CF_EMAIL_API_TOKEN') || pickContactEnv('CLOUDFLARE_API_TOKEN');
  if (!accountId || !token) {
    return { sent: false, reason: `not configured: missing ${[!accountId && 'CLOUDFLARE_ACCOUNT_ID', !token && 'CLOUDFLARE_EMAIL_API_TOKEN'].filter(Boolean).join(' + ')}` };
  }
  try {
    const base = { to: [to], subject, html, text };
    // with Reply-To so "Reply" in Gmail answers the visitor directly
    let r = await rest(accountId, token, { ...base, from: { address: from.email, name: from.name }, reply_to: msg.email });
    if (!r.ok && r.status === 400) r = await rest(accountId, token, { ...base, from: { address: from.email, name: from.name } });
    if (!r.ok && r.status === 400) r = await rest(accountId, token, { ...base, from: from.email });
    return r.ok ? { sent: true, reason: 'rest' } : { sent: false, reason: r.reason };
  } catch (e) {
    return { sent: false, reason: `network_error: ${e instanceof Error ? e.message : 'error'}` };
  }
}
