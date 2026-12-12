function createDiary({garden,stage,miniIcons,feel,save,sheet,gardenHome,countMedals}){
  const $=id=>document.getElementById(id);
  const games=['walk','pop','echo','link','catch','pair','jump'];
  const names=['おさんぽ','シャボン','ねこまねピアノ','おもちゃつなぎ','おさかなキャッチ','ねこペアさがし','ねこジャンプ'];
  const themes=['ひだまり','さくら吹雪','夕やけ','星まつり'],limits=[0,3,6,10];
  const d=garden.diary;
  const stamps=()=>[
    ['いってきます','おさんぽでゴール',garden.runs>0],
    ['大家族','20匹で大行進',garden.record>=20],
    ['名演奏','ピアノで9点',garden.echo>=9],
    ['泡の名人','シャボンで20点',garden.pop>=20],
    ['おそろい','ペア探しで全組発見',garden.pair>=6],
    ['漁師さん','キャッチで15点',garden.catch>=15],
    ['毛糸の達人','つなぐで50点',garden.link>=50],
    ['なかよし','お庭でねこを5回なでる',d.pats>=5],
    ['おしゃれ','飾りを1つ買う',garden.items.length>0],
    ['ねこ博士','図鑑に8匹集める',garden.cats.length>=8],
    ['メダル名人','コースのメダルを合計6枚',countMedals()>=6],
    ['遊びの天才','5つのミニゲームで得点',games.slice(1,6).every(g=>garden[g]>0)]
  ];
  const count=()=>stamps().filter(a=>a[2]).length;
  let known=count(),lastStroke=-1000,featured=1;
  if(known<limits[d.theme])d.theme=0;
  const icons=miniIcons.map(c=>c.toDataURL());
  const cover=$('meadow').querySelector('.miniBtns');
  cover.querySelectorAll('.linkIcon img').forEach(b=>b.src=icons[3]);
  cover.querySelector('.catchIcon img').src=icons[8];
  cover.querySelector('.pairIcon img').src=stage.portraits[1];
  const dayInfo=(n=new Date())=>{
    const date=[n.getFullYear(),n.getMonth()+1,n.getDate()].join('-');
    featured=1+(Math.floor(Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())/86400000)%5);
    if(date===d.date)return false;
    d.date=date;d.played=0;d.paid=0;return true
  };
  function missions(){
    const n=games.filter((_,i)=>d.played&(1<<i)).length;
    return [['どれか1つ最後まで遊ぶ',n>0,2,'walk'],
      [names[featured]+'を遊ぶ',d.played&(1<<featured),3,games[featured]],
      ['2種類でゴール　'+Math.min(n,2)+'/2',n>=2,5,games.find((_,i)=>!(d.played&(1<<i)))]]
  }
  function unlock(){
    const now=count(),diff=now-known;
    if(diff<=0){known=now;return ''}
    const theme=limits.findIndex(n=>n>known&&n<=now);
    known=now;d.unread=true;
    return 'シール ＋'+diff+(theme>0?'　「'+themes[theme]+'」開放！':'')
  }
  function finish(kind){
    dayInfo();d.played|=1<<games.indexOf(kind);
    let extra=0;
    missions().forEach(([,ok,n],i)=>{
      if(ok&&!(d.paid&(1<<i))){extra+=n;d.paid|=1<<i}
    });
    garden.fish+=extra;
    return {extra,news:unlock()}
  }
  function pet(){
    if(d.pats>=5||performance.now()-lastStroke<420)return;
    d.pats++;lastStroke=performance.now();
    const news=unlock();
    if(news){$('speech').textContent='なかよし！ '+news;$('diary').classList.add('news');feel.chime(2,true,true)}
    else $('speech').textContent+='　♥ '+d.pats+'/5';
  }
  function home(){
    dayInfo();
    known=count();
    $('diary').classList.toggle('news',d.unread);
    $('meadow').dataset.light=d.theme;
    $('weather').innerHTML=d.theme?'<b></b>'+Array.from({length:d.theme===3?33:18},(_,i)=>
      '<i style="left:'+(i*47%100)+'%;top:'+(i*13%72)+'%;--duration:'+(4+i%7*.91)+'s;--offset:-'+(i*3.47%11)+'s;--size:'+(5+i%4*1.8)+'px"></i>').join(''):'';
    markFeatured()
  }
  function markFeatured(){
    for(const b of cover.querySelectorAll('button')){
      const key=b.dataset.mode||(b.id==='echoMini'?'echo':'pop'),best=garden[key];
      b.setAttribute('aria-label',names[games.indexOf(key)]+(best?'　ベスト '+best+'点':''));
      b.classList.toggle('today',games[featured]===key&&!(d.paid&2))
    }
  }
  function show(page='today',refreshing=false){
    dayInfo();markFeatured();let html;
    if(!refreshing&&page==='stickers'&&d.unread){
      const seen=garden.revision;
      save.update(()=>{
        if(garden.revision!==seen||!d.unread)return false;
        d.unread=false;$('diary').classList.remove('news')
      })
    }
    const tabs=[['today','今日のお題'],['stickers','シール '+count()+'/12'],['themes','お庭えらび']];
    const nav='<nav class="tabrow">'+tabs.map(([k,label])=>'<button data-page="'+k+'" aria-pressed="'+(page===k)+'">'+label+'</button>').join('')+'</nav>';
    if(page==='today'){
      html='<p>毎日0時に更新。ゴールした日のお題で、お魚がもらえるよ！</p><div class="taskList">'+
        missions().map(([name,ok,price,game])=>'<button '+(ok?'disabled':'data-mode="'+game+'"')+'><b>'+(ok?'✓':'♪')+'</b><span>'+name+'</span><strong>'+(ok?'獲得済み':'🐟 ＋'+price+' ›')+'</strong></button>').join('')+
        '</div><h3>ミニゲームのベスト</h3><div class="records">'+
        games.slice(1).map((g,i)=>'<button data-mode="'+g+'">'+names[i+1]+'<b>'+(garden[g]?garden[g]+'点':'あそぶ')+' ›</b></button>').join('')+'</div>';
    }else if(page==='stickers'){
      html='<p>シールを3枚、6枚、10枚集めると新しいお庭が選べるよ。</p><div class="stickerPage">'+stamps().map(([label,goal,won],i)=>'<div class="'+(won?'printed':'blank')+'"><img src="'+stage.portraits[i]+'" alt=""><b>'+label+'</b><small>'+goal+'</small></div>').join('')+'</div>'
    }else{
      html='<p>集めたシール　'+count()+' / 12</p><div class="gardens">'+themes.map((label,i)=>'<button data-garden="'+i+'" '+(count()<limits[i]?'disabled':'')+'><i></i>'+label+'<small>'+(i===d.theme?'使用中':count()>=limits[i]?'このお庭にする':'あとシール'+(limits[i]-count())+'枚')+'</small></button>').join('')+'</div>'
    }
    const scroll=$('sheetPanel').scrollTop;
    sheet('ねこの手帳',nav+html);
    if(refreshing)$('sheetPanel').scrollTop=scroll
  }
  async function setTheme(i){
    if(!Number.isInteger(i)||!themes[i]||count()<limits[i])return;
    await save.update(()=>{d.theme=i});gardenHome();feel.chime(i,true,true);$('speech').textContent=themes[i]+'のお庭へようこそ！'
  }
  function refresh(remote=false){
    if(!dayInfo()&&!remote)return;
    known=count();markFeatured();
    $('diary').classList.toggle('news',d.unread);
    if($('yard').hidden||$('yardDialog').hidden)return;
    const active=$('sheetBody').querySelector('[data-page][aria-pressed="true"]');
    if(active)show(active.dataset.page,true)
  }
  // A short visible-page check also catches a corrected device clock or a time-zone change.
  setInterval(()=>{if(!document.hidden&&!$('yard').hidden)refresh()},1000);
  return {finish,home,pet,show,setTheme,refresh,unlock}
}
