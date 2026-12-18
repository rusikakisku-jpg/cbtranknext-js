'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { TYPING_EXAMS } from '../_data/exams';
import {
  getCurrentTypingUser,
  logoutTypingUser,
  setTypingUserPlan,
  TYPING_AUTH_EVENT,
  type TypingUser,
} from '../_lib/auth';

interface TypingHistoryItem {
  at: string;
  slug: string;
  netWpm: number;
  grossWpm: number;
  accuracy: number;
  passed: boolean;
  durationSec: number;
}

const HISTORY_STORAGE_KEY = 'cbt_typing_history_v1';

export default function DashboardClient() {
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<TypingUser | null>(null);
  const [history, setHistory] = useState<TypingHistoryItem[]>([]);

  useEffect(() => {
    const sync = () => {
      setUser(getCurrentTypingUser());
      try {
        const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
        const parsed = raw ? (JSON.parse(raw) as TypingHistoryItem[]) : [];
        setHistory(Array.isArray(parsed) ? parsed : []);
      } catch {
        setHistory([]);
      }
      setMounted(true);
    };

    sync();
    window.addEventListener(TYPING_AUTH_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(TYPING_AUTH_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const examTitleMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const exam of TYPING_EXAMS) {
      map[exam.slug] = exam.shortTitle;
    }
    return map;
  }, []);

  const stats = useMemo(() => {
    if (history.length === 0) {
      return { total: 0, passed: 0, bestWpm: 0, avgAccuracy: 0 };
    }
    let passed = 0;
    let bestWpm = 0;
    let accuracySum = 0;
    for (const item of history) {
      if (item.passed) passed += 1;
      if (item.netWpm > bestWpm) bestWpm = item.netWpm;
      accuracySum += item.accuracy;
    }
    return {
      total: history.length,
      passed,
      bestWpm,
      avgAccuracy: Math.round((accuracySum / history.length) * 10) / 10,
    };
  }, [history]);

  if (!mounted) {
    return (
      <div className="tp-container" style={{ paddingTop: '36px', paddingBottom: '44px' }}>
        <div className="tp-card">Loading typing dashboard...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="tp-container" style={{ paddingTop: '36px', paddingBottom: '44px' }}>
        <div className="tp-card" style={{ maxWidth: '640px', margin: '0 auto', textAlign: 'center' }}>
          <span className="tp-eyebrow">Student Dashboard</span>
          <h1 style={{ margin: '12px 0 8px', fontSize: '1.65rem', fontWeight: 800 }}>
            Login to View Your Typing Dashboard
          </h1>
          <p style={{ margin: '0 0 20px', color: 'var(--tp-muted)', fontSize: '0.95rem' }}>
            Create a free account or login to manage your Free / Pro Pass preview plan and monitor your speed across all 13 exams.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'center' }}>
            <Link href="/typing/login" className="tp-btn tp-btn-primary">
              Login
            </Link>
            <Link href="/typing/signup" className="tp-btn tp-btn-outline">
              Create Free Account
            </Link>
            <Link href="/typing/exams" className="tp-btn tp-btn-outline">
              Browse Free Exams
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="tp-container" style={{ paddingTop: '28px', paddingBottom: '44px' }}>
      {/* Profile & Plan Banner */}
      <section
        className="tp-card"
        style={{
          marginBottom: '20px',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '16px',
        }}
      >
        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
            <h1 style={{ margin: 0, fontSize: 'clamp(1.35rem, 2.5vw, 1.85rem)', fontWeight: 800 }}>
              {user.name}
            </h1>
            <span
              className="tp-tag"
              style={
                user.plan === 'pro'
                  ? { background: '#dbeafe', color: '#1d4ed8' }
                  : { background: '#f1f5f9', color: '#334155' }
              }
            >
              {user.plan === 'pro' ? 'PRO PASS PREVIEW' : 'FREE FOREVER PLAN'}
            </span>
          </div>
          <div style={{ fontSize: '0.9rem', color: 'var(--tp-muted)' }}>
            {user.email}
            {user.targetExam ? (
              <>
                {' '}
                • Target: <strong>{user.targetExam}</strong>
              </>
            ) : null}
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          {user.plan === 'pro' ? (
            <button
              type="button"
              className="tp-btn tp-btn-outline"
              onClick={() => setUser(setTypingUserPlan('free'))}
            >
              Switch to Free Plan
            </button>
          ) : (
            <button
              type="button"
              className="tp-btn tp-btn-primary"
              onClick={() => setUser(setTypingUserPlan('pro'))}
            >
              Activate Pro Preview (Free)
            </button>
          )}
          <button
            type="button"
            className="tp-btn tp-btn-outline"
            onClick={() => {
              logoutTypingUser();
              setUser(null);
            }}
          >
            Logout
          </button>
        </div>
      </section>

      {/* Summary Metrics */}
      <section className="tp-grid-4" style={{ marginBottom: '22px' }}>
        <div className="tp-metric-card">
          <div className="tp-metric-label">Tests Completed</div>
          <div className="tp-metric-value">{stats.total}</div>
        </div>
        <div className="tp-metric-card">
          <div className="tp-metric-label">Tests Passed</div>
          <div className="tp-metric-value" style={{ color: 'var(--tp-success)' }}>{stats.passed}</div>
        </div>
        <div className="tp-metric-card">
          <div className="tp-metric-label">Best Net Speed</div>
          <div className="tp-metric-value" style={{ color: 'var(--tp-primary)' }}>{stats.bestWpm} WPM</div>
        </div>
        <div className="tp-metric-card">
          <div className="tp-metric-label">Average Accuracy</div>
          <div className="tp-metric-value">{stats.avgAccuracy}%</div>
        </div>
      </section>

      {/* Quick Actions */}
      <section className="tp-pro-lock-banner" style={{ marginBottom: '22px' }}>
        <div style={{ fontSize: '0.92rem' }}>
          <strong>
            {user.plan === 'pro'
              ? 'Pro Pass Unlocked:'
              : 'Free Forever Active:'}
          </strong>{' '}
          {user.plan === 'pro'
            ? 'All ads removed + Passage 1, 2 & High-Difficulty Passage 3 are ready across all 29 exams.'
            : 'Passage 1 & 2 are free forever. Activate Pro Preview anytime for 100% ad-free practice & Passage 3.'}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <Link href="/typing/exams" className="tp-btn tp-btn-primary">
            Open All Exams
          </Link>
          <Link href="/typing/pricing" className="tp-btn tp-btn-outline">
            Compare Plans
          </Link>
        </div>
      </section>

      {/* Attempt History */}
      <section className="tp-card">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
          <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>Recent Typing Attempts</h2>
          <Link href="/typing/test/ssc-cgl-dest-english" style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--tp-primary)', textDecoration: 'none' }}>
            Start SSC CGL DEST Test →
          </Link>
        </div>

        {history.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--tp-muted)', fontSize: '0.92rem' }}>
            No completed typing tests recorded in this browser yet. Pick any exam from{' '}
            <Link href="/typing/exams" style={{ color: 'var(--tp-primary)', fontWeight: 700 }}>
              All Exams
            </Link>{' '}
            and submit a test to see your WPM &amp; accuracy progress here.
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="tp-table">
              <thead>
                <tr>
                  <th>Exam</th>
                  <th>Net WPM</th>
                  <th>Gross WPM</th>
                  <th>Accuracy</th>
                  <th>Result</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {history.slice(0, 15).map((item, idx) => (
                  <tr key={`${item.at}-${idx}`}>
                    <td style={{ fontWeight: 700 }}>{examTitleMap[item.slug] || item.slug}</td>
                    <td>{item.netWpm} WPM</td>
                    <td>{item.grossWpm} WPM</td>
                    <td>{item.accuracy}%</td>
                    <td>
                      <span
                        className="tp-tag"
                        style={
                          item.passed
                            ? { background: 'var(--tp-success-bg)', color: 'var(--tp-success)' }
                            : { background: 'var(--tp-danger-bg)', color: 'var(--tp-danger)' }
                        }
                      >
                        {item.passed ? 'QUALIFIED' : 'PRACTICE MORE'}
                      </span>
                    </td>
                    <td>
                      <Link
                        href={`/typing/test/${item.slug}`}
                        style={{ color: 'var(--tp-primary)', fontWeight: 700, textDecoration: 'none' }}
                      >
                        Retake →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
