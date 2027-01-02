import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import UnitConverterClient from './UnitConverterClient';

export const metadata: Metadata = {
  title: 'All-in-One Unit Converter — Length, Weight, Area, Temp & Data',
  description: 'Convert Length, Weight, Area (sq ft/acre/hectare/gaj), Temperature, Data (KB/MB/GB/TB), Speed, and Time instantly.',
  alternates: { canonical: 'https://cbtrank.com/tools/unit-converter' },
};

export default function UnitConverterPage() {
  return (
    <ToolsShell active="unit-converter" breadcrumbLabel="Unit Converter">
      <UnitConverterClient />
    </ToolsShell>
  );
}
