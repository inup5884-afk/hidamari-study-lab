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
    takuya: ['勉強の前に、気分を変えるなら何をする？','机を指先でトントン。リズムが決まったら、そのまま一問目に行こう！','ビート。葉っぱが風に揺れると、手拍子してるみたいだろ？'],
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

  function plant(stage){
    const g=svg('g',{'data-life-pot':stage,'aria-hidden':'true','pointer-events':'none'});
    const height=(stage<3?425:520)*.29;
    g.append(RoomArt.sprite('plant-'+stage,2,162-height,126,height,'pot'));
    return g;
  }

  function decorate(room,state,hasBowl=false){
    const {guest,total}=StudyProgress.campusView(state);
    const partner=room.querySelector('.cr-room-cat');
    const pose=room.dataset.pose;
    if(guest&&partner){
      const look=StudyProgress.readWardrobe(state);
      const friendPose=({stand:'wave',wave:'stand',read:'sit',sit:'read'})[pose]||'stand';
      const friend=DressArt.posed({...look,character:guest},friendPose);
      partner.setAttribute('x',73);
      friend.classList.add('rl-guest');
      friend.setAttribute('data-guest',guest);
      friend.setAttribute('x',338);
      friend.setAttribute('y',112);
      friend.setAttribute('width',330);
      friend.setAttribute('height',346);
      friend.style.width='330px';
      friend.style.height='346px';
      room.append(friend);
    }
    const pot=plant(growth(total));
    pot.setAttribute('transform',hasBowl?'translate(536 319)':'translate(622 314)');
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
  // Invitation, arrival, and a friendly goodbye for each visitor.
  const greetings={
    cat:['ひなたぼっこしようよ！','わあ、ここ、ぽかぽかだね。','また晴れた日に来るね。'],
    girl:['ねえ、入ってもいい？','ありがとう！ 隣、いい？','うん、またお話しようね。'],
    luna:['ちょっとひと休みしない？','ふう、ここは落ち着くなあ。','じゃあ、また放課後にね！'],
    iris:['少しだけ、話せる？','聞いてほしいことがあるの。','ええ、また今度ね。'],
    michelle:['えっと…入ってもいい？','ありがとう。ほっとしたよ。','うん、また図書室でね。'],
    rio:['休けいしよ！ 入っていい？','よーし、ひと休み！','じゃ、もう一周走ってくる！'],
    celine:['おじゃましてもよろしくて？','すてきなお部屋ですわね。','では、またの機会に。'],
    noir:['ふふっ、入っていい？','ふふっ、おじゃまします。','ふふ、また今度ね。'],
    shion:['少し時間、あるかな。','ここならゆっくり話せるね。','わかった。また明日。'],
    etoile:['ねえ、入ってもいいかな？','おじゃましまーす！','また会えるの、楽しみ！'],
    fiona:['一緒にお花を見てもいい？','どんな名前が似合うかな。','また一緒に眺めようね。'],
    arca:['発見があるの！ 今いい？','さっそく聞いてくれる？','次に会うまでのお楽しみ！'],
    leo:['なあ、今から遊べる？','よしっ、おじゃまするぞ！','また今度、遊ぼうな！'],
    kyle:['今、寄ってもいいか？','ありがとな。少し休もう。','了解。またな。'],
    yuto:['一緒に勉強しない？','ありがとう。ここ、座るね。','じゃあ、続きは今度ね。'],
    haru:['新しい歌、聴いてくれる？','ふふん、ふーん♪','また練習してくるね♪'],
    ryu:['少し、隣にいてもいい？','…ここ、落ち着くな。','うん。また会おう。'],
    aqua:['ちょっと息抜きしない？','わあ、いい光が入るね。','またゆっくりね！'],
    gai:['今いいか？ 遊ぼうぜ！','ありがとな！ 元気が出るよ。','おう、またな！'],
    sora:['窓から一緒に空を見ない？','あの雲、何に見える？','また今度、空を見ようね。'],
    ren:['お花を見に来ていい？','葉っぱを数えてみよう。','うん、観察はまた今度。'],
    takuya:['新しいメロディーができたんだ。ちょっと聴いてくれる？','ありがとう！　手拍子、頼んだよ。','わかった。次に会うまでに、続きを作っておくよ。'],
    yulios:['君と少し話せるかな？','ありがとう。会えてうれしいよ。','また会える日を楽しみにしているよ。']
  };
  for(const f of Festival.hidden){
    voices[f.id]=['今日は何から始めよう？',f.letter,'うん、ふたりで育てよう！'];
    greetings[f.id]=['少し遊びに行ってもいい？','ありがとう！ おじゃまします。','じゃあ、また今度ね。'];
  }
  function visitReply(who,accepted){
    const reply=node('div','rl-reply-note');
    reply.setAttribute('role','status');
    reply.append(node('strong','',names[who]),node('span','','「'+greetings[who][accepted?1:2]+'」'));
    if(!accepted)reply.append(node('small','','今日のお誘いはお休みです。自分からは招待できます。'));
    return reply;
  }
  function invitationCard(view,state,onChange){
    const who=view.invitation;
    const card=node('section','rl-knock');
    card.setAttribute('aria-label',names[who]+'からのお部屋訪問のお誘い');
    const pick=StudyProgress.readWardrobe(state)[who];
    const face=DressArt.thumb(who,'hair',pick.hair,pick.color,pick.hair,pick);
    face.setAttribute('viewBox','20 0 480 416');
    face.setAttribute('aria-hidden','true');
    const message=node('div','rl-knock-text');
    message.append(node('strong','',names[who]+'がドアの前にいるよ'),node('div','','「'+greetings[who][0]+'」'));
    const actions=node('div','rl-knock-actions');
    const report=node('div','rl-report');
    report.setAttribute('role','status');
    async function reply(action){
      if(card.getAttribute('aria-busy')==='true')return;
      card.setAttribute('aria-busy','true');
      for(const b of actions.children)b.disabled=true;
      let result;
      try{result=await StudyProgress.campusAction(action,who,view.id)}catch{}
      if(result?.ok||result?.reason==='changed'){
        onChange(result.ok?visitReply(who,action==='acceptVisit'):null);
        return;
      }
      card.removeAttribute('aria-busy');
      for(const b of actions.children)b.disabled=false;
      report.textContent='保存できなかったよ。もう一度試してね。';
    }
    actions.append(button('どうぞ！',()=>reply('acceptVisit')),button('今日は断る',()=>reply('declineVisit')));
    const preview=pairFor(view.id,who);
    if(preview)message.append(node('small','','挿絵つき「'+preview.title+'」'));
    card.append(face,message,actions,report);
    // Reuse the shared wave timing on the customized portrait, without moving the buttons.
    if(window.SolSerena&&face.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const seconds=SolSerena.durations.wave;
      const frames=Array.from({length:31},(_,i)=>{
        const f=SolSerena.frame({who:who==='girl'?'serena':'sol',motion:'wave',time:seconds*i/30});
        return {transform:'translateY('+(-100*f.rise)+'%) rotate('+f.tilt+'rad)'};
      });
      face.animate(frames,{duration:seconds*1000});
    }
    return card;
  }
  function render(host,state,onChange){
    const view=StudyProgress.campusView(state);
    const {id,guest,bond,visitors,total}=view;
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
      const art=DressArt.thumb(who,'hair',pick.hair,pick.color,pick.hair,pick);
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
      try{result=await StudyProgress.campusAction('visit',who,id)}catch{}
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
    }else if(view.invitation){
      panel.append(invitationCard(view,state,onChange));
    }else{
      talk.append(line(id,voices[id][1]));
      panel.append(heading,talk);
    }
    const options=visitors.filter(who=>who!==guest&&who!==view.invitation);
    if(bond<target||!visitors.length){
      const condition=bond<target?'親密度があと'+(target-bond)+'上がると、解放した友達からお誘いが届くよ。':
        '次の仲間を解放すると、お誘いが届くよ。';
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
  window.RoomLife={decorate,render,pairs,invitationCard};
})();
