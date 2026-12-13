'use client';
/** POST a small form to an admin API route and get JSON back (no page reload). */
import { useCallback, useState } from 'react';

export function useAdminPost(endpoint: string) {
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const show = useCallback((kind: 'ok' | 'err', text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => setToast(t => (t && t.text === text ? null : t)), kind === 'ok' ? 2200 : 5000);
  }, []);
  const post = useCallback(async (data: Record<string, string | number>) => {
    const fd = new FormData();
    for (const [k, v] of Object.entries(data)) fd.append(k, String(v));
    const res = await fetch(endpoint, { method: 'POST', body: fd, headers: { Accept: 'application/json' }, credentials: 'same-origin' });
    const json = await res.json().catch(() => ({}));
    if (res.status === 401 && json.redirect) { window.location.href = json.redirect; throw new Error('Session expired'); }
    if (!res.ok || json.error) throw new Error(json.error || `Request failed (HTTP ${res.status})`);
    return json;
  }, [endpoint]);
  const Toast = toast ? <div className={`cbt-toast ${toast.kind}`} role="status">{toast.text}</div> : null;
  return { post, show, Toast };
}
