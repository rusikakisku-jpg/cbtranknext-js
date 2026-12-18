'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  loginTypingUser,
  registerTypingUser,
  resetTypingUserPassword,
  verifyTypingUserEmail,
} from '../_lib/auth';

function EyeToggleButton({
  visible,
  onToggle,
}: {
  visible: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className="tp-pass-toggle"
      onClick={onToggle}
      aria-label={visible ? 'Hide password' : 'Show password'}
      title={visible ? 'Hide password' : 'Show password'}
    >
      {visible ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
          <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
          <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
          <path d="m2 2 20 20" />
        </svg>
      )}
    </button>
  );
}

export default function AuthFormClient({ mode }: { mode: 'login' | 'signup' }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [forgotStep, setForgotStep] = useState<'none' | 'verify' | 'reset'>('none');
  const [nextPath, setNextPath] = useState('/typing/dashboard');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const nextParam = params.get('next');
    if (nextParam && nextParam.startsWith('/typing')) {
      setNextPath(nextParam);
    }
  }, []);

  const exitForgotFlow = () => {
    setForgotStep('none');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    setSuccess('');

    if (forgotStep === 'verify') {
      setBusy(true);
      const check = await verifyTypingUserEmail(email);
      setBusy(false);
      if (!check.ok) {
        setError(check.error);
        return;
      }
      setForgotStep('reset');
      setSuccess('Email verified! Set your new password below.');
      return;
    }

    if (forgotStep === 'reset') {
      if (newPassword.length < 6) {
        setError('New password must be at least 6 characters.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setError('New Password and Confirm Password do not match.');
        return;
      }
      setBusy(true);
      const res = await resetTypingUserPassword({ email, newPassword });
      setBusy(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setForgotStep('none');
      setSuccess('Password updated! You can now login with your new password.');
      return;
    }

    if (!agreeTerms) {
      setError('Please agree to the Terms & Conditions and Privacy Policy to continue.');
      return;
    }

    setBusy(true);
    if (mode === 'signup') {
      const res = await registerTypingUser({ name, email, password });
      setBusy(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSuccess(
        res.emailSent
          ? `Account created! Confirmation email sent to ${email.trim().toLowerCase()}. Redirecting...`
          : 'Account created! Redirecting to your dashboard...'
      );
      router.push(nextPath);
      return;
    }

    const res = await loginTypingUser({ email, password });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setSuccess('Signed in successfully! Redirecting...');
    router.push(nextPath);
  };

  const isForgot = forgotStep !== 'none';

  return (
    <div className="tp-container tp-auth-wrap">
      <div className="tp-auth-shell">
        <section className="tp-auth-form-panel">
          <div className="tp-auth-tabs" role="tablist" aria-label="Authentication mode">
            <Link
              href="/typing/login"
              role="tab"
              aria-selected={mode === 'login'}
              className={`tp-auth-tab${mode === 'login' ? ' active' : ''}`}
              onClick={exitForgotFlow}
            >
              Login
            </Link>
            <Link
              href="/typing/signup"
              role="tab"
              aria-selected={mode === 'signup'}
              className={`tp-auth-tab${mode === 'signup' ? ' active' : ''}`}
              onClick={exitForgotFlow}
            >
              Create Account
            </Link>
          </div>

          <div style={{ marginBottom: '20px', textAlign: 'center' }}>
            <h1 style={{ margin: isForgot ? '0 0 6px' : 0, fontSize: '1.52rem', fontWeight: 800, color: 'var(--tp-text)', letterSpacing: '-0.02em' }}>
              {forgotStep === 'verify'
                ? 'Reset Your Password'
                : forgotStep === 'reset'
                  ? 'Set New Password'
                  : mode === 'signup'
                    ? 'Create Free Student Account'
                    : 'Sign In to Your Account'}
            </h1>
            {forgotStep === 'verify' && (
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--tp-muted)' }}>
                Enter your registered email ID to verify your account first.
              </p>
            )}
            {forgotStep === 'reset' && (
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--tp-muted)' }}>
                Verified account: <strong>{email.trim().toLowerCase()}</strong>
              </p>
            )}
          </div>

          {error && <div className="tp-alert-err">{error}</div>}
          {success && <div className="tp-alert-ok">{success}</div>}

          <form onSubmit={handleSubmit}>
            {mode === 'signup' && !isForgot && (
              <div className="tp-field">
                <label htmlFor="tp-auth-name">Full Name</label>
                <input
                  id="tp-auth-name"
                  type="text"
                  className="tp-input"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  autoComplete="name"
                  required
                />
              </div>
            )}

            {forgotStep !== 'reset' && (
              <div className="tp-field">
                <div className="tp-field-label-row">
                  <label htmlFor="tp-auth-email">Email ID</label>
                  {forgotStep === 'verify' && (
                    <button type="button" className="tp-link-btn" onClick={exitForgotFlow}>
                      ← Back to Login
                    </button>
                  )}
                </div>
                <input
                  id="tp-auth-email"
                  type="email"
                  className="tp-input"
                  placeholder="name@example.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
            )}

            {forgotStep === 'reset' && (
              <>
                <div className="tp-field">
                  <div className="tp-field-label-row">
                    <label htmlFor="tp-auth-new-password">New Password</label>
                    <button
                      type="button"
                      className="tp-link-btn"
                      onClick={() => {
                        setForgotStep('verify');
                        setError('');
                        setSuccess('');
                      }}
                    >
                      Change Email
                    </button>
                  </div>
                  <div className="tp-pass-wrap">
                    <input
                      id="tp-auth-new-password"
                      type={showNewPassword ? 'text' : 'password'}
                      className="tp-input"
                      placeholder="Enter new password"
                      value={newPassword}
                      onChange={e => setNewPassword(e.target.value)}
                      minLength={6}
                      autoComplete="new-password"
                      required
                    />
                    <EyeToggleButton
                      visible={showNewPassword}
                      onToggle={() => setShowNewPassword(v => !v)}
                    />
                  </div>
                </div>

                <div className="tp-field">
                  <label htmlFor="tp-auth-confirm-password">Confirm Password</label>
                  <div className="tp-pass-wrap">
                    <input
                      id="tp-auth-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      className="tp-input"
                      placeholder="Re-enter new password"
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      minLength={6}
                      autoComplete="new-password"
                      required
                    />
                    <EyeToggleButton
                      visible={showConfirmPassword}
                      onToggle={() => setShowConfirmPassword(v => !v)}
                    />
                  </div>
                </div>

                <div style={{ textAlign: 'right', marginBottom: '14px' }}>
                  <button type="button" className="tp-link-btn" onClick={exitForgotFlow}>
                    ← Back to Login
                  </button>
                </div>
              </>
            )}

            {!isForgot && (
              <div className="tp-field">
                <div className="tp-field-label-row">
                  <label htmlFor="tp-auth-password">Password</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      className="tp-link-btn"
                      onClick={() => {
                        setForgotStep('verify');
                        setError('');
                        setSuccess('');
                      }}
                    >
                      Forgot Password?
                    </button>
                  )}
                </div>
                <div className="tp-pass-wrap">
                  <input
                    id="tp-auth-password"
                    type={showPassword ? 'text' : 'password'}
                    className="tp-input"
                    placeholder={mode === 'signup' ? 'Create password' : 'Enter your password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    minLength={6}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    required
                  />
                  <EyeToggleButton
                    visible={showPassword}
                    onToggle={() => setShowPassword(v => !v)}
                  />
                </div>
              </div>
            )}

            {!isForgot && (
              <label className="tp-check-row" style={{ marginBottom: '18px' }}>
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={e => setAgreeTerms(e.target.checked)}
                  required
                />
                <span>
                  I agree to the{' '}
                  <Link href="/typing/terms">Terms &amp; Conditions</Link>{' '}
                  and{' '}
                  <Link href="/typing/privacy-policy">Privacy Policy</Link>
                </span>
              </label>
            )}

            <button type="submit" className="tp-auth-submit" disabled={busy}>
              {busy
                ? 'Please wait...'
                : forgotStep === 'verify'
                  ? 'Verify Email'
                  : forgotStep === 'reset'
                    ? 'Update Password'
                    : mode === 'signup'
                      ? 'Create Free Account'
                      : 'Login to Dashboard'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
