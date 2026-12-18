'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { TypingExamConfig } from '../_data/exams';
import { evaluateTypingTest, type EvaluationResult } from '../_lib/evaluator';
import { mapKeystrokeForLayout, type KeyboardLayoutMode } from '../_lib/hindiKeyboard';
import { fetchTypingSession, getCurrentTypingUser, saveTypingAttemptToDb, TYPING_AUTH_EVENT, type TypingPlanTier, type TypingUser } from '../_lib/auth';

interface SavedAttempt {
  at: string;
  slug: string;
  netWpm: number;
  grossWpm: number;
  accuracy: number;
  passed: boolean;
  durationSec: number;
}

type FontSizeOption = 'sm' | 'md' | 'lg';

const HISTORY_KEY = 'cbt_typing_history_v1';

const INSCRIPT_HINTS: [string, string][] = [
  ['e', 'ा'], ['f', 'ि'], ['r', 'ी'], ['g', 'ु'], ['t', 'ू'],
  ['s', 'े'], ['w', 'ै'], ['a', 'ो'], ['q', 'ौ'], ['d', '्'],
  ['x', 'ं'], ['k', 'क'], ['i', 'ग'], ['l', 'त'], ['o', 'द'],
  ['h', 'प'], ['b', 'व'], ['c', 'म'], ['j', 'र'], ['n', 'ल'],
  ['m', 'स'], ['u', 'ह'], ['v', 'न'], ['p', 'ज'], ['/', 'य'],
];

const REMINGTON_HINTS: [string, string][] = [
  ['k', 'ा'], ['f', 'ि'], ['h', 'ी'], ['q', 'ु'], ['w', 'ू'],
  ['s', 'े'], ['S', 'ै'], ['a', 'ं'], ['A', '।'], ['+', '्'],
  ['d', 'क'], ['x', 'ग'], ['r', 'त'], ['n', 'द'], ['i', 'प'],
  ['o', 'व'], ['e', 'म'], ['j', 'र'], ['y', 'ल'], ['l', 'स'],
  ['g', 'ह'], ['u', 'न'], ['t', 'ज'], [';', 'य'], ['c', 'ब'],
];

function readHistory(slug: string): SavedAttempt[] {
  try {
    const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw.filter((item: SavedAttempt) => item && item.slug === slug).slice(0, 6);
  } catch {
    return [];
  }
}

function saveAttempt(attempt: SavedAttempt) {
  try {
    const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    const list = Array.isArray(raw) ? raw : [];
    const next = [attempt, ...list].slice(0, 40);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch { /* ignore storage errors */ }
}

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function TypingTestArena({ exam }: { exam: TypingExamConfig }) {
  const [passageIdx, setPassageIdx] = useState(0);
  const [durationMinutes, setDurationMinutes] = useState(exam.durationMinutes);
  const [highlightWords, setHighlightWords] = useState(exam.highlightDefault);
  const [allowBackspace, setAllowBackspace] = useState(exam.backspaceAllowed);
  const [fontSize, setFontSize] = useState<FontSizeOption>('md');
  const [showKeyHints, setShowKeyHints] = useState(false);
  const [mistakesOnly, setMistakesOnly] = useState(false);
  const [keyboardMode, setKeyboardMode] = useState<KeyboardLayoutMode>(
    exam.language === 'Hindi' ? 'inscript' : 'native'
  );
  const [fullscreen, setFullscreen] = useState(false);

  const [typedText, setTypedText] = useState('');
  const [backspaces, setBackspaces] = useState(0);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(exam.durationMinutes * 60);
  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [history, setHistory] = useState<SavedAttempt[]>([]);
  const [planTier, setPlanTier] = useState<TypingPlanTier>('free');
  const [authChecked, setAuthChecked] = useState(false);
  const [authedUser, setAuthedUser] = useState<TypingUser | null>(null);
  const [splitView, setSplitView] = useState(false);
  const [savedToAccount, setSavedToAccount] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const currentWordRef = useRef<HTMLSpanElement>(null);
  const typedTextRef = useRef('');
  const backspacesRef = useRef(0);
  const secondsLeftRef = useRef(exam.durationMinutes * 60);

  const passageObj = exam.passages[passageIdx] || exam.passages[0];
  const passageWords = useMemo(() => passageObj.text.trim().split(/\s+/).filter(Boolean), [passageObj.text]);
  const typedWords = useMemo(() => typedText.trim().split(/\s+/).filter(Boolean), [typedText]);
  const isHindi = exam.language === 'Hindi';
  const isProLocked = passageIdx >= 2 && planTier !== 'pro';

  useEffect(() => {
    setHistory(readHistory(exam.slug));
  }, [exam.slug]);

  useEffect(() => {
    let active = true;
    const syncPlan = () => {
      const u = getCurrentTypingUser();
      if (!active) return;
      setAuthedUser(u);
      setPlanTier(u?.plan ?? 'free');
    };
    syncPlan();
    void fetchTypingSession().then(fresh => {
      if (!active) return;
      setAuthedUser(fresh);
      setPlanTier(fresh?.plan ?? 'free');
      setAuthChecked(true);
    });
    window.addEventListener(TYPING_AUTH_EVENT, syncPlan);
    window.addEventListener('storage', syncPlan);
    return () => {
      active = false;
      window.removeEventListener(TYPING_AUTH_EVENT, syncPlan);
      window.removeEventListener('storage', syncPlan);
    };
  }, []);

  useEffect(() => {
    typedTextRef.current = typedText;
  }, [typedText]);

  useEffect(() => {
    backspacesRef.current = backspaces;
  }, [backspaces]);

  useEffect(() => {
    secondsLeftRef.current = secondsLeft;
  }, [secondsLeft]);

  const finishTest = () => {
    if (finished) return;
    const totalSec = durationMinutes * 60;
    const elapsed = Math.max(1, totalSec - secondsLeftRef.current);
    const evalRes = evaluateTypingTest({
      passage: passageObj.text,
      typedText: typedTextRef.current,
      elapsedSeconds: elapsed,
      backspaces: backspacesRef.current,
      targetWpm: exam.targetWpm,
      maxErrorPercent: exam.maxErrorPercent,
      scoringRule: exam.scoringRule || 'state',
    });
    setResult(evalRes);
    setFinished(true);
    setStarted(false);
    setMistakesOnly(false);

    if (evalRes.typedWords > 0) {
      const nowIso = new Date().toISOString();
      saveAttempt({
        at: nowIso,
        slug: exam.slug,
        netWpm: evalRes.netWpm,
        grossWpm: evalRes.grossWpm,
        accuracy: evalRes.accuracy,
        passed: evalRes.passed,
        durationSec: elapsed,
      });
      setHistory(readHistory(exam.slug));
      void saveTypingAttemptToDb({
        at: nowIso,
        slug: exam.slug,
        examTitle: exam.shortTitle,
        language: exam.language,
        passageTitle: passageObj.title,
        netWpm: evalRes.netWpm,
        grossWpm: evalRes.grossWpm,
        kdph: evalRes.kdph,
        accuracy: evalRes.accuracy,
        errorPercent: evalRes.errorPercent,
        fullMistakes: evalRes.fullMistakes,
        halfMistakes: evalRes.halfMistakes,
        backspaces: evalRes.backspaces,
        durationSec: elapsed,
        passed: evalRes.passed,
      }).then(ok => {
        if (ok) setSavedToAccount(true);
      });
    }
  };

  useEffect(() => {
    if (!started || finished) return;
    const id = setInterval(() => {
      setSecondsLeft(prev => {
        if (prev <= 1) {
          clearInterval(id);
          secondsLeftRef.current = 0;
          setTimeout(() => finishTest(), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, finished, durationMinutes, passageObj.text]);

  useEffect(() => {
    if (highlightWords && currentWordRef.current) {
      currentWordRef.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [typedWords.length, highlightWords]);

  const resetTest = (newDurationMins?: number, newPassageIdx?: number) => {
    const mins = newDurationMins ?? durationMinutes;
    if (newDurationMins !== undefined) setDurationMinutes(newDurationMins);
    if (newPassageIdx !== undefined) setPassageIdx(newPassageIdx);
    setTypedText('');
    typedTextRef.current = '';
    setBackspaces(0);
    backspacesRef.current = 0;
    setStarted(false);
    setFinished(false);
    setResult(null);
    setSavedToAccount(false);
    setSecondsLeft(mins * 60);
    secondsLeftRef.current = mins * 60;
    setTimeout(() => textareaRef.current?.focus(), 30);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (finished) return;
    if (e.key === 'Backspace') {
      if (!allowBackspace) {
        e.preventDefault();
        return;
      }
      setBackspaces(b => b + 1);
      return;
    }

    if (isHindi && keyboardMode !== 'native' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const mapped = mapKeystrokeForLayout(e.key, keyboardMode);
      if (mapped !== null) {
        e.preventDefault();
        if (!started) setStarted(true);
        const el = e.currentTarget;
        const start = el.selectionStart ?? typedText.length;
        const end = el.selectionEnd ?? typedText.length;
        const nextVal = typedText.slice(0, start) + mapped + typedText.slice(end);
        setTypedText(nextVal);
        requestAnimationFrame(() => {
          const pos = start + mapped.length;
          el.setSelectionRange(pos, pos);
        });
      }
    }
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (finished) return;
    const val = e.target.value;
    if (!started && val.length > 0) setStarted(true);
    setTypedText(val);
  };

  // Live metrics calculation
  const totalSec = durationMinutes * 60;
  const elapsedSec = started ? Math.max(1, totalSec - secondsLeft) : 0;
  const liveMinutes = elapsedSec > 0 ? elapsedSec / 60 : 0;
  const liveGrossWpm = liveMinutes > 0 ? Math.round((typedText.length / 5 / liveMinutes) * 10) / 10 : 0;

  let liveMatched = 0;
  const completedCount = typedText.endsWith(' ') ? typedWords.length : Math.max(0, typedWords.length - 1);
  for (let i = 0; i < completedCount && i < passageWords.length; i++) {
    if (typedWords[i] === passageWords[i]) liveMatched++;
  }
  const liveAccuracy = completedCount > 0 ? Math.round((liveMatched / completedCount) * 1000) / 10 : 100;
  const progressPercent = Math.min(100, Math.round((typedWords.length / Math.max(1, passageWords.length)) * 100));

  const activeHints = keyboardMode === 'remington' ? REMINGTON_HINTS : INSCRIPT_HINTS;
  const visibleDiff = useMemo(() => {
    if (!result) return [];
    return mistakesOnly ? result.diff.filter(d => d.status !== 'correct') : result.diff;
  }, [result, mistakesOnly]);

  if (!authChecked && !authedUser) {
    return (
      <div className="tp-arena-wrap">
        <div className="tp-container" style={{ maxWidth: '680px' }}>
          <div className="tp-card" style={{ textAlign: 'center', padding: '36px 24px' }}>
            Checking your student session...
          </div>
        </div>
      </div>
    );
  }

  if (!authedUser) {
    return (
      <div className="tp-arena-wrap">
        <div className="tp-container" style={{ maxWidth: '680px' }}>
          <div className="tp-card" style={{ textAlign: 'center', padding: '34px 24px' }}>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '12px' }}>
              <span className="tp-tag">{exam.category}</span>
              <span className="tp-tag tp-tag-lang">{exam.language}</span>
              <span className="tp-tag tp-tag-time">{exam.badge}</span>
            </div>
            <h1 style={{ margin: '0 0 8px', fontSize: 'clamp(1.3rem, 2.5vw, 1.7rem)', fontWeight: 800 }}>
              Login Required to Start Practice
            </h1>
            <p style={{ margin: '0 0 20px', color: 'var(--tp-muted)', fontSize: '0.94rem', lineHeight: 1.6 }}>
              Please sign in or create a free student account to launch <strong>{exam.title}</strong> and save your WPM &amp; accuracy progress to your dashboard.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'center' }}>
              <Link href={`/typing/login?next=/typing/test/${exam.slug}`} className="tp-btn tp-btn-primary">
                Login to Start Practice →
              </Link>
              <Link href={`/typing/signup?next=/typing/test/${exam.slug}`} className="tp-btn tp-btn-outline">
                Create Free Account
              </Link>
            </div>
            <div style={{ marginTop: '16px' }}>
              <Link href="/typing/exams" style={{ fontSize: '0.86rem', color: 'var(--tp-subtle)', fontWeight: 600, textDecoration: 'none' }}>
                ← Back to All Exams
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`tp-arena-wrap${fullscreen ? ' fullscreen' : ''}`}>
      <div className="tp-container">
        {/* Breadcrumb & Header */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <div>
            <div style={{ fontSize: '0.82rem', color: 'var(--tp-subtle)', fontWeight: 600, marginBottom: 4 }}>
              <Link href="/typing" style={{ color: 'var(--tp-primary)', textDecoration: 'none' }}>Typing Home</Link>
              {' / '}
              <Link href="/typing/exams" style={{ color: 'var(--tp-primary)', textDecoration: 'none' }}>{exam.category}</Link>
              {' / '}
              <span>{exam.shortTitle}</span>
            </div>
            <h1 style={{ margin: 0, fontSize: 'clamp(1.25rem, 2.4vw, 1.72rem)', fontWeight: 800 }}>
              {exam.title}
            </h1>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <span className="tp-tag">{exam.badge}</span>
            <span className="tp-tag tp-tag-lang">{exam.fontNote}</span>
          </div>
        </div>

        {/* Authentic Exam Format Strip */}
        <div className="tp-format-strip">
          <span className="tp-format-badge">
            Format:{' '}
            {exam.scoringRule === 'ssc'
              ? 'SSC 5-Keystroke Formula'
              : exam.scoringRule === 'rrb'
                ? 'RRB Strict (5% Ignorable Rule)'
                : exam.scoringRule === 'court'
                  ? 'Court High-Accuracy Standard'
                  : 'Official Skill Test Pattern'}
          </span>
          <span className="tp-format-badge">
            Backspace: {allowBackspace ? 'Enabled' : 'Disabled'}
          </span>
          <span className="tp-format-badge">
            {exam.targetKeystrokes
              ? `Keystrokes: ${typedText.length} / ${exam.targetKeystrokes}`
              : exam.targetWords
                ? `Words: ${typedWords.length} / ${exam.targetWords}`
                : `Words: ${typedWords.length} / ${passageWords.length}`}
          </span>
        </div>

        {/* Settings Toolbar */}
        <div className="tp-toolbar">
          <div className="tp-controls-group">
            <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--tp-muted)' }}>
              Passage:{' '}
              <select
                className="tp-select"
                value={passageIdx}
                disabled={started && !finished}
                onChange={e => resetTest(undefined, Number(e.target.value))}
              >
                {exam.passages.map((p, idx) => (
                  <option key={p.id} value={idx}>
                    {p.title}{idx >= 2 ? ' (Pro)' : ''}
                  </option>
                ))}
              </select>
            </label>

            <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--tp-muted)' }}>
              Time:{' '}
              <select
                className="tp-select"
                value={durationMinutes}
                disabled={started && !finished}
                onChange={e => resetTest(Number(e.target.value))}
              >
                {[1, 2, 5, 10, 15, 20].map(m => (
                  <option key={m} value={m}>{m} Min</option>
                ))}
              </select>
            </label>

            {isHindi && (
              <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--tp-muted)' }}>
                Hindi Keyboard:{' '}
                <select
                  className="tp-select"
                  value={keyboardMode}
                  onChange={e => setKeyboardMode(e.target.value as KeyboardLayoutMode)}
                >
                  <option value="inscript">Built-in Mangal InScript</option>
                  <option value="remington">Built-in Remington (Kruti Dev)</option>
                  <option value="native">OS Keyboard (Windows IME)</option>
                </select>
              </label>
            )}
          </div>

          <div className="tp-controls-group">
            <div className="tp-size-group" role="group" aria-label="Text size">
              {(['sm', 'md', 'lg'] as const).map(sz => (
                <button
                  key={sz}
                  type="button"
                  className={`tp-size-btn${fontSize === sz ? ' active' : ''}`}
                  onClick={() => setFontSize(sz)}
                >
                  {sz === 'sm' ? 'A-' : sz === 'md' ? 'A' : 'A+'}
                </button>
              ))}
            </div>

            <label className="tp-toggle">
              <input
                type="checkbox"
                checked={highlightWords}
                onChange={e => setHighlightWords(e.target.checked)}
              />
              Highlight Word
            </label>

            <label className="tp-toggle">
              <input
                type="checkbox"
                checked={allowBackspace}
                onChange={e => setAllowBackspace(e.target.checked)}
              />
              Backspace
            </label>

            <label className="tp-toggle">
              <input
                type="checkbox"
                checked={splitView}
                onChange={e => setSplitView(e.target.checked)}
              />
              Split View
            </label>

            {isHindi && keyboardMode !== 'native' && (
              <button
                type="button"
                className="tp-btn tp-btn-soft"
                style={{ padding: '6px 11px', fontSize: '0.8rem' }}
                onClick={() => setShowKeyHints(v => !v)}
              >
                {showKeyHints ? 'Hide Key Hints' : '⌨ Key Hints'}
              </button>
            )}

            <button
              type="button"
              className="tp-btn tp-btn-soft"
              style={{ padding: '6px 11px', fontSize: '0.8rem' }}
              onClick={() => setFullscreen(f => !f)}
            >
              {fullscreen ? 'Exit Focus' : '⛶ Focus Mode'}
            </button>
          </div>
        </div>

        {/* Optional Hindi Keyboard Quick Cheat-Sheet */}
        {isHindi && keyboardMode !== 'native' && showKeyHints && (
          <div className="tp-keyguide">
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--tp-primary-dark)' }}>
              {keyboardMode === 'remington' ? 'Built-in Remington (Kruti Dev Style)' : 'Built-in Mangal InScript'} Quick Key Reference
            </div>
            <div className="tp-keyguide-grid">
              {activeHints.map(([k, ch]) => (
                <div key={k} className="tp-keycap">
                  <span>{k}</span>
                  <span className="tp-hindi">{ch}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Live Metrics Bar */}
        <div className="tp-metrics-bar">
          <div className="tp-metric">
            <div className="tp-metric-label">Time Left</div>
            <div className={`tp-metric-val timer${secondsLeft <= 30 ? ' low' : ''} tp-mono`}>
              {formatClock(secondsLeft)}
            </div>
          </div>
          <div className="tp-metric">
            <div className="tp-metric-label">Live Gross WPM</div>
            <div className="tp-metric-val tp-mono">{finished && result ? result.grossWpm : liveGrossWpm}</div>
          </div>
          <div className="tp-metric">
            <div className="tp-metric-label">Accuracy</div>
            <div className="tp-metric-val tp-mono">{finished && result ? `${result.accuracy}%` : `${liveAccuracy}%`}</div>
          </div>
          <div className="tp-metric">
            <div className="tp-metric-label">Keystrokes</div>
            <div className="tp-metric-val tp-mono">{typedText.length}</div>
          </div>
          <div className="tp-metric">
            <div className="tp-metric-label">Backspaces</div>
            <div className="tp-metric-val tp-mono">{backspaces}</div>
          </div>
        </div>

        {/* Passage Progress Bar */}
        {!finished && (
          <div className="tp-progress-wrap">
            <div className="tp-progress-track">
              <div className="tp-progress-fill" style={{ width: `${progressPercent}%` }} />
            </div>
            <div className="tp-progress-label tp-mono">
              {typedWords.length}/{passageWords.length} ({progressPercent}%)
            </div>
          </div>
        )}

        {/* Result Card (shown after submission / time up) */}
        {finished && result ? (
          <div className="tp-card">
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <div>
                <h2 style={{ margin: '0 0 6px', fontSize: '1.35rem', fontWeight: 800 }}>Typing Test Scorecard</h2>
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--tp-muted)' }}>
                  Exam Target: <strong>{exam.targetWpm} Net WPM</strong> with max <strong>{exam.maxErrorPercent}%</strong> error
                </p>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                {savedToAccount && (
                  <span className="tp-status-pill ok">✓ Saved to Account</span>
                )}
                <span className={`tp-verdict ${result.passed ? 'pass' : 'fail'}`}>
                  {result.passed ? '✓ QUALIFIED TARGET' : '⚠ NEEDS MORE PRACTICE'}
                </span>
              </div>
            </div>

            {result.scoringRule === 'rrb' && typeof result.rrbExemptMistakes === 'number' && (
              <div className="tp-pro-lock-banner" style={{ marginBottom: 14 }}>
                <div style={{ fontSize: '0.86rem', color: 'var(--tp-text)' }}>
                  <strong>RRB Official 5% Formula:</strong> Total Mistakes: <strong>{result.totalErrorWords}</strong> •
                  5% Exempted: <strong>{result.rrbExemptMistakes}</strong> •
                  Penalizable: <strong>{result.rrbPenalizableMistakes}</strong> (×10 words deducted) →{' '}
                  <strong>RRB Net Speed: {result.rrbNetWpm} WPM</strong>
                </div>
              </div>
            )}

            {/* Target Comparison Gauges */}
            <div className="tp-gauge-grid">
              <div className="tp-gauge-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>
                  <span>Net Speed vs Cutoff</span>
                  <span className="tp-mono">{result.netWpm} / {exam.targetWpm} WPM</span>
                </div>
                <div className="tp-progress-track">
                  <div
                    className="tp-progress-fill"
                    style={{
                      width: `${Math.min(100, Math.round((result.netWpm / Math.max(1, exam.targetWpm)) * 100))}%`,
                      background: result.netWpm >= exam.targetWpm ? '#16a34a' : '#f59e0b',
                    }}
                  />
                </div>
              </div>

              <div className="tp-gauge-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>
                  <span>Error Rate vs Allowed Limit</span>
                  <span className="tp-mono">{result.errorPercent}% / {exam.maxErrorPercent}% Max</span>
                </div>
                <div className="tp-progress-track">
                  <div
                    className="tp-progress-fill"
                    style={{
                      width: `${Math.min(100, Math.round((result.errorPercent / Math.max(1, exam.maxErrorPercent)) * 100))}%`,
                      background: result.errorPercent <= exam.maxErrorPercent ? '#16a34a' : '#dc2626',
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="tp-metrics-bar" style={{ marginBottom: 18 }}>
              <div className="tp-metric">
                <div className="tp-metric-label">Net WPM</div>
                <div className="tp-metric-val tp-mono" style={{ color: 'var(--tp-primary)' }}>{result.netWpm}</div>
              </div>
              <div className="tp-metric">
                <div className="tp-metric-label">KDPH (Keys/Hr)</div>
                <div className="tp-metric-val tp-mono">{result.kdph}</div>
              </div>
              <div className="tp-metric">
                <div className="tp-metric-label">Error %</div>
                <div className="tp-metric-val tp-mono" style={{ color: result.errorPercent <= exam.maxErrorPercent ? 'var(--tp-success)' : 'var(--tp-danger)' }}>
                  {result.errorPercent}%
                </div>
              </div>
              <div className="tp-metric">
                <div className="tp-metric-label">Full Mistakes</div>
                <div className="tp-metric-val tp-mono">{result.fullMistakes}</div>
              </div>
              <div className="tp-metric">
                <div className="tp-metric-label">Half Mistakes</div>
                <div className="tp-metric-val tp-mono">{result.halfMistakes}</div>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Word-by-Word Error Review</h3>
              <label className="tp-toggle">
                <input
                  type="checkbox"
                  checked={mistakesOnly}
                  onChange={e => setMistakesOnly(e.target.checked)}
                />
                Show Mistakes Only
              </label>
            </div>

            <div className={`tp-diff-box${isHindi ? ' tp-hindi' : ''}`}>
              {visibleDiff.length === 0 ? (
                <span style={{ color: 'var(--tp-subtle)' }}>
                  {result.diff.length === 0 ? 'No words typed in this attempt.' : 'Zero mistakes found in this attempt!'}
                </span>
              ) : (
                visibleDiff.map((d, idx) => {
                  if (d.status === 'correct') {
                    return <span key={idx} className="tp-word ok">{d.expected}</span>;
                  }
                  if (d.status === 'skipped') {
                    return <span key={idx} className="tp-diff-skip" title="Skipped word">[Missed: {d.expected}]</span>;
                  }
                  if (d.status === 'extra') {
                    return <span key={idx} className="tp-diff-wrong" title="Extra word">[Extra: {d.typed}]</span>;
                  }
                  return (
                    <span key={idx} className="tp-diff-wrong" title={`Expected: ${d.expected}`}>
                      {d.typed} → <strong>{d.expected}</strong>
                    </span>
                  );
                })
              )}
            </div>

            <div className="tp-btn-row" style={{ marginTop: 18 }}>
              <button type="button" className="tp-btn tp-btn-blue" onClick={() => resetTest()}>
                ↻ Retake Same Passage
              </button>
              <button
                type="button"
                className="tp-btn tp-btn-soft"
                onClick={() => resetTest(undefined, (passageIdx + 1) % exam.passages.length)}
              >
                Next Passage →
              </button>
            </div>
          </div>
        ) : isProLocked ? (
          <div className="tp-pro-lock-banner" style={{ padding: '24px', marginTop: '8px' }}>
            <div style={{ maxWidth: '640px' }}>
              <span className="tp-eyebrow">Pro Pass Feature</span>
              <h2 style={{ margin: '10px 0 6px', fontSize: '1.28rem', fontWeight: 800 }}>
                High-Difficulty Passage 3 Requires Pro Pass
              </h2>
              <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--tp-muted)' }}>
                Passage 1 &amp; Passage 2 across all 29 exams remain <strong>Free Forever</strong>. Activate Pro Pass Preview for 100% ad-free practice &amp; High-Difficulty Passage 3.
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
              <button
                type="button"
                className="tp-btn tp-btn-outline"
                onClick={() => resetTest(undefined, 0)}
              >
                Use Free Passage 1
              </button>
              <Link
                href={`/typing/signup?next=/typing/test/${exam.slug}`}
                className="tp-btn tp-btn-primary"
              >
                Create Account &amp; Unlock
              </Link>
              <Link href="/typing/pricing" className="tp-btn tp-btn-soft">
                View Plans
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className={splitView ? 'tp-arena-split' : ''}>
              {/* Reference Passage */}
              <div
                className={`tp-passage-box size-${fontSize}${isHindi ? ' tp-hindi' : ''}`}
                aria-label="Reference typing passage"
                onCopy={e => e.preventDefault()}
              >
                {passageWords.map((word, idx) => {
                  let cls = 'tp-word';
                  const currentIndex = typedText.endsWith(' ')
                    ? typedWords.length
                    : Math.max(0, typedWords.length - 1);

                  if (highlightWords) {
                    if (idx < currentIndex) {
                      cls += typedWords[idx] === word ? ' ok' : ' err';
                    } else if (idx === currentIndex && !finished) {
                      cls += ' current';
                    }
                  }
                  return (
                    <span
                      key={idx}
                      ref={idx === currentIndex ? currentWordRef : undefined}
                      className={cls}
                    >
                      {word}
                    </span>
                  );
                })}
              </div>

              {/* Input Box */}
              <textarea
                ref={textareaRef}
                className={`tp-textarea size-${fontSize}${isHindi ? ' tp-hindi' : ''}`}
                value={typedText}
                onKeyDown={handleKeyDown}
                onChange={handleTextChange}
                onPaste={e => e.preventDefault()}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                autoComplete="off"
                placeholder={
                  isHindi
                    ? 'यहाँ टाइप करना शुरू करें — पहला अक्षर टाइप करते ही टाइमर अपने आप चालू हो जाएगा...'
                    : 'Start typing here — timer starts automatically on your first keystroke...'
                }
                aria-label="Type passage here"
              />
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginTop: 12 }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--tp-subtle)' }}>
                {started
                  ? 'Test running — paste disabled, focus on steady rhythm and low mistakes.'
                  : 'Tip: Toggle "Highlight Word" OFF to practice real SSC / RRB exam conditions.'}
              </span>

              <div className="tp-btn-row">
                <button type="button" className="tp-btn tp-btn-soft" onClick={() => resetTest()}>
                  ↻ Reset
                </button>
                <button
                  type="button"
                  className="tp-btn tp-btn-blue"
                  disabled={!started && typedText.length === 0}
                  onClick={finishTest}
                >
                  Submit &amp; Check Result
                </button>
              </div>
            </div>
          </>
        )}

        {/* Local Attempt History */}
        {history.length > 0 && (
          <div className="tp-card" style={{ marginTop: 22 }}>
            <h2 style={{ margin: '0 0 10px', fontSize: '1.1rem', fontWeight: 800 }}>Your Recent Attempts (This Browser)</h2>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--tp-border)', textAlign: 'left', color: 'var(--tp-subtle)' }}>
                    <th style={{ padding: '8px 6px' }}>Net WPM</th>
                    <th style={{ padding: '8px 6px' }}>Gross WPM</th>
                    <th style={{ padding: '8px 6px' }}>Accuracy</th>
                    <th style={{ padding: '8px 6px' }}>Duration</th>
                    <th style={{ padding: '8px 6px' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((h, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid var(--tp-border)' }}>
                      <td style={{ padding: '8px 6px', fontWeight: 700 }}>{h.netWpm}</td>
                      <td style={{ padding: '8px 6px' }}>{h.grossWpm}</td>
                      <td style={{ padding: '8px 6px' }}>{h.accuracy}%</td>
                      <td style={{ padding: '8px 6px' }}>{formatClock(h.durationSec)}</td>
                      <td style={{ padding: '8px 6px', fontWeight: 700, color: h.passed ? 'var(--tp-success)' : 'var(--tp-warn)' }}>
                        {h.passed ? 'Qualified' : 'Practice'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Official Exam Rules & Guide */}
        <section className="tp-card" style={{ marginTop: 22 }}>
          <h2 style={{ margin: '0 0 10px', fontSize: '1.25rem', fontWeight: 800 }}>
            {exam.title} — Official Skill Test Rules &amp; Preparation Guide
          </h2>
          <ul style={{ margin: '0 0 16px', paddingLeft: 20, color: 'var(--tp-muted)', fontSize: '0.94rem' }}>
            {exam.rules.map((r, i) => (
              <li key={i} style={{ marginBottom: 6 }}>{r}</li>
            ))}
          </ul>
          {exam.guideParagraphs.map((para, i) => (
            <p key={i} style={{ margin: '0 0 12px', color: 'var(--tp-muted)', fontSize: '0.94rem' }}>
              {para}
            </p>
          ))}
          <p style={{ margin: 0, color: 'var(--tp-muted)', fontSize: '0.92rem' }}>
            Our evaluator computes <strong>Gross WPM</strong> using standard 5-character word units <code>(Total Keystrokes / 5) / Minutes</code> and deducts <strong>Full Mistakes</strong> (wrong, skipped, or extra words) plus <strong>Half Mistakes</strong> (capitalization and punctuation slips) to report your <strong>Net WPM</strong> and <strong>KDPH</strong>. Practice daily for 15–20 minutes and aim for at least 3–5 WPM above the official cutoff.
          </p>
        </section>
      </div>
    </div>
  );
}
