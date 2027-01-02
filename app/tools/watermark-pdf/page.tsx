import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import WatermarkPdfClient from './WatermarkPdfClient';

export const metadata: Metadata = {
  title: 'Add Watermark to PDF Online Free — Lossless',
  description: 'Add custom diagonal text watermarks like SELF ATTESTED or CONFIDENTIAL to PDF pages securely in your browser.',
  alternates: { canonical: 'https://cbtrank.com/tools/watermark-pdf' },
};

export default function WatermarkPdfPage() {
  return (
    <ToolsShell active="watermark-pdf" breadcrumbLabel="Watermark PDF">
      <WatermarkPdfClient />
    </ToolsShell>
  );
}
