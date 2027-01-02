import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import SignPdfClient from './SignPdfClient';

export const metadata: Metadata = {
  title: 'Sign PDF Online Free — Fill & Sign Documents',
  description: 'Draw or upload your signature and place it anywhere on any PDF page privately in your browser.',
  alternates: { canonical: 'https://cbtrank.com/tools/sign-pdf' },
};

export default function SignPdfPage() {
  return (
    <ToolsShell active="sign-pdf" breadcrumbLabel="Sign PDF">
      <SignPdfClient />
    </ToolsShell>
  );
}
