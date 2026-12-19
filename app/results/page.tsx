export const runtime = 'edge';

import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import ResultsExplorerClient from './_components/ResultsExplorerClient';
import { fetchResultsBackendExams, fetchResultsBackendStates } from './_lib/server-exams';
import { getStateByName } from './_lib/states';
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

export default async function ResultsPage({ searchParams }: ResultsPageProps) {
  const resolved = searchParams ? await Promise.resolve(searchParams) : {};
  const initialState = String(resolved?.state || '').trim();
  const initialQuery = String(resolved?.q || '').trim();

  // Redirect legacy ?state=... links to clean SEO URL /results/<state-slug>
  if (initialState) {
    const matchedState = getStateByName(initialState);
    if (matchedState) {
      redirect(`/results/${matchedState.slug}`);
    }
  }

  const [exams, states] = await Promise.all([
    fetchResultsBackendExams(),
    fetchResultsBackendStates(),
  ]);

  const collectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'State-Wise Exam Results Portal | CBT RANK',
    url: 'https://cbtrank.com/results',
    description:
      'Browse published government exam results by State and Union Territory.',
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionSchema) }}
      />
      <ResultsExplorerClient
        exams={exams}
        states={states}
        initialQuery={initialQuery}
      />
    </>
  );
}
