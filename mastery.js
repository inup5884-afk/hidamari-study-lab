/**
 * 1問ごとの習熟度3段階（CU24）
 */

export const MASTERY_SPACED = 'spaced';
export const MASTERY_SELF = 'self';
export const MASTERY_PRACTICE = 'practice';

function isObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function safeInt(v, fallback = 0) {
  return Number.isFinite(v) && Number.isSafeInteger(v) && v >= 0 ? v : fallback;
}

export function normalizeMasteryRow(row) {
  if (!isObject(row)) return null;
  const oldShape = Number.isSafeInteger(row.clean);
  const correct = Number.isSafeInteger(row.correct) ? safeInt(row.correct)
    : oldShape ? safeInt(row.clean) : 0;
  const wrong = Number.isSafeInteger(row.wrong) ? safeInt(row.wrong)
    : oldShape ? safeInt(row.dirtyStreak) : 0;
  const correctStreak = Number.isSafeInteger(row.correctStreak) ? safeInt(row.correctStreak)
    : oldShape ? safeInt(row.clean) : 0;
  const hasNonRetryField = Number.isSafeInteger(row.nonRetryCorrect);
  const nonRetryCorrect = hasNonRetryField ? safeInt(row.nonRetryCorrect) : null;
  const spacedCorrect = Number.isSafeInteger(row.spacedCorrect) ? safeInt(row.spacedCorrect) : 0;
  return {
    correct,
    wrong,
    correctStreak,
    nonRetryCorrect,
    hasNonRetryField,
    spacedCorrect,
    attempts: correct + wrong
  };
}

/**
 * @param {object} raw itemProgress 行
 * @returns {'spaced'|'self'|'practice'|null} 数えないとき null（未回答・時間切れのみ等）
 */
export function itemMasteryStage(raw) {
  const norm = normalizeMasteryRow(raw);
  if (!norm || norm.attempts <= 0) return null;
  // 将来: raw.hint === true のときヒントあり正解は 練習中
  if (isObject(raw) && raw.hint === true) return MASTERY_PRACTICE;

  if (norm.spacedCorrect >= 1 && norm.correctStreak >= 1) return MASTERY_SPACED;

  const nonRetryOk = norm.hasNonRetryField
    ? norm.nonRetryCorrect >= 1
    : norm.correct >= 1;
  if (nonRetryOk && norm.correctStreak >= 1) return MASTERY_SELF;

  return MASTERY_PRACTICE;
}

const EMPTY_COUNTS = () => ({ spaced: 0, self: 0, practice: 0 });

/**
 * @param {object} itemProgress
 * @param {(itemId: string) => string} subjectForItemId 教科名（未分類は「そのほか」）
 * @param {{ skipUnlisted?: boolean }} opts skipUnlisted: 「そのほか」を数えない
 */
export function masteryCountsBySubject(itemProgress, subjectForItemId, opts = {}) {
  const out = new Map();
  const ensure = sub => {
    if (!out.has(sub)) out.set(sub, EMPTY_COUNTS());
    return out.get(sub);
  };
  if (!isObject(itemProgress)) return out;
  for (const [id, raw] of Object.entries(itemProgress)) {
    const stage = itemMasteryStage(raw);
    if (!stage) continue;
    const subject = subjectForItemId(id);
    if (opts.skipUnlisted && subject === 'そのほか') continue;
    ensure(subject)[stage]++;
  }
  return out;
}