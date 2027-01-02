'use client';

import React, { useState } from 'react';
import { IconPercent } from '../_components/ToolIcons';

type PctTab = 'basic' | 'marks' | 'cgpa' | 'discount';

export default function PercentageCalculatorClient() {
  const [tab, setTab] = useState<PctTab>('marks');

  // Basic %
  const [x1, setX1] = useState(25);
  const [y1, setY1] = useState(200);
  const [x2, setX2] = useState(45);
  const [y2, setY2] = useState(60);
  const [fromVal, setFromVal] = useState(100);
  const [toVal, setToVal] = useState(135);

  // Exam Marks & Negative Marking
  const [totalQ, setTotalQ] = useState(100);
  const [rightQ, setRightQ] = useState(72);
  const [wrongQ, setWrongQ] = useState(18);
  const [posMark, setPosMark] = useState(2);
  const [negMark, setNegMark] = useState(0.5);

  // CGPA ↔ Percentage
  const [cgpa, setCgpa] = useState(8.4);
  const [mult, setMult] = useState(9.5);
  const [pctIn, setPctIn] = useState(79.8);

  // Discount
  const [origPrice, setOrigPrice] = useState(2500);
  const [discPct, setDiscPct] = useState(20);
  const [extraTax, setExtraTax] = useState(0);

  // Computed
  const resOf = (x1 / 100) * y1;
  const resIsPct = y2 !== 0 ? (x2 / y2) * 100 : 0;
  const resChange = fromVal !== 0 ? ((toVal - fromVal) / fromVal) * 100 : 0;

  const attempted = rightQ + wrongQ;
  const unattempted = Math.max(0, totalQ - attempted);
  const maxMarks = totalQ * posMark;
  const positiveTotal = rightQ * posMark;
  const negativeTotal = wrongQ * negMark;
  const netMarks = positiveTotal - negativeTotal;
  const scorePct = maxMarks > 0 ? (netMarks / maxMarks) * 100 : 0;
  const accuracy = attempted > 0 ? (rightQ / attempted) * 100 : 0;

  const discAmt = origPrice * (discPct / 100);
  const afterDisc = origPrice - discAmt;
  const taxAmt = afterDisc * (extraTax / 100);
  const finalPrice = afterDisc + taxAmt;

  return (
    <section className="cbt-tool-card">
      <div className="cbt-tool-card-header">
        <h2 className="cbt-tool-card-title"><IconPercent size={18} /><span>Percentage, Exam Marks, CGPA &amp; Discount</span></h2>
      </div>

      <div className="cbt-tool-preset-bar" style={{ marginBottom: 18 }}>
        <button type="button" className={`cbt-tool-chip${tab === 'marks' ? ' is-active' : ''}`} onClick={() => setTab('marks')}>Exam Marks &amp; Negative Marking</button>
        <button type="button" className={`cbt-tool-chip${tab === 'basic' ? ' is-active' : ''}`} onClick={() => setTab('basic')}>Basic Percentage</button>
        <button type="button" className={`cbt-tool-chip${tab === 'cgpa' ? ' is-active' : ''}`} onClick={() => setTab('cgpa')}>CGPA ↔ Percentage</button>
        <button type="button" className={`cbt-tool-chip${tab === 'discount' ? ' is-active' : ''}`} onClick={() => setTab('discount')}>Discount Calculator</button>
      </div>

      {tab === 'marks' && (
        <div className="cbt-tool-stack" style={{ gap: 16 }}>
          <div className="cbt-tool-preset-bar" style={{ marginBottom: 0 }}>
            {[
              { label: 'SSC (+2 / -0.5)', p: 2, n: 0.5 },
              { label: 'SSC MTS / GD (+3 / -1)', p: 3, n: 1 },
              { label: 'RRB (+1 / -0.33)', p: 1, n: 0.3333 },
              { label: 'IBPS / SBI (+1 / -0.25)', p: 1, n: 0.25 },
              { label: 'NEET / JEE (+4 / -1)', p: 4, n: 1 },
            ].map((sc) => (
              <button key={sc.label} type="button" className={`cbt-tool-chip${posMark === sc.p && Math.abs(negMark - sc.n) < 0.01 ? ' is-active' : ''}`} onClick={() => { setPosMark(sc.p); setNegMark(sc.n); }}>
                {sc.label}
              </button>
            ))}
          </div>

          <div className="cbt-tool-subpanel">
            <div className="cbt-tool-row-3">
              <div className="cbt-tool-field"><label className="cbt-tool-label">Total Questions</label><input type="number" className="cbt-tool-input" value={totalQ} onChange={(e) => setTotalQ(Number(e.target.value) || 0)} /></div>
              <div className="cbt-tool-field"><label className="cbt-tool-label">Correct Answers</label><input type="number" className="cbt-tool-input" value={rightQ} onChange={(e) => setRightQ(Number(e.target.value) || 0)} /></div>
              <div className="cbt-tool-field"><label className="cbt-tool-label">Wrong Answers</label><input type="number" className="cbt-tool-input" value={wrongQ} onChange={(e) => setWrongQ(Number(e.target.value) || 0)} /></div>
            </div>
            <div className="cbt-tool-row-2" style={{ marginTop: 12 }}>
              <div className="cbt-tool-field"><label className="cbt-tool-label">Marks per Right (+)</label><input type="number" step="0.25" className="cbt-tool-input" value={posMark} onChange={(e) => setPosMark(Number(e.target.value) || 0)} /></div>
              <div className="cbt-tool-field"><label className="cbt-tool-label">Negative per Wrong (−)</label><input type="number" step="0.01" className="cbt-tool-input" value={negMark} onChange={(e) => setNegMark(Number(e.target.value) || 0)} /></div>
            </div>
          </div>

          <div className="cbt-tool-compare-grid">
            <div className="cbt-tool-stat-box cbt-tool-stat-box--highlight">
              <div className="cbt-tool-stat-value">{netMarks.toFixed(2)} / {maxMarks.toFixed(0)}</div>
              <div className="cbt-tool-stat-label">Net Raw Score</div>
            </div>
            <div className="cbt-tool-stat-box cbt-tool-stat-box--success">
              <div className="cbt-tool-stat-value">{scorePct.toFixed(2)}%</div>
              <div className="cbt-tool-stat-label">Score Percentage</div>
            </div>
            <div className="cbt-tool-stat-box">
              <div className="cbt-tool-stat-value">{accuracy.toFixed(1)}%</div>
              <div className="cbt-tool-stat-label">Accuracy ({attempted} Attempted)</div>
            </div>
          </div>
          <div className="cbt-tool-meta-list" style={{ justifyContent: 'center' }}>
            <span>Positive: <strong style={{ color: '#059669' }}>+{positiveTotal.toFixed(2)}</strong></span>
            <span>Negative: <strong style={{ color: '#dc2626' }}>−{negativeTotal.toFixed(2)}</strong></span>
            <span>Unattempted: <strong>{unattempted}</strong></span>
          </div>
        </div>
      )}

      {tab === 'basic' && (
        <div className="cbt-tool-stack" style={{ gap: 14 }}>
          <div className="cbt-tool-subpanel">
            <div className="cbt-tool-subpanel-title">What is X% of Y?</div>
            <div className="cbt-tool-row-3">
              <div className="cbt-tool-field"><label className="cbt-tool-label">X (%)</label><input type="number" className="cbt-tool-input" value={x1} onChange={(e) => setX1(Number(e.target.value) || 0)} /></div>
              <div className="cbt-tool-field"><label className="cbt-tool-label">Y (Value)</label><input type="number" className="cbt-tool-input" value={y1} onChange={(e) => setY1(Number(e.target.value) || 0)} /></div>
              <div className="cbt-tool-kv-card"><div className="cbt-tool-kv-label">Result</div><div className="cbt-tool-kv-value">{resOf.toFixed(4).replace(/\.?0+$/, '')}</div></div>
            </div>
          </div>

          <div className="cbt-tool-subpanel">
            <div className="cbt-tool-subpanel-title">X is what % of Y?</div>
            <div className="cbt-tool-row-3">
              <div className="cbt-tool-field"><label className="cbt-tool-label">X (Part)</label><input type="number" className="cbt-tool-input" value={x2} onChange={(e) => setX2(Number(e.target.value) || 0)} /></div>
              <div className="cbt-tool-field"><label className="cbt-tool-label">Y (Total)</label><input type="number" className="cbt-tool-input" value={y2} onChange={(e) => setY2(Number(e.target.value) || 0)} /></div>
              <div className="cbt-tool-kv-card"><div className="cbt-tool-kv-label">Percentage</div><div className="cbt-tool-kv-value">{resIsPct.toFixed(2)}%</div></div>
            </div>
          </div>

          <div className="cbt-tool-subpanel">
            <div className="cbt-tool-subpanel-title">Percentage Increase / Decrease</div>
            <div className="cbt-tool-row-3">
              <div className="cbt-tool-field"><label className="cbt-tool-label">From</label><input type="number" className="cbt-tool-input" value={fromVal} onChange={(e) => setFromVal(Number(e.target.value) || 0)} /></div>
              <div className="cbt-tool-field"><label className="cbt-tool-label">To</label><input type="number" className="cbt-tool-input" value={toVal} onChange={(e) => setToVal(Number(e.target.value) || 0)} /></div>
              <div className="cbt-tool-kv-card"><div className="cbt-tool-kv-label">Change</div><div className="cbt-tool-kv-value" style={{ color: resChange >= 0 ? '#059669' : '#dc2626' }}>{resChange >= 0 ? '+' : ''}{resChange.toFixed(2)}%</div></div>
            </div>
          </div>
        </div>
      )}

      {tab === 'cgpa' && (
        <div className="cbt-tool-grid-2-eq">
          <div className="cbt-tool-subpanel">
            <div className="cbt-tool-subpanel-title">CGPA → Percentage</div>
            <div className="cbt-tool-stack" style={{ gap: 12 }}>
              <div className="cbt-tool-row-2">
                <div className="cbt-tool-field"><label className="cbt-tool-label">CGPA</label><input type="number" step="0.01" className="cbt-tool-input" value={cgpa} onChange={(e) => setCgpa(Number(e.target.value) || 0)} /></div>
                <div className="cbt-tool-field"><label className="cbt-tool-label">Multiplier (CBSE=9.5)</label><input type="number" step="0.1" className="cbt-tool-input" value={mult} onChange={(e) => setMult(Number(e.target.value) || 9.5)} /></div>
              </div>
              <div className="cbt-tool-stat-box cbt-tool-stat-box--highlight">
                <div className="cbt-tool-stat-value">{(cgpa * mult).toFixed(2)}%</div>
                <div className="cbt-tool-stat-label">Converted Percentage</div>
              </div>
            </div>
          </div>

          <div className="cbt-tool-subpanel">
            <div className="cbt-tool-subpanel-title">Percentage → CGPA</div>
            <div className="cbt-tool-stack" style={{ gap: 12 }}>
              <div className="cbt-tool-field"><label className="cbt-tool-label">Percentage (%)</label><input type="number" step="0.1" className="cbt-tool-input" value={pctIn} onChange={(e) => setPctIn(Number(e.target.value) || 0)} /></div>
              <div className="cbt-tool-stat-box cbt-tool-stat-box--success">
                <div className="cbt-tool-stat-value">{mult > 0 ? (pctIn / mult).toFixed(2) : '0.00'}</div>
                <div className="cbt-tool-stat-label">Approx. CGPA (÷ {mult})</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'discount' && (
        <div className="cbt-tool-stack" style={{ gap: 14 }}>
          <div className="cbt-tool-subpanel">
            <div className="cbt-tool-row-3">
              <div className="cbt-tool-field"><label className="cbt-tool-label">Original Price (₹)</label><input type="number" className="cbt-tool-input" value={origPrice} onChange={(e) => setOrigPrice(Number(e.target.value) || 0)} /></div>
              <div className="cbt-tool-field"><label className="cbt-tool-label">Discount (%)</label><input type="number" className="cbt-tool-input" value={discPct} onChange={(e) => setDiscPct(Number(e.target.value) || 0)} /></div>
              <div className="cbt-tool-field"><label className="cbt-tool-label">Extra Tax / GST (%)</label><input type="number" className="cbt-tool-input" value={extraTax} onChange={(e) => setExtraTax(Number(e.target.value) || 0)} /></div>
            </div>
          </div>
          <div className="cbt-tool-compare-grid">
            <div className="cbt-tool-stat-box cbt-tool-stat-box--success"><div className="cbt-tool-stat-value">₹{finalPrice.toFixed(2)}</div><div className="cbt-tool-stat-label">Final Price</div></div>
            <div className="cbt-tool-stat-box cbt-tool-stat-box--highlight"><div className="cbt-tool-stat-value">₹{discAmt.toFixed(2)}</div><div className="cbt-tool-stat-label">You Save</div></div>
            <div className="cbt-tool-stat-box"><div className="cbt-tool-stat-value">₹{taxAmt.toFixed(2)}</div><div className="cbt-tool-stat-label">Tax Added</div></div>
          </div>
        </div>
      )}
    </section>
  );
}
