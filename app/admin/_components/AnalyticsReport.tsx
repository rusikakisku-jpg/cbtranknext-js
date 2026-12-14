'use client';
/**
 * Exam Deep Analytics report (same layout & behaviour as the analytics worker):
 * header, overview cards, top-N toppers (masked roll), shift-wise (hardest → easiest colour),
 * cumulative raw-marks distribution (overall / male / female / each location A→Z), category table.
 * Customize: reorder / hide sections, custom title + font size, toppers count (saved per exam in
 * localStorage; ?title= &font_size= &toppers= in the URL win). Download PDF (html2pdf, A4, footer with
 * links + page numbers on every page) and Print (running footer on every page).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { AnalyticsData, DistRow } from '../_lib/analytics';
import { shiftDifficultyColor } from '../_lib/analytics-color';
import './analytics.css';

type Key = 'overview' | 'toppers' | 'shifts' | 'rawmarks' | 'rawmarks_male' | 'rawmarks_female' | 'locations' | 'category';
const DEFAULT_ORDER: Key[] = ['overview', 'toppers', 'shifts', 'rawmarks', 'rawmarks_male', 'rawmarks_female', 'locations', 'category'];
const loadScript = (src: string) => new Promise<void>((resolve, reject) => {
  if (document.querySelector(`script[src="${src}"]`)) { resolve(); return; }
  const s = document.createElement('script'); s.src = src; s.async = true; s.onload = () => resolve(); s.onerror = () => reject(new Error('Could not load PDF library')); document.head.appendChild(s);
});
const fmt = (n: number) => Number(n || 0).toLocaleString('en-IN');

function DistTable({ rows, cats, totalColor }: { rows: DistRow[]; cats: string[]; totalColor?: string }) {
  return (
    <div className="r-table-wrap">
      <table>
        <thead><tr><th>Raw Marks Range</th><th>Total Students</th>{cats.map(c => <th key={c}>{c}</th>)}</tr></thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.range}>
              <td className="b">{r.range}</td>
              <td className="bb" style={totalColor ? { color: totalColor } : undefined}>{fmt(r.total_students)}</td>
              {cats.map(c => <td key={c} className="cv">{fmt(r.categories[c] || 0)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AnalyticsReport({ data, base, initialTitle, initialFontSize, initialToppers }: {
  data: AnalyticsData; base: string; initialTitle: string; initialFontSize: string; initialToppers: number;
}) {
  const { exam, overview, top_10_candidates: top, shifts_breakdown: shifts, category_breakdown: catRows } = data;
  const cats = data.available_categories.length ? data.available_categories : ['UR', 'OBC', 'EWS', 'SC', 'ST'];
  const id = exam.exam_id;
  const K = { sec: `cbtrank_sections_${id}`, title: `cbtrank_title_${id}`, font: `cbtrank_fontsize_${id}`, top: `cbtrank_toppers_${id}` };

  const [order, setOrder] = useState<Key[]>(DEFAULT_ORDER);
  const [hidden, setHidden] = useState<Record<string, boolean>>({});
  const [title, setTitle] = useState(initialTitle);
  const [fontSize, setFontSize] = useState(initialFontSize);
  const [toppers, setToppers] = useState(initialToppers);
  const [open, setOpen] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const reportRef = useRef<HTMLDivElement>(null);
  const loaded = useRef(false);

  // set after mount only: a server-rendered clock would differ from the browser's → hydration error (#418)
  const [generatedAt, setGeneratedAt] = useState('');
  useEffect(() => {
    const now = new Date();
    const d = now.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric' });
    const t = now.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }).toUpperCase();
    setGeneratedAt(`${d} at ${t}`);
  }, []);

  // load saved preferences (URL params win, like the worker)
  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const saved = JSON.parse(localStorage.getItem(K.sec) || 'null');
      if (Array.isArray(saved)) {
        const keys = saved.map((s: { key: string }) => s.key).filter((k: string) => (DEFAULT_ORDER as string[]).includes(k)) as Key[];
        setOrder([...keys, ...DEFAULT_ORDER.filter(k => !keys.includes(k))]);
        setHidden(Object.fromEntries(saved.filter((s: { visible: boolean }) => !s.visible).map((s: { key: string }) => [s.key, true])));
      }
      if (!sp.get('title') && !sp.get('custom_title')) { const t = localStorage.getItem(K.title); if (t) setTitle(t); }
      if (!sp.get('font_size') && !sp.get('title_font_size') && !sp.get('size')) { const f = localStorage.getItem(K.font); if (f) setFontSize(f); }
      if (!sp.get('toppers') && !sp.get('top') && !sp.get('toppers_limit')) { const n = parseInt(localStorage.getItem(K.top) || '', 10); if (n >= 1 && n <= 100) setToppers(n); }
    } catch { /* private mode */ }
    loaded.current = true;
  }, [K.sec, K.title, K.font, K.top]);

  // persist
  useEffect(() => {
    if (!loaded.current) return;
    try {
      localStorage.setItem(K.sec, JSON.stringify(order.map(k => ({ key: k, visible: !hidden[k] }))));
      if (title.trim()) localStorage.setItem(K.title, title.trim()); else localStorage.removeItem(K.title);
      if (fontSize) localStorage.setItem(K.font, fontSize); else localStorage.removeItem(K.font);
      localStorage.setItem(K.top, String(toppers));
    } catch { /* ignore */ }
  }, [order, hidden, title, fontSize, toppers, K.sec, K.title, K.font, K.top]);

  const shownTitle = title.trim() || exam.title;
  useEffect(() => { document.title = `${shownTitle} - CBT Rank Analysis`; }, [shownTitle]);

  const fontPx = /^\d+$/.test(fontSize) ? Math.min(Math.max(parseInt(fontSize, 10), 8), 72) : 0;
  const available: Record<Key, boolean> = {
    overview: true, toppers: top.length > 0, shifts: shifts.length > 0,
    rawmarks: data.raw_marks_distribution.length > 0, rawmarks_male: data.raw_marks_distribution_male.length > 0,
    rawmarks_female: data.raw_marks_distribution_female.length > 0, locations: data.location_raw_marks_tables.length > 0, category: catRows.length > 0,
  };
  const titles: Record<Key, string> = {
    overview: 'Overview Summary Cards', toppers: `Top ${toppers} Candidates (Highest Marks)`, shifts: 'Shift-Wise Average Marks & Category Breakdown',
    rawmarks: 'Raw Marks Distribution (Overall)', rawmarks_male: 'Raw Marks Distribution (Male)', rawmarks_female: 'Raw Marks Distribution (Female)',
    locations: 'Location-Wise Raw Marks Distribution (All Tables)', category: 'Category-Wise Candidate Breakdown',
  };
  const listKeys = order.filter(k => available[k]);
  const move = (k: Key, dir: -1 | 1) => setOrder(o => {
    const vis = o.filter(x => available[x]); const i = vis.indexOf(k), j = i + dir;
    if (i < 0 || j < 0 || j >= vis.length) return o;
    const a = o.indexOf(vis[i]), b = o.indexOf(vis[j]); const n = [...o]; [n[a], n[b]] = [n[b], n[a]]; return n;
  });
  const reset = () => {
    setOrder(DEFAULT_ORDER); setHidden({}); setTitle(''); setFontSize(''); setToppers(10);
    try { [K.sec, K.title, K.font, K.top].forEach(k => localStorage.removeItem(k)); } catch { /* ignore */ }
  };

  const downloadPDF = useCallback(async () => {
    const el = reportRef.current; if (!el) return;
    setPdfBusy(true); setMsg('');
    try {
      await loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js');
      window.scrollTo(0, 0);
      document.body.classList.add('pdf-render-mode');
      await new Promise(r => setTimeout(r, 150));
      type Pdf = { internal: { getNumberOfPages: () => number; pageSize: { getWidth: () => number; getHeight: () => number } }; setPage: (n: number) => void; setDrawColor: (...a: number[]) => void; setLineWidth: (n: number) => void; line: (...a: number[]) => void; setFontSize: (n: number) => void; setFont: (a: string, b: string) => void; setTextColor: (...a: number[]) => void; text: (t: string, x: number, y: number, o?: object) => void; getTextWidth: (t: string) => number; textWithLink: (t: string, x: number, y: number, o: object) => void };
      const h2p = (window as unknown as { html2pdf: () => { set: (o: object) => { from: (e: HTMLElement) => { toPdf: () => { get: (k: string) => { then: (fn: (p: Pdf) => void) => { save: () => Promise<void> } } } } } } }).html2pdf;
      await h2p().set({
        margin: [8, 8, 14, 8], filename: `CBTRank_Exam_Analysis_${id.replace(/[^\w.-]+/g, '_')}.pdf`,
        image: { type: 'jpeg', quality: 0.98 }, enableLinks: true,
        html2canvas: { scale: 2, useCORS: true, logging: false, backgroundColor: '#ffffff', scrollX: 0, scrollY: 0, windowWidth: 1024 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }, pagebreak: { mode: ['css', 'legacy'] },
      }).from(el).toPdf().get('pdf').then(pdf => {
        const pages = pdf.internal.getNumberOfPages(); const W = pdf.internal.pageSize.getWidth(), H = pdf.internal.pageSize.getHeight();
        for (let i = 1; i <= pages; i++) {
          pdf.setPage(i); const y = H - 5;
          pdf.setDrawColor(203, 213, 225); pdf.setLineWidth(0.2); pdf.line(8, y - 2.5, W - 8, y - 2.5);
          pdf.setFontSize(7.5); pdf.setFont('helvetica', 'normal'); pdf.setTextColor(100, 116, 139);
          pdf.text('CBTRank Official Analytics', 8, y);
          const t1 = 'Telegram: @cbtrank', sep = ' • ', t2 = 'cbtrank.com';
          const w1 = pdf.getTextWidth(t1), ws = pdf.getTextWidth(sep), w2 = pdf.getTextWidth(t2); const x = W / 2 - (w1 + ws + w2) / 2;
          pdf.setTextColor(2, 132, 199); pdf.textWithLink(t1, x, y, { url: 'https://t.me/cbtrank' });
          pdf.setTextColor(100, 116, 139); pdf.text(sep, x + w1, y);
          pdf.setTextColor(2, 132, 199); pdf.textWithLink(t2, x + w1 + ws, y, { url: 'https://cbtrank.com' });
          pdf.setTextColor(100, 116, 139); pdf.text(`Page ${i} of ${pages}`, W - 8, y, { align: 'right' });
        }
      }).save();
    } catch (e) {
      setMsg('⚠️ ' + (e instanceof Error ? e.message : 'PDF failed') + ' — opening Print instead.');
      window.print();
    } finally { document.body.classList.remove('pdf-render-mode'); setPdfBusy(false); }
  }, [id]);

  const sections: Record<Key, React.ReactNode> = {
    overview: (
      <div className="r-stats">
        <div className="r-stat"><div className="l">Total Students</div><div className="v">{fmt(overview.total_candidates)}</div><div className="s">Across {overview.shifts_summary.total_shifts} Shifts</div></div>
        <div className="r-stat male"><div className="l">Total Male</div><div className="v">{fmt(overview.gender_distribution.male.count)}</div><div className="s">{overview.gender_distribution.male.percentage}% of total</div></div>
        <div className="r-stat female"><div className="l">Total Female</div><div className="v">{fmt(overview.gender_distribution.female.count)}</div><div className="s">{overview.gender_distribution.female.percentage}% of total</div></div>
        <div className="r-stat avg"><div className="l">Overall Average</div><div className="v">{overview.marks_summary.overall_average_marks}</div><div className="s">Average Marks</div></div>
      </div>
    ),
    toppers: (
      <div className="r-block">
        <h2 className="r-title">⭐ Top {toppers} Candidates (Highest Marks)</h2>
        <div className="r-table-wrap"><table><thead><tr><th style={{ width: '50%' }}>Roll No</th><th style={{ width: '50%' }}>Marks</th></tr></thead>
          <tbody>{top.slice(0, toppers).map(c => <tr key={c.rank}><td><span className="r-roll">{c.roll_no}</span></td><td className="b">{c.total_marks}</td></tr>)}</tbody></table></div>
      </div>
    ),
    shifts: (
      <div className="r-block">
        <h2 className="r-title">📅 Shift-Wise Average Marks &amp; Category Breakdown (Hardest to Easiest)</h2>
        <div className="r-table-wrap"><table>
          <thead><tr><th>Sl no</th><th>Date</th><th>Shift / Timing</th><th>Total</th>{cats.map(c => <th key={c}>{c}</th>)}<th>Shift Avg</th></tr></thead>
          <tbody>{shifts.map((s, i) => (
            <tr key={`${s.shift_date}|${s.shift_time}`}>
              <td className="muted b">{i + 1}</td><td className="b nw">{s.shift_date}</td><td className="nw">{s.shift_time}</td><td className="b">{fmt(s.total_students)}</td>
              {cats.map(c => <td key={c} className="cv">{s.categories[c] || 0}</td>)}
              <td className="r-avg" style={{ backgroundColor: shiftDifficultyColor(i, shifts.length) }}>{s.shift_avg_marks}</td>
            </tr>))}
          </tbody></table></div>
      </div>
    ),
    rawmarks: <div className="r-block"><h2 className="r-title">📊 Raw Marks Distribution &amp; Cumulative Candidate Breakdown (Overall Category-Wise)</h2><DistTable rows={data.raw_marks_distribution} cats={cats} /></div>,
    rawmarks_male: <div className="r-block"><h2 className="r-title">📊 Male - Raw Marks Distribution &amp; Cumulative Candidate Breakdown</h2><DistTable rows={data.raw_marks_distribution_male} cats={cats} totalColor="#0284c7" /></div>,
    rawmarks_female: <div className="r-block"><h2 className="r-title">📊 Female - Raw Marks Distribution &amp; Cumulative Candidate Breakdown</h2><DistTable rows={data.raw_marks_distribution_female} cats={cats} totalColor="#e11d48" /></div>,
    locations: (
      <div className="r-block">
        {data.location_raw_marks_tables.map(t => (
          <div className="r-loc" key={t.location}>
            <div className="r-loc-head"><div className="n">📍 Location: <b>{t.location}</b></div><div className="c">Total Candidates: <b>{fmt(t.total_candidates)}</b></div></div>
            <DistTable rows={t.distribution} cats={cats} />
          </div>
        ))}
      </div>
    ),
    category: (
      <div className="r-block">
        <h2 className="r-title">🏷️ Category-Wise Candidate Breakdown</h2>
        <div className="r-table-wrap"><table>
          <thead><tr><th>Category</th><th>Total Students</th><th>Male</th><th>Female</th><th>Average Marks</th><th>Highest Score</th><th>Lowest Score</th></tr></thead>
          <tbody>{catRows.map(c => (
            <tr key={c.category}>
              <td><span className="r-cat">{c.category}</span></td><td className="b">{fmt(c.candidates)}</td>
              <td className="b male">{fmt(c.male)}</td><td className="b female">{fmt(c.female)}</td>
              <td><span className="r-avgb">{c.avg_marks}</span></td><td className="b">{c.max_marks}</td><td className="b">{c.min_marks}</td>
            </tr>))}
          </tbody></table></div>
      </div>
    ),
  };

  return (
    <div className="cbt-report">
      <div className="r-actions no-print">
        <div className="r-btns">
          <button type="button" className="btn btn-danger btn-sm" onClick={downloadPDF} disabled={pdfBusy}>{pdfBusy ? '⏳ Generating PDF…' : '📄 Download PDF'}</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => window.print()}>🖨️ Print</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpen(true)}>⚙️ Customize</button>
          <a className="btn btn-secondary btn-sm" href={`${base}/api/analytics?exam_id=${encodeURIComponent(id)}`} target="_blank" rel="noopener">{'{ }'} JSON</a>
        </div>
        <form className="r-search" method="GET" action={`${base}/analytics`}>
          <input className="form-control" name="exam_id" defaultValue={id} placeholder="Exact Exam ID…" required aria-label="Exam ID" />
          <button type="submit" className="btn btn-primary btn-sm">Search</button>
        </form>
      </div>
      {msg && <div className="cbt-note warn no-print" style={{ marginBottom: 10 }}>{msg}</div>}
      <div className="r-match no-print">Matched <b>{data.filter_criteria.matched_table}.{data.filter_criteria.matched_column}</b> = “{id}”</div>

      <div className="r-paper-wrap">
      <div className="r-paper" ref={reportRef}>
        <div className="r-head">
          <h1 className="r-h1" style={fontPx ? { fontSize: `${fontPx}px` } : undefined} title={shownTitle}>{shownTitle}</h1>
          <a href="https://t.me/cbtrank" target="_blank" rel="noopener noreferrer" className="r-by">Generated by CBT Rank</a>
          <div className="r-dt">Generated on {generatedAt}</div>
        </div>
        {order.filter(k => available[k] && !hidden[k]).map(k => <div key={k} className="r-section" data-key={k}>{sections[k]}</div>)}
        <div className="r-doc-foot">Total Shifts: {overview.shifts_summary.total_shifts} • Generated: {generatedAt}</div>
      </div>
      </div>

      <div className="r-print-foot" aria-hidden>
        <span>CBTRank Official Analytics</span>
        <span><a href="https://t.me/cbtrank">Telegram: @cbtrank</a> • <a href="https://cbtrank.com">cbtrank.com</a></span>
      </div>

      {open && (
        <div className="cbt-modal-overlay no-print" role="dialog" aria-modal="true" aria-label="Customize report" onMouseDown={e => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div className="cbt-modal-box" style={{ maxWidth: 520 }}>
            <div className="cbt-modal-head"><h3>⚙️ Customize Report Layout</h3><button type="button" className="cbt-modal-x" onClick={() => setOpen(false)} aria-label="Close">✕</button></div>
            <div className="cbt-modal-body">
              <div className="form-group">
                <label htmlFor="r-title">Report Title</label>
                <input id="r-title" className="form-control" value={title} placeholder={exam.title} onChange={e => setTitle(e.target.value)} />
              </div>
              <div className="form-group">
                <label htmlFor="r-font" className="cbt-label-row"><span>Title Font Size (px)</span><span className="cbt-label-note">{fontPx ? `${fontPx}px` : 'Default (18px)'}</span></label>
                <div className="r-range"><input type="range" min={12} max={36} value={fontPx || 18} onChange={e => setFontSize(e.target.value)} aria-label="Title font size" />
                  <input id="r-font" type="number" min={10} max={60} className="form-control" value={fontSize} placeholder="18" onChange={e => setFontSize(e.target.value.replace(/\D/g, ''))} /></div>
              </div>
              <div className="form-group">
                <label htmlFor="r-top" className="cbt-label-row"><span>Top Candidates to Show</span><span className="cbt-label-note">{toppers} Candidates</span></label>
                <div className="r-range"><input type="range" min={1} max={50} value={Math.min(toppers, 50)} onChange={e => setToppers(parseInt(e.target.value, 10))} aria-label="Toppers count" />
                  <input id="r-top" type="number" min={1} max={100} className="form-control" value={toppers} onChange={e => { const n = parseInt(e.target.value, 10); setToppers(Number.isFinite(n) ? Math.min(Math.max(n, 1), 100) : 1); }} /></div>
              </div>
              <p className="cbt-form-hint" style={{ margin: '6px 0 10px' }}>Use ▲ ▼ to reorder sections and the checkbox to show / hide them. Applies to PDF and Print.</p>
              <div className="r-seclist">
                {listKeys.map((k, i) => (
                  <div className="r-secitem" key={k}>
                    <label><input type="checkbox" checked={!hidden[k]} onChange={e => setHidden(h => ({ ...h, [k]: !e.target.checked }))} /> {titles[k]}</label>
                    <span className="r-secbtns"><button type="button" className="cbt-mini" disabled={i === 0} onClick={() => move(k, -1)} aria-label="Move up">▲</button>
                      <button type="button" className="cbt-mini" disabled={i === listKeys.length - 1} onClick={() => move(k, 1)} aria-label="Move down">▼</button></span>
                  </div>
                ))}
              </div>
            </div>
            <div className="r-modal-foot">
              <button type="button" className="btn btn-secondary btn-sm" onClick={reset}>Reset Default</button>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setOpen(false)}>Done</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
