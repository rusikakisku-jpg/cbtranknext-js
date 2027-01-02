'use client';

import React, { useMemo, useState } from 'react';
import { IconDollar } from '../_components/ToolIcons';

type FinTab = 'emi' | 'sip' | 'interest' | 'gst';

const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const inr2 = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function EmiCalculatorClient() {
  const [tab, setTab] = useState<FinTab>('emi');

  // EMI
  const [loan, setLoan] = useState(500000);
  const [rate, setRate] = useState(9.5);
  const [years, setYears] = useState(5);

  // SIP / Lumpsum
  const [sipMode, setSipMode] = useState<'sip' | 'lumpsum'>('sip');
  const [invest, setInvest] = useState(5000);
  const [sipRate, setSipRate] = useState(12);
  const [sipYears, setSipYears] = useState(10);

  // SI / CI
  const [principal, setPrincipal] = useState(100000);
  const [intRate, setIntRate] = useState(8);
  const [intYears, setIntYears] = useState(3);
  const [compoundFreq, setCompoundFreq] = useState(1);

  // GST
  const [gstMode, setGstMode] = useState<'exclusive' | 'inclusive'>('exclusive');
  const [gstAmt, setGstAmt] = useState(10000);
  const [gstRate, setGstRate] = useState(18);

  const emiData = useMemo(() => {
    const n = Math.max(1, Math.round(years * 12));
    const r = rate / 12 / 100;
    const emi = r === 0 ? loan / n : (loan * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const total = emi * n;
    const totalInterest = Math.max(0, total - loan);

    // Year-by-year amortization summary
    let bal = loan;
    const rows: Array<{ year: number; principal: number; interest: number; balance: number }> = [];
    for (let y = 1; y <= Math.ceil(n / 12); y++) {
      let yp = 0;
      let yi = 0;
      const mCount = Math.min(12, n - (y - 1) * 12);
      for (let m = 0; m < mCount; m++) {
        const mi = bal * r;
        const mp = Math.min(bal, emi - mi);
        yi += mi;
        yp += mp;
        bal = Math.max(0, bal - mp);
      }
      rows.push({ year: y, principal: yp, interest: yi, balance: bal });
    }
    return { emi, total, totalInterest, rows };
  }, [loan, rate, years]);

  const sipData = useMemo(() => {
    if (sipMode === 'lumpsum') {
      const total = invest * Math.pow(1 + sipRate / 100, sipYears);
      return { invested: invest, gain: total - invest, total };
    }
    const n = Math.max(1, Math.round(sipYears * 12));
    const r = sipRate / 12 / 100;
    const total = r === 0 ? invest * n : invest * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
    const invested = invest * n;
    return { invested, gain: total - invested, total };
  }, [sipMode, invest, sipRate, sipYears]);

  const siTotal = principal + (principal * intRate * intYears) / 100;
  const ciTotal = principal * Math.pow(1 + intRate / (100 * compoundFreq), compoundFreq * intYears);

  const gstBase = gstMode === 'exclusive' ? gstAmt : gstAmt / (1 + gstRate / 100);
  const gstTax = gstMode === 'exclusive' ? gstAmt * (gstRate / 100) : gstAmt - gstBase;
  const gstFinal = gstMode === 'exclusive' ? gstAmt + gstTax : gstAmt;

  return (
    <section className="cbt-tool-card">
      <div className="cbt-tool-card-header">
        <h2 className="cbt-tool-card-title"><IconDollar size={18} /><span>EMI, SIP, Interest &amp; GST Calculators</span></h2>
      </div>

      <div className="cbt-tool-preset-bar" style={{ marginBottom: 18 }}>
        <button type="button" className={`cbt-tool-chip${tab === 'emi' ? ' is-active' : ''}`} onClick={() => setTab('emi')}>Loan EMI</button>
        <button type="button" className={`cbt-tool-chip${tab === 'sip' ? ' is-active' : ''}`} onClick={() => setTab('sip')}>SIP / Lumpsum</button>
        <button type="button" className={`cbt-tool-chip${tab === 'interest' ? ' is-active' : ''}`} onClick={() => setTab('interest')}>SI / CI Interest</button>
        <button type="button" className={`cbt-tool-chip${tab === 'gst' ? ' is-active' : ''}`} onClick={() => setTab('gst')}>GST Calculator</button>
      </div>

      {tab === 'emi' && (
        <div className="cbt-tool-stack" style={{ gap: 16 }}>
          <div className="cbt-tool-subpanel">
            <div className="cbt-tool-row-3">
              <div className="cbt-tool-field"><label className="cbt-tool-label">Loan Amount (₹)</label><input type="number" className="cbt-tool-input" value={loan} min={1000} onChange={(e) => setLoan(Number(e.target.value) || 0)} /></div>
              <div className="cbt-tool-field"><label className="cbt-tool-label">Interest Rate (% p.a.)</label><input type="number" step="0.1" className="cbt-tool-input" value={rate} min={0} max={50} onChange={(e) => setRate(Number(e.target.value) || 0)} /></div>
              <div className="cbt-tool-field"><label className="cbt-tool-label">Tenure (Years)</label><input type="number" step="0.5" className="cbt-tool-input" value={years} min={0.5} max={40} onChange={(e) => setYears(Number(e.target.value) || 1)} /></div>
            </div>
          </div>

          <div className="cbt-tool-compare-grid">
            <div className="cbt-tool-stat-box cbt-tool-stat-box--highlight"><div className="cbt-tool-stat-value">{inr(emiData.emi)}</div><div className="cbt-tool-stat-label">Monthly EMI</div></div>
            <div className="cbt-tool-stat-box"><div className="cbt-tool-stat-value">{inr(emiData.totalInterest)}</div><div className="cbt-tool-stat-label">Total Interest</div></div>
            <div className="cbt-tool-stat-box cbt-tool-stat-box--success"><div className="cbt-tool-stat-value">{inr(emiData.total)}</div><div className="cbt-tool-stat-label">Total Payable</div></div>
          </div>

          <div className="cbt-tool-table-wrap">
            <table className="cbt-tool-table">
              <thead><tr><th>Year</th><th>Principal Paid</th><th>Interest Paid</th><th>Remaining Balance</th></tr></thead>
              <tbody>
                {emiData.rows.slice(0, 15).map((r) => (
                  <tr key={r.year}>
                    <td><strong>Year {r.year}</strong></td>
                    <td>{inr(r.principal)}</td>
                    <td>{inr(r.interest)}</td>
                    <td>{inr(r.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'sip' && (
        <div className="cbt-tool-stack" style={{ gap: 16 }}>
          <div className="cbt-tool-tabs" style={{ width: '100%', maxWidth: 320, display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
            <button type="button" className={`cbt-tool-tab${sipMode === 'sip' ? ' is-active' : ''}`} onClick={() => setSipMode('sip')}>Monthly SIP</button>
            <button type="button" className={`cbt-tool-tab${sipMode === 'lumpsum' ? ' is-active' : ''}`} onClick={() => setSipMode('lumpsum')}>Lumpsum</button>
          </div>
          <div className="cbt-tool-subpanel">
            <div className="cbt-tool-row-3">
              <div className="cbt-tool-field"><label className="cbt-tool-label">{sipMode === 'sip' ? 'Monthly Investment (₹)' : 'One-Time Amount (₹)'}</label><input type="number" className="cbt-tool-input" value={invest} onChange={(e) => setInvest(Number(e.target.value) || 0)} /></div>
              <div className="cbt-tool-field"><label className="cbt-tool-label">Expected Return (% p.a.)</label><input type="number" step="0.5" className="cbt-tool-input" value={sipRate} onChange={(e) => setSipRate(Number(e.target.value) || 0)} /></div>
              <div className="cbt-tool-field"><label className="cbt-tool-label">Time Period (Years)</label><input type="number" className="cbt-tool-input" value={sipYears} min={1} max={50} onChange={(e) => setSipYears(Number(e.target.value) || 1)} /></div>
            </div>
          </div>
          <div className="cbt-tool-compare-grid">
            <div className="cbt-tool-stat-box"><div className="cbt-tool-stat-value">{inr(sipData.invested)}</div><div className="cbt-tool-stat-label">Total Invested</div></div>
            <div className="cbt-tool-stat-box cbt-tool-stat-box--highlight"><div className="cbt-tool-stat-value">{inr(sipData.gain)}</div><div className="cbt-tool-stat-label">Estimated Returns</div></div>
            <div className="cbt-tool-stat-box cbt-tool-stat-box--success"><div className="cbt-tool-stat-value">{inr(sipData.total)}</div><div className="cbt-tool-stat-label">Total Value</div></div>
          </div>
        </div>
      )}

      {tab === 'interest' && (
        <div className="cbt-tool-stack" style={{ gap: 16 }}>
          <div className="cbt-tool-subpanel">
            <div className="cbt-tool-row-2">
              <div className="cbt-tool-field"><label className="cbt-tool-label">Principal (₹)</label><input type="number" className="cbt-tool-input" value={principal} onChange={(e) => setPrincipal(Number(e.target.value) || 0)} /></div>
              <div className="cbt-tool-field"><label className="cbt-tool-label">Annual Rate (%)</label><input type="number" step="0.1" className="cbt-tool-input" value={intRate} onChange={(e) => setIntRate(Number(e.target.value) || 0)} /></div>
              <div className="cbt-tool-field"><label className="cbt-tool-label">Time (Years)</label><input type="number" step="0.5" className="cbt-tool-input" value={intYears} onChange={(e) => setIntYears(Number(e.target.value) || 0)} /></div>
              <div className="cbt-tool-field">
                <label className="cbt-tool-label">CI Compounding</label>
                <select className="cbt-tool-select" value={compoundFreq} onChange={(e) => setCompoundFreq(Number(e.target.value))}>
                  <option value={1}>Yearly</option>
                  <option value={2}>Half-Yearly</option>
                  <option value={4}>Quarterly</option>
                  <option value={12}>Monthly</option>
                </select>
              </div>
            </div>
          </div>
          <div className="cbt-tool-grid-2-eq">
            <div className="cbt-tool-stat-box">
              <div className="cbt-tool-stat-value">{inr(siTotal)}</div>
              <div className="cbt-tool-stat-label">Simple Interest Total (Int: {inr(siTotal - principal)})</div>
            </div>
            <div className="cbt-tool-stat-box cbt-tool-stat-box--success">
              <div className="cbt-tool-stat-value">{inr(ciTotal)}</div>
              <div className="cbt-tool-stat-label">Compound Interest Total (Int: {inr(ciTotal - principal)})</div>
            </div>
          </div>
        </div>
      )}

      {tab === 'gst' && (
        <div className="cbt-tool-stack" style={{ gap: 16 }}>
          <div className="cbt-tool-tabs" style={{ width: '100%', maxWidth: 340, display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
            <button type="button" className={`cbt-tool-tab${gstMode === 'exclusive' ? ' is-active' : ''}`} onClick={() => setGstMode('exclusive')}>Add GST (+)</button>
            <button type="button" className={`cbt-tool-tab${gstMode === 'inclusive' ? ' is-active' : ''}`} onClick={() => setGstMode('inclusive')}>Remove GST (−)</button>
          </div>
          <div className="cbt-tool-subpanel">
            <div className="cbt-tool-row-2">
              <div className="cbt-tool-field"><label className="cbt-tool-label">Amount (₹)</label><input type="number" className="cbt-tool-input" value={gstAmt} onChange={(e) => setGstAmt(Number(e.target.value) || 0)} /></div>
              <div className="cbt-tool-field">
                <span className="cbt-tool-label">GST Rate (%)</span>
                <div className="cbt-tool-preset-bar" style={{ marginBottom: 0 }}>
                  {[5, 12, 18, 28].map((r) => (
                    <button key={r} type="button" className={`cbt-tool-chip${gstRate === r ? ' is-active' : ''}`} onClick={() => setGstRate(r)}>{r}%</button>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className="cbt-tool-compare-grid">
            <div className="cbt-tool-stat-box"><div className="cbt-tool-stat-value">{inr2(gstBase)}</div><div className="cbt-tool-stat-label">Net Amount (Excl. GST)</div></div>
            <div className="cbt-tool-stat-box cbt-tool-stat-box--highlight"><div className="cbt-tool-stat-value">{inr2(gstTax)}</div><div className="cbt-tool-stat-label">GST ({gstRate}% — CGST {gstRate / 2}% + SGST {gstRate / 2}%)</div></div>
            <div className="cbt-tool-stat-box cbt-tool-stat-box--success"><div className="cbt-tool-stat-value">{inr2(gstFinal)}</div><div className="cbt-tool-stat-label">Gross Total (Incl. GST)</div></div>
          </div>
        </div>
      )}
    </section>
  );
}
