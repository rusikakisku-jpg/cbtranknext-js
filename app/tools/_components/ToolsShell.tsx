import Link from 'next/link';
import '../tools.css';

export type ToolKey = 'hub' | 'photo-resizer' | 'pdf-resizer' | 'age-calculator';

interface ToolsShellProps {
  active: ToolKey;
  badge: string;
  title: string;
  description: string;
  breadcrumbLabel?: string;
  children: React.ReactNode;
}

const TOOL_LINKS: Array<{
  key: Exclude<ToolKey, 'hub'>;
  href: string;
  label: string;
  shortLabel: string;
  desc: string;
  icon: string;
  accent: 'blue' | 'emerald' | 'amber';
}> = [
  {
    key: 'photo-resizer',
    href: '/tools/photo-resizer',
    label: 'Photo & Signature Resizer',
    shortLabel: 'Photo & Sign',
    desc: 'Resize for SSC, RRB, IBPS, UPSC & target exact KB size',
    icon: '🖼️',
    accent: 'blue',
  },
  {
    key: 'pdf-resizer',
    href: '/tools/pdf-resizer',
    label: 'PDF Resizer',
    shortLabel: 'PDF Resizer',
    desc: 'Compress marksheets & certificates under 100KB–1MB',
    icon: '📄',
    accent: 'emerald',
  },
  {
    key: 'age-calculator',
    href: '/tools/age-calculator',
    label: 'Age Calculator',
    shortLabel: 'Age Calculator',
    desc: 'Exact Y/M/D age & govt exam eligibility checker',
    icon: '📅',
    accent: 'amber',
  },
];

export default function ToolsShell({
  active,
  badge,
  title,
  description,
  breadcrumbLabel,
  children,
}: ToolsShellProps) {
  return (
    <main>
      <div className="cbt-tool-wrap">
        <div className="cbt-tool-topbar">
          <nav className="cbt-tool-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            {active === 'hub' ? (
              <span className="cbt-tool-breadcrumb-current">Tools</span>
            ) : (
              <>
                <Link href="/tools">Tools</Link>
                <span aria-hidden="true">/</span>
                <span className="cbt-tool-breadcrumb-current">{breadcrumbLabel || title}</span>
              </>
            )}
          </nav>

          <div className="cbt-tool-switcher" role="navigation" aria-label="Switch Tool">
            <Link
              href="/tools"
              className={`cbt-tool-switch-link${active === 'hub' ? ' is-active' : ''}`}
            >
              All Tools
            </Link>
            {TOOL_LINKS.map((tool) => (
              <Link
                key={tool.key}
                href={tool.href}
                className={`cbt-tool-switch-link${active === tool.key ? ' is-active' : ''}`}
              >
                <span aria-hidden="true">{tool.icon}</span>
                {tool.shortLabel}
              </Link>
            ))}
          </div>
        </div>

        <section className="cbt-tool-hero">
          <div className="cbt-tool-hero-inner">
            <span className="cbt-tool-pill">{badge}</span>
            <h1>{title}</h1>
            <p>{description}</p>
            <div className="cbt-tool-trust-row">
              <span className="cbt-tool-trust-item">🔒 100% Private (Browser-Only)</span>
              <span className="cbt-tool-trust-item">⚡ Instant Processing</span>
              <span className="cbt-tool-trust-item">✅ SSC, RRB, IBPS &amp; UPSC Ready</span>
              <span className="cbt-tool-trust-item">🆓 Completely Free</span>
            </div>
          </div>
        </section>

        {children}

        {active !== 'hub' && (
          <section className="cbt-tool-card" aria-label="More Exam Tools">
            <div className="cbt-tool-card-header">
              <h2 className="cbt-tool-card-title">More Free Exam Utility Tools</h2>
              <Link href="/tools" style={{ fontSize: '0.84rem', fontWeight: 700, color: '#0044cc' }}>
                View All Tools →
              </Link>
            </div>
            <div className="cbt-tool-more-grid">
              {TOOL_LINKS.filter((t) => t.key !== active).map((tool) => (
                <Link key={tool.key} href={tool.href} className="cbt-tool-more-link">
                  <span
                    className={`cbt-tool-hub-icon cbt-tool-hub-icon--${tool.accent}`}
                    style={{ width: 42, height: 42, marginBottom: 0, fontSize: '1.2rem', flexShrink: 0 }}
                    aria-hidden="true"
                  >
                    {tool.icon}
                  </span>
                  <span>
                    <div className="cbt-tool-more-title">{tool.label}</div>
                    <div className="cbt-tool-more-sub">{tool.desc}</div>
                  </span>
                </Link>
              ))}
              <Link href="/answerkey" className="cbt-tool-more-link">
                <span
                  className="cbt-tool-hub-icon cbt-tool-hub-icon--blue"
                  style={{ width: 42, height: 42, marginBottom: 0, fontSize: '1.2rem', flexShrink: 0 }}
                  aria-hidden="true"
                >
                  📊
                </span>
                <span>
                  <div className="cbt-tool-more-title">Answer Key Calculator</div>
                  <div className="cbt-tool-more-sub">Calculate marks, shift rank &amp; normalized score</div>
                </span>
              </Link>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
