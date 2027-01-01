import Link from 'next/link';
import '../tools.css';
import {
  IconArrowRight,
  IconBarChart,
  IconCalendar,
  IconCheckCircle,
  IconFileText,
  IconGrid,
  IconHome,
  IconImage,
  IconShield,
  IconSmartphone,
  IconZap,
} from './ToolIcons';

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
  accent: 'blue' | 'emerald' | 'amber';
  Icon: React.ComponentType<{ size?: number; className?: string }>;
}> = [
  {
    key: 'photo-resizer',
    href: '/tools/photo-resizer',
    label: 'Photo & Signature Resizer',
    shortLabel: 'Photo & Sign',
    desc: 'SSC, RRB, IBPS, UPSC presets with exact KB & DPI',
    accent: 'blue',
    Icon: IconImage,
  },
  {
    key: 'pdf-resizer',
    href: '/tools/pdf-resizer',
    label: 'PDF Resizer',
    shortLabel: 'PDF Resizer',
    desc: 'Compress marksheets & certificates under 100KB–1MB',
    accent: 'emerald',
    Icon: IconFileText,
  },
  {
    key: 'age-calculator',
    href: '/tools/age-calculator',
    label: 'Age Calculator',
    shortLabel: 'Age Calculator',
    desc: 'Exact Y/M/D age & govt exam eligibility checker',
    accent: 'amber',
    Icon: IconCalendar,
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
    <main className="cbt-tool-shell">
      <div className="cbt-tool-wrap">
        <div className="cbt-tool-topbar">
          <nav className="cbt-tool-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">
              <IconHome size={13} />
              <span>Home</span>
            </Link>
            <span className="cbt-tool-breadcrumb-sep" aria-hidden="true">/</span>
            {active === 'hub' ? (
              <span className="cbt-tool-breadcrumb-current">Tools</span>
            ) : (
              <>
                <Link href="/tools">Tools</Link>
                <span className="cbt-tool-breadcrumb-sep" aria-hidden="true">/</span>
                <span className="cbt-tool-breadcrumb-current">{breadcrumbLabel || title}</span>
              </>
            )}
          </nav>

          <div className="cbt-tool-switcher" role="navigation" aria-label="Switch Tool">
            <Link
              href="/tools"
              className={`cbt-tool-switch-link${active === 'hub' ? ' is-active' : ''}`}
            >
              <IconGrid size={14} />
              <span>All Tools</span>
            </Link>
            {TOOL_LINKS.map((tool) => {
              const Icon = tool.Icon;
              return (
                <Link
                  key={tool.key}
                  href={tool.href}
                  className={`cbt-tool-switch-link${active === tool.key ? ' is-active' : ''}`}
                >
                  <Icon size={14} />
                  <span>{tool.shortLabel}</span>
                </Link>
              );
            })}
          </div>
        </div>

        <section className="cbt-tool-hero">
          <div className="cbt-tool-hero-inner">
            <span className="cbt-tool-pill">
              <span className="cbt-tool-live-dot" aria-hidden="true" />
              <span>{badge}</span>
            </span>
            <h1>{title}</h1>
            <p>{description}</p>
            <div className="cbt-tool-trust-row">
              <span className="cbt-tool-trust-item">
                <IconShield size={14} />
                <span>100% Browser Private</span>
              </span>
              <span className="cbt-tool-trust-item">
                <IconZap size={14} />
                <span>Instant Output</span>
              </span>
              <span className="cbt-tool-trust-item">
                <IconCheckCircle size={14} />
                <span>SSC, RRB, IBPS &amp; UPSC</span>
              </span>
              <span className="cbt-tool-trust-item">
                <IconSmartphone size={14} />
                <span>Mobile &amp; Desktop</span>
              </span>
            </div>
          </div>
        </section>

        {children}

        {active !== 'hub' && (
          <section className="cbt-tool-card" aria-label="More Exam Tools">
            <div className="cbt-tool-card-header">
              <h2 className="cbt-tool-card-title">
                <IconGrid size={18} />
                <span>More Free Exam Utility Tools</span>
              </h2>
              <Link
                href="/tools"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.84rem', fontWeight: 700, color: '#0044cc' }}
              >
                <span>View All</span>
                <IconArrowRight size={14} />
              </Link>
            </div>
            <div className="cbt-tool-more-grid">
              {TOOL_LINKS.filter((t) => t.key !== active).map((tool) => {
                const Icon = tool.Icon;
                return (
                  <Link key={tool.key} href={tool.href} className="cbt-tool-more-link">
                    <span
                      className={`cbt-tool-hub-icon cbt-tool-hub-icon--${tool.accent}`}
                      style={{ width: 44, height: 44, borderRadius: 12 }}
                    >
                      <Icon size={20} />
                    </span>
                    <span className="cbt-tool-more-body">
                      <div className="cbt-tool-more-title">{tool.label}</div>
                      <div className="cbt-tool-more-sub">{tool.desc}</div>
                    </span>
                    <IconArrowRight size={16} className="cbt-tool-more-arrow" />
                  </Link>
                );
              })}
              <Link href="/answerkey" className="cbt-tool-more-link">
                <span
                  className="cbt-tool-hub-icon cbt-tool-hub-icon--blue"
                  style={{ width: 44, height: 44, borderRadius: 12 }}
                >
                  <IconBarChart size={20} />
                </span>
                <span className="cbt-tool-more-body">
                  <div className="cbt-tool-more-title">Answer Key Calculator</div>
                  <div className="cbt-tool-more-sub">Calculate marks, shift rank &amp; normalized score</div>
                </span>
                <IconArrowRight size={16} className="cbt-tool-more-arrow" />
              </Link>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
