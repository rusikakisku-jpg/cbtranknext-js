import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import AgeCalculatorClient from './AgeCalculatorClient';

export const metadata: Metadata = {
  title: 'Age Calculator (Exact Years, Months, Days & Govt Exam Eligibility)',
  description:
    'Free online Age Calculator for SSC, RRB Railway, UPSC, IBPS & State PSC exams. Calculate exact age in years, months, days, weeks & check eligibility with category age relaxation.',
  alternates: {
    canonical: 'https://cbtrank.com/tools/age-calculator',
  },
  openGraph: {
    title: 'Age Calculator & Exam Eligibility Checker | CBT RANK',
    description:
      'Find your exact age on any cutoff date (01 Jan, 01 Jul, 01 Aug) and check SSC, RRB, UPSC, IBPS eligibility with category relaxation.',
    url: 'https://cbtrank.com/tools/age-calculator',
    type: 'website',
    siteName: 'CBT RANK',
    images: [{ url: 'https://upload.cbtrank.com/logo.png', width: 1200, height: 630, alt: 'CBT RANK Age Calculator' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Age Calculator & Exam Eligibility Checker | CBT RANK',
    description:
      'Exact Y/M/D age calculation, next birthday countdown & govt exam age limit checker.',
    images: ['https://upload.cbtrank.com/logo.png'],
  },
};

export default function AgeCalculatorPage() {
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'CBT RANK Age Calculator',
      url: 'https://cbtrank.com/tools/age-calculator',
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
      description:
        'Calculate exact age in years, months, days, weeks, hours, and check government exam eligibility with category age relaxation.',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://cbtrank.com' },
        { '@type': 'ListItem', position: 2, name: 'Tools', item: 'https://cbtrank.com/tools' },
        { '@type': 'ListItem', position: 3, name: 'Age Calculator', item: 'https://cbtrank.com/tools/age-calculator' },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'How is age calculated for SSC, RRB, and UPSC exams?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Enter your Date of Birth and set the notification cutoff date (like 01 Jan or 01 Aug) in Age As On. The calculator shows your exact completed years, months, and days plus eligibility window.',
          },
        },
        {
          '@type': 'Question',
          name: 'Does this age calculator handle leap year birthdays (29 February)?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes. It uses exact calendar leap year arithmetic and UTC-safe day calculations so dates never shift due to timezones.',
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
        active="age-calculator"
        badge="Free Date Utility"
        title="Age Calculator & Exam Eligibility Checker"
        breadcrumbLabel="Age Calculator"
        description="Calculate your exact age in years, months, days, weeks, hours & seconds as on any cutoff date — with instant SSC, RRB, UPSC & IBPS eligibility checking."
      >
        <AgeCalculatorClient />
      </ToolsShell>
    </>
  );
}
