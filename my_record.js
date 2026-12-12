/**
 * 子ども本人向け「じぶんの きろく」— 依存なし ES モジュール（CU4 ステージ）
 */

const _masteryAssetV = (typeof document !== 'undefined' && document.querySelector('meta[name="asset-version"]')?.content) || '';
const { masteryCountsBySubject } = await import(
  new URL(`./mastery.js?v=${encodeURIComponent(_masteryAssetV)}`, import.meta.url)
);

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

function localTodayYmd() {
  const dt = new Date();
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return parseYmd(`${y}-${m}-${d}`);
}

function resolveToday(today) {
  return parseYmd(today) || localTodayYmd() || '2026-12-08';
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

function subjectForItemProgressId(id, lookup) {
  const packId = packIdForItemId(id, lookup);
  return packId ? (lookup.byPackId.get(packId)?.subject || 'そのほか') : 'そのほか';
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
  const nextReviewDate = parseYmd(row.nextReviewDate);
  return { correct, wrong, nextReviewDate };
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

function weekStartMonday(ymd) {
  const p = parseYmd(ymd);
  if (!p) return null;
  const [y, m, d] = p.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const dow = (dt.getDay() + 6) % 7;
  dt.setDate(dt.getDate() - dow);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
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

function subjectOrder(packIndex) {
  if (isObject(packIndex) && Array.isArray(packIndex.subjects)) {
    return packIndex.subjects.filter(s => typeof s === 'string');
  }
  return ['英語', '国語', '数学', '理科', '社会', 'そのほか'];
}

function buildRecordSummary(daily, packMap, today) {
  const byDay = new Map(), byWeek = new Map(), packStats = new Map(), subjectStats = new Map(), playDates = [];
  const empty = () => ({ answered: 0, correct: 0 });
  const add = (map, key, answered, correct) => {
    if (!map.has(key)) map.set(key, empty());
    const row = map.get(key); row.answered += answered; row.correct += correct;
  };
  for (const [day, packs] of Object.entries(isObject(daily) ? daily : {})) {
    if (!parseYmd(day) || day > today || !isObject(packs)) continue;
    const subjectDay = new Map(), packDay = new Map(), dayTotal = { ...empty(), retryAnswered: 0, retryCorrect: 0 };
    let dayPlayed = false;
    const ws = weekStartMonday(day);
    if (!byWeek.has(ws)) byWeek.set(ws, { total: empty(), bySubject: new Map() });
    const week = byWeek.get(ws);
    for (const [packId, row] of Object.entries(packs)) {
      if (!isObject(row)) continue;
      const answered = safeInt(row.answered), correct = Math.min(safeInt(row.correct), answered);
      const retries = safeInt(row.retryAnswered);
      if (retries) {
        dayPlayed = true;
        dayTotal.retryAnswered += retries;
        dayTotal.retryCorrect += Math.min(safeInt(row.retryCorrect), retries);
      }
      if (answered <= 0) continue;
      dayPlayed = true;
      dayTotal.answered += answered; dayTotal.correct += correct;
      const subject = packMap.get(packId)?.subject || 'そのほか';
      add(packDay, packId, answered, correct); add(subjectDay, subject, answered, correct);
      add(packStats, packId, answered, correct); add(subjectStats, subject, answered, correct);
      week.total.answered += answered; week.total.correct += correct;
      add(week.bySubject, subject, answered, correct);
      const aggregate = packStats.get(packId);
      if (answered > 0 && (!aggregate.lastDay || day > aggregate.lastDay)) aggregate.lastDay = day;
    }
    if (dayPlayed) playDates.push(day);
    byDay.set(day, { total: dayTotal, bySubject: subjectDay, byPack: packDay });
  }
  return { byDay, byWeek, packStats, subjectStats, playDates };
}

function summaryRange(summary, start, end, field = 'total', key = null) {
  const out = { answered: 0, correct: 0 };
  for (const [day, bucket] of summary.byDay) {
    if (day < start || day > end) continue;
    const value = key === null ? bucket[field] : bucket[field].get(key);
    if (value) { out.answered += value.answered; out.correct += value.correct; }
  }
  return out;
}

function rankStrongWeak(packStats, packMap) {
  const rows = [];
  for (const [packId, s] of packStats) {
    const meta = packMap.get(packId) || { title: packId, subject: 'そのほか' };
    const rate = ratePct(s.answered, s.correct);
    if (rate === null) continue;
    rows.push({
      packId,
      title: meta.title,
      subject: meta.subject,
      answered: s.answered,
      correct: s.correct,
      rate,
      lastDay: s.lastDay
    });
  }
  const strong = rows
    .filter(row => row.answered >= 3 && row.rate >= 80)
    .sort((a, b) => b.rate - a.rate || b.answered - a.answered || a.packId.localeCompare(b.packId))
    .slice(0, 3);
  const weak = rows
    .filter(row => row.rate <= 50)
    .sort((a, b) => a.rate - b.rate || b.answered - a.answered || a.packId.localeCompare(b.packId))
    .slice(0, 3);
  return { strong, weak };
}

function packsForSubject(stats, packMap, subject) {
  const rows = [];
  for (const [packId, s] of stats) {
    const meta = packMap.get(packId) || { title: packId, subject: 'そのほか' };
    if (meta.subject !== subject) continue;
    rows.push({
      packId,
      title: meta.title,
      answered: s.answered,
      correct: s.correct,
      rate: ratePct(s.answered, s.correct),
      lastDay: s.lastDay
    });
  }
  rows.sort((a, b) => b.answered - a.answered || a.title.localeCompare(b.title));
  return rows;
}

function subjectsWithData(packStats, packMap, order) {
  const subjects = new Set();
  for (const packId of packStats.keys()) subjects.add(packMap.get(packId)?.subject || 'そのほか');
  return [...order.filter(subject => subjects.has(subject)), ...[...subjects].filter(subject => !order.includes(subject))];
}

function subjectGrewFourWeeks(summary, subject, today) {
  const recentStart = addDays(today, -27);
  const prevEnd = addDays(recentStart, -1);
  const prevStart = addDays(prevEnd, -27);
  const recent = summaryRange(summary, recentStart, today, 'bySubject', subject);
  const prev = summaryRange(summary, prevStart, prevEnd, 'bySubject', subject);
  if (!recent || recent.answered <= 0 || !prev || prev.answered <= 0) return false;
  const thisRate = ratePct(recent.answered, recent.correct);
  const prevRate = ratePct(prev.answered, prev.correct);
  return thisRate !== null && prevRate !== null && thisRate > prevRate;
}

export function weakItems(itemProgress, itemCatalog, limit, packIndex) {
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
      prompt: meta?.prompt || (legacyProverb ? 'ことわざ（前の ゲームの きろく）' : '（この問題は いまの きょうざいに ありません）'),
      answer: meta?.answer || '—'
    });
  }
  rows.sort((a, b) => b.wrong - a.wrong || a.id.localeCompare(b.id));
  return rows.slice(0, limit);
}

export function mostMissedItemIds(state, limit = 5, packIndex) {
  if (!isObject(state) || !isObject(state.itemProgress) || !Number.isSafeInteger(limit) || limit < 1) return [];
  const itemLookup = buildItemPackLookup(packIndex);
  return Object.entries(state.itemProgress)
    .filter(([id]) => isCurrentItemId(id, itemLookup, packIndex))
    .map(([id, row]) => ({ id, wrong: normalizeItemRow(row)?.wrong || 0 }))
    .filter(row => row.wrong > 0)
    .sort((a, b) => b.wrong - a.wrong || a.id.localeCompare(b.id))
    .slice(0, limit)
    .map(row => row.id);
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

function resolveName(state) {
  if (!isObject(state)) return '';
  if (isObject(state.profile) && typeof state.profile.name === 'string') {
    const n = state.profile.name.trim();
    if (n) return n;
  }
  if (typeof state.name === 'string') {
    const n = state.name.trim();
    if (n) return n;
  }
  return '';
}

function statBlock(label, main, sub) {
  const card = el('div', 'mr-stat');
  card.append(el('p', 'mr-stat-label', label));
  card.append(el('p', 'mr-stat-main', main));
  if (sub) card.append(el('p', 'mr-stat-sub', sub));
  return card;
}

function buildSubjectBar(subject, answered, correct, grew) {
  const row = el('div', 'mr-subject-row');
  row.dataset.subject = subject;
  row.dataset.answered = String(answered);
  row.dataset.correct = String(correct);
  const head = el('div', 'mr-subject-head');
  const name = el('span', 'mr-subject-name', subject);
  head.append(name);
  if (grew) {
    const badge = el('span', 'mr-badge-grow', 'のびた！');
    head.append(badge);
  }
  row.append(head);
  const pct = ratePct(answered, correct);
  const pctText = pct === null ? '—' : `${pct}%`;
  row.append(el('p', 'mr-subject-rate', `できた ${pctText}`));
  const track = el('div', 'mr-bar-track');
  track.setAttribute('role', 'img');
  track.setAttribute('aria-label', `${subject} できた ${pctText}`);
  const fill = el('div', 'mr-bar-fill');
  const width = pct === null ? 0 : Math.min(100, Math.max(0, pct));
  fill.style.width = `${width}%`;
  if (width >= 85) fill.dataset.level = 'high';
  track.append(fill);
  row.append(track);
  row.append(el('p', 'mr-subject-count', `${answered}問 といたよ`));
  return row;
}

function buildWeekRow(weekLabel, answered, correct) {
  const row = el('div', 'mr-week-row');
  row.append(el('span', 'mr-week-label', weekLabel));
  const pct = ratePct(answered, correct);
  const pctText = pct === null ? '—' : `${pct}%`;
  row.append(el('span', 'mr-week-count', `${answered}問`));
  row.append(el('span', 'mr-week-rate', pctText));
  const track = el('div', 'mr-bar-track mr-week-bar-track');
  track.setAttribute('role', 'img');
  track.setAttribute('aria-label', `${weekLabel} ${answered}問 できた ${pctText}`);
  const fill = el('div', 'mr-bar-fill');
  const width = pct === null ? 0 : Math.min(100, Math.max(0, pct));
  fill.style.width = `${width}%`;
  track.append(fill);
  row.append(track);
  return row;
}

function buildMasteryRow(subject, counts) {
  const row = el('div', 'mr-mastery-row');
  row.append(el('h3', 'mr-mastery-subject', subject));
  const list = el('ul', 'mr-mastery-list');
  const parts = [
    { key: 'practice', label: 'れんしゅう中', n: counts.practice },
    { key: 'self', label: 'じぶんで できた', n: counts.self },
    { key: 'spaced', label: 'ふくしゅうでも できた', n: counts.spaced }
  ];
  for (const part of parts) {
    const li = el('li', `mr-mastery-item mr-mastery-item--${part.key}`);
    li.append(el('span', 'mr-mastery-label', part.label));
    li.append(el('span', 'mr-mastery-count', `${part.n}問`));
    list.append(li);
  }
  row.append(list);
  return row;
}

function buildPackRow(pack) {
  const row = el('div', 'mr-pack-row');
  const rateText = pack.rate === null ? '—' : `${pack.rate}%`;
  row.append(el('p', 'mr-pack-title', pack.title));
  row.append(el('p', 'mr-pack-stats', `できた ${rateText}・${pack.answered}問`));
  const last = pack.lastDay ? `${pack.lastDay.slice(5).replace('-', '/')} に あそんだ` : 'まだ このパックは ないよ';
  row.append(el('p', 'mr-pack-last', last));
  return row;
}

function activateTab(root, tabId) {
  for (const btn of root.querySelectorAll('.mr-tab-btn')) {
    const on = btn.dataset.tab === tabId;
    btn.setAttribute('aria-selected', on ? 'true' : 'false');
  }
  for (const panel of root.querySelectorAll('.mr-tab-panel')) {
    panel.hidden = panel.dataset.tab !== tabId;
  }
}

/**
 * @param {HTMLElement} container
 * @param {object} state
 * @param {object} packIndex
 * @param {string} today YYYY-MM-DD
 */
export function renderMyRecord(container, state, packIndex, today, options = {}) {
  container.replaceChildren();
  const safeToday = resolveToday(today);
  const daily = isObject(state) && isObject(state.daily) ? state.daily : {};
  const itemProgress = isObject(state) && isObject(state.itemProgress) ? state.itemProgress : {};
  const packMap = buildPackMap(packIndex);
  const itemLookup = buildItemPackLookup(packIndex);
  const itemCatalog = getItemCatalog(state);
  const displayName = resolveName(state);

  const root = el('article', 'mr-root');
  const header = el('header', 'mr-header');
  const titleText = displayName ? `${displayName}さんの きろく` : 'きみの きろく';
  header.append(el('h1', 'mr-title', titleText));
  header.append(el('p', 'mr-lead', 'あそんだぶんが ここに のこるよ。ゆっくり 見てね。'));
  root.append(header);

  const recordSummary = buildRecordSummary(daily, packMap, safeToday);
  const todaySum = summaryRange(recordSummary, safeToday, safeToday);
  const todayCard = el('section', 'mr-today');
  todayCard.append(el('h2', 'mr-today-title', 'きょうの がんばり'));
  const todayStats = el('div', 'mr-today-stats');
  todayStats.append(statBlock('こたえた', `${todaySum.answered}問`, ''));
  todayStats.append(statBlock('せいかい', `${todaySum.correct}問`, ''));
  todayCard.append(todayStats);
  const todayPractice = recordSummary.byDay.get(safeToday)?.total;
  if (todayPractice?.retryAnswered) {
    todayCard.append(el('p', 'mr-hint', `解き直し　${todayPractice.retryAnswered}問中 ${todayPractice.retryCorrect}問正解`));
  }
  root.append(todayCard);

  const experience = isObject(options.experience) ? options.experience : null;
  if (experience) {
    const level = safeInt(experience.level, 1);
    const total = safeInt(experience.total, 0);
    const inLevel = safeInt(experience.inLevel, 0);
    const toNext = safeInt(experience.toNext, 0);
    const remaining = safeInt(experience.remaining, 0);
    const progress = toNext > 0 ? Math.max(0, Math.min(100, inLevel / toNext * 100)) : 100;
    const card = el('section', 'mr-experience');
    card.setAttribute('aria-label', '\u3051\u3044\u3051\u3093\u3061\u3068\u30ec\u30d9\u30eb');
    const top = el('div', 'mr-experience-top');
    const levelBlock = el('div', 'mr-experience-level');
    levelBlock.append(el('p', 'mr-experience-label', '勉強レベル'));
    levelBlock.append(el('p', 'mr-experience-value', `Lv. ${level}`));
    top.append(levelBlock, el('p', 'mr-experience-total', `\u3051\u3044\u3051\u3093\u3061 ${total.toLocaleString()} XP`));
    card.append(top);
    const meter = el('div', 'mr-experience-meter');
    meter.setAttribute('role', 'progressbar');
    meter.setAttribute('aria-label', '\u3064\u304e\u306e\u30ec\u30d9\u30eb\u307e\u3067');
    meter.setAttribute('aria-valuemin', '0');
    meter.setAttribute('aria-valuemax', String(toNext || 1));
    meter.setAttribute('aria-valuenow', String(toNext ? Math.min(inLevel, toNext) : 1));
    const fill = el('span', 'mr-experience-fill');
    fill.style.width = `${progress}%`;
    meter.append(fill);
    card.append(meter);
    card.append(el('p', 'mr-experience-next', remaining > 0
      ? `\u3064\u304e\u306e\u30ec\u30d9\u30eb\u307e\u3067 \u3042\u3068 ${remaining.toLocaleString()} XP`
      : '\u3064\u304e\u306e\u30ec\u30d9\u30eb\u307e\u3067 \u3042\u3068 0 XP'));
    root.append(card);
  }


  const exam = isObject(options.exam) ? options.exam : null;
  if (exam) {
    const level = safeInt(exam.level, 1), total = safeInt(exam.total);
    const inLevel = safeInt(exam.inLevel), toNext = safeInt(exam.toNext), remaining = safeInt(exam.remaining);
    const card = el('section', 'mr-experience mr-exam');
    card.setAttribute('aria-label', '高校入試レベル');
    const top = el('div', 'mr-experience-top');
    const block = el('div', 'mr-experience-level');
    block.append(el('p', 'mr-experience-label', '高校入試レベル'), el('p', 'mr-experience-value', `Lv. ${level}`));
    top.append(block, el('p', 'mr-experience-total', `せいかい ${total.toLocaleString()}問`));
    const meter = el('div', 'mr-experience-meter');
    meter.setAttribute('role', 'progressbar');
    meter.setAttribute('aria-label', 'つぎの入試レベルまで');
    meter.setAttribute('aria-valuemin', '0'); meter.setAttribute('aria-valuemax', String(toNext || 1));
    meter.setAttribute('aria-valuenow', String(toNext ? Math.min(inLevel, toNext) : 1));
    const fill = el('span', 'mr-experience-fill');
    fill.style.width = `${toNext ? Math.min(100, inLevel / toNext * 100) : 100}%`;
    meter.append(fill);
    card.append(top, meter, el('p', 'mr-experience-next', `つぎのレベルまで あと ${remaining.toLocaleString()}問`));
    if (typeof options.nextName === 'string' && options.nextName) {
      const goal = el('p', 'mr-character-goal');
      const remainingGoal = safeInt(options.nextRemaining);
      goal.textContent = `次のキャラ「${options.nextName}」まで あと ${remainingGoal.toLocaleString()}問`;
      card.append(goal);
    }
    root.append(card);
  }
  const legacyCompletions = legacyCompletedSongCount(state);
  if (!recordSummary.playDates.length && !(isObject(itemProgress) && Object.keys(itemProgress).length)) {
    const empty = el('section', 'mr-section mr-empty');
    empty.append(el('p', 'mr-empty-msg', legacyCompletions
      ? `日ごとの きろくは この版から です。前の きろく: ${legacyCompletions}曲 完走`
      : 'まだ きろくが ありません。あそぶと ここに たまるよ'));
    root.append(empty);
  }

  const playDates = recordSummary.playDates;
  const streak = currentStreak(playDates, safeToday);
  const start7 = weekStartMonday(safeToday);

  const weekSum = recordSummary.byWeek.get(start7)?.total || { answered: 0, correct: 0 };
  const thisWeekBySub = recordSummary.byWeek.get(start7)?.bySubject || new Map();
  const due = reviewDueCount(itemProgress, safeToday, packIndex);
  const weak = weakItems(itemProgress, itemCatalog, 5, packIndex);
  const packStats = recordSummary.packStats;
  const { strong, weak: weakPacks } = rankStrongWeak(packStats, packMap);
  const weekStarts = lastNWeekStarts(safeToday, 8);
  const order = subjectOrder(packIndex);
  const activeSubjects = subjectsWithData(packStats, packMap, order);
  const weeklySubjectSet = new Set(thisWeekBySub.keys());
  for (const subject of recordSummary.subjectStats.keys()) if (subjectGrewFourWeeks(recordSummary, subject, safeToday)) weeklySubjectSet.add(subject);
  const weeklySubjects = [...order.filter(s => weeklySubjectSet.has(s)), ...[...weeklySubjectSet].filter(s => !order.includes(s))];

  root.dataset.todayAnswered = String(todaySum.answered);
  root.dataset.todayCorrect = String(todaySum.correct);
  root.dataset.weekAnswered = String(weekSum.answered);
  root.dataset.weekCorrect = String(weekSum.correct);
  root.dataset.streak = String(streak);
  root.dataset.reviewDue = String(due);

  const tabs = el('div', 'mr-tabs');
  tabs.setAttribute('role', 'tablist');
  const tabDefs = [
    { id: 'recent', label: 'さいきん' },
    { id: 'subject', label: 'きょうかべつ' },
    { id: 'trend', label: 'とくい・にがて' }
  ];
  for (const t of tabDefs) {
    const btn = el('button', 'mr-tab-btn', t.label);
    btn.type = 'button';
    btn.dataset.tab = t.id;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', t.id === 'recent' ? 'true' : 'false');
    btn.addEventListener('click', () => activateTab(root, t.id));
    tabs.append(btn);
  }
  root.append(tabs);

  const panelRecent = el('section', 'mr-tab-panel mr-section');
  panelRecent.dataset.tab = 'recent';
  panelRecent.setAttribute('role', 'tabpanel');
  panelRecent.append(el('h2', 'mr-section-title', 'しゅうごと の ようす'));
  panelRecent.append(el('p', 'mr-hint', '月ようび はじまりの 8しゅうかんです。'));
  const weekList = el('div', 'mr-week-list');
  for (const ws of weekStarts) {
    const we = addDays(ws, 6);
    const end = we > safeToday ? safeToday : we;
    const sum = summaryRange(recordSummary, ws, end);
    const label = `${ws.slice(5).replace('-', '/')}〜`;
    weekList.append(buildWeekRow(label, sum.answered, sum.correct));
  }
  if (!weekList.childElementCount) {
    weekList.append(el('p', 'mr-muted', 'まだ しゅうの きろくが ないよ。'));
  }
  panelRecent.append(weekList);
  root.append(panelRecent);

  const panelSubject = el('section', 'mr-tab-panel mr-section');
  panelSubject.dataset.tab = 'subject';
  panelSubject.hidden = true;
  panelSubject.setAttribute('role', 'tabpanel');
  panelSubject.append(el('h2', 'mr-section-title', 'いま の ようす'));
  const grid = el('div', 'mr-stat-grid');
  grid.append(statBlock('きょう', `${todaySum.answered}問`, `できた ${todaySum.correct}問`));
  grid.append(statBlock('この1週間', `${weekSum.answered}問`, `できた ${weekSum.correct}問`));
  grid.append(statBlock('れんぞく', `${streak}日`, 'あそんだ 日'));
  panelSubject.append(grid);

  const masteryBySub = masteryCountsBySubject(
    itemProgress,
    id => subjectForItemProgressId(id, itemLookup),
    { skipUnlisted: true }
  );
  const masterySubjects = order.filter(s => {
    const c = masteryBySub.get(s);
    return c && (c.spaced + c.self + c.practice) > 0;
  });
  if (masterySubjects.length) {
    panelSubject.append(el('h2', 'mr-section-title', 'できた ようす'));
    panelSubject.append(el('p', 'mr-hint', '問題ごとに、いま どの 段階かを 数で 見せます。ふえていくほど えらいよ。'));
    const masteryBox = el('div', 'mr-mastery-box');
    let totalPractice = 0;
    let totalAll = 0;
    for (const subject of masterySubjects) {
      const c = masteryBySub.get(subject) || { spaced: 0, self: 0, practice: 0 };
      totalPractice += c.practice;
      totalAll += c.spaced + c.self + c.practice;
      masteryBox.append(buildMasteryRow(subject, c));
    }
    if (totalAll > 0 && totalPractice / totalAll >= 0.5) {
      masteryBox.append(el(
        'p',
        'mr-mastery-note',
        'れんしゅう中が おおくても だいじょうぶ。あそべば じぶんで できた・ふくしゅうでも できた が ふえていくよ。'
      ));
    }
    panelSubject.append(masteryBox);
  }

  panelSubject.append(el('h2', 'mr-section-title', '教科ごと'));
  panelSubject.append(el('p', 'mr-hint', 'この1週間で といた 問題です。4しゅうかん まえより あがった ときに「のびた！」。'));
  const subjList = el('div', 'mr-subject-list');
  const appendSubject = (subject, t) => {
    const grew = subjectGrewFourWeeks(recordSummary, subject, safeToday);
    subjList.append(buildSubjectBar(subject, t.answered, t.correct, grew));
  };
  for (const subject of weeklySubjects) {
    const t = thisWeekBySub.get(subject) || { answered: 0, correct: 0 };
    if (t.answered > 0 || subjectGrewFourWeeks(recordSummary, subject, safeToday)) appendSubject(subject, t);
  }
  if (!subjList.childElementCount) {
    subjList.append(el('p', 'mr-muted', 'この1週間は まだ ないよ。あそぶと でてくるよ。'));
  }
  panelSubject.append(subjList);

  panelSubject.append(el('h2', 'mr-section-title', '教科を えらぶ'));
  panelSubject.append(el('p', 'mr-hint', 'パックごとの できた と さいごに あそんだ日です。'));
  const subjectPick = el('div', 'mr-subject-pick');
  const packPanel = el('div', 'mr-pack-panel');
  packPanel.hidden = true;

  const showPacks = (subject) => {
    packPanel.replaceChildren();
    packPanel.hidden = false;
    packPanel.append(el('h3', 'mr-pack-heading', `${subject} の パック`));
    const packs = packsForSubject(packStats, packMap, subject);
    if (!packs.length) {
      packPanel.append(el('p', 'mr-muted', 'この 教科は まだ きろくが ないよ。'));
    } else {
      const list = el('div', 'mr-pack-list');
      for (const p of packs) {
        list.append(buildPackRow(p));
      }
      packPanel.append(list);
    }
    for (const btn of subjectPick.querySelectorAll('.mr-subject-pick-btn')) {
      btn.setAttribute('aria-pressed', btn.dataset.subject === subject ? 'true' : 'false');
    }
  };

  if (!activeSubjects.length) {
    panelSubject.append(el('p', 'mr-muted', '教科の きろくは まだ ないよ。'));
  } else {
    for (const subject of activeSubjects) {
      const btn = el('button', 'mr-subject-pick-btn', subject);
      btn.type = 'button';
      btn.dataset.subject = subject;
      btn.setAttribute('aria-pressed', 'false');
      btn.addEventListener('click', () => showPacks(subject));
      subjectPick.append(btn);
    }
    panelSubject.append(subjectPick);
    panelSubject.append(packPanel);
    showPacks(activeSubjects[0]);
  }
  root.append(panelSubject);

  const panelTrend = el('section', 'mr-tab-panel mr-section');
  panelTrend.dataset.tab = 'trend';
  panelTrend.hidden = true;
  panelTrend.setAttribute('role', 'tabpanel');

  panelTrend.append(el('h2', 'mr-section-title', 'とくいな ところ'));
  panelTrend.append(el('p', 'mr-hint', '3問以上といて、できた割合が80%以上のパックです（3つまで）。'));
  if (!strong.length) {
    panelTrend.append(el('p', 'mr-muted', 'とくいな パックが見つかると、ここに でるよ。'));
  } else {
    const sList = el('div', 'mr-pack-list');
    for (const p of strong) {
      sList.append(buildPackRow(p));
    }
    panelTrend.append(sList);
  }

  panelTrend.append(el('h2', 'mr-section-title', 'にがてな ところ'));
  panelTrend.append(el('p', 'mr-hint', 'できた割合が50%以下のパックです（3つまで）。回数が少ないパックも ふくみます。'));
  if (!weakPacks.length) {
    panelTrend.append(el('p', 'mr-muted', 'いまは にがての たんげんは ありません。'));
  } else {
    if (weakPacks.some(p => p.answered === 1)) panelTrend.append(el('p', 'mr-muted', '1問の きろくです。'));
    const wList = el('div', 'mr-pack-list');
    for (const p of weakPacks) {
      wList.append(buildPackRow(p));
    }
    panelTrend.append(wList);
  }

  panelTrend.append(el('h2', 'mr-section-title', 'よく まちがえる 問題'));
  panelTrend.append(el('p', 'mr-review', `きょう ふくしゅうする 問題 ${due}問`));
  if (!weak.length) {
    panelTrend.append(el('p', 'mr-muted', 'いまは とくに むずかしい 問題は 少なめだよ。'));
  } else {
    panelTrend.append(el('p', 'mr-hint', 'まちがえが おおかった 問題（5つまで）'));
    const list = el('ul', 'mr-weak-list');
    for (const w of weak) {
      const li = el('li', 'mr-weak-item');
      li.append(el('p', 'mr-weak-prompt', w.prompt));
      li.append(el('p', 'mr-weak-answer', `こたえ: ${w.answer}`));
      list.append(li);
    }
    panelTrend.append(list);
  }
  root.append(panelTrend);

  container.append(root);
}
