'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  fetchTypingSession,
  getCurrentTypingUser,
  logoutTypingUser,
  TYPING_AUTH_EVENT,
  type TypingUser,
} from '../_lib/auth';

export default function TypingShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [user, setUser] = useState<TypingUser | null>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMenuOpen(false);
    setProfileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const sync = () => setUser(getCurrentTypingUser());
    sync();
    void fetchTypingSession().then(u => setUser(u));
    window.addEventListener(TYPING_AUTH_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(TYPING_AUTH_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const isActive = (href: string) => {
    if (href === '/typing') return pathname === '/typing';
    return pathname?.startsWith(href) ?? false;
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    setMenuOpen(false);
    await logoutTypingUser();
    setUser(null);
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

          <div className="tp-header-right">
            {user ? (
              /* Profile Avatar Icon + Dropdown Menu (No separate Dashboard / Logout header buttons) */
              <div className="tp-profile-menu" ref={profileRef}>
                <button
                  type="button"
                  className="tp-profile-btn"
                  aria-label="Open student profile menu"
                  aria-haspopup="menu"
                  aria-expanded={profileOpen}
                  onClick={() => {
                    setProfileOpen(prev => !prev);
                    setMenuOpen(false);
                  }}
                >
                  <span className="tp-profile-avatar" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                    <span className={`tp-profile-dot${user.plan === 'pro' ? ' pro' : ''}`} />
                  </span>
                  <svg className="tp-profile-caret" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>

                {profileOpen && (
                  <div className="tp-profile-dropdown" role="menu" aria-label="Account menu" style={{ width: '220px' }}>
                    <div className="tp-profile-dd-list">
                      <Link
                        href="/typing/profile"
                        role="menuitem"
                        className="tp-profile-dd-item"
                        onClick={() => setProfileOpen(false)}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                          <circle cx="12" cy="7" r="4" />
                        </svg>
                        <span>Profile</span>
                      </Link>
                      <Link
                        href="/typing/dashboard"
                        role="menuitem"
                        className="tp-profile-dd-item"
                        onClick={() => setProfileOpen(false)}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <rect width="7" height="9" x="3" y="3" rx="1" />
                          <rect width="7" height="5" x="14" y="3" rx="1" />
                          <rect width="7" height="9" x="14" y="12" rx="1" />
                          <rect width="7" height="5" x="3" y="16" rx="1" />
                        </svg>
                        <span>Dashboard</span>
                      </Link>
                      <Link
                        href="/typing/exams"
                        role="menuitem"
                        className="tp-profile-dd-item"
                        onClick={() => setProfileOpen(false)}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <rect width="20" height="14" x="2" y="5" rx="2" />
                          <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8" />
                        </svg>
                        <span>All Exams</span>
                      </Link>
                      <Link
                        href="/typing/pricing"
                        role="menuitem"
                        className="tp-profile-dd-item"
                        onClick={() => setProfileOpen(false)}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M12 2 15 8.5 22 9.3 17 14 18.2 21 12 17.5 5.8 21 7 14 2 9.3 9 8.5Z" />
                        </svg>
                        <span>Pricing &amp; Plans</span>
                      </Link>
                      <Link
                        href="/typing/purchases"
                        role="menuitem"
                        className="tp-profile-dd-item"
                        onClick={() => setProfileOpen(false)}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
                          <path d="M8 7h8M8 11h8M8 15h5" />
                        </svg>
                        <span>Purchase History</span>
                      </Link>
                    </div>

                    <div className="tp-profile-dd-foot">
                      <button
                        type="button"
                        role="menuitem"
                        className="tp-profile-dd-logout"
                        onClick={handleLogout}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                          <polyline points="16 17 21 12 16 7" />
                          <line x1="21" y1="12" x2="9" y2="12" />
                        </svg>
                        <span>Logout</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="tp-auth-actions">
                <Link href="/typing/login" className="tp-nav-login">
                  Login
                </Link>
                <Link href="/typing/signup" className="tp-nav-signup">
                  Sign Up
                </Link>
              </div>
            )}

            {/* Mobile 3-line Hamburger Icon Button (No text) */}
            <button
              type="button"
              className="tp-menu-btn"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              onClick={() => {
                setMenuOpen(prev => !prev);
                setProfileOpen(false);
              }}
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
        </div>

        {/* Mobile / Tablet Drawer (Login / Sign Up shown here when logged out) */}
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
          <a href="https://cbtrank.com/" onClick={() => setMenuOpen(false)}>
            Answerkey Calculator
          </a>

          {!user && (
            <div className="tp-mobile-drawer-auth">
              <Link
                href="/typing/login"
                className="tp-drawer-login"
                onClick={() => setMenuOpen(false)}
              >
                Login
              </Link>
              <Link
                href="/typing/signup"
                className="tp-drawer-signup"
                onClick={() => setMenuOpen(false)}
              >
                Sign Up
              </Link>
            </div>
          )}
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
                <Link href="/typing/refund-policy">Refund &amp; Cancellation</Link>
                <Link href="/typing/delivery-policy">Delivery Policy</Link>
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
