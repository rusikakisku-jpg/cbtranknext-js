import { redirect } from 'next/navigation';
import './login.css';
import { isAdminAuthenticated } from '../_lib/auth';
import { isAdminConfigured } from '../_lib/env';
import { getAdminBases, adminHref, adminHostAllowed } from '../_lib/host';
import { notFound } from 'next/navigation';
import PasswordToggle from './PasswordToggle';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

const ERRORS: Record<string, string> = {
  invalid: 'Invalid username or password.',
  config: 'Admin login is not configured. Set ADMIN_USERNAME and ADMIN_PASSWORD (min 8 chars) in Cloudflare Pages secrets.',
};

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!(await adminHostAllowed())) notFound();
  const { base, pub } = await getAdminBases();
  if (await isAdminAuthenticated()) redirect(adminHref(base, '/'));
  const { error } = await searchParams;
  const message = !isAdminConfigured() ? ERRORS.config : (error ? ERRORS[error] || ERRORS.invalid : '');

  return (
    <div className="cbt-admin-login">
      <div className="login-wrap">
        <div className="login-card">
          <div className="brand-header">
            <a href={`${pub}/`} className="brand-emblem" title="Back to Homepage">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="https://upload.cbtrank.com/logo.png" alt="Logo" />
            </a>
            <h1 className="brand-title">Admin Console</h1>
            <p className="brand-subtitle">CBT RANK Administration</p>
          </div>

          {message && (
            <div className="alert-box"><span>⚠️</span><span>{message}</span></div>
          )}

          <form id="adminLoginForm" action={`${base}/api/login`} method="post">
            <div className="form-group">
              <label htmlFor="username">Username or Email</label>
              <div className="input-box">
                <svg viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" /></svg>
                <input type="text" id="username" name="username" className="input-control"
                  placeholder="Enter admin username or email" required autoFocus autoComplete="username" spellCheck={false} />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <div className="input-box pwd">
                <svg viewBox="0 0 24 24"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z" /></svg>
                <input type="password" id="password" name="password" className="input-control"
                  placeholder="••••••••••••" required autoComplete="current-password" />
                <PasswordToggle />
              </div>
            </div>
            <button type="submit" className="btn-submit"><span>Sign In</span><span>→</span></button>
          </form>
        </div>
      </div>
    </div>
  );
}
