'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { TYPING_EXAMS } from '../_data/exams';
import {
  fetchTypingAttempts,
  fetchTypingSession,
  fetchTypingTransactions,
  getCurrentTypingUser,
  logoutTypingUser,
  resendTypingVerificationEmail,
  TYPING_AUTH_EVENT,
  updateTypingUserProfile,
  type TypingAttemptRecord,
  type TypingTransactionRecord,
  type TypingUser,
} from '../_lib/auth';

export default function ProfileClient() {
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<TypingUser | null>(null);
  const [attempts, setAttempts] = useState<TypingAttemptRecord[]>([]);
  const [transactions, setTransactions] = useState<TypingTransactionRecord[]>([]);

  const [editName, setEditName] = useState('');
  const [editGoalWpm, setEditGoalWpm] = useState(35);
  const [editTargetExam, setEditTargetExam] = useState('');
  const [directVerifyUrl, setDirectVerifyUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errMsg, setErrMsg] = useState('');

  useEffect(() => {
    let active = true;

    const load = async () => {
      const local = getCurrentTypingUser();
      if (local && active) {
        setUser(local);
        setEditName(local.name);
        setEditGoalWpm(local.dailyGoalWpm || 35);
        setEditTargetExam(local.targetExam || '');
      }

      const fresh = await fetchTypingSession();
      if (!active) return;
      setUser(fresh);
      if (fresh) {
        setEditName(fresh.name);
        setEditGoalWpm(fresh.dailyGoalWpm || 35);
        setEditTargetExam(fresh.targetExam || '');
        const [att, txs] = await Promise.all([fetchTypingAttempts(), fetchTypingTransactions()]);
        if (active) {
          setAttempts(att);
          setTransactions(txs);
        }
      }
      setMounted(true);
    };

    void load();

    const sync = () => setUser(getCurrentTypingUser());
    window.addEventListener(TYPING_AUTH_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      active = false;
      window.removeEventListener(TYPING_AUTH_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const examMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const ex of TYPING_EXAMS) map[ex.slug] = ex.shortTitle;
    return map;
  }, []);

  const summary = useMemo(() => {
    if (attempts.length === 0) {
      return { bestWpm: 0, avgAccuracy: 0, passRate: 0, totalMinutes: 0 };
    }
    let bestWpm = 0;
    let accSum = 0;
    let passed = 0;
    let secSum = 0;
    for (const a of attempts) {
      if (a.netWpm > bestWpm) bestWpm = a.netWpm;
      accSum += a.accuracy;
      if (a.passed) passed += 1;
      secSum += a.durationSec || 0;
    }
    return {
      bestWpm,
      avgAccuracy: Math.round((accSum / attempts.length) * 10) / 10,
      passRate: Math.round((passed / attempts.length) * 100),
      totalMinutes: Math.max(1, Math.round(secSum / 60)),
    };
  }, [attempts]);

  if (!mounted) {
    return (
      <div className="tp-container" style={{ paddingTop: '36px', paddingBottom: '48px' }}>
        <div className="tp-card">Loading your profile...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="tp-container" style={{ paddingTop: '40px', paddingBottom: '52px' }}>
        <div className="tp-card" style={{ maxWidth: '580px', margin: '0 auto', textAlign: 'center', padding: '34px 24px' }}>
          <h1 style={{ margin: '0 0 10px', fontSize: '1.6rem', fontWeight: 800 }}>Login to View Your Profile</h1>
          <p style={{ margin: '0 0 20px', color: 'var(--tp-muted)', fontSize: '0.94rem' }}>
            Sign in to view your student profile, account verification status, daily WPM goal, and exam performance history.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'center' }}>
            <Link href="/typing/login?next=/typing/profile" className="tp-btn tp-btn-primary">
              Login
            </Link>
            <Link href="/typing/signup?next=/typing/profile" className="tp-btn tp-btn-outline">
              Create Free Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const initialLetter = (user.name || user.email || 'U').trim().charAt(0).toUpperCase();
  const latestTx = transactions[0];
  const goalWpm = user.dailyGoalWpm || 35;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setFeedback('');
    setErrMsg('');
    const res = await updateTypingUserProfile({
      name: editName,
      dailyGoalWpm: editGoalWpm,
      targetExam: editTargetExam,
    });
    setBusy(false);
    if (!res.ok) {
      setErrMsg(res.error);
      return;
    }
    setUser(res.user);
    setFeedback('Profile settings saved to your account.');
  };

  const handleVerifyEmail = async () => {
    if (busy) return;
    setBusy(true);
    setFeedback('');
    setErrMsg('');
    const res = await resendTypingVerificationEmail();
    setBusy(false);
    if (res.ok && res.emailSent) {
      setFeedback(`Confirmation email sent to ${user.email}. Please check your inbox.`);
    } else if (res.ok && res.alreadyVerified) {
      const refreshed = await fetchTypingSession();
      if (refreshed) setUser(refreshed);
    } else if (res.ok && res.directVerifyPath) {
      setDirectVerifyUrl(res.directVerifyPath);
      setFeedback('Verification link ready — click "Confirm Email Now →" below.');
    } else {
      setErrMsg(res.error || 'Could not verify email right now.');
    }
  };

  return (
    <div className="tp-container" style={{ paddingTop: '28px', paddingBottom: '56px' }}>
      {/* Executive Profile Banner Card */}
      <section className="tp-prof-card">
        <div className="tp-prof-cover" aria-hidden="true" />
        <div className="tp-prof-head">
          <div className="tp-prof-identity">
            <div className="tp-prof-avatar" aria-hidden="true">{initialLetter}</div>
            <div className="tp-prof-meta">
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                <h1 style={{ margin: 0, fontSize: 'clamp(1.3rem, 2.6vw, 1.78rem)', fontWeight: 800 }}>
                  {user.name}
                </h1>
                <span className={`tp-status-pill ${user.plan === 'pro' ? 'pro' : 'muted'}`}>
                  {user.plan === 'pro' ? '★ PRO PASS' : 'FREE PLAN'}
                </span>
                <span className={`tp-status-pill ${user.emailVerified ? 'ok' : 'muted'}`}>
                  {user.emailVerified ? '✓ Email Verified' : 'Pending Verification'}
                </span>
              </div>
              <div style={{ fontSize: '0.92rem', color: 'var(--tp-muted)', overflowWrap: 'anywhere' }}>
                {user.email}
              </div>
              <div style={{ fontSize: '0.79rem', color: 'var(--tp-subtle)', marginTop: '4px' }}>
                ID: <code>{user.id}</code>
                {user.createdAt
                  ? ` • Joined ${new Date(user.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`
                  : ''}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <Link href="/typing/dashboard" className="tp-btn tp-btn-primary">
              Dashboard Analytics →
            </Link>
            <Link href="/typing/exams" className="tp-btn tp-btn-outline">
              All Exams
            </Link>
            <button
              type="button"
              className="tp-btn tp-btn-soft"
              onClick={async () => {
                await logoutTypingUser();
                setUser(null);
              }}
            >
              Logout
            </button>
          </div>
        </div>
      </section>

      {feedback && <div className="tp-alert-ok">{feedback}</div>}
      {errMsg && <div className="tp-alert-err">{errMsg}</div>}

      {!user.emailVerified && (
        <div className="tp-pro-lock-banner" style={{ marginBottom: '20px' }}>
          <div style={{ fontSize: '0.9rem', color: 'var(--tp-text)' }}>
            <strong>Email Verification:</strong> Verify your email address to keep account recovery active.
          </div>
          {directVerifyUrl ? (
            <Link href={directVerifyUrl} className="tp-btn tp-btn-primary">
              Confirm Email Now →
            </Link>
          ) : (
            <button type="button" className="tp-btn tp-btn-outline" disabled={busy} onClick={handleVerifyEmail}>
              Verify Email Address
            </button>
          )}
        </div>
      )}

      {/* 4 Responsive Profile KPI Cards */}
      <section className="tp-grid-4" style={{ marginBottom: '22px' }}>
        <div className="tp-metric-card">
          <div className="tp-metric-label">Best Net Speed</div>
          <div className="tp-metric-value" style={{ color: 'var(--tp-primary)' }}>{summary.bestWpm} WPM</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--tp-subtle)', marginTop: '4px' }}>
            Daily Goal: {goalWpm} WPM
          </div>
        </div>

        <div className="tp-metric-card">
          <div className="tp-metric-label">Tests Completed</div>
          <div className="tp-metric-value">{attempts.length}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--tp-subtle)', marginTop: '4px' }}>
            {attempts.length > 0 ? `${summary.totalMinutes} min total practice` : 'Ready for first test'}
          </div>
        </div>

        <div className="tp-metric-card">
          <div className="tp-metric-label">Accuracy &amp; Pass Rate</div>
          <div className="tp-metric-value" style={{ color: 'var(--tp-success)' }}>
            {attempts.length > 0 ? `${summary.avgAccuracy}%` : '—'}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--tp-subtle)', marginTop: '4px' }}>
            {attempts.length > 0 ? `${summary.passRate}% exams qualified` : 'No attempts yet'}
          </div>
        </div>

        <div className="tp-metric-card">
          <div className="tp-metric-label">Subscription Status</div>
          <div className="tp-metric-value" style={{ fontSize: '1.22rem' }}>
            {user.plan === 'pro' ? 'Pro Pass Active' : 'Free Forever'}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--tp-subtle)', marginTop: '4px' }}>
            {latestTx && latestTx.validUntil
              ? `Valid till ${new Date(latestTx.validUntil).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`
              : `${transactions.length} recorded transaction${transactions.length === 1 ? '' : 's'}`}
          </div>
        </div>
      </section>

      {/* Main 2-Column Workspace */}
      <div className="tp-dash-split">
        {/* Left: Edit Student Profile */}
        <section className="tp-card" style={{ marginBottom: 0 }}>
          <h2 style={{ margin: '0 0 6px', fontSize: '1.2rem', fontWeight: 800 }}>Personal Profile &amp; Preferences</h2>
          <p style={{ margin: '0 0 18px', fontSize: '0.88rem', color: 'var(--tp-muted)' }}>
            Update your display name, daily WPM benchmark, and preferred exam focus.
          </p>

          <form onSubmit={handleSaveProfile}>
            <div className="tp-field">
              <label htmlFor="prof-name">Full Name</label>
              <input
                id="prof-name"
                type="text"
                className="tp-input"
                value={editName}
                onChange={e => setEditName(e.target.value)}
                required
              />
            </div>

            <div className="tp-field">
              <label htmlFor="prof-email">Registered Email ID</label>
              <input
                id="prof-email"
                type="email"
                className="tp-input"
                value={user.email}
                readOnly
                style={{ background: '#f8fafc', color: 'var(--tp-muted)' }}
              />
            </div>

            <div className="tp-field">
              <label htmlFor="prof-goal">Daily Target Net Speed (WPM)</label>
              <input
                id="prof-goal"
                type="number"
                className="tp-input"
                min={15}
                max={100}
                value={editGoalWpm}
                onChange={e => setEditGoalWpm(Number(e.target.value))}
                required
              />
            </div>

            <div className="tp-field">
              <label htmlFor="prof-exam">Preferred Focus Exam</label>
              <select
                id="prof-exam"
                className="tp-input"
                value={editTargetExam}
                onChange={e => setEditTargetExam(e.target.value)}
              >
                <option value="">No specific focus exam</option>
                {TYPING_EXAMS.map(ex => (
                  <option key={ex.slug} value={ex.slug}>
                    {ex.title}
                  </option>
                ))}
              </select>
            </div>

            <button type="submit" className="tp-btn tp-btn-primary" style={{ width: '100%', marginTop: '6px' }} disabled={busy}>
              {busy ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </form>
        </section>

        {/* Right: Recent Exam Performance + Billing History */}
        <div style={{ display: 'grid', gap: '18px' }}>
          <section className="tp-card" style={{ marginBottom: 0 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <h2 style={{ margin: 0, fontSize: '1.16rem', fontWeight: 800 }}>Recent Exam Activity</h2>
              <Link href="/typing/dashboard" style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--tp-primary)', textDecoration: 'none' }}>
                Full Analytics →
              </Link>
            </div>

            {attempts.length === 0 ? (
              <div style={{ padding: '20px 16px', background: '#f8fafc', borderRadius: '12px', border: '1px dashed var(--tp-border)', textAlign: 'center' }}>
                <p style={{ margin: '0 0 12px', fontSize: '0.9rem', color: 'var(--tp-muted)' }}>
                  No exam attempts recorded yet. Start a typing test to track speed and mistakes here.
                </p>
                <Link href="/typing/exams" className="tp-btn tp-btn-outline">
                  Start Practice Test →
                </Link>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '10px' }}>
                {attempts.slice(0, 4).map((a, idx) => (
                  <div key={`${a.at}-${idx}`} className="tp-prof-log-item">
                    <div className="tp-prof-log-top">
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                          {a.examTitle || examMap[a.slug] || a.slug}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--tp-subtle)' }}>
                          {a.at
                            ? new Date(a.at).toLocaleString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : ''}
                        </div>
                      </div>
                      <span className={`tp-status-pill ${a.passed ? 'ok' : 'muted'}`} style={{ fontSize: '0.7rem', padding: '2px 8px' }}>
                        {a.passed ? 'QUALIFIED' : 'PRACTICE'}
                      </span>
                    </div>
                    <div className="tp-prof-log-specs">
                      <span><strong>{a.netWpm} WPM</strong> Net</span>
                      <span>• {a.grossWpm} Gross</span>
                      <span>• {a.accuracy}% Acc</span>
                      <span>• {a.fullMistakes ?? 0}F / {a.halfMistakes ?? 0}H Mistakes</span>
                      <Link href={`/typing/test/${a.slug}`} style={{ marginLeft: 'auto', color: 'var(--tp-primary)', fontWeight: 700, textDecoration: 'none' }}>
                        Retake →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="tp-card" style={{ marginBottom: 0 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <h2 style={{ margin: 0, fontSize: '1.16rem', fontWeight: 800 }}>Purchase Transactions</h2>
              <Link href="/typing/pricing" style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--tp-primary)', textDecoration: 'none' }}>
                Manage Plan →
              </Link>
            </div>
            {transactions.length === 0 ? (
              <div style={{ padding: '18px 16px', background: '#f8fafc', borderRadius: '12px', border: '1px dashed var(--tp-border)' }}>
                <p style={{ margin: '0 0 10px', fontSize: '0.88rem', color: 'var(--tp-muted)' }}>
                  No plan upgrade transactions yet. You are currently on Free Forever.
                </p>
                <Link href="/typing/pricing" className="tp-btn tp-btn-outline">
                  View Pro Plans →
                </Link>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '9px' }}>
                {transactions.slice(0, 4).map(tx => (
                  <div
                    key={tx.id}
                    style={{
                      padding: '11px 13px',
                      borderRadius: '11px',
                      background: '#f8fafc',
                      border: '1px solid var(--tp-border)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '10px',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{tx.planName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--tp-subtle)' }}>
                        Ref: {tx.referenceId} • {new Date(tx.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 800 }}>₹{tx.amountInr}</div>
                      <span className="tp-status-pill ok" style={{ fontSize: '0.68rem', padding: '2px 8px' }}>
                        {tx.status.toUpperCase()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
