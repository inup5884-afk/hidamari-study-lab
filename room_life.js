(() => {
  'use strict';
  const names={cat:'ソル',girl:'セレナ',luna:'ルナ',...Object.fromEntries((window.FriendRoster||[]).map(f=>[f.id,f.name]))};
  // The speaker offers a tip in their own voice, and suggests a name for the flower.
  const voices={
    cat:    ['解けないとき、どうしてる？','ぼくは問題を声に出すよ。読み飛ばしたところに気づくんだ。','ぽかぽか。ここ、日なたでお昼寝したくなるでしょ？'],
    girl:   ['ねえ、苦手な問題に出会ったら？','大事な言葉に丸をつけるの。答えのヒントが見えてくるよ。','リボンちゃん。おそろいのリボンを結んであげたいな。'],
    luna:   ['むずかしい問題に当たったときのコツ、教えて！','まず深呼吸！ それから、一番わかるところを探すよ。','ソレイユ！ 太陽みたいに、ぱっと明るい名前がいいな。'],
    iris:   ['難問に出会ったときの作戦、聞かせて。','わかったことと、聞かれていること。二つに分けて書いてみて。','宵月。夕方の月みたいに、見つけるとうれしいから。'],
    michelle:['えっと…答えが浮かばないとき、どうしてる？','教科書の似た例を探すの。お気に入りのしおりが大活躍だよ。','しおりちゃん。今日のページに、はさんでおきたい思い出だね。'],
    rio:    ['手ごわい相手だ！ 解けないときはどうする？','一回立って、ぐーっと伸び！ 戻って解くと意外といけるよ。','ダッシュ！ 明日にはぐーんと背が伸びそう！'],
    celine: ['難しい問題のとき、何から始めますの？','まずは手元の紙に図を描きますわ。小さな絵でも十分です。','ベル。風に揺れたら、鈴の音がしそうでしょう？'],
    noir:   ['引っかけ問題に強くなる秘密、ある？','「正しくないもの」に線を引くの。ふふ、もうだまされないよ。','しっぽ。呼ぶたびに、ふたりとも振り向いちゃうね。'],
    shion:  ['手が止まったときの対処法を教えて。','解いた手順を一行ずつ確認する。途中までは合っていることも多いよ。','あした。明日もここで会おう、という約束をこめて。'],
    etoile: ['ピンチ！ 解けない問題、どうやって乗り切る？','答えを見たあと、今度は自分の言葉で説明してみるよ！','きらり！ わたしたちの小さなスターだね。'],
    fiona:  ['何度も同じところで迷ったら、どうする？','ちょっと休んでから、間違えたところだけ丁寧に読み直すの。','こもれび。葉っぱの影まで、かわいく見えそう。'],
    arca:   ['難問の攻略法、何か発見した？','選択肢を一つずつ試すの。合わない理由も立派な発見だよ。','コスモ。小さな種の中に、宇宙が入ってるかも！'],
    leo:    ['手ごわい問題、どう攻める？','最初の一行だけやってみる！ 動き出したら次の手が見えるぞ。','サニー！ 朝いちばんに元気をくれそうだ！'],
    kyle:   ['解き方が見えないとき、何を試す？','条件を一つずつ短く書く。それだけで道筋が見えることもある。','しずく。葉先に光る一滴って、きれいだろ。'],
    yuto:   ['難しい問題を解くときの工夫、ある？','前に解いた問題と並べて、違うところを探すんだ。','ふみ。ノートに成長の記録をつけていきたいね。'],
    haru:   ['考えがぐるぐるしちゃうとき、どうしてる？','聞かれてることを、ひと言にしてみるよ。ついでに節をつけたりね。','ドレミ！ 水やりの歌も作ってみようかな。'],
    ryu:    ['答えが遠いとき、どこを見る？','問題の最後。何を答えればいいか、そこから逆にたどるよ。','なぎ。隣にいると、心が静かになる。'],
    aqua:   ['難問に効く、とっておきのコツってある？','一度ノートを閉じて、覚えていることを紙に書き出すんだ。','ラムネ。光が当たると、瓶のビー玉みたいに輝くよ。'],
    gai:    ['歯が立たない問題、どうする？','思い切ってヒントを見る。次はヒントなしで勝負だ！','ほのお。小さくても、ちゃんと力があるだろ。'],
    sora:   ['考えがまとまらないとき、どうしてる？','窓の外を見て、ゆっくり息を吐くよ。それからもう一度読むんだ。','わたぐも。のんびり大きくなってほしいな。'],
    ren:    ['解けない問題があったら、どう調べる？','簡単な例で試してみる。数字を小さくすると、仕組みがわかるよ。','ルーペ。毎日ちょっとずつ変わるところを観察したいな。'],
    yulios: ['難しい一問を前にしたら、君ならどうする？','人に教えるつもりで解いてみる。説明に詰まったところが鍵だよ。','クラウン。毎日頑張っている君に、花の冠を贈りたい。']
  };
  // Owners and guests can swap places. Dialogue keeps its original speaker order.
  const pairs=[
    {first:'cat',second:'leo',
      scene:'homework',title:'ふたりの宿題',
      alt:'ソルとレオがノートを広げて図形の問題を解く様子',
      lines:[['cat','ここに一本、線を引くとどうなる？'],['leo','あっ、同じ三角形が二つだ！ 次はぼくが説明するね。']]
    },
    {first:'girl',second:'luna',
      scene:'tea',title:'肉球クッキーのお茶会',
      alt:'ルナとセレナがお茶と肉球クッキーでひと休みする様子',
      lines:[['luna','最後の肉球クッキー、半分こしよっか。'],['girl','うん。次は私が焼いてくるね。今度はお花の形で！']]
    },
    {first:'cat',second:'girl',
      scene:'rainbow',title:'虹の向こうへ',
      alt:'雨上がりの教室でソルとセレナが折り鶴と窓の外の虹を眺める様子',
      lines:[['girl','窓に折り鶴をかざしてみて。ほら、虹の上を飛んでる！'],['cat','ほんとだ！ ぼくも一羽折るよ。一緒に飛ばそう。']]
    },
    {first:'michelle',second:'yuto',
      scene:'library',title:'青い花のしおり',
      alt:'ミシェルとユウトが図書室の古い本に青い押し花を見つけた様子',
      lines:[['michelle','あっ、この古い本に青い押し花が…。誰がはさんだのかな。'],['yuto','このページ、主人公が花束を渡す場面だ。ここが好きだったのかもね。']]
    },
    {first:'etoile',second:'haru',
      scene:'radio',title:'マイクの向こうへ',
      alt:'エトワールとハルがマイクの前で校内放送をする様子',
      lines:[['haru','校内放送におたよりです。「初めての放送、緊張してますか？」'],['etoile','はいっ！ さっきから、しっぽがマイクに当たってます！']]
    },
    {first:'iris',second:'arca',
      scene:'stars',title:'望遠鏡の外で',
      alt:'アイリスとアルカが屋上で望遠鏡のそばから流れ星を見上げる様子',
      lines:[['arca','望遠鏡をのぞいてたら、また流れ星を見逃しちゃった！'],['iris','少し空を見上げていよう。…ほら、今度はふたりで見えたね。']]
    },
    {first:'rio',second:'gai',
      scene:'flight',title:'赤い翼の勝負',
      alt:'リオとガイが校庭で赤い紙飛行機の飛距離を競う様子',
      lines:[['rio','赤い紙飛行機、白線を越えたよ！ どっちが遠くまで飛んだ？'],['gai','くっ、しっぽ一本分の差でリオの勝ちだ。もう一回！']]
    },
    {first:'celine',second:'aqua',
      scene:'cakes',title:'いちごの特等席',
      alt:'セリーヌとアクアが調理室でいちごのショートケーキを作る様子',
      lines:[['celine','一番大きないちごは、どのケーキにのせましょう？'],['aqua','縦に半分に切ってみようよ。ほら、おそろいのハートがふたつ。']]
    },
    {first:'noir',second:'ryu',
      scene:'secret',title:'地図に隠れた鍵',
      alt:'ノワールとリュウが虫眼鏡で宝の地図と真鍮の鍵を調べる様子',
      lines:[['noir','虫眼鏡、貸して。宝の地図に小さなギザギザがあるよ。'],['ryu','この真鍮の鍵とぴったり重なる。…持ち手の穴から見えるのは、図書室だ。']]
    },
    {first:'shion',second:'yulios',
      scene:'festival',title:'文化祭の前日',
      alt:'シオンとユリオスが文化祭に向けて旗を飾る様子',
      lines:[['shion','最後の旗だけ、まだ真っ白だ。何を描こう。'],['yulios','準備を手伝ってくれたみんなの名前を書こう。最初は君からだよ、シオン。']]
    },
    {first:'fiona',second:'sora',
      scene:'garden',title:'温室のねむり姫',
      alt:'フィオナとソラが温室のかごで眠る白い子猫を見守る様子',
      lines:[['fiona','しーっ。お花を摘むかごで、白い子猫がお昼寝してるの。'],['sora','じゃあ、今日は花を摘むのはお休み。ぼくたちもここで日なたぼっこしよう。']]
    },
    {first:'kyle',second:'ren',
      scene:'clock',title:'動き出した時計',
      alt:'カイルとレンが機械式時計の小さな歯車を修理する様子',
      lines:[['ren','この歯車、裏表が逆だったんだ。そっと戻して…どう？'],['kyle','聞こえる。カチ、カチ…。この音、ずいぶん久しぶりだな。']]
    }
  ];
  function pairFor(a,b){
    return pairs.find(({first,second})=>(first===a&&second===b)||(first===b&&second===a));
  }
  const stages=[[0,'たね'],[3,'ふたば'],[12,'若葉'],[30,'つぼみ'],[60,'開花'],[100,'満開']];
  function growth(total){
    let stage=0;
    while(stages[stage+1]&&total>=stages[stage+1][0])stage++;
    return stage;
  }
  function svg(tag,attrs={}){
    const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
    return el;
  }

  let sequence=0;
  // A small glazed cat pot. The same paths are used on the floor and in the growth panel.
  function plant(stage){
    const id='life-pot-'+(++sequence);
    const g=svg('g',{'data-life-pot':stage,'stroke-linejoin':'round','stroke-linecap':'round','aria-hidden':'true'});
    const gradient=(name,colors,vertical=false)=>{
      const def=svg('linearGradient',{id:id+name,x1:0,y1:0,x2:vertical?0:1,y2:vertical?1:0});
      colors.forEach((color,i)=>def.append(svg('stop',{offset:i/(colors.length-1),'stop-color':color})));
      g.append(def);
      return 'url(#'+def.id+')';
    };
    const ceramic=gradient('glaze',['#dfa477','#fff4d6','#fffef3','#ffe4bf','#e0a06b']);
    const soil=gradient('soil',['#663d2e','#b36d45'],true);
    const leaf=gradient('leaf',['#cae987','#60b75c','#2d8c5b'],true);
    const rim=gradient('rim',['#ffaf69','#ffe3a3','#ffc674','#ea8551']);
    const amber=gradient('amber',['#fff6a2','#ffb544','#f48527'],true);
    const petals=[
      gradient('peach',['#fffdec','#ffb8a4','#f36e77'],true),
      gradient('sun',['#fffdeb','#fff397','#ffb442'],true),
      gradient('rose',['#fff0fd','#ffb1d2','#d2588e'],true)
    ];
    function path(d,fill,stroke='none',width=1.8,parent=g){
      parent.append(svg('path',{d,fill,stroke,'stroke-width':width}));
    }
    function bud(x,y,scale,angle,open,variant){
      const bloom=svg('g',{transform:'translate('+x+' '+y+') rotate('+angle+') scale('+scale+')'});
      g.append(bloom);
      if(!open){
        path('M0 18C-23 10 -12 -12 0 -14C12 -10 20 9 0 18Z',petals[variant],'#bd5858',2,bloom);
        path('M0 19Q-14 13 -14 1Q-3 5 0 12Q7 3 14 3Q12 16 0 19Z',leaf,'#468040',2,bloom);
        path('M-6 -4L-4 -7','none','#fff9cf',3,bloom);
        return;
      }
      for(let i=0;i<8;i++){
        const petal=svg('g',{transform:'rotate('+45*i+')'});
        path('M0 -3C-18 -16 -7 -31 0 -25C8 -30 17 -16 0 -3Z',petals[variant],'#c56858',1.5,petal);
        path('M0 -8L-1 -15','none','#ee8a70',1.2,petal);
        bloom.append(petal);
      }
      bloom.append(svg('circle',{r:10,fill:amber,stroke:'#c26537','stroke-width':2}),
        svg('ellipse',{cx:-3,cy:-4,rx:3,ry:2,fill:'#fffadc'}));
    }
    g.append(svg('ellipse',{cx:69,cy:161,rx:47,ry:8,fill:'#6b321e',opacity:.24}));
    path('M22 111Q25 163 47 163Q65 168 86 163Q105 161 108 111Z',ceramic,'#96553f',2.4);
    path('M23 112Q21 95 28 94L44 105Q65 101 86 105L102 94Q108 94 107 111Z',ceramic,'#96553f',2);
    g.append(svg('ellipse',{cx:65,cy:111,rx:44,ry:10,fill:rim,stroke:'#9e583c','stroke-width':2.2}),
      svg('ellipse',{cx:65,cy:110,rx:39,ry:6.3,fill:soil}));
    path('M23 112Q62 124 107 112Q107 125 92 125Q44 131 25 122Z',rim,'#a96c4d',1.8);
    path('M36 119Q50 123 68 122','none','#fff3d3',2.5);
    for(const x of [48,82])g.append(svg('ellipse',{cx:x,cy:139,rx:3,ry:4,fill:'#664032'}),
      svg('ellipse',{cx:x<60?40:90,cy:144,rx:5.5,ry:2.9,fill:'#ffac98'}));
    path('M62 142Q65 140 68 142L65 145Z','#b16257','#875042',1.2);
    path('M65 145Q61 151 56 146M65 145Q69 151 74 146','none','#794232',2);
    if(!stage){
      path('M58 111Q56 102 67 102Q77 112 58 111Z',amber,'#955230');
      return g;
    }
    const stem=stage===1?'M64 111Q69 97 63 85':stage===2?'M64 111Q58 94 66 62':'M64 111Q54 84 65 35';
    const twig=(d)=>{path(d,'none','#397344',5);path(d,'none','#93c956',2)};
    twig(stem);
    function sprig(x,y,side,angle,scale){
      const piece=svg('g',{transform:'translate('+x+' '+y+') scale('+(side*scale)+' '+scale+') rotate('+angle+')'});
      path('M0 0Q3 -26 42 -21Q35 6 0 0Z',leaf,'#437141',2,piece);
      path('M1 -1Q15 -12 34 -18M14 -10L18 -17M19 -12L26 -10','none','#e8f49f',1.5,piece);
      g.append(piece);
    }
    sprig(64,stage===1?92:102,-1,-8,.9);
    sprig(65,stage===1?94:105,1,4,.94);
    if(stage>=2){
      sprig(63,74,1,-18,.82);
      sprig(62,73,-1,9,.76);
    }
    if(stage>=3){
      if(stage>=4){
        twig('M62 96Q43 81 28 61M65 89Q83 70 103 66');
        bud(27,55,.8,-17,stage===5,1);
        bud(104,58,.79,16,stage===5,2);
      }
      bud(65,31,1.06,8,stage>=4,0);
    }
    return g;
  }
  function decorate(room,state){
    const {guest,total}=StudyProgress.campusView(state);
    const partner=room.querySelector('.cr-room-cat');
    const pose=room.dataset.pose;
    if(guest&&partner){
      const look=StudyProgress.readWardrobe(state);
      const friendPose=({stand:'wave',wave:'stand',read:'sit',sit:'read'})[pose]||'stand';
      const friend=DressArt.posed({...look,character:guest},friendPose);
      partner.setAttribute('x',73);
      room.querySelector('ellipse')?.setAttribute('cx',253);
      const shadow=svg('ellipse',{cx:503,cy:442,rx:105,ry:13,fill:'#683327',opacity:.2});
      friend.classList.add('rl-guest');
      friend.setAttribute('data-guest',guest);
      friend.setAttribute('x',338);
      friend.setAttribute('y',112);
      friend.setAttribute('width',330);
      friend.setAttribute('height',346);
      friend.style.width='330px';
      friend.style.height='346px';
      room.insertBefore(shadow,partner);
      room.append(friend);
    }
    const pot=plant(growth(total));
    pot.setAttribute('transform','translate(622 314)');
    room.append(pot);
  }

  function node(tag,cls,text){
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(text)el.textContent=text;
    return el;
  }
  function button(text,action){
    const btn=node('button','rl-action',text);
    btn.type='button';
    btn.addEventListener('click',action);
    return btn;
  }
  function garden(total){
    const stage=growth(total);
    const current=stages[stage],next=stages[stage+1];
    const panel=node('div','rl-growth');
    const art=svg('svg',{viewBox:'0 0 130 172','aria-hidden':'true'});
    art.append(plant(stage));
    const info=node('div','rl-progress');
    const heading=node('div','rl-title','ひだまりの花');
    heading.append(node('span','rl-stage',current[1]));
    info.append(heading);
    const bar=node('div','rl-meter');
    const fill=node('span');
    fill.style.width=(next?(total-current[0])/(next[0]-current[0])*100:100)+'%';
    bar.append(fill);
    info.append(bar,node('div','rl-next',next?'あと'+(next[0]-total)+'問正解で'+next[1]+'！':'累計'+total+'問正解！'));
    panel.append(art,info);
    return panel;
  }
  function render(host,state,onChange){
    const {id,guest,bond,visitors,total}=StudyProgress.campusView(state);
    const target=StudyProgress.bondTargets.visit;
    const wardrobe=StudyProgress.readWardrobe(state);
    const panel=node('div','room-life');
    const report=node('div','rl-report');
    report.setAttribute('role','status');
    const heading=node('div','rl-heading');
    heading.append(node('strong','',guest?names[guest]+'が遊びに来たよ':names[id]+'のひとこと'));
    const talk=node('div','rl-talk');
    talk.setAttribute('aria-live','polite');
    function portrait(who){
      const pick=wardrobe[who];
      const art=DressArt.thumb(who,'hair',pick.hair,pick.color);
      art.setAttribute('viewBox','20 0 480 416');
      return art;
    }
    function line(who,words,reply=false){
      const row=node('div',reply?'rl-line rl-reply':'rl-line');
      const bubble=node('div','rl-bubble');
      bubble.append(node('strong','',names[who]),node('div','',words));
      row.append(portrait(who),bubble);
      return row;
    }
    async function visit(who){
      if(panel.getAttribute('aria-busy')==='true')return;
      panel.setAttribute('aria-busy','true');
      report.textContent='';
      let result;
      try{result=await StudyProgress.campusAction('visit',who)}catch{}
      panel.removeAttribute('aria-busy');
      if(!host.contains(panel))return;
      if(result?.ok){onChange();return}
      report.textContent=result?.reason==='changed'||result?.reason==='locked'
        ?'状態が変わったよ。部屋を開き直してね。':'保存できなかったよ。もう一度試してね。';
    }
    const special=pairFor(id,guest);
    if(special){
      const figure=node('figure','rl-photo'),image=node('img','');
      image.alt=special.alt;
      image.addEventListener('error',()=>image.remove(),{once:true});
      image.src='home/visit-'+special.scene+'.webp';
      figure.append(image,node('figcaption','',special.title));
      panel.append(figure);
    }
    if(guest){
      let topic=0;
      function chat(){
        if(special && topic===0){
          talk.replaceChildren(...special.lines.map(([who,text],i)=>line(who,text,i===1)));
          return;
        }
        const flower=topic===1;
        talk.replaceChildren(line(id,flower?'この鉢の子に名前をつけるなら、何がいい？':voices[id][0]),
          line(guest,voices[guest][flower?2:1],true));
      }
      chat();
      const controls=node('div','rl-actions');
      controls.append(button('話題を変える',()=>{topic=(topic+1)%(special?3:2);chat()}),button('またね',()=>visit('none')));
      controls.lastChild.setAttribute('aria-label',names[guest]+'を見送る');
      panel.append(heading,talk,controls);
    }else{
      talk.append(line(id,voices[id][1]));
      panel.append(heading,talk);
    }
    const options=visitors.filter(who=>who!==guest);
    if(bond<target||!visitors.length){
      const condition=bond<target?'親密度があと'+(target-bond)+'上がると、解放した友達が遊びに来るよ。':
        '次の仲間を解放すると、部屋に遊びに来るよ。';
      panel.append(node('div','rl-notice',condition));
    }else if(options.length){
      const invitations=node('div','rl-invite');
      const selector=node('select');
      selector.setAttribute('aria-label','部屋に招待する友達');
      const stories=node('optgroup'),others=node('optgroup');
      stories.label='挿絵つきの会話';
      others.label='ほかの友達';
      for(const who of options){
        const group=pairFor(id,who)?stories:others;
        group.append(new Option(names[who],who));
      }
      if(stories.childElementCount)selector.append(stories);
      if(others.childElementCount)selector.append(others);
      const preview=node('span','rl-icon');
      const hint=node('div','rl-pair-hint');
      hint.setAttribute('aria-live','polite');
      function choose(){
        const who=selector.value;
        preview.replaceChildren(portrait(who));
        const pair=pairFor(id,who);
        hint.replaceChildren();
        if(pair)hint.append(node('strong','',names[id]+' ＋ '+names[who]),node('span','','挿絵「'+pair.title+'」'));
      }
      choose();
      selector.addEventListener('change',choose);
      invitations.append(preview,selector,button(guest?'交代する':'招待する',()=>visit(selector.value)));
      panel.append(invitations,hint);
    }
    panel.append(report,garden(total));
    host.replaceChildren(panel);
  }
  window.RoomLife={decorate,render,pairs};
})();
