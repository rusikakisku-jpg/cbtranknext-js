'use client';

import { useEffect, useState } from 'react';
import { getCurrentTypingUser } from '../_lib/auth';
import './typing-extra.css';

const TOPICS = ['Pro Pass / Payment', 'Refund request', 'Coupon code', 'Login or account', 'New exam request', 'Passage correction', 'Delete my account', 'Other'];

/** Sends to the existing /api/contact endpoint, so messages reach Admin → Contact Messages. */
export default function TypingContactForm() {
  const [f, setF] = useState({ name: '', email: '', topic: TOPICS[0], message: '', website: '' });
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle');
  const [error, setError] = useState('');

  useEffect(() => {
    const u = getCurrentTypingUser();
    if (u) setF(p => ({ ...p, name: p.name || u.name, email: p.email || u.email }));
  }, []);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF(p => ({ ...p, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state === 'busy') return;
    setState('busy');
    setError('');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: f.name, email: f.email, subject: `[Typing] ${f.topic}`, message: f.message, website: f.website, page: '/typing/contact' }),
      });
      const j = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !j.ok) throw new Error(j.error || 'Could not send your message. Please try again.');
      setState('sent');
      setF(p => ({ ...p, message: '' }));
    } catch (err) {
      setState('idle');
      setError(err instanceof Error ? err.message : 'Could not send your message.');
    }
  };

  if (state === 'sent') {
    return (
      <div className="tp-alert-ok" role="status">
        Your message has been sent. We will reply to {f.email}.{' '}
        <button type="button" className="tp-link-btn" onClick={() => setState('idle')}>Send another message</button>
      </div>
    );
  }

  return (
    <form className="tp-contact-form" onSubmit={submit}>
      <div>
        <label htmlFor="tc-name">Your name</label>
        <input id="tc-name" className="tp-input" required minLength={2} maxLength={100} autoComplete="name" value={f.name} onChange={set('name')} />
      </div>
      <div>
        <label htmlFor="tc-email">Email</label>
        <input id="tc-email" type="email" className="tp-input" required maxLength={200} autoComplete="email" value={f.email} onChange={set('email')} />
      </div>
      <div className="wide">
        <label htmlFor="tc-topic">Topic</label>
        <select id="tc-topic" className="tp-input" value={f.topic} onChange={set('topic')}>
          {TOPICS.map(t => <option key={t}>{t}</option>)}
        </select>
      </div>
      <div className="wide">
        <label htmlFor="tc-msg">Message</label>
        <textarea id="tc-msg" className="tp-input" required minLength={5} maxLength={5000} value={f.message} onChange={set('message')}
          placeholder="For payment or refund questions, please include your transaction Reference ID." />
      </div>
      <div className="tp-contact-hp" aria-hidden="true">
        <label htmlFor="tc-web">Website</label>
        <input id="tc-web" tabIndex={-1} autoComplete="off" value={f.website} onChange={set('website')} />
      </div>
      {error && <div className="tp-alert-err wide" role="alert" style={{ margin: 0 }}>{error}</div>}
      <div className="wide">
        <button type="submit" className="tp-btn tp-btn-primary" disabled={state === 'busy'}>{state === 'busy' ? 'Sending…' : 'Send Message'}</button>
      </div>
    </form>
  );
}
