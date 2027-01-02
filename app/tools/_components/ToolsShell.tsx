import Link from 'next/link';
import AdSlot from '../../components/AdSlot';
import { TOOL_GUIDES } from '../_data/tool-guides';
import '../tools.css';
import {
  IconArrowRight,
  IconBarChart,
  IconCalculator,
  IconCalendar,
  IconCrop,
  IconDollar,
  IconFilePlus,
  IconFileText,
  IconGrid,
  IconHash,
  IconHeart,
  IconHome,
  IconImage,
  IconLayers,
  IconMaximize,
  IconMerge,
  IconMinimize,
  IconPen,
  IconPercent,
  IconPrinter,
  IconRefresh,
  IconRotateCw,
  IconScissors,
  IconShield,
  IconType,
} from './ToolIcons';

export type ToolKey =
  | 'hub'
  | 'photo-resizer'
  | 'pdf-resizer'
  | 'age-calculator'
  | 'merge-photo-signature'
  | 'signature-generator'
  | 'image-to-pdf'
  | 'pdf-to-image'
  | 'merge-pdf'
  | 'split-pdf'
  | 'image-compressor'
  | 'image-converter'
  | 'dpi-checker'
  | 'passport-sheet'
  | 'photo-editor'
  | 'organize-pdf'
  | 'rotate-pdf'
  | 'sign-pdf'
  | 'watermark-pdf'
  | 'add-page-numbers'
  | 'pdf-n-up'
  | 'pdf-to-text'
  | 'increase-pdf-size'
  | 'pdf-metadata'
  | 'text-to-pdf'
  | 'scientific-calculator'
  | 'percentage-calculator'
  | 'emi-calculator'
  | 'bmi-calculator'
  | 'unit-converter'
  | 'date-calculator';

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
  desc: string;
  accent: 'blue' | 'emerald' | 'amber';
  Icon: React.ComponentType<{ size?: number; className?: string }>;
}> = [
  {
    key: 'photo-resizer',
    href: '/tools/photo-resizer',
    label: 'Photo & Signature Resizer',
    desc: 'SSC, RRB, IBPS, UPSC presets with exact KB & DPI',
    accent: 'blue',
    Icon: IconImage,
  },
  {
    key: 'merge-photo-signature',
    href: '/tools/merge-photo-signature',
    label: 'Merge Photo & Signature',
    desc: 'Combine photo + sign into one form-ready image',
    accent: 'blue',
    Icon: IconMerge,
  },
  {
    key: 'image-compressor',
    href: '/tools/image-compressor',
    label: 'Image Compressor & Increase KB',
    desc: 'Batch compress or increase JPEG size to exact KB',
    accent: 'blue',
    Icon: IconMinimize,
  },
  {
    key: 'image-to-pdf',
    href: '/tools/image-to-pdf',
    label: 'Image to PDF',
    desc: 'Combine JPG/PNG into PDF under 100KB–2MB',
    accent: 'emerald',
    Icon: IconFilePlus,
  },
  {
    key: 'pdf-resizer',
    href: '/tools/pdf-resizer',
    label: 'PDF Resizer',
    desc: 'Compress marksheets & certificates under 100KB–1MB',
    accent: 'emerald',
    Icon: IconFileText,
  },
  {
    key: 'pdf-to-image',
    href: '/tools/pdf-to-image',
    label: 'PDF to JPG / PNG',
    desc: 'Convert PDF pages into crisp high-DPI images',
    accent: 'emerald',
    Icon: IconImage,
  },
  {
    key: 'merge-pdf',
    href: '/tools/merge-pdf',
    label: 'Merge PDF',
    desc: 'Combine multiple PDFs losslessly in your browser',
    accent: 'emerald',
    Icon: IconFilePlus,
  },
  {
    key: 'split-pdf',
    href: '/tools/split-pdf',
    label: 'Split / Extract PDF',
    desc: 'Extract ranges, remove pages, or split every N pages',
    accent: 'emerald',
    Icon: IconScissors,
  },
  {
    key: 'passport-sheet',
    href: '/tools/passport-sheet',
    label: 'Passport Photo Sheet',
    desc: 'Create printable A4 / 4×6 grid sheets with cut lines',
    accent: 'amber',
    Icon: IconPrinter,
  },
  {
    key: 'signature-generator',
    href: '/tools/signature-generator',
    label: 'Signature Generator',
    desc: 'Draw or type clean digital signatures in JPG/PNG',
    accent: 'blue',
    Icon: IconPen,
  },
  {
    key: 'image-converter',
    href: '/tools/image-converter',
    label: 'Image Format Converter',
    desc: 'Batch convert JPG, PNG, WEBP & ICO favicon',
    accent: 'blue',
    Icon: IconRefresh,
  },
  {
    key: 'dpi-checker',
    href: '/tools/dpi-checker',
    label: 'DPI Checker & EXIF Cleaner',
    desc: 'Check/fix 200–300 DPI and strip GPS/EXIF metadata',
    accent: 'amber',
    Icon: IconShield,
  },
  {
    key: 'photo-editor',
    href: '/tools/photo-editor',
    label: 'Photo Editor & Censor',
    desc: 'Border, circle crop, watermark, blur/pixelate & collage',
    accent: 'blue',
    Icon: IconCrop,
  },
  {
    key: 'age-calculator',
    href: '/tools/age-calculator',
    label: 'Age Calculator',
    desc: 'Exact Y/M/D age & govt exam eligibility checker',
    accent: 'amber',
    Icon: IconCalendar,
  },
  { key: 'organize-pdf', href: '/tools/organize-pdf', label: 'Organize PDF Pages', desc: 'Reorder, rotate, duplicate & delete visually', accent: 'emerald', Icon: IconLayers },
  { key: 'rotate-pdf', href: '/tools/rotate-pdf', label: 'Rotate PDF', desc: 'Losslessly rotate PDF pages 90°/180°/270°', accent: 'emerald', Icon: IconRotateCw },
  { key: 'sign-pdf', href: '/tools/sign-pdf', label: 'Sign PDF', desc: 'Draw/type/upload signature & place on any page', accent: 'emerald', Icon: IconPen },
  { key: 'watermark-pdf', href: '/tools/watermark-pdf', label: 'Watermark PDF', desc: 'Stamp diagonal text watermarks on PDF pages', accent: 'emerald', Icon: IconType },
  { key: 'add-page-numbers', href: '/tools/add-page-numbers', label: 'Add Page Numbers', desc: 'Number PDF pages cleanly with custom position', accent: 'emerald', Icon: IconHash },
  { key: 'pdf-n-up', href: '/tools/pdf-n-up', label: 'Multiple Pages Per Sheet', desc: 'Print 2, 4, 6 or 9 PDF pages on 1 A4 sheet', accent: 'emerald', Icon: IconPrinter },
  { key: 'pdf-to-text', href: '/tools/pdf-to-text', label: 'PDF to Text', desc: 'Extract selectable text & download as .txt', accent: 'emerald', Icon: IconFileText },
  { key: 'increase-pdf-size', href: '/tools/increase-pdf-size', label: 'Increase PDF Size in KB', desc: 'Safely pad small PDFs up to target KB limit', accent: 'emerald', Icon: IconMaximize },
  { key: 'pdf-metadata', href: '/tools/pdf-metadata', label: 'PDF Metadata Editor', desc: 'Edit or strip Title, Author, Subject & Keywords', accent: 'emerald', Icon: IconShield },
  { key: 'text-to-pdf', href: '/tools/text-to-pdf', label: 'Text to PDF', desc: 'Turn plain notes into paginated A4/Letter PDF', accent: 'emerald', Icon: IconFilePlus },
  { key: 'scientific-calculator', href: '/tools/scientific-calculator', label: 'Scientific Calculator', desc: 'Basic + scientific keypad with history log', accent: 'amber', Icon: IconCalculator },
  { key: 'percentage-calculator', href: '/tools/percentage-calculator', label: 'Percentage & Marks Calculator', desc: '%, negative marking, CGPA↔% & discount', accent: 'amber', Icon: IconPercent },
  { key: 'emi-calculator', href: '/tools/emi-calculator', label: 'EMI, SIP, Interest & GST', desc: 'Loan EMI, SIP returns, SI/CI & GST slabs', accent: 'amber', Icon: IconDollar },
  { key: 'bmi-calculator', href: '/tools/bmi-calculator', label: 'BMI & Calorie Calculator', desc: 'BMI gauge, BMR, TDEE, ideal weight & water', accent: 'amber', Icon: IconHeart },
  { key: 'unit-converter', href: '/tools/unit-converter', label: 'Unit Converter', desc: 'Length, weight, area, temp, data, speed & time', accent: 'amber', Icon: IconRefresh },
  { key: 'date-calculator', href: '/tools/date-calculator', label: 'Date & Salary Calculator', desc: 'Days diff, add/subtract & CPC salary estimate', accent: 'amber', Icon: IconCalendar },
];

export default function ToolsShell({
  active,
  title,
  breadcrumbLabel,
  children,
}: ToolsShellProps) {
  const related = TOOL_LINKS.filter((t) => t.key !== active).slice(0, 5);
  const guide = TOOL_GUIDES[active];
  const faqSchema = guide?.faqs?.length
    ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: guide.faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      }
    : null;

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

        <div className="cbt-tool-ad-layout">
          <div className="cbt-tool-ad-main">
            {children}

            <div className="cbt-tool-ad-bottom no-print" aria-label="Advertisement">
              {/* Desktop: unique horizontal unit 2800558075 | Mobile: high-RPM 300x250 unit 4303457411 */}
              <div className="cbt-tool-ad-desk-only">
                <AdSlot placement="calculator_after_form" format="horizontal" className="cbt-tool-adslot-inline" />
              </div>
              <div className="cbt-tool-ad-mob-only">
                <AdSlot placement="result_after_scorecard" format="rectangle" className="cbt-tool-adslot-inline" />
              </div>
            </div>

            {guide && (
              <section className="cbt-tool-card" aria-label={guide.heading}>
                {faqSchema && (
                  <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
                  />
                )}
                <div className="cbt-tool-card-header">
                  <h2 className="cbt-tool-card-title">{guide.heading}</h2>
                </div>
                <p style={{ fontSize: '0.9rem', lineHeight: 1.65, color: '#475569', marginBottom: 16 }}>
                  {guide.intro}
                </p>
                <div className="cbt-tool-subpanel" style={{ marginBottom: 16 }}>
                  <div className="cbt-tool-subpanel-title">Quick Steps</div>
                  <ol style={{ paddingLeft: 18, margin: 0, display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.86rem', lineHeight: 1.55, color: '#334155' }}>
                    {guide.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </div>
                {guide.faqs.length > 0 && (
                  <div className="cbt-tool-faq-list">
                    {guide.faqs.map((f) => (
                      <details key={f.q} className="cbt-tool-faq-item">
                        <summary>{f.q}</summary>
                        <div className="cbt-tool-faq-body">{f.a}</div>
                      </details>
                    ))}
                  </div>
                )}
              </section>
            )}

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
                    <span>View All 30 Tools</span>
                    <IconArrowRight size={14} />
                  </Link>
                </div>
                <div className="cbt-tool-more-grid">
                  {related.map((tool) => {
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

            <div className="cbt-tool-ad-mobile no-print" aria-label="Advertisement">
              {/* Mobile bottom: unique horizontal/auto unit 2800558075 (no pool collision with 4303457411 above) */}
              <AdSlot placement="home_top_mobile" format="auto" className="cbt-tool-adslot-inline" />
            </div>
          </div>

          <aside className="cbt-tool-ad-rail no-print" aria-label="Advertisement Sidebar">
            {/* Unit 1: Unique square/rectangle unit 4303457411 (compact 300x250 above the fold, scrolls naturally) */}
            <div className="cbt-tool-ad-rail-top">
              <AdSlot placement="blog_sidebar_top" format="rectangle" className="cbt-tool-adslot-rail" />
            </div>
            {/* Unit 2: Unique sidebar unit 8138760649 with auto format (max fill: 300x250 / 300x300 / 300x600) */}
            <div className="cbt-tool-ad-rail-sticky">
              <AdSlot placement="blog_sidebar_sticky" format="auto" className="cbt-tool-adslot-rail" />
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
