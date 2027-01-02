import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import AddPageNumbersClient from './AddPageNumbersClient';

export const metadata: Metadata = {
  title: 'Add Page Numbers to PDF Online Free',
  description: 'Insert clean page numbers (Page 1 of N, 1 / N, Page 1, or 1) at top or bottom of any PDF in your browser.',
  alternates: { canonical: 'https://cbtrank.com/tools/add-page-numbers' },
};

export default function AddPageNumbersPage() {
  return (
    <ToolsShell active="add-page-numbers" breadcrumbLabel="Add Page Numbers">
      <AddPageNumbersClient />
    </ToolsShell>
  );
}
