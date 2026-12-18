'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  loginTypingUser,
  registerTypingUser,
  requestTypingPasswordReset,
  resendTypingVerificationEmail,
  resetTypingUserPassword,
  verifyTypingResetToken,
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
  const [forgotStep, setForgotStep] = useState<'none' | 'verify' | 'sent' | 'reset'>('none');
  const [resetToken, setResetToken] = useState('');
  const [resetSentEmail, setResetSentEmail] = useState('');
  const [checkingResetLink, setCheckingResetLink] = useState(false);
  const [pendingEmail, setPendingEmail] = useState('');
  const [pendingEmailSent, setPendingEmailSent] = useState<boolean | null>(null);
  const [resendBusy, setResendBusy] = useState(false);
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

    const rt = params.get('resetToken');
    if (rt) {
      let active = true;
      setCheckingResetLink(true);
      setError('');
      setSuccess('');
      verifyTypingResetToken(rt).then(res => {
        if (!active) return;
        setCheckingResetLink(false);
        if (!res.ok) {
          setForgotStep('verify');
          setResetToken('');
          setError(res.error);
          return;
        }
        setResetToken(rt);
        setEmail(res.email);
        setForgotStep('reset');
        setSuccess('Email verified! Set your new password below.');
      });
      return () => {
        active = false;
      };
    }
  }, []);

  const exitForgotFlow = () => {
    setForgotStep('none');
    setResetToken('');
    setResetSentEmail('');
    setCheckingResetLink(false);
    setPendingEmail('');
    setPendingEmailSent(null);
    setNewPassword('');
    setConfirmPassword('');
    setError('');
    setSuccess('');
  };

  const handleResendResetEmail = async () => {
    const targetEmail = resetSentEmail || email;
    if (resendBusy || !targetEmail) return;
    setResendBusy(true);
    setError('');
    setSuccess('');
    const res = await requestTypingPasswordReset(targetEmail);
    setResendBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setResetSentEmail(res.email);
    setSuccess(`Fresh password reset link sent to ${res.email}. Please check your inbox and spam folder.`);
  };

  const handleResendConfirmation = async () => {
    if (resendBusy || !pendingEmail) return;
    setResendBusy(true);
    setError('');
    setSuccess('');
    const res = await resendTypingVerificationEmail(pendingEmail);
    setResendBusy(false);
    if (!res.ok) {
      setError(res.error || 'Unable to resend confirmation email.');
      return;
    }
    if (res.alreadyVerified) {
      setPendingEmail('');
      setPendingEmailSent(null);
      setSuccess('Your email is already verified! You can sign in now.');
      return;
    }
    setPendingEmailSent(Boolean(res.emailSent));
    if (res.emailSent) {
      setSuccess(`Confirmation link resent to ${pendingEmail}. Please check your inbox and spam folder.`);
    } else {
      setError(
        'Cloudflare Email Service is not configured yet (add CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_EMAIL_API_TOKEN in Cloudflare Pages Secrets).'
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    setSuccess('');

    if (forgotStep === 'verify') {
      setBusy(true);
      const check = await requestTypingPasswordReset(email);
      setBusy(false);
      if (!check.ok) {
        setError(check.error);
        return;
      }
      setResetSentEmail(check.email);
      setForgotStep('sent');
      setSuccess(
        `Password reset link sent to ${check.email}. Click the link in your inbox to set a new password.`
      );
      return;
    }

    if (forgotStep === 'reset') {
      if (!resetToken) {
        setForgotStep('verify');
        setError('Please verify your email via the reset link before setting a new password.');
        return;
      }
      if (newPassword.length < 6) {
        setError('New password must be at least 6 characters.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setError('New Password and Confirm Password do not match.');
        return;
      }
      setBusy(true);
      const res = await resetTypingUserPassword({ token: resetToken, newPassword });
      setBusy(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setResetToken('');
      setForgotStep('none');
      setSuccess('Password updated! You can now login with your new password.');
      router.replace('/typing/login');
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
        if (res.pendingVerification && res.email) {
          setPendingEmail(res.email);
          setPendingEmailSent(null);
          setPassword('');
        }
        setError(res.error);
        return;
      }
      setPendingEmail(res.email);
      setPendingEmailSent(Boolean(res.emailSent));
      setPassword('');
      if (res.emailSent) {
        setSuccess(
          `Confirmation email sent to ${res.email}. Open your inbox and click the activation link to activate your account.`
        );
      } else {
        setError(
          'Account registered as inactive, but confirmation email could not be sent yet. Add CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_EMAIL_API_TOKEN in Cloudflare Pages Secrets.'
        );
      }
      return;
    }

    const res = await loginTypingUser({ email, password });
    setBusy(false);
    if (!res.ok) {
      if (res.pendingVerification && res.email) {
        setPendingEmail(res.email);
        setPendingEmailSent(null);
      }
      setError(res.error);
      return;
    }
    setSuccess('Signed in successfully! Redirecting...');
    router.push(nextPath);
  };

  const isForgot = forgotStep !== 'none' || checkingResetLink;
  const isPendingConfirm = Boolean(pendingEmail);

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
            <h1 style={{ margin: isForgot || isPendingConfirm ? '0 0 6px' : 0, fontSize: '1.52rem', fontWeight: 800, color: 'var(--tp-text)', letterSpacing: '-0.02em' }}>
              {isPendingConfirm
                ? 'Confirm Your Email'
                : checkingResetLink
                  ? 'Verifying Reset Link'
                  : forgotStep === 'verify'
                    ? 'Reset Your Password'
                    : forgotStep === 'sent'
                      ? 'Check Your Inbox'
                      : forgotStep === 'reset'
                        ? 'Set New Password'
                        : mode === 'signup'
                          ? 'Create Free Student Account'
                          : 'Sign In to Your Account'}
            </h1>
            {isPendingConfirm && (
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--tp-muted)', lineHeight: 1.5 }}>
                Activation required for <strong>{pendingEmail}</strong>. Click the link sent to your inbox to activate your account and sign in.
              </p>
            )}
            {!isPendingConfirm && checkingResetLink && (
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--tp-muted)' }}>
                Validating your password reset link, please wait...
              </p>
            )}
            {!isPendingConfirm && !checkingResetLink && forgotStep === 'verify' && (
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--tp-muted)', lineHeight: 1.5 }}>
                Enter your registered email ID. We will send a reset verification link to your email first.
              </p>
            )}
            {!isPendingConfirm && !checkingResetLink && forgotStep === 'sent' && (
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--tp-muted)', lineHeight: 1.5 }}>
                Reset link sent to <strong>{resetSentEmail}</strong>. Open your email and click the verification link to set a new password.
              </p>
            )}
            {!isPendingConfirm && !checkingResetLink && forgotStep === 'reset' && (
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--tp-muted)' }}>
                Verified account: <strong>{email.trim().toLowerCase()}</strong>
              </p>
            )}
          </div>

          {error && <div className="tp-alert-err">{error}</div>}
          {success && <div className="tp-alert-ok">{success}</div>}

          {checkingResetLink ? (
            <div style={{ textAlign: 'center', padding: '18px 0', fontSize: '0.9rem', color: 'var(--tp-muted)' }}>
              Verifying email reset link...
            </div>
          ) : isPendingConfirm ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', textAlign: 'center' }}>
              <div
                style={{
                  padding: '14px',
                  borderRadius: '12px',
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  fontSize: '0.85rem',
                  color: '#475569',
                  lineHeight: 1.55,
                }}
              >
                {pendingEmailSent === true
                  ? 'Confirmation link sent! Please check both Inbox and Spam/Promotions folders.'
                  : 'Your account remains inactive until you click the verification link in your email.'}
              </div>
              <button
                type="button"
                className="tp-auth-submit"
                onClick={handleResendConfirmation}
                disabled={resendBusy}
              >
                {resendBusy ? 'Sending Email...' : 'Resend Confirmation Email'}
              </button>
              <button
                type="button"
                className="tp-link-btn"
                style={{ alignSelf: 'center', marginTop: '4px' }}
                onClick={() => {
                  exitForgotFlow();
                  if (mode !== 'login') router.push('/typing/login');
                }}
              >
                ← Back to Login
              </button>
            </div>
          ) : forgotStep === 'sent' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', textAlign: 'center' }}>
              <div
                style={{
                  padding: '14px',
                  borderRadius: '12px',
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  fontSize: '0.85rem',
                  color: '#475569',
                  lineHeight: 1.55,
                }}
              >
                For account security, you can set a new password only after clicking the reset link sent to your email (valid for 30 minutes).
              </div>
              <button
                type="button"
                className="tp-auth-submit"
                onClick={handleResendResetEmail}
                disabled={resendBusy}
              >
                {resendBusy ? 'Sending Email...' : 'Resend Reset Link'}
              </button>
              <button
                type="button"
                className="tp-link-btn"
                style={{ alignSelf: 'center', marginTop: '4px' }}
                onClick={exitForgotFlow}
              >
                ← Back to Login
              </button>
            </div>
          ) : (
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
                        setResetToken('');
                        setForgotStep('verify');
                        setError('');
                        setSuccess('');
                      }}
                    >
                      Request New Link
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
                  ? 'Send Reset Link'
                  : forgotStep === 'reset'
                    ? 'Update Password'
                    : mode === 'signup'
                      ? 'Create Free Account'
                      : 'Login to Dashboard'}
            </button>
          </form>
          )}
        </section>
      </div>
    </div>
  );
}
