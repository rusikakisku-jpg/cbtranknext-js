import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import EmiCalculatorClient from './EmiCalculatorClient';

export const metadata: Metadata = {
  title: 'EMI, SIP, Simple/Compound Interest & GST Calculator Online',
  description: 'Calculate Loan EMI with amortization schedule, SIP & Lumpsum returns, SI/CI interest, and Indian GST (CGST/SGST) instantly.',
  alternates: { canonical: 'https://cbtrank.com/tools/emi-calculator' },
};

export default function EmiCalculatorPage() {
  return (
    <ToolsShell active="emi-calculator" breadcrumbLabel="EMI & Finance Calculators">
      <EmiCalculatorClient />
    </ToolsShell>
  );
}
