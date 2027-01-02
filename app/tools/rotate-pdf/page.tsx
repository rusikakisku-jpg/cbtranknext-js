import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import RotatePdfClient from './RotatePdfClient';

export const metadata: Metadata = {
  title: 'Rotate PDF Online Free — Lossless 90°, 180°, 270°',
  description: 'Rotate all, odd, even, or selected PDF pages losslessly in your browser without uploading files.',
  alternates: { canonical: 'https://cbtrank.com/tools/rotate-pdf' },
};

export default function RotatePdfPage() {
  return (
    <ToolsShell active="rotate-pdf" breadcrumbLabel="Rotate PDF">
      <RotatePdfClient />
    </ToolsShell>
  );
}
