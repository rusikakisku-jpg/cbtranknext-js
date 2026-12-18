'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { loginTypingUser, registerTypingUser, setTypingUserPlan } from '../_lib/auth';

const TARGET_EXAM_OPTIONS = [
  'SSC CGL / CHSL Typing',
  'RRB NTPC Typing Skill Test',
  'DSSSB / KVS JSA Typing',
  'High Court / Civil Court Typist',
  'State Govt Clerical / Other',
];

export default function AuthFormClient({ mode }: { mode: 'login' | 'signup' }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [targetExam, setTargetExam] = useState(TARGET_EXAM_OPTIONS[0]);
  const [enableProPreview, setEnableProPreview] = useState(false);
  const [nextPath, setNextPath] = useState('/typing/dashboard');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const planParam = params.get('plan');
    if (planParam === 'pro') {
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

    if (mode === 'signup') {
      const res = registerTypingUser({ name, email, password, targetExam });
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
    setSuccess('Logged in successfully! Redirecting...');
    router.push(nextPath);
  };

  return (
    <div className="tp-container tp-auth-wrap">
      <div className="tp-auth-card">
        <div style={{ marginBottom: '18px' }}>
          <span className="tp-eyebrow">CBTRank Typing Account</span>
          <h1 style={{ margin: '10px 0 6px', fontSize: '1.6rem', fontWeight: 800 }}>
            {mode === 'signup' ? 'Create Your Typing Account' : 'Welcome Back'}
          </h1>
          <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--tp-muted)' }}>
            {mode === 'signup'
              ? 'Track WPM speed across SSC, RRB & Court exams and try Freemium Pro Pass features.'
              : 'Login to access your typing dashboard, saved exam history, and Pro Pass preview.'}
          </p>
        </div>

        {error && <div className="tp-alert-err">{error}</div>}
        {success && <div className="tp-alert-ok">{success}</div>}

        <form onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <div className="tp-field">
              <label htmlFor="tp-auth-name">Full Name</label>
              <input
                id="tp-auth-name"
                type="text"
                className="tp-input"
                placeholder="e.g. Rahul Kumar"
                value={name}
                onChange={e => setName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="tp-field">
            <label htmlFor="tp-auth-email">Email Address</label>
            <input
              id="tp-auth-email"
              type="email"
              className="tp-input"
              placeholder="aspirant@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </div>

          {mode === 'signup' && (
            <div className="tp-field">
              <label htmlFor="tp-auth-exam">Target Exam</label>
              <select
                id="tp-auth-exam"
                className="tp-input"
                value={targetExam}
                onChange={e => setTargetExam(e.target.value)}
              >
                {TARGET_EXAM_OPTIONS.map(opt => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="tp-field">
            <label htmlFor="tp-auth-password">Password</label>
            <input
              id="tp-auth-password"
              type="password"
              className="tp-input"
              placeholder="Minimum 6 characters"
              value={password}
              onChange={e => setPassword(e.target.value)}
              minLength={6}
              required
            />
          </div>

          {mode === 'signup' && (
            <label className="tp-toggle" style={{ marginBottom: '16px', alignItems: 'flex-start' }}>
              <input
                type="checkbox"
                checked={enableProPreview}
                onChange={e => setEnableProPreview(e.target.checked)}
                style={{ marginTop: '3px' }}
              />
              <span>
                Activate <strong>Pro Pass Preview</strong> (unlocks Passage 3 high-difficulty sets free in-browser)
              </span>
            </label>
          )}

          <button type="submit" className="tp-btn tp-btn-primary" style={{ width: '100%' }}>
            {mode === 'signup' ? 'Create Account' : 'Login to Dashboard'}
          </button>
        </form>

        <div
          style={{
            marginTop: '18px',
            paddingTop: '16px',
            borderTop: '1px solid var(--tp-border)',
            fontSize: '0.88rem',
            color: 'var(--tp-muted)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          {mode === 'signup' ? (
            <span>
              Already registered?{' '}
              <Link href="/typing/login" style={{ color: 'var(--tp-primary)', fontWeight: 700 }}>
                Login here
              </Link>
            </span>
          ) : (
            <span>
              New here?{' '}
              <Link href="/typing/signup" style={{ color: 'var(--tp-primary)', fontWeight: 700 }}>
                Create free account
              </Link>
            </span>
          )}
          <Link href="/typing/pricing" style={{ color: 'var(--tp-teal)', fontWeight: 700 }}>
            View Plans
          </Link>
        </div>

        <p style={{ margin: '12px 0 0', fontSize: '0.78rem', color: 'var(--tp-subtle)' }}>
          Account data &amp; test scores are saved locally in your browser (isolated from main CBTRank database).
        </p>
      </div>
    </div>
  );
}
