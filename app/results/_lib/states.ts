/**
 * Complete list of India's 28 States, 8 Union Territories, plus Central Govt / All India.
 * Used by /results to group backend exams cleanly across every region.
 */
export interface ResultStateOption {
  name: string;
  shortCode: string;
  regionType: 'central' | 'state' | 'ut';
}

export const ALL_RESULT_STATES: ResultStateOption[] = [
  { name: 'All India', shortCode: 'IN', regionType: 'central' },
  // 28 States (Alphabetical)
  { name: 'Andhra Pradesh', shortCode: 'AP', regionType: 'state' },
  { name: 'Arunachal Pradesh', shortCode: 'AR', regionType: 'state' },
  { name: 'Assam', shortCode: 'AS', regionType: 'state' },
  { name: 'Bihar', shortCode: 'BR', regionType: 'state' },
  { name: 'Chhattisgarh', shortCode: 'CG', regionType: 'state' },
  { name: 'Goa', shortCode: 'GA', regionType: 'state' },
  { name: 'Gujarat', shortCode: 'GJ', regionType: 'state' },
  { name: 'Haryana', shortCode: 'HR', regionType: 'state' },
  { name: 'Himachal Pradesh', shortCode: 'HP', regionType: 'state' },
  { name: 'Jharkhand', shortCode: 'JH', regionType: 'state' },
  { name: 'Karnataka', shortCode: 'KA', regionType: 'state' },
  { name: 'Kerala', shortCode: 'KL', regionType: 'state' },
  { name: 'Madhya Pradesh', shortCode: 'MP', regionType: 'state' },
  { name: 'Maharashtra', shortCode: 'MH', regionType: 'state' },
  { name: 'Manipur', shortCode: 'MN', regionType: 'state' },
  { name: 'Meghalaya', shortCode: 'ML', regionType: 'state' },
  { name: 'Mizoram', shortCode: 'MZ', regionType: 'state' },
  { name: 'Nagaland', shortCode: 'NL', regionType: 'state' },
  { name: 'Odisha', shortCode: 'OD', regionType: 'state' },
  { name: 'Punjab', shortCode: 'PB', regionType: 'state' },
  { name: 'Rajasthan', shortCode: 'RJ', regionType: 'state' },
  { name: 'Sikkim', shortCode: 'SK', regionType: 'state' },
  { name: 'Tamil Nadu', shortCode: 'TN', regionType: 'state' },
  { name: 'Telangana', shortCode: 'TS', regionType: 'state' },
  { name: 'Tripura', shortCode: 'TR', regionType: 'state' },
  { name: 'Uttar Pradesh', shortCode: 'UP', regionType: 'state' },
  { name: 'Uttarakhand', shortCode: 'UK', regionType: 'state' },
  { name: 'West Bengal', shortCode: 'WB', regionType: 'state' },
  // 8 Union Territories (Alphabetical)
  { name: 'Andaman & Nicobar', shortCode: 'AN', regionType: 'ut' },
  { name: 'Chandigarh', shortCode: 'CH', regionType: 'ut' },
  { name: 'Dadra & Nagar Haveli and Daman & Diu', shortCode: 'DN', regionType: 'ut' },
  { name: 'Delhi', shortCode: 'DL', regionType: 'ut' },
  { name: 'Jammu & Kashmir', shortCode: 'JK', regionType: 'ut' },
  { name: 'Ladakh', shortCode: 'LA', regionType: 'ut' },
  { name: 'Lakshadweep', shortCode: 'LD', regionType: 'ut' },
  { name: 'Puducherry', shortCode: 'PY', regionType: 'ut' },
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

function normLoc(s: string): string {
  return s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim();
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
