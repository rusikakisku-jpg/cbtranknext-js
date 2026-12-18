'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getCurrentTypingUser, TYPING_AUTH_EVENT } from '../_lib/auth';

export default function TypingStartCta({
  className = 'tp-btn tp-btn-primary',
  label = 'Start Typing Practice →',
}: {
  className?: string;
  label?: string;
}) {
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    const sync = () => setLoggedIn(Boolean(getCurrentTypingUser()));
    sync();
    window.addEventListener(TYPING_AUTH_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(TYPING_AUTH_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return (
    <Link href={loggedIn ? '/typing/dashboard' : '/typing/login'} className={className}>
      {label}
    </Link>
  );
}
