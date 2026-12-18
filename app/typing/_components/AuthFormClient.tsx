'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  loginTypingUser,
  registerTypingUser,
  resetTypingUserPassword,
  setTypingUserPlan,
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
  const [enableProPreview, setEnableProPreview] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [nextPath, setNextPath] = useState('/typing/dashboard');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('plan') === 'pro') {
      setEnableProPreview(true);
    }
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
      if (enableProPreview) {
        setTypingUserPlan('pro');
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
        {/* Left Premium Brand Panel */}
        <aside className="tp-auth-showcase" aria-label="Platform highlights">
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
              <span className="tp-brand-badge">⌨</span>
              <span style={{ fontWeight: 800, fontSize: '1.05rem', letterSpacing: '-0.01em' }}>
                TypingExam by CBTRank
              </span>
            </div>

            <h2>
              {mode === 'signup'
                ? 'Start Exam-Accurate Typing Practice'
                : 'Welcome Back to Distraction-Free Practice'}
            </h2>
            <p>
              Real SSC, RRB NTPC, DSSSB &amp; High Court skill-test rules with instant Net WPM, KDPH, and Error % analysis.
            </p>

            <ul className="tp-auth-perks">
              <li>
                <span className="tp-auth-perk-dot">✓</span>
                <span>13 Govt Exam presets free forever (Passage 1 &amp; Passage 2)</span>
              </li>
              <li>
                <span className="tp-auth-perk-dot">✓</span>
                <span>Bilingual Kruti Dev 010 &amp; Mangal Inscript Hindi typing support</span>
              </li>
              <li>
                <span className="tp-auth-perk-dot">✓</span>
                <span>100% ad-free typing screen with student WPM history dashboard</span>
              </li>
            </ul>
          </div>

          <div className="tp-auth-stat-row">
            <div className="tp-auth-stat">
              <strong>13+</strong>
              <span>Exam Presets</span>
            </div>
            <div className="tp-auth-stat">
              <strong>Zero</strong>
              <span>Arena Ads</span>
            </div>
            <div className="tp-auth-stat">
              <strong>24/7</strong>
              <span>Speed Sync</span>
            </div>
          </div>
        </aside>

        {/* Right Clean Form Panel */}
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
            <h1 style={{ margin: '0 0 6px', fontSize: '1.5rem', fontWeight: 800, color: 'var(--tp-text)' }}>
              {forgotMode
                ? 'Reset Your Password'
                : mode === 'signup'
                  ? 'Create Free Student Account'
                  : 'Sign In to Your Account'}
            </h1>
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--tp-muted)' }}>
              {forgotMode
                ? 'Enter your registered email ID and choose a new password.'
                : mode === 'signup'
                  ? 'Sign up with your name, email, and password to track typing progress.'
                  : 'Enter your email address and password to access your typing dashboard.'}
            </p>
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

            {mode === 'signup' && !forgotMode && (
              <label className="tp-check-row">
                <input
                  type="checkbox"
                  checked={enableProPreview}
                  onChange={e => setEnableProPreview(e.target.checked)}
                />
                <span>
                  Activate <strong>Pro Pass Preview</strong> (unlocks Passage 3 high-difficulty sets free in-browser)
                </span>
              </label>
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

          <div
            style={{
              marginTop: '18px',
              paddingTop: '15px',
              borderTop: '1px solid var(--tp-border)',
              fontSize: '0.86rem',
              color: 'var(--tp-muted)',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            {mode === 'signup' ? (
              <span>
                Already have an account?{' '}
                <Link href="/typing/login" style={{ color: 'var(--tp-primary)', fontWeight: 700, textDecoration: 'none' }}>
                  Login
                </Link>
              </span>
            ) : (
              <span>
                New to CBTRank Typing?{' '}
                <Link href="/typing/signup" style={{ color: 'var(--tp-primary)', fontWeight: 700, textDecoration: 'none' }}>
                  Create Account
                </Link>
              </span>
            )}
            <Link href="/typing/pricing" style={{ color: 'var(--tp-accent)', fontWeight: 700, textDecoration: 'none' }}>
              Compare Plans →
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
