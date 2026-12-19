// One keepsake per partner. The bond in the save is the only unlock flag.
(() => {
  'use strict';
  // Title, ink, paper, charm and letter. Numbers stay fixed when the collection is sorted.
  const entries=[
    ['cat','窓ぎわの特等席','#256555','#d8f5e2','paw',
      'ノートのすみ、丸いあとがついてるでしょ。きみが考えこんでたから、ココアを置いておいたんだ。\nあしたも、窓ぎわの席をふたつ取っておくね。'],
    ['girl','おそろいのしおり','#8b477c','#f9e1f3','flower',
      '帰りぎわ、ページのあいだから桜の花びらが落ちたの。半分ずつ、しおりにしてみたよ。\n次に本を開くとき、今日のことを思い出せますように。'],
    ['luna','余白のメロディー','#a23c43','#ffe1cc','music',
      '楽譜の最後の一小節、ずっと空けてあったんだ。今日、きみが答えを見つけたときの「わかった！」を音にしてみたよ。\n聴いてみる？ ふたりだけの曲だよ。'],
    ['iris','小さな三日月','#614190','#ede4ff','moon',
      '窓に映る三日月を、コンパスで描いてみたの。何度描いても、あなたのノートに描いた一つめがいちばん好き。\n少し曲がったところまで、とっておいてね。'],
    ['michelle','本の中のひみつ','#a23167','#ffe0eb','book',
      '図書室で借りた本の、十二ページを開いてみて。……なんて、手紙をはさむ勇気がなくて、ここに書きました。\n今度は、あなたの好きな本も教えてほしいな。'],
    ['rio','二秒のハイタッチ','#176780','#d9f1fd','star',
      '今日の帰り、廊下で手を上げたのに気づいた？ きみが気づくまでの二秒、実はちょっとドキドキした！\n次に正解したら、今度はきみからね。'],
    ['celine','午後の一杯','#955120','#fff0cf','cup',
      '今日は一番きれいなカップをふたつ出しました。お茶が冷めるまで夢中でお話ししたのは、初めてです。\n次は、あなたの好きなお菓子を用意させてね。'],
    ['noir','黒猫の作戦会議','#81365b','#f6dbea','paw',
      '机の下で、ぬいぐるみと作戦会議をしてました。議題は「どうしたらきみが笑うか」。\n答えを考えてるうちに、こっちが先に笑っちゃった。次は負けないぞ。'],
    ['shion','書き直した一行','#423e80','#e7e6ff','quill',
      '今日の記録に「予定どおり」と書いて、消した。君と別の解き方を見つけた時間は、予定にはなかったから。\n書き直した一行を、今度は君にも読んでほしい。'],
    ['etoile','最前列の約束','#a3366c','#ffe1f1','music',
      '誰もいない教室で、机をステージにして歌ったあの日。いちばん前できみが拍手してくれたこと、覚えてる？\n次のステージにも、最前列にきみの席を作ったよ！'],
    ['fiona','お昼寝の番人','#41684a','#e6f4d7','flower',
      'ひざの上の子が寝ちゃって、ずっと動けなかったの。そっと本のページをめくってくれて、ありがとう。\n帰り道、白い毛があなたのそでにも一本ついてたよ。'],
    ['arca','手のひらの銀河','#694592','#efe3fc','star',
      '小さな星の模型に、ひとつだけ金色の点を足したんだ。場所は、今日きみと並んで座った机の真上。\n星の名前はまだないよ。一緒に決めよう！'],
    ['leo','きみへの実況席','#a44425','#ffe4c6','star',
      '最後の問題を解いてるとき、マイクを握って実況してたんだ。「さあ、ここで鉛筆が動いた！」って。\n聞こえなかった？ そりゃそうさ、心の中で叫んでたんだ！'],
    ['kyle','止めた時計','#415b8c','#e0ecff','moon',
      '君がもう少し考えたいと言ったとき、僕は時計を止めた。答えにたどりついたときの顔を見たら、時間を計っていたことまで忘れてた。\n次も、納得するまで付き合うよ。'],
    ['yuto','二人分の解き方','#634d48','#f5e7dc','book',
      '同じ答えなのに、途中の式がぜんぜん違ったね。どっちも残しておきたくて、見開きの片方を君にあげることにした。\n右のページ、よろしく。'],
    ['haru','片耳ずつの放課後','#915627','#ffedcd','music',
      'ヘッドホンを片耳ずつ分けたら、曲の大事なところがそっちにしか聞こえなかった。きみが鼻歌で補ってくれたの、おかしかったな。\n次は左右を入れ替えよう！'],
    ['ryu','夕暮れの羽ペン','#493d73','#e9e1ff','quill',
      '羽ペンで書くと、インクが乾くまで少し待たされる。その間、隣で君が考えてる音を聞いてた。\n鉛筆が走り出す前の、あの静けさが好きだ。'],
    ['aqua','七色の一瞬','#485d99','#dfeeff','drop',
      'シャボン玉にふたりの顔が映ったよ。あわてて絵にしようとしたら、ぱちん。\nだから代わりに、あのときの空と同じ色のインクで、この手紙を書いてるんだ。'],
    ['gai','赤い紙飛行機','#993c37','#ffddd6','plane',
      'うまくいかなかった計算の紙、飛行機にして飛ばしてみた。きみが翼の先をちょっと曲げたら、教室の端まで飛んだな。\nあれ、もう一回教えてくれよ。'],
    ['sora','小さな足あと','#2a647e','#dcf5ff','paw',
      '白い子が、きみのノートを踏んじゃった。あわてて謝ったら「ここが大事なところだね」って笑ってくれたね。\nぼくも、足あとに小さな丸をつけておいたよ。'],
    ['ren','緑色の発見','#386953','#dcf4d9','drop',
      '実験の記録に「変化なし」と書きかけたら、君が光にかざしてくれた。あの淡い緑、僕ひとりじゃ見逃してたよ。\n発見者の欄には、ふたりの名前を書いたからね。'],
    ['yulios','金色の封ろう','#764057','#f7e1e8','crown',
      '大事な手紙には、金色の封ろうを使うことにしている。今日は少し力が入って、印が斜めになった。\nどうか笑ってくれ。君に感謝を伝えるのは、少し緊張するんだ。']
  ];
  const encoreCard=['takuya','八つ目の音','#36355e','#ebeaff','music',
    '君が机を八回たたいた日、最後の一音に合わせて、僕もペンを鳴らした。気づいた？\nノートのすみに、あのリズムを残しておいたよ。次はふたりで、続きを作ろう。'];
  const charms={
    paw:'<ellipse cx="7" cy="15" rx="3" ry="4"/><ellipse cx="15" cy="9" rx="3" ry="4"/><ellipse cx="24" cy="9" rx="3" ry="4"/><ellipse cx="32" cy="15" rx="3" ry="4"/><path d="M10 25Q20 8 30 25C36 35 26 35 20 32C14 35 4 35 10 25Z"/>',
    flower:'<path d="M20 9C22 -3 35 4 29 15C41 13 39 28 28 26C33 38 17 40 17 29C10 39 0 26 10 21C-1 16 8 4 16 13Z"/><circle cx="20" cy="20" r="4" fill="var(--mc-ink)"/>',
    music:'<path d="M14 8L33 4V27H30V12L17 15V30H14Z"/><ellipse cx="11" cy="30" rx="6" ry="4"/><ellipse cx="27" cy="27" rx="6" ry="4"/>',
    moon:'<path d="M27 4A16 16 0 1 0 36 24A13 13 0 0 1 27 4ZM28 8L30 14L35 16L30 17L28 23L26 17L21 16L26 14Z"/>',
    book:'<path d="M4 8Q12 5 18 11V32Q11 27 4 30ZM22 11Q28 5 36 8V30Q28 27 22 32Z"/>',
    star:'<path d="M20 3L25 14L37 16L28 24L30 36L20 30L10 36L12 24L3 16L15 14Z"/>',
    cup:'<path d="M5 15H29Q30 30 19 31H15Q6 30 5 15Z"/><path d="M28 17Q41 16 31 25L26 26M5 34H33M12 11Q9 8 13 5M21 11Q18 8 22 5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2.6"/>',
    quill:'<path d="M5 36L15 22Q12 7 36 3Q35 12 31 16L26 17L29 19Q25 25 18 24L8 36ZM14 24L32 8L18 24Z"/>',
    drop:'<path d="M20 3C16 10 7 19 8 25A12 12 0 1 0 32 25Q32 18 20 3Z"/><path d="M14 24Q14 28 18 29" fill="none" stroke="var(--mc-ink)" stroke-linecap="round" stroke-width="3"/>',
    plane:'<path d="M3 17L37 4L28 34L17 26L11 32L13 22L31 9L10 20Z"/>',
    crown:'<path d="M5 11L14 18L20 6L26 18L35 11L31 28H9ZM9 31H31V34H9Z"/>'
  };
  function make(tag,cls,text){
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(text!==undefined)node.textContent=text;
    return node;
  }
  function charm(kind){
    const mark=document.createElementNS('http://www.w3.org/2000/svg','svg');
    mark.setAttribute('viewBox','0 0 40 40');
    mark.setAttribute('aria-hidden','true');
    mark.innerHTML=charms[kind];
    return mark;
  }
  function artwork(card){
    const art=make('span','mc-art');
    const image=make('img','mc-image');
    image.alt='';
    image.loading='lazy';
    if(card.id==='cat'||card.id==='girl'){
      // The first two portraits occupy the middle square of their title sheets.
      image.classList.add('mc-title-sheet');
      image.src=card.id==='cat'?'home/title.webp':'home/title-girl.webp';
    }else image.src='home/portraits/'+card.id+'.webp';
    art.append(image);
    return art;
  }
  function palette(node,card){
    node.style.setProperty('--mc-ink',card.ink);
    node.style.setProperty('--mc-paper',card.paper);
  }
  function render(host,state){
    const goal=StudyProgress.bondTargets.card;
    const {id:partner,bonds={}}=StudyProgress.campusView(state);
    const album=StudyProgress.encoreFound(state)?[...entries,encoreCard]:[...entries];
    for(const f of Festival.hidden)if(Festival.unlocked(state,f.id)){
      album.push([f.id,'放課後の手紙','#303356','#fff4d8','music',f.letter]);
    }
    const cards=album.map(([id,title,ink,paper,kind,letter],n)=>{
      const bond=bonds[id]||0;
      return {id,title,ink,paper,kind,letter,bond,open:bond>=goal,name:Wardrobe.name(id),num:String(n+1).padStart(2,'0')};
    });
    const root=make('section','memory-cards');
    const shelf=make('div','mc-shelf');
    const complete=cards.filter(c=>c.open).length;
    const top=make('div','mc-top');
    top.append(make('strong','','思い出カード'),make('span','',complete+' / '+cards.length+' 枚'));
    const grid=make('div','mc-grid');
    shelf.append(top,make('p','mc-hint',complete===cards.length?'全員から手紙が届いたよ！': '親密度'+goal+'で特別なカードと手紙が届くよ。'),grid);
    root.append(shelf);
    host.replaceChildren(root);
    function show(card,from){
      const view=make('article','mc-view');
      palette(view,card);
      const back=make('button','mc-back','‹　一覧へ戻る');
      back.type='button';
      const frame=make('div','mc-frame');
      const picture=artwork(card);
      const illustration=picture.querySelector('img');
      illustration.loading='eager';
      illustration.alt=card.name+'の思い出カード「'+card.title+'」';
      const seal=make('span','mc-seal');
      seal.append(charm(card.kind));
      const title=make('div','mc-title');
      title.append(make('span','',card.name+'　◆　No. '+card.num),make('strong','',card.title));
      frame.append(picture,seal,title);
      const note=make('div','mc-note');
      note.append(make('strong','',(state?.profile?.name||'相棒')+'へ'),make('p','',card.letter),make('b','',card.name+' より'));
      view.append(back,frame,note);
      shelf.hidden=true;
      root.append(view);
      back.onclick=()=>{
        view.remove();
        shelf.hidden=false;
        from.focus({preventScroll:true});
        from.scrollIntoView({block:'nearest'});
      };
      back.focus({preventScroll:true});
      back.scrollIntoView({block:'nearest'});
    }
    cards.sort((a,b)=>Number(b.id===partner)-Number(a.id===partner)||Number(b.open)-Number(a.open)||b.bond-a.bond);
    for(const card of cards){
      const tile=make('button','mc-tile');
      tile.type='button';
      tile.dataset.partner=card.id;
      palette(tile,card);
      const selected=card.id===partner;
      const flag=make('span','mc-flag',selected?'相棒':'No. '+card.num);
      if(card.open){
        const seal=make('span','mc-seal');
        seal.append(charm(card.kind));
        tile.append(artwork(card),seal);
        tile.onclick=()=>show(card,tile);
      }else{
        tile.disabled=true;
        const back=make('span','mc-cover');
        const mini=DressArt.thumb(card.id,'hair',0,0);
        const lock=make('span','mc-lock');
        lock.setAttribute('aria-hidden','true');
        back.append(mini,lock);
        tile.append(back);
      }
      const tag=make('span','mc-tag');
      const label=card.open?card.title:'親密度 '+card.bond+' / '+goal;
      tag.append(make('strong','',card.name),make('span','',label));
      const action=card.open?'手紙を読む':'未解放';
      tile.setAttribute('aria-label',(selected?'相棒の':'')+card.name+'、'+label+'、'+action);
      tile.append(flag,tag);
      grid.append(tile);
    }
  }
  window.MemoryCards={render};
})();
