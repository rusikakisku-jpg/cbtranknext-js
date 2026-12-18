/**
 * Native Cloudflare Email Service sender for /typing confirmation emails.
 * Zero 3rd-party services: uses Cloudflare's built-in SEND_EMAIL binding (when
 * available) or Cloudflare Email Service REST API with CLOUDFLARE_ACCOUNT_ID +
 * CLOUDFLARE_EMAIL_API_TOKEN configured in Cloudflare Pages Secrets.
 */
import { getTypingEnv, pickTypingEnv } from './db';

export interface EmailSendResult {
  sent: boolean;
  provider?: 'cloudflare-binding' | 'cloudflare-rest';
  reason?: string;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function parseFromHeader(rawFrom: string): { name: string; email: string } {
  const match = rawFrom.match(/^(.*?)<([^>]+)>$/);
  if (match) {
    return {
      name: match[1].trim() || 'CBTRank Typing',
      email: match[2].trim(),
    };
  }
  return { name: 'CBTRank Typing', email: rawFrom.trim() };
}

export function getPublicOrigin(req: Request): string {
  try {
    const url = new URL(req.url);
    return `${url.protocol}//${url.host}`;
  } catch {
    return 'https://cbtrank.com';
  }
}

async function dispatchCloudflareEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<EmailSendResult> {
  const { to, subject, html, text } = params;
  const fromHeader =
    pickTypingEnv('TYPING_EMAIL_FROM') ||
    pickTypingEnv('EMAIL_FROM') ||
    'CBTRank Typing <noreply@cbtrank.com>';
  const sender = parseFromHeader(fromHeader);

  // 1. Prefer native Cloudflare Workers/Pages Email Service binding if bound in runtime
  const env = getTypingEnv();
  const emailBinding = (env.SEND_EMAIL ?? env.EMAIL) as
    | { send?: (msg: Record<string, unknown>) => Promise<unknown> }
    | undefined;
  if (emailBinding && typeof emailBinding.send === 'function') {
    try {
      await emailBinding.send({
        from: { email: sender.email, name: sender.name },
        to,
        subject,
        html,
        text,
      });
      return { sent: true, provider: 'cloudflare-binding' };
    } catch {
      return { sent: false, provider: 'cloudflare-binding', reason: 'binding_send_failed' };
    }
  }

  // 2. Native Cloudflare Email Service REST API (works directly inside Cloudflare Pages, zero 3rd party)
  const accountId =
    pickTypingEnv('CLOUDFLARE_ACCOUNT_ID') ||
    pickTypingEnv('CF_ACCOUNT_ID');
  const apiToken =
    pickTypingEnv('CLOUDFLARE_EMAIL_API_TOKEN') ||
    pickTypingEnv('CF_EMAIL_API_TOKEN') ||
    pickTypingEnv('CLOUDFLARE_API_TOKEN');

  if (accountId && apiToken) {
    try {
      const res = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/email/sending/send`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            to,
            from: { email: sender.email, name: sender.name },
            subject,
            html,
            text,
          }),
        }
      );
      if (res.ok) {
        const json = (await res.json().catch(() => ({}))) as { success?: boolean };
        if (json.success !== false) {
          return { sent: true, provider: 'cloudflare-rest' };
        }
        return { sent: false, provider: 'cloudflare-rest', reason: 'cloudflare_api_rejected' };
      }
      return { sent: false, provider: 'cloudflare-rest', reason: `cloudflare_http_${res.status}` };
    } catch {
      return { sent: false, provider: 'cloudflare-rest', reason: 'network_error' };
    }
  }

  return { sent: false, reason: 'cloudflare_email_not_configured' };
}

function buildBrandedEmailHtml(params: {
  heading: string;
  bodyText: string;
  ctaLabel: string;
  ctaUrl: string;
}): string {
  const heading = escapeHtml(params.heading);
  const bodyText = escapeHtml(params.bodyText);
  const ctaLabel = escapeHtml(params.ctaLabel);
  const safeUrl = escapeHtml(params.ctaUrl);
  return `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
      <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;padding:28px;">
        <h2 style="margin:0 0 12px;color:#1e3a8a;font-size:20px;">${heading}</h2>
        <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">
          ${bodyText}
        </p>
        <p style="margin:22px 0;">
          <a href="${safeUrl}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:9px;font-size:15px;">
            ${ctaLabel}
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
}

export async function sendTypingConfirmationEmail(params: {
  to: string;
  name: string;
  verifyUrl: string;
}): Promise<EmailSendResult> {
  const { to, name, verifyUrl } = params;
  const html = buildBrandedEmailHtml({
    heading: `Welcome to CBTRank Typing, ${name || 'Aspirant'}!`,
    bodyText: 'Thank you for creating your student account. Click the button below to confirm your email address:',
    ctaLabel: 'Confirm Email Address →',
    ctaUrl: verifyUrl,
  });
  const text = `Welcome to CBTRank Typing, ${name || 'Aspirant'}!\n\nConfirm your email address by visiting:\n${verifyUrl}\n`;
  return dispatchCloudflareEmail({
    to,
    subject: 'Confirm your CBTRank Typing account',
    html,
    text,
  });
}

export async function sendTypingPasswordResetEmail(params: {
  to: string;
  name: string;
  resetUrl: string;
}): Promise<EmailSendResult> {
  const { to, name, resetUrl } = params;
  const html = buildBrandedEmailHtml({
    heading: 'Reset Your CBTRank Typing Password',
    bodyText: `Hi ${name || 'Aspirant'}, we received a request to reset your password. Click the button below within 30 minutes to verify your email and set a new password. If you did not request this, you can safely ignore this email.`,
    ctaLabel: 'Verify & Set New Password →',
    ctaUrl: resetUrl,
  });
  const text = `Reset Your CBTRank Typing Password\n\nHi ${name || 'Aspirant'},\nClick the link below within 30 minutes to verify your email and set a new password:\n${resetUrl}\n`;
  return dispatchCloudflareEmail({
    to,
    subject: 'Reset your CBTRank Typing password',
    html,
    text,
  });
}
