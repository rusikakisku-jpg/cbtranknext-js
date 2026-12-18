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

async function postCloudflareEmailRest(params: {
  accountId: string;
  apiToken: string;
  from: string | { address: string; name: string };
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<{ ok: boolean; status: number; reason?: string }> {
  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(params.accountId)}/email/sending/send`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: [params.to],
        from: params.from,
        subject: params.subject,
        html: params.html,
        text: params.text,
      }),
    }
  );
  const json = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    errors?: Array<{ code?: number; message?: string }>;
  };
  if (res.ok && json.success !== false) {
    return { ok: true, status: res.status };
  }
  const firstErr = json.errors?.[0];
  const detail = firstErr ? `${firstErr.code ?? ''} ${firstErr.message ?? ''}`.trim() : '';
  return {
    ok: false,
    status: res.status,
    reason: detail ? `cloudflare_http_${res.status}: ${detail}` : `cloudflare_http_${res.status}`,
  };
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
    } catch (err) {
      return {
        sent: false,
        provider: 'cloudflare-binding',
        reason: err instanceof Error ? `binding_failed: ${err.message}` : 'binding_send_failed',
      };
    }
  }

  // 2. Native Cloudflare Email Service REST API (uses EmailAddressObject { address, name })
  const accountId =
    pickTypingEnv('CLOUDFLARE_ACCOUNT_ID') ||
    pickTypingEnv('CF_ACCOUNT_ID');
  const apiToken =
    pickTypingEnv('CLOUDFLARE_EMAIL_API_TOKEN') ||
    pickTypingEnv('CF_EMAIL_API_TOKEN') ||
    pickTypingEnv('CLOUDFLARE_API_TOKEN');

  if (!accountId && !apiToken) {
    return { sent: false, reason: 'missing_CLOUDFLARE_ACCOUNT_ID_and_CLOUDFLARE_EMAIL_API_TOKEN' };
  }
  if (!accountId) {
    return { sent: false, reason: 'missing_CLOUDFLARE_ACCOUNT_ID' };
  }
  if (!apiToken) {
    return { sent: false, reason: 'missing_CLOUDFLARE_EMAIL_API_TOKEN' };
  }

  try {
    const firstTry = await postCloudflareEmailRest({
      accountId,
      apiToken,
      from: { address: sender.email, name: sender.name },
      to,
      subject,
      html,
      text,
    });
    if (firstTry.ok) {
      return { sent: true, provider: 'cloudflare-rest' };
    }

    // Fallback to plain email string if schema rejects object sender name
    if (firstTry.status === 400) {
      const fallbackTry = await postCloudflareEmailRest({
        accountId,
        apiToken,
        from: sender.email,
        to,
        subject,
        html,
        text,
      });
      if (fallbackTry.ok) {
        return { sent: true, provider: 'cloudflare-rest' };
      }
      return { sent: false, provider: 'cloudflare-rest', reason: fallbackTry.reason || firstTry.reason };
    }

    return { sent: false, provider: 'cloudflare-rest', reason: firstTry.reason };
  } catch (err) {
    return {
      sent: false,
      provider: 'cloudflare-rest',
      reason: err instanceof Error ? `network_error: ${err.message}` : 'network_error',
    };
  }
}

function buildBrandedEmailHtml(params: {
  badge: string;
  heading: string;
  greeting: string;
  bodyText: string;
  ctaLabel: string;
  ctaUrl: string;
  securityNote: string;
}): string {
  const badge = escapeHtml(params.badge);
  const heading = escapeHtml(params.heading);
  const greeting = escapeHtml(params.greeting);
  const bodyText = escapeHtml(params.bodyText);
  const ctaLabel = escapeHtml(params.ctaLabel);
  const safeUrl = escapeHtml(params.ctaUrl);
  const securityNote = escapeHtml(params.securityNote);

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${heading}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f1f5f9;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:580px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;box-shadow:0 10px 30px rgba(15,23,42,0.06);">
          <tr>
            <td style="background-color:#0f172a;background-image:linear-gradient(135deg,#0f172a 0%,#1e3a8a 60%,#1d4ed8 100%);padding:26px 32px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td align="left" valign="middle">
                    <span style="display:inline-block;font-size:18px;font-weight:800;letter-spacing:-0.02em;color:#ffffff;">
                      &#9000;&nbsp;CBTRank <span style="color:#93c5fd;">Typing</span>
                    </span>
                  </td>
                  <td align="right" valign="middle">
                    <span style="display:inline-block;padding:5px 11px;border-radius:999px;background-color:rgba(255,255,255,0.14);border:1px solid rgba(255,255,255,0.22);color:#e0f2fe;font-size:11px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;">
                      ${badge}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 32px 24px 32px;">
              <h1 style="margin:0 0 14px 0;font-size:22px;line-height:1.3;font-weight:800;color:#0f172a;letter-spacing:-0.02em;">
                ${heading}
              </h1>
              <p style="margin:0 0 12px 0;font-size:15px;line-height:1.6;font-weight:600;color:#1e293b;">
                ${greeting}
              </p>
              <p style="margin:0 0 26px 0;font-size:15px;line-height:1.68;color:#475569;">
                ${bodyText}
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 26px 0;">
                <tr>
                  <td align="center">
                    <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background-color:#2563eb;background-image:linear-gradient(135deg,#2563eb 0%,#1d4ed8 100%);color:#ffffff;text-decoration:none;font-size:15px;font-weight:700;padding:14px 30px;border-radius:10px;letter-spacing:0.01em;box-shadow:0 6px 18px rgba(37,99,235,0.28);">
                      ${ctaLabel}
                    </a>
                  </td>
                </tr>
              </table>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 20px 0;background-color:#f8fafc;border:1px solid #e2e8f0;border-left:4px solid #2563eb;border-radius:8px;">
                <tr>
                  <td style="padding:13px 16px;font-size:13px;line-height:1.55;color:#475569;">
                    ${securityNote}
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 6px 0;font-size:12px;font-weight:600;color:#64748b;">
                Button not opening? Copy and paste this secure link into your browser:
              </p>
              <p style="margin:0;padding:10px 12px;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:12px;line-height:1.5;color:#2563eb;word-break:break-all;">
                <a href="${safeUrl}" style="color:#2563eb;text-decoration:underline;">${safeUrl}</a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px 24px 32px;background-color:#f8fafc;border-top:1px solid #e2e8f0;text-align:center;">
              <p style="margin:0 0 4px 0;font-size:12px;font-weight:700;color:#334155;">
                CBTRank Typing Platform
              </p>
              <p style="margin:0;font-size:11px;line-height:1.5;color:#94a3b8;">
                Exam-Accurate Typing Suite &bull; SSC, RRB, Courts &amp; State Govt Skill Tests<br/>
                This is an automated account security email from cbtrank.com/typing.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

export async function sendTypingConfirmationEmail(params: {
  to: string;
  name: string;
  verifyUrl: string;
}): Promise<EmailSendResult> {
  const { to, name, verifyUrl } = params;
  const displayName = name || 'Aspirant';
  const html = buildBrandedEmailHtml({
    badge: 'Email Verification',
    heading: 'Confirm Your Email Address',
    greeting: `Hi ${displayName},`,
    bodyText:
      'Welcome to CBTRank Typing! Confirm your email address below to activate your student account and unlock your exam-accurate typing dashboard and speed analytics.',
    ctaLabel: 'Confirm & Activate Account →',
    ctaUrl: verifyUrl,
    securityNote:
      'If you did not create a CBTRank Typing account, no further action is required and you can safely ignore this message.',
  });
  const text = `Welcome to CBTRank Typing, ${displayName}!\n\nConfirm your email address to activate your account:\n${verifyUrl}\n`;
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
  const displayName = name || 'Aspirant';
  const html = buildBrandedEmailHtml({
    badge: 'Password Reset',
    heading: 'Reset Your Account Password',
    greeting: `Hi ${displayName},`,
    bodyText:
      'We received a request to reset the password for your CBTRank Typing account. Use the secure button below to verify your email and choose a new password.',
    ctaLabel: 'Verify & Reset Password →',
    ctaUrl: resetUrl,
    securityNote:
      'This password reset link expires automatically in 30 minutes. If you did not request a password change, you can safely ignore this email — your account stays secure.',
  });
  const text = `Reset Your CBTRank Typing Password\n\nHi ${displayName},\nClick the link below within 30 minutes to verify your email and set a new password:\n${resetUrl}\n`;
  return dispatchCloudflareEmail({
    to,
    subject: 'Reset your CBTRank Typing password',
    html,
    text,
  });
}
