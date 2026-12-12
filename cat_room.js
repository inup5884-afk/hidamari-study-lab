(() => {
  'use strict';

  const VIEW_W = 800;
  const VIEW_H = 432;
  const CAT_IMG = { x: 294, y: 128, w: 212, h: 296 };
  const FACE_BOX = { x: 320, y: 135, w: 160, h: 135 };

  const ITEMS = Object.freeze([
    Object.freeze({ level: 1, id: 'cardboard', name: '\u3060\u3093\u30dc\u30fc\u30eb\u3070\u3053', kind: 'item' }),
    Object.freeze({ level: 2, id: 'zabuton', name: '\u3056\u3076\u3068\u3093', kind: 'item' }),
    Object.freeze({ level: 3, id: 'window', name: '\u307e\u3069', kind: 'item' }),
    Object.freeze({ level: 4, id: 'food-bowl', name: '\u3054\u306f\u3093\u306e \u304a\u3055\u3089\uff08\u306d\u3053\u5f62\uff09', kind: 'item' }),
    Object.freeze({ level: 5, id: 'makeover-5', name: '\u3082\u3088\u3046\u304c\u3048: \u3042\u305f\u305f\u304b\u3044\u6728\u306e\u5e8a\u3068\u8089\u7403\u304c\u3089\u306e\u58c1\u7d19', kind: 'makeover' }),
    Object.freeze({ level: 6, id: 'plant', name: '\u3057\u3087\u304f\u3076\u3064\uff08\u306d\u3053\u8349\uff09', kind: 'item' }),
    Object.freeze({ level: 7, id: 'curtain', name: '\u30ab\u30fc\u30c6\u30f3', kind: 'item' }),
    Object.freeze({ level: 8, id: 'bookshelf', name: '\u307b\u3093\u3060\u306a', kind: 'item' }),
    Object.freeze({ level: 9, id: 'yarn', name: '\u3051\u3044\u3068\u3060\u307e', kind: 'item' }),
    Object.freeze({ level: 10, id: 'makeover-10', name: '\u3082\u3088\u3046\u304c\u3048: \u307e\u308b\u3044\u8089\u7403\u30e9\u30b0\u3068\u3001\u4e8c\u8272\u306e\u58c1', kind: 'makeover' }),
    Object.freeze({ level: 11, id: 'lamp', name: '\u30e9\u30f3\u30d7', kind: 'item' }),
    Object.freeze({ level: 12, id: 'picture', name: '\u306d\u3053\u306e\u7d75\u306e \u304c\u304f\u3076\u3061', kind: 'item' }),
    Object.freeze({ level: 13, id: 'clock', name: '\u306d\u3053\u6642\u8a08', kind: 'item' }),
    Object.freeze({ level: 14, id: 'tower', name: '\u30ad\u30e3\u30c3\u30c8\u30bf\u30ef\u30fc', kind: 'item' }),
    Object.freeze({ level: 15, id: 'makeover-15', name: '\u3082\u3088\u3046\u304c\u3048: \u5bc4\u305b\u6728\u306e\u5e8a\u3001\u8170\u58c1\u3001\u30ac\u30fc\u30e9\u30f3\u30c9\uff08\u65d7\u304b\u3056\u308a\uff09', kind: 'makeover' }),
    Object.freeze({ level: 16, id: 'goldfish', name: '\u304d\u3093\u304e\u3087\u3070\u3061', kind: 'item' }),
    Object.freeze({ level: 17, id: 'sofa', name: '\u306d\u3053\u306e \u30bd\u30d5\u30a1', kind: 'item' }),
    Object.freeze({ level: 18, id: 'trophy', name: '\u30c8\u30ed\u30d5\u30a3\u30fc\u3060\u306a', kind: 'item' }),
    Object.freeze({ level: 19, id: 'chandelier', name: '\u30b7\u30e3\u30f3\u30c7\u30ea\u30a2\uff08\u732b\u8033\u306e\u5f62\uff09', kind: 'item' }),
    Object.freeze({ level: 20, id: 'makeover-20', name: '\u3082\u3088\u3046\u304c\u3048: \u3054\u3066\u3093\u3002\u91d1\u306e\u3075\u3061\u98fe\u308a\u3001\u661f\u7a7a\u306e\u5927\u304d\u306a\u7a93\u3001\u738b\u3055\u307e\u306e\u8d64\u3044\u3058\u3085\u3046\u305f\u3093\u3068\u738b\u51a0\u3064\u304d\u30af\u30c3\u30b7\u30e7\u30f3', kind: 'makeover' }),
  ]);

  const NS = 'http://www.w3.org/2000/svg';

  function clampLevel(level) {
    const n = Number(level);
    if (!Number.isFinite(n)) return 1;
    if (n < 1) return 1;
    if (n > 20) return 20;
    return Math.floor(n);
  }

  function makeoverTier(level) {
    const lv = clampLevel(level);
    if (lv >= 20) return 4;
    if (lv >= 15) return 3;
    if (lv >= 10) return 2;
    if (lv >= 5) return 1;
    return 0;
  }

  function hasItem(level, id) {
    const row = ITEMS.find(i => i.id === id);
    return row ? clampLevel(level) >= row.level : false;
  }

  function newItems(beforeLevel, afterLevel) {
    const before = clampLevel(beforeLevel);
    const after = clampLevel(afterLevel);
    if (after <= before) return Object.freeze([]);
    return Object.freeze(ITEMS.filter(i => i.level > before && i.level <= after));
  }

  function nextItem(level) {
    const lv = clampLevel(level);
    if (lv >= 20) return null;
    return ITEMS.find(i => i.level === lv + 1) || null;
  }

  function unlockedCount(level) {
    return ITEMS.filter(i => i.level <= clampLevel(level)).length;
  }

  function itemShownInRoom(level, item) {
    const lv = clampLevel(level);
    if (item.level > lv) return false;
    if (item.id === 'curtain' && hasItem(lv, 'makeover-20')) return false;
    return true;
  }

  function ariaItemList(level) {
    const names = ITEMS.filter(i => itemShownInRoom(level, i)).map(i => i.name);
    return names.length ? names.join('、') : 'まだ何もありません';
  }

  function elSvg(tag, attrs) {
    const node = document.createElementNS(NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === undefined || v === null) continue;
        node.setAttribute(k, String(v));
      }
    }
    return node;
  }

  function pawPad(cx, cy, scale) {
    const g = elSvg('g');
    const s = scale || 1;
    g.append(
      elSvg('ellipse', { cx, cy: cy + 4 * s, rx: 10 * s, ry: 9 * s, fill: '#e8c4a8', opacity: '0.55' }),
      elSvg('ellipse', { cx: cx - 9 * s, cy: cy - 6 * s, rx: 4.5 * s, ry: 5.5 * s, fill: '#e8c4a8', opacity: '0.5' }),
      elSvg('ellipse', { cx: cx - 3 * s, cy: cy - 10 * s, rx: 4.5 * s, ry: 5.5 * s, fill: '#e8c4a8', opacity: '0.5' }),
      elSvg('ellipse', { cx: cx + 3 * s, cy: cy - 10 * s, rx: 4.5 * s, ry: 5.5 * s, fill: '#e8c4a8', opacity: '0.5' }),
      elSvg('ellipse', { cx: cx + 9 * s, cy: cy - 6 * s, rx: 4.5 * s, ry: 5.5 * s, fill: '#e8c4a8', opacity: '0.5' }),
    );
    return g;
  }

  function appendPawWallpaper(parent) {
    const spots = [
      [90, 95], [170, 130], [250, 85], [520, 100], [610, 140], [690, 90], [120, 200], [700, 210],
    ];
    for (const [x, y] of spots) parent.append(pawPad(x, y, 0.85));
  }

  function drawBackground(parent, level) {
    const tier = makeoverTier(level);
    const frame = elSvg('g', { 'data-cr-part': 'frame' });
    frame.append(elSvg('rect', { width: VIEW_W, height: 450, rx: 24, fill: '#fff7e8' }));

    const wallTop = tier >= 2 ? '#f7efe2' : '#f3dfbd';
    const wallLow = tier >= 2 ? '#e8d4bc' : '#f3dfbd';
    const inner = elSvg('g', { 'data-cr-part': 'walls', 'data-cr-id': tier >= 4 ? 'makeover-20' : tier >= 3 ? 'makeover-15' : tier >= 2 ? 'makeover-10' : tier >= 1 ? 'makeover-5' : undefined });
    if (tier >= 2) {
      inner.append(elSvg('path', { d: 'M36 36h728v200H36z', fill: wallTop, stroke: '#9b7957', 'stroke-width': 8 }));
      inner.append(elSvg('path', { d: 'M36 236h728v116H36z', fill: wallLow, stroke: '#9b7957', 'stroke-width': 8 }));
      if (tier >= 4) {
        inner.append(elSvg('path', { d: 'M36 236h728', stroke: '#d4af37', 'stroke-width': 5 }));
        inner.append(elSvg('path', { d: 'M36 36h728v10', stroke: '#d4af37', 'stroke-width': 4, fill: 'none' }));
      }
    } else {
      inner.append(elSvg('path', { d: 'M36 36h728v316H36z', fill: wallTop, stroke: '#9b7957', 'stroke-width': 8 }));
    }

    if (tier >= 1 && tier < 3) appendPawWallpaper(inner);
    if (tier >= 3 && tier < 4) {
      for (let i = 0; i < 5; i++) {
        inner.append(elSvg('rect', { x: 48 + i * 148, y: 248, width: 120, height: 88, rx: 6, fill: '#dfc9a8', stroke: '#b89870', 'stroke-width': 3 }));
      }
    }
    if (tier >= 3) {
      inner.append(elSvg('path', { d: 'M36 352h728v74H36z', fill: '#b88858', stroke: '#9b7957', 'stroke-width': 8 }));
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 6; col++) {
          const odd = (row + col) % 2;
          inner.append(elSvg('rect', {
            x: 40 + col * 118,
            y: 358 + row * 22,
            width: 110,
            height: 18,
            fill: odd ? '#c49a62' : '#a87842',
            stroke: '#8a6238',
            'stroke-width': 1,
          }));
        }
      }
    } else if (tier >= 1) {
      inner.append(elSvg('path', { d: 'M36 352h728v74H36z', fill: '#c4956a', stroke: '#9b7957', 'stroke-width': 8 }));
      for (let i = 0; i < 9; i++) {
        inner.append(elSvg('path', { d: `M${80 + i * 78} 352v74`, stroke: '#b88858', 'stroke-width': 3 }));
      }
    } else {
      inner.append(elSvg('path', { d: 'M36 352h728v74H36z', fill: '#bc9062', stroke: '#9b7957', 'stroke-width': 8 }));
      inner.append(elSvg('path', { d: 'M36 365h728', stroke: '#e5c18e', 'stroke-width': 8 }));
    }

    frame.append(inner);

    if (tier >= 3) {
      const garland = elSvg('g', { 'data-cr-part': 'garland' });
      const colors = ['#e88c7d', '#f1c568', '#8ec5a8', '#9ec5e8', '#d9a0e0'];
      for (let i = 0; i < 11; i++) {
        garland.append(elSvg('path', {
          d: `M${70 + i * 64} 48 q16 28 32 0`,
          fill: colors[i % colors.length],
          stroke: '#86684b',
          'stroke-width': 3,
        }));
      }
      garland.append(elSvg('path', { d: 'M60 52 Q400 78 740 52', fill: 'none', stroke: '#8a6444', 'stroke-width': 5 }));
      frame.append(garland);
    }

    if (tier >= 2 && tier < 4) {
      const rug = elSvg('g', { 'data-cr-part': 'rug', 'data-cr-id': 'makeover-10' });
      rug.append(elSvg('ellipse', { cx: 400, cy: 390, rx: 130, ry: 52, fill: '#e8c9a8', stroke: '#c49a78', 'stroke-width': 6 }));
      rug.append(pawPad(400, 378, 1.6));
      frame.append(rug);
    }

    if (tier >= 4 && hasItem(level, 'makeover-20')) {
      const carpet = elSvg('g', { 'data-cr-part': 'royal-carpet' });
      carpet.append(elSvg('ellipse', { cx: 400, cy: 400, rx: 200, ry: 58, fill: '#b52d2d', stroke: '#d4af37', 'stroke-width': 8 }));
      carpet.append(elSvg('ellipse', { cx: 400, cy: 400, rx: 150, ry: 40, fill: 'none', stroke: '#ffd56a', 'stroke-width': 4 }));
      frame.append(carpet);
    }

    parent.append(frame);
  }

  function itemGroup(id, layer, extraAttrs) {
    return elSvg('g', {
      'data-cr-id': id,
      'data-cr-layer': layer,
      class: 'cr-item',
      ...extraAttrs,
    });
  }

  function drawWindow(parent, level) {
    if (!hasItem(level, 'window')) return;
    const g = itemGroup('window', 'back');
    const big = hasItem(level, 'makeover-20');
    const x = big ? 250 : 270;
    const y = big ? 58 : 82;
    const w = big ? 300 : 250;
    const h = big ? 188 : 158;
    if (big) {
      g.append(elSvg('rect', { x, y, width: w, height: h, rx: 10, fill: '#0a1530', stroke: '#d4af37', 'stroke-width': 10 }));
      for (let i = 0; i < 28; i++) {
        const sx = x + 12 + (i * 17) % (w - 24);
        const sy = y + 12 + (i * 23) % (h - 24);
        g.append(elSvg('circle', { cx: sx, cy: sy, r: (i % 3) + 0.8, fill: '#fff', opacity: '0.85' }));
      }
      g.append(elSvg('circle', { cx: x + w * 0.72, cy: y + 48, r: 28, fill: '#ffe9a8', opacity: '0.35' }));
    } else {
      g.append(elSvg('rect', { x, y, width: w, height: h, rx: 8, fill: '#acd9e5', stroke: '#86684b', 'stroke-width': 9 }));
      g.append(elSvg('path', { d: `M${x + w / 2} ${y + 4}v${h - 8}M${x + 4} ${y + h / 2}h${w - 8}`, stroke: '#fff8e9', 'stroke-width': 10 }));
      g.append(elSvg('circle', { cx: x + 78, cy: y + 40, r: 9, fill: '#fff' }));
    }
    parent.append(g);
    if (hasItem(level, 'curtain') && !big) {
      const cur = itemGroup('curtain', 'back');
      cur.append(elSvg('path', { d: `M${x - 18} ${y - 6} q24 30 26 58 v${h - 50} q-28-12-26-40z`, fill: '#cf816f', stroke: '#a85f54', 'stroke-width': 5 }));
      cur.append(elSvg('path', { d: `M${x + w - 8} ${y - 6} q-24 30-26 58 v${h - 50} q28-12 26-40z`, fill: '#cf816f', stroke: '#a85f54', 'stroke-width': 5 }));
      parent.append(cur);
    }
  }

  function drawBookshelf(parent, level) {
    if (!hasItem(level, 'bookshelf')) return;
    const g = itemGroup('bookshelf', 'back');
    g.append(elSvg('rect', { x: 632, y: 170, width: 125, height: 180, rx: 8, fill: '#a8754f', stroke: '#775235', 'stroke-width': 8 }));
    g.append(elSvg('path', { d: 'M638 232h113M638 293h113', stroke: '#775235', 'stroke-width': 8 }));
    g.append(elSvg('path', { d: 'M652 218v-37h24v37m14 0v-50h25v50m10 0v-29h20v29', fill: '#e9c57d', stroke: '#745139', 'stroke-width': 4 }));
    parent.append(g);
  }

  function drawPicture(parent, level) {
    if (!hasItem(level, 'picture')) return;
    const g = itemGroup('picture', 'back');
    g.append(elSvg('rect', { x: 52, y: 118, width: 92, height: 72, rx: 6, fill: '#8b5a2b', stroke: '#5c3d1e', 'stroke-width': 6 }));
    g.append(elSvg('ellipse', { cx: 98, cy: 148, rx: 22, ry: 20, fill: '#d99a65', stroke: '#805532', 'stroke-width': 4 }));
    g.append(elSvg('ellipse', { cx: 88, cy: 146, rx: 5, ry: 8, fill: '#344d3d' }));
    g.append(elSvg('ellipse', { cx: 108, cy: 146, rx: 5, ry: 8, fill: '#344d3d' }));
    g.append(elSvg('path', { d: 'M92 158 q6 6 12 0', fill: 'none', stroke: '#684c40', 'stroke-width': 3 }));
    parent.append(g);
  }

  function drawClock(parent, level) {
    if (!hasItem(level, 'clock')) return;
    const g = itemGroup('clock', 'back');
    g.append(elSvg('circle', { cx: 700, cy: 118, r: 34, fill: '#fff5e6', stroke: '#8b5a2b', 'stroke-width': 7 }));
    g.append(elSvg('path', { d: 'M684 104 q16-18 32 0 q-8 24-32 12z', fill: '#d99a65', stroke: '#805532', 'stroke-width': 4 }));
    g.append(elSvg('circle', { cx: 700, cy: 124, r: 3, fill: '#684c40' }));
    g.append(elSvg('path', { d: 'M700 124v-14M700 124h12', stroke: '#684c40', 'stroke-width': 3, 'stroke-linecap': 'round' }));
    parent.append(g);
  }

  function drawTower(parent, level) {
    if (!hasItem(level, 'tower')) return;
    const g = itemGroup('tower', 'mid');
    g.append(elSvg('rect', { x: 208, y: 334, width: 108, height: 16, rx: 5, fill: '#b47d51', stroke: '#8a6444', 'stroke-width': 5 }));
    // Keep the dining bowl to the right of the tower's entire floor footprint.
    g.append(elSvg('path', { d: 'M200 348v78 M324 348v78 M216 298v128 M308 256v170', fill: 'none', stroke: '#96704c', 'stroke-width': 11, 'stroke-linecap': 'round' }));
    g.append(elSvg('path', { d: 'M208 342h108 M224 300h76 M240 258h48', fill: 'none', stroke: '#b47d51', 'stroke-width': 14, 'stroke-linecap': 'round' }));
    g.append(elSvg('path', { d: 'M212 340h100 M228 298h68 M244 256h40', fill: 'none', stroke: '#e5bd82', 'stroke-width': 6, 'stroke-linecap': 'round' }));
    g.append(elSvg('path', { d: 'M246 212q14-18 28 0l-3 20h-24z', fill: '#d7a265', stroke: '#8a6444', 'stroke-width': 6 }));
    parent.append(g);
  }

  function drawPlant(parent, level) {
    if (!hasItem(level, 'plant')) return;
    const g = itemGroup('plant', 'mid');
    g.append(elSvg('path', { d: 'M116 350h88l-10 70h-66z', fill: '#d77e61', stroke: '#9c5649', 'stroke-width': 7 }));
    g.append(elSvg('path', { d: 'M171 350v-66m0 23q-43-2-44-41 35-1 44 27m0 1q4-44 43-51 2 38-43 56', fill: '#71956b', stroke: '#557552', 'stroke-width': 7, 'stroke-linecap': 'round' }));
    parent.append(g);
  }

  function drawLamp(parent, level) {
    if (!hasItem(level, 'lamp')) return;
    const g = itemGroup('lamp', 'mid');
    const baseX = 520;
    const floorY = 348;
    const poleX = baseX + 20;
    g.append(elSvg('rect', { x: baseX, y: floorY, width: 44, height: 12, rx: 4, fill: '#775235', stroke: '#5a3d20', 'stroke-width': 4 }));
    g.append(elSvg('path', { d: `M${poleX} ${floorY}v-112`, fill: 'none', stroke: '#a8754f', 'stroke-width': 9, 'stroke-linecap': 'round' }));
    g.append(elSvg('path', { d: `M${baseX - 6} ${floorY - 112} h52 l-10-64 h-32z`, fill: '#f1c568', stroke: '#967246', 'stroke-width': 7 }));
    g.append(elSvg('ellipse', { cx: poleX, cy: floorY - 118, rx: 28, ry: 18, fill: '#fff6d0', opacity: '0.35' }));
    parent.append(g);
  }

  function drawGoldfish(parent, level) {
    if (!hasItem(level, 'goldfish')) return;
    const g = itemGroup('goldfish', 'back');
    const cx = 692;
    const top = 190;
    const shelfY = 293;
    const fishClipId = 'cr-goldfish-clip';
    const defs = elSvg('defs');
    const clip = elSvg('clipPath', { id: fishClipId, clipPathUnits: 'userSpaceOnUse' });
    clip.append(elSvg('path', { d: `M${cx - 28} ${top + 10} Q${cx} ${top - 2} ${cx + 28} ${top + 10} L${cx + 24} ${shelfY - 8} Q${cx} ${shelfY + 3} ${cx - 24} ${shelfY - 8}Z` }));
    defs.append(clip);
    g.append(defs);
    g.append(elSvg('path', { d: `M${cx - 27} ${top + 11} Q${cx} ${top - 3} ${cx + 27} ${top + 11} L${cx + 23} ${shelfY - 10} Q${cx} ${shelfY + 1} ${cx - 23} ${shelfY - 10}Z`, fill: '#9ec5e8', 'fill-opacity': '.65', stroke: '#5a8aa8', 'stroke-width': 4 }));
    const water = elSvg('g', { 'clip-path': `url(#${fishClipId})` });
    water.append(elSvg('path', { d: `M${cx - 26} ${top + 43} Q${cx} ${top + 35} ${cx + 26} ${top + 43} V${shelfY} H${cx - 26}Z`, fill: '#69b8d2', 'fill-opacity': '.48' }));
    water.append(elSvg('ellipse', { cx: cx - 3, cy: top + 53, rx: 12, ry: 7, fill: '#ff8c5a', stroke: '#d06030', 'stroke-width': 2 }));
    water.append(elSvg('path', { d: `M${cx + 8} ${top + 53}l10-7v14z`, fill: '#ff8c5a', stroke: '#d06030', 'stroke-width': 2 }));
    water.append(elSvg('circle', { cx: cx - 7, cy: top + 51, r: 1.5, fill: '#573d32' }));
    g.append(water);
    g.append(elSvg('ellipse', { cx, cy: top + 10, rx: 27, ry: 7, fill: '#d9f0f5', stroke: '#5a8aa8', 'stroke-width': 4 }));
    g.append(elSvg('path', { d: `M${cx - 24} ${shelfY - 10} Q${cx} ${shelfY + 1} ${cx + 24} ${shelfY - 10}`, fill: 'none', stroke: '#477a94', 'stroke-width': 5 }));
    g.append(elSvg('path', { d: `M${cx - 25} ${shelfY + 1}h50`, fill: 'none', stroke: '#775235', 'stroke-width': 3 }));
    parent.append(g);
  }

  function drawTrophy(parent, level) {
    if (!hasItem(level, 'trophy')) return;
    const g = itemGroup('trophy', 'back');
    g.append(elSvg('rect', { x: 178, y: 128, width: 88, height: 10, rx: 4, fill: '#a8754f', stroke: '#775235', 'stroke-width': 4 }));
    g.append(elSvg('path', { d: 'M194 138 v52 h56 v-52 M202 190 h40 v14 h-40z', fill: '#f1c568', stroke: '#967246', 'stroke-width': 4 }));
    g.append(elSvg('path', { d: 'M210 152 h28 v28 h-28z', fill: '#fff8dc', stroke: '#c49a3c', 'stroke-width': 3 }));
    parent.append(g);
  }

  function drawChandelier(parent, level) {
    if (!hasItem(level, 'chandelier')) return;
    const g = itemGroup('chandelier', 'back');
    g.append(elSvg('path', { d: 'M360 28 h80 l-12 22 h-56z', fill: '#d4af37', stroke: '#9a7b28', 'stroke-width': 4 }));
    g.append(elSvg('path', { d: 'M348 28 q12-16 24 0 M452 28 q-12-16-24 0', fill: '#e8d4a0', stroke: '#9a7b28', 'stroke-width': 4 }));
    for (let i = 0; i < 4; i++) {
      g.append(elSvg('circle', { cx: 372 + i * 18, cy: 58 + (i % 2) * 6, r: 5, fill: '#fff9c4', stroke: '#d4af37', 'stroke-width': 2 }));
    }
    parent.append(g);
  }

  function drawSofa(parent, level) {
    if (!hasItem(level, 'sofa')) return;
    const g = itemGroup('sofa', 'front');
    g.append(elSvg('path', { d: 'M558 338 h148 q18 0 18 18 v36 q0 14-14 14 H570 q-12 0-12-12 v-56z', fill: '#c97b8f', stroke: '#8a4a5c', 'stroke-width': 6 }));
    g.append(elSvg('path', { d: 'M566 338 v-28 q0-10 12-10 h96 q10 0 10 10 v28', fill: '#dfa0b0', stroke: '#8a4a5c', 'stroke-width': 5 }));
    g.append(pawPad(614, 308, 1));
    parent.append(g);
  }

  function drawCardboard(parent, level) {
    if (!hasItem(level, 'cardboard')) return;
    const g = itemGroup('cardboard', 'front');
    const small = hasItem(level, 'makeover-5');
    if (small) {
      g.append(elSvg('path', { d: 'M48 368 h52 l8 38 h-52z', fill: '#c9a36c', stroke: '#8a6844', 'stroke-width': 5 }));
      g.append(elSvg('path', { d: 'M52 368 v-22 h44 v22', fill: 'none', stroke: '#8a6844', 'stroke-width': 3 }));
    } else {
      g.append(elSvg('path', { d: 'M118 330 h96 l14 72 h-96z', fill: '#c9a36c', stroke: '#8a6844', 'stroke-width': 6 }));
      g.append(elSvg('path', { d: 'M128 330 v-36 h76 v36', fill: 'none', stroke: '#8a6844', 'stroke-width': 4 }));
      g.append(elSvg('path', { d: 'M170 348 h24', stroke: '#8a6844', 'stroke-width': 4 }));
    }
    parent.append(g);
  }

  function drawZabuton(parent, level) {
    if (!hasItem(level, 'zabuton')) return;
    const g = itemGroup(hasItem(level, 'makeover-20') ? 'makeover-20' : 'zabuton', 'front');
    const cx = 532;
    const cy = hasItem(level, 'makeover-20') ? 368 : 362;
    const rx = hasItem(level, 'makeover-20') ? 132 : 130;
    if (hasItem(level, 'makeover-20')) {
      g.append(elSvg('ellipse', { cx, cy, rx, ry: 32, fill: '#9b2d4a', stroke: '#d4af37', 'stroke-width': 7 }));
      g.append(elSvg('path', { d: `M${cx - 30} ${cy - 16} l30-18 30 18-8 28h-52z`, fill: '#ffd56a', stroke: '#d4af37', 'stroke-width': 4 }));
      g.append(pawPad(cx - 42, cy - 4, 0.75));
    } else {
      g.append(elSvg('ellipse', { cx, cy, rx, ry: 24, fill: '#df9b8b', stroke: '#a96059', 'stroke-width': 7 }));
      g.append(pawPad(cx - 38, cy + 2, 0.55));
    }
    parent.append(g);
  }

  function drawFoodBowl(parent, level) {
    if (!hasItem(level, 'food-bowl')) return;
    const g = itemGroup('food-bowl', 'front');
    g.append(elSvg('ellipse', { cx: 360, cy: 392, rx: 26, ry: 12, fill: '#8ec5d8', stroke: '#5a8aa0', 'stroke-width': 5 }));
    g.append(elSvg('path', { d: 'M342 388 q18 16 36 0', fill: '#f4e4c8', stroke: '#c4a878', 'stroke-width': 3 }));
    g.append(elSvg('circle', { cx: 353, cy: 380, r: 5, fill: '#d99a65' }));
    g.append(elSvg('path', { d: 'M348 374 q5-7 10 0', fill: '#e98c91' }));
    parent.append(g);
  }

  function drawYarn(parent, level) {
    if (!hasItem(level, 'yarn')) return;
    const g = itemGroup('yarn', 'front');
    g.append(elSvg('circle', { cx: 528, cy: 398, r: 22, fill: '#e8a0c0', stroke: '#b06888', 'stroke-width': 5 }));
    g.append(elSvg('path', { d: 'M512 390 q16 20 32 0 M518 404 q10-16 20 0', fill: 'none', stroke: '#f8d0e0', 'stroke-width': 3 }));
    parent.append(g);
  }

  function fallbackCatG() {
    const g = elSvg('g', {
      class: 'cr-room-cat',
      tabindex: '0',
      role: 'button',
      'aria-label': 'ねこ',
      transform: 'translate(0 -40) scale(1 .9)',
    });
    const paths = [
      ['path', { d: 'M359 246 345 180q-3-14 8-5l48 38q19-8 40-1l42-37q12-10 9 5l-13 69q21 21 22 55-1 61-69 72-68-8-74-72 0-35 21-58z', fill: '#d99a65', stroke: '#805532', 'stroke-width': 7, 'stroke-linejoin': 'round' }],
      ['path', { d: 'm361 197 27 22-20 6zm105-1-27 23 20 5z', fill: '#e98c91' }],
      ['ellipse', { cx: 385, cy: 270, rx: 13, ry: 19, fill: '#fffdf4' }],
      ['ellipse', { cx: 431, cy: 270, rx: 13, ry: 19, fill: '#fffdf4' }],
      ['ellipse', { cx: 388, cy: 272, rx: 7, ry: 12, fill: '#344d3d' }],
      ['ellipse', { cx: 428, cy: 272, rx: 7, ry: 12, fill: '#344d3d' }],
      ['circle', { cx: 390, cy: 267, r: 3.5, fill: '#fff' }],
      ['circle', { cx: 430, cy: 267, r: 3.5, fill: '#fff' }],
      ['path', { d: 'm402 294 6 5 6-5q-1 10-6 10t-6-10', fill: '#c76e70' }],
      ['path', { d: 'M408 308q-7 9-15 1m15-1q7 9 15 1', fill: 'none', stroke: '#684c40', 'stroke-width': 3.5, 'stroke-linecap': 'round' }],
      ['path', { d: 'M367 343q41-19 82 0l18 77q-56 22-118 0z', fill: '#8b5a2b', stroke: '#714522', 'stroke-width': 7, 'stroke-linejoin': 'round' }],
      ['path', { d: 'M372 414h34l-3 46q-19 8-37-2zm37 0h34l9 44q-17 12-38 1z', fill: '#426b4e', stroke: '#304f3a', 'stroke-width': 6, 'stroke-linejoin': 'round' }],
    ];
    for (const [tag, attrs] of paths) g.append(elSvg(tag, attrs));
    return g;
  }

  const scenes = [
    {item:'cardboard', name:'はじまりの部屋', pose:'wave'},
    {item:'zabuton', name:'ひなたの座布団', pose:'rest'},
    {item:'bookshelf', name:'読書の部屋', pose:'read'},
    {item:'sofa', name:'夕暮れのリビング', pose:'rest'}
  ];
  const poses=[{id:'stand',name:'立つ',level:1},{id:'sit',name:'座る',level:1},{id:'wave',name:'手を振る',level:3},{id:'read',name:'読書',level:7}];
  let selectedPose='stand';
  // Ground contacts measured on DressArt's 520 x 720 room figures. Keep the
  // shadows on the floor when the character bounces, and above any fitted rug.
  let shadowSerial=0;
  function floorShadow(figure){
    const id=figure.dataset.guest||figure.dataset.roomId;
    const boy=id==='cat'||window.FriendRoster?.some(f=>f.id===id&&f.boy);
    const pose=figure.dataset.pose;
    const seated=pose==='sit'||pose==='read';
    const box=figure.viewBox.baseVal;
    const width=figure.width.baseVal.value,height=figure.height.baseVal.value;
    const scale=Math.min(width/box.width,height/box.height);
    const x=figure.x.baseVal.value+(width-box.width*scale)/2;
    const y=figure.y.baseVal.value+(height-box.height*scale)/2;
    const layer=elSvg('g',{class:'cr-room-cat-shadow','pointer-events':'none','aria-hidden':'true',
      transform:'translate('+x+' '+y+') scale('+scale+')'});
    const key='room-shadow-'+(++shadowSerial);
    const fade=elSvg('radialGradient',{id:key});
    for(const [offset,opacity] of [[0,1],[.48,.75],[.8,.22],[1,0]]){
      fade.append(elSvg('stop',{offset,'stop-color':'#482235','stop-opacity':opacity}));
    }
    layer.append(fade);
    function shade(cx,cy,rx,ry,opacity){
      layer.append(elSvg('ellipse',{cx,cy,rx,ry,fill:'url(#'+key+')',opacity}));
    }
    if(seated&&boy){
      // Both seated poses share a low, round cushion.
      const center=pose==='read'?251:255;
      shade(center+6,657,211,58,.27);
      shade(center,648,193,58,.44);
    }else if(seated){
      shade(266,671,144,40,.26);
      for(const side of [-1,1]){
        shade(260+side*80,671,21,7,.50); // stool foot
        shade(260+side*22,694,31,9,.52); // toe
      }
    }else{
      shade(272,690,boy?168:139,27,.26);
      if(boy){
        const center=pose==='wave'?261:260;
        for(const side of [-1,1])shade(center+side*40,694,54,11,.52);
      }else if(pose==='wave'){
        shade(256,694,40,11,.55);
        shade(326,681,49,18,.12); // raised sneaker
      }else{
        for(const side of [-1,1])shade(260+side*23,693,33,10,.53);
      }
    }
    return layer;
  }
  function roomCharacter(saved=StudyProgress.readWardrobe(StudyProgress.read().state),pose=selectedPose){
    const figure=DressArt.posed(saved,pose);
    figure.dataset.roomId=saved.character;
    for(const [key,v] of Object.entries({width:360,height:380,x:220,y:44,class:'cr-room-cat'}))figure.setAttribute(key,v);
    return figure;
  }
  function backdrop(index){
    return elSvg('image',{href:'home/rooms.png',width:1536,height:1024,
      x:-4-(index%2)*768,y:-4-Math.floor(index/2)*512});
  }
  // Previews have an independent pose and must not affect the saved room.
  function exampleFigure(room,look,pose,center,mood){
    const figure=roomCharacter(look,pose);
    figure.setAttribute('x',center-180);
    figure.setAttribute('y',80);
    if(mood)window.applyFaceMood(figure.querySelector('[data-head]'),look.character,look[look.character].hair,mood,elSvg);
    room.append(floorShadow(figure),figure);
  }
  function illustratedRoom(level) {
    const index=scenes.reduce((i,scene,n)=>hasItem(level,scene.item)?n:i,0);
    const room=elSvg('svg',{class:'cr-illustration',viewBox:'0 0 760 504','data-pose':selectedPose});
    const sprite=roomCharacter();
    sprite.setAttribute('x',200);
    sprite.setAttribute('y',80);
    room.append(backdrop(index),sprite);
    const state=StudyProgress.read().state;
    RoomLife.decorate(room,state);
    sprite.before(floorShadow(sprite));
    const guest=room.querySelector('.rl-guest');
    if(guest)sprite.before(floorShadow(guest));
    CampusShop.decorate(room,state);
    return room;
  }

  function buildSvg(level, catHref, popIds, look) {
    const svg = elSvg('svg', {
      viewBox: `0 0 ${VIEW_W} ${VIEW_H}`,
      preserveAspectRatio: 'xMidYMid meet',
      xmlns: NS,
      'aria-hidden': 'true',
    });
    const back = elSvg('g', { 'data-cr-zone': 'back' });
    const mid = elSvg('g', { 'data-cr-zone': 'mid' });
    const catLayer = elSvg('g', { 'data-cr-zone': 'cat' });
    const front = elSvg('g', { 'data-cr-zone': 'front' });

    drawBackground(back, level);
    drawWindow(back, level);
    drawBookshelf(back, level);
    drawPicture(back, level);
    drawClock(back, level);
    drawTrophy(back, level);
    drawChandelier(back, level);
    drawGoldfish(back, level);
    drawTower(mid, level);
    drawPlant(mid, level);
    drawLamp(mid, level);
    drawCardboard(front, level);
    drawZabuton(front, level);
    drawFoodBowl(front, level);
    drawYarn(front, level);
    drawSofa(front, level);

    const img = elSvg('image', {
      class: 'cr-room-cat-image',
      x: CAT_IMG.x,
      y: CAT_IMG.y,
      width: CAT_IMG.w,
      height: CAT_IMG.h,
      preserveAspectRatio: 'xMidYMax meet',
      href: catHref || '',
    });
    if (!catHref) img.style.display = 'none';
    const figure=roomCharacter();
    catLayer.append(floorShadow(figure),figure);

    for (const zone of [back, mid, front]) {
      zone.querySelectorAll('[data-cr-id]').forEach(node => {
        const id = node.getAttribute('data-cr-id');
        if (popIds && popIds.includes(id)) node.classList.add('cr-pop');
      });
    }

    svg.append(back, mid, front, catLayer);
    return svg;
  }

  function mount(container) {
    if (!container) return { setLevel() {}, setCatImage() {}, destroy() {} };
    const art = document.createElement('div');
    art.className = 'cr-art';
    art.setAttribute('role', 'img');
    const wrap = document.createElement('div');
    wrap.className = 'cr-mount';
    wrap.append(art);
    container.appendChild(wrap);

    let currentLevel = 1, currentLook = 'cat', illustrated = true;
    let catHref = '';
    let destroyed = false;

    function render(popIds) {
      if(illustrated){
        const scene=scenes.filter(row=>hasItem(currentLevel,row.item)).pop();
        art.replaceChildren(illustratedRoom(currentLevel));
        art.setAttribute('aria-label',scene.name+'・'+poses.find(p=>p.id===selectedPose).name);
        return;
      }
      art.replaceChildren(buildSvg(currentLevel, catHref, popIds, currentLook));
      const lv = clampLevel(currentLevel);
      art.setAttribute('aria-label', `レベル${lv}のねこのへや。あるもの: ${ariaItemList(lv)}`);
      const title = art.querySelector('title');
      if (title) title.textContent = ariaItemList(lv);
      else {
        const t = elSvg('title');
        t.textContent = ariaItemList(lv);
        art.querySelector('svg')?.prepend(t);
      }
    }

    function setLevel(level, animate = true, look = currentLook, useIllustration = illustrated) {
      illustrated = useIllustration;
      currentLook = look;
      if (destroyed) return;
      const before = currentLevel;
      const after = clampLevel(level);
      const pops = animate ? newItems(before, after).map(i => i.id) : [];
      currentLevel = after;
      render(pops.length ? pops : null);
    }

    function setCatImage(dataUrl) {
      if (destroyed) return;
      catHref = typeof dataUrl === 'string' && dataUrl ? dataUrl : '';
      const image = art.querySelector('.cr-room-cat-image');
      const fallback = art.querySelector('.cr-room-cat');
      if (image) {
        image.setAttribute('href', catHref);
        image.style.display = catHref ? '' : 'none';
      }
      if (fallback) fallback.style.display = catHref ? 'none' : '';
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      wrap.remove();
    }

    render(null);
    function setPose(id){
      if(!poses.some(p=>p.id===id&&p.level<=currentLevel))return;
      selectedPose=id;
      render(null);
    }
    return { setLevel, setCatImage, destroy, setPose };
  }

  function renderNext(container, level, illustrated=false) {
    if (!container) return;
    const lv = clampLevel(level);
    const next = nextItem(lv);
    container.replaceChildren();
    const plate = document.createElement('div');
    plate.className = 'cr-next-plate';
    const line = document.createElement('p');
    line.className = 'cr-next-line';
    line.textContent = next ? `Lv ${next.level} で ${next.name}` : 'ぜんぶ そろいました！';
    const count = document.createElement('p');
    count.className = 'cr-next-count';
    count.textContent = `${unlockedCount(lv)} / 20`;
    if(illustrated){
      const upcoming=scenes.find(scene=>!hasItem(lv,scene.item));
      const current=scenes.filter(scene=>hasItem(lv,scene.item)).pop();
      line.textContent=current.name;
      count.textContent=upcoming?'Lv.'+ITEMS.find(item=>item.id===upcoming.item).level+' で「'+upcoming.name+'」を解放':'すべての部屋を解放！';
    }
    plate.append(line, count);
    container.append(plate);
  }

  window.CatRoom = Object.freeze({
    ITEMS,poses,backdrop,exampleFigure,
    mount,
    newItems,
    nextItem,
    renderNext,
    _probe: Object.freeze({ clampLevel, makeoverTier, FACE_BOX, VIEW_W, VIEW_H }),
  });
})();
