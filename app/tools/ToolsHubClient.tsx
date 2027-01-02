'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  IconArrowRight,
  IconCalculator,
  IconCalendar,
  IconCheck,
  IconCrop,
  IconDollar,
  IconFilePlus,
  IconFileText,
  IconHash,
  IconHeart,
  IconImage,
  IconLayers,
  IconMaximize,
  IconMerge,
  IconMinimize,
  IconPen,
  IconPercent,
  IconPrinter,
  IconRefresh,
  IconRotateCw,
  IconScissors,
  IconSearch,
  IconShield,
  IconType,
  IconX,
} from './_components/ToolIcons';

type Category = 'all' | 'photo' | 'pdf' | 'calc' | 'convert';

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
  // PHOTO & SIGN (5)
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
    desc: 'Combine photo and signature side-by-side or top-bottom into a single exam-ready JPG.',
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

  // PDF TOOLS (15)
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
    href: '/tools/organize-pdf',
    title: 'Organize PDF Pages',
    tag: 'Visual',
    category: 'pdf',
    accent: 'emerald',
    desc: 'See page thumbnails and reorder, rotate 90°, duplicate, or delete PDF pages losslessly.',
    features: ['Visual page thumbnails', 'Reorder, rotate & duplicate', 'Delete unwanted pages'],
    pills: ['Reorder', 'Duplicate', 'Rotate'],
    keywords: 'organize rearrange reorder delete duplicate rotate pdf pages thumbnail',
    Icon: IconLayers,
  },
  {
    href: '/tools/rotate-pdf',
    title: 'Rotate PDF',
    tag: 'Lossless',
    category: 'pdf',
    accent: 'emerald',
    desc: 'Rotate all, odd, even, or custom range PDF pages by 90°, 180°, or 270° with zero quality loss.',
    features: ['90° / 180° / 270° angles', 'All / Odd / Even / Custom', 'Instant download'],
    pills: ['90°', '180°', 'Lossless'],
    keywords: 'rotate turn flip pdf pages 90 180 270',
    Icon: IconRotateCw,
  },
  {
    href: '/tools/sign-pdf',
    title: 'Sign PDF (Fill & Sign)',
    tag: 'Popular',
    category: 'pdf',
    accent: 'emerald',
    desc: 'Draw or upload your signature and tap/place it anywhere on any PDF page losslessly.',
    features: ['Draw pad or upload PNG/JPG', 'Tap to place & resize', 'Single or all pages'],
    pills: ['E-Sign', 'Lossless'],
    keywords: 'sign pdf esign fill signature stamp document',
    Icon: IconPen,
  },
  {
    href: '/tools/watermark-pdf',
    title: 'Watermark PDF',
    tag: 'Lossless',
    category: 'pdf',
    accent: 'emerald',
    desc: 'Stamp diagonal text like SELF ATTESTED, CONFIDENTIAL, or custom labels across PDF pages.',
    features: ['Quick exam stamp presets', 'Opacity, angle, size & color', 'Page range support'],
    pills: ['Self Attested', 'Custom'],
    keywords: 'watermark stamp text pdf self attested confidential draft',
    Icon: IconType,
  },
  {
    href: '/tools/add-page-numbers',
    title: 'Add Page Numbers',
    tag: 'Lossless',
    category: 'pdf',
    accent: 'emerald',
    desc: 'Insert clean page numbers (Page 1 of N, 1 / N, Page 1, or 1) at top or bottom of any PDF.',
    features: ['6 positions (top/bottom)', '4 numbering formats', 'Skip cover page option'],
    pills: ['1 / N', 'Cover Skip'],
    keywords: 'page numbers numbering pdf footer header',
    Icon: IconHash,
  },
  {
    href: '/tools/pdf-n-up',
    title: 'Multiple Pages Per Sheet',
    tag: 'Print',
    category: 'pdf',
    accent: 'emerald',
    desc: 'Combine 2, 4, 6, or 9 PDF pages on each A4/Letter sheet losslessly for notes & handouts.',
    features: ['2, 4, 6 & 9-in-1 grids', 'Portrait or Landscape', 'Optional slot borders'],
    pills: ['2-in-1', '4-in-1', 'A4'],
    keywords: 'multiple pages per sheet n-up 2 in 1 4 in 1 print pdf handouts',
    Icon: IconPrinter,
  },
  {
    href: '/tools/pdf-to-text',
    title: 'PDF to Text',
    tag: 'Extract',
    category: 'pdf',
    accent: 'emerald',
    desc: 'Extract selectable text from any PDF document, copy to clipboard, or download as a .txt file.',
    features: ['Page range support', 'Word & char count', 'Copy or .txt download'],
    pills: ['.TXT', 'Copy'],
    keywords: 'pdf to text extract txt copy read content',
    Icon: IconFileText,
  },
  {
    href: '/tools/increase-pdf-size',
    title: 'Increase PDF Size in KB',
    tag: 'Utility',
    category: 'pdf',
    accent: 'emerald',
    desc: 'Safely increase a small PDF up to your portal minimum KB limit without losing quality.',
    features: ['Valid xref rebuild', '50KB–1MB quick chips', 'Zero visual change'],
    pills: ['Boost KB', 'Lossless'],
    keywords: 'increase boost pad pdf size kb minimum limit',
    Icon: IconMaximize,
  },
  {
    href: '/tools/pdf-metadata',
    title: 'PDF Metadata Editor',
    tag: 'Privacy',
    category: 'pdf',
    accent: 'emerald',
    desc: 'View, edit, or strip PDF Title, Author, Subject, Keywords, Creator & Producer metadata.',
    features: ['Inspect all Info fields', 'Edit & save cleanly', '1-click strip all'],
    pills: ['Edit', 'Clean'],
    keywords: 'pdf metadata editor remove strip title author keywords privacy',
    Icon: IconShield,
  },
  {
    href: '/tools/text-to-pdf',
    title: 'Text / Notes to PDF',
    tag: 'Create',
    category: 'pdf',
    accent: 'emerald',
    desc: 'Convert plain text, letters, and notes into paginated vector A4 or Letter PDF documents.',
    features: ['Auto word-wrap & pages', 'Optional title & page #', 'Crisp vector text'],
    pills: ['Notes', 'Vector PDF'],
    keywords: 'text notes letter to pdf create generate',
    Icon: IconFilePlus,
  },

  // CALCULATORS (7)
  {
    href: '/tools/age-calculator',
    title: 'Age Calculator',
    tag: 'Exam Tool',
    category: 'calc',
    accent: 'amber',
    desc: 'Exact age in years, months, days, weeks & seconds with SSC, RRB, UPSC & IBPS eligibility check.',
    features: ['Exact leap-year math', 'Category relaxation rules', 'Allowed DOB range gauge'],
    pills: ['Y / M / D', 'OBC / SC-ST'],
    keywords: 'age calculator dob cutoff ssc rrb upsc ibps eligibility relaxation',
    Icon: IconCalendar,
  },
  {
    href: '/tools/scientific-calculator',
    title: 'Scientific Calculator',
    tag: 'Math',
    category: 'calc',
    accent: 'amber',
    desc: 'Standard & scientific calculator with sin, cos, tan, log, ln, sqrt, powers, factorial & history.',
    features: ['DEG / RAD toggle', 'Safe parser + keyboard', 'Click-to-reuse history'],
    pills: ['Trig', 'Log', 'History'],
    keywords: 'scientific basic standard math calculator sin cos tan log sqrt factorial',
    Icon: IconCalculator,
  },
  {
    href: '/tools/percentage-calculator',
    title: 'Percentage & Marks Calculator',
    tag: 'Exam Tool',
    category: 'calc',
    accent: 'amber',
    desc: 'Basic %, SSC/RRB/IBPS/NEET negative marking score & accuracy, CGPA ↔ %, and discount calculator.',
    features: ['Exam negative marking presets', 'CGPA to % & % to CGPA', 'Discount & tax breakdown'],
    pills: ['Marks', 'CGPA ↔ %', 'Discount'],
    keywords: 'percentage marks negative marking ssc rrb ibps neet cgpa sgpa discount calculator',
    Icon: IconPercent,
  },
  {
    href: '/tools/emi-calculator',
    title: 'EMI, SIP, Interest & GST',
    tag: 'Finance',
    category: 'calc',
    accent: 'amber',
    desc: 'Loan EMI with amortization table, SIP & Lumpsum returns, SI/CI interest, and Indian GST calculator.',
    features: ['Yearly EMI schedule', 'SIP & Lumpsum growth', 'CGST/SGST (5/12/18/28%)'],
    pills: ['EMI', 'SIP', 'GST'],
    keywords: 'emi loan home car sip lumpsum simple compound interest gst cgst sgst calculator',
    Icon: IconDollar,
  },
  {
    href: '/tools/bmi-calculator',
    title: 'BMI & Calorie Calculator',
    tag: 'Health',
    category: 'calc',
    accent: 'amber',
    desc: 'Check BMI with WHO spectrum gauge, healthy weight range, BMR, daily calories (TDEE) & water intake.',
    features: ['kg/cm & lb/ft support', 'Visual BMI spectrum gauge', 'BMR, TDEE & water goal'],
    pills: ['BMI', 'Calories', 'Water'],
    keywords: 'bmi bmr tdee calorie ideal weight water health fitness calculator',
    Icon: IconHeart,
  },
  {
    href: '/tools/date-calculator',
    title: 'Date & 7th CPC Salary',
    tag: 'Exam Tool',
    category: 'calc',
    accent: 'amber',
    desc: 'Days & working days between dates, add/subtract days, and Central Govt 7th CPC in-hand salary estimator.',
    features: ['Mon–Fri & Mon–Sat days', 'Add/subtract days', 'Pay Level 1–10 salary'],
    pills: ['Days Diff', '7th CPC'],
    keywords: 'date difference working days add subtract 7th cpc salary basic da hra nps calculator',
    Icon: IconCalendar,
  },

  // CONVERT & PRINT (3)
  {
    href: '/tools/passport-sheet',
    title: 'Passport Photo Sheet Maker',
    tag: 'Print Tool',
    category: 'convert',
    accent: 'amber',
    desc: 'Arrange 6–30+ passport photos on A4, 4×6, or 5×7 printable sheets with cut lines at 300 DPI.',
    features: ['A4, 4×6, 5×7 & Letter paper', 'Auto-fill grid + cut lines', 'Download JPG or PDF'],
    pills: ['A4 / 4×6', '300 DPI', 'PDF'],
    keywords: 'passport photo sheet print a4 4x6 grid studio copies',
    Icon: IconPrinter,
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
    href: '/tools/unit-converter',
    title: 'All-in-One Unit Converter',
    tag: 'Convert',
    category: 'calc',
    accent: 'amber',
    desc: 'Convert Length, Weight, Area (sq ft/acre/gaj), Temperature, Data (KB/MB/GB/TB), Speed & Time.',
    features: ['7 unit categories', 'Live all-units table', 'India-friendly sq yd/acre'],
    pills: ['Length', 'Data', 'Area'],
    keywords: 'unit converter length weight area sqft acre hectare temperature data kb mb gb speed time',
    Icon: IconRefresh,
  },
];

const CATEGORIES: Array<{ id: Category; label: string }> = [
  { id: 'all', label: `All (${HUB_TOOLS.length})` },
  { id: 'pdf', label: `PDF Tools (${HUB_TOOLS.filter((t) => t.category === 'pdf').length})` },
  { id: 'photo', label: `Photo & Sign (${HUB_TOOLS.filter((t) => t.category === 'photo').length})` },
  { id: 'calc', label: `Calculators (${HUB_TOOLS.filter((t) => t.category === 'calc').length})` },
  { id: 'convert', label: `Convert & Print (${HUB_TOOLS.filter((t) => t.category === 'convert').length})` },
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
            placeholder="Search 30 tools (photo, PDF merge, sign PDF, watermark, EMI, CGPA, BMI, unit, age)..."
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
