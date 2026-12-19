// Shared catalogue and learning milestones. Game actions commit through StudyProgress.
(() => {
  'use strict';
  const titles='Stray Kidsコレクション';
  const kLooks=('紅のサテン 銀章の鼓笛隊 スノータキシード 紺と紅の学章 モノクロライダー 金龍の長衣 プリズムフード ローズスポット 赤いチェッカー ストラップデニム 深海レザー ピンストライプ '+
    '緋龍の舞 アイスハーネス クリスタルデニム 黒鋼のキルト ライムサーキット ピンクノイズ リキッドシルバー 真紅のクラバット 紫月の舞台 黄金の炎').split(' ');
  const special='王冠スタジャン 桜のケープ 流星のフリンジ 紅葉の袴 星図の博士 ミントの研究服 地図の探検家 ロンドンスクール 白金の守護騎士'.split(' ');
  const subjects='国語 数学 理科 社会 英語 そのほか'.split(' ');
  const themes=['ストリート','春のお出かけ','ロックフェス'];
  const hidden=[
    ['minato','ミナト','#77b8bb',224,348,'海で貝がらを拾う','潮風を録音したんだ。目を閉じて、ここが海になるよ。'],
    ['enji','エンジ','#aa3144',201,348,'練習室でバンドを結成','実は本番前は指が震える。最初の一拍、一緒に数えて。'],
    ['ritsu','リツ','#f2e6dd',191,351,'コンテストで優勝','仕立てた服の裏に、着る人の願いを縫い込んでいるんだ。'],
    ['yozora','ヨゾラ','#363670',202,351,'夜の屋上で星を探す','名前のない星をひとつずつ結んで、猫座を作ったよ。'],
    ['mugi','ムギ','#dfa053',203,351,'ペットを3回お世話','あの子が初めて近づいてくれた日の足音、まだ覚えてる。'],
    ['hane','ハネ','#9dbbfc',219,339,'アーケードで星を3個取る','跳べない日も、助走の場所で待っててくれたね。'],
    ['koharu','コハル','#ea7681',196,337,'春の庭に種をまく','この桜は元々、窓辺の小さな鉢にいたんだよ。'],
    ['suzu','スズ','#447d69',193,337,'苦手な問題を3問克服','間違えたノートに、できた日も書く。それが私のおまじない。'],
    ['sumire','スミレ','#492751',207,335,'図書館のボスを3回倒す','あの魔物が守っていたのは、まだ白紙の君の本だよ。'],
    ['anzu','アンズ','#ffd5ac',189,332,'宝箱を3個開ける','いちばんの宝物は、初めて一緒に開けた箱の鍵だよ。']
  ].map(([id,name,tone,cx,cy,hint,letter],i)=>({
    id,name,tone,x:0,y:0,right:[407,395,373,378,403,413,380,379,409,382][i],bottom:i<5?370:395,
    cx,cy,level:1,boy:i<5,sprite:'portraits/'+id,secret:true,festival:true,hint,letter
  }));
  const extraIds=hidden.map(f=>f.id);
  window.FriendRoster.push(...hidden);
  const isExtra=id=>extraIds.includes(id);
  const seasons=['春','夏','秋','冬'],times=['昼','夕方','夜'],skies=['晴れ','雨','雪'];
  const locations='2階の寝室 庭 ベランダ 屋上 カフェ 商店街 ライブハウス ゲームセンター 温泉 海 バンド練習室 星の図書館'.split(' ');
  const personalities='おだやか 甘えん坊 クール 負けず嫌い 好奇心旺盛 お調子者 のんびり屋 照れ屋 ロマンチスト しっかり者'.split(' ');
  const dates='04-12 09-08 11-15 02-22 01-11 03-06 05-17 06-09 07-07 08-19 10-03 12-18 04-30 07-25 01-23 03-21 05-05 11-07 12-24 02-14 08-05 10-31 12-21 07-20 06-11 09-26 08-12 03-15 05-10 04-05 11-26 02-08 10-15'.split(' ');
  const cast=['cat','girl','luna',...FriendRoster.map(f=>f.id)];
  const letters=[
    '赤いネクタイ、実は毎朝一度結び直すんだ。君と出会った日の形にね。','片方のリボンをほどいて、君のしおりにしてもいい？','月が欠けるたび、なくしたものが帰る場所を想像するの。','蝶を追って迷子になったあの日、帰り道を絵にしたんだ。','本の最後の一行は、君の声で聞きたくて取ってあるの。','壊れた時計を直したら、止まった日の手紙が入ってたよ。','特別な石に見える？　二人で拾った、普通の石だよ。','スペードの裏に書いたのは、君が初めて笑った日。','この紋章の小さな花、昔の私が縫ったの。','流れ星の数よりたくさん、君に話したいことがあるよ。','芽が出るまで毎日、土に今日の話を聞かせていたよ。','遠い惑星にも放課後ってあるのかな。望遠鏡をのぞいてみて。','雷が怖くて、雷より大きな音でドラムを叩き始めたんだ。','三日月を横にすると船になる。いつか一緒に乗ろう。','貸した本の余白、実は僕の最初の小説なんだ。','君が机を叩く音から、この曲のリズムを作ったよ。','羽根ペンの先に残ったインクで、一番大事な言葉を書いた。','海の色は一つじゃない。君と見た日は、透明な緑だった。','消えかけた火を守る方法、手をつなぐとわかったよ。','あの雲に名前をつけてから、空を見るのが楽しみでさ。','失敗した実験の瓶から、偶然きれいな結晶ができたよ。','王冠より、この部屋の合鍵のほうがずっと重いね。','八つの手拍子が聞こえた日、僕の中で新しい曲が始まった。'
  ];
  function bio(id){
    const i=Math.max(0,cast.indexOf(id));
    return {personality:personalities[(i*7)%10],birthday:dates[i],letter:letters[i]||hidden[i-23]?.letter,beat:i%7};
  }
  const combos=[
    ['月のしずく',12,5,3,'三日月 × ラベンダー'],['海の宝石',13,4,4,'真珠の海 × 空色'],
    ['夜の稲妻',15,15,5,'ネオン × 紺×アクア'],['春の魔法',9,2,6,'桜吹雪 × ピーチ'],
    ['燃える心',16,11,1,'炎の精 × 朱色'],['森の精霊',20,12,7,'若葉 × 深緑'],
    ['雪の女王',10,9,2,'雪の結晶 × 白銀'],['天の川',11,7,8,'星空 × 夜空']
  ];
  function combination(p){
    return combos.findIndex(([,fur,color])=>p.fur===fur&&p.color===color&&p.outfit>0&&p.hair>0&&
      (p.furCharm||p.accessory&&p.accessory!=='none'||p.extra?.left||p.extra?.right||p.extra?.neck));
  }
  const secret=i=>i>=125&&i<217;
  const kpop=i=>i>=195&&i<217;
  const rarity=i=>secret(i)?'SECRET':i>=217?'UR':i<11?'N':i<26?'R':i<50?'SR':i<70?'R':i%10>=8?'UR':i%10>=5?'SSR':'SR';
  const count=n=>Number.isSafeInteger(n)&&n>0?Math.min(99999999,n):0;
  const map=data=>Object.fromEntries(Object.entries(data||{}).filter(([,v])=>count(v)>0));
  function read(s={}){
    const c=s.club||{},d=new Date(),idx=(v,n,def=0)=>Number.isInteger(v)&&v>=0&&v<n?v:def;
    const list=(xs,keys)=>Array.isArray(xs)?[...new Set(xs.filter(x=>keys.includes(x)))]:[];
    return {
      found:list(c.found,extraIds),band:list(c.band,cast).slice(0,5),keysUsed:count(c.keysUsed),shows:count(c.shows),
      wear:map(c.wear),skills:map(c.skills),subjects:map(c.subjects),rescued:map(c.rescued),
      links:map(c.links),gifts:map(c.gifts),wins:map(c.wins),visits:map(c.visits),sets:map(c.sets),births:map(c.births),
      season:idx(c.season,4,Math.floor((d.getMonth()+10)%12/3)),time:idx(c.time,3,d.getHours()<6||d.getHours()>=19?2:d.getHours()>=16?1:0),
      weather:idx(c.weather,3),pet:idx(c.pet,4),care:count(c.care),best:count(c.best),boss:count(c.boss),damage:count(c.damage),
      streak:count(c.streak),run:typeof c.run==='string'?c.run:'',title:idx(c.title,111),
      room:idx(c.room,13),party:map(c.party),arcade:count(c.arcade)
    };
  }
  const hp=n=>15+Math.min(n,12)*5;
  const unlocked=(s,id)=>!isExtra(id)||(Array.isArray(s?.club?.found)&&s.club.found.includes(id));
  let packs=new Map();
  const setPacks=items=>{packs=new Map(items.map(x=>[x.id,x.subject]))};
  function record(c,s,a,prev){
    if(!a.packId||a.retry)return;
    const correct=a.correct&&!a.timeout;
    if(a.runId!==c.run){c.run=a.runId||'';c.streak=0}
    if(!correct){c.streak=0;return}
    const partner=a.partner||s.wardrobe?.character||'cat',id=cast.includes(partner)?partner:'cat';
    const gear=s.wardrobe?.[id]?.outfit||0;
    const subject=packs.get(a.packId)||'そのほか';
    for(const [bag,key] of [[c.subjects,subject],[c.skills,id+'-'+subject],[c.wear,id+'-'+gear]])bag[key]=count(bag[key])+1;
    if(a.itemId&&prev.wrong&&!a.hint&&!c.rescued[a.itemId])c.rescued[a.itemId]=1;
    c.streak++;c.best=Math.max(c.streak,c.best);
    c.damage+=Math.min(4,c.streak);
    if(c.damage>=hp(c.boss)){c.damage-=hp(c.boss);c.boss++}
    if(c.boss>=3&&!c.found.includes('sumire'))c.found.push('sumire');
    if(!c.found.includes('suzu')&&Object.keys(c.rescued).length>=3)c.found.push('suzu');
  }
  const wear=(s,id,i)=>count(s?.club?.wear?.[id+'-'+i]);
  const evolution=(s,id,i)=>[15,50,120].filter(v=>wear(s,id,i)>=v).length;
  const score=(c,id,p,n)=>{
    const genres=Wardrobe.genres(id,p.outfit);
    const style=[['ストリート','スポーツ','裏原','サブカル'],['和装・歴史','現代','季節','制服'],['バンド','ライブロック','テクノポップ']][n];
    const colors=[[8,13,14,15,16],[1,2,3,4,5,6,17,18],[7,8,9,11,14,15,16,19]][n];
    return [[genres.some(g=>style.includes(g)),40,style.join('・')],[colors.includes(p.color),25,'髪色　'+colors.map(i=>Salon.palette[i][0]).join('・')],
      [p.fur>0,15,'耳・しっぽ'],[!!(p.furCharm||p.accessory!=='none'||p.extra?.neck||p.extra?.hat),10,'飾り'],[!!p.hair,10,'髪型を変更']];
  };
  const total=s=>StudyProgress.campusView(s).total;
  function stats(s,c=read(s)){
    const t=total(s),h=Object.keys(c.rescued).length,places=Object.keys(c.visits).length;
    const points=t+20*c.shows+10*c.boss+5*h+3*places;
    return {t,h,places,points,rank:Math.floor(Math.sqrt(points/12))+1,keys:Math.max(0,Math.floor(t/12)-c.keysUsed),practice:Math.max(0,t-12*c.shows)};
  }
  const awards=[
    ['正解','ひらめき',s=>s.t,10],['連続正解','連撃',(_,c)=>c.best,1],['ボス撃破','星の騎士',(_,c)=>c.boss,1],
    ['克服','挑戦者',s=>s.h,1],['宝箱','鍵の番人',(_,c)=>c.keysUsed,1],['ライブ','音の旅人',(_,c)=>c.shows,1],
    ['訪問先','街の案内人',s=>s.places,1],['お世話','小さな飼い主',(_,c)=>c.care,1],['最高親密度','心の友',(_,c,s)=>Math.max(0,...Object.values(StudyProgress.campusView(s).bonds)),5],
    ['ゲームの星','星拾い',(_,c)=>c.arcade,1],['学園ランク','学園の星',s=>s.rank,1]
  ];
  function honors(s,c=read(s)){
    const v=stats(s,c);
    return awards.flatMap(([label,name,get,step])=>{
      const value=get(v,c,s);
      return ['初級','見習い','一人前','上級','達人','名人','師匠','王者','伝説','神話'].map((rank,i)=>({
        label,name:name+'・'+rank,value,target:step*(i+1),earned:value>=step*(i+1)
      }));
    });
  }
  const kGoals=[
    ['shows',1],['boss',2],['keysUsed',2],['best',8],['rescued',4],['shows',4],['keysUsed',5],['wins',1],['boss',6],['rescued',10],['shows',6],['best',12],
    ['shows',8],['boss',10],['keysUsed',12],['rescued',15],['sets',2],['shows',12],['boss',16],['keysUsed',20],['wins',3],['shows',20]
  ];
  const nextShow=shows=>kGoals.find(([key,target])=>key==='shows'&&target>shows)?.[1];
  const goalText={
    shows:['ライブを開催','回','正解12問で1公演。放課後の「バンド」で5人の担当を決めよう。'],
    boss:['星の図書館のボスを撃破','回','勉強や高校入試で連続正解すると、最大4ダメージ。とちゅうで終えても残りHPはそのまま。'],
    keysUsed:['宝箱を開ける','個','正解12問につき鍵1本。放課後の「挑戦」で開けよう。'],
    best:['連続で正解','問','同じセットの中で連続正解しよう。解き直しは対象外。'],
    rescued:['苦手を克服','問','以前まちがえた問題を、通常の出題でヒントなしで正解。1問につき一度だけ。'],
    wins:['別のお題で優勝','回','放課後の「コーデ」で80点以上に挑戦しよう。'],
    sets:['秘密のコーデを発見','種類','放課後の「図鑑」を参考に、髪・服・飾り・耳を合わせて保存しよう。']
  };
  function goal(s,i){
    const c=s.club||{};
    let label,unit,hint,now,target,key;
    if(kpop(i)){
      [key,target]=kGoals[i-195];
      [label,unit,hint]=goalText[key];
      now=['wins','rescued','sets'].includes(key)?Object.keys(map(c[key])).length:count(c[key]);
    }else if(i<220){
      label=themes[i-217]+'で優勝';unit='回';hint='放課後の「コーデ」でこのお題に挑戦。80点以上で優勝。';
      now=count(c.wins?.[i-217]);target=1;key='審査';
    }else if(i<225){
      const subject=subjects[i-220];label=subject+'で正解';unit='問';hint='勉強・高校入試の'+subject+'を選ぼう。教科別カウントは今回の更新から。';
      now=count(c.subjects?.[subject]);target=30;key=subject;
    }else{
      label='特別衣装を集める';unit='着';hint='コーデ3部門と教科マスター5教科をすべて達成しよう。';
      target=8;now=special.slice(0,8).filter((_,n)=>!goal(s,217+n).remaining).length;key='図鑑';
    }
    return {label,hint,unit,key:kpop(i)?label:key,target,now,remaining:Math.max(0,target-now)};
  }
  function act(s,kind,value){
    const a=StudyProgress,v=a.campusView(s),id=v.id,c=read(s),st=stats(s,c);
    const w=a.readWardrobe(s),pick=w[id],day=a.localDate();
    const between=(n,k)=>Number.isInteger(n)&&n>=0&&n<k;
    let message='';
    if(kind==='place'&&between(value,13)){
      c.room=value;
      if(value)c.visits[value]=1;
    }else if(['weather','season','time','pet'].includes(kind)&&between(value,kind==='season'||kind==='pet'?4:3)){
      c[kind]=value;
    }else if(kind==='explore'&&(value===c.room||!c.room&&value===2)){
      if(value===10)c.party.shell=1;
      if(value===4&&c.time===2)c.party.star=1;
      if(value===2&&c.season===0)c.party.seed=1;
      message=['','ふわふわのお布団でひと休み。','小さな芽が出た！','風に洗濯物がゆらゆら。','ひときわ明るい星を発見！','特製ココアでひと休み。','おそろいのバッジを選んだ。','舞台の照明がついた！','','湯けむりの向こうに虹が見えた。','貝がらから波の音がする。','ただいま音合わせ中。','古い星図を開いた。'][value];
    }else if(kind==='care'&&c.pet&&c.care<1+Math.floor(st.t/5)){
      c.care++;message='うれしそうにすり寄ってきた！';
    }else if(kind==='birthday'&&bio(id).birthday===day.slice(-5)&&c.births[id]!==Number(day.slice(0,4))){
      c.births[id]=Number(day.slice(0,4));message='お祝いありがとう！ おそろいのピアスを贈るね。';
    }else if(kind==='gift'&&count(c.gifts[id])<10&&Math.floor(v.bond/10)>count(c.gifts[id])){
      c.gifts[id]=count(c.gifts[id])+1;message='手紙と一緒にネックレス「'+Boutique.catalog.neck[1][19+c.gifts[id]]+'」をもらった！';
    }else if(kind==='play'&&v.guest&&['study','game','sofa'].includes(value)){
      const pair=[id,v.guest].sort().join('-');
      c.links[pair]=count(c.links[pair])+1;
      message=pairLine(id,v.guest,c.links[pair],value);
    }else if(kind==='band'&&Array.isArray(value)&&value.length===5&&new Set(value).size===5&&value.every(k=>[id,...v.visitors].includes(k))){
      message=c.band.length===5?'バンドの編成を保存したよ！':'5人のバンドを結成！';
      c.band=value;c.party.band=1;
    }else if(kind==='live'&&st.practice>=12&&c.band.length===5&&c.band.every(k=>[id,...v.visitors].includes(k))){
      c.shows++;message='第'+c.shows+'回公演！';
    }else if(kind==='contest'&&between(value,3)){
      const points=score(c,id,pick,value).reduce((sum,[ok,n])=>sum+(ok?n:0),0);
      if(points>=80)c.wins[value]=1;
      message=points+'点！ '+(points>=80?'優勝！ 「'+special[value]+'」を獲得。':'お題に合う服で再挑戦しよう。');
    }else if(kind==='title'&&(value===0||honors(s,c)[value-1]?.earned)){
      c.title=value;
    }else if(kind==='arcade'&&between(value,11)){
      c.arcade=Math.max(c.arcade,value);message='星を'+value+'個キャッチ！';
    }else if(kind==='chest'&&st.keys>0){
      c.keysUsed++;message='宝箱から「'+Boutique.reward(c.keysUsed)+'」が出た！';
    }else return null;
    const conditions=[c.party.shell,c.party.band,Object.keys(c.wins).length,c.party.star,c.care>=3,c.arcade>=3,c.party.seed,st.h>=3,c.boss>=3,c.keysUsed>=3];
    for(const [n,f] of hidden.entries())if(conditions[n]&&!c.found.includes(f.id)){
      c.found.push(f.id);message+='　'+f.name+'が仲間になった！';
    }
    const unlocked=kLooks.filter((_,n)=>goal(s,n+195).remaining&&!goal({club:c},n+195).remaining);
    if(unlocked.length)message+='　'+titles+'「'+unlocked.join('」「')+'」を獲得！';
    return {club:c,message:message.trim()};
  }
  function pairLine(id,guest,n,k){
    const i=(cast.indexOf(id)+cast.indexOf(guest))%4;
    return (n===3?'ふたりの約束！ ':'')+({
      sofa:['毛布を半分こしたよ。','音のない映画に声をつけて大笑い。','うたた寝の間に、肩にそっと毛布が。','窓辺の猫と三人でひなたぼっこ。'],
      study:['交代で先生役になったよ。','暗記の歌を作って一緒に歌った。','お互いのノートに応援の絵を描いた。','二人でなぞなぞを出し合った。'],
      game:['しりとり対決は引き分け！','積み木で街を作った。','手拍子を合わせて新曲ができた。','かくれんぼ。しっぽが見えてるよ！']
    })[k][i];
  }
  window.Festival={titles,nextShow,kLooks,special,subjects,themes,hidden,isExtra,cast,locations,times,skies,seasons,bio,combos,combination,
    secret,kpop,rarity,read,record,act,stats,honors,goal,unlocked,setPacks,hp,wear,evolution,score};
})();
