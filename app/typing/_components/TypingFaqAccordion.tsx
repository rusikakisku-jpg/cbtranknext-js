'use client';

import { useState } from 'react';

export interface FaqEntry {
  q: string;
  a: string;
}

export default function TypingFaqAccordion({ items }: { items: FaqEntry[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div className="tp-faq-accordion">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={idx} className={`tp-faq-acc-item${isOpen ? ' open' : ''}`}>
            <button
              type="button"
              className="tp-faq-acc-btn"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(prev => (prev === idx ? null : idx))}
            >
              <span>{item.q}</span>
              <span className="tp-faq-acc-icon" aria-hidden="true">
                {isOpen ? '−' : '+'}
              </span>
            </button>
            {isOpen && (
              <div className="tp-faq-acc-body">
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
