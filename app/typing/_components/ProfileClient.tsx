'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { TYPING_EXAMS } from '../_data/exams';
import {
  fetchTypingSession,
  getCurrentTypingUser,
  logoutTypingUser,
  resendTypingVerificationEmail,
  TYPING_AUTH_EVENT,
  updateTypingUserProfile,
  type TypingUser,
} from '../_lib/auth';
import './profile-pro.css';

const WPM_PRESETS = [30, 35, 40, 50];

export default function ProfileClient() {
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<TypingUser | null>(null);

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

  const examTitleMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const ex of TYPING_EXAMS) map[ex.slug] = ex.shortTitle;
    return map;
  }, []);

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
        <div className="tpp-grid">
          <div className="tpp-panel" style={{ display: 'grid', gap: '14px' }}>
            <div className="tpp-skel" style={{ height: 22, width: '58%' }} />
            <div className="tpp-skel" style={{ height: 44, width: '100%' }} />
            <div className="tpp-skel" style={{ height: 44, width: '100%' }} />
            <div className="tpp-skel" style={{ height: 44, width: '100%' }} />
          </div>
          <div className="tpp-panel" style={{ display: 'grid', gap: '14px' }}>
            <div className="tpp-skel" style={{ height: 22, width: '46%' }} />
            <div className="tpp-skel" style={{ height: 20, width: '100%' }} />
            <div className="tpp-skel" style={{ height: 20, width: '100%' }} />
            <div className="tpp-skel" style={{ height: 20, width: '100%' }} />
          </div>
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
            Sign in to manage your personal profile, account verification status, daily WPM goal, and exam focus preferences.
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
  const goalWpm = user.dailyGoalWpm || 35;
  const isPro = user.plan === 'pro';
  const joinedLabel = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—';
  const proUntilLabel =
    isPro && user.proUntil
      ? new Date(user.proUntil).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : '';
  const focusExamLabel = user.targetExam
    ? examTitleMap[user.targetExam] || user.targetExam
    : 'Not selected';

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
                    <span>Joined {joinedLabel}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="tpp-hero-actions">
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

      {/* Strictly Profile-Focused 2-Column Workspace */}
      <div className="tpp-grid">
        {/* Left: Edit Personal Profile */}
        <section className="tpp-panel">
          <div className="tpp-panel-head">
            <div className="tpp-panel-title-wrap">
              <div className="tpp-panel-icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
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

        {/* Right: Account Overview + Security (Profile-only) */}
        <div className="tpp-stack">
          <section className="tpp-panel">
            <div className="tpp-panel-head">
              <div className="tpp-panel-title-wrap">
                <div className="tpp-panel-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <rect width="18" height="18" x="3" y="3" rx="3" />
                    <path d="M8 9h8M8 13h5M8 17h6" />
                  </svg>
                </div>
                <div>
                  <h2 className="tpp-panel-title">Account Information</h2>
                  <p className="tpp-panel-desc">Your core student profile &amp; membership details</p>
                </div>
              </div>
            </div>

            <div className="tpp-info-list">
              <div className="tpp-info-row">
                <span className="tpp-info-key">Account ID</span>
                <span className="tpp-info-val">
                  <code>{user.id}</code>
                </span>
              </div>
              <div className="tpp-info-row">
                <span className="tpp-info-key">Email Status</span>
                <span className={`tpp-pill ${user.emailVerified ? 'verified' : 'pending'}`}>
                  {user.emailVerified ? '✓ Verified' : 'Pending'}
                </span>
              </div>
              <div className="tpp-info-row">
                <span className="tpp-info-key">Current Plan</span>
                <span className="tpp-info-val" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  <span className={`tpp-pill ${isPro ? 'pro' : 'free'}`}>
                    {isPro ? '★ Pro Pass Active' : 'Free Forever'}
                  </span>
                </span>
              </div>
              {proUntilLabel && (
                <div className="tpp-info-row">
                  <span className="tpp-info-key">Plan Valid Until</span>
                  <span className="tpp-info-val">{proUntilLabel}</span>
                </div>
              )}
              <div className="tpp-info-row">
                <span className="tpp-info-key">Daily Speed Target</span>
                <span className="tpp-info-val">{goalWpm} WPM</span>
              </div>
              <div className="tpp-info-row">
                <span className="tpp-info-key">Focus Exam</span>
                <span className="tpp-info-val">{focusExamLabel}</span>
              </div>
              <div className="tpp-info-row">
                <span className="tpp-info-key">Member Since</span>
                <span className="tpp-info-val">{joinedLabel}</span>
              </div>
            </div>
          </section>

          <section className="tpp-panel">
            <div className="tpp-panel-head">
              <div className="tpp-panel-title-wrap">
                <div className="tpp-panel-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <rect width="18" height="11" x="3" y="11" rx="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </div>
                <div>
                  <h2 className="tpp-panel-title">Security &amp; Access</h2>
                  <p className="tpp-panel-desc">Manage your password and account recovery</p>
                </div>
              </div>
            </div>

            <div className="tpp-sec-box">
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#0f172a', marginBottom: '2px' }}>
                  Password &amp; Recovery
                </div>
                <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                  Reset your account password securely via email verification link.
                </div>
              </div>
              <Link href="/typing/forgot-password" className="tpp-btn tpp-btn-outline" style={{ whiteSpace: 'nowrap' }}>
                Reset Password →
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
