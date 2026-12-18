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
    setMenuOpen(false);
  }, [pathname]);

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

          {/* Mobile 3-line Hamburger Icon Button (No text) */}
          <button
            type="button"
            className="tp-menu-btn"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(prev => !prev)}
          >
            {menuOpen ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" aria-hidden="true">
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" aria-hidden="true">
                <line x1="4" y1="6" x2="20" y2="6" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="18" x2="20" y2="18" />
              </svg>
            )}
          </button>
        </div>

        {/* Mobile / Tablet Drawer (Includes Login / Sign Up or Dashboard / Logout) */}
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

          <div className="tp-mobile-drawer-auth">
            {user ? (
              <>
                <Link
                  href="/typing/dashboard"
                  className="tp-btn tp-btn-primary"
                  style={{ padding: '10px 12px', fontSize: '0.88rem' }}
                  onClick={() => setMenuOpen(false)}
                >
                  {user.plan === 'pro' ? '★ Dashboard' : 'Dashboard'}
                </Link>
                <button
                  type="button"
                  className="tp-btn tp-btn-outline"
                  style={{ padding: '10px 12px', fontSize: '0.88rem' }}
                  onClick={handleLogout}
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/typing/login"
                  className="tp-btn tp-btn-outline"
                  style={{ padding: '10px 12px', fontSize: '0.88rem' }}
                  onClick={() => setMenuOpen(false)}
                >
                  Login
                </Link>
                <Link
                  href="/typing/signup"
                  className="tp-btn tp-btn-primary"
                  style={{ padding: '10px 12px', fontSize: '0.88rem' }}
                  onClick={() => setMenuOpen(false)}
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="tp-main">{children}</main>

      <footer className="tp-footer">
        <div className="tp-container">
          <div className="tp-footer-grid">
            <div className="tp-footer-col">
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                <span className="tp-brand-badge" style={{ width: '34px', height: '34px', fontSize: '0.95rem' }}>⌨</span>
                <strong style={{ color: '#ffffff', fontSize: '1.05rem' }}>TypingExam by CBTRank</strong>
              </div>
              <p style={{ margin: 0, fontSize: '0.86rem', color: '#94a3b8', lineHeight: 1.6, maxWidth: '300px' }}>
                All-India Central &amp; State government typing skill-test simulator in English and Hindi (Mangal InScript &amp; Kruti Dev).
              </p>
            </div>

            <div className="tp-footer-col">
              <h3>Exams &amp; Practice</h3>
              <div className="tp-footer-col-links">
                <Link href="/typing">Home</Link>
                <Link href="/typing/exams">All 29 Exams</Link>
                <Link href="/typing/test/ssc-chsl-english">SSC CHSL English</Link>
                <Link href="/typing/test/rrb-ntpc-english">RRB NTPC Typing</Link>
              </div>
            </div>

            <div className="tp-footer-col">
              <h3>Guides &amp; Plans</h3>
              <div className="tp-footer-col-links">
                <Link href="/typing/guides">Rules &amp; Formulas</Link>
                <Link href="/typing/pricing">Pricing &amp; Pro Pass</Link>
                <Link href="/typing/dashboard">Student Dashboard</Link>
                <a href="https://cbtrank.com/">Answerkey Calculator</a>
              </div>
            </div>

            <div className="tp-footer-col">
              <h3>Company &amp; Legal</h3>
              <div className="tp-footer-col-links">
                <Link href="/typing/about">About Us</Link>
                <Link href="/typing/contact">Contact Us</Link>
                <Link href="/typing/privacy-policy">Privacy Policy</Link>
                <Link href="/typing/terms">Terms of Use</Link>
                <Link href="/typing/disclaimer">Disclaimer</Link>
              </div>
            </div>
          </div>

          <div className="tp-footer-bottom">
            <span>© {new Date().getFullYear()} CBTRank Typing Platform. All rights reserved.</span>
            <span>English &amp; Hindi Skill Test Simulator</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
