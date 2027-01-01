import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import PhotoResizerClient from './PhotoResizerClient';

export const metadata: Metadata = {
  title: 'Photo & Signature Resizer (SSC, RRB, IBPS, UPSC) — Free Online',
  description:
    'Free online Photo & Signature Resizer for SSC, RRB Railway, IBPS, SBI, UPSC, NEET, JEE & PAN Card. Resize in px, cm or mm, set 200/300 DPI, compress to 10–50 KB & add Name/DOP stamp privately in your browser.',
  alternates: {
    canonical: 'https://cbtrank.com/tools/photo-resizer',
  },
  openGraph: {
    title: 'Photo & Signature Resizer — Free Exam Tool | CBT RANK',
    description:
      'Resize passport photo and signature to exact SSC, RRB, IBPS, UPSC & PAN dimensions and KB limits. 100% browser-based and private.',
    url: 'https://cbtrank.com/tools/photo-resizer',
    type: 'website',
    siteName: 'CBT RANK',
    images: [{ url: 'https://upload.cbtrank.com/logo.png', width: 1200, height: 630, alt: 'CBT RANK Photo & Signature Resizer' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Photo & Signature Resizer | CBT RANK',
    description:
      'One-click SSC, RRB, IBPS, UPSC photo & signature resize with exact KB & DPI control.',
    images: ['https://upload.cbtrank.com/logo.png'],
  },
};

export default function PhotoResizerPage() {
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'CBT RANK Photo & Signature Resizer',
      url: 'https://cbtrank.com/tools/photo-resizer',
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
      description:
        'Resize and compress passport photos and signatures to exact government exam specifications directly in the browser.',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://cbtrank.com' },
        { '@type': 'ListItem', position: 2, name: 'Tools', item: 'https://cbtrank.com/tools' },
        { '@type': 'ListItem', position: 3, name: 'Photo & Signature Resizer', item: 'https://cbtrank.com/tools/photo-resizer' },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'How do I resize a photo to 20–50 KB for SSC or IBPS forms?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Select the SSC or IBPS preset, upload your photo, adjust the framing if needed, and click Download. Auto Compress automatically tunes JPEG quality to fit inside 20–50 KB.',
          },
        },
        {
          '@type': 'Question',
          name: 'Are my photo and signature stored on CBTRank servers?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'No. Everything runs 100% inside your browser using HTML5 Canvas. Your images never leave your device.',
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
        active="photo-resizer"
        badge="Free Image Utility"
        title="Photo & Signature Resizer"
        breadcrumbLabel="Photo & Signature Resizer"
        description="Resize, crop, enhance, and compress passport photos & signatures to exact SSC, RRB, IBPS, UPSC, NTA & PAN Card dimensions, DPI, and KB limits."
      >
        <PhotoResizerClient />
      </ToolsShell>
    </>
  );
}
