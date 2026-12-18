'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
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
  type TypingTransactionRecord,
  type TypingUser,
} from '../_lib/auth';

export default function ProfileClient() {
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<TypingUser | null>(null);
  const [attemptsCount, setAttemptsCount] = useState(0);
  const [bestWpm, setBestWpm] = useState(0);
  const [transactions, setTransactions] = useState<TypingTransactionRecord[]>([]);

  const [editName, setEditName] = useState('');
  const [editGoalWpm, setEditGoalWpm] = useState(35);
  const [editTargetExam, setEditTargetExam] = useState('');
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
          setAttemptsCount(att.length);
          setBestWpm(att.reduce((m, a) => (a.netWpm > m ? a.netWpm : m), 0));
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
            Sign in to view your student profile, account verification status, daily WPM goal, and billing history.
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
    setFeedback('Profile updated cleanly.');
  };

  return (
    <div className="tp-container" style={{ paddingTop: '30px', paddingBottom: '52px' }}>
      {/* Top Profile Overview Card */}
      <section className="tp-dash-hero">
        <div className="tp-dash-user">
          <div className="tp-dash-avatar" style={{ width: '64px', height: '64px', fontSize: '1.55rem' }} aria-hidden="true">
            {initialLetter}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <h1 style={{ margin: 0, fontSize: 'clamp(1.3rem, 2.5vw, 1.75rem)', fontWeight: 800 }}>
                {user.name}
              </h1>
              <span className={`tp-status-pill ${user.plan === 'pro' ? 'pro' : 'muted'}`}>
                {user.plan === 'pro' ? '★ PRO PASS' : 'FREE PLAN'}
              </span>
              <span className={`tp-status-pill ${user.emailVerified ? 'ok' : 'muted'}`}>
                {user.emailVerified ? '✓ Email Verified' : 'Email Pending'}
              </span>
            </div>
            <div style={{ fontSize: '0.9rem', color: 'var(--tp-muted)', overflowWrap: 'anywhere' }}>
              {user.email}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--tp-subtle)', marginTop: '4px' }}>
              Account ID: <code>{user.id}</code>
              {user.createdAt ? ` • Member since ${new Date(user.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}` : ''}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <Link href="/typing/dashboard" className="tp-btn tp-btn-primary">
            Open Dashboard →
          </Link>
          <button
            type="button"
            className="tp-btn tp-btn-outline"
            onClick={async () => {
              await logoutTypingUser();
              setUser(null);
            }}
          >
            Logout
          </button>
        </div>
      </section>

      {feedback && <div className="tp-alert-ok">{feedback}</div>}
      {errMsg && <div className="tp-alert-err">{errMsg}</div>}

      {!user.emailVerified && (
        <div className="tp-pro-lock-banner" style={{ marginBottom: '18px' }}>
          <div style={{ fontSize: '0.88rem' }}>
            <strong>Verify your email address:</strong> Confirming your email keeps your account secure.
          </div>
          <button
            type="button"
            className="tp-btn tp-btn-outline"
            disabled={busy}
            onClick={async () => {
              if (busy) return;
              setBusy(true);
              setFeedback('');
              setErrMsg('');
              const res = await resendTypingVerificationEmail();
              setBusy(false);
              if (res.ok && res.emailSent) {
                setFeedback(`Confirmation email sent to ${user.email}.`);
              } else if (res.emailReason === 'no_email_provider_configured') {
                setErrMsg('Email sender secret (RESEND_API_KEY or BREVO_API_KEY) is not configured yet in Cloudflare Pages.');
              } else {
                setErrMsg(res.error || 'Could not send confirmation email.');
              }
            }}
          >
            Send Confirmation Email
          </button>
        </div>
      )}

      {/* Profile Summary Cards */}
      <section className="tp-grid-3" style={{ marginBottom: '20px' }}>
        <div className="tp-metric-card">
          <div className="tp-metric-label">Practice Progress</div>
          <div className="tp-metric-value" style={{ color: 'var(--tp-primary)' }}>{bestWpm} WPM</div>
          <div style={{ fontSize: '0.82rem', color: 'var(--tp-muted)', marginTop: '4px' }}>
            Best Net Speed across {attemptsCount} saved tests
          </div>
        </div>

        <div className="tp-metric-card">
          <div className="tp-metric-label">Subscription Plan</div>
          <div className="tp-metric-value" style={{ fontSize: '1.25rem' }}>
            {user.plan === 'pro' ? 'Pro Pass Active' : 'Free Forever'}
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--tp-muted)', marginTop: '4px' }}>
            {latestTx && latestTx.validUntil
              ? `Valid until ${new Date(latestTx.validUntil).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`
              : `${transactions.length} recorded transaction${transactions.length === 1 ? '' : 's'}`}
          </div>
        </div>

        <div className="tp-metric-card">
          <div className="tp-metric-label">Daily Target Goal</div>
          <div className="tp-metric-value">{user.dailyGoalWpm || 35} WPM</div>
          <div style={{ fontSize: '0.82rem', color: 'var(--tp-muted)', marginTop: '4px' }}>
            Editable below in Profile Settings
          </div>
        </div>
      </section>

      <div className="tp-dash-split">
        {/* Edit Student Profile */}
        <section className="tp-card" style={{ marginBottom: 0 }}>
          <h2 style={{ margin: '0 0 6px', fontSize: '1.2rem', fontWeight: 800 }}>Edit Profile Details</h2>
          <p style={{ margin: '0 0 16px', fontSize: '0.88rem', color: 'var(--tp-muted)' }}>
            Changes save directly to your account database.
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

            <button type="submit" className="tp-btn tp-btn-primary" disabled={busy}>
              {busy ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </form>
        </section>

        {/* Recent Billing & Transactions */}
        <section className="tp-card" style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>Recent Transactions</h2>
            <Link href="/typing/pricing" style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--tp-primary)', textDecoration: 'none' }}>
              Upgrade Plan →
            </Link>
          </div>
          {transactions.length === 0 ? (
            <div style={{ padding: '22px 16px', background: '#f8fafc', borderRadius: '12px', border: '1px dashed var(--tp-border)' }}>
              <p style={{ margin: '0 0 12px', fontSize: '0.9rem', color: 'var(--tp-muted)' }}>
                No plan purchase or upgrade transactions recorded yet. You are currently on the Free Forever tier.
              </p>
              <Link href="/typing/pricing" className="tp-btn tp-btn-outline">
                View Pro Plans →
              </Link>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '10px' }}>
              {transactions.slice(0, 5).map(tx => (
                <div
                  key={tx.id}
                  style={{
                    padding: '12px 14px',
                    borderRadius: '12px',
                    background: '#f8fafc',
                    border: '1px solid var(--tp-border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.91rem' }}>{tx.planName}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--tp-subtle)' }}>
                      Ref: {tx.referenceId} • {new Date(tx.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 800, color: 'var(--tp-text)' }}>₹{tx.amountInr}</div>
                    <span className="tp-status-pill ok" style={{ fontSize: '0.68rem', padding: '2px 8px' }}>
                      {tx.status.toUpperCase()}
                    </span>
                  </div>
                </div>
              ))}
              <Link href="/typing/dashboard" style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--tp-primary)', textDecoration: 'none', marginTop: '4px' }}>
                View Full Analytics &amp; Transactions in Dashboard →
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
