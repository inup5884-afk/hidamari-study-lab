/**
 * おうちの人用「学習の分析」— 依存なし ES モジュール（CU1 ステージ）
 */

const _masteryAssetV = (typeof document !== 'undefined' && document.querySelector('meta[name="asset-version"]')?.content) || '';
const {
  itemMasteryStage,
  masteryCountsBySubject,
  MASTERY_SPACED,
  MASTERY_SELF,
  MASTERY_PRACTICE
} = await import(new URL(`./mastery.js?v=${encodeURIComponent(_masteryAssetV)}`, import.meta.url));

function isObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function safeInt(v, fallback = 0) {
  return Number.isFinite(v) && Number.isSafeInteger(v) && v >= 0 ? v : fallback;
}

function parseYmd(text) {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const [y, m, d] = text.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
  return text;
}

function addDays(ymd, delta) {
  const p = parseYmd(ymd);
  if (!p) return null;
  const [y, m, d] = p.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function fileStem(file) {
  return typeof file === 'string' ? file.replace(/\.json$/i, '') : '';
}

function buildPackMap(packIndex) {
  const map = new Map();
  if (isObject(packIndex) && Array.isArray(packIndex.packs)) {
    for (const pack of packIndex.packs) {
      if (isObject(pack) && typeof pack.id === 'string') {
        map.set(pack.id, {
          id: pack.id,
          title: typeof pack.title === 'string' ? pack.title : pack.id,
          subject: typeof pack.subject === 'string' ? pack.subject : 'そのほか',
          questionCount: safeInt(pack.questionCount),
          file: typeof pack.file === 'string' ? pack.file : ''
        });
      }
    }
  }
  return map;
}

function buildItemPackLookup(packIndex) {
  const byIdPrefix = [];
  const byPackId = buildPackMap(packIndex);
  if (isObject(packIndex) && Array.isArray(packIndex.packs)) {
    for (const pack of packIndex.packs) {
      if (!isObject(pack) || typeof pack.id !== 'string') continue;
      const stem = fileStem(pack.file);
      if (stem) byIdPrefix.push({ stem, packId: pack.id });
      if (pack.mode === 'legacy' && pack.file === 'books/study_en_spelling/problems.json') {
        byIdPrefix.push({ stem: 'word:', packId: pack.id, prefixOnly: true });
      }
      if (pack.mode === 'legacy' && pack.file === 'books/study_math100/problems.json') {
        byIdPrefix.push({ stem: 'math100:', packId: pack.id, prefixOnly: true });
      }
    }
  }
  byIdPrefix.sort((a, b) => b.stem.length - a.stem.length);
  return { byIdPrefix, byPackId };
}

function packIdForItemId(itemId, lookup) {
  if (typeof itemId !== 'string') return null;
  if (itemId.startsWith('proverb.ja.current|')) return null;
  for (const row of lookup.byIdPrefix) {
    if (row.prefixOnly ? itemId.startsWith(row.stem) : itemId.startsWith(`${row.stem}-`)) return row.packId;
  }
  return null;
}

function isCurrentItemId(itemId, lookup, packIndex) {
  if (!isObject(packIndex) || !Array.isArray(packIndex.packs) || !packIndex.packs.some(pack => isObject(pack) && typeof pack.id === 'string')) return true;
  if (itemId.startsWith('proverb.ja.current|')) return true;
  return !!packIdForItemId(itemId, lookup);
}

function subjectListFromIndex(packIndex) {
  if (isObject(packIndex) && Array.isArray(packIndex.subjects) && packIndex.subjects.length) {
    return [...packIndex.subjects];
  }
  const set = new Set();
  if (isObject(packIndex) && Array.isArray(packIndex.packs)) {
    for (const pack of packIndex.packs) {
      if (isObject(pack) && typeof pack.subject === 'string') set.add(pack.subject);
    }
  }
  return [...set];
}

function subjectQuestionTotals(packMap) {
  const totals = new Map();
  for (const meta of packMap.values()) {
    const sub = meta.subject || 'そのほか';
    totals.set(sub, (totals.get(sub) || 0) + safeInt(meta.questionCount));
  }
  return totals;
}

function legacyCompletedSongCount(state) {
  const records = state?.legacy?.rhythmBestRecords;
  if (!isObject(records)) return 0;
  return new Set(Object.keys(records).map(id => id.split('|')[0]).filter(Boolean)).size;
}

function getItemCatalog(state) {
  if (!isObject(state) || !isObject(state.itemCatalog)) return new Map();
  const out = new Map();
  for (const [id, row] of Object.entries(state.itemCatalog)) {
    if (typeof id !== 'string' || !isObject(row)) continue;
    out.set(id, {
      prompt: typeof row.prompt === 'string' ? row.prompt : '',
      answer: typeof row.display === 'string' && row.display ? row.display
        : (typeof row.answer === 'string' ? row.answer : (typeof row.correctAnswer === 'string' ? row.correctAnswer : ''))
    });
  }
  return out;
}

function normalizeItemRow(row) {
  if (!isObject(row)) return null;
  const oldShape = Number.isSafeInteger(row.clean);
  const correct = Number.isSafeInteger(row.correct) ? safeInt(row.correct)
    : oldShape ? safeInt(row.clean) : 0;
  const wrong = Number.isSafeInteger(row.wrong) ? safeInt(row.wrong)
    : oldShape ? safeInt(row.dirtyStreak) : 0;
  const correctStreak = Number.isSafeInteger(row.correctStreak) ? safeInt(row.correctStreak)
    : oldShape ? safeInt(row.clean) : 0;
  const nextReviewDate = parseYmd(row.nextReviewDate);
  const lastDate = parseYmd(row.lastDate);
  return { correct, wrong, correctStreak, nextReviewDate, lastDate, attempts: correct + wrong };
}

function currentStreak(playDates, today) {
  const set = new Set(playDates);
  if (!set.size) return 0;
  let d = today;
  if (!set.has(d)) d = addDays(d, -1);
  let count = 0;
  while (d && set.has(d)) {
    count++;
    d = addDays(d, -1);
  }
  return count;
}

function ratePct(answered, correct) {
  if (!answered) return null;
  return Math.round((correct / answered) * 1000) / 10;
}

function formatRate(answered, correct) {
  const pct = ratePct(answered, correct);
  if (pct === null) return '—';
  return `${pct}%`;
}

function weekStartMonday(ymd) {
  const p = parseYmd(ymd);
  if (!p) return null;
  const [y, m, d] = p.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const dow = (dt.getDay() + 6) % 7;
  dt.setDate(dt.getDate() - dow);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export const PARENT_SETTINGS_STORAGE_KEY = 'nekoStudy.parentSettings.v1';
export const DEFAULT_PARENT_WEEKLY_GOAL_DAYS = 4;

const WEEKDAY_LABELS = ['月', '火', '水', '木', '金', '土', '日'];

export function parseParentSettingsJson(raw) {
  if (raw === null || raw === undefined || raw === '') {
    return { weeklyGoalDays: DEFAULT_PARENT_WEEKLY_GOAL_DAYS };
  }
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!isObject(parsed)) return { weeklyGoalDays: DEFAULT_PARENT_WEEKLY_GOAL_DAYS };
    const g = parsed.weeklyGoalDays;
    if (Number.isSafeInteger(g) && g >= 1 && g <= 7) return { weeklyGoalDays: g };
  } catch (_e) { /* ignore */ }
  return { weeklyGoalDays: DEFAULT_PARENT_WEEKLY_GOAL_DAYS };
}

function readParentSettings() {
  if (typeof localStorage === 'undefined') {
    return { weeklyGoalDays: DEFAULT_PARENT_WEEKLY_GOAL_DAYS };
  }
  try {
    return parseParentSettingsJson(localStorage.getItem(PARENT_SETTINGS_STORAGE_KEY));
  } catch (_e) {
    return { weeklyGoalDays: DEFAULT_PARENT_WEEKLY_GOAL_DAYS };
  }
}

function writeParentSettings(settings) {
  if (typeof localStorage === 'undefined') return;
  const goal = parseParentSettingsJson(settings).weeklyGoalDays;
  try {
    localStorage.setItem(PARENT_SETTINGS_STORAGE_KEY, JSON.stringify({ weeklyGoalDays: goal }));
  } catch (_e) { /* ignore */ }
}

function itemSucceededInRange(raw, startYmd, endYmd) {
  if (!isObject(raw)) return false;
  // Timeouts update only lastAttemptDate. Older saves have only lastDate.
  const success = parseYmd(raw.lastCorrectDate) || parseYmd(raw.lastDate);
  if (!success || success < startYmd || success > endYmd) return false;
  const norm = normalizeItemRow(raw);
  return norm && norm.attempts > 0;
}

function sumDailyWeek(daily, packMap, weekStart, today) {
  const weekEnd = addDays(weekStart, 6);
  const end = weekEnd && weekEnd < today ? weekEnd : today;
  let activeDays = 0;
  let answered = 0;
  let retryAnswered = 0;
  let retryCorrect = 0;
  let studyMs = 0;
  let playedDayWithoutMs = false;
  const activeDaySet = new Set();

  if (!isObject(daily)) {
    return { activeDays, answered, retryAnswered, retryCorrect, studyMs, playedDayWithoutMs, activeDaySet, weekEnd };
  }

  for (const [day, packs] of Object.entries(daily)) {
    if (!parseYmd(day) || day < weekStart || day > end || !isObject(packs)) continue;
    let dayAnswered = 0;
    let dayRetries = 0;
    let dayMs = 0;
    let dayHasMsField = false;
    for (const row of Object.values(packs)) {
      if (!isObject(row)) continue;
      dayAnswered += safeInt(row.answered);
      const retries = safeInt(row.retryAnswered);
      dayRetries += retries;
      retryCorrect += Math.min(safeInt(row.retryCorrect), retries);
      if (Number.isSafeInteger(row.studyMs) && row.studyMs >= 0) {
        dayHasMsField = true;
        dayMs += safeInt(row.studyMs);
      }
    }
    if (dayAnswered > 0 || dayRetries > 0) {
      activeDays++;
      activeDaySet.add(day);
      answered += dayAnswered;
      retryAnswered += dayRetries;
      studyMs += dayMs;
      if (!dayHasMsField) playedDayWithoutMs = true;
    }
  }
  return { activeDays, answered, retryAnswered, retryCorrect, studyMs, playedDayWithoutMs, activeDaySet, weekEnd };
}

function weeklyMasteryAchievements(itemProgress, lookup, weekStart, today) {
  const spaced = [];
  const self = [];
  const bySubjectSpaced = new Map();
  const bySubjectSelf = new Map();
  if (!isObject(itemProgress)) {
    return { spaced, self, spacedCount: 0, selfCount: 0, bySubjectSpaced, bySubjectSelf };
  }
  for (const [id, raw] of Object.entries(itemProgress)) {
    if (!itemSucceededInRange(raw, weekStart, today)) continue;
    const stage = itemMasteryStage(raw);
    if (stage === MASTERY_SPACED) {
      spaced.push(id);
      const sub = subjectForItemProgressId(id, lookup);
      if (isListedSubject(sub)) bySubjectSpaced.set(sub, (bySubjectSpaced.get(sub) || 0) + 1);
    } else if (stage === MASTERY_SELF) {
      self.push(id);
      const sub = subjectForItemProgressId(id, lookup);
      if (isListedSubject(sub)) bySubjectSelf.set(sub, (bySubjectSelf.get(sub) || 0) + 1);
    }
  }
  return {
    spaced,
    self,
    spacedCount: spaced.length,
    selfCount: self.length,
    bySubjectSpaced,
    bySubjectSelf
  };
}

function reviewDueBreakdown(itemProgress, lookup, packMap, today, days) {
  const end = addDays(today, days - 1);
  const bySubject = new Map();
  const byPack = new Map();
  let total = 0;
  if (!isObject(itemProgress) || !end) return { total, bySubject, byPack, topSubject: null, topPackId: null };
  for (const [id, raw] of Object.entries(itemProgress)) {
    const norm = normalizeItemRow(raw);
    if (!norm?.nextReviewDate) continue;
    if (norm.nextReviewDate < today || norm.nextReviewDate > end) continue;
    total++;
    const sub = subjectForItemProgressId(id, lookup);
    if (isListedSubject(sub)) bySubject.set(sub, (bySubject.get(sub) || 0) + 1);
    const packId = packIdForItemId(id, lookup);
    if (packId) byPack.set(packId, (byPack.get(packId) || 0) + 1);
  }
  let topSubject = null;
  let topSubjectCount = 0;
  for (const [sub, n] of bySubject) {
    if (n > topSubjectCount) { topSubject = sub; topSubjectCount = n; }
  }
  let topPackId = null;
  let topPackCount = 0;
  for (const [pid, n] of byPack) {
    if (n > topPackCount) { topPackId = pid; topPackCount = n; }
  }
  return { total, bySubject, byPack, topSubject, topSubjectCount, topPackId, topPackCount };
}

function formatWeeklyVoiceHint(quote, note) {
  const q = `「${quote}」`;
  return note ? `${q} ${note}` : q;
}

export function isWeeklyVoiceHintFormatted(text) {
  if (typeof text !== 'string' || !text.startsWith('「')) return false;
  const end = text.indexOf('」');
  if (end <= 1) return false;
  const inner = text.slice(1, end);
  if (!inner.trim()) return false;
  if (inner.includes('ください') || inner.includes('あげて')) return false;
  return true;
}

function buildWeeklyVoiceHint(achieve, activeDays, goalDays) {
  if (achieve.spacedCount > 0) {
    return formatWeeklyVoiceHint('日を あけても できた ところが あったね', 'ほめてあげてください。');
  }
  if (achieve.selfCount > 0) {
    return formatWeeklyVoiceHint('自分で 解けた ところが あったね', '小さな 一歩を たたえてあげてください。');
  }
  if (activeDays >= goalDays && activeDays > 0) {
    return formatWeeklyVoiceHint('今週も つづけられたね', '目標の 日数に 届いています。無理のない ペースが 続いています。');
  }
  if (activeDays > 0) {
    return formatWeeklyVoiceHint('取り組めた 日が あったね', 'ねぎらう ひとことを かけてあげてください。');
  }
  return formatWeeklyVoiceHint('いっしょに がんばろう', 'はじめるのが いちばん むずかしい ときも あります。ペースを 話してみてください。');
}

function buildWeeklyAchievementText(achieve, packMap, lookup) {
  const total = achieve.spacedCount + achieve.selfCount;
  if (!total) {
    return '今週は まだ「自力でできた」「復習で確認できた」と 記録された 問題は 少なめです。練習の 積み重ねも 大切です。';
  }
  const parts = [];
  if (achieve.spacedCount) parts.push(`復習で確認できた ${achieve.spacedCount}問`);
  if (achieve.selfCount) parts.push(`自力でできた ${achieve.selfCount}問`);
  let subjectNote = '';
  const subjectCounts = new Map();
  for (const [sub, n] of achieve.bySubjectSpaced) subjectCounts.set(sub, (subjectCounts.get(sub) || 0) + n);
  for (const [sub, n] of achieve.bySubjectSelf) subjectCounts.set(sub, (subjectCounts.get(sub) || 0) + n);
  let topSub = null;
  let topN = 0;
  for (const [sub, n] of subjectCounts) {
    if (n > topN) { topSub = sub; topN = n; }
  }
  if (topSub) subjectNote = `${topSub}を 中心に、`;
  return `今週 取り組んだ 問題のうち、${subjectNote}${parts.join('・')} が あります。`;
}

function buildNextPracticeText(due, packMap) {
  if (!due.total) {
    return 'これから7日で 予定されている 復習は まだ 少なめです。いまの ペースで 大丈夫です。';
  }
  const packMeta = due.topPackId ? packMap.get(due.topPackId) : null;
  const packTitle = packMeta?.title || '';
  const packSubject = packMeta?.subject;
  if (packTitle) {
    const sub = isListedSubject(packSubject) ? packSubject : (due.topSubject || '教科');
    return `これから7日で ${due.total}問 復習します。多いのは ${sub}の ${packTitle}（${due.topPackCount}問）です。`;
  }
  return `これから7日で ${due.total}問 復習します。`;
}

/**
 * @param {object} params
 * @param {object} params.daily
 * @param {object} params.itemProgress
 * @param {object} params.packIndex
 * @param {string} params.today YYYY-MM-DD
 * @param {number} [params.weeklyGoalDays]
 */
export function computeWeeklySummary({ daily, itemProgress, packIndex, today, weeklyGoalDays }) {
  const safeToday = parseYmd(today) || '2026-12-08';
  const goal = Number.isSafeInteger(weeklyGoalDays) && weeklyGoalDays >= 1 && weeklyGoalDays <= 7
    ? weeklyGoalDays
  : DEFAULT_PARENT_WEEKLY_GOAL_DAYS;
  const packMap = buildPackMap(packIndex);
  const lookup = buildItemPackLookup(packIndex);
  const weekStart = weekStartMonday(safeToday);
  const sums = sumDailyWeek(daily, packMap, weekStart, safeToday);
  const achieve = weeklyMasteryAchievements(itemProgress, lookup, weekStart, safeToday);
  const due = reviewDueBreakdown(itemProgress, lookup, packMap, safeToday, 7);
  const minutes = Math.round(sums.studyMs / 60000);
  const weekDays = [];
  for (let i = 0; i < 7; i++) {
    const day = addDays(weekStart, i);
    weekDays.push({
      ymd: day,
      label: WEEKDAY_LABELS[i],
      played: sums.activeDaySet.has(day),
      future: day > safeToday
    });
  }
  return {
    weekStart,
    activeDays: sums.activeDays,
    answered: sums.answered,
    retryAnswered: sums.retryAnswered,
    retryCorrect: sums.retryCorrect,
    studyMinutes: minutes,
    studyMsTotal: sums.studyMs,
    partialStudyTime: sums.playedDayWithoutMs,
    weeklyGoalDays: goal,
    weekDays,
    achievementText: buildWeeklyAchievementText(achieve, packMap, lookup),
    nextPracticeText: buildNextPracticeText(due, packMap),
    voiceHint: buildWeeklyVoiceHint(achieve, sums.activeDays, goal),
    masteryThisWeek: { spaced: achieve.spacedCount, self: achieve.selfCount },
    reviewDueNext7: due.total
  };
}

function renderWeeklySummarySection(state, packIndex, safeToday, settings) {
  const daily = isObject(state?.daily) ? state.daily : {};
  const itemProgress = isObject(state?.itemProgress) ? state.itemProgress : {};
  const data = computeWeeklySummary({
    daily,
    itemProgress,
    packIndex,
    today: safeToday,
    weeklyGoalDays: settings.weeklyGoalDays
  });

  const sec = el('section', 'pr-section pr-weekly');
  sec.append(el('p','pr-weekly-scope','勉強と高校入試の記録です。物語と生徒会戦は上の「勉強時間と記録」に含まれます。'));
  sec.append(el('h2', 'pr-section-title', '今週の まとめ'));

  const statGrid = el('div', 'pr-weekly-stats');
  statGrid.append(statCard('取り組んだ日', String(data.activeDays), null));
  statGrid.append(statCard('挑戦した問題', `${data.answered}問`, null));
  const noTimeYet = data.partialStudyTime && !data.studyMsTotal;
  const timeHint = noTimeYet ? '（時間の 記録は まだ ありません）' : data.partialStudyTime ? '（記録の ある 日だけ）' : null;
  const timeText = noTimeYet ? '—' : (data.studyMsTotal > 0 && data.studyMinutes < 1) ? '1分未満' : `${data.studyMinutes}分`;
  statGrid.append(statCard('問題に取り組んだ時間', timeText, timeHint));
  sec.append(statGrid);
  if (data.retryAnswered) {
    sec.append(el('p', 'pr-weekly-body', `解き直し　${data.retryAnswered}問中 ${data.retryCorrect}問正解（正答率には含みません）`));
  }

  const goalRow = el('div', 'pr-weekly-goal');
  goalRow.append(el('p', 'pr-weekly-goal-line', `${data.activeDays}日 / 目標${data.weeklyGoalDays}日`));
  const dots = el('div', 'pr-weekly-dots');
  for (const d of data.weekDays) {
    const dot = el('span', 'pr-weekly-dot');
    dot.append(el('span', 'pr-weekly-dot-label', d.label));
    const mark = el('span', 'pr-weekly-dot-mark', d.played ? '✓' : '○');
    dot.append(mark);
    if (d.future) dot.classList.add('pr-weekly-dot--future');
    else if (d.played) dot.classList.add('pr-weekly-dot--done');
    dots.append(dot);
  }
  goalRow.append(dots);

  const goalEdit = el('div', 'pr-weekly-goal-edit');
  const lab = el('label', 'pr-weekly-goal-setting');
  lab.append(el('span', null, '週の目標（日数）'));
  const sel = document.createElement('select');
  sel.className = 'pr-weekly-goal-select';
  sel.setAttribute('aria-label', '週の目標日数');
  for (let n = 1; n <= 7; n++) {
    const opt = document.createElement('option');
    opt.value = String(n);
    opt.textContent = String(n);
    if (n === data.weeklyGoalDays) opt.selected = true;
    sel.append(opt);
  }
  sel.addEventListener('change', () => {
    const v = safeInt(Number(sel.value), DEFAULT_PARENT_WEEKLY_GOAL_DAYS);
    if (v < 1 || v > 7) return;
    writeParentSettings({ weeklyGoalDays: v });
    const root = sec.closest('.pr-root');
    if (root) {
      const nextSettings = readParentSettings();
      replaceSection(root, '.pr-weekly', renderWeeklySummarySection(state, packIndex, safeToday, nextSettings));
    }
  });
  lab.append(sel);
  goalEdit.append(lab);
  goalRow.append(goalEdit);
  sec.append(goalRow);

  sec.append(el('h3', 'pr-weekly-subhead', 'できたこと'));
  sec.append(el('p', 'pr-weekly-body', data.achievementText));
  sec.append(el('h3', 'pr-weekly-subhead', '次の練習'));
  sec.append(el('p', 'pr-weekly-body', data.nextPracticeText));
  const voice = el('div', 'pr-weekly-voice');
  voice.append(el('h3', 'pr-weekly-subhead', '声かけのヒント'));
  voice.append(el('p', 'pr-weekly-voice-line', data.voiceHint));
  sec.append(voice);
  sec.append(el('p', 'pr-weekly-disclaimer', '表示は、取り組んだ問題の範囲で確認できた内容です。'));
  return sec;
}

function packWeeklyRates(summary, packId, weekStarts) {
  return weekStarts.map(ws => {
    const bucket = summary.byWeek.get(ws)?.byPack.get(packId) || { answered: 0, correct: 0 };
    const { answered, correct } = bucket;
    return { weekStart: ws, answered, correct, rate: ratePct(answered, correct) };
  });
}

function buildDailySummary(daily, packMap, today) {
  const byDay = new Map();
  const byWeek = new Map();
  const allPack = new Map();
  const allSubject = new Map();
  const recent28Pack = new Map();
  const previous28Pack = new Map();
  const recent28Subject = new Map();
  const previous28Subject = new Map();
  const recentStart = addDays(today, -27);
  const previousStart = addDays(today, -55);
  const previousEnd = addDays(today, -28);
  const playDates = [];
  const total = () => ({ answered: 0, correct: 0 });
  const add = (map, key, a, c) => {
    if (!map.has(key)) map.set(key, total());
    const v = map.get(key); v.answered += a; v.correct += c;
  };
  if (!isObject(daily)) {
    return { byDay, byWeek, allPack, allSubject, recent28Pack, previous28Pack, recent28Subject, previous28Subject, playDates: [] };
  }
  for (const [day, packs] of Object.entries(daily)) {
    if (!parseYmd(day) || day > today || !isObject(packs)) continue;
    const dayBucket = { total: total(), byPack: new Map(), bySubject: new Map() };
    let dayPlayed = false;
    const ws = weekStartMonday(day);
    if (!byWeek.has(ws)) byWeek.set(ws, { total: total(), byPack: new Map(), bySubject: new Map() });
    const weekBucket = byWeek.get(ws);
    for (const [packId, row] of Object.entries(packs)) {
      if (!isObject(row)) continue;
      const a = safeInt(row.answered), c = Math.min(safeInt(row.correct), a);
      if (a > 0 || safeInt(row.retryAnswered) > 0) dayPlayed = true;
      const subject = packMap.get(packId)?.subject || 'そのほか';
      for (const b of [dayBucket, weekBucket]) {
        b.total.answered += a; b.total.correct += c;
        add(b.byPack, packId, a, c); add(b.bySubject, subject, a, c);
      }
      add(allPack, packId, a, c); add(allSubject, subject, a, c);
      if (day >= recentStart && day <= today) {
        add(recent28Pack, packId, a, c);
        add(recent28Subject, subject, a, c);
      }
      if (day >= previousStart && day <= previousEnd) {
        add(previous28Pack, packId, a, c);
        add(previous28Subject, subject, a, c);
      }
    }
    if (dayPlayed) playDates.push(day);
    byDay.set(day, dayBucket);
  }
  return { byDay, byWeek, allPack, allSubject, recent28Pack, previous28Pack, recent28Subject, previous28Subject, playDates };
}

function sumSummaryRange(summary, startYmd, endYmd, field = 'total', key = null) {
  const out = { answered: 0, correct: 0 };
  for (const [day, bucket] of summary.byDay) {
    if (day < startYmd || day > endYmd) continue;
    const value = key === null ? bucket[field] : bucket[field].get(key);
    if (value) { out.answered += value.answered; out.correct += value.correct; }
  }
  return out;
}

function lastNWeekStarts(today, n) {
  const ws = weekStartMonday(today);
  const starts = [];
  let cur = ws;
  for (let i = 0; i < n; i++) {
    starts.unshift(cur);
    cur = addDays(cur, -7);
  }
  return starts;
}

function compareWeeksMessage(thisWeek, lastWeek) {
  const diff = thisWeek.answered - lastWeek.answered;
  if (thisWeek.answered === 0 && lastWeek.answered === 0) {
    return 'この1週間は、まだ きろくが ありません。';
  }
  if (diff > 0) {
    return `先週より ${diff}問 多く できました。ゆっくりで 大丈夫です。`;
  }
  if (diff < 0) {
    return `先週より ${-diff}問 すうしょう 少なめでした。休みの日も あって いいですよ。`;
  }
  return '先週と おなじ くらいの 問題数です。';
}

function packAccuracyFromMap(map, packId) {
  const { answered, correct } = map.get(packId) || { answered: 0, correct: 0 };
  return { answered, correct, rate: ratePct(answered, correct) };
}

function findGrowingAndFocus(summary, packMap, today) {
  const packIds = [...summary.allPack.keys()];
  const growing = [];
  const focus = [];
  for (const packId of packIds) {
    const recent = packAccuracyFromMap(summary.recent28Pack, packId);
    const prev = packAccuracyFromMap(summary.previous28Pack, packId);
    const meta = packMap.get(packId) || { title: packId, subject: 'そのほか' };
    if (recent.answered >= 5 && prev.answered >= 3 && recent.rate !== null && prev.rate !== null) {
      if (recent.rate > prev.rate + 2) {
        growing.push({ ...meta, packId, delta: Math.round((recent.rate - prev.rate) * 10) / 10, recentRate: recent.rate });
      }
    }
    if (recent.answered >= 8 && recent.rate !== null && recent.rate < 70) {
      focus.push({ ...meta, packId, rate: recent.rate, answered: recent.answered });
    }
  }
  growing.sort((a, b) => b.delta - a.delta);
  focus.sort((a, b) => a.rate - b.rate || b.answered - a.answered);
  return { growing: growing.slice(0, 5), focus: focus.slice(0, 5) };
}

export function weakItems(itemProgress, itemCatalog, today, packIndex) {
  const rows = [];
  if (!isObject(itemProgress)) return rows;
  const itemLookup = buildItemPackLookup(packIndex);
  for (const [id, raw] of Object.entries(itemProgress)) {
    if (!isCurrentItemId(id, itemLookup, packIndex)) continue;
    const norm = normalizeItemRow(raw);
    if (!norm || norm.wrong <= 0) continue;
    const meta = itemCatalog.get(id);
    const legacyProverb = id.startsWith('proverb.ja.current|');
    rows.push({
      id,
      wrong: norm.wrong,
      correct: norm.correct,
      prompt: meta?.prompt || (legacyProverb ? 'ことわざ（前の ゲームの きろく）' : '（この問題は いまの きょうざいに ありません）'),
      answer: meta?.answer || '—',
      nextReviewDate: norm.nextReviewDate
    });
  }
  rows.sort((a, b) => b.wrong - a.wrong || b.correct - a.correct);
  return rows.slice(0, 10);
}

export function mostMissedItemIds(state, limit = 10, packIndex) {
  if (!isObject(state) || !isObject(state.itemProgress) || !Number.isSafeInteger(limit) || limit < 1) return [];
  const itemLookup = buildItemPackLookup(packIndex);
  return Object.entries(state.itemProgress).filter(([id]) => isCurrentItemId(id, itemLookup, packIndex))
    .map(([id, raw]) => ({id,wrong:normalizeItemRow(raw)?.wrong||0,correct:normalizeItemRow(raw)?.correct||0}))
    .filter(row=>row.wrong>0).sort((a,b)=>b.wrong-a.wrong||b.correct-a.correct).slice(0,limit).map(row=>row.id);
}

export function renderParentWeakSection(container, state, catalog, today, packIndex) {
  const safeToday=parseYmd(today)||parseYmd(new Date().toISOString().slice(0,10))||'2026-12-08';
  const itemProgress=isObject(state)&&isObject(state.itemProgress)?state.itemProgress:{};
  const itemCatalog=getItemCatalog({itemCatalog:catalog});
  const root=container.classList.contains('pr-root')?container:container.querySelector('.pr-root');
  const activePackIndex=packIndex||root?.fx2PackIndex;
  const weak=weakItems(itemProgress,itemCatalog,safeToday,activePackIndex),due=reviewDueCount(itemProgress,safeToday,activePackIndex);
  const weakSec=el('section','pr-section pr-weak');
  weakSec.append(el('h2','pr-section-title','くふう してみよう'));
  weakSec.append(el('p','pr-review-due',`きょう 復習の 日が 来ている 問題: ${due}問`));
  if(!weak.length)weakSec.append(el('p','pr-muted','まだ きろくが ありません'));
  else{
    const table=el('div','pr-weak-table'),head=el('div','pr-weak-row pr-weak-head');
    head.append(el('span',null,'問題'));head.append(el('span',null,'正解'));head.append(el('span',null,'まちがえ'));table.append(head);
    for(const w of weak){const row=el('div','pr-weak-row');row.append(el('span','pr-weak-prompt',w.prompt));row.append(el('span','pr-weak-answer',w.answer));row.append(el('span','pr-weak-count',String(w.wrong)));table.append(row)}
    weakSec.append(table);
  }
  const previous=root?.querySelector('.pr-weak');
  if(previous)previous.replaceWith(weakSec);else root?.append(weakSec);
}

export function renderParentWeakLoading(container) {
  const weakSec=el('section','pr-section pr-weak');
  weakSec.append(el('h2','pr-section-title','くふう してみよう'));
  weakSec.append(el('p','pr-muted','にがての 問題を よみこみちゅう…'));
  const root=container.classList.contains('pr-root')?container:container.querySelector('.pr-root');
  const previous=root?.querySelector('.pr-weak');
  if(previous)previous.replaceWith(weakSec);else root?.append(weakSec);
}

export function reviewDueCount(itemProgress, today, packIndex) {
  let n = 0;
  if (!isObject(itemProgress)) return 0;
  const itemLookup = buildItemPackLookup(packIndex);
  for (const [id, raw] of Object.entries(itemProgress)) {
    if (!isCurrentItemId(id, itemLookup, packIndex)) continue;
    const norm = normalizeItemRow(raw);
    if (!norm || !norm.nextReviewDate) continue;
    if (norm.nextReviewDate <= today) n++;
  }
  return n;
}

function drawWeeklyChart(svg, series, weekLabels) {
  const NS = 'http://www.w3.org/2000/svg';
  const width = 280;
  const height = 120;
  const pad = { l: 32, r: 8, t: 14, b: 28 };
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('role', 'img');
  const plotW = width - pad.l - pad.r;
  const plotH = height - pad.t - pad.b;
  const n = series.length;
  if (!n) {
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', String(width / 2));
    t.setAttribute('y', String(height / 2));
    t.setAttribute('text-anchor', 'middle');
    t.setAttribute('class', 'pr-svg-empty');
    t.textContent = 'まだ きろくが ありません';
    svg.append(t);
    return;
  }
  const barW = plotW / n - 4;
  series.forEach((pt, i) => {
    const x = pad.l + i * (plotW / n) + 2;
    const rate = pt.rate === null ? 0 : Math.min(100, Math.max(0, pt.rate));
    const h = (rate / 100) * plotH;
    const rect = document.createElementNS(NS, 'rect');
    rect.setAttribute('x', String(x));
    rect.setAttribute('y', String(pad.t + plotH - h));
    rect.setAttribute('width', String(barW));
    rect.setAttribute('height', String(h));
    rect.setAttribute('class', 'pr-bar');
    rect.setAttribute('rx', '3');
    svg.append(rect);
    const val = document.createElementNS(NS, 'text');
    val.setAttribute('x', String(x + barW / 2));
    val.setAttribute('y', String(pad.t + plotH - h - 4));
    val.setAttribute('text-anchor', 'middle');
    val.setAttribute('class', 'pr-bar-label');
    val.textContent = pt.answered ? `${rate}%` : '—';
    svg.append(val);
    const lab = document.createElementNS(NS, 'text');
    lab.setAttribute('x', String(x + barW / 2));
    lab.setAttribute('y', String(height - 6));
    lab.setAttribute('text-anchor', 'middle');
    lab.setAttribute('class', 'pr-week-label');
    lab.textContent = weekLabels[i] || '';
    svg.append(lab);
  });
}

function buildCalendar(grid, playDates, today) {
  const ws = addDays(weekStartMonday(today), -49);
  let cur = ws;
  const playSet = new Set(playDates);
  for (let i = 0; i < 56 && cur; i++) {
    const cell = el('div', 'pr-cal-day');
    const short = cur.slice(5).replace('-', '/');
    cell.append(el('span', 'pr-cal-date', short));
    if (cur <= today && playSet.has(cur)) {
      cell.dataset.played = '1';
      cell.append(el('span', 'pr-cal-mark', '○'));
    }
    grid.append(cell);
    cur = addDays(cur, 1);
  }
}

function statCard(label, value, hint) {
  const card = el('div', 'pr-stat');
  card.append(el('p', 'pr-stat-label', label));
  card.append(el('p', 'pr-stat-value', value));
  if (hint) card.append(el('p', 'pr-stat-hint', hint));
  return card;
}

function formatRateDelta(recent, prev) {
  if (!recent.answered && !prev.answered) return null;
  const r = ratePct(recent.answered, recent.correct);
  const p = ratePct(prev.answered, prev.correct);
  if (r === null || p === null) return { text: '比べられる データが まだ 少なめです', dir: '' };
  const diff = Math.round((r - p) * 10) / 10;
  if (diff > 0) return { text: `↑ 前の28日より +${diff}ポイント`, dir: 'up' };
  if (diff < 0) return { text: `↓ 前の28日より ${diff}ポイント`, dir: 'down' };
  return { text: '前の28日と おなじ くらい', dir: 'flat' };
}

const ORPHAN_SUBJECT_LABEL = 'そのほか';

function isListedSubject(subject) {
  return subject !== ORPHAN_SUBJECT_LABEL;
}

function subjectForItemProgressId(id, lookup) {
  const packId = packIdForItemId(id, lookup);
  return packId ? (lookup.byPackId.get(packId)?.subject || ORPHAN_SUBJECT_LABEL) : ORPHAN_SUBJECT_LABEL;
}

function countTouchedItemsBySubject(itemProgress, lookup) {
  const counts = new Map();
  if (!isObject(itemProgress)) return counts;
  for (const [id, raw] of Object.entries(itemProgress)) {
    const norm = normalizeItemRow(raw);
    if (!norm || norm.attempts <= 0) continue;
    const subject = subjectForItemProgressId(id, lookup);
    counts.set(subject, (counts.get(subject) || 0) + 1);
  }
  return counts;
}

function retentionBySubject(itemProgress, lookup) {
  return masteryCountsBySubject(
    itemProgress,
    id => subjectForItemProgressId(id, lookup),
    { skipUnlisted: true }
  );
}

export function reviewDueInDays(itemProgress, today, days, packIndex) {
  const end = addDays(today, days - 1);
  let n = 0;
  if (!isObject(itemProgress) || !end) return 0;
  const itemLookup = buildItemPackLookup(packIndex);
  for (const [id, raw] of Object.entries(itemProgress)) {
    if (!isCurrentItemId(id, itemLookup, packIndex)) continue;
    const norm = normalizeItemRow(raw);
    if (!norm?.nextReviewDate) continue;
    if (norm.nextReviewDate <= end) n++;
  }
  return n;
}

function dailyAnsweredSeries(summary, today, days = 28) {
  const series = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = addDays(today, -i);
    const bucket = summary.byDay.get(day);
    series.push({ day, answered: bucket?.total.answered || 0 });
  }
  return series;
}

function drawDailyVolumeChart(svg, series) {
  const NS = 'http://www.w3.org/2000/svg';
  const width = 320;
  const height = 110;
  const pad = { l: 8, r: 8, t: 12, b: 22 };
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('role', 'img');
  const plotW = width - pad.l - pad.r;
  const plotH = height - pad.t - pad.b;
  const n = series.length;
  const maxVal = Math.max(1, ...series.map(p => p.answered));
  if (!n) {
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', String(width / 2));
    t.setAttribute('y', String(height / 2));
    t.setAttribute('text-anchor', 'middle');
    t.setAttribute('class', 'pr-svg-empty');
    t.textContent = 'まだ きろくが ありません';
    svg.append(t);
    return { avg: 0, peakDay: null, peakVal: 0 };
  }
  const barW = plotW / n - 1;
  let total = 0;
  let peakVal = 0;
  let peakDay = null;
  series.forEach((pt, i) => {
    total += pt.answered;
    if (pt.answered > peakVal) { peakVal = pt.answered; peakDay = pt.day; }
    const x = pad.l + i * (plotW / n);
    const h = (pt.answered / maxVal) * plotH;
    const rect = document.createElementNS(NS, 'rect');
    rect.setAttribute('x', String(x));
    rect.setAttribute('y', String(pad.t + plotH - h));
    rect.setAttribute('width', String(Math.max(1, barW)));
    rect.setAttribute('height', String(h));
    rect.setAttribute('class', 'pr-vol-bar');
    rect.setAttribute('rx', '2');
    svg.append(rect);
    if (i % 7 === 0 || i === n - 1) {
      const lab = document.createElementNS(NS, 'text');
      lab.setAttribute('x', String(x + barW / 2));
      lab.setAttribute('y', String(height - 4));
      lab.setAttribute('text-anchor', 'middle');
      lab.setAttribute('class', 'pr-week-label');
      lab.textContent = pt.day.slice(5).replace('-', '/');
      svg.append(lab);
    }
  });
  return { avg: Math.round((total / n) * 10) / 10, peakDay, peakVal };
}

function drawRetentionBar(svg, counts) {
  const NS = 'http://www.w3.org/2000/svg';
  const width = 280;
  const height = 28;
  const total = counts.spaced + counts.self + counts.practice;
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('role', 'img');
  if (!total) {
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', '8');
    t.setAttribute('y', '18');
    t.setAttribute('class', 'pr-svg-empty');
    t.textContent = 'まだ きろくが ありません';
    svg.append(t);
    return;
  }
  const parts = [
    { key: 'spaced', n: counts.spaced, cls: 'pr-ret-spaced' },
    { key: 'self', n: counts.self, cls: 'pr-ret-self' },
    { key: 'practice', n: counts.practice, cls: 'pr-ret-practice' }
  ];
  let x = 0;
  for (const part of parts) {
    if (!part.n) continue;
    const w = (part.n / total) * width;
    const rect = document.createElementNS(NS, 'rect');
    rect.setAttribute('x', String(x));
    rect.setAttribute('y', '4');
    rect.setAttribute('width', String(w));
    rect.setAttribute('height', '20');
    rect.setAttribute('class', part.cls);
    rect.setAttribute('rx', '4');
    svg.append(rect);
    x += w;
  }
}

const STRENGTH_MIN_ATTEMPTS = 10;
const STRENGTH_RATE_MIN = 80;
const NOBISHIRO_RATE_MAX = 70;

function countMistakeHeavyInCategory(itemProgress, packItems, categoryName) {
  const ids = new Set();
  if (Array.isArray(packItems)) {
    for (const item of packItems) {
      if (!item?.id) continue;
      const cat = typeof item.category === 'string' && item.category ? item.category : 'そのほか';
      if (cat === categoryName) ids.add(item.id);
    }
  }
  if (!ids.size || !isObject(itemProgress)) return 0;
  let n = 0;
  for (const id of ids) {
    const norm = normalizeItemRow(itemProgress[id]);
    if (!norm || norm.attempts <= 0) continue;
    if (norm.correctStreak >= 3) continue;
    if (norm.wrong >= norm.correct) n++;
  }
  return n;
}

function wasurekakeBySubject(itemProgress, lookup) {
  const counts = new Map();
  if (!isObject(itemProgress)) return counts;
  for (const [id, raw] of Object.entries(itemProgress)) {
    const norm = normalizeItemRow(raw);
    if (!norm || norm.correct < 1 || norm.correctStreak !== 0 || norm.wrong < 1) continue;
    const packId = packIdForItemId(id, lookup);
    const subject = packId ? (lookup.byPackId.get(packId)?.subject || 'そのほか') : 'そのほか';
    counts.set(subject, (counts.get(subject) || 0) + 1);
  }
  return counts;
}

function findKatayoriSubjects(summaryData, allSubjects) {
  let totalRecent = 0;
  for (const subject of allSubjects) {
    totalRecent += summaryData.recent28Subject.get(subject)?.answered || 0;
  }
  const threshold = totalRecent > 0 ? totalRecent * 0.05 : 0;
  const low = [];
  for (const subject of allSubjects) {
    const ans = summaryData.recent28Subject.get(subject)?.answered || 0;
    if (ans === 0) {
      low.push({ subject, answered: ans });
    } else if (totalRecent > 0 && ans < threshold) {
      low.push({ subject, answered: ans });
    }
  }
  if (!low.length) return [];
  const allPlayedRecent = allSubjects.every(
    subject => (summaryData.recent28Subject.get(subject)?.answered || 0) > 0
  );
  const allAboveThreshold =
    totalRecent > 0
    && allSubjects.every(subject => (summaryData.recent28Subject.get(subject)?.answered || 0) >= threshold);
  if (allPlayedRecent && allAboveThreshold) return [];
  return low;
}

function categoryCandidatesForPlayed(itemProgress, packMap, summaryData, packPayloads) {
  const played = [...summaryData.allPack.keys()].filter(id => (summaryData.allPack.get(id)?.answered || 0) > 0);
  const rows = [];
  const failedPacks = [];
  for (const packId of played) {
    const meta = packMap.get(packId) || { title: packId, subject: 'そのほか' };
    const payload = packPayloads?.[packId];
    if (!payload || payload.error) {
      failedPacks.push(meta.title || packId);
      continue;
    }
    const packItems = payload.items;
    const idToCat = new Map();
    if (Array.isArray(packItems)) {
      for (const item of packItems) {
        if (!item?.id) continue;
        const cat = typeof item.category === 'string' && item.category ? item.category : 'そのほか';
        idToCat.set(item.id, cat);
      }
    }
    const byCat = new Map();
    if (isObject(itemProgress)) {
      for (const [id, raw] of Object.entries(itemProgress)) {
        const cat = idToCat.get(id);
        if (!cat) continue;
        const norm = normalizeItemRow(raw);
        if (!norm) continue;
        if (!byCat.has(cat)) byCat.set(cat, { correct: 0, wrong: 0, attempts: 0 });
        const bucket = byCat.get(cat);
        bucket.correct += norm.correct;
        bucket.wrong += norm.wrong;
        bucket.attempts += norm.attempts;
      }
    }
    for (const [name, stats] of byCat) {
      if (stats.attempts < STRENGTH_MIN_ATTEMPTS) continue;
      rows.push({
        packId,
        subject: meta.subject || 'そのほか',
        packTitle: meta.title || packId,
        categoryName: name,
        attempts: stats.attempts,
        rate: ratePct(stats.attempts, stats.correct),
        mistakeHeavy: countMistakeHeavyInCategory(itemProgress, packItems, name)
      });
    }
  }
  return { rows, failedPacks };
}

function selectBalancedCategories(candidates, maxN, preferHigh) {
  if (!candidates.length || maxN <= 0) return [];
  const cmp = (a, b) => {
    const ar = a.rate ?? (preferHigh ? -1 : 101);
    const br = b.rate ?? (preferHigh ? -1 : 101);
    if (preferHigh) {
      if (br !== ar) return br - ar;
    } else if (ar !== br) {
      return ar - br;
    }
    return b.attempts - a.attempts;
  };
  const sorted = [...candidates].sort(cmp);
  const usedPacks = new Set();
  const picked = [];
  const bySubject = new Map();
  for (const row of sorted) {
    if (!bySubject.has(row.subject)) bySubject.set(row.subject, row);
  }
  const subjectBest = [...bySubject.values()].sort(cmp);
  for (const row of subjectBest) {
    if (picked.length >= maxN) break;
    if (usedPacks.has(row.packId)) continue;
    picked.push(row);
    usedPacks.add(row.packId);
  }
  for (const row of sorted) {
    if (picked.length >= maxN) break;
    if (usedPacks.has(row.packId)) continue;
    picked.push(row);
    usedPacks.add(row.packId);
  }
  return picked;
}

function nobishiroRowKey(row) {
  return `${row.packId}\0${row.categoryName}`;
}

function selectNobishiroCategories(candidates, maxN, tsuyomiPicked) {
  if (!candidates.length || maxN <= 0) return [];
  const excluded = new Set((tsuyomiPicked || []).map(nobishiroRowKey));
  const sorted = candidates
    .filter(row => !excluded.has(nobishiroRowKey(row)))
    .sort((a, b) => {
      const ar = a.rate ?? 101;
      const br = b.rate ?? 101;
      if (ar !== br) return ar - br;
      return b.attempts - a.attempts;
    });
  const usedPacks = new Set();
  const picked = [];
  for (const row of sorted) {
    if (picked.length >= maxN) break;
    if (usedPacks.has(row.packId)) continue;
    picked.push(row);
    usedPacks.add(row.packId);
  }
  return picked;
}

export function analyzeStrengthGrowth(state, packIndex, packPayloads, today) {
  const safeToday = parseYmd(today) || parseYmd(new Date().toISOString().slice(0, 10)) || '2026-12-08';
  const daily = isObject(state?.daily) ? state.daily : {};
  const itemProgress = isObject(state?.itemProgress) ? state.itemProgress : {};
  const packMap = buildPackMap(packIndex);
  const lookup = buildItemPackLookup(packIndex);
  const summaryData = buildDailySummary(daily, packMap, safeToday);
  const allSubjects = subjectListFromIndex(packIndex);
  const { rows, failedPacks } = categoryCandidatesForPlayed(itemProgress, packMap, summaryData, packPayloads || {});
  const tsuyomiPool = rows.filter(row => row.rate !== null && row.rate >= STRENGTH_RATE_MIN);
  const nobishiroPool = rows.filter(row => row.rate !== null && row.rate < NOBISHIRO_RATE_MAX);
  const tsuyomi = selectBalancedCategories(tsuyomiPool, 3, true);
  const nobishiro = selectNobishiroCategories(nobishiroPool, 3, tsuyomi);
  const wasure = wasurekakeBySubject(itemProgress, lookup);
  let wasureTop = null;
  for (const [subject, count] of wasure) {
    if (!isListedSubject(subject)) continue;
    if (!wasureTop || count > wasureTop.count) wasureTop = { subject, count };
  }
  const listedSubjects = allSubjects.filter(isListedSubject);
  const katayori = findKatayoriSubjects(summaryData, listedSubjects);
  const hasMinSample = rows.length > 0;
  const tsuyomiEmptyKind = tsuyomi.length ? null : (hasMinSample ? 'no_qualifying' : 'insufficient');
  const nobishiroEmptyKind = nobishiro.length ? null : (hasMinSample ? 'no_qualifying' : 'insufficient');
  return {
    tsuyomi,
    nobishiro,
    wasureTop,
    wasureCounts: Object.fromEntries(wasure),
    katayori,
    failedPacks,
    safeToday,
    tsuyomiEmptyKind,
    nobishiroEmptyKind
  };
}

function formatStrengthLine(row) {
  return `${row.subject}・${row.packTitle}の『${row.categoryName}』: 正答率 ${row.rate}%（${row.attempts}回）`;
}

function buildStrengthVoice(tsuyomi, nobishiro, katayori) {
  const lines = [];
  if (tsuyomi.length) {
    const top = tsuyomi[0];
    lines.push(`つよみの ${top.categoryName}を ほめてあげてください。`);
  }
  if (nobishiro.length) {
    const n = nobishiro[0];
    lines.push(`${n.subject}の ${n.categoryName}を 1曲ずつ 復習すると 伸びそうです。`);
  }
  for (const k of katayori) {
    if (k.answered === 0) {
      lines.push(`${k.subject}を しばらく 遊んでいません。`);
    } else {
      lines.push(`${k.subject}は 直近28日 ${k.answered}問 です。`);
    }
  }
  return lines.slice(0, 3);
}

function renderStrengthSectionContent(sec, analysis, categoriesLoading) {
  sec.replaceChildren();
  sec.append(el('h2', 'pr-section-title', 'つよみ と のびしろ'));

  const tsuHead = el('h3', 'pr-strength-subtitle', 'つよみ');
  sec.append(tsuHead);
  if (categoriesLoading) {
    sec.append(el('p', 'pr-muted', 'よみこみ中…'));
  } else if (!analysis.tsuyomi.length) {
    const tsuEmpty = analysis.tsuyomiEmptyKind === 'no_qualifying'
      ? '80%を こえる 単元は まだ ありません'
      : 'まだ 判断できるほどの 回数が ありません';
    sec.append(el('p', 'pr-muted', tsuEmpty));
  } else {
    const ul = el('ul', 'pr-strength-list');
    for (const row of analysis.tsuyomi) {
      ul.append(el('li', 'pr-strength-item', formatStrengthLine(row)));
    }
    sec.append(ul);
  }

  const nobiHead = el('h3', 'pr-strength-subtitle', 'のびしろ');
  sec.append(nobiHead);
  if (categoriesLoading) {
    sec.append(el('p', 'pr-muted', 'よみこみ中…'));
  } else if (!analysis.nobishiro.length) {
    const nobiEmpty = analysis.nobishiroEmptyKind === 'no_qualifying'
      ? '70%を 下回る 単元は まだ ありません'
      : 'まだ 判断できるほどの 回数が ありません';
    sec.append(el('p', 'pr-muted', nobiEmpty));
  } else {
    const ul = el('ul', 'pr-strength-list');
    for (const row of analysis.nobishiro) {
      const extra = `（まちがいが 多い ${row.mistakeHeavy}問）`;
      ul.append(el('li', 'pr-strength-item', `${formatStrengthLine(row)}${extra}`));
    }
    sec.append(ul);
  }

  const wasHead = el('h3', 'pr-strength-subtitle', 'わすれかけ');
  sec.append(wasHead);
  if (!analysis.wasureTop || analysis.wasureTop.count <= 0) {
    sec.append(el('p', 'pr-muted', 'まだ 判断できるほどの 回数が ありません'));
  } else {
    sec.append(el('p', 'pr-strength-line', `${analysis.wasureTop.subject}で わすれかけの 問題が ${analysis.wasureTop.count}問 あります`));
  }

  if (analysis.katayori.length) {
    const katHead = el('h3', 'pr-strength-subtitle', '最近 少ない 教科');
    sec.append(katHead);
    const ul = el('ul', 'pr-strength-list pr-strength-katayori');
    for (const k of analysis.katayori) {
      const note = k.answered === 0 ? '直近28日に 1問も ありません' : `直近28日 ${k.answered}問（全体の 5% 未満）`;
      ul.append(el('li', 'pr-strength-item', `${k.subject}: ${note}`));
    }
    sec.append(ul);
  }

  if (!categoriesLoading && analysis.failedPacks?.length) {
    sec.append(el('p', 'pr-strength-skip', `つよみ・のびしろの 対象から 外した パック: ${analysis.failedPacks.join('、')}`));
  }

  if (!categoriesLoading) {
    const voice = buildStrengthVoice(analysis.tsuyomi, analysis.nobishiro, analysis.katayori);
    if (voice.length) {
      const box = el('div', 'pr-strength-voice');
      box.append(el('h3', 'pr-strength-subtitle', 'ひとこと'));
      for (const line of voice) box.append(el('p', 'pr-strength-voice-line', line));
      sec.append(box);
    }
  }
}

export function renderParentStrengthLoading(container) {
  const sec = el('section', 'pr-section pr-strength');
  sec.append(el('h2', 'pr-section-title', 'つよみ と のびしろ'));
  sec.append(el('p', 'pr-muted', 'よみこみ中…'));
  replaceSection(container, '.pr-strength', sec);
}

export function renderParentStrengthSection(container, state, packIndex, packPayloads, today) {
  const rootHost = container.classList?.contains('pr-root') ? container : container.querySelector('.pr-root');
  if (rootHost?.querySelector('.pr-empty')) return;
  const analysis = analyzeStrengthGrowth(state, packIndex, packPayloads, today);
  const sec = el('section', 'pr-section pr-strength');
  renderStrengthSectionContent(sec, analysis, false);
  replaceSection(container, '.pr-strength', sec);
}

function categoryRowsForPack(itemProgress, packItems) {
  const byCat = new Map();
  const itemSet = new Map();
  if (Array.isArray(packItems)) {
    for (const item of packItems) {
      if (!item?.id) continue;
      const cat = typeof item.category === 'string' && item.category ? item.category : 'そのほか';
      itemSet.set(item.id, cat);
      if (!byCat.has(cat)) byCat.set(cat, { correct: 0, wrong: 0, attempts: 0, spaced: 0 });
    }
  }
  if (!isObject(itemProgress)) return [];
  for (const [id, raw] of Object.entries(itemProgress)) {
    const cat = itemSet.get(id);
    if (!cat) continue;
    const norm = normalizeItemRow(raw);
    if (!norm) continue;
    const row = byCat.get(cat);
    row.correct += norm.correct;
    row.wrong += norm.wrong;
    row.attempts += norm.attempts;
    if (itemMasteryStage(raw) === MASTERY_SPACED) row.spaced++;
  }
  const rows = [];
  for (const [name, stats] of byCat) {
    if (!stats.attempts) continue;
    rows.push({
      name,
      attempts: stats.attempts,
      rate: ratePct(stats.attempts, stats.correct),
      lowSample: stats.attempts < 5,
      spaced: stats.spaced
    });
  }
  rows.sort((a, b) => {
    if (a.lowSample !== b.lowSample) return a.lowSample ? 1 : -1;
    const ar = a.rate ?? 101;
    const br = b.rate ?? 101;
    return ar - br || b.attempts - a.attempts;
  });
  return rows;
}

export function weakCategoryRows(rows) {
  return rows.filter(row => !row.lowSample && row.rate < 100).slice(0, 3);
}

function renderCategoryBar(rate, lowSample) {
  const wrap = el('div', 'pr-cat-bar-wrap');
  if (lowSample) {
    wrap.append(el('span', 'pr-cat-low', '回数が 少ない'));
    return wrap;
  }
  const pct = rate === null ? 0 : Math.min(100, Math.max(0, rate));
  const track = el('div', 'pr-cat-bar-track');
  const fill = el('div', 'pr-cat-bar-fill');
  fill.style.width = `${pct}%`;
  track.append(fill);
  wrap.append(track);
  wrap.append(el('span', 'pr-cat-rate', rate === null ? '—' : `${rate}%`));
  return wrap;
}

export function playedPackIds(daily, packIndex, today) {
  const packMap = buildPackMap(packIndex);
  const summary = buildDailySummary(daily, packMap, parseYmd(today) || today);
  return [...summary.allPack.keys()].filter(id => (summary.allPack.get(id)?.answered || 0) > 0);
}

export function renderParentCategoryLoading(container) {
  const sec = el('section', 'pr-section pr-categories');
  sec.append(el('h2', 'pr-section-title', '単元（カテゴリー）別の 正答率'));
  sec.append(el('p', 'pr-muted', 'よみこみ中…'));
  replaceSection(container, '.pr-categories', sec);
}

export function renderParentCategorySection(container, state, packIndex, packPayloads, today) {
  const safeToday = parseYmd(today) || parseYmd(new Date().toISOString().slice(0, 10)) || '2026-12-08';
  const rootHost = container.classList?.contains('pr-root') ? container : container.querySelector('.pr-root');
  if (rootHost?.querySelector('.pr-empty')) return;
  const packMap = buildPackMap(packIndex);
  const itemProgress = isObject(state?.itemProgress) ? state.itemProgress : {};
  const summary = buildDailySummary(isObject(state?.daily) ? state.daily : {}, packMap, safeToday);
  const played = [...summary.allPack.keys()].filter(id => (summary.allPack.get(id)?.answered || 0) > 0);
  const bySubject = new Map();
  for (const packId of played) {
    const meta = packMap.get(packId) || { subject: 'そのほか', title: packId };
    if (!bySubject.has(meta.subject)) bySubject.set(meta.subject, []);
    bySubject.get(meta.subject).push(packId);
  }

  const sec = el('section', 'pr-section pr-categories');
  sec.append(el('h2', 'pr-section-title', '単元（カテゴリー）別の 正答率'));
  sec.append(el('p', 'pr-section-note', 'パックごとに、問題の くくりごとの ようすです。'));
  if (!played.length) {
    sec.append(el('p', 'pr-muted', 'まだ きろくが ありません'));
    replaceSection(container, '.pr-categories', sec);
    return;
  }

  for (const [subject, packIds] of bySubject) {
    const details = el('details', 'pr-cat-details');
    details.append(el('summary', 'pr-cat-summary', subject));
    for (const packId of packIds) {
      const meta = packMap.get(packId) || { title: packId };
      const payload = packPayloads?.[packId];
      const block = el('div', 'pr-cat-pack');
      block.append(el('h3', 'pr-cat-pack-title', meta.title));
      if (!payload || payload.error) {
        block.append(el('p', 'pr-cat-err', 'よみこめませんでした'));
        details.append(block);
        continue;
      }
      const rows = categoryRowsForPack(itemProgress, payload.items);
      if (!rows.length) {
        block.append(el('p', 'pr-muted', 'この パックは まだ 問題ごとの きろくが 少なめです'));
        details.append(block);
        continue;
      }
      const weak = weakCategoryRows(rows);
      if (weak.length) {
        const weakBox = el('div', 'pr-cat-weak');
        weakBox.append(el('p', 'pr-cat-weak-label', 'にがて（正答率が 低い くくり）'));
        const ul = el('ul', 'pr-cat-weak-list');
        for (const w of weak) {
          const li = el('li', null, `${w.name}（${w.rate}%・${w.attempts}回）`);
          ul.append(li);
        }
        weakBox.append(ul);
        block.append(weakBox);
      }
      const table = el('div', 'pr-cat-table');
      const head = el('div', 'pr-cat-row pr-cat-head');
      head.append(el('span', null, 'くくり')); head.append(el('span', null, '回数'));
      head.append(el('span', 'pr-cat-spaced-head', '復習で確認'));
      head.append(el('span', null, '正答率'));
      table.append(head);
      const order = [...rows].sort((a, b) => a.name.localeCompare(b.name, 'ja'));
      for (const row of order) {
        const r = el('div', 'pr-cat-row');
        r.append(el('span', 'pr-cat-name', row.name));
        r.append(el('span', null, `${row.attempts}回`));
        r.append(el('span', 'pr-cat-spaced', `${row.spaced}問`));
        r.append(renderCategoryBar(row.rate, row.lowSample));
        table.append(r);
      }
      block.append(table);
      details.append(block);
    }
    sec.append(details);
  }
  replaceSection(container, '.pr-categories', sec);
}

function replaceSection(container, selector, section) {
  const root = container.classList?.contains('pr-root') ? container : container.querySelector('.pr-root');
  const previous = root?.querySelector(selector);
  if (previous) previous.replaceWith(section);
  else root?.append(section);
}

/**
 * @param {HTMLElement} container
 * @param {object} state
 * @param {object} packIndex
 * @param {string} today YYYY-MM-DD
 */
function reportStudyMsByDay(daily, storyDaily, day) {
  let total = 0;
  const packs = daily?.[day];
  if (isObject(packs)) {
    for (const [packId, row] of Object.entries(packs)) {
      if (!isObject(row) || packId.startsWith('story:')) continue;
      total += safeInt(row.studyMs);
    }
  }
  const story = storyDaily?.[day];
  if (isObject(story)) total += safeInt(story.studyMs);
  return total;
}

function reportDayStats(daily, storyDaily, day) {
  const result = {studyMs:reportStudyMsByDay(daily,storyDaily,day),answered:0,correct:0,retryAnswered:0,retryCorrect:0,timeouts:0,storyAnswered:0,storyCorrect:0};
  const packs = daily?.[day];
  if (isObject(packs)) for (const [packId,row] of Object.entries(packs)) {
    if (!isObject(row) || packId.startsWith('story:')) continue;
    const answered=safeInt(row.answered);result.answered+=answered;result.correct+=Math.min(answered,safeInt(row.correct));
    const retry=safeInt(row.retryAnswered);result.retryAnswered+=retry;result.retryCorrect+=Math.min(retry,safeInt(row.retryCorrect));result.timeouts+=safeInt(row.timeouts);
  }
  const story=storyDaily?.[day];
  if(isObject(story)){const answered=safeInt(story.answered);result.storyAnswered=answered;result.storyCorrect=Math.min(answered,safeInt(story.correct));}
  return result;
}

function formatStudyTime(ms) {
  const minutes=Math.floor(safeInt(ms)/60000);
  if(ms>0&&ms<1000)return '1秒未満';
  if(minutes===0&&safeInt(ms)>0)return `${Math.floor(safeInt(ms)/1000)}秒`;
  if(minutes<60)return `${minutes}分`;
  return `${Math.floor(minutes/60)}時間 ${minutes%60}分`;
}

function studyTimeSeries(daily,storyDaily,today,days=14) {
  const series=[];
  for(let offset=days-1;offset>=0;offset--){
    const day=addDays(today,-offset);series.push({day,...reportDayStats(daily,storyDaily,day)});
  }
  return series;
}

function drawStudyTimeChart(svg,series) {
  const NS='http://www.w3.org/2000/svg',width=340,height=140,pad={left:8,right:8,top:14,bottom:26};
  svg.setAttribute('viewBox',`0 0 ${width} ${height}`);svg.setAttribute('role','img');
  svg.setAttribute('aria-label','この14日の日別学習時間');
  const max=Math.max(60000,...series.map(row=>row.studyMs));
  const plotW=width-pad.left-pad.right,plotH=height-pad.top-pad.bottom,slot=plotW/Math.max(1,series.length),barW=Math.max(4,slot*.58);
  const axis=document.createElementNS(NS,'line');axis.setAttribute('x1',String(pad.left));axis.setAttribute('x2',String(width-pad.right));axis.setAttribute('y1',String(pad.top+plotH));axis.setAttribute('y2',String(pad.top+plotH));axis.setAttribute('class','pr-time-axis');svg.append(axis);
  for(let i=0;i<series.length;i++){
    const row=series[i],x=pad.left+i*slot+(slot-barW)/2,h=row.studyMs?Math.max(2,row.studyMs/max*plotH):0;
    if(h){const rect=document.createElementNS(NS,'rect');rect.setAttribute('x',String(x));rect.setAttribute('y',String(pad.top+plotH-h));rect.setAttribute('width',String(barW));rect.setAttribute('height',String(h));rect.setAttribute('rx','3');rect.setAttribute('class','pr-time-bar');const title=document.createElementNS(NS,'title');title.textContent=`${row.day}: ${formatStudyTime(row.studyMs)}`;rect.append(title);svg.append(rect)}
    if(i%2===0||i===series.length-1){const label=document.createElementNS(NS,'text');label.setAttribute('x',String(pad.left+i*slot+slot/2));label.setAttribute('y',String(height-7));label.setAttribute('text-anchor','middle');label.setAttribute('class','pr-time-label');label.textContent=row.day.slice(8);svg.append(label)}
  }
  if(!series.some(row=>row.studyMs>0)){const empty=document.createElementNS(NS,'text');empty.setAttribute('x',String(width/2));empty.setAttribute('y',String(height/2));empty.setAttribute('text-anchor','middle');empty.setAttribute('class','pr-svg-empty');empty.textContent='時間の記録はまだありません';svg.append(empty)}
  // Let small touch screens inspect the same dates as desktop and keyboard users.
  const focus=el('output','pr-time-focus');
  focus.setAttribute('aria-live','polite');
  const cursor=document.createElementNS(NS,'rect');
  cursor.setAttribute('y','2');cursor.setAttribute('width',slot);
  cursor.setAttribute('height',height-3);cursor.setAttribute('rx','6');
  cursor.setAttribute('fill','#d4ebfa');svg.prepend(cursor);
  const slider=el('input','pr-time-slider');
  slider.type='range';slider.min='0';slider.max=String(series.length-1);
  slider.setAttribute('aria-label','学習時間を確認する日');
  function selectDay(index){
    const row=series[index];
    slider.value=String(index);
    cursor.setAttribute('x',pad.left+slot*index);
    const attempts=row.answered+row.storyAnswered+row.retryAnswered;
    const correct=row.correct+row.storyCorrect+row.retryCorrect;
    const description=Number(row.day.slice(5,7))+'月'+Number(row.day.slice(8))+'日　'+
      (attempts||row.studyMs?formatStudyTime(row.studyMs)+'・'+attempts+'問中'+correct+'問正解':'記録なし');
    focus.textContent=description;
    slider.setAttribute('aria-valuetext',description);
  }
  slider.oninput=()=>selectDay(Number(slider.value));
  svg.onclick=event=>{
    const rect=svg.getBoundingClientRect();
    const index=Math.floor(((event.clientX-rect.left)*width/rect.width-pad.left)/slot);
    selectDay(Math.max(0,Math.min(index,series.length-1)));
  };
  const panel=svg.parentElement;
  panel.append(slider,focus);
  selectDay(series.length-1);
}

function studyLogTitle(row,packMap) {
  if(typeof row.packId==='string'&&row.packId.startsWith('story:')){
    const id=row.packId.slice(6);
    return id==='council'?'生徒会戦':window.SchoolBookTitles?.[id]||id;
  }
  return packMap.get(row.packId)?.title||row.packId||'学習';
}

function renderStudyActivitySection(state,packMap,today) {
  const daily=isObject(state?.daily)?state.daily:{},storyDaily=isObject(state?.storyDaily)?state.storyDaily:{};
  const logs=Array.isArray(state?.studyLog)?state.studyLog.filter(row=>isObject(row)&&parseYmd(row.day)).slice().sort((a,b)=>safeInt(b.startedAt)-safeInt(a.startedAt)).slice(0,200):[];
  const hasData=Object.keys(daily).length||Object.keys(storyDaily).length||logs.length;
  if(!hasData){
    const empty=el('section','pr-section pr-study-activity');
    empty.append(el('h2','pr-section-title','勉強時間と記録'),el('p','pr-muted','最初の1問に答えると、ここに解答時間と履歴が表示されます。'));
    return empty;
  }
  const sec=el('section','pr-section pr-study-activity');
  sec.append(el('h2','pr-section-title','勉強時間と記録'));
  const weekStart=addDays(today,-6),monthStart=addDays(today,-29);
  const sumRange=start=>{
    let ms=0,days=0;
    for(let day=start;day<=today;day=addDays(day,1)){const value=reportStudyMsByDay(daily,storyDaily,day);ms+=value;if(value>0)days++}
    return {ms,days};
  };
  const week=sumRange(weekStart),month=sumRange(monthStart);
  const stats=el('div','pr-time-stats'),todayStats=reportDayStats(daily,storyDaily,today);
  const todayHint=(todayStats.answered+todayStats.storyAnswered+todayStats.retryAnswered)+'問解答';
  stats.append(statCard('今日',formatStudyTime(todayStats.studyMs),todayHint));
  stats.append(statCard('過去7日',formatStudyTime(week.ms),`${week.days}日学習`));
  stats.append(statCard('過去30日',formatStudyTime(month.ms),`${month.days}日学習`));
  sec.append(stats);
  const series=studyTimeSeries(daily,storyDaily,today,14),chart=el('div','pr-time-chart');
  sec.append(el('h3','pr-time-subhead','過去14日の日別時間'));
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.classList.add('pr-svg','pr-time-svg');chart.append(svg);drawStudyTimeChart(svg,series);
  sec.append(chart);
  sec.append(el('p','pr-time-note','解き直し・物語・生徒会戦も含む合計です。回答した日に1問最大10分を記録し、休止中や物語を読む時間は除きます。'));

  const days=el('details','pr-day-details'),daySummary=el('summary',null,'日ごとの学習記録');
  days.append(daySummary);
  const dayList=el('div','pr-day-list');
  const daySet=new Set([...Object.keys(daily),...Object.keys(storyDaily)].filter(day=>parseYmd(day)&&day<=today));
  const dayRows=[...daySet].sort((a,b)=>b.localeCompare(a)).slice(0,60);
  if(!dayRows.length)dayList.append(el('p','pr-muted','日ごとの記録はまだありません'));
  for(const day of dayRows){const row=reportDayStats(daily,storyDaily,day),item=el('div','pr-day-row');item.append(el('time','pr-day-date',day.replace(/-/g,'/')));item.append(el('span','pr-day-metrics',`勉強・入試 ${row.answered}問・${row.correct}正解`));item.append(el('strong','pr-day-time',formatStudyTime(row.studyMs)));if(row.storyAnswered)item.append(el('span','pr-day-story',`物語 ${row.storyAnswered}問・${row.storyCorrect}正解`));if(row.retryAnswered)item.append(el('span','pr-day-retry',`解き直し ${row.retryCorrect}/${row.retryAnswered}問`));if(row.timeouts)item.append(el('span','pr-day-timeouts',`時間切れ ${row.timeouts}回`));dayList.append(item)}
  days.append(dayList);sec.append(days);

  const history=el('details','pr-history'),summary=el('summary',null,`プレイ履歴（${logs.length}件）`);
  history.append(summary);
  const tools=el('div','pr-history-tools'),filter=el('select','pr-history-filter');filter.setAttribute('aria-label','履歴を絞り込む');
  for(const [value,label] of [['all','すべて'],['study','学習・入試'],['retry','解き直し'],['story','物語・生徒会戦'],['timeout','時間切れがある']]){const option=el('option',null,label);option.value=value;filter.append(option)}
  tools.append(el('label','pr-history-label','種類'),filter);history.append(tools);
  const list=el('div','pr-history-list');
  const sorted=logs.slice().sort((a,b)=>safeInt(b.startedAt)-safeInt(a.startedAt)||String(b.day).localeCompare(String(a.day)));
  if(!sorted.length)list.append(el('p','pr-muted','プレイ履歴はまだありません'));
  for(const row of sorted){
    const story=typeof row.packId==='string'&&row.packId.startsWith('story:'),retry=row.retry===true,timeouts=safeInt(row.timeouts),answered=safeInt(row.answered),correct=Math.min(answered,safeInt(row.correct));
    const entry=el('article','pr-log-entry');entry.dataset.kind=story?'story':retry?'retry':'study';entry.dataset.timeout=timeouts>0?'1':'0';
    const formatClock=stamp=>{if(!Number.isSafeInteger(stamp)||stamp<=0)return '';const date=new Date(stamp);return Number.isFinite(date.getTime())?new Intl.DateTimeFormat('ja-JP',{hour:'2-digit',minute:'2-digit'}).format(date):''};
    const clockRange=[formatClock(row.startedAt),formatClock(row.endedAt)].filter(Boolean).join('〜');
    const head=el('div','pr-log-head');head.append(el('time','pr-log-clock',`${row.day.slice(5).replace('-','/')} ${clockRange||''}`.trim()));head.append(el('strong','pr-log-title',studyLogTitle(row,packMap)));if(retry)head.append(el('span','pr-log-tag','解き直し'));if(story)head.append(el('span','pr-log-tag pr-log-tag--story','物語'));
    entry.append(head);
    const meta=packMap.get(row.packId),subject=meta?.subject||'';if(subject)entry.append(el('p','pr-log-subject',subject));
    const data=el('div','pr-log-data');data.append(el('span',null,`${correct}/${answered}問正解`));data.append(el('span',null,formatStudyTime(safeInt(row.studyMs))));data.append(el('span',null,`時間切れ ${timeouts}回`));entry.append(data);list.append(entry);
  }
  const noMatches=el('p','pr-muted','この種類の履歴はありません。');
  noMatches.hidden=true;
  list.append(noMatches);
  filter.addEventListener('change',()=>{
    for(const entry of list.querySelectorAll('.pr-log-entry')){
      const value=filter.value;entry.hidden=value==='all'?false:value==='timeout'?entry.dataset.timeout!=='1':value==='story'?entry.dataset.kind!=='story':value==='retry'?entry.dataset.kind!=='retry':entry.dataset.kind==='story'||entry.dataset.kind==='retry';
    }
    noMatches.hidden=!sorted.length||!!list.querySelector('.pr-log-entry:not([hidden])');
  });
  history.append(list);sec.append(history);
  sec.append(el('p','pr-time-cap-note','日別は直近60日分、履歴は記録開始から最新200件です。'));
  return sec;
}

export function renderParentReport(container, state, packIndex, today) {
  container.replaceChildren();
  const safeToday = parseYmd(today) || parseYmd(new Date().toISOString().slice(0, 10)) || '2026-12-08';
  const daily = isObject(state) && isObject(state.daily) ? state.daily : {};
  const itemProgress = isObject(state) && isObject(state.itemProgress) ? state.itemProgress : {};
  const name = isObject(state) && typeof state.name === 'string' && state.name.trim() ? state.name.trim() : '';
  const packMap = buildPackMap(packIndex);
  const itemCatalog = getItemCatalog(state);

  const root = el('article', 'pr-root');
  root.fx2PackIndex = packIndex;
  const header = el('header', 'pr-header');
  const title = name ? `${name}さんの きろく` : 'きろく';
  header.append(el('h1', 'pr-title', title));
  header.append(el('p', 'pr-lead', 'おうちの人向けの 学習の まとめです。あせらず 見てください。'));
  const printBtn = el('button', 'pr-print-btn', 'このページを 印刷');
  printBtn.type = 'button';
  printBtn.addEventListener('click', () => {
    root.querySelectorAll('details.pr-cat-details').forEach(node => { node.open = true; });
    window.print();
  });
  header.append(printBtn);
  root.append(header);

  const activitySection=renderStudyActivitySection(state,packMap,safeToday);
  if(activitySection)root.append(activitySection);

  const parentSettings = readParentSettings();
  root.append(renderWeeklySummarySection(state, packIndex, safeToday, parentSettings));

  const lookup = buildItemPackLookup(packIndex);
  const subjectTotals = subjectQuestionTotals(packMap);
  const touchedBySubject = countTouchedItemsBySubject(itemProgress, lookup);

  const summaryData = buildDailySummary(daily, packMap, safeToday);
  const legacyCompletions = legacyCompletedSongCount(state);
  const hasStudyLogs=Array.isArray(state?.studyLog)&&state.studyLog.some(row=>isObject(row)&&parseYmd(row.day));
  const hasStoryDaily=isObject(state?.storyDaily)&&Object.entries(state.storyDaily).some(([day,row])=>parseYmd(day)&&isObject(row));
  if (!summaryData.playDates.length && !(isObject(state?.itemProgress) && Object.keys(state.itemProgress).length) && !hasStudyLogs && !hasStoryDaily) {
    const empty = el('section', 'pr-section pr-empty');
    empty.append(el('p', 'pr-empty-msg', legacyCompletions
      ? `日ごとの きろくは この版から です。前の きろく: ${legacyCompletions}曲 完走`
      : 'まだ きろくが ありません'));
    const printOnly = el('section', 'pr-section');
    printOnly.append(el('p', 'pr-muted', '印刷ボタンは うえに あります。'));
    root.append(empty);
    root.append(printOnly);
    container.append(root);
    return;
  }

  const playDates = summaryData.playDates;
  const playDays = playDates.length;
  const streak = currentStreak(playDates, safeToday);
  const start7 = addDays(safeToday, -6);
  const start30 = addDays(safeToday, -29);
  const w7 = sumSummaryRange(summaryData, start7, safeToday);
  const w30 = sumSummaryRange(summaryData, start30, safeToday);
  const thisWeekStart = weekStartMonday(safeToday);
  const lastWeekStart = addDays(thisWeekStart, -7);
  const thisWeek = sumSummaryRange(summaryData, thisWeekStart, safeToday);
  const lastWeek = sumSummaryRange(summaryData, lastWeekStart, addDays(thisWeekStart, -1));

  const summary = el('section', 'pr-section pr-summary');
  summary.append(el('h2', 'pr-section-title', 'ざっくり'));
  const grid = el('div', 'pr-stat-grid');
  grid.append(statCard('あそんだ日', String(playDays), '日に 記録があります'));
  grid.append(statCard('れんぞく', String(streak), '日つづけています'));
  grid.append(statCard('この7日', `${w7.answered}問`, formatRate(w7.answered, w7.correct)));
  grid.append(statCard('この30日', `${w30.answered}問`, formatRate(w30.answered, w30.correct)));
  summary.append(grid);
  summary.append(el('p', 'pr-compare', compareWeeksMessage(thisWeek, lastWeek)));
  root.append(summary, entranceTrend(daily,safeToday));

  const strengthSec = el('section', 'pr-section pr-strength');
  strengthSec.append(el('h2', 'pr-section-title', 'つよみ と のびしろ'));
  strengthSec.append(el('p', 'pr-muted', 'よみこみ中…'));
  root.append(strengthSec);

  const subjSec = el('section', 'pr-section pr-subjects');
  subjSec.append(el('h2', 'pr-section-title', '教科ごとの まとめ'));
  const subjGrid = el('div', 'pr-subject-card-grid');
  const allSubjects = subjectListFromIndex(packIndex);
  const playedSubjects = new Set();
  for (const [sub, bucket] of summaryData.allSubject) {
    if (bucket.answered > 0) playedSubjects.add(sub);
  }
  for (const subject of allSubjects) {
    const recent = summaryData.recent28Subject.get(subject) || { answered: 0, correct: 0 };
    const prev = summaryData.previous28Subject.get(subject) || { answered: 0, correct: 0 };
    const touched = touchedBySubject.get(subject) || 0;
    const hasActivity = playedSubjects.has(subject) || touched > 0;
    const card = el('article', 'pr-subject-card');
    if (!hasActivity) card.classList.add('pr-subject-card--idle');
    card.append(el('h3', 'pr-subject-card-title', subject));
    if (!hasActivity) {
      card.append(el('p', 'pr-subject-idle', 'まだ'));
    } else {
      card.append(el('p', 'pr-subject-metric', `直近28日: ${recent.answered}問・${formatRate(recent.answered, recent.correct)}`));
      const delta = formatRateDelta(recent, prev);
      if (delta) {
        const deltaEl = el('p', `pr-subject-delta pr-subject-delta--${delta.dir || 'flat'}`, delta.text);
        card.append(deltaEl);
      }
      const totalQ = subjectTotals.get(subject) || 0;
      card.append(el('p', 'pr-subject-touch', `問題: ${touched}／${totalQ || '—'}`));
    }
    subjGrid.append(card);
  }
  subjSec.append(subjGrid);
  root.append(subjSec);

  const catPlaceholder = el('section', 'pr-section pr-categories');
  catPlaceholder.append(el('h2', 'pr-section-title', '単元（カテゴリー）別の 正答率'));
  catPlaceholder.append(el('p', 'pr-muted', 'よみこみ中…'));
  root.append(catPlaceholder);

  const retainSec = el('section', 'pr-section pr-retention');
  retainSec.append(el('h2', 'pr-section-title', '定着の ようす'));
  const retentionLegend = el('div', 'pr-ret-guide');
  const guideList = el('ul', 'pr-ret-guide-list');
  for (const line of [
    '練習中 — 1回以上 答えたが、まだ 自力で 覚えた とみなさない 問題（さいご まちがえた もの も ここ）',
    '自力でできた — 解き直しではなく 自分で 正解できた 問題（まだ 日を あけた 確認は していない）',
    '復習で確認できた — 日を あけて もう一度 正解できた 問題'
  ]) {
    guideList.append(el('li', null, line));
  }
  retentionLegend.append(guideList);
  retainSec.append(retentionLegend);
  const retention = retentionBySubject(itemProgress, lookup);
  const dueToday = reviewDueCount(itemProgress, safeToday, packIndex);
  const dueWeek = reviewDueInDays(itemProgress, safeToday, 7, packIndex);
  let showedRetention = false;
  for (const subject of allSubjects) {
    if (!isListedSubject(subject)) continue;
    const counts = retention.get(subject) || { spaced: 0, self: 0, practice: 0 };
    const totalRet = counts.spaced + counts.self + counts.practice;
    if (!totalRet && !playedSubjects.has(subject)) continue;
    const block = el('div', 'pr-ret-block');
    block.append(el('h3', 'pr-ret-title', subject));
    if (!totalRet) {
      block.append(el('p', 'pr-muted', 'まだ きろくが ありません'));
    } else {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.classList.add('pr-ret-svg');
      drawRetentionBar(svg, counts);
      block.append(svg);
      const legend = el('p', 'pr-ret-legend');
      legend.textContent = `復習で確認できた ${counts.spaced}問・自力でできた ${counts.self}問・練習中 ${counts.practice}問`;
      block.append(legend);
    }
    retainSec.append(block);
    showedRetention = true;
  }
  if (!showedRetention) {
    retainSec.append(el('p', 'pr-muted', 'まだ きろくが ありません'));
  }
  retainSec.append(el('p', 'pr-review-due', `きょう 復習の 日の 問題: ${dueToday}問`));
  retainSec.append(el('p', 'pr-review-due', `この7日で 取り組める 復習の 問題: ${dueWeek}問`));
  root.append(retainSec);

  const volSec = el('section', 'pr-section pr-volume');
  volSec.append(el('h2', 'pr-section-title', '学習量（直近28日）'));
  const volSeries = dailyAnsweredSeries(summaryData, safeToday, 28);
  const volSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  volSvg.classList.add('pr-svg', 'pr-vol-svg');
  const volStats = drawDailyVolumeChart(volSvg, volSeries);
  volSec.append(volSvg);
  const peakLabel = volStats.peakDay ? volStats.peakDay.slice(5).replace('-', '/') : '—';
  volSec.append(el('p', 'pr-vol-caption', `1日の 平均 ${volStats.avg}問・いちばん 多かった日 ${peakLabel}（${volStats.peakVal}問）`));
  root.append(volSec);

  const weekStarts = lastNWeekStarts(safeToday, 8);
  const weekLabels = weekStarts.map(ws => ws.slice(5, 10).replace('-', '/'));
  const packIds = [...summaryData.allPack.keys()];
  const bySubject = new Map();
  for (const packId of packIds) {
    const meta = packMap.get(packId) || { subject: 'そのほか', title: packId };
    if (!bySubject.has(meta.subject)) bySubject.set(meta.subject, []);
    bySubject.get(meta.subject).push({ packId, title: meta.title });
  }

  const charts = el('section', 'pr-section pr-charts');
  charts.append(el('h2', 'pr-section-title', '週ごと の 正答率'));
  charts.append(el('p', 'pr-section-note', '色だけに 頼らず、数字も 載せています。'));
  if (bySubject.size === 0) {
    charts.append(el('p', 'pr-muted', 'まだ きろくが ありません'));
  } else {
    for (const [subject, packs] of bySubject) {
      const block = el('div', 'pr-subject-block');
      block.append(el('h3', 'pr-subject-title', subject));
      const subjectSeries = weekStarts.map(ws => {
        const v = summaryData.byWeek.get(ws)?.bySubject.get(subject) || { answered: 0, correct: 0 };
        return { weekStart: ws, ...v, rate: ratePct(v.answered, v.correct) };
      });
      const subjectRow = el('div', 'pr-subject-chart');
      subjectRow.append(el('p', 'pr-pack-name', `${subject} 全体`));
      const subjectSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      subjectSvg.classList.add('pr-svg');
      drawWeeklyChart(subjectSvg, subjectSeries, weekLabels);
      subjectRow.append(subjectSvg);
      subjectRow.append(el('p', 'pr-pack-caption', `直近8週・${subject} 全体（回答数・正解数の合計）`));
      block.append(subjectRow);
      for (const { packId, title: packTitle } of packs) {
        const row = el('div', 'pr-pack-chart');
        row.append(el('p', 'pr-pack-name', packTitle));
        const series = packWeeklyRates(summaryData, packId, weekStarts);
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.classList.add('pr-svg');
        drawWeeklyChart(svg, series, weekLabels);
        row.append(svg);
        row.append(el('p', 'pr-pack-caption', `直近8週・${packTitle}`));
        block.append(row);
      }
      charts.append(block);
    }
  }
  root.append(charts);

  const calSec = el('section', 'pr-section pr-calendar-section');
  calSec.append(el('h2', 'pr-section-title', 'あそんだ日（直近8週）'));
  const calGrid = el('div', 'pr-cal-grid');
  buildCalendar(calGrid, playDates, safeToday);
  calSec.append(calGrid);
  root.append(calSec);

  const { growing, focus } = findGrowingAndFocus(summaryData, packMap, safeToday);
  const lists = el('section', 'pr-section pr-lists');
  lists.append(el('h2', 'pr-section-title', '単元の ようす'));
  const growBox = el('div', 'pr-list-box');
  growBox.append(el('h3', 'pr-list-title', '伸びた 単元'));
  if (!growing.length) {
    growBox.append(el('p', 'pr-muted', 'まだ きろくが ありません'));
  } else {
    const ul = el('ul', 'pr-list');
    for (const g of growing) {
      const li = el('li', 'pr-list-item');
      li.append(el('span', 'pr-list-name', g.title));
      li.append(el('span', 'pr-list-meta', `+${g.delta}ポイント（いま ${g.recentRate}%）`));
      ul.append(li);
    }
    growBox.append(ul);
  }
  lists.append(growBox);
  const focusBox = el('div', 'pr-list-box');
  focusBox.append(el('h3', 'pr-list-title', 'もう少し の 単元'));
  if (!focus.length) {
    focusBox.append(el('p', 'pr-muted', 'いまの ところ 気になる 単元は 少なめです'));
  } else {
    const ul = el('ul', 'pr-list');
    for (const f of focus) {
      const li = el('li', 'pr-list-item');
      li.append(el('span', 'pr-list-name', f.title));
      li.append(el('span', 'pr-list-meta', `${f.rate}%・${f.answered}問`));
      ul.append(li);
    }
    focusBox.append(ul);
  }
  lists.append(focusBox);
  root.append(lists);

  renderParentWeakSection(root,state,state.itemCatalog||{},safeToday,packIndex);

  container.append(root);
}

function entranceTrend(daily,today){
  const box=el('section','pr-section pr-exam-trend');
  box.append(el('h2','pr-section-title','高校入試の正答率'),el('p','pr-caption','直近7日間 ・ 解答のない日は空白'));
  const chart=el('div','exam-plot'),readout=el('p','exam-focus','まだ入試の解答がありません');
  readout.setAttribute('aria-live','polite');
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 280 100');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');
  chart.append(svg);
  let d='',previous=false,latest;
  for(let i=0;i<7;i++){
    const day=addDays(today,i-6),label=Number(day.slice(5,7))+'/'+Number(day.slice(8));
    let n=0,c=0;
    for(const [id,row] of Object.entries(daily[day]||{})){
      if(id.includes('nyushi_')){n+=row.answered||0;c+=row.correct||0}
    }
    const col=el('button','exam-day');col.type='button';
    col.append(el('span','',label));chart.append(col);
    if(!n){col.disabled=true;previous=false;continue}
    const rate=Math.round(100*c/n);
    d+=(previous?'L':'M')+(20+i*40)+' '+(100-rate)+' ';previous=true;
    col.style.setProperty('--point',(100-rate)+'%');
    const detail=label+'　'+n+'問中 '+c+'問正解（'+rate+'%）';
    col.setAttribute('aria-label',detail);
    col.onclick=()=>{
      for(const btn of chart.querySelectorAll('button'))btn.setAttribute('aria-pressed',String(btn===col));
      readout.textContent=detail;
    };
    latest=col;
  }
  const path=document.createElementNS(ns,'path');path.setAttribute('d',d);path.setAttribute('stroke','#007d78');path.setAttribute('stroke-width','3');path.setAttribute('fill','none');svg.append(path);
  latest?.click();
  const calc=el('details','mock-score');
  calc.append(el('summary','','模試の推定偏差値を計算'));
  calc.append(el('p','','同じ模試・教科の数値を入力してください。入力内容は保存されません。'));
  const inputs=['本人の得点','平均点','標準偏差'].map(name=>{
    const label=el('label','',name),field=el('input','');
    field.type='number';field.min='0';field.step='any';field.inputMode='decimal';
    label.append(field);calc.append(label);return field;
  });
  const result=el('output','','推定偏差値　—');calc.append(result);
  calc.oninput=()=>{
    const [score,mean,sd]=inputs.map(f=>f.valueAsNumber);
    result.textContent='推定偏差値　'+(score>=0&&mean>=0&&sd>0&&Number.isFinite((score-mean)/sd)?(50+10*(score-mean)/sd).toFixed(1):'—');
  };
  box.append(chart,readout,calc);
  return box;
}
