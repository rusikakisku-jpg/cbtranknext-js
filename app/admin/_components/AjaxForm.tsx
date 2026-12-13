'use client';
/**
 * Form that posts to an admin API route with fetch: on error it shows the message
 * WITHOUT reloading (typed data is kept); on success it navigates to the list page.
 */
import { useState } from 'react';

export default function AjaxForm({ action, children, beforeSubmit }: { action: string; children: (pending: boolean) => React.ReactNode; beforeSubmit?: () => void }) {
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  return (
    <form
      action={action}
      method="post"
      onSubmit={async e => {
        e.preventDefault();
        try { beforeSubmit?.(); } catch { /* ignore */ }
        setPending(true); setError('');
        try {
          const res = await fetch(action, { method: 'POST', body: new FormData(e.currentTarget), headers: { Accept: 'application/json' }, credentials: 'same-origin' });
          const data = await res.json().catch(() => ({}));
          if (data.redirect && (res.ok || res.status === 401)) { window.location.href = data.redirect; return; }
          setError(data.error || `Save failed (HTTP ${res.status}).`);
        } catch {
          setError('Network error — please check your connection and try again.');
        }
        setPending(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
    >
      {error && (
        <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', color: '#991b1b', padding: '12px 16px', borderRadius: 6, marginBottom: 20, fontWeight: 600 }}>
          ⚠️ {error}
        </div>
      )}
      {children(pending)}
    </form>
  );
}
