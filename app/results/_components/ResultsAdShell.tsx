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

        <section className="cbt-res-disclaimer-wrap" aria-label="Disclaimer">
          <div className="cbt-res-disclaimer">
            <strong>Disclaimer:</strong> CBTRank is an independent platform and is not directly connected or affiliated with any official government website or recruitment board. The results shown here are sourced strictly from the results publicly published by the respective recruitment boards, organized to make searching easier and faster for candidates. Candidates should always cross-check final details on the official recruitment board website.
          </div>
        </section>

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
