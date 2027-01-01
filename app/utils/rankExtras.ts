/**
 * State / zone rank and estimated normalized marks, computed from the marks saved on CBTRank.
 *
 * Normalization follows the equi-percentile procedure published by SSC
 * ("Normalization procedure for SSC exams from June 2025"):
 *   1. In each shift, percentile P = m / N (m = candidates with marks <= own marks, N = candidates in the shift).
 *   2. For the same P, find the equivalent marks in every shift, interpolating linearly between the nearest
 *      percentiles: X = x1 + (x2 - x1) / (p2 - p1) * (P - p1).
 *   3. Normalized marks = average of the equivalent marks over all shifts.
 * The document does not cover a P below a shift's lowest percentile; that shift's lowest marks are used there.
 */

/** Below this many candidates a shift's percentiles are too rough, so the shift is left out. */
export const MIN_SHIFT_CANDIDATES = 30;

/** Rows with the same shift, marks and flags, counted together. */
export interface MarksGroup {
  exam_date: string | null;
  exam_time: string | null;
  marks: number | null;
  same_state: number;
  same_type: number;
  same_category: number;
  n: number;
}

export interface NormalizedResult {
  marks: number;
  rank: number;
  total: number;
  shifts: number;
}

export interface RankExtras {
  state: { rank: number; total: number } | null;
  /** Rank among candidates of the same post / trade / paper AND the same category. */
  postCategory: { rank: number; total: number } | null;
  normalized: NormalizedResult | null;
}

interface Shift {
  total: number;
  /** Ascending distinct marks with their percentile and head count. */
  points: { marks: number; p: number; n: number }[];
}

const round = (v: number, digits: number) => Number(v.toFixed(digits));

function buildShift(counts: Map<number, number>): Shift {
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  let upTo = 0;
  const points = [...counts.entries()].sort((a, b) => a[0] - b[0]).map(([marks, n]) => {
    upTo += n;
    return { marks, n, p: round(upTo / total, 8) };
  });
  return { total, points };
}

/** Marks in `shift` that correspond to percentile `p`. */
function marksAt(shift: Shift, p: number): number {
  const i = shift.points.findIndex(x => x.p >= p); // always found: the topper has p = 1
  const hi = shift.points[i];
  if (i === 0 || hi.p === p) return hi.marks;
  const lo = shift.points[i - 1];
  return lo.marks + ((hi.marks - lo.marks) / (hi.p - lo.p)) * (p - lo.p);
}

const shiftKey = (date: unknown, time: unknown): string => {
  const d = String(date ?? '').trim(), t = String(time ?? '').trim();
  return d && t ? `${d}|${t}` : '';
};

/** `rows` must not contain the candidate; they are added here with `me.marks`. */
export function computeRankExtras(
  rows: MarksGroup[],
  me: { examDate: string; examTime: string; marks: number; hasState: boolean; hasPostCategory: boolean }
): RankExtras {
  const valid = rows.filter(r => r.marks !== null && Number.isFinite(Number(r.marks)) && r.n > 0);

  const rankAmong = (same: MarksGroup[]) => ({
    rank: same.reduce((a, r) => a + (Number(r.marks) > me.marks + 0.0001 ? r.n : 0), 0) + 1,
    total: same.reduce((a, r) => a + r.n, 0) + 1,
  });
  const state = me.hasState ? rankAmong(valid.filter(r => r.same_state)) : null;
  const postCategory = me.hasPostCategory ? rankAmong(valid.filter(r => r.same_type && r.same_category)) : null;

  const myKey = shiftKey(me.examDate, me.examTime);
  if (!myKey) return { state, postCategory, normalized: null };

  const byShift = new Map<string, Map<number, number>>();
  const add = (key: string, marks: number, n: number) => {
    const counts = byShift.get(key) || new Map<number, number>();
    const m = round(marks, 4);
    counts.set(m, (counts.get(m) || 0) + n);
    byShift.set(key, counts);
  };
  for (const r of valid) {
    const key = shiftKey(r.exam_date, r.exam_time);
    if (key && r.same_type) add(key, Number(r.marks), r.n);
  }
  add(myKey, me.marks, 1);

  const shifts = new Map<string, Shift>();
  for (const [key, counts] of byShift) {
    const s = buildShift(counts);
    if (s.total >= MIN_SHIFT_CANDIDATES) shifts.set(key, s);
  }
  const mine = shifts.get(myKey);
  if (!mine || shifts.size < 2) return { state, postCategory, normalized: null };

  const myMarks = round(me.marks, 4);
  const p = mine.points.find(x => x.marks === myMarks)!.p;
  const all = [...shifts.values()];
  // Normalized marks always rise with the percentile, so ranking by percentile gives the same order.
  const higher = all.reduce((a, s) => a + s.points.reduce((b, x) => b + (x.p > p ? x.n : 0), 0), 0);

  return {
    state,
    postCategory,
    normalized: {
      marks: round(all.reduce((a, s) => a + marksAt(s, p), 0) / all.length, 2),
      rank: higher + 1,
      total: all.reduce((a, s) => a + s.total, 0),
      shifts: all.length,
    },
  };
}
