// The room is the only entrance. Close and unmount the stage on every exit.
(() => {
  'use strict';
  const F=Festival,a=StudyProgress,$=s=>document.getElementById(s),name=id=>Wardrobe.name(id);
  const node=(tag,cls,text)=>{
    const n=document.createElement(tag);n.className=cls;
    if(text!==undefined)n.textContent=text;
    if(tag==='button')n.type='button';
    return n;
  };
  function btn(label,fn,cls=''){
    const b=node('button',cls,label);b.onclick=fn;return b;
  }
  const sheet=node('dialog','after-school'),header=node('header',''),nav=node('nav',''),body=node('div','town-body');
  const title=node('h2','','放課後の街'),rank=node('small',''),feedback=node('div','town-message');
  sheet.id='town';sheet.setAttribute('aria-label','放課後の街');
  feedback.setAttribute('role','status');
  const tabs=['街へ','相棒','バンド','コーデ','挑戦','図鑑'];
  const pets=['お休み','🐶','🐰','🐥'],instruments=['ボーカル','ギター','ベース','ドラム','キーボード'];
  let state,c,v,s,w,id,gen,onExit,dress,tab=0,busy=false,action='',stop=()=>{},theme=0,band=[],note='',arcadePlayer='sol';
  let staff;
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const row=(...args)=>{const r=node('div','town-row');r.append(...args);return r};
  const group=(target,...items)=>target.append(row(...items));
  function panel(text,sub){
    const section=node('section','town-paper');
    if(text)section.append(node('h3','',text));
    if(sub)section.append(node('p','',sub));
    body.append(section);return section;
  }
  function select(labels,selected,onChange,title,ids){
    const el=node('select','');el.setAttribute('aria-label',title);
    labels.forEach((label,i)=>{
      const value=ids?ids[i]:i;el.append(new Option(label,value,false,selected===value));
    });
    el.onchange=()=>onChange(ids?el.value:Number(el.value));
    return el;
  }
  function line(target,text,now,goal){
    const label=node('div','town-line');label.append(node('b','',text),node('span','',now+' / '+goal));
    const progress=node('progress','');progress.max=goal;progress.value=Math.min(now,goal);progress.setAttribute('aria-label',text);
    target.append(label,progress);
  }
  function init(refreshRoom,open){
    onExit=refreshRoom;dress=open;
    header.append(title,rank,btn('×',()=>sheet.close(),'town-close'));
    header.lastChild.setAttribute('aria-label','閉じる');
    tabs.forEach((text,i)=>nav.append(btn(text,()=>go(i))));
    sheet.append(header,nav,feedback,body);document.body.append(sheet);
    sheet.onkeydown=e=>e.stopPropagation();
    sheet.onclose=()=>{stop();stop=()=>{};body.replaceChildren();onExit();if(action==='dress')dress('outfit');action=''};
    $('openTown').onclick=()=>{
      gen=a.currentGen();band=[];note='';sheet.showModal();go(0);
    };
  }
  function refresh(save){
    const st=F.stats(save);
    $('openTown').textContent='✦　放課後の街へ　　学園ランク '+st.rank+(st.keys?'　鍵 '+st.keys:'');
  }
  function go(i){tab=i;note='';action='';paint(false)}
  function paint(keep=true){
    stop();stop=()=>{};
    const scroll=keep?body.scrollTop:0;
    state=a.read().state;c=F.read(state);s=F.stats(state,c);w=a.readWardrobe(state);v=a.campusView(state);id=w.character;
    rank.textContent='学園ランク '+s.rank;feedback.textContent=note;
    [...nav.children].forEach((b,k)=>b.setAttribute('aria-pressed',String(k===tab)));
    body.replaceChildren();
    [map,buddy,stage,contest,challenge,album][tab]();
    body.scrollTop=scroll;
  }
  async function save(kind,value,onSuccess){
    if(busy)return;
    busy=true;
    try{
      const result=await a.afterSchool(kind,value,gen);
      if(!sheet.open)return;
      note=result.ok?result.message:'保存できませんでした。街を開き直してね。';
      if(result.ok&&onSuccess)onSuccess();
      paint(!['place','live'].includes(kind));
    }catch(err){feedback.textContent='変更を保存できませんでした。';console.error(err)}
    finally{busy=false}
  }
  function change(){action='dress';sheet.close()}
  function figure(who,pose='stand',override){
    const pick=override?{...w[who],extra:{...w[who].extra,...override}}:w[who];
    const hero=DressArt.posed({character:who,[who]:pick},pose);
    hero.classList.add('town-actor');hero.setAttribute('aria-label',name(who));return hero;
  }
  function scene(n,weather=false){
    const art=node('div','town-scene');
    art.style.backgroundImage='url("home/town/place'+n+'.webp")';
    if(s.rank>=5&&weather)art.classList.add('flowering');
    if(s.rank>=10&&weather)art.classList.add('lanterns');
    if(weather){
      art.dataset.time=c.time;art.dataset.season=c.season;
      if(c.weather||c.season===0||c.season===2){
        const overlay=node('div','town-weather');
        overlay.setAttribute('aria-hidden','true');
        for(let i=0;i<17;i++){
          const mark=node('i','',c.weather?['','╱','❄'][c.weather]:c.season===0?'🌸':'🍁');
          mark.style.cssText='left:'+((3+i*37)%100)+'%;top:'+((17*i)%90)+'%;animation-delay:-'+(i*.37)+'s;animation-duration:'+(c.weather===1?.85:4+i%3)+'s';
          overlay.append(mark);
        }
        art.append(overlay);
      }
    }
    body.append(art);return art;
  }
  function label(art,text){art.append(node('b','town-label',text))}
  function map(){
    const n=c.room?c.room-1:1;
    const outdoor=[1,2,3,5,8,9].includes(n);
    const art=scene(n,outdoor);
    const hero=figure(id,action==='nap'?'sit':action==='read'?'read':action==='wave'?'wave':'stand',action==='nap'?{mood:7}:null);
    if(action==='nap')hero.classList.add('napping');
    art.append(hero);label(art,F.locations[n]);
    if(c.pet)art.append(node('span','town-pet',pets[c.pet]));
    const greet=btn('♪',()=>{
      action=action==='wave'?'':'wave';
      note=name(id)+'「'+['今日も一緒に行こう。','もう少し、そばにいてね。','待ってたよ。','次は負けないぞ！','この先、気になるね！','じゃーん！ 主役の登場！','のんびりしようよ。','…会えて、うれしい。','今夜は星が見えそう。','準備はできた？'][F.cast.indexOf(id)*7%10]+'」';
      paint();
    },'town-greet');
    greet.setAttribute('aria-label',name(id)+'に手を振る');
    art.append(greet);
    if(outdoor){
      art.append(node('small','town-time',F.seasons[c.season]+' ・ '+F.times[c.time]+' ・ '+F.skies[c.weather]));
      group(body,select(F.seasons,c.season,k=>save('season',k),'季節'),select(F.times,c.time,k=>save('time',k),'時間'),select(F.skies,c.weather,k=>save('weather',k),'天気'));
    }
    const visit=btn(['ベッドで眠る','種をまく','風にあたる','星を探す','ココアを飲む','お店を巡る','ステージへ','星集めで遊ぶ','足湯で休む','貝がらを拾う','練習する','ボスに挑戦'][n],()=>{
      if(n===7){arcade(art);return}
      if(n===6||n===10)return go(2);
      if(n===11)return go(4);
      if(n===1&&c.season!==0){feedback.textContent='春に切り替えると種をまけるよ。';return}
      if(n===3&&c.time!==2){feedback.textContent='夜に切り替えて星を探そう。';return}
      save('explore',n+1,()=>action=n===0?'nap':n===8?'read':'wave');
    },'town-main');
    group(body,visit,btn('1階に戻る',()=>sheet.close()));
    const town=node('div','town-places');
    F.locations.forEach((text,i)=>{
      const b=btn(text,()=>save('place',i+1,()=>action=''));
      b.dataset.place=i;
      b.style.backgroundImage='linear-gradient(transparent 24%,rgba(11,31,50,.86)),url("home/town/place'+i+'.webp")';
      b.setAttribute('aria-pressed',String(i===n));town.append(b);
    });
    body.append(town);
    const pet=panel('小さな家族　'+(c.pet?pets[c.pet]:'お迎えしよう'),'毎日のノルマはありません。正解5問でお世話が1回増えます。');
    const left=Math.max(0,1+Math.floor(s.t/5)-c.care);
    const feed=btn('ごはんをあげる　残り'+left,()=>save('care'));
    feed.disabled=!left||!c.pet;
    group(pet,select(['お休み','子犬','うさぎ','ひよこ'],c.pet,i=>save('pet',i),'ペット'),feed);
    const secrets=panel('街のうわさ　'+c.found.length+' / 10','小さな行動が出会いのきっかけに。');
    for(const f of F.hidden)secrets.append(node('p','',c.found.includes(f.id)?'✓ '+f.name+' と出会った！':'◇ '+f.hint));
  }
  function playTogether(kind){
    const mode=kind==='game';
    const box=panel(mode?'じゃんけん勝負':'ふたりの暗算','');
    const phrase=node('p','');
    box.append(phrase);
    const opponent=v.guest;
    const n=2+Math.floor(Math.random()*8),m=2+Math.floor(Math.random()*8);
    const moves=['グー','チョキ','パー'];
    const choices=mode?moves:[m*n,m*n+1,m*n-n].sort(()=>Math.random()-.5);
    phrase.textContent=name(opponent)+(mode?'「いくよ、じゃんけん！」':'「'+n+' × '+m+' はいくつ？」');
    group(box,...choices.map((answer,i)=>btn(answer,async()=>{
      if(busy)return;
      const other=Math.floor(Math.random()*3);
      if(!mode&&answer!==m*n){
        phrase.textContent='もう一度！ '+n+' を '+m+'回たしてみよう。';return;
      }
      const detail=mode?name(opponent)+'は'+moves[other]+'。'+['あいこ！','やったね！','相手の勝ち！'][(other-i+3)%3]:
        '正解！ '+n+' × '+m+' = '+m*n;
      await save('play',kind,()=>action=kind);
      feedback.textContent=detail+' '+note;
    })));
    body.prepend(box);
    body.scrollTop=0;
  }
  function buddy(){
    const b=F.bio(id),art=scene(4);
    const together=v.guest&&action!=='alone';
    const pose=action==='study'?'read':action==='sofa'?'sit':'wave';
    art.append(figure(id,pose));
    if(together){
      art.classList.add('with-friend');art.append(figure(v.guest,pose));
      if(action==='sofa')art.classList.add('sofa-time');
    }
    label(art,name(id)+'　'+b.personality);
    const earned=F.honors(state,c)[c.title-1];
    const levels=F.subjects.map((subject,k)=>[subject,c.skills[id+'-'+subject]||0,k]).sort((a,b)=>b[1]-a[1]);
    const [subject,num,k]=levels[0],hobbies=['読書','パズル','天体観測','街歩き','作詞','ものづくり'],dreams=['小説家','設計士','研究者','歴史家','通訳','デザイナー'];
    const profile=panel((earned?.earned?'「'+earned.name+'」　':'')+name(id)+'の手帳', '誕生日 '+b.birthday.replace('-','月')+'日　・　親密度 '+v.bond);
    profile.append(node('p','',num?'得意科目は'+subject+'。趣味は'+hobbies[k]+'。'+(num>=10?'夢は'+dreams[k]+'！':'あと'+(10-num)+'問で将来の夢が決まるよ。'):'一緒に勉強すると、得意科目や趣味が育つよ。'));
    for(const [sub,n] of levels)if(n)line(profile,sub+'　スキル Lv.'+(1+Math.floor(n/10)),n,10+Math.floor(n/10)*10);
    if(b.birthday===a.localDate().slice(-5))profile.append(c.births[id]===+a.localDate().slice(0,4)?node('p','','お祝いありがとう！'):btn('誕生日をお祝いする',()=>save('birthday')));
    const story=panel('内緒の手紙',v.bond>=12?'「'+b.letter+'」':'親密度12で、相棒が秘密を話してくれるよ。');
    if(v.bond>=12){
      const part=F.cast.indexOf(id)%5;
      const scenes=[
        ['手紙の端には、小さな星が八つ。指でなぞると、裏から楽譜が透けて見えた。','屋上でふたり、星が出るたび音符を弾いた。最後の一音が、帰りのチャイムと重なった。'],
        ['封筒の中で、押し花が一枚だけ揺れた。花びらには、見覚えのある庭の地図。','地図の印を掘ると、まだ白い名札が二枚。来年咲く花の名前を、ふたりで考えた。'],
        ['宛名の下には「海の色が変わる前に」。潮風の匂いがする。','砂に描かれたふたりの顔。波が消しても、何度でも描き直せるね、と笑った。'],
        ['ページの間に挟まれた、日付のない切符。行き先は星の図書館。','最後の棚に並ぶ日記。今日のページには、ふたりで同じ言葉を書いた。「また明日」'],
        ['手紙にはカフェの小さな引換券がついている。裏には鉛筆で「半分ずつ」。','運ばれてきたケーキの大きい方を、ふたり同時に相手へ押しやった。']
      ][part];
      scenes.forEach((part,i)=>story.append(node('p','',v.bond>=24+i*24?part:'続きは親密度'+(24+i*24)+'で解放')));
    }
    const gifts=c.gifts[id]||0;
    if(gifts>=10)story.append(node('p','met','贈り物を全部集めたよ！'));
    else if(v.bond>=(gifts+1)*10)story.append(btn('相棒のプレゼントを受け取る',()=>save('gift'),'town-main'));
    else line(story,'次の贈り物',v.bond,(gifts+1)*10);
    if(gifts)story.append(node('p','','受け取ったネックレス '+Math.min(10,gifts)+'種。着せ替えの「顔・小物」から選べます。'));
    if(together){
      const n=c.links[[id,v.guest].sort().join('-')]||0;
      const p=panel(name(v.guest)+'と一緒　相性 '+Math.min(100,45+(F.bio(id).beat+F.bio(v.guest).beat)%5*6+n*5)+'%',n>=3?'ふたりの約束　また放課後に会おうね。':'3回遊ぶとふたりの約束が生まれます。');
      group(p,...['study','game','sofa'].map((key,i)=>btn(['一緒に勉強','ゲーム','ソファで休む'][i],()=>{
        if(key==='sofa')return save('play',key,()=>action=key);
        paint();playTogether(key);
      })));
      if(n>=3)p.append(node('p','met',name(v.guest)+'「次はふたりで、'+['時間割のすみっこに地図を描こう','おそろいの靴で海を歩こう','まだ誰も知らない曲を作ろう','星に名前をつけよう'][n%4]+'！」'));
    }else panel('友達との時間','親密度6から1階の「友達とお花」で招待できます。お誘いは断っても大丈夫。');
  }
  function instrument(k){
    const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');
    icon.setAttribute('viewBox','0 0 120 90');icon.setAttribute('aria-hidden','true');
    const guitar='<g transform="rotate(-28 60 45)">'+
      '<path fill="#522d38" d="M47 39H98L109 33L122 40V49L100 51H46Z"/>'+
      '<path fill="'+(k===1?'#ed4b61':'#46b6d0')+'" d="M45 44Q58 37 62 26Q45 22 35 29C12 7 -15 28 1 54Q16 79 37 62Q64 68 59 55L46 53Z"/>'+
      '<path fill="#fff4d1" d="M28 32L40 38L50 36L41 49L54 54L33 58Z"/>'+
      '<path d="M24 36V57M32 38V53M40 40V52"/><path stroke-width="1" stroke="#ffe1a3" d="M23 43H104M23 46H104M23 49H104"/>'+
      '<g fill="#ffdecd"><ellipse cx="77" cy="51" rx="9" ry="7"/><ellipse class="pick-hand" cx="28" cy="42" rx="9" ry="7"/></g></g>';
    const keys=Array.from({length:12},(_,i)=>'<path d="M'+(16+8*i)+' 54v20" stroke-width="1.5"/>'+
      ([2,6].includes(i%7)?'':'<path stroke-width="4" d="M'+(16+8*i)+' 54v10"/>')).join('');
    const keyboard='<path d="M30 72l58 30M90 72L32 102" stroke-width="6"/><rect x="3" y="30" rx="6" width="114" height="48" fill="#647498"/><path fill="white" d="M8 51H112V75H8Z"/>'+
      keys+'<rect x="48" y="36" width="28" height="9" fill="#52ece6"/><path stroke="#ffb478" d="M13 42H25"/>'+
      '<g fill="#ffe1d4"><ellipse class="pick-hand" cx="31" cy="49" rx="11" ry="8"/><ellipse cx="84" cy="51" rx="11" ry="8"/></g>';
    const drums='<path d="M15 18L13 82M104 15L107 82M33 25L14 1M82 25L106 -5" stroke="#e4c287" stroke-width="5"/>'+
      '<g fill="#fcc052"><ellipse cx="14" cy="14" rx="24" ry="6"/><ellipse cx="108" cy="11" rx="22" ry="6"/></g>'+
      '<g fill="#d44153"><rect x="9" y="30" width="41" height="38" rx="5"/><rect x="68" y="26" width="41" height="42" rx="5"/></g>'+
      '<g fill="#f3efed"><ellipse cx="29" cy="31" rx="20" ry="7"/><ellipse cx="89" cy="27" rx="20" ry="7"/><circle cx="59" cy="58" r="33"/></g>'+
      '<circle cx="59" cy="58" r="27" fill="#31244d"/><path d="M59 41l5 10 11 1-8 8 2 11-10-6-10 6 2-11-8-8 11-1Z" fill="#ffc95c"/>';
    const mic='<path d="M74 29V114" stroke="#dfdce8" stroke-width="5"/><path d="M50 19L91 26L89 37L49 34Z" fill="#65607b"/><circle cx="45" cy="26" r="12" fill="#cfc8de"/><path d="M39 20L51 26" stroke="#fff"/>';
    icon.innerHTML='<g stroke="#2a273d" stroke-width="3" stroke-linejoin="round">'+[mic,guitar,guitar,drums,keyboard][k]+'</g>';
    return icon;
  }
  function stage(){
    const pool=[id,...v.visitors];
    if(!band.length)band=[...new Set([...c.band,...pool])].filter(k=>pool.includes(k)).slice(0,5);
    const playing=action==='live';
    const art=scene(playing?6:10);art.classList.add('town-band');
    if(playing){
      art.classList.add('playing');
      for(let n=0;n<3;n++)art.append(node('span','spotlight light-'+n));
    }
    label(art,playing?'LIVE　#'+c.shows:'放課後スタジオ');
    [3,4,1,2,0].forEach(k=>{
      const who=band[k];if(!who)return;
      const player=node('div','band-player role-'+k);
      const item=node('i','');
      item.append(instrument(k));
      player.append(figure(who,k===0?'wave':k===3?'sit':'stand'),item);
      art.append(player);
    });
    const p=panel('5人のバンド　公演 '+c.shows+'回','1正解で練習ポイントが1増えます。1公演につき12ポイント。');
    line(p,'練習ポイント　残り '+s.practice,Math.min(12,s.practice),12);
    if(pool.length<5){
      p.append(node('p','','あと'+(5-pool.length)+'人。庭・屋上・海・ゲームセンターで新しい仲間を探そう。'));
      p.append(btn('街へ出かける',()=>go(0)));return;
    }
    instruments.forEach((text,i)=>{
      group(p,node('b','',text),select(pool.map(name),band[i],who=>{
        const j=band.indexOf(who);if(j>=0)band[j]=band[i];band[i]=who;action='';note='';paint();
      },text,pool));
    });
    const ready=band.join()===c.band.join();
    const main=btn(ready?'ライブを開催する':'この5人で結成',()=>ready?save('live',null,()=>action='live'):save('band',band),'town-main');
    main.disabled=ready&&s.practice<12;
    group(p,main,btn('音合わせ',()=>{action='live';note='リハーサル中。ポイントは消費しません。';paint()}));
    if(playing)stop=music(art);
  }
  function music(art){
    const ctx=window.AudioContext?new AudioContext():null;
    let tick=0;
    const sound=btn('♪ 音を出す',async()=>{
      if(!ctx)return;
      if(ctx.state==='running'&&sound.dataset.on){await ctx.suspend();sound.dataset.on='';sound.textContent='♪ 音を出す'}
      else{await ctx.resume();sound.dataset.on='1';sound.textContent='音を止める'}
    },'music-toggle');
    if(ctx)art.append(sound);
    const loop=setInterval(()=>{
      if(!art.isConnected||document.hidden)return;
      const notes=[60,64,67,72,71,67,64,62,57,60,65,69,67,65,60,62];
      if(sound.dataset.on&&ctx.state==='running')for(const midi of [notes[tick%16],tick%2?0:tick%16<8?36:41]){
        if(!midi)continue;
        const wave=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime;
        wave.type=midi>50?'triangle':'sine';wave.frequency.value=440*2**((midi-69)/12);
        gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(.09,t+.012);gain.gain.exponentialRampToValueAtTime(.001,t+.29);
        wave.connect(gain).connect(ctx.destination);wave.start(t);wave.stop(t+.3);
      }
      tick++;
    },300);
    return ()=>{clearInterval(loop);ctx?.close().catch(()=>{})};
  }
  function contest(){
    const art=scene([5,1,6][theme]);
    art.append(figure(id,'stand'));label(art,'コーデ審査');
    const criteria=F.score(c,id,w[id],theme);
    const p=panel('きょうのランウェイ','80点以上で優勝！ お題ごとに限定衣装をプレゼント。');
    p.append(select(F.themes.map((n,i)=>n+(c.wins[i]?'　優勝済み':'')),theme,n=>{theme=n;note='';paint()},'お題'));
    for(const [ok,points,label] of criteria)p.append(node('p',ok?'met':'',(ok?'✓ ':'◇ ')+points+'点　'+label));
    group(p,btn('着替えに行く',change),btn('審査を受ける',()=>save('contest',theme),'town-main'));
  }
  function challenge(){
    const art=scene(11);
    art.classList.add('battle');art.append(figure(id,'wave'));
    const enemy=node('div','town-boss',['👾','🐉','🦇','👻'][c.boss%4]);art.append(enemy);
    label(art,'星の図書館　'+(c.boss+1)+'階');
    const p=panel(['文字食い','忘却の竜','眠りコウモリ','白紙おばけ'][c.boss%4]+'　撃破 '+c.boss+'体',
      'いつもの勉強や高校入試で自動バトル。正解するたびに1、2、3、4とダメージが増えます。間違えると連撃だけリセット。');
    line(p,'残りHP',F.hp(c.boss)-c.damage,F.hp(c.boss));
    p.append(node('p','','最高 '+c.best+' 問連続正解　・　苦手克服 '+s.h+' 問'));
    const box=panel('宝箱　鍵 '+s.keys+' 本','正解12問で鍵1本。宝箱からは小物が出ます。30種類で一周します。');
    const b=btn('鍵を1本使って開ける',()=>save('chest'),'town-main');b.disabled=!s.keys;
    box.append(b);
    const subjects=panel('教科マスター','各教科で30問正解すると限定衣装を獲得。以前まちがえた問題を通常出題でヒントなしで正解すると、克服数も増えます。');
    F.subjects.slice(0,5).forEach((sub,n)=>line(subjects,sub+' ・ '+F.special[n+3],c.subjects[sub]||0,30));
    const town=panel('学園ランク '+s.rank,'勉強・ボス撃破・ライブ・街の探索で発展します。');
    line(town,'次のランク',s.points,12*s.rank*s.rank);
    town.append(node('p','',s.rank>=10?'学園祭が開幕！ 街にお祝いの光が灯っています。':s.rank>=5?'街に花のアーチができました。':'ランク5で街に花が咲きます。'));
  }
  function album(){
    const locked=a.clothingLocks(state);
    const ids=a.outfitChoices,has=i=>!locked(id,'outfit',i);
    const all=ids.filter(has).length,star=ids.filter(i=>F.kpop(i)&&has(i)).length;
    const p=panel('衣装図鑑　'+Math.floor(all/ids.length*100)+'%','シークレットは入手するまで名前と絵が伏せられます。');
    line(p,'全衣装',all,ids.length);
    line(p,star?F.titles:'ひみつのコレクション',star,22);
    line(p,'シークレット',ids.filter(i=>F.secret(i)&&has(i)).length,92);
    line(p,'特別賞',ids.filter(i=>i>=217&&has(i)).length,9);
    p.append(btn('衣装と解放条件を見る',change));
    const stamps=node('div','town-stamps');
    for(const [k,label] of F.kLooks.entries()){
      const i=k+195,found=has(i),piece=btn(found?label:'？',()=>{
        const t=F.goal(state,i);
        feedback.textContent=found?label+'　獲得済み':t.label+'　'+t.now+' / '+t.target+t.unit+'　'+t.hint;
      });
      if(found){
        const img=node('img','');img.src=DressArt.outfitFile(id,i);img.alt='';piece.prepend(img);
      }
      piece.setAttribute('aria-label',found?label:'シークレット '+(k+1));
      stamps.append(piece);
    }
    p.append(stamps);
    const wear=F.wear(state,id,w[id].outfit);
    line(p,'着用中の衣装　進化 '+F.evolution(state,id,w[id].outfit)+'/3',wear,120);
    const combos=panel('シークレットコーデ','初期以外の髪型・服・アクセを選び、指定の耳と髪色を合わせて保存しよう。専用の光をまとえます。');
    F.combos.forEach(([label,,,hint],n)=>combos.append(node('p',c.sets[n]?'met':'',c.sets[n]?'✓ '+label+'　'+hint:'◇ '+hint)));
    const list=F.honors(state,c);
    const honor=panel('称号　'+list.filter(t=>t.earned).length+' / '+list.length,'獲得した称号を選ぶと相棒の手帳に表示されます。');
    const earned=list.map((t,i)=>({...t,i:i+1})).filter(t=>t.earned);
    honor.append(select(['称号なし',...earned.map(t=>t.name)],c.title,n=>save('title',Number(n)),'称号',[0,...earned.map(t=>t.i)]));
    for(let i=0;i<list.length;i+=10){
      const group=list.slice(i,i+10),next=group.find(t=>!t.earned);
      if(next)line(honor,next.label+'　次は「'+next.name+'」',next.value,next.target);
      else honor.append(node('p','met','✓ '+group[0].label+'　全段階達成'));
    }
  }
  async function arcade(art){
    if(art.querySelector('canvas'))return;
    const canvas=node('canvas','town-canvas');canvas.width=800;canvas.height=396;
    canvas.setAttribute('aria-label','星の前でジャンプ');art.replaceChildren(canvas);
    const ctx=canvas.getContext('2d');
    const help=node('div','arcade-help','原画を読み込み中…');art.append(help);
    let frame=0,active=true;
    stop=()=>{active=false;cancelAnimationFrame(frame)};
    try{staff??=await SolSerena.load('sol-serena/assets/')}
    catch{help.textContent='通信を確認してもう一度遊んでね。';return}
    if(!active)return;
    help.textContent='星の少し手前でタップしてジャンプ！';
    const pick=row(...['ソル','セレナ'].map((text,n)=>btn(text+'で走る',()=>{arcadePlayer=n?'serena':'sol';start()})));
    help.append(pick);
    const draw=(time,x,y,motion,t)=>{
      ctx.clearRect(0,0,800,396);
      ctx.fillStyle='#182042be';ctx.fillRect(0,0,800,396);
      ctx.fillStyle='#9bfbe1';ctx.fillRect(0,341,800,4);
      staff.draw(ctx,{who:arcadePlayer,x:156,y:342-y,size:160,time:t,motion,direction:'right',maxRise:0,reduced:reduced()});
      if(x!==null){
        ctx.textAlign='center';ctx.fillStyle='#ffd64d';ctx.font='70px sans-serif';ctx.fillText('★',x,178);
      }
    };
    function start(){
      help.remove();
      const button=btn('ジャンプ',jump,'jump');art.append(button);
      const base=performance.now();let elapsed=0,launched=-1,score=0,seen=-1;
      const period=1.75;
      function jump(){if(elapsed-launched>.84)launched=elapsed}
      canvas.onclick=jump;
      function run(now){
        if(!active)return;
        elapsed=(now-base)/1000;
        const cycle=Math.floor(elapsed/period),x=800-elapsed%period*487;
        const t=elapsed-launched,p=Math.min(1,t/.84),height=145*4*p*(1-p);
        if(cycle<10&&cycle!==seen&&Math.abs(x-156)<64&&height>82){score++;seen=cycle}
        draw(elapsed,seen===cycle?null:x,height,p<1?'jump':'run',p<1?t:elapsed);
        ctx.textAlign='left';ctx.fillStyle='white';ctx.font='bold 30px sans-serif';ctx.fillText('★ '+score+'　'+Math.min(cycle+1,10)+' / 10',24,44);
        if(cycle>=10){button.remove();save('arcade',score);return}
        frame=requestAnimationFrame(run);
      }
      frame=requestAnimationFrame(run);
    }
  }
  let lastFeedback;
  function reaction(good){
    const w=a.readWardrobe(a.read().state),actor=figureStamp(w,good);
    lastFeedback?.remove();lastFeedback=actor;document.body.append(actor);
    setTimeout(()=>actor.remove(),820);
  }
  function figureStamp(w,good){
    const pick=w[w.character],wrap=node('aside','answer-pal '+(good?'joy':'oops'));
    const temp={...pick,extra:{...pick.extra,mood:good?3:14}};
    wrap.setAttribute('aria-hidden','true');
    wrap.append(figureForAnswer(w.character,temp,good));return wrap;
  }
  function figureForAnswer(who,pick,good){
    return DressArt.posed({character:who,[who]:pick},good?'wave':'stand');
  }
  function report(host,saved){
    $('townResult')?.remove();
    const d=F.read(saved),points=F.stats(saved,d),box=node('div','town-summary');
    box.id='townResult';box.textContent='図書館 '+(d.boss+1)+'階　残りHP '+(F.hp(d.boss)-d.damage)+' ／ '+F.hp(d.boss)+'　・　鍵 '+points.keys+'本';
    host.append(box);
  }
  window.Town={init,refresh,reaction,report};
})();
