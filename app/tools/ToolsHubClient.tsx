'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  IconArrowRight,
  IconCalendar,
  IconCheck,
  IconCrop,
  IconFilePlus,
  IconFileText,
  IconImage,
  IconMerge,
  IconMinimize,
  IconPen,
  IconPrinter,
  IconRefresh,
  IconScissors,
  IconSearch,
  IconShield,
  IconX,
} from './_components/ToolIcons';

type Category = 'all' | 'photo' | 'pdf' | 'convert' | 'exam';

interface HubTool {
  href: string;
  title: string;
  tag: string;
  category: Exclude<Category, 'all'>;
  accent: 'blue' | 'emerald' | 'amber';
  desc: string;
  features: string[];
  pills: string[];
  keywords: string;
  Icon: React.ComponentType<{ size?: number; className?: string }>;
}

const HUB_TOOLS: HubTool[] = [
  {
    href: '/tools/photo-resizer',
    title: 'Photo & Signature Resizer',
    tag: 'Popular',
    category: 'photo',
    accent: 'blue',
    desc: 'Resize, crop, enhance, and compress photos and signatures to exact SSC, RRB, IBPS, UPSC & PAN limits.',
    features: ['Searchable exam presets', 'Exact KB + 200/300 DPI', 'Name & DOP strip'],
    pills: ['20–50 KB', '10–20 KB', '200 DPI'],
    keywords: 'photo signature resizer ssc rrb ibps upsc neet jee pan dop crop kb',
    Icon: IconImage,
  },
  {
    href: '/tools/merge-photo-signature',
    title: 'Merge Photo & Signature',
    tag: 'Form Tool',
    category: 'photo',
    accent: 'blue',
    desc: 'Combine passport photo and signature side-by-side or top-bottom into a single exam-ready JPG.',
    features: ['Vertical or horizontal layout', 'Gap, border & clean sign paper', 'Auto target KB & Min KB boost'],
    pills: ['Side-by-Side', 'Top-Bottom', 'DPI'],
    keywords: 'merge join combine photo signature single image form',
    Icon: IconMerge,
  },
  {
    href: '/tools/image-compressor',
    title: 'Image Compressor & Increase KB',
    tag: 'Bulk Tool',
    category: 'photo',
    accent: 'blue',
    desc: 'Compress multiple images to 5KB–1MB or safely increase small JPEG size to meet minimum KB limits.',
    features: ['Batch process multiple files', 'Exact 5KB–1MB targets', 'Increase Image Size in KB'],
    pills: ['5–100 KB', 'Boost KB', 'Bulk'],
    keywords: 'compress reduce increase boost image size kb mb bulk batch jpeg',
    Icon: IconMinimize,
  },
  {
    href: '/tools/pdf-resizer',
    title: 'PDF Resizer & Compressor',
    tag: 'Popular',
    category: 'pdf',
    accent: 'emerald',
    desc: 'Shrink scanned marksheets, certificates, and application PDFs under 100KB, 200KB, 500KB, or 1MB.',
    features: ['Auto Target KB optimizer', 'Grayscale & A4 fit', 'Page range selector'],
    pills: ['≤ 100 KB', '≤ 200 KB', 'A4 Fit'],
    keywords: 'pdf resize compress reduce size kb mb certificate marksheet',
    Icon: IconFileText,
  },
  {
    href: '/tools/image-to-pdf',
    title: 'Image to PDF',
    tag: 'PDF Tool',
    category: 'pdf',
    accent: 'emerald',
    desc: 'Convert multiple JPG, PNG & WEBP images into a single A4/Letter PDF under any target KB limit.',
    features: ['Reorder & rotate pages', 'A4, Letter & Fit modes', 'Target ≤ 50KB–2MB'],
    pills: ['JPG to PDF', '≤ 200 KB', 'A4'],
    keywords: 'image jpg png to pdf convert under kb mb combine',
    Icon: IconFilePlus,
  },
  {
    href: '/tools/pdf-to-image',
    title: 'PDF to JPG / PNG',
    tag: 'PDF Tool',
    category: 'pdf',
    accent: 'emerald',
    desc: 'Export PDF pages as sharp JPG, PNG, or WEBP images up to 300 DPI with page range control.',
    features: ['96–300 DPI resolution', 'JPG, PNG & WEBP output', 'Save single or all pages'],
    pills: ['300 DPI', 'JPG / PNG', 'Batch'],
    keywords: 'pdf to jpg png image webp convert extract pages',
    Icon: IconImage,
  },
  {
    href: '/tools/merge-pdf',
    title: 'Merge PDF',
    tag: 'Lossless',
    category: 'pdf',
    accent: 'emerald',
    desc: 'Combine multiple PDF documents into one file losslessly while keeping text crisp and selectable.',
    features: ['No quality loss', 'Reorder & pick page ranges', '100% browser private'],
    pills: ['Lossless', 'Selectable Text'],
    keywords: 'merge combine join pdf documents lossless',
    Icon: IconFilePlus,
  },
  {
    href: '/tools/split-pdf',
    title: 'Split / Extract PDF',
    tag: 'Lossless',
    category: 'pdf',
    accent: 'emerald',
    desc: 'Extract page ranges, remove unwanted pages, or split a PDF every N pages with zero quality loss.',
    features: ['Extract custom ranges', 'Remove selected pages', 'Split every N pages'],
    pills: ['Extract', 'Remove', 'Split'],
    keywords: 'split extract remove delete pages pdf',
    Icon: IconScissors,
  },
  {
    href: '/tools/passport-sheet',
    title: 'Passport Photo Sheet Maker',
    tag: 'Print Tool',
    category: 'exam',
    accent: 'amber',
    desc: 'Arrange 6–30+ passport photos on A4, 4×6, or 5×7 printable sheets with cut lines at 300 DPI.',
    features: ['A4, 4×6, 5×7 & Letter paper', 'Auto-fill grid + cut lines', 'Download JPG or PDF'],
    pills: ['A4 / 4×6', '300 DPI', 'PDF'],
    keywords: 'passport photo sheet print a4 4x6 grid studio copies',
    Icon: IconPrinter,
  },
  {
    href: '/tools/signature-generator',
    title: 'Signature Generator',
    tag: 'Sign Tool',
    category: 'photo',
    accent: 'blue',
    desc: 'Draw your signature by touch/mouse or type your name in stylish script fonts and download JPG/PNG.',
    features: ['Smooth draw pad + Undo', '6 script font styles', 'Transparent PNG & target KB'],
    pills: ['Draw', 'Type', 'PNG/JPG'],
    keywords: 'signature generator draw type online create digital sign',
    Icon: IconPen,
  },
  {
    href: '/tools/image-converter',
    title: 'Image Format Converter',
    tag: 'Convert',
    category: 'convert',
    accent: 'blue',
    desc: 'Batch convert JPG, PNG, WEBP, GIF, BMP into JPG, PNG, WEBP, or multi-size Windows ICO favicons.',
    features: ['Batch conversion', 'PNG/WEBP → JPG BG fill', '16/32/48 multi-size ICO'],
    pills: ['JPG/PNG', 'WEBP', 'ICO'],
    keywords: 'convert format jpg png webp ico favicon jfif bmp',
    Icon: IconRefresh,
  },
  {
    href: '/tools/dpi-checker',
    title: 'DPI Checker & EXIF Cleaner',
    tag: 'Utility',
    category: 'convert',
    accent: 'amber',
    desc: 'Check true image DPI, print size (cm/in), EXIF/GPS tags, fix DPI to 200/300, or strip metadata losslessly.',
    features: ['Real JFIF DPI inspection', 'Change DPI without re-encode', 'Strip GPS/EXIF for privacy'],
    pills: ['DPI Fix', 'EXIF', 'cm / in'],
    keywords: 'dpi checker change converter exif metadata gps strip clean remove',
    Icon: IconShield,
  },
  {
    href: '/tools/photo-editor',
    title: 'Photo Editor & Censor',
    tag: 'Editor',
    category: 'photo',
    accent: 'blue',
    desc: 'Add borders, rounded corners, circle crop, text watermark, blur/pixelate sensitive info, or join collages.',
    features: ['Border, radius & circle crop', 'Drag to blur/pixelate Aadhaar', 'Join 2–6 images collage'],
    pills: ['Watermark', 'Blur', 'Collage'],
    keywords: 'editor border circle crop round corners watermark text blur pixelate censor aadhaar collage join',
    Icon: IconCrop,
  },
  {
    href: '/tools/age-calculator',
    title: 'Age Calculator',
    tag: 'Exam Tool',
    category: 'exam',
    accent: 'amber',
    desc: 'Calculate exact age in years, months, days, weeks & seconds with SSC, RRB, UPSC & IBPS eligibility check.',
    features: ['Exact leap-year math', 'Category relaxation rules', 'Allowed DOB range gauge'],
    pills: ['Y / M / D', 'OBC / SC-ST'],
    keywords: 'age calculator dob cutoff ssc rrb upsc ibps eligibility relaxation',
    Icon: IconCalendar,
  },
];

const CATEGORIES: Array<{ id: Category; label: string }> = [
  { id: 'all', label: `All Tools (${HUB_TOOLS.length})` },
  { id: 'photo', label: 'Photo & Sign' },
  { id: 'pdf', label: 'PDF Tools' },
  { id: 'convert', label: 'Convert & Info' },
  { id: 'exam', label: 'Exam & Print' },
];

export default function ToolsHubClient() {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<Category>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return HUB_TOOLS.filter((tool) => {
      if (cat !== 'all' && tool.category !== cat) return false;
      if (!q) return true;
      return (
        tool.title.toLowerCase().includes(q) ||
        tool.desc.toLowerCase().includes(q) ||
        tool.keywords.toLowerCase().includes(q) ||
        tool.pills.some((p) => p.toLowerCase().includes(q))
      );
    });
  }, [query, cat]);

  return (
    <>
      <div className="cbt-tool-hub-toolbar">
        <div className="cbt-tool-search-wrap">
          <IconSearch size={18} className="cbt-tool-search-icon" />
          <input
            type="search"
            className="cbt-tool-search-input"
            placeholder="Search tools (e.g. photo, merge, PDF under 200KB, DPI, signature, age)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search exam utility tools"
          />
          {query && (
            <button
              type="button"
              className="cbt-tool-search-clear"
              aria-label="Clear search"
              onClick={() => setQuery('')}
            >
              <IconX size={14} />
            </button>
          )}
        </div>

        <div className="cbt-tool-cat-bar" role="tablist" aria-label="Tool categories">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={cat === c.id}
              className={`cbt-tool-chip${cat === c.id ? ' is-active' : ''}`}
              onClick={() => setCat(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="cbt-tool-card" style={{ textAlign: 'center', padding: 36 }}>
          <p style={{ fontSize: '0.94rem', color: '#475569', marginBottom: 12 }}>
            No tool found for &ldquo;{query}&rdquo;.
          </p>
          <button
            type="button"
            className="cbt-tool-btn cbt-tool-btn--primary cbt-tool-btn--sm"
            onClick={() => {
              setQuery('');
              setCat('all');
            }}
          >
            Show All {HUB_TOOLS.length} Tools
          </button>
        </div>
      ) : (
        <section className="cbt-tool-hub-grid" aria-label="Available Exam Tools">
          {filtered.map((tool) => {
            const Icon = tool.Icon;
            const accentClass =
              tool.accent === 'emerald'
                ? ' cbt-tool-hub-card--emerald'
                : tool.accent === 'amber'
                  ? ' cbt-tool-hub-card--amber'
                  : '';
            return (
              <article key={tool.href} className={`cbt-tool-hub-card${accentClass}`}>
                <div className="cbt-tool-hub-top">
                  <div className={`cbt-tool-hub-icon cbt-tool-hub-icon--${tool.accent}`}>
                    <Icon size={24} />
                  </div>
                  <span className="cbt-tool-hub-tag">{tool.tag}</span>
                </div>
                <div className="cbt-tool-hub-body">
                  <h2>{tool.title}</h2>
                  <p>{tool.desc}</p>
                  <ul className="cbt-tool-hub-features">
                    {tool.features.map((feat) => (
                      <li key={feat}>
                        <span className="cbt-tool-hub-check"><IconCheck size={11} /></span>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="cbt-tool-hub-pills">
                    {tool.pills.map((pill) => (
                      <span key={pill} className="cbt-tool-micro-pill">{pill}</span>
                    ))}
                  </div>
                </div>
                <Link href={tool.href} className="cbt-tool-hub-cta" aria-label={`Open ${tool.title}`}>
                  <span>Open Tool</span>
                  <IconArrowRight size={16} />
                </Link>
              </article>
            );
          })}
        </section>
      )}
    </>
  );
}
