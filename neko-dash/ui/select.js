(function (global) {
  'use strict';
  const STORAGE_KEY = 'hidamari.cat.selected.v1';
  const FACE_KEY = 'hidamari.cat.face.v1';
  const VALID_RANKS = ['S', 'A', 'B', 'C'];
  function esc(value) { return String(value == null ? '' : value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function safeRead() { try { return global.localStorage.getItem(STORAGE_KEY); } catch (_) { return null; } }
  function safeWrite(id) { try { global.localStorage.setItem(STORAGE_KEY, id); return true; } catch (_) { return false; } }
  function reducedMotion() { return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function portrait(cat) {
    const coat = cat.coatId;
    const pattern = coat === 'orange_tabby' ? '<i class="hc-stripe s1"></i><i class="hc-stripe s2"></i>' :
      coat === 'calico' ? '<i class="hc-patch p1"></i><i class="hc-patch p2"></i>' :
      coat === 'grey' ? '<i class="hc-stripe s1"></i><i class="hc-stripe s2"></i><i class="hc-stripe s3"></i>' :
      coat === 'black_white' ? '' :
      coat === 'tuxedo' ? '<i class="hc-bib"></i><i class="hc-blaze"></i>' : '';
    const accessory = cat.id === 'orange' ? '<i class="hc-collar"></i><i class="hc-bell"><b></b></i>' : cat.id === 'white' ? '<i class="hc-mint-collar"><b>♥</b></i>' :
      cat.id === 'black' ? '<i class="hc-scarf"></i>' : cat.id === 'calico' ? '<i class="hc-flower"><b></b><b></b><b></b><b></b><b></b></i>' :
      cat.id === 'gray' ? '<i class="hc-bandana"><b>★</b></i>' : '<i class="hc-bow"><b></b><b></b><i></i></i>';
    return '<span class="hc-portrait hc-coat-' + esc(coat) + '" style="--fur:' + esc(cat.palette.main) + ';--accent:' + esc(cat.palette.accent) + ';--eye:' + esc(cat.eyeColor) + '" aria-hidden="true"><i class="hc-ear left"></i><i class="hc-ear right"></i><i class="hc-face">' + pattern + '<i class="hc-eye left"></i><i class="hc-eye right"></i><i class="hc-nose"></i><i class="hc-mouth"></i><i class="hc-cheek left"></i><i class="hc-cheek right"></i><i class="hc-whisker left"></i><i class="hc-whisker right"></i></i>' + accessory + '</span>';
  }
  function create(root, options) {
    if (!root || !root.appendChild) throw new TypeError('HidamariCats.create needs a DOM root');
    const opts = options || {}, cats = Array.isArray(opts.cats) ? opts.cats : [];
    const savedId = safeRead();
    let selected = cats.find(cat => cat.id === savedId) || cats[4] || cats[0];
    let expression = 0;
    try {
      const saved = HidamariFaces.names.indexOf(global.localStorage.getItem(FACE_KEY));
      if (saved >= 0) expression = saved;
    } catch (_) {}
    root.classList.add('hc-root');
    root.innerHTML = '<div class="hc-app"><header class="hc-header"><span class="hc-sun" aria-hidden="true"></span><h1>いっしょに遊ぶねこ</h1><button class="hc-back" type="button">曲えらび</button></header><div class="hc-grid" role="group" aria-label="いっしょに遊ぶ猫"></div><section class="hc-expressions"><h2>走るときの表情</h2><div class="hc-face-grid" role="group" aria-label="走るときの表情"></div></section><button class="hc-done" type="button">この子で曲をえらぶ ♪</button></div>';
    const grid = root.querySelector('.hc-grid');
    const faceGrid = root.querySelector('.hc-face-grid');
    faceGrid.innerHTML = HidamariFaces.labels.map((name, i) => '<button type="button" data-face="' + i + '" aria-pressed="false"><img alt="" width="48" height="42"><span>' + name + '</span></button>').join('');
    const faceButtons = faceGrid.querySelectorAll('button');
    let previews = opts.previews;
    let activeBounce = null;
    grid.innerHTML = cats.map(cat => '<button type="button" class="hc-card' + (selected && selected.id === cat.id ? ' is-selected' : '') + '" data-cat="' + esc(cat.id) + '" aria-pressed="' + !!(selected && selected.id === cat.id) + '" style="--tint:' + esc(cat.palette.tint) + ';--accent:' + esc(cat.palette.accent) + '"><span class="hc-card-top">' + '<img class="cat3d" src="'+window.catIcons[cats.indexOf(cat)][0]+'">' + '<span class="hc-copy"><span class="hc-tag">' + ['茶トラ','白猫','黒猫','三毛猫','サバトラ','ハチワレ'][cats.indexOf(cat)] + '</span><strong>' + esc(cat.name) + '</strong><span class="hc-personality">' + esc(cat.personality) + '</span></span></span><span class="hc-favorite"><span>すきなもの</span><b>' + esc(cat.favorite) + '</b></span><span class="hc-pick">この子にする</span><span class="hc-card-message" aria-live="polite" hidden></span></button>').join('');
    function paintSelection(cat) {
      grid.querySelectorAll('.hc-card').forEach(card => {
        const active = card.dataset.cat === cat.id;
        card.classList.toggle('is-selected', active);
        card.setAttribute('aria-pressed', String(active));
        const message = card.querySelector('.hc-card-message');
        message.hidden = !active;
        message.innerHTML = active ? '<span class="hc-bubble"><b>' + esc(cat.name) + '：</b>' + esc(cat.catchphrases.S) + '</span>' : '';
      });
      const index = cats.indexOf(cat);
      faceButtons.forEach((button, i) => {
        if(previews)button.firstChild.src = previews[index][i];
        button.setAttribute('aria-pressed', String(expression === i));
      });
    }
    function choose(id) {
      const cat = cats.find(item => item.id === id); if (!cat) return null;
      selected = cat;
      if (activeBounce) { activeBounce.cancel(); activeBounce = null; }
      safeWrite(cat.id);
      paintSelection(cat);
      const card = grid.querySelector('[data-cat="' + id + '"]');
      if (card && !(opts.reducedMotion?.() || reducedMotion()) && typeof card.animate === 'function') {
        const animation = card.animate([
          { transform: 'scale(.98)', offset: 0 },
          { transform: 'scale(1)', offset: .28 },
          { transform: 'scale(.99)', offset: .66 },
          { transform: 'scale(1)', offset: 1 }
        ], { duration: 480, easing: 'linear' });
        activeBounce = animation;
        animation.onfinish = () => { if (activeBounce === animation) activeBounce = null; };
      }
      if (typeof opts.onChoose === 'function') opts.onChoose(cat.id);
      return cat;
    }
    grid.addEventListener('click', event => { const card = event.target.closest('[data-cat]'); if (card && grid.contains(card)) choose(card.dataset.cat); });
    faceGrid.addEventListener('click', event => {
      const button = event.target.closest('[data-face]');
      if (!button) return;
      chooseExpression(Number(button.dataset.face));
    });
    function chooseExpression(index) {
      if (!Number.isInteger(index) || index < 0 || index >= faceButtons.length) return;
      expression = index;
      try { global.localStorage.setItem(FACE_KEY, HidamariFaces.names[index]); } catch (_) {}
      paintSelection(selected);
    }
    root.querySelector('.hc-back').onclick = root.querySelector('.hc-done').onclick = opts.onDone;
    if (selected) paintSelection(selected);
    function setPreviews(images) { previews=images;paintSelection(selected); }
    return { choose, chooseExpression, setPreviews, getSelected: () => selected, getExpression: () => expression, storageKey: STORAGE_KEY, root };
  }
  function catchphrase(cat, rank) { return cat && cat.catchphrases && VALID_RANKS.includes(rank) ? cat.catchphrases[rank] : ''; }
  global.HidamariCats = { create, catchphrase, storageKey: STORAGE_KEY, validRanks: VALID_RANKS.slice() };
})(window);

