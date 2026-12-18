/**
 * Exam Catalog & Practice Passages for CBTRank Typing Platform (/typing).
 * Covers SSC, RRB, UPSSSC, UP Police, UPPSC, High Court / SCI, Odisha OSSC/OSSSC & Free Practice.
 */

export type ExamLanguage = 'English' | 'Hindi';
export type ExamCategory =
  | 'SSC'
  | 'RRB'
  | 'UPSSSC'
  | 'UP Police'
  | 'UPPSC'
  | 'High Court & SCI'
  | 'Odisha'
  | 'Free Practice';

export interface TypingPassage {
  id: string;
  title: string;
  difficulty: 'Moderate' | 'Exam Standard' | 'High Difficulty';
  text: string;
}

export interface TypingExamConfig {
  slug: string;
  title: string;
  shortTitle: string;
  category: ExamCategory;
  language: ExamLanguage;
  fontNote: string;
  durationMinutes: number;
  targetWpm: number;
  targetKdph?: number;
  maxErrorPercent: number;
  backspaceAllowed: boolean;
  highlightDefault: boolean;
  badge: string;
  summary: string;
  rules: string[];
  guideParagraphs: string[];
  passages: TypingPassage[];
}

export const TYPING_CATEGORIES: { name: ExamCategory; desc: string; icon: string }[] = [
  { name: 'SSC', desc: 'CHSL LDC/JSA & CGL DEST skill test', icon: '🏛️' },
  { name: 'RRB', desc: 'NTPC Junior Clerk & Accounts Typist', icon: '🚆' },
  { name: 'UPSSSC', desc: 'Junior Assistant English & Hindi', icon: '📋' },
  { name: 'UP Police', desc: 'SI, ASI & Computer Operator', icon: '🛡️' },
  { name: 'UPPSC', desc: 'RO / ARO & Computer Assistant', icon: '⚖️' },
  { name: 'High Court & SCI', desc: 'Supreme Court JCA & High Courts', icon: '🏛️' },
  { name: 'Odisha', desc: 'OSSC / OSSSC / Junior Assistant', icon: '🌊' },
  { name: 'Free Practice', desc: 'Timed drills in English & Hindi', icon: '⚡' },
];

const ENGLISH_PASSAGES: TypingPassage[] = [
  {
    id: 'eng-governance',
    title: 'Passage 1: Digital Public Infrastructure & Governance',
    difficulty: 'Exam Standard',
    text: 'Digital public infrastructure has transformed the delivery of citizen services across rural and urban districts in recent years. Through interoperable payment networks, paperless identity verification, and transparent online portals, applicants can submit forms, track grievances, and download official records without visiting multiple offices. Administrative departments increasingly rely on real-time dashboards to monitor service timelines, eliminate duplicate entries, and verify beneficiary eligibility accurately. For clerical and data entry personnel, maintaining high keyboard accuracy while handling structured records, numeric codes, and formal correspondence remains an essential operational skill. Consistent daily practice with realistic government notices ensures candidates build steady rhythm, low error rates, and calm concentration during timed computer-based skill evaluations.',
  },
  {
    id: 'eng-economy',
    title: 'Passage 2: Infrastructure Logistics & Renewable Transition',
    difficulty: 'Exam Standard',
    text: 'Modern freight corridors and regional rail networks play a decisive role in lowering transportation costs for agricultural producers and small manufacturing clusters. When multimodal terminals connect highway routes directly with electrified rail lines, transit delays decline and supply chains become far more predictable throughout the year. Parallel investments in solar parks, grid-scale battery storage, and decentralized rooftop systems help industrial zones stabilize peak power demand while reducing fuel imports. Skilled office assistants supporting these public projects must draft clear minutes, tabulate procurement figures, and check correspondence carefully under tight deadlines. Practicing long paragraphs containing mixed punctuation, capitalized abbreviations, and balanced sentence lengths prepares candidates effectively for official skill assessments.',
  },
  {
    id: 'eng-court',
    title: 'Passage 3: Judicial Administration & Record Management',
    difficulty: 'High Difficulty',
    text: 'Efficient case management inside district and appellate courts depends heavily on accurate transcription, timely indexing of pleadings, and error-free preparation of daily cause lists. Registry staff are expected to verify party names, statutory section references, hearing dates, and order sheets before uploading certified copies to public portals. Even a minor typographical mistake in a numeric docket code or proper noun can delay routine compliance and create avoidable confusion for litigants. Candidates aspiring for Junior Court Assistant, Clerk, or Secretariat positions should focus equally on speed and precision, resisting the habit of rushing through unfamiliar technical terms. Controlled posture, steady eye tracking one word ahead, and minimal reliance on the backspace key produce reliable results.',
  },
];

const HINDI_PASSAGES: TypingPassage[] = [
  {
    id: 'hin-prashasan',
    title: 'गद्यांश 1: डिजिटल प्रशासन एवं नागरिक सेवाएँ',
    difficulty: 'Exam Standard',
    text: 'आधुनिक प्रशासनिक व्यवस्था में डिजिटल तकनीक के उपयोग से सरकारी सेवाओं की गति और पारदर्शिता में उल्लेखनीय सुधार हुआ है। ऑनलाइन पोर्टल के माध्यम से नागरिक घर बैठे प्रमाण पत्र, आवेदन स्थिति और आवश्यक सूचनाएँ सरलता से प्राप्त कर सकते हैं। कार्यालयों में कार्यरत लिपिकों और कनिष्ठ सहायकों के लिए यह आवश्यक हो गया है कि वे हिंदी तथा अंग्रेजी दोनों भाषाओं में शुद्ध और तीव्र टंकण कौशल विकसित करें। नियमित अभ्यास से न केवल शब्द प्रति मिनट की गति बढ़ती है बल्कि वर्तनी संबंधी अशुद्धियाँ भी कम होती हैं। परीक्षा के दौरान शांत मन से प्रत्येक शब्द को ध्यानपूर्वक पढ़कर टाइप करने से सफलता की संभावना कई गुना बढ़ जाती है।',
  },
  {
    id: 'hin-parivahan',
    title: 'गद्यांश 2: सार्वजनिक परिवहन एवं शहरी विकास',
    difficulty: 'Exam Standard',
    text: 'तेजी से बढ़ते शहरीकरण के कारण सुरक्षित, समयबद्ध और पर्यावरण अनुकूल सार्वजनिक परिवहन व्यवस्था आज की प्रमुख आवश्यकता बन गई है। मेट्रो रेल, इलेक्ट्रिक बसों और सुव्यवस्थित सड़क नेटवर्क के विस्तार से दैनिक यात्रियों का समय बचता है तथा प्रदूषण स्तर में भी कमी आती है। किसी भी विकास परियोजना के सफल संचालन में कार्यालय अभिलेखों का सटीक संधारण, पत्राचार और समय पर प्रतिवेदन तैयार करना अत्यंत महत्वपूर्ण भूमिका निभाता है। जो अभ्यर्थी सरकारी सेवाओं में टंकण परीक्षा की तैयारी कर रहे हैं, उन्हें विराम चिह्नों, मात्राओं और संयुक्त अक्षरों का विशेष अभ्यास करना चाहिए ताकि निर्धारित समय में न्यूनतम त्रुटियों के साथ लक्ष्य प्राप्त हो सके।',
  },
  {
    id: 'hin-shiksha',
    title: 'गद्यांश 3: कौशल विकास एवं तकनीकी शिक्षा',
    difficulty: 'High Difficulty',
    text: 'युवाओं को आत्मनिर्भर बनाने के लिए व्यावसायिक प्रशिक्षण और कंप्यूटर साक्षरता कार्यक्रमों का विस्तार देश के प्रत्येक जिले में किया जा रहा है। जब विद्यार्थियों को प्रारंभिक स्तर से ही व्यावहारिक कौशल, डेटा प्रबंधन और कार्यालयीन सॉफ्टवेयर का ज्ञान मिलता है, तो रोजगार के अवसर स्वतः बढ़ जाते हैं। प्रतियोगी परीक्षाओं में आयोजित होने वाले कौशल परीक्षण का मुख्य उद्देश्य यह जांचना होता है कि अभ्यर्थी दबाव की स्थिति में कितनी सटीकता के साथ कार्य कर सकता है। प्रतिदिन पंद्रह से बीस मिनट का एकाग्र अभ्यास अंगुलियों की लय को मजबूत करता है और अनावश्यक बैकस्पेस के उपयोग को कम करके शुद्ध गति को स्थिर रखता है।',
  },
];

export const TYPING_EXAMS: TypingExamConfig[] = [
  {
    slug: 'ssc-chsl-english',
    title: 'SSC CHSL Typing Test (LDC / JSA) — English',
    shortTitle: 'SSC CHSL English',
    category: 'SSC',
    language: 'English',
    fontNote: 'Standard QWERTY English',
    durationMinutes: 15,
    targetWpm: 35,
    targetKdph: 10500,
    maxErrorPercent: 7,
    backspaceAllowed: true,
    highlightDefault: false,
    badge: '35 WPM | 15 Min',
    summary: 'Official SSC CHSL Tier-II skill test simulator for Lower Division Clerk & Junior Secretariat Assistant.',
    rules: [
      'Minimum qualifying speed: 35 WPM in English (10,500 Key Depressions Per Hour).',
      'Duration: 15 Minutes (approximately 1,750+ keystrokes / 350+ words).',
      'Permissible error limit: Up to 7% for UR, and up to 10% for reserved categories (per SSC notice norms).',
      'Full mistakes include omissions, substitutions, and additions; half mistakes include spacing/capitalization/punctuation slips.',
    ],
    guideParagraphs: [
      'The Staff Selection Commission Combined Higher Secondary Level (SSC CHSL) Skill Test for LDC and JSA posts tests your ability to type a printed or on-screen passage accurately at 35 words per minute in English within 15 minutes. During the actual CBT environment, word-by-word color highlighting is disabled, so practicing with Highlight OFF builds authentic exam readiness.',
      'SSC evaluates mistakes using a strict Full Mistake and Half Mistake formula. Skipping a word, adding an extra word, or misspelling a word completely counts as 1 Full Mistake, whereas missing a comma, wrong capitalization, or spacing error counts as 1 Half Mistake. Aim for at least 38–40 Gross WPM in practice so your Net WPM stays comfortably above 35 WPM after error deductions.',
    ],
    passages: ENGLISH_PASSAGES,
  },
  {
    slug: 'ssc-cgl-dest-english',
    title: 'SSC CGL DEST (Data Entry Speed Test) — English',
    shortTitle: 'SSC CGL DEST',
    category: 'SSC',
    language: 'English',
    fontNote: 'Standard QWERTY English',
    durationMinutes: 15,
    targetWpm: 27,
    targetKdph: 8000,
    maxErrorPercent: 5,
    backspaceAllowed: true,
    highlightDefault: false,
    badge: '2000 Keys | 15 Min',
    summary: 'Simulate SSC CGL Tier-II Data Entry Speed Test (8,000 KDPH / ~2,000 key depressions in 15 minutes).',
    rules: [
      'Target key depressions: ~2,000 key depressions in 15 minutes (8,000 KDPH / ~27 WPM).',
      'Post-specific higher error strictness: Many CSS/CBI/Inspector posts require 5% or lower error percentage.',
      'Both Full Mistakes and Half Mistakes count toward total percentage error.',
    ],
    guideParagraphs: [
      'Under the revised SSC CGL Tier-II pattern, the Data Entry Speed Test (DEST) module is mandatory for all candidates and qualifying in nature, with stricter error cutoffs (often 5% for UR) for Computer Proficiency Test (CPT) posts.',
      'Even though 27 WPM (~2,000 keystrokes in 15 minutes) feels comfortable, candidates frequently lose accuracy on punctuation marks, numbers, and capitalized nouns. Focus on finishing the ~400-word passage in 11–12 minutes and using the remaining time to proofread.',
    ],
    passages: ENGLISH_PASSAGES,
  },
  {
    slug: 'rrb-ntpc-english',
    title: 'RRB NTPC Typing Skill Test — English',
    shortTitle: 'RRB NTPC English',
    category: 'RRB',
    language: 'English',
    fontNote: 'Standard QWERTY English',
    durationMinutes: 10,
    targetWpm: 30,
    maxErrorPercent: 5,
    backspaceAllowed: true,
    highlightDefault: false,
    badge: '30 WPM | 10 Min',
    summary: 'Practice Railway RRB NTPC 10-minute typing test (300 words minimum at 30 WPM without editing tools).',
    rules: [
      'Minimum speed: 30 WPM in English (at least 300 words / ~1,500 keystrokes in 10 minutes).',
      '5% mistakes of total words typed are ignored; every mistake beyond 5% deducts words from net score.',
      'Word highlighting and auto-correct tools are disabled in the real RRB exam.',
    ],
    guideParagraphs: [
      'The Railway Recruitment Board (RRB) NTPC Typing Skill Test applies to Junior Clerk cum Typist, Accounts Clerk cum Typist, Junior Time Keeper, and Senior Clerk/Accounts Assistant posts. Candidates must maintain at least 30 WPM in English over a 10-minute window.',
      'Under RRB calculation rules, 5% of total typed words are exempted from penalty, and remaining errors are penalized heavily. If you type the full 300-word passage early, RRB guidelines allow re-typing from the start in remaining time only if instructed, so prioritize clean first-pass accuracy above 96%.',
    ],
    passages: ENGLISH_PASSAGES,
  },
  {
    slug: 'rrb-ntpc-hindi',
    title: 'RRB NTPC Typing Skill Test — Hindi (Kruti Dev / Mangal)',
    shortTitle: 'RRB NTPC Hindi',
    category: 'RRB',
    language: 'Hindi',
    fontNote: 'Mangal (Inscript / Remington) & Kruti Dev 010',
    durationMinutes: 10,
    targetWpm: 25,
    maxErrorPercent: 5,
    backspaceAllowed: true,
    highlightDefault: false,
    badge: '25 WPM | 10 Min',
    summary: 'Railway RRB NTPC 10-minute Hindi typing test (25 WPM minimum; supports Mangal Inscript, Remington & OS IME).',
    rules: [
      'Minimum qualifying speed: 25 WPM in Hindi (~250 words in 10 minutes).',
      'Fonts supported in RRB centers typically include Kruti Dev and Mangal (Inscript / Remington).',
      '5% error margin applies; practice without word highlighting for authentic exam simulation.',
    ],
    guideParagraphs: [
      'For Hindi medium candidates appearing in RRB NTPC Typing Skill Test, the benchmark is 25 WPM for 10 minutes. You can switch between Built-in Mangal Inscript, Built-in Remington (Kruti Dev style), or your own Windows OS Hindi IME directly in our test toolbar.',
      'Pay special attention to matras (इ/ई, उ/ऊ), anusvara (ं), and halant conjuncts because wrong matra placement counts as a full error in automated evaluation scripts.',
    ],
    passages: HINDI_PASSAGES,
  },
  {
    slug: 'upsssc-junior-assistant-english',
    title: 'UPSSSC Junior Assistant Typing Test — English',
    shortTitle: 'UPSSSC JA English',
    category: 'UPSSSC',
    language: 'English',
    fontNote: 'Standard QWERTY English',
    durationMinutes: 5,
    targetWpm: 30,
    maxErrorPercent: 5,
    backspaceAllowed: true,
    highlightDefault: true,
    badge: '30 WPM | 5 Min',
    summary: 'UPSSSC Junior Assistant / Clerk 5-minute English typing practice (30 WPM qualifying benchmark).',
    rules: [
      'Minimum qualifying speed: 30 WPM in English (and 25 WPM in Hindi — both are mandatory in UPSSSC JA).',
      'Duration: 5 Minutes per language session.',
      'Accuracy is critical because short 5-minute tests leave very little margin for error recovery.',
    ],
    guideParagraphs: [
      'UPSSSC Junior Assistant recruitment requires candidates to pass BOTH Hindi (25 WPM) and English (30 WPM) typing tests in short 5-minute rounds. Because 5 minutes passes quickly, warm up your fingers for 2 minutes before starting and keep your eyes fixed on the upcoming word.',
    ],
    passages: ENGLISH_PASSAGES,
  },
  {
    slug: 'upsssc-junior-assistant-hindi',
    title: 'UPSSSC Junior Assistant Typing Test — Hindi (Mangal / Kruti Dev)',
    shortTitle: 'UPSSSC JA Hindi',
    category: 'UPSSSC',
    language: 'Hindi',
    fontNote: 'Mangal Inscript / Remington / Kruti Dev 010',
    durationMinutes: 5,
    targetWpm: 25,
    maxErrorPercent: 5,
    backspaceAllowed: true,
    highlightDefault: true,
    badge: '25 WPM | 5 Min',
    summary: 'UPSSSC Junior Assistant 5-minute Hindi typing test (25 WPM minimum speed on Mangal or Kruti Dev).',
    rules: [
      'Minimum qualifying speed: 25 WPM in Hindi over a 5-minute test.',
      'Candidates may choose Mangal (Inscript / Remington) or Kruti Dev 010 at the exam center.',
      'Practice both punctuation (पूर्ण विराम ।) and conjunct consonants cleanly.',
    ],
    guideParagraphs: [
      'UPSSSC Junior Assistant Hindi typing checks steady 25 WPM accuracy in just 5 minutes. Use the keyboard layout selector above the passage to practice using either the built-in Inscript/Remington layout or your native Windows Hindi IME.',
    ],
    passages: HINDI_PASSAGES,
  },
  {
    slug: 'up-police-si-asi-english',
    title: 'UP Police SI / ASI / Computer Operator Typing — English',
    shortTitle: 'UP Police English',
    category: 'UP Police',
    language: 'English',
    fontNote: 'Standard QWERTY English',
    durationMinutes: 15,
    targetWpm: 30,
    maxErrorPercent: 5,
    backspaceAllowed: true,
    highlightDefault: false,
    badge: '30 WPM | 15 Min',
    summary: 'UPPRPB Police SI Confidential, ASI Clerk & Computer Operator Grade-A 15-minute English typing test.',
    rules: [
      'Minimum speed: 30 WPM in English (typically 15 minutes duration; Computer Operator requires 30 WPM English & 25 WPM Hindi).',
      'Minimum 85%+ accuracy / low net error rate required depending on post rules.',
      'Practice without highlights to simulate UPPRPB exam software.',
    ],
    guideParagraphs: [
      'UP Police Recruitment and Promotion Board (UPPRPB) conducts qualifying typing tests for SI (Confidential), ASI (Clerk/Accounts), and Computer Operator Grade-A. Consistency over the full 15-minute duration is the main challenge, so avoid starting too fast in the first two minutes.',
    ],
    passages: ENGLISH_PASSAGES,
  },
  {
    slug: 'up-police-si-asi-hindi',
    title: 'UP Police SI / ASI / Computer Operator Typing — Hindi (Inscript)',
    shortTitle: 'UP Police Hindi',
    category: 'UP Police',
    language: 'Hindi',
    fontNote: 'Mangal Inscript (Unicode)',
    durationMinutes: 15,
    targetWpm: 25,
    maxErrorPercent: 5,
    backspaceAllowed: true,
    highlightDefault: false,
    badge: '25 WPM | 15 Min',
    summary: 'UP Police ASI / SI / Computer Operator 15-minute Hindi Mangal Inscript typing test (25 WPM minimum).',
    rules: [
      'Minimum qualifying speed: 25 WPM in Hindi using Mangal Inscript layout.',
      'Duration: 15 Minutes (~375–400 words).',
      'Focus on clean Unicode matra order and avoiding repeated backspace usage.',
    ],
    guideParagraphs: [
      'UP Police Hindi typing tests generally enforce Unicode Mangal Inscript font. Maintain steady rhythm around 28–30 Gross WPM so minor typos never drop your Net WPM below 25 WPM.',
    ],
    passages: HINDI_PASSAGES,
  },
  {
    slug: 'uppsc-ro-aro-hindi',
    title: 'UPPSC RO / ARO & Computer Assistant Typing — Hindi',
    shortTitle: 'UPPSC RO/ARO Hindi',
    category: 'UPPSC',
    language: 'Hindi',
    fontNote: 'Mangal Inscript / Kruti Dev',
    durationMinutes: 5,
    targetWpm: 25,
    maxErrorPercent: 5,
    backspaceAllowed: true,
    highlightDefault: true,
    badge: '25 WPM | 5 Min',
    summary: 'UPPSC Review Officer / Assistant Review Officer & Computer Assistant Hindi typing drill (25 WPM).',
    rules: [
      'Minimum speed: 25 WPM in Hindi (Kruti Dev 010 / Mangal depending on notification).',
      'Duration: 5 Minutes focused passage test.',
      'Strong command over formal administrative Hindi vocabulary helps maintain speed.',
    ],
    guideParagraphs: [
      'UPPSC Computer Assistant and ARO skill tests verify whether candidates can type formal Hindi correspondence swiftly and accurately. Practice administrative paragraphs with clean punctuation and minimal corrections.',
    ],
    passages: HINDI_PASSAGES,
  },
  {
    slug: 'high-court-jca-english',
    title: 'Supreme Court JCA & High Court Typing Test — English',
    shortTitle: 'Court JCA English',
    category: 'High Court & SCI',
    language: 'English',
    fontNote: 'Standard QWERTY English',
    durationMinutes: 10,
    targetWpm: 35,
    maxErrorPercent: 3,
    backspaceAllowed: true,
    highlightDefault: false,
    badge: '35 WPM | <=3% Err',
    summary: 'High-accuracy English typing test for Supreme Court Junior Court Assistant & State High Court Clerks.',
    rules: [
      'Minimum speed: 35 WPM (some High Courts require 40 WPM — selectable via practice targets).',
      'Strict accuracy requirement: typically maximum 3% mistakes allowed in Court skill tests.',
      'Legal & administrative passages test punctuation and proper-noun accuracy.',
    ],
    guideParagraphs: [
      'Supreme Court (SCI JCA) and High Court (AHC, PHHC, RHC, Patna, Bombay) typing exams are known for strict error ceilings — often 3% maximum mistakes. Slow down slightly on proper nouns, commas, and hyphens to protect your accuracy percentage.',
    ],
    passages: ENGLISH_PASSAGES,
  },
  {
    slug: 'ossc-chsl-typing-english',
    title: 'Odisha OSSC / OSSSC Junior Assistant Typing — English',
    shortTitle: 'Odisha OSSC/OSSSC',
    category: 'Odisha',
    language: 'English',
    fontNote: 'Standard QWERTY English',
    durationMinutes: 10,
    targetWpm: 35,
    maxErrorPercent: 5,
    backspaceAllowed: true,
    highlightDefault: true,
    badge: '35 WPM | 10 Min',
    summary: 'Practice English computer skill typing for Odisha OSSC / OSSSC / High Court Junior Assistant exams.',
    rules: [
      'Recommended target speed: 35 WPM with 95%+ accuracy for Odisha state clerical & skill evaluations.',
      'Duration: 10 Minutes (adjustable to 5 or 15 minutes in the toolbar).',
      'Ideal for OSSC, OSSSC, and Odisha Secretariat/Court preparation.',
    ],
    guideParagraphs: [
      'Odisha state recruitment exams involving typing or computer skill proficiency reward candidates who combine steady 35+ WPM speed with clean spelling and formatting. Use Passage 1–3 here to test yourself with both highlight ON and OFF.',
    ],
    passages: ENGLISH_PASSAGES,
  },
  {
    slug: 'free-practice-english',
    title: 'Free English Typing Speed Test (1–15 Min Custom Drill)',
    shortTitle: 'Free English Practice',
    category: 'Free Practice',
    language: 'English',
    fontNote: 'Standard QWERTY English',
    durationMinutes: 5,
    targetWpm: 35,
    maxErrorPercent: 5,
    backspaceAllowed: true,
    highlightDefault: true,
    badge: 'Custom Timer',
    summary: 'Flexible English typing practice arena with 1, 2, 5, 10, or 15 minute timer and live WPM & accuracy feedback.',
    rules: [
      'Choose any duration (1, 2, 5, 10, or 15 minutes) from the toolbar.',
      'Toggle Word Highlight ON/OFF or restrict Backspace to simulate strict exam conditions.',
      'Tracks Gross WPM, Net WPM, KDPH, Accuracy %, and saved attempt history locally.',
    ],
    guideParagraphs: [
      'Use this free practice mode for daily finger warm-ups or strict timed simulations. Try a 2-minute drill with Highlight ON for speed building, followed by a 10-minute test with Highlight OFF and Backspace Disabled to sharpen accuracy.',
    ],
    passages: ENGLISH_PASSAGES,
  },
  {
    slug: 'free-practice-hindi',
    title: 'Free Hindi Typing Practice (Mangal Inscript & Remington)',
    shortTitle: 'Free Hindi Practice',
    category: 'Free Practice',
    language: 'Hindi',
    fontNote: 'Mangal Inscript / Remington / Native OS IME',
    durationMinutes: 5,
    targetWpm: 25,
    maxErrorPercent: 5,
    backspaceAllowed: true,
    highlightDefault: true,
    badge: 'Hindi | Custom Timer',
    summary: 'Flexible Hindi Unicode typing practice with built-in Inscript, Remington, or OS IME support.',
    rules: [
      'Works directly in your browser using Built-in Mangal Inscript, Built-in Remington, or Windows Hindi IME.',
      'Choose 1, 2, 5, 10, or 15 minute duration.',
      'Review word-by-word matra and spelling errors immediately after submission.',
    ],
    guideParagraphs: [
      'This Hindi practice arena lets you build speed cleanly without needing third-party desktop software. Switch keyboard mode right above the typing box depending on whether your computer has Windows Hindi IME active or not.',
    ],
    passages: HINDI_PASSAGES,
  },
];

export function getTypingExamBySlug(slug: string): TypingExamConfig | undefined {
  return TYPING_EXAMS.find(e => e.slug === slug);
}
