import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import PhotoEditorClient from './PhotoEditorClient';

export const metadata: Metadata = {
  title: 'Photo Editor — Border, Circle Crop, Watermark, Blur & Collage',
  description:
    'Add white borders, rounded corners, circle crop, text watermark, blur/pixelate sensitive details, or join images into a collage privately in your browser.',
  alternates: { canonical: 'https://cbtrank.com/tools/photo-editor' },
};

export default function PhotoEditorPage() {
  return (
    <ToolsShell active="photo-editor" breadcrumbLabel="Photo Editor">
      <PhotoEditorClient />
    </ToolsShell>
  );
}
