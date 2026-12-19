(() => {
  const colors=Salon.palette.map(([label])=>label);
  const names={
    cat:{hair:['ふわふわ','スパイク','センター分け','星のピン','くせっ毛','ちょんまげ','流し前髪','マッシュ','ヘアバンド','三つ編み'],
      outfit:['無地パーカー＋長ズボン','スポーツ','白ニット','ブレザー','サロペット','スタジャン','冒険家','花火の浴衣','白の王子','星の魔法使い','おしゃれパーカー'],color:colors},
    luna:{hair:['ローズカール','ボブ','リボンツイン','編み込み'],outfit:['無地パーカー＋長ズボン','桜の和風ドレス','セーラー服','サロペット','スポーツ','森のカフェ','花の浴衣','雪のコート','白の姫','星の魔法使い','おしゃれパーカー'],color:colors},
    girl:{hair:['サイドポニー','ボブ','ツインテール','編み込み'],
      outfit:['無地パーカー＋長ズボン','桜の和風ドレス','セーラー服','サロペット','スポーツ','森のカフェ','花の浴衣','雪のコート','白の姫','星の魔法使い','おしゃれパーカー'],color:colors}
  };
  const jobs='シェフ 宇宙飛行士 車掌 お医者さん 消防士 庭師';
  const fantasy='銀の騎士 森のエルフ 紅の海賊 水晶の錬金術師 太陽の神官 雪の妖精 サイバー 龍の皇帝';
  const boys='黒のゆるパーカー デニムジャケット テックパーカー 松の羽織袴 赤備えの武者 マリンボーダー 森のチェック トレンチコート ライダース 桃色スウェット バスケ選手 アロハ ダウンベスト 学生カーデ タキシード 藍の麻の葉 祭り半纏 忍びの装束 白の神職 藤の公達 旅の侍 詰襟学生服 書生のベスト 紅の漢服 英国紳士';
  const girls='紫のリボンパーカー さくらニット ミントブルゾン 梅の振袖 矢絣の袴 マリンパンツ 赤チェック トレンチコート ライダース すみれスウェット バスケ選手 レモンワンピ ダウンジャケット 学生カーデ 夜空のドレス 紫陽花の浴衣 祭り半纏 くノ一 巫女装束 桃の十二単風 竹の訪問着 明治の女学生 大正ロマン 花の漢服 翡翠の貴婦人';
  const professions='パイロット 野球選手 整備士 手品師';
  const seasons='カエルの雨具 春のピクニック 夏祭り甚平 シトラスサマー 紅葉ニット ハロウィン 雪のスキー服 サンタクロース';
  const hobbies='サッカー選手 テニス選手 小さな画家 マーチング ストリートダンス 山登り 雲のパジャマ 星の卒業ローブ';
  const sport='陸上ランナー バレーボール 柔道着 弓道着 バドミントン サイクリング ラグビー 卓球 フェンシング スノーボード';
  const school='夏の通学服 白の制服 緑のブレザー 通学ベスト えんじの制服 紺のマリン制服 水色カーデ 体育ジャージ チェック制服 王立学院';
  const alt='黒うさぎ 天使の水色 キャンディポップ ゴシック貴族 赤チェックパンク ネオングリーン 紫のねこ 古書のマント シルバーY2K 夢のラベンダー';
  const band='稲妻ロッカー 白のアイドル グランジ ジャズナイト ビジュアル系 パンクドラマー ディスコ アコースティック エレクトロDJ 真紅のボーカル';
  const techno='銀のシンセ ピクセルハート レトロフューチャー 虹のプリズム イコライザー';
  const street='スマイルスウェット ホッケーシャツ スケーターデニム グラフィティ 都会のカーゴ';
  const ura='モッズコート 藍の継ぎはぎ 牛柄フリース リメイクラガー 龍のスカジャン';
  const live='青と白のスタッズ 赤ラインモヘア ペイントベスト 黒レースとスカーフ 翼の白シャツ 革袖デニム 赤チェックとペイズリー コバルトライト モノクロボーダー 片翼のパーカー';
  const tour='空色ボーダー 紫と金のメッシュ キルトと赤スニーカー 青い炎のベスト ダイヤパッチ 翡翠のスーツ 琥珀のチェック 紺のラガー 白黒チェックとカーゴ 金ボタンのピーコート';
  const shorts='白のスノーシェル レザーキュロット 古着とダック地 斜め掛けラガー レーシングブルゾン 空色ワークシャツ 桜のゲームシャツ 白袖ラグラン 赤青ライン クリムゾンレター';
  const denim='砂色チェック 白襟とミントパンツ ラテファー マーブルファー ショートワーク 黒花のセットアップ ロールアップデニム 片袖ライン 白のボウリングシャツ 黒の開襟シャツ';
  const stage='白のビッグシャツ 黒羽カーデ 白タンクとバスパン バンドカラー 白のコートサイド 金糸スウェット ツイードステージ 黒のウイング サスペンダー 黒のシェルパーカー';
  const graphic='虎刺繍デニム ワッペン迷彩 ネオンレーサー 琥珀のコーチ 黒と黄のグラフィック 草原の馬 タペストリー ミントハイカット レザーと黒タイ 夜の花刺繍';
  const running='ラインVニット 赤のバンダナ 小さなバラ 銀の迷彩 スケッチシャツ チェックライド 左右切り替え バターサテン オレンジラン 赤のパイピング';
  for(const id of ['cat','girl','luna']){
    names[id].outfit.push(...[id==='cat'?boys:girls,jobs,fantasy,professions,seasons,hobbies,sport,school,alt,band,techno,street,ura,live,tour,shorts,denim,stage,graphic,running].join(' ').split(' '));
  }
  for(const id of ['cat','girl','luna'])names[id].outfit.push(...Festival.kLooks,...Festival.special);
  const friends=new Map((window.FriendRoster||[]).map(f=>[f.id,f]));
  for(const f of friends.values()){
    const base=f.boy?names.cat:names.girl;
    names[f.id]={...base,hair:f.boy?['オリジナル',...base.hair.slice(1)]:['オリジナル','ふんわりボブ','リボンツイン','編み込み']};
  }
  for(const [id,entry] of Object.entries(names)){
    entry.hair.push(...(id==='cat'||friends.get(id)?.boy?Salon.boyCuts:Salon.girlCuts));
    entry.fur=Salon.fur;
  }
  const pinOnLeft=id=>['leo','iris','ryu','sora','fiona','shion','yulios','rio'].includes(id);
  function pin(group,f){
    const side=pinOnLeft(f.id)?-1:1;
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
  const dyes=Salon.palette.map(([,hex])=>hex);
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
    box.append(clip,svg('image',{href:'home/'+file+'.webp',width:w,height:h,'clip-path':'url(#'+key+')'}));
    return box;
  }
  // A referenced SVG layer can fire load for its own copies before the
  // other atlas has arrived. Check each distinct file in the image cache.
  const loading=new Map();
  function ready(file){
    if(loading.has(file))return loading.get(file);
    const img=new Image();
    img.src=file;
    if(img.complete&&img.naturalWidth)return true;
    let timer;
    const timeout=new Promise(resolve=>{timer=setTimeout(()=>resolve(false),12000)});
    const pending=Promise.race([img.decode().then(()=>true,()=>false),timeout])
      .finally(()=>{clearTimeout(timer);loading.delete(file)});
    loading.set(file,pending);
    return pending;
  }
  const retries=new Set();
  window.addEventListener('online',()=>{for(const retry of [...retries])retry()});
  function revealTogether(view){
    const images=[...view.querySelectorAll('image')];
    const files=[...new Set(images.map(layer=>layer.href.baseVal))];
    const layers=files.map(ready);
    if(layers.every(result=>result===true))return view;
    view.setAttribute('data-art-pending','');
    let wait=900, badge;
    async function reveal(checks){
      const results=await Promise.all(checks);
      // A lost atlas must not leave the room with only a shadow. Prefer the
      // matching lossless sheet, including all copies used by hair masks.
      const sources=await Promise.all(files.map(async(file,i)=>{
        if(results[i])return file;
        const original=file.replace(/\.webp$/,'.png');
        return original!==file&&await ready(original)?original:null;
      }));
      if(sources.every(Boolean)){
        for(const layer of images){
          const file=layer.href.baseVal,src=sources[files.indexOf(file)];
          if(src!==file||badge)layer.setAttribute('href',src);
        }
        badge?.remove();
        view.removeAttribute('data-art-pending');
        return;
      }
      if(!badge){
        const {x,y,width,height}=view.viewBox.baseVal;
        badge=svg('g',{'data-art-fallback':'',transform:'translate('+(x+width/2)+' '+(y+height/2)+')'});
        badge.append(svg('path',{d:'M-98 -12L-104 -119L-33 -78Q0 -87 33 -78L104 -119L98 -12C132 131 -132 131 -98 -12Z',fill:'#fffdf6',stroke:'#365570','stroke-width':9,'stroke-linejoin':'round'}));
        for(const cx of [-42,42])badge.append(svg('circle',{cx,cy:2,r:10,fill:'#365570'}));
        badge.append(svg('path',{d:'M-24 27Q-10 42 0 26Q10 42 24 27',stroke:'#365570','stroke-width':7,fill:'none','stroke-linecap':'round'}));
        view.append(badge);
      }
      const retry=()=>{
        clearTimeout(timer);
        retries.delete(retry);
        if(view.isConnected)void reveal(files.map(ready));
      };
      const timer=setTimeout(retry,wait);
      retries.add(retry);
      wait=Math.min(wait*2,30000);
    }
    void reveal(layers);
    return view;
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
    const pivot=hairMidtones[id]??.88;
    const filter=Salon.tint(svg,key,dyes[color],pivot);
    filter.setAttribute('filterUnits','userSpaceOnUse');
    for(const attr of ['x','y','width','height'])filter.setAttribute(attr,crop.getAttribute(attr));
    const clip=svg('clipPath',{id:key+'-keep',clipPathUnits:'userSpaceOnUse'});
    for(const d of keep)clip.append(svg('path',{d}));
    const tinted=svg('g',{filter:'url(#'+key+')'});
    source.id=key+'-source';
    tinted.append(source);
    cell.append(filter,clip,tinted);
    const accent=Salon.palette[color]?.[2];
    if(accent){
      const m=cell.transform.baseVal.consolidate().matrix.inverse();
      Salon.streaks(svg,cell,source,pivot,accent,'matrix('+[m.a,m.b,m.c,m.d,m.e,m.f].join(' ')+')');
    }
    cell.append(svg('use',{href:'#'+source.id,'clip-path':'url(#'+clip.id+')'}));
  }
  // Midtone lightness of the base hair in each atlas, before dyeing.
  const hairMidtones={cat:.93,girl:.89,luna:.71,iris:.81,michelle:.69,rio:.84,celine:.85,noir:.36,
    shion:.34,etoile:.67,fiona:.78,arca:.8,leo:.65,kyle:.83,yuto:.34,haru:.79,ryu:.33,
    aqua:.8,gai:.42,sora:.83,ren:.48,yulios:.34,takuya:.22};
  function head(id,style,color,fur=0,furCharm=0,extra){
    let image;
    const f=friends.get(id),boy=id==='cat'||!!f?.boy;
    const i=Salon.baseStyle(style,boy);
    const tone=f?.tone||({cat:'#f3e0dd',girl:'#efd4e4',luna:'#fa984d'})[id];
    if(f){
      const {boy,x,y,right,bottom,cx,cy}=f;
      const [file,width,height]=f.sprite?[f.sprite,right,bottom]:boy?['boys',1983,793]:['friends',1254,1254];
      image=sprite(file,width,height,cx,cy,x,y,right-x,bottom-y,Math.min(310/(cy-y),440/(right-x)),260,350);
    }else if(id==='luna'){
      const left=i%2*627,top=i<2?0:627;
      const inset=i===3?8:0; // Adjacent curls extend into the last cell.
      image=sprite('luna-hair',1254,1254,left+359,top+480,left+inset,top,627-inset,627,.68,260,350);
    }else if(id==='girl'){
      const [cx,cy,left,top]=[[300,1044,8,622],[922,455,655,10],[337,445,8,10],[929,1050,655,622]][i];
      image=sprite('girl-hair',1254,1254,cx,cy,left,top,590+(left===8?46:0),600,.77,260,350);
    }else{
      const cx=[221,616,998,1386,1773][i%5],top=i<5?0:380;
      image=sprite('cat-hair',1983,793,cx,top+(i<5?346:350),cx-188,top,376,i<5?370:413,1,260,350);
    }
    const group=svg('g');
    group.append(image);
    if(color)dyeHair(image,id,i,color);
    group.dataset.baseHair=i;
    if(f&&style===i)window.styleFriendHair(group,id,i,dyes[color]||tone,boy,svg);
    const earrings=Salon.ears(group,id,fur,svg,furCharm,f?.charm&&pinOnLeft(id));
    Salon.style(group,id,style,boy,color,tone,svg);
    if(f?.charm)pin(group,f);
    if(earrings)group.append(earrings);
    Boutique.face(group,id,i,extra,svg);
    return group;
  }
  const tones={chaiiro:'#8b5a2b',chairo:'#8b5a2b',midori:'#3e8f5c',aka:'#e06050',ao:'#4f7fd6',
    murasaki:'#8a5bd6',kiiro:'#e8b820',kon:'#405a86',kuro:'#34383b',sakura:'#e89ab5',
    mint:'#48cdb4',coral:'#fa825c',ice:'#76c6f4'};
  function gradient(view,type,stops,attrs={}){
    const id='shade-'+(++serial);
    const fill=svg(type,{id,...attrs});
    for(const [offset,color,opacity=1] of stops){
      fill.append(svg('stop',{offset,'stop-color':color,'stop-opacity':opacity}));
    }
    view.append(fill);
    return 'url(#'+id+')';
  }
  // (260,350) on the portrait meets the neck even when the face tilts.
  // Only the original hoodies need an undershirt. Other collars have their own trim.
  function joinHead(view,face,chin,scale,angle,collar){
    const [halfWidth,edge,tip,notch]=collar;
    const down={x1:0,x2:0,y1:0,y2:1};
    const skin=gradient(view,'linearGradient',[[0,'#b56e69'],[.49,'#dc9387'],[.72,'#ffccbc'],[1,'#ffe7dc']],down);
    const neck=svg('g',{transform:'translate(260 '+chin+') scale('+(halfWidth/24)+' '+(edge/26)+')','stroke-linejoin':'round'});
    if(tip){
      const shirt=gradient(view,'linearGradient',[[0,'#d8bfbe'],[.42,'#fff6ef'],[1,'#eadcdb']],down);
      neck.append(svg('path',{d:'M-24 20 Q0 32 24 20 L0 '+(tip*26/edge)+'Z',
        fill:shirt,stroke:'#442d38','stroke-width':2}),
        svg('path',{d:'M-18 30 Q0 40 18 30',fill:'none',stroke:'#aa8385','stroke-width':1.6,opacity:.8}));
    }
    const seam=notch?
      'M-20 -24 Q-18 5 -23 '+notch+' Q-12 21 0 26 Q12 21 23 '+notch+' Q18 5 20 -24Z':
      'M-20 -24 Q-16 13 -24 20 Q0 32 24 20 Q16 13 20 -24Z';
    neck.append(svg('path',{d:seam,fill:skin,stroke:'#653f44','stroke-width':1.7}));
    face.setAttribute('data-head','');
    face.setAttribute('transform','translate(260 '+chin+') rotate('+angle+') scale('+scale+') translate(-260 -350)');
    neck.setAttribute('data-neck','');
    view.append(neck,face);
  }
  // Keep the same atlas, clothing, pose and dye filters in every 2D view.
  function draw(id,hair,outfit,pose='stand',color=0,pick){
    const look={...pick,hair,outfit,color};
    return posed({character:id,[id]:look},pose==='rest'?'sit':pose);
  }
  function thumb(id,kind,i,color,hair=0,pick){
    if(kind==='outfit'){
      // Show the garment, without the current hairstyle, hat or shoes
      // spilling into the tile. Match the full-length WebP thumbnails.
      const outfit=draw(id,0,i,'stand',0,{accessory:'none'});
      outfit.querySelectorAll('[data-head],[data-neck]').forEach(part=>part.remove());
      outfit.setAttribute('viewBox','0 257 520 450');
      return outfit;
    }
    const el=svg('svg',{viewBox:'0 0 520 470','aria-hidden':'true'});
    if(kind==='fur'&&i)return revealTogether(Salon.icon(i,svg,pick?.furCharm));
    el.append(head(id,kind==='hair'?i:hair,kind==='color'?i:color,kind==='fur'?i:pick?.fur,pick?.furCharm,pick?.extra));
    return revealTogether(el);
  }
  function custom(w){
    const pick=w[w.character];
    return (pick.accessory&&pick.accessory!=='none')||(pick.hoodie&&pick.hoodie!=='natural')||
      (pick.pants&&pick.pants!=='natural')||friends.has(w.character)||w.character==="luna"||
      pick.hair!==0||pick.color!==0||pick.outfit>0||!!pick.fur||Object.keys(pick.extra||{}).length>0;
  }
  function reaction(w,mood){
    const pick=w[w.character];
    const portrait=compose({...w,[w.character]:{...pick,extra:{...pick.extra,mood:0}}},'stand','stamp');
    portrait.setAttribute('viewBox','26 0 468 468');
    const face=portrait.querySelector('[data-head]');
    const kind=typeof mood==='boolean'?(mood?'happy':'sad'):mood;
    window.applyFaceMood(face,w.character,pick.hair,kind,svg);
    return portrait;
  }
  // Paths use the source cell coordinates. Exclude hands, books, tails and soles.
  // The two chair poses share the same trouser outline below the knees.
  // Follow the folds and the opening over each sneaker, inside the dark ink.
  const seatedLegs='Q587 475 558 494 C553 508 567 513 561 541 S555 583 562 615 L569 647 '+
    'C571 663 555 680 559 705 L567 754 Q508 720 449 751 Q393 720 327 754 L337 695 '+
    'C338 681 324 664 327 646 L339 594 C346 561 332 538 336 518 Q344 501 338 492 Q314 480 303 458 Z';
  const garmentMasks={
    boy:{
      stand:['M120 0H530V302L494 310Q470 308 444 327L430 353Q320 324 205 353L192 322Q178 297 143 305L120 299Z',
        'M205 353Q320 324 430 353L475 451L436 543Q391 497 339 538H295Q253 495 207 542L174 510L177 435L203 390Z'],
      wave:['M113 0H451L459 93Q492 120 516 113L523 220 434 354Q312 323 197 353L182 325Q158 292 133 309L113 287Z',
        'M197 353Q312 323 434 354L469 450 426 542Q380 498 331 538H289Q243 495 198 542L158 501 169 442 196 388Z',
        'M447 84L433 0H574V131L513 132 507 165Q461 167 441 135Z'],
      sit:['M130 0H504V290L474 299 Q492 320 487 341 Q497 376 462 401 L459 391 Q460 329 414 311 L428 305 '+
          'Q428 287 399 278 Q358 271 357 302 Q318 311 283 300 Q278 265 235 279 Q211 287 214 305 L220 310 '+
          'Q170 327 175 385 L159 407 Q126 384 148 342 Q146 318 168 302 L130 288Z',
        'M159 407 L175 385 Q170 327 220 310 Q249 322 283 309 L287 302 Q320 311 356 303 Q363 326 410 311 '+
          'Q460 329 459 391 L462 401 C490 448 454 471 437 495 Q445 419 397 396 C344 376 294 423 344 507 '+
          'Q324 500 316 489 Q305 503 284 508 C330 432 294 376 238 395 Q188 413 194 496 Q136 447 159 407Z'],
      read:['M112 0H508V290L467 300 Q486 319 478 341 Q491 377 456 400 L449 380 Q447 316 385 292 L408 280 '+
          'L410 269 Q430 278 438 250 Q445 225 427 209 L421 213 L429 164 L406 151 Q333 157 311 197 '+
          'Q291 157 215 151 L194 164 L201 214 Q180 211 184 249 Q189 275 213 270 L215 279 L244 287 '+
          'Q173 315 166 380 L151 405 Q119 380 139 341 Q134 320 160 298 L112 286Z',
        'M151 405 L166 380 Q173 315 244 287 Q275 293 300 310 Q315 318 330 307 Q352 293 385 292 Q447 316 449 380 L456 400 '+
          'C486 445 448 472 430 496 Q439 416 391 396 C333 376 289 423 338 507 Q319 500 311 489 '+
          'Q298 504 282 508 C326 433 293 376 233 395 Q182 413 187 496 Q124 442 151 405Z']
    },
    girl:{
      stand:['M192 0H431V289L402 294 345 302 351 281 Q325 257 313 273 Q305 257 276 281 L283 301 222 294 194 292Z',
        'M222 294 L283 301 313 309 345 302 405 294 399 409 405 512 366 560 Q343 551 319 556 L313 556 Q283 550 261 561 L231 514 223 391Z'],
      wave:['M154 0H473V247L375 242 Q373 209 350 204 L341 197 324 199 326 207 330 223 338 238 353 235 373 241 386 274 366 307 Q273 285 178 298 L162 266 162 220 93 205 96 119 Q144 151 148 95Z',
        'M181 298Q273 285 366 307L334 367 Q375 368 382 407 Q401 458 341 472 L306 452 323 535 306 568 Q276 556 245 571 L203 508 196 405Z',
        'M51 38H149L159 90 183 127Q178 167 137 170L95 137H51Z'],
      sit:['M223 0H667V391 L625 400 Q647 421 611 471 L594 470 Q576 406 527 386 L518 377 '+
          'Q481 338 444 355 Q415 330 387 371 L375 387 Q310 402 303 458 L301 469 Q273 474 263 421 '+
          'Q259 411 271 402 L224 391Z',
        'M303 458 Q310 402 375 387 L400 383 422 394 450 415 475 395 501 383 527 386 Q576 406 594 470 L592 470 '+seatedLegs],
      read:['M212 0H679V376L622 382 Q651 419 611 472 L596 470 Q588 400 516 368 L549 360 539 341 '+
          'Q571 359 581 322 Q587 282 565 291 L579 219 542 205 Q470 220 453 255 '+
          'Q441 220 362 205 L325 218 341 294 Q318 289 323 324 Q331 360 357 346 L356 361 389 368 '+
          'Q316 401 303 458 L300 470 Q273 474 260 412 L270 382 214 376Z',
        'M303 458 Q316 401 389 368 Q414 372 446 389 L465 389 Q488 373 516 368 Q588 400 596 470 L592 470 '+seatedLegs]
    }
  };
  // The boys' standing atlas has a shorter inseam. Add length
  // between the hips and the cuffs only, keeping the hands and shoes intact.
  function lengthenLegs(body,clothes,hip,cuff,extra){
    // Force one composited layer before clipping. Otherwise Chromium
    // antialiases the base and dye separately, exposing a dark horizontal
    // seam at each join. This opacity still rounds to 255 in the PNG.
    clothes.setAttribute('opacity',.999);
    const hem=cuff+extra;
    const length=(hem-hip)/(cuff-hip);
    function band(top,bottom,part){
      const id='leg-'+(++serial);
      const clip=svg('clipPath',{id});
      // A small overlap prevents a hairline at fractional display scales.
      clip.append(svg('rect',{x:-100,y:top-1,width:720,height:bottom-top+2}));
      const group=svg('g',{'clip-path':'url(#'+id+')'});
      group.append(part);
      body.append(clip,group);
    }
    band(0,hip,clothes);
    band(hip,hem,svg('use',{href:'#'+clothes.id,transform:'translate(0 '+hip+') scale(1 '+length+') translate(0 '+(-hip)+')'}));
    band(hem,1100,svg('use',{href:'#'+clothes.id,transform:'translate(0 '+extra+')'}));
  }
  function posed(w,pose,large=false){
    return compose(w,pose,large?'portrait':'room');
  }
  // Fit each crop at the collar. The head stays round and the room's
  // baseline stays fixed even when the hoodie and trouser lengths change.
  function proportions(frame,girl,pose,sitting,bodyHeight){
    if(frame==='stamp'){
      return {anchor:305,scale:girl ? .84:.76,breadth:girl?1.38:1.04,headScale:.93};
    }
    if(frame==='portrait'){
      const anchor=girl?(sitting?365:280):(sitting?368:348);
      const scale=girl?(sitting ? .615:1.045):(sitting ? .85:.86);
      return {anchor,scale,breadth:girl?1.12:1,headScale:girl ? .76:.82};
    }
    if(sitting){
      return {anchor:381,scale:315/bodyHeight,breadth:girl?1.18:1.08,headScale:.81};
    }
    const waving=pose==='wave';
    return {anchor:268,scale:427/bodyHeight,breadth:girl?(waving?1.09:1.21):1.04,headScale:waving ? .74:.77};
  }
  // An inset keeps outstretched hands and the tip of the tail inside the
  // exported PNG. Keep the frame behind the character, including long hair.
  function finishPortrait(view,girl,pose,baseline){
    const seated=pose==='sit'||pose==='read';
    const ink=girl?'#a96777':'#417b97';
    const frame=svg('g',{'aria-hidden':'true'});
    const backdrop=gradient(frame,'linearGradient',girl?
      [[0,'#f5cdd6'],[.48,'#fff7ef'],[.8,'#ffe9de'],[1,'#f0bcc7']]:
      [[0,'#b8dced'],[.48,'#f6fbff'],[.8,'#e3f7ef'],[1,'#afdadb']],{x1:0,x2:.28,y1:0,y2:1});
    const glow=gradient(frame,'radialGradient',[[0,'#fff'],[.7,'#fff',.68],[1,'#fff',0]]);
    frame.append(svg('rect',{width:520,height:1000,fill:backdrop}),
      svg('ellipse',{cx:260,cy:315,rx:340,ry:410,fill:glow}),
      svg('rect',{x:14,y:14,width:492,height:972,rx:46,fill:'none',stroke:'#fff','stroke-width':4}),
      svg('rect',{x:23,y:23,width:474,height:954,rx:39,fill:'none',stroke:ink,opacity:.44,'stroke-width':1.5}));
    for(const [x,y,r] of [[68,130,14],[92,101,6],[450,265,10],[428,285,5],[59,780,8],[457,881,13],[434,907,6]]){
      frame.append(svg('path',{d:'M0 -16Q2 -2 12 0Q2 2 0 16Q-2 2 -12 0Q-2 -2 0 -16Z',
        transform:'translate('+x+' '+y+') scale('+(r/12)+')',fill:'#fff',stroke:ink,'stroke-opacity':.28}));
    }
    for(const y of [23,977]){
      frame.append(svg('path',{d:'M-73 0H-14 M14 0H73 M-9 0L0 -9 9 0 0 9Z',
        transform:'translate(260 '+y+')',fill:'#fff6d8',stroke:'#ba8a52','stroke-width':2}));
    }
    const shade=gradient(frame,'radialGradient',[[0,'#402337',.36],[.55,'#402337',.16],[1,'#402337',0]]);
    const waving=pose==='wave';
    const x=seated||!girl ? 268 : waving ? 256 : 260;
    const y=seated&&!girl ? 524 : 500;
    const scale=girl&&waving ? .89 : .94;
    const figure=svg('g',{transform:'translate('+x+' '+y+') scale('+scale+') translate(-260 -500)'});
    const shadow=svg('ellipse',{cx:260,cy:baseline-2,rx:seated?246:183,ry:seated?40:26,fill:shade});
    figure.append(shadow,...Array.from(view.children));
    view.append(frame,figure);
  }
  function outfitFile(id,i){
    const model=i>=125?'u':id==='cat'||friends.get(id)?.boy?'b':'g';
    return 'home/looks/'+model+i+'.webp';
  }
  // Clip only the old shoes. The garment, both dyes and the leg sections
  // share this clip, while the replacement shoes remain outside it.
  function changeShoes(body,shoe,feet,outline,underlay){
    const key='ankle-'+(++serial);
    const clip=svg('clipPath',{id:key});
    clip.append(svg('path',{d:outline,'clip-rule':'evenodd'}));
    const legs=svg('g',{'clip-path':'url(#'+key+')'});
    legs.append(...body.children);
    body.append(clip);
    if(underlay)body.append(underlay);
    body.append(legs,Boutique.shoes(svg,shoe,feet));
  }
  function socks(feet,depth=.84){
    const pair=svg('g');
    const rib=gradient(pair,'linearGradient',[[0,'#b6a8ad'],[.42,'#fffaf6'],[.72,'#f6efed'],[1,'#bfabb3']]);
    feet.forEach(([x,y,w,angle=0],i)=>{
      const side=i?-1:1;
      const foot=svg('g',{transform:'translate('+x+' '+y+') rotate('+angle+') scale('+(side*w/100)+' '+w/100+')'});
      const top=-100*depth;
      foot.append(svg('path',{d:'M-12 '+top+'H36L32 -24H-9Z',fill:rib,stroke:'#5c4855','stroke-width':2.4}),
        svg('path',{d:'M-10 '+(top+11)+'Q10 '+(top+16)+' 34 '+(top+11),fill:'none',stroke:'#91818e','stroke-width':2}));
      pair.append(foot);
    });
    return pair;
  }
  function costumeShoes(source,shoe,fit){
    const [,,,center,gap,cuff]=fit;
    const w=Math.max(67,Math.min(95,gap*2+9));
    const feet=[-1,1].map(side=>[center+side*(w/2+1),447,w]);
    const group=svg('g');
    source.before(group);group.append(source);
    group.id=source.id;source.id=group.id+'-top';
    const contour=cuff>400?
      'M0 0V450H'+(center-87)+'L'+(center-77)+' '+cuff+'H'+(center+77)+'L'+(center+87)+' 450H360V0Z':
      'M0 0V'+cuff+'H360V0Z';
    changeShoes(group,shoe,feet,contour,socks(feet,(454-cuff)/w));
  }
  function originalShoes(body,shoe,girl,pose,local,extension,inverse){
    const seated=pose==='sit'||pose==='read';
    // These coordinates belong to each original pose atlas, before the
    // portrait scale, width correction and (for the boys) trouser extension.
    const layer=svg('g',{transform:local});
    const art=svg('g',{transform:inverse});
    art.append(...body.children);layer.append(art);body.append(layer);
    if(seated&&!girl){
      const cx=pose==='read'?310:318;
      const feet=[[cx-71,568,138],[cx+71,568,138]];
      const cushion=svg('g');
      const shade=gradient(cushion,'linearGradient',[[0,'#c57a6d'],[.62,'#ffc4a2'],[1,'#b36f63']],{x1:0,x2:0,y1:0,y2:1});
      const knit=gradient(cushion,'linearGradient',[[0,'#322938'],[.48,'#4d414c'],[.8,'#332b39'],[1,'#170f19']]);
      cushion.append(svg('rect',{x:cx-138,y:378,width:276,height:204,fill:shade}),socks(feet,1.17));
      for(const side of [-1,1]){
        const ankle=svg('g',{transform:'translate('+(cx+side*65)+' 416) rotate('+(side*7)+')'});
        ankle.append(svg('path',{d:'M-64 -45V5Q-65 24 -50 30L-49 46Q-8 61 49 45L50 31Q64 21 64 0V-45',fill:knit,stroke:'#211923','stroke-width':4}),
          svg('path',{d:'M-50 31Q0 44 50 31',fill:'none',stroke:'#211923','stroke-width':3}));
        cushion.append(ankle);
      }
      changeShoes(layer,shoe,feet,
        'M0 0H627V599H0Z M'+(cx-134)+' 578V437Q'+(cx-132)+' 370 '+cx+' 399Q'+(cx+132)+' 370 '+(cx+134)+' 437V578Z',cushion);
    }else if(seated){
      const feet=[[382,872,130],[514,872,130]];
      changeShoes(layer,shoe,feet,'M0 0H887V887H0Z M316 743H581V884H316Z',socks(feet,1.13));
    }else if(girl&&pose==='wave'){
      const feet=[[277,635,96],[437,451,93,-72]];
      changeShoes(layer,shoe,feet,'M0 0H627V392H378Q384 450 335 471L335 563H0Z',socks(feet,.93));
    }else{
      const cx=girl?315:pose==='wave'?311:320;
      const foot=girl?625:612+extension;
      const width=girl?90:136;
      const feet=[-1,1].map(side=>[cx+side*(width/2+1),foot,width]);
      changeShoes(layer,shoe,feet,'M0 0H627V'+(foot-(girl?64:84))+'H0Z',socks(feet));
    }
  }
  function waveSleeve(view,body,defs,key,fit){
    const [seam,x,y,,,,bare]=fit;
    const edge='M'+seam+' 137Q'+seam+' '+(y-18)+' '+x+' '+y;
    const cut=svg('clipPath',{id:key+'-arm'});
    cut.append(svg('path',{d:edge+'H360V460H0V0H360V83L'+seam+' 128Z'}));
    defs.append(cut);
    body.append(svg('use',{href:'#'+key,'clip-path':'url(#'+cut.id+')'}),
      svg('path',{d:edge,fill:'none',stroke:'#493344','stroke-width':2.5}));
    // Take just the hand from the waving pose. Draw the elbow in the same
    // fabric as the raised sleeve, with a separate path for bare forearms.
    const arm=svg('g',{transform:body.getAttribute('transform')+' translate('+seam+' 0)','data-wave':''});
    const palm=svg('clipPath',{id:key+'-palm'});
    palm.append(svg('path',{d:'M1073 84V32H1169V111H1129Q1091 113 1073 84Z'}));
    defs.append(palm);
    const skin=gradient(defs,'linearGradient',[[0,'#ffdfce'],[.58,'#ffecdd'],[1,'#e4a08a']]);
    const sleeve=bare?'M-4 112Q2 121 19 127L37 85Q51 95 66 98Q64 127 45 153Q28 174 0 158':
      'M-8 108Q3 118 13 122L32 80Q45 94 72 101Q72 137 49 162Q30 188 -5 167';
    const cloth=svg('clipPath',{id:key+'-sleeve'});
    cloth.append(svg('path',{d:sleeve+(bare?'L-6 147Z':'L-13 157Z')}));defs.append(cloth);
    const textile=svg('g',{'clip-path':'url(#'+cloth.id+')'});
    if(bare)textile.append(svg('rect',{x:-16,y:76,width:94,height:105,fill:skin}));
    else {
      textile.append(svg('use',{href:'#'+key,transform:'translate(31 130) scale(1.85) translate(-'+(seam-12)+' -115)'}));
      const shade=gradient(defs,'linearGradient',[[0,'#251326',.28],[.5,'#fff',.08],[1,'#210f20',.4]],{x1:0,y1:0,x2:.35,y2:1});
      textile.append(svg('path',{d:sleeve,fill:shade}),
        svg('path',{d:'M28 89Q43 103 72 110 M13 122L12 146L19 131',stroke:'#35283a','stroke-opacity':.55,'stroke-width':2.5,fill:'none'}));
    }
    arm.append(svg('image',{href:'home/pose-bodies.webp',width:1254,height:1254,transform:'translate(52 91) scale(.83) translate(-1104 -96)','clip-path':'url(#'+palm.id+')'}),
      textile,svg('path',{d:sleeve,fill:'none',stroke:'#452d3b','stroke-width':2.6,'stroke-linecap':'round'}));
    view.append(arm);
  }
  // Bare knees and elbows must not be tinted by a cloth dye. Hem heights
  // are in the native outfit sheet, before any seated or portrait transform.
  const shortHem={
    b16:268,b21:279,b22:282,b27:280,b51:284,b56:280,b57:269,b62:267,b63:257,
    b70:217,b71:215,b74:245,b75:252,b76:240,b77:222,b80:262,
    g2:220,g3:203,g5:231,g7:231,g21:230,g22:276,g27:228,g33:328,g36:248,g38:251,
    g41:248,g50:226,g51:224,g54:234,g55:244,g56:231,g57:228,g58:223,g60:252,
    g62:223,g63:222,g65:217,g67:221,g70:212,g71:215,g74:221,g75:235,g76:212,g77:220,
    g80:219,g81:220,g83:228,g84:215,g85:225,g86:231,g88:228,g89:254,g96:200,
    g101:225,g102:231,g103:226,g115:212,g116:210,g117:222,g121:230,g122:210,g123:223,
    u136:298,u146:320,u147:325,u148:311,u151:298,u152:325,u153:307,u163:310,u164:316,
    u167:278,u169:278,u170:289,u172:306,u199:290
  };
  function protectEdges(mask,model,fit){
    const [seam,,,,,cuff,bare]=fit;
    for(const cx of [53,307])mask.append(svg('ellipse',{cx,cy:222,rx:66,ry:61,fill:'black'}));
    if(bare){
      const inset=Math.min(133,369-seam);
      const d='M0 75H'+inset+'L'+(inset-4)+' 158L116 233V250H0Z';
      mask.append(svg('path',{d,fill:'black'}),svg('path',{d,fill:'black',transform:'translate(360 0) scale(-1 1)'}));
    }
    if(CostumeTailCuts[model])mask.append(svg('path',{d:CostumeTailCuts[model],fill:'black'}));
    mask.append(svg('rect',{y:shortHem[model]||cuff,width:360,height:460,fill:'black'}));
  }
  // Register each collar to the same chin and keep the feet on the baseline.
  function costume(id,p,girl,pose,frame){
    const large=frame==='portrait',seated=pose==='sit'||pose==='read';
    const file=outfitFile(id,p.outfit),model=file.split('/').pop().split('.')[0];
    const fit=CostumeFit[model];
    const [collarX,rimY,half,notchY]=fit.slice(7);
    const {anchor:base,headScale}=proportions(frame,girl,pose,seated,435);
    const bottom=large?925:695;
    const chin=base+5;
    const front=notchY||rimY;
    const depth=Math.min(25,Math.max(13,8+front*.32));
    // Join both sides inside the collar before tapering towards its button.
    const notch=notchY?26*Math.max(.32,1-(front-rimY+6)/depth):0;
    const offset=13+depth-front;
    const scale=(bottom-chin)/((seated?350:435)+offset);
    const anchor=chin+offset*scale;
    const view=svg('svg',{viewBox:large?'0 0 520 1000':'0 0 520 720','data-pose':pose,'aria-hidden':'true'});
    const body=svg('g',{'data-body':'','data-costume':p.outfit,
      transform:'translate(260 '+anchor+') scale('+scale+') translate('+(-collarX)+' -13)'});
    const key='look-'+(++serial);
    const source=svg('g',{id:key,'data-tail':id});
    source.append(svg('image',{id:key+'-base',href:file,width:360,height:460}));
    const defs=svg('defs');
    defs.append(source);view.append(defs,body);
    if(model==='u225'){
      // The atlas has a sliver of the neighbouring tile at x=12..14.
      const trim=svg('clipPath',{id:key+'-trim'});
      trim.append(svg('rect',{x:18,y:0,width:342,height:460}));
      defs.append(trim);source.setAttribute('clip-path','url(#'+trim.id+')');
    }
    // Preserve the drawing's ink, highlights and embroidery under the two dyes.
    for(const kind of ['hoodie','pants']){
      const hex=tones[p[kind]];
      if(!hex)continue;
      const fid=key+kind,mask=svg('mask',{id:fid+'-mask',maskUnits:'userSpaceOnUse',x:0,y:0,width:360,height:460});
      const waist=shortHem[model] ? .32 : .4;
      const fade=gradient(defs,'linearGradient',kind==='hoodie'?
        [[0,'white'],[waist-.06,'white'],[waist+.06,'black'],[1,'black']]:
        [[0,'black'],[waist-.04,'black'],[waist+.07,'white'],[.78,'white'],[.91,'black'],[1,'black']],{x1:0,x2:0,y1:0,y2:1});
      mask.append(svg('rect',{width:360,height:460,fill:fade}));
      protectEdges(mask,model,fit);
      const filter=svg('filter',{id:fid,'color-interpolation-filters':'sRGB'});
      filter.append(svg('feColorMatrix',{type:'saturate',values:0.23}));
      const curves=svg('feComponentTransfer');
      hex.slice(1).match(/../g).forEach((v,i)=>{
        const c=parseInt(v,16)/255;
        curves.append(svg('feFunc'+'RGB'[i],{type:'table',tableValues:[0,c*.62,c,c*.72+.28,1].join(' ')}));
      });
      filter.append(curves);
      const paint=svg('g',{'data-cloth':kind,mask:'url(#'+mask.id+')'});
      paint.append(svg('use',{href:'#'+key+'-base',filter:'url(#'+fid+')',opacity:.84}));
      defs.append(mask,filter);source.append(paint);
    }
    if(p.fur||p.outfit>=195||seated){
      Salon.hideTail(source,CostumeTailCuts[model],0,0,svg);
      Salon.tail(view,p.fur||(p.outfit>=195&&!girl?2:3),anchor,bottom,false,seated,svg,p.furCharm);
    }
    if(p.extra?.shoe)costumeShoes(source,p.extra.shoe,fit);
    if(seated){
      body.append(svg('rect',{x:27,y:101,width:306,height:136,rx:45,fill:'#986244',stroke:'#563d37','stroke-width':5}),
        svg('rect',{x:16,y:197,width:328,height:51,rx:24,fill:'#da9470',stroke:'#563d37','stroke-width':5}));
      for(const x of [39,293])body.append(svg('rect',{x,y:246,width:28,height:104,rx:9,fill:'#956142',stroke:'#563d37','stroke-width':4}));
      for(const [y,h,to,sy] of [[0,181,0,1],[180,121,180,.4],[300,160,228,135/147]]){
        const part=svg('svg',{x:0,y:to,width:360,height:h*sy,viewBox:'0 '+y+' 360 '+h,preserveAspectRatio:'none',overflow:'hidden'});
        part.append(svg('use',{href:'#'+key}));body.append(part);
      }
    }else if(pose!=='wave')body.append(svg('use',{href:'#'+key}));
    if(pose==='read'){
      const book=svg('g',{transform:'translate(180 183)',stroke:'#603f35','stroke-width':4,'stroke-linejoin':'round'});
      book.append(svg('path',{d:'M0 -28Q-40 -56 -105 -51L-96 38Q-30 37 0 57Q30 37 96 38L105 -51Q40 -56 0 -28Z',fill:'#fff4ce'}),
        svg('path',{d:'M0 -18L-110 -42L-100 47L0 66L100 47L110 -42Z',fill:'#397579'}),
        svg('path',{d:'M0 -17V63M-85 -18L-25 -5M25 -5L85 -18',stroke:'#ffdb86'}));
      for(const cx of [-103,103])book.append(svg('ellipse',{cx,cy:15,rx:14,ry:19,fill:'#ffe6dd'}));
      body.append(book);
    }
    joinHead(view,head(id,p.hair,p.color,p.fur,p.furCharm,p.extra),chin,headScale,pose==='wave'?-10:pose==='read'?5:0,
      [half*scale,depth*scale,0,notch]);
    if(p.accessory&&p.accessory!=='none')Wearables.equip(view,view.querySelector('[data-head]'),p.accessory,id,anchor,scale*(girl?.73:.61),girl,'stand',svg);
    if(pose==='wave'){
      waveSleeve(view,body,defs,key,fit);
      view.append(svg('path',{'data-wave-marks':'',d:'M428 214l24 -29 M440 238l39 -12 M445 263l29 9',fill:'none',stroke:'#eb9940','stroke-width':10,'stroke-linecap':'round'}));
    }
    Boutique.body(view,id,p,pose,anchor,large,svg);
    if(large)finishPortrait(view,girl,pose,bottom);
    return revealTogether(view);
  }
  function compose(w,pose,frame){
    const large=frame==='portrait';
    const id=w.character,p=w[id],girl=id!=='cat'&&!friends.get(id)?.boy;
    if(p.outfit>0&&p.outfit!==10)return costume(id,p,girl,pose,frame);
    const sitting=pose==='sit'||pose==='read',right=pose==='wave'||pose==='read';
    const chair=girl&&sitting;
    const width=chair?1774:1254,height=chair?887:1254;
    const x=right?width/2:0,y=!girl&&sitting?655:0;
    const cx=chair?448:girl?(right?283:315):right?311:320;
    const top=chair?14:girl?10:sitting?37:9;
    const extension=girl||sitting||frame==='stamp'?0:82;
    const bodyHeight=chair?868:girl?625:sitting?550:603+extension;
    const {anchor,scale,breadth,headScale}=proportions(frame,girl,pose,sitting,bodyHeight);
    const fit='translate(260 0) scale('+breadth+' 1) translate(-260 0)';
    const paths=garmentMasks[girl?'girl':'boy'][pose];
    const local='translate(260 '+anchor+') scale('+scale+') translate('+(-cx)+' '+(-top)+')';
    const file=chair?'seated':girl?'pose-girls':'pose-bodies';
    const piece=()=>sprite(file,width,height,x+cx,y+top,x,y,width/2,chair?887:girl?654:sitting?599:648,scale,260,anchor);
    const view=svg('svg',{viewBox:large?'0 0 520 1000':'0 0 520 720','data-pose':pose,'aria-hidden':'true'});
    const clothes=svg('g',{id:'garment-'+(++serial)});
    clothes.append(piece());
    const body=svg('g',{transform:fit,'data-body':''});
    if(extension)lengthenLegs(body,clothes,anchor+scale*(364-top),anchor+scale*(509-top),scale*extension);
    else body.append(clothes);
    view.append(body);
    for(const kind of ['hoodie','pants']){
      const upper=kind==='hoodie',hex=tones[p[kind]]||(upper&&p.outfit===10&&girl?'#c39bcf':null);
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
    if(p.outfit===10)window.Wearables.trim(body,local,girl,pose,svg);
    // Local measurements from the top of each collar: chin, half-width,
    // shirt edge and the tip of the V. The body scale also scales the neck.
    const lift=6;
    const [half,edge,tip]=chair?[52,32,70]:!girl?[43,31,65]:
      right?[32,29,52]:[31,24,46];
    joinHead(view,head(id,p.hair,p.color,p.fur,p.furCharm,p.extra),anchor+scale*lift,headScale,pose==='read'?5:pose==='wave'?-6:0,
      [half*scale*breadth,(edge-lift)*scale,(tip-lift)*scale]);
    window.paintCharacterTail(view,id,pose,large,p.outfit,svg,p.fur);
    if(p.fur)Salon.tail(view,p.fur,anchor,anchor+scale*bodyHeight,girl&&!chair,sitting,svg,p.furCharm);
    if(p.accessory&&p.accessory!=='none'){
      const face=view.querySelector('[data-head]');
      window.Wearables.equip(view,face,p.accessory,id,anchor,scale,girl,pose,svg);
    }
    // The raised hand belongs in front of long hair.
    if(paths[2]){
      const key='hand-'+(++serial),clip=svg('clipPath',{id:key});
      clip.append(svg('path',{d:paths[2],transform:local}));
      const hand=svg('g',{transform:fit,'clip-path':'url(#'+key+')'});
      hand.append(svg('use',{href:'#'+clothes.id}));view.append(clip,hand);
    }
    if(p.extra?.shoe)originalShoes(body,p.extra.shoe,girl,pose,local,extension,
      'translate('+cx+' '+top+') scale('+(1/scale)+') translate(-260 '+(-anchor)+')');
    Boutique.body(view,id,p,pose,anchor,large,svg);
    if(large)finishPortrait(view,girl,pose,anchor+scale*bodyHeight);
    return revealTogether(view);
  }
  window.DressArt={draw,thumb,tones,charmIcon:i=>Salon.charmIcon(i,svg),outfitFile,accessoryIcon:key=>Wearables.icon(key,svg),names,custom,reaction,posed,portrait:(w,pose)=>posed(w,pose,true)};
})();
