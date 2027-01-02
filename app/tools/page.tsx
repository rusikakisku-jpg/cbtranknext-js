import type { Metadata } from 'next';
import ToolsShell from './_components/ToolsShell';
import ToolsHubClient from './ToolsHubClient';

export const metadata: Metadata = {
  title: 'Free Exam Utility Tools — Photo, PDF, Signature & Age Tools',
  description:
    '14 free browser-based utility tools for SSC, RRB, IBPS, UPSC & State PSC forms: Photo & Signature Resizer, Merge Photo+Sign, Bulk Image Compressor, Increase KB, Image to PDF, PDF Resizer, PDF to JPG, Merge/Split PDF, Passport Sheet Maker, Signature Generator, Converter, DPI/EXIF Cleaner, Photo Editor & Age Calculator.',
  alternates: {
    canonical: 'https://cbtrank.com/tools',
  },
  openGraph: {
    title: 'Free Exam Utility Tools | CBT RANK',
    description:
      'Complete browser-based image, PDF, signature, and age utility suite tailored for Indian exam forms — 100% private and free.',
    url: 'https://cbtrank.com/tools',
    type: 'website',
    siteName: 'CBT RANK',
    images: [{ url: 'https://upload.cbtrank.com/logo.png', width: 1200, height: 630, alt: 'CBT RANK Free Exam Tools' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free Exam Utility Tools | CBT RANK',
    description:
      '14 free browser-based photo, signature, PDF, print sheet & age calculator tools.',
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
      'Complete suite of browser-based image, PDF, signature, and date utility tools for competitive exam aspirants.',
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ToolsShell active="hub">
        <ToolsHubClient />
      </ToolsShell>
    </>
  );
}
