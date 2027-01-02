import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import SignatureGeneratorClient from './SignatureGeneratorClient';

export const metadata: Metadata = {
  title: 'Online Signature Generator — Draw or Type Digital Signature',
  description:
    'Create a clean digital signature by drawing with touch/mouse or typing your name in stylish script fonts. Download as transparent PNG or JPG with exact KB size.',
  alternates: { canonical: 'https://cbtrank.com/tools/signature-generator' },
};

export default function SignatureGeneratorPage() {
  return (
    <ToolsShell active="signature-generator" breadcrumbLabel="Signature Generator">
      <SignatureGeneratorClient />
    </ToolsShell>
  );
}
