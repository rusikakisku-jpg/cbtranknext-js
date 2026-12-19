export const runtime = 'edge';

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getExamBySlug } from '../../data/exams';
import { getPrimaryLocationLabel, type ResultsExamItem } from '../_lib/states';
import ResultCredentialClient from './_components/ResultCredentialClient';
import '../results.css';

interface ExamResultPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateMetadata({ params }: ExamResultPageProps): Promise<Metadata> {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);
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

export default async function ExamResultDetailPage({ params }: ExamResultPageProps) {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);
  const exam = await getExamBySlug(decodedSlug);

  if (!exam) {
    notFound();
  }

  const locationLabel = getPrimaryLocationLabel(exam as ResultsExamItem);

  return (
    <ResultCredentialClient
      examTitle={exam.title}
      examSlug={exam.slug}
      locationLabel={locationLabel}
    />
  );
}
