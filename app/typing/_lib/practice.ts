/** Exam-wise practice summary, shared by the student dashboard and the admin Users page. */
export interface PracticeItem {
  at: string;
  slug: string;
  examTitle?: string;
  language?: string;
  netWpm: number;
  accuracy: number;
  durationSec: number;
  passed: boolean;
}

export interface ExamPractice {
  slug: string;
  title: string;
  language: string;
  tests: number;
  passed: number;
  bestWpm: number;
  avgWpm: number;
  avgAccuracy: number;
  seconds: number;
  firstAt: string;
  lastAt: string;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** One row per exam, most recently practised first. */
export function groupByExam(items: PracticeItem[]): ExamPractice[] {
  const map = new Map<string, ExamPractice>();
  for (const a of items) {
    let g = map.get(a.slug);
    if (!g) {
      g = { slug: a.slug, title: a.examTitle || a.slug, language: a.language || 'English', tests: 0, passed: 0, bestWpm: 0, avgWpm: 0, avgAccuracy: 0, seconds: 0, firstAt: a.at, lastAt: a.at };
      map.set(a.slug, g);
    }
    g.tests++;
    if (a.passed) g.passed++;
    g.bestWpm = Math.max(g.bestWpm, a.netWpm);
    g.avgWpm += a.netWpm; // totals here, averages below
    g.avgAccuracy += a.accuracy;
    g.seconds += a.durationSec || 0;
    if (a.at < g.firstAt) g.firstAt = a.at;
    if (a.at > g.lastAt) g.lastAt = a.at;
  }
  return [...map.values()]
    .map(g => ({ ...g, avgWpm: round1(g.avgWpm / g.tests), avgAccuracy: round1(g.avgAccuracy / g.tests) }))
    .sort((a, b) => (a.lastAt < b.lastAt ? 1 : -1));
}

export function practiceTime(seconds: number): string {
  const s = Math.round(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : m > 0 ? `${m}m ${s % 60}s` : `${s}s`;
}
