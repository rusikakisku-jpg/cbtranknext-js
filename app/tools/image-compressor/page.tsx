import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import ImageCompressorClient from './ImageCompressorClient';

export const metadata: Metadata = {
  title: 'Bulk Image Compressor & Increase Image Size in KB — Free Online',
  description:
    'Compress multiple images to 5KB, 10KB, 20KB, 50KB, 100KB, 200KB, 500KB or 1MB, or safely increase JPEG size to minimum KB limit directly in your browser.',
  alternates: { canonical: 'https://cbtrank.com/tools/image-compressor' },
};

export default function ImageCompressorPage() {
  return (
    <ToolsShell active="image-compressor" breadcrumbLabel="Image Compressor">
      <ImageCompressorClient />
    </ToolsShell>
  );
}
