/* Hair accents for the friend portrait. The original face stays unobscured. */
(() => {
  'use strict';
  let serial=0;
  function styleFriendHair(group, id, i, baseColor, boy, svg) {
    if (!group || !i || typeof svg !== 'function') return;
    const color = /^#[0-9a-f]{6}$/i.test(baseColor || '') ? baseColor : '#ad7462';
    // Match the rim and highlights to the dye, even for very light tints.
    const mix=(target,amount)=>'rgb('+color.slice(1).match(/../g).map(n=>Math.round(parseInt(n,16)*(1-amount)+target*amount)).join(',')+')';
    const edge=mix(22,.66), shade=mix(30,.32), light=mix(255,.37);
    const ink=svg('linearGradient',{id:'hair-accent-'+(++serial),x1:'15%',x2:'50%',y1:0,y2:1});
    for(const [offset,value] of [[0,shade],[.28,color],[.38,light],[.47,color],[.92,shade],[1,color]]){
      ink.append(svg('stop',{offset,'stop-color':value}));
    }
    group.append(ink);
    const back = svg('g', {'data-friend-hair': 'back', fill: 'url(#'+ink.id+')', stroke: edge, 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round'});
    const front = svg('g', {'data-friend-hair': 'front', fill: 'url(#'+ink.id+')', stroke: edge, 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round'});
    const path = (target, d, attrs={}) => target.append(svg('path', {d, ...attrs}));
    const shine = (target, d) => path(target,d,{fill:'none',stroke:light,'stroke-width':4,opacity:'.55'});
    if (boy) {
      switch (i) {
        case 1: // スパイク
          path(back,'M161 142 Q179 130 147 87 Q174 104 202 103 Q182 78 179 60 Q198 82 232 85 Q217 67 222 31 Q230 56 268 79 Q276 58 305 44 Q288 68 290 93 Q315 75 336 77 Q316 94 321 117 L296 151Z');
          shine(back,'M202 85 Q207 91 220 95 M237 64 L249 80 M294 94 Q307 85 316 85'); break;
        case 2: // センター分け
          path(front,'M125 170 Q139 95 244 104 Q262 112 260 155 Q242 139 229 164 L181 221 Q156 217 125 233Z');
          path(front,'M395 170 Q381 95 276 104 Q258 112 260 155 Q278 139 291 164 L339 221 Q364 217 395 233Z');
          shine(front,'M155 155 Q187 124 230 128 M365 155 Q333 124 290 128'); break;
        case 3: // 星のピン
          path(front,'M310 179 L366 156 M316 192 L372 169',{fill:'none',stroke:'#ffdd8b','stroke-width':5});
          path(front,'M348 155 l6 13 14 2 -10 10 2 14 -12 -7 -13 7 3 -14 -10 -10 14 -2z',{fill:'#ffd35a',stroke:'#af7333','stroke-width':3}); break;
        case 4: // くせっ毛
          path(back,'M167 152 C125 105 158 72 189 89 C181 45 222 40 234 66 C256 14 326 55 289 83 Q318 64 339 90 Q369 128 317 153Z');
          shine(back,'M196 80 Q192 60 213 61 M245 65 Q260 43 282 61 M310 86 Q323 81 331 97'); break;
        case 5: // ちょんまげ
          path(back,'M217 102 C180 24 254 18 267 42 C299 6 346 64 290 109Z');
          path(back,'M227 105 Q260 115 294 105 L291 120 Q260 130 230 120Z',{fill:'#f6c862'}); shine(back,'M235 87 Q250 66 264 83'); break;
        case 6: // 流し前髪
          path(front,'M115 174 Q146 95 268 105 Q357 109 397 164 Q358 151 329 174 Q275 220 177 220 L130 234Z');
          shine(front,'M151 157 Q221 118 310 137'); break;
        case 7: // マッシュ
          path(back,'M129 190 Q125 81 255 82 Q383 81 382 194 Q375 165 342 140 Q326 128 288 117 Q243 94 195 129 Q146 150 129 190Z');
          path(front,'M137 212 C143 78 349 71 375 210 Q360 191 342 185 L344 199 Q306 212 274 207 L265 169 L258 209 Q217 211 197 205 L194 180 L189 201 Q160 197 137 212Z');
          shine(front,'M166 162 Q185 146 210 143 M219 141 L231 140 M295 141 Q312 142 332 151'); break;
        case 8: // ヘアバンド
          path(front,'M125 165 Q260 84 395 165 L389 184 Q260 113 131 184Z',{fill:'#69d7c0',stroke:'#244956'});
          path(front,'M334 139 l12 -17 15 5 -6 20z',{fill:'#ffe17e',stroke:'#65454a','stroke-width':3}); break;
        case 9: // 三つ編み
          path(back,'M367 178 Q410 178 415 220 Q425 239 415 255 Q427 270 417 285 Q428 299 419 315 Q428 332 419 345 L415 364 Q418 379 403 393 Q388 378 390 365 L387 345 Q377 332 386 316 Q376 301 384 286 Q373 270 382 255 L379 245Z');
          path(back,'M382 255 Q410 269 417 285 Q394 296 386 316 Q408 330 419 345 M415 255 Q391 269 384 286 Q414 301 419 315 Q390 330 387 345',{fill:'none',stroke:edge,'stroke-width':3});
          path(back,'M388 360 Q404 367 422 360 L421 373 Q404 379 389 373Z',{fill:'#ffd16b'}); break;
      }
    } else {
      switch (i) {
        case 1: // ふんわりボブ
          path(back,'M125 193 Q84 279 108 322 Q124 352 163 350 Q142 337 153 288 L158 224Z M395 193 Q436 279 412 322 Q396 352 357 350 Q378 337 367 288 L362 224Z');
          shine(back,'M124 246 Q119 299 132 324 M396 246 Q401 299 388 324'); break;
        case 2: // リボンツイン
          path(back,'M132 182 Q88 172 73 213 Q56 266 89 341 Q104 368 126 353 Q145 335 132 300 Q119 258 150 219Z M388 182 Q432 172 447 213 Q464 266 431 341 Q416 368 394 353 Q375 335 388 300 Q401 258 370 219Z');
          path(front,'M109 185 Q79 162 69 180 Q65 198 104 201 Q82 219 90 229 Q102 239 118 207 Q135 230 146 222 Q155 211 127 198 Q160 185 148 174 Q137 164 116 186Z',{fill:'#ffb6bd',stroke:'#853957'});
          path(front,'M411 185 Q441 162 451 180 Q455 198 416 201 Q438 219 430 229 Q418 239 402 207 Q385 230 374 222 Q365 211 393 198 Q360 185 372 174 Q383 164 404 186Z',{fill:'#ffb6bd',stroke:'#853957'}); break;
        case 3: // 編み込み
          path(front,'M123 190 Q128 132 190 105 Q224 89 256 100 Q202 112 180 145 Q158 175 139 211Z');
          path(front,'M136 182 Q149 174 156 157 Q169 160 177 142 Q192 144 198 126 Q213 129 222 112',{fill:'none',stroke:light,'stroke-width':7});
          path(back,'M373 177 Q416 186 412 234 Q418 244 410 257 Q417 274 408 290 Q418 305 409 322 Q417 338 408 347 L403 368 Q408 378 391 394 Q375 378 381 367 L378 348 Q369 330 379 314 Q370 298 379 282 Q370 267 378 253Z');
          path(back,'M378 253 Q404 269 408 290 Q385 301 379 314 Q405 326 408 347 M410 257 Q389 265 379 282 Q406 298 409 322 Q387 329 378 348',{fill:'none',stroke:edge});
          path(back,'M380 359 Q396 366 414 359 L412 372 Q396 378 381 372Z',{fill:'#ffbdc5'}); break;
      }
    }
    // Use the hairline, not the chin centre, as the pivot for the accents.
    const x=({leo:242,kyle:236,yuto:244,haru:238,ryu:245,aqua:248,gai:243,sora:241,ren:248,yulios:252})[id]??260;
    if(boy){
      back.setAttribute('transform','translate('+(x-260)+' 0)');
      front.setAttribute('transform','translate('+x+' 164) scale(.76 .86) translate(-260 -164)');
      if([2,6,7].includes(i))front.setAttribute('opacity','.62');
    }else{
      back.setAttribute('transform','translate(260 230) scale(.94 1) translate(-260 -230)');
      if(i===3)front.setAttribute('transform','translate(260 130) scale(.81 .88) translate(-260 -124)');
    }
    if (back.childNodes.length) group.insertBefore(back, group.firstChild);
    if (front.childNodes.length) group.append(front);
  }
  window.styleFriendHair = styleFriendHair;
})();
