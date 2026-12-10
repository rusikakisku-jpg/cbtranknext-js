'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { APP_FEATURE_FLAGS } from '../config/features';
import { getBase64ImageAction } from '../actions/calculate';
import { cbtGet, cbtSave, cbtRemove, cbtGetString, cbtSaveString, STORAGE_KEYS } from '../utils/storage';
import AdSlot from '../components/AdSlot';

interface TelegramPortalModalProps {
  onJoin: () => void;
  onClose?: () => void;
  showCloseButton?: boolean;
}

function TelegramPortalModal({ onJoin, onClose, showCloseButton = true }: TelegramPortalModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return createPortal(
    <div
      id="cbtrank-tg-portal-overlay"
      onClick={(e) => {
        if (showCloseButton && e.target === e.currentTarget && onClose) {
          onClose();
        }
      }}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: 'rgba(10, 18, 40, 0.88)',
        backdropFilter: 'blur(7px)',
        WebkitBackdropFilter: 'blur(7px)',
        zIndex: 2147483647,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        boxSizing: 'border-box',
      }}
    >
      <div style={{
        position: 'relative',
        background: '#ffffff',
        borderRadius: '24px',
        maxWidth: '400px',
        width: '100%',
        padding: '32px 24px 28px',
        boxShadow: '0 32px 64px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.15)',
        textAlign: 'center',
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
        boxSizing: 'border-box',
      }}>
        {showCloseButton && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            style={{
              position: 'absolute',
              top: '16px',
              right: '16px',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              background: '#f1f5f9',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#64748b',
              padding: 0,
              transition: 'all 0.2s ease',
              zIndex: 10,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#e2e8f0';
              e.currentTarget.style.color = '#0f172a';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = '#f1f5f9';
              e.currentTarget.style.color = '#64748b';
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        )}
        <div style={{
          width: '72px',
          height: '72px',
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #0088cc 0%, #29b6f6 100%)',
          margin: '0 auto 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 0 0 12px rgba(0,136,204,0.12), 0 8px 24px rgba(0,136,204,0.45)',
        }}>
          <svg width="38" height="38" viewBox="0 0 24 24" fill="#ffffff">
            <path d="M12 22c1.1 0 2-.9 2-2h-4a2 2 0 0 0 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4a1.5 1.5 0 0 0-3 0v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/>
          </svg>
        </div>

        <div style={{
          display: 'inline-block',
          background: 'linear-gradient(90deg,#0088cc,#29b6f6)',
          color: '#fff',
          fontSize: '0.7rem',
          fontWeight: 700,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          padding: '3px 12px',
          borderRadius: '999px',
          marginBottom: '12px',
        }}>Official Telegram Channel</div>

        <h3 style={{ fontSize: '1.22rem', fontWeight: 900, color: '#0a1228', margin: '0 0 10px', lineHeight: 1.3 }}>
          Get  Exam &amp; Rank Updates!
        </h3>
        <p style={{ fontSize: '0.875rem', color: '#475569', margin: '0 0 26px', lineHeight: 1.6 }}>
          Join our official Telegram Channel to get instant notifications about  <strong>Answer Keys</strong>, <strong>Ranks</strong> &amp; <strong>Cut-off Marks</strong> updates!
        </p>

        <a
          href="https://t.me/cbtrank"
          target="_blank"
          rel="noopener noreferrer"
          onClick={onJoin}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            background: 'linear-gradient(135deg, #0088cc 0%, #29b6f6 100%)',
            color: '#ffffff',
            padding: '15px 20px',
            borderRadius: '14px',
            fontWeight: 800,
            fontSize: '0.97rem',
            textDecoration: 'none',
            boxShadow: '0 4px 20px rgba(0,136,204,0.4)',
            letterSpacing: '0.01em',
          }}
        >
          🚀 Join Official Telegram Channel
        </a>
      </div>
    </div>,
    document.body
  );
}

interface Section {
  name: string;
  total: number;
  correct: number;
  wrong: number;
  bonus?: number;
  unattempted: number;
  marks_obtained?: number;
}

interface QuestionItem {
  q_no: number;
  question_id?: string;
  question_type?: string;
  section: string;
  question_text: string;
  question_image: string;
  question_html: string;
  options: Array<{
    option_no: number;
    option_id?: string;
    option_text: string;
    option_image: string;
    option_html: string;
    is_correct: boolean;
  }>;
  chosen_option: string;
  chosen_option_id?: string;
  right_option: string;
  right_option_no?: number;
  status: string;
}

interface ResultData {
  candidateName: string;
  rollNo: string;
  testDate: string;
  testTime: string;
  testCenter: string;
  examName: string;
  examId?: string;
  exam_info?: any;
  headerImgUrl: string;
  headerBannerText?: string;
  infoRows: Array<{ label: string; value: string }>;
  sections: Section[];
  questionsSummary?: QuestionItem[];
  correctCount: number;
  wrongCount: number;
  bonusCount?: number;
  rawBonusQuestions?: string | number;
  unattemptedCount: number;
  marks_obtained?: number;
  raw_score?: number;
  marks_right?: number;
  marks_wrong?: number;
  overallRank: number;
  shiftRank: number;
  categoryRank: number;
  genderRank?: number;
}

interface FormData {
  ans_key_url?: string;
  category: string;
  horizontal_category?: string;
  gender: string;
  state: string;
  location_label?: string;
  paper_language?: string;
  provider_type?: string;
  marks_right?: number;
  marks_wrong?: number;
  exam_slug?: string;
  exam_id?: string;
}

const ENABLE_TELEGRAM_DIALOG = true;
const SHOW_TELEGRAM_DIALOG_CLOSE_ICON = false; // Set to `true` to show cross (close) icon on dialogue, or `false` to hide it

export default function ResultPage() {
  const router = useRouter();
  const [resultData, setResultData] = useState<ResultData | null>(null);
  const [formData, setFormData] = useState<FormData | null>(null);
  const [rightVal, setRightVal] = useState(1.0);
  const [wrongVal, setWrongVal] = useState(0.25);
  const [showTelegramModal, setShowTelegramModal] = useState(false);
  const [isGeneratingImg, setIsGeneratingImg] = useState(false);
  const pendingRedirect = useRef(false);

  function handleTelegramJoinClick() {
    try {
      localStorage.setItem('cbtrank_tg_popup_last_time', Date.now().toString());
      cbtRemove(STORAGE_KEYS.SHOW_TG_POPUP);
    } catch (e) {}
    setShowTelegramModal(false);
    if (pendingRedirect.current) {
      pendingRedirect.current = false;
      router.push('/');
    }
  }

  function handleTelegramCloseClick() {
    try {
      localStorage.setItem('cbtrank_tg_popup_last_time', Date.now().toString());
      cbtRemove(STORAGE_KEYS.SHOW_TG_POPUP);
    } catch (e) {}
    setShowTelegramModal(false);
    if (pendingRedirect.current) {
      pendingRedirect.current = false;
      router.push('/');
    }
  }

  useEffect(() => {
    try {
      const rawResult = cbtGet<ResultData>(STORAGE_KEYS.RESULT_DATA);
      const rawForm   = cbtGet<FormData>(STORAGE_KEYS.FORM_DATA);

      if (!rawResult) {
        if (ENABLE_TELEGRAM_DIALOG) {
          const lastPopupTime = localStorage.getItem('cbtrank_tg_popup_last_time');
          const now = Date.now();
          const twoMinutesMs = 2 * 60 * 1000;
          const isCooldownElapsed = !lastPopupTime || (now - parseInt(lastPopupTime, 10)) > twoMinutesMs;
          if (isCooldownElapsed) {
            pendingRedirect.current = true;
            setShowTelegramModal(true);
          } else {
            router.push('/');
          }
        } else {
          router.push('/');
        }
        return;
      }

      const result = rawResult as ResultData;
      const form   = rawForm as FormData | null;

      const savedRight = cbtGetString(STORAGE_KEYS.MARKS_RIGHT);
      const savedWrong = cbtGetString(STORAGE_KEYS.MARKS_WRONG);

      // Prioritize official marking scheme from API response (exam_info.marking_scheme_applied)
      const apiAppliedRight = (result as any)?.exam_info?.marking_scheme_applied?.marks_right ?? (result as any)?.marks_right;
      const apiAppliedWrong = (result as any)?.exam_info?.marking_scheme_applied?.marks_wrong ?? (result as any)?.marks_wrong;

      if (apiAppliedRight !== undefined && apiAppliedRight !== null && apiAppliedRight !== '') {
        setRightVal(Number(apiAppliedRight));
      } else if (savedRight !== null && savedRight !== undefined && savedRight !== '') {
        setRightVal(parseFloat(savedRight));
      } else if (form?.marks_right !== undefined && form?.marks_right !== null) {
        setRightVal(Number(form.marks_right));
      } else {
        setRightVal(1.0);
      }

      let effectiveWrong = 0;
      if (apiAppliedWrong !== undefined && apiAppliedWrong !== null && apiAppliedWrong !== '') {
        effectiveWrong = Number(apiAppliedWrong);
      } else if (savedWrong !== null && savedWrong !== undefined && savedWrong !== '') {
        effectiveWrong = parseFloat(savedWrong);
      } else if (form?.marks_wrong !== undefined && form?.marks_wrong !== null) {
        effectiveWrong = Number(form.marks_wrong);
      }
      setWrongVal(effectiveWrong);

      setResultData(result);
      setFormData(form);

      // Auto-convert header image to Base64 in background so canvas export is instant and 100% CORS safe
      if (result.headerImgUrl && typeof result.headerImgUrl === 'string' && !result.headerImgUrl.startsWith('data:image')) {
        getBase64ImageAction(result.headerImgUrl)
          .then((b64) => {
            if (b64 && b64.startsWith('data:image')) {
              setResultData((prev) => (prev ? { ...prev, headerImgUrl: b64 } : prev));
              try {
                const cached = cbtGet<ResultData>(STORAGE_KEYS.RESULT_DATA);
                if (cached) {
                  cbtSave(STORAGE_KEYS.RESULT_DATA, { ...cached, headerImgUrl: b64 });
                }
              } catch (e) {}
            }
          })
          .catch(() => {});
      }

      if (ENABLE_TELEGRAM_DIALOG) {
        const showFlag = cbtGetString(STORAGE_KEYS.SHOW_TG_POPUP);
        if (showFlag === 'true') {
          cbtRemove(STORAGE_KEYS.SHOW_TG_POPUP);
          setShowTelegramModal(true);
        } else {
          const lastPopupTime = localStorage.getItem('cbtrank_tg_popup_last_time');
          const now = Date.now();
          const twoMinutesMs = 2 * 60 * 1000;
          const isCooldownElapsed = !lastPopupTime || (now - parseInt(lastPopupTime, 10)) > twoMinutesMs;
          if (isCooldownElapsed) {
            setShowTelegramModal(true);
          }
        }
      }
    } catch (e) {
      router.push('/');
    }
  }, [router]);

  function calcMarks(sections: Section[], rightMark: number, wrongMark: number, bonusCount = 0) {
    let totalRight = 0, totalWrong = 0, totalUnattempted = 0, totalSecBonus = 0;
    let sumSectionMarks = 0;
    let hasSectionMarks = false;

    sections.forEach(s => {
      totalRight += s.correct;
      totalWrong += s.wrong;
      totalSecBonus += (s.bonus || 0);
      totalUnattempted += s.unattempted;
      if (s.marks_obtained !== undefined && s.marks_obtained !== null && !isNaN(Number(s.marks_obtained))) {
        sumSectionMarks += Number(s.marks_obtained);
        hasSectionMarks = true;
      }
    });
    const effectiveBonus = totalSecBonus > 0 ? totalSecBonus : bonusCount;

    // Prioritize direct marks_obtained from API
    const appliedRight = Number((resultData as any)?.exam_info?.marking_scheme_applied?.marks_right ?? resultData?.marks_right);
    const appliedWrong = Number((resultData as any)?.exam_info?.marking_scheme_applied?.marks_wrong ?? resultData?.marks_wrong);
    const isCustomMarking = (!isNaN(appliedRight) && rightMark !== appliedRight) || (!isNaN(appliedWrong) && wrongMark !== appliedWrong);

    let raw = 0;
    if (!isCustomMarking && resultData?.marks_obtained !== undefined && resultData?.marks_obtained !== null && !isNaN(Number(resultData.marks_obtained))) {
      raw = Number(resultData.marks_obtained);
    } else if (!isCustomMarking && resultData?.raw_score !== undefined && resultData?.raw_score !== null && !isNaN(Number(resultData.raw_score))) {
      raw = Number(resultData.raw_score);
    } else if (!isCustomMarking && hasSectionMarks && sumSectionMarks !== 0) {
      raw = sumSectionMarks;
    } else {
      raw = ((totalRight + effectiveBonus) * rightMark) - (totalWrong * wrongMark);
    }

    return { raw, totalRight, totalWrong, totalUnattempted, totalBonus: effectiveBonus };
  }

  function calcSectionMarks(sec: Section, rightMark: number, wrongMark: number, defaultBonus = 0) {
    const appliedRight = Number((resultData as any)?.exam_info?.marking_scheme_applied?.marks_right ?? resultData?.marks_right);
    const appliedWrong = Number((resultData as any)?.exam_info?.marking_scheme_applied?.marks_wrong ?? resultData?.marks_wrong);
    const isCustomMarking = (!isNaN(appliedRight) && rightMark !== appliedRight) || (!isNaN(appliedWrong) && wrongMark !== appliedWrong);

    if (!isCustomMarking && sec.marks_obtained !== undefined && sec.marks_obtained !== null && !isNaN(Number(sec.marks_obtained))) {
      return Number(sec.marks_obtained);
    }
    const b = (sec.bonus !== undefined && sec.bonus !== null && sec.bonus > 0) ? sec.bonus : defaultBonus;
    return ((sec.correct + b) * rightMark) - (sec.wrong * wrongMark);
  }

  async function handleDownloadImageScorecard() {
    const templateEl = document.getElementById('cbrank-download-template');
    if (!templateEl) return;

    try {
      setIsGeneratingImg(true);

      // Ensure header image is Base64 to guarantee 0% CORS canvas blank space in downloaded image
      if (resultData?.headerImgUrl && !resultData.headerImgUrl.startsWith('data:image')) {
        try {
          const b64 = await getBase64ImageAction(resultData.headerImgUrl);
          if (b64 && b64.startsWith('data:image')) {
            setResultData((prev) => (prev ? { ...prev, headerImgUrl: b64 } : prev));
            // Brief pause to allow DOM update
            await new Promise((r) => setTimeout(r, 80));
          }
        } catch (e) {}
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const html2canvasModule = (await import('html2canvas')) as any;
      const html2canvas = html2canvasModule.default || html2canvasModule;

      const canvas = await html2canvas(templateEl, {
        scale: 2.5,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        logging: false
      });

      const imgData = canvas.toDataURL('image/png', 1.0);

      // Trigger direct download as "CBT Rank.png"
      const link = document.createElement('a');
      link.download = 'CBT Rank.png';
      link.href = imgData;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Error generating image scorecard:', err);
    } finally {
      setIsGeneratingImg(false);
    }
  }

  if (!resultData) {
    return (ENABLE_TELEGRAM_DIALOG && showTelegramModal) ? (
      <TelegramPortalModal
        onJoin={handleTelegramJoinClick}
        onClose={handleTelegramCloseClick}
        showCloseButton={SHOW_TELEGRAM_DIALOG_CLOSE_ICON}
      />
    ) : null;
  }

  const bonusCountFromData = Number(resultData.bonusCount || resultData.rawBonusQuestions || 0);
  const sectionsHaveBonus = Boolean(resultData.sections?.some(s => s.bonus && s.bonus > 0));
  const hasBonus = Boolean(sectionsHaveBonus || (bonusCountFromData > 0));
  const fallbackBonus = (!sectionsHaveBonus && resultData.sections?.length === 1) ? bonusCountFromData : 0;

  const { raw, totalRight, totalWrong, totalUnattempted, totalBonus } = calcMarks(resultData.sections, rightVal, wrongVal, bonusCountFromData);
  const totalAttempted = totalRight + totalWrong + (hasBonus ? totalBonus : 0);
  const totalQuestions = totalRight + totalWrong + totalUnattempted + (hasBonus ? totalBonus : 0);

  const candidateName = resultData.candidateName || resultData.infoRows?.find(r => /name|candidate|participant/i.test(r.label))?.value || 'Verified Candidate';
  const candidateRollNo = resultData.rollNo || resultData.infoRows?.find(r => /roll|registration|id|applicant|user|ticket/i.test(r.label))?.value || formData?.ans_key_url?.match(/[\/=](\d{8,12})/)?.[1] || formData?.ans_key_url?.match(/\/pub\/([^\/]+)\//i)?.[1] || '';
  const candidateCategory = resultData.infoRows?.find(r => /community|caste|category/i.test(r.label))?.value || formData?.category || 'UR';
  const candidateTestDate = resultData.testDate || resultData.infoRows?.find(r => /date/i.test(r.label))?.value || '';
  const candidateTestTime = resultData.testTime || resultData.infoRows?.find(r => /time|shift/i.test(r.label))?.value || '';
  const candidateTestCenter = resultData.testCenter || resultData.infoRows?.find(r => /center|venue/i.test(r.label))?.value || '';

  // Dynamically compute all Candidate & Examination details without dropping any field
  const displayRows: Array<{ label: string; value: string }> = [];
  const existingKeySet = new Set<string>();

  if (resultData?.infoRows && resultData.infoRows.length > 0) {
    resultData.infoRows.forEach(row => {
      if (row.label && row.value && String(row.value).trim() !== '') {
        let val = String(row.value);
        if (/^(gender|sex)$/i.test(row.label.trim())) {
          val = val.charAt(0).toUpperCase() + val.slice(1).toLowerCase();
        }
        displayRows.push({ label: row.label, value: val });
        existingKeySet.add(row.label.toLowerCase().trim());
      }
    });
  } else {
    if (resultData.candidateName) displayRows.push({ label: 'Candidate Name', value: resultData.candidateName });
    if (resultData.rollNo) displayRows.push({ label: 'Roll / Reg. Number', value: resultData.rollNo });
    if (resultData.examName) displayRows.push({ label: 'Subject / Exam', value: resultData.examName });
    if (resultData.testDate) displayRows.push({ label: 'Test Date', value: resultData.testDate });
    if (resultData.testTime) displayRows.push({ label: 'Test Time', value: resultData.testTime });
    if (resultData.testCenter) displayRows.push({ label: 'Test Center / Venue', value: resultData.testCenter });
  }

  // Complement with user-submitted form data if not already included in candidate_info
  if (formData?.category && !Array.from(existingKeySet).some(k => k.includes('category') || k.includes('community') || k.includes('caste'))) {
    displayRows.push({ label: 'Category', value: formData.category });
  }
  const formHz = formData?.horizontal_category?.trim();
  if (formHz && !['none', 'na', 'n/a', 'null', '--', 'not applicable', 'no'].includes(formHz.toLowerCase()) && !Array.from(existingKeySet).some(k => k.includes('horizontal'))) {
    displayRows.push({ label: 'Horizontal Reservation', value: formHz });
  }
  if (formData?.gender && !Array.from(existingKeySet).some(k => k.includes('gender') || k.includes('sex'))) {
    const rawGender = String(formData.gender).trim();
    const formattedGender = rawGender ? (rawGender.charAt(0).toUpperCase() + rawGender.slice(1).toLowerCase()) : '';
    displayRows.push({ label: 'Gender', value: formattedGender });
  }
  if (formData?.state && !Array.from(existingKeySet).some(k => k.includes('state') || k.includes('zone') || k.includes('region'))) {
    displayRows.push({ label: formData.location_label || 'State / Zone', value: formData.state });
  }
  if (formData?.paper_language && !Array.from(existingKeySet).some(k => k.includes('language') || k.includes('medium'))) {
    displayRows.push({ label: 'Paper Language', value: formData.paper_language });
  }

  return (
    <>
      {ENABLE_TELEGRAM_DIALOG && showTelegramModal && (
        <TelegramPortalModal
          onJoin={handleTelegramJoinClick}
          onClose={handleTelegramCloseClick}
          showCloseButton={SHOW_TELEGRAM_DIALOG_CLOSE_ICON}
        />
      )}

      <main>
      <div className="result-main">

        {/* Main Scorecard Card */}
        <div className="scorecard-card" id="cbrank-scorecard-card" style={{ position: 'relative', overflow: 'hidden', width: '100%', boxSizing: 'border-box' }}>

          {/* Watermark */}
          <div style={{
            position: 'absolute', top: '40%', left: '50%',
            transform: 'translate(-50%, -50%) rotate(-25deg)',
            fontSize: '6rem', fontWeight: 900, color: 'rgba(0, 68, 204, 0.025)',
            letterSpacing: '12px', pointerEvents: 'none', userSelect: 'none',
            zIndex: 0, whiteSpace: 'nowrap', textTransform: 'uppercase'
          }}>
            CBT RANK
          </div>

          {/* 1. Exam & Candidate Info Header */}
          <div className="info-section-header" style={{ position: 'relative', zIndex: 1, width: '100%', boxSizing: 'border-box' }}>
            {resultData.headerImgUrl ? (
              <div style={{ width: '100%', textAlign: 'center' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={resultData.headerImgUrl} alt="Exam Header Logo" className="exam-logo" style={{ margin: '0 auto' }} />
              </div>
            ) : resultData.headerBannerText ? (
              <h1 className="exam-name-title" style={{ width: '100%', textAlign: 'center' }}>{resultData.headerBannerText}</h1>
            ) : (
              resultData.examName && (
                <h1 className="exam-name-title" style={{ width: '100%', textAlign: 'center' }}>{resultData.examName}</h1>
              )
            )}

            {/* Candidate & Examination Info Table (2-Column Format: Label | Value) */}
            <div style={{
              width: '100%',
              boxSizing: 'border-box',
              borderRadius: '10px',
              border: '1.5px solid #e2e8f0',
              overflow: 'hidden',
              marginTop: '12px',
              background: '#ffffff'
            }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem', textAlign: 'left' }}>
                <tbody>
                  {displayRows.map((row, idx) => {
                    const isLast = idx === displayRows.length - 1;
                    const isRoll = /roll|registration|id|participant\s*id|applicant/i.test(row.label);
                    return (
                      <tr key={idx} style={{ borderBottom: isLast ? 'none' : '1px solid #e2e8f0' }}>
                        <th style={{ width: '35%', background: '#f8fafc', padding: '8px 12px', textAlign: 'left', fontWeight: 700, color: '#475569', borderRight: '1px solid #e2e8f0' }}>
                          {row.label}
                        </th>
                        <td style={{
                          width: '65%',
                          background: '#ffffff',
                          padding: '8px 12px',
                          fontWeight: isRoll ? 900 : 800,
                          color: isRoll ? '#0044cc' : '#0f172a',
                          fontFamily: isRoll ? 'monospace' : 'inherit',
                          textAlign: 'left',
                          fontSize: row.label.toLowerCase().includes('center') || row.label.toLowerCase().includes('venue') ? '0.8rem' : 'inherit'
                        }}>
                          {row.value}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 2. Section Performance Table with Recalc Controls */}
          <div style={{ position: 'relative', zIndex: 1 }}>
            <div className="recalc-header">
              <h3 style={{ fontSize: '0.78rem', fontWeight: 900, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Subject-Wise Performance Breakdown</h3>
              <div className="recalc-controls no-print">
                <label>
                  Right (+):{' '}
                  <input
                    type="number"
                    inputMode="decimal"
                    id="right-val-input"
                    value={rightVal === 0 ? '' : rightVal}
                    placeholder="0"
                    step="any"
                    min="0"
                    style={{ width: '64px', background: '#fff', border: '1px solid #cbd5e1', borderRadius: '6px', padding: '4px 6px', textAlign: 'center', fontFamily: 'monospace', fontWeight: 900, fontSize: '0.88rem', outline: 'none' }}
                    onChange={e => {
                      const v = e.target.value;
                      let n = 0;
                      if (v !== '') {
                        const parsed = parseFloat(v);
                        if (!isNaN(parsed)) n = parsed;
                      }
                      setRightVal(n);
                      try {
                        cbtSaveString(STORAGE_KEYS.MARKS_RIGHT, n.toString());
                        const parsedForm = cbtGet<FormData>(STORAGE_KEYS.FORM_DATA);
                        if (parsedForm) {
                          parsedForm.marks_right = n;
                          cbtSave(STORAGE_KEYS.FORM_DATA, parsedForm);
                          setFormData(parsedForm);
                        }
                      } catch (err) {}
                    }}
                  />
                </label>
                <label>
                  Wrong (-):{' '}
                  <input
                    type="number"
                    inputMode="decimal"
                    id="wrong-val-input"
                    value={wrongVal === 0 ? '' : wrongVal}
                    placeholder="0"
                    step="any"
                    min="0"
                    style={{ width: '64px', background: '#fff', border: '1px solid #cbd5e1', borderRadius: '6px', padding: '4px 6px', textAlign: 'center', fontFamily: 'monospace', fontWeight: 900, fontSize: '0.88rem', outline: 'none' }}
                    onChange={e => {
                      const v = e.target.value;
                      let n = 0;
                      if (v !== '') {
                        const parsed = parseFloat(v);
                        if (!isNaN(parsed)) n = parsed;
                      }
                      setWrongVal(n);
                      try {
                        cbtSaveString(STORAGE_KEYS.MARKS_WRONG, n.toString());
                        const parsedForm = cbtGet<FormData>(STORAGE_KEYS.FORM_DATA);
                        if (parsedForm) {
                          parsedForm.marks_wrong = n;
                          cbtSave(STORAGE_KEYS.FORM_DATA, parsedForm);
                          setFormData(parsedForm);
                        }
                      } catch (err) {}
                    }}
                  />
                </label>
              </div>
            </div>

            {/* Subject-Wise Performance Table: Section | Total | Attempted | Unattempted | Right | Wrong | [Bonus] | Marks */}
            <div className="table-responsive" style={{ marginTop: '10px' }}>
              <table className="sec-table">
                <thead>
                  <tr>
                    <th className="th-sec-name" style={{ textAlign: 'left', minWidth: '110px' }}>Section</th>
                    <th className="th-total" style={{ textAlign: 'center' }}>Total</th>
                    <th className="th-att" style={{ textAlign: 'center' }}>Attempted</th>
                    <th className="th-unatt" style={{ textAlign: 'center' }}>Unattempted</th>
                    <th className="th-right" style={{ textAlign: 'center', color: '#16a34a' }}>Right (+{rightVal})</th>
                    <th className="th-wrong" style={{ textAlign: 'center', color: '#dc2626' }}>Wrong (-{wrongVal})</th>
                    {hasBonus && (
                      <th className="th-bonus" style={{ textAlign: 'center', color: '#9333ea', fontWeight: 800 }}>Bonus (+{rightVal})</th>
                    )}
                    <th className="th-marks" style={{ textAlign: 'right' }}>Marks</th>
                  </tr>
                </thead>
                <tbody>
                  {resultData.sections.map((sec, idx) => {
                    const sm = calcSectionMarks(sec, rightVal, wrongVal, fallbackBonus);
                    const secAttempted = sec.correct + sec.wrong + (sec.bonus || fallbackBonus || 0);
                    return (
                      <tr key={idx}>
                        <td className="td-sec-name" style={{ textAlign: 'left', whiteSpace: 'normal', wordBreak: 'break-word', overflowWrap: 'anywhere', lineHeight: 1.35 }}>{sec.name}</td>
                        <td className="td-total" style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>{sec.total}</td>
                        <td className="td-att" style={{ textAlign: 'center', whiteSpace: 'nowrap', fontWeight: 800 }}>{secAttempted}</td>
                        <td className="td-unatt" style={{ textAlign: 'center', whiteSpace: 'nowrap', color: '#d97706' }}>{sec.unattempted}</td>
                        <td className="td-right" style={{ textAlign: 'center', whiteSpace: 'nowrap', color: '#16a34a', fontWeight: 800 }}>{sec.correct}</td>
                        <td className="td-wrong" style={{ textAlign: 'center', whiteSpace: 'nowrap', color: '#dc2626', fontWeight: 800 }}>{sec.wrong}</td>
                        {hasBonus && (
                          <td className="td-bonus" style={{ textAlign: 'center', whiteSpace: 'nowrap', color: '#9333ea', fontWeight: 800 }}>{sec.bonus !== undefined ? sec.bonus : fallbackBonus}</td>
                        )}
                        <td className={`td-marks ${sm < 0 ? 'neg' : ''}`} style={{ textAlign: 'right', whiteSpace: 'nowrap', fontWeight: 900, color: sm < 0 ? '#dc2626' : '#0f172a' }}>
                          {sm.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="tfoot-row">
                    <td className="td-sec-name" style={{ textAlign: 'left', fontWeight: 900, whiteSpace: 'normal' }}>Total</td>
                    <td className="td-total" style={{ textAlign: 'center', whiteSpace: 'nowrap', fontWeight: 900 }}>{totalQuestions}</td>
                    <td className="td-att" style={{ textAlign: 'center', whiteSpace: 'nowrap', fontWeight: 900 }}>{totalAttempted}</td>
                    <td className="td-unatt" style={{ textAlign: 'center', whiteSpace: 'nowrap', fontWeight: 900, color: '#d97706' }}>{totalUnattempted}</td>
                    <td className="td-right" style={{ textAlign: 'center', whiteSpace: 'nowrap', fontWeight: 900, color: '#16a34a' }}>{totalRight}</td>
                    <td className="td-wrong" style={{ textAlign: 'center', whiteSpace: 'nowrap', fontWeight: 900, color: '#dc2626' }}>{totalWrong}</td>
                    {hasBonus && (
                      <td className="td-bonus" style={{ textAlign: 'center', whiteSpace: 'nowrap', fontWeight: 900, color: '#9333ea' }}>{totalBonus}</td>
                    )}
                    <td className={`td-marks ${raw < 0 ? 'neg' : ''}`} style={{ textAlign: 'right', whiteSpace: 'nowrap', fontWeight: 900, color: raw < 0 ? '#dc2626' : '#0044cc', fontSize: '0.92rem' }}>
                      {raw.toFixed(2)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Action Buttons under Subject Breakdown (Hidden on Print / Hidden on Downloaded Image) */}
          <div className="result-action-buttons no-print">
            {/* Button 1: Review Answerkey */}
            {APP_FEATURE_FLAGS.SHOW_REVIEW_ANSWERKEY && (
              <Link
                href="/review-answerkey"
                className="btn-result-action btn-review-ak"
              >
                <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                </svg>
                <span>Review Answerkey</span>
              </Link>
            )}

            {/* Button 2: Download Scorecard */}
            {APP_FEATURE_FLAGS.SHOW_DOWNLOAD_SCORECARD && (
              <button
                type="button"
                disabled={isGeneratingImg}
                onClick={handleDownloadImageScorecard}
                className={`btn-result-action btn-download-sc ${isGeneratingImg ? 'loading' : ''}`}
              >
                {isGeneratingImg ? (
                  <span>Generating Scorecard...</span>
                ) : (
                  <>
                    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span>Download Scorecard</span>
                  </>
                )}
              </button>
            )}

            {/* Button 3: View Your Rank */}
            {APP_FEATURE_FLAGS.SHOW_VIEW_RANK && (
              <Link
                href="/rank"
                className="btn-result-action btn-view-rank"
              >
                <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
                <span>View Your Rank</span>
              </Link>
            )}
          </div>

        </div>

        {/* Google AdSense manual ad (below scorecard & action buttons) */}
        <AdSlot placement="result_after_scorecard" />
      </div>
    </main>

    {/* ─────────────────────────────────────────────────────────── */}
    {/* Dedicated Full-Bleed Table Scorecard Design                */}
    {/* Captured by html2canvas when "Download Scorecard" is clicked */}
    {/* ─────────────────────────────────────────────────────────── */}
    <div
      id="cbrank-download-template"
      style={{
        position: 'fixed',
        left: '-9999px',
        top: 0,
        width: '520px',
        background: '#ffffff',
        fontFamily: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        color: '#0f172a',
        padding: 0,
        boxSizing: 'border-box',
        border: '5px solid #0044cc',
        borderTop: '5px solid #0044cc',
        borderRight: '5px solid #0044cc',
        borderBottom: '5px solid #0044cc',
        borderLeft: '5px solid #0044cc',
        overflow: 'hidden'
      }}
    >
      {/* Multiple Repeating Security Watermarks: CBT Rank */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gridTemplateRows: 'repeat(5, 1fr)',
          gap: '24px 10px',
          alignItems: 'center',
          justifyItems: 'center',
          pointerEvents: 'none',
          userSelect: 'none',
          zIndex: 99,
          overflow: 'hidden',
          padding: '16px'
        }}
      >
        {Array.from({ length: 10 }).map((_, i) => (
          <div
            key={i}
            style={{
              transform: 'rotate(-25deg)',
              fontSize: '1.45rem',
              fontWeight: 900,
              color: '#0044cc',
              opacity: 0.055,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
              fontFamily: 'system-ui, -apple-system, sans-serif'
            }}
          >
            CBT Rank
          </div>
        ))}
      </div>

      {/* 1. Header Section (Exam Header Logo / Banner Image OR Text Banner) */}
      {resultData.headerImgUrl ? (
        <div style={{
          position: 'relative',
          zIndex: 1,
          background: '#ffffff',
          padding: '10px 16px',
          textAlign: 'center',
          borderBottom: '2px solid #0044cc',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '48px'
        }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resultData.headerImgUrl}
            alt="Exam Header Logo"
            style={{
              maxHeight: '65px',
              maxWidth: '100%',
              objectFit: 'contain',
              display: 'block',
              margin: '0 auto'
            }}
          />
        </div>
      ) : (
        <div style={{
          position: 'relative',
          zIndex: 1,
          background: '#0044cc',
          color: '#ffffff',
          padding: '12px 16px',
          textAlign: 'center',
          borderBottom: '2px solid #0044cc'
        }}>
          <h2 style={{ fontSize: '1.08rem', fontWeight: 900, margin: 0, lineHeight: 1.3, color: '#ffffff' }}>
            {resultData.headerBannerText || resultData.examName || 'CBT Competitive Examination'}
          </h2>
        </div>
      )}

      {/* Candidate Details Table (Edge to Edge, 2 Columns: Label | Value) */}
      <table style={{
        position: 'relative',
        zIndex: 1,
        width: '100%',
        borderCollapse: 'collapse',
        fontSize: '0.78rem',
        borderBottom: '2px solid #0044cc'
      }}>
        <tbody>
          {displayRows.map((row, idx) => {
            const isLast = idx === displayRows.length - 1;
            const isRoll = /roll|registration|id|participant\s*id|applicant/i.test(row.label);
            return (
              <tr key={idx} style={{ borderBottom: isLast ? 'none' : '1px solid #cbd5e1' }}>
                <th style={{ width: '38%', background: '#f8fafc', padding: '6px 12px', textAlign: 'left', fontWeight: 700, color: '#475569', borderRight: '1px solid #cbd5e1' }}>
                  {row.label}
                </th>
                <td style={{
                  width: '62%',
                  background: '#ffffff',
                  padding: '6px 12px',
                  fontWeight: isRoll ? 900 : 800,
                  color: isRoll ? '#0044cc' : '#0f172a',
                  fontFamily: isRoll ? 'monospace' : 'inherit',
                  textAlign: 'left',
                  fontSize: row.label.toLowerCase().includes('center') || row.label.toLowerCase().includes('venue') ? '0.75rem' : 'inherit'
                }}>
                  {row.value}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Subject-Wise Performance Table (Edge to Edge, 100% Flush) */}
      <table style={{
        position: 'relative',
        zIndex: 1,
        width: '100%',
        borderCollapse: 'collapse',
        fontSize: '0.78rem',
        textAlign: 'center',
        borderBottom: '1px solid #cbd5e1'
      }}>
        <thead>
          <tr style={{ background: '#0f172a', color: '#ffffff', fontWeight: 800, fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.02em' }}>
            <th style={{ padding: '8px 10px', textAlign: 'left', borderRight: '1px solid #334155', whiteSpace: 'normal', minWidth: '110px' }}>Section</th>
            <th style={{ padding: '8px 4px', borderRight: '1px solid #334155' }}>Total</th>
            <th style={{ padding: '8px 4px', color: '#4ade80', borderRight: '1px solid #334155' }}>Right (+{rightVal})</th>
            <th style={{ padding: '8px 4px', color: '#f87171', borderRight: '1px solid #334155' }}>Wrong (-{wrongVal})</th>
            {hasBonus && (
              <th style={{ padding: '8px 4px', color: '#c084fc', borderRight: '1px solid #334155' }}>Bonus (+{rightVal})</th>
            )}
            <th style={{ padding: '8px 4px', color: '#fbbf24', borderRight: '1px solid #334155' }}>Skip</th>
            <th style={{ padding: '8px 10px', textAlign: 'right' }}>Score</th>
          </tr>
        </thead>
        <tbody>
          {resultData.sections.map((sec, idx) => {
            const sm = calcSectionMarks(sec, rightVal, wrongVal, fallbackBonus);
            return (
              <tr key={idx} style={{ borderBottom: '1px solid #cbd5e1', background: idx % 2 === 0 ? '#ffffff' : '#f8fafc' }}>
                <td style={{ padding: '8px 10px', textAlign: 'left', fontWeight: 800, color: '#0f172a', borderRight: '1px solid #cbd5e1', whiteSpace: 'normal', wordBreak: 'break-word', overflowWrap: 'anywhere', lineHeight: 1.35 }}>{sec.name}</td>
                <td style={{ padding: '8px 4px', fontWeight: 700, borderRight: '1px solid #cbd5e1', whiteSpace: 'nowrap' }}>{sec.total}</td>
                <td style={{ padding: '8px 4px', fontWeight: 800, color: '#16a34a', borderRight: '1px solid #cbd5e1', whiteSpace: 'nowrap' }}>{sec.correct}</td>
                <td style={{ padding: '8px 4px', fontWeight: 800, color: '#dc2626', borderRight: '1px solid #cbd5e1', whiteSpace: 'nowrap' }}>{sec.wrong}</td>
                {hasBonus && (
                  <td style={{ padding: '8px 4px', fontWeight: 800, color: '#9333ea', borderRight: '1px solid #cbd5e1', whiteSpace: 'nowrap' }}>{sec.bonus !== undefined ? sec.bonus : fallbackBonus}</td>
                )}
                <td style={{ padding: '8px 4px', fontWeight: 700, color: '#d97706', borderRight: '1px solid #cbd5e1', whiteSpace: 'nowrap' }}>{sec.unattempted}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 900, color: sm >= 0 ? '#0f172a' : '#dc2626', whiteSpace: 'nowrap' }}>
                  {sm.toFixed(2)}
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr style={{ background: '#eff6ff', borderTop: '2px solid #3b82f6', fontWeight: 900, fontSize: '0.82rem' }}>
            <td style={{ padding: '9px 10px', textAlign: 'left', color: '#1e3a8a', borderRight: '1px solid #cbd5e1', whiteSpace: 'normal' }}>GRAND TOTAL</td>
            <td style={{ padding: '9px 4px', color: '#0f172a', borderRight: '1px solid #cbd5e1' }}>{totalQuestions}</td>
            <td style={{ padding: '9px 4px', color: '#16a34a', borderRight: '1px solid #cbd5e1' }}>{totalRight}</td>
            <td style={{ padding: '9px 4px', color: '#dc2626', borderRight: '1px solid #cbd5e1' }}>{totalWrong}</td>
            {hasBonus && (
              <td style={{ padding: '9px 4px', color: '#9333ea', borderRight: '1px solid #cbd5e1' }}>{totalBonus}</td>
            )}
            <td style={{ padding: '9px 4px', color: '#d97706', borderRight: '1px solid #cbd5e1' }}>{totalUnattempted}</td>
            <td style={{ padding: '9px 10px', textAlign: 'right', color: raw >= 0 ? '#0044cc' : '#dc2626', fontSize: '0.95rem', fontFamily: 'monospace' }}>
              {raw.toFixed(2)}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
    </>
  );
}
