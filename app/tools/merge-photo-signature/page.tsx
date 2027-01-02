import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import MergePhotoSignatureClient from './MergePhotoSignatureClient';

export const metadata: Metadata = {
  title: 'Merge Photo and Signature Online — Free Exam Form Tool',
  description:
    'Combine passport photo and signature into a single JPG/PNG side-by-side or top-bottom with border, DPI, and exact KB size control for government exam forms.',
  alternates: { canonical: 'https://cbtrank.com/tools/merge-photo-signature' },
};

export default function MergePhotoSignaturePage() {
  return (
    <ToolsShell active="merge-photo-signature" breadcrumbLabel="Merge Photo & Signature">
      <MergePhotoSignatureClient />
    </ToolsShell>
  );
}
