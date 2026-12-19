export const runtime = 'edge';

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getExamBySlug } from '../../data/exams';
import StateExamsListClient from '../_components/StateExamsListClient';
import { getPublishedResultExamWithPdfs } from '../_lib/db';
import { fetchResultsBackendExams } from '../_lib/server-exams';
import {
  examMatchesState,
  getPrimaryLocationLabel,
  getStateByName,
  getStateBySlug,
  isAllIndiaExam,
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

  const adminResult = await getPublishedResultExamWithPdfs(decodedSlug);
  const exam = adminResult ? null : await getExamBySlug(decodedSlug);
  const title = adminResult
    ? `${adminResult.exam.title} Result | CBT RANK`
    : exam
      ? `${exam.title} Result | CBT RANK`
      : 'Exam Result | CBT RANK';

  return {
    title,
    description: adminResult
      ? `Search ${adminResult.exam.title} result online using your Roll Number with exact official PDF verification proof on CBTRank.`
      : exam
        ? `Check ${exam.title} result online using your Roll Number on CBTRank.`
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
    const stateExams = allExams
      .filter(
        e =>
          e &&
          e.slug &&
          e.title &&
          e.is_visible !== 0 &&
          e.is_visible !== false &&
          examMatchesState(e, matchedState.name)
      )
      .sort((a, b) => {
        // On state/UT pages, show state-specific exams first and All India exams right after
        if (matchedState.slug !== 'all-india') {
          const aAll = isAllIndiaExam(a) ? 1 : 0;
          const bAll = isAllIndiaExam(b) ? 1 : 0;
          if (aAll !== bAll) return aAll - bAll;
        }
        return 0;
      });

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

  // 2. Individual Exam Result Search Route (/results/<exam-slug>)
  const adminResult = await getPublishedResultExamWithPdfs(decodedSlug);
  if (adminResult) {
    return (
      <ResultCredentialClient
        examTitle={adminResult.exam.title}
        examSlug={adminResult.exam.slug}
        locationLabel={adminResult.exam.stateName}
        stateSlug={adminResult.exam.stateSlug}
        pdfs={adminResult.pdfs.map(p => ({
          id: p.id,
          label: p.label,
          officialPdfUrl: p.officialPdfUrl,
          storedPdfUrl: p.storedPdfUrl,
        }))}
        hasStoredRecords={adminResult.exam.recordCount > 0}
        isAnswerkeyExam={false}
      />
    );
  }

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
      pdfs={[]}
      hasStoredRecords={false}
      isAnswerkeyExam={true}
    />
  );
}
