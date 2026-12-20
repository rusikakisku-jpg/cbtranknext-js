'use client';

/**
 * Admin card: "Free PDF Parser" — reads the result PDF's own text in the browser (pdf.js),
 * detects the table columns, shows a preview, and imports every row together with its page
 * number and row position (used for the public yellow highlight). No AI, no cost, no guessing.
 */
import { useMemo, useState } from 'react';
import type { ResultPdfRecord } from '../../results/_lib/db';
import { openPdfFromBytes } from '../../results/_lib/pdfjs-client';
import {
  DEFAULT_ROLL_PATTERN,
  FIELD_LABELS,
  parseResultPages,
  toImportRecords,
  type FieldKey,
  type ParseResult,
  type RawPage,
} from '../_lib/pdf-table-parse';

const CHUNK = 1000;

const mul = (a: number[], b: number[]) => [
  a[0] * b[0] + a[2] * b[1],
  a[1] * b[0] + a[3] * b[1],
  a[0] * b[2] + a[2] * b[3],
  a[1] * b[2] + a[3] * b[3],
  a[0] * b[4] + a[2] * b[5] + a[4],
  a[1] * b[4] + a[3] * b[5] + a[5],
];

export default function ResultsPdfParser({
  base,
  pdfs,
  onImported,
}: {
  base: string;
  pdfs: ResultPdfRecord[];
  onImported: () => Promise<void> | void;
}) {
  const parseApi = `${base}/api/results-parse`;
  const [pdfId, setPdfId] = useState<number>(pdfs[0]?.id || 0);
  const [rollPattern, setRollPattern] = useState('');
  const [pageRange, setPageRange] = useState('');
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [result, setResult] = useState<ParseResult | null>(null);
  const [mapping, setMapping] = useState<Record<number, FieldKey>>({});
  const [replace, setReplace] = useState(true);

  const selectedPdf = pdfs.find(p => p.id === pdfId) || pdfs[0];
  const effectivePdfId = selectedPdf?.id || 0;

  const records = useMemo(() => (result ? toImportRecords(result, mapping) : []), [result, mapping]);

  const parsePageRange = (total: number): number[] => {
    const txt = pageRange.trim();
    if (!txt) return Array.from({ length: total }, (_, i) => i + 1);
    const out = new Set<number>();
    for (const part of txt.split(',')) {
      const m = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
      if (!m) continue;
      const a = Math.max(1, parseInt(m[1], 10));
      const b = Math.min(total, m[2] ? parseInt(m[2], 10) : a);
      for (let i = a; i <= b; i++) out.add(i);
    }
    return Array.from(out).sort((x, y) => x - y);
  };

  const analyze = async () => {
    if (!effectivePdfId) return;
    setErr('');
    setOk('');
    setResult(null);
    setMapping({});
    try {
      setBusy('Downloading PDF…');
      const res = await fetch(`${parseApi}?pdfId=${effectivePdfId}`, { cache: 'no-store' });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(j.error || `Could not load the PDF (HTTP ${res.status}).`);
      }
      const bytes = await res.arrayBuffer();
      setBusy('Opening PDF…');
      const doc = await openPdfFromBytes(bytes);
      const pagesToRead = parsePageRange(doc.numPages);
      const pages: RawPage[] = [];
      for (let i = 0; i < pagesToRead.length; i++) {
        const n = pagesToRead[i];
        if (i % 5 === 0) setBusy(`Reading page ${n} of ${doc.numPages}…`);
        const page = await doc.getPage(n);
        const vp = page.getViewport({ scale: 1 });
        const tc = await page.getTextContent();
        const items = [];
        for (const it of tc.items) {
          if (!('str' in it) || !it.str) continue;
          const t = mul(vp.transform, it.transform);
          const fh = Math.hypot(t[2], t[3]) || it.height;
          items.push({ str: it.str, x: t[4], y: t[5] - fh * 0.85, w: it.width, h: fh * 1.05 });
        }
        pages.push({ pageNumber: n, width: vp.width, height: vp.height, items });
        page.cleanup?.();
      }
      await doc.destroy();
      setBusy('Detecting table columns…');
      const parsed = parseResultPages(pages, { rollPattern: rollPattern.trim() || undefined });
      setResult(parsed);
      const m: Record<number, FieldKey> = {};
      parsed.columns.forEach(c => (m[c.index] = c.field));
      setMapping(m);
      if (parsed.rows.length === 0) setErr('No candidate rows were detected. See the notes below.');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not parse this PDF.');
    } finally {
      setBusy('');
    }
  };

  const importAll = async () => {
    if (!result || records.length === 0 || !effectivePdfId) return;
    if (replace && !confirm(`Replace ALL existing rows of "${selectedPdf?.label}" with ${records.length} parsed rows?`)) return;
    setErr('');
    setOk('');
    try {
      for (let i = 0; i < records.length; i += CHUNK) {
        setBusy(`Importing rows ${i + 1}–${Math.min(i + CHUNK, records.length)} of ${records.length}…`);
        const chunk = records.slice(i, i + CHUNK);
        const isFinal = i + CHUNK >= records.length;
        const res = await fetch(parseApi, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            action: 'import_parsed',
            pdfId: effectivePdfId,
            replaceExisting: replace && i === 0,
            final: isFinal,
            note: `pdf.js parser: ${records.length} rows, ${result.mode} mode, ${result.stats.pagesWithRows}/${result.stats.pages} pages.`,
            records: chunk,
          }),
        });
        const j = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; totalForPdf?: number };
        if (!res.ok || !j.ok) throw new Error(j.error || `Import failed at row ${i + 1} (HTTP ${res.status}).`);
        if (isFinal) setOk(`Imported ${records.length} rows. "${selectedPdf?.label}" now has ${j.totalForPdf ?? records.length} searchable rows with PDF highlight.`);
      }
      setResult(null);
      await onImported();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Import failed.');
    } finally {
      setBusy('');
    }
  };

  if (pdfs.length === 0) return null;

  const preview = records.length > 30 ? [...records.slice(0, 25), ...records.slice(-5)] : records;
  const usedFields = new Set<string>();
  preview.forEach(r => {
    (['candidate_name', 'category', 'gender', 'rank_or_merit', 'marks', 'status_text', 'post_name', 'remarks', 'dob'] as const).forEach(k => {
      if (r[k]) usedFields.add(k);
    });
  });
  const extraKeys = Array.from(new Set(preview.flatMap(r => Object.keys(r.extra))));
  const rowsPerPage = result
    ? Array.from(
        result.rows.reduce((m, r) => m.set(r.page, (m.get(r.page) || 0) + 1), new Map<number, number>())
      )
    : [];

  return (
    <div className="res-adm-card res-pro-section">
      <h3><span className="res-pro-step">2b</span> Free PDF Parser — exact text + row highlight (recommended for text PDFs)</h3>
      <p style={{ fontSize: 12.5, color: '#475569', margin: '0 0 10px' }}>
        Reads the PDF&apos;s own text in your browser (no AI, no cost, works for 1 lakh+ rows). Imports only what is printed in
        the PDF, plus each row&apos;s page and position so candidates see their row highlighted on the original page. For
        scanned/image PDFs use &quot;Extract with AI&quot; above.
      </p>
      <div className="res-adm-row-2">
        <div className="res-adm-field">
          <label>PDF</label>
          <select value={effectivePdfId} onChange={e => { setPdfId(Number(e.target.value)); setResult(null); }}>
            {pdfs.map(p => (
              <option key={p.id} value={p.id}>
                {p.label} ({p.extractedCount} rows)
              </option>
            ))}
          </select>
        </div>
        <div className="res-adm-field">
          <label>Pages (optional, e.g. 1-40, 45)</label>
          <input value={pageRange} onChange={e => setPageRange(e.target.value)} placeholder="All pages" />
        </div>
      </div>
      <div className="res-adm-field">
        <label>Roll-number pattern (optional regex; default: 5+ digits, letters/-/ allowed)</label>
        <input value={rollPattern} onChange={e => setRollPattern(e.target.value)} placeholder={DEFAULT_ROLL_PATTERN} />
      </div>
      <button type="button" className="btn btn-primary" disabled={Boolean(busy)} onClick={analyze}>
        🔍 Analyze PDF
      </button>

      {busy && <div className="res-adm-alert" style={{ marginTop: 10 }}>{busy}</div>}
      {err && <div className="res-adm-alert err" style={{ marginTop: 10 }}>{err}</div>}
      {ok && <div className="res-adm-alert ok" style={{ marginTop: 10 }}>{ok}</div>}

      {result && (
        <div style={{ marginTop: 14 }}>
          <div className="res-adm-status-bar">
            <span className="res-adm-chip ok">{result.rows.length} rows</span>
            <span className="res-adm-chip">{result.mode === 'table' ? 'Table mode' : 'Roll-number list'}</span>
            <span className="res-adm-chip">
              Pages with rows: {result.stats.pagesWithRows}/{result.stats.pages}
            </span>
            {result.stats.duplicateRolls > 0 && <span className="res-adm-chip warn">{result.stats.duplicateRolls} repeated rolls</span>}
          </div>
          {result.warnings.map(w => (
            <div key={w} className="res-adm-alert" style={{ marginTop: 6 }}>
              ⚠️ {w}
            </div>
          ))}

          {result.mode === 'table' && (
            <>
              <h4 style={{ margin: '14px 0 6px', fontSize: 13.5 }}>Detected columns — check the mapping</h4>
              <div className="res-adm-table-wrap">
                <table className="res-adm-table">
                  <thead>
                    <tr>
                      <th>PDF header</th>
                      {result.columns.some(c => c.group > 0) && <th>Block</th>}
                      <th>Store as</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.columns.map(c => (
                      <tr key={c.index}>
                        <td>{c.header}</td>
                        {result.columns.some(x => x.group > 0) && <td>{c.group + 1}</td>}
                        <td>
                          {c.field === 'roll_number' ? (
                            <strong>Roll Number</strong>
                          ) : (
                            <select
                              value={mapping[c.index] || c.field}
                              onChange={e => setMapping(prev => ({ ...prev, [c.index]: e.target.value as FieldKey }))}
                            >
                              {(Object.keys(FIELD_LABELS) as FieldKey[])
                                .filter(k => k !== 'roll_number')
                                .map(k => (
                                  <option key={k} value={k}>
                                    {FIELD_LABELS[k]}
                                  </option>
                                ))}
                            </select>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {records.length > 0 && (
            <>
              <h4 style={{ margin: '14px 0 6px', fontSize: 13.5 }}>
                Preview ({records.length > 30 ? 'first 25 and last 5' : 'all'} of {records.length})
              </h4>
              <div className="res-adm-table-wrap">
                <table className="res-adm-table">
                  <thead>
                    <tr>
                      <th>Page</th>
                      <th>Sr.</th>
                      <th>Roll No</th>
                      {Array.from(usedFields).map(f => (
                        <th key={f}>{FIELD_LABELS[f as FieldKey].replace(/ \(.*\)$/, '')}</th>
                      ))}
                      {extraKeys.map(k => (
                        <th key={k}>{k}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.map((r, i) => (
                      <tr key={`${r.roll_number}-${i}`}>
                        <td>{r.page_number}</td>
                        <td>{r.row_or_serial}</td>
                        <td><strong>{r.roll_number}</strong></td>
                        {Array.from(usedFields).map(f => (
                          <td key={f}>{r[f as keyof typeof r] as string}</td>
                        ))}
                        {extraKeys.map(k => (
                          <td key={k}>{r.extra[k] || ''}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <details style={{ marginTop: 8, fontSize: 12.5 }}>
                <summary>Rows per page ({rowsPerPage.length} pages)</summary>
                <div style={{ marginTop: 6, color: '#475569', lineHeight: 1.7 }}>
                  {rowsPerPage.map(([p, n]) => `p${p}: ${n}`).join(' • ')}
                </div>
              </details>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', marginTop: 12 }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
                  <input type="checkbox" checked={replace} onChange={e => setReplace(e.target.checked)} />
                  Replace existing rows of this PDF
                </label>
                <button type="button" className="btn btn-primary" disabled={Boolean(busy)} onClick={importAll}>
                  ✅ Import {records.length} rows
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
