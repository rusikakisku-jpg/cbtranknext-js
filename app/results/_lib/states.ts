import { ALL_EXAMS_FALLBACK } from '../../data/exams';

/**
 * Complete list of India's 28 States, 8 Union Territories, plus Central Govt / All India.
 * Each region includes a clean SEO slug used for /results/<state-slug>.
 */
export interface ResultStateOption {
  name: string;
  slug: string;
  shortCode: string;
  regionType: 'central' | 'state' | 'ut';
}

export const ALL_RESULT_STATES: ResultStateOption[] = [
  { name: 'All India', slug: 'all-india', shortCode: 'IN', regionType: 'central' },
  // 28 States (Alphabetical)
  { name: 'Andhra Pradesh', slug: 'andhra-pradesh', shortCode: 'AP', regionType: 'state' },
  { name: 'Arunachal Pradesh', slug: 'arunachal-pradesh', shortCode: 'AR', regionType: 'state' },
  { name: 'Assam', slug: 'assam', shortCode: 'AS', regionType: 'state' },
  { name: 'Bihar', slug: 'bihar', shortCode: 'BR', regionType: 'state' },
  { name: 'Chhattisgarh', slug: 'chhattisgarh', shortCode: 'CG', regionType: 'state' },
  { name: 'Goa', slug: 'goa', shortCode: 'GA', regionType: 'state' },
  { name: 'Gujarat', slug: 'gujarat', shortCode: 'GJ', regionType: 'state' },
  { name: 'Haryana', slug: 'haryana', shortCode: 'HR', regionType: 'state' },
  { name: 'Himachal Pradesh', slug: 'himachal-pradesh', shortCode: 'HP', regionType: 'state' },
  { name: 'Jharkhand', slug: 'jharkhand', shortCode: 'JH', regionType: 'state' },
  { name: 'Karnataka', slug: 'karnataka', shortCode: 'KA', regionType: 'state' },
  { name: 'Kerala', slug: 'kerala', shortCode: 'KL', regionType: 'state' },
  { name: 'Madhya Pradesh', slug: 'madhya-pradesh', shortCode: 'MP', regionType: 'state' },
  { name: 'Maharashtra', slug: 'maharashtra', shortCode: 'MH', regionType: 'state' },
  { name: 'Manipur', slug: 'manipur', shortCode: 'MN', regionType: 'state' },
  { name: 'Meghalaya', slug: 'meghalaya', shortCode: 'ML', regionType: 'state' },
  { name: 'Mizoram', slug: 'mizoram', shortCode: 'MZ', regionType: 'state' },
  { name: 'Nagaland', slug: 'nagaland', shortCode: 'NL', regionType: 'state' },
  { name: 'Odisha', slug: 'odisha', shortCode: 'OD', regionType: 'state' },
  { name: 'Punjab', slug: 'punjab', shortCode: 'PB', regionType: 'state' },
  { name: 'Rajasthan', slug: 'rajasthan', shortCode: 'RJ', regionType: 'state' },
  { name: 'Sikkim', slug: 'sikkim', shortCode: 'SK', regionType: 'state' },
  { name: 'Tamil Nadu', slug: 'tamil-nadu', shortCode: 'TN', regionType: 'state' },
  { name: 'Telangana', slug: 'telangana', shortCode: 'TS', regionType: 'state' },
  { name: 'Tripura', slug: 'tripura', shortCode: 'TR', regionType: 'state' },
  { name: 'Uttar Pradesh', slug: 'uttar-pradesh', shortCode: 'UP', regionType: 'state' },
  { name: 'Uttarakhand', slug: 'uttarakhand', shortCode: 'UK', regionType: 'state' },
  { name: 'West Bengal', slug: 'west-bengal', shortCode: 'WB', regionType: 'state' },
  // 8 Union Territories (Alphabetical)
  { name: 'Andaman & Nicobar', slug: 'andaman-and-nicobar', shortCode: 'AN', regionType: 'ut' },
  { name: 'Chandigarh', slug: 'chandigarh', shortCode: 'CH', regionType: 'ut' },
  {
    name: 'Dadra & Nagar Haveli and Daman & Diu',
    slug: 'dadra-and-nagar-haveli-and-daman-and-diu',
    shortCode: 'DN',
    regionType: 'ut',
  },
  { name: 'Delhi', slug: 'delhi', shortCode: 'DL', regionType: 'ut' },
  { name: 'Jammu & Kashmir', slug: 'jammu-and-kashmir', shortCode: 'JK', regionType: 'ut' },
  { name: 'Ladakh', slug: 'ladakh', shortCode: 'LA', regionType: 'ut' },
  { name: 'Lakshadweep', slug: 'lakshadweep', shortCode: 'LD', regionType: 'ut' },
  { name: 'Puducherry', slug: 'puducherry', shortCode: 'PY', regionType: 'ut' },
];

export interface ResultsExamItem {
  id?: number;
  slug: string;
  title: string;
  subtitle?: string;
  status?: string;
  is_latest?: number | string;
  set_on_top?: number | string;
  is_visible?: number | boolean;
  location_type_id?: string;
  location_id?: string[] | string;
  last_exam_date?: string;
  answerkey_publish_date?: string;
}

function normLoc(s: string): string {
  return s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim();
}

export function getStateBySlug(slug: string): ResultStateOption | null {
  const clean = String(slug || '').trim().toLowerCase();
  if (!clean) return null;
  return ALL_RESULT_STATES.find(s => s.slug === clean) || null;
}

export function getStateByName(name: string): ResultStateOption | null {
  const target = normLoc(name);
  if (!target) return null;
  return ALL_RESULT_STATES.find(s => normLoc(s.name) === target) || null;
}

export function parseExamLocations(raw?: string[] | string): string[] {
  if (!raw) return ['All India'];
  if (Array.isArray(raw)) {
    const cleaned = raw.map(v => String(v || '').trim()).filter(Boolean);
    return cleaned.length > 0 ? cleaned : ['All India'];
  }
  const str = String(raw).trim();
  if (!str) return ['All India'];
  if (str.startsWith('[') && str.endsWith(']')) {
    try {
      const parsed = JSON.parse(str);
      if (Array.isArray(parsed)) {
        const cleaned = parsed.map(v => String(v || '').trim()).filter(Boolean);
        return cleaned.length > 0 ? cleaned : ['All India'];
      }
    } catch { /* fall through */ }
  }
  const parts = str.split(',').map(s => s.trim()).filter(Boolean);
  return parts.length > 0 ? parts : ['All India'];
}

export function examMatchesState(exam: ResultsExamItem, stateName: string): boolean {
  const target = normLoc(stateName);
  const locType = normLoc(String(exam.location_type_id || ''));
  const locs = parseExamLocations(exam.location_id).map(normLoc);

  if (target === 'all india') {
    return (
      locType.includes('rrb') ||
      locType.includes('central') ||
      locType.includes('all india') ||
      locs.some(l => l === 'all india' || l === 'central' || l === 'india') ||
      locs.length >= 10
    );
  }

  return locs.some(l => l === target);
}

export function getPrimaryLocationLabel(exam: ResultsExamItem): string {
  const locType = String(exam.location_type_id || '').trim();
  const locs = parseExamLocations(exam.location_id);
  if (locType.toLowerCase().includes('rrb') || locs.length >= 10) {
    return 'All India';
  }
  if (locs.length === 1) return locs[0];
  if (locs.length > 1) return `${locs[0]} +${locs.length - 1}`;
  return 'All India';
}

export async function fetchResultsBackendExams(): Promise<ResultsExamItem[]> {
  const endpoints = [
    'https://api.cbtrank.com/exams',
    'https://cbtrank.rusikakisku.workers.dev/exams',
  ];
  for (const ep of endpoints) {
    try {
      const res = await fetch(ep, {
        headers: { 'User-Agent': 'CBTRank-Results/1.0' },
        next: { revalidate: 60 },
      });
      if (res.ok) {
        const json = await res.json();
        const rows = Array.isArray(json) ? json : Array.isArray(json?.data) ? json.data : [];
        if (rows.length > 0) return rows as ResultsExamItem[];
      }
    } catch { /* fallback to next endpoint */ }
  }
  return ALL_EXAMS_FALLBACK as ResultsExamItem[];
}
