// Keeps the promise for this walk separate from the durable mailbox.
// Only a completed walk writes to storage, in the same transaction as its medals.
function createCatMail({garden,save,icons,portraits,nameOf,feel,sheet,tabs,restore,select}){
  const $=id=>document.getElementById(id);
  const toyNames=['肉球','お魚','星','ハート','鈴','お花','毛糸玉','ねこクッキー'];
  const toys=icons.map(c=>c.toDataURL());
  const mail=[
    [2,'#cd6334','#ffe2a6','きみと見つけた 星をならべたら、','ひなたの においがしたよ。','明日も いちばんに走ろうね。'],
    [6,'#267c82','#cfeee7','ころころ 毛糸をまいて、','ふたりの毛布を あんでみたよ。','きみのぶんも あったかいよ。'],
    [1,'#705596','#e5d9ff','青いお魚を ぽんとたたくと、','小さなドラムの 音がしたよ。','こんどは いっしょに鳴らそうね。'],
    [5,'#b74862','#ffdbd0','お花をひとつ 耳にかざったよ。','ひとつは お部屋のまどべ。','いちばんかわいいのは きみに！'],
    [4,'#ac465d','#ffd4d0','ちりん、ちりん。鈴の音がしたよ。','振りむいたら きみがいた。','それが いちばんうれしかったな。'],
    [3,'#35699e','#d6eaff','ハートを ひとつずつ、','大切に リボンでむすびました。','また会う日まで おまもりです。'],
    [5,'#b14065','#ffd3e2','お花を空へ ぽんとなげたら、','ふわっと さくらの雪になったよ。','きみのお鼻にも ひとひら！'],
    [2,'#25698e','#c8ebff','星をミルクに 浮かべたよ。','くるくる まぜたら 天の川。','ひとくちのんだら おやすみね。'],
    [4,'#694399','#e6d6ff','夕ぐれの 鈴の音にあわせて、','こっそり ダンスをおぼえたの。','きみにだけ 見せてあげる。'],
    [7,'#a75b25','#ffe3a3','ねこクッキーの お耳から、','さくっと食べたら いいにおい。','いちばん大きいのは はんぶんこ！'],
    [0,'#30765b','#cef1d3','雨あがりの 小さな肉球。','あとをたどって みつけたのは、','きみとすわれる 葉っぱのベンチ。'],
    [3,'#b45131','#ffdac1','おまつりの 夜空に、','ハートの花火が ひらいたよ。','きみのとなりが 特等席だね。']
  ];
  const envelope='<svg class="lovePost" viewBox="0 0 48 40" aria-hidden="true"><rect x="2" y="5" width="44" height="32" rx="6" fill="#fff0d9" stroke="#a85047" stroke-width="2"/><path d="M4 33l19-15 21 15" fill="#ffc9b4" stroke="#c47561" stroke-width="2"/><path d="M4 8l20 16L44 8" fill="#fffaf0" stroke="#c47561" stroke-width="2.5"/><path d="M24 32C7 22 19 13 24 20 30 12 40 23 24 32" fill="#df4c62" stroke="#fff8ed" stroke-width="1.5"/></svg>';
  const icon=id=>'<img class="wantToy" alt="'+toyNames[mail[id][0]]+'" src="'+toys[mail[id][0]]+'">';
  const progress=id=>garden.gifts[id]||0;
  const unread=id=>progress(id)===3&&!(garden.mailRead&(1<<id));
  const available=id=>garden.cats.includes(id)||id===garden.leader;
  const pins=n=>'<span class="lovePins" aria-label="3こ中'+n+'こ">'+'♥'.repeat(n)+'<i>'+'♡'.repeat(3-n)+'</i></span>';
  function badge(){
    $('book').classList.toggle('newMail',mail.some((_,id)=>unread(id)));
    $('book').setAttribute('aria-label','アルバム　図鑑・絵はがき・お手紙'+(mail.some((_,id)=>unread(id))?'　新着あり':''))
  }
  function nextFor(id){
    return garden.cats.find(i=>i!==id&&progress(i)<3)
  }
  function hint(){
    const id=garden.leader,n=progress(id);
    if($('lawn').dataset.layout!=='duo')return;
    const next=nextFor(id);
    if(n===3&&!unread(id)&&next!==undefined){
      $('speech').innerHTML='<button data-pick-letter="'+next+'" class="askCat">'+envelope+' 次は'+nameOf(next)+'に'+icon(next)+'を届ける ›</button>';return
    }
    const target=n===3?'data-letter="'+id+'"':'data-wish';
    const words=n===3?nameOf(id)+'からのお手紙':nameOf(id)+'に'+icon(id)+'をあと'+(3-n)+'こ';
    $('speech').innerHTML='<button '+target+' class="askCat">'+(n===3?envelope+words:words+'<span class="postHint">'+envelope+' お手紙</span>')+'<span aria-hidden="true">›</span></button>'
  }
  function start(pattern,id){
    const toy=mail[id][0],before=progress(id),end=pattern.toys.length-5;
    pattern.mail={id,toy,before,got:0,end};updateMeter(pattern);
    if(before===3)return;
    // Retain eight different silhouettes. Reorder an existing item in each
    // bag so the first request is within reach on the second beat.
    for(let from=0;from<end;from+=8){
      const slot=from+Math.min(end-from-1,from===0?1:from===8?0:from===16?2:1);
      const at=pattern.toys.indexOf(toy,from);
      if(at>=from&&at<Math.min(from+8,end))pattern.toys[at]=pattern.toys[slot];
      pattern.toys[slot]=toy
    }
  }
  // A gold reward takes precedence. Move an unseen requested toy to the
  // next ordinary beat, never to a finale star or a note already drawn.
  function gold(p,i){
    const a=p.mail;
    if(a&&a.before+a.got<3&&p.toys[i]===a.toy&&i+1<a.end)p.toys[i+1]=a.toy
  }
  function wanted(p,i){
    const a=p.mail;
    return !!a&&a.before+a.got<3&&i<a.end&&p.toys[i]===a.toy
  }
  function collected(a){return toyNames[a.toy]+' '+a.got+'こ'}
  function updateMeter(p){
    const a=p.mail,n=a.before+a.got,node=$('wishMeter');
    node.hidden=a.before===3;
    if(node.hidden)return;
    const done=n===3;
    node.classList.toggle('sealed',done);
    node.innerHTML=done?envelope+'<strong>お手紙</strong>':icon(a.id)+'<strong>'+n+' / 3</strong>';
    node.setAttribute('aria-label',nameOf(a.id)+(done?'のお手紙はゴールで受け取り': 'に'+toyNames[a.toy]+n+'こ、あと'+(3-n)+'こ'));
    if(a.got)feel.spring(node,.82)
  }
  function prompt(p){
    const a=p.mail;
    if(a.before===3)return;
    $('goal').innerHTML=nameOf(a.id)+'に '+icon(a.id)+' をあと'+(3-a.before)+'こでお手紙！'
  }
  function caught(p,i){
    if(!wanted(p,i))return '';
    const a=p.mail,n=a.before+(++a.got);
    updateMeter(p);
    return n===3?'♥ お手紙はゴールで！':nameOf(a.id)+'　'+'♥'.repeat(n)+'♡'.repeat(3-n)+'　あと'+(3-n)+'こ'
  }
  function finish(p){
    const {id,got}=p.mail,old=progress(id);
    garden.gifts[id]=Math.min(3,old+got);
    return old<3&&progress(id)===3
  }
  function result(p,fresh,note){
    const a=p.mail;
    if(fresh)return '<button class="postPrize" data-letter="'+a.id+'" data-result-letter>'+envelope+'<span>'+nameOf(a.id)+'からのお手紙'+Treasure.rewardLabel(garden)+'</span><b>読む ›</b></button>';
    if(a.got&&progress(a.id)<3)return '<h3 class="partGift">'+icon(a.id)+pins(progress(a.id))+' お手紙まであと'+(3-progress(a.id))+'こ</h3>';
    return '<h3>'+note+'</h3>'
  }
  function explain(){
    const id=garden.leader,toy=mail[id][0];
    if(progress(id)===3){open(id,false);return}
    sheet(nameOf(id)+'のおねがい','<section class="wishIntro">'+
      '<div class="wishPair"><img alt="'+nameOf(id)+'" src="'+portraits[id]+'"><span>'+icon(id)+'<b>♥</b></span></div>'+
      '<h3>'+toyNames[toy]+'をあと'+(3-progress(id))+'こ、ほしいにゃ</h3>'+
      '<p>ハート印のおもちゃが輪に入ったらタップ！<br>3こ届けてゴールすると、お手紙が届くよ。</p>'+
      '<div>'+pins(progress(id))+'　集めた数はゴールで保存</div>'+
      '<button class="sunBtn" data-mode="walk">'+nameOf(id)+'とおさんぽ ♪</button>'+
      '<button data-mailbox>'+envelope+' お手紙一覧</button></section>')
  }
  function grid(){const id=garden.leader;
    const list=mail.map(([toy],i)=>{
      const unlocked=available(i),n=progress(i),done=n===3;
      const label=done?(unread(i)?'届いたよ！':'読む'):unlocked?toyNames[toy]+' '+n+'/3':'まだ会っていない';
      const action=done?'data-letter="'+i+'"':unlocked?'data-pick-letter="'+i+'"':'disabled';
      return '<button '+action+' class="mailTile'+(done?' written':'')+(i===id?' leading':'')+'" aria-label="'+nameOf(i)+' '+label+'"><span><img src="'+portraits[i]+'" alt="">'+(done?envelope:unlocked?icon(i):'')+'</span><b>'+nameOf(i)+'</b><small>'+(done?label:unlocked?pins(n):'？')+'</small></button>'
    }).join('');
    const all=garden.gifts.every(n=>n===3);
    sheet('ねこのお手紙',tabs('mail')+'<p class="mailTip">'+(all?'12通そろったよ！ 読みたいお手紙を選んでね。':'先頭の子に、ハート印のおもちゃを3こ。<br>ゴールすると、集めた数が残るよ。')+'</p>'+
      '<div class="mailGrid">'+list+'</div>'+(all?'':'<p class="chooseTip">ハートが残っている子を選んでみよう！</p>'))
  }
  function remind(){
    const old=$('speech').textContent,id=garden.leader;
    clearTimeout(reminder);
    reminder=setTimeout(()=>{
      if(!$('yard').hidden&&$('yardDialog').hidden&&$('speech').textContent===old&&garden.leader===id&&!$('speech').querySelector('button')&&garden.cats.includes(id))hint()
    },3300)
  }
  let previous=null,reminder=0;
  function open(id,fromResult){
    if(!mail[id]||progress(id)!==3)return;
    if(fromResult)previous={title:$('sheetTitle').textContent,html:$('sheetBody').innerHTML,top:$('sheetPanel').scrollTop};
    const lines=mail[id].slice(3);
    const next=nextFor(id);
    const suggest=next===undefined?'':'<button data-pick-letter="'+next+'" class="mailNext"><img src="'+portraits[next]+'" alt=""> 次は'+nameOf(next)+'に'+icon(next)+'を届ける ›</button>';
    $('sheetClose').setAttribute('aria-label',fromResult?'結果にもどる':'お庭にもどる');
    sheet(nameOf(id)+'からのお手紙','<section class="letterOpen"><div class="letterPaper" aria-live="polite">お手紙をひらいています…</div><div class="letterActs"><a class="saveLetter" hidden download="hidamari-letter-'+String(id+1).padStart(2,'0')+'.png">お手紙を保存</a><button '+(fromResult?'data-return-score>結果にもどる':'data-mailbox>お手紙一覧')+'</button></div>'+suggest+'</section>');
    const holder=$('sheetBody').querySelector('.letterPaper'),link=$('sheetBody').querySelector('.saveLetter');
    feel.chime(2,true,unread(id));
    function markRead(){if(unread(id))save.update(()=>{garden.mailRead|=1<<id}).then(badge)}
    paintLetter(id).then(canvas=>{
      if(!holder.isConnected)return;
      const pic=new Image();pic.alt=lines.join('　')+'　'+nameOf(id)+'より';pic.src=canvas.toDataURL('image/png');
      holder.replaceChildren(pic);link.href=pic.src;link.hidden=false;markRead()
    }).catch(()=>{if(holder.isConnected){holder.textContent=lines.join('　')+'　'+nameOf(id)+'より';markRead()}})
  }
  function back(){
    if(!previous)return;
    const page=previous;previous=null;$('sheetClose').setAttribute('aria-label','お庭にもどる');sheet(page.title,page.html);restore();
    $('sheetPanel').scrollTop=page.top
  }
  function act(b){
    const d=b.dataset;
    if('mailbox'in d)grid();
    else if('wish'in d)explain();
    else if('letter'in d)open(+d.letter,'resultLetter'in d);
    else if('returnScore'in d)back();
    else if('pickLetter'in d){
      const id=+d.pickLetter;if(!available(id))return true;
      if(id!==garden.leader)select(id);
      else explain()
    }else return false;
    return true
  }
  return {collected,badge,hint,remind,start,gold,wanted,prompt,caught,finish,result,grid,act,back};

  // Printable stationery. Reuse the game's own illustration and toy sprites.
  async function paintLetter(id){
    const [toy,ink,tint,...lines]=mail[id];
    const canvas=document.createElement('canvas');canvas.width=960;canvas.height=1140;
    const g=canvas.getContext('2d'),tau=Math.PI*2;
    const font='"Hiragino Maru Gothic ProN","Yu Gothic","Meiryo",sans-serif';
    const pic=new Image(),full=id<6||'filter'in g;
    let tintable=full&&id>=6;
    pic.src=full?(window.hidamariHappy?.[id%6]||'art/pet-'+id%6+'.webp'):portraits[id];
    try{await pic.decode()}catch{tintable=false;pic.src=portraits[id];await pic.decode()}
    function spot(x,y,r,col,h=r,angle=0){
      g.fillStyle=col;g.beginPath();g.ellipse(x,y,r,h,angle,0,tau);g.fill()
    }
    function line(x,y,X,Y,color,width){
      g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()
    }
    function write(str,x,y,size,col,align='left',weight=700){
      g.fillStyle=col;g.textAlign=align;g.font=weight+' '+size+'px '+font;g.fillText(str,x,y,800)
    }
    function bloom(x,y,r,fill,inside){
      for(let i=0;i<5;i++){
        const a=i*tau/5-1.64;
        spot(x+r*.62*Math.cos(a),y+r*.62*Math.sin(a),r*.57,fill,r*.42,a)
      }
      spot(x,y,r*.36,inside)
    }
    function paw(x,y,s,col){
      g.save();g.translate(x,y);g.scale(s,s);g.rotate(.23);
      spot(0,12,26,col,20);spot(0,3,17,col,16);
      for(let j=-1.5;j<=1.5;j++)spot(19*j,Math.abs(j)*11-35,8,col,12,j*.25);
      g.restore()
    }
    const ivory='#fffaf0',gold='#ffbc56';
    const paper=g.createLinearGradient(0,0,0,648);
    paper.addColorStop(0,tint);paper.addColorStop(.85,ivory);g.fillStyle=paper;g.fillRect(0,0,960,1140);
    g.save();g.setLineDash([14,12]);g.lineWidth=3;g.strokeStyle=ink+'70';g.beginPath();g.roundRect(25,25,910,1090,20);g.stroke();g.restore();
    spot(481,335,267,'#fffdf6cd');
    for(const [x,y,r] of [[209,178,28],[151,281,16],[104,418,34],[260,371,13],[723,185,19],[838,322,34],[760,408,15],[873,955,15]]){
      bloom(x,y,r,r>23?'#fff':ink+'b8',gold)
    }
    write('ひだまり郵便',65,96,29,ink);
    write('NO. '+String(id+1).padStart(2,'0'),886,97,28,ink,'right');
    g.save();g.beginPath();g.rect(50,38,860,454);g.clip();
    const scale=Math.min(530/pic.naturalWidth,596/pic.naturalHeight);
    const w=pic.naturalWidth*scale,h=pic.naturalHeight*scale;
    if(tintable)g.filter='url(#rareCoat'+id%6+')';
    g.drawImage(pic,480-w/2,58,w,h);g.restore();
    for(let k=0;k<20;k++)spot(80+k*42,490,25,ivory);
    g.fillStyle=ivory;g.fillRect(54,490,852,70);
    line(97,510,860,510,tint,5);
    g.save();g.translate(754,459);g.rotate(.16);
    spot(0,0,79,'#fffdf9');spot(0,0,70,ink+'48');spot(0,0,65,ivory);
    g.drawImage(icons[toy],-55,-55,110,110);g.restore();
    write('だいすきな きみへ',99,604,46,ink);
    lines.forEach((txt,i)=>{
      line(94,731+96*i,863,731+96*i,tint,3);
      write(txt,99,709+96*i,41,'#594040', 'left',600)
    });
    write(nameOf(id)+' より',746,1026,43,ink,'right');
    paw(816,1005,1.06,ink+'bf');
    bloom(132,1018,26,tint,ink);bloom(198,987,16,ink,gold);
    return canvas
  }
}
