'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  getCurrentTypingUser,
  logoutTypingUser,
  TYPING_AUTH_EVENT,
  type TypingUser,
} from '../_lib/auth';

export default function TypingShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState<TypingUser | null>(null);

  useEffect(() => {
    const sync = () => setUser(getCurrentTypingUser());
    sync();
    window.addEventListener(TYPING_AUTH_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(TYPING_AUTH_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const isActive = (href: string) => {
    if (href === '/typing') return pathname === '/typing';
    return pathname?.startsWith(href) ?? false;
  };

  const handleLogout = () => {
    logoutTypingUser();
    setUser(null);
    setMenuOpen(false);
  };

  return (
    <div className="cbt-typing-root">
      <header className="tp-header">
        <div className="tp-container tp-header-inner">
          <Link href="/typing" className="tp-brand" aria-label="CBTRank Typing Platform Home">
            <span className="tp-brand-badge">⌨</span>
            <span>TypingExam</span>
            <span className="tp-brand-sub">by CBTRank</span>
          </Link>

          <nav className="tp-nav" aria-label="Typing Platform Navigation">
            <Link href="/typing" className={isActive('/typing') ? 'active' : ''}>
              Home
            </Link>
            <Link href="/typing/exams" className={isActive('/typing/exams') ? 'active' : ''}>
              All Exams
            </Link>
            <Link href="/typing/guides" className={isActive('/typing/guides') ? 'active' : ''}>
              Rules &amp; Guides
            </Link>
            <Link href="/typing/pricing" className={isActive('/typing/pricing') ? 'active' : ''}>
              Pricing
            </Link>
            <a href="https://cbtrank.com/" title="Go to CBTRank Answerkey Calculator">
              Answerkey Calculator
            </a>
          </nav>

          <div className="tp-auth-actions">
            {user ? (
              <>
                <Link href="/typing/dashboard" className="tp-nav-login">
                  {user.plan === 'pro' ? '★ Dashboard' : 'Dashboard'}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="tp-nav-login"
                  style={{ cursor: 'pointer' }}
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link href="/typing/login" className="tp-nav-login">
                  Login
                </Link>
                <Link href="/typing/signup" className="tp-nav-signup">
                  Sign Up
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="tp-menu-btn"
            aria-label="Toggle Menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(prev => !prev)}
          >
            {menuOpen ? '✕ Close' : '☰ Menu'}
          </button>
        </div>

        <div className={`tp-mobile-drawer${menuOpen ? ' open' : ''}`}>
          <Link href="/typing" className={isActive('/typing') ? 'active' : ''} onClick={() => setMenuOpen(false)}>
            Home
          </Link>
          <Link href="/typing/exams" className={isActive('/typing/exams') ? 'active' : ''} onClick={() => setMenuOpen(false)}>
            All Exams
          </Link>
          <Link href="/typing/guides" className={isActive('/typing/guides') ? 'active' : ''} onClick={() => setMenuOpen(false)}>
            Rules &amp; Guides
          </Link>
          <Link href="/typing/pricing" className={isActive('/typing/pricing') ? 'active' : ''} onClick={() => setMenuOpen(false)}>
            Pricing &amp; Pro Pass
          </Link>
          <Link href="/typing/test/free-practice-english" onClick={() => setMenuOpen(false)}>
            Start English Practice
          </Link>
          <Link href="/typing/test/free-practice-hindi" onClick={() => setMenuOpen(false)}>
            Start Hindi Practice
          </Link>
          <a href="https://cbtrank.com/" onClick={() => setMenuOpen(false)}>
            Answerkey Calculator
          </a>

          <div style={{ borderTop: '1px solid var(--tp-border)', marginTop: '6px', paddingTop: '8px', display: 'grid', gap: '4px' }}>
            {user ? (
              <>
                <Link href="/typing/dashboard" className={isActive('/typing/dashboard') ? 'active' : ''} onClick={() => setMenuOpen(false)}>
                  Dashboard ({user.plan === 'pro' ? 'Pro Preview' : 'Free Plan'})
                </Link>
                <button type="button" className="tp-mobile-drawer-btn" onClick={handleLogout}>
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link href="/typing/login" className={isActive('/typing/login') ? 'active' : ''} onClick={() => setMenuOpen(false)}>
                  Login
                </Link>
                <Link href="/typing/signup" className={isActive('/typing/signup') ? 'active' : ''} onClick={() => setMenuOpen(false)}>
                  Sign Up Free
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="tp-main">{children}</main>

      <footer className="tp-footer">
        <div className="tp-container tp-footer-inner">
          <div style={{ fontSize: '0.88rem' }}>
            <strong>CBTRank Typing Platform</strong> — Freemium Govt Exam Typing Practice (Ad-Free)
          </div>
          <nav className="tp-footer-links" aria-label="Typing Footer Links">
            <Link href="/typing">Home</Link>
            <Link href="/typing/exams">All Exams</Link>
            <Link href="/typing/guides">Rules &amp; Formulas</Link>
            <Link href="/typing/pricing">Pricing</Link>
            <Link href="/typing/about">About</Link>
            <Link href="/typing/contact">Contact</Link>
            <Link href="/typing/privacy-policy">Privacy Policy</Link>
            <Link href="/typing/terms">Terms</Link>
            <Link href="/typing/disclaimer">Disclaimer</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
