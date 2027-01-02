import type { ToolKey } from '../_components/ToolsShell';

export interface ToolGuide {
  heading: string;
  intro: string;
  steps: string[];
  faqs: Array<{ q: string; a: string }>;
}

/**
 * Unique, concise contextual guides & FAQs for each /tools/* route.
 * Helps users quickly master each utility, improves Google SEO relevance,
 * and gives AdSense bots rich context for high-CPM display/image ads.
 * (photo-resizer, pdf-resizer, and age-calculator already include inline guides.)
 */
export const TOOL_GUIDES: Partial<Record<ToolKey, ToolGuide>> = {
  hub: {
    heading: 'Free Online Exam & Document Utility Suite',
    intro:
      'CBTRank Tools brings together 30 free, privacy-first browser utilities built for SSC, RRB Railway, IBPS, SBI, UPSC, NTA NEET/JEE, State PSC, and daily document tasks. Every photo resize, PDF compression, signature merge, and calculation runs directly inside your device browser with zero server uploads and zero watermarks.',
    steps: [
      'Use the search box or category filter tabs above to jump straight to any PDF, Photo, Signature, Print, or Calculator tool.',
      'Upload your image or PDF document (or enter values in any calculator) — files are processed instantaneously inside your browser memory.',
      'Download clean, portal-ready output files sized to exact KB, pixel, cm, mm, and DPI specifications.',
    ],
    faqs: [
      {
        q: 'Are files uploaded to CBTRank servers when I use these tools?',
        a: 'No. Every image, PDF, and signature tool operates 100% locally in your web browser using HTML5 Canvas, pdf.js, and pdf-lib. Your personal documents never leave your device.',
      },
      {
        q: 'Which tools are best for Indian government exam online forms?',
        a: 'The most popular form utilities are Photo & Signature Resizer, Merge Photo & Signature, Bulk Image Compressor (with Increase KB), PDF Resizer, Image to PDF, Passport Photo Sheet Maker, and Age Calculator with category relaxation.',
      },
      {
        q: 'Do these tools work smoothly on mobile phones?',
        a: 'Yes. All 30 tools feature responsive mobile layouts, touch-friendly drawing pads, and zero-zoom form inputs tested across Android and iOS devices.',
      },
    ],
  },
  'merge-photo-signature': {
    heading: 'How to Merge Photo and Signature Into One Image',
    intro:
      'Several state recruitment portals, university entrance forms, and admit card applications require candidates to upload their passport photograph and signature combined inside a single JPG file. This browser-based merger aligns both images cleanly in top-bottom or side-by-side layout while tuning file size and DPI metadata.',
    steps: [
      'Upload your clear passport photograph and your signature image.',
      'Choose Top & Bottom or Side-by-Side layout and adjust pixel dimensions, gap, border, and background color.',
      'Enable Clean Signature Paper to brighten mobile-clicked signatures, set your Target KB range, and download the merged JPG/PNG.',
    ],
    faqs: [
      {
        q: 'Can I set a minimum and maximum KB limit for the merged file?',
        a: 'Yes. Use the Min KB, Target KB, and Max KB fields with Auto Target KB enabled, and turn on Boost to Min KB if your file falls below the minimum portal threshold.',
      },
      {
        q: 'Does merging keep the signature crisp and legible?',
        a: 'Yes. Clean Signature Paper mode boosts grey phone shadows to pure white while darkening ink strokes for clear readability.',
      },
    ],
  },
  'image-compressor': {
    heading: 'Compress Images to Exact KB or Increase Small Image Size',
    intro:
      'Government portals, banking forms, and job boards often enforce strict image upload ranges such as 10–20 KB, 20–50 KB, or 50–100 KB. This bulk tool processes single or multiple images together and also lets you safely increase undersized JPEGs to meet minimum KB requirements without hurting clarity.',
    steps: [
      'Select a quick target size chip (5 KB to 1 MB) or enter an exact custom KB value.',
      'Optionally turn on Increase Image Size to Minimum KB if your photo is smaller than the portal limit.',
      'Upload one or multiple images, click Process, and download individual files or all results at once.',
    ],
    faqs: [
      {
        q: 'How does Increase Image Size in KB work safely?',
        a: 'For JPEG files below your minimum limit, valid JFIF comment segments are added cleanly before the image scan data, preserving 100% original pixel quality and compatibility.',
      },
      {
        q: 'Can I compress multiple photos at the same time?',
        a: 'Yes. Upload as many JPG, PNG, or WEBP photos as needed and apply the same target KB, max dimensions, and DPI setting in one batch.',
      },
    ],
  },
  'signature-generator': {
    heading: 'Create a Clean Digital Signature Online',
    intro:
      'Generate a crisp digital signature by drawing smoothly with your finger, stylus, or mouse — or by typing your name in classic cursive and formal script fonts. Export as a white-background JPG ready for exam forms or a transparent PNG for PDF documents.',
    steps: [
      'Switch between Draw Signature and Type Signature modes.',
      'Choose your ink color (Black, Blue Ballpen, or Royal Blue), pen thickness or script font style, and exact pixel dimensions.',
      'Download as a transparent PNG/WEBP or JPG optimized to your target KB range.',
    ],
    faqs: [
      {
        q: 'Can I make a transparent background signature PNG?',
        a: 'Yes. Select PNG or WEBP format and turn on Transparent background to overlay your signature cleanly on PDFs and contracts.',
      },
      {
        q: 'Is my drawn signature saved anywhere?',
        a: 'No. Drawing and rendering happen solely inside your browser canvas with zero server storage.',
      },
    ],
  },
  'photo-editor': {
    heading: 'Quick Photo Editor: Borders, Circle Crop, Watermark & Blur Censor',
    intro:
      'Perform essential photo edits without installing heavy software. Add neat white borders for passport photos, create circle-cropped profile pictures, stamp text watermarks, blur or pixelate sensitive numbers (like Aadhaar, roll numbers, or phone numbers), or join up to 6 photos into a clean collage.',
    steps: [
      'Pick an editing mode: Border & Circle, Watermark Text, Blur / Censor, or Join / Collage.',
      'Upload your image(s) and fine-tune thickness, corner radius, text opacity, blur boxes, or collage direction.',
      'Preview changes live and download the edited PNG file instantly.',
    ],
    faqs: [
      {
        q: 'How do I hide my Aadhaar number or phone number before sharing a document?',
        a: 'Open the Blur / Censor tab, upload your document image, choose Pixelate, Blur, or Blackout, and drag boxes over sensitive details before downloading.',
      },
      {
        q: 'Can I combine two screenshots or front-and-back ID photos?',
        a: 'Yes. Use the Join / Collage tab to place 2–6 images side-by-side or stacked top-to-bottom with custom spacing and background color.',
      },
    ],
  },
  'image-to-pdf': {
    heading: 'Convert JPG, PNG & WEBP Images Into a Compressed PDF',
    intro:
      'Turn scanned marksheets, certificates, ID cards, and handwritten notes into a single, properly ordered A4 or Letter PDF. Built-in target size optimization automatically adjusts resolution and compression to help fit strict 100 KB, 200 KB, 500 KB, or 1 MB upload limits.',
    steps: [
      'Upload one or more JPG, PNG, or WEBP images.',
      'Reorder pages with up/down arrows, rotate sideways scans, and pick A4, Letter, or Fit Image size.',
      'Choose a Target PDF Size Limit (50 KB to 2 MB), optionally enable Grayscale, and click Convert.',
    ],
    faqs: [
      {
        q: 'How do I keep a multi-page marksheet PDF under 200 KB?',
        a: 'Select the ≤ 200 KB preset chip and enable Grayscale mode for best readability at the smallest file size.',
      },
      {
        q: 'Can I mix portrait and landscape images in one PDF?',
        a: 'Yes. Leave Orientation on Auto so each page automatically rotates to match its image proportions.',
      },
    ],
  },
  'pdf-to-image': {
    heading: 'Convert PDF Pages to High-Resolution JPG, PNG or WEBP',
    intro:
      'Extract crisp image copies of any PDF page — ideal for uploading a single marksheet page to portals that only accept JPG/PNG, or turning notes into shareable images at 96 to 300 DPI.',
    steps: [
      'Upload your PDF document and choose JPG, PNG, or WEBP output format.',
      'Select DPI resolution (150 DPI for general use, 300 DPI for crisp printing) and an optional page range.',
      'Convert and save individual page images or click Download All.',
    ],
    faqs: [
      {
        q: 'Which format should I pick for scanned certificates?',
        a: 'Choose JPG for smaller file sizes required by online forms, or PNG for lossless crisp text and diagrams.',
      },
      {
        q: 'Can I convert just page 2 of a 10-page PDF?',
        a: 'Yes. Enter 2 (or a range like 1-3, 5) in the Pages box before converting.',
      },
    ],
  },
  'merge-pdf': {
    heading: 'Merge Multiple PDF Files Losslessly',
    intro:
      'Combine educational certificates, semester marksheets, caste/income proofs, and identity documents into one clean PDF file without degrading quality. Because pdf-lib merges at the vector level, original fonts, hyperlinks, and selectable text remain 100% intact.',
    steps: [
      'Select two or more PDF files from your phone or computer.',
      'Reorder documents with the up/down arrows and optionally specify a page range per PDF.',
      'Click Merge PDFs and download the combined document immediately.',
    ],
    faqs: [
      {
        q: 'Does merging PDFs reduce text clarity or make text unsearchable?',
        a: 'No. Merging preserves original vector streams, embedded fonts, and searchable text completely losslessly.',
      },
      {
        q: 'Can I merge password-protected PDFs?',
        a: 'Password-protected files must be unlocked before merging because browser security blocks unauthorized decryption.',
      },
    ],
  },
  'split-pdf': {
    heading: 'Split PDF, Extract Ranges, or Remove Unwanted Pages',
    intro:
      'Quickly pull out the exact pages you need from a large notification or document PDF, delete blank pages, or split a big handbook into smaller PDF files — all losslessly inside your browser.',
    steps: [
      'Upload your PDF file and pick Extract Pages, Remove Pages, or Split Every N Pages.',
      'Enter page numbers or ranges (for example, 1-3, 5) or the chunk size N.',
      'Click Split PDF and download the resulting file(s) immediately.',
    ],
    faqs: [
      {
        q: 'Is original PDF quality preserved when splitting?',
        a: 'Yes. Pages are copied directly at the PDF object level without re-rendering them into images.',
      },
    ],
  },
  'organize-pdf': {
    heading: 'Visually Organize, Reorder, Rotate & Duplicate PDF Pages',
    intro:
      'Preview thumbnails of your PDF pages side-by-side so you can rearrange out-of-order scans, rotate upside-down certificates, duplicate cover sheets, or remove unwanted pages cleanly before downloading a fresh PDF.',
    steps: [
      'Upload your PDF and wait a moment for page thumbnails to render locally.',
      'Use Move Up/Down, Rotate 90°, Duplicate, and Delete buttons on any page row.',
      'Click Save Organized PDF to download the updated lossless document.',
    ],
    faqs: [
      {
        q: 'How many pages can I organize at once?',
        a: 'Up to 60 pages are previewed smoothly on standard phones and laptops without slowing down your browser.',
      },
    ],
  },
  'rotate-pdf': {
    heading: 'Rotate PDF Pages Permanently (90°, 180°, 270°)',
    intro:
      'Fix sideways or upside-down scanned documents permanently so every viewer opens them upright. Rotate all pages, only odd/even pages, or a custom page range losslessly.',
    steps: [
      'Upload your PDF document.',
      'Choose 90° Clockwise, 180° Flip, or 90° Anti-Clockwise and select All, Odd, Even, or Custom Range.',
      'Click Rotate & Download PDF to save the corrected file.',
    ],
    faqs: [
      {
        q: 'Does rotating PDF pages affect print resolution?',
        a: 'No. Rotation updates the PDF page orientation metadata losslessly without touching images or text.',
      },
    ],
  },
  'sign-pdf': {
    heading: 'Sign PDF Online — Draw or Upload Your Signature',
    intro:
      'Fill and sign application forms, self-declarations, rent agreements, and joining letters directly in your browser. Draw a signature or upload a PNG/JPG, tap anywhere on the preview page to place it, resize cleanly, and export a lossless signed PDF.',
    steps: [
      'Upload the PDF document you need to sign (defaults to the last page).',
      'Draw your signature on the pad or upload a transparent PNG/JPG signature image.',
      'Tap directly on the page preview to position it, adjust size, optionally apply to all pages, and download.',
    ],
    faqs: [
      {
        q: 'Are signed PDFs private and secure?',
        a: 'Yes. Your contract and signature are combined locally in your browser and never transmitted to any server.',
      },
    ],
  },
  'watermark-pdf': {
    heading: 'Add Custom Text Watermarks to PDF Documents',
    intro:
      'Protect your study notes, sample documents, or self-attested ID copies by stamping crisp diagonal text like "SELF ATTESTED", "CONFIDENTIAL", or "FOR EXAM ONLY" across selected PDF pages with adjustable opacity and angle.',
    steps: [
      'Upload your PDF and choose a quick preset label or type custom watermark text.',
      'Customize font size, opacity, rotation angle, color, and optional page range.',
      'Download your watermarked lossless PDF immediately.',
    ],
    faqs: [
      {
        q: 'Can I watermark ID proofs with the purpose and date?',
        a: 'Yes. Type any custom message such as "SELF ATTESTED - SSC FORM 2027" with light opacity so details stay legible.',
      },
    ],
  },
  'add-page-numbers': {
    heading: 'Add Clean Page Numbers to Any PDF',
    intro:
      'Give assignments, project reports, portfolios, and compiled certificates professional pagination in seconds. Pick from six header/footer positions, four formats, custom starting numbers, and an optional cover-page skip.',
    steps: [
      'Upload your PDF file.',
      'Select placement (e.g., Bottom Center), numbering format (e.g., Page 1 of N), start number, and margin.',
      'Download your freshly numbered lossless PDF.',
    ],
    faqs: [
      {
        q: 'Can I skip numbering on the cover page?',
        a: 'Yes. Enable Skip first page (cover page) so numbering begins cleanly on page 2.',
      },
    ],
  },
  'pdf-n-up': {
    heading: 'Print Multiple PDF Pages Per Sheet (2-in-1, 4-in-1, 6-in-1, 9-in-1)',
    intro:
      'Save paper and ink when printing lecture slides, mock test papers, admit cards, or revision handouts by neatly placing 2, 4, 6, or 9 PDF pages onto each A4 or Letter sheet losslessly.',
    steps: [
      'Upload your PDF and select 2, 4, 6, or 9 Pages Per Sheet.',
      'Choose A4 or Letter paper, Portrait or Landscape orientation, gap, and optional borders.',
      'Click Build & Download N-Up PDF for crisp vector printing.',
    ],
    faqs: [
      {
        q: 'Does N-Up PDF preserve sharp text when printing?',
        a: 'Yes. Pages are embedded losslessly via pdf-lib embedPdf so fonts stay razor-sharp at any print size.',
      },
    ],
  },
  'pdf-to-text': {
    heading: 'Extract Selectable Text From PDF Documents',
    intro:
      'Pull editable plain text out of official notifications, syllabus PDFs, and study notes instantly. Copy directly to your clipboard or download as a lightweight .txt file.',
    steps: [
      'Upload your PDF document and optionally specify a page range.',
      'Click Extract Text to read selectable content page-by-page.',
      'Copy all text or save it as a .TXT file.',
    ],
    faqs: [
      {
        q: 'Why does a page show "No selectable text"?',
        a: 'Scanned image-only PDFs contain pictures of text rather than embedded character streams and require OCR software to read.',
      },
    ],
  },
  'increase-pdf-size': {
    heading: 'Increase PDF File Size Safely to Meet Minimum KB Limits',
    intro:
      'When an exam application or government portal rejects a tiny PDF for falling below a minimum upload size (such as 50 KB or 100 KB), this utility safely inflates the file via valid PDF metadata and rebuilds an exact cross-reference table without altering a single pixel.',
    steps: [
      'Upload your undersized PDF document.',
      'Pick a target minimum KB chip or enter a custom KB value.',
      'Download the inflated PDF ready for portal upload.',
    ],
    faqs: [
      {
        q: 'Does increasing PDF size make the document blurry?',
        a: 'No. Page content is untouched and remains 100% identical to your original file.',
      },
    ],
  },
  'pdf-metadata': {
    heading: 'Edit or Strip PDF Metadata for Privacy',
    intro:
      'Inspect hidden PDF Info fields (Title, Author, Subject, Keywords, Creator, Producer). Update titles for clean browser tabs and SEO, or wipe every field in one click before sharing sensitive documents publicly.',
    steps: [
      'Upload any PDF to inspect its embedded Info dictionary.',
      'Edit the fields you want and click Save Updated Metadata, or click Strip All Metadata.',
    ],
    faqs: [
      {
        q: 'Will stripping metadata change how the PDF looks?',
        a: 'No. Only the Info metadata fields are cleared while pages, text, and images stay unchanged.',
      },
    ],
  },
  'text-to-pdf': {
    heading: 'Convert Plain Text & Notes Into a Paginated Vector PDF',
    intro:
      'Turn typed applications, declarations, resumes, or revision notes into clean, printable A4 or Letter PDF files with automatic word wrapping, margins, title heading, and optional page numbers.',
    steps: [
      'Enter an optional document title, choose paper size, font size, and margin.',
      'Paste or write your text content and toggle page numbers as needed.',
      'Click Generate & Download PDF for an instant vector file.',
    ],
    faqs: [
      {
        q: 'Is the generated PDF searchable and crisp at any zoom?',
        a: 'Yes. It uses true Helvetica vector PDF fonts so file size stays tiny and text remains razor-sharp.',
      },
    ],
  },
  'passport-sheet': {
    heading: 'Make Printable Passport Photo Sheets (A4, 4×6, 5×7)',
    intro:
      'Save money at photo studios by arranging 6, 8, 12, or 30+ identical passport-size photographs cleanly onto a 300 DPI printable sheet with light cut lines. Export as JPG for local lab printing or PDF for home/shop printers.',
    steps: [
      'Upload your passport-size photograph.',
      'Select paper size (A4, 4×6, 5×7, Letter), single photo size (3.5×4.5 cm, 2×2 in, etc.), and number of copies or Auto Fill.',
      'Download a crisp 300 DPI JPG or print-ready PDF sheet.',
    ],
    faqs: [
      {
        q: 'How many 3.5×4.5 cm photos fit on a 4×6 inch sheet?',
        a: 'Depending on gap and margin settings, a standard 4×6 inch sheet typically fits 6 to 8 passport photos cleanly at 300 DPI.',
      },
    ],
  },
  'image-converter': {
    heading: 'Batch Convert JPG, PNG, WEBP & Multi-Size ICO Favicons',
    intro:
      'Convert images effortlessly between web and portal formats. When converting transparent PNG or WEBP files to JPG, pick a clean solid background color — or generate a genuine multi-resolution Windows .ico favicon (16×16, 32×32, 48×48).',
    steps: [
      'Choose your target format (JPG, PNG, WEBP, or ICO Favicon).',
      'Upload one or multiple source images and adjust quality or background fill.',
      'Click Convert and save individual files or download all at once.',
    ],
    faqs: [
      {
        q: 'What happens to transparency when converting PNG to JPG?',
        a: 'Because JPG does not support transparency, transparent areas are filled cleanly with your chosen background color (white by default).',
      },
    ],
  },
  'dpi-checker': {
    heading: 'Check Image DPI, Fix 200/300 DPI & Remove EXIF/GPS Metadata',
    intro:
      'Inspect true JFIF DPI density, physical print size in cm and inches, and hidden EXIF/XMP/ICC/IPTC metadata segments. Set exact 200 or 300 DPI losslessly for exam portals, or strip GPS camera location tags for privacy before sharing.',
    steps: [
      'Upload any JPG, PNG, or WEBP image to inspect pixels, DPI, and print dimensions.',
      'For JPEGs, pick a new DPI (e.g., 200 or 300) and click Set & Save without re-encoding pixels.',
      'Click Strip EXIF / GPS Metadata to download a privacy-cleaned copy.',
    ],
    faqs: [
      {
        q: 'Does changing DPI reduce image quality?',
        a: 'No. Patching the JFIF APP0 density header keeps image pixels and compression completely untouched.',
      },
    ],
  },
  'scientific-calculator': {
    heading: 'Free Online Standard & Scientific Calculator',
    intro:
      'Solve everyday arithmetic and advanced engineering, trigonometry, logarithm, factorial, and power expressions right in your browser. Built with a secure recursive-descent parser (no eval), keyboard input support, DEG/RAD toggle, and click-to-reuse history.',
    steps: [
      'Toggle between Basic and Scientific modes and choose DEG or RAD for trigonometric functions.',
      'Tap keypad buttons or type directly using your keyboard, then press Enter or =.',
      'Tap any previous result inside History Log to reuse it in your next calculation.',
    ],
    faqs: [
      {
        q: 'Can I use my laptop keyboard to calculate?',
        a: 'Yes. Numbers, operators (+, -, *, /, ^, %), parentheses, Enter, Backspace, and Escape all work directly from the keyboard.',
      },
    ],
  },
  'percentage-calculator': {
    heading: 'Percentage, Negative Marking Exam Score, CGPA & Discount Calculator',
    intro:
      'All essential student and exam math calculators in one place: compute raw scores with official SSC/RRB/IBPS/NEET negative marking schemes, check attempt accuracy, convert CGPA to percentage, and calculate shopping discounts with tax.',
    steps: [
      'Select Exam Marks, Basic Percentage, CGPA ↔ Percentage, or Discount tab.',
      'Pick a marking preset (like SSC +2/-0.5 or RRB +1/-0.33) or enter custom values.',
      'Results update instantaneously as you type.',
    ],
    faqs: [
      {
        q: 'How is negative marking score calculated?',
        a: 'Net Score = (Correct Answers × Positive Marks) − (Wrong Answers × Negative Marks). Accuracy equals (Correct ÷ Total Attempted) × 100.',
      },
    ],
  },
  'emi-calculator': {
    heading: 'Loan EMI, SIP, Lumpsum, Interest & Indian GST Calculator',
    intro:
      'Plan loans, investments, and tax invoices accurately. Compute monthly Home/Car/Personal Loan EMI with a year-by-year principal and interest schedule, project SIP/Lumpsum mutual fund returns, compare SI vs CI, and break down Indian GST into CGST & SGST.',
    steps: [
      'Switch between Loan EMI, SIP / Lumpsum, SI / CI Interest, and GST Calculator tabs.',
      'Enter amount, interest/return rate, and tenure or pick an Indian GST slab (5%, 12%, 18%, 28%).',
      'Review instant totals, breakdowns, and the yearly amortization table.',
    ],
    faqs: [
      {
        q: 'Does the GST calculator support both adding and removing GST?',
        a: 'Yes. Use Add GST (+) for tax-exclusive prices and Remove GST (−) to extract the base amount and CGST/SGST share from a GST-inclusive bill.',
      },
    ],
  },
  'bmi-calculator': {
    heading: 'BMI, Daily Calorie (BMR / TDEE) & Water Intake Calculator',
    intro:
      'Track your health metrics effortlessly in metric (kg/cm) or imperial (lb/ft/in) units. View your WHO BMI classification on a visual spectrum gauge, calculate Mifflin-St Jeor BMR and maintenance calories, and estimate ideal weight and daily hydration.',
    steps: [
      'Choose kg / cm or lb / ft units and enter your weight and height.',
      'Switch to BMR & Daily Calories to add age, gender, and activity level.',
      'Check Water & Ideal Weight for quick daily wellness benchmarks.',
    ],
    faqs: [
      {
        q: 'Which formula is used for BMR calories?',
        a: 'It uses the widely trusted Mifflin-St Jeor equation multiplied by your chosen activity factor to estimate daily TDEE maintenance calories.',
      },
    ],
  },
  'unit-converter': {
    heading: 'All-in-One Unit Converter (Length, Weight, Area, Temp, Data, Speed & Time)',
    intro:
      'Convert between metric, imperial, Indian land area units (Square Yard / Gaj, Acre, Hectare, Sq Ft), computer storage units (Bytes, KB, MB, GB, TB), temperatures, speeds, and time units with a live reference grid showing all conversions simultaneously.',
    steps: [
      'Select a measurement category chip at the top.',
      'Enter your value and choose From and To units.',
      'Scan the live table below to see every unit converted at once.',
    ],
    faqs: [
      {
        q: 'Does the Data converter use binary (1024) KB/MB/GB values?',
        a: 'Yes. Data storage uses standard binary powers of 1024 (1 MB = 1024 KB, 1 GB = 1024 MB).',
      },
    ],
  },
  'date-calculator': {
    heading: 'Date Difference, Working Days & 7th CPC Salary Estimator',
    intro:
      'Count exact total days, weeks, hours, and working days (Mon–Fri or Mon–Sat) between two dates, add or subtract days from any date, and estimate Central Government 7th CPC gross and in-hand monthly salary across Pay Levels 1–10.',
    steps: [
      'Pick Date Difference, Add / Subtract Days, or 7th CPC Salary Estimator.',
      'Adjust dates, day count, or Pay Level, DA %, HRA city class (X/Y/Z), TA, and NPS deductions.',
      'Read accurate results instantaneously.',
    ],
    faqs: [
      {
        q: 'Are the 7th CPC salary numbers exact?',
        a: 'They are close estimates based on standard Basic + DA + HRA + TA − NPS rules. Actual take-home pay varies with income tax regime, CGHS, and city allowances.',
      },
    ],
  },
};
