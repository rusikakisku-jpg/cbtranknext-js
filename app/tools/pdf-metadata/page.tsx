import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import PdfMetadataClient from './PdfMetadataClient';

export const metadata: Metadata = {
  title: 'PDF Metadata Editor & Cleaner Online Free',
  description: 'View, edit, or strip PDF Title, Author, Subject, Keywords, Creator & Producer metadata privately in your browser.',
  alternates: { canonical: 'https://cbtrank.com/tools/pdf-metadata' },
};

export default function PdfMetadataPage() {
  return (
    <ToolsShell active="pdf-metadata" breadcrumbLabel="PDF Metadata">
      <PdfMetadataClient />
    </ToolsShell>
  );
}
