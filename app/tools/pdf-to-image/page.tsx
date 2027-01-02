import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import PdfToImageClient from './PdfToImageClient';

export const metadata: Metadata = {
  title: 'PDF to JPG / PNG Converter Online — High DPI & Free',
  description:
    'Convert PDF pages to crisp JPG, PNG, or WEBP images up to 300 DPI directly inside your browser. Extract specific page ranges with zero uploads.',
  alternates: { canonical: 'https://cbtrank.com/tools/pdf-to-image' },
};

export default function PdfToImagePage() {
  return (
    <ToolsShell active="pdf-to-image" breadcrumbLabel="PDF to Image">
      <PdfToImageClient />
    </ToolsShell>
  );
}
