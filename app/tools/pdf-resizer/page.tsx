import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import PdfResizerClient from './PdfResizerClient';

export const metadata: Metadata = {
  title: 'PDF Resizer & Compressor (100KB, 200KB, 500KB, 1MB) — Free Online',
  description:
    'Free browser-based PDF Resizer & Compressor for government exam documents, marksheets, and certificates. Compress PDF to 100KB, 200KB, 300KB, 500KB or 1MB, extract page ranges & convert to A4 privately.',
  alternates: {
    canonical: 'https://cbtrank.com/tools/pdf-resizer',
  },
  openGraph: {
    title: 'PDF Resizer & Compressor — Free Exam Tool | CBT RANK',
    description:
      'Compress and resize scanned PDFs & certificates to exact KB/MB limits privately inside your browser.',
    url: 'https://cbtrank.com/tools/pdf-resizer',
    type: 'website',
    siteName: 'CBT RANK',
    images: [{ url: 'https://upload.cbtrank.com/logo.png', width: 1200, height: 630, alt: 'CBT RANK PDF Resizer' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PDF Resizer & Compressor | CBT RANK',
    description:
      'Shrink scanned marksheets & certificates under 100KB–1MB with zero server uploads.',
    images: ['https://upload.cbtrank.com/logo.png'],
  },
};

export default function PdfResizerPage() {
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'CBT RANK PDF Resizer & Compressor',
      url: 'https://cbtrank.com/tools/pdf-resizer',
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
      description:
        'Compress PDF documents, resize pages to A4, and select page ranges directly inside your browser without uploading files.',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://cbtrank.com' },
        { '@type': 'ListItem', position: 2, name: 'Tools', item: 'https://cbtrank.com/tools' },
        { '@type': 'ListItem', position: 3, name: 'PDF Resizer', item: 'https://cbtrank.com/tools/pdf-resizer' },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'How do I compress a PDF below 200 KB or 300 KB?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Upload your PDF, choose Target KB/MB mode, select 200 KB or 300 KB, optionally select Grayscale for scanned documents, and click Compress & Resize PDF.',
          },
        },
        {
          '@type': 'Question',
          name: 'Are my PDF documents uploaded to any server?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'No. PDF rendering and rebuilding happen entirely in your browser. Your documents remain 100% private on your device.',
          },
        },
      ],
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ToolsShell
        active="pdf-resizer"
        badge="Free PDF Utility"
        title="PDF Resizer & Compressor"
        breadcrumbLabel="PDF Resizer"
        description="Compress marksheets, certificates, and scanned PDFs under 100KB, 200KB, 500KB, or 1MB — with page range extraction, grayscale mode, and A4 page fitting."
      >
        <PdfResizerClient />
      </ToolsShell>
    </>
  );
}
