import Link from 'next/link';
import '../tools.css';
import {
  IconArrowRight,
  IconBarChart,
  IconCalendar,
  IconFileText,
  IconGrid,
  IconHome,
  IconImage,
} from './ToolIcons';

export type ToolKey = 'hub' | 'photo-resizer' | 'pdf-resizer' | 'age-calculator';

interface ToolsShellProps {
  active: ToolKey;
  badge?: string;
  title?: string;
  description?: string;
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
  title,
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
        </div>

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
