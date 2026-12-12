(function (global) {
  'use strict';

  const STORAGE_KEY = 'hidamari.rhythm.best.v1';
  const SCORE_FORMAT = new Intl.NumberFormat('ja-JP');
  const DIFFICULTIES = ['easy', 'normal', 'hard'];
  const DIFFICULTY_LABELS = { easy: 'かんたん', normal: 'ふつう', hard: 'むずかしい' };
  const SONGS = [
    { id: 'ohisama-step', title: 'おひさまステップ', sub: 'あさの小道を とことこ', bpm: 120, length: '64秒', colors: ['#efb27e', '#d98361'] },
    { id: 'hidamari-stroll', title: 'ひだまりさんぽ', sub: '花のかおりに こんにちは', bpm: 108, length: '71秒', colors: ['#d9b18a', '#a6785e'] },
    { id: 'ohiru-orugoru', title: 'おひるねオルゴール', sub: 'ゆめのなかで ゆらゆら', bpm: 96, length: '80秒', colors: ['#b9c9bb', '#829b8d'] }
  ];
  const MAX_SCORE = 2500000;

  function countsOf(input) {
    const c = input || {};
    return {
      PERFECT: Number.isFinite(+c.PERFECT) && +c.PERFECT >= 0 ? +c.PERFECT : 0,
      GOOD: Number.isFinite(+c.GOOD) && +c.GOOD >= 0 ? +c.GOOD : 0,
      MISS: Number.isFinite(+c.MISS) && +c.MISS >= 0 ? +c.MISS : 0
    };
  }
  function totalOf(c, total) {
    return Number.isFinite(+total) && +total > 0 ? +total : c.PERFECT + c.GOOD + c.MISS;
  }
  function rawAccuracy(input, total) {
    const c = countsOf(input), n = totalOf(c, total);
    if (!n || c.PERFECT + c.GOOD + c.MISS !== n) return 0;
    return (5 * c.PERFECT + 3 * c.GOOD) / (5 * n) * 100;
  }
  function accuracy(input, total) { return Math.round(rawAccuracy(input, total) * 10) / 10; }
  function score(input, total) { return Math.round(rawAccuracy(input, total) / 100 * 1000000); }
  function rank(input, total) {
    const value = rawAccuracy(input, total);
    return value >= 95 ? 'S' : value >= 85 ? 'A' : value >= 70 ? 'B' : 'C';
  }
  function isFullCombo(input, total) {
    const c = countsOf(input), n = totalOf(c, total);
    return n > 0 && c.PERFECT + c.GOOD + c.MISS === n && c.MISS === 0;
  }
  function isAllPerfect(input, total) {
    const c = countsOf(input), n = totalOf(c, total);
    return n > 0 && c.PERFECT === n && c.GOOD === 0 && c.MISS === 0;
  }
  function validId(value) { return typeof value === 'string' && /^[a-z0-9][a-z0-9_-]{0,63}$/i.test(value); }
  function validDiff(value) { return DIFFICULTIES.includes(value); }
  function validRecord(record) {
    return !!record && Number.isInteger(record.score) && record.score >= 0 && record.score <= MAX_SCORE &&
      Number.isInteger(record.maxCombo) && record.maxCombo >= 0 && record.maxCombo <= 1000000 &&
      typeof record.rank === 'string' && ['S', 'A', 'B', 'C'].includes(record.rank);
  }
  function createBestStore(storage) {
    let memory = Object.create(null), activeStorage = storage;
    function read() {
      try {
        const source = activeStorage === undefined ? global.localStorage : activeStorage;
        const raw = source.getItem(STORAGE_KEY);
        if (raw == null || raw === '') return memory;
        const parsed = JSON.parse(raw), clean = Object.create(null);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || parsed.version !== 1 || !parsed.records || typeof parsed.records !== 'object' || Array.isArray(parsed.records)) return memory;
        for (const [key, value] of Object.entries(parsed.records)) {
          const parts = key.split('|');
          if (parts.length === 2 && validId(parts[0]) && validDiff(parts[1]) && validRecord(value)) clean[key] = { score: value.score, maxCombo: value.maxCombo, rank: value.rank };
        }
        memory = clean;
        return memory;
      } catch (_) { return memory; }
    }
    function persist() {
      try {
        const target = activeStorage === undefined ? global.localStorage : activeStorage;
        target.setItem(STORAGE_KEY, JSON.stringify({ version: 1, records: memory }));
        return true;
      } catch (_) { return false; }
    }
    function get(songId, difficulty) {
      if (!validId(songId) || !validDiff(difficulty)) return null;
      return read()[songId + '|' + difficulty] || null;
    }
    function set(songId, difficulty, record) {
      if (!validId(songId) || !validDiff(difficulty) || !validRecord(record)) return { saved: false, newRecord: false, best: get(songId, difficulty) };
      read();
      const key = songId + '|' + difficulty, prior = memory[key];
      const improved = !prior || record.score > prior.score || (record.score === prior.score && record.maxCombo > prior.maxCombo);
      if (improved) memory[key] = { score: record.score, maxCombo: record.maxCombo, rank: record.rank };
      const saved = persist();
      return { saved, newRecord: improved, best: memory[key] || null };
    }
    function reset() { memory = Object.create(null); try { const target = activeStorage === undefined ? global.localStorage : activeStorage; target.removeItem(STORAGE_KEY); } catch (_) {} }
    return { get, set, reset, key: STORAGE_KEY };
  }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }
  function pawMarkup(extra) { return '<span class="hs-paw ' + (extra || '') + '" aria-hidden="true"><i class="hs-pad"></i><i class="hs-bean hs-b1"></i><i class="hs-bean hs-b2"></i><i class="hs-bean hs-b3"></i><i class="hs-bean hs-b4"></i></span>'; }
  function catMarkup(song) { if(!window.catIcons)return String();
    return '<img width="64" height="57" alt="" src="'+window.catIcons[['ohisama-step','hidamari-stroll','ohiru-orugoru','nekojarashi-polka','ameagari-waltz','yoru-no-sakana-matsuri'].indexOf(song.id)] [0]+'">';
  }
  function recordFor(store, songId, diff) { return store.get(songId, diff); }
  function songCards(store, selected, songs) {
    return songs.map(song => '<button class="hs-song-card ' + (selected === song.id ? 'is-selected' : '') + '" type="button" data-song="' + song.id + '" aria-pressed="' + (selected === song.id) + '">' +
      '<span class="hs-song-top">' + catMarkup(song) + '<span class="hs-song-meta"><span class="hs-kicker">きょうの おさんぽ</span><strong>' + esc(song.title) + '</strong><small>' + esc(song.sub) + '</small></span></span>' +
      '<span class="hs-song-facts"><span><b>' + song.bpm + '</b> BPM</span><span>' + song.length + '</span></span>' +
      '<span class="hs-bests">' + DIFFICULTIES.map(d => { const r = recordFor(store, song.id, d); return '<span class="hs-best"><i>' + DIFFICULTY_LABELS[d] + '</i><b>' + (r ? r.score.toLocaleString('ja-JP') : '—') + '</b><em>' + (r ? r.rank : '—') + '</em></span>'; }).join('') + '</span><span class="hs-card-hint">この曲であそぶ　›</span></button>').join('');
  }

  function create(root, options) {
    if (!root || !root.appendChild) throw new TypeError('HidamariScreens.create needs a DOM root');
    const opts = options || {}, store = opts.store || createBestStore(), songs = opts.songs || SONGS;
    let reduced = opts.reducedMotion == null ? !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) : !!opts.reducedMotion;
    let selectedSong = opts.songId || songs[0].id, selectedDiff = opts.difficulty || 'easy';
    let confettiPool = [], countFrame = 0, confettiFrame = 0, celebrateTimer = 0;
    root.classList.add('hs-root');
    root.classList.toggle('hs-reduced', reduced);
    root.innerHTML = '<div class="hs-app"><header class="hs-header"><span class="hs-sun">☀</span><div><p class="hs-eyebrow">HIDAMARI NEKO DASH</p><h1>ひだまり ねこダッシュ</h1></div><span class="hs-header-paw">' + pawMarkup('') + '</span></header><main class="hs-stage" aria-live="polite"></main><div class="hs-confetti" aria-hidden="true"></div></div>';
    const stage = root.querySelector('.hs-stage'), confettiLayer = root.querySelector('.hs-confetti');
    stage.addEventListener('click', handleStageClick);
    for (let i = 0; i < 18; i++) { const node = document.createElement('i'); node.className = 'hs-confetti-piece'; confettiLayer.appendChild(node); confettiPool.push(node); }
    function title(eyebrow, headline, description) { return '<div class="hs-section-title"><span class="hs-eyebrow">' + eyebrow + '</span><h2>' + headline + '</h2><p>' + description + '</p></div>'; }
    function showSongs() {
      stopCount();
      const chooseCat = opts.onCat ? '<div class="hs-actions"><button class="hs-button hs-button-soft" type="button" data-cat-select>ねこ・表情えらび</button></div>' : '';
      stage.innerHTML = '<section class="hs-view hs-song-view" data-screen="songs">' + title('SONG SELECT', 'どの曲にする？', 'お気に入りの曲をえらんでね') + '<div class="hs-song-grid">' + songCards(store, selectedSong, songs) + '</div>' + chooseCat + '<div class="hs-footer-note">🐾 ベストスコアは曲と難易度ごとに保存されるよ</div></section>';
      return api;
    }
    function showDifficulty(songId) {
      stopCount();
      if (songId && songs.some(s => s.id === songId)) selectedSong = songId;
      const song = songs.find(s => s.id === selectedSong) || songs[0];
      stage.innerHTML = '<section class="hs-view hs-diff-view" data-screen="difficulty">' + title('DIFFICULTY', 'あそびかたを えらぼう', '最初はかんたんからでも大丈夫だよ') + '<div class="hs-picked-song">' + catMarkup(song) + '<span><small>PLAYING</small><strong>' + esc(song.title) + '</strong></span><b>' + song.bpm + ' BPM</b></div><div class="hs-paw-grid">' + DIFFICULTIES.map((d, i) => '<button type="button" class="hs-difficulty hs-diff-' + d + (selectedDiff === d ? ' is-active' : '') + '" data-diff="' + d + '" aria-pressed="' + (selectedDiff === d) + '">' + pawMarkup('hs-paw-button') + '<span class="hs-diff-copy"><b>' + DIFFICULTY_LABELS[d] + '</b><small>' + ['ゆっくりリズム', 'リズムになれよう', 'ちょっぴりチャレンジ'][i] + '</small></span><span class="hs-diff-stars">' + '★'.repeat(i + 1) + '</span></button>').join('') + '</div><div class="hs-actions"><button class="hs-button hs-button-soft" type="button" data-back>曲をえらびなおす</button><button class="hs-button hs-button-primary" type="button" data-start>この難易度ではじめる <span>›</span></button></div></section>';
      return api;
    }
    function handleStageClick(event) {
      const button = event.target.closest('button[data-song],button[data-diff],button[data-back],button[data-start],button[data-retry],button[data-next],button[data-cat-select]');
      if (!button || !stage.contains(button)) return;
      if (button.hasAttribute('data-cat-select')) { opts.onCat(); return; }
      if (button.hasAttribute('data-song')) { selectedSong = button.dataset.song; showDifficulty(selectedSong); return; }
      if (button.hasAttribute('data-diff')) {
        selectedDiff = button.dataset.diff;
        stage.querySelectorAll('[data-diff]').forEach(item => { item.classList.toggle('is-active', item === button); item.setAttribute('aria-pressed', item === button ? 'true' : 'false'); });
        return;
      }
      if (button.hasAttribute('data-back')) { showSongs(); return; }
      if (button.hasAttribute('data-start')) { if (typeof opts.onSelect === 'function') opts.onSelect(selectedSong, selectedDiff); return; }
      if (button.hasAttribute('data-retry')) { stopCount(); if (typeof opts.onRetry === 'function') opts.onRetry(); return; }
      if (button.hasAttribute('data-next') && typeof opts.onNext === 'function') opts.onNext();
    }
    function stopCount() {
      if (countFrame) cancelAnimationFrame(countFrame);
      if (confettiFrame) cancelAnimationFrame(confettiFrame);
      if (celebrateTimer) clearTimeout(celebrateTimer);
      countFrame = confettiFrame = celebrateTimer = 0;
      confettiPool.forEach(node => node.classList.remove('is-flying'));
    }
    function celebrate() {
      if (reduced) return;
      confettiPool.forEach((node, i) => { node.style.setProperty('--x', ((i % 6) - 2.5) * 28 + 'px'); node.style.setProperty('--delay', (Math.floor(i / 6) * 75) + 'ms'); node.classList.remove('is-flying'); });
      confettiFrame = requestAnimationFrame(() => {
        confettiFrame = 0;
        confettiPool.forEach(node => node.classList.add('is-flying'));
      });
    }
    function showResults(data) {
      stopCount();
      const d = data || {}, song = songs.find(s => s.id === d.songId) || songs[0], difficulty = validDiff(d.difficulty) ? d.difficulty : 'easy';
      const counts = countsOf(d.counts), total = totalOf(counts, d.total), computedScore = score(counts, total), finalScore = Number.isInteger(d.score) && d.score >= 0 && d.score <= MAX_SCORE ? d.score : computedScore;
      const accuracyValue = accuracy(counts, total), letter = rank(counts, total), fc = isFullCombo(counts, total), ap = isAllPerfect(counts, total), combo = Math.max(0, Math.floor(+d.maxCombo || 0));
      const record = store.set(song.id, difficulty, { score: finalScore, maxCombo: combo, rank: letter });
      const blocked = d.storageBlocked === true || !record.saved;
      const classes = ['hs-result-card', ap ? 'is-all-perfect' : '', fc && !ap ? 'is-full-combo' : '', blocked ? 'has-storage-warning' : ''].join(' ');
      stage.innerHTML = '<section class="hs-view hs-results-view" data-screen="results"><article class="' + classes + '"><div class="hs-result-orbit"></div><div class="hs-result-heading"><span class="hs-eyebrow">' + (ap ? 'ALL PERFECT!' : fc ? 'FULL COMBO!' : 'WELL PLAYED') + '</span><h2>' + (ap ? 'すべて PERFECT！' : fc ? 'フルコンボ！' : 'おつかれさま！') + '</h2><p>' + esc(song.title) + ' <span>·</span> ' + DIFFICULTY_LABELS[difficulty] + '</p></div><div class="hs-result-main"><div class="hs-rank-wrap"><div class="hs-rank-stamp rank-' + letter.toLowerCase() + '" aria-label="ランク ' + letter + '">' + pawMarkup('hs-stamp-paw') + '<b>' + letter + '</b></div><span class="hs-rank-caption">' + letter + ' RANK</span></div><div class="hs-score-wrap"><span class="hs-score-label">SCORE</span><strong class="hs-score" data-score-target="' + finalScore + '">0</strong><div class="hs-score-sub"><span>' + song.bpm + ' BPM</span><span>' + song.length + '</span></div></div></div><div class="hs-metrics"><div class="hs-metric"><span>精度</span><b>' + accuracyValue.toFixed(1) + '<small>%</small></b></div><div class="hs-metric"><span>最大コンボ</span><b>' + combo + '<small> COMBO</small></b></div></div><div class="hs-judgements"><span><i class="perfect-dot"></i>PERFECT <b>' + counts.PERFECT + '</b></span><span><i class="good-dot"></i>GOOD <b>' + counts.GOOD + '</b></span><span><i class="miss-dot"></i>MISS <b>' + counts.MISS + '</b></span></div>' + (fc ? '<div class="hs-ribbon"><span>✦</span> ' + (ap ? 'ALL PERFECT' : 'FULL COMBO') + ' <span>✦</span></div>' : '') + (record.newRecord ? '<div class="hs-new-record">NEW RECORD <span>✧</span></div>' : '') + (blocked ? '<p class="hs-storage-note" role="status">保存できなかったため、このセッション中だけベストを保持します</p>' : '') + '<div class="hs-result-actions"><button type="button" class="hs-button hs-button-soft" data-retry>もういちど</button><button type="button" class="hs-button hs-button-primary" data-next>つぎの曲 <span>›</span></button></div><span class="hs-result-flower flower-one">✿</span><span class="hs-result-flower flower-two">✿</span></article></section>';
      if (d.party) {
        const party = document.createElement('div');
        party.className = 'hs-party';
        const phrase = d.party[0].cat.catchphrases[letter];
        party.innerHTML = '<div class="hs-party-faces">' + d.party.map(member =>
          '<img alt="' + esc(member.cat.name) + '" width="50" height="42" src="' + esc(member.image) + '">').join('') +
          '</div><b>なかま ' + (d.party.length - 1) + '/5</b><p>' + esc(phrase) + '</p>';
        stage.querySelector('.hs-result-heading').after(party);
      }
      const scoreNode = stage.querySelector('[data-score-target]');
      if (reduced) scoreNode.firstChild.nodeValue = SCORE_FORMAT.format(finalScore);
      else {
        const scoreText = scoreNode.firstChild, steps = 105;
        const values = Array.from({length: steps + 1}, (_, i) => SCORE_FORMAT.format(Math.round(finalScore * (1 - Math.pow(1 - i / steps, 3)))));
        const start = performance.now(); let lastStep = -1;
        const tick = () => { const step = Math.min(steps, Math.floor(Math.max(0, performance.now() - start) / 10)); if (step !== lastStep) { scoreText.nodeValue = values[step]; lastStep = step; } if (step < steps) countFrame = requestAnimationFrame(tick); else countFrame = 0; };
        tick();
        if (fc) celebrateTimer = setTimeout(() => { celebrateTimer = 0; celebrate(); }, 220);
      }
      return api;
    }
    function showBlockedStorageExample() { return showResults({ songId: SONGS[1].id, difficulty: 'normal', counts: { PERFECT: 50, GOOD: 8, MISS: 2 }, total: 60, maxCombo: 24, storageBlocked: true }); }
    function setReducedMotion(value) { reduced = !!value; root.classList.toggle('hs-reduced', reduced); if (reduced) { stopCount(); const node = stage.querySelector('[data-score-target]'); if (node) node.firstChild.nodeValue = SCORE_FORMAT.format(+node.dataset.scoreTarget); } }
    const api = { showSongs, showDifficulty, showResults, showBlockedStorageExample, setReducedMotion, getSelection: () => ({ songId: selectedSong, difficulty: selectedDiff }), store, root, songs };
    if (opts.initialScreen === 'difficulty') showDifficulty(); else if (opts.initialScreen === 'results' && opts.result) showResults(opts.result); else showSongs();
    return api;
  }

  global.HidamariScreens = { create, accuracy, score, rank, isFullCombo, isAllPerfect, createBestStore, songs: SONGS, storageKey: STORAGE_KEY };
})(window);

