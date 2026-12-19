'use client';

import Link from 'next/link';
import { useState } from 'react';
import ResultsAdShell from '../../_components/ResultsAdShell';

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
  const [mode, setMode] = useState<'roll' | 'name'>('roll');
  const [rollNumber, setRollNumber] = useState('');
  const [dob, setDob] = useState('');
  const [candidateName, setCandidateName] = useState('');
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

    if (mode === 'roll' && !rollNumber.trim()) {
      setError('Please enter your Roll Number / Registration ID.');
      return;
    }
    if (mode === 'name' && candidateName.trim().length < 3) {
      setError('Please enter at least 3 characters of your name.');
      return;
    }

    setBusy(true);
    try {
      const res = await fetch('/api/results/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examSlug,
          mode,
          rollNumber: rollNumber.trim(),
          dob: dob.trim(),
          name: candidateName.trim(),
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
            {mode === 'roll'
              ? 'Enter your Roll Number / Registration ID (and Date of Birth if listed in the PDF) to search your result.'
              : 'Search by candidate name (at least 3 characters) to locate matching entries in the published PDFs.'}
          </p>

          <div className="cbt-cred-mode-tabs" role="tablist" aria-label="Search method">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'roll'}
              className={`cbt-cred-mode-tab${mode === 'roll' ? ' active' : ''}`}
              onClick={() => {
                setMode('roll');
                setError('');
                setInfoMsg('');
                setSearched(false);
              }}
            >
              By Roll Number
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'name'}
              className={`cbt-cred-mode-tab${mode === 'name' ? ' active' : ''}`}
              onClick={() => {
                setMode('name');
                setError('');
                setInfoMsg('');
                setSearched(false);
              }}
            >
              By Name
            </button>
          </div>

          <form className="cbt-cred-form" onSubmit={handleSubmit}>
            {mode === 'roll' ? (
              <>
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

                <div className="cbt-cred-field">
                  <label htmlFor="cbt-res-dob">Date of Birth <span style={{ fontWeight: 500, color: '#64748b' }}>(Optional)</span></label>
                  <input
                    id="cbt-res-dob"
                    type="date"
                    className="cbt-cred-input"
                    value={dob}
                    onChange={e => setDob(e.target.value)}
                  />
                </div>
              </>
            ) : (
              <div className="cbt-cred-field">
                <label htmlFor="cbt-res-name">Candidate Name</label>
                <input
                  id="cbt-res-name"
                  type="text"
                  className="cbt-cred-input"
                  placeholder="Enter candidate name (min 3 letters)"
                  value={candidateName}
                  onChange={e => setCandidateName(e.target.value)}
                  minLength={3}
                  autoComplete="off"
                  required
                />
              </div>
            )}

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
                    {m.dob && <div><span>Date of Birth</span><strong>{m.dob}</strong></div>}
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
              No matching record found for your search in the extracted PDF data. Please double-check your Roll Number / spelling, or verify directly in the official PDF below.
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
