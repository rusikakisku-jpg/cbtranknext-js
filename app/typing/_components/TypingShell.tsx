'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

export default function TypingShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === '/typing') return pathname === '/typing';
    return pathname?.startsWith(href) ?? false;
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
            <Link href="/typing/test/free-practice-english" className="tp-nav-cta">
              Start Practice
            </Link>
            <a href="https://cbtrank.com/" title="Go to CBTRank Answerkey Calculator">
              Answerkey Calculator
            </a>
          </nav>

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
          <Link href="/typing/test/free-practice-english" onClick={() => setMenuOpen(false)}>
            Start English Practice
          </Link>
          <Link href="/typing/test/free-practice-hindi" onClick={() => setMenuOpen(false)}>
            Start Hindi Practice
          </Link>
          <a href="https://cbtrank.com/" onClick={() => setMenuOpen(false)}>
            Answerkey Calculator
          </a>
        </div>
      </header>

      <main className="tp-main">{children}</main>

      <footer className="tp-footer">
        <div className="tp-container tp-footer-inner">
          <div style={{ fontSize: '0.88rem' }}>
            <strong>CBTRank Typing Platform</strong> — Free Online Typing Practice for Govt Exams
          </div>
          <nav className="tp-footer-links" aria-label="Typing Footer Links">
            <Link href="/typing">Home</Link>
            <Link href="/typing/exams">All Exams</Link>
            <Link href="/typing/guides">Rules &amp; Formulas</Link>
            <Link href="/about-us">About</Link>
            <Link href="/contact-us">Contact</Link>
            <Link href="/privacy-policy">Privacy Policy</Link>
            <Link href="/terms-and-conditions">Terms</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
