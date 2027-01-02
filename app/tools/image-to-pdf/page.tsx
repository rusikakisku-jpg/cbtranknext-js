import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import ImageToPdfClient from './ImageToPdfClient';

export const metadata: Metadata = {
  title: 'Image to PDF Converter (Under 100KB, 200KB, 500KB, 1MB) — Free',
  description:
    'Convert multiple JPG, PNG, and WEBP images into a single PDF directly in your browser. Reorder pages, rotate, fit to A4, and compress under 50KB–2MB.',
  alternates: { canonical: 'https://cbtrank.com/tools/image-to-pdf' },
};

export default function ImageToPdfPage() {
  return (
    <ToolsShell active="image-to-pdf" breadcrumbLabel="Image to PDF">
      <ImageToPdfClient />
    </ToolsShell>
  );
}
