(() => {
  const colors=['ナチュラル','はちみつ','ピーチ','ミント','空色','ラベンダー','ローズ','夜空'];
  const names={
    cat:{hair:['ふわふわ','スパイク','センター分け','星のピン','くせっ毛','ちょんまげ','流し前髪','マッシュ','ヘアバンド','三つ編み'],
      outfit:['無地パーカー＋長ズボン','スポーツ','白ニット','ブレザー','サロペット','スタジャン','冒険家','花火の浴衣','白の王子','星の魔法使い','おしゃれパーカー'],color:colors},
    luna:{hair:['ローズカール','ボブ','リボンツイン','編み込み'],outfit:['無地パーカー＋長ズボン','桜の和風ドレス','セーラー服','サロペット','スポーツ','森のカフェ','花の浴衣','雪のコート','白の姫','星の魔法使い','おしゃれパーカー'],color:colors},
    girl:{hair:['サイドポニー','ボブ','ツインテール','編み込み'],
      outfit:['無地パーカー＋長ズボン','桜の和風ドレス','セーラー服','サロペット','スポーツ','森のカフェ','花の浴衣','雪のコート','白の姫','星の魔法使い','おしゃれパーカー'],color:colors}
  };
  const friends=new Map((window.FriendRoster||[]).map(f=>[f.id,f]));
  for(const f of friends.values()){
    const base=f.boy?names.cat:names.girl;
    names[f.id]={...base,hair:f.boy?['オリジナル',...base.hair.slice(1)]:['オリジナル','ふんわりボブ','リボンツイン','編み込み']};
  }
  function pin(group,f){
    const side=['leo','iris','ryu','sora','fiona','shion','yulios','rio'].includes(f.id)?-1:1;
    const g=svg('g',{'aria-hidden':'true',transform:'translate('+(260+side*118)+' 164) rotate('+(side*14)+')'});
    const gold='#ffdc88',edge='#532d46';
    if(['leo','gai','rio','haru','sora','etoile'].includes(f.id)){
      for(const y of [-11,7])g.append(svg('rect',{x:-49,y,width:98,height:12,rx:6,fill:gold,stroke:edge,'stroke-width':3}));
    }else if(['iris','michelle','noir','fiona','aqua','yuto'].includes(f.id)){
      g.append(svg('path',{d:'M0 0 Q-65 -66 -48 22 L-12 11 -36 79 -8 65 1 22 24 74 37 61 14 9 50 22 Q64 -64 0 0Z',fill:f.tone,stroke:edge,'stroke-width':4}));
    }else{
      g.append(svg('path',{d:'M0 0V86 M18 0V60',stroke:edge,'stroke-width':6}),
        svg('path',{d:'M0 0V86 M18 0V60',stroke:gold,'stroke-width':3}),
        svg('path',{d:'M0 66L12 87 0 107 -12 87Z M18 49L26 61 18 75 10 61Z',fill:f.tone,stroke:gold,'stroke-width':3}));
    }
    g.append(svg('circle',{r:27,fill:['noir','yulios'].includes(f.id)?'#fff2cf':'#38253f',stroke:gold,'stroke-width':4}));
    const mark=svg('text',{'text-anchor':'middle',y:15,'font-size':43,fill:['noir','yulios'].includes(f.id)?'#802147':'#fff4b0','font-family':'Segoe UI Emoji,Apple Color Emoji,sans-serif'});
    mark.textContent=f.charm;
    g.append(mark);group.append(g);
  }
  const dyes=['','#ffce75','#ff998d','#75e4be','#70c8ff','#bc9af8','#e9579a','#6267a3'];
  const svg=(tag,attrs={})=>{
    const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
    return el;
  };
  let serial=0;
  // Crop the atlases in their native pixel coordinates, anchoring at chin and collar.
  function sprite(file,w,h,cx,cy,left,top,width,height,scale,x,y){
    const box=svg('g',{transform:'translate('+x+' '+y+') scale('+scale+') translate('+(-cx)+' '+(-cy)+')'});
    const key='crop-'+(++serial);
    const clip=svg('clipPath',{id:key});
    clip.append(svg('rect',{x:left,y:top,width,height}));
    box.append(clip,svg('image',{href:'home/'+file+'.png',width:w,height:h,'clip-path':'url(#'+key+')'}));
    return box;
  }
  // Work inside the sprite transform. Both passes share one image, crop and
  // native coordinate system even when the pose tilts or scales the head.
  function dyeHair(cell,id,style,color){
    const guards=window.HairGuards?.[id];
    const keep=friends.has(id)?guards:guards?.[style];
    if(!keep?.length||!dyes[color])return;

    const key='hair-'+(++serial);
    const source=cell.querySelector('image');
    const crop=cell.querySelector('clipPath rect');
    const filter=svg('filter',{id:key,filterUnits:'userSpaceOnUse','color-interpolation-filters':'sRGB'});
    for(const attr of ['x','y','width','height'])filter.setAttribute(attr,crop.getAttribute(attr));
    // Map brightness to the selected dye so warm base colours do not leave
    // orange or pink hairlines. Keep the original outline, shading and alpha.
    const gray='.299 .587 .114 0 0 ';
    filter.append(svg('feColorMatrix',{values:gray.repeat(3)+'0 0 0 1 0'}));
    const curve=svg('feComponentTransfer');
    const pivot=hairMidtones[id]??.88;
    const rgb=dyes[color].slice(1).match(/../g);
    rgb.forEach((hex,i)=>{
      const tint=parseInt(hex,16)/255;
      const ramp=Array.from({length:33},(_,j)=>{
        const v=j/32;
        // Dark originals need a longer shadow range to keep fine linework visible.
        const shade=v<=pivot?tint*(v/pivot)**(pivot<.55?2:1.2):tint+(1-tint)*.55*((v-pivot)/(1-pivot))**2;
        return shade.toFixed(4);
      });
      curve.append(svg('feFunc'+'RGB'[i],{type:'table',tableValues:ramp.join(' ')}));
    });
    filter.append(curve);
    const clip=svg('clipPath',{id:key+'-keep',clipPathUnits:'userSpaceOnUse'});
    for(const d of keep)clip.append(svg('path',{d}));
    const tinted=svg('g',{filter:'url(#'+key+')'});
    source.id=key+'-source';
    tinted.append(source);
    cell.append(filter,clip,tinted,svg('use',{href:'#'+source.id,'clip-path':'url(#'+clip.id+')'}));
  }
  // Midtone lightness of the base hair in each atlas, before dyeing.
  const hairMidtones={cat:.93,girl:.89,luna:.71,iris:.81,michelle:.69,rio:.84,celine:.85,noir:.36,
    shion:.34,etoile:.67,fiona:.78,arca:.8,leo:.65,kyle:.83,yuto:.34,haru:.79,ryu:.33,
    aqua:.8,gai:.42,sora:.83,ren:.48,yulios:.34};
  function head(id,i,color){
    let image;
    const f=friends.get(id);
    if(f){
      const {boy,x,y,right,bottom,cx,cy}=f;
      image=sprite(boy?'boys':'friends',boy?1983:1254,boy?793:1254,cx,cy,x,y,right-x,bottom-y,Math.min(310/(cy-y),440/(right-x)),260,350);
    }else if(id==='luna'){
      const left=i%2*627,top=i<2?0:627;
      const inset=i===3?8:0; // Adjacent curls extend into the last cell.
      image=sprite('luna-hair',1254,1254,left+359,top+480,left+inset,top,627-inset,627,.68,260,350);
    }else if(id==='girl'){
      const [cx,cy,left,top]=[[300,1044,8,622],[922,455,655,10],[337,445,8,10],[929,1050,655,622]][i];
      image=sprite('girl-hair',1254,1254,cx,cy,left,top,590+(left===8?46:0),600,.77,260,350);
    }else{
      const cx=[221,616,998,1386,1773][i%5],top=i<5?0:380;
      image=sprite('cat-hair',1983,793,cx,top+346,cx-188,top,376,i<5?370:413,1,260,350);
    }
    const group=svg('g');
    group.append(image);
    if(color)dyeHair(image,id,i,color);
    if(f){
      window.styleFriendHair(group,id,i,dyes[color]||f.tone,f.boy,svg);
      pin(group,f);
    }
    return group;
  }
  function body(id,i){
    if(friends.has(id))id=friends.get(id).boy?'cat':'girl';
    if(id==='luna')id='girl';
    if(i===0)id='cat';
    if(i===10){
      if(id==='girl')return sprite('girl-outfit',1536,1024,183,55,24,0,286,504,.92,260,322);
      const hoodie=body('cat',0);
      const street=svg('g');
      street.append(hoodie);
      const trim=svg('g',{fill:'none',stroke:'#7ce1d8','stroke-width':5,'stroke-linecap':'round'});
      for(const side of [-1,1]){
        const stripe=svg('g',{transform:'translate(260 0) scale('+side+' 1)'});
        stripe.append(svg('path',{d:'M68 385 L89 434 M60 391 L79 438'}));
        trim.append(stripe);
      }
      trim.append(svg('path',{d:'M260 394 l7 15 17 2 -12 12 3 17 -15 -8 -15 8 3 -17 -12 -12 17 -2Z',fill:'#ffcf66',stroke:'#fff7d6','stroke-width':3}));
      street.append(trim);
      return street;
    }
    const girl=id==='girl',j=i%5,top=i<5?0:510;
    const cx=(girl?[183,490,776,1078,1383]:[173,468,766,1063,1364])[j]-(girl&&top?7:0);
    const collar=girl?(top?540:55):(top?584:100);
    const left=girl?[24,331,631,929,1233,14,310,620,902,1237][i]:cx-157;
    const right=girl?[310,625,915,1212,1520,302,611,900,1236,1525][i]:cx+139;
    return sprite(id+'-outfit',1536,1024,cx,collar,left,top,right-left,504,girl ? .92 : 1,260,322);
  }
  const tones={hoodie:{chaiiro:'#8b5a2b',midori:'#3e8f5c',aka:'#e06050',ao:'#4f7fd6',murasaki:'#8a5bd6',kiiro:'#e8b820'},
    pants:{midori:'#3e8f5c',kon:'#405a86',chairo:'#8b5a2b',aka:'#e06050',kuro:'#34383b',sakura:'#e89ab5'}};
  function dressed(id,outfit,pick){
    const base=body(id,outfit);
    const lilac=outfit===10&&(friends.has(id)?!friends.get(id).boy:id!=='cat');
    const layer=svg('g');layer.append(base);
    for(const kind of ['hoodie','pants']){
      const hex=tones[kind][pick?.[kind]];
      if(!hex)continue;
      const key='fabric-'+(++serial);
      const mask=svg('clipPath',{id:key});
      const upper=kind==='hoodie';
      const shape=lilac?(upper?'M90 320H430V476H90Z':'M188 477H332L345 622H175Z'):
        (upper?'M90 320H430V480H330V489H190V480H90Z':'M192 489H328L349 640H171Z');
      mask.append(svg('path',{d:shape}));
      const filter=svg('filter',{id:key+'-tone','color-interpolation-filters':'sRGB'});
      const rgb=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255);
      const weights=lilac&&upper?[.25,.5,.25]:[1,2,1];
      filter.append(svg('feColorMatrix',{values:rgb.flatMap(v=>[...weights.map(w=>v*w),0,0]).concat([0,0,0,1,0]).join(' ')}));
      const overlay=svg('g',{'clip-path':'url(#'+key+')','data-cloth':kind});
      const ink=svg('g',{filter:'url(#'+key+'-tone)'});
      ink.append(body(id,outfit));overlay.append(ink);layer.append(mask,filter,overlay);
    }
    return layer;
  }
  // The head atlases end at the chin. Bridge the gap to each hoodie opening
  // with a shaded neck, keeping the neckline fixed when the head turns.
  function joinHead(view,face,chin,scale,angle,collar){
    const [halfWidth,edge,tip]=collar;
    const key='neck-'+(++serial);
    const gradient=svg('linearGradient',{id:key,x1:0,x2:0,y1:0,y2:1});
    for(const [offset,shade] of [[0,'#b66867'],[.55,'#edaaa1'],[1,'#ffe3d8']]){
      gradient.append(svg('stop',{offset,'stop-color':shade}));
    }
    const neck=svg('g',{transform:'translate(260 '+chin+') scale('+(halfWidth/24)+' '+(edge/26)+')'});
    // The small undershirt follows the V in the pose artwork.
    if(tip)neck.append(svg('path',{d:'M-24 25 Q0 33 24 25 L0 '+(tip*26/edge)+'Z',
      fill:'#fff7f4',stroke:'#442d38','stroke-width':2}));
    neck.append(svg('path',{d:'M-20 -24 Q-17 19 -24 26 Q0 36 24 26 Q17 19 20 -24Z',
      fill:'url(#'+key+')',stroke:'#623c40','stroke-width':2,'stroke-linejoin':'round'}));
    face.setAttribute('data-head','');
    face.setAttribute('transform','translate(260 '+chin+') rotate('+angle+') scale('+scale+') translate(-260 -350)');
    view.append(gradient,neck,face);
  }
  function draw(id,hair,outfit,pose='wave',color=0,pick){
    const el=svg('svg',{viewBox:'0 0 520 720','aria-hidden':'true'});
    if(pose==='rest')el.append(svg('ellipse',{cx:260,cy:680,rx:230,ry:37,fill:'#ffbea8',stroke:'#aa6661','stroke-width':6}));
    el.append(dressed(id,outfit,pick));
    const lilac=outfit===10&&id!=='cat'&&!friends.get(id)?.boy;
    joinHead(el,head(id,hair,color),312,.91,pose==='rest'?-7:0,lilac?[16,15]:[22,18]);
    if(pose==='read'){
      const book=svg('g',{stroke:'#23443e','stroke-width':6,'stroke-linejoin':'round'});
      book.append(svg('path',{fill:'#82dcb5',d:'M132 383 Q206 380 260 414 Q314 380 388 383 L380 514 Q303 513 260 541 Q217 513 140 514Z'}),
        svg('path',{fill:'none',d:'M260 414V538 M155 402 L228 420 M365 402 L292 420'}));
      for(const cx of [140,380])book.append(svg('ellipse',{cx,cy:459,rx:21,ry:27,fill:'#ffe0d8'}));
      el.append(book);
    }
    return el;
  }
  function thumb(id,kind,i,color,hair=0,pick){
    const el=svg('svg',{viewBox:kind==='outfit'?'82 315 350 400':'0 0 520 470','aria-hidden':'true'});
    el.append(kind==='outfit'?dressed(id,i,pick):head(id,kind==='color'?hair:i,kind==='color'?i:color));
    return el;
  }
  function custom(w){
    const pick=w[w.character];
    return (pick.hoodie&&pick.hoodie!=='natural')||(pick.pants&&pick.pants!=='natural')||friends.has(w.character)||w.character==="luna"||pick.hair!==0||pick.color!==0||pick.outfit>(w.character==='cat'?0:1);
  }
  function reaction(w,happy){
    const {hair,outfit,color}=w[w.character];
    const portrait=draw(w.character,hair,outfit,'wave',color,w[w.character]);
    portrait.setAttribute('viewBox','35 0 450 450');
    const face=portrait.querySelector('[data-head]');
    if(friends.has(w.character)){
      if(!happy)face.append(svg('path',{d:'M355 277Q322 323 355 326Q389 323 355 277',fill:'#8cdfff',stroke:'#3f7392','stroke-width':3}));
      return portrait;
    }
    if(w.character==='luna'){
      if(!happy)face.append(svg('path',{d:'M235 296Q261 303 285 296L284 331H235Z',fill:'#ffe8e7'}),svg('path',{d:'M246 316Q260 304 274 316',stroke:'#893e45','stroke-width':3,fill:'none'}));
      return portrait;
    }
    const girl=w.character==='girl';
    const y=girl?324:315;
    const mood=svg('g',{transform:'translate(260 '+y+')'});
    mood.append(svg('ellipse',{cx:0,cy:0,rx:24,ry:10,fill:'#ffefed'}));
    mood.append(svg('path',{d:happy?'M-20 -6 Q0 0 20 -6 Q0 35 -20 -6':'M-15 5 Q0 -8 15 5',stroke:'#8d4746','stroke-width':4,fill:happy?'#fa7c89':'none'}));
    for(const k of [-1,1]){
      const x=k*132;
      mood.append(svg('path',{transform:'translate('+x+' -44)',d:happy?'M0 -40L10 -10L35 0L10 10L0 40L-10 10L-35 0L-10 -10Z':'M0 -25Q-39 25 0 29Q39 25 0 -25',fill:happy?'#ffe54b':'#76defd',stroke:happy?'#f49916':'#2571c1','stroke-width':4}));
    }
    face.append(mood);
    return portrait;
  }
  // Paths use the source cell coordinates. Exclude hands, books, tails and soles.
  const garmentMasks={
    boy:{
      stand:['M120 0H530V288L495 312Q470 294 444 329L430 353Q320 324 205 353L192 322Q178 297 143 305L120 299Z',
        'M205 353Q320 324 430 353L473 450L437 548Q380 494 337 539H295Q270 498 202 541L176 445Z'],
      wave:['M113 0H451L464 93Q492 120 516 108L523 220 434 354Q312 323 197 353L182 325Q158 292 133 309L113 287Z',
        'M197 353Q312 323 434 354L463 452 428 545Q377 498 327 537H289Q248 495 194 543L165 446Z',
        'M447 84L433 0H574V131L513 132 507 165Q461 167 441 135Z'],
      sit:['M130 0H504V295L430 310Q414 283 376 284L353 303H284Q273 267 219 286L206 307 133 294Z',
        'M171 306L212 308Q263 329 282 305H354Q374 330 429 307L467 305 502 365 462 427 428 496Q460 421 411 397Q335 371 323 473L309 501Q320 402 264 394Q178 375 193 493L147 408 135 353Z'],
      read:['M112 0H508V297L430 309 426 281 444 249 425 218 435 166 405 151 312 180 219 151 193 165 201 218 183 240 199 275 215 287 196 309 122 298Z',
        'M144 306L208 287Q257 290 314 315Q367 289 412 287L463 309 487 360 452 435 421 484Q449 393 366 391Q311 393 310 495L298 499Q311 395 243 391Q167 391 185 484L136 407 129 355Z']
    },
    girl:{
      stand:['M192 0H431V290L351 302Q341 255 313 273Q283 253 269 302L194 293Z',
        'M222 294L276 302 313 309 353 302 405 294 386 562Q356 548 317 566L310 566Q283 547 243 562Z'],
      wave:['M157 0H473V245L375 242 353 204 323 197 339 228 367 248 366 307Q273 285 178 298L178 211 99 202 91 145 137 107Z',
        'M181 298Q273 285 366 307L329 380Q366 366 382 407Q409 454 350 469L302 451 310 565Q277 550 240 568L211 456Z',
        'M51 38H149L159 90 183 127Q178 167 137 170L95 137H51Z'],
      sit:['M223 0H667V373L533 385 507 374Q473 337 444 355Q404 336 385 379L357 387 239 377Z',
        'M267 427Q315 387 383 382L450 417 508 381Q575 375 636 422L604 472 558 520 573 657 568 756Q511 723 451 754Q389 724 325 756L323 657 340 507 290 472Z'],
      read:['M212 0H679V373L553 375 543 353 584 341 584 298 562 287 578 219 548 204 452 239 360 205 326 219 338 288 319 298 321 340 360 354 350 376 213 374Z',
        'M264 422Q312 390 360 361L451 391 541 360Q592 385 636 422L608 468 562 516 577 656 567 756Q514 725 453 754Q392 724 326 756L322 655 340 512 290 472Z']
    }
  };
  // Each pose atlas is anchored at the collar. Tint only the garment regions.
  function posed(w,pose,large=false){
    const id=w.character,p=w[id],girl=id!=='cat'&&!friends.get(id)?.boy;
    const sitting=pose==='sit'||pose==='read',right=pose==='wave'||pose==='read';
    const chair=girl&&sitting;
    const width=chair?1774:1254,height=chair?887:1254;
    const x=right?width/2:0,y=!girl&&sitting?655:0;
    const cx=chair?448:girl?(right?283:315):right?311:320;
    const top=chair?14:girl?10:sitting?37:9;
    const bodyHeight=chair?868:girl?625:sitting?550:603;
    const portraitScale=girl ? (chair ? .615 : 1.045) : (sitting ? .85 : .86);
    const scale=large ? portraitScale : (sitting?315:374)/bodyHeight;
    const anchor=large?(girl?(chair?365:280):(sitting?368:348)):(sitting?381:321);
    const paths=garmentMasks[girl?'girl':'boy'][pose];
    const local='translate(260 '+anchor+') scale('+scale+') translate('+(-cx)+' '+(-top)+')';
    const file=chair?'seated':girl?'pose-girls':'pose-bodies';
    const piece=()=>sprite(file,width,height,x+cx,y+top,x,y,width/2,chair?887:girl?654:sitting?599:648,scale,260,anchor);
    const view=svg('svg',{viewBox:large?'0 0 520 1000':'0 0 520 720','data-pose':pose,'aria-hidden':'true'});
    if(large){
      view.append(svg('rect',{width:520,height:1000,fill:girl?'#fff0ee':'#e7f6fc'}),svg('circle',{cx:260,cy:320,r:238,fill:'#ffffff',opacity:.7}),svg('ellipse',{cx:260,cy:anchor+scale*bodyHeight,rx:185,ry:19,fill:'#573345',opacity:.13}));
    }
    const clothes=svg('g',{id:'garment-'+(++serial)});
    clothes.append(piece());
    view.append(clothes);
    for(const kind of ['hoodie','pants']){
      const upper=kind==='hoodie',hex=tones[kind][p[kind]]||(upper&&p.outfit===10&&girl?'#c39bcf':null);
      if(!hex)continue;
      const key='pose-'+(++serial),clip=svg('clipPath',{id:key});
      clip.append(svg('path',{d:paths[upper?0:1],transform:local}));
      const filter=svg('filter',{id:key+'c','color-interpolation-filters':'sRGB'});
      const curves=svg('feComponentTransfer');
      hex.slice(1).match(/../g).forEach((v,i)=>{
        const t=parseInt(v,16)/255;
        curves.append(svg('feFunc'+'RGB'[i],{type:'table',tableValues:[0,t*.65,t,Math.min(1,t*1.2),.5,.625,.75,.875,1].join(' ')}));
      });
      filter.append(curves);
      const paint=svg('g',{'clip-path':'url(#'+key+')','data-cloth':kind});
      const tinted=svg('g',{filter:'url(#'+key+'c)'});tinted.append(piece());paint.append(tinted);clothes.append(clip,filter,paint);
    }
    if(p.outfit===10){
      const mark=svg('g',{transform:'translate(260 '+(anchor+scale*(pose==='read'?(girl?140:98):155))+') scale('+scale+')'});
      mark.append(svg('path',{d:girl?'M0 0Q-79 -56 -54 22L0 8 54 22Q79 -56 0 0':'M0 -37 10 -12 38 -9 18 10 23 37 0 23 -23 37 -18 10 -38 -9 -10 -12Z',fill:girl?'#f6d3f1':'#ffcb4f',stroke:'#fff3cf','stroke-width':5}));view.append(mark);
    }
    // Local measurements from the top of each collar: chin, half-width,
    // shirt edge and the tip of the V. The body scale also scales the neck.
    const [lift,half,edge,tip]=chair?[-11,41,26,70]:!girl?[large?3:-3,35,29,65]:
      right?[large?7:0,25,28,52]:[large?1:-6,25,22,46];
    const headScale=large?(girl ? .76 : .82):pose==='wave' ? .87 : sitting ? 1 : .93;
    joinHead(view,head(id,p.hair,p.color),anchor+scale*lift,headScale,pose==='read'?5:pose==='wave'?-6:0,
      [half*scale,(edge-lift)*scale,(tip-lift)*scale]);
    // The raised hand belongs in front of long hair.
    if(paths[2]){
      const key='hand-'+(++serial),clip=svg('clipPath',{id:key});
      clip.append(svg('path',{d:paths[2],transform:local}));
      const hand=svg('g',{'clip-path':'url(#'+key+')'});
      hand.append(svg('use',{href:'#'+clothes.id}));view.append(clip,hand);
    }
    return view;
  }
  window.DressArt={draw,thumb,names,custom,reaction,posed,portrait:(w,pose)=>posed(w,pose,true)};
})();
