import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import PdfToTextClient from './PdfToTextClient';

export const metadata: Metadata = {
  title: 'PDF to Text Converter Online Free — Extract TXT',
  description: 'Extract selectable text from any PDF document directly inside your browser. Copy text or download as a .txt file.',
  alternates: { canonical: 'https://cbtrank.com/tools/pdf-to-text' },
};

export default function PdfToTextPage() {
  return (
    <ToolsShell active="pdf-to-text" breadcrumbLabel="PDF to Text">
      <PdfToTextClient />
    </ToolsShell>
  );
}
