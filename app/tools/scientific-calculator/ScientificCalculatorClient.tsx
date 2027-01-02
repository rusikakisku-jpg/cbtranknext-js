'use client';

import React, { useEffect, useState } from 'react';
import { IconCalculator, IconTrash } from '../_components/ToolIcons';

function factorial(n: number): number {
  if (!Number.isFinite(n) || n < 0 || Math.floor(n) !== n) return NaN;
  if (n > 170) return Infinity;
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

/**
 * Safe pure-TypeScript recursive-descent mathematical expression evaluator.
 * ZERO eval() / ZERO Function() — immune to code injection.
 */
function evalMathExpression(raw: string, degMode: boolean, ansValue: number): number {
  const s = raw
    .replace(/\s+/g, '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, String(Math.PI))
    .replace(/ANS/gi, `(${ansValue})`);

  if (!s) throw new Error('Empty expression');
  let pos = 0;

  const peek = () => s[pos];
  const consume = () => s[pos++];
  const toRad = (v: number) => (degMode ? (v * Math.PI) / 180 : v);
  const fromRad = (v: number) => (degMode ? (v * 180) / Math.PI : v);

  function parseExpression(): number {
    let left = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (peek() === '*' || peek() === '/') {
      const op = consume();
      const right = parsePower();
      left = op === '*' ? left * right : left / right;
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    if (peek() === '^') {
      consume();
      const exp = parsePower();
      return Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary(): number {
    if (peek() === '+') { consume(); return parseUnary(); }
    if (peek() === '-') { consume(); return -parseUnary(); }
    return parsePostfix();
  }

  function parsePostfix(): number {
    let val = parsePrimary();
    while (peek() === '!' || peek() === '%') {
      const op = consume();
      val = op === '!' ? factorial(val) : val / 100;
    }
    return val;
  }

  function parsePrimary(): number {
    if (peek() === '(') {
      consume();
      const val = parseExpression();
      if (peek() !== ')') throw new Error('Missing closing parenthesis');
      consume();
      return val;
    }

    // Named functions / constants
    const rest = s.slice(pos);
    const fnMatch = rest.match(/^(asin|acos|atan|sin|cos|tan|sqrt|log|ln|abs|e)/i);
    if (fnMatch) {
      const fn = fnMatch[1].toLowerCase();
      pos += fn.length;
      if (fn === 'e') return Math.E;
      if (peek() !== '(') throw new Error(`Expected "(" after ${fn}`);
      consume();
      const arg = parseExpression();
      if (peek() !== ')') throw new Error('Missing closing parenthesis');
      consume();
      switch (fn) {
        case 'sin': return Math.sin(toRad(arg));
        case 'cos': return Math.cos(toRad(arg));
        case 'tan': return Math.tan(toRad(arg));
        case 'asin': return fromRad(Math.asin(arg));
        case 'acos': return fromRad(Math.acos(arg));
        case 'atan': return fromRad(Math.atan(arg));
        case 'sqrt': return Math.sqrt(arg);
        case 'log': return Math.log10(arg);
        case 'ln': return Math.log(arg);
        case 'abs': return Math.abs(arg);
      }
    }

    // Number literal
    const numMatch = s.slice(pos).match(/^(\d+(\.\d*)?|\.\d+)/);
    if (numMatch) {
      pos += numMatch[0].length;
      return parseFloat(numMatch[0]);
    }

    throw new Error(`Unexpected token near "${s.slice(pos, pos + 6)}"`);
  }

  const out = parseExpression();
  if (pos !== s.length) throw new Error(`Unexpected trailing "${s.slice(pos, pos + 6)}"`);
  if (!Number.isFinite(out)) throw new Error('Math Error (e.g. divide by zero)');
  return Number(out.toPrecision(12));
}

export default function ScientificCalculatorClient() {
  const [expr, setExpr] = useState('');
  const [display, setDisplay] = useState('0');
  const [error, setError] = useState('');
  const [degMode, setDegMode] = useState(true);
  const [sciMode, setSciMode] = useState(true);
  const [ans, setAns] = useState(0);
  const [history, setHistory] = useState<Array<{ expr: string; result: string }>>([]);

  const append = (tok: string) => {
    setError('');
    setExpr((prev) => prev + tok);
  };

  const evaluate = () => {
    if (!expr.trim()) return;
    try {
      const val = evalMathExpression(expr, degMode, ans);
      const formatted = String(val);
      setAns(val);
      setDisplay(formatted);
      setError('');
      setHistory((h) => [{ expr, result: formatted }, ...h].slice(0, 12));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid expression');
    }
  };

  const clearAll = () => {
    setExpr('');
    setDisplay('0');
    setError('');
  };

  const backspace = () => {
    setError('');
    setExpr((prev) => prev.slice(0, -1));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (/^[0-9+\-*/().^%]$/.test(e.key)) append(e.key);
      else if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); evaluate(); }
      else if (e.key === 'Backspace') backspace();
      else if (e.key === 'Escape') clearAll();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const btnStyle: React.CSSProperties = {
    minHeight: 46,
    borderRadius: 12,
    border: '1px solid #cbd5e1',
    background: '#ffffff',
    color: '#0f172a',
    fontWeight: 700,
    fontSize: '0.95rem',
    cursor: 'pointer',
    fontFamily: 'inherit',
  };

  const opStyle: React.CSSProperties = { ...btnStyle, background: '#eff6ff', borderColor: '#bfdbfe', color: '#0044cc' };
  const sciStyle: React.CSSProperties = { ...btnStyle, background: '#f8fafc', fontSize: '0.84rem', color: '#334155' };

  return (
    <section className="cbt-tool-card">
      <div className="cbt-tool-card-header">
        <h2 className="cbt-tool-card-title"><IconCalculator size={18} /><span>Standard &amp; Scientific Calculator</span></h2>
        <div className="cbt-tool-btn-row" style={{ width: 'auto' }}>
          <button type="button" className={`cbt-tool-chip${degMode ? ' is-active' : ''}`} onClick={() => setDegMode((d) => !d)}>
            {degMode ? 'DEG' : 'RAD'}
          </button>
          <button type="button" className={`cbt-tool-chip${sciMode ? ' is-active' : ''}`} onClick={() => setSciMode((s) => !s)}>
            {sciMode ? 'Scientific' : 'Basic'}
          </button>
        </div>
      </div>

      <div className="cbt-tool-grid-2">
        <div className="cbt-tool-stack">
          {/* Display */}
          <div style={{ background: 'linear-gradient(135deg, #091124 0%, #172554 100%)', borderRadius: 16, padding: '18px 16px', textAlign: 'right', color: '#fff' }}>
            <div style={{ fontSize: '0.86rem', color: '#93c5fd', minHeight: 22, wordBreak: 'break-all', fontFamily: 'ui-monospace, monospace' }}>
              {expr || ' '}
            </div>
            <div style={{ fontSize: 'clamp(1.7rem, 4vw, 2.3rem)', fontWeight: 800, marginTop: 6, fontVariantNumeric: 'tabular-nums', wordBreak: 'break-all' }}>
              {error ? <span style={{ color: '#fca5a5', fontSize: '1rem' }}>{error}</span> : display}
            </div>
          </div>

          {/* Scientific Row */}
          {sciMode && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 7 }}>
              {['sin(', 'cos(', 'tan(', 'log(', 'ln(', 'asin(', 'acos(', 'atan(', 'sqrt(', 'abs(', 'π', 'e', '^', '!', 'ANS'].map((tok) => (
                <button key={tok} type="button" style={sciStyle} onClick={() => append(tok)}>
                  {tok.replace('(', '')}
                </button>
              ))}
            </div>
          )}

          {/* Main Keypad */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8 }}>
            <button type="button" style={{ ...btnStyle, background: '#fef2f2', borderColor: '#fecaca', color: '#b91c1c' }} onClick={clearAll}>AC</button>
            <button type="button" style={sciStyle} onClick={() => append('(')}>(</button>
            <button type="button" style={sciStyle} onClick={() => append(')')}>)</button>
            <button type="button" style={opStyle} onClick={backspace}>⌫</button>

            <button type="button" style={btnStyle} onClick={() => append('7')}>7</button>
            <button type="button" style={btnStyle} onClick={() => append('8')}>8</button>
            <button type="button" style={btnStyle} onClick={() => append('9')}>9</button>
            <button type="button" style={opStyle} onClick={() => append('÷')}>÷</button>

            <button type="button" style={btnStyle} onClick={() => append('4')}>4</button>
            <button type="button" style={btnStyle} onClick={() => append('5')}>5</button>
            <button type="button" style={btnStyle} onClick={() => append('6')}>6</button>
            <button type="button" style={opStyle} onClick={() => append('×')}>×</button>

            <button type="button" style={btnStyle} onClick={() => append('1')}>1</button>
            <button type="button" style={btnStyle} onClick={() => append('2')}>2</button>
            <button type="button" style={btnStyle} onClick={() => append('3')}>3</button>
            <button type="button" style={opStyle} onClick={() => append('−')}>−</button>

            <button type="button" style={btnStyle} onClick={() => append('0')}>0</button>
            <button type="button" style={btnStyle} onClick={() => append('.')}>.</button>
            <button type="button" style={opStyle} onClick={() => append('%')}>%</button>
            <button type="button" style={opStyle} onClick={() => append('+')}>+</button>

            <button
              type="button"
              style={{
                ...btnStyle,
                gridColumn: '1 / -1',
                background: 'linear-gradient(135deg, #0044cc 0%, #2563eb 100%)',
                color: '#ffffff',
                border: 'none',
                fontSize: '1.15rem',
                minHeight: 50,
              }}
              onClick={evaluate}
            >
              = Calculate
            </button>
          </div>
        </div>

        {/* Calculation History */}
        <div className="cbt-tool-subpanel">
          <div className="cbt-tool-subpanel-title">
            <span>History Log</span>
            {history.length > 0 && (
              <button type="button" className="cbt-tool-btn cbt-tool-btn--danger cbt-tool-btn--sm" style={{ padding: '4px 9px', minHeight: 28 }} onClick={() => setHistory([])}>
                <IconTrash size={12} /><span>Clear</span>
              </button>
            )}
          </div>
          {history.length === 0 ? (
            <p style={{ fontSize: '0.83rem', color: '#64748b' }}>Your recent calculations will appear here. Tap any item to reuse it.</p>
          ) : (
            <div className="cbt-tool-batch-list">
              {history.map((h, i) => (
                <button
                  key={`${h.expr}-${i}`}
                  type="button"
                  className="cbt-tool-batch-item"
                  style={{ width: '100%', textAlign: 'left', cursor: 'pointer', background: '#fff', justifyContent: 'space-between' }}
                  onClick={() => { setExpr(h.result); setDisplay(h.result); }}
                >
                  <span style={{ fontSize: '0.82rem', color: '#475569', wordBreak: 'break-all' }}>{h.expr}</span>
                  <strong style={{ fontSize: '0.95rem', color: '#0044cc', fontVariantNumeric: 'tabular-nums' }}>= {h.result}</strong>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
