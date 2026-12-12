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
   el.textContent=text;el.className=cls;body.append(el);return el;
 }
 function button(label,action,primary=false){
   const b=add('button',label,primary?'primary':'');
   b.onclick=action;
 }
 function go(page){
   s.page=page;
   let failed=false;
   try{localStorage.setItem(key,JSON.stringify(s))}catch{failed=true}
   render();
   if(failed)add('p','この端末に進み具合を保存できませんでした。','warning');
 }
 const routes=['友情','恋愛','勝負'];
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
 function render(){
   const n=s.scores.length,c=chapters[n],last=s.scores[n-1],tier=last===3?2:last===2?1:0;
   const partner=s.partner||'cat',name=Wardrobe.name(partner);
   modal.innerHTML='<header>✦ 学園物語<button>閉じる</button></header><article aria-live="polite"></article>';
   modal.querySelector('button').onclick=()=>modal.close();
   body=modal.querySelector('article');
   modal.scrollTop=0;
   function scene(id,pose='wave'){
     const bg=document.createElement('div');bg.className='school-scene';
     const art=DressArt.draw(id,0,10,pose,0,{});
     art.setAttribute('viewBox','20 0 480 480');bg.append(art);body.before(bg);
   }
   function archive(){
     add('small','結末コレクション　'+s.ends.length+' / 6');
     for(const id of s.ends)add('div','✦ '+endings[Math.floor(id/2)][id%2][0],'log');
   }
   if(s.page==='start'){
     scene('cat');
     add('small','全5話　／　1話につき3問');
     add('h2','放課後、消えた楽譜');
     add('p','音楽室の前で、見知らぬ二人があなたを呼び止めた。\n「ねえ、一緒に楽譜を探してくれない？」');
     const api=window.StudyProgress,state=api.read().state;
     const recent=Object.keys(state?.daily||{}).sort().reverse().map(day=>api.sumTodayStudy(state,day)).find(r=>r.answered>0);
     s.boost=recent&&recent.correct/recent.answered>=.8?2:0;
     if(recent)add('div','直近の学習日　'+recent.correct+' / '+recent.answered+' 問正解'+(s.boost?'！ 第1話は最初の2問が二択に。':'。正解率80%以上で第1話にヒント！'),'log');
     add('small','誰と出会う？　物語の中だけの相棒です');
     for(const id of ['cat','girl'])button(Wardrobe.name(id)+'と探す',()=>{s.partner=id;go('intro')},id==='cat');
     archive();return;
   }
   if(s.page==='intro'){
     scene(n===1?'leo':c.speaker);
     add('small','第'+(n+1)+'話　／　'+c.scene);
     add('h2',c.title);
     if(n) add('div',[name+'とさっきの間違いを復習した。解説を先にひとつ読めるよ。','さっきのメモが役立ちそう。最初の問題は二択だ！','前の話の全問正解でひらめき獲得！ 最初の2問は二択だ。'][tier],'log');
     add('p',Wardrobe.name(c.speaker)+'「'+c.intro+'」');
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
       add('p',q.hint);
       button(i===2?'物語を進める':'次の問題へ',()=>{
         if(i<2)return go('quiz');
         s.scores.push(s.answers.filter(Boolean).length);s.answers=[];go('result');
       },true);
     }else{
       if(n&&tier===0&&i===0)button('復習メモを読む',e=>e.currentTarget.textContent=q.hint);
       const skip=i<(n?tier:s.boost)?q.choices.findIndex((_,j)=>j!==q.answer):-1;
       q.choices.forEach((a,j)=>{if(j!==skip)button(a,()=>{s.answers.push(j===q.answer);go('feedback')})});
     }
     return;
   }
   if(s.page==='result'){
     const duel=n===2||s.route===2;
     scene(duel?'leo':partner,tier?'wave':'read');
     add('small','第'+n+'話　'+last+' / 3 問正解');
     add('h2',duel?['レオの勝ち','引き分け！','あなたの勝ち！'][tier]:['仲間の助け','手がかり発見','ひらめき大成功！'][tier]);
     add('p',chapters[n-1].outcomes[tier]);
     if(n===2){
       add('small','これからどうする？　この先の物語が変わります');
       [name+'と親友になりたい',name+'に想いを伝えたい','レオと勝負を続けたい'].forEach((a,j)=>button(a,()=>{s.route=j;go('intro')}));
     }else{
       if(n>2){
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
       button(n===chapters.length?'結末を見る':'第'+(n+1)+'話へ',()=>{
         if(n<chapters.length)return go('intro');
         const high=s.scores.reduce((a,b)=>a+b,0)>=11||s.scores.slice(-2).every(x=>x===3);
         s.end=2*s.route+Number(high);
         if(!s.ends.includes(s.end))s.ends.push(s.end);
         go('end');
       },true);
     }
     return;
   }
   scene(s.route===2?'leo':partner);
   const [title,line]=endings[s.route][s.end%2];
   add('small',routes[s.route]+'編　／　'+s.scores.reduce((a,b)=>a+b,0)+'問正解');
   add('h2',title);add('p',line);
   add('div','各話の正解数　'+s.scores.join(' → ')+'\n合計11問以上か、最後の2話で全問正解すると特別な結末に。','log');
   archive();
   button('結末を残して最初から',()=>{s={...fresh(),ends:s.ends};go('start')},true);
 }
 open.onclick=()=>{
   if(!s)try{s=JSON.parse(localStorage.getItem(key))}catch{}
   if(!s||!Array.isArray(s.scores))s=fresh();
   modal.showModal();render();
 };
})();