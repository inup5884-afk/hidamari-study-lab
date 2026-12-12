/* Hair accents for the friend portrait. The original face stays unobscured. */
(() => {
  'use strict';
  function styleFriendHair(group, id, i, baseColor, boy, svg) {
    if (!group || !i || typeof svg !== 'function') return;
    const color = /^#[0-9a-f]{6}$/i.test(baseColor || '') ? baseColor : '#ad7462';
    const back = svg('g', {'data-friend-hair': 'back', fill: color, stroke: '#65454a', 'stroke-width': 5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round'});
    const front = svg('g', {'data-friend-hair': 'front', fill: color, stroke: '#65454a', 'stroke-width': 5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round'});
    const path = (target, d, attrs={}) => target.append(svg('path', {d, ...attrs}));
    const shine = (target, d) => path(target,d,{fill:'none',stroke:'#fff0d5','stroke-width':4,opacity:'.55'});
    if (boy) {
      switch (i) {
        case 1: // スパイク
          path(back,'M118 189 94 123 153 143 146 75 207 115 238 57 268 112 326 74 321 142 389 120 397 192Z');
          shine(back,'M154 113 169 146 M238 83 245 124 M328 108 316 145'); break;
        case 2: // センター分け
          path(front,'M125 170 Q139 95 244 104 Q262 112 260 155 Q242 139 229 164 L181 221 Q156 217 125 233Z');
          path(front,'M395 170 Q381 95 276 104 Q258 112 260 155 Q278 139 291 164 L339 221 Q364 217 395 233Z');
          shine(front,'M155 155 Q187 124 230 128 M365 155 Q333 124 290 128'); break;
        case 3: // 星のピン
          path(front,'M123 179 Q169 105 238 122 L209 166 154 215 123 220Z');
          path(front,'M348 155 l6 13 14 2 -10 10 2 14 -12 -7 -13 7 3 -14 -10 -10 14 -2z',{fill:'#ffd35a',stroke:'#af7333','stroke-width':3}); break;
        case 4: // くせっ毛
          path(back,'M118 177 Q79 158 105 137 Q78 111 120 108 Q103 74 146 90 Q149 56 182 79 Q204 50 228 78 Q260 51 281 79 Q313 49 335 81 Q373 65 374 98 Q416 89 402 121 Q434 139 401 160 L401 192Z');
          shine(back,'M135 124 Q151 105 169 119 M307 115 Q325 99 344 118'); break;
        case 5: // ちょんまげ
          path(back,'M225 121 Q205 79 234 60 Q258 45 273 67 Q291 48 308 69 Q328 95 294 122Z');
          path(back,'M227 105 Q260 115 294 105 L291 120 Q260 130 230 120Z',{fill:'#f6c862'}); shine(back,'M235 87 Q250 66 264 83'); break;
        case 6: // 流し前髪
          path(front,'M115 174 Q146 95 268 105 Q357 109 397 164 Q358 151 329 174 Q275 220 177 220 L130 234Z');
          shine(front,'M151 157 Q221 118 310 137'); break;
        case 7: // マッシュ
          path(back,'M111 196 Q112 94 260 90 Q408 94 409 196 L396 235 Q371 217 349 225 L317 209 285 226 254 207 225 225 194 208 160 226 124 235Z');
          shine(back,'M158 140 Q202 107 254 115'); break;
        case 8: // ヘアバンド
          path(front,'M125 165 Q260 84 395 165 L389 184 Q260 113 131 184Z',{fill:'#69d7c0'});
          path(front,'M334 139 l12 -17 15 5 -6 20z',{fill:'#ffe17e',stroke:'#65454a','stroke-width':3}); break;
        case 9: // 三つ編み
          path(back,'M367 178 Q411 177 419 223 L424 345 Q421 378 403 393 Q383 375 382 346 L379 245Z');
          path(back,'M389 258 416 275 390 292 419 309 392 326 421 343 396 360',{fill:'none',stroke:'#81575a','stroke-width':5});
          path(back,'M388 360 Q404 367 422 360 L421 373 Q404 379 389 373Z',{fill:'#ffd16b'}); break;
      }
    } else {
      switch (i) {
        case 1: // ふんわりボブ
          path(back,'M113 184 Q93 250 105 321 Q111 354 151 358 L173 324 156 211 M407 184 Q427 250 415 321 Q409 354 369 358 L347 324 364 211Z');
          shine(back,'M124 246 Q119 299 132 324 M396 246 Q401 299 388 324'); break;
        case 2: // リボンツイン
          path(back,'M132 182 Q88 172 73 213 Q56 266 89 341 Q104 368 126 353 Q145 335 132 300 Q119 258 150 219Z M388 182 Q432 172 447 213 Q464 266 431 341 Q416 368 394 353 Q375 335 388 300 Q401 258 370 219Z');
          path(front,'M109 185 Q79 162 69 180 Q65 198 104 201 Q82 219 90 229 Q102 239 118 207 Q135 230 146 222 Q155 211 127 198 Q160 185 148 174 Q137 164 116 186Z',{fill:'#ffb6bd'});
          path(front,'M411 185 Q441 162 451 180 Q455 198 416 201 Q438 219 430 229 Q418 239 402 207 Q385 230 374 222 Q365 211 393 198 Q360 185 372 174 Q383 164 404 186Z',{fill:'#ffb6bd'}); break;
        case 3: // 編み込み
          path(front,'M123 190 Q128 132 190 105 Q224 89 256 100 Q202 112 180 145 Q158 175 139 211Z');
          path(front,'M136 182 Q149 174 156 157 Q169 160 177 142 Q192 144 198 126 Q213 129 222 112',{fill:'none',stroke:'#f7d5b7','stroke-width':7});
          path(back,'M373 177 Q416 186 414 234 L414 342 Q410 376 391 394 Q374 378 375 344 L375 240Z');
          path(back,'M380 255 410 272 380 290 410 307 380 325 410 342 384 359',{fill:'none',stroke:'#81575a'});
          path(back,'M380 359 Q396 366 414 359 L412 372 Q396 378 381 372Z',{fill:'#ffbdc5'}); break;
      }
    }
    if (boy && [1,4,7].includes(i)) {
      back.setAttribute('transform','translate(260 220) scale(1.19 1.29) translate(-260 -220)');
    }
    if (boy && [2,6].includes(i)) front.setAttribute('opacity','.48');
    if (back.childNodes.length) group.insertBefore(back, group.firstChild);
    if (front.childNodes.length) group.append(front);
  }
  window.styleFriendHair = styleFriendHair;
})();
