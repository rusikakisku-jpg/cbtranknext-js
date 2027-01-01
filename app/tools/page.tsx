import type { Metadata } from 'next';
import Link from 'next/link';
import ToolsShell from './_components/ToolsShell';
import {
  IconArrowRight,
  IconCalendar,
  IconCheck,
  IconFileText,
  IconImage,
  IconShield,
  IconSmartphone,
  IconSparkles,
  IconZap,
} from './_components/ToolIcons';

export const metadata: Metadata = {
  title: 'Free Exam Utility Tools — Photo Resizer, PDF Resizer & Age Calculator',
  description:
    'Free browser-based tools for SSC, RRB Railway, IBPS, UPSC & State PSC aspirants: Photo & Signature Resizer, PDF Resizer/Compressor, and Exact Age Calculator with eligibility checker.',
  alternates: {
    canonical: 'https://cbtrank.com/tools',
  },
  openGraph: {
    title: 'Free Exam Utility Tools | CBT RANK',
    description:
      'Resize photos & signatures, compress PDFs under 100KB–1MB, and calculate exact age & exam eligibility privately in your browser.',
    url: 'https://cbtrank.com/tools',
    type: 'website',
    siteName: 'CBT RANK',
    images: [{ url: 'https://upload.cbtrank.com/logo.png', width: 1200, height: 630, alt: 'CBT RANK Free Exam Tools' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free Exam Utility Tools | CBT RANK',
    description:
      'Photo & Signature Resizer, PDF Resizer, and Age Calculator built for Indian government exam forms.',
    images: ['https://upload.cbtrank.com/logo.png'],
  },
};

export default function ToolsHubPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'CBT RANK Free Exam Utility Tools',
    url: 'https://cbtrank.com/tools',
    description:
      'Browser-based utility tools for competitive exam aspirants: Photo & Signature Resizer, PDF Resizer, and Age Calculator.',
    hasPart: [
      { '@type': 'WebApplication', name: 'Photo & Signature Resizer', url: 'https://cbtrank.com/tools/photo-resizer' },
      { '@type': 'WebApplication', name: 'PDF Resizer & Compressor', url: 'https://cbtrank.com/tools/pdf-resizer' },
      { '@type': 'WebApplication', name: 'Age Calculator', url: 'https://cbtrank.com/tools/age-calculator' },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ToolsShell
        active="hub"
        badge="CBT RANK Exam Suite • Free & Private"
        title="Free Exam Utility Tools"
        description="Professional, browser-only tools built for SSC, RRB, IBPS, UPSC, NTA & State PSC application forms — instant output, zero uploads, zero watermarks."
      >
        <section className="cbt-tool-hub-grid" aria-label="Available Exam Tools">
          <article className="cbt-tool-hub-card">
            <div className="cbt-tool-hub-top">
              <div className="cbt-tool-hub-icon cbt-tool-hub-icon--blue">
                <IconImage size={24} />
              </div>
              <span className="cbt-tool-hub-tag">Image Tool</span>
            </div>
            <div className="cbt-tool-hub-body">
              <h2>Photo &amp; Signature Resizer</h2>
              <p>
                Resize, crop, enhance, and compress passport photos and signatures to exact official exam dimensions and KB limits.
              </p>
              <ul className="cbt-tool-hub-features">
                <li>
                  <span className="cbt-tool-hub-check"><IconCheck size={11} /></span>
                  <span>One-click SSC, RRB, IBPS, UPSC, NTA &amp; PAN presets</span>
                </li>
                <li>
                  <span className="cbt-tool-hub-check"><IconCheck size={11} /></span>
                  <span>Auto target KB compression + 200/300 DPI metadata</span>
                </li>
                <li>
                  <span className="cbt-tool-hub-check"><IconCheck size={11} /></span>
                  <span>Clean White Paper enhancer for phone signatures</span>
                </li>
                <li>
                  <span className="cbt-tool-hub-check"><IconCheck size={11} /></span>
                  <span>Optional Name &amp; Date of Photo (DOP) strip</span>
                </li>
              </ul>
              <div className="cbt-tool-hub-pills">
                <span className="cbt-tool-micro-pill">20–50 KB</span>
                <span className="cbt-tool-micro-pill">10–20 KB</span>
                <span className="cbt-tool-micro-pill">200 DPI</span>
                <span className="cbt-tool-micro-pill">JPG / PNG</span>
              </div>
            </div>
            <Link href="/tools/photo-resizer" className="cbt-tool-hub-cta" aria-label="Open Photo and Signature Resizer">
              <span>Open Photo &amp; Sign Resizer</span>
              <IconArrowRight size={16} />
            </Link>
          </article>

          <article className="cbt-tool-hub-card cbt-tool-hub-card--emerald">
            <div className="cbt-tool-hub-top">
              <div className="cbt-tool-hub-icon cbt-tool-hub-icon--emerald">
                <IconFileText size={24} />
              </div>
              <span className="cbt-tool-hub-tag">PDF Tool</span>
            </div>
            <div className="cbt-tool-hub-body">
              <h2>PDF Resizer &amp; Compressor</h2>
              <p>
                Shrink scanned marksheets, certificates, and application PDFs to meet strict government portal upload limits.
              </p>
              <ul className="cbt-tool-hub-features">
                <li>
                  <span className="cbt-tool-hub-check"><IconCheck size={11} /></span>
                  <span>Auto target limits: ≤ 100KB, 200KB, 500KB, 1MB</span>
                </li>
                <li>
                  <span className="cbt-tool-hub-check"><IconCheck size={11} /></span>
                  <span>Extreme, Balanced, High Quality &amp; Custom DPI</span>
                </li>
                <li>
                  <span className="cbt-tool-hub-check"><IconCheck size={11} /></span>
                  <span>Grayscale mode &amp; Fit to A4 standard page</span>
                </li>
                <li>
                  <span className="cbt-tool-hub-check"><IconCheck size={11} /></span>
                  <span>Extract &amp; compress specific page ranges</span>
                </li>
              </ul>
              <div className="cbt-tool-hub-pills">
                <span className="cbt-tool-micro-pill">≤ 100 KB</span>
                <span className="cbt-tool-micro-pill">≤ 200 KB</span>
                <span className="cbt-tool-micro-pill">A4 Fit</span>
                <span className="cbt-tool-micro-pill">Grayscale</span>
              </div>
            </div>
            <Link href="/tools/pdf-resizer" className="cbt-tool-hub-cta" aria-label="Open PDF Resizer">
              <span>Open PDF Resizer</span>
              <IconArrowRight size={16} />
            </Link>
          </article>

          <article className="cbt-tool-hub-card cbt-tool-hub-card--amber">
            <div className="cbt-tool-hub-top">
              <div className="cbt-tool-hub-icon cbt-tool-hub-icon--amber">
                <IconCalendar size={24} />
              </div>
              <span className="cbt-tool-hub-tag">Date Tool</span>
            </div>
            <div className="cbt-tool-hub-body">
              <h2>Age Calculator</h2>
              <p>
                Calculate your exact age in years, months, days, weeks &amp; seconds on any official exam cutoff date.
              </p>
              <ul className="cbt-tool-hub-features">
                <li>
                  <span className="cbt-tool-hub-check"><IconCheck size={11} /></span>
                  <span>Exact leap-year &amp; UTC-safe calendar math</span>
                </li>
                <li>
                  <span className="cbt-tool-hub-check"><IconCheck size={11} /></span>
                  <span>Quick 01 Jan, 01 Jul &amp; 01 Aug cutoff buttons</span>
                </li>
                <li>
                  <span className="cbt-tool-hub-check"><IconCheck size={11} /></span>
                  <span>SSC, RRB, UPSC &amp; IBPS eligibility checker</span>
                </li>
                <li>
                  <span className="cbt-tool-hub-check"><IconCheck size={11} /></span>
                  <span>Category relaxation &amp; allowed DOB range gauge</span>
                </li>
              </ul>
              <div className="cbt-tool-hub-pills">
                <span className="cbt-tool-micro-pill">Y / M / D</span>
                <span className="cbt-tool-micro-pill">OBC / SC-ST</span>
                <span className="cbt-tool-micro-pill">DOB Window</span>
                <span className="cbt-tool-micro-pill">Milestones</span>
              </div>
            </div>
            <Link href="/tools/age-calculator" className="cbt-tool-hub-cta" aria-label="Open Age Calculator">
              <span>Open Age Calculator</span>
              <IconArrowRight size={16} />
            </Link>
          </article>
        </section>

        <section className="cbt-tool-card">
          <div className="cbt-tool-card-header">
            <h2 className="cbt-tool-card-title">
              <IconSparkles size={18} />
              <span>How It Works — 3 Simple Steps</span>
            </h2>
          </div>
          <div className="cbt-tool-steps-grid">
            <div className="cbt-tool-step-item">
              <span className="cbt-tool-step-num">1</span>
              <div>
                <h3>Select Exam Preset</h3>
                <p>Choose SSC, RRB, IBPS, UPSC, NTA or set your own custom size, KB limit, or cutoff date.</p>
              </div>
            </div>
            <div className="cbt-tool-step-item">
              <span className="cbt-tool-step-num">2</span>
              <div>
                <h3>Process Locally</h3>
                <p>Your files stay inside your device memory — resized, enhanced, or calculated in milliseconds.</p>
              </div>
            </div>
            <div className="cbt-tool-step-item">
              <span className="cbt-tool-step-num">3</span>
              <div>
                <h3>Download &amp; Upload</h3>
                <p>Get clean, watermark-free files ready for direct upload to any government exam portal.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="cbt-tool-info-grid">
          <div className="cbt-tool-info-box">
            <div className="cbt-tool-info-icon"><IconShield size={18} /></div>
            <h3>100% Privacy Guaranteed</h3>
            <p>All image resizing, PDF compression, and age calculations execute locally in your browser. Zero documents are uploaded or stored.</p>
          </div>
          <div className="cbt-tool-info-box">
            <div className="cbt-tool-info-icon"><IconSmartphone size={18} /></div>
            <h3>Built for Mobile &amp; Desktop</h3>
            <p>Ergonomic touch controls, smooth horizontal preset scrolling, and crisp layouts across phones, tablets, laptops, and desktops.</p>
          </div>
          <div className="cbt-tool-info-box">
            <div className="cbt-tool-info-icon"><IconZap size={18} /></div>
            <h3>No Sign-Up, No Watermarks</h3>
            <p>Every utility is completely free with unlimited usage and clean output files tailored for Indian competitive exams.</p>
          </div>
        </section>
      </ToolsShell>
    </>
  );
}
