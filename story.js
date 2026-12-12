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
 let inFork=false;
 const chapter=n=>inFork&&n>=2?forkFor(book).chapters[n-2]:book.chapters[n];
 const pathTitle=()=>volume(book)+(inFork?' 別編':'');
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
 let attempting=false,historyGuard=false;
 const levelGoal=()=>'勉強 Lv.5 まで あと'+Math.max(0,api.totalXpForLevel(5)-(state.experienceTotal||0))+' XP';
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
   add('p',answers.length+' / 20問 回答済み。今閉じると、次回は第1話からです。','',ask);
   button('物語を続ける',()=>ask.close(),'primary',ask);
   button('閉じてホームへ',()=>{ask.close();modal.close()},'',ask);
   ask.onclose=()=>ask.remove();
   ask.showModal();
 }
 modal.addEventListener('cancel',e=>{
   if(e.target!==modal)return;
   e.preventDefault();leave();
 });
 modal.addEventListener('close',()=>{
   attempting=false;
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
   else el.style.background='url(home/stamps-a.png) '+(id==='cat'?0:50)+'% 75% / 300% 500% no-repeat';
   return el;
 }
 function frame(title,game=false){
   modal.classList.remove('reading');modal.replaceChildren();header=add('header','','',modal);
   add('span',title,'',header);button('閉じる',leave,'',header);
   if(game){
     const hits=answers.filter(Boolean).length,misses=answers.length-hits;
     const label=misses>=10?'挑戦失敗':hits>=11?(answers.length===20?'結末を読むと記録':'合格ライン達成！'):misses===9?'次にミスすると失敗！':'あと'+(10-misses)+'回のミスで失敗';
     const box=add('div','','risk'+(misses>=8&&hits<11?' danger':''),header);box.setAttribute('role','status');
     box.innerHTML='<div><span>'+answers.length+'/20問・'+hits+'正解</span><strong>'+label+'</strong></div><div aria-hidden="true">'+Array.from({length:10},(_,i)=>'<i class="'+(i<misses?'used':'')+'"></i>').join('')+'</div>';
     if(answers.length<8&&forkFor(book)&&!api.forkAvailable(state,book.hero)){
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
 function shelf(){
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
   const grid=add('div','','shelves');
   books.forEach((b,i)=>{
     const available=api.storyBookOpen(state,b.hero);
     const tile=button('',()=>{selected=i;book=b;detail()},'cover',grid);
     tile.disabled=!available;
     tile.style.setProperty('--h',(i*67+229)%360);
     add('small',volume(b)+'　'+name(b.hero),'',tile);
     tile.append(stamp(b.hero));add('strong',b.title,'',tile);
     if(!available){
       add('span','第'+i+'巻クリアで解放','book-lock',tile);
       tile.setAttribute('aria-label',volume(b)+' '+b.title+'　ロック中。第'+i+'巻クリアで解放');
       return;
     }
     const offset=api.firstForkEnding(b.hero);
     const seen=[...seenFor(b)];
     const other=seen.some(n=>n>=offset);
     if(api.storyClear(state,b.hero))add('span',other&&seen.some(n=>n<offset)?'両編読了':other?'別編読了':'本編読了','seal',tile);
     if(forkFor(b)&&api.forkAvailable(state,b.hero)&&!other)add('span','✦ 別編あり','fork-tag',tile);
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
   for(const id of api.storyRoster.slice(-2).concat(api.storyRoster.slice(0,20))){
     const b=button('',()=>{
       preferred=hero=id;try{localStorage.setItem(key,JSON.stringify({hero,ends:legacy}))}catch{}
       detail();
     },'',grid);
     b.disabled=!unlocked(id);b.append(stamp(id),name(id));
     if(b.disabled)add('small',id==='girl'?'勉強 Lv.3':volume(books.find(b=>b.hero===id))+'クリア','',b);
   }
   button('戻る',detail,'');
 }
 function start(){
   load();
   if(lv<5||!api.storyBookOpen(state,book.hero))return shelf();
   inFork=false;route=side=0;answers=[];page=0;
   attempting=true;
   if(!historyGuard)guardAttempt();
   if(hero===book.hero)hero=hero==='cat'?'girl':'cat';
   if(book!==first){partner=book.hero;return read()}
   frame('第1巻　／　出会い');scene('luna');add('h2','音楽室の前で');
   add('p','二人の生徒が私を呼び止めた。\n「ねえ、一緒に楽譜を探してくれない？」');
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
 function illustrated(ch,lines,idx,move,next,label){
   const pages=pagesFor(lines);
   const text=pages[idx];
   const picture=sceneAsset(ch.scene);
   modal.classList.add('reading');
   body.style.backgroundImage='url("'+picture+'")';
   const banner=add('div','','book-heading');
   add('small',ch.scene+'　 ·　'+(idx+1)+' / '+pages.length,'',banner);
   add('h2',ch.title,'',banner);
   const panel=add('div','','reading-panel');
   const tag=add('div','','speaker',panel);tag.append(stamp(book.hero),inFork?forkFor(book).title:name(book.hero)+'の物語');
   const paragraph=add('p',text,'novel',panel);
   paragraph.setAttribute('aria-live','polite');
   const nav=add('div','','turn',panel);
   const back=button('‹ 戻る',()=>move(idx-1),'previous',nav);
   back.disabled=idx===0;
   const advance=idx+1<pages.length?()=>move(idx+1):next;
   button(idx+1<pages.length?'次へ　›':label,advance,'primary',nav);
   body.onclick=e=>{
     if(!e.target.closest('button,.turn')&&!window.getSelection()?.toString()&&paragraph.scrollHeight<=paragraph.clientHeight+1)advance();
   };
 }
 function read(){
   const n=answers.length/4,ch=chapter(n),pages=[...ch.pages];
   if(!inFork&&book===first&&n>=2)pages.splice(n===2?2:1,0,NovelRoutes[route][n-2+(n===4?side:0)]);
   frame(pathTitle()+' ・ 第'+(n+1)+'話',true);
   illustrated(ch,pages,page,i=>{page=i;read()},quiz,'謎を解く');
 }
 function quiz(){
   const n=Math.floor(answers.length/4),i=answers.length%4,ch=chapter(n),q=ch.questions[i];
   frame(pathTitle()+' ・ 第'+(n+1)+'話',true);
   add('small',ch.title+'　／　'+(answers.length+1)+'問目');
   if(i===0)add('small','　'+ch.scene);
   else add('div',ch.questions[i-1].next,'log');
   add('h2',q.q);
   const order=q.choices.map((_,idx)=>idx);
   for(let k=order.length-1;k>0;k--){
     const j=Math.floor(Math.random()*(k+1));
     [order[k],order[j]]=[order[j],order[k]];
   }
   for(const j of order)button(q.choices[j],()=>answer(q,j===q.answer,n,i),'option');
   button('手がかりを読み返す',e=>{
     e.currentTarget.disabled=true;
     for(const p of ch.pages)add('p',prose(p),'novel');
     for(const prev of ch.questions.slice(0,i))add('p',prev.next);
   },'');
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
     const result=await api.unlockStoryFork(book.hero,hits).catch(()=>null);
     if(result?.ok)notifyShelf();
     if(body!==slot||!modal.open)return;
     if(!result?.ok){
       add('p','別編の解放を保存できませんでした。','warning');
       button('保存し直す',e=>{e.currentTarget.remove();slot.querySelector('.warning')?.remove();crossing()});
       button('本編を続ける',mainPath,'');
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
 function answer(q,ok,n,i){
   answers.push(ok);frame(pathTitle()+' ・ 第'+(n+1)+'話',true);
   add('div',(ok?'正解':'おしい！ 正解は')+'　'+q.choices[q.answer]+'　'+q.hint,'log');
   if(answers.filter(x=>!x).length>=10){
     add('h2',book===first&&!inFork?'公演中止':'届かなかった結末');
     add('p',book===first&&!inFork?'ベルが鳴った。幕は上がらない。ルナが乾いた楽譜を抱きしめ、私に一枚差し出した。「次は、私も最初から一緒に探すよ」':'10回目のミス。'+name(book.hero)+'と私は、忘れたくない手がかりをノートに書き残した。');
     let retry=n;
     while(retry&&answers.slice(0,retry*4).filter(x=>!x).length>8)retry--;
     const kept=answers.slice(0,retry*4),hits=kept.filter(Boolean).length;
     add('div','第'+(retry+1)+'話の最初に戻り、それまでの正解'+hits+'問・ミス'+(kept.length-hits)+'回を引き継ぎます。','log');
     button('第'+(retry+1)+'話から再挑戦',()=>{answers.length=retry*4;page=0;read()});
     button('本棚へ',shelf,'');return;
   }
   add('p',prose(book===first&&!inFork&&i?NovelBeats[n*3+i-1][Number(ok)]:q.next),'novel');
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
   const opensNext=nextBook&&!api.storyBookOpen(state,nextBook.hero);
   frame('終章');add('p','読了証を記録中…');
   const seq=body;
   let result;
   try{result=await api.finishStory(book.hero,score,id)}catch{}
   if(result?.ok)notifyShelf();
   if(seq!==body||!modal.open)return;
   if(result?.ok)attempting=false;
   load();
   function ending(i){
     frame(pathTitle()+'　／　終章');
     if(i<pagesFor(lines).length){
       illustrated({title,scene:chapter(4).scene},lines,i,ending,()=>ending(i+1),'読了証へ');return;
     }
     scene(book.hero);
     add('small',(inFork?'別編　':book===first?routes[route]+'編　':'')+score+'問正解');
     add('h2',title);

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
   load();let saved;
   try{saved=JSON.parse(localStorage.getItem(key))}catch{}
   legacy=Array.isArray(saved?.ends)?saved.ends:[];
   hero=api.storyRoster.includes(saved?.hero)&&unlocked(saved.hero)?saved.hero:looks.character;
   preferred=hero;selected=0;modal.showModal();shelf();
 };
})();
