'use client';

import React, { useState } from 'react';
import { sanitizeBaseName } from '../_lib/image-utils';
import { downloadBlob } from '../_lib/pdf-builder';
import { loadPdfLib, uint8ToPdfBlob } from '../_lib/pdflib-client';
import { IconCheckCircle, IconDownload, IconFilePlus } from '../_components/ToolIcons';

export default function TextToPdfClient() {
  const [title, setTitle] = useState('My Notes');
  const [body, setBody] = useState('Type or paste your notes, application letter, or study text here.\n\nIt automatically wraps lines and creates clean paginated A4/Letter PDF pages directly inside your browser.');
  const [paper, setPaper] = useState<'a4' | 'letter'>('a4');
  const [fontSize, setFontSize] = useState(12);
  const [marginPt, setMarginPt] = useState(48);
  const [addPageNums, setAddPageNums] = useState(true);
  const [working, setWorking] = useState(false);
  const [notice, setNotice] = useState('');

  const handleGenerate = async () => {
    setWorking(true);
    setNotice('');
    try {
      const { PDFDocument, StandardFonts, rgb } = await loadPdfLib();
      const doc = await PDFDocument.create();
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const bold = await doc.embedFont(StandardFonts.HelveticaBold);

      const pageW = paper === 'a4' ? 595.28 : 612;
      const pageH = paper === 'a4' ? 841.89 : 792;
      const maxW = pageW - marginPt * 2;
      const lineH = fontSize * 1.48;

      let page = doc.addPage([pageW, pageH]);
      let y = pageH - marginPt;

      if (title.trim()) {
        page.drawText(title.trim(), { x: marginPt, y: y - 16, size: Math.max(16, fontSize + 6), font: bold, color: rgb(0.06, 0.09, 0.16) });
        y -= Math.max(36, fontSize + 24);
      }

      const safeText = body.replace(/\r\n/g, '\n').replace(/[^\x20-\x7E\n]/g, ' ');
      const paragraphs = safeText.split('\n');

      for (const para of paragraphs) {
        if (!para.trim()) {
          y -= lineH * 0.7;
          if (y < marginPt + 24) {
            page = doc.addPage([pageW, pageH]);
            y = pageH - marginPt;
          }
          continue;
        }
        const words = para.split(/\s+/);
        let line = '';
        for (const word of words) {
          const candidate = line ? `${line} ${word}` : word;
          if (font.widthOfTextAtSize(candidate, fontSize) <= maxW) {
            line = candidate;
          } else {
            if (y < marginPt + 24) {
              page = doc.addPage([pageW, pageH]);
              y = pageH - marginPt;
            }
            page.drawText(line, { x: marginPt, y, size: fontSize, font, color: rgb(0.12, 0.16, 0.23) });
            y -= lineH;
            line = word;
          }
        }
        if (line) {
          if (y < marginPt + 24) {
            page = doc.addPage([pageW, pageH]);
            y = pageH - marginPt;
          }
          page.drawText(line, { x: marginPt, y, size: fontSize, font, color: rgb(0.12, 0.16, 0.23) });
          y -= lineH;
        }
      }

      if (addPageNums) {
        const count = doc.getPageCount();
        for (let i = 0; i < count; i++) {
          const p = doc.getPage(i);
          const lbl = `Page ${i + 1} of ${count}`;
          const tw = font.widthOfTextAtSize(lbl, 9);
          p.drawText(lbl, { x: (pageW - tw) / 2, y: 20, size: 9, font, color: rgb(0.45, 0.5, 0.58) });
        }
      }

      const out = await doc.save();
      downloadBlob(uint8ToPdfBlob(out), `cbtrank-${sanitizeBaseName(title, 'notes')}.pdf`);
      setNotice(`Generated ${doc.getPageCount()}-page PDF and downloaded!`);
    } finally {
      setWorking(false);
    }
  };

  return (
    <section className="cbt-tool-card">
      <div className="cbt-tool-card-header">
        <h2 className="cbt-tool-card-title"><IconFilePlus size={18} /><span>Text / Notes to PDF</span></h2>
      </div>
      <div className="cbt-tool-stack" style={{ gap: 14 }}>
        <div className="cbt-tool-row-3">
          <div className="cbt-tool-field"><label className="cbt-tool-label">Document Title</label><input className="cbt-tool-input" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div className="cbt-tool-field"><label className="cbt-tool-label">Paper Size</label><select className="cbt-tool-select" value={paper} onChange={(e) => setPaper(e.target.value as 'a4' | 'letter')}><option value="a4">A4</option><option value="letter">Letter</option></select></div>
          <div className="cbt-tool-field"><label className="cbt-tool-label">Font Size (pt)</label><input type="number" className="cbt-tool-input" min={8} max={24} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value) || 12)} /></div>
        </div>
        <div className="cbt-tool-field">
          <label className="cbt-tool-label" htmlFor="t2p-body">Text Content</label>
          <textarea
            id="t2p-body"
            className="cbt-tool-input"
            style={{ minHeight: 280, lineHeight: 1.6 }}
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
        </div>
        <div className="cbt-tool-row-2">
          <div className="cbt-tool-field"><label className="cbt-tool-label">Margin (pt)</label><input type="number" className="cbt-tool-input" min={20} max={96} value={marginPt} onChange={(e) => setMarginPt(Number(e.target.value) || 48)} /></div>
          <div className="cbt-tool-field" style={{ justifyContent: 'center' }}><label className="cbt-tool-check"><input type="checkbox" checked={addPageNums} onChange={(e) => setAddPageNums(e.target.checked)} /> Add page numbers</label></div>
        </div>
        <button type="button" className="cbt-tool-btn cbt-tool-btn--success cbt-tool-btn--lg" disabled={working || !body.trim()} onClick={() => void handleGenerate()}>
          <IconDownload size={18} /><span>{working ? 'Creating PDF...' : 'Generate & Download PDF'}</span>
        </button>
        {notice && <div className="cbt-tool-alert cbt-tool-alert--ok"><IconCheckCircle size={18} className="cbt-tool-alert-icon" /><span>{notice}</span></div>}
      </div>
    </section>
  );
}
