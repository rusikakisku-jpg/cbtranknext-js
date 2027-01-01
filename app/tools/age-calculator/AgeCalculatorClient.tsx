'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  IconAlertTriangle,
  IconCalendar,
  IconCheck,
  IconCheckCircle,
  IconClock,
  IconCopy,
  IconGift,
  IconRotateCcw,
  IconShield,
  IconSparkles,
  IconTarget,
  IconXCircle,
} from '../_components/ToolIcons';

interface YmdDate {
  y: number;
  m: number; // 1–12
  d: number; // 1–31
}

interface ExactDiff {
  years: number;
  months: number;
  days: number;
  totalDays: number;
  totalWeeks: number;
  remDaysAfterWeeks: number;
  totalMonths: number;
  totalHours: number;
  totalMinutes: number;
  totalSeconds: number;
}

interface ExamAgePreset {
  id: string;
  label: string;
  minYears: number;
  minMonths: number;
  maxYears: number;
}

const EXAM_AGE_PRESETS: ExamAgePreset[] = [
  { id: 'custom', label: 'Custom Limits', minYears: 18, minMonths: 0, maxYears: 30 },
  { id: 'ssc-cgl', label: 'SSC CGL / CHSL (18–27)', minYears: 18, minMonths: 0, maxYears: 27 },
  { id: 'ssc-gd', label: 'SSC GD Constable (18–23)', minYears: 18, minMonths: 0, maxYears: 23 },
  { id: 'rrb-ug', label: 'RRB NTPC UG (18–30)', minYears: 18, minMonths: 0, maxYears: 30 },
  { id: 'rrb-grad', label: 'RRB NTPC Grad (18–33)', minYears: 18, minMonths: 0, maxYears: 33 },
  { id: 'upsc-cse', label: 'UPSC CSE (21–32)', minYears: 21, minMonths: 0, maxYears: 32 },
  { id: 'ibps-po', label: 'IBPS PO (20–30)', minYears: 20, minMonths: 0, maxYears: 30 },
  { id: 'ibps-clerk', label: 'IBPS Clerk (20–28)', minYears: 20, minMonths: 0, maxYears: 28 },
  { id: 'agniveer', label: 'Agniveer (17.5–21)', minYears: 17, minMonths: 6, maxYears: 21 },
];

const RELAXATION_OPTIONS = [
  { id: 'ur', label: 'General / UR (+0 yrs)', years: 0 },
  { id: 'ews', label: 'EWS (+0 yrs)', years: 0 },
  { id: 'obc', label: 'OBC-NCL (+3 yrs)', years: 3 },
  { id: 'scst', label: 'SC / ST (+5 yrs)', years: 5 },
  { id: 'pwbd-ur', label: 'PwBD UR (+10 yrs)', years: 10 },
  { id: 'pwbd-obc', label: 'PwBD OBC (+13 yrs)', years: 13 },
  { id: 'pwbd-scst', label: 'PwBD SC/ST (+15 yrs)', years: 15 },
];

const MILESTONE_AGES = [18, 21, 25, 27, 30, 32, 35, 40, 50, 60];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MS_PER_DAY = 86_400_000;

function isLeapYear(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

function parseYmd(str: string): YmdDate | null {
  const m = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (y < 1900 || y > 2200 || mo < 1 || mo > 12) return null;
  const dim = daysInMonth(y, mo);
  if (d < 1 || d > dim) return null;
  return { y, m: mo, d };
}

function toUtcMs(date: YmdDate): number {
  return Date.UTC(date.y, date.m - 1, date.d);
}

function formatIso(date: YmdDate): string {
  return `${String(date.y).padStart(4, '0')}-${String(date.m).padStart(2, '0')}-${String(date.d).padStart(2, '0')}`;
}

function formatDisplay(date: YmdDate): string {
  return `${String(date.d).padStart(2, '0')} ${MONTHS_SHORT[date.m - 1]} ${date.y}`;
}

function getWeekdayName(date: YmdDate): string {
  return WEEKDAYS[new Date(toUtcMs(date)).getUTCDay()];
}

function addYearsMonthsClamped(date: YmdDate, addYears: number, addMonths = 0): YmdDate {
  const totalM = date.y * 12 + (date.m - 1) + addYears * 12 + addMonths;
  const y = Math.floor(totalM / 12);
  const m = (totalM % 12) + 1;
  const maxD = daysInMonth(y, m);
  return { y, m, d: Math.min(date.d, maxD) };
}

function calculateExactDiff(start: YmdDate, end: YmdDate): ExactDiff {
  let years = end.y - start.y;
  let months = end.m - start.m;
  let days = end.d - start.d;

  let cursorY = end.y;
  let cursorM = end.m;
  while (days < 0) {
    months -= 1;
    // Borrow exact days from the month immediately preceding cursor
    cursorM -= 1;
    if (cursorM < 1) {
      cursorM = 12;
      cursorY -= 1;
    }
    days += daysInMonth(cursorY, cursorM);
  }
  while (months < 0) {
    years -= 1;
    months += 12;
  }

  const totalDays = Math.round((toUtcMs(end) - toUtcMs(start)) / MS_PER_DAY);
  const totalWeeks = Math.floor(totalDays / 7);
  const remDaysAfterWeeks = totalDays % 7;
  const totalMonths = years * 12 + months;
  const totalHours = totalDays * 24;
  const totalMinutes = totalHours * 60;
  const totalSeconds = totalMinutes * 60;

  return {
    years,
    months,
    days,
    totalDays,
    totalWeeks,
    remDaysAfterWeeks,
    totalMonths,
    totalHours,
    totalMinutes,
    totalSeconds,
  };
}

function getNextBirthdayInfo(dob: YmdDate, asOn: YmdDate): {
  nextDate: YmdDate;
  daysLeft: number;
  monthsLeft: number;
  remDaysLeft: number;
  turningAge: number;
  isToday: boolean;
} {
  const buildBday = (year: number): YmdDate => ({
    y: year,
    m: dob.m,
    d: dob.m === 2 && dob.d === 29 && !isLeapYear(year) ? 28 : dob.d,
  });

  const asOnMs = toUtcMs(asOn);
  let target = buildBday(asOn.y);
  let targetMs = toUtcMs(target);

  if (targetMs === asOnMs) {
    return {
      nextDate: target,
      daysLeft: 0,
      monthsLeft: 0,
      remDaysLeft: 0,
      turningAge: asOn.y - dob.y,
      isToday: true,
    };
  }

  if (targetMs < asOnMs) {
    target = buildBday(asOn.y + 1);
  }

  const diff = calculateExactDiff(asOn, target);
  return {
    nextDate: target,
    daysLeft: diff.totalDays,
    monthsLeft: diff.months,
    remDaysLeft: diff.days,
    turningAge: target.y - dob.y,
    isToday: false,
  };
}

function fmtCompactYmd(y: number, m: number, d: number): string {
  const parts: string[] = [];
  if (y > 0) parts.push(`${y} ${y === 1 ? 'Year' : 'Years'}`);
  if (m > 0) parts.push(`${m} ${m === 1 ? 'Month' : 'Months'}`);
  if (d > 0 || parts.length === 0) parts.push(`${d} ${d === 1 ? 'Day' : 'Days'}`);
  return parts.join(', ');
}

function getLocalTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function AgeCalculatorClient() {
  const [dobStr, setDobStr] = useState<string>('2002-05-15');
  const [asOnStr, setAsOnStr] = useState<string>('');
  const [todayIso, setTodayIso] = useState<string>('');
  const [todayYear, setTodayYear] = useState<number>(2027);
  const [copied, setCopied] = useState<boolean>(false);

  // Exam eligibility checker state
  const [checkEnabled, setCheckEnabled] = useState<boolean>(true);
  const [examPresetId, setExamPresetId] = useState<string>('ssc-cgl');
  const [minYears, setMinYears] = useState<number>(18);
  const [minMonths, setMinMonths] = useState<number>(0);
  const [maxYears, setMaxYears] = useState<number>(27);
  const [relaxationId, setRelaxationId] = useState<string>('ur');
  const [relaxationYears, setRelaxationYears] = useState<number>(0);

  // Hydration-safe initialization of today's date & optional URL params (?dob=&ason=)
  useEffect(() => {
    const localToday = getLocalTodayIso();
    setTodayIso(localToday);
    const params = new URLSearchParams(window.location.search);
    const qDob = params.get('dob');
    const qAsOn = params.get('ason');

    if (qDob && parseYmd(qDob)) {
      setDobStr(qDob);
    }
    if (qAsOn && parseYmd(qAsOn)) {
      setAsOnStr(qAsOn);
    } else {
      setAsOnStr(localToday);
    }
    setTodayYear(new Date().getFullYear());
  }, []);

  const handleExamPreset = (id: string) => {
    setExamPresetId(id);
    const found = EXAM_AGE_PRESETS.find((p) => p.id === id);
    if (found && id !== 'custom') {
      setMinYears(found.minYears);
      setMinMonths(found.minMonths);
      setMaxYears(found.maxYears);
    }
  };

  const handleRelaxationSelect = (id: string) => {
    setRelaxationId(id);
    const found = RELAXATION_OPTIONS.find((r) => r.id === id);
    if (found) setRelaxationYears(found.years);
  };

  const parsedDob = useMemo(() => parseYmd(dobStr), [dobStr]);
  const parsedAsOn = useMemo(() => parseYmd(asOnStr), [asOnStr]);

  const errorMsg = useMemo(() => {
    if (!dobStr || !asOnStr) return '';
    if (!parsedDob) return 'Please enter a valid Date of Birth (year between 1900 and 2200).';
    if (!parsedAsOn) return 'Please enter a valid "Age As On" date.';
    if (toUtcMs(parsedDob) > toUtcMs(parsedAsOn)) {
      return 'Date of Birth cannot be later than the "Age As On" date.';
    }
    return '';
  }, [dobStr, asOnStr, parsedDob, parsedAsOn]);

  const result = useMemo(() => {
    if (!parsedDob || !parsedAsOn || errorMsg) return null;
    const diff = calculateExactDiff(parsedDob, parsedAsOn);
    const nextBday = getNextBirthdayInfo(parsedDob, parsedAsOn);
    const bornDay = getWeekdayName(parsedDob);
    const asOnDay = getWeekdayName(parsedAsOn);
    const asOnMs = toUtcMs(parsedAsOn);

    let nextMarked = false;
    const milestones = MILESTONE_AGES.map((age) => {
      const mDate = addYearsMonthsClamped(parsedDob, age, 0);
      const mMs = toUtcMs(mDate);
      const isPast = mMs < asOnMs;
      const isToday = mMs === asOnMs;
      let isNext = false;
      if (!isPast && !isToday && !nextMarked) {
        isNext = true;
        nextMarked = true;
      }
      return { age, date: mDate, isPast, isToday, isNext };
    });

    return { diff, nextBday, bornDay, asOnDay, milestones };
  }, [parsedDob, parsedAsOn, errorMsg]);

  // Exam eligibility evaluation
  const eligibility = useMemo(() => {
    if (!checkEnabled || !parsedDob || !parsedAsOn || !result) return null;
    const effectiveMaxYears = Math.max(0, maxYears + relaxationYears);
    const safeMinY = Math.max(0, minYears);
    const safeMinM = Math.max(0, Math.min(11, minMonths));

    // Latest eligible DOB = asOn - minAge
    const latestAllowedDob = addYearsMonthsClamped(parsedAsOn, -safeMinY, -safeMinM);
    // Earliest eligible DOB = asOn - effectiveMaxYears
    const earliestAllowedDob = addYearsMonthsClamped(parsedAsOn, -effectiveMaxYears, 0);

    const dobMs = toUtcMs(parsedDob);
    const latestMs = toUtcMs(latestAllowedDob);
    const earliestMs = toUtcMs(earliestAllowedDob);
    const spanMs = Math.max(MS_PER_DAY, latestMs - earliestMs);
    // Map DOB position onto 10%..90% green zone (with 0..10% overage, 90..100% underage)
    const rawPct = 10 + ((dobMs - earliestMs) / spanMs) * 80;
    const markerPct = Math.max(3, Math.min(97, Number(rawPct.toFixed(1))));

    if (dobMs > latestMs) {
      const short = calculateExactDiff(latestAllowedDob, parsedDob);
      return {
        status: 'underage' as const,
        effectiveMaxYears,
        earliestAllowedDob,
        latestAllowedDob,
        markerPct,
        detail: `Too young by ${fmtCompactYmd(short.years, short.months, short.days)}.`,
      };
    }

    if (dobMs < earliestMs) {
      const over = calculateExactDiff(parsedDob, earliestAllowedDob);
      return {
        status: 'overage' as const,
        effectiveMaxYears,
        earliestAllowedDob,
        latestAllowedDob,
        markerPct,
        detail: `Above upper age limit by ${fmtCompactYmd(over.years, over.months, over.days)}.`,
      };
    }

    const left = calculateExactDiff(earliestAllowedDob, parsedDob);
    return {
      status: 'eligible' as const,
      effectiveMaxYears,
      earliestAllowedDob,
      latestAllowedDob,
      markerPct,
      detail: `${fmtCompactYmd(left.years, left.months, left.days)} buffer remaining before upper age limit.`,
    };
  }, [checkEnabled, parsedDob, parsedAsOn, result, minYears, minMonths, maxYears, relaxationYears]);

  const handleCopySummary = async () => {
    if (!result || !parsedDob || !parsedAsOn) return;
    const lines = [
      `CBT RANK Age Calculation`,
      `Date of Birth: ${formatDisplay(parsedDob)} (${result.bornDay})`,
      `Age As On: ${formatDisplay(parsedAsOn)} (${result.asOnDay})`,
      `Exact Age: ${result.diff.years} Years, ${result.diff.months} Months, ${result.diff.days} Days`,
      `Total Months: ${result.diff.totalMonths.toLocaleString('en-IN')} | Total Days: ${result.diff.totalDays.toLocaleString('en-IN')}`,
      `Next Birthday: ${result.nextBday.isToday ? 'Today!' : `${formatDisplay(result.nextBday.nextDate)} (${result.nextBday.daysLeft} days left)`}`,
    ];
    if (eligibility) {
      lines.push(
        `Exam Eligibility (${minYears}y${minMonths > 0 ? ` ${minMonths}m` : ''}–${eligibility.effectiveMaxYears}y): ${eligibility.status.toUpperCase()} — ${eligibility.detail}`,
      );
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // fallback ignored gracefully
    }
  };

  const cutoffChips = [
    { label: 'Today', value: todayIso },
    { label: `01 Jan ${todayYear}`, value: `${todayYear}-01-01` },
    { label: `01 Jul ${todayYear}`, value: `${todayYear}-07-01` },
    { label: `01 Aug ${todayYear}`, value: `${todayYear}-08-01` },
    { label: `01 Jan ${todayYear + 1}`, value: `${todayYear + 1}-01-01` },
  ];

  return (
    <>
      <section className="cbt-tool-card">
        <div className="cbt-tool-grid-2">
          {/* LEFT: Inputs & Exam Eligibility */}
          <div className="cbt-tool-stack cbt-tool-sticky-col">
            <div className="cbt-tool-subpanel">
              <div className="cbt-tool-subpanel-title">
                <span className="cbt-tool-subpanel-title-left">
                  <IconCalendar size={14} />
                  <span>Enter Dates</span>
                </span>
              </div>
              <div className="cbt-tool-stack" style={{ gap: 12 }}>
                <div className="cbt-tool-field">
                  <label className="cbt-tool-label" htmlFor="age-dob">
                    <span>Date of Birth (DOB)</span>
                    {parsedDob && <span className="cbt-tool-label-hint">{getWeekdayName(parsedDob)}</span>}
                  </label>
                  <input
                    id="age-dob"
                    type="date"
                    className="cbt-tool-input"
                    value={dobStr}
                    min="1900-01-01"
                    max="2199-12-31"
                    onChange={(e) => setDobStr(e.target.value)}
                  />
                </div>

                <div className="cbt-tool-field">
                  <label className="cbt-tool-label" htmlFor="age-ason">
                    <span>Age As On (Cutoff Date)</span>
                    {parsedAsOn && <span className="cbt-tool-label-hint">{getWeekdayName(parsedAsOn)}</span>}
                  </label>
                  <input
                    id="age-ason"
                    type="date"
                    className="cbt-tool-input"
                    value={asOnStr}
                    min="1900-01-01"
                    max="2200-12-31"
                    onChange={(e) => setAsOnStr(e.target.value)}
                  />
                </div>

                <div className="cbt-tool-field">
                  <span className="cbt-tool-label">Quick Exam Cutoff Dates</span>
                  <div className="cbt-tool-preset-bar" style={{ marginBottom: 0 }}>
                    {cutoffChips.map((chip) => (
                      <button
                        key={chip.label}
                        type="button"
                        className={`cbt-tool-chip${Boolean(chip.value) && asOnStr === chip.value ? ' is-active' : ''}`}
                        onClick={() => chip.value && setAsOnStr(chip.value)}
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Government Exam Eligibility Checker */}
            <div className="cbt-tool-subpanel">
              <div className="cbt-tool-subpanel-title">
                <span className="cbt-tool-subpanel-title-left">
                  <IconTarget size={14} />
                  <span>Govt Exam Eligibility</span>
                </span>
                <label className="cbt-tool-check" style={{ textTransform: 'none', letterSpacing: 0 }}>
                  <input
                    type="checkbox"
                    checked={checkEnabled}
                    onChange={(e) => setCheckEnabled(e.target.checked)}
                  />
                  Enable
                </label>
              </div>

              {checkEnabled ? (
                <div className="cbt-tool-stack" style={{ gap: 12 }}>
                  <div className="cbt-tool-field">
                    <label className="cbt-tool-label" htmlFor="age-exam">Exam Preset (Indicative)</label>
                    <select
                      id="age-exam"
                      className="cbt-tool-select"
                      value={examPresetId}
                      onChange={(e) => handleExamPreset(e.target.value)}
                    >
                      {EXAM_AGE_PRESETS.map((p) => (
                        <option key={p.id} value={p.id}>{p.label}</option>
                      ))}
                    </select>
                  </div>

                  <div className="cbt-tool-row-3">
                    <div className="cbt-tool-field">
                      <label className="cbt-tool-label" htmlFor="age-min-y">Min Years</label>
                      <input
                        id="age-min-y"
                        type="number"
                        className="cbt-tool-input"
                        min={0}
                        max={80}
                        value={minYears}
                        onChange={(e) => {
                          setExamPresetId('custom');
                          setMinYears(Math.max(0, parseInt(e.target.value || '0', 10)));
                        }}
                      />
                    </div>
                    <div className="cbt-tool-field">
                      <label className="cbt-tool-label" htmlFor="age-min-m">Min Months</label>
                      <input
                        id="age-min-m"
                        type="number"
                        className="cbt-tool-input"
                        min={0}
                        max={11}
                        value={minMonths}
                        onChange={(e) => {
                          setExamPresetId('custom');
                          setMinMonths(Math.max(0, Math.min(11, parseInt(e.target.value || '0', 10))));
                        }}
                      />
                    </div>
                    <div className="cbt-tool-field">
                      <label className="cbt-tool-label" htmlFor="age-max-y">Max Years</label>
                      <input
                        id="age-max-y"
                        type="number"
                        className="cbt-tool-input"
                        min={1}
                        max={100}
                        value={maxYears}
                        onChange={(e) => {
                          setExamPresetId('custom');
                          setMaxYears(Math.max(1, parseInt(e.target.value || '1', 10)));
                        }}
                      />
                    </div>
                  </div>

                  <div className="cbt-tool-row-2">
                    <div className="cbt-tool-field">
                      <label className="cbt-tool-label" htmlFor="age-relax">Category Relaxation</label>
                      <select
                        id="age-relax"
                        className="cbt-tool-select"
                        value={relaxationId}
                        onChange={(e) => handleRelaxationSelect(e.target.value)}
                      >
                        {RELAXATION_OPTIONS.map((r) => (
                          <option key={r.id} value={r.id}>{r.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="cbt-tool-field">
                      <label className="cbt-tool-label" htmlFor="age-relax-yrs">Extra Years (+)</label>
                      <input
                        id="age-relax-yrs"
                        type="number"
                        className="cbt-tool-input"
                        min={0}
                        max={30}
                        value={relaxationYears}
                        onChange={(e) => setRelaxationYears(Math.max(0, Math.min(30, parseInt(e.target.value || '0', 10))))}
                      />
                    </div>
                  </div>

                  <p style={{ fontSize: '0.75rem', color: '#64748b' }}>
                    * Always confirm exact cutoff dates and category relaxation rules from your official exam notification.
                  </p>
                </div>
              ) : (
                <p style={{ fontSize: '0.82rem', color: '#64748b' }}>
                  Turn on to instantly check if you are eligible for SSC, RRB, UPSC, IBPS, or custom age limits with category relaxation.
                </p>
              )}
            </div>
          </div>

          {/* RIGHT: Live Exact Result */}
          <div className="cbt-tool-stack">
            {errorMsg ? (
              <div className="cbt-tool-alert cbt-tool-alert--err" role="alert">
                <IconAlertTriangle size={18} className="cbt-tool-alert-icon" />
                <span>{errorMsg}</span>
              </div>
            ) : !result || !parsedDob || !parsedAsOn ? (
              <div className="cbt-tool-subpanel" style={{ textAlign: 'center', padding: 40 }}>
                <p style={{ fontSize: '0.92rem', color: '#64748b' }}>Select your Date of Birth and cutoff date to see your exact age.</p>
              </div>
            ) : (
              <>
                <div className="cbt-tool-age-hero">
                  <div className="cbt-tool-age-hero-label">Exact Age as on {formatDisplay(parsedAsOn)}</div>
                  <div className="cbt-tool-age-ymd">
                    <div className="cbt-tool-age-unit">
                      <div className="cbt-tool-age-num">{result.diff.years}</div>
                      <div className="cbt-tool-age-lbl">{result.diff.years === 1 ? 'Year' : 'Years'}</div>
                    </div>
                    <div className="cbt-tool-age-unit">
                      <div className="cbt-tool-age-num">{result.diff.months}</div>
                      <div className="cbt-tool-age-lbl">{result.diff.months === 1 ? 'Month' : 'Months'}</div>
                    </div>
                    <div className="cbt-tool-age-unit">
                      <div className="cbt-tool-age-num">{result.diff.days}</div>
                      <div className="cbt-tool-age-lbl">{result.diff.days === 1 ? 'Day' : 'Days'}</div>
                    </div>
                  </div>
                  <div className="cbt-tool-age-sub">
                    Born on <strong>{formatDisplay(parsedDob)}</strong> ({result.bornDay})
                  </div>
                </div>

                {/* Eligibility Result Card + Visual DOB Window Gauge */}
                {eligibility && (
                  <div
                    className={`cbt-tool-alert ${
                      eligibility.status === 'eligible'
                        ? 'cbt-tool-alert--ok'
                        : eligibility.status === 'underage'
                          ? 'cbt-tool-alert--warn'
                          : 'cbt-tool-alert--err'
                    }`}
                  >
                    <span className="cbt-tool-alert-icon">
                      {eligibility.status === 'eligible' ? (
                        <IconCheckCircle size={20} />
                      ) : eligibility.status === 'underage' ? (
                        <IconClock size={20} />
                      ) : (
                        <IconXCircle size={20} />
                      )}
                    </span>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1, minWidth: 0 }}>
                      <strong>
                        {eligibility.status === 'eligible'
                          ? 'Eligible — Within Official Age Limit'
                          : eligibility.status === 'underage'
                            ? 'Not Eligible Yet — Underage'
                            : 'Not Eligible — Above Upper Age Limit'}
                      </strong>
                      <span>{eligibility.detail}</span>
                      <div className="cbt-tool-range-viz">
                        <div className="cbt-tool-range-track">
                          <div className="cbt-tool-range-zone" />
                          <div
                            className="cbt-tool-range-marker"
                            style={{
                              left: `${eligibility.markerPct}%`,
                              backgroundColor:
                                eligibility.status === 'eligible'
                                  ? '#059669'
                                  : eligibility.status === 'underage'
                                    ? '#d97706'
                                    : '#dc2626',
                            }}
                            title={`Your DOB: ${formatDisplay(parsedDob)}`}
                          />
                        </div>
                        <div className="cbt-tool-range-labels">
                          <span>{formatDisplay(eligibility.earliestAllowedDob)}</span>
                          <span>Allowed Window ({minYears}y{minMonths > 0 ? ` ${minMonths}m` : ''}–{eligibility.effectiveMaxYears}y)</span>
                          <span>{formatDisplay(eligibility.latestAllowedDob)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Total Breakdown Tiles */}
                <div className="cbt-tool-stats-grid">
                  <div className="cbt-tool-stat-box">
                    <div className="cbt-tool-stat-value">{result.diff.totalMonths.toLocaleString('en-IN')}</div>
                    <div className="cbt-tool-stat-label">Total Months (+{result.diff.days}d)</div>
                  </div>
                  <div className="cbt-tool-stat-box">
                    <div className="cbt-tool-stat-value">{result.diff.totalWeeks.toLocaleString('en-IN')}</div>
                    <div className="cbt-tool-stat-label">Total Weeks (+{result.diff.remDaysAfterWeeks}d)</div>
                  </div>
                  <div className="cbt-tool-stat-box">
                    <div className="cbt-tool-stat-value">{result.diff.totalDays.toLocaleString('en-IN')}</div>
                    <div className="cbt-tool-stat-label">Total Days</div>
                  </div>
                  <div className="cbt-tool-stat-box">
                    <div className="cbt-tool-stat-value">{result.diff.totalHours.toLocaleString('en-IN')}</div>
                    <div className="cbt-tool-stat-label">Total Hours</div>
                  </div>
                  <div className="cbt-tool-stat-box">
                    <div className="cbt-tool-stat-value">{result.diff.totalMinutes.toLocaleString('en-IN')}</div>
                    <div className="cbt-tool-stat-label">Total Minutes</div>
                  </div>
                  <div className="cbt-tool-stat-box">
                    <div className="cbt-tool-stat-value">{result.diff.totalSeconds.toLocaleString('en-IN')}</div>
                    <div className="cbt-tool-stat-label">Total Seconds</div>
                  </div>
                </div>

                {/* Next Birthday Card */}
                <div className="cbt-tool-subpanel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <div className="cbt-tool-subpanel-title" style={{ marginBottom: 4 }}>
                        <span className="cbt-tool-subpanel-title-left">
                          <IconGift size={14} />
                          <span>Next Birthday Countdown</span>
                        </span>
                      </div>
                      {result.nextBday.isToday ? (
                        <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#047857' }}>
                          Happy {result.nextBday.turningAge}th Birthday!
                        </div>
                      ) : (
                        <div style={{ fontSize: '0.9rem', color: '#334155' }}>
                          Turning <strong>{result.nextBday.turningAge}</strong> on{' '}
                          <strong>{formatDisplay(result.nextBday.nextDate)}</strong> ({getWeekdayName(result.nextBday.nextDate)})
                        </div>
                      )}
                    </div>
                    <span className={`cbt-tool-badge ${result.nextBday.isToday ? 'cbt-tool-badge--ok' : 'cbt-tool-badge--info'}`} style={{ fontSize: '0.8rem', padding: '6px 12px' }}>
                      {result.nextBday.isToday
                        ? 'Today!'
                        : `${result.nextBday.monthsLeft}m ${result.nextBday.remDaysLeft}d (${result.nextBday.daysLeft}d)`}
                    </span>
                  </div>
                  {!result.nextBday.isToday && (
                    <div className="cbt-tool-size-track" style={{ height: 7 }}>
                      <div
                        className="cbt-tool-size-fill"
                        style={{
                          width: `${Math.max(4, Math.min(98, Math.round(((365 - Math.min(365, result.nextBday.daysLeft)) / 365) * 100)))}%`,
                          background: 'linear-gradient(90deg, #0044cc 0%, #38bdf8 100%)',
                        }}
                      />
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="cbt-tool-btn-row">
                  <button
                    type="button"
                    className={`cbt-tool-btn ${copied ? 'cbt-tool-btn--success' : 'cbt-tool-btn--primary'}`}
                    onClick={() => void handleCopySummary()}
                    style={{ flex: 1 }}
                  >
                    {copied ? <IconCheck size={16} /> : <IconCopy size={16} />}
                    <span>{copied ? 'Copied Summary!' : 'Copy Age Summary'}</span>
                  </button>
                  <button
                    type="button"
                    className="cbt-tool-btn cbt-tool-btn--secondary"
                    onClick={() => todayIso && setAsOnStr(todayIso)}
                  >
                    <IconRotateCcw size={15} />
                    <span>Reset to Today</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Age Milestones Timeline */}
      {result && (
        <section className="cbt-tool-card">
          <div className="cbt-tool-card-header">
            <h2 className="cbt-tool-card-title">Important Age Milestones</h2>
            <span className="cbt-tool-badge cbt-tool-badge--info">Relative to {parsedAsOn ? formatDisplay(parsedAsOn) : 'Cutoff'}</span>
          </div>
          <div className="cbt-tool-milestone-grid">
            {result.milestones.map((m) => (
              <div
                key={m.age}
                className={`cbt-tool-milestone${m.isPast ? ' is-past' : ''}${m.isNext ? ' is-next' : ''}`}
              >
                <div className="cbt-tool-milestone-top">
                  <span>{m.age} Years</span>
                  <span
                    className={`cbt-tool-badge ${
                      m.isToday ? 'cbt-tool-badge--ok' : m.isNext ? 'cbt-tool-badge--info' : m.isPast ? 'cbt-tool-badge--warn' : 'cbt-tool-badge--ok'
                    }`}
                    style={{ fontSize: '0.68rem', padding: '2px 7px' }}
                  >
                    {m.isToday ? 'Today' : m.isNext ? 'Next' : m.isPast ? 'Reached' : 'Upcoming'}
                  </span>
                </div>
                <div className="cbt-tool-milestone-date">
                  {formatDisplay(m.date)} • {getWeekdayName(m.date).slice(0, 3)}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Info & FAQ */}
      <section className="cbt-tool-info-grid">
        <div className="cbt-tool-info-box">
          <div className="cbt-tool-info-icon"><IconCalendar size={18} /></div>
          <h3>Exact Calendar Precision</h3>
          <p>Calculates exact leap years (29 Feb), varying month lengths (28/29/30/31), and UTC-safe day totals without timezone shifts.</p>
        </div>
        <div className="cbt-tool-info-box">
          <div className="cbt-tool-info-icon"><IconTarget size={18} /></div>
          <h3>Cutoff Date Presets</h3>
          <p>Instantly verify your age as on 01 January, 01 July, or 01 August — the most common cutoff dates in SSC, RRB, UPSC &amp; banking forms.</p>
        </div>
        <div className="cbt-tool-info-box">
          <div className="cbt-tool-info-icon"><IconSparkles size={18} /></div>
          <h3>Category Relaxation Ready</h3>
          <p>Check your effective upper age limit with standard relaxation presets for OBC (+3), SC/ST (+5), and PwBD (+10/+13/+15) categories.</p>
        </div>
      </section>

      <section className="cbt-tool-card">
        <div className="cbt-tool-card-header">
          <h2 className="cbt-tool-card-title">
            <IconShield size={18} />
            <span>Frequently Asked Questions</span>
          </h2>
        </div>
        <div className="cbt-tool-faq-list">
          <details className="cbt-tool-faq-item">
            <summary>How is age calculated for SSC, RRB, and UPSC exams?</summary>
            <div className="cbt-tool-faq-body">
              Official notifications mention a specific cutoff date (for example, 01 January or 01 August of the exam year). Set that date in &ldquo;Age As On&rdquo; to see your exact completed years, months, and days along with the valid DOB window.
            </div>
          </details>
          <details className="cbt-tool-faq-item">
            <summary>Does this calculator handle leap year birthdays (29 February)?</summary>
            <div className="cbt-tool-faq-body">
              Yes. It accounts for exact calendar leap years using UTC date math. In non-leap years, birthday countdowns and milestones safely use 28 February.
            </div>
          </details>
          <details className="cbt-tool-faq-item">
            <summary>Are the exam age presets guaranteed to match the latest notification?</summary>
            <div className="cbt-tool-faq-body">
              Presets are indicative for quick checking. Individual posts within the same exam can have different upper age limits (e.g., 27, 30, or 32 years). Always verify with the official notification PDF.
            </div>
          </details>
        </div>
      </section>
    </>
  );
}
