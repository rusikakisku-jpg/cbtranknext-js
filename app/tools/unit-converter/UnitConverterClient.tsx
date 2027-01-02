'use client';

import React, { useState } from 'react';
import { IconRefresh } from '../_components/ToolIcons';

type UnitCat = 'length' | 'weight' | 'area' | 'temp' | 'data' | 'speed' | 'time';

const LINEAR_UNITS: Record<Exclude<UnitCat, 'temp'>, Array<{ id: string; label: string; toBase: number }>> = {
  length: [
    { id: 'mm', label: 'Millimeter (mm)', toBase: 0.001 },
    { id: 'cm', label: 'Centimeter (cm)', toBase: 0.01 },
    { id: 'm', label: 'Meter (m)', toBase: 1 },
    { id: 'km', label: 'Kilometer (km)', toBase: 1000 },
    { id: 'in', label: 'Inch (in)', toBase: 0.0254 },
    { id: 'ft', label: 'Foot (ft)', toBase: 0.3048 },
    { id: 'yd', label: 'Yard (yd)', toBase: 0.9144 },
    { id: 'mi', label: 'Mile (mi)', toBase: 1609.344 },
  ],
  weight: [
    { id: 'mg', label: 'Milligram (mg)', toBase: 0.000001 },
    { id: 'g', label: 'Gram (g)', toBase: 0.001 },
    { id: 'kg', label: 'Kilogram (kg)', toBase: 1 },
    { id: 't', label: 'Metric Ton (t)', toBase: 1000 },
    { id: 'oz', label: 'Ounce (oz)', toBase: 0.028349523 },
    { id: 'lb', label: 'Pound (lb)', toBase: 0.45359237 },
  ],
  area: [
    { id: 'sqm', label: 'Sq Meter (m²)', toBase: 1 },
    { id: 'sqft', label: 'Sq Foot (ft²)', toBase: 0.09290304 },
    { id: 'sqyd', label: 'Sq Yard / Gaj', toBase: 0.83612736 },
    { id: 'acre', label: 'Acre', toBase: 4046.8564224 },
    { id: 'ha', label: 'Hectare', toBase: 10000 },
    { id: 'sqkm', label: 'Sq Kilometer (km²)', toBase: 1000000 },
  ],
  data: [
    { id: 'b', label: 'Bytes (B)', toBase: 1 },
    { id: 'kb', label: 'Kilobytes (KB)', toBase: 1024 },
    { id: 'mb', label: 'Megabytes (MB)', toBase: 1024 ** 2 },
    { id: 'gb', label: 'Gigabytes (GB)', toBase: 1024 ** 3 },
    { id: 'tb', label: 'Terabytes (TB)', toBase: 1024 ** 4 },
  ],
  speed: [
    { id: 'mps', label: 'Meters / sec (m/s)', toBase: 1 },
    { id: 'kmph', label: 'Km / hour (km/h)', toBase: 1000 / 3600 },
    { id: 'mph', label: 'Miles / hour (mph)', toBase: 1609.344 / 3600 },
  ],
  time: [
    { id: 'sec', label: 'Seconds', toBase: 1 },
    { id: 'min', label: 'Minutes', toBase: 60 },
    { id: 'hr', label: 'Hours', toBase: 3600 },
    { id: 'day', label: 'Days', toBase: 86400 },
    { id: 'wk', label: 'Weeks', toBase: 604800 },
    { id: 'yr', label: 'Years (365d)', toBase: 31536000 },
  ],
};

function convertTemp(val: number, from: string, to: string): number {
  let c = val;
  if (from === 'F') c = ((val - 32) * 5) / 9;
  else if (from === 'K') c = val - 273.15;
  if (to === 'C') return c;
  if (to === 'F') return (c * 9) / 5 + 32;
  return c + 273.15;
}

const fmt = (n: number) => {
  if (!Number.isFinite(n)) return '—';
  if (n === 0) return '0';
  if (Math.abs(n) >= 1e9 || Math.abs(n) < 1e-5) return n.toExponential(4);
  return Number(n.toPrecision(8)).toLocaleString('en-IN', { maximumFractionDigits: 6 });
};

export default function UnitConverterClient() {
  const [cat, setCat] = useState<UnitCat>('length');
  const [val, setVal] = useState<number>(100);
  const [fromUnit, setFromUnit] = useState<string>('cm');
  const [toUnit, setToUnit] = useState<string>('in');

  const switchCat = (next: UnitCat) => {
    setCat(next);
    if (next === 'temp') {
      setFromUnit('C');
      setToUnit('F');
      setVal(37);
    } else {
      const u = LINEAR_UNITS[next];
      setFromUnit(u[0].id);
      setToUnit(u[1]?.id || u[0].id);
    }
  };

  const units =
    cat === 'temp'
      ? [
          { id: 'C', label: 'Celsius (°C)' },
          { id: 'F', label: 'Fahrenheit (°F)' },
          { id: 'K', label: 'Kelvin (K)' },
        ]
      : LINEAR_UNITS[cat];

  const converted =
    cat === 'temp'
      ? convertTemp(val, fromUnit, toUnit)
      : (() => {
          const list = LINEAR_UNITS[cat];
          const f = list.find((u) => u.id === fromUnit) || list[0];
          const t = list.find((u) => u.id === toUnit) || list[0];
          return (val * f.toBase) / t.toBase;
        })();

  return (
    <section className="cbt-tool-card">
      <div className="cbt-tool-card-header">
        <h2 className="cbt-tool-card-title"><IconRefresh size={18} /><span>All-in-One Unit Converter</span></h2>
      </div>

      <div className="cbt-tool-preset-bar" style={{ marginBottom: 16 }}>
        {(
          [
            ['length', 'Length'],
            ['weight', 'Weight'],
            ['area', 'Area'],
            ['temp', 'Temperature'],
            ['data', 'Data (KB/MB/GB)'],
            ['speed', 'Speed'],
            ['time', 'Time'],
          ] as Array<[UnitCat, string]>
        ).map(([id, label]) => (
          <button key={id} type="button" className={`cbt-tool-chip${cat === id ? ' is-active' : ''}`} onClick={() => switchCat(id)}>
            {label}
          </button>
        ))}
      </div>

      <div className="cbt-tool-subpanel" style={{ marginBottom: 16 }}>
        <div className="cbt-tool-row-3">
          <div className="cbt-tool-field">
            <label className="cbt-tool-label" htmlFor="uc-val">Value</label>
            <input id="uc-val" type="number" className="cbt-tool-input" value={val} onChange={(e) => setVal(parseFloat(e.target.value) || 0)} />
          </div>
          <div className="cbt-tool-field">
            <label className="cbt-tool-label" htmlFor="uc-from">From</label>
            <select id="uc-from" className="cbt-tool-select" value={fromUnit} onChange={(e) => setFromUnit(e.target.value)}>
              {units.map((u) => <option key={u.id} value={u.id}>{u.label}</option>)}
            </select>
          </div>
          <div className="cbt-tool-field">
            <label className="cbt-tool-label" htmlFor="uc-to">To</label>
            <select id="uc-to" className="cbt-tool-select" value={toUnit} onChange={(e) => setToUnit(e.target.value)}>
              {units.map((u) => <option key={u.id} value={u.id}>{u.label}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="cbt-tool-stat-box cbt-tool-stat-box--highlight" style={{ marginBottom: 16 }}>
        <div className="cbt-tool-stat-value">{fmt(converted)}</div>
        <div className="cbt-tool-stat-label">
          {fmt(val)} {units.find((u) => u.id === fromUnit)?.label} = {fmt(converted)} {units.find((u) => u.id === toUnit)?.label}
        </div>
      </div>

      <div className="cbt-tool-kv-grid">
        {units.map((u) => {
          const out =
            cat === 'temp'
              ? convertTemp(val, fromUnit, u.id)
              : (() => {
                  const list = LINEAR_UNITS[cat];
                  const f = list.find((x) => x.id === fromUnit) || list[0];
                  const t = list.find((x) => x.id === u.id) || list[0];
                  return (val * f.toBase) / t.toBase;
                })();
          return (
            <div key={u.id} className="cbt-tool-kv-card">
              <div className="cbt-tool-kv-label">{u.label}</div>
              <div className="cbt-tool-kv-value">{fmt(out)}</div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
