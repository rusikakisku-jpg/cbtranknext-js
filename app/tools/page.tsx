import type { Metadata } from 'next';
import Link from 'next/link';
import ToolsShell from './_components/ToolsShell';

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
        badge="CBT RANK Exam Utilities"
        title="Free Exam Utility Tools"
        description="Everything you need before filling SSC, RRB, IBPS, UPSC, NTA & State PSC application forms — fast, free, mobile-friendly, and 100% private in your browser."
      >
        <section className="cbt-tool-hub-grid" aria-label="Available Exam Tools">
          <article className="cbt-tool-hub-card">
            <div className="cbt-tool-hub-icon cbt-tool-hub-icon--blue" aria-hidden="true">
              🖼️
            </div>
            <h2>Photo &amp; Signature Resizer</h2>
            <p>
              Resize, crop, enhance, and compress passport photos and signatures to exact exam dimensions and KB limits.
            </p>
            <ul className="cbt-tool-hub-features">
              <li>SSC, RRB, IBPS, UPSC, NTA &amp; PAN presets</li>
              <li>Auto target KB compression + 200/300 DPI metadata</li>
              <li>Clean White Paper enhancer for signatures</li>
              <li>Optional Name &amp; Date of Photo (DOP) strip</li>
            </ul>
            <Link href="/tools/photo-resizer" className="cbt-tool-hub-cta">
              Open Photo &amp; Sign Resizer →
            </Link>
          </article>

          <article className="cbt-tool-hub-card">
            <div className="cbt-tool-hub-icon cbt-tool-hub-icon--emerald" aria-hidden="true">
              📄
            </div>
            <h2>PDF Resizer &amp; Compressor</h2>
            <p>
              Shrink scanned marksheets, certificates, and application PDFs to fit strict government portal upload limits.
            </p>
            <ul className="cbt-tool-hub-features">
              <li>Auto target limits: ≤ 100KB, 200KB, 500KB, 1MB</li>
              <li>Extreme, Balanced, High Quality &amp; Custom DPI</li>
              <li>Grayscale mode &amp; Fit to A4 standard page</li>
              <li>Extract &amp; compress specific page ranges</li>
            </ul>
            <Link href="/tools/pdf-resizer" className="cbt-tool-hub-cta">
              Open PDF Resizer →
            </Link>
          </article>

          <article className="cbt-tool-hub-card">
            <div className="cbt-tool-hub-icon cbt-tool-hub-icon--amber" aria-hidden="true">
              📅
            </div>
            <h2>Age Calculator</h2>
            <p>
              Calculate your exact age in years, months, days, weeks &amp; seconds on any official exam cutoff date.
            </p>
            <ul className="cbt-tool-hub-features">
              <li>Exact leap-year &amp; UTC-safe calendar math</li>
              <li>Quick 01 Jan, 01 Jul &amp; 01 Aug cutoff buttons</li>
              <li>SSC, RRB, UPSC &amp; IBPS eligibility checker</li>
              <li>Category relaxation (OBC, SC/ST, PwBD) &amp; milestones</li>
            </ul>
            <Link href="/tools/age-calculator" className="cbt-tool-hub-cta">
              Open Age Calculator →
            </Link>
          </article>
        </section>

        <section className="cbt-tool-info-grid">
          <div className="cbt-tool-info-box">
            <h3>🔒 100% Privacy Guaranteed</h3>
            <p>All image resizing, PDF compression, and age calculations execute locally in your browser. Zero documents are uploaded or stored.</p>
          </div>
          <div className="cbt-tool-info-box">
            <h3>📱 Built for Mobile &amp; Desktop</h3>
            <p>Designed cleanly for smartphones, tablets, and desktops with touch-friendly crop positioning and instant downloads.</p>
          </div>
          <div className="cbt-tool-info-box">
            <h3>⚡ No Sign-Up, No Watermarks</h3>
            <p>Every tool is completely free with unlimited usage and clean output files ready for direct upload to exam portals.</p>
          </div>
        </section>
      </ToolsShell>
    </>
  );
}
