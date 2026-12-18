'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  loginTypingUser,
  registerTypingUser,
  resetTypingUserPassword,
} from '../_lib/auth';

export default function AuthFormClient({ mode }: { mode: 'login' | 'signup' }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [nextPath, setNextPath] = useState('/typing/dashboard');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const nextParam = params.get('next');
    if (nextParam && nextParam.startsWith('/typing')) {
      setNextPath(nextParam);
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (forgotMode) {
      const res = resetTypingUserPassword({ email, newPassword });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSuccess('Password updated! You can now login with your new password.');
      setPassword('');
      setNewPassword('');
      setForgotMode(false);
      return;
    }

    if (!agreeTerms) {
      setError('Please agree to the Terms & Conditions and Privacy Policy to continue.');
      return;
    }

    if (mode === 'signup') {
      const res = registerTypingUser({ name, email, password });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSuccess('Account created! Redirecting to your typing dashboard...');
      router.push(nextPath);
      return;
    }

    const res = loginTypingUser({ email, password });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setSuccess('Signed in successfully! Redirecting...');
    router.push(nextPath);
  };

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
              onClick={() => {
                setForgotMode(false);
                setError('');
                setSuccess('');
              }}
            >
              Login
            </Link>
            <Link
              href="/typing/signup"
              role="tab"
              aria-selected={mode === 'signup'}
              className={`tp-auth-tab${mode === 'signup' ? ' active' : ''}`}
              onClick={() => {
                setForgotMode(false);
                setError('');
                setSuccess('');
              }}
            >
              Create Account
            </Link>
          </div>

          <div style={{ marginBottom: '18px' }}>
            <h1 style={{ margin: forgotMode ? '0 0 6px' : 0, fontSize: '1.5rem', fontWeight: 800, color: 'var(--tp-text)' }}>
              {forgotMode
                ? 'Reset Your Password'
                : mode === 'signup'
                  ? 'Create Free Student Account'
                  : 'Sign In to Your Account'}
            </h1>
            {forgotMode && (
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--tp-muted)' }}>
                Enter your registered email ID and choose a new password.
              </p>
            )}
          </div>

          {error && <div className="tp-alert-err">{error}</div>}
          {success && <div className="tp-alert-ok">{success}</div>}

          <form onSubmit={handleSubmit}>
            {mode === 'signup' && !forgotMode && (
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

            <div className="tp-field">
              <label htmlFor="tp-auth-email">Email ID</label>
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

            {forgotMode ? (
              <div className="tp-field">
                <div className="tp-field-label-row">
                  <label htmlFor="tp-auth-new-password">New Password</label>
                  <button
                    type="button"
                    className="tp-link-btn"
                    onClick={() => {
                      setForgotMode(false);
                      setError('');
                      setSuccess('');
                    }}
                  >
                    ← Back to Login
                  </button>
                </div>
                <div className="tp-pass-wrap">
                  <input
                    id="tp-auth-new-password"
                    type={showNewPassword ? 'text' : 'password'}
                    className="tp-input"
                    placeholder="Minimum 6 characters"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    minLength={6}
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className="tp-pass-toggle"
                    onClick={() => setShowNewPassword(v => !v)}
                    aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                  >
                    {showNewPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="tp-field">
                <div className="tp-field-label-row">
                  <label htmlFor="tp-auth-password">Password</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      className="tp-link-btn"
                      onClick={() => {
                        setForgotMode(true);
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
                    placeholder={mode === 'signup' ? 'Create password (min 6 chars)' : 'Enter your password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    minLength={6}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    required
                  />
                  <button
                    type="button"
                    className="tp-pass-toggle"
                    onClick={() => setShowPassword(v => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>
            )}

            {!forgotMode && (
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

            <button type="submit" className="tp-auth-submit">
              {forgotMode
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
