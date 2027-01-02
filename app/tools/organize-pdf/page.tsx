import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import OrganizePdfClient from './OrganizePdfClient';

export const metadata: Metadata = {
  title: 'Organize PDF Pages — Reorder, Rotate, Duplicate & Delete',
  description: 'Visually reorder, rotate 90°, duplicate, and delete PDF pages losslessly directly inside your browser.',
  alternates: { canonical: 'https://cbtrank.com/tools/organize-pdf' },
};

export default function OrganizePdfPage() {
  return (
    <ToolsShell active="organize-pdf" breadcrumbLabel="Organize PDF">
      <OrganizePdfClient />
    </ToolsShell>
  );
}
