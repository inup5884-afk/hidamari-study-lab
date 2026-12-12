(()=>{
 const chapters=window.SchoolStory;
 const open=document.createElement('button');
 open.id='schoolOpen';open.textContent='✦ 学園物語';
 document.querySelector('#titleMenu .home-board').append(open);
 const modal=document.createElement('dialog');
 modal.id='school';modal.setAttribute('aria-label','学園物語');
 document.body.append(modal);
 const key='hidamari.school.v1';
 const fresh=()=>({page:'start',scores:[],answers:[],ends:[]});
 let s,body;
 function add(tag,text,cls=''){
   const el=document.createElement(tag);
   el.textContent=text.replace(/レオ|ルナ|セレナ/g,t=>Wardrobe.name(cast[({レオ:'leo',ルナ:'luna',セレナ:'girl'})[t]]));el.className=cls;body.append(el);return el;
 }
 function button(label,action,primary=false){
   const b=add('button',label,primary?'primary':'');
   b.onclick=action;
 }
 function go(page){
   s.page=page;
   let failed=false;
   try{localStorage.setItem(key,JSON.stringify({ends:s.ends,hero:s.hero}))}catch{failed=true}
   render();
   if(failed)add('p','この端末に進み具合を保存できませんでした。','warning');
 }
 const routes=['友情','恋愛','勝負','謎解き','舞台'];
 const bond=[
 ['「このノート、半分貸すよ」余白に二人で地図を描いた。','渡り廊下で、二人の足音が同じリズムになった。','ハイタッチの音が廊下に響く。「最高の相棒だね！」'],
 ['「もう少し一緒に考えようか」夕暮れの窓に、肩を寄せた二人が映った。','「これ、半分こしよ」差し出されたチョコの包みには、小さなハート。','「ずっと隣にいてね」目が合って、二人とも赤くなった。'],
 ['「次は負けないって顔だね」レオが練習帳を差し出した。','レオと握手。次の勝負の約束を交わした。','「参った！」レオが笑って、優勝候補のバッジを渡した。']
 ];
 const endings=[
 [['余白の約束','空いた小節にみんなの手拍子を入れた。来年も、この仲間で。'],['親友の合図','目を合わせるだけで最後の音がそろった。二人のノートに「親友記念日」と書き込む。']],
 [['ふたりの帰り道','片づけが終わるまで待っていてくれた。「明日も一緒に帰ろうね」'],['アンコールのあとで','「好きです」同時に言って、思わず笑った。初めてのデートは、次の日曜の音楽会。']],
 [['放課後の再戦','レオが勝負表を裏返した。「ここから二回戦だ！」新しい挑戦が始まる。'],['ふたりの王者','レオがトロフィーを半分ずつ持とうと言った。最大のライバルが、最高の仲間になった。']]
 ];
 const choices=[
 ['二人のノートを完成させる','仲間全員を舞台に呼ぶ'],
 ['終演後に気持ちを伝える','手紙を楽譜に挟む'],
 ['最後まで一対一で勝負','ライバルとチームを組む'],
 ['古い楽譜の署名を調べる','窓辺の足跡を追う'],
 ['歌で客席を盛り上げる','照明で星空を作る']
 ];
 const collection=endings.flat().concat([
 ['手拍子の輪','客席から始まった手拍子が舞台に届く。気づけば隣のクラスまで輪に加わっていた。'],
 ['永久部員','全員の寄せ書きを部室に飾った。卒業してもここに帰れるように、鍵の代わりに合言葉を決めた。'],
 ['返事は明日','帰り際、手帳に小さな紙が挟まっていた。「明日の朝、音楽室で待ってる」'],
 ['一枚の五線紙','手紙の下に返事が音符で書いてある。鍵盤で弾くと、二人だけが知っている告白のメロディーだった。'],
 ['最強の補欠','二人で裏方に走り回り、欠員をすべて埋めた。表彰状には「困ったときの二人組」とある。'],
 ['無敵のタッグ','交互に難問を解いて校内新記録！ レオが次の大会の申込書に二人の名前を書いた。'],
 ['先輩の落書き','署名は十年前の音楽部長。余白の猫の落書きは、今の校章とそっくりだ。'],
 ['時を越えた合奏','署名の主は音楽の先生だった。先生がピアノで幻の二番を弾き始め、会場はもう一度歌い出す。'],
 ['小さな訪問者','窓の下に雨宿り中の子猫を発見。新しい寝床には楽譜の空き箱を使った。'],
 ['名探偵の放課後','足跡の先の床板に、初代音楽部のタイムカプセル！ 中には次の謎を告げる招待状があった。'],
 ['鼻歌の帰り道','客席の一人が口ずさんだサビが、校門まで続いていく。小さな歌が町へ旅立った。'],
 ['伝説の大合唱','マイクが止まっても歌声は消えない。全校生徒の合唱が来年の学園祭のテーマ曲に決まった。'],
 ['紙の星座','光が届かない席には手作りの星を配った。帰るころには、一人ずつ違う星座ができていた。'],
 ['銀河のカーテンコール','最後の一音で天井に流星群が走る。拍手の中、舞台と客席の境目が星空に溶けた。']
 ]);
 const base=[0,2,4,12,16],alt=[6,8,10,14,18];
 let looks,heroes,cast;
 function meter(n){
   const hits=s.scores.reduce((a,b)=>a+b,0)+s.answers.filter(Boolean).length;
   const misses=n*3+s.answers.length-hits;
   const box=document.createElement('div');
   box.className='risk'+(misses>=6?' danger':'');
   box.setAttribute('role','status');
   const label=misses>=8?'公演中止':hits>=8?'クリア確定！':misses===7?'次にミスすると失敗！':'あと'+(8-misses)+'回のミスで失敗';
   box.innerHTML='<div><span>正解 '+hits+' / 15</span><strong>'+label+'</strong></div><div aria-hidden="true">'+Array.from({length:8},(_,i)=>'<i class="'+(i<misses?'used':'')+'"></i>').join('')+'</div>';
   modal.querySelector('header').append(box);
   return misses;
 }
 function render(){
   const n=s.scores.length,c=chapters[n],last=s.scores[n-1],tier=last===3?2:last===2?1:0;
   const hero=heroes.includes(s.hero)?s.hero:null;
   const partner=s.partner||'cat',name=Wardrobe.name(partner);
   cast={leo:hero==='leo'?'kyle':'leo',luna:hero==='luna'?'fiona':'luna',cat:hero==='cat'?'yuto':'cat',girl:hero==='girl'?'michelle':'girl'};
   modal.innerHTML='<header><span>学園物語</span><button>閉じる</button></header><article aria-live="polite"></article>';
   modal.querySelector('button').onclick=()=>modal.close();
   body=modal.querySelector('article');
   modal.scrollTop=0;
   const misses=meter(n);
   if(hero)modal.querySelector('header span').textContent='主人公　'+Wardrobe.name(hero);
   function portrait(id,pose){
     const pick=looks[id];
     const art=DressArt.draw(id,pick.hair,pick.outfit,pose,pick.color,pick);
     art.setAttribute('viewBox','20 0 480 480');return art;
   }
   function scene(id,pose='wave'){
     const bg=document.createElement('div');bg.className='school-scene';
     if(hero&&hero!==id){bg.classList.add('pair');bg.append(portrait(hero,'wave'))}
     bg.append(portrait(id,pose));body.before(bg);
   }
   if(s.page==='failed'||(misses>=8&&s.page!=='end')){
     scene(hero||partner,'read');
     add('h2','公演中止　・　再挑戦しよう');
     add('p','8回目のミス。開演のベルが鳴り、楽譜は間に合わなかった。次は一緒に最後まで演奏しよう。');
     if(s.answers.length){
       const q=c.questions[s.answers.length-1];add('div','正解は「'+q.choices[q.answer]+'」　'+q.hint,'log');
     }
     let retry=Math.min(3,n);
     while(retry&&s.scores.slice(0,retry).reduce((m,h)=>m+3-h,0)>6)retry--;
     button('第'+(retry+1)+'話から再挑戦',()=>{
       s.answers=[];s.scores.length=retry;delete s.side;if(retry<2)delete s.route;go('intro')
     },true);
     button('主人公を選び直して最初から',()=>{s={...fresh(),ends:s.ends,hero:hero||'cat'};go('start')});return;
   }
   if(s.page==='pick'){
     add('h2','主人公を選ぶ');
     add('p','仲間を解放すると、物語の主人公にも選べるよ。');
     const grid=add('div','','actors');
     for(const id of Object.keys(looks).filter(id=>id!=='character')){
       const b=document.createElement('button');grid.append(b);
       b.disabled=!heroes.includes(id);
       b.append(portrait(id,'wave'),Wardrobe.name(id));
       if(b.disabled){
         const need=StudyProgress.entranceGoals[id];
         const tag=document.createElement('small');tag.textContent=need?'入試 '+need+'問正解':'勉強 Lv.3';b.append(tag);
       }
       b.onclick=()=>{s.hero=id;go('start')};
     }
     button('戻る',()=>go('start'));return;
   }
   function archive(){
     add('small','結末コレクション　'+s.ends.length+' / 20');
     for(const id of s.ends)add('div','✦ '+collection[id][0],'log');
   }
   if(s.page==='start'){
     scene(hero||'cat');
     button('✦ 主人公変更　'+heroes.length+' / 22',()=>go('pick'));
     add('small','全5話　／　15問中8問正解でクリア　閉じると最初から');
     add('h2','放課後、消えた楽譜');
     add('p','音楽室の前で、二人の生徒があなたを呼び止めた。\n「ねえ、一緒に楽譜を探してくれない？」');
     const api=window.StudyProgress,state=api.read().state;
     const recent=Object.keys(state?.daily||{}).sort().reverse().map(day=>api.sumTodayStudy(state,day)).find(r=>r.answered>0);
     s.boost=recent&&recent.correct/recent.answered>=.8?2:0;
     if(recent)add('div','直近の学習日　'+recent.correct+' / '+recent.answered+' 問正解'+(s.boost?'！ 第1話は最初の2問が二択に。':'。正解率80%以上で第1話にヒント！'),'log');
     add('small','誰と出会う？　物語の中だけの相棒です');
     for(const id of [cast.cat,cast.girl])button(Wardrobe.name(id)+'と探す',()=>{s.partner=id;go('intro')},id===cast.cat);
     archive();return;
   }
   if(s.page==='intro'){
     scene(n===1?cast.leo:cast[c.speaker]);
     add('small','第'+(n+1)+'話　／　'+c.scene);
     add('h2',c.title);
     if(n===4)add('div','作戦　'+choices[s.route][s.side||0],'log');
     if(n) add('div',[name+'とさっきの間違いを復習した。解説を先にひとつ読めるよ。','さっきのメモが役立ちそう。最初の問題は二択だ！','前の話の全問正解でひらめき獲得！ 最初の2問は二択だ。'][tier],'log');
     add('p',Wardrobe.name(cast[c.speaker])+'「'+c.intro+'」');
     if(n===1||s.route===2)add('p','レオ「3問勝負だ！ おれの2点を超えられるかな？」');
     button(n===1||s.route===2?'レオと対決する':'謎を解く',()=>go('quiz'),true);
     return;
   }
   if(s.page==='quiz'||s.page==='feedback'){
     const feedback=s.page==='feedback',i=s.answers.length-Number(feedback),q=c.questions[i];
     add('small','第'+(n+1)+'話　／　問 '+(i+1)+' ・ 3　　正解 '+s.answers.filter(Boolean).length);
     add('h2',q.q);
     if(feedback){
       add('div',(s.answers[i]?'正解！':'おしい！')+'　'+q.choices[q.answer],'log');
       add('p',q.hint);add('div',q.next,'log');
       button(i===2?'物語を進める':'次の問題へ',()=>{
         if(i<2)return go('quiz');
         s.scores.push(s.answers.filter(Boolean).length);s.answers=[];go('result');
       },true);
     }else{
       if(n&&tier===0&&i===0)button('復習メモを読む',e=>e.currentTarget.textContent=q.hint);
       const skip=i<(n?tier:s.boost)?q.choices.findIndex((_,j)=>j!==q.answer):-1;
       q.choices.forEach((a,j)=>{if(j!==skip)button(a,()=>{s.answers.push(j===q.answer);go(misses===7&&j!==q.answer?'failed':'feedback')})});
     }
     return;
   }
   if(s.page==='result'){
     const duel=n===2||s.route===2;
     scene(duel?cast.leo:partner,tier?'wave':'read');
     add('small','第'+n+'話　'+last+' / 3 問正解');
     add('h2',duel?['レオの勝ち','引き分け！','あなたの勝ち！'][tier]:['仲間の助け','手がかり発見','ひらめき大成功！'][tier]);
     add('p',chapters[n-1].outcomes[tier]);
     if(n===2){
       add('small','これからどうする？　この先の物語が変わります');
       [name+'と親友になりたい',name+'に想いを伝えたい','レオと勝負を続けたい','楽譜に隠れた謎を追う','最高の舞台を作りたい'].forEach((a,j)=>button(a,()=>{s.route=j;go('intro')}));
     }else{
       if(n>2&&s.route>=3){
         const extra=s.route===3?['紙の裏に薄い署名と小さな足跡がある。','ケースの底に古い写真が！ 写っているのは誰だろう。','客席で写真と同じ顔が笑っていた。']:['光に透ける紙が星のように輝いた。','放送部の机にマイクと星形のライトが並ぶ。','舞台袖から客席をのぞいた。みんなの目が輝いている。'];
         add('div',routes[s.route]+'編　'+extra[n-3],'log');
       }else if(n>2){
         const moments=n===3?[
           ['二人で楽譜の端をそっと押さえた。','乾いた一枚に、二人だけの合図を書き込んだ。','「息ぴったり！」二人で同時に笑った。'],
           ['紙を拾おうとして、指先が触れた。','「ありがとう」耳の先まで真っ赤だ。','「本番の後、二人で会わない？」小さくうなずいた。'],
           ['レオが乾いたタオルをくれた。「再戦、待ってるぞ」','「互角だな」レオがにやりと笑った。','レオが悔しそうに拍手した。「次こそ！」']
         ]:n===5?[
           ['緊張した手を相棒がぎゅっと握った。','二人で一礼。客席から大きな拍手が返ってきた。','声がぴたりと重なった。二人で拳を合わせた。'],
           ['舞台袖で、そっと名前を呼ばれた。','袖を引かれた。「少しだけ、時間ある？」','拍手がやんでも、二人は手をつないだままだった。'],
           ['レオが先にゴール。「でも、お前がいたから走れた」','同点！ レオが肩を組んできた。','「完敗だ」レオが真っ先に拍手してくれた。']
         ]:bond;
         add('div',(duel?'レオ':name)+'と　・　'+routes[s.route]+'編','log');
         add('p',moments[s.route][tier]);
       }
       if(n===4){
         add('small','最後の作戦を選ぼう');
         choices[s.route].forEach((t,i)=>button(t,()=>{s.side=i;go('intro')}));
         return;
       }
       button(n===chapters.length?'結末を見る':'第'+(n+1)+'話へ',()=>{
         if(n<chapters.length)return go('intro');
         const high=s.scores.reduce((a,b)=>a+b,0)>=11||s.scores.slice(-2).every(x=>x===3);
         s.end=(s.side?alt:base)[s.route]+Number(high);
         if(!s.ends.includes(s.end))s.ends.push(s.end);
         go('end');
       },true);
     }
     return;
   }
   scene(s.route===2?cast.leo:partner);
   const [title,line]=collection[s.end];
   add('small',routes[s.route]+'編　／　'+s.scores.reduce((a,b)=>a+b,0)+'問正解');
   add('h2',title);add('p',line);
   add('div','各話の正解数　'+s.scores.join(' → ')+'\n合計11問以上か、最後の2話で全問正解すると特別な結末に。','log');
   archive();
   button('結末を残して最初から',()=>{s={...fresh(),ends:s.ends,hero:hero||'cat'};go('start')},true);
 }
 open.onclick=()=>{
   if(!s)try{s=JSON.parse(localStorage.getItem(key))}catch{}
   s={...fresh(),ends:Array.isArray(s?.ends)?s.ends:[],hero:s?.hero};
   const api=StudyProgress,state=api.read().state,lv=api.levelFromExperience(state.experienceTotal||0);
   looks=api.readWardrobe(state);
   heroes=Object.keys(api.WARDROBE_LEVELS).filter(id=>api.wardrobeLevel(state,id,lv)>=api.WARDROBE_LEVELS[id].hair[0]);
   if(s.page==='start'&&!heroes.includes(s.hero))s.hero=looks.character;
   modal.showModal();render();
 };
})();
