'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { verifyTypingEmailToken } from '../_lib/auth';

export default function VerifyEmailClient() {
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [message, setMessage] = useState('Confirming your email address...');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token') || '';
    if (!token) {
      setStatus('error');
      setMessage('Verification token is missing from the link.');
      return;
    }

    void verifyTypingEmailToken(token).then(res => {
      if (res.ok) {
        setStatus('ok');
        setMessage('Your email address has been confirmed and your account is active.');
      } else {
        setStatus('error');
        setMessage(res.error);
      }
    });
  }, []);

  return (
    <div className="tp-container tp-auth-wrap">
      <div className="tp-auth-shell">
        <section className="tp-auth-form-panel" style={{ textAlign: 'center' }}>
          <h1 style={{ margin: '0 0 10px', fontSize: '1.52rem', fontWeight: 800 }}>
            {status === 'loading'
              ? 'Verifying Email...'
              : status === 'ok'
                ? 'Email Confirmed ✓'
                : 'Verification Failed'}
          </h1>
          <p style={{ margin: '0 0 22px', color: 'var(--tp-muted)', fontSize: '0.94rem' }}>
            {message}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'center' }}>
            <Link href="/typing/dashboard" className="tp-btn tp-btn-primary">
              Go to Dashboard →
            </Link>
            <Link href="/typing/exams" className="tp-btn tp-btn-outline">
              Browse Exams
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
