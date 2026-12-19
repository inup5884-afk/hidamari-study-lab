/* Friend hairstyles in source atlas coordinates and 520-unit portrait space. */
(() => {
  'use strict';
  let serial=0;
  // Trace a short cut in the source cell. All colour layers and the face are
  // clipped together, so old ponytails and their ties disappear on restyling.
  const shortCuts={
    iris:'M40 40H426V224Q397 233 376 222C385 282 351 316 303 323L314 316Q286 318 279 306L265 321H192L181 306Q166 315 146 310L158 318Q103 324 98 275L93 287Q84 255 94 228L54 241Z',
    michelle:'M452 34H814V227L783 242L773 234C774 281 759 321 708 328L716 320Q691 323 686 309L668 328H609L593 309Q565 318 556 312L564 320C520 321 499 289 502 250L476 236L450 216Z',
    rio:'M834 33H1239V324L1184 317L1136 357Q1113 368 1093 361L1100 355L1083 345H1028L1006 354L1017 365Q948 364 948 313Q921 342 890 313L845 310Z',
    celine:'M28 435H411V632L382 645Q394 677 369 703L371 693Q338 732 292 724L306 709L268 729L247 735L201 728L178 702Q164 730 144 722L149 729C110 718 87 691 93 652L60 678L28 638Z',
    noir:'M507 443H744L746 536Q784 539 784 577L756 623C759 691 733 734 700 732L707 725L682 728L678 739H623L608 730Q580 738 558 727L564 734C525 725 498 677 504 632L478 605L484 571L507 551Z',
    shion:'M849 445H1181L1179 534Q1186 608 1235 648L1196 662L1171 652C1177 705 1146 737 1112 736L1123 724L1100 736H1027L1015 721Q992 737 962 729L967 717L937 730L921 724L889 741L871 721L847 732Z',
    etoile:'M99 844H342L340 898L384 919L393 949L373 983L380 1033L357 1051L347 1045C350 1105 335 1132 294 1134L303 1125L288 1125L274 1142H211L205 1126Q179 1137 140 1122L151 1121Q110 1115 112 1063L93 1053L94 1020L53 985L61 931L99 932Z',
    fiona:'M490 846H757V933Q794 930 806 974L778 1020C777 1104 741 1132 693 1133L704 1122L679 1145H611L588 1120Q560 1134 533 1122L541 1130Q496 1104 506 1048L480 1058L444 1016L466 973L490 967Z',
    arca:'M843 845H1247V1069L1207 1075Q1211 1149 1144 1164L1151 1157Q1121 1168 1104 1158L1090 1163H1037L1014 1159L1022 1170C962 1173 905 1146 897 1097L858 1112L839 1025Z'
  };
  function cutSides(cell,id,svg){
    if(!cell)return;
    if(!shortCuts[id]){
      // The individual portraits use a single cell with a common chin.
      const cut=svg('clipPath',{id:'cut-'+(++serial)});
      const m=cell.transform.baseVal.consolidate().matrix.inverse();
      cut.append(svg('path',{d:'M60 0H460V225L400 218Q412 297 355 331L360 316Q260 390 160 316L165 331Q108 297 120 218L60 225Z',
        transform:'matrix('+m.a+' 0 0 '+m.d+' '+m.e+' '+m.f+')'}));
      cell.append(cut);
      cell.setAttribute('clip-path','url(#'+cut.id+')');
      return;
    }
    const clip=svg('clipPath',{id:'cut-'+(++serial)});
    clip.append(svg('path',{d:shortCuts[id]}));
    cell.append(clip);
    cell.setAttribute('clip-path','url(#'+clip.id+')');
  }
  // Reuse one illustrated lock, anchored behind the temple. Apply the
  // character's tint to the strands while retaining the satin ribbon.
  function locks(back,braid,color,svg){
    const key='lock-'+(++serial);
    const [x,y,width,height]=braid?[445,203,118,225]:[29,217,164,367];
    const defs=svg('defs');
    const shape=svg('clipPath',{id:key+'-cut'});
    shape.append(svg('path',{d:braid?
      'M445 247Q454 200 507 210L533 272L542 315L561 354V428H445Z':
      'M30 228H160L173 314L182 357L166 400L192 432V580H30Z'}));
    const ribbon=svg('clipPath',{id:key+'-tie'});
    const mask=braid?window.HairGuards?.michelle?.[4]:window.HairGuards?.girl?.[2]?.[4];
    if(mask)ribbon.append(svg('path',{d:mask}));
    const source=svg('image',{id:key+'-source',href:braid?'home/friends.webp':'home/girl-hair.webp',width:1254,height:1254});
    const filter=tintLock(svg,key,color,x,y,width,height,braid);
    const lock=svg('g',{id:key,'clip-path':'url(#'+shape.id+')'});
    lock.append(svg('use',{href:'#'+source.id,filter:'url(#'+filter.id+')'}),
      svg('use',{href:'#'+source.id,'clip-path':'url(#'+ribbon.id+')'}));
    defs.append(source,shape,ribbon,filter,lock);
    back.append(defs);
    for(const side of [-1,1]){
      const tx=260+side*(braid?126:157),scale=braid?1.06:.81;
      const t='translate('+tx+' '+(braid?209:169)+') scale('+(-side*scale)+' '+scale+') translate('+ (braid?'-500 -206':'-115 -245') +')';
      back.append(svg('use',{href:'#'+key,transform:t}));
    }
  }
  function tintLock(svg,key,color,x,y,width,height,braid){
    const filter=svg('filter',{id:key+'-tone',filterUnits:'userSpaceOnUse',x,y,width,height,'color-interpolation-filters':'sRGB'});
    const gray='.299 .587 .114 0 0 ';
    filter.append(svg('feColorMatrix',{values:gray.repeat(3)+'0 0 0 1 0'}));
    const ramp=svg('feComponentTransfer');
    color.slice(1).match(/../g).forEach((hex,k)=>{
      const c=parseInt(hex,16)/255;
      const values=braid?[0,c*.25,c*.55,c*.9,c+(1-c)*.22,c+(1-c)*.66]:
        [0,c*.17,c*.31,c*.42,c*.55,c*.76,c*.88,c,c+(1-c)*.49];
      ramp.append(svg('feFunc'+'RGB'[k],{type:'table',tableValues:values.join(' ')}));
    });
    filter.append(ramp);
    return filter;
  }
  // Fit the illustrated bangs to the tilt of the brows. Keep glasses and
  // the original eyes below the fringe, including on the narrow faces.
  function fringe(front,group,id,i,color,svg){
    const [x,y,angle,size]=Salon.prepareCut(group,id,svg,true);
    const [cx,cy,d]=({
      2:[999,90,'M865 247 Q912 77 999 94 Q1085 77 1137 251 Q1086 271 1041 202 Q1030 245 1012 259 Q1035 205 1015 139 Q1007 127 999 154 Q988 121 975 144 Q957 198 981 256 Q968 241 956 202 Q929 264 865 258Z'],
      6:[618,470,'M460 590 Q509 557 544 508 Q605 444 655 470 Q673 470 683 490 Q665 516 655 530 Q668 619 611 657 Q618 640 616 620 L612 650 Q583 617 577 578 Q533 604 476 621 L505 599Z'],
      7:[998,465,'M872 619 Q901 463 993 462 Q1109 456 1125 619 Q1101 634 1069 628 L1063 594 L1058 625 L1031 632 L1038 571 Q1035 619 1016 640 L979 640 Q961 625 954 574 L951 625 L924 631 L925 611 L919 629 Q890 627 872 619Z']
    })[i];
    const key='fringe-'+(++serial);
    const shape=svg('clipPath',{id:key+'-shape'});
    shape.append(svg('path',{d}));
    const piece=svg('g',{transform:'translate('+x+' '+y+') rotate('+angle+') scale('+size+
      ') translate(0 -173) scale(1 '+(i===6 ? .85 : .9)+') translate('+(-cx)+' '+(-cy)+')'});
    const filter=tintLock(svg,key,color,cx-170,cy-18,340,230,false);
    const hair=svg('g',{'clip-path':'url(#'+shape.id+')'});
    hair.append(svg('image',{href:'home/cat-hair.webp',width:1983,height:793,filter:'url(#'+filter.id+')'}));
    piece.append(shape,filter,hair);
    front.append(piece);
  }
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
        case 6: // 流し前髪
        case 7: // マッシュ
          fringe(front,group,id,i,color,svg);
          break;
        case 3: // 星のピン
          path(front,'M310 179 L366 156 M316 192 L372 169',{fill:'none',stroke:'#ffdd8b','stroke-width':5});
          path(front,'M348 155 l6 13 14 2 -10 10 2 14 -12 -7 -13 7 3 -14 -10 -10 14 -2z',{fill:'#ffd35a',stroke:'#af7333','stroke-width':3}); break;
        case 4: // くせっ毛
          path(back,'M167 152 C125 105 158 72 189 89 C181 45 222 40 234 66 C256 14 326 55 289 83 Q318 64 339 90 Q369 128 317 153Z');
          shine(back,'M196 80 Q192 60 213 61 M245 65 Q260 43 282 61 M310 86 Q323 81 331 97'); break;
        case 5: // ちょんまげ
          path(back,'M217 102 C180 24 254 18 267 42 C299 6 346 64 290 109Z');
          path(back,'M227 105 Q260 115 294 105 L291 120 Q260 130 230 120Z',{fill:'#f6c862'}); shine(back,'M235 87 Q250 66 264 83'); break;
        case 8: // ヘアバンド
          path(front,'M125 165 Q260 84 395 165 L389 184 Q260 113 131 184Z',{fill:'#69d7c0',stroke:'#244956'});
          path(front,'M334 139 l12 -17 15 5 -6 20z',{fill:'#ffe17e',stroke:'#65454a','stroke-width':3}); break;
        case 9: // 三つ編み
          path(back,'M367 178 Q410 178 415 220 Q425 239 415 255 Q427 270 417 285 Q428 299 419 315 Q428 332 419 345 L415 364 Q418 379 403 393 Q388 378 390 365 L387 345 Q377 332 386 316 Q376 301 384 286 Q373 270 382 255 L379 245Z');
          path(back,'M382 255 Q410 269 417 285 Q394 296 386 316 Q408 330 419 345 M415 255 Q391 269 384 286 Q414 301 419 315 Q390 330 387 345',{fill:'none',stroke:edge,'stroke-width':3});
          path(back,'M388 360 Q404 367 422 360 L421 373 Q404 379 389 373Z',{fill:'#ffd16b'}); break;
      }
    } else {
      cutSides(group.firstElementChild,id,svg);
      if(i===2 || i===3)locks(back,i===3,color,svg);
      if(i===2){
        for(const side of [-1,1]){
          const bow=svg('g',{transform:'translate('+(260+side*158)+' 175) scale('+(-side)+' 1) rotate(-14)'});
          path(bow,'M0 0Q-45 -50 -52 -21Q-64 10 -14 8L-51 54L-25 48L-18 68L0 13L21 55L37 37L11 6Q55 20 47 -11Q46 -39 0 0Z',{fill:'#ffb6bd',stroke:'#853957'});
          path(bow,'M-35 -16L-7 1L-31 0 M7 0L31 -8L24 3',{fill:'#c2557b',stroke:'#a95171'});
          bow.append(svg('circle',{r:10,fill:'#ffe9aa',stroke:'#97572b'}));
          front.append(bow);
        }
      }
      if(i===3){
        path(front,'M123 190 Q128 132 190 105 Q224 89 256 100 Q202 112 180 145 Q158 175 139 211Z');
        path(front,'M136 182 Q149 174 156 157 Q169 160 177 142 Q192 144 198 126 Q213 129 222 112',{fill:'none',stroke:light,'stroke-width':7});
      }
    }
    // Use the hairline, not the chin centre, as the pivot for the accents.
    const x=({leo:242,kyle:236,yuto:244,haru:238,ryu:245,aqua:248,gai:243,sora:241,ren:248,yulios:252})[id]??260;
    if(boy){
      back.setAttribute('transform','translate('+(x-260)+' 0)');
      if(![2,6,7].includes(i))front.setAttribute('transform','translate('+x+' 164) scale(.76 .86) translate(-260 -164)');
    }else if(i===3){
      front.setAttribute('transform','translate(260 130) scale(.81 .88) translate(-260 -124)');
    }
    if (back.childNodes.length) group.insertBefore(back, group.firstChild);
    if (front.childNodes.length) group.append(front);
  }
  window.styleFriendHair = styleFriendHair;
})();
