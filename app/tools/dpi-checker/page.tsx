import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import DpiCheckerClient from './DpiCheckerClient';

export const metadata: Metadata = {
  title: 'Image DPI Checker, Change DPI & EXIF Metadata Remover',
  description:
    'Check real image DPI, physical size in cm/inches, inspect EXIF/GPS metadata, set 200 or 300 DPI losslessly, and remove hidden metadata in your browser.',
  alternates: { canonical: 'https://cbtrank.com/tools/dpi-checker' },
};

export default function DpiCheckerPage() {
  return (
    <ToolsShell active="dpi-checker" breadcrumbLabel="DPI Checker & EXIF Cleaner">
      <DpiCheckerClient />
    </ToolsShell>
  );
}
