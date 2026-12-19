/**
 * Edge-compatible AI PDF Result Extractor for /admin/results.
 * Supports Google Gemini native PDF ingestion (`GEMINI_API_KEY` — recommended, extracts
 * candidate rows + exact `page_number`, `row_or_serial`, and verbatim `source_line_snippet`).
 * Never inserts fake/sample data if no AI key is configured.
 */
import { pickResultsEnv } from '../../results/_lib/db';

export interface ExtractedCandidateInput {
  roll_number: string;
  candidate_name?: string;
  dob?: string;
  category?: string;
  gender?: string;
  rank_or_merit?: string;
  marks?: string;
  status_text?: string;
  post_name?: string;
  remarks?: string;
  page_number?: number;
  row_or_serial?: string;
  source_line_snippet?: string;
  extra?: Record<string, string>;
}

export interface PdfExtractionResult {
  ok: boolean;
  provider?: string;
  records: ExtractedCandidateInput[];
  note?: string;
  error?: string;
}

export function isAiExtractorConfigured(): { configured: boolean; provider: string } {
  if (pickResultsEnv('GEMINI_API_KEY')) {
    return { configured: true, provider: 'gemini' };
  }
  return { configured: false, provider: 'none' };
}

function arrayBufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function sanitizeExtractedRow(raw: unknown): ExtractedCandidateInput | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const roll = String(obj.roll_number ?? obj.rollNumber ?? obj.roll ?? obj.reg_no ?? '').trim();
  const name = String(obj.candidate_name ?? obj.name ?? '').trim();
  if (!roll && !name) return null;
  const pageNum = parseInt(String(obj.page_number ?? obj.page ?? 0), 10);
  const extraRaw = obj.extra && typeof obj.extra === 'object' && !Array.isArray(obj.extra)
    ? (obj.extra as Record<string, unknown>)
    : {};
  const extra: Record<string, string> = {};
  for (const [k, v] of Object.entries(extraRaw)) {
    if (k && v !== undefined && v !== null && String(v).trim() !== '') {
      extra[k] = String(v).trim();
    }
  }
  return {
    roll_number: roll || 'N/A',
    candidate_name: name,
    dob: String(obj.dob ?? obj.date_of_birth ?? '').trim(),
    category: String(obj.category ?? obj.cat ?? '').trim(),
    gender: String(obj.gender ?? '').trim(),
    rank_or_merit: String(obj.rank_or_merit ?? obj.rank ?? obj.merit ?? '').trim(),
    marks: String(obj.marks ?? obj.score ?? '').trim(),
    status_text: String(obj.status_text ?? obj.status ?? '').trim(),
    post_name: String(obj.post_name ?? obj.post ?? '').trim(),
    remarks: String(obj.remarks ?? '').trim(),
    page_number: Number.isFinite(pageNum) && pageNum > 0 ? pageNum : 0,
    row_or_serial: String(obj.row_or_serial ?? obj.serial_no ?? obj.sr_no ?? '').trim(),
    source_line_snippet: String(obj.source_line_snippet ?? obj.snippet ?? '').trim().slice(0, 500),
    extra,
  };
}

export async function extractCandidatesFromPdfWithAi(params: {
  pdfBuffer: ArrayBuffer;
  examTitle: string;
  pdfLabel: string;
  pageHint?: string;
}): Promise<PdfExtractionResult> {
  const geminiKey = pickResultsEnv('GEMINI_API_KEY');
  if (!geminiKey) {
    return {
      ok: false,
      records: [],
      error:
        'GEMINI_API_KEY is not configured in Cloudflare Pages Secrets yet. Add GEMINI_API_KEY to enable AI PDF extraction, or use Bulk CSV/JSON Import below.',
    };
  }

  if (!params.pdfBuffer || params.pdfBuffer.byteLength === 0) {
    return { ok: false, records: [], error: 'PDF file is empty (0 bytes).' };
  }
  if (params.pdfBuffer.byteLength > 18 * 1024 * 1024) {
    return {
      ok: false,
      records: [],
      error: 'PDF is larger than 18 MB inline AI limit. Split it into smaller PDFs or use Bulk CSV/JSON Import.',
    };
  }

  const base64Pdf = arrayBufferToBase64(params.pdfBuffer);
  const model = pickResultsEnv('GEMINI_MODEL') || 'gemini-2.5-flash';
  const pageScope = params.pageHint?.trim()
    ? `Focus especially on pages: ${params.pageHint.trim()}.`
    : 'Extract all candidate result entries visible in the PDF.';

  const prompt = `
You are an exact government exam result PDF data extractor.
Exam: "${params.examTitle}"
PDF Document: "${params.pdfLabel}"
${pageScope}

Extract every candidate entry accurately from the PDF into a strict JSON object with this exact shape:
{
  "notes": "Brief summary (e.g. total pages inspected, columns found, or if truncated)",
  "records": [
    {
      "roll_number": "exact roll number or registration number from PDF",
      "candidate_name": "exact candidate name if present, else empty string",
      "dob": "exact date of birth if present, else empty string",
      "category": "UR/OBC/EWS/SC/ST/SEBC/PwD etc if present, else empty string",
      "gender": "Male/Female/Other if present, else empty string",
      "rank_or_merit": "rank or merit position if present, else empty string",
      "marks": "score/marks if present, else empty string",
      "status_text": "Qualified/Selected/Shortlisted/Not Qualified etc if present, else empty string",
      "post_name": "post or service name if present, else empty string",
      "remarks": "remarks if present, else empty string",
      "page_number": 1,
      "row_or_serial": "exact serial number (SL/Sr. No.) or row position on that page",
      "source_line_snippet": "exact verbatim text line from the PDF row containing this candidate",
      "extra": {}
    }
  ]
}

STRICT RULES:
1. NEVER invent, guess, or fabricate any roll number, name, or marks.
2. Preserve exact spelling, leading zeros, and exact 1-indexed PDF page_number.
3. For roll-number-only PDFs (merit lists with no names), still extract roll_number, page_number, row_or_serial, and source_line_snippet (include surrounding text or row context).
4. Return ONLY valid JSON (no markdown fences).
`.trim();

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: 'application/pdf',
                  data: base64Pdf,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      return {
        ok: false,
        provider: 'gemini',
        records: [],
        error: `Gemini API returned HTTP ${res.status}${errBody ? `: ${errBody.slice(0, 220)}` : ''}`,
      };
    }

    const json = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text || '';
    if (!rawText.trim()) {
      return { ok: false, provider: 'gemini', records: [], error: 'AI returned an empty response.' };
    }

    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    const parsed = JSON.parse(cleaned) as { notes?: string; records?: unknown[] };
    const list = Array.isArray(parsed.records) ? parsed.records : [];
    const records = list
      .map(sanitizeExtractedRow)
      .filter((r): r is ExtractedCandidateInput => r !== null);

    return {
      ok: true,
      provider: `gemini:${model}`,
      records,
      note: String(parsed.notes || `Extracted ${records.length} candidate rows via Gemini AI.`),
    };
  } catch (err) {
    return {
      ok: false,
      provider: 'gemini',
      records: [],
      error: err instanceof Error ? `AI extraction failed: ${err.message}` : 'AI extraction failed.',
    };
  }
}

/**
 * Simple CSV/JSON parser for Bulk Import (useful for huge 100+ page government merit lists).
 */
export function parseBulkCandidateText(raw: string): ExtractedCandidateInput[] {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return [];

  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed);
    const arr: unknown[] = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.records) ? parsed.records : [parsed];
    return arr.map(sanitizeExtractedRow).filter((r): r is ExtractedCandidateInput => r !== null);
  }

  const lines = trimmed.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (lines.length === 0) return [];

  const splitCsvLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const firstCols = splitCsvLine(lines[0]).map(c => c.toLowerCase().replace(/[^a-z0-9]+/g, '_'));
  const looksLikeHeader = firstCols.some(c =>
    ['roll_number', 'roll_no', 'roll', 'candidate_name', 'name', 'page_number', 'page'].includes(c)
  );

  const startIdx = looksLikeHeader ? 1 : 0;
  const rows: ExtractedCandidateInput[] = [];

  for (let i = startIdx; i < lines.length; i++) {
    const vals = splitCsvLine(lines[i]);
    if (vals.length === 0 || vals.every(v => !v)) continue;

    if (looksLikeHeader) {
      const obj: Record<string, string> = {};
      firstCols.forEach((h, idx) => {
        if (h) obj[h] = vals[idx] || '';
      });
      const sanitized = sanitizeExtractedRow({
        roll_number: obj.roll_number || obj.roll_no || obj.roll || obj.reg_no || '',
        candidate_name: obj.candidate_name || obj.name || '',
        dob: obj.dob || obj.date_of_birth || '',
        category: obj.category || obj.cat || '',
        gender: obj.gender || '',
        rank_or_merit: obj.rank_or_merit || obj.rank || obj.merit || '',
        marks: obj.marks || obj.score || '',
        status_text: obj.status_text || obj.status || '',
        post_name: obj.post_name || obj.post || '',
        remarks: obj.remarks || '',
        page_number: obj.page_number || obj.page || '0',
        row_or_serial: obj.row_or_serial || obj.serial_no || obj.sr_no || '',
        source_line_snippet: obj.source_line_snippet || obj.snippet || lines[i],
      });
      if (sanitized) rows.push(sanitized);
    } else {
      const sanitized = sanitizeExtractedRow({
        roll_number: vals[0] || '',
        candidate_name: vals[1] || '',
        dob: vals[2] || '',
        category: vals[3] || '',
        marks: vals[4] || '',
        status_text: vals[5] || '',
        page_number: vals[6] || '0',
        row_or_serial: vals[7] || '',
        source_line_snippet: lines[i],
      });
      if (sanitized) rows.push(sanitized);
    }
  }
  return rows;
}
