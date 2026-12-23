'use client';
/**
 * Admin layout shell — markup ported from odishaaspirants views/partials/admin-nav.ejs
 * and admin-footer.ejs (same class names, so the scoped admin.css renders it identically).
 */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import AdminShellClient from './AdminShellClient';

export type AdminSection = 'dashboard' | 'exams' | 'exams-new' | 'exams-edit' | 'results' | 'blogs' | 'blogs-new' | 'blogs-edit' | 'settings' | 'submissions' | 'analytics' | 'recalc' | 'shifts' | 'messages' | 'coupons' | 'payments' | 'users';

const CRUMBS: Record<AdminSection, string> = {
  dashboard: 'Dashboard Overview',
  exams: 'All Exams (Answer Keys)',
  'exams-new': 'Create Exam',
  'exams-edit': 'Edit Exam',
  results: 'Exam Results & PDFs',
  blogs: 'All Blog Articles',
  'blogs-new': 'Create Blog Article',
  'blogs-edit': 'Edit Blog Article',
  settings: 'Portal Settings',
  submissions: 'URL Submissions',
  analytics: 'Exam Deep Analytics',
  recalc: 'Bulk Re-calculator',
  shifts: 'Exam Shifts & URLs',
  messages: 'Contact Messages',
  coupons: 'Typing Coupon Codes',
  payments: 'Typing Payments',
  users: 'Typing Users',
};

function sectionFor(rawPath: string): AdminSection {
  // works for both '/admin/exams' (cbtrank.com) and '/exams' (setup.cbtrank.com)
  const path = '/admin' + (rawPath.replace(/^\/admin(?=\/|$)/, '') || '');
  if (path.startsWith('/admin/exams/new')) return 'exams-new';
  if (/^\/admin\/exams\/\d+/.test(path)) return 'exams-edit';
  if (path.startsWith('/admin/exams')) return 'exams';
  if (path.startsWith('/admin/results')) return 'results';
  if (path.startsWith('/admin/blogs/new')) return 'blogs-new';
  if (/^\/admin\/blogs\/\d+/.test(path)) return 'blogs-edit';
  if (path.startsWith('/admin/blogs')) return 'blogs';
  if (path.startsWith('/admin/settings')) return 'settings';
  if (path.startsWith('/admin/submissions')) return 'submissions';
  if (path.startsWith('/admin/analytics')) return 'analytics';
  if (path.startsWith('/admin/recalc')) return 'recalc';
  if (path.startsWith('/admin/shifts')) return 'shifts';
  if (path.startsWith('/admin/messages')) return 'messages';
  if (path.startsWith('/admin/coupons')) return 'coupons';
  if (path.startsWith('/admin/payments')) return 'payments';
  if (path.startsWith('/admin/users')) return 'users';
  return 'dashboard';
}

/** Rendered once by app/admin/(console)/layout.tsx — stays mounted while pages change. */
export default function AdminShell({ children, base, pub }: { children: React.ReactNode; base: string; pub: string }) {
  const section = sectionFor(usePathname() || '/');
  const a = (p: string) => (p === '/' ? base || '/' : `${base}${p}`);
  const is = (...s: AdminSection[]) => (s.includes(section) ? 'active' : '');
  return (
    <div className="cbt-admin-root admin-body">
      <div className="admin-app-layout">
        <div className="sidebar-backdrop" id="sidebarBackdrop" />

        <aside className="admin-sidebar" id="adminSidebar">
          <div className="sidebar-brand">
            <Link href={a('/')} className="brand-link">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="https://upload.cbtrank.com/logo.png" alt="CBT RANK" className="brand-logo" width={36} height={36} style={{ objectFit: 'contain' }} />
              <div className="brand-info">
                <span className="brand-title">CBT RANK</span>
                <span className="brand-subtitle"><span className="status-pulse-dot" /> Admin Console Pro</span>
              </div>
            </Link>
            <button type="button" className="sidebar-close-btn" id="sidebarCloseBtn" aria-label="Close Sidebar">✕</button>
          </div>

          <div className="sidebar-nav-container">
            <div className="nav-section-title">CORE MANAGEMENT</div>
            <nav className="sidebar-nav">
              <Link href={a('/')} className={`nav-item ${is('dashboard')}`}>
                <span className="nav-icon">📊</span><span className="nav-text">Dashboard</span>
              </Link>
              <Link href={a('/exams')} className={`nav-item ${is('exams', 'exams-edit')}`}>
                <span className="nav-icon">📝</span><span className="nav-text">All Exams</span>
              </Link>
              <Link href={a('/exams/new')} className={`nav-item ${is('exams-new')}`}>
                <span className="nav-icon">➕</span><span className="nav-text">Create Exam</span><span className="nav-badge new">New</span>
              </Link>
              <Link href={a('/results')} className={`nav-item ${is('results')}`}>
                <span className="nav-icon">📋</span><span className="nav-text">Exam Results PDFs</span><span className="nav-badge new">AI</span>
              </Link>
            </nav>

            <div className="nav-section-title">BLOG &amp; CONTENT</div>
            <nav className="sidebar-nav">
              <Link href={a('/blogs')} className={`nav-item ${is('blogs', 'blogs-edit')}`}>
                <span className="nav-icon">📰</span><span className="nav-text">All Blog Articles</span>
              </Link>
              <Link href={a('/blogs/new')} className={`nav-item ${is('blogs-new')}`}>
                <span className="nav-icon">✍️</span><span className="nav-text">Write Article</span><span className="nav-badge new">New</span>
              </Link>
            </nav>

            <div className="nav-section-title">RESPONSE SHEETS</div>
            <nav className="sidebar-nav">
              <Link href={a('/submissions')} className={`nav-item ${is('submissions')}`}>
                <span className="nav-icon">🔗</span><span className="nav-text">URL Submissions</span><span className="nav-badge new">Live</span>
              </Link>
              <Link href={a('/analytics')} className={`nav-item ${is('analytics')}`}>
                <span className="nav-icon">📈</span><span className="nav-text">Exam Analytics</span>
              </Link>
              <Link href={a('/recalc')} className={`nav-item ${is('recalc')}`}>
                <span className="nav-icon">🔄</span><span className="nav-text">Bulk Re-calculator</span>
              </Link>
              <Link href={a('/shifts')} className={`nav-item ${is('shifts')}`}>
                <span className="nav-icon">🗓️</span><span className="nav-text">Exam Shifts</span>
              </Link>
            </nav>

            <div className="nav-section-title">TYPING PLATFORM</div>
            <nav className="sidebar-nav">
              <Link href={a('/users')} className={`nav-item ${is('users')}`}>
                <span className="nav-icon">👥</span><span className="nav-text">Users</span>
              </Link>
              <Link href={a('/coupons')} className={`nav-item ${is('coupons')}`}>
                <span className="nav-icon">🎟️</span><span className="nav-text">Coupon Codes</span>
              </Link>
              <Link href={a('/payments')} className={`nav-item ${is('payments')}`}>
                <span className="nav-icon">💳</span><span className="nav-text">Payments</span>
              </Link>
            </nav>

            <div className="nav-section-title">INBOX</div>
            <nav className="sidebar-nav">
              <Link href={a('/messages')} className={`nav-item ${is('messages')}`}>
                <span className="nav-icon">📩</span><span className="nav-text">Contact Messages</span>
              </Link>
            </nav>

            <div className="nav-section-title">PORTAL SETTINGS</div>
            <nav className="sidebar-nav">
              <Link href={a('/settings')} className={`nav-item ${is('settings')}`}>
                <span className="nav-icon">⚙️</span><span className="nav-text">Global Settings</span>
              </Link>
            </nav>
          </div>

          <div className="sidebar-footer">
            <div className="system-status-chip">
              <div className="status-indicator"><span className="ping-circle" /><span className="ping-core" /></div>
              <div className="status-texts">
                <div className="status-line">Cloudflare D1</div>
                <div className="status-sub">Pages Edge Runtime</div>
              </div>
            </div>
            <div className="sidebar-user-row">
              <div className="user-avatar">CR</div>
              <div className="user-meta">
                <span className="user-name">Admin Portal</span>
                <span className="user-role">Super Administrator</span>
              </div>
              <a href={a('/logout')} className="sidebar-logout-btn" title="Logout from Admin">🚪</a>
            </div>
          </div>
        </aside>

        <div className="admin-main-viewport">
          <header className="admin-topbar">
            <div className="topbar-left">
              <button type="button" className="mobile-toggle-btn" id="sidebarToggleBtn" aria-label="Open Sidebar">☰</button>
              <div className="topbar-breadcrumb">
                <span className="crumb-root">Console</span>
                <span className="crumb-separator">/</span>
                <span className="crumb-current">{CRUMBS[section]}</span>
              </div>
            </div>
            <div className="topbar-right">
              <div className="live-clock-pill" id="liveClockPill">🕒 <span id="clockTime">--:--:--</span></div>
              <a href={`${pub}/`} target="_blank" rel="noopener" className="topbar-btn live-site-btn">
                <span>🌐 <span className="topbar-btn-label">View Public Site</span></span>
                <span className="btn-arrow">↗</span>
              </a>
              <a href={a('/logout')} className="topbar-btn logout-btn">
                <span>🚪 <span className="topbar-btn-label">Logout</span></span>
              </a>
            </div>
          </header>

          <div className="admin-container">{children}</div>
        </div>
      </div>

      <nav className="admin-mobile-bottom-nav" aria-label="Admin Mobile Navigation">
        <Link href={a('/')} className={`bottom-nav-item ${is('dashboard')}`}>
          <span className="bottom-nav-icon">📊</span><span className="bottom-nav-label">Home</span>
        </Link>
        <Link href={a('/exams')} className={`bottom-nav-item ${is('exams', 'exams-edit')}`}>
          <span className="bottom-nav-icon">📝</span><span className="bottom-nav-label">Exams</span>
        </Link>
        <Link href={a('/exams/new')} className={`bottom-nav-item bottom-nav-fab-wrap ${is('exams-new')}`}>
          <span className="bottom-nav-fab">＋</span><span className="bottom-nav-label">New Exam</span>
        </Link>
        <Link href={a('/blogs')} className={`bottom-nav-item ${is('blogs', 'blogs-new', 'blogs-edit')}`}>
          <span className="bottom-nav-icon">📰</span><span className="bottom-nav-label">Blogs</span>
        </Link>
        <button type="button" className="bottom-nav-item bottom-nav-menu-btn" id="bottomMenuTrigger" aria-label="Open Full Menu">
          <span className="bottom-nav-icon">☰</span><span className="bottom-nav-label">Menu</span>
        </button>
      </nav>

      <AdminShellClient />
    </div>
  );
}
