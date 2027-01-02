'use client';

import React, { useState } from 'react';
import { IconHeart } from '../_components/ToolIcons';

type HealthTab = 'bmi' | 'calorie' | 'water';

export default function BmiCalculatorClient() {
  const [tab, setTab] = useState<HealthTab>('bmi');
  const [unit, setUnit] = useState<'metric' | 'imperial'>('metric');
  const [weightKg, setWeightKg] = useState(68);
  const [heightCm, setHeightCm] = useState(172);
  const [weightLb, setWeightLb] = useState(150);
  const [heightFt, setHeightFt] = useState(5);
  const [heightIn, setHeightIn] = useState(8);
  const [age, setAge] = useState(24);
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [activity, setActivity] = useState(1.55);

  const wKg = unit === 'metric' ? weightKg : weightLb * 0.45359237;
  const hCm = unit === 'metric' ? heightCm : (heightFt * 12 + heightIn) * 2.54;
  const hM = Math.max(0.5, hCm / 100);
  const bmi = wKg / (hM * hM);

  const bmiCat =
    bmi < 18.5
      ? { label: 'Underweight', cls: 'cbt-tool-badge--warn', color: '#d97706' }
      : bmi < 25
        ? { label: 'Normal Weight', cls: 'cbt-tool-badge--ok', color: '#059669' }
        : bmi < 30
          ? { label: 'Overweight', cls: 'cbt-tool-badge--warn', color: '#d97706' }
          : { label: 'Obese', cls: 'cbt-tool-badge--err', color: '#dc2626' };

  const gaugePct = Math.max(3, Math.min(97, ((bmi - 12) / (40 - 12)) * 100));
  const healthyMinKg = 18.5 * hM * hM;
  const healthyMaxKg = 24.9 * hM * hM;

  // Mifflin-St Jeor BMR
  const bmr = gender === 'male' ? 10 * wKg + 6.25 * hCm - 5 * age + 5 : 10 * wKg + 6.25 * hCm - 5 * age - 161;
  const tdee = bmr * activity;
  const waterLiters = Math.max(1.5, wKg * 0.033);

  return (
    <section className="cbt-tool-card">
      <div className="cbt-tool-card-header">
        <h2 className="cbt-tool-card-title"><IconHeart size={18} /><span>BMI, Calorie (BMR/TDEE) &amp; Water Intake</span></h2>
        <div className="cbt-tool-tabs" style={{ width: 'auto' }}>
          <button type="button" className={`cbt-tool-tab${unit === 'metric' ? ' is-active' : ''}`} style={{ padding: '6px 12px', minHeight: 32, fontSize: '0.8rem' }} onClick={() => setUnit('metric')}>kg / cm</button>
          <button type="button" className={`cbt-tool-tab${unit === 'imperial' ? ' is-active' : ''}`} style={{ padding: '6px 12px', minHeight: 32, fontSize: '0.8rem' }} onClick={() => setUnit('imperial')}>lb / ft</button>
        </div>
      </div>

      <div className="cbt-tool-preset-bar" style={{ marginBottom: 16 }}>
        <button type="button" className={`cbt-tool-chip${tab === 'bmi' ? ' is-active' : ''}`} onClick={() => setTab('bmi')}>BMI Calculator</button>
        <button type="button" className={`cbt-tool-chip${tab === 'calorie' ? ' is-active' : ''}`} onClick={() => setTab('calorie')}>BMR &amp; Daily Calories</button>
        <button type="button" className={`cbt-tool-chip${tab === 'water' ? ' is-active' : ''}`} onClick={() => setTab('water')}>Water &amp; Ideal Weight</button>
      </div>

      <div className="cbt-tool-subpanel" style={{ marginBottom: 16 }}>
        {unit === 'metric' ? (
          <div className="cbt-tool-row-2">
            <div className="cbt-tool-field"><label className="cbt-tool-label">Weight (kg)</label><input type="number" step="0.5" className="cbt-tool-input" value={weightKg} min={10} max={300} onChange={(e) => setWeightKg(Number(e.target.value) || 0)} /></div>
            <div className="cbt-tool-field"><label className="cbt-tool-label">Height (cm)</label><input type="number" className="cbt-tool-input" value={heightCm} min={50} max={260} onChange={(e) => setHeightCm(Number(e.target.value) || 0)} /></div>
          </div>
        ) : (
          <div className="cbt-tool-row-3">
            <div className="cbt-tool-field"><label className="cbt-tool-label">Weight (lb)</label><input type="number" className="cbt-tool-input" value={weightLb} onChange={(e) => setWeightLb(Number(e.target.value) || 0)} /></div>
            <div className="cbt-tool-field"><label className="cbt-tool-label">Height (ft)</label><input type="number" className="cbt-tool-input" value={heightFt} onChange={(e) => setHeightFt(Number(e.target.value) || 0)} /></div>
            <div className="cbt-tool-field"><label className="cbt-tool-label">Height (in)</label><input type="number" className="cbt-tool-input" value={heightIn} onChange={(e) => setHeightIn(Number(e.target.value) || 0)} /></div>
          </div>
        )}
      </div>

      {tab === 'bmi' && (
        <div className="cbt-tool-stack" style={{ gap: 14 }}>
          <div className="cbt-tool-compare-grid">
            <div className="cbt-tool-stat-box cbt-tool-stat-box--highlight">
              <div className="cbt-tool-stat-value">{Number.isFinite(bmi) ? bmi.toFixed(1) : '—'}</div>
              <div className="cbt-tool-stat-label">Your BMI</div>
            </div>
            <div className="cbt-tool-stat-box" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <span className={`cbt-tool-badge ${bmiCat.cls}`}>{bmiCat.label}</span>
              <div className="cbt-tool-stat-label">WHO Category</div>
            </div>
            <div className="cbt-tool-stat-box cbt-tool-stat-box--success">
              <div className="cbt-tool-stat-value">{healthyMinKg.toFixed(1)}–{healthyMaxKg.toFixed(1)} kg</div>
              <div className="cbt-tool-stat-label">Healthy Weight Range</div>
            </div>
          </div>

          <div className="cbt-tool-subpanel">
            <div className="cbt-tool-range-track" style={{ height: 12, background: 'linear-gradient(90deg, #f59e0b 0%, #10b981 28%, #10b981 48%, #f59e0b 65%, #ef4444 100%)' }}>
              <div className="cbt-tool-range-marker" style={{ left: `${gaugePct}%`, backgroundColor: bmiCat.color }} />
            </div>
            <div className="cbt-tool-range-labels">
              <span>Underweight (&lt;18.5)</span>
              <span>Normal (18.5–24.9)</span>
              <span>Overweight / Obese (25+)</span>
            </div>
          </div>
        </div>
      )}

      {tab === 'calorie' && (
        <div className="cbt-tool-stack" style={{ gap: 14 }}>
          <div className="cbt-tool-subpanel">
            <div className="cbt-tool-row-3">
              <div className="cbt-tool-field"><label className="cbt-tool-label">Age (years)</label><input type="number" className="cbt-tool-input" value={age} onChange={(e) => setAge(Number(e.target.value) || 20)} /></div>
              <div className="cbt-tool-field">
                <label className="cbt-tool-label">Gender</label>
                <select className="cbt-tool-select" value={gender} onChange={(e) => setGender(e.target.value as 'male' | 'female')}>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
              <div className="cbt-tool-field">
                <label className="cbt-tool-label">Activity Level</label>
                <select className="cbt-tool-select" value={activity} onChange={(e) => setActivity(Number(e.target.value))}>
                  <option value={1.2}>Sedentary (Desk job)</option>
                  <option value={1.375}>Light (1–3 days/wk)</option>
                  <option value={1.55}>Moderate (3–5 days/wk)</option>
                  <option value={1.725}>Active (6–7 days/wk)</option>
                  <option value={1.9}>Very Active / Athlete</option>
                </select>
              </div>
            </div>
          </div>
          <div className="cbt-tool-stats-grid">
            <div className="cbt-tool-stat-box"><div className="cbt-tool-stat-value">{Math.round(bmr)}</div><div className="cbt-tool-stat-label">BMR (kcal/day)</div></div>
            <div className="cbt-tool-stat-box cbt-tool-stat-box--highlight"><div className="cbt-tool-stat-value">{Math.round(tdee)}</div><div className="cbt-tool-stat-label">Maintain Weight</div></div>
            <div className="cbt-tool-stat-box cbt-tool-stat-box--success"><div className="cbt-tool-stat-value">{Math.round(tdee - 500)}</div><div className="cbt-tool-stat-label">Weight Loss (~0.5kg/wk)</div></div>
          </div>
        </div>
      )}

      {tab === 'water' && (
        <div className="cbt-tool-grid-2-eq">
          <div className="cbt-tool-stat-box cbt-tool-stat-box--highlight">
            <div className="cbt-tool-stat-value">{waterLiters.toFixed(2)} Liters / day</div>
            <div className="cbt-tool-stat-label">Recommended Daily Water ({Math.round(waterLiters * 4)} glasses)</div>
          </div>
          <div className="cbt-tool-stat-box cbt-tool-stat-box--success">
            <div className="cbt-tool-stat-value">{((healthyMinKg + healthyMaxKg) / 2).toFixed(1)} kg</div>
            <div className="cbt-tool-stat-label">Midpoint Ideal Weight ({healthyMinKg.toFixed(1)}–{healthyMaxKg.toFixed(1)} kg)</div>
          </div>
        </div>
      )}
    </section>
  );
}
