import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import IncreasePdfSizeClient from './IncreasePdfSizeClient';

export const metadata: Metadata = {
  title: 'Increase PDF Size in KB Online Free',
  description: 'Safely increase a small PDF file size up to your required minimum KB limit without affecting page quality or structure.',
  alternates: { canonical: 'https://cbtrank.com/tools/increase-pdf-size' },
};

export default function IncreasePdfSizePage() {
  return (
    <ToolsShell active="increase-pdf-size" breadcrumbLabel="Increase PDF Size">
      <IncreasePdfSizeClient />
    </ToolsShell>
  );
}
