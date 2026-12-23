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
import './profile-pro.css';

const WPM_PRESETS = [30, 35, 40, 50];

export default function ProfileClient() {
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<TypingUser | null>(null);
  const [attempts, setAttempts] = useState<TypingAttemptRecord[]>([]);
  const [transactions, setTransactions] = useState<TypingTransactionRecord[]>([]);

  const [editName, setEditName] = useState('');
  const [editGoalWpm, setEditGoalWpm] = useState(35);
  const [editTargetExam, setEditTargetExam] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errMsg, setErrMsg] = useState('');
  const [copiedId, setCopiedId] = useState(false);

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

  const handleCopyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  };

  if (!mounted) {
    return (
      <div className="tp-container tpp-wrap" aria-busy="true" aria-label="Loading profile">
        <div className="tpp-hero">
          <div className="tpp-cover" />
          <div className="tpp-hero-body" style={{ paddingTop: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', width: '100%' }}>
              <div className="tpp-skel" style={{ width: 84, height: 84, borderRadius: 22, flexShrink: 0 }} />
              <div style={{ display: 'grid', gap: '10px', flex: 1, maxWidth: '320px' }}>
                <div className="tpp-skel" style={{ height: 24, width: '70%' }} />
                <div className="tpp-skel" style={{ height: 15, width: '90%' }} />
                <div className="tpp-skel" style={{ height: 14, width: '48%' }} />
              </div>
            </div>
          </div>
        </div>
        <div className="tpp-kpis">
          {[0, 1, 2, 3].map(i => (
            <div key={i} className="tpp-kpi">
              <div className="tpp-skel" style={{ height: 14, width: '55%' }} />
              <div className="tpp-skel" style={{ height: 30, width: '48%' }} />
              <div className="tpp-skel" style={{ height: 12, width: '70%' }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="tp-container tpp-wrap">
        <div className="tpp-gate">
          <div className="tpp-gate-icon" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </div>
          <h1 style={{ margin: '0 0 10px', fontSize: '1.58rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
            Login to View Your Profile
          </h1>
          <p style={{ margin: '0 0 24px', color: 'var(--tp-muted)', fontSize: '0.94rem', lineHeight: 1.6 }}>
            Sign in to view your student profile, account verification status, daily WPM goal, and exam performance history.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'center' }}>
            <Link href="/typing/login?next=/typing/profile" className="tpp-btn tpp-btn-primary">
              Login
            </Link>
            <Link href="/typing/signup?next=/typing/profile" className="tpp-btn tpp-btn-outline">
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
  const speedPct = goalWpm > 0 ? Math.min(100, Math.round((summary.bestWpm / goalWpm) * 100)) : 0;
  const accPct = Math.max(0, Math.min(100, summary.avgAccuracy));
  const isPro = user.plan === 'pro';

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
    } else if (res.ok && !res.emailSent) {
      setErrMsg(
        'Cloudflare Email Service is not configured yet (add CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_EMAIL_API_TOKEN in Cloudflare Pages Secrets).'
      );
    } else {
      setErrMsg(res.error || 'Could not verify email right now.');
    }
  };

  return (
    <div className="tp-container tpp-wrap">
      {/* Executive Profile Hero */}
      <section className="tpp-hero">
        <div className="tpp-cover" aria-hidden="true" />
        <div className="tpp-hero-body">
          <div className="tpp-identity">
            <div className={`tpp-avatar${isPro ? ' pro' : ''}`} aria-hidden="true">
              {initialLetter}
              {isPro && (
                <span className="tpp-avatar-badge" title="Pro Pass Member">
                  ★
                </span>
              )}
            </div>
            <div className="tpp-meta">
              <div className="tpp-name-row">
                <h1 className="tpp-name">{user.name}</h1>
                <span className={`tpp-pill ${isPro ? 'pro' : 'free'}`}>
                  {isPro ? '★ Premium' : 'Free'}
                </span>
                <span className={`tpp-pill ${user.emailVerified ? 'verified' : 'pending'}`}>
                  {user.emailVerified ? '✓ Email Verified' : 'Pending Verification'}
                </span>
              </div>
              <div className="tpp-email">{user.email}</div>
              <div className="tpp-meta-chips">
                <button
                  type="button"
                  className={`tpp-chip tpp-chip-btn${copiedId ? ' copied' : ''}`}
                  title="Copy account ID"
                  onClick={() => void handleCopyId(user.id)}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {copiedId ? (
                      <path d="m20 6-11 11-5-5" />
                    ) : (
                      <>
                        <rect width="14" height="14" x="8" y="8" rx="2" />
                        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                      </>
                    )}
                  </svg>
                  <span>{copiedId ? 'Copied!' : <>ID: <code>{user.id}</code></>}</span>
                </button>
                {user.createdAt && (
                  <span className="tpp-chip">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect width="18" height="18" x="3" y="4" rx="2" />
                      <path d="M16 2v4M8 2v4M3 10h18" />
                    </svg>
                    <span>
                      Joined{' '}
                      {new Date(user.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="tpp-hero-actions">
            <Link href="/typing/dashboard" className="tpp-btn tpp-btn-primary">
              Dashboard Analytics →
            </Link>
            <Link href="/typing/exams" className="tpp-btn tpp-btn-outline">
              All Exams
            </Link>
            <button
              type="button"
              className="tpp-btn tpp-btn-logout"
              onClick={async () => {
                await logoutTypingUser();
                setUser(null);
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              Logout
            </button>
          </div>
        </div>
      </section>

      {feedback && (
        <div className="tpp-alert ok" role="status">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <path d="m9 12 2 2 4-4" />
          </svg>
          <span>{feedback}</span>
        </div>
      )}
      {errMsg && (
        <div className="tpp-alert err" role="alert">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 8v4M12 16h.01" />
          </svg>
          <span>{errMsg}</span>
        </div>
      )}

      {!user.emailVerified && (
        <div className="tpp-verify-banner">
          <div className="tpp-verify-left">
            <div className="tpp-verify-icon" aria-hidden="true">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect width="20" height="16" x="2" y="4" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
            </div>
            <div style={{ fontSize: '0.9rem', lineHeight: 1.45 }}>
              <strong>Email Verification:</strong> Verify your email address to keep account recovery active.
            </div>
          </div>
          <button
            type="button"
            className="tpp-btn tpp-btn-outline"
            disabled={busy}
            onClick={handleVerifyEmail}
          >
            Verify Email Address
          </button>
        </div>
      )}

      {/* 4 Executive KPI Cards */}
      <section className="tpp-kpis" aria-label="Profile performance summary">
        <div className="tpp-kpi">
          <div className="tpp-kpi-top">
            <span className="tpp-kpi-label">Best Net Speed</span>
            <span className="tpp-kpi-icon blue" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m12 14 4-4" />
                <path d="M3.34 19a10 10 0 1 1 17.32 0" />
              </svg>
            </span>
          </div>
          <div className="tpp-kpi-val" style={{ color: '#1d4ed8' }}>{summary.bestWpm} WPM</div>
          <div className="tpp-bar" aria-hidden="true">
            <div className="tpp-bar-fill blue" style={{ width: `${speedPct}%` }} />
          </div>
          <div className="tpp-kpi-sub">
            Daily Goal: {goalWpm} WPM ({speedPct}%)
          </div>
        </div>

        <div className="tpp-kpi">
          <div className="tpp-kpi-top">
            <span className="tpp-kpi-label">Tests Completed</span>
            <span className="tpp-kpi-icon slate" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect width="20" height="14" x="2" y="5" rx="2" />
                <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8" />
              </svg>
            </span>
          </div>
          <div className="tpp-kpi-val">{attempts.length}</div>
          <div className="tpp-kpi-sub">
            {attempts.length > 0 ? `${summary.totalMinutes} min total practice` : 'Ready for first test'}
          </div>
        </div>

        <div className="tpp-kpi">
          <div className="tpp-kpi-top">
            <span className="tpp-kpi-label">Accuracy &amp; Pass</span>
            <span className="tpp-kpi-icon green" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </span>
          </div>
          <div className="tpp-kpi-val" style={{ color: '#059669' }}>
            {attempts.length > 0 ? `${summary.avgAccuracy}%` : '—'}
          </div>
          {attempts.length > 0 && (
            <div className="tpp-bar" aria-hidden="true">
              <div className="tpp-bar-fill green" style={{ width: `${accPct}%` }} />
            </div>
          )}
          <div className="tpp-kpi-sub">
            {attempts.length > 0 ? `${summary.passRate}% exams qualified` : 'No attempts yet'}
          </div>
        </div>

        <div className="tpp-kpi">
          <div className="tpp-kpi-top">
            <span className="tpp-kpi-label">Subscription</span>
            <span className="tpp-kpi-icon amber" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2 15 8.5 22 9.3 17 14 18.2 21 12 17.5 5.8 21 7 14 2 9.3 9 8.5Z" />
              </svg>
            </span>
          </div>
          <div className="tpp-kpi-val sm">
            {isPro ? 'Pro Pass Active' : 'Free Forever'}
          </div>
          <div className="tpp-kpi-sub">
            {latestTx && latestTx.validUntil
              ? `${Date.parse(latestTx.validUntil) > Date.now() ? 'Valid till' : 'Expired on'} ${new Date(latestTx.validUntil).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`
              : `${transactions.length} recorded transaction${transactions.length === 1 ? '' : 's'}`}
          </div>
        </div>
      </section>

      {/* Main 2-Column Workspace */}
      <div className="tpp-grid">
        {/* Left: Edit Student Profile */}
        <section className="tpp-panel tpp-sticky">
          <div className="tpp-panel-head">
            <div className="tpp-panel-title-wrap">
              <div className="tpp-panel-icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </div>
              <div>
                <h2 className="tpp-panel-title">Personal Profile &amp; Preferences</h2>
                <p className="tpp-panel-desc">
                  Update your display name, daily WPM benchmark, and preferred exam focus.
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveProfile}>
            <div className="tpp-field">
              <div className="tpp-label-row">
                <label htmlFor="prof-name" className="tpp-label">Full Name</label>
              </div>
              <input
                id="prof-name"
                type="text"
                className="tpp-input"
                value={editName}
                onChange={e => setEditName(e.target.value)}
                required
              />
            </div>

            <div className="tpp-field">
              <div className="tpp-label-row">
                <label htmlFor="prof-email" className="tpp-label">Registered Email ID</label>
                <span style={{ fontSize: '0.73rem', fontWeight: 700, color: '#64748b' }}>Read-only</span>
              </div>
              <input
                id="prof-email"
                type="email"
                className="tpp-input"
                value={user.email}
                readOnly
              />
            </div>

            <div className="tpp-field">
              <div className="tpp-label-row">
                <label htmlFor="prof-goal" className="tpp-label">Daily Target Net Speed (WPM)</label>
                <span style={{ fontSize: '0.73rem', fontWeight: 600, color: '#64748b' }}>15–100 WPM</span>
              </div>
              <input
                id="prof-goal"
                type="number"
                className="tpp-input"
                min={15}
                max={100}
                value={editGoalWpm}
                onChange={e => setEditGoalWpm(Number(e.target.value))}
                required
              />
              <div className="tpp-goal-presets" role="group" aria-label="Quick WPM target presets">
                {WPM_PRESETS.map(v => (
                  <button
                    key={v}
                    type="button"
                    className={`tpp-preset${editGoalWpm === v ? ' active' : ''}`}
                    onClick={() => setEditGoalWpm(v)}
                  >
                    {v} WPM
                  </button>
                ))}
              </div>
            </div>

            <div className="tpp-field">
              <div className="tpp-label-row">
                <label htmlFor="prof-exam" className="tpp-label">Preferred Focus Exam</label>
              </div>
              <select
                id="prof-exam"
                className="tpp-input"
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

            <button type="submit" className="tpp-btn tpp-btn-primary tpp-save-btn" disabled={busy}>
              {busy ? 'Saving Changes...' : 'Save Profile Changes'}
            </button>
          </form>
        </section>

        {/* Right: Recent Exam Performance + Billing History */}
        <div className="tpp-stack">
          <section className="tpp-panel">
            <div className="tpp-panel-head">
              <div className="tpp-panel-title-wrap">
                <div className="tpp-panel-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 3v18h18" />
                    <path d="m19 9-5 5-4-4-3 3" />
                  </svg>
                </div>
                <div>
                  <h2 className="tpp-panel-title">Recent Exam Activity</h2>
                  <p className="tpp-panel-desc">Your latest 4 completed skill-test sessions</p>
                </div>
              </div>
              <div className="tpp-panel-links">
                <Link href="/typing/dashboard" className="tpp-link">
                  Full Analytics →
                </Link>
              </div>
            </div>

            {attempts.length === 0 ? (
              <div className="tpp-empty">
                <div className="tpp-empty-icon" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect width="20" height="14" x="2" y="5" rx="2" />
                    <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8" />
                  </svg>
                </div>
                <p>No exam attempts recorded yet. Start a typing test to track speed and mistakes here.</p>
                <Link href="/typing/exams" className="tpp-btn tpp-btn-outline">
                  Start Practice Test →
                </Link>
              </div>
            ) : (
              <div className="tpp-list">
                {attempts.slice(0, 4).map((a, idx) => (
                  <div key={`${a.at}-${idx}`} className="tpp-log-card">
                    <div className="tpp-log-top">
                      <div style={{ minWidth: 0 }}>
                        <div className="tpp-log-title">
                          {a.examTitle || examMap[a.slug] || a.slug}
                        </div>
                        <div className="tpp-log-date">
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
                      <span className={`tpp-pill ${a.passed ? 'verified' : 'free'}`}>
                        {a.passed ? 'QUALIFIED' : 'PRACTICE'}
                      </span>
                    </div>
                    <div className="tpp-log-stats">
                      <span className="tpp-stat-tag primary">
                        <strong>{a.netWpm} WPM</strong> Net
                      </span>
                      <span className="tpp-stat-tag">{a.grossWpm} Gross</span>
                      <span className="tpp-stat-tag">{a.accuracy}% Acc</span>
                      <span className="tpp-stat-tag">
                        {a.fullMistakes ?? 0}F / {a.halfMistakes ?? 0}H Mistakes
                      </span>
                      <Link href={`/typing/test/${a.slug}`} className="tpp-retake">
                        Retake →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="tpp-panel">
            <div className="tpp-panel-head">
              <div className="tpp-panel-title-wrap">
                <div className="tpp-panel-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
                    <path d="M8 7h8M8 11h8M8 15h5" />
                  </svg>
                </div>
                <div>
                  <h2 className="tpp-panel-title">Purchase Transactions</h2>
                  <p className="tpp-panel-desc">Recent plan activations and receipts</p>
                </div>
              </div>
              <div className="tpp-panel-links">
                <Link href="/typing/purchases" className="tpp-link subtle">
                  View All →
                </Link>
                <Link href="/typing/pricing" className="tpp-link">
                  Manage Plan →
                </Link>
              </div>
            </div>

            {transactions.length === 0 ? (
              <div className="tpp-empty">
                <div className="tpp-empty-icon" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect width="20" height="14" x="2" y="5" rx="2" />
                    <path d="M2 10h20" />
                  </svg>
                </div>
                <p>No plan upgrade transactions yet. You are currently on Free Forever.</p>
                <Link href="/typing/pricing" className="tpp-btn tpp-btn-outline">
                  View Pro Plans →
                </Link>
              </div>
            ) : (
              <div className="tpp-list">
                {transactions.slice(0, 4).map(tx => (
                  <div key={tx.id} className="tpp-tx-row">
                    <div className="tpp-tx-left">
                      <div className="tpp-tx-icon" aria-hidden="true">
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                          <path d="m20 6-11 11-5-5" />
                        </svg>
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div className="tpp-log-title">{tx.planName}</div>
                        <div className="tpp-tx-meta">
                          Ref: <code>{tx.referenceId}</code> •{' '}
                          {new Date(tx.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </div>
                      </div>
                    </div>
                    <div className="tpp-tx-right">
                      <div className="tpp-tx-amount">₹{tx.amountInr}</div>
                      <span className="tpp-pill verified">{tx.status.toUpperCase()}</span>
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
