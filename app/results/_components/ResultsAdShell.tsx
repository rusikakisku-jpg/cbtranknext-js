'use client';

import type { ReactNode } from 'react';
import AdSlot from '../../components/AdSlot';
import type { AdPlacement } from '../../config/adsense-slots';

export default function ResultsAdShell({
  topPlacement,
  bottomPlacement,
  leftPlacement,
  rightPlacement,
  children,
}: {
  topPlacement: AdPlacement;
  bottomPlacement: AdPlacement;
  leftPlacement: AdPlacement;
  rightPlacement: AdPlacement;
  children: ReactNode;
}) {
  return (
    <div className="cbt-res-ad-shell">
      <aside className="cbt-res-rail cbt-res-rail-left no-print" aria-label="Left Advertisement">
        <div className="cbt-res-rail-sticky">
          <AdSlot placement={leftPlacement} format="vertical" className="cbt-res-adslot-rail" />
        </div>
      </aside>

      <div className="cbt-res-ad-center">
        <div className="cbt-res-ad-top no-print">
          <AdSlot placement={topPlacement} format="horizontal" className="cbt-res-adslot-banner" />
        </div>

        {children}

        <div className="cbt-res-ad-bottom no-print">
          <AdSlot placement={bottomPlacement} format="auto" className="cbt-res-adslot-banner" />
        </div>
      </div>

      <aside className="cbt-res-rail cbt-res-rail-right no-print" aria-label="Right Advertisement">
        <div className="cbt-res-rail-sticky">
          <AdSlot placement={rightPlacement} format="vertical" className="cbt-res-adslot-rail" />
        </div>
      </aside>
    </div>
  );
}
