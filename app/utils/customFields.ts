/**
 * Dynamic calculator fields, set per exam in Admin → Exams → "Dynamic Custom Parameters".
 * Each field: { id, label, type: "select" | "number" | "text", options, required, placeholder, min, max,
 *               depends_on: { field, value }, rank }
 *  - Any number of fields per exam; exams without fields are unaffected.
 *  - id "sub_type" (or trade / branch / paper), or "rank": true → used for the separate post/branch rank.
 *  - All other values are saved with the attempt as custom_data.
 */
export interface CustomField {
  id: string;
  label: string;
  type: 'select' | 'number' | 'text';
  options: { value: string; label: string }[];
  required: boolean;
  placeholder: string;
  min?: number;
  max?: number;
  dependsOn?: { field: string; values: string[] };
  rank: boolean;
}

export type CustomValues = Record<string, string>;

/** What the scorecard and rank pages need (kept inside the saved form data). */
export interface CustomSummary {
  rows: { label: string; value: string }[];
  subType: string;
  subTypeLabel: string;
}

const RANK_IDS = ['sub_type', 'trade', 'branch', 'paper'];
const MAX_LEN = 120;

const text = (v: unknown): string => (typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '');
const toNumber = (v: unknown): number | undefined => {
  const t = text(v);
  return t !== '' && Number.isFinite(Number(t)) ? Number(t) : undefined;
};

/** Accepts the JSON array or its string form; anything malformed is skipped, never thrown. */
export function parseCustomFields(raw: unknown): CustomField[] {
  let list: unknown = raw;
  if (typeof list === 'string') {
    try { list = JSON.parse(list); } catch { return []; }
  }
  if (!Array.isArray(list)) return [];

  const seen = new Set<string>();
  const out: CustomField[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const f = item as Record<string, unknown>;
    const id = text(f.id);
    if (!/^[A-Za-z][\w-]{0,49}$/.test(id) || seen.has(id)) continue;

    const options = (Array.isArray(f.options) ? f.options : [])
      .map(o => {
        const obj = o && typeof o === 'object' ? (o as Record<string, unknown>) : null;
        const value = obj ? text(obj.value) || text(obj.label) : text(o);
        return { value, label: (obj && text(obj.label)) || value };
      })
      .filter(o => o.value);

    const type = f.type === 'number' ? 'number' : options.length ? 'select' : 'text';
    if (type === 'text' && f.type === 'select') continue; // a list without options cannot be answered

    const dep = f.depends_on && typeof f.depends_on === 'object' ? (f.depends_on as Record<string, unknown>) : null;
    const depField = dep ? text(dep.field) : '';
    const depValues = dep ? (Array.isArray(dep.value) ? dep.value : [dep.value]).map(text).filter(Boolean) : [];

    seen.add(id);
    out.push({
      id,
      label: text(f.label) || id,
      type,
      options,
      required: f.required === true || f.required === 'true',
      placeholder: text(f.placeholder),
      min: toNumber(f.min),
      max: toNumber(f.max),
      dependsOn: depField && depValues.length ? { field: depField, values: depValues } : undefined,
      rank: f.rank === true || RANK_IDS.includes(id.toLowerCase()),
    });
  }
  return out;
}

/** Fields to show now: a dependent field appears only while its parent is visible and has the wanted value. */
export function visibleCustomFields(fields: CustomField[], values: CustomValues): CustomField[] {
  const byId = new Map(fields.map(f => [f.id, f]));
  const isVisible = (f: CustomField, depth = 0): boolean => {
    if (!f.dependsOn) return true;
    const parent = byId.get(f.dependsOn.field);
    if (!parent || depth > fields.length) return false;
    return f.dependsOn.values.includes((values[parent.id] || '').trim()) && isVisible(parent, depth + 1);
  };
  return fields.filter(f => isVisible(f));
}

/** Returns the first problem as a message for the student, or '' when everything is fine. */
export function validateCustomFields(fields: CustomField[], values: CustomValues): string {
  for (const f of visibleCustomFields(fields, values)) {
    const v = (values[f.id] || '').trim();
    if (!v) {
      if (f.required) return `Please ${f.type === 'select' ? 'select' : 'enter'} ${f.label}.`;
      continue;
    }
    if (f.type === 'select' && !f.options.some(o => o.value === v)) return `Please select ${f.label}.`;
    if (f.type === 'number') {
      const n = Number(v);
      if (!Number.isFinite(n)) return `${f.label} must be a number.`;
      if (f.min !== undefined && n < f.min) return `${f.label} must be ${f.min} or more.`;
      if (f.max !== undefined && n > f.max) return `${f.label} must be ${f.max} or less.`;
    }
  }
  return '';
}

/** Splits the answers into the rank group (sub_type), the extra data, and rows to display. */
export function collectCustomValues(fields: CustomField[], values: CustomValues): {
  payload: { sub_type?: string; custom_data?: Record<string, string> };
  summary: CustomSummary | null;
} {
  const filled = visibleCustomFields(fields, values)
    // the backend escapes ' when saving, so a typographic apostrophe keeps saved and searched values equal
    .map(f => ({ f, value: (values[f.id] || '').trim().replace(/'/g, '’').slice(0, MAX_LEN) }))
    .filter(x => x.value);
  if (!filled.length) return { payload: {}, summary: null };

  const groups = filled.filter(x => x.f.rank);
  const subType = groups.map(x => x.value).join(' | ');
  const extra = Object.fromEntries(filled.filter(x => !x.f.rank).map(x => [x.f.id, x.value]));

  return {
    payload: {
      ...(subType ? { sub_type: subType } : {}),
      ...(Object.keys(extra).length ? { custom_data: extra } : {}),
    },
    summary: {
      rows: filled.map(x => ({
        label: x.f.label,
        value: x.f.options.find(o => o.value.replace(/'/g, '’') === x.value)?.label || x.value,
      })),
      subType,
      subTypeLabel: groups.map(x => x.f.label).join(' + '),
    },
  };
}
