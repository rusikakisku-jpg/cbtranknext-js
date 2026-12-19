'use client';

import Link from 'next/link';
import { useState } from 'react';
import ResultsAdShell from '../../_components/ResultsAdShell';

export default function ResultCredentialClient({
  examTitle,
  examSlug,
  locationLabel,
  stateSlug,
}: {
  examTitle: string;
  examSlug: string;
  locationLabel: string;
  stateSlug: string;
}) {
  const [rollNumber, setRollNumber] = useState('');
  const [dob, setDob] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rollNumber.trim() || !dob.trim()) return;
    setSubmittedNotice(true);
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
        <Link href={`/results/${stateSlug}`}>{locationLabel}</Link>
        <span aria-hidden="true">/</span>
        <span style={{ color: '#0f172a' }}>{examTitle}</span>
      </nav>

      <section className="cbt-cred-header">
        <div className="cbt-res-pill">{locationLabel}</div>
        <h1>{examTitle}</h1>
        <p>Candidate Result Verification Portal</p>
      </section>

      <section className="cbt-cred-body">
        <h2 className="cbt-cred-card-title">Check Your Exam Result</h2>
        <p className="cbt-cred-card-sub">
          Enter your Roll Number / Registration ID and Date of Birth below to view your result.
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
              onChange={e => {
                setRollNumber(e.target.value);
                if (submittedNotice) setSubmittedNotice(false);
              }}
              autoComplete="off"
              required
            />
          </div>

          <div className="cbt-cred-field">
            <label htmlFor="cbt-res-dob">Date of Birth</label>
            <input
              id="cbt-res-dob"
              type="date"
              className="cbt-cred-input"
              value={dob}
              onChange={e => {
                setDob(e.target.value);
                if (submittedNotice) setSubmittedNotice(false);
              }}
              required
            />
          </div>

          <button type="submit" className="cbt-cred-submit">
            Check Result →
          </button>
        </form>

        {submittedNotice && (
          <div className="cbt-cred-notice" role="status">
            <strong>Result backend is not connected yet.</strong> Once the result verification backend is integrated for this exam, your result will appear here immediately after submitting your credentials.
          </div>
        )}

        <div className="cbt-cred-footer-links">
          <Link href="/results" className="cbt-res-back-btn">
            All States &amp; Exams
          </Link>
          <Link href={`/${examSlug}/answerkey`} className="cbt-res-primary-btn">
            Check Answer Key Marks
          </Link>
        </div>
      </section>
    </main>
    </ResultsAdShell>
  );
}
