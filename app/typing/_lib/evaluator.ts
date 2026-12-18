/**
 * Exam-accurate typing speed & error evaluator (SSC / RRB / UPSSSC / High Court rules).
 * Pure TypeScript, zero external dependencies.
 */

export type MistakeKind = 'correct' | 'wrong' | 'skipped' | 'extra';

export interface WordDiffItem {
  expected: string;
  typed: string;
  status: MistakeKind;
}

export interface EvaluationResult {
  grossWpm: number;
  netWpm: number;
  kdph: number;
  accuracy: number;
  errorPercent: number;
  totalKeystrokes: number;
  correctChars: number;
  totalTypedChars: number;
  expectedWords: number;
  typedWords: number;
  correctWords: number;
  fullMistakes: number;
  halfMistakes: number;
  totalErrorWords: number;
  backspaces: number;
  elapsedSeconds: number;
  scoringRule: 'ssc' | 'rrb' | 'court' | 'state';
  rrbExemptMistakes?: number;
  rrbPenalizableMistakes?: number;
  rrbNetWpm?: number;
  passed: boolean;
  diff: WordDiffItem[];
}

function tokenize(text: string): string[] {
  return text.trim().split(/\s+/).filter(Boolean);
}

/**
 * Aligns typed words against expected words using bounded DP (edit distance)
 * so one skipped or extra word does not cascade errors through the rest of the passage.
 */
function alignWords(expected: string[], typed: string[]): WordDiffItem[] {
  const n = expected.length;
  const m = typed.length;

  // For typical exam passages (<= 600 words), full or banded DP is instantaneous (<5ms)
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = 0; i <= n; i++) dp[i][0] = i;
  for (let j = 0; j <= m; j++) dp[0][j] = j;

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      if (expected[i - 1] === typed[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  const out: WordDiffItem[] = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && expected[i - 1] === typed[j - 1]) {
      out.push({ expected: expected[i - 1], typed: typed[j - 1], status: 'correct' });
      i--;
      j--;
    } else if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + 1) {
      out.push({ expected: expected[i - 1], typed: typed[j - 1], status: 'wrong' });
      i--;
      j--;
    } else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) {
      out.push({ expected: expected[i - 1], typed: '', status: 'skipped' });
      i--;
    } else {
      out.push({ expected: '', typed: typed[j - 1], status: 'extra' });
      j--;
    }
  }

  return out.reverse();
}

function isHalfMistake(expected: string, typed: string): boolean {
  if (!expected || !typed) return false;
  // Case-only difference, trailing/leading punctuation difference, or single-character minor typo
  if (expected.toLowerCase() === typed.toLowerCase()) return true;
  const stripPunct = (s: string) => s.replace(/[.,;:!?'"()\-–—।]/g, '');
  if (stripPunct(expected) === stripPunct(typed) && stripPunct(expected).length > 0) return true;
  return false;
}

export function evaluateTypingTest(params: {
  passage: string;
  typedText: string;
  elapsedSeconds: number;
  backspaces: number;
  targetWpm: number;
  maxErrorPercent: number;
  scoringRule?: 'ssc' | 'rrb' | 'court' | 'state';
}): EvaluationResult {
  const { passage, typedText, backspaces, targetWpm, maxErrorPercent, scoringRule = 'state' } = params;
  const elapsedSeconds = Math.max(1, params.elapsedSeconds);
  const minutes = elapsedSeconds / 60;

  const expectedAll = tokenize(passage);
  const typedAll = tokenize(typedText);

  // Only evaluate up to the furthest expected position corresponding to typed words
  // so unreached words at the end of a long passage are not penalized as skipped.
  const evalLimit = Math.min(expectedAll.length, Math.max(typedAll.length, 0));
  const expectedSlice = expectedAll.slice(0, evalLimit);

  // Re-align against full passage prefix up to best match window (+ buffer for skips)
  const windowLen = Math.min(expectedAll.length, typedAll.length + 12);
  const alignedFull = alignWords(expectedAll.slice(0, windowLen), typedAll);

  // Trim trailing 'skipped' items that are simply unreached words at the end
  let endIdx = alignedFull.length;
  while (endIdx > 0 && alignedFull[endIdx - 1].status === 'skipped') {
    endIdx--;
  }
  const diff = alignedFull.slice(0, endIdx);

  let correctWords = 0;
  let fullMistakes = 0;
  let halfMistakes = 0;
  let correctChars = 0;

  for (const item of diff) {
    if (item.status === 'correct') {
      correctWords++;
      correctChars += item.expected.length + 1; // word + space
    } else if (item.status === 'wrong') {
      if (isHalfMistake(item.expected, item.typed)) {
        halfMistakes++;
      } else {
        fullMistakes++;
      }
    } else {
      // skipped or extra word counts as 1 full mistake in standard SSC/RRB evaluation
      fullMistakes++;
    }
  }

  const totalTypedChars = typedText.length;
  const totalErrorWords = fullMistakes + halfMistakes * 0.5;
  const grossWpm = Math.round((totalTypedChars / 5 / minutes) * 10) / 10;
  const rawNetWpm = (totalTypedChars / 5 - totalErrorWords) / minutes;
  const netWpm = Math.max(0, Math.round(rawNetWpm * 10) / 10);
  const kdph = Math.round((totalTypedChars / minutes) * 60);

  const denominator = Math.max(1, expectedSlice.length || typedAll.length);
  const errorPercent = Math.min(100, Math.round((totalErrorWords / denominator) * 1000) / 10);
  const accuracy = Math.max(0, Math.round((100 - errorPercent) * 10) / 10);

  let rrbExemptMistakes: number | undefined;
  let rrbPenalizableMistakes: number | undefined;
  let rrbNetWpm: number | undefined;
  let effectivePass = typedAll.length >= 10 && netWpm >= targetWpm && errorPercent <= maxErrorPercent;

  if (scoringRule === 'rrb') {
    rrbExemptMistakes = Math.floor(typedAll.length * 0.05 * 10) / 10;
    rrbPenalizableMistakes = Math.max(0, Math.round((totalErrorWords - rrbExemptMistakes) * 10) / 10);
    rrbNetWpm = Math.max(0, Math.round(((typedAll.length - rrbPenalizableMistakes * 10) / minutes) * 10) / 10);
    effectivePass = typedAll.length >= 10 && rrbNetWpm >= targetWpm;
  }

  return {
    grossWpm,
    netWpm: scoringRule === 'rrb' && typeof rrbNetWpm === 'number' ? rrbNetWpm : netWpm,
    kdph,
    accuracy,
    errorPercent,
    totalKeystrokes: totalTypedChars,
    correctChars: Math.min(totalTypedChars, correctChars),
    totalTypedChars,
    expectedWords: expectedAll.length,
    typedWords: typedAll.length,
    correctWords,
    fullMistakes,
    halfMistakes,
    totalErrorWords,
    backspaces,
    elapsedSeconds,
    scoringRule,
    rrbExemptMistakes,
    rrbPenalizableMistakes,
    rrbNetWpm,
    passed: effectivePass,
    diff,
  };
}
