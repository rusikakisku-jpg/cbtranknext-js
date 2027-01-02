import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import PdfNUpClient from './PdfNUpClient';

export const metadata: Metadata = {
  title: 'Multiple Pages Per Sheet PDF (2-in-1, 4-in-1, 6-in-1, 9-in-1)',
  description: 'Arrange 2, 4, 6, or 9 PDF pages on a single A4 or Letter sheet losslessly for eco-friendly notes printing.',
  alternates: { canonical: 'https://cbtrank.com/tools/pdf-n-up' },
};

export default function PdfNUpPage() {
  return (
    <ToolsShell active="pdf-n-up" breadcrumbLabel="Pages Per Sheet">
      <PdfNUpClient />
    </ToolsShell>
  );
}
