(()=>{
 const api=StudyProgress, key='hidamari.school.v1';
 const routes=['友情','恋愛','勝負','謎解き','舞台'];
 const choices=[
 ['二人のノートを完成させる','仲間全員を舞台に呼ぶ'],
 ['終演後に気持ちを伝える','手紙を楽譜に挟む'],
 ['最後まで一対一で勝負','ライバルとチームを組む'],
 ['古い楽譜の署名を調べる','窓辺の足跡を追う'],
 ['歌で客席を盛り上げる','照明で星空を作る']
 ];
 const base=[0,2,4,12,16],alt=[6,8,10,14,18];

 const titles='余白の約束 親友の合図 ふたりの帰り道 アンコールのあとで 放課後の再戦 ふたりの王者 手拍子の輪 永久部員 返事は明日 一枚の五線紙 最強の補欠 無敵のタッグ 先輩の落書き 時を越えた合奏 小さな訪問者 名探偵の放課後 鼻歌の帰り道 伝説の大合唱 紙の星座 銀河のカーテンコール'.split(' ');
 const extra=[
 ['表紙のひもは蝶結び。誰かが楽譜を運んだと考えた理由は？','ひもを結び直してある','雨が降った','窓が開いている','結び目には人の手が要る。','指先で結び目をたどる。裏に、見慣れない筆跡があった。'],
 ['赤い丸の横には「一枚目、乾かし中」。探しているのは？','乾いた地図','ぬれた楽譜','新しい傘','一枚目は曲の冒頭だ。','私は地図を窓にかざした。足跡が線になって浮かぶ。'],
 ['一枚だけ離れていたのはなぜ？','誰かが破いた','曲が変わった','窓に貼りついた','吹き込んだ雨のせいだ。','ガラスを伝って、水滴がひとつ落ちた。'],
 ['去年の進行表。放送係は私が黙った七秒間、どうした？','音楽を流した','マイクを切らずに待った','幕を下ろした','赤ペンの指示に従った。','今度は私が動く番だ。ケースを手前に引き寄せた。'],
 ['私が譜面台に返した合図は？','二度のノック','一度の拍手','口笛','去年と同じ間隔で二度。','向こう側に誰かがいる。それだけで、胸いっぱいに息を吸えた。']
 ];
 const first={hero:'luna',title:'放課後、消えた楽譜',prize:'雨音の五線譜',ends:titles.map((t,i)=>[t,...NovelEnds[i]]),
 chapters:SchoolStory.map((ch,n)=>{
   const [q,a,b,c,hint,next]=extra[n];
   return {...ch,pages:NovelOne[n],questions:[{q,choices:[a,b,c],answer:[0,1,2,1,0][n],hint,next},...ch.questions]};
 })};
 const books=[first,...Vol234,...Vol567,...Vol8910,...Vol111213,...Vol141516,...Vol171819,...Vol20,...Vol21,...Vol22];
 window.SchoolBookTitles=Object.fromEntries(books.map(b=>[b.hero,b.title]));
 const forkFor=b=>window.SchoolForks?.[b.hero];
 const council=window.CouncilEpisode;
 const inDuel=()=>!!council&&book===council;
 let inFork=false;
 const chapter=n=>inFork&&n>=2?forkFor(book).chapters[n-2]:book.chapters[n];
 const chapterTitle=n=>inDuel()?'生徒会対決　'+(n===4?'最終戦':'第'+(n+1)+'戦'):volume(book)+(inFork?' 別編':'')+' ・ 第'+(n+1)+'話';
 const endingsFor=b=>[...b.ends,...(forkFor(b)?.ends||[])];
 const seenFor=b=>{
   const ends=records[b.hero]?.ends;
   return new Set([...(Array.isArray(ends)?ends:[]),...(b===first?legacy:[])]);
 };
 const open=document.createElement('button');
 open.id='schoolOpen';open.textContent='ストーリーモード';
 document.querySelector('#titleMenu .home-board').append(open);
 const modal=document.createElement('dialog');
 modal.id='school';modal.setAttribute('aria-label','ひだまり学園の本棚');
 document.body.append(modal);
 let state,looks,lv,hero,partner,book,body,header,route,side,answers,page,records,selected=0;
 const name=id=>Wardrobe.name(id);
 // Guard browser Back on devices which do not fire dialog.cancel on Back.
 let attempting=false,historyGuard=false,readingGen=null;
 const levelGoal=()=>'勉強 Lv.5 まで あと'+Math.max(0,api.totalXpForLevel(5)-(state.experienceTotal||0))+' XP';
 // Log answered questions only. Reading pages, decisions, exit prompts and
 // background time do not count. Story answers must not grant study XP.
 let storyRun,questionClock;
 function newStoryRun(){
   storyRun=crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
   questionClock=null;
 }
 function syncStoryClock(){
   const clock=questionClock;
   if(!clock)return;
   const now=performance.now();
   if(clock.since!==null)clock.elapsed+=Math.max(0,now-clock.since);
   clock.since=modal.open&&!document.hidden&&!modal.querySelector('dialog[open]')?now:null;
 }
 document.addEventListener('visibilitychange',syncStoryClock);
 function recordStoryAnswer(ok){
   if(!questionClock)return;
   syncStoryClock();
   const {startedAt,elapsed}=questionClock;
   questionClock=null;
   const generation=readingGen,endedAt=Date.now(),day=api.localDate(new Date(endedAt));
   const row={day,runId:storyRun,packId:'story:'+(inDuel()?'council':book.hero),retry:false,
     startedAt:Math.min(startedAt,endedAt),endedAt,answered:1,correct:Number(ok),timeouts:0,
     studyMs:Math.min(600000,Math.round(elapsed))};
   api.withLockedState(({read,write})=>{
     const snapshot=read(),next=snapshot.state;
     if(snapshot.archiveFailed||(next.gen||'')!==generation)return;
     const days=next.storyDaily??={},prev=days[day]||{answered:0,correct:0,studyMs:0};
     days[day]={answered:prev.answered+1,correct:prev.correct+row.correct,studyMs:Math.min(86400000,prev.studyMs+row.studyMs)};
     for(const old of Object.keys(days).sort().slice(0,-400))delete days[old];
     api.mergeStudyLog(next,row);
     const saved=write(next,snapshot.raw,false,false,generation);
     if(!saved.ok&&!saved.changed)throw Error('story activity');
   }).catch(()=>{
     if(modal.open&&storyRun===row.runId&&!modal.querySelector('.log-error')){
       add('p','今回の学習ログを保存できませんでした。','warning log-error').setAttribute('role','status');
     }
   });
 }
 function guardAttempt(){
   history.pushState({...history.state,schoolAttempt:true},'');
   historyGuard=true;
 }
 function leave(){
   if(!attempting){modal.close();return}
   const current=modal.querySelector('dialog[open]');
   if(current){current.close();return}
   const ask=add('dialog','','fork-info',modal);
   ask.setAttribute('aria-label','物語を閉じますか？');
   ask.style.cssText='width:min(82vw,320px);margin:auto;padding:18px;box-sizing:border-box';
   add('strong','物語を閉じますか？','',ask);
   add('p',answers.length+' / 20問 回答済み。今閉じると、次回は'+(inDuel()?'第1戦':'第1話')+'からです。','',ask);
   button('物語を続ける',()=>ask.close(),'primary',ask);
   button('閉じてホームへ',()=>{ask.close();modal.close()},'',ask);
   ask.onclose=()=>{ask.remove();syncStoryClock()};
   ask.showModal();syncStoryClock();
 }
 modal.addEventListener('cancel',e=>{
   if(e.target!==modal)return;
   e.preventDefault();leave();
 });
 modal.addEventListener('close',()=>{
   attempting=false;
   questionClock=null;readingGen=null;
   if(historyGuard&&history.state?.schoolAttempt)history.back();
   historyGuard=false;
 });
 window.addEventListener('popstate',e=>{
   if(!historyGuard||!modal.open||e.state?.schoolAttempt)return;
   historyGuard=false;
   if(attempting)guardAttempt();
   leave();
 });
 const unlocked=id=>api.wardrobeLevel(state,id,lv)>=api.WARDROBE_LEVELS[id].hair[0];
 function load(){
   state=api.read().state;looks=api.readWardrobe(state);
   lv=api.levelFromExperience(state.experienceTotal||0);
   records=state.storyBooks||{};
 }
 function recordsChanged(){
   questionClock=null;attempting=false;readingGen=null;
   frame('ひだまり学園　／　本棚');
   add('h2','成績が入れ替わりました');
   add('p','別の記録に続きが混ざらないよう、物語を閉じました。もう一度ホームから本棚を開いてください。','warning');
   button('ホームへ',()=>modal.close());
 }
 window.addEventListener('storage',e=>{
   if(modal.open&&readingGen!==null&&(e.key===null||e.key===api.STORAGE_KEY)&&api.currentGen()!==readingGen)recordsChanged();
 });
 function add(tag,text,cls='',parent=body){
   const el=document.createElement(tag);
   el.className=cls;el.textContent=text;parent.append(el);return el;
 }
 function button(text,act,cls='primary',parent=body){
   const b=add('button',text,cls,parent);b.onclick=act;return b;
 }
 function art(id){
   const p=looks[id],a=DressArt.draw(id,p.hair,p.outfit,'wave',p.color,p);
   a.setAttribute('viewBox','20 0 480 480');return a;
 }
 function stamp(id){
   const el=document.createElement('span');el.className='mini-stamp';
   const w={...looks,character:id};
   if(DressArt.custom(w))el.append(DressArt.reaction(w,true));
   else el.style.background='url(home/stamps-a.webp) '+(id==='cat'?0:50)+'% 75% / 300% 500% no-repeat';
   return el;
 }
 function frame(title,game=false){
   modal.classList.toggle('in-duel',inDuel());
   modal.classList.remove('reading');modal.replaceChildren();header=add('header','','',modal);
   add('span',title,'',header);button('閉じる',leave,'',header);
   if(game){
     const hits=answers.filter(Boolean).length,misses=answers.length-hits;
     const label=misses>=10?'挑戦失敗':hits>=11?(answers.length===20?'結末を読むと記録':'合格ライン達成！'):misses===9?'次にミスすると失敗！':'あと'+(10-misses)+'回のミスで失敗';
     const box=add('div','','risk'+(misses>=8&&hits<11?' danger':''),header);box.setAttribute('role','status');
     box.innerHTML='<div><span>'+answers.length+'/20問・'+hits+'正解</span><strong>'+label+'</strong></div><div aria-hidden="true">'+Array.from({length:10},(_,i)=>'<i class="'+(i<misses?'used':'')+'"></i>').join('')+'</div>';
     if(inDuel()){
       box.querySelector('span').textContent='自分 '+hits+' 対 '+misses+' 生徒会';
       box.querySelector('strong').textContent=misses>=10?'敗退':hits>=11?(answers.length===20?'結末を読むと記録':'勝利確定！'):misses===9?'次のミスで敗退！':'あと'+(10-misses)+'ミスで敗退';
     }else if(answers.length<8&&forkFor(book)&&!api.forkAvailable(state,book.hero)){
       const need=api.forkTarget-hits;
       add('div',need<=0?'✦ 別編の条件達成！ 第2話の後で選べます':need>8-answers.length?'✦ この巻をクリアして別編を解放しよう':'✦ 第2話までにあと'+need+'問正解で別編解放','',box);
     }
   }
   body=add('article','','',modal);modal.scrollTop=0;
 }
 function scene(id){
   const bg=document.createElement('div');bg.className='school-scene';
   if(id!==hero){bg.classList.add('pair');bg.append(art(hero))}
   bg.append(art(id));body.before(bg);
 }
 function volume(b){return '第'+(books.indexOf(b)+1)+'巻'}
 // Break the narrow cover titles at a phrase boundary. The text itself stays intact.
 const coverBreaks=['放課後、','朝七時、','アイリスと','最後の一冊は','返却日は','笑わない','八番レーン','氷のエースと','委員長の','','セリーヌと','ノワールの','エトワールの','','','青い傘の','赤い竜の','雲の上の','雨を聴く','会長の最後の','ソルと','明日の私に'];
 // A standalone challenge. Keep its record, route and ending ids outside
 // the numbered volumes; the reading controls and partner notes are shared.
 function councilTile(){
   if(!council)return;
   const available=api.councilOpen(state);
   const tile=button('',councilIntro,'council-tile');
   tile.id='councilOpen';
   tile.disabled=!available;
   add('small','番外編　生徒会対決','',tile);
   add('strong',council.title,'',tile);
   const best=state.councilMatch;
   add('span',!available?'勉強Lv.5 ＋ 第1巻クリアで解放':best?'最高 '+best.score+' 点　結末 '+best.ends.length+' / 3':'5人の役員に挑む　›','',tile);
 }
 function councilIntro(){
   load();
   if(!api.councilOpen(state))return shelf();
   book=council;inFork=false;
   hero=preferred==='girl'?'girl':'cat';
   partner='luna';
   frame('番外編　／　生徒会対決');
   const cover=add('div','','council-cover');
   add('small','生徒会からの通告','',cover);
   add('h2',council.title,'',cover);
   add('p','放課後の自習室がなくなる。ルナと二人で、閉鎖を決めた生徒会に異議を申し立てよう。');
   const line=add('div','','council-officers');
   for(const ch of book.chapters){
     const member=add('div','','',line);
     member.append(stamp(ch.opponent));
     add('span',name(ch.opponent),'',member);
   }
   add('div','全5戦・20問。正解でこちらに1点、ミスで生徒会に1点。11点で勝利、10回ミスで敗退です。','log');
   button('生徒会に挑む',beginDuel).id='councilStart';
   button('本棚に戻る',shelf,'');
   if(state.councilMatch)proof();
 }
 function beginDuel(){
   load();
   if(api.currentGen()!==readingGen)return recordsChanged();
   if(!api.councilOpen(state))return shelf();
   answers=[];consulted.length=0;page=0;
   newStoryRun();attempting=true;
   if(!historyGuard)guardAttempt();
   read();
 }
 function councilFace(ch){
   const badge=add('div','','council-face');
   badge.append(stamp(ch.opponent));
   add('span',ch.role+'　'+name(ch.opponent),'',badge);
 }
 // One worked diagram per round. Keep it off the question and hint pages.
 function councilEvidence(key){
   if(!key)return;
   const row=(count,draw)=>Array.from({length:count},(_,i)=>draw(i)).join('');
   const label=(x,y,txt,color='#273453')=>`<text x="${x}" y="${y}" fill="${color}">${txt}</text>`;
   let alt,graphic;
   switch(key){
     case 'attendance':
       alt='月曜から順に8、12、9、11、10人。平均の10人を破線で示す。';
       graphic=[8,12,9,11,10].map((v,i)=>{
         const x=24+i*43;
         return `<rect x="${x-13}" y="${90-v*5}" width="26" height="${v*5}" rx="3" fill="#86dbce"/>`+
           label(x,81,v)+label(x,108,'月火水木金'[i]);
       }).join('')+`<path d="M4 40H229" stroke="#a62e43" stroke-width="2" stroke-dasharray="5 3"/>
         <path d="M4 90H224" stroke="#33496b"/>`+label(259,34,'平均','#a62e43')+label(259,54,'10人','#a62e43');
       break;
     case 'lamps':
       alt='ランプ6台の下に2席ずつ。全部で12席。';
       graphic=row(6,i=>`<g transform="translate(${25+46*i} 12)">
         <path d="M0 0V8" stroke="#273453" stroke-width="2"/>
         <path d="M-9 19L-21 64H21L9 19" fill="#ffedb9"/>
         <circle cy="19" r="5" fill="#eea420"/>
         <path d="M-13 18Q0 -8 13 18Z" fill="#24796b" stroke="#195a50"/>
         <g fill="#3e4c80"><rect x="-18" y="39" rx="4" width="16" height="19"/>
         <rect x="2" y="39" rx="4" width="16" height="19"/></g></g>`)+label(140,99,'2席ずつ × 6台 ＝ 12席');
       break;
     case 'desks':
       alt='窓際は4席。残る2列には2人組が2組ずつ座れる。';
       graphic=label(51,26,'窓際の席')+label(51,62,'相談席')+label(51,94,'相談席')+
         row(4,i=>`<rect x="${101+i*44}" y="9" width="37" height="23" rx="4" fill="#d4ddeb"/>`)+
         row(4,i=>`<g transform="translate(${101+(i%2)*88} ${39+32*Math.floor(i/2)})">
           <rect width="81" height="28" rx="7" fill="#d7f5ec" stroke="#297865"/>
           <g fill="#217260"><circle cx="11" cy="14" r="5"/><circle cx="70" cy="14" r="5"/></g>
           ${label(40,20,(i+1)+'組目','#19483b')}</g>`);
       break;
     case 'votes':
       alt='青の18枚と黄色の12枚を合わせると、50枚中30枚が残したいと回答。';
       graphic=[['青',18,20,'#649fe8'],['黄',12,30,'#f2bf50'],['計',30,50,'#5ac4b5']].map(([name,n,total,color],i)=>{
         const y=i*32+12;
         return label(15,y+16,name)+`<rect x="34" y="${y}" width="${total*3.25}" height="20" rx="3" fill="#dbe2ee"/>
           <rect x="34" y="${y}" width="${n*3.25}" height="20" rx="3" fill="${color}"/>`+label(241,y+16,n+' / '+total);
       }).join('');
       break;
     case 'rule':
       alt='机に猫を出した人は、着席した人の一部。座っても猫を出さない人がいてよい。';
       graphic=`<rect x="5" y="7" width="270" height="96" rx="20" fill="#eef1ff" stroke="#515889"/>
          <rect x="26" y="42" width="228" height="47" rx="20" fill="#d4f6ec" stroke="#227265"/>`+
          label(140,30,'着席した人')+label(140,71,'机に猫を出した人','#185745');
       break;
     default:return;
   }
   const el=add('div','','council-evidence');
   el.innerHTML=`<svg viewBox="0 0 280 114" role="img" aria-label="${alt}" text-anchor="middle">${graphic}</svg>`;
 }
 function duelResult(q,ok,n,i,asked){
   const failed=answers.filter(a=>!a).length>=10;
   const ch=chapter(n);
   councilFace(ch);
   add('strong',ok?'正解　こちらに1点':'生徒会に1点',ok?'duel-good':'duel-miss');
   add('div','正解　'+q.choices[q.answer]+'\n'+q.hint,'log');
   councilEvidence(q.evidence);
   if(failed){
     add('h2','採決の結果、閉鎖が決定','council-loss');
     add('p',council.failure,'novel');
     button('第1戦から再挑戦',beginDuel).id='councilRetry';
     button('本棚へ',shelf,'');
     return;
   }
   add('p',afterAnswer(n,i),'novel');
   if(asked)partnerReaction(n,i,ok,true,false);
   if(i<3){button('次の問いへ',quiz);return}
   const pts=answers.slice(-4).filter(Boolean).length;
   const verdict=add('div','','duel-verdict');
   add('strong','第'+(n+1)+'戦　'+pts+' 対 '+(4-pts)+'　'+(pts>2?'勝ち':pts===2?'引き分け':'負け'),'',verdict);
   add('div',pts>2?ch.won:pts===2?ch.draw:ch.lost,'',verdict);
   page=0;
   if(n===4)button('結末を読む',finishDuel);
   else button(n===3?'最終戦　会長に挑む':'第'+(n+2)+'戦へ',read);
 }
 function proof(){
   const match=state.councilMatch;
   const card=add('section','','council-proof');
   add('small','ひだまり学園　／　生徒会対決','',card);
   add('h2','自習室の鍵　勝利証','',card);
   add('strong','最高 '+match.score+' 点　・　結末 '+match.ends.length+' / 3','',card);
   council.ends.forEach(([title],index)=>add('div',match.ends.includes(index)?'✦ '+title:'◇ '+[11,15,19][index]+'点からの結末','',card));
 }
 async function finishDuel(){
   const score=answers.filter(Boolean).length;
   if(answers.length!==20||score<11)return;
   const end=api.councilEnding(score);
   const [title,...lines]=council.ends[end];
   frame('採決');add('p','勝利証を記録しています…');
   const seq=body;
   let result;
   try{result=await api.finishCouncil(score,readingGen)}catch{}
   if(seq!==body||!modal.open)return;
   if(result?.reason==='changed'||api.currentGen()!==readingGen)return recordsChanged();
   if(!result?.ok){
     frame('採決');add('p','勝利証を記録できませんでした。','warning');
     button('保存し直す',finishDuel);button('本棚へ',shelf,'');return;
   }
   load();attempting=false;
   function ending(i){
     frame('生徒会対決　／　終章');
     if(i<pagesFor(lines).length){
       illustrated({title,scene:'夕暮れの自習室'},lines,i,ending,()=>ending(i+1),'勝利証へ');
       return;
     }
     add('h2','勝利！　'+score+' 対 '+(20-score));
     add('p',title);
     proof();
     button('本棚に戻る',shelf);
   }
   ending(0);
 }
 function shelf(){
   book=null;
   attempting=false;
   load();inFork=false;hero=preferred;frame('ひだまり学園　／　本棚');
   add('small','勉強 Lv.'+lv+'　　読了 '+books.filter(b=>api.storyClear(state,b.hero)).length+' / 22');
   add('h2','放課後の物語');
   const next=books.find(b=>api.storyBookOpen(state,b.hero)&&!api.storyClear(state,b.hero));
   if(next){
     const entry=add('div','','start-book');
     add('small',lv<5?levelGoal():'次に読む物語', '',entry);
     add('strong',volume(next)+'・第1話「'+next.chapters[0].title+'」','',entry);
     add('span','本編か別編をクリアすると、次の巻が開きます。','',entry);
   }else add('p','全22巻を読了！　別編や、まだ見ぬ結末を探そう。');
   councilTile();
   const grid=add('div','','shelves');
   books.forEach((b,i)=>{
     const available=api.storyBookOpen(state,b.hero);
     const tile=button('',()=>{selected=i;book=b;detail()},'cover',grid);
     tile.disabled=!available;
     tile.style.setProperty('--h',(i*67+229)%360);
     const imprint=add('small','','',tile);
     add('span',volume(b),'',imprint);
     add('span',name(b.hero),'',imprint);
     const portrait=add('span','','book-portrait',tile);
     portrait.setAttribute('aria-hidden','true');
     portrait.append(stamp(b.hero));
     const title=add('strong',b.title,'',tile),prefix=coverBreaks[i];
     if(prefix&&b.title.startsWith(prefix))title.replaceChildren(prefix,document.createElement('wbr'),b.title.slice(prefix.length));
     const status=add('span','','book-status',tile);
     if(!available){
       add('span',i+'巻クリアで解放','book-lock',status);
       tile.setAttribute('aria-label',volume(b)+' '+b.title+'　ロック中。第'+i+'巻クリアで解放');
       return;
     }
     const offset=api.firstForkEnding(b.hero);
     const seen=[...seenFor(b)];
     const other=seen.some(n=>n>=offset);
     if(api.storyClear(state,b.hero))add('span',other&&seen.some(n=>n<offset)?'両編読了':other?'別編読了':'本編読了','seal',status);
     if(forkFor(b)&&api.forkAvailable(state,b.hero)&&!other)add('span','別編あり','fork-tag',status);
     if(!status.childElementCount)add('span','読む','cover-read',status);
   });
   if(selected>3)grid.children[selected].scrollIntoView({block:'center'});
 }
 function detail(){
   if(!api.storyBookOpen(state,book.hero))return shelf();
   frame(volume(book)+'　'+name(book.hero));scene(book.hero);
   add('h2',book.title);add('p',book.chapters[0].pages[0]);
   add('div','全5話・20問。11問以上正解して「結末を読む」でクリア。10回ミスで失敗。閉じると最初から。','log');
   const openPath=api.forkAvailable(state,book.hero);
   const info=add('div','','fork-info');
   if(!forkFor(book))add('span','別編を読み込めませんでした。本編は遊べます。','',info);
   else {
   add('strong',openPath?'✦ 別編「'+forkFor(book).title+'」':'✦ もうひとつの物語','',info);
   add('span',openPath?'第2話の終わりで本編と別編を選べます。':'第2話までに8問中'+api.forkTarget+'問正解、またはこの巻をクリアすると解放。','',info);
   }
   if(hero===book.hero)add('small','この巻では'+name(hero==='cat'?'girl':'cat')+'の視点で読みます。');
   button(lv<5?levelGoal():'第1話「'+book.chapters[0].title+'」から読む',start).disabled=lv<5;
   button('主人公を変更　・　'+name(hero),pick,'');
   button('本棚に戻る',shelf,'');
   if(api.storyClear(state,book.hero))certificate();
   else add('small','限定しおり「'+book.prize+'」');
   const all=endingsFor(book),seen=[...seenFor(book)].filter(id=>all[id]);
   if(seen.length){
     add('h2','結末　'+seen.length+' / '+all.length);
     for(const id of seen)add('div',(id>=book.ends.length?'別編':'本編')+'　✦ '+all[id][0],'log');
   }
 }
 let legacy=[],preferred;
 function pick(){
   frame('主人公を選ぶ');
   const grid=add('div','','actors');
   for(const id of ['cat','girl',...api.roomRoster(state).filter(id=>id!=='cat'&&id!=='girl')]){
     const b=button('',()=>{
       preferred=hero=id;try{localStorage.setItem(key,JSON.stringify({hero,ends:legacy}))}catch{}
       detail();
     },'',grid);
     b.disabled=!unlocked(id);b.append(stamp(id),name(id));
     if(b.disabled){
       const done=api.entranceTotal(state);
       const needed=done?'入試であと'+(api.entranceGoals[id]-done):'入試'+api.entranceGoals[id];
       add('small',id==='girl'?'勉強 Lv.3':volume(books.find(b=>b.hero===id))+'クリア または '+needed+'問正解','',b);
     }
   }
   button('戻る',detail,'');
 }
 function start(){
   load();
   if((state.gen||'')!==readingGen)return recordsChanged();
   if(lv<5||!api.storyBookOpen(state,book.hero))return shelf();
   inFork=false;route=side=0;answers=[];page=0;
   consulted.length=0;
   newStoryRun();attempting=true;
   if(!historyGuard)guardAttempt();
   if(hero===book.hero)hero=hero==='cat'?'girl':'cat';
   if(book!==first){partner=book.hero;return read()}
   frame('第1巻　／　出会い');scene('luna');add('h2','音楽室の前で');
   add('p','こつ、こつ。\n戸を二度たたく音に、思わず振り向いた。廊下に立っていた二人が、空っぽの譜面台を指さす。\n「開演まで、あと一時間。ねえ、一緒に楽譜を探してくれない？」');
   for(const id of [hero==='cat'?'yuto':'cat',hero==='girl'?'michelle':'girl']){
     button(name(id)+'と探す',()=>{partner=id;read()});
   }
 }
 function prose(text){
   return text.replaceAll('{相棒}',name(partner)).replaceAll('{温室}','ルナ').replaceAll('{勝負}',hero==='leo'?'カイル':'レオ');
 }
 function sceneAsset(scene){
   const groups=[
     [/音楽|楽器/,'music'],[/図書|読書|文庫|製本|資料室|貸出机/,'library'],[/温室|園芸|飼育/,'green'],
     [/放送|調整|録音/,'radio'],[/舞台|上映|暗幕|体育館|天文|劇場|映写|視聴覚|スクリーン|人形劇/,'stage'],[/校庭|コース|レーン|運動|地点|ゴール/,'field'],
     [/廊下|階段|昇降|玄関|通り/,'hall'],[/庭|石畳|正門|校門|屋上|校舎裏|駅前|出発口/,'garden'],
     [/美術|工作|図工|理科|写真|印刷|倉庫|用具|準備|家庭|洗い/,'work']
   ];
   return 'home/scenes/'+(groups.find(([re])=>re.test(scene))?.[1]||'classroom')+'.webp';
 }
 function pagesFor(lines){
   const out=[];
   for(const line of lines){
     let part='';
     for(const sentence of prose(line).split(/(?<=[。！？」\n])/u)){
       if(!/^[」』]/.test(sentence)&&part.length+sentence.length>82&&part.trim()){out.push(part.trim());part=''}
       part+=sentence;
     }
     if(part.trim())out.push(part.trim());
   }
   return out;
 }
 // The clue is shown on the page where it enters the story. Endings and
 // alternate chapters keep their own scene instead of borrowing the main clue.
 const openings=[
   ['目覚まし時計',/目覚まし時計|六時五十二分/],['水たまりに浮かぶ月',/水たまり/],
   ['返却口の貸出カード',/貸出カード/],['銀の月の本',/銀の月/],
   ['放送室の葉書',/葉書/],['トラックのバトン',/バトン/],
   ['決勝線のストップウォッチ',/時計が滑り落ちた/],['予定が並ぶ手帳',/手帳/],
   ['手作りのプラネタリウム',/プラネタリウム/],['空っぽの額縁',/額縁/],
   ['机の中の黒い切符',/黒い切符/],['靴箱の前の銀色のチケット',/チケット/],
   ['封筒に残った種',/種が一粒/],['中庭の石に伸びる影',/中庭の古い石/],
   ['青い傘の手紙',/青い傘/],['赤い絵の具と金の紙',/金の紙/],
   ['花壇の空色の封筒',/空色の封筒/],['理科室の空き缶',/からっぽの缶/],
   ['会長の金の校章',/校章/],['昇降口のスピーカー',/下校のチャイム/],
   ['桜色のリボンのアルバム',/アルバム/]
 ];
 function clueFor(ch,text,idx){
   const n=book.chapters.indexOf(ch);
   if(inDuel()){
     const slot=n<0?5:n;
     return ['council',2,slot,['生徒会の封蝋と出席簿','ランプと予算の帳簿','通路に置かれた椅子','放課後の投書箱','生徒会の議場','夕焼けの自習室'][slot]];
   }
   if(n<0)return null;
   if(book===first){
     const scene=[
       [0,/去年の学園祭|体育館でマイク|^こつ、こつ。/,'去年の学園祭のマイク'],
       [0,/窓際の譜面台|青いひも|表紙をそっと/,'窓際の譜面台に青いひも'],
       [1,/宝探しの地図|赤い丸/,'温室に丸のついた地図'],
       [2,/私が持ってきたの|角から青いインク/,'温室で楽譜を見つめるルナ'],
       [3,/三つのダイヤル/,'放送室の黒いケース'],
       [4,/木箱の上/,'舞台袖で合図を返すルナ']
     ];
     const slot=scene.findIndex(([part,match])=>n===part&&match.test(text));
     return slot<0?null:['score-clues',2,slot,scene[slot][2]];
   }
   const i=books.indexOf(book)-1;
   if(n!==0||idx>4||!openings[i]?.[1].test(text))return null;
   const [sheet,cols,slot]=i<6?['clues-02',2,i]:i<12?['clues-08',2,i-6]:['clues-14',3,i-12];
   return [sheet,cols,slot,openings[i][0]];
 }
 function addClue([sheet,cols,slot,alt],parent=body){
   if(parent===body)body.classList.add('has-clue');
   const frame=add('div','','clue-window',parent);
   frame.setAttribute('role','img');frame.setAttribute('aria-label',alt);
   const cell=add('div','','clue-cell',frame);
   cell.style.backgroundImage='url("home/scenes/'+sheet+'.webp")';
   cell.style.backgroundSize=cols*100+'% 300%';
   cell.style.backgroundPosition=(slot%cols)*100/(cols-1)+'% '+Math.floor(slot/cols)*50+'%';
   cell.style.aspectRatio=cols===2?'1683 / 1402':'1';
   if(sheet==='clues-02'&&slot===0){
     // Keep the hands at 6:52, the time the reader needs for the first puzzle.
     add('span','','clue-clock',cell);
   }
 }
 function storyText(text,parent){
   const paragraph=add('p','','novel',parent);
   for(const part of text.split(/(「[^」]*」|こつ、こつ。)/u)){
     if(part.startsWith('「'))add('span',part,'spoken',paragraph);
     else if(part==='こつ、こつ。')add('span',part,'knock',paragraph);
     else paragraph.append(part);
   }
   return paragraph;
 }
 document.addEventListener('keydown',e=>{
   if(!modal.open||!modal.classList.contains('reading')||modal.querySelector('dialog[open]')||
      e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
   const dir=e.key==='ArrowRight'?'.primary':e.key==='ArrowLeft'?'.previous':'';
   if(!dir)return;
   e.preventDefault();
   body.querySelector('.turn '+dir)?.click();
 });
 function illustrated(ch,lines,idx,move,next,label,partnerPage=false){
   const pages=pagesFor(lines);
   const text=pages[idx];
   const clue=clueFor(ch,text,idx);
   modal.classList.add('reading');
   if(!clue)body.style.backgroundImage='url("'+sceneAsset(ch.scene)+'")';
   const banner=add('div','','book-heading');
   add('small',ch.scene+'　 ·　'+(idx+1)+' / '+pages.length,'',banner);
   add('h2',ch.title,'',banner);
   if(clue)addClue(clue);
   const panel=add('div','','reading-panel');
   const tag=add('div','','speaker',panel);
   if(partnerPage&&idx===pages.length-1)tag.append(stamp(partner),name(partner)+'の手がかり帳');
   else if(inDuel()){
     tag.append(stamp(ch.opponent||partner),ch.opponent?'対戦相手　'+ch.role+' '+name(ch.opponent):'ルナと迎えた結末');
   }else tag.append(stamp(book.hero),inFork?forkFor(book).title:name(book.hero)+'の物語');
   const track=add('span','','page-track',tag);
   track.setAttribute('aria-hidden','true');
   const fill=add('span','','',track);
   fill.style.width=((idx+1)/pages.length*100)+'%';
   const paragraph=storyText(text,panel);
   paragraph.setAttribute('aria-live','polite');
   const nav=add('div','','turn',panel);
   const back=button('‹ 戻る',()=>move(idx-1),'previous',nav);
   back.disabled=idx===0;
   const advance=idx+1<pages.length?()=>move(idx+1):next;
   button(idx+1<pages.length?'次へ　›':label,advance,'primary',nav);
   let start=null,swiped=false;
   body.addEventListener('touchstart',e=>{
     start=e.touches.length===1&&!e.target.closest('button,.turn')?e.touches[0]:null;
     swiped=false;
   },{passive:true});
   body.addEventListener('touchend',e=>{
     if(!start||window.getSelection()?.toString())return;
     const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
     start=null;
     if(Math.abs(dx)<55||Math.abs(dx)<2*Math.abs(dy))return;
     swiped=true;
     if(e.cancelable)e.preventDefault();
     if(dx>0&&idx>0)move(idx-1);
     if(dx<0&&idx+1<pages.length)move(idx+1);
   },{passive:false});
   body.onclick=e=>{
     if(swiped){swiped=false;return}
     if(!e.target.closest('button,.turn')&&!window.getSelection()?.toString()&&paragraph.scrollHeight<=paragraph.clientHeight+1)advance();
   };
 }
 let readingPages=[];
 function read(){
   const n=answers.length/4,ch=chapter(n),pages=[...ch.pages];
   if(!inFork&&book===first&&n>=2)pages.splice(n===2?2:1,0,NovelRoutes[route][n-2+(n===4?side:0)]);
   const note=inDuel()?'':partnerNote(n);
   if(note)pages.push('「'+note+'」'+(!n?'\n謎に迷ったら「'+name(partner)+'に相談」をタップ。':''));
   readingPages=pages;
   frame(chapterTitle(n),true);
   illustrated(ch,pages,page,i=>{page=i;read()},quiz,inDuel()?'反論する':'二人で謎を解く',!!note);
 }
 // 各巻とも本編の第1〜5話、別編の第3〜5話。各行は出題順で、選択肢のシャッフルに依存しない。
 const partnerClues={
   luna:[
     ['風や雨だけで、こんな結び方ができるかな？','library には、貸し出しのカウンターがあるよ。','目の前のしおりを見て。blue は晴れた空の色だよ。','behind は目の前の物に隠れる位置。手を回してみよう。'],
     ['「乾かし中」と書く前に、あの紙に何があった？','地図を指でなぞろう。下は北の反対側だよ。','地図を逆さまにして、進む向きを上にしてみて。','地図の１目盛りが５ｍ。何目盛り進むのかな？'],
     ['雨の日のガラスに、薄い紙が触れたらどうなる？','紙の表面に触らずに、水分だけ飛ばせそうな方法は？','今の重さから、乾いた紙の重さを引いてみよう。','校内じゅうのスピーカーにつながるマイクを探そう。'],
     ['進行表の赤い字を見て。声を出す時間をくれたのは誰？','先生の分を先に除いて、部員だけを同じ数ずつ分けよう。','全部つないで聴くと何分？ それを曲の数で割るんだ。','１秒ぶんの合図を、鳴っていた秒数だけ繰り返そう。'],
     ['猫の絵の吹き出し、覚えてる？ 指先で同じ拍を刻もう。','雲の間から日がさす。傘をさす時とは違う字だよ。','人の表情を表す動詞を探してみよう。','声に向かって呼びかけてみて。「進め！」と同じ語尾は？'],
     ['あの椅子の背もたれに、誰の名前があったかな？','録音は英語で record。最初の３文字を大文字にしよう。','表示は録り終えた秒数。目標からそこまでの分を引こう。','前のデータと別の場所に保存できるのはどっち？'],
     ['再生を始める前は、まだ時間が進んでいないよ。','一組目と二組目、手をたたいて数えてみよう。','最初の音から次の音まで。大きい時刻から小さい時刻を引こう。','「呼びかけに応じる」をふだんの言葉に直すと？'],
     ['屋根に耳を澄ませて。体育館では録れない拍手って何だろう？','録音を思い出そう。最初の音と、応える音の間隔だよ。','玄関で待っている家族なら、帰ってきた人に何て言う？','日付と、仕上げが済んでいるかの両方で絞ろう。'],
   ],
   leo:[
     ['時計の針を動かしてみよう。進めるのか戻すのかに注意してね。','カレンダーを指でたどろう。出発した日の次から数えるよ。','全部いくつか先に書こう。そこから今回数えない分を引いてね。','札やメモを声に出してみて。何を指す言葉が入っている？'],
     ['OFF の反対だね。機械が使える状態になるのは？','一つ分の数に、同じまとまりが何組あるかをかけよう。','口元に近づけて使うものだね。','この部屋の外にいる人にも聞かせるんだったね。'],
     ['頭の上に屋根があるか、雨の日を想像してみよう。','雨が降ると止まるね。使う前に空を見よう。','午後だけに足す数を、午前にも足していいかな？','今は、外に音を出してよい時刻を過ぎている？'],
     ['まず分で時間を出してから、時計の秒針が動く数に直そう。','同じ大きさのまとまりに分けよう。全体をいくつに分ける？','一つ分の大きさと、いくつ分かを探して、かけ算の式にしよう。','相手がしてくれたことを思い出して、面と向かって言ってみよう。'],
     ['同じ印を一組ずつ指で結んで、多さや向きを見比べよう。','同じ大きさのまとまりに分けよう。全体をいくつに分ける？','感謝の言葉を届けたい人と目を合わせてみよう。','時計の針を動かしてみよう。進めるのか戻すのかに注意してね。'],
     ['誰にだけ聞こえればよかったかな？','声のうしろに、景品が当たった時の音があったよ。','一回分ずつ区切ると、全体にいくつ入る？','昼を境に、十二時間ずらして読み替えよう。'],
     ['くじをひっくり返した時のことを思い出して。','一つ分の数に、同じまとまりが何組あるかをかけよう。','名前の響きが、金属の鳴る音に似ていたよ。','「悲劇」と「共鳴」を声に出して、一字ずつ読もう。'],
     ['時計の針を動かしてみよう。進めるのか戻すのかに注意してね。','一時間の中の「分」と、一分の中の「秒」は同じ数だよ。','一人分の時間を人数分足してから、全体から引こう。','この部屋の外にいる人にも聞かせるんだったね。'],
   ],
   iris:[
     ['水面を鏡に見立ててみよう。','順に並べたら両端から指でたどろう。間に何がある？','階数はゴールの順位と同じ言い方。金、銀、銅のどれかな？','出発した階に、上がった階数を足してみよう。'],
     ['お昼に時計の短い針と長い針が重なる時刻だよ。','時計の針を動かしてみよう。進めるのか戻すのかに注意してね。','折り目は円の中心を通り、ふちとふちを結ぶよ。','中心を通る線を境に、片方だけ残してみて。'],
     ['最初の水たまりの場所だよ。建物に囲まれてたね。','まず一つからいくつ取れる？ それを元の数だけ並べよう。','一組にいくつ必要かな？ 同じ数ずつ丸で囲もう。','粉が出ていくすきまをなくしたいね。'],
     ['一つ分の大きさと、いくつ分かを探して、かけ算の式にしよう。','長さの違う二本の線を描こう。重ならない部分がいくつかな？','「はね返る」と同じ意味の漢字を使うよ。','さえぎる面積が減ると、光はどうなる？'],
     ['一本の指の幅が基準だったね。','全体を下に、選んだ部分を上にして分数を書いてみて。','長さの違う二本の線を描こう。重ならない部分がいくつかな？','隠れていた部分まで丸ごと見えるね。'],
     ['時計の針を動かしてみよう。進めるのか戻すのかに注意してね。','来た人が自分で名前を書くものだよ。','同じ印を一組ずつ指で結んで、多さや向きを見比べよう。','指先を思い出して。よく晴れた空に似ていたね。'],
     ['同じ大きさのまとまりに分けよう。全体をいくつに分ける？','人形をくるっと向こうに向けてみて。','鉛筆と一緒に筆箱に入っていそうなものだよ。','時計の針を動かしてみよう。進めるのか戻すのかに注意してね。'],
     ['名探偵が登場する出し物を思い出そう。','形の名前の最初に「半分」の字がつくよ。','まず分で時間を出してから、時計の秒針が動く数に直そう。','最初に月をスケッチしていた人だね。'],
   ],
   yuto:[
     ['図書室でカードと一緒に借りるものだよ。','波の音が聞こえてきそうな行き先だね。','長さの違う二本の線を描こう。重ならない部分がいくつかな？','最初に書く数字と次に書く数字を入れ替えないようにね。'],
     ['筒を傾けたとき、ころころ転がる材料だよ。','同じ大きさのまとまりに分けよう。全体をいくつに分ける？','中の粒が転がらないように運ぶよ。','歌や演奏を習う教室を思い出して。'],
     ['漢字を一つずつ分けてみよう。それぞれの字に意味があるよ。','破れた紙に重ねても厚くならないものは？','漢字を一つずつ分けてみよう。それぞれの字に意味があるよ。','漢字を一つずつ分けてみよう。それぞれの字に意味があるよ。'],
     ['背表紙を縫った材料の、どこがほかと違う？','最後の番号と、その一つ前を並べよう。','読み終えた人に続きを渡すならどこがいい？','ユウトの家族の話に戻ってみよう。'],
     ['数え落としがないように、仲間ごとに印をつけて足そう。','地図だけ後で取り外せる方法を考えて。','二つ折りにした紙を、もう一度折って開いてみよう。','借りる前にカードが収まっていた場所は？'],
     ['相手もこちらの合図をまねしていたよ。','数えるものを順に書いて、一つずつ足していこう。','同じ表紙でも文字を読んで区別できるのは？','一回分を横に並べて、同じまとまりの数だけかけよう。'],
     ['交代で灯りを守るんだね。誰が来れば休める？','眠るときに手を伸ばせる場所を思い出して。','同じ大きさのまとまりに分けよう。全体をいくつに分ける？','光源からまっすぐ線を引いてみて。途中に何がある？'],
     ['筒を持っている人それぞれに一本ずつだよ。','一回分ずつ区切ると、全体にいくつ入る？','まず分で時間を出してから、時計の秒針が動く数に直そう。','もう一度借りる前に、前回の貸し出しを終えよう。'],
   ],
   michelle:[
     ['借りるたびに名前を書いていくものだよ。','ちょうど年数だけ進むと、月は変わるかな？','文章を書く活動をしているグループは？','書いた日から、どれだけ先の自分に宛てたかな？'],
     ['順に並べたら両端から指でたどろう。間に何がある？','本についていた星印を指で数え直そう。','順に並べたら両端から指でたどろう。間に何がある？','最初も最後も入れて、順に指を折ろう。'],
     ['光源からまっすぐ線を引いてみて。途中に何がある？','手に持った紙をひっくり返してみて。','帆を揚げて水の上を進めるものは？','手紙が入るように作られていた場所は？'],
     ['時計の針を動かしてみよう。進めるのか戻すのかに注意してね。','雨をさえぎるものが上にあるか考えて。','下駄箱が並んでいるところだね。','昼を境に、十二時間ずらして読み替えよう。'],
     ['岸を離れたあと、向こう側で何が待ってる？','朝、お店の窯から漂ってきそうな香りだよ。','一つ分の数に、同じまとまりが何組あるかをかけよう。','最後に加わった筆跡を思い出そう。'],
     ['鳥がものをくわえる場所だよ。','前後の夜の番号から、間を埋めよう。','穴を通ったあと、向こうに何が映った？','光源からまっすぐ線を引いてみて。途中に何がある？'],
     ['結末が抜けたなら、探すのは物語のどの部分？','全部で十割だよ。全体を十等分して、いくつ分か考えよう。','暗い帰り道で、何に困っていたかな？','同じ形を二つ、切り口でつないでみよう。'],
     ['鳥を手にした場面で、語り手は何をしていたかな？','初めての舞台に参加する子の手元を思い出して。','数え落としがないように、仲間ごとに印をつけて足そう。','あとから元通りに戻せる方法にしよう。'],
   ],
   haru:[
     ['番組で無理にしなくていいことは何だった？','時計の針を動かしてみよう。進めるのか戻すのかに注意してね。','聞かせたい音だけを届けるには、何をいつ切り替えたらいい？','語り手が急いで持ってきたものを確かめて。'],
     ['晴れた日にも花に水をやる道具は？','硬いものが、かちんとぶつかる音だよ。','一つ分の大きさと、いくつ分かを探して、かけ算の式にしよう。','長さの違う二本の線を描こう。重ならない部分がいくつかな？'],
     ['葉書の裏の日付は、いつを指していたかな？','一桁の月や日は、前にゼロをつけてそろえるよ。','数え落としがないように、仲間ごとに印をつけて足そう。','同じ大きさのまとまりに分けよう。全体をいくつに分ける？'],
     ['しゃべらない時間も、伝えたい音の一部なんだね。','数えるものを順に書いて、一つずつ足していこう。','声をかけてきた人数と、必要な数をそろえよう。','郵便で出せる、小さな紙だったね。'],
     ['言いにくいことがある人の立場で、押しつけにならない方法を探そう。','まず分で時間を出してから、時計の秒針が動く数に直そう。','全部いくつか先に書こう。そこから今回数えない分を引いてね。','聞かせたい音だけを届けるには、何をいつ切り替えたらいい？'],
     ['具合が悪いときに休める場所だったね。','袋の中で転がす、あんこの材料だよ。','中の粒が少しずつ動くようにしたいね。','長さの違う二本の線を描こう。重ならない部分がいくつかな？'],
     ['口の細い容器に息を吹きかけていたよ。','船にたとえていた、道路を走る乗り物だね。','船が行ってしまうと、誰がそばに残るかな？','まず分で時間を出してから、時計の秒針が動く数に直そう。'],
     ['船を残したいと話していた子だよ。','音を使わず、目で読めるようにしよう。','頭にかぶっていたものを思い出して。','長さの違う二本の線を描こう。重ならない部分がいくつかな？'],
   ],
   rio:[
     ['端のレーンから番号を確かめよう。','バトンを次の人に渡さなくていい走者だよ。','チームの布を思い出して。夕焼けに似た色だよ。','握って走り、次の人へつなぐ短い棒だよ。'],
     ['数えるものを順に書いて、一つずつ足していこう。','一つ分の大きさと、いくつ分かを探して、かけ算の式にしよう。','一つ分の大きさと、いくつ分かを探して、かけ算の式にしよう。','星の先が、どちらのレーンを向いていたかな？'],
     ['前の走者の足と、目印の位置を見比べて。','渡す人の手と、受け取る人の手は逆だったね。','数え落としがないように、仲間ごとに印をつけて足そう。','試した回数から、失敗した分を引こう。'],
     ['一列に並ぶ順を線でつないで、矢印をたどってみよう。','一列に並ぶ順を線でつないで、矢印をたどってみよう。','全体を下に、選んだ部分を上にして分数を書いてみて。','スタートの目印は、雲やチョークに近い色だよ。'],
     ['同じ大きさのまとまりに分けよう。全体をいくつに分ける？','全部いくつか先に書こう。そこから今回数えない分を引いてね。','もう渡す人がいないとき、レースはどこで終わる？','数えるものを順に書いて、一つずつ足していこう。'],
     ['空模様のせいでグラウンドはどうなった？','ばちを手にしていた子だよ。','一つ分の大きさと、いくつ分かを探して、かけ算の式にしよう。','一回分を横に並べて、同じまとまりの数だけかけよう。'],
     ['最初に靴の裏で鳴らす音だったね。','みんなに合図を送るリーダーを思い出して。','自分の出番まで、前の人の拍を順に数えてみよう。','最後の音を任された子を思い出そう。'],
     ['屋根から落ちて、ぽつぽつ音を立てたものだよ。','靴の裏が滑らない場所を選んでね。','一つ分の大きさと、いくつ分かを探して、かけ算の式にしよう。','締めくくりに、ばちで鳴らすものだよ。'],
   ],
   kyle:[
     ['一つ分の数に、同じまとまりが何組あるかをかけよう。','一回分ずつ区切ると、全体にいくつ入る？','全部いくつか先に書こう。そこから今回数えない分を引いてね。','一列に並ぶ順を線でつないで、矢印をたどってみよう。'],
     ['数字と単位をそろえよう。どちらが大きいかな？','長さの違う二本の線を描こう。重ならない部分がいくつかな？','点を並べて描いてみて。点の数と、間の数は違うよ。','バトンが向かう先の人はどっち？'],
     ['一つ分の数に、同じまとまりが何組あるかをかけよう。','長さの違う二本の線を描こう。重ならない部分がいくつかな？','成功した数を全体で割って、百分率にしよう。','「そこで」のすぐ前の動きを目で追おう。'],
     ['長さの違う二本の線を描こう。重ならない部分がいくつかな？','時計の針を動かしてみよう。進めるのか戻すのかに注意してね。','時計の針を動かしてみよう。進めるのか戻すのかに注意してね。','走る順に並べて、直前の人を探そう。'],
     ['長さの違う二本の線を描こう。重ならない部分がいくつかな？','長さの違う二本の線を描こう。重ならない部分がいくつかな？','長さの違う二本の線を描こう。重ならない部分がいくつかな？','数えるものを順に書いて、一つずつ足していこう。'],
     ['全部いくつか先に書こう。そこから今回数えない分を引いてね。','ゆっくり再生すると、同じ場面を見る時間は長くなるよ。','片耳ずつ試して、実況が聞こえる側を残そう。','開始と終了に印をつけて、間の秒数を数えよう。'],
     ['順に並べたら両端から指でたどろう。間に何がある？','同じ印を一組ずつ指で結んで、多さや向きを見比べよう。','一つ分の大きさと、いくつ分かを探して、かけ算の式にしよう。','相手がしてくれたことを思い出して、面と向かって言ってみよう。'],
     ['時計の針を動かしてみよう。進めるのか戻すのかに注意してね。','一つ分の数に、同じまとまりが何組あるかをかけよう。','一列に並ぶ順を線でつないで、矢印をたどってみよう。','見たり聞いたりしたことと、想像したことを分けよう。'],
   ],
   shion:[
     ['カレンダーを指でたどろう。出発した日の次から数えるよ。','一つ分の数に、同じまとまりが何組あるかをかけよう。','時計の文字盤をなぞろう。長い針は何目盛り動くかな？','両方の分を合わせて、数え忘れがないか確かめよう。'],
     ['同じ大きさのまとまりに分けよう。全体をいくつに分ける？','一つ分の大きさと、いくつ分かを探して、かけ算の式にしよう。','一つ分の大きさと、いくつ分かを探して、かけ算の式にしよう。','猫が通れるように開け閉めするものだね。'],
     ['もう一度歌ってほしい人に会える場所だね。','長さの違う二本の線を描こう。重ならない部分がいくつかな？','一つずつ机をたたきながら、順番を確かめてみて。','相手の言葉と続けて読んで、自然につながる返しを探してみて。'],
     ['小さな猫が甘える声をまねしてみよう。','一回分ずつ区切ると、全体にいくつ入る？','長さの違う二本の線を描こう。重ならない部分がいくつかな？','「ただいま」のあとに続く言葉は？'],
     ['カレンダーの横一列を数えよう。何列ぶん進むかな？','カレンダーの横一列を数えよう。何列ぶん進むかな？','時計の針を動かしてみよう。進めるのか戻すのかに注意してね。','絵本の題を声に出してみて。'],
     ['一つ分の数に、同じまとまりが何組あるかをかけよう。','一回分ずつ区切ると、全体にいくつ入る？','順に並べたら両端から指でたどろう。間に何がある？','全部いくつか先に書こう。そこから今回数えない分を引いてね。'],
     ['そのポーズのまま、枕に頭をのせてみよう。','数えるものを順に書いて、一つずつ足していこう。','長さの違う二本の線を描こう。重ならない部分がいくつかな？','時計の針を動かしてみよう。進めるのか戻すのかに注意してね。'],
     ['一つ分の数に、同じまとまりが何組あるかをかけよう。','正方形の周りを指で一周して。同じ長さの辺がいくつ？','目の前に地図を描いて、見る人の向きに合わせて回そう。','全部いくつか先に書こう。そこから今回数えない分を引いてね。'],
   ],
   arca:[
     ['星の名前の最初の文字を星図で探そう。','長さの違う二本の線を描こう。重ならない部分がいくつかな？','光源からまっすぐ線を引いてみて。途中に何がある？','同じ印を一組ずつ指で結んで、多さや向きを見比べよう。'],
     ['向かい合う線が一対ずつになるよ。','一つ分の大きさと、いくつ分かを探して、かけ算の式にしよう。','目の前に地図を描いて、見る人の向きに合わせて回そう。','目の前に地図を描いて、見る人の向きに合わせて回そう。'],
     ['正方形の周りを指で一周して。同じ長さの辺がいくつ？','数えるものを順に書いて、一つずつ足していこう。','目の前に地図を描いて、見る人の向きに合わせて回そう。','ぐるりと一回転で三百六十度。どれだけ回る？'],
     ['光源からまっすぐ線を引いてみて。途中に何がある？','長さの違う二本の線を描こう。重ならない部分がいくつかな？','同じ長さになるように二つ折りにしてみて。','両方の分を合わせて、数え忘れがないか確かめよう。'],
     ['今住んでいる家の窓はどちらを向いていた？','光源からまっすぐ線を引いてみて。途中に何がある？','数えるものを順に書いて、一つずつ足していこう。','相手の言葉と続けて読んで、自然につながる返しを探してみて。'],
     ['一つずつ机をたたきながら、順番を確かめてみて。','一つずつ机をたたきながら、順番を確かめてみて。','光っている時間に、お休みする分も足そう。','長さの違う二本の線を描こう。重ならない部分がいくつかな？'],
     ['長さの違う二本の線を描こう。重ならない部分がいくつかな？','同じ印を一組ずつ指で結んで、多さや向きを見比べよう。','同じ印を一組ずつ指で結んで、多さや向きを見比べよう。','同じ印を一組ずつ指で結んで、多さや向きを見比べよう。'],
     ['光源からまっすぐ線を引いてみて。途中に何がある？','一つずつ机をたたきながら、順番を確かめてみて。','一回分を横に並べて、同じまとまりの数だけかけよう。','相手の言葉と続けて読んで、自然につながる返しを探してみて。'],
   ],
   celine:[
     ['中に作品を飾れる、外側の枠だね。','数字と単位をそろえよう。どちらが大きいかな？','枠を指で一周して、曲がるたびに数えて。','作品を見比べて、よさを決める役目だよ。'],
     ['額の外の天気を思い出そう。何が移動した？','自分なら何が見えるかな？ 目の高さを変えてみよう。','雲はどこに浮かんでいる？','じっとしていないものが題の主役だね。'],
     ['混ぜたあとの色を、ふたつの絵の具の中間で考えよう。','同じ大きさのまとまりに分けよう。全体をいくつに分ける？','一回分ずつ区切ると、全体にいくつ入る？','最後に本人が言った言葉を思い出そう。'],
     ['小さい字を読むときにも使うレンズだね。','一回分を横に並べて、同じまとまりの数だけかけよう。','一つ分の数に、同じまとまりが何組あるかをかけよう。','頬についた絵の具を手がかりにして。'],
     ['最後につけた番号を一つだけ進めよう。','洗い場で見た色。夕日のようだったね。','笑ったときに赤くなる、顔の両側のことだよ。','顔の汚れと表情、両方を伝えているかな？'],
     ['白い帆を立てているものは？','友達と同じつづりで驚いたんだよね。','まず一つからいくつ取れる？ それを元の数だけ並べよう。','最初に書く数字と次に書く数字を入れ替えないようにね。'],
     ['絵の「25」と同じ数字を探したよね。','海を走る乗り物の横に書いてあったよ。','誰が描いたかと、何に乗るかを分けよう。','誰の作品か知るには、どこを見る？'],
     ['誰の名前か誤解した文字があったね。','お母さんと比べられるのが怖かった絵だよ。','一つ分の数に、同じまとまりが何組あるかをかけよう。','文章と飾り、どちらの担当も忘れずにね。'],
   ],
   noir:[
     ['カレンダーを指でたどろう。出発した日の次から数えるよ。','黒い地の上ではっきり目立つ色だね。','長さの違う二本の線を描こう。重ならない部分がいくつかな？','切符を持って列車に乗り込むところは？'],
     ['紙の景色を手で引く担当がいたよ。','数え落としがないように、仲間ごとに印をつけて足そう。','両手を広げて、もう持っている方に印をつけてみて。','水曜の約束。結んで使うものだったね。'],
     ['玉が壁にぶつかるためにはどうなる？','カレンダーの横一列を数えよう。何列ぶん進むかな？','窓から配役表が見えた建物だよ。','役と演じる人を組にした一覧だね。'],
     ['前と後ろを別々に動かすんだよね。','数え落としがないように、仲間ごとに印をつけて足そう。','同時に踏み出す二人を一匹の猫として見てみて。','みんなが同時に足を出せる合図がほしいね。'],
     ['順に並べたら両端から指でたどろう。間に何がある？','語り手がよく知っている筆跡だったね。','動くたびに鳴る小さな飾りだよ。','相手の言葉と続けて読んで、自然につながる返しを探してみて。'],
     ['手にはめるものを裏返したところを思い出して。','白いものが降ってくる名前の停車場だったね。','数え落としがないように、仲間ごとに印をつけて足そう。','両手を広げて、もう持っている方に印をつけてみて。'],
     ['袋から取り出してほぐした材料だよ。','雪だるまと同じ向きに立って考えてみよう。','カレンダーを指でたどろう。出発した日の次から数えるよ。','札に「妹へ」と書けるのは誰かな？'],
     ['学校が離れる前に、わだかまりをどうしたい？','一つ分の数に、同じまとまりが何組あるかをかけよう。','一つ分の数に、同じまとまりが何組あるかをかけよう。','相手の言葉と続けて読んで、自然につながる返しを探してみて。'],
   ],
   etoile:[
     ['一人ぶんだけ用意するんだったね。','舞台にいちばん近い席から数えてみて。','自分なら何が見えるかな？ 目の高さを変えてみよう。','自分なら何が見えるかな？ 目の高さを変えてみよう。'],
     ['暗いところでも目立って、ぺたっと貼れるよ。','一つ分の数に、同じまとまりが何組あるかをかけよう。','同じ大きさのまとまりに分けよう。全体をいくつに分ける？','目印がないと、暗い通路で何に困る？'],
     ['星をたどって、列の最後の数字を見て。','とがった部分が靴に当たるとどうなる？','一回分ずつ区切ると、全体にいくつ入る？','用具室を守る当番がいたよね。'],
     ['昼を境に、十二時間ずらして読み替えよう。','時計の文字盤をなぞろう。長い針は何目盛り動くかな？','長さの違う二本の線を描こう。重ならない部分がいくつかな？','紙の端がめくれないようにしたいね。'],
     ['銀色の切れ端を掲げた子は何番だった？','目の前に地図を描いて、見る人の向きに合わせて回そう。','一回分を横に並べて、同じまとまりの数だけかけよう。','道具なしで、両手を合わせてみて。'],
     ['後列にも番号があるよ。前の列だけ見てね。','次の数字は、同じ列に並んでいたかな？','一つ分の数に、同じまとまりが何組あるかをかけよう。','一つ分の数に、同じまとまりが何組あるかをかけよう。'],
     ['先生が昔の話をしていたね。','最後に手を合わせるまで数えてみよう。','両方の分を合わせて、数え忘れがないか確かめよう。','直接知らない人へ、間に入ってくれるのは？'],
     ['返事の書き出しに、距離の話があったね。','一組にいくつ必要かな？ 同じ数ずつ丸で囲もう。','一列に並ぶ順を線でつないで、矢印をたどってみよう。','聞かせたい音だけを届けるには、何をいつ切り替えたらいい？'],
   ],
   fiona:[
     ['封筒の底に残った小さな粒を数え直そう。','封筒に書かれた、冬が終わったあとの季節だよ。','去年、友達は転校したんだったね。','土を入れたまま持ち運べるものは？'],
     ['全部の鉢から壊れた数を引こう。','鉢を目の前にかざすと、どこから景色が見える？','水を通しながら、土が落ちるのを防ぐよ。','一つ分の数に、同じまとまりが何組あるかをかけよう。'],
     ['返事の最初を見て。早起きの花だよ。','春のあと、日差しが強くなる頃だよ。','細い字が入るくらいのすきまを探そう。','追伸の中で、日差しが届く場所を探して。'],
     ['夕方、日が沈む方角だね。','赤と黄を区別して数えて、最後に足そう。','全部いくつか先に書こう。そこから今回数えない分を引いてね。','一輪分の花びらを、花の数だけ足そう。'],
     ['机に残された紙の、急な用事を知らせる言葉だよ。','咲いていた花は、晴れた日の空に似た色だよ。','数えるものを順に書いて、一つずつ足していこう。','種を残してくれた人に見せたいね。'],
     ['カレンダーをめくるたびに開くんだよね。','時計の針を動かしてみよう。進めるのか戻すのかに注意してね。','時計の針を動かしてみよう。進めるのか戻すのかに注意してね。','長さの違う二本の線を描こう。重ならない部分がいくつかな？'],
     ['去年種を預けた人の名前を探そう。','秋にさやの中で実るものだね。','同じ大きさのまとまりに分けよう。全体をいくつに分ける？','土を逃さずに、水だけ通したいね。'],
     ['数えるものを順に書いて、一つずつ足していこう。','北町の宛先を示す、夕焼けのような色だよ。','長さの違う二本の線を描こう。重ならない部分がいくつかな？','時計の文字盤をなぞろう。長い針は何目盛り動くかな？'],
   ],
   ryu:[
     ['短い針が真横の右を指すのはいつ？','中庭で足元に目を向けてみよう。','中庭に立っている、細長いものを探そう。','今の数字に一を足そう。'],
     ['リュウの家族が若い頃の写真だよ。','お昼に時計の短い針と長い針が重なる時刻だよ。','写真の裏を見て。濡れずに集まりたいよね。','カレンダーを指でたどろう。出発した日の次から数えるよ。'],
     ['変更される前の、新聞記事の日付に注目しよう。','最初も最後も入れて、順に指を折ろう。','カレンダーを指でたどろう。出発した日の次から数えるよ。','レンズの前と後ろには、同時にいられないね。'],
     ['台帳の続柄を探そう。年下のきょうだいだよ。','電話で話したときの枚数を数え直そう。','一つ分の数に、同じまとまりが何組あるかをかけよう。','大おばさんが話した、顔が赤くなる気持ちは？'],
     ['数え落としがないように、仲間ごとに印をつけて足そう。','数えるものを順に書いて、一つずつ足していこう。','数え落としがないように、仲間ごとに印をつけて足そう。','長さの違う二本の線を描こう。重ならない部分がいくつかな？'],
     ['数えるものを順に書いて、一つずつ足していこう。','隣り合って座って休めるものが欲しいね。','おじいさんの石には、時刻を示す線があるよ。','カレンダーを指でたどろう。出発した日の次から数えるよ。'],
     ['花壇の位置を図の上側から探してみて。','車いすで通る人の道を空けておこう。','数えるものを順に書いて、一つずつ足していこう。','雲が過ぎても光をさえぎる大きな建物は？'],
     ['記録のうち、日差しのあった日付を数えよう。','昼に、時計の針が両方指す数字だね。','時計の針を動かしてみよう。進めるのか戻すのかに注意してね。','影で時刻を知るには、何に光が必要かな？'],
   ],
   aqua:[
     ['晴れた空に似た色の雨具を探そう。','傘を開いたときの中身を数えて。','目印の傘をさすのは、どんな天気のとき？','名前が分からなくても人を探すのに使える情報は？'],
     ['四本の脚で、座る人を支えるものだよ。','椅子の脚それぞれに袋をかぶせた姿を考えよう。','一つ分の数に、同じまとまりが何組あるかをかけよう。','毛糸を使って小物を作る部活だね。'],
     ['二通目の目印。レモンに似た色だったよ。','雨が好きな緑の生き物だよ。','駅まで歩いたのは週のどのあたりかな？','長さの違う二本の線を描こう。重ならない部分がいくつかな？'],
     ['三通目を書いた人は、もう学園を出ているね。','丸い形をした魚だけ指で追ってみよう。','全部いくつか先に書こう。そこから今回数えない分を引いてね。','アクアが鉛筆をしまうものを見て。'],
     ['長さの違う二本の線を描こう。重ならない部分がいくつかな？','一つ分の数に、同じまとまりが何組あるかをかけよう。','学園を出た人にも届けられる大人は誰だろう？','薄い光が差すと、傘はまだ必要かな？'],
     ['手芸部からもらった、長く伸ばせる材料だよ。','駅名を書いた四角い入れ物を探して。','言いにくいことがある人の立場で、押しつけにならない方法を探そう。','最初に持っていた数から、渡した分を引こう。'],
     ['感想しかないと、図書室で何を探せない？','水に浮かべて乗るものを先に描いていたよ。','棚に並ぶと表紙は見えないよ。どこを読む？','船の下で泳ぐものを描き足したよね。'],
     ['床を歩いても、足にからまない高さがいいね。','一つ分の数に、同じまとまりが何組あるかをかけよう。','駅の名前と図鑑のテーマを比べてみよう。','長さの違う二本の線を描こう。重ならない部分がいくつかな？'],
   ],
   gai:[
     ['全部いくつか先に書こう。そこから今回数えない分を引いてね。','目の前に地図を描いて、見る人の向きに合わせて回そう。','点を並べて描いてみて。点の数と、間の数は違うよ。','札やメモを声に出してみて。何を指す言葉が入っている？'],
     ['長さの違う二本の線を描こう。重ならない部分がいくつかな？','長さの違う二本の線を描こう。重ならない部分がいくつかな？','長さの違う二本の線を描こう。重ならない部分がいくつかな？','全部いくつか先に書こう。そこから今回数えない分を引いてね。'],
     ['一つ分の数に、同じまとまりが何組あるかをかけよう。','混ぜたあとの色を、ふたつの絵の具の中間で考えよう。','一つ分の大きさと、いくつ分かを探して、かけ算の式にしよう。','同じ大きさのまとまりに分けよう。全体をいくつに分ける？'],
     ['一組にいくつ必要かな？ 同じ数ずつ丸で囲もう。','点を並べて描いてみて。点の数と、間の数は違うよ。','一組にいくつ必要かな？ 同じ数ずつ丸で囲もう。','昼を境に、十二時間ずらして読み替えよう。'],
     ['長さの違う二本の線を描こう。重ならない部分がいくつかな？','一分ぶんの道のりで残りを区切ってみて。','時計の文字盤をなぞろう。長い針は何目盛り動くかな？','同じ目的で動くこと。「力」の字を探そう。'],
     ['カレンダーを指でたどろう。出発した日の次から数えるよ。','一時間の中の「分」と、一分の中の「秒」は同じ数だよ。','進む方向に、誰もいないのはどこ？','全部いくつか先に書こう。そこから今回数えない分を引いてね。'],
     ['長さの違う二本の線を描こう。重ならない部分がいくつかな？','一回分を横に並べて、同じまとまりの数だけかけよう。','数字と単位をそろえよう。どちらが大きいかな？','一つずつ机をたたきながら、順番を確かめてみて。'],
     ['一つずつ机をたたきながら、順番を確かめてみて。','一つ分の数に、同じまとまりが何組あるかをかけよう。','時計の針を動かしてみよう。進めるのか戻すのかに注意してね。','数え落としがないように、仲間ごとに印をつけて足そう。'],
   ],
   sora:[
     ['札やメモを声に出してみて。何を指す言葉が入っている？','最初も最後も入れて、順に指を折ろう。','封筒の目印は、雪のような色だったよ。','建物を出ずに隣の建物へ行ける通り道だね。'],
     ['時計の針を動かしてみよう。進めるのか戻すのかに注意してね。','時計の針を動かしてみよう。進めるのか戻すのかに注意してね。','時計の針を動かしてみよう。進めるのか戻すのかに注意してね。','数えるものを順に書いて、一つずつ足していこう。'],
     ['カレンダーを指でたどろう。出発した日の次から数えるよ。','長さの違う二本の線を描こう。重ならない部分がいくつかな？','同じ大きさのまとまりに分けよう。全体をいくつに分ける？','封筒の表に名前を書いた意味を考えてみよう。'],
     ['一つ分の数に、同じまとまりが何組あるかをかけよう。','一つ分の大きさと、いくつ分かを探して、かけ算の式にしよう。','一つ分の数に、同じまとまりが何組あるかをかけよう。','ユキが今どう過ごしているか伝わる一文は？'],
     ['数えるものを順に書いて、一つずつ足していこう。','一回分ずつ区切ると、全体にいくつ入る？','同じ大きさのまとまりに分けよう。全体をいくつに分ける？','葉書にあった、鳥を守る場所を探そう。'],
     ['長さの違う二本の線を描こう。重ならない部分がいくつかな？','長さの違う二本の線を描こう。重ならない部分がいくつかな？','長さの違う二本の線を描こう。重ならない部分がいくつかな？','数えるものを順に書いて、一つずつ足していこう。'],
     ['全部いくつか先に書こう。そこから今回数えない分を引いてね。','時計の針を動かしてみよう。進めるのか戻すのかに注意してね。','時計の針を動かしてみよう。進めるのか戻すのかに注意してね。','遠くの小さなものを拡大できる道具は？'],
     ['見たり聞いたりしたことと、想像したことを分けよう。','時計の針を動かしてみよう。進めるのか戻すのかに注意してね。','数えるものを順に書いて、一つずつ足していこう。','漢字を一つずつ分けてみよう。それぞれの字に意味があるよ。'],
   ],
   ren:[
     ['缶の内側に、何がぶつかっているかな？','数えるものを順に書いて、一つずつ足していこう。','坂道でボールを手放したところを想像しよう。','同じ速さでゴールを遠ざけると、何が変わる？'],
     ['数字と単位をそろえよう。どちらが大きいかな？','同じ大きさのまとまりに分けよう。全体をいくつに分ける？','一つ分の大きさと、いくつ分かを探して、かけ算の式にしよう。','筒をひっくり返しても、粒が出ないようにね。'],
     ['「小」の字を、降り方の強さに置き換えて。','同じ大きさのまとまりに分けよう。全体をいくつに分ける？','一回分の長さを二つつないでみて。','数え落としがないように、仲間ごとに印をつけて足そう。'],
     ['順に並べたら両端から指でたどろう。間に何がある？','開始と終了に印をつけて、間の秒数を数えよう。','数字と単位をそろえよう。どちらが大きいかな？','音を順に手でたたこう。真ん中の音だけ変えてね。'],
     ['中の粒を転がし始めるために手をどうする？','一回の雨音の長さに、回数をかけよう。','数えるものを順に書いて、一つずつ足していこう。','雨の日に、二人で鈴を思いついた通路だよ。'],
     ['一回の雨音の長さに、回数をかけよう。','開始と終了に印をつけて、間の秒数を数えよう。','一回分を横に並べて、同じまとまりの数だけかけよう。','聞かせたい音だけを届けるには、何をいつ切り替えたらいい？'],
     ['一つずつ机をたたきながら、順番を確かめてみて。','点を並べて描いてみて。点の数と、間の数は違うよ。','全部いくつか先に書こう。そこから今回数えない分を引いてね。','客席と自分の間に、何かを挟める場所は？'],
     ['時計の針を動かしてみよう。進めるのか戻すのかに注意してね。','一組にいくつ必要かな？ 同じ数ずつ丸で囲もう。','数えるものを順に書いて、一つずつ足していこう。','相手の言葉と続けて読んで、自然につながる返しを探してみて。'],
   ],
   yulios:[
     ['全体を下に、選んだ部分を上にして分数を書いてみて。','同じ大きさのまとまりに分けよう。全体をいくつに分ける？','一回分を横に並べて、同じまとまりの数だけかけよう。','言いにくいことがある人の立場で、押しつけにならない方法を探そう。'],
     ['長さの違う二本の線を描こう。重ならない部分がいくつかな？','数えるものを順に書いて、一つずつ足していこう。','数字と単位をそろえよう。どちらが大きいかな？','札やメモを声に出してみて。何を指す言葉が入っている？'],
     ['一つ分の数に、同じまとまりが何組あるかをかけよう。','長さの違う二本の線を描こう。重ならない部分がいくつかな？','返事に必要な声の大きさを思い出そう。','言いにくいことがある人の立場で、押しつけにならない方法を探そう。'],
     ['一時間の中の「分」と、一分の中の「秒」は同じ数だよ。','一回分を横に並べて、同じまとまりの数だけかけよう。','長さの違う二本の線を描こう。重ならない部分がいくつかな？','同じ大きさのまとまりに分けよう。全体をいくつに分ける？'],
     ['時計の針を動かしてみよう。進めるのか戻すのかに注意してね。','胸に留める、役目を示す印だったね。','名乗らなくていいように、どんな工夫をした？','言いにくいことがある人の立場で、押しつけにならない方法を探そう。'],
     ['数えるものを順に書いて、一つずつ足していこう。','長さの違う二本の線を描こう。重ならない部分がいくつかな？','座るときの人数についての願いだったね。','一回分ずつ区切ると、全体にいくつ入る？'],
     ['一回分を横に並べて、同じまとまりの数だけかけよう。','長さの違う二本の線を描こう。重ならない部分がいくつかな？','言いにくいことがある人の立場で、押しつけにならない方法を探そう。','最初も最後も入れて、順に指を折ろう。'],
     ['言いにくいことがある人の立場で、押しつけにならない方法を探そう。','まず分で時間を出してから、時計の秒針が動く数に直そう。','全部で十割だよ。全体を十等分して、いくつ分か考えよう。','言いにくいことがある人の立場で、押しつけにならない方法を探そう。'],
   ],
   cat:[
     ['短すぎて消えてしまったのは、曲のどこ？','漢字を一つずつ分けてみよう。それぞれの字に意味があるよ。','二人が同じ音階で歌えていたら、何がそろう？','楽譜の横線の本数が名前になっているよ。'],
     ['たたくと震えて澄んだ音がする材料だよ。','全部いくつか先に書こう。そこから今回数えない分を引いてね。','先生から借りた、手で握るものは？','響く部分に触れていた薄いものを探して。'],
     ['数えるものを順に書いて、一つずつ足していこう。','食事の支度をする場所を思い浮かべて。','同じ大きさのまとまりに分けよう。全体をいくつに分ける？','音を聞いて、どこへ戻りたいのかな？'],
     ['授業中に机を並べる場所は？','一つ分の数に、同じまとまりが何組あるかをかけよう。','一日の授業が終わってから聞こえたね。','上履きと外靴を替える場所だったね。'],
     ['終わり方を口ずさんで、欠けた部分を探そう。','聞かせたい音だけを届けるには、何をいつ切り替えたらいい？','目の前に地図を描いて、見る人の向きに合わせて回そう。','明日、学園に入る前に会える場所だったね。'],
     ['船の横に書いてあった学校の名前を探そう。','先生の話では、今週よりも前だったね。','海の向こうへ通う方法を考えて。','耳を使ってできることを頼んでいるよ。'],
     ['背の順に並んだ子を端から数えてみよう。','長さの違う二本の線を描こう。重ならない部分がいくつかな？','朝、自分が来たと知らせる合図の意味は？','一つ分の数に、同じまとまりが何組あるかをかけよう。'],
     ['折り目のところに、ほしい数が書いてあったね。','数えるものを順に書いて、一つずつ足していこう。','一つ分の数に、同じまとまりが何組あるかをかけよう。','二人で靴を替えながら歌った部分は？'],
   ],
   girl:[
     ['セレナの言葉にあった、今日の次の日だね。','すでにある季節を、春から順に数えよう。','全部いくつか先に書こう。そこから今回数えない分を引いてね。','表紙には花びらに似た色の飾りがあったね。'],
     ['一桁の月や日は、前にゼロをつけてそろえるよ。','時計の針を動かしてみよう。進めるのか戻すのかに注意してね。','白い丸を重ねて作ったものが増えたよ。','寒い朝、口元から出てすぐに消えたものだね。'],
     ['写真の指先と、アルバムを結ぶ飾りは似た色だよ。','手袋をはめたつもりで、空いている手を数えてみて。','両手を広げて、もう持っている方に印をつけてみて。','初雪が降った朝の日付を確かめよう。'],
     ['転がすほど大きな玉になる、冷たいものだね。','時計の針を動かしてみよう。進めるのか戻すのかに注意してね。','時計の文字盤をなぞろう。長い針は何目盛り動くかな？','写真の場所まで来たよ。外で遊べるところだね。'],
     ['八時十分よりも前の写真を思い出して。','たった今、校庭で撮った一枚があるよね。','同じ大きさのまとまりに分けよう。全体をいくつに分ける？','数えるものを順に書いて、一つずつ足していこう。'],
     ['旗の先が、一点にとがっていたね。','お芝居の始まりを表す言葉を探そう。','歩いてたどり着いた学園の入り口だったね。','全部いくつか先に書こう。そこから今回数えない分を引いてね。'],
     ['旗をつないでいた細長いものを使ったよ。','一列に並ぶ順を線でつないで、矢印をたどってみよう。','点を並べて描いてみて。点の数と、間の数は違うよ。','順番を逆にすると、ゴールがスタートになるね。'],
     ['はさみで、白い丸を切り抜ける材料は？','二人とも写真に入るには、誰かの手がいるね。','数えるものを順に書いて、一つずつ足していこう。','二人の間に立てた、丸いものを思い出して。'],
   ],
 };
 const partnerLead={
   luna:'表紙は任せて。メモのほう、いっしょに読もうか。',
   leo:'片づけまであと少しだ。時計は見てるから、手分けしよう！',
   iris:'少し角度を変えるだけで、別のものが見えるの。そっちからはどう？',
   yuto:'同じページでも、二人で読むと別の発見があるよ。',
   michelle:'読んで気になったところに、二人でしおりを挟みませんか？',
   haru:'片耳ずつ、いっしょに聴こう。気になる音があったら教えて。',
   rio:'リレーと同じ。迷ったときは、こっちに渡して！',
   kyle:'違うコースから見てみよう。気づいたことを教え合えばいい。',
   shion:'一人で決めてしまう前に、二人で確かめましょう。',
   arca:'観測は二人で。見落とした星は、きっともう一人が拾えるよ。',
   celine:'あなたの目にはどう映った？　わたしにも教えてほしいな。',
   noir:'見落としがないか、こっそり見比べてみようよ。',
   etoile:'客席からの見え方も知りたいな。二人なら確かめられるよね！',
   fiona:'小さな種だもの。一緒に、そっと手を添えてくれる？',
   ryu:'地面の小さな跡からでも、時間はたどれると思うんだ。',
   aqua:'傘を持つよ。その間に、手紙の手がかりを探してくれる？',
   gai:'竜のこと、どんな小さなことでもいい。気づいたら教えてくれ。',
   sora:'言葉にできなかったこと、二人で少しずつたどろう。',
   ren:'仮説ができたら、今度は二人で実験だね。',
   yulios:'一緒に考えてくれるかな。まだ、見落とした声があるかもしれない。',
   cat:'片方が歌えば、もう片方が聴けるね。やってみようよ。',
   girl:'写真を並べて、二人の覚えていることを重ねてみようか。'
 };
 // 相談はこの挑戦の中だけ。正解数・分岐・保存データとは分ける。
 const consulted=[];
 function pairLine(text){
   const row=add('div','','pair-line');
   row.append(stamp(partner));
   add('span',name(partner)+'「'+text+'」','',row);
 }
 function partnerNote(n){
   if(!n)return partnerLead[book.hero];
   const start=(n-1)*4;
   const last=consulted.lastIndexOf(true,start+3);
   if(last<start)return '';
   return answers[last]
     ?['','さっきは二人で解けたね。次は、何に気づいた？','相談してよかったね。この先も、見えたものを教え合おう。','さっきのひらめき、すごかったよ。今度はこっちの番かな。','ここまで来たね。最後の謎も、二人の知恵を合わせよう。'][n]
     :['','さっきの謎、少し急いだね。今度は一緒に見直そう。','前の答え、二人で確かめたから、次はもう少し遠くまで見えそう。','さっきと違うやり方を試そう。気づいたことを順番に言ってみない？','間違えたところも覚えてる。最後まで、隣で考えさせて。'][n];
 }
 function partnerReaction(n,i,ok,asked,failed){
   if(failed)return pairLine('ここまでに気づいたこと、忘れないよ。また一緒に、続きを探そう。');
   if(!asked){
     if(i===3&&consulted.slice(-4).some(Boolean))
       pairLine(ok?'最後は自分で見つけたね！　相談したところも、ちゃんとつながった。':'あの相談、覚えてる？　次も立ち止まって考えていいんだよ。');
     return;
   }
   const replies=ok
     ?['そう、それだ！　話したことが手がかりになったね。','そこに気づくなんて！　二人で考えたかいがあったね。','今、同じ答えを思いついたよ。息が合ってきたね。','やった、二人で解けた！　この発見は忘れないよ。']
     :['惜しいな。答えと見比べると、見落としたところが見えてきそう。','もう少しだったね。どこで考えが分かれたか、見直そう。','そっか、そういうことか。二人ともひとつ勉強になったね。','悔しいね。わかったことを一緒に覚えておこう。'];
   pairLine(replies[(n+i)%replies.length]);
 }
 function afterAnswer(n,i){
   if(inDuel()){
     const q=chapter(n).questions[i];
     return !answers[n*4+i]&&q.miss?q.miss:q.next;
   }
   const text=book===first&&!inFork&&i?NovelBeats[n*3+i-1][Number(answers[n*4+i])]:chapter(n).questions[i].next;
   return prose(text);
 }
 function pairTools(n,i,ask){
   const tools=add('div','','pair-tools');
   const hint=add('div','','pair-hint');
   hint.id='story-clue';hint.hidden=true;
   hint.setAttribute('role','status');
   const help=button(name(partner)+'に相談',()=>{
     hint.hidden=!hint.hidden;
     help.setAttribute('aria-expanded',String(!hint.hidden));
     if(hint.hidden)return;
     ask();
     const clue=inDuel()?chapter(n).questions[i].clue:partnerClues[book.hero]?.[inFork&&n>=2?n+3:n]?.[i];
     hint.textContent='「'+(clue||'一つずつ当てはめて、今の場面と合うか確かめてみよう。')+'」';
     hint.scrollIntoView({block:'nearest'});
   },'pair-help',tools);
   help.prepend(stamp(partner));
   help.setAttribute('aria-controls',hint.id);
   help.setAttribute('aria-expanded','false');
   const notes=add('div','','pair-notes');
   notes.id='story-notes';notes.hidden=true;
   const review=button('本文を読む',()=>{
     notes.hidden=!notes.hidden;
     review.setAttribute('aria-expanded',String(!notes.hidden));
     review.textContent=notes.hidden?'本文を読む':'本文を閉じる';
     if(notes.hidden)return;
     if(!notes.childElementCount){
       const seen=new Set(),ch=chapter(n);
       add('h3',ch.title,'recap-title',notes);
       for(const [idx,text] of pagesFor(readingPages).entries()){
         const clue=clueFor(ch,text,idx);
         if(clue&&!seen.has(clue[3])){
           seen.add(clue[3]);
           addClue(clue,notes);
         }
         storyText(text,notes);
       }
       for(let j=0;j<i;j++)add('p',afterAnswer(n,j),'',notes);
       button('問題に戻る',()=>{
         review.click();
         body.querySelector('h2').scrollIntoView({block:'center'});
         review.focus({preventScroll:true});
       },'pair-review',notes);
     }
     tools.scrollIntoView({block:'start'});
   },'pair-review',tools);
   review.setAttribute('aria-controls',notes.id);
   review.setAttribute('aria-expanded','false');
 }
 function quiz(){
   const n=Math.floor(answers.length/4),i=answers.length%4,ch=chapter(n),q=ch.questions[i];
   frame(chapterTitle(n),true);
   add('small',ch.title+'　／　'+(answers.length+1)+'問目');
   if(inDuel())councilFace(ch);
   else if(i===0)add('small','　'+ch.scene);
   else add('div',ch.questions[i-1].next,'log');
   add('h2',q.q);
   const order=q.choices.map((_,idx)=>idx);
   for(let k=order.length-1;k>0;k--){
     const j=Math.floor(Math.random()*(k+1));
     [order[k],order[j]]=[order[j],order[k]];
   }
   let asked=false;
   for(const j of order)button(q.choices[j],()=>answer(q,j===q.answer,n,i,asked),'option');
   pairTools(n,i,()=>{asked=true});
   questionClock={startedAt:Date.now(),elapsed:0,since:null};syncStoryClock();
 }
 function forkNotice(parent,reason){
   const box=add('div','','fork-notice',parent);
   const head=add('div','','fork-caption',box);
   head.append(stamp(book.hero));
   const live=add('span','','',head);
   live.setAttribute('role','status');
   live.textContent=reason;
   add('strong',forkFor(book).title,'',box);
   return box;
 }
 function notifyShelf(){
   window.dispatchEvent(new Event('school-fork-change'));
 }
 function mainPath(){
   inFork=false;
   if(book!==first)return read();
   frame('第1巻 ・ 本編',true);
   add('p','温室のガラス戸が開いた。ルナが指先を青いインクで染めたまま、こちらに手を振っている。');
   add('h2','今、何をいちばん大切にしたい？');
   [name(partner)+'と親友になりたい',name(partner)+'に想いを伝えたい',name(hero==='leo'?'kyle':'leo')+'と勝負したい','楽譜の秘密を知りたい','最高の舞台を作りたい'].forEach((label,j)=>button(label,()=>{route=j;read()},''));
 }
 async function crossing(){
   const hits=answers.filter(Boolean).length;
   const known=api.forkAvailable(state,book.hero);
   if(!known&&hits<api.forkTarget){
     add('div','ここまで '+hits+' / 8問正解。今回は本編へ。最後までクリアすると、次から別編も選べます。','log');
     button('本編を続ける',mainPath);
     return;
   }
   const slot=body;
   if(!known){
     const result=await api.unlockStoryFork(book.hero,hits,readingGen).catch(()=>null);
     if(result?.ok)notifyShelf();
     if(body!==slot||!modal.open)return;
     if(result?.reason==='changed'||api.currentGen()!==readingGen)return recordsChanged();
     if(!result?.ok){
       const retry=add('div');
       add('p','別編の解放を保存できませんでした。','warning',retry);
       button('保存し直す',()=>{retry.remove();crossing()},'primary',retry);
       button('本編を続ける',mainPath,'',retry);
       return;
     }
     load();
   }
   const notice=forkNotice(body,known?'別の物語が始まります':'新しい物語が解放されました！');
   add('small',known?'解放済み　・　第3話から別編へ':'第2話までに '+hits+' / 8 問正解！','',notice);
   add('p',prose(forkFor(book).hook),'fork-hook');
   const nav=add('div','','fork-choice');
   button('別編へ進む',()=>{inFork=true;read()},'primary fork-enter',nav);
   button('本編を続ける',mainPath,'fork-original',nav);
   if(nav.getBoundingClientRect().bottom>modal.getBoundingClientRect().bottom)
     modal.scrollTop+=notice.getBoundingClientRect().top-header.getBoundingClientRect().bottom-10;
 }
 function answer(q,ok,n,i,asked){
   recordStoryAnswer(ok);
   consulted.push(asked);
   answers.push(ok);frame(chapterTitle(n),true);
   if(inDuel())return duelResult(q,ok,n,i,asked);
   add('div',(ok?'正解':'おしい！ 正解は')+'　'+q.choices[q.answer]+'　'+q.hint,'log');
   const failed=answers.filter(x=>!x).length>=10;
   partnerReaction(n,i,ok,asked,failed);
   if(failed){
     add('h2',book===first&&!inFork?'公演中止':'届かなかった結末');
     add('p',book===first&&!inFork?'ベルが鳴った。幕は上がらない。ルナが乾いた楽譜を抱きしめ、私に一枚差し出した。「次は、私も最初から一緒に探すよ」':'10回目のミス。'+name(book.hero)+'と私は、忘れたくない手がかりをノートに書き残した。');
     let retry=n;
     while(retry&&answers.slice(0,retry*4).filter(x=>!x).length>8)retry--;
     const kept=answers.slice(0,retry*4),hits=kept.filter(Boolean).length;
     add('div','第'+(retry+1)+'話の最初に戻り、それまでの正解'+hits+'問・ミス'+(kept.length-hits)+'回を引き継ぎます。','log');
     button('第'+(retry+1)+'話から再挑戦',()=>{answers.length=consulted.length=retry*4;page=0;read()});
     button('本棚へ',shelf,'');return;
   }
   add('p',afterAnswer(n,i),'novel');
   if(i<3){button('続きを読んで進む',quiz);return}
   const score=answers.slice(-4).filter(Boolean).length;
   if(book===first&&!inFork){
     if(route===2||n===1)add('div',name(hero==='leo'?'kyle':'leo')+'との対決　'+score+' 対 2　'+(score===2?'引き分け':score>2?'勝利！':'惜敗'),'log');
   }
   page=0;
   if(n===1){
     if(forkFor(book))return crossing();
     button('本編を続ける',mainPath);return;
   }
   if(!inFork&&book===first&&n===3){
     choices[route].forEach((label,j)=>button(label,()=>{side=j;read()}));
   }else if(n===4)button('結末を読む',finish);
   else button('第'+(n+2)+'話へ',read);
 }
 function certificate(){
   const card=add('section','','proof');
   add('small','ひだまり学園　✦　読了証','',card);
   add('h2',volume(book)+'　'+book.title,'',card);
   add('div','最高記録　'+records[book.hero].score+' / 20','',card);
   const tag=add('div','','keepsake',card);tag.style.setProperty('--h',(selected*67+229)%360);
   tag.append(stamp(book.hero));add('span','限定しおり\n'+book.prize,'',tag);
 }
 async function finish(){
   const score=answers.filter(Boolean).length;
   const id=inFork?api.firstForkEnding(book.hero)+Number(score>=15):book===first?(side?alt:base)[route]+Number(score>=15||answers.slice(-8).every(Boolean)):Number(score>=15);
   const [title,...lines]=endingsFor(book)[id];
   const justUnlocked=forkFor(book)&&!api.forkAvailable(state,book.hero);
   const was=unlocked(book.hero);
   const nextBook=books[selected+1];
   const opensCouncil=council&&book===first&&!api.councilOpen(state);
   const opensNext=nextBook&&!api.storyBookOpen(state,nextBook.hero);
   frame('終章');add('p','読了証を記録中…');
   const seq=body;
   let result;
   try{result=await api.finishStory(book.hero,score,id,readingGen)}catch{}
   if(result?.ok)notifyShelf();
   if(seq!==body||!modal.open)return;
   if(result?.reason==='changed'||api.currentGen()!==readingGen)return recordsChanged();
   if(result?.ok)attempting=false;
   load();
   function ending(i){
     frame(volume(book)+(inFork?' 別編':'')+'　／　終章');
     if(i<pagesFor(lines).length){
       illustrated({title,scene:chapter(4).scene},lines,i,ending,()=>ending(i+1),'読了証へ');return;
     }
     scene(book.hero);
     add('small',(inFork?'別編　':book===first?routes[route]+'編　':'')+score+'問正解');
     add('h2',title);
     const shared=consulted.filter(Boolean).length;
     if(shared){
       const solved=consulted.filter((used,i)=>used&&answers[i]).length;
       pairLine(shared+'問、一緒に考えたね。'+(solved?solved+'問の謎を二人で解けたよ！':'迷ったところも含めて、二人の大切な記録だよ。'));
     }

     if(result?.ok){
       if(opensNext){
         const note=add('div','','next-book');
         note.setAttribute('role','status');
         add('small',volume(nextBook)+' が解放されました！','',note);
         add('strong',nextBook.title,'',note);
         button(volume(nextBook)+'を開く',()=>{
           selected++;book=nextBook;hero=preferred;inFork=false;detail();
         },'primary next-volume',note);
       }
       if(opensCouncil&&api.councilOpen(state)){
         add('strong','番外編「生徒会対決」が解放されました！').setAttribute('role','status');
         councilTile();
       }
       if(justUnlocked){
         const note=forkNotice(body,'新しい物語が解放されました！');
         add('small','次にこの巻を読むと、第2話のあとに選べます。','',note);
       }
       if(!was)add('h2',name(book.hero)+'が仲間になった！');
       certificate();
     }else{
       add('p','読了証を保存できませんでした。','warning');button('保存し直す',finish);
     }
     button('本棚に戻る',shelf);
   }
   ending(0);
 }
 load();open.prepend(stamp(looks.character));
 open.onclick=()=>{
   load();readingGen=state.gen||'';let saved;
   try{saved=JSON.parse(localStorage.getItem(key))}catch{}
   legacy=Array.isArray(saved?.ends)?saved.ends:[];
   hero=api.roomRoster(state).includes(saved?.hero)&&unlocked(saved.hero)?saved.hero:looks.character;
   preferred=hero;selected=0;modal.showModal();shelf();
 };
})();
