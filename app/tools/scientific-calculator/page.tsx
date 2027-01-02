import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import ScientificCalculatorClient from './ScientificCalculatorClient';

export const metadata: Metadata = {
  title: 'Scientific Calculator Online Free — DEG/RAD & History',
  description: 'Fast standard and scientific calculator with sin, cos, tan, log, ln, sqrt, powers, factorial, keyboard support, and calculation history.',
  alternates: { canonical: 'https://cbtrank.com/tools/scientific-calculator' },
};

export default function ScientificCalculatorPage() {
  return (
    <ToolsShell active="scientific-calculator" breadcrumbLabel="Scientific Calculator">
      <ScientificCalculatorClient />
    </ToolsShell>
  );
}
