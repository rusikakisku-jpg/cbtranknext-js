'use client';

import Link from 'next/link';
import { useState } from 'react';
import ResultsAdShell from '../../_components/ResultsAdShell';
import ResultPdfHighlight from './ResultPdfHighlight';
import './result-responsive.css';

interface PublicPdfSummary {
  id: number;
  label: string;
  officialPdfUrl: string;
  storedPdfUrl: string;
}

interface SearchMatch {
  id: number;
  rollNumber: string;
  candidateName: string;
  dob: string;
  category: string;
  gender: string;
  rankOrMerit: string;
  marks: string;
  statusText: string;
  postName: string;
  remarks: string;
  pageNumber: number;
  rowOrSerial: string;
  sourceLineSnippet: string;
  extra: Record<string, string>;
  pdfLabel?: string;
  officialPdfUrl?: string;
  storedPdfUrl?: string;
  pdfViewerUrl?: string;
  backupViewerUrl?: string;
  highlightPdfUrl?: string;
  rowBox?: { x: number; y: number; w: number; h: number } | null;
}

export default function ResultCredentialClient({
  examTitle,
  examSlug,
  locationLabel,
  stateSlug,
  pdfs = [],
  hasStoredRecords = false,
  isAnswerkeyExam = true,
}: {
  examTitle: string;
  examSlug: string;
  locationLabel: string;
  stateSlug: string;
  pdfs?: PublicPdfSummary[];
  hasStoredRecords?: boolean;
  isAnswerkeyExam?: boolean;
}) {
  const [rollNumber, setRollNumber] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [searched, setSearched] = useState(false);
  const [matches, setMatches] = useState<SearchMatch[]>([]);
  const [livePdfs, setLivePdfs] = useState<PublicPdfSummary[]>(pdfs);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    setInfoMsg('');
    setMatches([]);
    setSearched(false);

    if (!rollNumber.trim()) {
      setError('Please enter your Roll Number / Registration ID.');
      return;
    }

    setBusy(true);
    try {
      const res = await fetch('/api/results/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examSlug,
          rollNumber: rollNumber.trim(),
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        connected?: boolean;
        hasRecords?: boolean;
        matches?: SearchMatch[];
        pdfs?: PublicPdfSummary[];
        message?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not search result records right now.');
        return;
      }
      if (Array.isArray(json.pdfs) && json.pdfs.length > 0) {
        setLivePdfs(json.pdfs);
      }
      setSearched(true);
      setMatches(Array.isArray(json.matches) ? json.matches : []);
      if (json.message) {
        setInfoMsg(json.message);
      }
    } catch {
      setError('Network error while searching results. Please retry.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ResultsAdShell
      topPlacement="results_detail_top"
      bottomPlacement="results_detail_bottom"
      leftPlacement="results_detail_left_rail"
      rightPlacement="results_detail_right_rail"
    >
      <main className="cbt-cred-wrap">
        <nav className="cbt-cred-breadcrumb" aria-label="Breadcrumb">
          <Link href="/results">Results</Link>
          <span aria-hidden="true">/</span>
          {stateSlug !== 'all-india' && (
            <>
              <Link href={`/results/${stateSlug}`}>{locationLabel}</Link>
              <span aria-hidden="true">/</span>
            </>
          )}
          <span style={{ color: '#0f172a' }}>{examTitle}</span>
        </nav>

        <section className="cbt-cred-header">
          <h1 style={{ margin: 0 }}>{examTitle}</h1>
        </section>

        <section className="cbt-cred-body">
          <h2 className="cbt-cred-card-title">Check Your Exam Result</h2>
          <p className="cbt-cred-card-sub">
            Enter your Roll Number / Registration ID below to search your result.
          </p>

          <form className="cbt-cred-form" onSubmit={handleSubmit}>
            <div className="cbt-cred-field">
              <label htmlFor="cbt-res-roll">Roll Number / Registration ID</label>
              <input
                id="cbt-res-roll"
                type="text"
                className="cbt-cred-input"
                placeholder="Enter your roll number or registration ID"
                value={rollNumber}
                onChange={e => setRollNumber(e.target.value)}
                autoComplete="off"
                required
              />
            </div>

            <button type="submit" className="cbt-cred-submit" disabled={busy}>
              {busy ? 'Searching Result...' : 'Check Result →'}
            </button>
          </form>

          {error && <div className="cbt-cred-error" role="alert">{error}</div>}
          {infoMsg && <div className="cbt-cred-notice" role="status">{infoMsg}</div>}

          {/* Verified Match Results with Exact PDF Page & Line Proof */}
          {searched && matches.length > 0 && (
            <div className="cbt-match-list" aria-label="Matched Result Records">
              <div className="cbt-match-heading">
                Found {matches.length} Matching {matches.length === 1 ? 'Record' : 'Records'}
              </div>

              {matches.map(m => (
                <article key={m.id} className="cbt-match-card">
                  <div className="cbt-match-top">
                    <div>
                      <div className="cbt-match-roll">Roll No: {m.rollNumber}</div>
                      {m.candidateName && <h3 className="cbt-match-name">{m.candidateName}</h3>}
                    </div>
                    {m.statusText && (
                      <span className="cbt-ebadge cbt-ebadge-live">{m.statusText}</span>
                    )}
                  </div>

                  <div className="cbt-match-grid">
                    {m.category && <div><span>Category</span><strong>{m.category}</strong></div>}
                    {m.gender && <div><span>Gender</span><strong>{m.gender}</strong></div>}
                    {m.rankOrMerit && <div><span>Rank / Merit</span><strong>{m.rankOrMerit}</strong></div>}
                    {m.marks && <div><span>Marks / Score</span><strong>{m.marks}</strong></div>}
                    {m.postName && <div><span>Post</span><strong>{m.postName}</strong></div>}
                    {m.remarks && <div><span>Remarks</span><strong>{m.remarks}</strong></div>}
                    {Object.entries(m.extra || {}).map(([k, v]) => (
                      <div key={k}><span>{k}</span><strong>{v}</strong></div>
                    ))}
                  </div>

                  {/* PDF Location Proof Box */}
                  <div className="cbt-proof-box">
                    <div className="cbt-proof-head">
                      <strong>Source PDF Verification</strong>
                      <span className="cbt-proof-loc">
                        {m.pageNumber > 0 ? `Page ${m.pageNumber}` : 'PDF Match'}
                        {m.rowOrSerial ? ` • Row / Sr. No.: ${m.rowOrSerial}` : ''}
                      </span>
                    </div>
                    {m.pdfLabel && (
                      <div className="cbt-proof-file">PDF Document: <strong>{m.pdfLabel}</strong></div>
                    )}
                    {m.sourceLineSnippet && (
                      <div className="cbt-proof-snippet">{m.sourceLineSnippet}</div>
                    )}
                    {m.highlightPdfUrl && m.pageNumber > 0 && (
                      <ResultPdfHighlight
                        pdfUrl={m.highlightPdfUrl}
                        pageNumber={m.pageNumber}
                        rowBox={m.rowBox || null}
                        rollNumber={m.rollNumber}
                        pdfLabel={m.pdfLabel}
                      />
                    )}
                    <div className="cbt-proof-actions">
                      {m.pdfViewerUrl && (
                        <a
                          href={m.pdfViewerUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="cbt-res-primary-btn"
                        >
                          Open Official PDF{m.pageNumber > 0 ? ` (Page ${m.pageNumber})` : ''} ↗
                        </a>
                      )}
                      {m.backupViewerUrl && (
                        <a
                          href={m.backupViewerUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="cbt-res-back-btn"
                        >
                          View Backup Copy ↗
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              ))}

              <div className="cbt-verify-disclaimer">
                <strong>Important Notice:</strong> The <strong>official PDF published by the recruitment board</strong> is the final actual result. Extracted details above are provided for quick search and verification only. If you notice any mismatch or mistake, please{' '}
                <Link href="/contact-us">contact us to report it</Link> so we can verify and fix it.
              </div>
            </div>
          )}

          {searched && matches.length === 0 && !infoMsg && (
            <div className="cbt-cred-notice" role="status">
              No matching record found for this Roll Number in the extracted PDF data. Please double-check your Roll Number, or verify directly in the official PDF below.
              {!hasStoredRecords && ' (If PDFs are still being processed, check back soon.)'}
            </div>
          )}

          {/* Available Official Result PDFs */}
          {livePdfs.length > 0 && (
            <div className="cbt-pdf-links-box">
              <h3>Official Result PDFs</h3>
              <div className="cbt-pdf-links-list">
                {livePdfs.map(pdf => (
                  <a
                    key={pdf.id}
                    href={pdf.officialPdfUrl || pdf.storedPdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cbt-pdf-link-row"
                  >
                    <span>{pdf.label}</span>
                    <strong>Open PDF ↗</strong>
                  </a>
                ))}
              </div>
            </div>
          )}

          <div className="cbt-cred-footer-links">
            <Link href="/results" className="cbt-res-back-btn">
              All States &amp; Exams
            </Link>
            {isAnswerkeyExam ? (
              <Link href={`/${examSlug}/answerkey`} className="cbt-res-primary-btn">
                Check Answer Key Marks
              </Link>
            ) : (
              <Link href="/contact-us" className="cbt-res-back-btn">
                Report Mistake / Contact Us
              </Link>
            )}
          </div>
        </section>
      </main>
    </ResultsAdShell>
  );
}
