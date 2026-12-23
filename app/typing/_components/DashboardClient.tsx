'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import './typing-extra.css';
import './dashboard-pro.css';
import { TYPING_EXAMS } from '../_data/exams';
import {
  clearTypingAttemptsInDb,
  fetchTypingAttempts,
  fetchTypingSession,
  fetchTypingPurchases,
  getCurrentTypingUser,
  logoutTypingUser,
  purchaseTypingPlan,
  resendTypingVerificationEmail,
  TYPING_AUTH_EVENT,
  type TypingAttemptRecord,
  type TypingTransactionRecord,
  type TypingUser,
} from '../_lib/auth';
import PracticeByExam from './PracticeByExam';

type DashboardTab = 'overview' | 'history';

function computeStreakDays(attempts: TypingAttemptRecord[]): { streak: number; activeDays: number } {
  const days = new Set<string>();
  for (const a of attempts) {
    if (a.at) days.add(a.at.slice(0, 10));
  }
  if (days.size === 0) return { streak: 0, activeDays: 0 };

  const today = new Date();
  let streak = 0;
  for (let i = 0; i < 60; i++) {
    const d = new Date(today.getTime() - i * 86400000).toISOString().slice(0, 10);
    if (days.has(d)) {
      streak += 1;
    } else if (i === 0) {
      continue; // allow today not practiced yet if yesterday was active
    } else {
      break;
    }
  }
  return { streak, activeDays: days.size };
}

export default function DashboardClient() {
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<TypingUser | null>(null);
  const [attempts, setAttempts] = useState<TypingAttemptRecord[]>([]);
  const [transactions, setTransactions] = useState<TypingTransactionRecord[]>([]);
  const [visibleAttempts, setVisibleAttempts] = useState(50);
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [langFilter, setLangFilter] = useState<'All' | 'English' | 'Hindi'>('All');
  const [examFilter, setExamFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'passed' | 'practice'>('All');
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errMsg, setErrMsg] = useState('');
  const [copiedId, setCopiedId] = useState(false);

  const handleCopyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  };

  useEffect(() => {
    let active = true;

    const loadAll = async () => {
      const localUser = getCurrentTypingUser();
      if (localUser && active) {
        setUser(localUser);
      }

      const freshUser = await fetchTypingSession();
      if (!active) return;
      setUser(freshUser);
      if (freshUser) {
        const [attemptList, purchases] = await Promise.all([
          fetchTypingAttempts(),
          fetchTypingPurchases(),
        ]);
        if (active) {
          setAttempts(attemptList);
          setTransactions(purchases.transactions);
        }
      } else {
        setAttempts([]);
        setTransactions([]);
      }
      setMounted(true);
    };

    void loadAll();

    const onSync = () => {
      const u = getCurrentTypingUser();
      setUser(u);
      if (!u) {
        setAttempts([]);
        setTransactions([]);
      }
    };

    window.addEventListener(TYPING_AUTH_EVENT, onSync);
    window.addEventListener('storage', onSync);
    return () => {
      active = false;
      window.removeEventListener(TYPING_AUTH_EVENT, onSync);
      window.removeEventListener('storage', onSync);
    };
  }, []);

  const examMap = useMemo(() => {
    const map: Record<string, { shortTitle: string; language: string; targetWpm: number }> = {};
    for (const ex of TYPING_EXAMS) {
      map[ex.slug] = { shortTitle: ex.shortTitle, language: ex.language, targetWpm: ex.targetWpm };
    }
    return map;
  }, []);

  const stats = useMemo(() => {
    if (attempts.length === 0) {
      return {
        total: 0,
        passed: 0,
        passRate: 0,
        bestWpm: 0,
        avgWpm: 0,
        avgAccuracy: 0,
        totalMinutes: 0,
        totalFullMistakes: 0,
        totalHalfMistakes: 0,
        avgBackspaces: 0,
        speedDelta: 0,
        streak: 0,
        activeDays: 0,
        enCount: 0,
        enAvgWpm: 0,
        hiCount: 0,
        hiAvgWpm: 0,
      };
    }

    let passed = 0;
    let bestWpm = 0;
    let wpmSum = 0;
    let accSum = 0;
    let secSum = 0;
    let fullSum = 0;
    let halfSum = 0;
    let bsSum = 0;
    let enCount = 0;
    let enWpmSum = 0;
    let hiCount = 0;
    let hiWpmSum = 0;

    for (const a of attempts) {
      if (a.passed) passed += 1;
      if (a.netWpm > bestWpm) bestWpm = a.netWpm;
      wpmSum += a.netWpm;
      accSum += a.accuracy;
      secSum += a.durationSec || 0;
      fullSum += a.fullMistakes || 0;
      halfSum += a.halfMistakes || 0;
      bsSum += a.backspaces || 0;

      const lang = a.language || examMap[a.slug]?.language || 'English';
      if (lang === 'Hindi') {
        hiCount += 1;
        hiWpmSum += a.netWpm;
      } else {
        enCount += 1;
        enWpmSum += a.netWpm;
      }
    }

    let speedDelta = 0;
    if (attempts.length >= 4) {
      const recent = attempts.slice(0, 5);
      const previous = attempts.slice(5, 10);
      if (previous.length > 0) {
        const recAvg = recent.reduce((s, r) => s + r.netWpm, 0) / recent.length;
        const prevAvg = previous.reduce((s, r) => s + r.netWpm, 0) / previous.length;
        speedDelta = Math.round((recAvg - prevAvg) * 10) / 10;
      }
    }

    const { streak, activeDays } = computeStreakDays(attempts);

    return {
      total: attempts.length,
      passed,
      passRate: Math.round((passed / attempts.length) * 100),
      bestWpm,
      avgWpm: Math.round((wpmSum / attempts.length) * 10) / 10,
      avgAccuracy: Math.round((accSum / attempts.length) * 10) / 10,
      totalMinutes: Math.max(1, Math.round(secSum / 60)),
      totalFullMistakes: fullSum,
      totalHalfMistakes: halfSum,
      avgBackspaces: Math.round((bsSum / attempts.length) * 10) / 10,
      speedDelta,
      streak,
      activeDays,
      enCount,
      enAvgWpm: enCount > 0 ? Math.round((enWpmSum / enCount) * 10) / 10 : 0,
      hiCount,
      hiAvgWpm: hiCount > 0 ? Math.round((hiWpmSum / hiCount) * 10) / 10 : 0,
    };
  }, [attempts, examMap]);

  const examBreakdown = useMemo(() => {
    const groups: Record<string, { slug: string; title: string; count: number; bestWpm: number; accSum: number }> = {};
    for (const a of attempts) {
      const title = a.examTitle || examMap[a.slug]?.shortTitle || a.slug;
      if (!groups[a.slug]) {
        groups[a.slug] = { slug: a.slug, title, count: 0, bestWpm: 0, accSum: 0 };
      }
      groups[a.slug].count += 1;
      if (a.netWpm > groups[a.slug].bestWpm) groups[a.slug].bestWpm = a.netWpm;
      groups[a.slug].accSum += a.accuracy;
    }
    return Object.values(groups).sort((a, b) => b.count - a.count).slice(0, 8);
  }, [attempts, examMap]);

  const practicedExams = useMemo(() => {
    const map = new Map<string, string>();
    for (const a of attempts) {
      if (!map.has(a.slug)) {
        map.set(a.slug, a.examTitle || examMap[a.slug]?.shortTitle || a.slug);
      }
    }
    return Array.from(map.entries());
  }, [attempts, examMap]);

  const filteredAttempts = useMemo(() => {
    return attempts.filter(a => {
      if (langFilter !== 'All') {
        const lang = a.language || examMap[a.slug]?.language || 'English';
        if (lang !== langFilter) return false;
      }
      if (examFilter !== 'All' && a.slug !== examFilter) return false;
      if (statusFilter === 'passed' && !a.passed) return false;
      if (statusFilter === 'practice' && a.passed) return false;
      return true;
    });
  }, [attempts, langFilter, examFilter, statusFilter, examMap]);

  const chartAttempts = useMemo(() => {
    return attempts.slice(0, 10).reverse();
  }, [attempts]);

  const handlePlanSwitch = async (nextPlan: 'free' | 'pro') => {
    if (busy) return;
    setBusy(true);
    setFeedback('');
    setErrMsg('');
    const res = await purchaseTypingPlan(nextPlan === 'pro' ? 'pro_quarterly' : 'free');
    setBusy(false);
    if (res.ok) {
      setUser(res.user);
      setTransactions(prev => [res.transaction, ...prev]);
      setFeedback(
        nextPlan === 'pro'
          ? `Pro Pass activated (Ref: ${res.transaction.referenceId}) and recorded in Transactions.`
          : `Switched to Free Plan (Ref: ${res.transaction.referenceId}).`
      );
    } else {
      setErrMsg(res.error || 'Unable to update plan right now.');
    }
  };

  const handleClearHistory = async () => {
    if (busy) return;
    if (!window.confirm('Delete your full practice history? This cannot be undone.')) return;
    setBusy(true);
    await clearTypingAttemptsInDb();
    try {
      localStorage.removeItem('cbt_typing_history_v1');
    } catch { /* ignore */ }
    setAttempts([]);
    setBusy(false);
    setFeedback('Saved typing history cleared.');
  };

  if (!mounted) {
    return (
      <div className="tp-container tpd-wrap" aria-busy="true" aria-label="Loading dashboard">
        <div className="tpd-hero">
          <div className="tpd-cover" />
          <div className="tpd-hero-body" style={{ paddingTop: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', width: '100%' }}>
              <div className="tpd-skel" style={{ width: 80, height: 80, borderRadius: 22, flexShrink: 0 }} />
              <div style={{ display: 'grid', gap: '10px', flex: 1, maxWidth: '340px' }}>
                <div className="tpd-skel" style={{ height: 24, width: '68%' }} />
                <div className="tpd-skel" style={{ height: 15, width: '88%' }} />
                <div className="tpd-skel" style={{ height: 14, width: '48%' }} />
              </div>
            </div>
          </div>
        </div>
        <div className="tpd-kpis">
          {[0, 1, 2, 3].map(i => (
            <div key={i} className="tpd-kpi">
              <div className="tpd-skel" style={{ height: 14, width: '55%' }} />
              <div className="tpd-skel" style={{ height: 30, width: '46%' }} />
              <div className="tpd-skel" style={{ height: 12, width: '72%' }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="tp-container tpd-wrap">
        <div className="tpd-gate">
          <div className="tpd-gate-icon" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="7" height="9" x="3" y="3" rx="1" />
              <rect width="7" height="5" x="14" y="3" rx="1" />
              <rect width="7" height="9" x="14" y="12" rx="1" />
              <rect width="7" height="5" x="3" y="16" rx="1" />
            </svg>
          </div>
          <h1 style={{ margin: '0 0 10px', fontSize: '1.65rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
            Sign In to Access Your Dashboard
          </h1>
          <p style={{ margin: '0 0 24px', color: 'var(--tp-muted)', fontSize: '0.95rem', lineHeight: 1.6 }}>
            Track every SSC, RRB, Court &amp; State typing attempt, view progress analytics charts, and check your transaction history.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'center' }}>
            <Link href="/typing/login" className="tpd-btn tpd-btn-primary">
              Login
            </Link>
            <Link href="/typing/signup" className="tpd-btn tpd-btn-outline">
              Create Free Account
            </Link>
            <Link href="/typing/exams" className="tpd-btn tpd-btn-soft">
              Browse Exams
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const goalWpm = user.dailyGoalWpm || 35;
  const goalProgress = Math.min(100, Math.round((stats.bestWpm / Math.max(15, goalWpm)) * 100));
  const accProgress = Math.max(0, Math.min(100, stats.avgAccuracy));
  const isPro = user.plan === 'pro';
  const initialLetter = (user.name || user.email || 'U').trim().charAt(0).toUpperCase();
  const lastTx = transactions[0];
  const expiredTx = user.plan !== 'pro' && lastTx && lastTx.planCode !== 'free' && lastTx.validUntil && Date.parse(lastTx.validUntil) <= Date.now() ? lastTx : null;

  return (
    <div className="tp-container tpd-wrap">
      {expiredTx && (
        <div className="tpd-expired" role="status">
          <span>
            Your Pro Pass expired on{' '}
            <strong>{new Date(expiredTx.validUntil).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</strong>.
            Your account and test history are safe.
          </span>
          <Link href={`/typing/checkout?plan=${expiredTx.planCode}`} className="tpd-btn tpd-btn-primary">Renew Pro Pass</Link>
        </div>
      )}
      {/* Executive Profile & Plan Hero */}
      <section className="tpd-hero">
        <div className="tpd-cover" aria-hidden="true" />
        <div className="tpd-hero-body">
          <div className="tpd-user">
            <div className={`tpd-avatar${isPro ? ' pro' : ''}`} aria-hidden="true">
              {initialLetter}
              {isPro && (
                <span className="tpd-avatar-badge" title="Pro Pass Member">★</span>
              )}
            </div>
            <div className="tpd-user-meta">
              <div className="tpd-name-row">
                <h1 className="tpd-name">{user.name}</h1>
                <span className={`tpd-pill ${isPro ? 'pro' : 'muted'}`}>
                  {isPro ? '★ Premium' : 'Free'}
                </span>
                <span className="tpd-pill blue">Goal: {goalWpm} WPM</span>
                {user.emailVerified ? (
                  <span className="tpd-pill ok">✓ Email Verified</span>
                ) : (
                  <span className="tpd-pill warn">Email Pending</span>
                )}
              </div>
              <div className="tpd-sub">
                {user.email}
                {user.targetExam ? ` • Focus: ${examMap[user.targetExam]?.shortTitle || user.targetExam}` : ''}
                {stats.streak > 0 ? ` • 🔥 ${stats.streak}-day streak` : ''}
              </div>
              <div className="tpd-meta-chips">
                <button
                  type="button"
                  className={`tpd-chip tpd-chip-btn${copiedId ? ' copied' : ''}`}
                  title="Copy User ID"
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
                  <span>{copiedId ? 'Copied!' : <>User ID: <code>{user.id}</code></>}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="tpd-actions">
            {isPro ? (
              <button type="button" className="tpd-btn tpd-btn-outline" disabled={busy} onClick={() => handlePlanSwitch('free')}>
                Switch to Free
              </button>
            ) : (
              <button type="button" className="tpd-btn tpd-btn-primary" disabled={busy} onClick={() => window.location.assign('/typing/checkout?plan=pro_quarterly')}>
                Activate Pro Pass
              </button>
            )}
            <Link href="/typing/profile" className="tpd-btn tpd-btn-outline">
              Profile
            </Link>
            <Link href="/typing/exams" className="tpd-btn tpd-btn-soft">
              Start New Test →
            </Link>
            <button
              type="button"
              className="tpd-btn tpd-btn-logout"
              onClick={async () => {
                await logoutTypingUser();
                setUser(null);
                setAttempts([]);
                setTransactions([]);
              }}
            >
              Logout
            </button>
          </div>
        </div>
      </section>

      {feedback && (
        <div className="tpd-alert ok" role="status">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <path d="m9 12 2 2 4-4" />
          </svg>
          <span>{feedback}</span>
        </div>
      )}
      {errMsg && (
        <div className="tpd-alert err" role="alert">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 8v4M12 16h.01" />
          </svg>
          <span>{errMsg}</span>
        </div>
      )}

      {!user.emailVerified && (
        <div className="tpd-verify">
          <div style={{ fontSize: '0.89rem', lineHeight: 1.45 }}>
            <strong>Confirm your email address:</strong> Verification helps secure your account recovery &amp; dashboard.
          </div>
          <button
            type="button"
            className="tpd-btn tpd-btn-outline"
            disabled={busy}
            onClick={async () => {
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
                setErrMsg(res.error || 'Could not start verification right now.');
              }
            }}
          >
            Verify Email Address
          </button>
        </div>
      )}

      {/* Executive KPI Metrics Row */}
      <section className="tpd-kpis" aria-label="Dashboard performance metrics">
        <div className="tpd-kpi">
          <div className="tpd-kpi-top">
            <span className="tpd-kpi-label">Tests Completed</span>
            <span className="tpd-kpi-icon slate" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect width="20" height="14" x="2" y="5" rx="2" />
                <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8" />
              </svg>
            </span>
          </div>
          <div className="tpd-kpi-val">{stats.total}</div>
          <div className="tpd-kpi-sub">
            {stats.total > 0 ? `${stats.totalMinutes} min • ${stats.activeDays} active days` : 'Submit a test to record'}
          </div>
        </div>

        <div className="tpd-kpi">
          <div className="tpd-kpi-top">
            <span className="tpd-kpi-label">Pass Rate</span>
            <span className="tpd-kpi-icon green" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </span>
          </div>
          <div className="tpd-kpi-val" style={{ color: '#059669' }}>
            {stats.total > 0 ? `${stats.passRate}%` : '—'}
          </div>
          {stats.total > 0 && (
            <div className="tpd-bar" aria-hidden="true">
              <div className="tpd-bar-fill green" style={{ width: `${stats.passRate}%` }} />
            </div>
          )}
          <div className="tpd-kpi-sub">
            {stats.passed} qualified of {stats.total}
          </div>
        </div>

        <div className="tpd-kpi">
          <div className="tpd-kpi-top">
            <span className="tpd-kpi-label">Best Net Speed</span>
            <span className="tpd-kpi-icon blue" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m12 14 4-4" />
                <path d="M3.34 19a10 10 0 1 1 17.32 0" />
              </svg>
            </span>
          </div>
          <div className="tpd-kpi-val" style={{ color: '#1d4ed8' }}>{stats.bestWpm} WPM</div>
          <div className="tpd-bar" aria-hidden="true">
            <div className="tpd-bar-fill blue" style={{ width: `${goalProgress}%` }} />
          </div>
          <div className="tpd-kpi-sub">
            {goalProgress}% of {goalWpm} WPM goal
          </div>
        </div>

        <div className="tpd-kpi">
          <div className="tpd-kpi-top">
            <span className="tpd-kpi-label">Avg Speed &amp; Accuracy</span>
            <span className="tpd-kpi-icon indigo" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 3v18h18" />
                <path d="m19 9-5 5-4-4-3 3" />
              </svg>
            </span>
          </div>
          <div className="tpd-kpi-val">{stats.total > 0 ? `${stats.avgWpm} WPM` : '—'}</div>
          {stats.total > 0 && (
            <div className="tpd-bar" aria-hidden="true">
              <div className="tpd-bar-fill green" style={{ width: `${accProgress}%` }} />
            </div>
          )}
          <div className="tpd-kpi-sub">
            {stats.total > 0 ? `${stats.avgAccuracy}% avg accuracy` : 'No attempts recorded'}
          </div>
        </div>
      </section>

      {/* Modern Segmented Dashboard Tabs */}
      <div className="tpd-tabs" role="tablist" aria-label="Dashboard sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'overview'}
          className={`tpd-tab${activeTab === 'overview' ? ' active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 3v18h18" /><path d="m19 9-5 5-4-4-3 3" />
          </svg>
          <span>Progress Analytics</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'history'}
          className={`tpd-tab${activeTab === 'history' ? ' active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l4 2" />
          </svg>
          <span>Attempt History</span>
          <span className="tpd-tab-count">{attempts.length}</span>
        </button>
      </div>

      {/* TAB 1: Progress Analytics */}
      {activeTab === 'overview' && (
        <div className="tpd-split">
          <section className="tpd-panel">
            <div className="tpd-panel-head">
              <div className="tpd-panel-title-wrap">
                <div className="tpd-panel-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 3v18h18" /><path d="m19 9-5 5-4-4-3 3" />
                  </svg>
                </div>
                <div>
                  <h2 className="tpd-panel-title">Speed &amp; Accuracy Progress Trend</h2>
                  <p className="tpd-panel-desc">
                    Last {chartAttempts.length || 0} tests saved to your account
                  </p>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {stats.speedDelta !== 0 && (
                  <span className={`tpd-pill ${stats.speedDelta > 0 ? 'ok' : 'muted'}`}>
                    {stats.speedDelta > 0 ? `+${stats.speedDelta} WPM ↑` : `${stats.speedDelta} WPM`}
                  </span>
                )}
                <span className="tpd-pill pro">Goal: {goalWpm} WPM</span>
              </div>
            </div>

            {chartAttempts.length === 0 ? (
              <div className="tpd-empty">
                <p style={{ margin: '0 0 14px', color: 'var(--tp-muted)', fontSize: '0.92rem' }}>
                  No saved test scores yet. Complete any typing test to unlock real-time progress analytics here.
                </p>
                <Link href="/typing/exams" className="tpd-btn tpd-btn-primary">
                  Start Practice Test →
                </Link>
              </div>
            ) : (
              <>
                <div className="tp-chart-bars" role="img" aria-label="Recent Net WPM progress chart">
                  {chartAttempts.map((item, idx) => {
                    const maxScale = Math.max(goalWpm + 10, ...chartAttempts.map(c => c.netWpm), 40);
                    const heightPct = Math.max(10, Math.min(100, Math.round((item.netWpm / maxScale) * 100)));
                    return (
                      <div key={`${item.at}-${idx}`} className="tp-chart-col" title={`${examMap[item.slug]?.shortTitle || item.slug}: ${item.netWpm} WPM (${item.accuracy}%)`}>
                        <span className="tp-chart-val tp-mono">{Math.round(item.netWpm)}</span>
                        <div
                          className={`tp-chart-bar${item.passed ? ' pass' : ''}`}
                          style={{ height: `${heightPct}%` }}
                        />
                        <span className="tp-chart-lbl">#{idx + 1}</span>
                      </div>
                    );
                  })}
                </div>

                <div style={{ marginTop: '16px', fontSize: '0.8rem', fontWeight: 700, color: '#64748b', letterSpacing: '0.02em', textTransform: 'uppercase' }}>
                  Accuracy % Trend (Recent {chartAttempts.length} Tests)
                </div>
                <div className="tp-chart-bars" style={{ height: '130px', marginTop: '8px' }} role="img" aria-label="Recent accuracy chart">
                  {chartAttempts.map((item, idx) => {
                    const accPct = Math.max(10, Math.min(100, Math.round(item.accuracy)));
                    return (
                      <div key={`acc-${item.at}-${idx}`} className="tp-chart-col" title={`Accuracy: ${item.accuracy}%`}>
                        <span className="tp-chart-val tp-mono">{Math.round(item.accuracy)}%</span>
                        <div
                          className="tp-chart-bar"
                          style={{
                            height: `${accPct}%`,
                            background: item.accuracy >= 95 ? 'linear-gradient(180deg, #10b981, #059669)' : 'linear-gradient(180deg, #f59e0b, #d97706)',
                          }}
                        />
                        <span className="tp-chart-lbl">#{idx + 1}</span>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            <div className="tpd-mini-grid">
              <div className="tpd-mini-tile">
                <strong>English Avg</strong>
                <span>{stats.enCount > 0 ? `${stats.enAvgWpm} WPM (${stats.enCount})` : '0 tests'}</span>
              </div>
              <div className="tpd-mini-tile">
                <strong>Hindi Avg</strong>
                <span>{stats.hiCount > 0 ? `${stats.hiAvgWpm} WPM (${stats.hiCount})` : '0 tests'}</span>
              </div>
              <div className="tpd-mini-tile">
                <strong>Full Mistakes</strong>
                <span>{stats.totalFullMistakes} logged</span>
              </div>
              <div className="tpd-mini-tile">
                <strong>Backspaces / Test</strong>
                <span>{stats.avgBackspaces} avg</span>
              </div>
            </div>
          </section>

          <section className="tpd-panel">
            <div className="tpd-panel-head">
              <div className="tpd-panel-title-wrap">
                <div className="tpd-panel-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" /><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" /><path d="M4 22h16" /><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" /><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" /><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
                  </svg>
                </div>
                <div>
                  <h2 className="tpd-panel-title">Best Speed by Exam</h2>
                  <p className="tpd-panel-desc">Personal records across exam presets</p>
                </div>
              </div>
            </div>

            {examBreakdown.length === 0 ? (
              <div className="tpd-empty">
                <p style={{ margin: 0, color: 'var(--tp-muted)', fontSize: '0.9rem' }}>
                  Your top speed per exam preset (SSC, RRB, UPSSSC, Courts) will appear here once you complete tests.
                </p>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '10px' }}>
                {examBreakdown.map(ex => (
                  <div key={ex.slug} className="tpd-exam-row">
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#0f172a' }}>{ex.title}</div>
                      <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                        {ex.count} attempts • Avg Acc {Math.round((ex.accSum / ex.count) * 10) / 10}%
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ fontWeight: 800, color: '#1d4ed8', fontSize: '0.98rem', fontVariantNumeric: 'tabular-nums' }}>
                        {ex.bestWpm} WPM
                      </div>
                      <Link href={`/typing/test/${ex.slug}`} style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0d9488', textDecoration: 'none' }}>
                        Practice →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: Attempt History (Full Date/Time, Passage, Speed, Errors & Expandable Report) */}
      {activeTab === 'history' && (
        <PracticeByExam
          attempts={attempts}
          onSelect={slug => {
            setExamFilter(slug);
            setLangFilter('All');
            setStatusFilter('All');
            document.getElementById('tp-attempts')?.scrollIntoView({ behavior: 'smooth' });
          }}
        />
      )}
      {activeTab === 'history' && (
        <section className="tpd-panel" id="tp-attempts" style={{ scrollMarginTop: '80px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <div className="tp-filter-chips">
                {(['All', 'English', 'Hindi'] as const).map(lang => (
                  <button
                    key={lang}
                    type="button"
                    className={`tp-chip${langFilter === lang ? ' active' : ''}`}
                    onClick={() => setLangFilter(lang)}
                  >
                    {lang === 'All' ? 'All Languages' : lang}
                  </button>
                ))}
              </div>

              <select
                className="tp-select"
                aria-label="Filter by exam"
                value={examFilter}
                onChange={e => setExamFilter(e.target.value)}
              >
                <option value="All">All Exams ({attempts.length})</option>
                {practicedExams.map(([slug, title]) => (
                  <option key={slug} value={slug}>{title}</option>
                ))}
              </select>

              <select
                className="tp-select"
                aria-label="Filter by result"
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value as 'All' | 'passed' | 'practice')}
              >
                <option value="All">All Results</option>
                <option value="passed">Qualified Only</option>
                <option value="practice">Needs Practice</option>
              </select>
            </div>

            {attempts.length > 0 && (
              <button type="button" className="tp-btn tp-btn-outline" style={{ padding: '7px 12px', fontSize: '0.82rem' }} onClick={handleClearHistory} disabled={busy}>
                Clear History
              </button>
            )}
          </div>

          {filteredAttempts.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--tp-muted)', fontSize: '0.92rem' }}>
              No attempts found for this filter. Start any test from{' '}
              <Link href="/typing/exams" style={{ color: 'var(--tp-primary)', fontWeight: 700 }}>
                All Exams
              </Link>.
            </p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="tp-table">
                <thead>
                  <tr>
                    <th>Exam &amp; Date / Time</th>
                    <th>Net / Gross WPM</th>
                    <th>KDPH</th>
                    <th>Accuracy / Err%</th>
                    <th>Mistakes (F / H / BS)</th>
                    <th>Duration</th>
                    <th>Result</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAttempts.slice(0, visibleAttempts).map((item, idx) => {
                    const rowKey = `${item.at}-${idx}`;
                    const isOpen = expandedKey === rowKey;
                    const durMins = Math.floor((item.durationSec || 60) / 60);
                    const durSecs = (item.durationSec || 60) % 60;
                    const dateLabel = item.at
                      ? new Date(item.at).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : '—';
                    return (
                      <tr key={rowKey}>
                        <td>
                          <div style={{ fontWeight: 700 }}>
                            {item.examTitle || examMap[item.slug]?.shortTitle || item.slug}
                          </div>
                          {item.passageTitle ? (
                            <div style={{ fontSize: '0.75rem', color: 'var(--tp-muted)' }}>
                              {item.passageTitle}
                            </div>
                          ) : null}
                          <div style={{ fontSize: '0.74rem', color: 'var(--tp-subtle)' }}>
                            {dateLabel} • {item.language || examMap[item.slug]?.language || 'English'}
                          </div>
                          {isOpen && (
                            <div style={{ marginTop: '8px', padding: '10px 12px', borderRadius: '10px', background: '#f8fafc', border: '1px solid var(--tp-border)', fontSize: '0.8rem', color: 'var(--tp-text)' }}>
                              <div><strong>Net Speed:</strong> {item.netWpm} WPM &nbsp;|&nbsp; <strong>Gross:</strong> {item.grossWpm} WPM &nbsp;|&nbsp; <strong>KDPH:</strong> {item.kdph ?? Math.round(item.grossWpm * 300)}</div>
                              <div><strong>Accuracy:</strong> {item.accuracy}% &nbsp;|&nbsp; <strong>Error %:</strong> {item.errorPercent ?? Math.round((100 - item.accuracy) * 10) / 10}%</div>
                              <div><strong>Full Mistakes:</strong> {item.fullMistakes ?? 0} &nbsp;|&nbsp; <strong>Half Mistakes:</strong> {item.halfMistakes ?? 0} &nbsp;|&nbsp; <strong>Backspaces:</strong> {item.backspaces ?? 0}</div>
                            </div>
                          )}
                        </td>
                        <td>
                          <strong>{item.netWpm} WPM</strong>
                          <div style={{ fontSize: '0.74rem', color: 'var(--tp-subtle)' }}>{item.grossWpm} Gross</div>
                        </td>
                        <td>{item.kdph ?? Math.round(item.grossWpm * 300)}</td>
                        <td>
                          <strong>{item.accuracy}%</strong>
                          <div style={{ fontSize: '0.74rem', color: 'var(--tp-subtle)' }}>
                            Err {item.errorPercent ?? Math.round((100 - item.accuracy) * 10) / 10}%
                          </div>
                        </td>
                        <td>
                          {item.fullMistakes ?? 0}F / {item.halfMistakes ?? 0}H
                          <div style={{ fontSize: '0.74rem', color: 'var(--tp-subtle)' }}>
                            {item.backspaces ?? 0} Backspaces
                          </div>
                        </td>
                        <td>{durMins}m {String(durSecs).padStart(2, '0')}s</td>
                        <td>
                          <span className={`tp-status-pill ${item.passed ? 'ok' : 'muted'}`}>
                            {item.passed ? 'QUALIFIED' : 'PRACTICE'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            <button
                              type="button"
                              className="tp-link-btn"
                              onClick={() => setExpandedKey(isOpen ? null : rowKey)}
                            >
                              {isOpen ? 'Hide Report' : 'Full Report'}
                            </button>
                            <Link href={`/typing/test/${item.slug}`} style={{ color: 'var(--tp-primary)', fontWeight: 700, textDecoration: 'none', fontSize: '0.82rem' }}>
                              Retake →
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {filteredAttempts.length > visibleAttempts && (
            <div style={{ marginTop: '14px', textAlign: 'center' }}>
              <button type="button" className="tp-btn tp-btn-outline" onClick={() => setVisibleAttempts(n => n + 50)}>
                Show more ({filteredAttempts.length - visibleAttempts} left)
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
