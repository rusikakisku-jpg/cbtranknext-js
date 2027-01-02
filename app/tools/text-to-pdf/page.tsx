import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import TextToPdfClient from './TextToPdfClient';

export const metadata: Metadata = {
  title: 'Text to PDF Converter Online Free — Clean Notes PDF',
  description: 'Convert plain text, letters, and notes into paginated vector A4 or Letter PDF documents instantly in your browser.',
  alternates: { canonical: 'https://cbtrank.com/tools/text-to-pdf' },
};

export default function TextToPdfPage() {
  return (
    <ToolsShell active="text-to-pdf" breadcrumbLabel="Text to PDF">
      <TextToPdfClient />
    </ToolsShell>
  );
}
