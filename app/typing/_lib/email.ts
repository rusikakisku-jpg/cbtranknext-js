/**
 * Edge-compatible transactional confirmation email sender for /typing signup.
 * Supports Resend (`RESEND_API_KEY`) and Brevo (`BREVO_API_KEY`) configured via
 * Cloudflare Pages Environment Variables / Secrets. Never throws if unconfigured.
 */
import { pickTypingEnv } from './db';

export interface EmailSendResult {
  sent: boolean;
  provider?: 'resend' | 'brevo' | 'sendgrid';
  reason?: string;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function getPublicOrigin(req: Request): string {
  try {
    const url = new URL(req.url);
    return `${url.protocol}//${url.host}`;
  } catch {
    return 'https://cbtrank.com';
  }
}

export async function sendTypingConfirmationEmail(params: {
  to: string;
  name: string;
  verifyUrl: string;
}): Promise<EmailSendResult> {
  const { to, name, verifyUrl } = params;
  const resendKey = pickTypingEnv('RESEND_API_KEY');
  const brevoKey = pickTypingEnv('BREVO_API_KEY');
  const sendgridKey = pickTypingEnv('SENDGRID_API_KEY');
  const fromHeader = pickTypingEnv('TYPING_EMAIL_FROM') || pickTypingEnv('EMAIL_FROM') || 'CBTRank Typing <noreply@cbtrank.com>';

  const subject = 'Confirm your CBTRank Typing account';
  const safeName = escapeHtml(name || 'Aspirant');
  const safeUrl = escapeHtml(verifyUrl);

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
      <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;padding:28px;">
        <h2 style="margin:0 0 12px;color:#1e3a8a;font-size:20px;">Welcome to CBTRank Typing, ${safeName}!</h2>
        <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">
          Thank you for creating your student account. Click the button below to confirm your email address:
        </p>
        <p style="margin:22px 0;">
          <a href="${safeUrl}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:9px;font-size:15px;">
            Confirm Email Address →
          </a>
        </p>
        <p style="margin:0 0 8px;font-size:13px;color:#64748b;word-break:break-all;">
          If the button does not open, copy this link: <br/>${safeUrl}
        </p>
        <hr style="border:none;border-top:1px solid #e2e8f0;margin:20px 0;"/>
        <p style="margin:0;font-size:12px;color:#94a3b8;">
          CBTRank Typing Platform • SSC, RRB, Courts &amp; State Govt Skill Test Practice
        </p>
      </div>
    </div>
  `.trim();

  const text = `Welcome to CBTRank Typing, ${name || 'Aspirant'}!\n\nConfirm your email address by visiting:\n${verifyUrl}\n`;

  if (resendKey) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromHeader,
          to: [to],
          subject,
          html,
          text,
        }),
      });
      if (res.ok) return { sent: true, provider: 'resend' };
      return { sent: false, provider: 'resend', reason: `provider_http_${res.status}` };
    } catch {
      return { sent: false, provider: 'resend', reason: 'network_error' };
    }
  }

  if (brevoKey) {
    const match = fromHeader.match(/^(.*?)<([^>]+)>$/);
    const senderName = match ? match[1].trim() || 'CBTRank Typing' : 'CBTRank Typing';
    const senderEmail = match ? match[2].trim() : fromHeader;
    try {
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': brevoKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: senderName, email: senderEmail },
          to: [{ email: to, name: name || to }],
          subject,
          htmlContent: html,
          textContent: text,
        }),
      });
      if (res.ok) return { sent: true, provider: 'brevo' };
      return { sent: false, provider: 'brevo', reason: `provider_http_${res.status}` };
    } catch {
      return { sent: false, provider: 'brevo', reason: 'network_error' };
    }
  }

  if (sendgridKey) {
    const match = fromHeader.match(/^(.*?)<([^>]+)>$/);
    const senderName = match ? match[1].trim() || 'CBTRank Typing' : 'CBTRank Typing';
    const senderEmail = match ? match[2].trim() : fromHeader;
    try {
      const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${sendgridKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: to, name: name || to }] }],
          from: { email: senderEmail, name: senderName },
          subject,
          content: [
            { type: 'text/plain', value: text },
            { type: 'text/html', value: html },
          ],
        }),
      });
      if (res.ok) return { sent: true, provider: 'sendgrid' };
      return { sent: false, provider: 'sendgrid', reason: `provider_http_${res.status}` };
    } catch {
      return { sent: false, provider: 'sendgrid', reason: 'network_error' };
    }
  }

  return { sent: false, reason: 'no_email_provider_configured' };
}
