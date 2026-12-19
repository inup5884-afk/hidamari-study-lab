// Portrait-space overlays for the wardrobe. The original atlas still owns each face.
(() => {
  'use strict';
  const boyCuts='リーゼント カーリーパーマ エアウルフ アシメショート クロップカット ハイソフトモヒカン ドレッド 外ハネカーテン 侍アップ ロックポニー'.split(' ');
  const girlCuts='姫カット 花冠編み ゆる巻き 横流しカール 羽根レイヤー ハートバング 女神ウェーブ 編み上げシニヨン お団子ツイン ハイポニー フィッシュボーン 縦ロール 玉ねぎツイン ストレートロング リボンアップ サイドシニヨン'.split(' ');
  const fur='もとの姿 茶トラ 黒ねこ 白ねこ ミルクティー 三毛 ヤマネコ 赤ぎつね ヒョウ 桜吹雪 雪の結晶 星空 三日月 真珠の海 赤リボン ネオン 炎の精 虹のしずく 黒ばら 天使の羽 若葉'.split(' ');
  const palette=[
    ['ナチュラル',''],['はちみつ','#ffce75'],['ピーチ','#ff998d'],['ミント','#75e4be'],
    ['空色','#70c8ff'],['ラベンダー','#bc9af8'],['ローズ','#e9579a'],['夜空','#6267a3'],
    ['漆黒','#313447'],['白銀','#dfe6f4'],['マロン','#975c41'],['朱色','#e25243'],
    ['深緑','#27765e'],['コバルト','#3555c4'],
    ['黒×シルバー','#28273b','#e1f5ff'],['紺×アクア','#182863','#39ebec'],
    ['黒×紅','#291930','#fc3d5e'],['モカ×ハニー','#663931','#ffd272'],
    ['紫×ピンク','#623892','#ff93d9'],['白×ブルー','#e4ebfa','#3472dd']
  ];
  let serial=0;
  const asset=name=>'home/salon/'+name+'.webp';
  const baseStyle=(i,boy)=>i<(boy?10:4)?i:boy?0:1;

  // Preserve the painted locks' highlights and the darker outlines across dyes.
  function tint(svg,key,hex,pivot){
    const filter=svg('filter',{id:key,'color-interpolation-filters':'sRGB'});
    const gray='.299 .587 .114 0 0 ';
    filter.append(svg('feColorMatrix',{values:gray.repeat(3)+'0 0 0 1 0'}));
    const transfer=svg('feComponentTransfer');
    hex.slice(1).match(/../g).forEach((channel,i)=>{
      const tone=parseInt(channel,16)/255;
      const ramp=Array.from({length:33},(_,j)=>{
        const v=j/32;
        const shade=v<=pivot?tone*(v/pivot)**(pivot<.55?2:1.2):tone+(1-tone)*.55*((v-pivot)/(1-pivot))**2;
        return shade.toFixed(4);
      });
      transfer.append(svg('feFunc'+'RGB'[i],{type:'table',tableValues:ramp.join(' ')}));
    });
    filter.append(transfer);
    return filter;
  }
  // Accent bands follow the falling hair. The face guard is applied above both layers.
  const strands='M244 74Q137 110 109 227Q135 147 171 154Q196 99 244 74Z M243 90Q184 133 187 226Q195 177 217 151Q214 130 243 90Z M276 79Q275 159 359 237Q313 169 318 133Z M303 89Q345 103 388 209L359 167Q345 117 303 89Z';
  function streaks(svg,layer,source,pivot,accent,transform,shape=strands){
    if(!accent)return;
    const key='streak-'+(++serial);
    const cut=svg('clipPath',{id:key});
    cut.append(svg('path',{d:shape,transform}));
    const color=tint(svg,key+'-tone',accent,pivot);
    const paint=svg('g',{'clip-path':'url(#'+key+')','data-streak':accent});
    paint.append(svg('use',{href:'#'+source.id,filter:'url(#'+color.id+')'}));
    layer.append(cut,color,paint);
  }
  // Retain the ears and jaw of the atlas. The new hair owns the crown,
  // part and fringe, including the openings between curled or braided locks.
  function prepareCut(group,id,svg,fringeOnly=false){
    const cell=group.querySelector('clipPath rect').closest('g');
    const [mouthX,mouthY,,,angle,lx,ly,rx,ry]=window.faceLandmarks(id,+group.dataset.baseHair);
    const m=cell.transform.baseVal.consolidate().matrix;
    const cx=(lx+rx)*.5*m.a+m.e,cy=(ly+ry)*.5*m.d+m.f;
    const size=Math.min(1.1,Math.max(.93,(rx-lx)*m.a/90));
    const key='cut-face-'+(++serial);
    const align='translate('+cx+' '+cy+') rotate('+angle+') scale('+size+')';
    const hidden=Festival.hidden.some(f=>f.id===id);
    if(!fringeOnly){
      const cut=svg('clipPath',{id:key});
      const [x,y,r,b]=tips[id]||[126,50,393,50];
      // A shared lower edge cannot follow both a tilted jaw and hanging
      // braids. Retain the original cheek outline in atlas coordinates.
      const mask=window.HairGuards[id];
      const native=Array.isArray(mask?.[0])?mask[+group.dataset.baseHair][0]:mask?.[0];
      if(native&&!hidden){
        cut.append(svg('path',{d:native,transform:'matrix('+m.a+' 0 0 '+m.d+' '+m.e+' '+m.f+
          ') translate('+mouthX+' '+mouthY+') scale(1.055 1.1) translate('+(-mouthX)+' '+(-mouthY)+')'}));
      }else{
        cut.append(svg('path',{d:'M166 230H354V312Q330 346 260 355Q190 346 166 312Z'}));
      }
      cut.append(svg('path',{d:'M-122 -117Q0 -173 122 -117L121 -51Q126 -5 111 24L115 8Q109 33 83 44L91 31Q0 70 -91 31L-83 44Q-109 33 -115 8L-111 24Q-126 -5 -121 -51Z',transform:align}));
      // Do not leave a second set of ears under an equipped ear pair.
      if(!group.querySelector('[data-ears]')){
        for(const [px,py,side] of [[x,y,1],[r,b,-1]]){
          cut.append(svg('path',{transform:'translate('+px+' '+py+') scale('+side+' 1)',
            d:'M-26 -20 H10 L92 58 L40 123 Q-20 116 -26 13Z'}));
        }
      }
      const crop=svg('g',{'clip-path':'url(#'+key+')','data-hair-base':''});
      cell.replaceWith(cut,crop);
      crop.append(cell);
    }
    const brow=svg('g',{transform:align,'data-hairline':''});
    const shade=svg('linearGradient',{id:key+'-brow',x1:0,x2:0,y1:0,y2:1});
    const skin=id==='cat'?'#fff4f2':id==='luna'||id==='takuya'||hidden?'#ffe7df':'#ffedec';
    for(const [offset,color,opacity] of [[0,'#da9e91',.56],[.15,'#f0bcae',.95],[.5,skin,1],[.86,skin,1],[1,skin,0]])
      shade.append(svg('stop',{offset,'stop-color':color,'stop-opacity':opacity}));
    const hairline=fringeOnly?'M-86 -35 Q-66 -92 0 -105 Q66 -92 86 -35':'M-99 -35 Q-101 -142 0 -148 Q101 -142 99 -35';
    brow.append(shade,svg('path',{d:hairline+' L82 -19 C63 -31 37 -35 22 -17 C12 -5 24 20 0 21 C-24 20 -12 -5 -22 -17 C-37 -35 -63 -31 -82 -19Z',fill:'url(#'+shade.id+')'}),
      svg('path',{d:'M-79 -38 Q-49 -58 -24 -38 Q-51 -49 -79 -38 M79 -38 Q49 -58 24 -38 Q51 -49 79 -38',fill:'#834f4d',opacity:.7}));
    if(['michelle','ren','aqua','yuto'].includes(id)){
      // Keep the bridge of the spectacles above the new fringe.
      const edge=svg('clipPath',{id:key+'-specs'});
      edge.append(svg('path',{d:'M-120 -160 H120 V-16 Q0 -6 -120 -16Z'}));
      group.append(edge);
      brow.setAttribute('clip-path','url(#'+edge.id+')');
    }
    group.append(brow);
    return [cx,cy,angle,size];
  }
  // Bounds relative to the eyes; long pieces fall to either side of the face.
  const fronts={
    b1:[-139,-198,278,166],b2:[-148,-186,296,155],b3:[-162,-185,324,160],
    b4:[-148,-170,296,166],b5:[-140,-166,280,152],b6:[-158,-215,316,190],
    b7:[-150,-184,300,162],b8:[-155,-176,310,160],b9:[-156,-224,312,213],
    g1:[-139,-170,278,223],g2:[-148,-190,296,214],g3:[-159,-207,318,237],
    g4:[-146,-189,292,219],g5:[-164,-183,328,192],g6:[-153,-177,306,168],
    g7:[-159,-181,318,212],g8:[-146,-216,292,222],g9:[-158,-199,316,217]
  };
  function style(group,id,index,boy,color,base,svg){
    const n=index-(boy?9:3);
    if(n<=0)return;
    const [cx,cy,angle,size]=prepareCut(group,id,svg);
    const tone=palette[color]?.[1]||base;
    const accent=palette[color]?.[2];
    const pivot=boy ? .67 : .77;
    const key='salon-'+(++serial);
    const front=svg('g',{'data-haircut':index,transform:'translate('+cx+' '+cy+') rotate('+angle+') scale('+size+')'});
    const back=svg('g',{'data-locks':index});
    function lock(piece,parent,x,y,width,height,mirror=false){
      const side=svg('g',{transform:'translate('+x+' '+y+') scale('+(mirror?-1:1)+' 1)'});
      const image=svg('image',{id:'lock-piece-'+(++serial),href:asset(piece),width,height,preserveAspectRatio:'none'});
      const painted=svg('g',{filter:'url(#'+key+')'});
      painted.append(image);
      side.append(painted);
      const long=piece.startsWith('t');
      streaks(svg,side,image,pivot,accent,long?'scale('+width/100+' '+height/100+')':'translate('+(-x-260)+' '+(-y-265)+')',
        long?'M18 0Q100 55 32 100Q75 55 18 0Z M45 0Q100 25 76 77Q86 32 45 0Z':strands);
      parent.append(side);
    }
    const piece=boy?['','b1','b2','b3','b4','b5','b6','b7','b8','b9','b3'][n]:
      ['','g1','g2','g3','g4','g5','g6','g7','g8','g9','g5','g2','g1','g6','g1','g7','g4'][n];
    const [x,y,w,h]=fronts[piece];
    // Allow the shorter styles to reach the temples.
    const drop={b1:34,b2:18,b3:12,b5:16,b6:20,b7:18,b8:15,b9:22,g1:25,g2:11,g5:12,g6:12,g8:14}[piece]||0;
    const spread=['g7','g4','g2'].includes(piece)?1.13:1;
    lock(piece,front,x*spread,y,w*spread,h+drop);
    function tail(type,side,dx,dy,w,h){
      lock('t'+type,back,cx+side*dx,cy+dy,w,h,side<0);
    }
    if(boy&&n===10)tail(9,1,28,-212,186,143);
    if(!boy){
      if(n===10)tail(4,1,46,-192,190,290);
      if(n===11)tail(5,-1,74,-80,125,239);
      if(n===12)for(const side of [-1,1])tail(6,side,101,-116,93,286);
      if(n===13)for(const side of [-1,1])tail(7,side,105,-111,100,243);
      if(n===14)for(const side of [-1,1])tail(8,side,16,-137,159,309);
      if(n===15)lock('t3',front,-93,-235,186,96);
      if(n===16)tail(2,1,85,-87,133,137);
    }
    group.prepend(tint(svg,key,tone,pivot),back);
    group.append(front);
  }
  // Reference the ear tips independently, including the tilt of each portrait.
  const tips={
    cat:[133,66,381,66],girl:[134,71,371,69],luna:[116,35,346,34],
    iris:[135,77,356,73],michelle:[143,71,350,72],rio:[119,89,342,74],
    celine:[126,78,334,67],noir:[134,67,318,57],shion:[116,65,330,57],
    etoile:[125,77,321,67],fiona:[121,76,332,58],arca:[107,76,320,63],
    leo:[85,100,345,66],kyle:[104,77,357,58],yuto:[110,67,355,55],
    haru:[96,75,361,58],ryu:[108,80,361,62],aqua:[85,74,345,51],
    gai:[100,70,345,50],sora:[96,72,340,51],ren:[85,70,355,56],
    yulios:[97,74,366,51],takuya:[119,50,390,48]
  };
  // A clasp at the edge of one ear and a matching one on the outer tail curl.
  function charm(svg,kind,x,y,scale=1){
    const g=svg('g',{'data-fur-charm':kind,transform:'translate('+x+' '+y+') scale('+scale+')',
      'stroke-linecap':'round','stroke-linejoin':'round'});
    function path(d,fill,stroke,width=3){
      g.append(svg('path',{d,fill,stroke,'stroke-width':width}));
    }
    if(kind===1){
      path('M0 0V21','none','#803b28',8);
      path('M0 0V21','none','#ffd35c',4);
      path('M0 10L7 25L24 27L12 39L15 56L0 48L-15 56L-12 39L-24 27L-7 25Z','#ffbe2c','#673722',4);
      path('M-17 30L-5 28L0 17L3 32L-7 37Z','#fff5ae','none');
      path('M-10 49L0 43L10 49L0 37Z','#ef8724','none');
    }else if(kind===2){
      path('M-8 4Q-12 23 -25 35L-10 33L-5 41L4 13L19 39L21 29L32 28L10 1Z','#c52b5c','#5a213f');
      path('M0 -1Q-35 -34 -34 -9Q-39 26 -7 13L0 6Q37 20 32 -10Q32 -33 0 -1Z','#f76491','#5a213f',4);
      path('M-28 -10Q-31 -18 -14 -7M15 -7Q27 -19 27 -8','none','#ffd7dc',4);
      path('M-22 6L-6 2M8 2L23 2','none','#a12354',5);
    }else{
      for(const d of ['M-14 -6C-22 38 21 39 24 -15','M-14 -6C-29 52 28 59 24 -15']){
        path(d,'none','#232a49',8);
        path(d,'none','#cdd9f0',5);
        g.append(svg('path',{d,fill:'none',stroke:'#fff','stroke-width':5,'stroke-dasharray':'3 7'}));
      }
      path('M3 31L14 43L3 63L-8 43Z','#76dcff','#2b3151',4);
      path('M3 36L3 53L-4 43Z','#fff','none');
      for(const [cx,cy] of [[-14,-6],[24,-15]])g.append(svg('circle',{cx,cy,r:7,fill:'#fff',stroke:'#303956','stroke-width':3}));
      return g;
    }
    g.append(svg('circle',{r:10,fill:kind===1?'#ffdb61':'#65dbe1',stroke:'#683333','stroke-width':4}),
      svg('circle',{cx:-3,cy:-4,r:4,fill:'#fff'}));
    return g;
  }
  function ears(group,id,i,svg,decoration,onRight){
    if(!fur[i]||!i)return;
    const [x,y,r,b]=tips[id]||[126,50,393,50];
    const pair=svg('g',{'data-ears':i});
    const width=Math.min(143,Math.max(116,(r-x)*.55));
    for(const [px,py,sign] of [[x,y,1],[r,b,-1]]){
      pair.append(svg('image',{href:asset('ear'+i),width,height:width*.96,preserveAspectRatio:'none',
        transform:'translate('+px+' '+(py-17)+') scale('+sign+' 1) translate('+(-width*.15)+' 0)'}));
    }
    group.append(pair);
    if(decoration){
      const jewelry=svg('g',{'data-ear-charm':i});
      const cx=onRight?r-width*.09:x+width*.09;
      jewelry.append(charm(svg,decoration,cx,(onRight?b:y)+width*.30,1.04));
      return jewelry;
    }
  }
  function charmIcon(i,svg){
    const badge=svg('svg',{viewBox:'-40 -24 80 92','aria-hidden':'true'});
    badge.append(charm(svg,i,0,0));
    return badge;
  }
  function icon(i,svg,decoration){
    const icon=svg('svg',{viewBox:'0 0 176 122','aria-hidden':'true'});
    for(const [name,x,y,width,height] of [['ear',2,14,86,89],['tail',89,2,85,118]])
      icon.append(svg('image',{href:asset(name+i),x,y,width,height}));
    if(decoration)icon.append(charm(svg,decoration,22,52,.64),charm(svg,decoration,134,26,.6));
    return icon;
  }
  function hideTail(node,d,x,y,svg){
    if(!d)return;
    const key='tail-cut-'+(++serial);
    if(node.tagName==='g'){
      // Allow for the anti-aliased ink outside the traced fur. Otherwise
      // the old tail leaves a dotted outline when a new tail is worn.
      const mask=svg('mask',{id:key,maskUnits:'userSpaceOnUse',x:0,y:0,width:360,height:460});
      mask.append(svg('rect',{width:360,height:460,fill:'white'}),
        svg('path',{d,fill:'black',stroke:'black','stroke-width':6,'stroke-linejoin':'round'}));
      node.before(mask);
      node.setAttribute('mask','url(#'+key+')');
      return;
    }
    const clip=svg('clipPath',{id:key});
    clip.append(svg('path',{d:'M-10 -10H1800V1800H-10Z '+d,transform:'translate('+x+' '+y+')','clip-rule':'evenodd'}));
    const wrap=svg('g',{'clip-path':'url(#'+key+')'});
    node.replaceWith(clip,wrap);
    wrap.append(node);
  }
  function tail(view,i,anchor,bottom,right,seated,svg,decoration){
    const size=seated?176:164;
    const h=Math.min(225,(bottom-anchor)*(seated ? .5 : .45));
    const y=anchor+(bottom-anchor)*.14;
    const x=seated?222:207;
    const tail=svg('g',{'data-tail-set':i,
      transform:'translate('+(right?520-x:x)+' '+y+') scale('+(right?1:-1)+' 1) skewX('+(seated?-9:-17)+')'});
    tail.append(svg('image',{href:asset('tail'+i),width:size,height:h,preserveAspectRatio:'none'}));
    if(decoration)tail.append(charm(svg,decoration,size*.56,h*.19,1.02));
    view.insertBefore(tail,view.querySelector('[data-body]'));
  }
  window.Salon={prepareCut,tail,hideTail,boyCuts,girlCuts,fur,palette,baseStyle,asset,style,tint,streaks,ears,icon,charmIcon};
})();
