'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { IconCalendar } from '../_components/ToolIcons';

type DateTab = 'diff' | 'add' | 'salary';

const MS_DAY = 86_400_000;
const parseIso = (s: string): Date | null => {
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
};
const fmtDate = (d: Date) =>
  d.toLocaleDateString('en-IN', { timeZone: 'UTC', weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

export default function DateCalculatorClient() {
  const [tab, setTab] = useState<DateTab>('diff');

  // Date diff
  const [startStr, setStartStr] = useState('2026-01-01');
  const [endStr, setEndStr] = useState('2027-01-02');

  // Add / subtract
  const [baseStr, setBaseStr] = useState('2027-01-02');
  const [op, setOp] = useState<'add' | 'sub'>('add');
  const [addDays, setAddDays] = useState(90);

  // Govt CPC Salary Estimator
  const [basicPay, setBasicPay] = useState(44900); // Level 7 (SSC CGL ASO/Inspector)
  const [daPct, setDaPct] = useState(55);
  const [hraPct, setHraPct] = useState(30); // X city
  const [taAmt, setTaAmt] = useState(3600);
  const [npsPct, setNpsPct] = useState(10);
  const [otherDed, setOtherDed] = useState(250);

  useEffect(() => {
    const now = new Date();
    const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    setEndStr(iso);
    setBaseStr(iso);
  }, []);

  const diffInfo = useMemo(() => {
    const a = parseIso(startStr);
    const b = parseIso(endStr);
    if (!a || !b) return null;
    const s = a <= b ? a : b;
    const e = a <= b ? b : a;
    const totalDays = Math.round((e.getTime() - s.getTime()) / MS_DAY);
    let workingMonFri = 0;
    let workingMonSat = 0;
    if (totalDays <= 10000) {
      for (let t = s.getTime(); t <= e.getTime(); t += MS_DAY) {
        const dow = new Date(t).getUTCDay();
        if (dow !== 0) workingMonSat++;
        if (dow !== 0 && dow !== 6) workingMonFri++;
      }
    }
    return { totalDays, weeks: Math.floor(totalDays / 7), remDays: totalDays % 7, hours: totalDays * 24, workingMonFri, workingMonSat };
  }, [startStr, endStr]);

  const addResult = useMemo(() => {
    const base = parseIso(baseStr);
    if (!base) return null;
    const delta = (op === 'add' ? 1 : -1) * Math.round(addDays) * MS_DAY;
    return new Date(base.getTime() + delta);
  }, [baseStr, op, addDays]);

  const daAmt = basicPay * (daPct / 100);
  const hraAmt = basicPay * (hraPct / 100);
  const daOnTa = taAmt * (daPct / 100);
  const gross = basicPay + daAmt + hraAmt + taAmt + daOnTa;
  const npsDed = (basicPay + daAmt) * (npsPct / 100);
  const totalDed = npsDed + otherDed;
  const inHand = Math.max(0, gross - totalDed);

  return (
    <section className="cbt-tool-card">
      <div className="cbt-tool-card-header">
        <h2 className="cbt-tool-card-title"><IconCalendar size={18} /><span>Date Difference, Days &amp; Govt Salary Calculator</span></h2>
      </div>

      <div className="cbt-tool-preset-bar" style={{ marginBottom: 16 }}>
        <button type="button" className={`cbt-tool-chip${tab === 'diff' ? ' is-active' : ''}`} onClick={() => setTab('diff')}>Date Difference</button>
        <button type="button" className={`cbt-tool-chip${tab === 'add' ? ' is-active' : ''}`} onClick={() => setTab('add')}>Add / Subtract Days</button>
        <button type="button" className={`cbt-tool-chip${tab === 'salary' ? ' is-active' : ''}`} onClick={() => setTab('salary')}>7th CPC Salary Estimator</button>
      </div>

      {tab === 'diff' && (
        <div className="cbt-tool-stack" style={{ gap: 14 }}>
          <div className="cbt-tool-subpanel">
            <div className="cbt-tool-row-2">
              <div className="cbt-tool-field"><label className="cbt-tool-label">Start Date</label><input type="date" className="cbt-tool-input" value={startStr} onChange={(e) => setStartStr(e.target.value)} /></div>
              <div className="cbt-tool-field"><label className="cbt-tool-label">End Date</label><input type="date" className="cbt-tool-input" value={endStr} onChange={(e) => setEndStr(e.target.value)} /></div>
            </div>
          </div>
          {diffInfo && (
            <div className="cbt-tool-stats-grid">
              <div className="cbt-tool-stat-box cbt-tool-stat-box--highlight"><div className="cbt-tool-stat-value">{diffInfo.totalDays.toLocaleString('en-IN')}</div><div className="cbt-tool-stat-label">Total Days</div></div>
              <div className="cbt-tool-stat-box"><div className="cbt-tool-stat-value">{diffInfo.weeks}w {diffInfo.remDays}d</div><div className="cbt-tool-stat-label">Weeks &amp; Days</div></div>
              <div className="cbt-tool-stat-box"><div className="cbt-tool-stat-value">{diffInfo.hours.toLocaleString('en-IN')}</div><div className="cbt-tool-stat-label">Total Hours</div></div>
              {diffInfo.totalDays <= 10000 && (
                <>
                  <div className="cbt-tool-stat-box cbt-tool-stat-box--success"><div className="cbt-tool-stat-value">{diffInfo.workingMonFri.toLocaleString('en-IN')}</div><div className="cbt-tool-stat-label">Working Days (Mon–Fri)</div></div>
                  <div className="cbt-tool-stat-box"><div className="cbt-tool-stat-value">{diffInfo.workingMonSat.toLocaleString('en-IN')}</div><div className="cbt-tool-stat-label">Working Days (Mon–Sat)</div></div>
                  <div className="cbt-tool-stat-box"><div className="cbt-tool-stat-value">{(diffInfo.totalDays / 365.25).toFixed(2)}</div><div className="cbt-tool-stat-label">Approx. Years</div></div>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'add' && (
        <div className="cbt-tool-stack" style={{ gap: 14 }}>
          <div className="cbt-tool-subpanel">
            <div className="cbt-tool-row-3">
              <div className="cbt-tool-field"><label className="cbt-tool-label">Base Date</label><input type="date" className="cbt-tool-input" value={baseStr} onChange={(e) => setBaseStr(e.target.value)} /></div>
              <div className="cbt-tool-field">
                <label className="cbt-tool-label">Operation</label>
                <select className="cbt-tool-select" value={op} onChange={(e) => setOp(e.target.value as 'add' | 'sub')}>
                  <option value="add">Add (+)</option>
                  <option value="sub">Subtract (−)</option>
                </select>
              </div>
              <div className="cbt-tool-field"><label className="cbt-tool-label">Number of Days</label><input type="number" className="cbt-tool-input" min={0} max={36500} value={addDays} onChange={(e) => setAddDays(Number(e.target.value) || 0)} /></div>
            </div>
          </div>
          {addResult && (
            <div className="cbt-tool-stat-box cbt-tool-stat-box--highlight">
              <div className="cbt-tool-stat-value">{fmtDate(addResult)}</div>
              <div className="cbt-tool-stat-label">Resulting Date ({op === 'add' ? '+' : '−'}{addDays} days)</div>
            </div>
          )}
        </div>
      )}

      {tab === 'salary' && (
        <div className="cbt-tool-stack" style={{ gap: 14 }}>
          <div className="cbt-tool-preset-bar" style={{ marginBottom: 0 }}>
            {[
              { label: 'Level 1 (₹18,000)', b: 18000, ta: 1350 },
              { label: 'Level 2 (₹19,900)', b: 19900, ta: 1350 },
              { label: 'Level 4 (₹25,500)', b: 25500, ta: 1800 },
              { label: 'Level 6 (₹35,400)', b: 35400, ta: 3600 },
              { label: 'Level 7 (₹44,900)', b: 44900, ta: 3600 },
              { label: 'Level 10 (₹56,100)', b: 56100, ta: 7200 },
            ].map((lv) => (
              <button key={lv.label} type="button" className={`cbt-tool-chip${basicPay === lv.b ? ' is-active' : ''}`} onClick={() => { setBasicPay(lv.b); setTaAmt(lv.ta); }}>
                {lv.label}
              </button>
            ))}
          </div>

          <div className="cbt-tool-subpanel">
            <div className="cbt-tool-row-3">
              <div className="cbt-tool-field"><label className="cbt-tool-label">Basic Pay (₹)</label><input type="number" className="cbt-tool-input" value={basicPay} onChange={(e) => setBasicPay(Number(e.target.value) || 0)} /></div>
              <div className="cbt-tool-field"><label className="cbt-tool-label">DA (%)</label><input type="number" className="cbt-tool-input" value={daPct} onChange={(e) => setDaPct(Number(e.target.value) || 0)} /></div>
              <div className="cbt-tool-field">
                <label className="cbt-tool-label">HRA City Class</label>
                <select className="cbt-tool-select" value={hraPct} onChange={(e) => setHraPct(Number(e.target.value))}>
                  <option value={30}>X City (30%)</option>
                  <option value={20}>Y City (20%)</option>
                  <option value={10}>Z City (10%)</option>
                  <option value={0}>No HRA (0%)</option>
                </select>
              </div>
              <div className="cbt-tool-field"><label className="cbt-tool-label">TA Base (₹)</label><input type="number" className="cbt-tool-input" value={taAmt} onChange={(e) => setTaAmt(Number(e.target.value) || 0)} /></div>
              <div className="cbt-tool-field"><label className="cbt-tool-label">NPS (%)</label><input type="number" className="cbt-tool-input" value={npsPct} onChange={(e) => setNpsPct(Number(e.target.value) || 0)} /></div>
              <div className="cbt-tool-field"><label className="cbt-tool-label">Other Deductions (₹)</label><input type="number" className="cbt-tool-input" value={otherDed} onChange={(e) => setOtherDed(Number(e.target.value) || 0)} /></div>
            </div>
          </div>

          <div className="cbt-tool-compare-grid">
            <div className="cbt-tool-stat-box cbt-tool-stat-box--highlight"><div className="cbt-tool-stat-value">{inr(gross)}</div><div className="cbt-tool-stat-label">Est. Gross Salary</div></div>
            <div className="cbt-tool-stat-box"><div className="cbt-tool-stat-value">{inr(totalDed)}</div><div className="cbt-tool-stat-label">Total Deductions</div></div>
            <div className="cbt-tool-stat-box cbt-tool-stat-box--success"><div className="cbt-tool-stat-value">{inr(inHand)}</div><div className="cbt-tool-stat-label">Est. In-Hand / Month</div></div>
          </div>
          <div className="cbt-tool-meta-list" style={{ justifyContent: 'center' }}>
            <span>Basic: <strong>{inr(basicPay)}</strong></span>
            <span>DA: <strong>{inr(daAmt)}</strong></span>
            <span>HRA: <strong>{inr(hraAmt)}</strong></span>
            <span>TA+DA: <strong>{inr(taAmt + daOnTa)}</strong></span>
            <span>NPS: <strong>−{inr(npsDed)}</strong></span>
          </div>
        </div>
      )}
    </section>
  );
}
