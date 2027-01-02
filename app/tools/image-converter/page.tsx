import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import ImageConverterClient from './ImageConverterClient';

export const metadata: Metadata = {
  title: 'Image Format Converter — JPG, PNG, WEBP & ICO Online Free',
  description:
    'Batch convert images between JPG, JPEG, PNG, WEBP, and multi-resolution ICO favicon directly in your browser with zero uploads.',
  alternates: { canonical: 'https://cbtrank.com/tools/image-converter' },
};

export default function ImageConverterPage() {
  return (
    <ToolsShell active="image-converter" breadcrumbLabel="Image Converter">
      <ImageConverterClient />
    </ToolsShell>
  );
}
