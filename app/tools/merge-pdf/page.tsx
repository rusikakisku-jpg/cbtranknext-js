import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import MergePdfClient from './MergePdfClient';

export const metadata: Metadata = {
  title: 'Merge PDF Online Free — Combine PDFs Losslessly',
  description:
    'Combine multiple PDF documents into one file in your browser. Reorder files, pick custom page ranges, and preserve selectable text with zero server uploads.',
  alternates: { canonical: 'https://cbtrank.com/tools/merge-pdf' },
};

export default function MergePdfPage() {
  return (
    <ToolsShell active="merge-pdf" breadcrumbLabel="Merge PDF">
      <MergePdfClient />
    </ToolsShell>
  );
}
