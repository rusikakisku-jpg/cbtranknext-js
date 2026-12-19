'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { APP_FEATURE_FLAGS } from '../config/features';
import { cbtGet, cbtGetString, STORAGE_KEYS } from '../utils/storage';
import AdSlot from '../components/AdSlot';

interface Section {
  name: string;
  total: number;
  correct: number;
  wrong: number;
  bonus?: number;
  unattempted: number;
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

export default function ReviewAnswerkeyPage() {
  const router = useRouter();
  const breakdownRef = useRef<HTMLDivElement>(null);
  const fullscreenContainerRef = useRef<HTMLDivElement>(null);
  const [resultData, setResultData] = useState<ResultData | null>(null);
  const [formData, setFormData] = useState<FormData | null>(null);
  const [rightVal, setRightVal] = useState(1.0);
  const [wrongVal, setWrongVal] = useState(0.25);
  const [activeSecTab, setActiveSecTab] = useState('ALL');
  const [activeStatusFilter, setActiveStatusFilter] = useState('ALL');
  const [showMobilePalette, setShowMobilePalette] = useState(false);
  const [viewMode, setViewMode] = useState<'CBT' | 'LIST'>('CBT');
  const [activeQNo, setActiveQNo] = useState<number>(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMobile, setIsMobile] = useState<boolean>(false);

  useEffect(() => {
    function checkDevice(): boolean {
      if (typeof window === 'undefined') return false;
      const physicalShortSide = Math.min(window.screen.width, window.screen.height);
      const hasTouchScreen = Boolean(navigator.maxTouchPoints && navigator.maxTouchPoints > 1);
      const isCoarsePointer = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;

      // 1. Touchscreen + phone physical screen width (<= 600px)
      // Reliably catches all mobile phones even when "Desktop site" is toggled ON!
      if ((hasTouchScreen || isCoarsePointer) && physicalShortSide <= 600) {
        return true;
      }

      // 2. Standard Mobile User Agent check (catches phones when UA is standard)
      const ua = (navigator.userAgent || navigator.vendor || (window as any).opera || '').toLowerCase();
      const isMobileUa = /iphone|ipod|blackberry|iemobile|opera mini|mobile|webos/i.test(ua) || 
                         (/android/i.test(ua) && /mobile/i.test(ua));
      if (isMobileUa) {
        return true;
      }

      // 3. Client Hints API (Chromium modern)
      if ((navigator as any).userAgentData?.mobile) {
        return true;
      }

      // 4. Viewport check for responsive window testing
      if (window.innerWidth <= 768) {
        return true;
      }

      return false;
    }

    const mobileDetected = checkDevice();
    setIsMobile(mobileDetected);

    if (mobileDetected) {
      document.body.classList.add('is-mobile-device');
      setIsFullscreen(true);
      document.body.classList.add('cbt-fullscreen-active');
      document.documentElement.classList.add('cbt-fullscreen-active');
    } else {
      document.body.classList.remove('is-mobile-device');
    }

    const handleFsChange = () => {
      const doc = document as any;
      const isFs = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement || doc.msFullscreenElement);
      if (!mobileDetected) {
        setIsFullscreen(isFs);
        if (isFs) {
          document.body.classList.add('cbt-fullscreen-active');
          document.documentElement.classList.add('cbt-fullscreen-active');
        } else {
          document.body.classList.remove('cbt-fullscreen-active');
          document.documentElement.classList.remove('cbt-fullscreen-active');
        }
      }
    };

    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    document.addEventListener('mozfullscreenchange', handleFsChange);
    document.addEventListener('MSFullscreenChange', handleFsChange);

    const handleResize = () => {
      const isMob = checkDevice();
      setIsMobile(isMob);
      if (isMob) {
        document.body.classList.add('is-mobile-device');
        setIsFullscreen(true);
        document.body.classList.add('cbt-fullscreen-active');
        document.documentElement.classList.add('cbt-fullscreen-active');
      } else {
        document.body.classList.remove('is-mobile-device');
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      document.body.classList.remove('cbt-fullscreen-active');
      document.documentElement.classList.remove('cbt-fullscreen-active');
      document.body.classList.remove('is-mobile-device');
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
      document.removeEventListener('mozfullscreenchange', handleFsChange);
      document.removeEventListener('MSFullscreenChange', handleFsChange);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  useEffect(() => {
    try {
      const rawResult = cbtGet<ResultData>(STORAGE_KEYS.RESULT_DATA);
      const rawForm   = cbtGet<FormData>(STORAGE_KEYS.FORM_DATA);

      if (!rawResult) {
        router.push('/');
        return;
      }

      const result = rawResult as ResultData;
      const form   = rawForm as FormData | null;

      const savedRight = cbtGetString(STORAGE_KEYS.MARKS_RIGHT);
      const savedWrong = cbtGetString(STORAGE_KEYS.MARKS_WRONG);

      if (savedRight !== null && savedRight !== undefined && savedRight !== '') {
        setRightVal(parseFloat(savedRight));
      } else if (form?.marks_right !== undefined && form?.marks_right !== null) {
        setRightVal(Number(form.marks_right));
      } else {
        setRightVal(1.0);
      }

      let effectiveWrong = 0;
      if (savedWrong !== null && savedWrong !== undefined && savedWrong !== '') {
        effectiveWrong = parseFloat(savedWrong);
      } else if (form?.marks_wrong !== undefined && form?.marks_wrong !== null) {
        effectiveWrong = Number(form.marks_wrong);
      }
      setWrongVal(effectiveWrong);

      setResultData(result);
      setFormData(form);

      if (result.questionsSummary && result.questionsSummary.length > 0) {
        setActiveQNo(result.questionsSummary[0].q_no);
      }
    } catch (e) {
      router.push('/');
    }
  }, [router]);

  // ⌨️ Keyboard Shortcuts for CBT Exam Simulation (Left / Right Arrow Keys)
  useEffect(() => {
    if (viewMode !== 'CBT') return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const questions = resultData?.questionsSummary || [];
      if (questions.length === 0) return;

      if (e.key === 'ArrowLeft') {
        const idx = questions.findIndex(q => q.q_no === activeQNo);
        if (idx > 0) {
          const prev = questions[idx - 1];
          setActiveQNo(prev.q_no);
          if (activeSecTab !== 'ALL' && prev.section && prev.section.trim().toLowerCase() !== activeSecTab.trim().toLowerCase()) {
            setActiveSecTab('ALL');
          }
        }
      } else if (e.key === 'ArrowRight') {
        const idx = questions.findIndex(q => q.q_no === activeQNo);
        if (idx >= 0 && idx < questions.length - 1) {
          const next = questions[idx + 1];
          setActiveQNo(next.q_no);
          if (activeSecTab !== 'ALL' && next.section && next.section.trim().toLowerCase() !== activeSecTab.trim().toLowerCase()) {
            setActiveSecTab('ALL');
          }
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewMode, activeQNo, resultData, activeSecTab, activeStatusFilter]);

  function handleStatusFilterChange(st: string, e: React.MouseEvent) {
    e.preventDefault();
    const currentScrollY = window.scrollY;
    const topPos = breakdownRef.current ? breakdownRef.current.getBoundingClientRect().top + window.scrollY : null;
    
    setActiveStatusFilter(st);
    
    if (resultData?.questionsSummary) {
      const matching = resultData.questionsSummary.filter(q => {
        const secMatch = activeSecTab === 'ALL' || (q.section || '').trim().toLowerCase() === activeSecTab.trim().toLowerCase();
        if (!secMatch) return false;
        if (st === 'ALL') return true;
        if (st === 'Discarded') return q.status === 'Discarded' || q.status === 'Bonus' || q.right_option === 'Benefit to All';
        return q.status === st;
      });
      if (matching.length > 0 && !matching.some(q => q.q_no === activeQNo)) {
        setActiveQNo(matching[0].q_no);
      }
    }
    
    if (!isFullscreen) {
      requestAnimationFrame(() => {
        if (topPos !== null && currentScrollY > topPos) {
          window.scrollTo({ top: topPos - 20, behavior: 'instant' as ScrollBehavior });
        } else {
          window.scrollTo({ top: currentScrollY, behavior: 'instant' as ScrollBehavior });
        }
      });
    } else {
      const scrollBox = document.querySelector('.cbt-question-scroll');
      if (scrollBox) {
        scrollBox.scrollTop = 0;
      }
    }
  }

  function handleSecTabChange(secName: string, e?: React.SyntheticEvent) {
    if (e && e.preventDefault) e.preventDefault();
    const currentScrollY = window.scrollY;
    const topPos = breakdownRef.current ? breakdownRef.current.getBoundingClientRect().top + window.scrollY : null;
    
    setActiveSecTab(secName);
    
    if (resultData?.questionsSummary) {
      const matching = resultData.questionsSummary.filter(q => {
        const secMatch = secName === 'ALL' || (q.section || '').trim().toLowerCase() === secName.trim().toLowerCase();
        if (!secMatch) return false;
        if (activeStatusFilter === 'ALL') return true;
        if (activeStatusFilter === 'Discarded') return q.status === 'Discarded' || q.status === 'Bonus' || q.right_option === 'Benefit to All';
        return q.status === activeStatusFilter;
      });
      if (matching.length > 0 && !matching.some(q => q.q_no === activeQNo)) {
        setActiveQNo(matching[0].q_no);
      }
    }
    
    if (!isFullscreen) {
      requestAnimationFrame(() => {
        if (topPos !== null && currentScrollY > topPos) {
          window.scrollTo({ top: topPos - 20, behavior: 'instant' as ScrollBehavior });
        } else {
          window.scrollTo({ top: currentScrollY, behavior: 'instant' as ScrollBehavior });
        }
      });
    } else {
      const scrollBox = document.querySelector('.cbt-question-scroll');
      if (scrollBox) {
        scrollBox.scrollTop = 0;
      }
    }
  }

  function jumpToQuestion(qNo: number) {
    if (!resultData) return;
    const questions = resultData.questionsSummary || [];
    const targetQ = questions.find(q => q.q_no === qNo);
    if (targetQ) {
      if (activeSecTab !== 'ALL' && targetQ.section && targetQ.section.trim().toLowerCase() !== activeSecTab.trim().toLowerCase()) {
        setActiveSecTab('ALL');
      }
      if (activeStatusFilter !== 'ALL') {
        const isBonus = targetQ.status === 'Discarded' || targetQ.status === 'Bonus' || targetQ.right_option === 'Benefit to All';
        if (activeStatusFilter === 'Discarded' ? !isBonus : targetQ.status !== activeStatusFilter) {
          setActiveStatusFilter('ALL');
        }
      }
    }

    setActiveQNo(qNo);
    setShowMobilePalette(false);

    if (viewMode === 'LIST') {
      setTimeout(() => {
        const el = document.getElementById(`q-card-${qNo}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.style.transition = 'all 0.3s ease';
          el.style.boxShadow = '0 0 0 3.5px #2563eb, 0 8px 24px rgba(37, 99, 235, 0.25)';
          setTimeout(() => {
            if (el) el.style.boxShadow = '';
          }, 1800);
        }
      }, 100);
    } else {
      if (!isFullscreen) {
        const canvasEl = document.getElementById('cbt-question-canvas');
        if (canvasEl && window.innerWidth <= 900) {
          canvasEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      } else {
        const scrollBox = document.querySelector('.cbt-question-scroll');
        if (scrollBox) {
          scrollBox.scrollTop = 0;
        }
      }
    }
  }

  function enterFullscreen() {
    try {
      const elem = (fullscreenContainerRef.current || document.documentElement) as any;
      if (elem.requestFullscreen) {
        elem.requestFullscreen().catch(() => {
          if (document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen().catch(() => {});
          }
        });
      } else if (elem.webkitRequestFullscreen) {
        elem.webkitRequestFullscreen();
      } else if (elem.msRequestFullscreen) {
        elem.msRequestFullscreen();
      } else if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } catch (e) {
      console.warn('Fullscreen request failed:', e);
    }
  }

  function exitFullscreen() {
    try {
      const doc = document as any;
      if (doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement || doc.msFullscreenElement) {
        if (doc.exitFullscreen) {
          doc.exitFullscreen().catch(() => {});
        } else if (doc.webkitExitFullscreen) {
          doc.webkitExitFullscreen();
        } else if (doc.msExitFullscreen) {
          doc.msExitFullscreen();
        }
      }
    } catch (e) {
      console.warn('Exit fullscreen failed:', e);
    }
  }

  function toggleFullscreen() {
    if (isMobile) return;
    if (isFullscreen) {
      exitFullscreen();
      setIsFullscreen(false);
      document.body.classList.remove('cbt-fullscreen-active');
      document.documentElement.classList.remove('cbt-fullscreen-active');
    } else {
      if (!isMobile && typeof window !== 'undefined' && window.innerWidth > 900) {
        enterFullscreen();
      }
      setIsFullscreen(true);
      document.body.classList.add('cbt-fullscreen-active');
      document.documentElement.classList.add('cbt-fullscreen-active');
    }
  }

  function handleToggleCbtMode() {
    if (isMobile) return;
    if (viewMode === 'CBT') {
      setViewMode('LIST');
    } else {
      setViewMode('CBT');
      if (!isFullscreen) {
        if (!isMobile && typeof window !== 'undefined' && window.innerWidth > 900) {
          enterFullscreen();
        }
        setIsFullscreen(true);
        document.body.classList.add('cbt-fullscreen-active');
        document.documentElement.classList.add('cbt-fullscreen-active');
      }
    }
  }

  if (!resultData) {
    return null;
  }

  const allQuestions = resultData.questionsSummary || [];

  let totalRight = 0, totalWrong = 0, totalUnattempted = 0;
  resultData.sections.forEach(s => {
    totalRight += s.correct;
    totalWrong += s.wrong;
    totalUnattempted += s.unattempted;
  });

  const selectedSecObj = activeSecTab !== 'ALL'
    ? resultData.sections.find(s => s.name === activeSecTab || s.name.trim().toLowerCase() === activeSecTab.trim().toLowerCase())
    : null;

  const currentSecQuestions = activeSecTab === 'ALL'
    ? allQuestions
    : allQuestions.filter(q => (q.section || '').trim().toLowerCase() === activeSecTab.trim().toLowerCase());

  const pillTotalCount = activeSecTab === 'ALL'
    ? allQuestions.length
    : (selectedSecObj ? selectedSecObj.total : currentSecQuestions.length);

  const pillCorrectCount = activeSecTab === 'ALL'
    ? totalRight
    : (selectedSecObj ? selectedSecObj.correct : currentSecQuestions.filter(q => q.status === 'Correct').length);

  const pillWrongCount = activeSecTab === 'ALL'
    ? totalWrong
    : (selectedSecObj ? selectedSecObj.wrong : currentSecQuestions.filter(q => q.status === 'Wrong').length);

  const pillUnattemptedCount = activeSecTab === 'ALL'
    ? totalUnattempted
    : (selectedSecObj ? selectedSecObj.unattempted : currentSecQuestions.filter(q => q.status === 'Unattempted').length);

  const pillBonusCount = activeSecTab === 'ALL'
    ? (resultData.bonusCount || allQuestions.filter(q => q.status === 'Discarded' || q.status === 'Bonus').length)
    : (selectedSecObj ? (selectedSecObj.bonus || 0) : currentSecQuestions.filter(q => q.status === 'Discarded' || q.status === 'Bonus').length);

  const filteredQuestions = currentSecQuestions.filter(q => {
    if (activeStatusFilter === 'ALL') return true;
    if (activeStatusFilter === 'Discarded') return q.status === 'Discarded' || q.status === 'Bonus' || q.right_option === 'Benefit to All';
    return q.status === activeStatusFilter;
  });

  const activeCbtQuestion = filteredQuestions.find(q => q.q_no === activeQNo) || filteredQuestions[0] || allQuestions.find(q => q.q_no === activeQNo) || allQuestions[0] || null;
  const cbtList = filteredQuestions.length > 0 ? filteredQuestions : allQuestions;
  const currentNavIdx = activeCbtQuestion ? cbtList.findIndex(q => q.q_no === activeCbtQuestion.q_no) : -1;

  const candidateName = resultData.candidateName || resultData.infoRows?.find(r => /name|candidate/i.test(r.label))?.value || 'Verified Candidate';
  const rollNumber = resultData.rollNo || resultData.infoRows?.find(r => /roll|registration|id/i.test(r.label))?.value || '';

  return (
    <main>
      <style>{`
        .review-img-fluid img {
          max-width: 100% !important;
          height: auto !important;
          display: block !important;
          margin: 6px 0 !important;
          border-radius: 4px !important;
        }
        .review-img-fluid table {
          max-width: 100% !important;
          overflow-x: auto !important;
          display: block !important;
        }
        .palette-grid-scroll::-webkit-scrollbar {
          width: 5px;
        }
        .palette-grid-scroll::-webkit-scrollbar-track {
          background: #f1f5f9;
          border-radius: 4px;
        }
        .palette-grid-scroll::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 4px;
        }
        .palette-grid-scroll::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
        @keyframes slideInRight {
          from {
            transform: translateX(100%);
          }
          to {
            transform: translateX(0);
          }
        }
        @media (max-width: 900px) {
          .review-right-sidebar {
            display: none !important;
          }
          .mobile-palette-toggle-btn {
            display: inline-flex !important;
          }
        }
        @media (min-width: 901px) {
          body:not(.is-mobile-device) .mobile-palette-float-btn,
          body:not(.is-mobile-device) .mobile-palette-toggle-btn {
            display: none !important;
          }
          body.is-mobile-device .review-right-sidebar {
            display: none !important;
          }
          body.is-mobile-device .mobile-palette-toggle-btn {
            display: inline-flex !important;
          }
          body.is-mobile-device .mobile-palette-float-btn {
            display: flex !important;
          }
        }
        body.is-mobile-device .review-right-sidebar {
          display: none !important;
        }
        body.is-mobile-device .mobile-palette-toggle-btn {
          display: inline-flex !important;
        }
        body.is-mobile-device .mobile-palette-float-btn {
          display: none !important;
        }
        body.is-mobile-device .desktop-fullscreen-btn,
        body.is-mobile-device .candidate-top-summary,
        body.is-mobile-device .desktop-section-tabs {
          display: none !important;
        }
        body.is-mobile-device .mobile-section-dropdown-container {
          display: flex !important;
        }
        .cbt-option-item {
          display: flex;
          flex-direction: row;
          justify-content: space-between;
          align-items: flex-start;
          gap: 10px;
        }
        body.is-mobile-device .cbt-option-item {
          flex-direction: column !important;
          align-items: flex-start !important;
          gap: 4px !important;
        }
        body.is-mobile-device .cbt-option-item .cbt-option-badge-wrapper {
          padding-left: 26px !important;
          margin-top: 3px !important;
          margin-left: 0 !important;
          width: 100% !important;
          box-sizing: border-box !important;
        }
        body.is-mobile-device .cbt-option-item.list-option-item .cbt-option-badge-wrapper {
          padding-left: 16px !important;
        }
        @media (max-width: 768px) {
          .desktop-section-tabs {
            display: none !important;
          }
          .mobile-section-dropdown-container {
            display: flex !important;
          }
          .cbt-option-item {
            flex-direction: column !important;
            align-items: flex-start !important;
            gap: 4px !important;
          }
          .cbt-option-item .cbt-option-badge-wrapper {
            padding-left: 26px !important;
            margin-top: 3px !important;
            margin-left: 0 !important;
            width: 100% !important;
            box-sizing: border-box !important;
          }
          .cbt-option-item.list-option-item .cbt-option-badge-wrapper {
            padding-left: 16px !important;
          }
        }
        .section-tabs-scroll::-webkit-scrollbar {
          display: none;
        }
        html.cbt-fullscreen-active,
        body.cbt-fullscreen-active {
          position: fixed !important;
          top: 0 !important;
          left: 0 !important;
          right: 0 !important;
          bottom: 0 !important;
          width: 100% !important;
          width: 100vw !important;
          height: 100% !important;
          height: 100dvh !important;
          max-height: 100dvh !important;
          overflow: hidden !important;
          overscroll-behavior: none !important;
          touch-action: none !important;
          margin: 0 !important;
          padding: 0 !important;
        }
        body.cbt-fullscreen-active .cbt-fullscreen-root {
          position: fixed !important;
          top: 0 !important;
          left: 0 !important;
          right: 0 !important;
          bottom: 0 !important;
          width: 100vw !important;
          height: 100vh !important;
          height: 100dvh !important;
          max-height: 100vh !important;
          max-height: 100dvh !important;
          overflow: hidden !important;
          padding: 0 !important;
          margin: 0 !important;
          box-sizing: border-box !important;
          z-index: 9999 !important;
          background-color: #ffffff !important;
        }
        body.cbt-fullscreen-active #navbar,
        body.cbt-fullscreen-active header.navbar,
        body.cbt-fullscreen-active footer,
        body.cbt-fullscreen-active .bottom-nav,
        :fullscreen #navbar,
        :fullscreen header.navbar,
        :fullscreen footer,
        :fullscreen .bottom-nav,
        :-webkit-full-screen #navbar,
        :-webkit-full-screen header.navbar,
        :-webkit-full-screen footer,
        :-webkit-full-screen .bottom-nav,
        body.cbt-fullscreen-active .cbt-adslot {
          display: none !important;
        }
        .cbt-fullscreen-root:fullscreen,
        .cbt-fullscreen-root:-webkit-full-screen {
          background-color: #ffffff !important;
          width: 100vw !important;
          height: 100vh !important;
          max-height: 100vh !important;
          overflow: hidden !important;
          padding: 0 !important;
          margin: 0 !important;
          box-sizing: border-box !important;
        }
        .cbt-question-scroll {
          overscroll-behavior: contain !important;
          -webkit-overflow-scrolling: touch !important;
        }
        body.cbt-fullscreen-active .cbt-question-scroll {
          touch-action: pan-y !important;
        }
        .palette-grid-scroll {
          overscroll-behavior: contain !important;
          -webkit-overflow-scrolling: touch !important;
          touch-action: pan-y !important;
        }
        .section-tabs-scroll {
          overscroll-behavior: contain !important;
          -webkit-overflow-scrolling: touch !important;
          touch-action: pan-x !important;
        }
        .cbt-question-scroll::-webkit-scrollbar {
          width: 6px;
        }
        .cbt-question-scroll::-webkit-scrollbar-track {
          background: #f8fafc;
        }
        .cbt-question-scroll::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 4px;
        }
        .cbt-question-scroll::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
        .cbt-adslot.cbt-adslot-review-top {
          margin: 0 auto 16px !important;
          padding: 0 !important;
          max-width: 100%;
        }
        .cbt-adslot.cbt-adslot-review-top .cbt-adslot-box {
          min-height: 90px;
        }
        .cbt-adslot.cbt-adslot-review-sidebar {
          margin: 0 !important;
          padding: 0 !important;
          width: 100%;
        }
        .cbt-adslot.cbt-adslot-review-infeed {
          margin: 4px 0 !important;
          padding: 0 !important;
        }
      `}</style>
      <div
        ref={fullscreenContainerRef}
        className={`result-main ${isFullscreen ? 'cbt-fullscreen-root' : ''}`}
        style={{
          maxWidth: isFullscreen ? '100vw' : '1280px',
          margin: isFullscreen ? 0 : '0 auto',
          padding: isFullscreen ? 0 : '16px',
          transition: 'all 0.2s ease',
          background: isFullscreen ? '#ffffff' : 'transparent',
          height: isFullscreen ? '100dvh' : 'auto',
          maxHeight: isFullscreen ? '100dvh' : 'none',
          overflow: isFullscreen ? 'hidden' : 'visible',
          boxSizing: 'border-box',
          width: isFullscreen ? '100vw' : 'auto'
        }}
      >

        {/* Top Horizontal AdSense Banner (Desktop normal mode only) */}
        {!isFullscreen && (
          <AdSlot placement="review_top" format="horizontal" className="cbt-adslot-review-top" />
        )}

        {/* 2-Column Responsive Layout with Right Sidebar (Unified single container in fullscreen) */}
        <div style={{
          display: 'flex',
          gap: isFullscreen ? 0 : '20px',
          alignItems: isFullscreen ? 'stretch' : 'flex-start',
          flexWrap: isFullscreen ? 'nowrap' : 'wrap',
          background: isFullscreen ? '#ffffff' : 'transparent',
          border: 'none',
          borderRadius: 0,
          overflow: isFullscreen ? 'hidden' : 'visible',
          boxShadow: 'none',
          height: isFullscreen ? '100%' : 'auto',
          maxHeight: isFullscreen ? '100%' : 'none',
          width: isFullscreen ? '100vw' : '100%',
          boxSizing: 'border-box'
        }}>

          {/* LEFT MAIN CONTENT COLUMN (Header Banner + Controls + Questions) */}
          <div style={{
            flex: isFullscreen ? '1 1 0%' : '1 1 680px',
            minWidth: 0,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: isFullscreen ? 0 : '16px',
            height: isFullscreen ? '100%' : 'auto',
            maxHeight: isFullscreen ? '100%' : 'none',
            overflow: 'hidden'
          }}>

            {/* Question Breakdown & Header Container */}
            <div
              ref={breakdownRef}
              id="question-breakdown-section"
              style={{
                padding: isFullscreen ? 0 : '18px 16px',
                borderRadius: isFullscreen ? 0 : '18px',
                background: isFullscreen ? 'transparent' : '#ffffff',
                border: isFullscreen ? 'none' : '1px solid #e2e8f0',
                boxShadow: isFullscreen ? 'none' : '0 4px 16px rgba(15, 23, 42, 0.04)',
                display: 'flex',
                flexDirection: 'column',
                flex: isFullscreen ? '1 1 0%' : 'none',
                height: isFullscreen ? '100%' : 'auto',
                maxHeight: isFullscreen ? '100%' : 'none',
                minHeight: 0,
                overflow: 'hidden'
              }}
            >
              
              {/* Exam Logo / Title Banner (Centered & Full Width Display) */}
              <div style={{
                marginBottom: isFullscreen ? 0 : '16px',
                padding: isFullscreen ? '4px 12px' : '0 0 14px 0',
                borderBottom: '1px solid #f1f5f9',
                textAlign: 'center',
                flexShrink: 0,
                background: isFullscreen ? '#f8fafc' : 'transparent'
              }}>
                {resultData.headerImgUrl ? (
                  <div style={{ width: '100%', textAlign: 'center' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resultData.headerImgUrl}
                      alt="Exam Header Logo"
                      className="exam-logo"
                      style={{
                        width: '100%',
                        maxWidth: '100%',
                        maxHeight: isFullscreen ? (isMobile ? '40px' : '75px') : '120px',
                        objectFit: 'contain',
                        display: 'block',
                        margin: '0 auto'
                      }}
                    />
                  </div>
                ) : resultData.headerBannerText ? (
                  <h1 className="exam-name-title" style={{ margin: 0, fontSize: '1.25rem', color: '#0f172a', textAlign: 'center' }}>
                    {resultData.headerBannerText}
                  </h1>
                ) : (
                  resultData.examName && (
                    <h1 className="exam-name-title" style={{ margin: 0, fontSize: '1.25rem', color: '#0f172a', textAlign: 'center' }}>
                      {resultData.examName}
                    </h1>
                  )
                )}
              </div>

              {/* Candidate Info Summary Header (Visible at Top on Mobile & Print, hidden in fullscreen) */}
              {!isFullscreen && (
                <div className="candidate-top-summary" style={{
                  marginBottom: '14px',
                  padding: '10px 12px',
                  background: '#f8fafc',
                  border: '1px solid #cbd5e1',
                  borderRadius: '10px',
                  fontSize: '0.78rem'
                }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '6px 12px', fontSize: '9pt' }}>
                    <div><strong>Candidate:</strong> {candidateName}</div>
                    {rollNumber && <div><strong>Roll No:</strong> <span style={{ fontFamily: 'monospace', color: '#0044cc', fontWeight: 800 }}>{rollNumber}</span></div>}
                    {resultData.testDate && <div><strong>Date:</strong> {resultData.testDate}</div>}
                    {resultData.testTime && <div><strong>Time:</strong> {resultData.testTime}</div>}
                    {formData?.category && <div><strong>Category:</strong> {formData.category}</div>}
                    {formData?.state && <div><strong>State:</strong> {formData.state}</div>}
                  </div>
                </div>
              )}





              {/* Dynamic Section Selector Tabs (Shown in List View, hidden in CBT mode & print) */}
              {viewMode !== 'CBT' && (
                <div className="no-print" style={{
                  display: 'flex',
                  flexWrap: 'nowrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  marginBottom: '14px',
                  padding: isFullscreen ? '0 16px' : 0,
                  flexShrink: 0,
                  width: '100%',
                  boxSizing: 'border-box'
                }}>
                  {/* Mobile Section Dropdown in List View */}
                  <div className="mobile-section-dropdown-container" style={{
                    display: isMobile ? 'flex' : 'none',
                    alignItems: 'center',
                    gap: '8px',
                    flex: 1,
                    minWidth: 0
                  }}>
                    <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#4338ca', whiteSpace: 'nowrap', flexShrink: 0 }}>Section:</span>
                    <select
                      value={activeSecTab}
                      onChange={(e) => handleSecTabChange(e.target.value, e)}
                      style={{
                        background: '#ffffff',
                        color: '#4338ca',
                        border: '1.5px solid #4338ca',
                        borderRadius: '6px',
                        padding: '5px 8px',
                        fontSize: '0.76rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                        flex: 1,
                        minWidth: 0,
                        outline: 'none',
                        boxShadow: '0 1px 3px rgba(67, 56, 202, 0.12)'
                      }}
                    >
                      <option value="ALL">All Sections ({allQuestions.length})</option>
                      {resultData.sections && resultData.sections.map(sec => (
                        <option key={sec.name} value={sec.name}>
                          {sec.name} ({sec.total})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Desktop Section Tabs in List View */}
                  <div className="desktop-section-tabs section-tabs-scroll" style={{
                    display: isMobile ? 'none' : 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    overflowX: 'auto',
                    flexWrap: 'nowrap',
                    flex: '1 1 auto',
                    minWidth: 0,
                    scrollbarWidth: 'none',
                    WebkitOverflowScrolling: 'touch',
                    paddingBottom: '2px'
                  }}>
                    <button
                      type="button"
                      onClick={(e) => handleSecTabChange('ALL', e)}
                      style={{
                        padding: '5px 12px',
                        borderRadius: '10px',
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        border: activeSecTab === 'ALL' ? '1px solid #4338ca' : '1px solid #e2e8f0',
                        background: activeSecTab === 'ALL' ? 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)' : '#f8fafc',
                        color: activeSecTab === 'ALL' ? '#ffffff' : '#475569',
                        boxShadow: activeSecTab === 'ALL' ? '0 2px 8px rgba(99, 102, 241, 0.3)' : 'none'
                      }}
                    >
                      All Sections ({allQuestions.length})
                    </button>
                    {resultData.sections && resultData.sections.length > 1 && resultData.sections.map(sec => {
                      const isActive = activeSecTab === sec.name;
                      return (
                        <button
                          key={sec.name}
                          type="button"
                          onClick={(e) => handleSecTabChange(sec.name, e)}
                          style={{
                            padding: '5px 12px',
                            borderRadius: '10px',
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            whiteSpace: 'nowrap',
                            flexShrink: 0,
                            cursor: 'pointer',
                            transition: 'all 0.2s ease',
                            border: isActive ? '1px solid #4338ca' : '1px solid #e2e8f0',
                            background: isActive ? 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)' : '#f8fafc',
                            color: isActive ? '#ffffff' : '#475569',
                            boxShadow: isActive ? '0 2px 8px rgba(99, 102, 241, 0.3)' : 'none'
                          }}
                        >
                          {sec.name} ({sec.total})
                        </button>
                      );
                    })}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                    <button
                      type="button"
                      onClick={() => setShowMobilePalette(true)}
                      className="mobile-palette-toggle-btn"
                      title="Question Palette"
                      style={{
                        display: 'none',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '34px',
                        height: '34px',
                        padding: 0,
                        borderRadius: '6px',
                        fontSize: '1.15rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                        border: '1px solid #003366',
                        background: '#004080',
                        color: '#ffffff',
                        boxShadow: '0 2px 6px rgba(0, 64, 128, 0.25)',
                        lineHeight: 1,
                        flexShrink: 0
                      }}
                    >
                      ☰
                    </button>
                  </div>
                </div>
              )}

              {/* CBT Exam Simulator Canvas (Active when in CBT View) */}
              {viewMode === 'CBT' && (
                <div
                  id="cbt-question-canvas"
                  className="no-print"
                  style={{
                    background: '#ffffff',
                    border: isFullscreen ? 'none' : '1.5px solid #cbd5e1',
                    borderRadius: isFullscreen ? 0 : '8px',
                    boxShadow: isFullscreen ? 'none' : '0 4px 20px rgba(0, 51, 102, 0.08)',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    marginBottom: isFullscreen ? 0 : '16px',
                    flex: isFullscreen ? '1 1 0%' : 'none',
                    height: isFullscreen ? '100%' : 'auto',
                    minHeight: 0
                  }}
                >


                  {/* DigiALM Section Ribbon & Sub-Header (Always visible in CBT View) */}
                  <div style={{
                    background: '#e9edf2',
                    borderBottom: '2px solid #cbd5e1',
                    padding: '8px 16px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'nowrap',
                    gap: '8px',
                    flexShrink: 0,
                    width: '100%',
                    boxSizing: 'border-box'
                  }}>
                    {/* Mobile Section Dropdown: Fits cleanly on single screen with zero horizontal scroll */}
                    <div className="mobile-section-dropdown-container" style={{
                      display: isMobile ? 'flex' : 'none',
                      alignItems: 'center',
                      gap: '8px',
                      flex: 1,
                      minWidth: 0
                    }}>
                      <span style={{
                        fontSize: '0.74rem',
                        fontWeight: 800,
                        color: '#004080',
                        whiteSpace: 'nowrap',
                        flexShrink: 0
                      }}>
                        Section:
                      </span>
                      <select
                        value={activeSecTab}
                        onChange={(e) => handleSecTabChange(e.target.value, e)}
                        style={{
                          background: '#ffffff',
                          color: '#004080',
                          border: '1.5px solid #004080',
                          borderRadius: '4px',
                          padding: '5px 8px',
                          fontSize: '0.76rem',
                          fontWeight: 800,
                          cursor: 'pointer',
                          flex: 1,
                          minWidth: 0,
                          outline: 'none',
                          boxShadow: '0 1px 3px rgba(0, 64, 128, 0.12)'
                        }}
                      >
                        <option value="ALL">All Sections ({allQuestions.length})</option>
                        {resultData.sections && resultData.sections.map(sec => (
                          <option key={sec.name} value={sec.name}>
                            {sec.name} ({sec.total})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Desktop Section Tabs: Shown on desktop/laptops in authentic DigiALM button style */}
                    <div className="desktop-section-tabs section-tabs-scroll" style={{
                      display: isMobile ? 'none' : 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      overflowX: 'auto',
                      flexWrap: 'nowrap',
                      flex: '1 1 auto',
                      minWidth: 0,
                      scrollbarWidth: 'none',
                      WebkitOverflowScrolling: 'touch',
                      paddingBottom: '2px'
                    }}>
                      <button
                        type="button"
                        onClick={(e) => handleSecTabChange('ALL', e)}
                        style={{
                          padding: '5px 12px',
                          borderRadius: '4px',
                          fontSize: '0.74rem',
                          fontWeight: 800,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                          flexShrink: 0,
                          border: activeSecTab === 'ALL' ? '1px solid #003366' : '1px solid #cbd5e1',
                          background: activeSecTab === 'ALL' ? '#004080' : '#ffffff',
                          color: activeSecTab === 'ALL' ? '#ffffff' : '#334155',
                          boxShadow: activeSecTab === 'ALL' ? '0 2px 4px rgba(0, 64, 128, 0.25)' : 'none',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        All Sections {activeSecTab === 'ALL' ? '▾' : ''} ({allQuestions.length})
                      </button>
                      {resultData.sections && resultData.sections.map(sec => {
                        const isActive = activeSecTab === sec.name;
                        return (
                          <button
                            key={sec.name}
                            type="button"
                            onClick={(e) => handleSecTabChange(sec.name, e)}
                            style={{
                              padding: '5px 12px',
                              borderRadius: '4px',
                              fontSize: '0.74rem',
                              fontWeight: 800,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                              flexShrink: 0,
                              border: isActive ? '1px solid #003366' : '1px solid #cbd5e1',
                              background: isActive ? '#004080' : '#ffffff',
                              color: isActive ? '#ffffff' : '#334155',
                              boxShadow: isActive ? '0 2px 4px rgba(0, 64, 128, 0.25)' : 'none',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            {sec.name} {isActive ? '▾' : ''} ({sec.total})
                          </button>
                        );
                      })}
                    </div>

                    {/* Right: Mobile Palette Menu Button & Fullscreen Toggle Button */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                      <button
                        type="button"
                        onClick={() => setShowMobilePalette(true)}
                        className="mobile-palette-toggle-btn"
                        title="Question Palette"
                        style={{
                          display: 'none',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: '34px',
                          height: '34px',
                          padding: 0,
                          borderRadius: '4px',
                          fontSize: '1.15rem',
                          fontWeight: 800,
                          cursor: 'pointer',
                          border: '1px solid #003366',
                          background: '#004080',
                          color: '#ffffff',
                          boxShadow: '0 1px 3px rgba(0, 64, 128, 0.25)',
                          transition: 'all 0.15s ease',
                          lineHeight: 1,
                          flexShrink: 0
                        }}
                      >
                        ☰
                      </button>

                      {!isMobile && (
                        <button
                          type="button"
                          onClick={toggleFullscreen}
                          className="desktop-fullscreen-btn"
                          title={isFullscreen ? "Exit Full Screen" : "Enter Full Screen CBT View"}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '5px 12px',
                            borderRadius: '4px',
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                            border: isFullscreen ? '1px solid #003366' : '1px solid #cbd5e1',
                            background: isFullscreen ? '#004080' : '#ffffff',
                            color: isFullscreen ? '#ffffff' : '#334155',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                            {isFullscreen ? (
                              <path strokeLinecap="round" strokeLinejoin="round" d="M9 9L4 4m0 0v4m0-4h4m6 6l5-5m0 0v4m0-4h-4M9 15l-5 5m0 0v-4m0 4h4m6-6l5 5m0 0v-4m0 4h-4" />
                            ) : (
                              <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-5h-4m4 0v4m0-4l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                            )}
                          </svg>
                          <span>{isFullscreen ? '🗗 Exit Full Screen' : '⛶ Full Screen'}</span>
                        </button>
                      )}
                    </div>

                  </div>

                  {/* CBT Canvas Body: Clean Empty State if 0 matching questions, or active question display */}
                  {filteredQuestions.length === 0 ? (
                    <div style={{
                      padding: '40px 20px',
                      textAlign: 'center',
                      background: '#ffffff',
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      minHeight: isFullscreen ? 'auto' : '300px'
                    }}>
                      <div style={{ fontSize: '2.4rem', marginBottom: '8px' }}>
                        {activeStatusFilter === 'Wrong' ? '🎉' : activeStatusFilter === 'Unattempted' ? '⚡' : '📝'}
                      </div>
                      <h3 style={{ fontSize: '0.96rem', fontWeight: 900, color: '#0f172a', margin: '0 0 4px 0' }}>
                        {activeStatusFilter === 'Wrong' ? 'No Wrong Answers Found!' :
                         activeStatusFilter === 'Unattempted' ? 'No Unattempted Questions!' :
                         activeStatusFilter === 'Correct' ? 'No Correct Answers Found' :
                         'No Questions Found'}
                      </h3>
                      <p style={{ fontSize: '0.78rem', color: '#64748b', margin: '0 0 16px 0', maxWidth: '440px', lineHeight: 1.5 }}>
                        {activeStatusFilter === 'Wrong' ? 'Excellent! You answered all questions correctly in this selection.' :
                         activeStatusFilter === 'Unattempted' ? 'Great effort! You attempted every question in this selection.' :
                         'Select another filter or section tab above to view questions.'}
                      </p>
                      <button
                        type="button"
                        onClick={(e) => handleStatusFilterChange('ALL', e)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '7px 16px',
                          borderRadius: '4px',
                          fontSize: '0.74rem',
                          fontWeight: 800,
                          cursor: 'pointer',
                          border: '1px solid #004080',
                          background: '#004080',
                          color: '#ffffff',
                          boxShadow: '0 2px 4px rgba(0, 64, 128, 0.2)',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        Show All Questions in {activeSecTab === 'ALL' ? 'All Sections' : activeSecTab} ({currentSecQuestions.length})
                      </button>
                    </div>
                  ) : activeCbtQuestion ? (
                    <>
                      {/* Question Sub-Header Strip */}
                      <div style={{
                        padding: '8px 18px',
                        background: '#f8fafc',
                        borderBottom: '1.5px solid #e2e8f0',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '6px',
                        flexShrink: 0
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontWeight: 900, fontSize: '0.94rem', color: '#004080' }}>
                            Question No. {activeCbtQuestion.q_no}
                          </span>
                          {activeCbtQuestion.section && (
                            <span style={{
                              fontSize: '0.7rem',
                              background: '#e2e8f0',
                              color: '#334155',
                              padding: '2px 8px',
                              borderRadius: '4px',
                              fontWeight: 700
                            }}>
                              {activeCbtQuestion.section}
                            </span>
                          )}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700 }}>
                            Question {currentNavIdx + 1} of {cbtList.length}
                          </span>
                          {(() => {
                            const isCorrect = activeCbtQuestion.status === 'Correct';
                            const isWrong = activeCbtQuestion.status === 'Wrong';
                            const isBonus = activeCbtQuestion.status === 'Discarded' || activeCbtQuestion.status === 'Bonus' || activeCbtQuestion.right_option === 'Benefit to All';
                            return (
                              <span style={{
                                fontSize: '0.7rem',
                                fontWeight: 800,
                                padding: '2px 8px',
                                borderRadius: '4px',
                                background: isCorrect ? '#16a34a' : isWrong ? '#dc2626' : isBonus ? '#9333ea' : '#94a3b8',
                                color: '#ffffff'
                              }}>
                                {isCorrect ? `Correct (+${rightVal})` : isWrong ? `Wrong (-${wrongVal})` : isBonus ? `Bonus (+${rightVal})` : 'Not Attempted'}
                              </span>
                            );
                          })()}
                        </div>
                      </div>

                      {/* Question Content */}
                      <div
                        className="cbt-question-scroll"
                        style={{
                          padding: '18px 20px',
                          width: '100%',
                          boxSizing: 'border-box',
                          flex: isFullscreen ? '1 1 0%' : 'none',
                          minHeight: 0,
                          overflowY: isFullscreen ? 'auto' : 'visible'
                        }}
                      >
                        {/* Question Stem & Options */}
                        <div style={{ width: '100%' }}>
                          {/* Question Text / Image / HTML */}
                          <div style={{
                            fontSize: '0.92rem',
                            color: '#0f172a',
                            fontWeight: 600,
                            lineHeight: 1.6,
                            wordBreak: 'break-word',
                            overflowWrap: 'break-word',
                            marginBottom: '16px'
                          }}>
                            {activeCbtQuestion.question_html ? (
                              <div className="review-img-fluid" style={{ maxWidth: '100%', wordBreak: 'break-word', overflowWrap: 'break-word' }} dangerouslySetInnerHTML={{ __html: activeCbtQuestion.question_html }} />
                            ) : activeCbtQuestion.question_image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={activeCbtQuestion.question_image} alt={`Question ${activeCbtQuestion.q_no}`} style={{ maxWidth: '100%', height: 'auto', borderRadius: '6px', display: 'block' }} />
                            ) : (
                              <div style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}>{activeCbtQuestion.question_text}</div>
                            )}
                          </div>

                          {/* Options List */}
                          {activeCbtQuestion.options && activeCbtQuestion.options.length > 0 && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                              <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                Options / Choices:
                              </div>
                              {activeCbtQuestion.options.map(opt => {
                                const isBonus = activeCbtQuestion.status === 'Discarded' || activeCbtQuestion.status === 'Bonus' || activeCbtQuestion.right_option === 'Benefit to All';
                                const isOptRight = !isBonus && opt.is_correct;
                                const chosenLetter = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'][opt.option_no - 1] || '';
                                const isOptChosen = (activeCbtQuestion.chosen_option_id && opt.option_id && activeCbtQuestion.chosen_option_id === opt.option_id) || 
                                                   (activeCbtQuestion.chosen_option && String(activeCbtQuestion.chosen_option).trim().toLowerCase() === String(opt.option_no).trim().toLowerCase()) ||
                                                   (activeCbtQuestion.chosen_option && chosenLetter && String(activeCbtQuestion.chosen_option).trim().toUpperCase() === chosenLetter);

                                let bg = '#ffffff';
                                let border = '1.5px solid #e2e8f0';
                                let color = '#334155';
                                let badgeText = '';

                                if (!isBonus) {
                                  if (isOptRight && isOptChosen) {
                                    bg = '#ecfdf5';
                                    border = '2px solid #16a34a';
                                    color = '#14532d';
                                    badgeText = '✔ Correct & Chosen by You';
                                  } else if (isOptRight) {
                                    bg = '#f0fdf4';
                                    border = '2px solid #16a34a';
                                    color = '#14532d';
                                    badgeText = '✔ Official Correct Option';
                                  } else if (isOptChosen) {
                                    bg = '#fef2f2';
                                    border = '2px solid #dc2626';
                                    color = '#7f1d1d';
                                    badgeText = '✖ Your Option (Incorrect)';
                                  }
                                }

                                const cleanOptHtml = opt.option_html ? opt.option_html.replace(new RegExp(`^(\\s*(?:<[^>]+>\\s*)*)${opt.option_no}[\\.\\)]\\s*`, 'i'), '$1') : '';
                                const cleanOptText = opt.option_text ? opt.option_text.replace(new RegExp(`^(\\s*)${opt.option_no}[\\.\\)]\\s*`, 'i'), '$1') : '';

                                return (
                                  <div
                                    key={opt.option_no}
                                    className="cbt-option-item"
                                    style={{
                                      padding: '10px 14px',
                                      borderRadius: '6px',
                                      background: bg,
                                      border: border,
                                      color: color,
                                      fontSize: '0.84rem',
                                      display: 'flex',
                                      flexDirection: isMobile ? 'column' : 'row',
                                      justifyContent: 'space-between',
                                      alignItems: 'flex-start',
                                      width: '100%',
                                      boxSizing: 'border-box',
                                      overflow: 'hidden',
                                      gap: isMobile ? '4px' : '10px',
                                      transition: 'all 0.15s ease'
                                    }}
                                  >
                                    <div style={{ flex: 1, width: '100%', minWidth: 0, display: 'flex', alignItems: 'flex-start', gap: '8px', wordBreak: 'break-word', overflowWrap: 'break-word' }}>
                                      {/* DigiALM Style Radio Button */}
                                      <span style={{
                                        width: '18px',
                                        height: '18px',
                                        borderRadius: '50%',
                                        border: isOptChosen ? '5px solid #004080' : '2px solid #94a3b8',
                                        background: '#ffffff',
                                        flexShrink: 0,
                                        marginTop: '2px',
                                        display: 'inline-block'
                                      }} />
                                      <span style={{ fontWeight: 800, flexShrink: 0, marginTop: '1px' }}>{opt.option_no}.</span>
                                      {cleanOptHtml ? (
                                        <div className="review-img-fluid" style={{ flex: 1, minWidth: 0, maxWidth: '100%', wordBreak: 'break-word', overflowWrap: 'break-word' }} dangerouslySetInnerHTML={{ __html: cleanOptHtml }} />
                                      ) : opt.option_image ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img src={opt.option_image} alt={`Option ${opt.option_no}`} style={{ maxWidth: '100%', height: 'auto', maxHeight: '160px', objectFit: 'contain', display: 'block', borderRadius: '4px' }} />
                                      ) : (
                                        <span style={{ wordBreak: 'break-word', overflowWrap: 'break-word', flex: 1, minWidth: 0, paddingTop: '1px' }}>{cleanOptText}</span>
                                      )}
                                    </div>
                                    {badgeText && (
                                      <div className="cbt-option-badge-wrapper" style={{
                                        paddingLeft: isMobile ? '26px' : '0',
                                        marginTop: isMobile ? '3px' : '2px',
                                        marginLeft: isMobile ? '0' : '6px',
                                        flexShrink: 0
                                      }}>
                                        <span style={{
                                          fontSize: '0.7rem',
                                          fontWeight: 900,
                                          padding: '2px 8px',
                                          borderRadius: '4px',
                                          background: isOptRight ? '#16a34a' : '#dc2626',
                                          color: '#ffffff',
                                          whiteSpace: 'nowrap',
                                          display: 'inline-block'
                                        }}>
                                          {badgeText}
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* DigiALM Bottom Action Bar (Fixed at Bottom) */}
                      <div style={{
                        background: '#e9edf2',
                        borderTop: '2px solid #cbd5e1',
                        padding: isFullscreen ? '10px 18px calc(12px + env(safe-area-inset-bottom, 0px)) 18px' : '10px 18px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        flexShrink: 0,
                        zIndex: 20
                      }}>
                        {/* Left: Previous Button */}
                        <div>
                          <button
                            type="button"
                            disabled={currentNavIdx <= 0}
                            onClick={() => {
                              if (currentNavIdx > 0) {
                                jumpToQuestion(cbtList[currentNavIdx - 1].q_no);
                              }
                            }}
                            title="Previous Question"
                            style={{
                              padding: '7px 18px',
                              borderRadius: '4px',
                              fontSize: '0.76rem',
                              fontWeight: 700,
                              border: '1px solid #cbd5e1',
                              background: currentNavIdx <= 0 ? '#f1f5f9' : '#ffffff',
                              color: currentNavIdx <= 0 ? '#94a3b8' : '#0f172a',
                              cursor: currentNavIdx <= 0 ? 'not-allowed' : 'pointer',
                              boxShadow: currentNavIdx <= 0 ? 'none' : '0 1px 3px rgba(0,0,0,0.05)',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            Previous
                          </button>
                        </div>

                        {/* Right: Next */}
                        <div>
                          <button
                            type="button"
                            disabled={currentNavIdx >= cbtList.length - 1}
                            onClick={() => {
                              if (currentNavIdx < cbtList.length - 1) {
                                jumpToQuestion(cbtList[currentNavIdx + 1].q_no);
                              }
                            }}
                            title="Next Question"
                            style={{
                              padding: '7px 20px',
                              borderRadius: '4px',
                              fontSize: '0.76rem',
                              fontWeight: 800,
                              border: 'none',
                              background: currentNavIdx >= cbtList.length - 1 ? '#94a3b8' : '#16a34a',
                              color: '#ffffff',
                              cursor: currentNavIdx >= cbtList.length - 1 ? 'not-allowed' : 'pointer',
                              boxShadow: currentNavIdx >= cbtList.length - 1 ? 'none' : '0 2px 6px rgba(22, 163, 74, 0.3)',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            Next
                          </button>
                        </div>
                      </div>
                    </>
                  ) : null}
                </div>
              )}

              {/* LIST View Empty State */}
              {viewMode === 'LIST' && filteredQuestions.length === 0 && (
                <div style={{
                  textAlign: 'center',
                  padding: '36px 20px',
                  background: '#f8fafc',
                  border: '1.5px dashed #cbd5e1',
                  borderRadius: '16px',
                  margin: '10px 0'
                }}>
                  <div style={{ fontSize: '2.2rem', marginBottom: '8px' }}>
                    {activeStatusFilter === 'Wrong' ? '🎉' : activeStatusFilter === 'Unattempted' ? '⚡' : '📝'}
                  </div>
                  <h3 style={{ fontSize: '0.96rem', fontWeight: 900, color: '#0f172a', margin: '0 0 4px 0' }}>
                    {activeStatusFilter === 'Wrong' ? 'No Wrong Answers Found!' :
                     activeStatusFilter === 'Unattempted' ? 'No Unattempted Questions!' :
                     activeStatusFilter === 'Correct' ? 'No Correct Answers Found' :
                     'No Questions Found'}
                  </h3>
                  <p style={{ fontSize: '0.78rem', color: '#64748b', margin: '0 0 14px 0' }}>
                    {activeStatusFilter === 'Wrong' ? 'Excellent! You answered all questions correctly in this selection.' :
                     activeStatusFilter === 'Unattempted' ? 'Great effort! You attempted every question in this selection.' :
                     'Select another filter or section tab above to view questions.'}
                  </p>
                  <button
                    type="button"
                    onClick={(e) => handleStatusFilterChange('ALL', e)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '4px',
                      fontSize: '0.74rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      border: '1px solid #004080',
                      background: '#004080',
                      color: '#ffffff'
                    }}
                  >
                    Show All Questions in {activeSecTab === 'ALL' ? 'All Sections' : activeSecTab} ({currentSecQuestions.length})
                  </button>
                </div>
              )}

              {/* Question Cards List: Rendered in LIST mode on screen, and in PRINT mode always */}
              <div
                className={`cbt-question-scroll ${viewMode === 'LIST' ? '' : 'print-only'}`}
                style={{
                  display: viewMode === 'LIST' ? (filteredQuestions.length > 0 ? 'flex' : 'none') : undefined,
                  flexDirection: 'column',
                  gap: '14px',
                  flex: isFullscreen ? 1 : 'none',
                  minHeight: 0,
                  overflowY: isFullscreen ? 'auto' : 'visible',
                  padding: isFullscreen ? '0 16px 20px 16px' : 0,
                  background: 'transparent',
                  boxSizing: 'border-box'
                }}
              >
                {(viewMode === 'LIST' ? filteredQuestions : (filteredQuestions.length > 0 ? filteredQuestions : allQuestions)).map((q, idx) => {
                      const isCorrect = q.status === 'Correct';
                      const isWrong = q.status === 'Wrong';
                      const isBonus = q.status === 'Discarded' || q.status === 'Bonus' || q.right_option === 'Benefit to All';

                      return (
                        <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                        <div
                          id={`q-card-${q.q_no}`}
                          style={{
                            borderRadius: '14px',
                            border: isCorrect ? '1.5px solid #a7f3d0' : isWrong ? '1.5px solid #fecaca' : isBonus ? '1.5px solid #d8b4fe' : '1px solid #e2e8f0',
                            background: isCorrect ? '#f0fdf4' : isWrong ? '#fef2f2' : isBonus ? '#faf5ff' : '#f8fafc',
                            padding: '14px 16px',
                            scrollMarginTop: '20px',
                            boxSizing: 'border-box',
                            overflow: 'hidden',
                            width: '100%',
                            flexShrink: 0
                          }}
                        >
                          {/* Header */}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', gap: '8px', flexWrap: 'wrap' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <span style={{ fontWeight: 900, fontSize: '0.85rem', color: '#0f172a' }}>Q.{q.q_no}</span>
                              <span style={{ fontSize: '0.68rem', background: '#e2e8f0', color: '#334155', padding: '2px 6px', borderRadius: '4px', fontWeight: 700 }}>
                                {q.section}
                              </span>
                            </div>
                            <span style={{
                              fontSize: '0.72rem', fontWeight: 900, padding: '2px 8px', borderRadius: '10px',
                              background: isCorrect ? '#10b981' : isWrong ? '#ef4444' : isBonus ? '#9333ea' : '#64748b',
                              color: '#ffffff',
                              whiteSpace: 'nowrap'
                            }}>
                              {isCorrect ? `Correct (+${rightVal})` : isWrong ? `Wrong (-${wrongVal})` : isBonus ? `Bonus (+${rightVal})` : 'Unattempted (0.0)'}
                            </span>
                          </div>

                          {/* Question Text / Image / HTML */}
                          <div style={{ fontSize: '0.88rem', color: '#1e293b', marginBottom: '12px', fontWeight: 600, lineHeight: 1.5, wordBreak: 'break-word', overflowWrap: 'break-word', maxWidth: '100%', boxSizing: 'border-box' }}>
                            {q.question_html ? (
                              <div className="review-img-fluid" style={{ maxWidth: '100%', wordBreak: 'break-word', overflowWrap: 'break-word' }} dangerouslySetInnerHTML={{ __html: q.question_html }} />
                            ) : q.question_image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={q.question_image} alt={`Question ${q.q_no}`} style={{ maxWidth: '100%', height: 'auto', borderRadius: '6px', display: 'block' }} />
                            ) : (
                              <div style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}>{q.question_text}</div>
                            )}
                          </div>

                          {/* Options List */}
                          {q.options && q.options.length > 0 && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', width: '100%' }}>
                              {q.options.map(opt => {
                                const isOptRight = !isBonus && opt.is_correct;
                                const chosenLetter = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'][opt.option_no - 1] || '';
                                const isOptChosen = (q.chosen_option_id && opt.option_id && q.chosen_option_id === opt.option_id) || 
                                                   (q.chosen_option && String(q.chosen_option).trim().toLowerCase() === String(opt.option_no).trim().toLowerCase()) ||
                                                   (q.chosen_option && chosenLetter && String(q.chosen_option).trim().toUpperCase() === chosenLetter);

                                let bg = '#ffffff';
                                let border = '1px solid #e2e8f0';
                                let color = '#334155';
                                let badgeText = '';

                                if (!isBonus) {
                                  if (isOptRight) {
                                    bg = '#d1fae5';
                                    border = '1.5px solid #10b981';
                                    color = '#065f46';
                                    badgeText = '✓ Correct Answer';
                                  }
                                  if (isOptChosen && !isOptRight) {
                                    bg = '#fee2e2';
                                    border = '1.5px solid #ef4444';
                                    color = '#991b1b';
                                    badgeText = '✗ Your Answer';
                                  }
                                }

                                const cleanOptHtml = opt.option_html ? opt.option_html.replace(new RegExp(`^(\\s*(?:<[^>]+>\\s*)*)${opt.option_no}[\\.\\)]\\s*`, 'i'), '$1') : '';
                                const cleanOptText = opt.option_text ? opt.option_text.replace(new RegExp(`^(\\s*)${opt.option_no}[\\.\\)]\\s*`, 'i'), '$1') : '';

                                return (
                                  <div
                                    key={opt.option_no}
                                    className="cbt-option-item list-option-item"
                                    style={{
                                      padding: '9px 12px',
                                      borderRadius: '8px',
                                      background: bg,
                                      border: border,
                                      color: color,
                                      fontSize: '0.82rem',
                                      display: 'flex',
                                      flexDirection: isMobile ? 'column' : 'row',
                                      justifyContent: 'space-between',
                                      alignItems: 'flex-start',
                                      width: '100%',
                                      boxSizing: 'border-box',
                                      overflow: 'hidden',
                                      gap: isMobile ? '4px' : '8px'
                                    }}
                                  >
                                    <div style={{ flex: 1, width: '100%', minWidth: 0, display: 'flex', alignItems: 'flex-start', gap: '6px', wordBreak: 'break-word', overflowWrap: 'break-word' }}>
                                      <span style={{ fontWeight: 800, flexShrink: 0, marginTop: '1px' }}>{opt.option_no}.</span>
                                      {cleanOptHtml ? (
                                        <div className="review-img-fluid" style={{ flex: 1, minWidth: 0, maxWidth: '100%', wordBreak: 'break-word', overflowWrap: 'break-word' }} dangerouslySetInnerHTML={{ __html: cleanOptHtml }} />
                                      ) : opt.option_image ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img src={opt.option_image} alt={`Option ${opt.option_no}`} style={{ maxWidth: '100%', height: 'auto', maxHeight: '140px', objectFit: 'contain', display: 'block', borderRadius: '4px' }} />
                                      ) : (
                                        <span style={{ wordBreak: 'break-word', overflowWrap: 'break-word', flex: 1, minWidth: 0 }}>{cleanOptText}</span>
                                      )}
                                    </div>
                                    {badgeText && (
                                      <div className="cbt-option-badge-wrapper" style={{
                                        paddingLeft: isMobile ? '16px' : '0',
                                        marginTop: isMobile ? '3px' : '2px',
                                        marginLeft: isMobile ? '0' : '6px',
                                        flexShrink: 0
                                      }}>
                                        <span style={{ fontSize: '0.68rem', fontWeight: 900, whiteSpace: 'nowrap', display: 'inline-block' }}>
                                          {badgeText}
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                        {viewMode === 'LIST' && !isFullscreen && idx === 7 && (
                          <AdSlot placement="review_infeed_1" format="horizontal" className="cbt-adslot-review-infeed" />
                        )}
                        {viewMode === 'LIST' && !isFullscreen && idx === 17 && (
                          <AdSlot placement="review_infeed_2" format="horizontal" className="cbt-adslot-review-infeed" />
                        )}
                        </div>
                      );
                    })}
                  </div>

            </div>

          </div>

          {/* RIGHT SIDEBAR COLUMN (Candidate Info + Integrated View Your Rank Button + Back to Scorecard) */}
          <div className="review-right-sidebar no-print" style={{
            flex: isFullscreen ? '0 0 310px' : '0 0 310px',
            width: isFullscreen ? '310px' : 'auto',
            minWidth: '280px',
            display: 'flex',
            flexDirection: 'column',
            gap: isFullscreen ? 0 : '16px',
            position: isFullscreen ? 'static' : 'sticky',
            top: isFullscreen ? 'auto' : '20px',
            borderLeft: isFullscreen ? '1.5px solid #cbd5e1' : 'none',
            background: isFullscreen ? '#ffffff' : 'transparent',
            height: isFullscreen ? '100%' : 'auto',
            overflowY: isFullscreen ? 'auto' : 'visible'
          }}>

            {/* Sidebar Card 0: 🎯 DigiALM Question Palette */}
            {allQuestions.length > 0 && (
              <div className="sidebar-palette-card" style={{
                background: '#ffffff',
                border: isFullscreen ? 'none' : '1.5px solid #cbd5e1',
                borderRadius: isFullscreen ? 0 : '8px',
                overflow: 'hidden',
                boxShadow: isFullscreen ? 'none' : '0 4px 16px rgba(0, 51, 102, 0.08)'
              }}>
                {/* Candidate Info Strip in Palette (Authentic DigiALM Top Right Card) */}
                <div style={{
                  background: 'linear-gradient(90deg, #003366 0%, #004b87 100%)',
                  color: '#ffffff',
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px'
                }}>
                  <div style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '4px',
                    background: '#ffffff',
                    color: '#003366',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.1rem',
                    fontWeight: 900,
                    flexShrink: 0
                  }}>
                    👤
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: '0.82rem', fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {candidateName}
                    </div>
                    <div style={{ fontSize: '0.68rem', opacity: 0.85 }}>
                      Roll: <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{rollNumber || 'N/A'}</span>
                    </div>
                  </div>
                </div>

                {/* DigiALM 4-Grid Legend & Marking Scheme */}
                <div style={{
                  padding: '10px 12px',
                  background: '#f8fafc',
                  borderBottom: '1px solid #e2e8f0',
                  fontSize: '0.7rem',
                  fontWeight: 700
                }}>
                  {/* Marking Scheme */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '8px',
                    padding: '4px 8px',
                    background: '#ffffff',
                    border: '1px solid #cbd5e1',
                    borderRadius: '5px',
                    fontSize: '0.72rem'
                  }}>
                    <span style={{ color: '#475569', fontWeight: 800 }}>Marking Scheme:</span>
                    <span style={{ fontWeight: 800, color: '#0f172a' }}>
                      Marking: <strong style={{ color: '#16a34a' }}>+{rightVal}</strong> | <strong style={{ color: '#dc2626' }}>-{wrongVal}</strong>
                    </span>
                  </div>

                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: '8px'
                  }}>
                  <div
                    onClick={(e) => handleStatusFilterChange(activeStatusFilter === 'Correct' ? 'ALL' : 'Correct', e)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      color: '#166534',
                      cursor: 'pointer',
                      padding: '3px 4px',
                      borderRadius: '4px',
                      background: activeStatusFilter === 'Correct' ? '#dcfce7' : 'transparent',
                      border: activeStatusFilter === 'Correct' ? '1px solid #16a34a' : '1px solid transparent',
                      transition: 'all 0.15s ease'
                    }}
                    title="Click to filter Answered (Correct) questions"
                  >
                    <span style={{ width: '20px', height: '20px', borderRadius: '3px', background: '#16a34a', color: '#ffffff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '0.68rem', flexShrink: 0 }}>
                      {pillCorrectCount}
                    </span>
                    <span>Answered (Correct)</span>
                  </div>
                  <div
                    onClick={(e) => handleStatusFilterChange(activeStatusFilter === 'Wrong' ? 'ALL' : 'Wrong', e)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      color: '#991b1b',
                      cursor: 'pointer',
                      padding: '3px 4px',
                      borderRadius: '4px',
                      background: activeStatusFilter === 'Wrong' ? '#fee2e2' : 'transparent',
                      border: activeStatusFilter === 'Wrong' ? '1px solid #dc2626' : '1px solid transparent',
                      transition: 'all 0.15s ease'
                    }}
                    title="Click to filter Not Answered (Wrong) questions"
                  >
                    <span style={{ width: '20px', height: '20px', borderRadius: '3px', background: '#dc2626', color: '#ffffff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '0.68rem', flexShrink: 0 }}>
                      {pillWrongCount}
                    </span>
                    <span>Not Answered (Wrong)</span>
                  </div>
                  <div
                    onClick={(e) => handleStatusFilterChange(activeStatusFilter === 'Unattempted' ? 'ALL' : 'Unattempted', e)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      color: '#475569',
                      cursor: 'pointer',
                      padding: '3px 4px',
                      borderRadius: '4px',
                      background: activeStatusFilter === 'Unattempted' ? '#f1f5f9' : 'transparent',
                      border: activeStatusFilter === 'Unattempted' ? '1px solid #94a3b8' : '1px solid transparent',
                      transition: 'all 0.15s ease'
                    }}
                    title="Click to filter Not Visited questions"
                  >
                    <span style={{ width: '20px', height: '20px', borderRadius: '3px', background: '#94a3b8', color: '#ffffff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '0.68rem', flexShrink: 0 }}>
                      {pillUnattemptedCount}
                    </span>
                    <span>Not Visited</span>
                  </div>
                  {pillBonusCount > 0 && (
                    <div
                      onClick={(e) => handleStatusFilterChange(activeStatusFilter === 'Discarded' ? 'ALL' : 'Discarded', e)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        color: '#6b21a8',
                        cursor: 'pointer',
                        padding: '3px 4px',
                        borderRadius: '4px',
                        background: activeStatusFilter === 'Discarded' ? '#f3e8ff' : 'transparent',
                        border: activeStatusFilter === 'Discarded' ? '1px solid #9333ea' : '1px solid transparent',
                        transition: 'all 0.15s ease'
                      }}
                      title="Click to filter Bonus questions"
                    >
                      <span style={{ width: '20px', height: '20px', borderRadius: '3px', background: '#9333ea', color: '#ffffff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '0.68rem', flexShrink: 0 }}>
                        {pillBonusCount}
                      </span>
                      <span>Bonus</span>
                    </div>
                  )}
                  </div>
                </div>

                {/* DigiALM Section Ribbon Header with Dropdown */}
                <div style={{
                  background: '#004080',
                  color: '#ffffff',
                  padding: '6px 10px',
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '6px'
                }}>
                  <span style={{ whiteSpace: 'nowrap', flexShrink: 0, letterSpacing: '0.04em' }}>SECTION :</span>
                  <select
                    value={activeSecTab}
                    onChange={(e) => handleSecTabChange(e.target.value, e)}
                    style={{
                      background: '#002b55',
                      color: '#ffffff',
                      border: '1px solid rgba(255, 255, 255, 0.35)',
                      borderRadius: '4px',
                      padding: '3px 8px',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      flex: 1,
                      minWidth: 0,
                      outline: 'none'
                    }}
                  >
                    <option value="ALL" style={{ background: '#003366', color: '#ffffff' }}>
                      All Sections ({allQuestions.length})
                    </option>
                    {resultData.sections && resultData.sections.map(sec => (
                      <option key={sec.name} value={sec.name} style={{ background: '#003366', color: '#ffffff' }}>
                        {sec.name} ({sec.total})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Number Grid */}
                <div className="palette-grid-scroll" style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(36px, 1fr))',
                  alignContent: 'start',
                  gap: '6px',
                  height: '300px',
                  minHeight: '300px',
                  maxHeight: '300px',
                  overflowY: 'auto',
                  padding: '10px 12px',
                  boxSizing: 'border-box'
                }}>
                  {filteredQuestions.length > 0 ? (
                    filteredQuestions.map(q => {
                      const isCorrect = q.status === 'Correct';
                      const isWrong = q.status === 'Wrong';
                      const isBonus = q.status === 'Discarded' || q.status === 'Bonus' || q.right_option === 'Benefit to All';
                      const isActiveCbtQ = viewMode === 'CBT' && q.q_no === activeQNo;
                      let bg = '#f1f5f9';
                      let border = '1px solid #cbd5e1';
                      let color = '#475569';
                      if (isCorrect) {
                        bg = '#16a34a';
                        border = '1px solid #15803d';
                        color = '#ffffff';
                      } else if (isWrong) {
                        bg = '#dc2626';
                        border = '1px solid #b91c1c';
                        color = '#ffffff';
                      } else if (isBonus) {
                        bg = '#9333ea';
                        border = '1px solid #7e22ce';
                        color = '#ffffff';
                      }

                      return (
                        <button
                          key={q.q_no}
                          type="button"
                          onClick={() => jumpToQuestion(q.q_no)}
                          title={`Q.${q.q_no} [${q.section}] - ${q.status}`}
                          style={{
                            aspectRatio: '1',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderRadius: '4px',
                            fontSize: '0.72rem',
                            fontWeight: isActiveCbtQ ? 900 : 700,
                            cursor: 'pointer',
                            border: isActiveCbtQ ? '2px solid #004080' : border,
                            background: bg,
                            color: color,
                            padding: 0,
                            transition: 'all 0.15s ease',
                            transform: isActiveCbtQ ? 'scale(1.15)' : 'none',
                            boxShadow: isActiveCbtQ ? '0 0 0 3px #fbbf24, 0 4px 12px rgba(0, 64, 128, 0.4)' : 'none',
                            zIndex: isActiveCbtQ ? 2 : 1,
                            position: 'relative'
                          }}
                        >
                          {q.q_no}
                        </button>
                      );
                    })
                  ) : (
                    <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '16px 8px', fontSize: '0.74rem', color: '#64748b', fontWeight: 600 }}>
                      No questions in this filter
                    </div>
                  )}
                </div>

                {/* Bottom Palette Action Buttons */}
                <div style={{
                  background: '#f8fafc',
                  borderTop: '1px solid #e2e8f0',
                  padding: '8px 12px',
                  display: 'flex',
                  gap: '8px'
                }}>
                  <button
                    type="button"
                    onClick={handleToggleCbtMode}
                    title={viewMode === 'CBT' ? "Switch to List View" : "Open in Full Screen CBT View"}
                    style={{
                      flex: 1,
                      padding: '6px',
                      borderRadius: '4px',
                      border: '1px solid #004080',
                      background: '#ffffff',
                      color: '#004080',
                      fontWeight: 800,
                      fontSize: '0.7rem',
                      cursor: 'pointer'
                    }}
                  >
                    {viewMode === 'CBT' ? '📋 List View' : '🖥️ CBT View'}
                  </button>
                  {isFullscreen && (
                    <button
                      type="button"
                      onClick={toggleFullscreen}
                      title="Exit Full Screen"
                      style={{
                        padding: '6px 10px',
                        borderRadius: '4px',
                        border: '1px solid #003366',
                        background: '#004080',
                        color: '#ffffff',
                        fontWeight: 800,
                        fontSize: '0.7rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '4px'
                      }}
                    >
                      <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 9L4 4m0 0v4m0-4h4m6 6l5-5m0 0v4m0-4h-4M9 15l-5 5m0 0v-4m0 4h4m6-6l5 5m0 0v-4m0 4h-4" />
                      </svg>
                      Exit
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => window.print()}
                    title="Download / Print PDF"
                    style={{
                      flex: 1,
                      padding: '6px',
                      borderRadius: '4px',
                      border: '1.5px solid #cbd5e1',
                      background: '#ffffff',
                      color: '#0f172a',
                      fontWeight: 800,
                      fontSize: '0.7rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '4px'
                    }}
                  >
                    <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    Download
                  </button>
                </div>
              </div>
            )}

            {/* Navigation Action Buttons: View Your Rank & Back to Scorecard */}
            {(APP_FEATURE_FLAGS.SHOW_VIEW_RANK || !isFullscreen) && (
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                padding: isFullscreen ? '10px 12px' : 0,
                background: isFullscreen ? '#f8fafc' : 'transparent',
                borderTop: isFullscreen ? '1px solid #e2e8f0' : 'none'
              }}>
                {APP_FEATURE_FLAGS.SHOW_VIEW_RANK && (
                  <Link
                    href="/rank"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                      color: '#ffffff',
                      padding: '12px 16px',
                      borderRadius: '12px',
                      fontWeight: 800,
                      fontSize: '0.86rem',
                      textDecoration: 'none',
                      boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)',
                      textAlign: 'center',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                    </svg>
                    View Your Rank
                  </Link>
                )}

                {!isFullscreen && (
                  <Link
                    href="/scorecard"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      background: '#ffffff',
                      color: '#0f172a',
                      border: '1.5px solid #cbd5e1',
                      padding: '11px',
                      borderRadius: '12px',
                      fontWeight: 800,
                      fontSize: '0.85rem',
                      textDecoration: 'none',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.04)',
                      textAlign: 'center'
                    }}
                  >
                    <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                    </svg>
                    Back to Scorecard
                  </Link>
                )}
              </div>
            )}

            {/* Sidebar Square Ad (Desktop normal mode only; sidebar is 310px wide) */}
            {!isFullscreen && !isMobile && (
              <AdSlot placement="review_sidebar" className="cbt-adslot-review-sidebar" />
            )}

          </div>

        </div>

      </div>

      {/* Google AdSense manual ad */}
      {!isFullscreen && <AdSlot placement="review_bottom" />}

      {/* Mobile Floating Question Palette Button (Only when not in fullscreen, on screens <= 900px) */}
      {!isFullscreen && allQuestions.length > 0 && (
        <button
          type="button"
          className="mobile-palette-float-btn no-print"
          onClick={() => setShowMobilePalette(true)}
          style={{
            position: 'fixed',
            bottom: viewMode === 'CBT' ? '70px' : '22px',
            right: '18px',
            zIndex: 999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
            color: '#ffffff',
            border: 'none',
            width: '42px',
            height: '42px',
            padding: 0,
            borderRadius: '50%',
            boxShadow: '0 6px 20px rgba(37, 99, 235, 0.4)',
            fontWeight: 800,
            fontSize: '1.2rem',
            cursor: 'pointer'
          }}
          title="Question Palette"
        >
          ☰
        </button>
      )}

      {/* Mobile Question Palette Slide-in Sidebar Drawer */}
      {showMobilePalette && (
        <div
          className="no-print"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(3px)',
            zIndex: 99999,
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'stretch'
          }}
          onClick={() => setShowMobilePalette(false)}
        >
          <div
            style={{
              background: '#ffffff',
              width: '85vw',
              maxWidth: '340px',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '-6px 0 25px rgba(0,0,0,0.3)',
              boxSizing: 'border-box',
              animation: 'slideInRight 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
              overflow: 'hidden'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header: Candidate Info & Close Button */}
            <div style={{
              background: 'linear-gradient(90deg, #003366 0%, #004b87 100%)',
              color: '#ffffff',
              padding: '12px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexShrink: 0
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '4px',
                  background: '#ffffff',
                  color: '#003366',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.1rem',
                  fontWeight: 900,
                  flexShrink: 0
                }}>
                  👤
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: '0.84rem', fontWeight: 900, color: '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {candidateName}
                  </div>
                  <div style={{ fontSize: '0.68rem', color: '#cbd5e1' }}>
                    Roll: <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{rollNumber || 'N/A'}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowMobilePalette(false)}
                style={{
                  background: 'rgba(255, 255, 255, 0.18)',
                  border: 'none',
                  color: '#ffffff',
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  fontWeight: 900,
                  fontSize: '1rem',
                  flexShrink: 0,
                  transition: 'background 0.15s ease'
                }}
                title="Close"
              >
                ✕
              </button>
            </div>

            {/* Marking Scheme Badge */}
            <div style={{
              padding: '7px 12px',
              background: '#f8fafc',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '0.72rem',
              flexShrink: 0
            }}>
              <span style={{ color: '#475569', fontWeight: 800 }}>Marking Scheme:</span>
              <span style={{ fontWeight: 800, color: '#0f172a' }}>
                Marking: <strong style={{ color: '#16a34a' }}>+{rightVal}</strong> | <strong style={{ color: '#dc2626' }}>-{wrongVal}</strong>
              </span>
            </div>

            {/* Interactive Status Filters */}
            <div style={{
              padding: '8px 10px',
              background: '#ffffff',
              borderBottom: '1px solid #e2e8f0',
              flexShrink: 0
            }}>
              <div style={{
                display: 'grid',
                gridTemplateColumns: pillBonusCount > 0 ? 'repeat(4, 1fr)' : 'repeat(3, 1fr)',
                gap: '5px',
                fontSize: '0.7rem',
                fontWeight: 800,
                textAlign: 'center'
              }}>
                <div
                  onClick={(e) => handleStatusFilterChange(activeStatusFilter === 'Correct' ? 'ALL' : 'Correct', e)}
                  style={{
                    color: '#166534',
                    cursor: 'pointer',
                    padding: '4px 2px',
                    borderRadius: '4px',
                    background: activeStatusFilter === 'Correct' ? '#dcfce7' : '#f0fdf4',
                    border: activeStatusFilter === 'Correct' ? '1.5px solid #16a34a' : '1px solid #bbf7d0'
                  }}
                >
                  🟢 {pillCorrectCount}
                </div>
                <div
                  onClick={(e) => handleStatusFilterChange(activeStatusFilter === 'Wrong' ? 'ALL' : 'Wrong', e)}
                  style={{
                    color: '#991b1b',
                    cursor: 'pointer',
                    padding: '4px 2px',
                    borderRadius: '4px',
                    background: activeStatusFilter === 'Wrong' ? '#fee2e2' : '#fef2f2',
                    border: activeStatusFilter === 'Wrong' ? '1.5px solid #dc2626' : '1px solid #fecaca'
                  }}
                >
                  🔴 {pillWrongCount}
                </div>
                <div
                  onClick={(e) => handleStatusFilterChange(activeStatusFilter === 'Unattempted' ? 'ALL' : 'Unattempted', e)}
                  style={{
                    color: '#475569',
                    cursor: 'pointer',
                    padding: '4px 2px',
                    borderRadius: '4px',
                    background: activeStatusFilter === 'Unattempted' ? '#e2e8f0' : '#f8fafc',
                    border: activeStatusFilter === 'Unattempted' ? '1.5px solid #94a3b8' : '1px solid #e2e8f0'
                  }}
                >
                  ⚪ {pillUnattemptedCount}
                </div>
                {pillBonusCount > 0 && (
                  <div
                    onClick={(e) => handleStatusFilterChange(activeStatusFilter === 'Discarded' ? 'ALL' : 'Discarded', e)}
                    style={{
                      color: '#6b21a8',
                      cursor: 'pointer',
                      padding: '4px 2px',
                      borderRadius: '4px',
                      background: activeStatusFilter === 'Discarded' ? '#f3e8ff' : '#faf5ff',
                      border: activeStatusFilter === 'Discarded' ? '1.5px solid #9333ea' : '1px solid #e9d5ff'
                    }}
                  >
                    🟣 {pillBonusCount}
                  </div>
                )}
              </div>
            </div>

            {/* Section Header with Dropdown */}
            <div style={{
              background: '#004080',
              color: '#ffffff',
              padding: '6px 12px',
              fontSize: '0.72rem',
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              flexShrink: 0
            }}>
              <span style={{ whiteSpace: 'nowrap', flexShrink: 0, letterSpacing: '0.03em' }}>SECTION :</span>
              <select
                value={activeSecTab}
                onChange={(e) => handleSecTabChange(e.target.value, e)}
                style={{
                  background: '#002b55',
                  color: '#ffffff',
                  border: '1px solid rgba(255, 255, 255, 0.35)',
                  borderRadius: '4px',
                  padding: '4px 8px',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  flex: 1,
                  minWidth: 0,
                  outline: 'none'
                }}
              >
                <option value="ALL" style={{ background: '#003366', color: '#ffffff' }}>
                  All Sections ({allQuestions.length})
                </option>
                {resultData.sections && resultData.sections.map(sec => (
                  <option key={sec.name} value={sec.name} style={{ background: '#003366', color: '#ffffff' }}>
                    {sec.name} ({sec.total})
                  </option>
                ))}
              </select>
            </div>

            {/* Number Grid */}
            <div className="palette-grid-scroll" style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(38px, 1fr))',
              alignContent: 'start',
              gap: '6px',
              overflowY: 'auto',
              flex: 1,
              padding: '10px 12px'
            }}>
              {filteredQuestions.length > 0 ? (
                filteredQuestions.map(q => {
                  const isCorrect = q.status === 'Correct';
                  const isWrong = q.status === 'Wrong';
                  const isBonus = q.status === 'Discarded' || q.status === 'Bonus' || q.right_option === 'Benefit to All';
                  const isActiveCbtQ = viewMode === 'CBT' && q.q_no === activeQNo;
                  let bg = '#f1f5f9';
                  let border = '1px solid #cbd5e1';
                  let color = '#475569';
                  if (isCorrect) {
                    bg = '#16a34a';
                    border = '1px solid #15803d';
                    color = '#ffffff';
                  } else if (isWrong) {
                    bg = '#dc2626';
                    border = '1px solid #b91c1c';
                    color = '#ffffff';
                  } else if (isBonus) {
                    bg = '#9333ea';
                    border = '1px solid #7e22ce';
                    color = '#ffffff';
                  }

                  return (
                    <button
                      key={q.q_no}
                      type="button"
                      onClick={() => jumpToQuestion(q.q_no)}
                      style={{
                        aspectRatio: '1',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: '4px',
                        fontSize: '0.84rem',
                        fontWeight: isActiveCbtQ ? 900 : 700,
                        cursor: 'pointer',
                        border: isActiveCbtQ ? '2px solid #004080' : border,
                        background: bg,
                        color: color,
                        padding: 0,
                        transition: 'all 0.15s ease',
                        transform: isActiveCbtQ ? 'scale(1.08)' : 'none',
                        boxShadow: isActiveCbtQ ? '0 0 0 2.5px #fbbf24, 0 3px 8px rgba(0, 64, 128, 0.35)' : 'none',
                        zIndex: isActiveCbtQ ? 2 : 1,
                        position: 'relative'
                      }}
                    >
                      {q.q_no}
                    </button>
                  );
                })
              ) : (
                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '20px 8px', fontSize: '0.74rem', color: '#64748b', fontWeight: 600 }}>
                  No questions match this filter
                </div>
              )}
            </div>

            {/* Palette Color Indicator: konsa colour kisko indicate karta hai */}
            <div style={{
              background: '#f8fafc',
              borderTop: '1px solid #e2e8f0',
              padding: '10px 14px',
              flexShrink: 0
            }}>
              <div style={{
                fontSize: '0.67rem',
                fontWeight: 800,
                color: '#64748b',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                marginBottom: '8px'
              }}>
                Color Indicator
              </div>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: '8px 10px',
                fontSize: '0.74rem',
                fontWeight: 700
              }}>
                <div
                  onClick={(e) => handleStatusFilterChange(activeStatusFilter === 'Correct' ? 'ALL' : 'Correct', e)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: 'pointer'
                  }}
                  title="Green indicates Right"
                >
                  <span style={{
                    width: '13px',
                    height: '13px',
                    borderRadius: '3px',
                    background: '#16a34a',
                    border: '1px solid #15803d',
                    display: 'inline-block',
                    flexShrink: 0
                  }} />
                  <span style={{ color: '#64748b', fontWeight: 800, fontSize: '0.70rem' }}>=</span>
                  <span style={{ color: '#0f172a', fontWeight: 800 }}>
                    Right
                  </span>
                </div>

                <div
                  onClick={(e) => handleStatusFilterChange(activeStatusFilter === 'Wrong' ? 'ALL' : 'Wrong', e)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: 'pointer'
                  }}
                  title="Red indicates Wrong"
                >
                  <span style={{
                    width: '13px',
                    height: '13px',
                    borderRadius: '3px',
                    background: '#dc2626',
                    border: '1px solid #b91c1c',
                    display: 'inline-block',
                    flexShrink: 0
                  }} />
                  <span style={{ color: '#64748b', fontWeight: 800, fontSize: '0.70rem' }}>=</span>
                  <span style={{ color: '#0f172a', fontWeight: 800 }}>
                    Wrong
                  </span>
                </div>

                <div
                  onClick={(e) => handleStatusFilterChange(activeStatusFilter === 'Unattempted' ? 'ALL' : 'Unattempted', e)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: 'pointer'
                  }}
                  title="Grey indicates Unattempted"
                >
                  <span style={{
                    width: '13px',
                    height: '13px',
                    borderRadius: '3px',
                    background: '#f1f5f9',
                    border: '1.5px solid #cbd5e1',
                    display: 'inline-block',
                    flexShrink: 0
                  }} />
                  <span style={{ color: '#64748b', fontWeight: 800, fontSize: '0.70rem' }}>=</span>
                  <span style={{ color: '#0f172a', fontWeight: 800 }}>
                    Unattempted
                  </span>
                </div>

                {pillBonusCount > 0 && (
                  <div
                    onClick={(e) => handleStatusFilterChange(activeStatusFilter === 'Discarded' ? 'ALL' : 'Discarded', e)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      cursor: 'pointer'
                    }}
                    title="Purple indicates Bonus"
                  >
                    <span style={{
                      width: '13px',
                      height: '13px',
                      borderRadius: '3px',
                      background: '#9333ea',
                      border: '1px solid #7e22ce',
                      display: 'inline-block',
                      flexShrink: 0
                    }} />
                    <span style={{ color: '#64748b', fontWeight: 800, fontSize: '0.70rem' }}>=</span>
                    <span style={{ color: '#0f172a', fontWeight: 800 }}>
                      Bonus
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Actions inside Sidebar */}
            <div style={{
              background: '#f8fafc',
              borderTop: '1px solid #e2e8f0',
              padding: '10px 12px calc(10px + env(safe-area-inset-bottom, 0px)) 12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              flexShrink: 0
            }}>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => setShowMobilePalette(false)}
                  style={{
                    flex: 1,
                    padding: '8px 12px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#475569',
                    fontWeight: 800,
                    fontSize: '0.74rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '4px'
                  }}
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  title="Download / Print PDF"
                  style={{
                    flex: 1,
                    padding: '8px 12px',
                    borderRadius: '6px',
                    border: '1.5px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#0f172a',
                    fontWeight: 800,
                    fontSize: '0.74rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '5px'
                  }}
                >
                  <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  Download PDF
                </button>
              </div>

              {APP_FEATURE_FLAGS.SHOW_VIEW_RANK && (
                <Link
                  href="/rank"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                    color: '#ffffff',
                    fontSize: '0.75rem',
                    fontWeight: 800,
                    textDecoration: 'none'
                  }}
                >
                  🏆 View Your Rank
                </Link>
              )}
            </div>

          </div>
        </div>
      )}
    </main>
  );
}
