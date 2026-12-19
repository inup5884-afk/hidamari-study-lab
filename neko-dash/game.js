'use strict';
(async function () {
  const $ = id => document.getElementById(id);
  const releaseDialog=$('releaseDialog');
  for(const button of document.querySelectorAll('.releaseButton')){
    button.addEventListener('click',()=>{
      if(!releaseDialog.open)releaseDialog.showModal();
      releaseDialog.scrollTop=0
    })
  }
  const {JUMP, FISH, BELL, STAR, arrange, validChart, isMilestone}=HidamariScatter;
  // Preserve the song IDs used by the existing best-score store.
  const screenIds={'sun-step':'ohisama-step','nap-musicbox':'ohiru-orugoru'};
  const audioIds={'ohisama-step':'sun-step','ohiru-orugoru':'nap-musicbox'};
  const songs=[...HidamariScreens.songs,
    {id:'nekojarashi-polka',title:'ねこじゃらしポルカ',sub:'こかげで はずむリズム',bpm:132,length:'60秒',colors:['#b7ca81','#849550']},
    {id:'ameagari-waltz',title:'あめあがりワルツ',sub:'水たまりに きらきら',bpm:90,length:'76秒',colors:['#9bd1e5','#659bb3']},
    {id:'yoru-no-sakana-matsuri',title:'よるのさかなまつり',sub:'ちょうちんの下で おどろう',bpm:112,length:'69秒',colors:['#e6a08c','#af6f7c']}];
  const canvas=$('lane'), screens=$('screens'), playfield=$('playfield'), playHud=$('playHud');
  const reducedControl=$('reduced'), comboDisplay=$('comboDisplay'), comboNode=$('combo').firstChild;
  const scoreNode=$('playScore').firstChild, judgeElement=$('judgement'), judgeCode=$('judgeCode').firstChild;
  const countNode=$('count').firstChild, safeProbe=$('safeProbe'), arrivalNode=$('arrival').firstChild;
  const friendNode=$('friendCount').firstChild;
  const playData=playHud.dataset, playClasses=playHud.classList, comboData=comboDisplay.dataset, comboStyle=comboDisplay.style;
  const comboStrings=Array.from({length:1025},(_,i)=>String(i));
  const scoreFormat=new Intl.NumberFormat('ja-JP');
  const codes=['','PERFECT','GOOD','MISS','JUMP!'];
  const tiers=['base','c10','c25','c50','c100'];
  const pops=['combo-pop-a','combo-pop-b'], shakes=['combo-tier-a','combo-tier-b'], breaks=['combo-puff-a','combo-puff-b'];
  const frameTimes=new Float64Array(4), frameDelta=new Float64Array(1);
  const reactionTimes=new Float64Array(2), displayTimes=new Float64Array(2), feverTimes=new Float64Array(2);
  const pendingIndices=new Uint16Array(1024), pendingCodes=new Uint8Array(1024);
  let pendingCount=0, samplingInput=false;
  const feedbackTimes={finalReactionUntil:-Infinity};
  let stageDirty=true,frameRequest=0,cheering=false;
  let audio=null,output=null,calibration=null,tutorial=null,clock=null,source=null,chart=null,judge=null,times=null,countSources=[],playbackToken=0;
  let selectedSong='hidamari-stroll',selectedDiff='normal',state='title',calReturn='title',tutorialDoneInSession=false;
  let combo=0,maxCombo=0,perfectStreak=0,comboBreaks=0,tier=0,lastCount=-1,sounds=0;
  let stage,screen,charts,marks,marksPending,pattern,nonFeverNotes,catSelect,profiles,previews,faceImages,arrivalMessages;
  const scoreBuffer=new Float64Array(1);
  let currentLength=0,baseTotal=0,scoreDirty=false,lastJoinPhrase=0,arrivalUntil=0;
  let fever=false,feverPainted=false,glowUntil=0,simulating=false;
  let sfxReady=null,sfxAvailable=false,lastMiss=-Infinity,countStart=0,countEnd=0;
  const joinedCats=new Uint8Array(5);
  let testJudgements=null,manualTest=false;

  const sfxToggle=$('sfxEnabled'); let sfxOn=true; try{sfxOn=localStorage.getItem('hidamari.rhythm.sfx.v1')!=='0'}catch(_){} sfxToggle.checked=sfxOn;
  sfxToggle.addEventListener('change',()=>{sfxOn=sfxToggle.checked;try{localStorage.setItem('hidamari.rhythm.sfx.v1',sfxOn?'1':'0')}catch(_){} if(!sfxOn){stopSfx();feel.stop()}});
  let sfxSources=[]; function stopSfx(){for(const node of sfxSources){try{node.stop()}catch(_){}}sfxSources=[]}
  function sfx(name,when){if(!sfxOn||simulating||!sfxAvailable||!audio||audio.state!=='running')return null;try{const node=HidamariSfx.play(name,when);sfxSources.push(node);node.onended=()=>{const i=sfxSources.indexOf(node);if(i>=0)sfxSources.splice(i,1)};return node}catch(_){return null}}
  // Judgements can run inside the animation frame. Only store fixed-size data there;
  // create Web Audio nodes in the next task, never in the rendering callback.
  const soundKinds=new Uint8Array(2048), soundCombos=new Uint16Array(2048), soundNames=['','missSoft','confetti','meow','meow2'];
  let soundCount=0,pumpTimer=0;
  function queueSound(kind,step){if(simulating||soundCount===soundKinds.length)return;soundKinds[soundCount]=kind;soundCombos[soundCount++]=step||0;}
  function flushSounds(){if(state==='play'||state==='finishing')for(let i=0;i<soundCount;i++){const kind=soundKinds[i];if(kind>=5){if(sfxOn)HidamariMusic.hitNote(output,selectedSong,soundCombos[i],kind===5?'PERFECT':'GOOD')}else if(kind===1){const now=audio.currentTime;if(now-lastMiss>.22){lastMiss=now;sfx(soundNames[kind])}}else sfx(soundNames[kind])}soundCount=0}
  function clearSounds(){soundCount=0}
  function score(){return Math.round(scoreBuffer[0]*1000000/baseTotal)}
  function paintScore(){if(scoreDirty){scoreNode.nodeValue=scoreFormat.format(score());scoreDirty=false}}
  const feverGoal=$('feverGoal');
  let feverTarget=0;
  function paintGoal(index){
    const need=feverTarget-combo;
    feverGoal.hidden=walking||Number.isFinite(feverTimes[0])||times.length-index-1<need;
    if(feverGoal.hidden)return;
    feverGoal.textContent='あと'+need+'コンボでフィーバー';
    feverGoal.style.setProperty('--filled',Math.floor(combo*100/feverTarget)+'%');
    feverGoal.classList.toggle('close',need<=5)
  }
  function paintFever(){
    if(feverPainted!==fever){
      playClasses.toggle('fever-active',fever);
      feverPainted=fever;
    }
  }
  function pump(){
    if(soundCount)flushSounds();
    paintScore();
    paintFever();
    if(state==='finishing')results();
  }
  function startPump(){if(!pumpTimer)pumpTimer=setInterval(pump,10)}
  function stopPump(){if(pumpTimer){clearInterval(pumpTimer);pumpTimer=0}}
  function resize(){
    stageDirty=true;
    if(marks)marks.resize(innerWidth,innerHeight,Math.min(devicePixelRatio,2),safeProbe.getBoundingClientRect());
    requestFrame();
  }
  addEventListener('resize',resize);

  function ensureMarks(){
    return marksPending ||= HidamariMarks.load().then(atlas=>{
      marks=HidamariMarks.create(canvas,atlas,$('landingBand'));
      const badge=atlas.rects.stamp_combo_badge;
      $('comboPaw').getContext('2d').drawImage(atlas.image,badge[0],badge[1],badge[2],badge[3],3,3,44,44);
      resize();
    }).catch(error=>{marksPending=null;throw error});
  }
  function ensurePreviews(){
    return previews ||= HidamariFaces.previews(profiles,faceImages);
  }

  function unlock(){if(!audio){audio=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});const master=audio.createGain();master.connect(audio.destination);output={destination:master,get currentTime(){return audio.currentTime},get sampleRate(){return audio.sampleRate},createBufferSource:audio.createBufferSource.bind(audio),createOscillator:audio.createOscillator.bind(audio),createGain:audio.createGain.bind(audio),createBuffer:audio.createBuffer.bind(audio)};sfxReady=Promise.resolve().then(()=>HidamariSfx.init(output)).then(()=>{sfxAvailable=true},e=>{sfxReady=null;console.warn('効果音を準備できませんでした',e)});calibration=HidamariCalibration.mount($('calibration'),audio,null,master);tutorial=HidamariTutorial.mount($('tutorial'),audio,()=>calibration.values,master);$('tutorial').querySelector('.practice-skip').addEventListener('click',()=>$('tutorialDone').click());audio.addEventListener('statechange',()=>{if(audio.state==='interrupted'||audio.state==='suspended'){if(tutorial)tutorial.stop();if(calibration)calibration.stop();interrupt()}});if(navigator.mediaDevices)navigator.mediaDevices.addEventListener('devicechange',()=>{if(clock)clock.sync()})}return audio.resume()}
  // A short walk is an independent mode. Long-song best scores stay separate.
  const yard=$('yard'), key='hidamari.garden.v1', ids=songs.map(s=>audioIds[s.id]||s.id);
  let walking=false,route=0,found=[],hits=0,rare=false,saveOK=true,group=1,leader=0,report='',newIds=[];
  const garden={cats:[0],fish:0,items:[],runs:0,record:1,medals:[0,0,0,0,0,0],pop:0,echo:0,link:0,catch:0,pair:0,wear:-1,leader:0};
  const paceNames=['リズムだけ','いつもの','ダッシュ'];
  const paceInfo=['輪が光ったら、どこを押してもOK！','おもちゃが重なった輪をタップ！','途中から2連打も登場！ 成功率85%で王冠'];
  const save=createGardenSave(key,garden,ok=>{saveOK=ok;$('notice').hidden=ok});
  leader=garden.leader;
  let walkPace=garden.pace;
  const rareNames=['さくらもち','そらみるく','すみれ','はちみつ','わかば','あんず'];
  const nameOf=i=>i<6?profiles[i].name:rareNames[i-6];
  const portraitOf=i=>'<img src="'+stage.portraits[i]+'" alt="'+nameOf(i)+'">';
  const seconds=i=>Math.round(beats(i)*60/songs[i].bpm);
  function beats(i){const m=HidamariMusic.songs[ids[i]].meter;return m*Math.round(36*songs[i].bpm/60/m)}
  const goods=[['毛糸玉',5,'🧶'],['お花の鉢',10,'🌷'],['ゆらゆら木馬',18,'🎠'],['いちごリボン',12,'🎀'],['おひさまのお花',25,'🌼'],['行進の王冠',45,'👑']];
  goods.push(['摘みたていちご',18],['空色ちょうちょ',35],['星のおやすみ帽',60]);
  goods.push(...Treasure.items.map(([title])=>[title,Infinity]));
  const trails=['自由にジャンプ','左右におさんぽ','同じ場所で2回','まんなかへ戻ろう','3つの階段','流れ星のカーブ'];
  let mini,miniType='',bonusTaps=0,freeUntil=-1;
  const feel=createTouchFeedback({context:()=>audio,sound:()=>sfxOn&&!simulating,quiet:()=>reducedControl.checked});
  const medalsOf=bits=>'🏅 '+[1,2,4].filter(m=>bits&m).length+'/3';
  let diary,cards,porch,mail;const bestFor=kind=>garden[kind]||0;
  let lastJump=null;
  function gameOpen(type,retry=false){
    unlock();state='mini';miniType=type;
    $('yardDialog').hidden=true;yard.hidden=true;report='';newIds=[];
    if(type==='jump'){
      use3D();
      createSkyJump({stage,replay:retry?lastJump:null,garden,icons:miniIcons,feel,nameOf,sfx,quiet:()=>reducedControl.checked,
        finish:jumpFinish,leave:gardenHome});
      return
    }
    mini.start(type,leader)
  }
  const awardLine=(extra,news)=>(extra?'<div class="dailyPrize">うち、今日のお題 ＋'+extra+'匹</div>':'')+(news?'<div class="dailyPrize">'+news+'</div>':'');
  async function miniFinish(type,title,points,earned,detail,levels){
    const {better,extra,news}=await save.update(()=>{
      const old=bestFor(type);garden[type]=Math.max(old,points);garden.fish+=earned;
      return {better:points>old,...diary.finish(type)}
    });
    state='miniResult';yard.hidden=false;
    const total=earned+extra,gained=awardLine(extra,news);
    const targets=levels.map(x=>'<div class="'+(points>=x?'won':'')+'"><b>★</b>'+x+'点</div>').join('');
    sheet(title,'<div class="summaryCat">'+portraitOf(leader)+'</div><strong class="pts">'+points+'点</strong><p>'+(better?'自己ベスト更新！　':'')+detail+'</p><div class="targets">'+targets+'</div><p>🐟 ＋'+total+'　　ベスト '+garden[type]+'点</p>'+gained+'<button class="sunBtn" data-encore>もう一度あそぶ</button><button data-return>お庭にもどる</button>');
    report=total?'お魚を'+total+'匹もらったよ！':'一緒にあそんでくれてありがとう！';
    feel.chime(3,true,better);sfx('stamp')
  }
  async function jumpFinish(run){
    const {score,chain,burst,hero,boss,flights}=run;
    lastJump={seed:run.seed,hero,score};
    const earned=Math.min(26,Math.floor(score/10))+(boss?4:0);
    const {previous,extra,news}=await save.update(()=>{
      const previous=garden.jump;
      garden.jump=Math.max(previous,score);
      garden.jumpChain=Math.max(garden.jumpChain,chain);
      garden.jumpBoss+=boss?1:0;
      garden.fish+=earned;
      return {previous,...diary.finish('jump')}
    });
    state='miniResult';yard.hidden=false;
    const total=earned+extra,levels=[120,360,750];
    const next=levels.find(n=>score<n);
    const gap=previous+1-score;
    const suggestion=previous&&gap>0&&gap<=60?'あと'+gap+'点でベスト更新！ '+(gap<=40?'羽の魚は＋40点':'ひと跳びで8こ取ると＋30点'):
      score<20?'同じおもちゃが並んだら、ひとつタップ！':
      run.hauls?'大漁ボーナス '+run.hauls+'回で ＋'+run.hauls*30+'点！':!flights?'力がたまったら、下のボタンを長押し！':
      !boss?'最後の毛糸玉には、大ジャンプが効くよ！':
      next?'あと'+(next-score)+'点で次の星！':'星3つ！ もっと大きな連鎖に挑戦しよう';
    const record=score>previous&&previous>0;
    sheet(record?'ベスト更新！':'ねこジャンプ', '<section class="jumpEnd"><div class="skyScore">'+
      portraitOf(hero)+'<div><strong>'+score+'<small> 点</small></strong><div>ベスト '+garden.jump+'点</div>'+
      (run.lastScore!=null?'<div class="jDiff">前回比 '+(score>run.lastScore?'＋':'')+(score-run.lastScore)+'点</div>':'')+'</div></div>'+
      '<div class="targets">'+levels.map(n=>'<div class="'+(score>=n?'won':'')+'"><b>★</b>'+n+'点</div>').join('')+'</div>'+
      '<div class="jumpCounts"><span>最高 <b>'+chain+'連鎖</b></span><span>ひと跳び <b>'+burst+'こ</b></span><span>羽の魚 <b>'+run.wings+'匹</b></span></div>'+
      (boss?'<div class="ballWin">大きな毛糸玉をほどいたよ！</div>':'')+
      '<p>'+suggestion+'</p><div class="skyPay">🐟 ＋'+total+'匹</div>'+awardLine(extra,news)+
      '<button class="sunBtn" data-encore>同じ空でもう一度！</button><button data-return>お庭にもどる</button></section>');
    report=nameOf(hero)+'と'+score+'点！　お魚を'+total+'匹もらったよ';
    feel.chime(3,true,record||boss);sfx('stamp')
  }
  function setChallenge(){
    $('jumpIcon').src=miniIcons[8].toDataURL();
    $('jumpNow').querySelector('small').textContent=garden.jump?'ベスト '+garden.jump+'点':'30秒で大れんさ！';
    const medal=garden.medals[route];
    $('route').innerHTML='<span>'+songs[route].title+' · '+(garden.pace===1?seconds(route)+'秒':paceNames[garden.pace])+'</span><strong aria-label="コースのメダル">'+medalsOf(medal)+'</strong> ›';
    $('popMini').querySelector('small').textContent=garden.pop?'ベスト '+garden.pop+'点':'15秒でいっぱい割ろう';
    $('echoMini').querySelector('small').textContent=garden.echo?'ベスト '+garden.echo+'点':'光った順にタップ';
    for(const i of [0,1,2])$('headerCats').children[i].src=stage.portraits[[0,4,3][i]];
    $('popIcon').src=miniIcons[2].toDataURL();diary.home()
  }
  let miniIcons;
  function countMedals(){return garden.medals.reduce((sum,v)=>sum+(v&1)+((v>>1)&1)+((v>>2)&1),0)}
  function renderMedals(mask){
    return '<div class="targets medals" aria-label="コースのメダル">'+['特別なねこ','20匹の行進','10コンボ'].map((label,i)=>'<div class="'+(mask&(1<<i)?'won':'')+'"><b>'+(mask&(1<<i)?'🏅':'○')+'</b>'+label+'</div>').join('')+'</div>'
  }
  const wantsPractice=()=>hits*4<times.length;
  const aimPay=()=>Math.floor(cleanPerfect/3);
  // Each pace has an independent award. Old records and postcards remain valid.
  const wonRibbon=()=>cleanPerfect>=Math.ceil(times.length*.8)&&extraTaps<=Math.floor(times.length*.1);
  const precisionPay=()=>aimPay()+(judge.cursor>=times.length&&wonRibbon()?3:0);
  const walkFish=()=>Math.floor(hits/3)+bonus+bonusTaps+precisionPay();
  function showRibbon(){
    return wonRibbon()?'<span class="rhythmRibbon">🎀 リズムリボン ＋3</span>':'';
  }
  function resultButtons(next,label){
    if(wantsPractice()){
      const other=next===route?(route+1)%songs.length:next;
      return '<button class="sunBtn goNext" data-practice>星で3回れんしゅう<small>最初の星は待ってくれるよ</small></button>'+
        '<div class="walkActions"><button data-return>お庭へ</button><button data-repeat>もう一度</button><button data-travel="'+other+'">次の曲へ</button></div>'
    }
    return '<button class="sunBtn goNext" data-travel="'+next+'">'+label+'<small>♪ '+songs[next].title+'</small></button>'+
      '<div class="walkActions"><button data-return>お庭へ</button>'+(next===route?'<button data-travel="'+((route+1)%songs.length)+'">次の曲へ</button>':'<button data-repeat>もう一度</button>')+'</div>'
  }

  function suggestRoute(){
    // Find a new visitor first, then missing gold frames, then starry skies.
    const order=Array.from({length:songs.length},(_,i)=>(route+i+1)%songs.length);
    for(const need of [i=>!cards.has(i),i=>garden.medals[i]!==7,i=>garden.starBest[i]<5]){
      const id=order.find(need);
      if(id!==undefined)return id
    }
    return order[0]
  }
  async function showWalkResult(){
    const finish=pattern.finale,stars=finish.stars,starPay=finish.bonus();
    const base=Math.floor(hits/3),earned=walkFish()+starPay;
    let dashLine='';
    const {extra,news,fresh,mask,newSky,best,delivered}=await save.update(()=>{
      if(walkPace===2){
        const rate=Math.floor(hits*100/times.length);
        garden.dashBest[route]=Math.max(garden.dashBest[route],rate);
        dashLine='<div class="dailyPrize">'+(rate>=85?'👑 ':'')+'ダッシュ '+rate+'％　ベスト '+garden.dashBest[route]+'％</div>'
      }
      const newSky=stars===5&&garden.starBest[route]!==5;
      const best=maxCombo>garden.comboBest[route];
      garden.starBest[route]=Math.max(garden.starBest[route],stars);
      garden.comboBest[route]=Math.max(garden.comboBest[route],maxCombo);
      const joined=hits?[leader,...found]:found;
      newIds=[...new Set(joined)].filter(i=>!garden.cats.includes(i));
      garden.retryRoute=wantsPractice()?route:-1;
      if(wonRibbon())garden.ribbons[route]|=1<<walkPace;
      const mask=(rare?1:0)|(group===20?2:0)|(maxCombo>=10?4:0);
      const old=garden.medals[route],fresh=mask&~old;
      garden.medals[route]|=mask;
      garden.cats.push(...newIds);garden.fish+=earned;garden.record=Math.max(garden.record,group);garden.runs++;
      const delivered=mail.finish(pattern);
      if(delivered)Treasure.unlock(garden);
      return {fresh,mask,newSky,best,delivered,...diary.finish('walk')}
    });
    const total=earned+extra;
    marks.clear();playHud.hidden=true;screens.hidden=true;yard.hidden=false;
    const list=[...new Set([leader,...found])];sfx('stamp');feel.chime(0,true,!!fresh||newSky);
    const complete=garden.medals[route],next=suggestRoute();
    const aim=!(complete&1)?'12回成功か、ぴったり6回で'+rareNames[route]+'に会えるよ！':
      !(complete&2)?'20匹でゴールして、メダルを集めよう！':
      !(complete&4)?'10コンボで金の絵はがきが完成！':
      garden.starBest[route]!==5?'最後の5回を全部決めると星空の絵はがきに！':
      '金の絵はがきも星空も、両方そろったよ！';
    const nextLabel=next===route?'もう一度':!cards.has(next)?rareNames[next]+'に会いに行く':garden.medals[next]!==7?'次の金の絵はがきへ':garden.starBest[next]!==5?'次の星空に挑戦':'次の曲へ';
    const starRow=Array.from({length:5},(_,n)=>'<i class="'+(n<stars?'on':'')+'">★</i>').join('');
    const note=newIds.length?newIds.length+'匹が仲間入り！':fresh?'メダルをゲット！':best?'コンボ記録更新！':'おかえり、'+nameOf(leader)+'！';
    const stamp=cards.win(route,fresh,newSky);
    sheet(group+'匹でゴール！','<section class="walkReport"><div class="dance">'+
      list.map(i=>'<div>'+portraitOf(i)+(newIds.includes(i)?'<b>NEW</b>':'')+'</div>').join('')+'</div>'+
      mail.result(pattern,delivered,note)+renderMedals(mask)+
      '<div class="tally">成功 '+hits+'　ぴったり '+judge.perfect+'　'+maxCombo+'コンボ<small>'+ (judge.perfect>cleanPerfect?'一度でぴったり '+cleanPerfect+'回':songs[route].title)+'　最高 '+garden.comboBest[route]+'コンボ</small></div>'+
      '<div class="nightScore"><span>星あつめ</span><strong aria-label="星あつめ '+stars+'個">'+starRow+'</strong><span>'+(starPay?'🐟 ＋'+starPay:'次は3つ！')+'</span></div>'+
      '<div class="profit">🐟 ＋'+total+showRibbon()+'<small>通常 '+base+' · ぴったり '+aimPay()+' · 金 '+bonus+' · 虹 '+bonusTaps+' · 星 '+starPay+(extra?' · お題 '+extra:'')+'</small></div>'+
      (news?'<div class="dailyPrize">'+news+'</div>':'')+dashLine+
      (wantsPractice()?'<p>輪が光ったら1回トン！ 同じ曲で試そう。</p>':stamp||'<p>'+aim+'</p>')+
      resultButtons(next,nextLabel)+'</section>');
    cards.thumbnails();
    report=(newIds.length?newIds.length+'匹が仲間入り！ ':'おかえり！ ')+'お魚を'+total+'匹もらったよ';
  }


  function warmUp(){
    state='ready';
    $('callKit').hidden=false;$('callPaw').disabled=false;$('callPaw').focus({preventScroll:true});
    $('callPaw').querySelector('img').src=miniIcons[0].toDataURL();
    $('goal').textContent=walkPace===1?(leader===6+route?'仲間を呼ぼう！ 12回成功で合流':rareNames[route]+'に会おう！ 12回成功で登場'):paceInfo[walkPace];
    mail.prompt(pattern);
    if(route>0&&pattern.mail.before===3)$('goal').textContent=trails[route]+' ♪';
    $('walkHelp').textContent='ピンクの肉球を押してね';
    $('pause').disabled=true;$('abortWalk').hidden=false;
    frameTimes[1]=0;frameTimes[3]=0;stage.draw(frameTimes,false,reducedControl.checked,currentLength,true);
    requestFrame();
    // Load the music while the player tries the first press.
    HidamariMusic.render(selectedSong).catch(()=>{});
    marks.clear()
  }
  function callFriend(){
    if(state!=='ready')return;
    frameDelta[0]=0;stageDirty=true;
    const b=$('callPaw'),rect=b.getBoundingClientRect();b.disabled=true;
    feel.press(rect.left+rect.width/2,rect.top+rect.height/2,'great',miniIcons[0],0,{x:innerWidth/2,y:innerHeight*.46});
    playHud.classList.remove('primed');$('callKit').hidden=true;$('abortWalk').hidden=true;
    const friend=stage.react(1,[0,0],0,0,0,false,true);
    
    if(friend>=0){found.push(friend);group=2;joinedCats[0]=friend;$('crowd').textContent='行進 2匹';$('goal').textContent=nameOf(friend)+'が来たよ！';sfx('meow')}
    $('walkHelp').textContent=walkPace===0?paceInfo[0]:'次は、輪が光ったらそこをタップ！';
    stage.draw(frameTimes,false,reducedControl.checked,currentLength,true);
    if(route>0)$('goal').textContent=trails[route]+' ♪';
    else mail.prompt(pattern);
    begin(true)
  }
  $('callPaw').addEventListener('pointerdown',e=>{if(e.button===0){e.preventDefault();callFriend()}});
  $('callPaw').addEventListener('click',callFriend);
  $('abortWalk').onclick=gardenHome;
  // Permit a player to correct a double tap. Require sustained empty presses
  // across beats before suppressing a new press. Never count successful dash pairs.
  const recentEmpty=[];
  function trackEmpty(input){
    if(recentEmpty.length===3)recentEmpty.shift();
    recentEmpty.push(input);
    lastEmpty=input;extraTaps++
  }
  let emptyRun=0,lastEmpty=-Infinity,extraTaps=0,cleanPerfect=0,corrected=false;
  function resetRhythm(){emptyRun=0;lastEmpty=-Infinity;corrected=false}
  function touchBeat(p,x,y){
    const input=clock.inputTime(p),i=judge.cursor;
    if(i>=times.length)return;
    if(emptyRun>=2&&input-lastEmpty<.44&&recentEmpty.length===3&&input-recentEmpty[0]<1.56){
      trackEmpty(input);
      if(Number.isFinite(x))feel.press(x,y);
      $('walkHelp').textContent='ひとやすみ。光ったら1回だけトン！';
      return
    }
    const anywhere=walkPace===0||!Number.isFinite(x)||i<freeUntil;
    if(judge.enqueue(input,anywhere?NaN:x,anywhere?NaN:y))sampleInput(x,y,input)
  }

  function tapResponse(index,code,x,y,input){
    const gold=pattern.toys[index]===8,magic=index<freeUntil;
    const song=HidamariMusic.songs[selectedSong];
    const root=440*Math.pow(2,(song.rootMidi-69)/12);
    const px=Number.isFinite(x)?x:marks.x[index],py=Number.isFinite(y)?y:marks.y[index];
    const target={nextX:marks.x[index+1],toyID:pattern.toys[index],gift:mail.wanted(pattern,index),x:innerWidth*.5,y:innerHeight*.47,perfect:code===1,streak:perfectStreak+1,ringX:marks.x[index],ringY:marks.y[index]};
    const side=(px/innerWidth-.5)*2;
    stage.pat(input,side,gold,reducedControl.checked?null:target);
    feel.press(px,py,gold?'gold':code===1?'great':'good',marks.toys[pattern.toys[index]],combo%8,target,root);

    if(!reducedControl.checked){feel.spring($('streak'),code===1?.93:.5);if(!gold)feel.spring(dots[charge],1.42)}
    if(magic)feel.spring($('loot'),.55)
  }
  function missedPress(input,x,y){
    if(!Number.isFinite(x))return;
    feel.press(x,y);
    const i=judge.cursor;
    if(i>=times.length)return;
    const delta=times[i]-input;
    if(delta<-.215||delta>.82)return;
    if(walkPace===0||i<freeUntil){
      $('walkHelp').textContent=delta>.215?'もう少し待って、光ったらどこでもタップ！':paceInfo[0];
    }else $('walkHelp').textContent=delta>.215?'もう少し待ってね。輪が光ったらトン！':paceInfo[1];
  }


  function gardenHome(){
    save.read();leader=garden.leader;use3D();
    playbackToken++;stopPump();clearSounds();stopSource();stopSfx();marks?.clear();
    $('abortWalk').hidden=$('callKit').hidden=$('readyLabel').hidden=true;$('pause').disabled=false;playHud.classList.remove('rainbow','primed','skyRound');$('loadingCats').hidden=true;
    state='garden';walking=false;$('prize').hidden=true;document.body.classList.remove('walk');
    $('calOverlay').hidden=true;if(calibration)calibration.stop();for(const id of ['screens','playHud','title','catSelect','pauseOverlay','tutorialOverlay','songCal','yardBack'])$(id).hidden=true;
    yard.hidden=false;$('meadow').inert=false;yard.scrollTop=0;
    $('backSongs').textContent='曲えらび';
    const count=garden.cats.length;
    porch.display(newIds);
    $('decor').innerHTML=garden.items.filter(i=>i<3).map(i=>'<span class="item item'+i+'">'+goods[i][2]+'</span>').join('');
    $('book').textContent='アルバム';$('book').setAttribute('aria-label','ねこ図鑑 '+count+'/12 と 絵はがき');$('fish').textContent='🐟 '+garden.fish+'　おみせ';
    $('speech').textContent=report||(!garden.cats.includes(leader)?nameOf(leader)+'と1回成功で仲間入り！':count>1&&$('lawn').dataset.layout==='all'?'次のおさんぽは、どの子と行く？':!garden.runs?'ねこをなでてみよう。おさんぽは下のボタン！':!cards.has(route)?rareNames[route]+'に会うと絵はがきがもらえるよ！':'みんなを呼んで、絵はがきの主役を選ぼう ♪');
    mail.badge();
    if(!report&&garden.cats.includes(leader))mail.hint();else if(report)mail.remind();
    setChallenge();
    $('notice').hidden=saveOK; $('yardDialog').hidden=true;report='';newIds=[];
  }
  function sheet(title,content){$('meadow').inert=true;
    if(!content.includes('data-return-score'))$('sheetClose').setAttribute('aria-label','お庭にもどる');
    $('sheetTitle').textContent=title;$('sheetBody').innerHTML=content;
    $('yardDialog').hidden=false;$('sheetPanel').scrollTop=0;$('sheetClose').focus()
  }
  function catalog(){
    sheet('おさんぽアルバム',cards.tab(false)+'<p>おさんぽで出会ったねこを、お庭に連れて帰ろう。</p><div class="collection">'+
      Array.from({length:12},(_,i)=>'<div class="'+(garden.cats.includes(i)?'known':'unknown')+'">'+portraitOf(i)+'<strong>'+nameOf(i)+'</strong><small>'+(i<6?'まちのねこ':'★ '+songs[i-6].title)+'</small></div>').join('')+'</div><p>★ は曲ごとの特別なねこ。12回成功か、ぴったり6回で会えるよ。</p><p>いちばん長い行進　'+garden.record+'匹</p>')
  }
  function shop(){
    sheet('お庭のおみせ　🐟 '+garden.fish,Treasure.shelf(garden,stage.pins)+'<p>お魚で買えるおしゃれとお庭の飾り</p><div class="goods">'+goods.slice(0,9).map(([n,c,e],i)=>{
      const held=garden.items.includes(i),gear=i>=3;
      const art=gear?'<img width="39" height="36" src="'+stage.pins[i-3]+'" alt="">':e;
      const label=held?(gear?garden.wear===i?'はずす':'つける':'飾ったよ'):'🐟 '+c;
      return '<button class="shopItem" data-buy="'+i+'" '+((held?!gear:garden.fish<c)?'disabled':'')+'><span>'+art+'</span>'+n+'<b>'+label+'</b></button>'
    }).join('')+'</div>')
  }
  function routes(){
    const buttons=paceNames.map((text,i)=>'<button data-pace="'+i+'" aria-pressed="'+(garden.pace===i)+'">'+text+'</button>').join('');
    sheet('おさんぽコース','<nav class="tabrow">'+buttons+'</nav><p>'+paceInfo[garden.pace]+'</p>'+songs.map((s,i)=>'<button class="path" data-path="'+i+'" aria-pressed="'+(route===i)+'">'+portraitOf(6+i)+'<span>'+s.title+' ・ '+seconds(i)+'秒<small class="trailName">'+trails[i]+'</small><small>'+rareNames[i]+'　'+medalsOf(garden.medals[i])+(garden.ribbons[i]&(1<<garden.pace)?' 🎀':'')+(garden.starBest[i]===5?'　☾ 星空':garden.starBest[i]?'　星 '+garden.starBest[i]+'/5':'')+'</small></span>'+(garden.pace===2?'<b>'+(garden.dashBest[i]>=85?'👑 ':'')+garden.dashBest[i]+'%</b>':'')+'</button>').join('')+'<p>🏅 メダル '+countMedals()+' / 18　特別なねこ・20匹・10コンボ</p><p>一度でぴったり3回ごとにお魚＋1。<br>一度でぴったりが全体の8割以上、余分なタップが1割以内で🎀 ＋3！</p>')
  }
  function startWalk(){if(!walking)walkPace=garden.pace;report="";newIds=[];
    walking=true;selectedSong=ids[route];selectedDiff='normal';leader=garden.leader;
    document.body.classList.add('walk');$('backSongs').textContent='お庭にもどる';
    $('yardDialog').hidden=true;yard.hidden=true;$('yardBack').hidden=true;
    unlock();begin()
  }
  let charge=0,bonus=0,prizeUntil=-1;
  const dots=$('charge').querySelectorAll('i');
  function meter(next){
    pattern.pendingGold=charge>=4;pattern.charge=charge;
    $('charge').classList.toggle('nearly',charge===4);
    const ready=charge===5&&next<times.length;
    dots.forEach((dot,i)=>dot.classList.toggle('lit',i<charge));
    $('charge').classList.toggle('ready',ready);
    $('bonusText').textContent=next>=times.length?'ゴール！':ready?'金の魚をタップ！':('金の魚まで '+(5-charge)+'回');
    if(ready){mail.gold(pattern,next);pattern.toys[next]=8;if(walkPace===0)$('bonusText').textContent='金の魚！ どこでもOK'}
  }
  function walkSetup(){
    recentEmpty.length=0;resetRhythm();cleanPerfect=extraTaps=0;bonusTaps=0;freeUntil=0;playHud.classList.remove('rainbow','skyRound');$('goal').removeAttribute('aria-label');playHud.classList.add('primed');$('streak').textContent='0 連続';
    $('streak').classList.remove('hot');countNode.nodeValue='';
    bonus=charge=0;prizeUntil=-1;$('prize').hidden=true;
    hits=0;group=1;found=[];rare=false;playHud.classList.remove("partyTime","beatNow");
    $('goal').textContent='まずは1回！ なかまを呼ぼう';
    $('walkHelp').textContent='おもちゃが輪に入ったら、その輪をタップ！';
    $('crowd').textContent='行進  1匹';$('loot').textContent='🐟 0';
  }
  function walkHit(code,friend,time,index){
    const gold=pattern.toys[index]===8;
    $('streak').textContent=combo+' 連続';
    $('streak').classList.toggle('hot',combo>=10);
    const precise=code===1&&!corrected;
    if(precise)cleanPerfect++;
    resetRhythm();
    if(code!==3&&index<freeUntil)bonusTaps++;
    if(code!==3){
      if(gold){
        bonus+=3;charge=0;freeUntil=Math.min(times.length,index+4);
        $('prize').textContent='おさかなジャンプ！ ＋3';
        stage.goldJump(time);queueSound(2);queueSound(4);
        prizeUntil=time+.92;$('prize').hidden=false;
        if(!reducedControl.checked)$('prize').animate([{scale:'.65',opacity:0},{scale:'1.09',opacity:1,offset:.28},{scale:'1',opacity:1}],{duration:450})
      }else charge++;
    }
    meter(index+1);
    pattern.magnet=freeUntil;
    const free=freeUntil-index-1;
    pattern.coaching=hits<2||code===3;
    playHud.classList.toggle('rainbow',free>0);
    if(free>0)$('bonusText').textContent=gold?'おさかなジャンプ！ ＋3':'虹タイム　あと'+free+'回';
    if(code===3){$('walkHelp').textContent=gold&&walkPace!==0?'もう一度チャンス！ 金の魚をねらおう':free>0?'虹タイム！ 拍に合わせてどこでもタップ':walkPace===0?paceInfo[0]:'次は光った輪をねらおう！';return}
    hits++;
    let msg='';
    if(friend>=0){found.push(friend);group++;msg=nameOf(friend)+'が来たよ！'}
    if(!rare&&(hits>=12||judge.perfect>=6)){
      rare=true;
      const visitor=leader===6+route?leader%6:6+route;
      found.push(visitor);stage.parade(visitor);group++;
      msg=visitor<6?'★ '+nameOf(visitor)+'と合流！':'★ '+rareNames[route]+'が来たよ！';queueSound(2)
    }else if(hits>9&&group<20){stage.parade((leader+hits)%6);group++}
    if(group===20&&!playHud.classList.contains("partyTime")){playHud.classList.add("partyTime");queueSound(2);msg="大行進、完成！"}
    if(!msg&&combo&&combo%10===0)msg=combo===10?'★ 10コンボ達成！':combo+'コンボ！ すごい！';
    if(!msg&&precise&&cleanPerfect%3===0)msg='ぴったりボーナス　🐟 ＋1';
    const gift=mail.caught(pattern,index);
    if(gift)msg=pattern.mail.before+pattern.mail.got===3?'お手紙はゴールで！':nameOf(leader)+'がよろこんでる！';
    if(!gift&&!gold&&friend<0&&msg.startsWith('ぴったりボーナス'))msg='';
    if(msg){arrivalNode.nodeValue=msg;arrivalUntil=time*1000+980;playData.arrival='on'}
    const gap=20-group;
    const left=times.length-index-1;
    if(!rare)$('goal').textContent=(leader===6+route?'合流':rareNames[route])+'まで　成功 '+hits+'/12 か ぴったり '+judge.perfect+'/6';
    else if(!gap)$('goal').textContent=maxCombo<10&&combo+left>=10?'最後は10コンボに挑戦！':'20匹そろった！ みんなで踊ろう♪';
    else $('goal').textContent=cards.has(route)?'あと'+gap+'匹で大行進！':'ゴールで絵はがき！ 行進 '+group+'/20匹';
    if(pattern.mail.before<3&&pattern.mail.before+pattern.mail.got<3){
      $('goal').textContent=nameOf(leader)+'にハート印を届けよう';
    }
    $('crowd').textContent='行進  '+group+'匹';$('loot').textContent='🐟 '+walkFish();
    $('walkHelp').textContent=free>0?'虹タイム！ 拍に合わせてどこでもタップ　🐟＋1':charge===5?'金の魚でみんながジャンプ！　🐟 +3':hits<3?'その調子！ 次の輪をタップ':code===1?(perfectStreak>=3?'ぴったり '+perfectStreak+'回連続！':'ぴったり！ ♪'):'いいね！ ♪';
    if(free<=0&&walkPace===0)$('walkHelp').textContent=(charge===5?'金の魚！ 🐟＋3　':'その調子！ ')+'拍に合わせてどこでもタップ';
    if(free>0)$('walkHelp').textContent='拍に合わせてどこでもタップ　🐟 ＋1';
    if(walkPace===2&&free<=0&&times[index+2]-times[index+1]<pattern.beat*1.5)$('walkHelp').textContent='次はトン、トン！ 2つ続けて押そう';
    if(friend>=0&&!reducedControl.checked)$('crowd').animate([{transform:'scale(1.18)'},{transform:'scale(1)'}],{duration:300})
  }
  function goBack(){
    if(state==='results'&&walking&&!wantsPractice())route=suggestRoute();
    gardenHome()
  }
  $('yardBack').onclick=goBack;
  // A few touch browsers suppress the first click immediately after a drag.
  // Accept a short, stationary tap only if its native click never arrived.
  const dialog=$('yardDialog');
  let quickTap=null;
  dialog.addEventListener('pointerdown',e=>{
    const button=e.target.closest('[data-return],[data-repeat],[data-encore],[data-travel]');
    quickTap=button&&e.isPrimary&&e.pointerType==='touch'?{button,id:e.pointerId,x:e.clientX,y:e.clientY,start:e.timeStamp}:null
  });
  dialog.addEventListener('pointercancel',()=>quickTap=null);
  dialog.addEventListener('click',()=>quickTap=null,true);
  dialog.addEventListener('pointerup',e=>{
    const tap=quickTap;
    if(!tap||tap.id!==e.pointerId||e.timeStamp-tap.start>500||Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>12)return;
    setTimeout(()=>{
      if(tap===quickTap&&tap.button.isConnected&&!dialog.hidden&&!yard.hidden){quickTap=null;tap.button.click()}
    },160)
  });
  function syncGarden(event){
    if(event.type==='storage'&&event.key!==null&&event.key!==key)return;
    if(document.hidden||state!=='garden'||!diary)return;
    const changed=save.read();
    if(changed){
      leader=garden.leader;
      if(dialog.hidden){const top=yard.scrollTop;gardenHome();yard.scrollTop=top}
      else if(dialog.querySelector('[data-buy]'))shop();
      else if(dialog.querySelector('[data-pace]'))routes();
      else if(dialog.querySelector('.mailGrid'))mail.grid();
      else if(dialog.querySelector('.collection'))catalog();
      else cards.refresh()
    }
    diary.refresh(changed)
  }
  for(const type of ['storage','focus','pageshow'])addEventListener(type,syncGarden);
  document.addEventListener('visibilitychange',syncGarden);
  yard.addEventListener('click',async e=>{
    const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    if(mail.act(b))return;
    if(b.id==='gather'){porch.toggle();if($('lawn').dataset.layout==='duo')mail.hint();return}
    if('practice'in d){
      walking=false;state='garden';report='';document.body.classList.remove('walk');
      porch.lesson(sheet,true);return
    }
    if(b.id==='catGuide'){porch.lesson(sheet);return}
    if('mode' in d){if(d.mode==='walk')startWalk();else gameOpen(d.mode)}
    else if(b.id==='diary'||'page' in d)diary.show(d.page);
    else if('garden'in d)diary.setTheme(+d.garden);
    else if(b.id==='popMini')gameOpen('pop');
    else if(b.id==='echoMini')gameOpen('echo');
    else if('encore'in d)gameOpen(miniType,true);
    else if(b.id==='walkNow'||'repeat'in d)startWalk();
    else if(b.id==='sheetClose'&&dialog.querySelector('[data-return-score]'))mail.back();
    else if(b.id==='sheetClose'||'return'in d)goBack();
    else if(b.id==='route')routes();
    else if('pace'in d){await save.update(()=>{garden.pace=+d.pace});if(!dialog.hidden&&state==='garden')routes()}
    else if(b.id==='book'||'collection'in d)catalog();
    else if('album'in d)cards.grid();
    else if('view'in d)cards.open(+d.view);
    else if('travel'in d){route=+d.travel;walkPace=garden.pace;startWalk()}
    else if(b.id==='fish')shop();
    else if('path'in d){route=+d.path;gardenHome()}
    else if('buy'in d){
      const i=+d.buy,c=goods[i][1],held=garden.items.includes(i);
      const remove=garden.wear===i;
      const news=await save.update(()=>{
        if(!garden.items.includes(i)){
          if(i>=9||held||garden.fish<c)return false;
          garden.fish-=c;garden.items.push(i)
        }else if(!held)return false;
        if(i>=3)garden.wear=remove?-1:i;
        return diary.unlock()
      });
      if(state!=='garden'||dialog.hidden)return;
      if(news===false){shop();return}
      report=goods[i][0]+(i<3?'を飾ったよ！':garden.wear<0?'をはずしたよ':'をつけたよ！')+(news?' '+news:'');gardenHome();feel.chime(1,true,true)
    }
    else if('pet'in d){
      const i=+d.pet;unlock();const rect=b.getBoundingClientRect();
      if(porch.pet(b,i)){
        await save.update(()=>{diary.pet(i)});mail.remind();return
      }
      leader=i;porch.pick(b,i);
      $('speech').textContent=nameOf(i)+'が次のおさんぽの先頭だよ！';
      sfx('meow');feel.spring(b);feel.press(rect.left+rect.width/2,rect.top+rect.height*.44,'great',miniIcons[3],i);
      await save.update(()=>{garden.leader=i})
    }
    else if(b.id==='fullMode'){yard.hidden=true;unlock();showSongs()}
    else if(b.id==='options'){yard.hidden=true;state='title';$('title').hidden=false;stage.reset(leader);requestFrame()}
  });
  function playMusic(when,offset){
    if(!walking)return HidamariMusic.play(output,selectedSong,when,offset);
    const gain=audio.createGain();gain.connect(output.destination);
    const end=when+currentLength-offset;gain.gain.setValueAtTime(1,Math.max(when,end-1.15));gain.gain.linearRampToValueAtTime(0,end);
    return HidamariMusic.play({createBufferSource:output.createBufferSource,destination:gain},selectedSong,when,offset)
  }

  function showSongs(){document.body.append($('yardBack'));if(walking){gardenHome();return}yard.hidden=true;$('yardBack').hidden=false;playbackToken++;stopPump();clearSounds();stopSource();stopSfx();state='songs';$('catSelect').hidden=true;$('title').hidden=true;$('playHud').hidden=true;$('pauseOverlay').hidden=true;$('tutorialOverlay').hidden=true;$('screens').hidden=false;$('songCal').hidden=false;screen.showSongs();requestFrame()}
  function showCatSelect(){
    $('catSelect').querySelector('.hc-back').before($('yardBack'));$('yardBack').hidden=false;
    catSelect.setPreviews(ensurePreviews());
    state='cats';$('title').hidden=true;$('screens').hidden=true;$('songCal').hidden=true;
    const panel=$('catSelect');panel.hidden=false;panel.scrollTop=0;requestFrame();
  }
  function showCalibration(from){$('yardBack').hidden=true;calReturn=from;unlock();$('calOverlay').hidden=false;$('songCal').hidden=true}
  $('start').onclick=()=>{gardenHome()};$('catSelectBtn').onclick=showCatSelect;$('titleCal').onclick=()=>showCalibration('title');$('songCal').onclick=()=>showCalibration('songs');
  $('calBack').onclick=()=>{$('yardBack').hidden=calReturn!=='songs';calibration.stop();$('calOverlay').hidden=true;$('songCal').hidden=calReturn!=='songs'};
  function selected(id,diff){$('yardBack').hidden=true;selectedSong=audioIds[id]||id;selectedDiff=diff;HidamariMusic.render(selectedSong).catch(showError);try{tutorialDoneInSession||=localStorage.getItem('hidamari.rhythm.tutorial.v1')==='1'}catch(_){}$('screens').hidden=true;$('songCal').hidden=true;if(!tutorialDoneInSession){state='tutorial';$('tutorialOverlay').hidden=false;requestFrame()}else begin()}
  $('tutorialDone').onclick=()=>{if(state!=='tutorial')return;tutorial.stop();tutorialDoneInSession=true;try{localStorage.setItem('hidamari.rhythm.tutorial.v1','1')}catch(_){}$('tutorialOverlay').hidden=true;begin()};
  function prepare(){
    chart=charts.find(c=>c.songId===selectedSong&&c.difficulty===selectedDiff);
    if(!validChart(chart,HidamariMusic.songs))throw Error('invalid chart');
    if(walking){
      const end=beats(route),notes=[];
      for(let b=2;b<end-2;b+=2){
        notes.push({type:'tap',beat:b,lane:0});
        if(walkPace===2&&b>=10&&(b-10)%6===0&&b+1<end-2)notes.push({type:'tap',beat:b+1,lane:0})
      }
      chart={...chart,lengthBeats:end,notes};walkSetup()
    }
    pattern=arrange(chart,HidamariMusic.songs[selectedSong].meter);
    if(walking){HidamariMarks.scatterToys(pattern,route);pattern.coaching=true;pattern.anywhere=walkPace===0;pattern.dash=walkPace===2}
    times=pattern.times;
    if(walking){
      const root=440*Math.pow(2,(HidamariMusic.songs[selectedSong].rootMidi-69)/12);
      pattern.finale=createStarFinish(pattern,feel,()=>reducedControl.checked,root);mail.start(pattern,leader);meter(0)
    }
    nonFeverNotes=pattern.enabled.slice();
    currentLength=chart.lengthBeats*pattern.beat;
    displayTimes[0]=currentLength;
    marks.prepare(pattern,selectedSong);
    judge=new HidamariTiming.Judge(times,recordJudgement,{timingDelta:false,hitTest:marks.hitTest,enabled:pattern.enabled});
    const cat=walking?leader:profiles.indexOf(catSelect.getSelected());
    if(walking){judge.goodStart=times.map(t=>t-.215);judge.goodEnd=times.map(t=>t+.215);judge.missEnd=times.map(t=>t+.225);judge.perfectStart=times.map(t=>t-.092);judge.perfectEnd=times.map(t=>t+.092)}
    stage.reset(cat,walking&&leader!==profiles.indexOf(catSelect.getSelected())?0:catSelect.getExpression(),pattern.obstacles,walking,route);stage.dress(walking?garden.wear-3:-1);
    baseTotal=0;
    for(let i=0;i<times.length;i++)baseTotal+=pattern.enabled[i];
    combo=maxCombo=perfectStreak=comboBreaks=sounds=lastJoinPhrase=tier=0;
    scoreBuffer[0]=0;
    scoreDirty=false;cheering=false;fever=false;pendingCount=0;
    feverTimes.fill(-Infinity);
    feverTarget=Math.ceil(baseTotal*.4);paintGoal(-1);
    feedbackTimes.finalReactionUntil=-Infinity;
    arrivalUntil=glowUntil=0;
    paintFever();playData.glow='off';playData.arrival='off';
    comboData.tier=tiers[0];
    comboStyle.animationName='none';
    comboNode.nodeValue=scoreNode.nodeValue=friendNode.nodeValue='0';
    judgeCode.nodeValue='';
    $('songName').textContent=HidamariMusic.songs[selectedSong].title;
  }
  function countSound(when,seconds){countStart=when-seconds;countEnd=when;countSources=[];for(let i=seconds;i>0;i--){const node=sfx('countdown'+i,when-i);if(node)countSources.push(node)}const go=sfx('countdownGo',when);if(go)countSources.push(go)}
    async function begin(called=false){
    const token=++playbackToken;state='loading';
    try{
      stopPump();clearSounds();stopSource();stopSfx();$('pause').disabled=true;
      if(called!==true){
        $('callKit').hidden=$('abortWalk').hidden=true;
        $('readyLabel').hidden=false;
        await Promise.all([unlock(),ensureMarks(),waitForStage()]);
        if(token!==playbackToken)return;
        $('screens').hidden=$('pauseOverlay').hidden=true;
        $('playHud').hidden=false;use3D();resize();prepare();
        $('readyLabel').hidden=true;
        if(walking){warmUp();return}
      }
      await Promise.all([unlock(),HidamariMusic.render(selectedSong),sfxReady]);
      if(token!==playbackToken)return;
      clock=new HidamariTiming.Clock(audio,calibration.values);clock.sync();
      const when=audio.currentTime+(walking?.23:3.8);clock.start(when);
      countSound(when,walking?0:3);
      const next=await playMusic(when,0);
      if(token!==playbackToken){next.stop();return}
      source=next;state='play';$('pause').disabled=false;startPump();lastCount=-1;requestFrame()
    }catch(e){
      if(token===playbackToken){$('readyLabel').hidden=true;stopSource();clearSounds();showSongs();showError(e)}
    }
  }

  function endFever(){
    fever=false;
    feverTimes[1]=-Infinity;
    pattern.enabled.set(nonFeverNotes);
  }
  // The browser input event classifies the press at its own timestamp. The
  // next rendered frame delivers the score and animation from the fixed queue.
  function sampleInput(x,y,input){
    const first=pendingCount;
    samplingInput=true;
    try{judge.flushInput()}finally{samplingInput=false}
    if(!walking)return;
    let accepted=false;
    for(let j=first;j<pendingCount;j++){
      if(pendingCodes[j]===3)continue;
      const id=pendingIndices[j];
      tapResponse(id,pendingCodes[j],x,y,Number.isFinite(input)?input:times[id]);
      accepted=true
    }
    if(!accepted&&judge.cursor<times.length){
      emptyRun=input-lastEmpty<.46?emptyRun+1:1;trackEmpty(input);
      corrected=true;
      missedPress(input,x,y);
      if(emptyRun>=2)$('walkHelp').textContent='輪が光ったら1回ずつトン！'
    }
    if(pendingCount)deliverInput()
  }
  function recordJudgement(index,code){
    if(!samplingInput){onJudge(index,code);return}
    // A press may first expire an older note. Disable the remaining stars
    // before the same press is considered for the next note in the queue.
    if(code===3&&fever)pattern.enabled.set(nonFeverNotes);
    pendingIndices[pendingCount]=index;
    pendingCodes[pendingCount++]=code;
  }
  function deliverInput(){
    for(let i=0;i<pendingCount;i++)onJudge(pendingIndices[i],pendingCodes[i]);
    pendingCount=0;
  }
  function onJudge(index,code){
    const noteTime=times[index],time=walking?Math.max(0,frameTimes[1]):Math.max(noteTime,frameTimes[1]);
    reactionTimes[0]=time;reactionTimes[1]=noteTime;
    const kind=pattern.kinds[index],broken=code===3&&combo>0;
    let milestone=false;
    let earned=0;
    const boosted=fever&&noteTime<feverTimes[1];
    if(code===3){
      if(broken){
        comboBreaks++;
        comboStyle.animationName=breaks[combo&1];
      }
      combo=perfectStreak=tier=0;
      comboData.tier=tiers[0];
      if(fever)endFever();
      if(audio&&!walking)queueSound(1);
    }else{
      combo++;
      maxCombo=Math.max(maxCombo,combo);
      perfectStreak=code===1?perfectStreak+1:0;
      earned=(code===1?1:.6)*(kind===STAR?2:1);
      if(kind===JUMP)earned+=.25;
      if(kind===FISH)earned+=.5;
      if(boosted)earned*=1.5;
      scoreBuffer[0]+=earned;
      scoreDirty=true;
      sounds++;
      if(!walking)queueSound(code===1?5:6,combo);
      const nextTier=combo>=100?4:combo>=50?3:combo>=25?2:combo>=10?1:0;
      comboStyle.animationName=nextTier>tier?shakes[tier&1]:pops[combo&1];
      if(nextTier!==tier){tier=nextTier;comboData.tier=tiers[tier]}
      milestone=isMilestone(combo);
      if(milestone){glowUntil=Math.floor(time*1000)+730;playData.glow='on';queueSound(2)}
      if(!walking&&combo===feverTarget&&feverTimes[0]===-Infinity){
        fever=true;
        if(!milestone)queueSound(2);
        feverTimes[0]=time;
        feverTimes[1]=time+pattern.beat*pattern.meter*8;
        for(let i=index+1;i<times.length&&times[i]<feverTimes[1];i++){
          if(pattern.kinds[i]===STAR)pattern.enabled[i]=1;
        }
      }
    }
    const invite=walking?code!==3&&hits<8&&hits%2===1:code!==3&&pattern.phrases[index]!==lastJoinPhrase&&(kind===JUMP||kind===BELL||combo%30===0);
    const friend=stage.react(code,reactionTimes,kind,perfectStreak,comboBreaks,milestone,invite);
    if(friend>=0){
      lastJoinPhrase=pattern.phrases[index];
      const n=stage.getFriends();
      joinedCats[n-1]=friend;
      friendNode.nodeValue=comboStrings[n];
      arrivalNode.nodeValue=arrivalMessages[friend];
      arrivalUntil=Math.floor(time*1000)+1350;
      playData.arrival='on';
      queueSound(3);
    }
    if(walking){
      walkHit(code,friend,time,index);
      pattern.finale.mark(index,code,time);
      if(index===times.length-1){
        const pay=pattern.finale.bonus();
        $('loot').textContent='🐟 '+(walkFish()+pay);
        if(pay)feel.spring($('loot'),1.15)
      }
    }
    marks.burst(index,code,reactionTimes,broken,milestone?combo:0);
    if(!walking)paintGoal(index);
    comboNode.nodeValue=comboStrings[combo];
    judgeCode.nodeValue=codes[code!==3&&kind===JUMP?4:code];
    if(testJudgements)testJudgements(index,code,combo,earned,boosted,friend);
  }
  function stopSource(){if(source){try{source.stop()}catch(_){}source=null}for(const o of countSources){try{o.stop()}catch(_){}const i=sfxSources.indexOf(o);if(i>=0)sfxSources.splice(i,1)}countSources=[]}
  let discardAction='';
  function rest(action=''){
    discardAction=action;
    const hasGifts=walking&&pattern.mail.got>0;
    const toys=hasGifts?mail.collected(pattern.mail):'';
    for(const id of ['resume','restart','backSongs'])$(id).hidden=!!action;
    $('discard').hidden=!action;
    $('restTitle').textContent=action==='home'?'お庭にもどる？':action?'やり直す？':'ひとやすみ ☕';
    $('restText').textContent=action?
      toys?'今回の'+toys+'は残りません。\nおさんぽの記録も保存されません。':'今回のおさんぽの記録は残りません。':
      toys?'今回の'+toys+'は、ゴールで保存するよ。':
      walking&&hits?'おさんぽの記録はゴールで保存するよ。':'じゅんびができたら、またトン！';
    $('leaveWalk').textContent=action==='home'?'保存せずお庭にもどる':'保存せずはじめから';
    if(action)$('keepWalk').focus({preventScroll:true})
  }
  function exitRest(action,confirmed=false){
    if(state!=='paused')return;
    if(!confirmed&&walking&&hits>0){rest(action);return}
    rest();stopSource();
    if(action==='home')showSongs();else begin()
  }
  $('keepWalk').onclick=()=>{rest();$('resume').focus({preventScroll:true})};
  $('leaveWalk').onclick=()=>{if(discardAction)exitRest(discardAction,true)};
  function pause(){if(state!=='play'||!clock)return;rest();feel.stop();stageDirty=true;stage.freeze();clock.pause(performance.now());judge.resetInput();emptyRun=0;lastEmpty=-Infinity;recentEmpty.length=0;if(clock.savedPosition<0)clock.savedPosition=0;stopPump();clearSounds();stopSource();state='paused';sfx('pause');$('pauseOverlay').hidden=false;countNode.nodeValue='';requestFrame()}
  function interrupt(){if(state==='loading'){$('readyLabel').hidden=true;showSongs()}else if(state==='resuming'){playbackToken++;clearSounds();stopSource();stage.freeze();judge.resetInput();clock.pause(performance.now());state='paused';stageDirty=true;$('pauseOverlay').hidden=false;countNode.nodeValue='';requestFrame()}else pause()}
  $('pause').onclick=interrupt;
  $('resume').onclick=async()=>{if(state!=='paused'||discardAction)return;const token=++playbackToken;state='resuming';stageDirty=true;requestFrame();try{await audio.resume();await sfxReady;if(token!==playbackToken)return;clock.sync();const when=audio.currentTime+2.8;clock.resume(when);countSound(when,2);const next=await playMusic(when,clock.savedPosition);if(token!==playbackToken){next.stop();return}source=next;sfx('resume');$('pauseOverlay').hidden=true;state='play';startPump();lastCount=-1;requestFrame()}catch(e){if(token===playbackToken){stopSource();clearSounds();clock.pause(performance.now());state='paused';showError(e)}}};
  $('restart').onclick=()=>exitRest('restart');$('backSongs').onclick=()=>exitRest('home');
  document.addEventListener('visibilitychange',()=>{if(document.hidden){feel.stop();if(frameRequest){cancelAnimationFrame(frameRequest);frameRequest=0}if(tutorial)tutorial.stop();if(calibration)calibration.stop();interrupt()}else {stageDirty=true;if(clock)clock.sync();requestFrame()}});
  playfield.addEventListener('pointerdown',e=>{
    if(state!=='play'||e.button!==0||e.target.closest('#callPaw'))return;
    const p=clock.normalizeTimestamp(e.timeStamp);
    if(!clock.active(p)||clock.audioAt(p)<countEnd)return;
    e.preventDefault();
    if(walking){touchBeat(p,e.clientX,e.clientY);return}
    if(judge.pointerDown(e.pointerId,clock.inputTime(p),e.clientX,e.clientY)){
      try{playfield.setPointerCapture(e.pointerId)}catch(_){}
      sampleInput();
    }
  });
  playfield.addEventListener('lostpointercapture',e=>{if(judge)judge.pointerUp(e.pointerId)});
  $('pawButton').addEventListener('click',e=>{
    if(e.detail||state!=='play')return;
    const p=clock.normalizeTimestamp(e.timeStamp);
    if(!clock.active(p)||clock.audioAt(p)<countEnd)return;
    if(walking)touchBeat(p);else if(judge.enqueue(clock.inputTime(p)))sampleInput();
  });
  for(const name of ['pointerup','pointercancel'])addEventListener(name,e=>{if(judge)judge.pointerUp(e.pointerId)});
  addEventListener('keydown',e=>{
    if(state==='ready'&&!e.repeat&&['Space','Enter','NumpadEnter'].includes(e.code)){e.preventDefault();callFriend();return}
    if((e.code!=='Space'&&e.code!=='Enter'&&e.code!=='NumpadEnter')||state!=='play'||e.target===$('pause'))return;
    const p=clock.normalizeTimestamp(e.timeStamp);
    if(!clock.active(p)||clock.audioAt(p)<countEnd)return;
    e.preventDefault();
    if(walking){if(!e.repeat)touchBeat(p);return}
    if(judge.keyDown(e,clock.inputTime(p)))sampleInput();
  });
  function results(){
    stopPump();judge.finish();stopSource();state='results';stage.cheer();
    stage.draw(frameTimes,false,reducedControl.checked,currentLength,true);
    if(walking){showWalkResult();return}
    playHud.hidden=true;screens.hidden=false;$('songCal').hidden=true;
    const cat=catSelect.getSelected(),player=profiles.indexOf(cat),n=stage.getFriends();
    const faces=ensurePreviews();
    const party=[{cat,image:faces[player][4]}];
    for(let i=0;i<n;i++){
      const id=joinedCats[i];
      party.push({cat:profiles[id],image:faces[id][2]});
    }
    screen.showResults({songId:screenIds[selectedSong]||selectedSong,difficulty:selectedDiff,
      counts:{PERFECT:judge.perfect,GOOD:judge.good,MISS:judge.miss},total:judge.perfect+judge.good+judge.miss,maxCombo,score:score(),party});
    requestFrame();
    if(audio&&sfxReady&&!simulating){
      const now=audio.currentTime;
      sfx('stamp',now+.12);
      const record=!!screens.querySelector('.hs-new-record'),fc=judge.miss===0,ap=fc&&judge.good===0;
      if(record)sfx('newRecord',now+.02);
      if(fc&&!reducedControl.checked)sfx('confetti',now+.35);
      if(ap||fc)sfx(ap?'allPerfect':'fullCombo',now+(record?1.6:.85));
    }
  }
  function drawLane(trailCount=0,stumble=false){
    displayTimes[1]=fever?Math.max(0,(feverTimes[1]-frameTimes[1])/(feverTimes[1]-feverTimes[0])):0;
    marks.draw(frameTimes,displayTimes,judge.results,fever,reducedControl.checked,trailCount,stumble);
  }
  function applyTimeFeedback(){
    if(walking&&prizeUntil>=0&&frameTimes[1]>prizeUntil){$('prize').hidden=true;prizeUntil=-1}
    if(fever&&frameTimes[1]>=feverTimes[1])endFever();
    if(arrivalUntil&&frameTimes[1]*1000>=arrivalUntil){arrivalUntil=0;playData.arrival='off'}
    if(glowUntil&&frameTimes[1]*1000>=glowUntil){glowUntil=0;playData.glow='off'}
  }
  function requestFrame(){if(stage&&!manualTest&&!document.hidden&&!frameRequest)frameRequest=requestAnimationFrame(frame)}
  function frame(p){
    frameRequest=0;
    if(state==='ready'&&!document.hidden){
        const animate=!!stage.cats&&!reducedControl.checked;
        if(!animate||stageDirty||p-frameDelta[0]>=40){
          stage.draw(frameTimes,false,reducedControl.checked,currentLength,true);
          frameDelta[0]=p;stageDirty=false
        }
        if(animate)requestFrame();
        return
      }
    if(state==='mini'||state==='ready'||!yard.hidden||!screens.hidden||!$('catSelect').hidden||document.hidden){marks?.clear();frameDelta[0]=0;stageDirty=true;return}
    const last=frameDelta[0];
    frameTimes[3]=last?Math.min(.05,Math.max(0,(p-last)/1000)):0;
    frameDelta[0]=p;
    let playing=false;
    const reduced=reducedControl.checked;
    if(state==='play'){
      const active=clock.readFrame(p,frameTimes), at=frameTimes[0];
      const t=frameTimes[1];
      playing=active&&at>=countEnd&&t>=0;
      const countdown=at<countStart?-1:at<countEnd?Math.ceil(countEnd-at):at<countEnd+.5?0:-1;
      if(countdown!==lastCount){lastCount=countdown;countNode.nodeValue=countdown>0?comboStrings[Math.min(3,countdown)]:countdown===0?'GO!':''}
      if(playing){
        const previousCursor=judge.cursor;
        const inputDelivered=pendingCount!==0;
        if(inputDelivered)deliverInput();
        judge.updateAt(frameTimes,2,true);
        if((inputDelivered||previousCursor<times.length)&&judge.cursor===times.length)feedbackTimes.finalReactionUntil=t+.15;
        applyTimeFeedback();
        if(!cheering&&judge.cursor===times.length&&t>=feedbackTimes.finalReactionUntil&&t>=Math.max(times[times.length-1]+.151,currentLength-1)){cheering=true;stage.cheer()}
        if(t>=currentLength+.15&&cheering)state='finishing';
      }
    }else if(state!=='paused'&&state!=='resuming'){frameTimes[1]=0;marks?.clear()}
    const paused=state==='paused'||state==='resuming', frozen=paused||state==='play'&&!playing;
    if(paused&&!stageDirty){frameDelta[0]=0;return}
    if(walking&&playing&&stage.look){
      const next=judge.cursor;
      const distance=next<times.length?times[next]-frameTimes[1]:Infinity;
      const focus=distance<.42?Math.min(1,(.42-distance)*5):0;
      stage.look(focus&&Number.isFinite(marks.x[next])?focus*(2*marks.x[next]/innerWidth-1):0)
    }
    stage.draw(frameTimes,playing,reduced,currentLength,frozen);
    if(state==='play'||state==='finishing'||paused&&stageDirty){
      const stumble=stage.stumbling(frameTimes);
      drawLane(fever||stumble?stage.trails(marks.trailPositions,stumble):0,stumble);
    }
    stageDirty=false;
    if(state==='title'&&reduced){frameDelta[0]=0;return}
    if(!paused)requestFrame();
  }
  function showError(e){$('loadingCats').hidden=true;if($('title').hidden)alert("準備に失敗しました。再読み込みしてください。");console.error(e);$('error').textContent='準備できませんでした。再読み込みしてね。';$('selftest').textContent='SELFTEST FAIL reason='+String(e.message).replace(/\s+/g,'_')}
  document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.closest('#arcade,#jumpArea')||b.matches('[data-pet],#callPaw,#pawButton,#pause,#resume,.cal-tap,.practice-paw,.practice-skip'))return;if(!audio)unlock();const name=b.matches('[data-back],#calBack,#backSongs')?'uiBack':b.matches('[data-song],[data-start],#start,#tutorialDone,[data-retry],[data-next],#restart')?'uiSelect':'uiTap';if(sfxReady){sfxReady.then(()=>sfx(name));}});
  $('screens').addEventListener('animationstart',e=>{if(e.animationName==='hs-bounce'&&e.target.matches('.hs-song-card.is-selected')&&!reducedControl.checked&&sfxReady)sfxReady.then(()=>{if(e.target.isConnected&&!reducedControl.checked)sfx('cardBounce')})});
  screen=HidamariScreens.create(screens,{songs,onSelect:selected,onRetry:begin,onNext:showSongs,onCat:showCatSelect});
  reducedControl.checked=matchMedia('(prefers-reduced-motion: reduce)').matches;
  try{const motion=localStorage.getItem('hidamari.reduce');if(motion!==null)reducedControl.checked=motion==='1'}catch{}
  reducedControl.addEventListener('change',()=>{try{localStorage.setItem('hidamari.reduce',reducedControl.checked?'1':'0')}catch{}});
  function syncMotion(){stageDirty=true;requestFrame();screen.setReducedMotion(reducedControl.checked);document.body.classList.toggle('reduced-motion',reducedControl.checked)}
  reducedControl.addEventListener('change',syncMotion);syncMotion();
  async function readJson(path){
    const response=await fetch(path+(/^(art\/(plush|faces)|ui\/cats)\.json$/.test(path)?'?v=0.19.0':''));
    if(!response.ok)throw Error(path);
    return response.json();
  }
  let readyStage=null,pendingStage=null;
  const retry3D=$('retry3D');
  function use3D(){
    if(!readyStage||stage===readyStage)return;
    if(stage)stage.renderer.domElement.remove();
    stage=readyStage;stage.renderer.domElement.hidden=false;
    stage.reset(leader);previews=null;resize()
  }
  let assets3D=null;
  function import3D(){
    if(typeof THREE!=='undefined'&&THREE.GLTFLoader&&typeof TOWN_DATA!=='undefined')return Promise.resolve();
    function script(path){
      return new Promise((resolve,reject)=>{
        const tag=document.createElement('script');
        tag.src=path;tag.onload=resolve;tag.onerror=()=>{tag.remove();reject(Error(path))};
        document.head.appendChild(tag)
      })
    }
    if(!assets3D){
      const town=typeof TOWN_DATA!=='undefined'?Promise.resolve():script('town_data.js');
      const three=typeof THREE!=='undefined'?Promise.resolve():script('vendor/three.min.js');
      assets3D=Promise.all([town,three.then(()=>THREE.GLTFLoader||script('vendor/GLTFLoader.js'))]).catch(e=>{assets3D=null;throw e})
    }
    return assets3D
  }
  function request3D(){
    if(readyStage||pendingStage)return;
    retry3D.disabled=true;retry3D.textContent='3Dを準備中…';
    pendingStage=import3D().then(()=>createStage(stage)).then(value=>{
      readyStage=value;retry3D.hidden=true;
      if(state==='title'||state==='garden')use3D()
    }).catch(e=>{
      console.warn('軽量表示で続けます',e.message);
      retry3D.hidden=false;retry3D.textContent='軽量表示中 ・ 3Dで再試行'
    }).finally(()=>{retry3D.disabled=false;pendingStage=null})
  }
  retry3D.onclick=request3D;
  function waitForStage(){
    if(!readyStage&&!pendingStage&&retry3D.hidden)request3D();
    return pendingStage?Promise.race([pendingStage,new Promise(resolve=>setTimeout(resolve,800))]):null
  }
  const testStage=/^#(?:x1-test|shot|autoplay)/.test(location.hash);
  async function loadStage(){
    try{
      const [images,faces]=await Promise.all([readJson('art/plush.json'),readJson('art/faces.json')]);
      window.catIcons=faces;stage=createPocketStage(images);
    }catch(e){
      await import3D();readyStage=await createStage();use3D();return
    }
    if(testStage){request3D();await pendingStage}
  }


  try{
    const opening=prepareGarden(leader);
    const [raw,profileData,images]=await Promise.all([readJson('audio/charts.json'),readJson('ui/cats.json'),HidamariFaces.load(),loadStage()]);
    charts=raw;
    if(!charts.every(chart=>validChart(chart,HidamariMusic.songs)))throw Error('invalid chart');
    profiles=profileData.cats;
    faceImages=images;
    arrivalMessages=profiles.map(cat=>cat.name+'がなかまになった！');
    await Promise.race([opening.ready,new Promise(done=>setTimeout(done,1900))]);
    catSelect=HidamariCats.create($('catSelect'),{cats:profiles,onDone:showSongs,onChoose:key=>{
      const id=profiles.findIndex(cat=>cat.id===key);
      if(id<0)return;
      leader=id;
      porch.single();
      save.update(()=>{garden.leader=id})
    },reducedMotion:()=>reducedControl.checked});
    miniIcons=HidamariMarks.toyAtlas();
    porch=createVeranda({garden,nameOf,stage:()=>stage,feel,icons:()=>miniIcons,quiet:()=>reducedControl.checked,unlock});
    cards=createPostcards({garden,songs,nameOf,stage,sheet,feel});
    mail=createCatMail({garden,save,icons:miniIcons,portraits:stage.portraits,nameOf,feel,sheet,tabs:cards.tab,restore:cards.thumbnails,
      select:async id=>{
        const origin=$('sheetBody').firstElementChild;
        const changed=await save.update(()=>{
          if(!garden.cats.includes(id))return false;
          garden.leader=id;return true
        });
        if(changed&&origin===$('sheetBody').firstElementChild&&['garden','results'].includes(state)){
          porch.single();
          if(state==='results'&&walking&&!wantsPractice())route=suggestRoute();
          report='';gardenHome()
        }
      }});
    diary=createDiary({garden,stage,miniIcons,feel,save,sheet,gardenHome,countMedals});
    mini=createGardenGames({collection:()=>garden.cats,catName:nameOf,root:$('arcade'),feel,portraits:stage.portraits,icons:miniIcons,sfx,quiet:()=>reducedControl.checked,getBest:bestFor,finish:miniFinish,leave:gardenHome});
    $('loadingCats').hidden=true;
    stage.reset(profiles.indexOf(catSelect.getSelected()),catSelect.getExpression());
    resize();
    $('start').textContent='お庭にもどる';$('start').disabled=false;
    $('catSelectBtn').disabled=false;
    route=garden.runs%6;if(garden.runs&&!garden.medals.every(v=>v===7)){route=(route+songs.length-1)%songs.length;route=suggestRoute()}if(garden.retryRoute>=0)route=garden.retryRoute;await runSpecial();if(state==='title'&&!location.hash.startsWith('#autoplay')&&location.hash!=='#x1-test')gardenHome();
    requestFrame();
    if(!testStage&&!readyStage)requestAnimationFrame(()=>requestAnimationFrame(request3D));
  }catch(e){showError(e)}
  function vectors(){const assert=(v,m)=>{if(!v)throw Error(m)};const legacy=legacyVectors();assert(legacy.startsWith('VECTORS PASS'),'legacy');const J=HidamariTiming.Judge;for(const [delta,expected] of [[-.11,2],[-.05001,2],[-.05,1],[.05,1],[.05001,2],[.11,2]]){const j=new J([1]);assert(j.tap(1+delta)===expected,'boundary')}let j=new J([1,2]);assert(j.tap(.8899)===0&&j.cursor===0,'early');const late=new J([1]);assert(late.tap(1.1101)===0&&late.miss===1,'late');j.tap(1);j.tap(1);j.tap(1.5);assert(j.perfect===1&&j.cursor===1,'duplicate rest');j.update(2.15);assert(j.miss===0,'grace');j.update(2.151);assert(j.miss===1,'miss');const fake={currentTime:0,getOutputTimestamp(){return {contextTime:1,performanceTime:1000}}};const c=new HidamariTiming.Clock(fake,{audioOffsetMs:10,inputOffsetMs:20});c.start(0);assert(Math.abs(c.songTime(1030)-1.02)<1e-7&&Math.abs(c.inputTime(1030)-1)<1e-7,'offset');for(const [n,rank] of [[95,'S'],[85,'A'],[70,'B'],[69,'C']])assert(HidamariScreens.rank({PERFECT:n,GOOD:0,MISS:100-n},100)===rank,'rank');selectedSong='hidamari-stroll';selectedDiff='hard';runSimulation(false,0);assert(marks.overflow===0,'dense_note_pool');return legacy}

  function shotClock(start) {
    const fake={get currentTime(){return (performance.now()-start)/1000},
      getOutputTimestamp(){return {contextTime:(performance.now()-start)/1000,performanceTime:performance.now()}}};
    clock=new HidamariTiming.Clock(fake);clock.start(0);
  }
  function runSimulation(allPerfect,latency){
    prepare();simulating=true;
    for(let i=0;i<times.length;i++){
      const t=times[i];
      frameTimes[1]=t-.1;drawLane();
      if(pattern.enabled[i]&&(allPerfect||i%11!==5)){
        const input=t+(allPerfect?0:i%7===3?.08:0);
        judge.pointerDown(1,input,marks.x[i],marks.band.y);
        judge.pointerUp(1);
        frameTimes[1]=input+latency;
        judge.update(input);
      }
      frameTimes[1]=t+.151;judge.update(t+.151);applyTimeFeedback();drawLane();
    }
    judge.finish();
    simulating=false;
    if(marks.overflow)throw Error('note_pool_overflow');
    return {perfect:judge.perfect,good:judge.good,miss:judge.miss,combo:maxCombo,sounds};
  }
  function installTestControls(){
    manualTest=true;
    let perf=performance.now();
    function start(song,difficulty){
      selectedSong=song;selectedDiff=difficulty;
      if(state==='results')screen.showSongs();
      $('title').hidden=$('catSelect').hidden=screens.hidden=true;
      playHud.hidden=false;state='play';simulating=true;
      countStart=countEnd=0;
      prepare();resize();
      shotClock(performance.now());
      perf=performance.now();
      clock.ctxAnchor=0;clock.perfAnchor=perf;
      frameDelta[0]=0;
      frame(perf);
      return pattern;
    }
    function step(t,dt=1/60){
      perf+=dt*1000;
      clock.ctxAnchor=t;clock.perfAnchor=perf;
      frame(perf);
      paintFever();
    }
    function input(t,x,y,key=''){
      const previousTime=clock.ctxAnchor,previousPerf=clock.perfAnchor,now=performance.now();
      clock.ctxAnchor=t;clock.perfAnchor=now;
      if(key){
        const event=new KeyboardEvent('keydown',{code:key,bubbles:true,cancelable:true});
        Object.defineProperty(event,'timeStamp',{value:now});
        dispatchEvent(event);
      }else{
        const event=new PointerEvent('pointerdown',{clientX:x,clientY:y,pointerId:5,
          pointerType:'touch',bubbles:true,cancelable:true});
        Object.defineProperty(event,'timeStamp',{value:now});
        playfield.dispatchEvent(event);
        dispatchEvent(new PointerEvent('pointerup',{pointerId:5}));
      }
      clock.ctxAnchor=previousTime;clock.perfAnchor=previousPerf;
    }
    window.__x1={start,step,input,stage,marks,cats:catSelect,charts,
      showCats:showCatSelect,results,paintScore,
      holdInputTime:t=>{clock.inputTime=()=>t},
      setInputOffset:ms=>{clock.inputOffsetMs=ms},
      onJudge:fn=>{testJudgements=fn},
      snapshot:()=>({combo,maxCombo,score:score(),scoreUnits:scoreBuffer[0],fever,feverStarted:feverTimes[0],feverUntil:feverTimes[1],state,
        perfect:judge.perfect,good:judge.good,miss:judge.miss,cursor:judge.cursor,total:times.length,results:judge.results})};
  }
  async function runSpecial(){
    const hash=location.hash;
    if(!/^#(?:x1-test|shot(?:-play|-cheer|-results)?|autoplay(?:-song|-a|-c|-rtt100|-twice)?)$/.test(hash))return;
    await ensureMarks();
    
    if(hash==='#x1-test'){installTestControls();return}
    if(hash==='#shot-play'||hash==='#shot'||hash==='#shot-cheer'||hash==='#shot-results'){
      window.__shotStage=stage;$('title').hidden=true;playHud.hidden=false;
      if(hash==='#shot-results'){runSimulation(true,0);results();return}
      prepare();simulating=true;
      const end=hash==='#shot-cheer'?times.length:12;
      for(let i=0;i<end;i++)if(pattern.enabled[i]){
        frameTimes[1]=times[i];judge.tap(times[i]);
      }
      simulating=false;
      const start=performance.now()-times[12]*1000+600;
      shotClock(hash==='#shot-cheer'?performance.now()-(currentLength-.95)*1000:start);state='play';
      return;
    }
    selectedSong=hash==='#autoplay-a'?'sun-step':hash==='#autoplay-c'?'nap-musicbox':'hidamari-stroll';
    $('title').hidden=true;
    const listeners=window.__listenerCount,pool=marks.effects.length;
    const all=hash==='#autoplay-song',baseline=runSimulation(all,0);
    if(hash==='#autoplay-twice'||hash==='#autoplay-rtt100'){
      const repeat=runSimulation(false,hash==='#autoplay-twice'?0:.1);
      if(JSON.stringify(repeat)!==JSON.stringify(baseline))throw Error('replay or latency');
    }
    stage.frame(1,.016,true,false,currentLength);
    const {perfect,good,miss}=baseline,total=perfect+good+miss;
    const counts={PERFECT:perfect,GOOD:good,MISS:miss};
    if(all){
      results();
      if(!screens.querySelector('.hs-ribbon')?.textContent.includes('ALL PERFECT'))throw Error('results_screen');
    }
    if(perfect+good!==baseline.sounds||stage.getDraw()>60||marks.effects.length!==pool||
        window.__listenerCount!==listeners||(!all&&(!perfect||!good||!miss))||
        (all&&!HidamariScreens.isAllPerfect(counts,total)))throw Error('assertion');
    $('selftest').textContent='SELFTEST PASS notes='+total+' perfect='+perfect+' good='+good+' miss='+miss+
      ' score='+score()+' maxCombo='+baseline.combo+' drawCalls='+stage.getDraw()+(all?' ALL PERFECT':'');
  }
}());

