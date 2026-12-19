// The catalogue is also the save validator. Values are stable, one-based item IDs.
(() => {
  'use strict';
  const words=s=>s.split(' '),list=(forms,shades)=>shades.flatMap(c=>forms.map(f=>c+'・'+f));
  const eyes=words('空色 瑠璃 海 松葉 若草 ミント 蜂蜜 琥珀 栗色 黒曜 銀 雪 桃 つつじ 苺 藤 菫 夜空 夕焼け 金');
  const colors=words('#4dbbfb #4055d4 #119bb7 #107866 #84bd30 #45d5b1 #f3a534 #ae6029 #8a4430 #333140 #94a7b7 #badaee #ff9fb8 #e44198 #d42b4e #a58be6 #7242bc #384779 #f36329 #f6c622');
  const iris=words('星 ハート 猫目 三日月 宝石 クロス 花 音符 雪 雫 光輪 太陽 蝶 稲妻 きらめき');
  const moods=words('にっこり 照れ 笑顔 ウインク いたずら 驚き すやすや 考え中 うるうる 拍手 満点 得意げ 口笛 しょんぼり ときめき ひらめき ごきげん まぶしい 照れ笑い おやすみ');
  const jewelry=words('星 雫 月 ハート ダイヤ 羽 花 蝶 音符 リング'),metals=words('金 銀 ローズ');
  const hats=words('キャップ ニット帽 ベレー 麦わら 王冠 ヘッドホン 魔女帽 バケット 紳士帽 レース');
  const backs=words('天使 悪魔 アゲハ 妖精 不死鳥 リュック ギター ベース バイオリン 旅の鞄');
  const shoes=words('ハイカット 編み上げ ローファー ランニング バレエ ローカット 登山靴 羽靴 厚底 草履');
  const earrings=list(jewelry,metals),tone=words('原色 海辺 黄昏 森 夜明け');
  const catalog={
    eye:['瞳の色',eyes],odd:['オッドアイ・画面右',eyes],iris:['瞳の模様',iris],mood:['表情',moods],
    left:['ピアス・画面左',earrings],right:['ピアス・画面右',earrings],neck:['ネックレス',earrings],
    hat:['帽子・ヘッドホン',list(hats,tone.slice(0,4))],shoe:['靴',list(shoes,tone)],back:['背中',list(backs,tone.slice(0,3))],
    aura:['オーラ',words('炎 雪 月光 潮風 稲妻 桜 木の葉 星屑 シャボン 音の波 太陽 星雲 風花 虹色 蛍 蝶 羽根 ハート 宝石 白夜')],
    print:['服の柄',words('チェック 迷彩 グラフィティ 水玉 ストライプ 夜空 花柄 稲妻 アーガイル 千鳥格子')]
  };
  const keys=Object.keys(catalog),fill=['#ffe08a','#d8ecff','#ff779e'];
  const colorsForReward=Array.from({length:30},(_,i)=>[i%3===0?'hat':i%3===1?'back':'shoe',i%3===1?21+Math.floor(i/3):i%3===0?31+Math.floor(i/3):41+Math.floor(i/3)]);
  function reward(n){const [k,i]=colorsForReward[(n-1)%30];return catalog[k][1][i-1]+'（小物）';}
  function need(state,id,key,i){
    if(!i)return '';
    const c=state.club||{};
    const index=colorsForReward.findIndex(([k,n])=>k===key&&n===i);
    if(index>=0&&c.keysUsed>=index+1)return '';
    if(key==='mood'&&i>=15){
      const bond=state.campus?.bonds?.[id]||0,target=(i-14)*5;
      return bond>=target?'':'親密度 '+target;
    }
    if((key==='left'||key==='right')&&i===30&&c.births?.[id])return '';
    if(key==='neck'&&i>=21&&c.gifts?.[id]>=i-20)return '';
    if(key==='aura'&&i>=12&&Object.keys(c.rescued||{}).length>=(i-11)*2)return '';
    const goal=Math.ceil((i-1)*30/catalog[key][1].length)+1;
    return StudyProgress.experienceLevelView(state.experienceTotal||0).level>=goal?'':'Lv.'+goal;
  }
  function describe(state,id,key,i){
    const lock=need(state,id,key,i),n=Number(lock.split(/[. ]/).at(-1));
    const now=lock.startsWith('Lv')?StudyProgress.experienceLevelView(state.experienceTotal||0).level:state.campus?.bonds?.[id]||0;
    const index=colorsForReward.findIndex(([k,v])=>k===key&&v===i);
    let help=lock.startsWith('Lv')?'勉強で経験値を集めよう。':'このキャラと勉強しよう。正解で＋1、完走で＋2。';
    if(index>=0)help+=' または宝箱を'+(index+1)+'個開けよう。';
    if(key==='aura'&&i>=12)help+=' または苦手を'+((i-11)*2)+'問克服。';
    if(key==='neck'&&i>=21)help+=' または相棒の贈り物を'+(i-20)+'個受け取ろう。';
    if(['left','right'].includes(key)&&i===30)help+=' または相棒の誕生日をお祝い。';
    return [lock,now,n,'',help];
  }
  function sanitize(s,id,obj){
    const selected={};
    if(obj)for(const k of keys){
      const n=obj[k];
      if(Number.isInteger(n)&&n>0&&n<=catalog[k][1].length&&!need(s,id,k,n))selected[k]=n;
    }
    return selected;
  }
  let serial=0;
  const glyphs=words('★ ♥ ◆ ☾ ♦ ✚ ✿ ♪ ❄ ♦ ◎ ☀ 🦋 ϟ ✦');
  const spark=words('✷ ❄ ☾ ◌ ϟ ✿ ❧ ✦ ○ ♪ ☀ ✧ ❅ ◇ • ✿ ❦ ♥ ♦ ✴');
  function symbol(svg,mark,x,y,size,color,edge='#462740'){
    const t=svg('text',{x,y,'text-anchor':'middle','font-family':'Segoe UI Symbol, sans-serif','font-size':size,fill:color,
      stroke:edge,'stroke-width':size*.075,'paint-order':'stroke','stroke-linejoin':'round'});
    t.textContent=mark;return t;
  }
  function gem(svg,i,x,y,size,chain){
    const g=svg('g',{transform:'translate('+x+' '+y+') scale('+size+')'});
    const metal=fill[Math.floor((i-1)/10)];
    const d=chain?'M-51 -22Q0 67 51 -22':'M0 -16V19';
    for(const [stroke,w] of [['#4d3243',7],[metal,4]])g.append(svg('path',{d,fill:'none',stroke,'stroke-width':w}));
    g.append(svg('circle',{cx:0,cy:chain?22:-12,r:7,fill:metal,stroke:'#66515b','stroke-width':2}),
      symbol(svg,words('★ ♦ ☾ ♥ ◈ ❧ ✿ ❖ ♪ ◎')[(i-1)%10],0,chain?52:41,42,metal));
    return g;
  }
  function gear(svg,index,tone,x,y,width,height){
    const image=svg('image',{href:'home/town/gear'+index+'.webp',x,y,width,height,preserveAspectRatio:'none'});
    if(tone){
      const key='gear-tint-'+(++serial),filter=svg('filter',{id:key,'color-interpolation-filters':'sRGB'});
      const rgb=[[0,0,0],[.17,.53,.9],[.92,.24,.44],[.2,.75,.49],[.69,.24,.89]][tone];
      filter.append(svg('feColorMatrix',{type:'saturate',values:.36}),svg('feColorMatrix',{values:rgb.map((v,j)=>[0,1,2].map(k=>j===k?.65:0).join(' ')+' 0 '+(v*.34)).join(' ')+' 0 0 0 1 0'}));
      image.setAttribute('filter','url(#'+key+')');
      const wrap=svg('g');wrap.append(filter,image);return wrap;
    }
    return image;
  }
  // Radii, then left/right centre corrections, in units of 1/90 of the
  // distance between the eyes. Short irises end at the lower eyelid.
  const irisFits={
    cat:[16.5,22],girl:[17.5,19,1,1,-1,0],luna:[18,18,0,0,-1,-2],
    iris:[16,16,4,0,0,-1],michelle:[17,17,0,0,0,-1],celine:[16,17],
    rio:[16,16,-1,0],noir:[16,16],etoile:[16,16],arca:[16,16],
    shion:[15,15,1,-1,0,1],leo:[16,13,0,1,0,0],kyle:[15,12,0,0,1,-1],
    yuto:[15.5,14,0,1,0,0],ryu:[15,14,-1,0,-1,0],gai:[15,12,-1,1,0,1],
    ren:[15,12,1,1,0,1],sora:[15,12,1,1,1,1],yulios:[15,13,0,0,0,0],
    takuya:[18,15,1,1,1,1],minato:[19,21,-1,0,0,-1],yozora:[18,20,-1,1,1,0]
  };
  // Recolour the painted iris. Only sample a pupil-sized area of the atlas,
  // preserving the lashes, bright reflections and the pupil underneath.
  function paintIris(svg,cell,id,side,cx,cy,angle,unit,n,pattern){
    const [rx,ry,x0=0,y0=0,x1=0,y1=0]=irisFits[id]||[19,20];
    const key='iris-'+(++serial);
    const shift='translate('+cx+' '+cy+') rotate('+angle+') scale('+unit+
      ') translate('+(side?x1:x0)+' '+(side?y1:y0)+')';
    const cut=svg('clipPath',{id:key+'-cut'});
    cut.append(svg('ellipse',{rx,ry,transform:shift}));
    const g=svg('g',{'data-iris':n||0,'data-eye':side?'right':'left','clip-path':'url(#'+cut.id+')'});
    cell.append(cut,g);
    if(n){
      const source=cell.querySelector('image');
      if(!source.id)source.id=key+'-source';
      const pad=29*unit;
      const filter=svg('filter',{id:key,filterUnits:'userSpaceOnUse',
        x:cx-pad,y:cy-pad,width:2*pad,height:2*pad,'color-interpolation-filters':'sRGB'});
      filter.append(svg('feColorMatrix',{type:'saturate',values:0}));
      const ramp=svg('feComponentTransfer');
      for(const [i,v] of colors[n-1].slice(1).match(/../g).entries()){
        const t=parseInt(v,16)/255;
        const steps=[.035,.09+t*.12,t*.73,t,.34+.66*t,.68+.32*t,1];
        ramp.append(svg('feFunc'+'RGB'[i],{type:'table',tableValues:steps.join(' ')}));
      }
      filter.append(ramp);
      g.append(filter,svg('use',{href:'#'+source.id,filter:'url(#'+key+')'}));
    }
    if(pattern){
      const mark=svg('g',{transform:shift+' scale('+(rx/17)+' '+(ry/19)+')'});
      if(pattern===3){
        mark.append(svg('path',{d:'M0 -15 Q7 -2 0 14 Q-7 -2 0 -15Z',fill:'#241932'}));
      }else{
        mark.append(symbol(svg,glyphs[pattern-1],0,7,18,'#fff6cb'));
      }
      mark.append(svg('circle',{cx:-7,cy:-8,r:2.9,fill:'white'}));
      g.append(mark);
    }
  }
  function face(group,id,style,e={},svg){
    const cell=group.querySelector('clipPath rect')?.closest('g'),m=window.faceLandmarks(id,style);
    if(!m||!cell)return;
    const [,,,,angle,lx,ly,rx,ry]=m;
    const unit=(rx-lx)/90;
    const mood=e.mood;
    const moodsMap=['','thumb','thumb','happy','wink','wink','idea','sleep','idea','sad','clap','cup','thumb','idea','sad','happy','star','happy','clap','wink','sleep'];
    if(mood)applyFaceMood(group,id,style,moodsMap[mood],svg);
    const closed=[7,9,10,14,18,20].includes(mood);
    const blink=svg('g',{'class':'hl-blink',opacity:0});
    for(const [cx,cy,side] of [[lx,ly,0],[rx,ry,1]]){
      if([2,5,9,12,15,19].includes(mood))cell.append(svg('ellipse',{cx,cy:cy+29*unit,rx:16*unit,ry:6*unit,fill:'#ff809d',opacity:.6}));
      if(closed||FaceEyes.alreadyShut(id,side)||([4,5,19].includes(mood)&&FaceEyes.winkSide(id,side)))continue;
      const shift='translate('+cx+' '+cy+') rotate('+angle+') scale('+unit+')';
      const n=side&&e.odd?e.odd:e.eye;
      if(n||e.iris)paintIris(svg,cell,id,side,cx,cy,angle,unit,n,e.iris);
      blink.append(FaceEyes.lid(svg,id,side,shift,'blink',style));
    }
    if(blink.childElementCount){
      // Offset performers' blinks even when the stage is drawn in a single frame.
      const beat=Festival.bio(id).beat;
      blink.style.setProperty('--blink-period',(4.2+beat*.31)+'s');
      blink.style.setProperty('--blink-start',(beat*.24)+'s');
      cell.append(blink);
    }
    if(mood&&mood!==1&&mood!==3&&mood!==4&&mood!==10&&mood!==11){
      const mark=['','','♡','','','★','!','z','?','…','','','✦','♪','…','♥','✧','♫','☀','♡','Z'][mood];
      group.append(symbol(svg,mark,438,177,55,mood%2?'#fc7392':'#ffd25c'));
    }
    for(const [k,cx] of [['left',121],['right',399]])if(e[k])group.append(gem(svg,e[k],cx,296,1,false));
    if(e.hat){
      const f=(e.hat-1)%10,color=Math.floor((e.hat-1)/10);
      const [width,height,top]=[[335,162,29],[329,182,14],[335,162,21],[443,174,27],[166,116,14],[467,242,28],[362,202,7],[366,179,26],[278,181,12],[355,208,19]][f];
      group.append(gear(svg,f,color,260-width/2,top,width,height));
    }
  }
  // Place each shoe by its sole in the same coordinate system as the leg.
  // Do this before folding a seated costume or scaling it for a portrait.
  function shoePair(svg,index,feet){
    const pair=svg('g',{'data-shoes':index});
    const n=(index-1)%10,tone=Math.floor((index-1)/10);
    const ratio=[.91,1.08,.71,.75,.67,.73,.93,.94,.88,.99][n];
    feet.forEach(([x,y,w,angle=0],i)=>{
      const h=w*ratio;
      const foot=svg('g',{transform:'translate('+x+' '+y+') rotate('+angle+') scale('+(i?-1:1)+' 1)'});
      foot.append(gear(svg,15+n,tone,-w/2,-h,w,h));
      pair.append(foot);
    });
    return pair;
  }
  function body(view,id,p,pose,y,large,svg){
    const e=p.extra||{},sit=pose==='read'||pose==='sit';
    const skill=Festival.combination(p),stage=p.evolution||0;
    view.dataset.motion=Festival.bio(id).beat;
    view.style.setProperty('--beat',(2.9+Festival.bio(id).beat*.18)+'s');
    view.style.setProperty('--lean',(Festival.bio(id).beat%2?-1:1)*(1+Festival.bio(id).beat*.45)+'deg');
    const head=view.querySelector('[data-head]');
    const bottom=large?925:695,scale=(bottom-y)/427;
    const behind=el=>view.insertBefore(el,view.querySelector('[data-tail-set],[data-body]'));
    if(e.back){
      const n=(e.back-1)%10,color=Math.floor((e.back-1)/10);
      const back=svg('g',{'data-back':e.back});
      if(n<5)back.append(gear(svg,10+n,color,3,y-57,514,265));
      else if(n===5||n===9){
        const bg=['#f98749','#58c9c7','#d78bdb'][color];
        for(const side of [-1,1]){
          const g=svg('g',{transform:'translate('+(260+side*131)+' '+(y+92)+') rotate('+(side*13)+')',stroke:'#583344','stroke-width':5});
          g.append(svg('rect',{x:-66,y:-84,width:132,height:210,rx:27,fill:bg}),svg('rect',{x:-50,y:16,width:100,height:94,rx:15,fill:n===9?'#865952':'#fff2ca'}),
            svg('path',{d:'M-42 38H42',stroke:'#5e403f'}),symbol(svg,n===5?'★':'✦',0,85,45,'#ffe89a'));back.append(g);
        }
      }else{
        const g=svg('g',{transform:'translate(154 '+(y+220)+') rotate('+(n===6?40:n===7?33:45)+')',stroke:'#352536','stroke-width':5});
        g.append(svg('path',{d:'M-15 -217L-30 -251L-20 -300H23L30 -244L14 -214V0H-15Z',fill:'#925a38'}),
          svg('path',{d:n===7?'M-55 -88Q-20 -32 40 -80L58 2Q132 101 0 102Q-125 103 -65 0Z':'M-2 -66C66 -120 92 -60 55 -6C181 145 -163 148 -53 -4C-110 -78 -56 -106 -2 -66Z',fill:['#d43d4c','#456bd3','#fda03c'][(color+n)%3]}),
          svg('circle',{r:n===8?16:29,fill:'#362d44'}));
        for(let j=-8;j<10;j+=6)g.append(svg('path',{d:'M'+j+' -255V45',stroke:'#ffe7b2','stroke-width':2}));
        back.append(g);
      }
      behind(back);
    }
    if(e.print){
      const key='fabric-'+(++serial),pat=svg('pattern',{id:key,width:44,height:44,patternUnits:'userSpaceOnUse'});
      const paths=['M4 0V44M0 9H44 M28 0V44M0 25H44','M0 0L23 2L18 15L32 32L10 40L0 29Z','M1 20L14 4L6 39L41 5L25 38','M13 10h1 M35 33h1','M-4 4L5 -4M-3 43L44 -4M37 47L48 36','M21 3L26 15L40 16L29 25L33 39L21 31L7 40L12 24L1 14L16 15Z','M22 22Q4 -4 23 3Q42 0 23 22Q52 7 39 30Q33 40 23 22Q32 49 13 41Q-3 34 22 22Q-4 35 3 13Q10 1 22 22','M28 2L8 25H20L14 43L38 17H25Z','M22 0L0 22L22 44L44 22Z','M0 0H11L24 13V0L44 22H29L44 37V44L22 27V44L0 22H16Z'];
      pat.append(svg('path',{d:paths[e.print-1],stroke:'#fff0c3','stroke-width':e.print===4?10:4,'stroke-linecap':'round',fill:[2,5,8].includes(e.print)?'#30254088':'none'}));
      const costume=view.querySelector('[data-costume]');
      const g=svg('g',{'data-print':e.print,transform:costume?'translate(180 13)':
        'translate(260 '+y+') scale('+Math.min(scale,1.16)+')'});
      // A narrow chest panel leaves the arms, the collar and the book clear.
      const cut=costume?'M-37 33Q0 56 37 33L42 123Q0 130 -42 123Z':
        sit?'M-63 34Q0 62 63 34L59 89Q0 105 -59 89Z':
        'M-69 36Q0 80 69 36L69 161Q0 178 -69 161Z';
      g.append(pat,svg('path',{d:cut,fill:'url(#'+key+')',opacity:.39}));
      if(costume){
        const fabric=view.querySelector('defs [data-tail]');
        const mask=svg('mask',{id:key+'-ink','mask-type':'alpha',maskUnits:'userSpaceOnUse',x:0,y:0,width:360,height:460});
        mask.append(svg('use',{href:'#'+fabric.firstChild.id}));
        const panel=svg('g',{mask:'url(#'+mask.id+')'});
        panel.append(g);fabric.before(mask);fabric.append(panel);
      }else view.insertBefore(g,head);
    }
    if(e.neck)view.insertBefore(gem(svg,e.neck,260,y+43,Math.min(scale,1.18),true),head);
    if(stage){
      const medal=svg('g',{'data-evolution':stage});
      for(let j=0;j<stage;j++)medal.append(symbol(svg,'★',207+j*18,y+84,23,'#ffcf38'));
      if(stage>=2)medal.append(svg('path',{d:'M180 '+(y+59)+'q22 67 66 33',fill:'none',stroke:'#ffd066','stroke-width':4,'stroke-dasharray':'6 3'}));
      view.insertBefore(medal,head);
    }
    const aura=e.aura||(skill>=0?Festival.combos[skill][2]:0)||(stage>=3?8:0);
    if(aura){
      const g=svg('g',{'data-aura':aura,'class':'hl-aura'});
      for(let n=0;n<10;n++)g.append(symbol(svg,spark[aura-1],(n%2?466:51)+(n%3-1)*16,105+n*57,25+n%4*5,
        skill>=0?colors[(skill*3)%20]:colors[(aura*7)%20],'#fff9ce'));
      behind(g);
    }
    // Animate a neutral wrapper. Changing transform-origin on an atlas transform displaces the crop.
    for(const [selector,cls] of [['[data-head]','hl-head'],['[data-tail-set]','hl-tail'],['[data-ears] image','hl-ear']]){
      for(const part of view.querySelectorAll(selector)){
        const layer=svg('g',{class:cls});
        // The clipped portrait occupies only a small part of the source atlas.
        // Pin the animation to the same translation used by joinHead().
        if(cls==='hl-head'){
          const {e,f}=part.transform.baseVal.getItem(0).matrix;
          layer.style.transformOrigin=e+'px '+f+'px';
        }
        part.replaceWith(layer);layer.append(part);
      }
    }
  }
  window.Boutique={catalog,keys,colors,need,describe,sanitize,reward,body,face,shoes:shoePair};
})();
