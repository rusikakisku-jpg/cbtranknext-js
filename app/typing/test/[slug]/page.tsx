import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import TypingAdSlot from '../../_components/TypingAdSlot';
import TypingTestArena from '../../_components/TypingTestArena';
import { getTypingExamBySlug, TYPING_EXAMS } from '../../_data/exams';

export const dynamicParams = false;

export function generateStaticParams() {
  return TYPING_EXAMS.map(exam => ({ slug: exam.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const exam = getTypingExamBySlug(slug);
  if (!exam) return {};
  return {
    title: `${exam.title} — Practice Test`,
    description: exam.summary,
    alternates: {
      canonical: `https://cbtrank.com/typing/test/${exam.slug}`,
    },
  };
}

export default async function TypingTestPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const exam = getTypingExamBySlug(slug);
  if (!exam) notFound();

  return (
    <>
      <TypingTestArena exam={exam} />
      <TypingAdSlot placement="calculator_bottom" format="horizontal" />
    </>
  );
}
