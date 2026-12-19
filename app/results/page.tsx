export const runtime = 'edge';

import type { Metadata } from 'next';
import { ALL_EXAMS_FALLBACK } from '../data/exams';
import ResultsExplorerClient from './_components/ResultsExplorerClient';
import { type ResultsExamItem } from './_lib/states';
import './results.css';

interface ResultsPageProps {
  searchParams?: Promise<{
    state?: string;
    q?: string;
  }>;
}

export const metadata: Metadata = {
  title: 'State-Wise Exam Results Portal | CBT RANK',
  description:
    'Browse SSC, RRB Railway, and State Government exams across all 28 Indian States and 8 Union Territories. Search your exam and check your result securely on CBTRank.',
  alternates: {
    canonical: 'https://cbtrank.com/results',
  },
  openGraph: {
    title: 'State-Wise Exam Results Portal | CBT RANK',
    description:
      'Select your State or UT to view backend exams and open the exam result verification page.',
    url: 'https://cbtrank.com/results',
    type: 'website',
    siteName: 'CBT RANK',
    images: [{ url: 'https://upload.cbtrank.com/logo.png', width: 1200, height: 630, alt: 'CBT RANK Results' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'State-Wise Exam Results Portal | CBT RANK',
    description:
      'Select your State or UT to view backend exams and open the exam result verification page.',
    images: ['https://upload.cbtrank.com/logo.png'],
  },
};

async function fetchBackendExams(): Promise<ResultsExamItem[]> {
  const endpoints = [
    'https://api.cbtrank.com/exams',
    'https://cbtrank.rusikakisku.workers.dev/exams',
  ];
  for (const ep of endpoints) {
    try {
      const res = await fetch(ep, {
        headers: { 'User-Agent': 'CBTRank-Results/1.0' },
        next: { revalidate: 60 },
      });
      if (res.ok) {
        const json = await res.json();
        const rows = Array.isArray(json) ? json : Array.isArray(json?.data) ? json.data : [];
        if (rows.length > 0) return rows as ResultsExamItem[];
      }
    } catch { /* fallback to next endpoint */ }
  }
  return ALL_EXAMS_FALLBACK as ResultsExamItem[];
}

export default async function ResultsPage({ searchParams }: ResultsPageProps) {
  const resolved = searchParams ? await Promise.resolve(searchParams) : {};
  const initialState = String(resolved?.state || '').trim();
  const initialQuery = String(resolved?.q || '').trim();

  const exams = await fetchBackendExams();

  const collectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'State-Wise Exam Results Portal | CBT RANK',
    url: 'https://cbtrank.com/results',
    description:
      'Browse SSC, RRB, and State Government exams across all Indian States and Union Territories.',
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionSchema) }}
      />
      <ResultsExplorerClient
        exams={exams}
        initialState={initialState}
        initialQuery={initialQuery}
      />
    </>
  );
}
