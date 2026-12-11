(() => {
  'use strict';

  const PAW =
    '<svg class="qs-paw-svg" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><ellipse cx="32" cy="40" rx="18" ry="16"/><circle cx="18" cy="22" r="9"/><circle cx="32" cy="16" r="9"/><circle cx="46" cy="22" r="9"/><circle cx="52" cy="34" r="7"/><circle cx="12" cy="34" r="7"/></svg>';

  const DESK_HALL =
    '<svg class="qs-desk-svg" viewBox="0 0 320 120" preserveAspectRatio="none" aria-hidden="true"><rect x="36" y="74" width="20" height="46" fill="#7a5a3c"/><rect x="264" y="74" width="20" height="46" fill="#7a5a3c"/><rect x="0" y="48" width="320" height="72" fill="#8a6444"/><rect x="24" y="58" width="272" height="18" rx="4" fill="#a8754f" stroke="#6d543f" stroke-width="4"/><path d="M20 52h280v14H20z" fill="#c9a06a" stroke="#6d543f" stroke-width="3"/><rect x="48" y="44" width="224" height="12" rx="2" fill="#dbc49a" opacity=".9"/></svg>';

  const DESK_STUDIO =
    '<svg class="qs-desk-svg" viewBox="0 0 320 120" preserveAspectRatio="none" aria-hidden="true"><rect x="40" y="76" width="18" height="44" fill="#120c1e"/><rect x="262" y="76" width="18" height="44" fill="#120c1e"/><rect x="0" y="50" width="320" height="70" fill="#1a1428"/><rect x="20" y="60" width="280" height="16" rx="3" fill="#2a1838" stroke="#d4a84b" stroke-width="3"/><path d="M12 54h296v12H12z" fill="#3d2855" stroke="#d4a84b" stroke-width="2"/></svg>';

  let momentClearTimer = 0;
  let lastStage = '';

  function gameRoot() {
    return document.querySelector('main.game');
  }

  function ensureSceneFront(root) {
    const scene = root.querySelector('#scene');
    if (!scene) return null;
    let front = scene.querySelector('.qs-scene-front');
    if (!front) {
      front = document.createElement('div');
      front.className = 'qs-scene-front';
      front.setAttribute('aria-hidden', 'true');
      front.innerHTML = `
        <div class="qs-desk" aria-hidden="true"></div>
        <div class="qs-nameplate" aria-hidden="true"><span class="qs-player"></span></div>
        <div class="qs-buzzer" aria-hidden="true">${PAW}</div>`;
      scene.append(front);
    }
    return front;
  }

  function ensureChrome(root, stage) {
    ensureSceneFront(root);
    let chrome = root.querySelector('.qs-chrome');
    if (!chrome) {
      chrome = document.createElement('div');
      chrome.className = 'qs-chrome';
      chrome.innerHTML = `
        <div class="qs-header" aria-hidden="true">
          <p class="qs-progress"><span class="qs-progress-main"></span></p>
          <div class="qs-tags">
            <span class="qs-tag qs-tag-subject" hidden></span>
            <span class="qs-tag qs-tag-unit"></span>
          </div>
          <div class="qs-stats">
            <span class="qs-stat qs-stat-score"></span>
            <span class="qs-stat qs-stat-combo"></span>
          </div>
        </div>
        <div class="qs-decor" aria-hidden="true"></div>
        <div class="qs-pace-badge" aria-hidden="true">ゆっくり かんがえて OK</div>
        <div class="qs-overlay" aria-hidden="true" hidden>
          <div class="qs-overlay-mark"></div>
          <div class="qs-overlay-stamp">${PAW}</div>
          <div class="qs-confetti"></div>
        </div>`;
      root.append(chrome);
      const conf = chrome.querySelector('.qs-confetti');
      for (let i = 0; i < 28; i += 1) {
        const bit = document.createElement('i');
        bit.style.setProperty('--qs-i', String(i));
        conf.append(bit);
      }
    }
  }

  function clearMoment(root) {
    if (momentClearTimer) {
      clearTimeout(momentClearTimer);
      momentClearTimer = 0;
    }
    if (!root) return;
    root.dataset.qsMoment = '';
    root.classList.remove('qs-moment-correct', 'qs-moment-wrong');
    const overlay = root.querySelector('.qs-overlay');
    if (overlay) overlay.hidden = true;
    const mark = overlay?.querySelector('.qs-overlay-mark');
    if (mark) mark.textContent = '';
  }

  function decorateDesk(root, stage) {
    const desk = root.querySelector('.qs-desk');
    if (!desk) return;
    const html = stage === 'studio' ? DESK_STUDIO : DESK_HALL;
    if (desk.dataset.stage !== stage) {
      desk.innerHTML = html;
      desk.dataset.stage = stage;
    }
  }

  function ensureHintChrome(root) {
    const hint = document.getElementById('choiceHintButton');
    const chrome = root.querySelector('.qs-chrome');
    if (!hint || !chrome || hint.parentElement === chrome) return;
    chrome.append(hint);
  }

  function restoreHintPlacement(root) {
    const hint = document.getElementById('choiceHintButton');
    const choices = root.querySelector('.choices');
    const anchor = choices?.querySelector('.choice');
    if (!hint || !choices || hint.parentElement === choices) return;
    if (anchor) choices.insertBefore(hint, anchor);
    else choices.append(hint);
  }

  function hideRhythmChrome(root) {
    const badge = document.getElementById('combo');
    if (badge) badge.hidden = true;
    const scoreEl = document.getElementById('score');
    if (scoreEl) scoreEl.hidden = true;
    const meter = document.querySelector('.meter');
    if (meter) meter.hidden = true;
  }

  function restoreRhythmChrome(root) {
    const badge = document.getElementById('combo');
    if (badge) badge.hidden = false;
    const scoreEl = document.getElementById('score');
    if (scoreEl) scoreEl.hidden = false;
    const meter = document.querySelector('.meter');
    if (meter) meter.hidden = false;
  }

  function attach(stage) {
    const root = gameRoot();
    if (!root) return;
    const next = stage === 'studio' ? 'studio' : 'hall';
    root.dataset.quizStage = next;
    ensureChrome(root, next);
    ensureHintChrome(root);
    decorateDesk(root, next);
    hideRhythmChrome(root);
    lastStage = next;
    sync(window.QuizStage._lastMeta || null);
  }

  function detach() {
    const root = gameRoot();
    if (!root) return;
    delete root.dataset.quizStage;
    clearMoment(root);
    restoreHintPlacement(root);
    restoreRhythmChrome(root);
    root.querySelector('.qs-chrome')?.remove();
    root.querySelector('#scene .qs-scene-front')?.remove();
    lastStage = '';
    window.QuizStage._lastMeta = null;
  }

  function sync(meta) {
    const root = gameRoot();
    if (!root || !root.dataset.quizStage || !meta) return;
    window.QuizStage._lastMeta = {...meta};
    ensureChrome(root, root.dataset.quizStage);
    ensureHintChrome(root);
    decorateDesk(root, root.dataset.quizStage);
    hideRhythmChrome(root);

    const qn = Number.isFinite(meta.questionNum) ? meta.questionNum : 1;
    const total = Number.isFinite(meta.total) && meta.total > 0 ? meta.total : 1;
    const subjectText = meta.subject || '';
    const unitText =
      meta.unit && meta.unit !== subjectText && meta.unit !== `第 ${qn} 問 / ${total}` ? meta.unit : '';
    const progressMain = root.querySelector('.qs-progress-main');
    if (progressMain) {
      progressMain.textContent = subjectText
        ? `第 ${qn} 問 / ${total} · ${subjectText}`
        : `第 ${qn} 問 / ${total}`;
    }
    const subject = root.querySelector('.qs-tag-subject');
    if (subject) {
      subject.textContent = '';
      subject.hidden = true;
    }
    const unit = root.querySelector('.qs-tag-unit');
    if (unit) {
      unit.textContent = unitText;
      unit.hidden = !unitText;
    }
    const statScore = root.querySelector('.qs-stat-score');
    if (statScore) statScore.textContent = `正解 ${meta.score ?? 0} 問`;
    const statCombo = root.querySelector('.qs-stat-combo');
    if (statCombo) statCombo.textContent = `コンボ ${meta.combo ?? 0}`;
    const player = root.querySelector('.qs-player');
    if (player) player.textContent = meta.player || 'プレイヤー';

    const paceBadge = root.querySelector('.qs-pace-badge');
    if (paceBadge) {
      paceBadge.textContent = meta.retryMode ? '解き直し · 時間を気にせず' : 'ゆっくり かんがえて OK';
    }

    if (root.dataset.state === 'results') {
      onResults(meta.results || null);
    }
  }

  function onJudgement(kind) {
    const root = gameRoot();
    if (!root || !root.dataset.quizStage) return;
    clearMoment(root);
    const overlay = root.querySelector('.qs-overlay');
    const mark = overlay?.querySelector('.qs-overlay-mark');
    if (!overlay || !mark) return;
    if (kind !== 'correct' && kind !== 'wrong') return;
    root.dataset.qsMoment = kind;
    root.classList.toggle('qs-moment-correct', kind === 'correct');
    root.classList.toggle('qs-moment-wrong', kind === 'wrong');
    mark.textContent = kind === 'correct' ? '○' : '×';
    overlay.hidden = false;
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduceMotion) {
      momentClearTimer = window.setTimeout(() => clearMoment(root), kind === 'correct' ? 980 : 720);
    } else {
      momentClearTimer = window.setTimeout(() => clearMoment(root), 120);
    }
  }

  function onResults(stats) {
    const root = gameRoot();
    if (!root || !root.dataset.quizStage || root.dataset.state !== 'results') return;
    const detail = document.getElementById('resultDetail');
  if (detail && stats && !detail.dataset.qsAcc) {
      const score = Number.isFinite(stats.score) ? stats.score : 0;
      const wrong = Number.isFinite(stats.wrong) ? stats.wrong : 0;
      const answered = Number.isFinite(stats.answered) && stats.answered > 0 ? stats.answered : Math.max(1, score + wrong);
      const pct = Math.round((score / answered) * 100);
      detail.textContent = `${detail.textContent} · 正答率 ${pct}%`;
      detail.dataset.qsAcc = '1';
    }
  }

  window.QuizStage = {
    _lastMeta: null,
    isActive() {
      const root = gameRoot();
      return !!(root && root.dataset.quizStage);
    },
    attach,
    detach,
    sync,
    onJudgement,
    onResults,
    clearMoment: () => clearMoment(gameRoot()),
    get stage() {
      return lastStage;
    }
  };
})();