/**
 * Free, deterministic result-PDF table parser (no AI, no server cost).
 *
 * Input: the text items pdf.js reports for every page (string + position).
 * Output: one row per candidate with the exact cells printed in the PDF, the page number and
 * the row's rectangle on the page (for the public yellow highlight).
 *
 * Handles the usual Govt result layouts:
 *  - "table" mode: a header row (Roll No / Name / Father's Name / Category / Marks …) with one
 *    candidate per line, including side-by-side layouts where the header repeats
 *    (Sl | Roll | Name || Sl | Roll | Name) and names that wrap onto a second line.
 *  - "roll-list" mode: lists that only print roll numbers (RRB / SSC qualified lists), one or
 *    many per line.
 * Only text that is really in the PDF is ever returned — nothing is guessed.
 */

export interface RawItem {
  str: string;
  /** top-left origin, PDF units */
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface RawPage {
  pageNumber: number;
  width: number;
  height: number;
  items: RawItem[];
}

export type FieldKey =
  | 'roll_number'
  | 'candidate_name'
  | 'dob'
  | 'category'
  | 'gender'
  | 'rank_or_merit'
  | 'marks'
  | 'status_text'
  | 'post_name'
  | 'remarks'
  | 'row_or_serial'
  | 'extra'
  | 'ignore';

export const FIELD_LABELS: Record<FieldKey, string> = {
  roll_number: 'Roll Number',
  candidate_name: 'Candidate Name',
  dob: 'Date of Birth (stored, never shown publicly)',
  category: 'Category',
  gender: 'Gender',
  rank_or_merit: 'Rank / Merit',
  marks: 'Marks / Score',
  status_text: 'Status / Result',
  post_name: 'Post',
  remarks: 'Remarks',
  row_or_serial: 'Serial No.',
  extra: 'Other (shown with header name)',
  ignore: 'Ignore column',
};

export interface Cell {
  text: string;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  /** the original text runs merged into this cell (to re-split at column borders) */
  parts?: Array<{ text: string; x0: number; x1: number; y0: number; y1: number }>;
}

/** true if the cell, or any text run merged into it, matches */
function cellHas(c: Cell, test: (s: string) => boolean): boolean {
  return test(c.text) || (c.parts?.some(p => test(p.text)) ?? false);
}

interface Line {
  page: number;
  y0: number;
  y1: number;
  yc: number;
  h: number;
  cells: Cell[];
  text: string;
}

export interface Column {
  index: number;
  header: string;
  x0: number;
  x1: number;
  field: FieldKey;
  group: number;
}

export interface ParsedRow {
  page: number;
  group: number;
  /** values by column index (table mode) */
  values: Record<number, string>;
  roll: string;
  snippet: string;
  box: { x0: number; y0: number; x1: number; y1: number };
  pageW: number;
  pageH: number;
}

export interface ParseResult {
  mode: 'table' | 'roll-list';
  columns: Column[];
  rows: ParsedRow[];
  stats: {
    pages: number;
    textItems: number;
    pagesWithRows: number;
    duplicateRolls: number;
  };
  warnings: string[];
}

export const DEFAULT_ROLL_PATTERN = '^(?=[A-Z0-9/-]*\\d{5})[A-Z0-9][A-Z0-9/-]{4,24}$';

const ROLL_HEADER_RE = /(roll|reg(?:n|d|istration)?\.?\s*(?:no|number|id)|registration|application|admit|ticket|enrol|hall\s*ticket)/i;

const HEADER_RULES: Array<[RegExp, FieldKey]> = [
  [/^(sl|s\s*\.?\s*no|sr|serial|#|s\.?\s*n\.?)\b/i, 'row_or_serial'],
  [ROLL_HEADER_RE, 'roll_number'],
  [/(father|mother|husband|guardian|parent|spouse|\bs\/o\b|\bd\/o\b|\bw\/o\b)/i, 'extra'],
  [/(d\.?\s*o\.?\s*b\b|birth)/i, 'dob'],
  [/name/i, 'candidate_name'],
  [/(category|caste|\bcat\b|community)/i, 'category'],
  [/(gender|\bsex\b)/i, 'gender'],
  [/(rank|merit|position)/i, 'rank_or_merit'],
  [/(remark)/i, 'remarks'],
  [/(marks|score|total|percent|%|aggregate)/i, 'marks'],
  [/(status|result|qualif|selected|recommend)/i, 'status_text'],
  [/(post|service|cadre|designation|department)/i, 'post_name'],
];

export function guessField(header: string): FieldKey {
  const h = header.trim();
  for (const [re, f] of HEADER_RULES) if (re.test(h)) return f;
  return 'extra';
}

const norm = (s: string) => s.replace(/\s+/g, ' ').trim();

/** Split one pdf.js item into sub-cells when it contains wide gaps ("1   2201   RAM"). */
function splitItem(it: RawItem, splitSingleSpaces: boolean): RawItem[] {
  const s = it.str;
  const re = splitSingleSpaces ? /\S+/g : /\S+(?: \S+)*/g;
  const parts: Array<{ t: string; i: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) parts.push({ t: m[0], i: m.index });
  if (parts.length <= 1) {
    const t = norm(s);
    if (!t) return [];
    const lead = s.length - s.trimStart().length;
    const cw = s.length > 0 ? it.w / s.length : 0;
    return [{ ...it, str: t, x: it.x + lead * cw, w: Math.max(cw * t.length, 0.1) }];
  }
  const cw = s.length > 0 ? it.w / s.length : 0;
  return parts.map(p => ({ str: p.t, x: it.x + p.i * cw, y: it.y, w: Math.max(p.t.length * cw, 0.1), h: it.h }));
}

function buildLines(page: RawPage, splitSingleSpaces: boolean): Line[] {
  const items = page.items
    .flatMap(it => splitItem(it, splitSingleSpaces))
    .filter(it => it.str && it.h > 0)
    .sort((a, b) => a.y + a.h / 2 - (b.y + b.h / 2) || a.x - b.x);

  const lines: Line[] = [];
  let cur: { items: RawItem[]; yc: number; h: number } | null = null;
  for (const it of items) {
    const yc = it.y + it.h / 2;
    if (cur && Math.abs(yc - cur.yc) <= 0.45 * Math.min(it.h, cur.h)) {
      cur.items.push(it);
      const n = cur.items.length;
      cur.yc = (cur.yc * (n - 1) + yc) / n;
      cur.h = Math.max(cur.h, it.h);
    } else {
      if (cur) lines.push(finishLine(page.pageNumber, cur.items, splitSingleSpaces));
      cur = { items: [it], yc, h: it.h };
    }
  }
  if (cur) lines.push(finishLine(page.pageNumber, cur.items, splitSingleSpaces));
  return lines;
}

/** word-level pieces of a text run (positions estimated per character) */
function wordParts(it: RawItem): NonNullable<Cell['parts']> {
  const cw = it.str.length > 0 ? it.w / it.str.length : 0;
  const out: NonNullable<Cell['parts']> = [];
  const re = /\S+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(it.str))) {
    out.push({ text: m[0], x0: it.x + m.index * cw, x1: it.x + (m.index + m[0].length) * cw, y0: it.y, y1: it.y + it.h });
  }
  return out.length ? out : [{ text: it.str, x0: it.x, x1: it.x + it.w, y0: it.y, y1: it.y + it.h }];
}

function finishLine(pageNumber: number, items: RawItem[], splitSingleSpaces: boolean): Line {
  items.sort((a, b) => a.x - b.x);
  const cells: Cell[] = [];
  for (const it of items) {
    const prev = cells[cells.length - 1];
    const gap = prev ? it.x - prev.x1 : Infinity;
    const fh = it.h;
    // Merge words of the same cell; a column gap is normally wider than ~0.6 em.
    if (prev && !splitSingleSpaces && gap < 0.6 * fh) {
      prev.text = gap > 0.1 * fh ? `${prev.text} ${it.str}` : `${prev.text}${it.str}`;
      prev.x1 = Math.max(prev.x1, it.x + it.w);
      prev.y0 = Math.min(prev.y0, it.y);
      prev.y1 = Math.max(prev.y1, it.y + it.h);
      prev.parts?.push({ text: it.str, x0: it.x, x1: it.x + it.w, y0: it.y, y1: it.y + it.h });
    } else {
      const part = { text: it.str, x0: it.x, x1: it.x + it.w, y0: it.y, y1: it.y + it.h };
      cells.push({ ...part, parts: [part] });
    }
  }
  const y0 = Math.min(...cells.map(c => c.y0));
  const y1 = Math.max(...cells.map(c => c.y1));
  return {
    page: pageNumber,
    y0,
    y1,
    yc: (y0 + y1) / 2,
    h: y1 - y0,
    cells,
    text: cells.map(c => c.text).join('  '),
  };
}

function overlap(a0: number, a1: number, b0: number, b1: number) {
  return Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
}

function columnFor(cell: Cell, cols: Column[]): Column | null {
  let best: Column | null = null;
  let bestOv = 0;
  for (const c of cols) {
    const ov = overlap(cell.x0, cell.x1, c.x0, c.x1);
    if (ov > bestOv) {
      bestOv = ov;
      best = c;
    }
  }
  if (best) return best;
  // No overlap: nearest column centre (data often sits a little left/right of its header)
  const cc = (cell.x0 + cell.x1) / 2;
  let nearest: Column | null = null;
  let dist = Infinity;
  for (const c of cols) {
    const d = Math.abs((c.x0 + c.x1) / 2 - cc);
    if (d < dist) {
      dist = d;
      nearest = c;
    }
  }
  return nearest;
}

/** The header row(s): the line with "Roll No" plus adjacent lines of a multi-line header cell. */
function findHeaderBlock(lines: Line[], rollRe: RegExp): Line[] | null {
  const hasRoll = (l: Line) => l.cells.some(c => cellHas(c, t => rollRe.test(t.replace(/\s+/g, ''))));
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i];
    if (ln.cells.length < 2 || hasRoll(ln)) continue;
    if (!ln.cells.some(c => ROLL_HEADER_RE.test(c.text))) continue;
    // A title/notice line spans several header cells; a real header fragment ("Sl." / "No.",
    // "Name of the" / "Candidate") sits inside ONE column.
    const tableSpan = ln.cells[ln.cells.length - 1].x1 - ln.cells[0].x0;
    const isFragmentLine = (l: Line) =>
      l.cells.every(
        c =>
          c.x1 - c.x0 < 0.4 * tableSpan &&
          ln.cells.filter(m => overlap(c.x0, c.x1, m.x0, m.x1) > 0).length <= 1
      );
    const block = [ln];
    for (let j = i - 1; j >= 0 && block.length < 5; j--) {
      const up = lines[j];
      if (up.page !== ln.page || hasRoll(up) || block[0].y0 - up.y1 > 0.8 * ln.h || !isFragmentLine(up)) break;
      block.unshift(up);
    }
    for (let j = i + 1; j < lines.length && block.length < 6; j++) {
      const dn = lines[j];
      if (dn.page !== ln.page || hasRoll(dn) || dn.y0 - block[block.length - 1].y1 > 0.8 * ln.h || !isFragmentLine(dn)) break;
      block.push(dn);
    }
    return block;
  }
  return null;
}

function buildColumns(block: Line[], mainLine: Line): Column[] {
  type Frag = { y: number; t: string };
  const cols: Array<Column & { frags: Frag[] }> = mainLine.cells.map((c, i) => ({
    index: i,
    header: c.text,
    x0: c.x0,
    x1: c.x1,
    field: 'extra' as FieldKey,
    group: 0,
    frags: [{ y: c.y0, t: c.text }],
  }));
  for (const ln of block) {
    if (ln === mainLine) continue;
    for (const c of ln.cells) {
      let col = null as (typeof cols)[number] | null;
      let best = 0;
      for (const k of cols) {
        const ov = overlap(c.x0, c.x1, k.x0, k.x1);
        if (ov > best) {
          best = ov;
          col = k;
        }
      }
      if (col) {
        col.frags.push({ y: c.y0, t: c.text });
        col.x0 = Math.min(col.x0, c.x0);
        col.x1 = Math.max(col.x1, c.x1);
      } else {
        cols.push({ index: cols.length, header: c.text, x0: c.x0, x1: c.x1, field: 'extra', group: 0, frags: [{ y: c.y0, t: c.text }] });
      }
    }
  }
  cols.sort((a, b) => a.x0 - b.x0);
  const out: Column[] = cols.map((c, i) => {
    const header = norm(c.frags.sort((a, b) => a.y - b.y).map(f => f.t).join(' '));
    return { index: i, header, x0: c.x0, x1: c.x1, field: guessField(header), group: 0 };
  });
  // Side-by-side layouts: every extra roll column starts a new group (with its serial column).
  const rollIdx = out.filter(c => c.field === 'roll_number').map(c => c.index);
  if (rollIdx.length > 1) {
    const starts = rollIdx.map(ri => (ri > 0 && out[ri - 1].field === 'row_or_serial' ? ri - 1 : ri));
    out.forEach(c => {
      let g = 0;
      starts.forEach((s, gi) => {
        if (c.index >= s) g = gi;
      });
      c.group = g;
    });
  }
  // A field may appear only once per group; later duplicates become "Other".
  const seen = new Set<string>();
  for (const c of out) {
    if (c.field === 'extra') continue;
    const k = `${c.group}:${c.field}`;
    if (seen.has(k)) c.field = 'extra';
    else seen.add(k);
  }
  return out;
}

/**
 * Fixed-width reports (SSC lists) print several headers in one text run — "CAT1 CAT2 CAT3 RANK" —
 * while the data below sits in separate columns. Split such a header cell at every word whose
 * x-position is where data cells regularly start (≥ 3 rows and ≥ 1% of rows). Ordinary multi-word
 * headers ("Name of the Candidate") are untouched because no data starts under "of"/"the".
 */
function splitHeaderByDataStarts(header: Line, dataLines: Line[]): Line {
  if (dataLines.length === 0) return header;
  const starts: number[] = [];
  for (const l of dataLines) for (const c of l.cells) for (const p of c.parts || [c]) starts.push(p.x0);
  const need = Math.max(3, Math.ceil(dataLines.length * 0.01));
  const countNear = (x: number) => {
    let n = 0;
    for (const s of starts) if (Math.abs(s - x) <= 1.5) n++;
    return n;
  };
  let changed = false;
  const cells: Cell[] = [];
  for (const c of header.cells) {
    const words: Array<{ t: string; i: number }> = [];
    const re = /\S+/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(c.text))) words.push({ t: m[0], i: m.index });
    if (words.length < 2) {
      cells.push(c);
      continue;
    }
    const cw = (c.x1 - c.x0) / c.text.length;
    const xs = words.map(w => c.x0 + w.i * cw);
    const cut = words.map((w, k) => k === 0 || countNear(xs[k]) >= need);
    if (!cut.some((v, k) => k > 0 && v)) {
      cells.push(c);
      continue;
    }
    changed = true;
    let cur: Cell | null = null;
    words.forEach((w, k) => {
      const x0 = xs[k];
      const x1 = x0 + w.t.length * cw;
      if (cut[k] || !cur) {
        if (cur) cells.push(cur);
        cur = { text: w.t, x0, x1, y0: c.y0, y1: c.y1 };
      } else {
        cur.text = `${cur.text} ${w.t}`;
        cur.x1 = x1;
      }
    });
    if (cur) cells.push(cur);
  }
  if (!changed) return header;
  return { ...header, cells, text: cells.map(x => x.text).join('  ') };
}

function splitCellsAtColumns(cells: Cell[], cols: Column[]): Cell[] {
  const out: Cell[] = [];
  // a single text run that itself crosses a column border ("SL\\8497 3") is cut into words
  const crosses = (p: { x0: number; x1: number }) =>
    cols.filter(k => overlap(p.x0, p.x1, k.x0, k.x1) > Math.min(2, (p.x1 - p.x0) * 0.25)).length > 1;
  for (const c of cells) {
    const parts = (c.parts || []).flatMap(p => (crosses(p) && /\s/.test(p.text.trim()) ? wordParts({ str: p.text, x: p.x0, y: p.y0, w: p.x1 - p.x0, h: p.y1 - p.y0 }) : [p]));
    if (parts.length < 2) {
      out.push(c);
      continue;
    }
    const colOf = parts.map(p => columnFor({ text: p.text, x0: p.x0, x1: p.x1, y0: p.y0, y1: p.y1 }, cols)?.index ?? -1);
    if (colOf.every(v => v === colOf[0])) {
      out.push(c);
      continue;
    }
    let cur: Cell | null = null;
    let curCol = -2;
    parts.forEach((p, k) => {
      if (!cur || colOf[k] !== curCol) {
        if (cur) out.push(cur);
        cur = { text: p.text, x0: p.x0, x1: p.x1, y0: p.y0, y1: p.y1, parts: [p] };
        curCol = colOf[k];
      } else {
        const gap = p.x0 - cur.x1;
        cur.text = gap > 0.1 * (p.y1 - p.y0) ? `${cur.text} ${p.text}` : `${cur.text}${p.text}`;
        cur.x1 = Math.max(cur.x1, p.x1);
        cur.parts?.push(p);
      }
    });
    if (cur) out.push(cur);
  }
  return out;
}

export function parseResultPages(
  pages: RawPage[],
  opts: { rollPattern?: string } = {}
): ParseResult {
  const warnings: string[] = [];
  let rollRe: RegExp;
  try {
    rollRe = new RegExp(opts.rollPattern || DEFAULT_ROLL_PATTERN, 'i');
  } catch {
    rollRe = new RegExp(DEFAULT_ROLL_PATTERN, 'i');
    warnings.push('Custom roll-number pattern was invalid; the default pattern was used.');
  }
  const isRoll = (s: string) => rollRe.test(s.replace(/\s+/g, ''));

  const textItems = pages.reduce((n, p) => n + p.items.length, 0);
  const dims = new Map(pages.map(p => [p.pageNumber, { w: p.width, h: p.height }]));
  const allLines = pages.flatMap(p => buildLines(p, false));
  const firstPage = pages[0]?.pageNumber || 1;
  const block = findHeaderBlock(allLines.filter(l => l.page <= firstPage + 2), rollRe);

  if (textItems === 0) {
    warnings.push('No selectable text found — this looks like a scanned/image PDF. Use "Extract with AI" for this file.');
  }

  const rows: ParsedRow[] = [];

  if (block) {
    const mainLine0 = block.find(l => l.cells.some(c => ROLL_HEADER_RE.test(c.text))) || block[0];
    const mainLine = splitHeaderByDataStarts(mainLine0, allLines.filter(l => l.cells.some(c => cellHas(c, isRoll))));
    if (mainLine !== mainLine0) block.splice(block.indexOf(mainLine0), 1, mainLine);
    const cols = buildColumns(block, mainLine);
    // Cells merged across a column border (fixed-width reports separate columns by ONE space)
    // are split back at the border, using the original text runs.
    for (const ln of allLines) {
      if (block.includes(ln) || ln === mainLine0) continue;
      ln.cells = splitCellsAtColumns(ln.cells, cols);
    }
    const headerTexts = new Set(block.map(l => norm(l.text).toLowerCase()));
    const groups = Array.from(new Set(cols.map(c => c.group)));
    const noAppend = new Set<FieldKey>(['roll_number', 'row_or_serial', 'ignore']);

    const assign = (ln: Line) => {
      const byGroup = new Map<number, { vals: Record<number, string>; cells: Cell[] }>();
      for (const cell of ln.cells) {
        const col = columnFor(cell, cols);
        if (!col) continue;
        const g = byGroup.get(col.group) || { vals: {}, cells: [] };
        g.vals[col.index] = g.vals[col.index] ? `${g.vals[col.index]} ${cell.text}` : cell.text;
        g.cells.push(cell);
        byGroup.set(col.group, g);
      }
      return byGroup;
    };

    // Pass 1: lines that carry a roll number are candidate rows.
    const dataLines: Array<{ line: Line; rows: ParsedRow[] }> = [];
    const orphans: Line[] = [];
    for (const ln of allLines) {
      if (block.includes(ln)) continue;
      if (headerTexts.has(norm(ln.text).toLowerCase())) continue;
      const dim = dims.get(ln.page) || { w: 1, h: 1 };
      const byGroup = assign(ln);
      const created: ParsedRow[] = [];
      for (const g of groups) {
        const entry = byGroup.get(g);
        if (!entry) continue;
        const { vals, cells } = entry;
        const rollCol = cols.find(c => c.group === g && c.field === 'roll_number');
        let roll = rollCol ? (vals[rollCol.index] || '').replace(/\s+/g, '') : '';
        if (!isRoll(roll)) {
          // roll number drifted into a neighbouring column — accept it only if unambiguous
          const cands = Object.entries(vals)
            .map(([idx, v]) => ({ idx: Number(idx), v: v.replace(/\s+/g, '') }))
            .filter(e => isRoll(e.v));
          if (cands.length !== 1) continue;
          roll = cands[0].v;
          if (rollCol) {
            vals[cands[0].idx] = '';
            vals[rollCol.index] = roll;
          }
        }
        const gCols = cols.filter(c => c.group === g);
        const x0 = Math.min(...gCols.map(c => c.x0), ...cells.map(c => c.x0));
        const x1 = Math.max(...gCols.map(c => c.x1), ...cells.map(c => c.x1));
        created.push({
          page: ln.page,
          group: g,
          values: vals,
          roll,
          snippet: cells.map(c => c.text).join('  '),
          box: { x0, y0: ln.y0, x1, y1: ln.y1 },
          pageW: dim.w,
          pageH: dim.h,
        });
      }
      if (created.length > 0) {
        rows.push(...created);
        dataLines.push({ line: ln, rows: created });
      } else {
        orphans.push(ln);
      }
    }

    // Pass 2: wrapped cell text (long names). PDFs either top-align a wrapped cell (extra
    // lines below the row) or centre it vertically (lines above AND below the row). Per column,
    // consecutive lines at normal line spacing form one cell block; a block goes to the row
    // whose own text is in it, else to the row its centre lines up with.
    type Frag = { yc: number; y0: number; y1: number; x: number; text: string; row?: ParsedRow };
    const rowLine = new Map<ParsedRow, Line>();
    const rowFrags = new Map<ParsedRow, Frag[]>();
    for (const d of dataLines) {
      for (const r of d.rows) {
        rowLine.set(r, d.line);
        rowFrags.set(
          r,
          d.line.cells
            .filter(c => columnFor(c, cols)?.group === r.group)
            .map(c => ({ yc: d.line.yc, y0: c.y0, y1: c.y1, x: c.x0, text: c.text }))
        );
      }
    }
    const buckets = new Map<string, Frag[]>();
    const push = (key: string, f: Frag) => {
      const arr = buckets.get(key) || [];
      arr.push(f);
      buckets.set(key, arr);
    };
    for (const d of dataLines) {
      for (const r of d.rows) {
        for (const col of cols) {
          if (col.group !== r.group || noAppend.has(col.field) || !r.values[col.index]) continue;
          push(`${r.page}|${col.index}`, { yc: d.line.yc, y0: d.line.y0, y1: d.line.y1, x: col.x0, text: r.values[col.index], row: r });
        }
      }
    }
    for (const ln of orphans) {
      if (ln.cells.some(c => cellHas(c, isRoll))) continue;
      for (const cell of ln.cells) {
        const col = columnFor(cell, cols);
        if (!col || noAppend.has(col.field)) continue;
        if (overlap(cell.x0, cell.x1, col.x0 - 12, col.x1 + 12) <= 0) continue;
        const f: Frag = { yc: ln.yc, y0: cell.y0, y1: cell.y1, x: cell.x0, text: cell.text };
        push(`${ln.page}|${col.index}`, f);
      }
    }
    const rowsOnPage = new Map<number, ParsedRow[]>();
    for (const r of rows) {
      const arr = rowsOnPage.get(r.page) || [];
      arr.push(r);
      rowsOnPage.set(r.page, arr);
    }
    const nearestRow = (page: number, group: number, yc: number, maxDist: number) => {
      let best: ParsedRow | null = null;
      let dist = Infinity;
      for (const r of rowsOnPage.get(page) || []) {
        if (r.group !== group) continue;
        const d = Math.abs((rowLine.get(r)?.yc ?? 0) - yc);
        if (d < dist) {
          dist = d;
          best = r;
        }
      }
      return best && dist <= maxDist ? best : null;
    };
    const assigned = new Map<ParsedRow, Map<number, Frag[]>>();
    const give = (r: ParsedRow, colIndex: number, f: Frag) => {
      const m = assigned.get(r) || new Map<number, Frag[]>();
      const arr = m.get(colIndex) || [];
      arr.push(f);
      m.set(colIndex, arr);
      assigned.set(r, m);
    };

    for (const [key, frags] of buckets) {
      if (!frags.some(f => !f.row)) continue;
      const [pageStr, colStr] = key.split('|');
      const page = Number(pageStr);
      const col = cols[Number(colStr)];
      frags.sort((a, b) => a.yc - b.yc);
      const blocks: Frag[][] = [];
      for (const f of frags) {
        const blk = blocks[blocks.length - 1];
        const prev = blk?.[blk.length - 1];
        const fs = prev ? (prev.y1 - prev.y0) / 1.05 : 0;
        if (prev && f.yc - prev.yc <= 1.2 * fs) blk.push(f);
        else blocks.push([f]);
      }
      for (const blk of blocks) {
        const loose = blk.filter(f => !f.row);
        if (loose.length === 0) continue;
        const owners = Array.from(new Set(blk.filter(f => f.row).map(f => f.row as ParsedRow)));
        const lineH = blk[0].y1 - blk[0].y0;
        if (owners.length === 1) {
          for (const f of loose) give(owners[0], col.index, f);
        } else if (owners.length === 0) {
          const centre = (blk[0].yc + blk[blk.length - 1].yc) / 2;
          const target = nearestRow(page, col.group, centre, 2 * lineH);
          if (target) for (const f of loose) give(target, col.index, f);
        } else {
          // rows packed at line spacing — attach each loose line to the nearest row's text
          for (const f of loose) {
            let best: ParsedRow | null = null;
            let dist = Infinity;
            for (const o of owners) {
              const d = Math.abs((rowLine.get(o)?.yc ?? 0) - f.yc);
              if (d < dist) {
                dist = d;
                best = o;
              }
            }
            if (best && dist <= 1.6 * lineH) give(best, col.index, f);
          }
        }
      }
    }

    for (const [r, byCol] of assigned) {
      const own = rowLine.get(r);
      for (const [colIndex, extra] of byCol) {
        const parts: Frag[] = [...extra];
        if (r.values[colIndex] && own) parts.push({ yc: own.yc, y0: own.y0, y1: own.y1, x: 0, text: r.values[colIndex], row: r });
        parts.sort((a, b) => a.yc - b.yc);
        r.values[colIndex] = norm(parts.map(p => p.text).join(' '));
        for (const f of extra) {
          r.box.y0 = Math.min(r.box.y0, f.y0);
          r.box.y1 = Math.max(r.box.y1, f.y1);
          rowFrags.get(r)?.push(f);
        }
      }
    }
    for (const r of rows) {
      const fr = (rowFrags.get(r) || []).slice().sort((a, b) => a.yc - b.yc || a.x - b.x);
      r.snippet = norm(fr.length ? fr.map(f => f.text).join('  ') : r.snippet).slice(0, 500);
    }

    if (rows.length === 0) {
      warnings.push('A header row was found but no candidate rows matched the roll-number pattern. Check the pattern below.');
    }
    return finish('table', cols, rows, pages, textItems, warnings);
  }

  // ── Roll-number-only lists ──
  const rollCol: Column = { index: 0, header: 'Roll Number', x0: 0, x1: 0, field: 'roll_number', group: 0 };
  for (const p of pages) {
    const lines = buildLines(p, true);
    for (const ln of lines) {
      const rollCells = ln.cells.filter(c => isRoll(c.text));
      if (rollCells.length === 0) continue;
      const single = rollCells.length === 1;
      for (const c of rollCells) {
        rows.push({
          page: p.pageNumber,
          group: 0,
          values: { 0: c.text },
          roll: c.text,
          snippet: (single ? ln.text : c.text).slice(0, 500),
          box: single
            ? { x0: Math.min(...ln.cells.map(x => x.x0)), y0: ln.y0, x1: Math.max(...ln.cells.map(x => x.x1)), y1: ln.y1 }
            : { x0: c.x0, y0: c.y0, x1: c.x1, y1: c.y1 },
          pageW: p.width,
          pageH: p.height,
        });
      }
    }
  }
  if (textItems > 0) {
    warnings.push('No "Roll No" header row was found, so only roll numbers are extracted (roll-list mode).');
  }
  return finish('roll-list', [rollCol], rows, pages, textItems, warnings);
}

function finish(
  mode: ParseResult['mode'],
  columns: Column[],
  rows: ParsedRow[],
  pages: RawPage[],
  textItems: number,
  warnings: string[]
): ParseResult {
  const seen = new Map<string, number>();
  for (const r of rows) seen.set(r.roll.toUpperCase(), (seen.get(r.roll.toUpperCase()) || 0) + 1);
  const duplicateRolls = Array.from(seen.values()).filter(n => n > 1).length;
  if (duplicateRolls > 0) {
    warnings.push(`${duplicateRolls} roll number(s) appear more than once (can be normal for multi-post lists — check the preview).`);
  }
  return {
    mode,
    columns,
    rows,
    stats: {
      pages: pages.length,
      textItems,
      pagesWithRows: new Set(rows.map(r => r.page)).size,
      duplicateRolls,
    },
    warnings,
  };
}

export interface ImportRecord {
  roll_number: string;
  candidate_name: string;
  dob: string;
  category: string;
  gender: string;
  rank_or_merit: string;
  marks: string;
  status_text: string;
  post_name: string;
  remarks: string;
  page_number: number;
  row_or_serial: string;
  source_line_snippet: string;
  extra: Record<string, string>;
  bbox: { x: number; y: number; w: number; h: number } | null;
}

/** Apply the (possibly admin-edited) column → field mapping and produce import records. */
export function toImportRecords(result: ParseResult, fieldByColumn: Record<number, FieldKey>): ImportRecord[] {
  const PAD = 1.5;
  return result.rows.map(r => {
    const rec: ImportRecord = {
      roll_number: r.roll,
      candidate_name: '',
      dob: '',
      category: '',
      gender: '',
      rank_or_merit: '',
      marks: '',
      status_text: '',
      post_name: '',
      remarks: '',
      page_number: r.page,
      row_or_serial: '',
      source_line_snippet: norm(r.snippet),
      extra: {},
      bbox: null,
    };
    if (result.mode === 'table') {
      for (const col of result.columns) {
        if (col.group !== r.group) continue;
        const v = norm(r.values[col.index] || '');
        if (!v) continue;
        const f = fieldByColumn[col.index] || col.field;
        if (f === 'ignore' || f === 'roll_number') continue;
        if (f === 'extra') {
          const label = norm(col.header) || `Column ${col.index + 1}`;
          rec.extra[label] = rec.extra[label] ? `${rec.extra[label]} ${v}` : v;
        } else {
          rec[f] = rec[f] ? `${rec[f]} ${v}` : v;
        }
      }
    }
    if (r.pageW > 0 && r.pageH > 0) {
      const x0 = Math.max(0, r.box.x0 - PAD);
      const y0 = Math.max(0, r.box.y0 - PAD);
      const x1 = Math.min(r.pageW, r.box.x1 + PAD);
      const y1 = Math.min(r.pageH, r.box.y1 + PAD);
      rec.bbox = { x: x0 / r.pageW, y: y0 / r.pageH, w: (x1 - x0) / r.pageW, h: (y1 - y0) / r.pageH };
    }
    return rec;
  });
}
