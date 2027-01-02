import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import SplitPdfClient from './SplitPdfClient';

export const metadata: Metadata = {
  title: 'Split PDF Online Free — Extract or Remove Pages',
  description:
    'Extract page ranges, remove unwanted pages, or split PDF into multiple files losslessly directly inside your browser.',
  alternates: { canonical: 'https://cbtrank.com/tools/split-pdf' },
};

export default function SplitPdfPage() {
  return (
    <ToolsShell active="split-pdf" breadcrumbLabel="Split PDF">
      <SplitPdfClient />
    </ToolsShell>
  );
}
