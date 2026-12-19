export const runtime = 'edge';

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getExamBySlug } from '../../data/exams';
import StateExamsListClient from '../_components/StateExamsListClient';
import {
  examMatchesState,
  fetchResultsBackendExams,
  getPrimaryLocationLabel,
  getStateByName,
  getStateBySlug,
  type ResultsExamItem,
} from '../_lib/states';
import ResultCredentialClient from './_components/ResultCredentialClient';
import '../results.css';

interface ExamOrStateResultPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateMetadata({ params }: ExamOrStateResultPageProps): Promise<Metadata> {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);

  const matchedState = getStateBySlug(decodedSlug);
  if (matchedState) {
    const title = `${matchedState.name} Govt Exam Results & Merit Lists | CBT RANK`;
    const canonical = `https://cbtrank.com/results/${matchedState.slug}`;
    return {
      title,
      description: `Check the latest ${matchedState.name} government exam results, recruitment exam list, and candidate result verification links on CBTRank.`,
      alternates: { canonical },
      openGraph: {
        title,
        description: `Browse all available ${matchedState.name} exams and check your result online on CBTRank.`,
        url: canonical,
        type: 'website',
        siteName: 'CBT RANK',
        images: [{ url: 'https://upload.cbtrank.com/logo.png', width: 1200, height: 630, alt: title }],
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description: `Browse all available ${matchedState.name} exams and check your result online on CBTRank.`,
        images: ['https://upload.cbtrank.com/logo.png'],
      },
    };
  }

  const exam = await getExamBySlug(decodedSlug);
  const title = exam ? `${exam.title} Result | CBT RANK` : 'Exam Result | CBT RANK';

  return {
    title,
    description: exam
      ? `Check ${exam.title} result online using your Roll Number and Date of Birth on CBTRank.`
      : 'Check your government exam result online on CBTRank.',
    alternates: {
      canonical: `https://cbtrank.com/results/${encodeURIComponent(decodedSlug)}`,
    },
  };
}

export default async function ExamOrStateResultPage({ params }: ExamOrStateResultPageProps) {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);

  // 1. Clean SEO State Result List Route (/results/odisha, /results/all-india, etc.)
  const matchedState = getStateBySlug(decodedSlug);
  if (matchedState) {
    const allExams = await fetchResultsBackendExams();
    const stateExams = allExams.filter(
      e =>
        e &&
        e.slug &&
        e.title &&
        e.is_visible !== 0 &&
        e.is_visible !== false &&
        examMatchesState(e, matchedState.name)
    );

    const collectionSchema = {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `${matchedState.name} Exam Results | CBT RANK`,
      url: `https://cbtrank.com/results/${matchedState.slug}`,
      description: `List of available ${matchedState.name} government exams and result portals on CBTRank.`,
    };

    const breadcrumbSchema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://cbtrank.com' },
        { '@type': 'ListItem', position: 2, name: 'Results', item: 'https://cbtrank.com/results' },
        {
          '@type': 'ListItem',
          position: 3,
          name: matchedState.name,
          item: `https://cbtrank.com/results/${matchedState.slug}`,
        },
      ],
    };

    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
        />
        <StateExamsListClient stateInfo={matchedState} exams={stateExams} />
      </>
    );
  }

  // 2. Individual Exam Credential Check Route (/results/<exam-slug>)
  const exam = await getExamBySlug(decodedSlug);
  if (!exam) {
    notFound();
  }

  const locationLabel = getPrimaryLocationLabel(exam as ResultsExamItem);
  const stateObj = getStateByName(locationLabel.replace(/\s+\+\d+$/, ''));
  const stateSlug = stateObj ? stateObj.slug : 'all-india';

  return (
    <ResultCredentialClient
      examTitle={exam.title}
      examSlug={exam.slug}
      locationLabel={locationLabel}
      stateSlug={stateSlug}
    />
  );
}
