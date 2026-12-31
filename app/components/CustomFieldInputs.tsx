'use client';

import type { ReactNode } from 'react';
import { type CustomField, type CustomValues, visibleCustomFields } from '../utils/customFields';

interface Props {
  fields: CustomField[];
  values: CustomValues;
  onChange: (id: string, value: string) => void;
  /** The State select: shares the two-column grid with the extra fields. */
  children?: ReactNode;
}

/** Extra calculator fields configured per exam in the admin panel. With none, the children render exactly as they are. */
export default function CustomFieldInputs({ fields, values, onChange, children }: Props) {
  const visible = visibleCustomFields(fields, values);
  if (!visible.length) return <>{children}</>;

  const inputs = visible.map(f => {
    const inputId = `cf_${f.id}`;
    return (
      <div className="ak-form-group" key={f.id}>
        <label htmlFor={inputId}>{f.label} {f.required && <span className="star">*</span>}</label>
        {f.type === 'select' ? (
          <select id={inputId} className="ak-form-select" required={f.required}
            value={values[f.id] || ''}
            onChange={e => onChange(f.id, e.target.value)}>
            <option value="">{f.placeholder || `Select ${f.label}${f.required ? '' : ' (Optional)'}`}</option>
            {f.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        ) : (
          <input id={inputId} className="ak-form-input" required={f.required}
            type={f.type === 'number' ? 'number' : 'text'}
            inputMode={f.type === 'number' ? 'decimal' : undefined}
            step={f.type === 'number' ? 'any' : undefined}
            min={f.min} max={f.max} maxLength={f.type === 'text' ? 120 : undefined}
            placeholder={f.placeholder} autoComplete="off"
            value={values[f.id] || ''}
            onChange={e => onChange(f.id, e.target.value)} />
        )}
      </div>
    );
  });

  // Two per row; when the total is odd, the last one (children) takes the full row.
  return (
    <div className="form-grid">
      {inputs}
      <div style={{ minWidth: 0, gridColumn: inputs.length % 2 ? undefined : '1 / -1' }}>{children}</div>
    </div>
  );
}
