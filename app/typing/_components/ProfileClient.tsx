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
        <div className="tpp-head">
          <div style={{ display: 'grid', gap: '8px', width: '280px' }}>
            <div className="tpp-skel" style={{ height: 12, width: '38%' }} />
            <div className="tpp-skel" style={{ height: 28, width: '82%' }} />
            <div className="tpp-skel" style={{ height: 14, width: '100%' }} />
          </div>
        </div>
        <div className="tpp-layout">
          <div className="tpp-rail" style={{ display: 'grid', gap: '14px' }}>
            <div className="tpp-skel" style={{ height: 58, width: '100%' }} />
            <div className="tpp-skel" style={{ height: 18, width: '100%' }} />
            <div className="tpp-skel" style={{ height: 18, width: '88%' }} />
            <div className="tpp-skel" style={{ height: 18, width: '76%' }} />
          </div>
          <div className="tpp-card" style={{ padding: '24px', display: 'grid', gap: '16px' }}>
            <div className="tpp-skel" style={{ height: 20, width: '40%' }} />
            <div className="tpp-skel" style={{ height: 42, width: '100%' }} />
            <div className="tpp-skel" style={{ height: 42, width: '100%' }} />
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
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </div>
          <h1 style={{ margin: '0 0 8px', fontSize: '1.45rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
            Login to View Your Profile
          </h1>
          <p style={{ margin: '0 0 22px', color: '#64748b', fontSize: '0.92rem', lineHeight: 1.55 }}>
            Sign in to manage your personal profile, account verification status, daily WPM goal, and exam focus preferences.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'center' }}>
            <Link href="/typing/login?next=/typing/profile" className="tpp-btn tpp-btn-accent">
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
      {/* Clean Daylight Page Header */}
      <header className="tpp-head">
        <div>
          <div className="tpp-eyebrow">Account Settings</div>
          <h1 className="tpp-title">Your Profile</h1>
          <p className="tpp-subtitle">Manage your identity, typing target, and account security.</p>
        </div>

        <button
          type="button"
          className="tpp-btn tpp-btn-ghost-danger"
          onClick={async () => {
            await logoutTypingUser();
            setUser(null);
          }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
          Logout
        </button>
      </header>

      {feedback && (
        <div className="tpp-alert ok" role="status">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" />
          </svg>
          <span>{feedback}</span>
        </div>
      )}
      {errMsg && (
        <div className="tpp-alert err" role="alert">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" /><path d="M12 8v4M12 16h.01" />
          </svg>
          <span>{errMsg}</span>
        </div>
      )}

      {!user.emailVerified && (
        <div className="tpp-verify">
          <div>
            <strong>Email Verification Required:</strong> Verify your email address to keep account recovery active.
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

      {/* Left Identity Rail + Right Settings Canvas */}
      <div className="tpp-layout">
        <aside className="tpp-rail" aria-label="Account summary">
          <div className="tpp-rail-top">
            <div className={`tpp-avatar${isPro ? ' pro' : ''}`} aria-hidden="true">
              {initialLetter}
              <span className={`tpp-avatar-dot${user.emailVerified ? '' : ' pending'}`} />
            </div>
            <div style={{ minWidth: 0 }}>
              <h2 className="tpp-rail-name">{user.name}</h2>
              <div className="tpp-rail-email">{user.email}</div>
            </div>
          </div>

          <div className="tpp-rail-badges">
            <span className={`tpp-badge ${isPro ? 'pro' : ''}`}>
              {isPro ? 'Pro Pass' : 'Free Plan'}
            </span>
            <span className={`tpp-badge ${user.emailVerified ? 'verified' : 'pending'}`}>
              {user.emailVerified ? 'Email Verified' : 'Pending'}
            </span>
          </div>

          <div className="tpp-kv-list">
            <div className="tpp-kv">
              <span className="tpp-kv-k">Account ID</span>
              <button
                type="button"
                className={`tpp-copy-btn${copiedId ? ' copied' : ''}`}
                title="Copy account ID"
                onClick={() => void handleCopyId(user.id)}
              >
                {copiedId ? 'Copied!' : user.id}
              </button>
            </div>
            <div className="tpp-kv">
              <span className="tpp-kv-k">Membership</span>
              <span className="tpp-kv-v">{isPro ? 'Pro Pass Active' : 'Free Forever'}</span>
            </div>
            {proUntilLabel && (
              <div className="tpp-kv">
                <span className="tpp-kv-k">Valid Until</span>
                <span className="tpp-kv-v">{proUntilLabel}</span>
              </div>
            )}
            <div className="tpp-kv">
              <span className="tpp-kv-k">Daily Target</span>
              <span className="tpp-kv-v">{goalWpm} WPM</span>
            </div>
            <div className="tpp-kv">
              <span className="tpp-kv-k">Focus Exam</span>
              <span className="tpp-kv-v">{focusExamLabel}</span>
            </div>
            <div className="tpp-kv">
              <span className="tpp-kv-k">Member Since</span>
              <span className="tpp-kv-v">{joinedLabel}</span>
            </div>
          </div>
        </aside>

        <div className="tpp-main">
          <section className="tpp-card">
            <div className="tpp-card-head">
              <div>
                <h2 className="tpp-card-title">Personal Information &amp; Preferences</h2>
                <p className="tpp-card-desc">Update your display name, daily speed target, and focus exam.</p>
              </div>
            </div>

            <form onSubmit={handleSaveProfile}>
              <div className="tpp-card-body">
                <div className="tpp-form-grid">
                  <div>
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

                  <div>
                    <div className="tpp-label-row">
                      <label htmlFor="prof-email" className="tpp-label">Registered Email ID</label>
                      <span className="tpp-hint">Read-only</span>
                    </div>
                    <input
                      id="prof-email"
                      type="email"
                      className="tpp-input"
                      value={user.email}
                      readOnly
                    />
                  </div>

                  <div>
                    <div className="tpp-label-row">
                      <label htmlFor="prof-goal" className="tpp-label">Daily Target Net Speed (WPM)</label>
                      <span className="tpp-hint">15–100</span>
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
                    <div className="tpp-seg" role="group" aria-label="Quick WPM target presets">
                      {WPM_PRESETS.map(v => (
                        <button
                          key={v}
                          type="button"
                          className={`tpp-seg-btn${editGoalWpm === v ? ' active' : ''}`}
                          onClick={() => setEditGoalWpm(v)}
                        >
                          {v} WPM
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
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
                </div>
              </div>

              <div className="tpp-card-foot">
                <span style={{ fontSize: '0.79rem', color: '#64748b' }}>
                  Changes sync across all your devices.
                </span>
                <button type="submit" className="tpp-btn tpp-btn-dark" disabled={busy}>
                  {busy ? 'Saving...' : 'Save Profile Changes'}
                </button>
              </div>
            </form>
          </section>

          <section className="tpp-card">
            <div className="tpp-card-head">
              <div>
                <h2 className="tpp-card-title">Security &amp; Password</h2>
                <p className="tpp-card-desc">Protect your account with verified email password recovery.</p>
              </div>
            </div>
            <div className="tpp-card-body">
              <div className="tpp-sec-row">
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0f172a', marginBottom: '2px' }}>
                    Reset Account Password
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                    We will send a secure verification link to <strong>{user.email}</strong>.
                  </div>
                </div>
                <Link href="/typing/forgot-password" className="tpp-btn tpp-btn-outline" style={{ whiteSpace: 'nowrap' }}>
                  Reset Password →
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
