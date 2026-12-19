(() => {
  'use strict';
  const root = document.querySelector('.game');
  const APP_ASSET_VERSION=document.querySelector('meta[name="asset-version"]')?.content||'';
  const homeVersion=document.querySelector('#titleMenu .home-version');
  if(homeVersion) homeVersion.textContent='ver '+document.querySelector('script[data-release]').dataset.release;
  // GR8: the export buttons start disabled (index.html) and are enabled once the shared version result is known (2 s at most),
  // so an export never carries a placeholder version.
  const setVersionLabel=version=>{window.studyAppVersion=version;document.querySelectorAll('.version-label').forEach(el=>el.textContent=`ver ${version}`)};
  const appVersionPromise=Promise.race([
    fetch('version.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(v=>v&&/^\d+\.\d+\.\d+$/.test(v.version)?v.version:'\u30fc').catch(()=>'\u30fc'),
    new Promise(resolve=>setTimeout(()=>resolve('\u30fc'),2000))
  ]).then(version=>{setVersionLabel(version);return version});
  appVersionPromise.finally(()=>{for(const id of ['exportProgressFromParent']){const button=document.getElementById(id);if(button)button.disabled=false}});
  const AUDIO_RESUME_TIMEOUT_MS=1200,AUDIO_RESUME_LEAD_SECONDS=.12,TICK_INTERVAL_MS=25;
  const TIMEOUT_FEEDBACK_MS=1800;
  const MATH_TIMING={questionBeats:16,choiceFallSeconds:6,choiceFallFraction:.75,runCycleBeats:2};
  let mode = 'spelling';
  let cfg = {beatStep:8,song:'sun-step',answerRevealMs:4600};
  const $ = id => document.getElementById(id);
  const legacyMigrationPromise=(()=>{
    const controller=new AbortController();let timeoutId=0;
    const request=fetch('legacy_proverb_ids.json',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error('legacy IDs unavailable');return r.json()}).then(rows=>window.StudyLegacyMigration.migrate(new Set(rows))).catch(()=>({ok:false}));
    const deadline=new Promise(resolve=>{timeoutId=window.setTimeout(()=>{controller.abort();resolve({ok:false})},2500)});
    return Promise.race([request,deadline]).then(result=>({ok:!!(result&&result.ok)})).finally(()=>window.clearTimeout(timeoutId))
      .then(result=>Promise.resolve(window.StudyProgress.recoverPending()).catch(()=>null).then(()=>result));
  })();
  const startScreen=$('startScreen'),resultScreen=$('resultScreen'),pauseScreen=$('pauseScreen'),pauseButton=$('pauseButton'),screenBackButton=$('screenBackButton'),retryRoundScreen=$('retryRoundScreen'),dayEndScreen=$('dayEndScreen'),rewardsScreen=$('rewardsScreen');
  const dyeNames={chaiiro:'ちゃいろ',chairo:'ちゃいろ',midori:'みどり',aka:'あか',ao:'あお',
    murasaki:'むらさき',kiiro:'きいろ',kon:'こん',kuro:'くろ',sakura:'さくら',mint:'ミント',coral:'コーラル',ice:'アイスブルー'};
  const dyePalette=levels=>Object.entries(levels).map(([id,level])=>({id,level,name:dyeNames[id],color:DressArt.tones[id]}));
  const REWARD_HOODIES=dyePalette(StudyProgress.HOODIE_UNLOCK_LEVEL);
  const REWARD_PANTS=dyePalette(StudyProgress.PANTS_UNLOCK_LEVEL);
  const hoodieTintEntries=[];
  const pantsTintEntries=[];
  const REWARD_ACCESSORIES=[{id:'none',name:'\u306a\u3057',stars:0},{id:'scarf',name:'\u30de\u30d5\u30e9\u30fc',stars:3},{id:'ribbon',name:'\u30ea\u30dc\u30f3',stars:8},{id:'star-badge',name:'\u307b\u3057\u306e \u30d0\u30c3\u30b8',stars:15},{id:'flower',name:'\u306f\u306a\u304b\u3056\u308a',stars:25}];
  let accessoryGroups=[];

  const REWARD_QUIZ_STAGES=[
    {id:'hall',level:1,name:'ひだまり ねこ講堂'},
    {id:'studio',level:6,name:'よるの クイズスタジオ'}
  ];
  let quizStageSelectBusy=false;
  let entranceBefore=0;
  let rewardsReturnScreen=null,dayEndReturnScreen=null,runXpBefore=null,runLevelBefore=null,retryXpBefore=null,retryLevelBefore=null;
  let badgesAtStart=new Set(),campusAtStart,prizesAtStart;
  let missionBonusBeforeRun=false,missionCelebratePending=false;
  const navSession=`${Date.now()}-${Math.random().toString(36).slice(2)}`;
  let navScreen='subjects',navDepth=0,navReturning=false,navResumePopPending=false,navRestoreStartBeforePause=false,navHistoryRestorePending=false,navIgnoreStaleForward=false,navSelectorGeneration=0;
  // The illustrated menus share the existing subject selector's history anchor.
  // A run can still return to its originating list by going back navDepth steps.
  let menu={page:'titleMenu',filter:'all',subject:''};
  function navState(screen,depth=navDepth){return {studyLabNav:true,menu,session:navSession,screen,depth,selectorGeneration:navSelectorGeneration}}
  function pushNav(screen){navDepth++;navScreen=screen;screenBackButton.hidden=screen==='subjects';root.classList.toggle('has-screen-back',screen!=='subjects');history.pushState(navState(screen),'')}
  history.replaceState(navState('subjects',0),'',location.pathname+location.search);
  const question=$('question'),answer=$('answer'),feedback=$('feedback'),answerReveal=$('answerReveal'),previousAnswer=$('previousAnswer'),previousAnswerText=$('previousAnswerText'),audioNotice=$('audioNotice'),panel=document.querySelector('.panel'),timeoutBadge=$('timeoutBadge');
  const progress=$('progress'),scoreEl=$('score'),comboEl=$('combo');
  const timeBarFill=document.querySelector('.time-bar-fill');
  const choiceButtons=[...document.querySelectorAll('.choice')];
  const choiceHintButton=$('choiceHintButton');
  const pairAdvice=$('pairAdvice');
  pairAdvice.addEventListener('keydown',event=>event.stopPropagation());
  const opts={...window.ModeLabMath.defaults,chartId:cfg.song};
  let renderer,scene,camera,mixer,cat,actions={},runAction,runActionName='idle',source,output,audioContext,audioStatus='not-started',preparingAudioContext=null,lastDiscardedAudioState='none',silentRun=false;
  const activeSfxOscillators=[];
  const soundPrefs={bgm:true,effects:true};
  const soundButtons=[];
  for(const k of Object.keys(soundPrefs)){
    try{soundPrefs[k]=localStorage.getItem('hidamari.audio.'+k)!=='off'}catch{}
  }
  function syncSounds(){
    for(const {button,key,label} of soundButtons){
      button.textContent=label+(soundPrefs[key]?' ON':' OFF');
      button.setAttribute('aria-pressed',String(soundPrefs[key]));
    }
    if(output?.gates)for(const [key,gate] of Object.entries(output.gates))gate.gain.value=Number(soundPrefs[key]);
  }
  function soundPanel(){
    const box=document.createElement('div');box.className='sound-prefs';
    for(const [key,label] of [['bgm','BGM'],['effects','効果音']]){
      const button=document.createElement('button');button.type='button';
      button.onclick=()=>{
        soundPrefs[key]=!soundPrefs[key];
        try{localStorage.setItem('hidamari.audio.'+key,soundPrefs[key]?'on':'off')}catch{}
        syncSounds();
        if(key==='bgm'&&soundPrefs.bgm&&output&&!source)void attachBackingTrack(output);
      };
      soundButtons.push({button,key,label});box.append(button);
    }
    syncSounds();return box;
  }
  document.getElementById('startButton').after(soundPanel());
  document.getElementById('pauseTitle').after(soundPanel());
  const optionSounds=soundPanel();
  document.getElementById('subjectList').before(optionSounds);
  const activeCountdownOscillators=[];
  const countdownCueBeats=[];
  const countdownCueSeconds=[];
  const COUNTDOWN={seconds:[3,2,1],frequency:880,lastFrequency:1175,duration:.055,gain:.075,beatMargin:.24};
  const actionCleanupTimers=new Map();
  const SMALL_CHEER={durationMs:480,liftPx:10,peakAt:.4};
  let smallCheerAnimation=null,smallCheerPending=0;
  let items=[],shortPackItems=[],chart,wordPool=[],runItems=[],currentWord=null,currentPackItem=null,packData=null,selectedPack=null,subjectIndex=null,subjectIndexPromise=null,selectionAbort=null,selectionSerial=0,migrationReady=false;
  let subjectCatalog=null,subjectReturnPosition=null,renderedSearchQuery='';
  let visibleChoiceValues=[];
  let visibleChoiceDisplays=[];
  let allocationProbeTarget='',allocationProbeSink=[];
  let score=0,combo=0,bestCombo=0,answered=0,wrong=0,questionIndex=-1,usedWords=0;
  let currentCorrect=-1,activeQuestion=false,wordHadError=false,wordCounted=false;
  const spellingMisses=[];
  let speedGain=0,questionStep=cfg.beatStep,questionLimit=0;
  let singlePackReviewIds=new Set();
  let singlePackCheckIds=new Set();
  let questionHintUsed=false,hintEliminatedIndex=-1;
  let songStart=0,songResumeAt=0,songResumeBeat=0,lastBeat=0,answerDeadline=0,wordSlotStart=0;
  let studyPace='rhythm',jikkuriHold=false,jikkuriHoldBeat=0,jikkuriHoldGen=0,jikkuriResuming=false,jikkuriAudioPromise=Promise.resolve(true),paceCategory='regular';
  let jikkuriReview=null;
  const jikkuriNextButton=document.createElement('button');
  jikkuriNextButton.type='button';
  jikkuriNextButton.className='jikkuri-next';
  jikkuriNextButton.hidden=true;
  jikkuriNextButton.addEventListener('click',()=>{
    if(root.dataset.state==='playing'&&jikkuriReview)jikkuriReview.until=0;
  });
  root.querySelector('.choices').append(jikkuriNextButton);
  let countdownRedBeat=null,countdownYellowBeat=null,countdownCueDeadline=-1;
  let timer=0,finishTimer=0,barResumeTimer=0,frame=0,lastFrame=0,drawCount=0,renderCalls=0,tickCalls=0,lastProgress=-1,renderActive=false,idleSettleTimer=0;
  let pendingItemAttempts=[],itemAttemptFlushTimer=0,itemAttemptFlushPromise=null;
  // GR8 r2: runToken names the song being played (id), the records generation it started on (gen) and numbers its answers (seq);
  // each answer is also written to its own journal key (r4). storageNearlyFull/failedRetries drive the notes.
  let runToken=null,storageNearlyFull=false,failedRetries=0;
  let finishCheerSerial=0,finishCheerTimer=0,finishCheerPending=false,finishCheerCompletions=0;
  const answerReveals=[];
  const timedOutQuestions=[];
  const runMissedItemIds=[];
  const runMistakes=new Map();
  let retryQueue=[],retryQueueIndex=0,retryCorrectCount=0,retryAnswerActive=false,retryAdvanceTimer=0,probeRetryAttemptsQueued=0;
  let feedbackUntil=0;
  let shownCombo=0;
  const unlockedThisRun=new Set();
  let roomCatImageKey='',roomCatImageData='';
  let catRoomMount=null,illustratedRoom=true;
  let roomCaptureFrame=0;
  let initialRoomLevel=readExperienceTotal().level;
  function ensureCatRoom(){
    if(catRoomMount)return catRoomMount;
    const host=$('catRoomArt');
    if(!host||!window.CatRoom)return null;
    catRoomMount=window.CatRoom.mount(host);
    catRoomMount.setLevel(initialRoomLevel,false);
    host.addEventListener('click',event=>{
      if(!event.target.closest('.cr-room-cat-image,.cr-room-cat'))return;
      const buttons=[...$('roomPoses').querySelectorAll('button:enabled')];
      buttons[(buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true')+1)%buttons.length]?.click();
      bounceRoomCat();
    });
    host.addEventListener('keydown',event=>{if((event.key==='Enter'||event.key===' ')&&event.target.closest('.cr-room-cat')){event.preventDefault();bounceRoomCat()}});
    return catRoomMount;
  }
  function roomCatAppearanceKey(){return `${root.dataset.modelReady||'pending'}:${readEquippedHoodieId()}:${readEquippedPantsId()}:${readEquippedAccessoryId()}`}
  function scheduleRoomCatCapture(){
    if(roomCaptureFrame)cancelAnimationFrame(roomCaptureFrame);
    roomCaptureFrame=requestAnimationFrame(()=>{roomCaptureFrame=0;if(!$('catRoomScreen').hidden)captureRoomCat()});
  }
  function captureRoomCat(){
    if(illustratedRoom||$('catRoomArt').dataset.look!=='cat')return false;
    if(!renderer||!scene||!camera||!cat||root.dataset.modelReady!=='1')return false;
    ensureCatRoom();
    const image=document.querySelector('#catRoomArt .cr-room-cat-image'),fallback=document.querySelector('#catRoomScreen .cr-room-cat');
    if(!image||!fallback)return false;
    const key=roomCatAppearanceKey();
    if(roomCatImageData&&key===roomCatImageKey){image.setAttribute('href',roomCatImageData);image.style.display='';fallback.style.display='none';return true}
    const aspect=camera.aspect,previousTarget=renderer.getRenderTarget();
    const position=camera.position.clone(),quaternion=camera.quaternion.clone();
    let target=null;
    try{
      target=new THREE.WebGLRenderTarget(424,592,{format:THREE.RGBAFormat,type:THREE.UnsignedByteType,depthBuffer:true,stencilBuffer:false});
      camera.aspect=424/592;camera.position.set(0,1.32,4.1);camera.lookAt(0,.78,0);camera.updateProjectionMatrix();
      scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
      renderer.setRenderTarget(target);
      renderer.render(scene,camera);drawCount++;
      const pixels=new Uint8Array(424*592*4);
      renderer.readRenderTargetPixels(target,0,0,424,592,pixels);
      let visiblePixel=false;for(let i=3;i<pixels.length;i+=4){if(pixels[i]>0){visiblePixel=true;break}}
      if(!visiblePixel)throw Error('room cat snapshot has no rendered pixels');
      const exportCanvas=document.createElement('canvas');exportCanvas.width=424;exportCanvas.height=592;
      const context=exportCanvas.getContext('2d'),frame=context.createImageData(424,592);
      for(let y=0;y<592;y++)frame.data.set(pixels.subarray((591-y)*424*4,(592-y)*424*4),y*424*4);
      context.putImageData(frame,0,0);
      const data=exportCanvas.toDataURL('image/png');
      if(!data||data.length<1000)throw Error('room cat snapshot is empty');
      roomCatImageData=data;roomCatImageKey=key;image.setAttribute('href',data);image.style.display='';fallback.style.display='none';
      return true;
    }catch(_){roomCatImageData='';roomCatImageKey='';image.removeAttribute('href');image.style.display='none';fallback.style.display='';return false}
    finally{
      renderer.setRenderTarget(previousTarget);if(target)target.dispose();
      camera.position.copy(position);camera.quaternion.copy(quaternion);camera.aspect=aspect;camera.updateProjectionMatrix();
    }
  }
  function countDailyStudyDays(read=progressRead){
    const daily=read&&read.ok&&read.state&&read.state.daily;
    return daily&&typeof daily==='object'&&!Array.isArray(daily)?Object.keys(daily).length:0;
  }
  function renderCatRoom(){
    const days=countDailyStudyDays(window.StudyProgress.read());
    setText($('catRoomDays'),`\u5b66\u3093\u3060\u65e5\u6570 ${days}\u65e5`);
    const view=readExperienceTotal();
    const mounted=ensureCatRoom();
    const look=window.StudyProgress.readRoomLook(window.StudyProgress.read().state);
    mounted?.setLevel(view.level,true,look,illustratedRoom);
    const roomState=StudyProgress.read().state, who=StudyProgress.readWardrobe(roomState).character;
    const key=CatRoom.poseKey(who,roomState);
    const options=CatRoom.poses,bar=$('roomPoses');
    let chosen=CatRoom.readPose(who,roomState);
    if(!options.some(p=>p.id===chosen&&p.level<=view.level))chosen='stand';
    bar.replaceChildren();
    const select=id=>{
      mounted?.setPose(id);
      for(const b of bar.children)b.setAttribute('aria-pressed',String(b.dataset.pose===id));
    };
    for(const p of options){
      const b=document.createElement('button');b.type='button';b.dataset.pose=p.id;b.disabled=p.level>view.level;
      b.textContent=p.name+(b.disabled?' Lv.'+p.level:'');
      b.onclick=()=>{select(p.id);try{localStorage.setItem(key,p.id)}catch{}};
      bar.append(b);
    }
    select(chosen);
    setText($('roomStyle'),illustratedRoom?'家具と着せ替えを見る':'イラストの部屋へ');
    $('catRoomArt').dataset.look=look;
    addStamp($('catRoomTitle'),new Date().getHours()>=21?'sleep':'cocoa');
    setText($('catRoomBackButton'), menu.page==='modeMenu'?'ホームへ もどる':'教科選択へ もどる');
    window.CatRoom?.renderNext($('catRoomNext'),view.level,illustratedRoom);
    Campus.room(StudyProgress.read().state,illustratedRoom);
    Town.refresh(StudyProgress.read().state);
    scheduleRoomCatCapture();
  }
  function roomUnlockMessage(items){
    const names=items.map(item=>item.name);
    const label=names.length>1?`${names[0]} \u307b\u304b${names.length-1}\u3064`:names[0];
    return `\u3078\u3084\u306b ${label} \u304c \u3075\u3048\u305f\u3088`;
  }
  const PROVERB_PACK_ID='proverb.ja.current';
  let bookReturnScreen=null,bookSerial=0,bookAbort=null,bookItems=[],bookPackId='',bookDetailItem=null,bookTotalCount=0;
  let starting=false,ended=false,startSerial=0,startAbort=null;
  let pauseBeat=0,pauseStartedAt=0,pauseSerial=0,pauseResumePending=false,pauseAudioViolated=false,pauseResumeExpectedSerial=-1,pauseAudioPromise=Promise.resolve(true);
  let activeRunIdentity=null;
  let progressRead=window.StudyProgress.read(),latestRecord=null,lastSaveStatus=null,resultSavePromise=null,starsBeforeRun=0,totalStarsBeforeRun=0;
  let completedEntrancePackIds=new Set();
  let progressStorageRefreshTimer=0,pendingProgressStorageRefresh=false;
  let modelTextureStats={count:0,baseBytes:0,withMipmapsBytes:0};

  const $canvas=$('catCanvas');
  const textureProperties=['map','normalMap','roughnessMap','metalnessMap','emissiveMap','aoMap','alphaMap','lightMap','bumpMap','displacementMap','envMap'];
  function setText(el,value){const next=String(value);if(el.textContent!==next)el.textContent=next}
  const NAME_ROWS=['あいうえお','かきくけこ','さしすせそ','たちつてと','なにぬねの','はひふへほ','まみむめも','や　ゆ　よ','らりるれろ','わ　を　ん'];
  const SMALL_KANA={あ:'ぁ',い:'ぃ',う:'ぅ',え:'ぇ',お:'ぉ',つ:'っ',や:'ゃ',ゆ:'ゅ',よ:'ょ'};
  const VOICED_KANA={う:'ゔ',か:'が',き:'ぎ',く:'ぐ',け:'げ',こ:'ご',さ:'ざ',し:'じ',す:'ず',せ:'ぜ',そ:'ぞ',た:'だ',ち:'ぢ',つ:'づ',て:'で',と:'ど',は:'ば',ひ:'び',ふ:'ぶ',へ:'べ',ほ:'ぼ'};
  const SEMI_VOICED_KANA={は:'ぱ',ひ:'ぴ',ふ:'ぷ',へ:'ぺ',ほ:'ぽ'};
  let nameDraft='';
  let preserveImportedPreviousOnName=false;
  let kanaBoardBuilt=false;
  function renderNameDraft(){setText($('namePreview'),nameDraft||'　');$('nameError').hidden=true}
  function buildKanaBoard(){
    if(kanaBoardBuilt)return;kanaBoardBuilt=true;
    const board=$('kanaBoard');
    for(const row of NAME_ROWS)for(const char of Array.from(row)){
      if(char==='　')continue;
      const button=document.createElement('button');button.type='button';button.className='kana-key';button.textContent=char;button.setAttribute('aria-label',char);
      button.addEventListener('click',()=>{if(Array.from(nameDraft).length>=8)return;nameDraft+=char;renderNameDraft()});board.append(button);
    }
    const tools=[...document.querySelectorAll('[data-kana-tool]')];
    for(const button of tools)button.addEventListener('click',()=>{
      const chars=Array.from(nameDraft),last=chars.pop(),kind=button.dataset.kanaTool;
      if(kind==='delete'){if(last!==undefined)nameDraft=chars.join('');renderNameDraft();return}
      if(kind==='long'){if(Array.from(nameDraft).length<8)nameDraft+='ー';renderNameDraft();return}
      if(last===undefined)return;
      const map=kind==='dakuten'?VOICED_KANA:kind==='handakuten'?SEMI_VOICED_KANA:kind==='small'?SMALL_KANA:null;
      if(map&&map[last])chars.push(map[last]);else chars.push(last);
      nameDraft=chars.join('');renderNameDraft();
    });
  }
  // GR8: nameExpectedAtOpen is the saved name when the name screen opened; a save that finds another name (another tab imported or
  // renamed meanwhile) is refused instead of overwriting. sessionOnlyName lets a child play on a device that cannot save at all.
  let nameExpectedAtOpen=null,nameGenAtOpen=null,sessionOnlyName='',nameSaving=false;
  function storedProfileName(){const profile=progressRead.ok&&progressRead.state.profile;return profile&&window.StudyProgress.isValidName(profile.name)?profile.name:null}
  function refreshProfile(){
    const name=storedProfileName()||sessionOnlyName;
    setText($('welcomeName'),name||'未登録');
    setText($('editPlayerName'),name?'名前を変更':'名前を登録');
  }
  function showNameGate(){
    $('nameScreen').classList.remove('editing-name');
    setText($('nameHeading'),'なまえを いれてね');
    const name=storedProfileName()||sessionOnlyName;
    if(name){
      setText($('welcomeName'),`${name}さん、おかえり`);$('nameScreen').hidden=true;return;
    }
    if(nameEditorReturn==='parents'){cancelParentDashboardRender();$('parentScreen').hidden=true;}
    nameExpectedAtOpen=null;nameGenAtOpen=window.StudyProgress.currentGen();$('nameCancel').hidden=true;
    $('subjectScreen').hidden=true;nameDraft='';renderNameDraft();$('nameConfirm').hidden=true;$('kanaInputArea').hidden=false;$('nameSubmit').hidden=false;document.querySelector('.name-card').scrollTop=0;document.querySelector('.kana-input-area').scrollTop=0;
    $('nameScreen').hidden=false;buildKanaBoard();
  }
  // r3: the temporary name belongs to the records it was entered on (sessionNameGen); if another tab swapped the records in, it is
  // not written into them.
  let sessionNameSaving=false,sessionNameGen=null,sessionNameStale=false;
  function maybeSaveSessionName(){
    if(!sessionOnlyName||sessionNameSaving||sessionNameStale)return;
    const name=sessionOnlyName;sessionNameSaving=true;
    Promise.resolve(window.StudyProgress.setProfileName(name,{expectedName:null,...(sessionNameGen===null?{}:{expectedGen:sessionNameGen})})).catch(()=>({ok:false})).then(result=>{
      sessionNameSaving=false;
      if(result&&result.ok&&sessionOnlyName===name){sessionOnlyName='';progressRead=window.StudyProgress.read();setText($('welcomeName'),`${name}さん、おかえり`);renderSubjectStorageNote()}
      else if(result&&result.reason==='changed'&&sessionOnlyName===name){sessionNameStale=true;progressRead=window.StudyProgress.read();const stored=storedProfileName();if(stored){sessionOnlyName='';setText($('welcomeName'),`${stored}さん、おかえり`)}renderSubjectStorageNote()}
    });
  }
  function closeNameScreen(){
    if(navScreen==='name'&&nameEditorReturn!=='subjects'){history.back();return}
    if(nameEditorReturn==='parents'&&navScreen==='subjects'){$('nameScreen').hidden=true;return}
    $('nameScreen').hidden=true;
    if(nameEditorReturn==='parents'){$('subjectScreen').hidden=true;$('parentScreen').hidden=false;void renderParentDashboard()}else{$('parentScreen').hidden=true;$('subjectScreen').hidden=false}
  }
  function acceptName(){
    if(nameSaving)return;
    const name=nameDraft;nameSaving=true;$('nameAccept').disabled=true;
    const save=window.StudyProgress.setProfileName(name,{preservePrevious:preserveImportedPreviousOnName,expectedName:nameExpectedAtOpen,...(nameGenAtOpen===null?{}:{expectedGen:nameGenAtOpen})});
    Promise.resolve(save).catch(()=>({ok:false})).then(result=>{
      nameSaving=false;$('nameAccept').disabled=false;
      if(result&&result.ok){preserveImportedPreviousOnName=false;sessionOnlyName='';progressRead=window.StudyProgress.read();const savedName=storedProfileName()||name;setText($('welcomeName'),`${savedName}さん、おかえり`);if(menu.page==='options')refreshProfile();renderSubjectStorageNote();closeNameScreen();return}
      if(result&&result.reason==='changed'){
        progressRead=window.StudyProgress.read();const stored=storedProfileName();$('nameScreen').hidden=true;$('parentScreen').hidden=true;nameEditorReturn='subjects';
        if(stored)setText($('welcomeName'),`${stored}\u3055\u3093\u3001\u304a\u304b\u3048\u308a`);
        recordChangedNotice=true;returnToSubjects();
        if(!stored){nameExpectedAtOpen=null;nameGenAtOpen=window.StudyProgress.currentGen();showNameGate()}
        return
      }
      // First start on a device that cannot save at all: play under this name for now, and say that nothing is kept.
      if(nameEditorReturn==='subjects'&&!storedProfileName()&&(!result||result.reason!=='name')){
        sessionOnlyName=name;sessionNameGen=nameGenAtOpen!==null?nameGenAtOpen:window.StudyProgress.currentGen();sessionNameStale=false;setText($('welcomeName'),`${name}さん、こんにちは`);renderSubjectStorageNote();closeNameScreen();return
      }
      setText($('nameError'),'なまえを ほぞんできませんでした。もういちど おしてね。');$('nameError').hidden=false;
    });
  }
  $('nameCancel').addEventListener('click',()=>{if(!nameSaving)closeNameScreen()});
  $('nameSubmit').addEventListener('click',()=>{
    if(!window.StudyProgress.isValidName(nameDraft)){setText($('nameError'),'ひらがな 2〜8もじで いれてね');$('nameError').hidden=false;document.querySelector('.name-card').scrollTop=0;return}
    setText($('nameConfirmText'),`${nameDraft}さん`);$('kanaInputArea').hidden=true;$('nameSubmit').hidden=true;$('nameError').hidden=true;$('nameConfirm').hidden=false;document.querySelector('.name-card').scrollTop=0;
  });
  $('nameEdit').addEventListener('click',()=>{$('nameConfirm').hidden=true;$('kanaInputArea').hidden=false;$('nameSubmit').hidden=false;document.querySelector('.kana-input-area').scrollTop=0});
  $('nameAccept').addEventListener('click',acceptName);
  function setParentMessage(message){if($('parentToolsMessage'))setText($('parentToolsMessage'),message);if($('parentScreenMessage'))setText($('parentScreenMessage'),message)}
  const transferSnapshots=new WeakMap();
  let transferQueue=Promise.resolve();
  function transferError(code,message){return Object.assign(new Error(message),{code})}
  function transferChanged(){return transferError('changed','別の画面で記録が変わりました。もう一度確認してください。')}
  function transferSnapshot(){
    return {raw:localStorage.getItem(StudyProgress.STORAGE_KEY),backup:localStorage.getItem(StudyProgress.BEFORE_IMPORT_KEY),catalog:localStorage.getItem(LONG_RECORD_CATALOG_KEY)};
  }
  function sameTransferSnapshot(a,b){return a.raw===b.raw&&a.backup===b.backup&&a.catalog===b.catalog}
  function rememberTransferSnapshot(data,snapshot=transferSnapshot()){
    transferSnapshots.set(data,{snapshot,gen:StudyProgress.currentGen()});
    return data;
  }
  async function readTransferData(allowEmpty=false){
    await legacyMigrationPromise;
    const version=await appVersionPromise;
    const current=StudyProgress.read();
    if(!current.ok)throw transferError('storage','この端末の成績を読み込めませんでした。');
    if(!current.exists&&!allowEmpty)return null;
    const snapshot=transferSnapshot();
    const {roomAlbumId,roomPoses,...records}=current.state;
    const longQuestionCatalog=readLongQuestionCatalog();
    const roomArchive=await RoomArchive.exportRoom(current.state);
    if(!roomArchive)return null;
    if(!sameTransferSnapshot(snapshot,transferSnapshot()))throw transferChanged();
    return rememberTransferSnapshot({...records,anonymousId:getAnonymousId(),appVersion:version,longQuestionCatalog,roomArchive},snapshot);
  }
  function prepareTransferData(data){
    try{
      if(!data||typeof data!=='object'||Array.isArray(data))throw new Error();
      const {longQuestionCatalog,...records}=data;
      const catalog=normalizeLongQuestionCatalog(longQuestionCatalog);
      if(longQuestionCatalog!==undefined&&!catalog)throw new Error();
      const includesRoom=records.roomArchive!==undefined;
      const portraits=RoomArchive.prepareRoom(records);
      const raw=JSON.stringify(records);
      if(!StudyProgress.isValidImportRaw(raw))throw new Error();
      return {raw,album:records.roomAlbumId,catalog,includesRoom,portraits};
    }catch(_){throw transferError('invalid','このファイルは読み込めません。成績は変わっていません。')}
  }
  function verifyTransferExpected(expected){
    const now=transferSnapshot();
    if(expected===null){
      if(now.raw!==null)throw transferChanged();
      return StudyProgress.currentGen();
    }
    const saved=transferSnapshots.get(expected);
    if(!saved||!sameTransferSnapshot(saved.snapshot,now))throw transferChanged();
    return saved.gen;
  }
  function withTransferLock(task){
    if(navigator.locks?.request)return navigator.locks.request('hidamari.study.transfer.v1',task);
    const next=transferQueue.then(task,task);
    transferQueue=next.catch(()=>{});
    return next;
  }
  function setTransferStorage(key,raw){
    if(raw===null)localStorage.removeItem(key);else localStorage.setItem(key,raw);
  }
  function applyPreparedTransfer(prepared,expected){
    return withTransferLock(async()=>{
      const expectedGen=verifyTransferExpected(expected);
      const {raw,album,catalog,portraits}=prepared;
      let discard;
      try{discard=await RoomArchive.stageRoom(album,portraits)}
      catch{throw transferError('portrait','ギャラリーの画像を読み込めません。画像と端末の空き容量を確認してください。今の記録は変わっていません。')}
      try{
        verifyTransferExpected(expected);
        const oldCatalog=localStorage.getItem(LONG_RECORD_CATALOG_KEY);
        const oldBackup=localStorage.getItem(LONG_RECORD_BACKUP_KEY);
        const newCatalog=catalog&&Object.keys(catalog).length?JSON.stringify(catalog):null;
        let result;
        try{
          localStorage.setItem(LONG_RECORD_BACKUP_KEY,JSON.stringify({exists:oldCatalog!==null,raw:oldCatalog}));
          setTransferStorage(LONG_RECORD_CATALOG_KEY,newCatalog);
          result=await StudyProgress.importRaw(raw,{expectedGen});
        }catch(_){result={ok:false,reason:'storage'}}
        if(result.ok||result.uncertain)discard=null;
        if(!result.ok){
          if(result.uncertain)throw transferError('uncertain','読み込めたかどうか たしかめられませんでした。ページを開きなおして、成績を たしかめてください。');
          try{setTransferStorage(LONG_RECORD_CATALOG_KEY,oldCatalog);setTransferStorage(LONG_RECORD_BACKUP_KEY,oldBackup)}catch(_){}
          if(result.reason==='changed')throw transferChanged();
          throw transferError(result.reason,result.reason==='storage-full'
            ?'この端末の保存場所がいっぱいで、読み込めませんでした。今の成績は残っています。'
            :'成績を読み込めませんでした。今の成績は残っています。');
        }
        if(!result.backupSaved)try{localStorage.removeItem(LONG_RECORD_BACKUP_KEY)}catch(_){}
        return result;
      }finally{if(discard)await discard().catch(()=>{})}
    });
  }
  function undoTransfer(expected){
    return withTransferLock(async()=>{
      const expectedGen=verifyTransferExpected(expected);
      const result=await StudyProgress.restoreBeforeImport({expectedGen});
      if(!result.ok){
        if(result.reason==='changed')throw transferChanged();
        throw transferError(result.reason,result.reason==='storage-full'
          ?'この端末の保存場所がいっぱいで、戻せませんでした。今の記録は変わっていません。'
          :'戻せませんでした。今の記録は変わっていません。');
      }
      restoreLongQuestionCatalogBackup();
      return true;
    });
  }
  window.StudyTransfer=Object.freeze({
    read:()=>readTransferData(),
    validate(data){try{prepareTransferData(data);return true}catch(_){return false}},
    summary(data){
      if(!data)return '保存された学習記録はありません。';
      const name=StudyProgress.isValidName(data.profile?.name)?data.profile.name:'名前なし';
      return name+' · レベル '+StudyProgress.experienceLevelView(data.experienceTotal).level;
    },
    async apply(data,expected){await applyPreparedTransfer(prepareTransferData(data),expected);return true},
    undo:undoTransfer,
    hasUndo:()=>StudyProgress.hasBeforeImport()
  });
  $('exportProgressFromParent').addEventListener('click',async()=>{
    try{
      const data=await readTransferData(true);
      if(!data)return;
      const {roomArchive}=data;
      const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');
      const day=new Date(),stamp=[day.getFullYear(),String(day.getMonth()+1).padStart(2,'0'),String(day.getDate()).padStart(2,'0')].join('');
      link.href=url;link.download='neko-study-kiroku-'+stamp+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
      setParentMessage(roomArchive.omitted?'成績とポーズを書き出しました。画像は含まれていません。':'成績とポーズ、ギャラリーの画像'+roomArchive.portraits.length+'枚を書き出しました。');
    }catch(error){setParentMessage(error.code?error.message:'ファイルを作れませんでした。')}
  });
  $('importProgressFromParent').addEventListener('click',()=>$('importProgressFile').click());
  $('importProgressFile').addEventListener('change',async event=>{
    const file=event.target.files&&event.target.files[0];event.target.value='';if(!file)return;
    try{
      const expected=rememberTransferSnapshot({});
      const prepared=prepareTransferData(JSON.parse(await file.text()));
      const roomNote=prepared.includesRoom?'ポーズと画像'+prepared.portraits.length+'枚を読み込みます。':'ポーズと画像が含まれないため、初期状態で始まります。';
      if(!window.confirm('今の記録を入れ替えますか？ '+roomNote))return;
      const result=await applyPreparedTransfer(prepared,expected);
      refreshAfterTransfer(true);
      setParentMessage(result.backupSaved?'成績を読み込みました。まちがえたときは「読み込む前の記録に戻す」で戻せます。':'成績を読み込みました。');
    }catch(error){setParentMessage(error.code?error.message:'このファイルは読み込めません。成績は変わっていません。');refreshRestoreButtons()}
  });
  function refreshRestoreButtons(){$('restoreBeforeImportFromParent').hidden=!StudyProgress.hasBeforeImport()}
  function refreshAfterTransfer(imported){
    sessionOnlyName='';
    const returnToParents=!$('parentScreen').hidden;
    progressRead=StudyProgress.read();parentGenAtOpen=StudyProgress.currentGen();refreshSubjectBadges();
    nameEditorReturn=returnToParents?'parents':'subjects';preserveImportedPreviousOnName=imported&&!storedProfileName();
    if(returnToParents&&!storedProfileName())cancelParentDashboardRender();
    showNameGate();
    if(!$('parentScreen').hidden)void renderParentDashboard();
    refreshRestoreButtons();syncHoodieAppearance();syncPantsAppearance();syncAccessoryAppearance();
  }
  async function restoreBeforeImportClicked(){
    try{
      const expected=rememberTransferSnapshot({});
      if(!window.confirm('読み込む前の記録に戻しますか？ いまの記録は、ひとつ前の控えに残ります。'))return;
      await undoTransfer(expected);
      refreshAfterTransfer(false);
      setParentMessage('読み込む前の記録に戻しました。');
    }catch(error){
      setParentMessage(error.code?error.message:'戻せませんでした。今の記録は変わっていません。');
      refreshRestoreButtons();
      if(error.code==='changed')refreshProgressAfterStorage();
    }
  }
  $('restoreBeforeImportFromParent').addEventListener('click',()=>void restoreBeforeImportClicked());
  function getAnonymousId(){
    const key='neko-study.anonymous-id';let id='';
    try{id=localStorage.getItem(key)||'';if(!/^[a-f0-9-]{32,36}$/i.test(id)){id=crypto.randomUUID?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');localStorage.setItem(key,id)}}catch(_){id='unavailable'}return id;
  }
  let nameEditorReturn='subjects';
  function openNameEditor(fromSettings=false){
    if(nameSaving)return;
    if(fromSettings){
      if(menu.page!=='options'||navScreen!=='subjects'||$('subjectScreen').hidden)return;
      $('subjectScreen').hidden=true;
    }else{
      if($('parentScreen').hidden)return;
      cancelParentDashboardRender();
      $('parentScreen').hidden=true;
    }
    progressRead=window.StudyProgress.read();
    nameEditorReturn=fromSettings?'options':'parents';
    nameExpectedAtOpen=storedProfileName();
    nameGenAtOpen=window.StudyProgress.currentGen();
    nameDraft=nameExpectedAtOpen||sessionOnlyName||'';
    setText($('nameHeading'),nameDraft?'名前を変更':'名前を登録');
    $('nameScreen').classList.add('editing-name');
    $('nameCancel').hidden=false;
    renderNameDraft();
    $('nameConfirm').hidden=true;
    $('kanaInputArea').hidden=false;
    $('nameSubmit').hidden=false;
    $('nameScreen').hidden=false;
    pushNav('name');
    screenBackButton.hidden=true;
    root.classList.remove('has-screen-back');
    buildKanaBoard();
    $('kanaInputArea').scrollTop=0;
    $('kanaBoard').scrollTop=0;
  }
  $('editPlayerName').addEventListener('click',()=>openNameEditor(true));
  function localDay(date){return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`}
  function pct(correct,total){return total?`${Math.round(correct/total*100)}%`:'\u2014'}
  let parentDashboardRenderId=0,parentDashboardAbort=null;
  const analysisPackCache=new Map();
  async function fetchAnalysisCatalog(index,neededIds,signal,concurrency=3){
    const wanted=new Set(neededIds||[]),entries=(index||[]).filter(entry=>entry.file&&(entry.mode==='legacy'
      ? (entry.file==='books/study_en_spelling/problems.json'&&Array.from(wanted).some(id=>id.startsWith('word:')))||(entry.file==='books/study_math100/problems.json'&&Array.from(wanted).some(id=>id.startsWith('math100:')))
      : Array.from(wanted).some(id=>id.startsWith(`${entry.file.replace(/\.json$/,'')}-`))));
    const catalog={},missing='もんだいを よみこめなかったよ';let cursor=0;
    async function worker(){while(cursor<entries.length){const entry=entries[cursor++],key=`${entry.file}?${entry.v||''}`;let data=analysisPackCache.get(key);
      const legacy=entry.mode==='legacy',matches=id=>legacy?(entry.file==='books/study_en_spelling/problems.json'?id.startsWith('word:'):id.startsWith('math100:')):id.startsWith(`${entry.file.replace(/\.json$/,'')}-`);
      try{if(!data){const response=await fetch(`${legacy?'':'packs/'}${entry.file}?v=${encodeURIComponent(entry.v||'')}`,{signal});if(!response.ok)throw new Error(`pack fetch failed: ${entry.file}`);data=await response.json();if(!data||!Array.isArray(data.items))throw new Error(`pack JSON invalid: ${entry.file}`);analysisPackCache.set(key,data);while(analysisPackCache.size>4)analysisPackCache.delete(analysisPackCache.keys().next().value)}
        const found=new Set();
        for(const item of data.items)if(item?.id&&wanted.has(item.id)){found.add(item.id);const answerChoice=item.choices?.find(choice=>String(choice?.value)===String(item.answer));catalog[item.id]={prompt:item.prompt||item.question||'',answer:legacy&&entry.file==='books/study_en_spelling/problems.json'?String(item.answer??'—'):answerChoice?.display||String(item.answer??item.correctAnswer??'—')}}
        for(const id of wanted)if(matches(id)&&!found.has(id))catalog[id]={prompt:'',answer:'—'};
      }catch(error){if(error.name==='AbortError')throw error;for(const id of wanted)if(matches(id))catalog[id]={prompt:missing,answer:'—',missing:true}}
    }}
    await Promise.all(Array.from({length:Math.min(Math.max(1,concurrency),entries.length)},worker));
    try{
      const variants=JSON.parse(localStorage.getItem(LONG_RECORD_CATALOG_KEY)||'{}');
      for(const id of wanted){const variant=variants?.[id];if(variant&&typeof variant.prompt==='string'&&typeof variant.answer==='string')catalog[id]={prompt:variant.prompt,answer:variant.answer,explanation:typeof variant.explanation==='string'?variant.explanation:'',longVersion:true}}
    }catch(_){}
    for(const id of wanted)if(!catalog[id]&&!id.startsWith('proverb.ja.current|'))catalog[id]={prompt:'',answer:'—'};
  return catalog;
  }
  async function fetchPlayedPackCategories(index,packIds,signal,concurrency=3){
    const wanted=new Set(packIds||[]),entries=(index||[]).filter(entry=>entry?.id&&entry.file&&wanted.has(entry.id));
    const result={};let cursor=0;
    async function worker(){while(cursor<entries.length){const entry=entries[cursor++],key=`${entry.file}?${entry.v||''}`;try{
      const legacy=entry.mode==='legacy';let data=analysisPackCache.get(key);
      if(!data){const response=await fetch(`${legacy?'':'packs/'}${entry.file}?v=${encodeURIComponent(entry.v||'')}`,{signal});if(!response.ok)throw new Error(`pack fetch failed: ${entry.file}`);data=await response.json();if(!data||!Array.isArray(data.items))throw new Error(`pack JSON invalid: ${entry.file}`);analysisPackCache.set(key,data);while(analysisPackCache.size>4)analysisPackCache.delete(analysisPackCache.keys().next().value)}
      result[entry.id]={items:data.items.map(item=>({id:item?.id,category:item?.category}))};
    }catch(error){if(error?.name==='AbortError')throw error;result[entry.id]={error:true}}}}
    const workers=Math.min(Math.max(1,concurrency),Math.max(1,entries.length));
    await Promise.all(Array.from({length:workers},worker));
    return result;
  }
  function cancelParentDashboardRender(){parentDashboardRenderId++;if(parentDashboardAbort)parentDashboardAbort.abort();parentDashboardAbort=null}
  async function renderParentDashboard(){
    const renderId=++parentDashboardRenderId;
    if(parentDashboardAbort)parentDashboardAbort.abort();
    const controller=new AbortController();parentDashboardAbort=controller;
    if($('parentScreen').hidden)return;
    try{if(!subjectIndex)await loadSubjectIndex()}catch(_){}
    if(renderId!==parentDashboardRenderId||$('parentScreen').hidden)return;
    progressRead=window.StudyProgress.read();
    const state=progressRead.ok?progressRead.state:{};
    const reportState={...state,name:state.profile?.name||'',itemCatalog:{}};
    const index=subjectIndex?.packs||[];
    try{
      const {renderParentReport,mostMissedItemIds,renderParentWeakSection,renderParentWeakLoading,playedPackIds,renderParentCategorySection,renderParentStrengthSection}=await import(`./parent_report.js?v=${encodeURIComponent(APP_ASSET_VERSION)}`);
      if(renderId!==parentDashboardRenderId||$('parentScreen').hidden)return;
      const reportDay=localDay(new Date());
      renderParentReport($('parentDashboard'),reportState,{packs:index},reportDay);
      renderParentWeakLoading($('parentDashboard'));
      const needed=mostMissedItemIds(state,10,{packs:index}),played=playedPackIds(state.daily||{},{packs:index},reportDay);
      const [catalog,packCategories]=await Promise.all([fetchAnalysisCatalog(index,needed,controller.signal,3),fetchPlayedPackCategories(index,played,controller.signal,3)]);
      if(renderId!==parentDashboardRenderId||$('parentScreen').hidden)return;
      renderParentCategorySection($('parentDashboard'),reportState,{packs:index},packCategories,reportDay);
      renderParentStrengthSection($('parentDashboard'),reportState,{packs:index},packCategories,reportDay);
      renderParentWeakSection($('parentDashboard'),reportState,catalog,reportDay);
    }catch(error){if(error?.name==='AbortError')return;const out=$('parentDashboard');out.replaceChildren();const message=document.createElement('p');message.className='parent-empty';message.textContent='分析画面を読み込めませんでした。もう一度開いてください。';out.append(message)}
  }

  let myRecordReturnTarget='subjectScreen',myRecordRenderId=0,myRecordAbort=null,myRecordGenAtOpen=null,parentGenAtOpen=null,recordChangedNotice=false;
  function closeMyRecord(){
    myRecordRenderId++;
    if(myRecordAbort)myRecordAbort.abort();
    myRecordAbort=null;
    $('myRecordScreen').hidden=true;
    $(myRecordReturnTarget).hidden=false;
    screenBackButton.hidden=navScreen==='subjects';
  }
  async function openMyRecord(fromId,isRetry=false){
    if(starting||selectionAbort||root.dataset.state==='playing'||root.dataset.state==='paused')return;
    const source=$(fromId);
    myRecordReturnTarget=source.id==='startScreen'?'startScreen':source.id==='resultScreen'?'resultScreen':'subjectScreen';
    myRecordGenAtOpen=window.StudyProgress.currentGen();
    if(myRecordReturnTarget==='resultScreen'){cancelFinishCheer();stopRender()}
    if(!isRetry)pushNav('myRecord');
    $(myRecordReturnTarget).hidden=true;
    screenBackButton.hidden=true;
    $('myRecordContent').textContent='記録を読み込んでいます…';
    $('myRecordScreen').hidden=false;
    const renderId=++myRecordRenderId;
    if(myRecordAbort)myRecordAbort.abort();
    const controller=new AbortController();myRecordAbort=controller;
    try{
      if(!subjectIndex)await loadSubjectIndex();
      if(renderId!==myRecordRenderId||$('myRecordScreen').hidden)return;
      if(resultSavePromise)await resultSavePromise;
      if(renderId!==myRecordRenderId||$('myRecordScreen').hidden)return;
      progressRead=window.StudyProgress.read();
      const state=progressRead.ok?progressRead.state:{};
      const reportState={...state,name:state.profile?.name||'',itemCatalog:{}};
      const index=subjectIndex?.packs||[];
      const {renderMyRecord,mostMissedItemIds}=await import(`./my_record.js?v=${encodeURIComponent(APP_ASSET_VERSION)}`);
      if(renderId!==myRecordRenderId||$('myRecordScreen').hidden)return;
      const needed=mostMissedItemIds(state,5,{packs:index});
      Object.assign(reportState.itemCatalog,await fetchAnalysisCatalog(index,needed,controller.signal,3));
      if(renderId!==myRecordRenderId||$('myRecordScreen').hidden)return;
      const exam=StudyProgress.examView(reportState);
      const next=Object.entries(StudyProgress.entranceGoals).find(([id,n])=>n>exam.total&&!StudyProgress.storyClear(reportState,id));
      renderMyRecord($('myRecordContent'),reportState,{packs:index,subjects:subjectIndex.subjects},localDay(new Date()),{
        experience:readExperienceTotal(),exam,nextName:next?Wardrobe.name(next[0]):'',nextRemaining:next?next[1]-exam.total:0
      });
      const header=$('myRecordContent').querySelector('.mr-header');
      const album=StudyBadges.render($('myRecordContent'),reportState);
      if(header){
        addStamp(header,reportState.experienceTotal?'star':'hello');
        header.after(album);
      }
      if(Object.values(reportState.itemCatalog).some(item=>item.missing)){const retry=document.createElement('button');retry.id='myRecordRetryButton';retry.type='button';retry.className='secondary';retry.textContent='もういちど よみこむ';retry.addEventListener('click',()=>void openMyRecord(myRecordReturnTarget,true));$('myRecordContent').append(retry)}
    }catch(error){
      if(error.name==='AbortError')return;
      const out=$('myRecordContent');out.replaceChildren();
      const message=document.createElement('p');message.className='mr-empty-msg';message.textContent='きろくを よみこめませんでした。もういちど よみこんでね。';out.append(message);
      const retry=document.createElement('button');retry.id='myRecordRetryButton';retry.type='button';retry.className='secondary';retry.textContent='もういちど よみこむ';retry.addEventListener('click',()=>void openMyRecord(myRecordReturnTarget,true));out.append(retry);
    }
  }

  function renderPrompt(value){
    const source=String(value),pattern=/【([^】]+)】/g;let match,last=0;
    const longPrompt=currentPackItem?.longVersion===true;
    root.dataset.longQuestion=longPrompt?'1':'0';
    question.replaceChildren();
    while((match=pattern.exec(source))){if(match.index>last)question.append(document.createTextNode(source.slice(last,match.index)));const strong=document.createElement('strong');strong.className='prompt-emphasis';strong.textContent=match[1];question.append(strong);last=pattern.lastIndex}
    if(last<source.length)question.append(document.createTextNode(source.slice(last)));
    question.dataset.qf1Long=longPrompt||Array.from(source).length>=180?'1':'0';
    root.classList.toggle('qs-long-question',question.dataset.qf1Long==='1');
    requestAnimationFrame(()=>{updateQuestionScrollCue();requestAnimationFrame(updateQuestionScrollCue)});
  }
  async function loadLongQuestions(signal){
    if(!isJikkuriPace()||mode!=='singlePack'||!selectedPack?.startsWith('study.content.'))return null;
    const baseName=selectedPack.slice('study.content.'.length);
    const timedJson=async(path)=>{
      let timeout=0;
      try{
        return await Promise.race([
          fetch(path,{signal,cache:'no-cache'}).then(response=>{if(!response.ok)throw Error('long question unavailable');return response.json()}),
          new Promise((_,reject)=>{timeout=window.setTimeout(()=>reject(Error('long question timed out')),700)})
        ]);
      }finally{if(timeout)clearTimeout(timeout)}
    };
    try{
      const index=await timedJson('packs_long/index.json');
      const row=Array.isArray(index?.packs)?index.packs.find(entry=>entry?.id===baseName&&entry.file===`${baseName}.json`):null;
      if(!row)return null;
      const pack=await timedJson(`packs_long/${encodeURIComponent(row.file)}?v=${encodeURIComponent(row.v||'')}`);
      if(!Array.isArray(pack))return null;
      const byId=new Map();
      for(const item of pack){
        if(!item||typeof item.id!=='string'||typeof item.prompt!=='string'||typeof item.answer!=='string'||typeof item.explain!=='string'||!Array.isArray(item.choices)||item.choices.length!==4||item.choices.some(choice=>typeof choice!=='string')||new Set(item.choices).size!==4||item.choices.filter(choice=>choice===item.answer).length!==1)return null;
        byId.set(item.id,item);
      }
      return byId;
    }catch(_){return null}
  }
  function applyLongQuestions(longById){
    if(!longById)return;
    items=items.map(short=>{
      const long=longById.get(short.id);
      if(!long)return short;
      return {...short,longVersion:true,prompt:long.prompt,answer:long.answer,choices:long.choices.map(value=>({value,display:value})),explanation:long.explain,category:''};
    });
  }
  function updateQuestionScrollCue(){
    if(!question)return;
    question.dataset.qf1Scroll=question.scrollHeight>question.clientHeight+1?'1':'0';
  }
  function paintAnswerReveals(){
    let text='';const previous=[];
    for(let i=0;i<answerReveals.length;i++){
      const entry=answerReveals[i],isPrevious=entry.key.startsWith('spelling:')&&Number(entry.key.split(':')[1])!==wordSlotStart;
      if(isPrevious)previous.push(entry);
      else{if(text)text+='\n';text+=entry.text}
    }
    answerReveal.dataset.timeout=answerReveals.some(entry=>entry.expired&&(!entry.key.startsWith('spelling:')||Number(entry.key.split(':')[1])===wordSlotStart))?'1':'0';
    answerReveal.hidden=!text;setText(answerReveal,text);
    previousAnswer.hidden=!previous.length;
    if(previousAnswerText.childElementCount!==previous.length||previous.some((entry,index)=>previousAnswerText.children[index]?.dataset.key!==entry.key)){
      previousAnswerText.replaceChildren();
      for(let i=0;i<previous.length;i++){
        const entry=previous[i],row=document.createElement('p'),label=document.createElement('span'),value=document.createElement('span');
        row.className='previous-answer-entry';row.dataset.timeout=entry.expired?'1':'0';row.dataset.key=entry.key;
        label.className='previous-answer-timeout';label.textContent=entry.expired?'時間切れ':'前の語';
        value.textContent=`「${entry.priorMeaning}」: ${entry.priorAnswer}`;
        row.append(label,value);previousAnswerText.append(row);
      }
    }
  }
  function showAnswerReveal(value,key){
    const until=performance.now()+cfg.answerRevealMs;
    for(let i=0;i<answerReveals.length;i++){
      const entry=answerReveals[i];
      if(entry.key===key){entry.text=value;entry.until=until;paintAnswerReveals();return}
    }
    answerReveals[answerReveals.length]={key,text:value,priorMeaning:(currentWord&&(currentWord.meaning||currentWord.prompt))||'',priorAnswer:currentWord&&currentWord.answer,expired:value.includes('時間切れ'),until};paintAnswerReveals();
  }
  function expireAnswerReveals(now){
    let write=0,changed=false;
    for(let read=0;read<answerReveals.length;read++){
      const entry=answerReveals[read];
      if(entry.until>now){answerReveals[write++]=entry}else changed=true;
    }
    if(changed){answerReveals.length=write;paintAnswerReveals()}
  }
  function clearAnswerReveal(){answerReveals.length=0;answerReveal.hidden=true;setText(answerReveal,'');previousAnswer.hidden=true;setText(previousAnswerText,'')}
  function setRunTempo(){
    const clip=actions.run&&actions.run.getClip();
    if(clip&&clip.duration>0&&Number(opts.bpm)>0)actions.run.timeScale=clip.duration/(MATH_TIMING.runCycleBeats*60/Number(opts.bpm));
  }
  function clearActionCleanup(action){
    const timer=actionCleanupTimers.get(action);
    if(timer){clearTimeout(timer);actionCleanupTimers.delete(action)}
  }
  function clearSmallCheer(){
    smallCheerPending=0;
    if(smallCheerAnimation&&smallCheerAnimation.playState!=='idle')smallCheerAnimation.cancel();
  }
  function deferSmallCheerForCombo(){
    clearSmallCheer();
  }
  function tryPlaySmallCheer(){
    if(!smallCheerAnimation||root.dataset.state!=='playing'||ended||smallCheerPending<=0)return;
    if(runActionName==='cheer'||smallCheerAnimation.playState==='running')return;
    if(actions.cheer&&actionCleanupTimers.has(actions.cheer))return;
    smallCheerPending--;
    smallCheerAnimation.cancel();smallCheerAnimation.currentTime=0;smallCheerAnimation.play();
  }
  function playSmallCheer(){if(!smallCheerAnimation)return;smallCheerPending++;tryPlaySmallCheer()}
  function fadeOutAction(action){
    action.fadeOut(.3);
    clearActionCleanup(action);
    actionCleanupTimers.set(action,window.setTimeout(()=>{
      actionCleanupTimers.delete(action);
      if(runAction!==action)action.stop();
      if(action===actions.cheer&&smallCheerPending>0&&root.dataset.state==='playing'&&!ended&&runActionName!=='cheer'){
        tryPlaySmallCheer();
      }
    },360));
  }
  function setAction(name){
    if(name==='cheer')deferSmallCheerForCombo();
    if(name==='run')setRunTempo();
    let next=actions[name];
    if(name==='idle'&&!next){if(runAction){const previous=runAction;runAction=null;fadeOutAction(previous)}runActionName='idle';return}
    if(!next||runAction===next)return;
    if(runAction)fadeOutAction(runAction);
    clearActionCleanup(next);
    runAction=next;runActionName=name;next.reset().fadeIn(.3).play();
  }
  function celebrateCombo(){
    const cheer=actions.cheer;
    if(!cheer){setRunOrQuizIdle();return}
    setAction('cheer');
  }
  function setProgress(percent){const value=Math.max(0,Math.min(100,percent|0));if(value!==lastProgress){lastProgress=value;progress.style.width=value+'%'}}

  function initScene(){
    if(!window.THREE)throw Error('Three.js を読み込めませんでした');
    try{
      const canTranslate=window.CSS&&CSS.supports('translate','0px -6px');
      const keyframes=canTranslate?
        [{translate:'0 0'},{translate:`0 -${SMALL_CHEER.liftPx}px`,offset:SMALL_CHEER.peakAt},{translate:'0 0'}]:
        [{transform:'translateY(0)'},{transform:`translateY(-${SMALL_CHEER.liftPx}px)`,offset:SMALL_CHEER.peakAt},{transform:'translateY(0)'}];
      smallCheerAnimation=new Animation(new KeyframeEffect($canvas,keyframes,{duration:SMALL_CHEER.durationMs,easing:'ease-out',fill:'none'}),document.timeline);
      smallCheerAnimation.onfinish=()=>{if(root.dataset.state==='playing'&&!ended&&runActionName!=='cheer'&&smallCheerPending>0)tryPlaySmallCheer()};
    }catch(_){smallCheerAnimation=null}
    scene=new THREE.Scene();scene.background=null;
    camera=new THREE.PerspectiveCamera(34,1,.1,100);camera.position.set(0,1.25,4.9);camera.lookAt(0,.93,0);
    renderer=new THREE.WebGLRenderer({canvas:$canvas,alpha:true,antialias:false,powerPreference:'low-power'});
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.outputEncoding=THREE.sRGBEncoding;renderer.setClearColor(0x000000,0);
    scene.add(new THREE.HemisphereLight(0xfff4df,0x52644b,1.45));
    const light=new THREE.DirectionalLight(0xffedcf,1.15);light.position.set(-2,4,3);scene.add(light);
    const loader=new THREE.GLTFLoader();loader.load('models/main.glb',g=>{
      g.animations=window.CatPoseFix.applyCatPoseFix(g.scene,g.animations);
      cat=g.scene;cat.position.set(0,0,0);cat.scale.setScalar(.55);
      const facing=new THREE.Group();facing.rotation.y=.12;facing.add(cat);scene.add(facing);
      mixer=new THREE.AnimationMixer(cat);g.animations.forEach(clip=>{actions[clip.name]=mixer.clipAction(clip)});
      if(actions.cheer){
        actions.cheer.setLoop(THREE.LoopOnce,1);actions.cheer.clampWhenFinished=true;
        mixer.addEventListener('finished',event=>{
          if(event.action!==actions.cheer)return;
          if(root.dataset.state==='playing'&&!ended){setRunOrQuizIdle();return}
          if(root.dataset.state==='results'){
            finishCheerCompletions++;
            if(finishCheerTimer){clearTimeout(finishCheerTimer);finishCheerTimer=0}
            const serial=finishCheerSerial;
            queueMicrotask(()=>{if(serial===finishCheerSerial&&root.dataset.state==='results')stopRender()});
          }
        });
      }
      setRunTempo();if(root.dataset.state==='playing')setRunOrQuizIdle();else setAction('idle');
      cat.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=false;o.receiveShadow=false}});
      modelTextureStats=measureModelTextures(cat);
      syncHoodieAppearance();syncPantsAppearance();
      buildAccessoryGroups();
      syncAccessoryAppearance();
      root.dataset.modelReady='1';resize();
      if(!$('catRoomScreen').hidden)captureRoomCat();
      if(root.dataset.state==='results'&&finishCheerPending)playFinishCheer();
      else if(root.dataset.state!=='playing'){mixer.update(.36);renderer.render(scene,camera);drawCount++}
    },undefined,()=>{root.dataset.modelReady='error';$('modelFallback').hidden=false});
    resize();window.addEventListener('resize',resize,{passive:true});window.addEventListener('resize',()=>{fitVisibleChoiceLabels();syncChoiceLayout();requestAnimationFrame(updateQuestionScrollCue)},{passive:true});
  }

  function resize(){
    if(!renderer)return;
    const r=$canvas.getBoundingClientRect();
    const width=Math.max(1,Math.floor(r.width)),height=Math.max(1,Math.floor(r.height));
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(width,height,false);
    camera.aspect=width/height;camera.updateProjectionMatrix();
    if((root.dataset.state==='results'||retryAnswerActive)&&!renderActive&&scene&&camera){renderer.render(scene,camera);drawCount++}
  }
  function measureModelTextures(object){
    const seen=new Set(),dimensions=[];let baseBytes=0,withMipmapsBytes=0,maxWithMipmapsBytes=0,maxWidth=0,maxHeight=0;
    object.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];
      for(let m=0;m<materials.length;m++){
        const material=materials[m];
        for(let p=0;p<textureProperties.length;p++){
          const texture=material&&material[textureProperties[p]];
          if(!texture||seen.has(texture.uuid))continue;
          seen.add(texture.uuid);
          const image=texture.image;
          if(!image||!image.width||!image.height)continue;
          dimensions.push({width:image.width,height:image.height,generateMipmaps:!!texture.generateMipmaps});
          const bytes=image.width*image.height*4;
          baseBytes+=bytes;
          const canMip=texture.generateMipmaps&&!(image.width&(image.width-1))&&!(image.height&(image.height-1));
          const mipBytes=canMip?Math.ceil(bytes*4/3):bytes;
          withMipmapsBytes+=mipBytes;
          if(mipBytes>maxWithMipmapsBytes){maxWithMipmapsBytes=mipBytes;maxWidth=image.width;maxHeight=image.height}
        }
      }
    });
    return {count:seen.size,baseBytes,withMipmapsBytes,maxWithMipmapsBytes,maxWidth,maxHeight,dimensions};
  }
  function colorRefLuminance(hex){const r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);return .2126*r+.7152*g+.0722*b}
  function mapToLuminanceCanvas(texture,refHex){
    const image=texture&&texture.image;
    if(!image||!image.width||!image.height)return null;
    const canvas=document.createElement('canvas');
    canvas.width=image.width;canvas.height=image.height;
    const ctx=canvas.getContext('2d');
    if(!ctx)return null;
    ctx.drawImage(image,0,0);
    const data=ctx.getImageData(0,0,canvas.width,canvas.height),px=data.data;
    const scale=255/colorRefLuminance(refHex);
    for(let i=0;i<px.length;i+=4){
      let lum=.2126*px[i]+.7152*px[i+1]+.0722*px[i+2];
      lum=Math.min(255,lum*scale);
      px[i]=px[i+1]=px[i+2]=lum;
    }
    ctx.putImageData(data,0,0);
    return canvas;
  }
  function prepareClothMaterials(materialName,targetEntries,refHex){
    if(!cat||targetEntries.length)return;
    const tintByTexture=new Map();
    cat.traverse(obj=>{
      if(!obj.isMesh)return;
      const wasArray=Array.isArray(obj.material);
      const materials=wasArray?obj.material.slice():[obj.material];
      let changed=false;
      for(let i=0;i<materials.length;i++){
        if(!materials[i]||materials[i].name!==materialName)continue;
        const clone=materials[i].clone();
        materials[i]=clone;
        const texture=clone.map||null;
        let tint=texture&&tintByTexture.get(texture);
        if(!tint){
          tint={texture,originalImage:texture&&texture.image,luminanceCanvas:texture?mapToLuminanceCanvas(texture,refHex):null};
          if(texture)tintByTexture.set(texture,tint);
        }
        targetEntries.push({material:clone,...tint});
        changed=true;
      }
      if(changed)obj.material=wasArray?materials:materials[0];
    });
  }
  function prepareHoodieMaterials(){prepareClothMaterials('Top_BakedCloth.001',hoodieTintEntries,REWARD_HOODIES[0].color)}
  function preparePantsMaterials(){prepareClothMaterials('Pants_BakedCloth.001',pantsTintEntries,REWARD_PANTS[0].color)}
  function hoodieColorToHex(id){return REWARD_HOODIES.find(row=>row.id===id)?.color||REWARD_HOODIES[0].color}
  function pantsColorToHex(id){return REWARD_PANTS.find(row=>row.id===id)?.color||REWARD_PANTS[0].color}
  function readEquippedHoodieId(){
    const loaded=window.StudyProgress.read();
    return loaded.ok?window.StudyProgress.readHoodieColor(loaded.state):window.StudyProgress.DEFAULT_HOODIE_COLOR;
  }
  function applyHoodieTint(hex){
    if(!hoodieTintEntries.length)return;
    const isDefault=hex.toLowerCase()===REWARD_HOODIES[0].color.toLowerCase();
    for(const entry of hoodieTintEntries){
      const {material,texture,originalImage,luminanceCanvas}=entry;
      if(isDefault){
        if(texture&&originalImage)texture.image=originalImage;material.color.setRGB(1,1,1);
      }else{
        if(texture&&luminanceCanvas)texture.image=luminanceCanvas;
        material.color.copy(new THREE.Color(hex).convertSRGBToLinear());
      }
      if(texture)texture.needsUpdate=true;material.needsUpdate=true;
    }
  }
  function applyPantsTint(hex){
    if(!pantsTintEntries.length)return;
    const isDefault=hex.toLowerCase()===REWARD_PANTS[0].color.toLowerCase();
    for(const entry of pantsTintEntries){
      const {material,texture,originalImage,luminanceCanvas}=entry;
      if(isDefault){if(texture&&originalImage)texture.image=originalImage;material.color.setRGB(1,1,1)}
      else{if(texture&&luminanceCanvas)texture.image=luminanceCanvas;material.color.copy(new THREE.Color(hex).convertSRGBToLinear())}
      if(texture)texture.needsUpdate=true;material.needsUpdate=true;
    }
  }
  function refreshCatAppearance(){
    if(!renderer||!scene||!camera)return;
    renderer.render(scene,camera);
    drawCount++;
  }
  function syncHoodieAppearance(){
    prepareHoodieMaterials();
    applyHoodieTint(hoodieColorToHex(readEquippedHoodieId()));
    refreshCatAppearance();
  }
  function readEquippedPantsId(){
    const loaded=window.StudyProgress.read();
    return loaded.ok?window.StudyProgress.readPantsColor(loaded.state):window.StudyProgress.DEFAULT_PANTS_COLOR;
  }
  function syncPantsAppearance(){preparePantsMaterials();applyPantsTint(pantsColorToHex(readEquippedPantsId()));refreshCatAppearance()}
  function totalPackStars(read=progressRead){return read?.ok?StudyProgress.earnedStars(read.state):0}
  function readEquippedAccessoryId(){
    const loaded=window.StudyProgress.read();if(!loaded.ok)return 'none';
    const id=window.StudyProgress.readAccessory(loaded.state),row=REWARD_ACCESSORIES.find(entry=>entry.id===id),stars=totalPackStars(loaded);
    if(row&&stars<row.stars){void window.StudyProgress.setAccessory('none',stars,{expectedGen:window.StudyProgress.currentGen()}).then(result=>{if(result&&result.ok)progressRead=window.StudyProgress.read()});return 'none'}
    return id;
  }
  function makeAccessoryMaterial(color,metalness=0){return new THREE.MeshStandardMaterial({color,roughness:.72,metalness})}
  function addAccessoryMesh(group,geometry,material,position,rotation=null,scale=null){const mesh=new THREE.Mesh(geometry,material);mesh.position.set(...position);if(rotation)mesh.rotation.set(...rotation);if(scale)mesh.scale.set(...scale);mesh.castShadow=false;mesh.receiveShadow=false;group.add(mesh)}
  function disposeAccessoryGroups(){
    for(const entry of accessoryGroups){
      if(entry.group.parent)entry.group.parent.remove(entry.group);
      entry.group.traverse(obj=>{if(!obj.isMesh)return;obj.geometry.dispose();for(const material of Array.isArray(obj.material)?obj.material:[obj.material])material.dispose()});
    }
    accessoryGroups=[];
  }
  function buildAccessoryGroups(id=readEquippedAccessoryId()){
    if(!cat||id==='none')return;
    const findBone=name=>{let found=null;cat.traverse(obj=>{if(obj.isBone&&obj.name===name)found=obj});return found};
    const neck=findBone('mixamorigNeck'),head=findBone('mixamorigHead'),spine=findBone('mixamorigSpine2');
    const group=new THREE.Group();group.name='equipped-accessory-'+id;
    if(id==='scarf'&&neck){const mat=makeAccessoryMaterial(0xd65345);addAccessoryMesh(group,new THREE.TorusGeometry(.22,.065,8,20),mat,[0,-.1,.13],[Math.PI/2,0,0]);addAccessoryMesh(group,new THREE.BoxGeometry(.1,.3,.075),mat,[.12,-.32,.16],[0,0,-.18]);neck.add(group)}
    else if(id==='ribbon'&&head){const mat=makeAccessoryMaterial(0xe34f82);addAccessoryMesh(group,new THREE.SphereGeometry(.11,10,8),mat,[-.48,.55,.72],null,[1.7,1.05,.55]);addAccessoryMesh(group,new THREE.SphereGeometry(.11,10,8),mat,[-.15,.55,.72],null,[1.7,1.05,.55]);addAccessoryMesh(group,new THREE.BoxGeometry(.2,.14,.05),mat,[-.53,.55,.76],[0,0,.55]);addAccessoryMesh(group,new THREE.BoxGeometry(.2,.14,.05),mat,[-.1,.55,.76],[0,0,-.55]);addAccessoryMesh(group,new THREE.SphereGeometry(.055,8,6),makeAccessoryMaterial(0xffd6df),[-.31,.55,.8]);head.add(group)}
    else if(id==='star-badge'&&spine){const gold=makeAccessoryMaterial(0xf1bd3c,.12);addAccessoryMesh(group,new THREE.SphereGeometry(.15,10,8),makeAccessoryMaterial(0xf7df87),[0,-.16,.5],null,[1,1,.35]);const shape=new THREE.Shape();for(let i=0;i<10;i++){const angle=Math.PI/2+i*Math.PI/5,r=i%2===0?.14:.065,x=Math.cos(angle)*r,y=Math.sin(angle)*r;if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y)}shape.closePath();const star=new THREE.Mesh(new THREE.ShapeGeometry(shape),gold);star.position.set(0,-.16,.56);group.add(star);spine.add(group)}
    else if(id==='flower'&&head){const center=[-.3,.75,.6],petalMat=makeAccessoryMaterial(0xed76a6),centerMat=makeAccessoryMaterial(0xffd24b);for(let i=0;i<5;i++){const angle=i*Math.PI*2/5;addAccessoryMesh(group,new THREE.SphereGeometry(.09,8,6),petalMat,[center[0]+Math.cos(angle)*.12,center[1]+Math.sin(angle)*.12,center[2]])}addAccessoryMesh(group,new THREE.SphereGeometry(.055,8,6),centerMat,center);head.add(group)}
    if(group.children.length)accessoryGroups=[{id,group}];
  }
  function syncAccessoryAppearance(){
    if(!cat)return;const equipped=readEquippedAccessoryId();
    if(accessoryGroups.length===1&&accessoryGroups[0].id===equipped)return;
    disposeAccessoryGroups();buildAccessoryGroups(equipped);refreshCatAppearance();
  }

  function hoodiesUnlockedBetween(levelBefore,levelAfter){
    if(!Number.isInteger(levelBefore)||!Number.isInteger(levelAfter)||levelAfter<=levelBefore)return [];
    return REWARD_HOODIES.filter(row=>row.level>levelBefore&&row.level<=levelAfter);
  }
  function pantsUnlockedBetween(levelBefore,levelAfter){
    if(!Number.isInteger(levelBefore)||!Number.isInteger(levelAfter)||levelAfter<=levelBefore)return [];
    return REWARD_PANTS.filter(row=>row.level>levelBefore&&row.level<=levelAfter);
  }
  function readEquippedQuizStageId(){
    const loaded=window.StudyProgress.read();
    return loaded.ok?window.StudyProgress.readQuizStage(loaded.state):window.StudyProgress.DEFAULT_QUIZ_STAGE;
  }
  function quizStagesUnlockedBetween(levelBefore,levelAfter){
    if(!Number.isInteger(levelBefore)||!Number.isInteger(levelAfter)||levelAfter<=levelBefore)return [];
    return REWARD_QUIZ_STAGES.filter(row=>row.level>levelBefore&&row.level<=levelAfter);
  }
  function quizStageContextActive(){
    if(!isJikkuriPace()||!selectedPack)return false;
    const st=root.dataset.state;
    if(st==='playing'||st==='paused')return true;
    if(st==='results')return true;
    if(st==='retry'||st==='retry-summary')return true;
    if(retryAnswerActive)return true;
    return false;
  }
  function quizStageMeta(){
    const packTitle=packData?.pack?.title||'';
    const subjectLine=$('subjectBadge')?.textContent||'';
    const subject=subjectLine.split(' · ')[0]||packTitle;
    const unitRaw=packData?.pack?.unit||'';
    const unit=unitRaw&&unitRaw!==subject&&unitRaw!==packTitle?unitRaw:'';
    return {questionNum:Math.max(1,questionIndex+1),total:Math.max(1,questionLimit||1),subject,unit,score,combo,player:storedProfileName()||'プレイヤー',retryMode:retryAnswerActive,results:{score,wrong,answered}};
  }
  function syncQuizStagePresentation(){
    if(!window.QuizStage)return;
    if(!quizStageContextActive()){window.QuizStage.detach();return;}
    window.QuizStage.attach(readEquippedQuizStageId());
    window.QuizStage.sync(quizStageMeta());
  }
  function setRunOrQuizIdle(){
    if(window.QuizStage?.isActive())setAction('idle');
    else setAction('run');
  }
  function render(now){
    if(allocationProbeTarget==='render')allocationProbeSink.push(new Array(8192).fill(0));
    renderCalls++;frame=0;if(!renderActive)return;
    if(now-lastFrame>=33.333){let dt=(now-lastFrame)/1000;if(lastFrame===0)dt=0;lastFrame=now;if(dt>.1)dt=.1;if(mixer)mixer.update(dt);if(renderer&&scene){renderer.render(scene,camera);drawCount++}}
    frame=requestAnimationFrame(render);
  }
  function startRender(){
    // Question screens have no visible 3D scene. The quiz clock runs independently.
    if(root.dataset.state==='playing'||retryAnswerActive||renderActive)return;
    renderActive=true;lastFrame=0;frame=requestAnimationFrame(render)}
  function stopRender(){renderActive=false;if(frame){cancelAnimationFrame(frame);frame=0}}
  function cancelFinishCheer(){
    finishCheerSerial++;if(finishCheerTimer){clearTimeout(finishCheerTimer);finishCheerTimer=0}finishCheerPending=false;
    const cheer=actions.cheer;if(cheer&&runAction===cheer){if(root.dataset.state==='results')cheer.paused=true;else{cheer.stop();runAction=null;runActionName='idle'}}
  }
  function playFinishCheer(){
    cancelFinishCheer();const serial=finishCheerSerial,cheer=actions.cheer;
    if(!renderer||!scene||!mixer||!cheer){
      finishCheerPending=(!mixer||!cat)&&root.dataset.modelReady!=='error'&&!document.hidden;stopRender();
      if(renderer&&scene&&mixer&&!cheer){mixer.update(0);renderer.render(scene,camera);drawCount++}
      return;
    }
    for(const timerId of actionCleanupTimers.values())clearTimeout(timerId);actionCleanupTimers.clear();
    for(const action of Object.values(actions))if(action!==cheer)action.stop();
    cheer.stop();cheer.reset();cheer.setLoop(THREE.LoopOnce,1);cheer.clampWhenFinished=true;cheer.play();
    runAction=cheer;runActionName='cheer';
    const duration=cheer.getClip().duration;
    finishCheerTimer=window.setTimeout(()=>{
      if(serial!==finishCheerSerial)return;
      finishCheerTimer=0;
      const remaining=Math.max(0,duration-cheer.time)/(cheer.getEffectiveTimeScale()||1);
      if(remaining>0)mixer.update(remaining+.02);
      if(renderer&&scene){renderer.render(scene,camera);drawCount++}
      stopRender();
    },Math.max(250,Math.min(4000,(duration||1)*1000+180)));
    startRender();
  }
  function settlePausedCat(){
    setAction('idle');
    if(idleSettleTimer)clearTimeout(idleSettleTimer);
    startRender();
    idleSettleTimer=window.setTimeout(()=>{idleSettleTimer=0;stopRender()},360);
  }
  function shuffle(a,random=Math.random){for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));const t=a[i];a[i]=a[j];a[j]=t}return a}
  function packItemProgressExists(allItems,itemProgress){
    for(const item of allItems){const row=itemProgress[item.id];if(row&&Object.keys(row).length)return true}
    return false;
  }
  function itemDueForReview(row,today){return !!row&&typeof row.nextReviewDate==='string'&&row.nextReviewDate<=today}
  function itemIsWeak(row){
    if(!row)return false;
    const wrong=Number.isSafeInteger(row.wrong)?row.wrong:0;
    if(wrong<1)return false;
    const correct=Number.isSafeInteger(row.correct)?row.correct:0;
    const streak=Number.isSafeInteger(row.correctStreak)?row.correctStreak:0;
    return wrong>=correct||(streak===0&&wrong>=1);
  }
  function pickSinglePackRunItems(allItems,limit,random=Math.random,probeContext=null){
    const fallback=()=>({items:shuffle(allItems.slice(),random).slice(0,limit),reviewIds:new Set(),checkIds:new Set()});
    let itemProgress={},today='',packChecks=[];
    if(probeContext){
      itemProgress=probeContext.itemProgress||{};
      today=probeContext.today||'';
      packChecks=Array.isArray(probeContext.packChecks)?probeContext.packChecks:[];
    }else{
      const loaded=window.StudyProgress?.read?.();
      if(!loaded?.ok)return fallback();
      itemProgress=loaded.state.itemProgress||{};
      today=window.StudyProgress.localDate(new Date());
      if(selectedPack&&window.StudyProgress?.listPackChecks)packChecks=window.StudyProgress.listPackChecks(selectedPack);
    }
    if(!packItemProgressExists(allItems,itemProgress)&&!packChecks.length)return fallback();
    const reviewCap=Math.max(0,Math.min(limit,Math.round(limit/3)));
    const weakCap=Math.max(0,Math.min(Math.max(0,limit-reviewCap),Math.round(limit/6)));
    const checkCap=Math.max(0,Math.min(2,Math.min(limit,Math.round(limit/6))));
    const chosen=new Set(),picked=[],reviewIds=new Set(),checkIds=new Set();
    const byId=new Map(allItems.map(item=>[item.id,item]));
    const take=item=>{if(!item||chosen.has(item.id))return false;chosen.add(item.id);picked.push(item);return true};
    for(const id of packChecks){
      if(checkIds.size>=checkCap)break;
      const item=byId.get(id);
      if(item&&take(item))checkIds.add(item.id);
    }
    const due=allItems.filter(item=>itemDueForReview(itemProgress[item.id],today)).sort((a,b)=>{
      const left=itemProgress[a.id].nextReviewDate,right=itemProgress[b.id].nextReviewDate;
      return left<right?-1:left>right?1:0;
    });
    for(const item of due){if(picked.length>=reviewCap)break;if(take(item))reviewIds.add(item.id)}
    const weakPool=allItems.filter(item=>!chosen.has(item.id)&&itemIsWeak(itemProgress[item.id]));
    shuffle(weakPool,random);
    let weakTaken=0;
    for(const item of weakPool){if(weakTaken>=weakCap)break;if(take(item))weakTaken++}
    const unseen=allItems.filter(item=>!chosen.has(item.id)&&!itemProgress[item.id]);
    shuffle(unseen,random);
    for(const item of unseen){if(picked.length>=limit)break;take(item)}
    const rest=allItems.filter(item=>!chosen.has(item.id));
    shuffle(rest,random);
    for(const item of rest){if(picked.length>=limit)break;take(item)}
    shuffle(picked,random);
    return {items:picked.slice(0,limit),reviewIds,checkIds};
  }
  function normalizeItemCategory(item){return String(item?.category??'').normalize('NFKC').trim()}
  function pickTashikameCandidate(sourceItem,pool,random=Math.random){
    const category=normalizeItemCategory(sourceItem);
    if(!category)return null;
    const peers=pool.filter(item=>item.id!==sourceItem.id&&normalizeItemCategory(item)===category);
    if(!peers.length)return null;
    return peers[Math.floor(random()*peers.length)];
  }
  function registerTashikameForRetryItem(sourceItem){
    if(mode!=='singlePack'||!selectedPack||!sourceItem||!window.StudyProgress?.addPackCheck)return;
    const candidate=pickTashikameCandidate(sourceItem,items);
    if(!candidate)return;
    void window.StudyProgress.addPackCheck(selectedPack,candidate.id);
  }
  function visiblePlayableChoiceCount(){
    let count=0;
    for(let i=0;i<choiceButtons.length;i++)if(!choiceButtons[i].hidden&&visibleChoiceValues[i]!==undefined)count++;
    return count;
  }
  function partnerName(){
    return Wardrobe.name(StudyProgress.readWardrobe(StudyProgress.read().state).character);
  }
  function partnerTip(){
    if(mode==='singlePack')return PartnerAdvice.tip(selectedPack,currentPackItem);
    if(mode==='spelling')return '意味から英単語を思い出して、母音や同じ文字が続くところを確かめよう。';
    const prompt=question.textContent;
    if(/[×*]/.test(prompt))return 'かける数を十の位と一の位に分けて、それぞれかけた答えを足してみよう。';
    if(/[÷/]/.test(prompt))return '選んだ数に、割る数をかけてみて。最初の数に戻るかな？';
    if(/[-−]/.test(prompt))return '引く数を十の位と一の位に分けて、順番に引いてみよう。';
    return 'まず一の位どうしを足そう。10以上なら十の位に1を足してね。';
  }
  function resetQuestionHintState(){
    if(pairAdvice.open)pairAdvice.close();
    questionHintUsed=false;hintEliminatedIndex=-1;
    for(const b of choiceButtons)b.classList.remove('hint-eliminated');
    updateChoiceHintButton();
  }
  function pickWrongChoiceIndexForHint(){
    const wrong=[];
    for(let i=0;i<visibleChoiceValues.length;i++)if(visibleChoiceValues[i]!==undefined&&!valueAtPositionIsCorrect(visibleChoiceValues,i,currentCorrect))wrong.push(i);
    if(!wrong.length)return -1;
    return wrong[Math.floor(Math.random()*wrong.length)];
  }
  function applyChoiceHint(){
    if(studyPace==='pair'&&activeQuestion&&!retryAnswerActive&&root.dataset.state==='playing'){
      displayStamp($('pairStamp'),'idea');
      $('pairName').textContent=partnerName()+'のヒント';
      $('pairTip').textContent=partnerTip();
      questionHintUsed=true;
      pairAdvice.showModal();
      return;
    }
    if(questionHintUsed||!activeQuestion||mode!=='singlePack'||retryAnswerActive||root.dataset.state!=='playing')return;
    if(visiblePlayableChoiceCount()<=2)return;
    const index=pickWrongChoiceIndexForHint();
    if(index<0||valueAtPositionIsCorrect(visibleChoiceValues,index,currentCorrect))return;
    questionHintUsed=true;hintEliminatedIndex=index;
    const b=choiceButtons[index];
    b.disabled=true;b.classList.add('hint-eliminated');
    b.setAttribute('aria-disabled','true');
    updateChoiceHintButton();
  }
  function updateChoiceHintButton(){
    if(!choiceHintButton)return;
    const paired=studyPace==='pair';
    const show=root.dataset.state==='playing'&&activeQuestion&&!retryAnswerActive&&!jikkuriReview?.practicing&&
      (paired||(mode==='singlePack'&&!questionHintUsed&&visiblePlayableChoiceCount()>2));
    choiceHintButton.setAttribute('aria-label',paired?'相棒に相談':'ヒント（まちがいを1つけす）');
    choiceHintButton.hidden=!show;
    choiceHintButton.disabled=!show;
  }
  function valueAtPositionIsCorrect(values,index,answerValue){return index>=0&&index<values.length&&values[index]===answerValue}
  function afterScreenPaint(){
    return new Promise(resolve=>{
      let done=false;const settle=()=>{if(done)return;done=true;resolve()};
      if(!document.hidden&&typeof requestAnimationFrame==='function')requestAnimationFrame(()=>setTimeout(settle,0));else setTimeout(settle,0);
      setTimeout(settle,120);
    });
  }
  // GR8: answers are kept in memory while a song plays (no storage write per answer, so no stutter on phones) and are written with
  // the song's result in one save. They are also written when the song is paused or left. A failed write puts them back in the
  // queue for the next save instead of dropping them; attemptSaveFailed stops an automatic retry loop until the next save point.
  let attemptSaveFailed=false;
  function flushItemAttempts(){
    if(root.dataset.state==='playing')return Promise.resolve({ok:true,deferred:true});
    if(itemAttemptFlushPromise)return itemAttemptFlushPromise;
    const batch=pendingItemAttempts.splice(0);
    if(!batch.length)return Promise.resolve({ok:true});
    itemAttemptFlushPromise=(document.hidden?Promise.resolve():afterScreenPaint()).then(()=>{
      if(root.dataset.state==='playing')return {ok:true,deferred:true};
      return window.StudyProgress.saveItemAttempts(batch)
    }).catch(()=>({ok:false})).then(result=>{
      if(!result||!result.ok||result.deferred){pendingItemAttempts.unshift(...batch);if(!result||!result.ok)attemptSaveFailed=true}
      else pruneJournal(batch);
      if(result&&!result.deferred)afterSaveResult(result);
      if(result&&result.ok&&result.storageFull&&root.dataset.state==='paused')setText($('pauseMessage'),'ほぞんばしょが のこり すくないです。おうちの人に しらせてね。');
      return result||{ok:false};
    }).finally(()=>{itemAttemptFlushPromise=null});
    return itemAttemptFlushPromise;
  }
  function scheduleItemAttemptFlush(){
    if(itemAttemptFlushTimer||itemAttemptFlushPromise||!pendingItemAttempts.length||attemptSaveFailed||root.dataset.state==='playing')return;
    // A hidden page may be frozen or closed before a timer fires, so write right away.
    if(document.hidden){void flushItemAttempts();return}
    itemAttemptFlushTimer=window.setTimeout(()=>{itemAttemptFlushTimer=0;void flushItemAttempts()},0);
  }
  function retryItemAttemptFlush(){attemptSaveFailed=false;scheduleItemAttemptFlush()}
  // r3: once a save has the answers, they leave this song's journal, so a later save never sees them again from there.
  function pruneJournal(batch){
    const songs=new Map();for(const row of batch)if(row.runId){if(!songs.has(row.runId))songs.set(row.runId,[]);songs.get(row.runId).push(row.seq)}
    for(const [runId,seqs] of songs){window.StudyProgress.dropJournal(runId,seqs);if(runToken&&runToken.id===runId)runToken.unwritten=runToken.unwritten.filter(row=>!seqs.includes(row.seq))}
  }
  // r5: unwritten = answers whose journal write failed; they are tried again with the next answer.
  function newRunToken(){return {id:window.StudyProgress.newRunId(),gen:window.StudyProgress.currentGen(),seq:0,unwritten:[],partner:StudyProgress.read().state?.wardrobe?.character}}
  const examSeconds=30;
  let examEnd=0;
  const examClock=document.createElement('span');
  examClock.id='examClock';examClock.hidden=true;
  panel.prepend(examClock);
  function timedExam(){return paceCategory==='entrance'&&studyPace==='rhythm'&&mode==='singlePack'}
  // Both exam options advance after answering, independently of the music.
  function isJikkuriPace(){return studyPace==='jikkuri'||studyPace==='pair'||timedExam()}
  function checkExamClock(){
    if(!activeQuestion||!timedExam()||retryAnswerActive)return false;
    const left=Math.ceil((examEnd-performance.now())/1000);
    setText(examClock,'残り '+Math.max(0,left)+' 秒');
    if(left>0)return false;
    missCurrent(true);
    setText(answer,'時間切れ · 正解は '+answerDisplay(currentPackItem));
    return true;
  }
  function noteRunMiss(itemId,index){
    if(mode!=='singlePack'||!itemId)return;
    runMistakes.set(questionIndex,index===undefined?{timeout:true}:{label:visibleChoiceDisplays[index]});
    if(!runMissedItemIds.includes(itemId))runMissedItemIds.push(itemId);
  }
  function buildRetryQueue(){
    const byId=new Map(runItems.map(item=>[item.id,item]));
    const queue=[];
    for(const id of runMissedItemIds){
      if(queue.length>=12)break;
      const item=byId.get(id);
      if(item)queue.push(item);
    }
    return queue;
  }
  // Wall-clock timestamps identify the attempt. Monotonic segments measure only time available to answer.
  let attemptStartedAt=null,attemptAnsweredAt=null,attemptSegmentStart=null,attemptElapsedMs=0;
  function resetAttemptClock(){
    attemptStartedAt=null;attemptAnsweredAt=null;attemptSegmentStart=null;attemptElapsedMs=0;
  }
  function resumeAttemptClock(){
    if(document.hidden||attemptSegmentStart!==null)return;
    attemptStartedAt??=Date.now();
    attemptSegmentStart=performance.now();
  }
  function suspendAttemptClock(){
    if(attemptSegmentStart===null)return;
    attemptElapsedMs+=Math.max(0,performance.now()-attemptSegmentStart);
    attemptSegmentStart=null;
  }
  function markAttemptAnswered(){
    attemptAnsweredAt=Date.now();
    suspendAttemptClock();
  }
  function attemptRecordExtra(timeout){
    suspendAttemptClock();
    const startedAt=attemptStartedAt??attemptAnsweredAt??Date.now();
    const endedAt=Math.max(startedAt,attemptAnsweredAt??Date.now());
    const limit=timedExam()&&!retryAnswerActive?examSeconds*1000:600000;
    const ms=Math.min(Math.round(attemptElapsedMs),limit);
    resetAttemptClock();
    return {ms,startedAt,endedAt,timeout:!!timeout,retry:retryAnswerActive,pace:retryAnswerActive?'jikkuri':studyPace};
  }
  function queueAttempt(row){
    if(!runToken)runToken=newRunToken();
    const attempt={...row,day:localDay(new Date(row.endedAt)),runId:runToken.id,seq:runToken.seq++,gen:runToken.gen,partner:runToken.partner};
    if(!row.retry)Town.reaction(row.correct&&!row.timeout);
    pendingItemAttempts.push(attempt);
    const entry={correct:attempt.correct,day:attempt.day,seq:attempt.seq};
    entry.startedAt=attempt.startedAt;entry.endedAt=attempt.endedAt;
    if(attempt.partner)entry.partner=attempt.partner;
    if(attempt.review)entry.review=true;
    if(attempt.itemId)entry.itemId=attempt.itemId;if(attempt.packId)entry.packId=attempt.packId;
    if(attempt.ms!==undefined)entry.ms=attempt.ms;if(attempt.timeout)entry.timeout=true;if(attempt.retry){entry.retry=true;probeRetryAttemptsQueued++}if(attempt.hint)entry.hint=true;if(attempt.confirm)entry.confirm=true;if(attempt.pace)entry.pace=attempt.pace;
    const token=runToken;token.unwritten=[...token.unwritten,entry].filter(row=>!window.StudyProgress.journalAttempts(token.id,token.gen,[row]));
    scheduleItemAttemptFlush();
  }
  const LONG_RECORD_CATALOG_KEY='neko-study.long-question-catalog.v1';
  const LONG_RECORD_BACKUP_KEY='neko-study.long-question-catalog.before-import.v1';
  function normalizeLongQuestionCatalog(value){
    if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length>1000)return null;
    const normalized={};
    for(const [id,entry] of Object.entries(value)){
      if(!id||!entry||typeof entry!=='object'||typeof entry.prompt!=='string'||typeof entry.answer!=='string'||(entry.explanation!==undefined&&typeof entry.explanation!=='string'))return null;
      normalized[id]={prompt:entry.prompt,answer:entry.answer,explanation:entry.explanation||''};
    }
    return normalized;
  }
  function readLongQuestionCatalog(){try{return normalizeLongQuestionCatalog(JSON.parse(localStorage.getItem(LONG_RECORD_CATALOG_KEY)||'{}'))||{}}catch(_){return {}}}
  function restoreLongQuestionCatalogBackup(){
    try{const backup=JSON.parse(localStorage.getItem(LONG_RECORD_BACKUP_KEY)||'null');if(backup&&backup.exists&&typeof backup.raw==='string')localStorage.setItem(LONG_RECORD_CATALOG_KEY,backup.raw);else localStorage.removeItem(LONG_RECORD_CATALOG_KEY);localStorage.removeItem(LONG_RECORD_BACKUP_KEY)}catch(_){}
  }
  function rememberQuestionCatalogVariant(item,correct){
    if(!item?.id||correct||retryAnswerActive)return;
    if(runToken&&runToken.gen!==StudyProgress.currentGen())return;
    try{
      const raw=localStorage.getItem(LONG_RECORD_CATALOG_KEY),catalog=raw?JSON.parse(raw):{};
      if(!catalog||typeof catalog!=='object'||Array.isArray(catalog))return;
      if(item.longVersion===true)catalog[item.id]={prompt:String(item.prompt||''),answer:answerDisplay(item),explanation:String(item.explanation||'')};
      else delete catalog[item.id];
      const keys=Object.keys(catalog);while(keys.length>1000)delete catalog[keys.shift()];
      localStorage.setItem(LONG_RECORD_CATALOG_KEY,JSON.stringify(catalog));
    }catch(_){}
  }
  function queueItemAttempt(itemId,correct,timeout=false){
    if(mode==='singlePack')rememberQuestionCatalogVariant(runItems.find(item=>item.id===itemId),correct);
    const review=mode==='singlePack'&&singlePackReviewIds.has(itemId);
    const confirm=mode==='singlePack'&&singlePackCheckIds.has(itemId);
    const hint=questionHintUsed;
    queueAttempt({itemId,packId:selectedPack,correct,...(review?{review:true}:{}),...(confirm?{confirm:true}:{}),...(hint?{hint:true}:{}),...attemptRecordExtra(timeout)});
  }
  function queueDailyAttempt(correct,timeout=false){if(selectedPack)queueAttempt({packId:selectedPack,correct,...(questionHintUsed?{hint:true}:{}),...attemptRecordExtra(timeout)})}
  // After a failed save the answers wait (in memory and in the song journal); one more try a little later, then at the next save point.
  function afterSaveResult(result){
    if(result&&result.ok){attemptSaveFailed=false;failedRetries=0;if(result.storageFull)storageNearlyFull=true;maybeSaveSessionName();if(root.dataset.state==='selecting')renderSubjectStorageNote();return}
    if(result&&result.storageFull)storageNearlyFull=true;
    if(failedRetries<1&&pendingItemAttempts.length){failedRetries++;window.setTimeout(()=>{if(root.dataset.state!=='playing')retryItemAttemptFlush()},3000)}
    if(root.dataset.state==='selecting')renderSubjectStorageNote();
  }
  async function saveRunAfterAttempts(run){
    if(itemAttemptFlushTimer){clearTimeout(itemAttemptFlushTimer);itemAttemptFlushTimer=0}
    while(itemAttemptFlushPromise)await itemAttemptFlushPromise;
    const batch=pendingItemAttempts.splice(0);
    let result;
    try{result=await window.StudyProgress.saveRunWithAttempts(run,batch)}catch(_){result=null}
    // Answer numbers make a retry harmless, so anything not saved goes back to wait; answers from a song on swapped records are dropped.
    if(!result||!result.answersSaved&&!result.changed){pendingItemAttempts.unshift(...batch);attemptSaveFailed=true}else{pruneJournal(batch);if(result.ok)attemptSaveFailed=false}
    afterSaveResult(result);
    return result||{ok:false,reason:'このブラウザーでは成績を保存できません。今回の結果は画面で確認できます。'};
  }

  function mathQuestion(){
    resetQuestionHintState();
    const q=window.ModeLabMath.generate(opts);
    currentCorrect=q.answer;
    setText(question,`${q.a} ${q.operator} ${q.b} = ?`);setText(answer,'答えを選ぼう');
    return q.choices.map(value=>({value,display:String(value)}));
  }
  function parseDisplayedNumber(text){
    const source=String(text);
    if(/^\s*[+＋\-−－]?(?:[0-9０-９]+(?:[.．][0-9０-９]*)?|[.．][0-9０-９]+)[⁰¹²³⁴⁵⁶⁷⁸⁹]/u.test(source))return null;
    const normalized=source.normalize('NFKC').replace(/−/g,'-').replace(/,/g,'');
    const match=normalized.match(/^\s*(-?(?:\d+(?:\.\d*)?|\.\d+))\s*(.*?)\s*$/);
    const rawMatch=source.match(/^\s*[+＋\-−－]?(?:[0-9０-９]+(?:[.．][0-9０-９]*)?|[.．][0-9０-９]+)(\s*)(.*)$/);
    return match?{number:Number(match[1]),unit:match[2],displaySeparator:rawMatch?rawMatch[1]:'',displayUnit:rawMatch?rawMatch[2]:match[2]}:null;
  }
  function stableItemHash(id){
    let hash=2166136261;for(const ch of String(id)){hash^=ch.charCodeAt(0);hash=Math.imul(hash,16777619)}
    return hash>>>0;
  }
  function seededRandom(seed){let state=(seed>>>0)||0x6d2b79f5;return()=>{state=(state+0x6d2b79f5)>>>0;let value=state;value=Math.imul(value^(value>>>15),value|1);value^=value+Math.imul(value^(value>>>7),value|61);return((value^(value>>>14))>>>0)/4294967296}}
  function numericWindowData(item){
    const choices=item.choices;if(!Array.isArray(choices)||choices.length!==3)return choices;
    const parsed=choices.map(choice=>({choice,display:parseDisplayedNumber(choice.display),value:parseDisplayedNumber(choice.value)}));
    if(parsed.some(row=>!row.display||!row.value||row.display.unit!==row.value.unit||row.display.number!==row.value.number))return choices;
    const units=parsed.map(row=>row.display.unit);if(!units.every(unit=>unit===units[0]))return choices;
    const nums=parsed.map(row=>row.display.number).sort((a,b)=>a-b),d=nums[1]-nums[0];
    if(!(d>0)||Math.abs((nums[2]-nums[1])-d)>1e-9)return choices;
    const correctIndex=choices.findIndex(choice=>choice.value===item.answer);if(correctIndex<0)return choices;
    const answer=parsed[correctIndex].value.number,allNonnegative=nums.every(value=>value>=0);
    const gap=allNonnegative&&answer>0?Math.min(d,answer/2):d;
    const slots=allNonnegative?(answer>0?[0,1,2]:[0]):[0,1,2];
    if(!slots.length)return choices;
    return {choices,correctIndex,answer,gap,slots,unit:units[0],displaySeparator:parsed[correctIndex].display.displaySeparator,displayUnit:parsed[correctIndex].display.displayUnit};
  }
  function balanceNumericChoices(item,pool=items,random=Math.random){
    const data=numericWindowData(item);if(!data||!data.slots)return item.choices;
    const {choices,correctIndex,answer,gap:d}=data;
    const target=data.slots[Math.min(data.slots.length-1,Math.floor(random()*data.slots.length))];
    const sourceDisplay=String(choices[correctIndex].display);
    const sourceDigits=Math.max(...choices.map(choice=>{
      const match=String(choice.display).normalize('NFKC').match(/\.(\d+)/);return match?match[1].length:0;
    }));
    const stepDigits=(String(d).split('.')[1]||'').length;
    const digits=Math.min(8,Math.max(sourceDigits,stepDigits));
    const displayUnit=data.displayUnit;
    const generated=[0,1,2].map(index=>answer+(index-target)*d);
    return generated.map((number,index)=>{
      if(index===target)return choices[correctIndex];
      const value=Number(number.toFixed(Math.min(8,digits)));
      let numberText=value.toFixed(digits);
      if(/[０-９]/.test(sourceDisplay))numberText=numberText.replace(/[0-9]/g,digit=>String.fromCharCode(digit.charCodeAt(0)+0xFEE0));
      if(/[．]/.test(sourceDisplay))numberText=numberText.replace(/\./g,'．');
      if(sourceDisplay.includes('−'))numberText=numberText.replace(/-/g,'−');
      if(sourceDisplay.includes('－'))numberText=numberText.replace(/-/g,'－');
      const text=`${numberText}${data.displaySeparator}${data.displayUnit}`;
      return {value:text,display:text};
    });
  }
  function categoryIsAnswerClue(item){
    const normalize=value=>String(value??'').normalize('NFKC').trim();
    const category=normalize(item.category);if(!category)return false;
    if(category===normalize(item.answer))return true;
    const choices=Array.isArray(item.choices)?item.choices:[];
    for(const choice of choices){
      const display=normalize(choice.display);
      if(display&&(category===display||display.includes(category)||(Array.from(display).length>=2&&category.includes(display))))return true;
    }
    return false;
  }
  function singlePackQuestion(){
    currentPackItem=runItems[questionIndex];currentCorrect=currentPackItem.answer;
    resetQuestionHintState();
    renderQuestionEyebrow(singlePackReviewIds.has(currentPackItem.id),singlePackCheckIds.has(currentPackItem.id));
    renderPrompt(currentPackItem.prompt);
    window.StudyFigures?.present(currentPackItem);
    setText(answer,currentPackItem.category&&!categoryIsAnswerClue(currentPackItem)?currentPackItem.category:'答えを選ぼう');
    return presentNumericChoices(currentPackItem,items,Math.random);
  }
  function presentNumericChoices(item,pool,random,disableBalance=false,forceFour=false){
    let sourceChoices=item.choices;
    if(!forceFour&&!isJikkuriPace()&&sourceChoices.length===4){
      const answer=sourceChoices.find(choice=>choice.value===item.answer);
      const wrong=sourceChoices.filter(choice=>choice.value!==item.answer).slice(0,2);
      sourceChoices=answer?[answer,...wrong]:sourceChoices.slice(0,3);
    }
    const choices=disableBalance?sourceChoices:balanceNumericChoices({...item,choices:sourceChoices},pool,random);
    return shuffle(choices.slice(),random);
  }
  function answerDisplay(item){const choice=item.choices.find(row=>row.value===item.answer);return choice?choice.display:String(item.answer)}
  function shortExplanation(item){const text=String(item&&item.explanation||'').replace(/\s+/g,' ').trim();return text.length>64?text.slice(0,61)+'…':text}
  function fullExplanation(item){return String(item&&item.explanation||'').replace(/\s+/g,' ').trim()}
  const RETRY_PRAISE=['いいね！','よくできた！','その調子！'];
  function gradeName(g){return g||''}
  function spellingWord(){
    resetQuestionHintState();
    if(usedWords>=wordPool.length){shuffle(wordPool);usedWords=0}
    currentWord=wordPool[usedWords++];wordHadError=false;wordCounted=false;
    question.dataset.answer=currentWord.answer;
    setText(question,currentWord.meaning||currentWord.prompt);setText(answer,(currentWord.category||'')+' · '+gradeName(currentWord.grade));
    wordSlotStart=questionIndex*questionStep;
    paintAnswerReveals();
    answerDeadline=wordSlotStart+questionStep;
    currentCorrect=currentWord.answer;
    activeQuestion=true;
    paintChoices(spellingChoices(currentWord),answerDeadline);
  }
  // Common traps and short words where a vowel swap can form another word.
  const spellingExamples={
    garden:['gardin','gardan','gaden','gardne'],
    February:['Febuary','Feburary','Febrary','Februery'],
    beautiful:['beautifull','beutiful','beauitful','beauteful'],
    congratulate:['congradulate','congratullate','congratulete','congragulate'],
    necessary:['neccessary','necesary','nessesary','necesarry'],
    different:['diferent','diffrent','diffarent','differant'],
    receive:['recieve','receve','receeve','reseive'],
    friend:['freind','frend','friand','frient'],
    beginning:['begining','begginning','beggining','beginneng'],
    practice:['pracktice','practic','practece','practcie'],
    cat:['kat','catt','cta'],dog:['dogg','dgo','daug'],sun:['sunn','suun','snu'],
    red:['redd','rehd','rde'],egg:['eg','egge','eeg'],
    bed:['bedd','beed','bde'],bag:['bagg','baag','bga'],hot:['hott','haut','hto'],
    run:['runn','ruun','rnu'],leg:['legg','leeg','lge'],arm:['arrm','arme','amr'],
    sky:['skie','skai','skye'],eye:['ey','eey','eyee'],key:['kee','kye','keyy']
  };
  function spellingChoices(word){
    const answer=word.answer;
    const candidates=spellingExamples[answer];
    let distractors;
    if(candidates){
      distractors=shuffle(candidates.slice()).slice(0,3);
    }else{
      // Keep each error local. Preserve capitalization and avoid arbitrary chunks.
      const vowels={a:'eo',e:'ia',i:'ey',o:'au',u:'oa',y:'i'};
      const variants=new Set(),swaps=[],lengthChanges=[];
      for(let i=1;i<answer.length;i++){
        const prev=answer[i-1],ch=answer[i],prefix=answer.slice(0,i),suffix=answer.slice(i+1);
        for(const v of vowels[ch]||'')variants.add(prefix+v+suffix);
        if(ch===prev)lengthChanges.push(prefix+suffix);
        else if(prev===prev.toLowerCase() && (vowels[ch]||vowels[prev]))
          swaps.push(answer.slice(0,i-1)+ch+prev+suffix);
        if(/[bdgklmnprst]/.test(ch)&&vowels[prev]&&vowels[answer[i+1]])
          lengthChanges.push(prefix+ch+ch+suffix);
      }
      const options=shuffle([...variants].filter(value=>!/(.)\1\1/.test(value)));
      const transpositions=shuffle(swaps.filter(value=>!/(.)\1\1/.test(value)));
      const other=shuffle([...lengthChanges,...options.slice(1)]);
      distractors=[...options.slice(0,1),...transpositions.slice(0,1),...other,...transpositions.slice(1)].slice(0,3);
    }
    if(distractors.length!==3)throw Error('つづりの候補が足りません: '+answer);
    return shuffle([answer,...distractors]).map(value=>({value,display:value}));
  }
  function compareSpelling(selected,correct){
    let start=0,end=0;
    while(start<selected.length&&selected[start]===correct[start])start++;
    while(end<Math.min(selected.length,correct.length)-start&&selected.at(-1-end)===correct.at(-1-end))end++;
    answerReveal.replaceChildren();
    for(const [label,value] of [['選んだ答え',selected],['正解',correct]]){
      const row=document.createElement('span'),tag=document.createElement('span');
      const text=document.createElement('b'),mark=document.createElement('mark');
      row.className='spelling-comparison';
      tag.textContent=label;text.lang='en';
      const stop=value.length-end;
      mark.textContent=value.slice(start,stop);
      text.append(value.slice(0,start),mark,value.slice(stop));
      row.append(tag,text);answerReveal.append(row);
    }
    const retry=document.createElement('button');
    retry.type='button';retry.className='spell-again';retry.textContent='もう一度解く';
    retry.onclick=practiceSpelling;
    answerReveal.append(retry);
    answerReveal.hidden=false;
  }
  // Practice stays inside the paused review. No new attempt or score is recorded.
  function practiceSpelling(){
    if(root.dataset.state!=='playing'||!jikkuriReview||jikkuriReview.until!==Infinity)return;
    const choices=visibleChoiceValues.map(value=>({value,display:value}));
    const old=visibleChoiceValues.indexOf(currentCorrect);
    shuffle(choices);
    if(choices[old].value===currentCorrect){
      const other=(old+1+Math.floor(Math.random()*3))%4;
      [choices[old],choices[other]]=[choices[other],choices[old]];
    }
    clearAnswerReveal();setFeedback('');
    setText(answer,'練習中 · 点数は変わりません');
    jikkuriReview.practicing=true;activeQuestion=true;
    assignChoiceButtons(choices);
    choiceButtons[0].focus({preventScroll:true});
  }
  function gradePractice(index){
    const ok=visibleChoiceValues[index]===currentCorrect;
    activeQuestion=false;jikkuriReview.practicing=false;
    for(const b of choiceButtons)b.disabled=true;
    choiceButtons[index].classList.add(ok?'correct':'wrong');
    playFeedbackSfx(ok?'correct':'wrong');
    if(ok){
      spellingMisses.at(-1).mastered=true;
      setText(answer,'解き直し正解！　'+currentWord.answer);
      playSmallCheer();
      jikkuriNextButton.focus({preventScroll:true});
    }else{
      choiceButtons[visibleChoiceValues.indexOf(currentCorrect)].classList.add('correct-answer');
      setText(answer,'');
      compareSpelling(visibleChoiceDisplays[index],currentCorrect);
      answerReveal.querySelector('button').focus({preventScroll:true});
    }
  }
  function fitVisibleChoiceLabels(){
    if(!activeQuestion)return;
    const canvas=paintChoices.measureCanvas||(paintChoices.measureCanvas=document.createElement('canvas'));
    const ctx=paintChoices.measureContext||(paintChoices.measureContext=canvas.getContext('2d'));
    const visible=choiceButtons.filter(button=>!button.hidden);
    for(let i=0;i<choiceButtons.length;i++){
      const b=choiceButtons[i];if(b.hidden)continue;
      b.style.removeProperty('font-size');
    }
    let sharedSize=visible.length?Math.min(...visible.map(button=>parseFloat(getComputedStyle(button).fontSize)||16)):16;
    for(let i=0;i<choiceButtons.length;i++){
      const b=choiceButtons[i];if(b.hidden)continue;
      const display=String(b.textContent||visibleChoiceDisplays[i]||'');if(!display.trim())continue;
      const tokens=display.trim().split(/\s+/).filter(Boolean);
      if(!tokens.length)continue;
      const style=getComputedStyle(b);ctx.font=`${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const available=Math.max(1,b.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight));
      const baseSize=parseFloat(style.fontSize)||sharedSize;
      if(/[A-Za-z]/.test(display)){
        let widest=0;for(let token=0;token<tokens.length;token++)widest=Math.max(widest,ctx.measureText(tokens[token]).width);
        if(widest>available)sharedSize=Math.min(sharedSize,Math.max(11,baseSize*available/widest));
      }
      const fullWidth=ctx.measureText(display).width;
      if(fullWidth>available*2)sharedSize=Math.min(sharedSize,Math.max(11,baseSize*available*2/fullWidth));
    }
    for(let i=0;i<visible.length;i++)visible[i].style.fontSize=sharedSize+'px';
  }
  function syncChoiceLayout(){
    const container=root.querySelector('.choices');if(!container)return;
    const buttons=choiceButtons.filter(button=>!button.hidden);
    container.dataset.qsChoiceCount=String(buttons.length);
    container.classList.toggle('long-spelling',mode==='spelling'&&buttons.some(b=>b.textContent.length>=9));
    if(buttons.length!==4){delete container.dataset.qsChoiceLayout;return}
    container.dataset.qsChoiceLayout='two-by-two';
    const wraps=button=>{
      const range=document.createRange();range.selectNodeContents(button);
      const lines=new Set(Array.from(range.getClientRects(),rect=>Math.round(rect.top)));
      range.detach();
      return lines.size>3;
    };
    if(buttons.some(wraps))container.dataset.qsChoiceLayout='four-rows';
  }
  function paintChoices(choices,deadline){
    const beat=songPosition(),seconds=Math.max(.12,(deadline-beat)*60/opts.bpm);
    const mathQuestion=mode==='math100';
    const fall=Math.max(.18,Math.min(mathQuestion?MATH_TIMING.choiceFallSeconds:opts.baseFallSeconds,seconds*(mathQuestion?MATH_TIMING.choiceFallFraction:.72)*(mathQuestion?1:1-speedGain)));
    root.dataset.choiceStartBeat=String(beat);root.dataset.choiceDeadlineBeat=String(deadline);
    if(barResumeTimer){clearTimeout(barResumeTimer);barResumeTimer=0}
    if(isJikkuriPace()){
      timeBarFill.classList.remove('is-running','is-locked','is-red','is-yellow');
      timeBarFill.style.removeProperty('--accept-time');
      assignChoiceButtons(choices,fall);
      for(let i=0;i<4;i++)choiceButtons[i].classList.add('falling');
      resumeAttemptClock();
      if(timedExam())examEnd=performance.now()+examSeconds*1000;
      beginJikkuriHold();
      return;
    }
    timeBarFill.classList.remove('is-running','is-locked');timeBarFill.style.setProperty('--accept-time',seconds+'s');countdownRedBeat=null;countdownYellowBeat=null;updateTimeBarColor(beat,deadline);
    assignChoiceButtons(choices,fall);
    void choiceButtons[0].offsetWidth;
    const laidOutBeat=songPosition();
    prepareCountdownPlan(laidOutBeat,deadline);
    updateTimeBarColor(laidOutBeat,deadline);
    timeBarFill.classList.add('is-running');
    for(let i=0;i<4;i++)choiceButtons[i].classList.add('falling');
    resumeAttemptClock();
    scheduleCountdownSfx(laidOutBeat,deadline);
  }
  function assignChoiceButtons(choices,fall=1){
    visibleChoiceValues.length=0;visibleChoiceDisplays.length=0;
    for(let i=0;i<choiceButtons.length;i++){
      const b=choiceButtons[i],choice=choices[i];b.hidden=!choice;
      if(!choice){b.disabled=true;continue}
      const v=String(choice.display);visibleChoiceValues[i]=choice.value;visibleChoiceDisplays[i]=v;
      b.className='choice';b.disabled=false;b.removeAttribute('aria-disabled');b.style.setProperty('--fall-time',fall+'s');
      if(b.textContent!==v){b.textContent=v;b.lang=/^[A-Za-z][A-Za-z -]*$/.test(v)?'en':'ja'}
      b.dataset.index=String(i);b.setAttribute('aria-label',`選択肢 ${i+1}: ${v}`);
    }
    fitVisibleChoiceLabels();
    syncChoiceLayout();
    updateChoiceHintButton();
  }
  function updateTimeBarColor(beat,deadline){
    const redAt=countdownRedBeat===null?deadline-opts.bpm/60:countdownRedBeat,yellowAt=countdownYellowBeat===null?deadline-3*opts.bpm/60:countdownYellowBeat,red=beat>=redAt,yellow=beat>=yellowAt;
    if(timeBarFill.classList.contains('is-red')!==red)timeBarFill.classList.toggle('is-red',red);
    if(timeBarFill.classList.contains('is-yellow')!==yellow)timeBarFill.classList.toggle('is-yellow',yellow);
  }
  function calculateCountdownPlan(startBeat,deadlineBeat,bpm,chartEndBeat){
    const beats=[],seconds=[],latest=Math.min(deadlineBeat,chartEndBeat),minBeat=startBeat+COUNTDOWN.beatMargin,beatSeconds=bpm/60;
    let redBeat=null;
    for(let i=0;i<COUNTDOWN.seconds.length;i++){
      const sec=COUNTDOWN.seconds[i],raw=deadlineBeat-sec*beatSeconds;
      if(raw<=startBeat+1e-7||raw>=latest)continue;
      let target=Math.round(raw);
      if(target<=minBeat||target>=latest){
        if(raw<=minBeat||raw>=latest)continue;
        target=raw;
      }
      let duplicate=beats.some(beat=>Math.abs(beat-target)<1e-7);
      if(duplicate){target=raw;if(target<=minBeat||target>=latest)continue;duplicate=beats.some(beat=>Math.abs(beat-target)<1e-7);if(duplicate)continue}
      beats.push(target);seconds.push(sec);if(redBeat===null||target>redBeat)redBeat=target;
    }
    const span=deadlineBeat-startBeat,shortWindow=span<3*beatSeconds;
    const yellowBeat=beats.length?Math.min(beats[0],startBeat+span*.5):shortWindow?startBeat+span*.5:deadlineBeat-3*beatSeconds;
    const dangerBeat=redBeat===null?(shortWindow?startBeat+span*.75:deadlineBeat-beatSeconds):redBeat;
    return {beats,seconds,redBeat:dangerBeat,yellowBeat};
  }
  function prepareCountdownPlan(startBeat,deadlineBeat){
    countdownCueDeadline=deadlineBeat;countdownCueBeats.length=0;countdownCueSeconds.length=0;
    const plan=calculateCountdownPlan(startBeat,deadlineBeat,opts.bpm,chart?chart.lengthBeats:deadlineBeat);
    countdownRedBeat=plan.redBeat;countdownYellowBeat=plan.yellowBeat;
    for(let i=0;i<plan.beats.length;i++){countdownCueBeats.push(plan.beats[i]);countdownCueSeconds.push(plan.seconds[i])}
  }
  function freezeQuestionTimer(){timeBarFill.classList.add('is-locked')}
  function resumeQuestionTimer(delayMs=0){
    if(!activeQuestion)return;
    if(barResumeTimer){clearTimeout(barResumeTimer);barResumeTimer=0}
    if(delayMs<=0){timeBarFill.classList.remove('is-locked');return}
    timeBarFill.classList.add('is-locked');
    barResumeTimer=window.setTimeout(()=>{barResumeTimer=0;if(root.dataset.state==='playing')timeBarFill.classList.remove('is-locked')},delayMs);
  }
  function openMath(){
    activeQuestion=true;answerDeadline=(questionIndex+1)*questionStep;
    paintChoices(mathQuestion(),answerDeadline);
  }
  function openQuestion(index){
    if(ended||index>=questionLimit)return;
    resetAttemptClock();
    if(mode!=='singlePack')window.StudyFigures?.present(null);
    examClock.hidden=!timedExam();
    setText(examClock,'残り '+examSeconds+' 秒');
    questionIndex=index;root.dataset.question=String(questionIndex);
    setText($('rhythmCount'),`${index+1} / ${questionLimit}`);
    if(mode!=='spelling'){setText(answer,'');clearAnswerReveal()}
    if(mode==='math100')openMath();else if(mode==='singlePack'){activeQuestion=true;answerDeadline=(questionIndex+1)*questionStep;paintChoices(singlePackQuestion(),answerDeadline)}else spellingWord();
    expireAnswerReveals(performance.now());
    if(mode==='spelling'&&!previousAnswer.hidden&&feedback.dataset.kind==='timeout')setText(timeoutBadge,'前の語が時間切れ');
    if(performance.now()>=feedbackUntil){feedbackUntil=0;feedback.dataset.kind='';timeoutBadge.hidden=true;panel.dataset.timeoutFlash='';setText(feedback,silentRun&&index===0?'音声を使わずにプレイ中':'')}
    syncQuizStagePresentation();
    if(runActionName!=='cheer')setRunOrQuizIdle();
  }
  function updateScore(){
    setText(scoreEl,mode==='spelling'?`完成 ${score}語`:`正解 ${score}問`);
    setText(comboEl,mode==='spelling'?`コンボ ${combo}語`:`コンボ ${combo}`);root.dataset.score=String(score);root.dataset.combo=String(combo);
    const milestone=combo>=5&&combo%5===0;
    comboEl.dataset.active=combo>=2?'1':'0';comboEl.dataset.milestone=milestone?'1':'0';
    if(combo!==shownCombo){
      comboEl.classList.remove('combo-pop','combo-break','combo-milestone');
      const animationClass=combo===0&&shownCombo>0?'combo-break':milestone?'combo-milestone':'combo-pop';
      requestAnimationFrame(()=>comboEl.classList.add(animationClass));
      shownCombo=combo;
    }
    syncQuizStagePresentation();
  }
  function showJudgement(kind,button){
    if(window.QuizStage?.isActive()){
      clearSmallCheer();smallCheerPending=0;
      if(actions.cheer){clearActionCleanup(actions.cheer);actions.cheer.stop();if(runAction===actions.cheer){runAction=null;runActionName='idle'}}
    }
    root.classList.remove('answer-correct-flash','answer-wrong-flash');
    const flashClass=kind==='correct'?'answer-correct-flash':'answer-wrong-flash';
    const buttonClass=kind==='correct'?'answer-bounce':'answer-shake';
    requestAnimationFrame(()=>{
      root.classList.add(flashClass);
      if(button&&button.classList.contains(kind))button.classList.add(buttonClass);
    });
    if(window.QuizStage?.isActive()&&(kind==='correct'||kind==='wrong'))window.QuizStage.onJudgement(kind);
  }
  function stopFeedbackSfx(){
    const effectGain=output&&output.sfxGain,context=audioContext;
    if(effectGain&&context&&context.state!=='closed')try{effectGain.gain.cancelScheduledValues(context.currentTime);effectGain.gain.setValueAtTime(0,context.currentTime)}catch(_){effectGain.gain.value=0}
    while(activeSfxOscillators.length){const osc=activeSfxOscillators.pop();osc.onended=null;try{osc.stop()}catch(_){}try{osc.disconnect()}catch(_){}}
  }
  function playFeedbackSfx(kind,allowAtSongEnd=false){
    const context=audioContext,base=output&&output.sfxGain;
    // Feedback has its own gain. It need not wait for the music's restart lead-in.
    if(!soundPrefs.effects||!base||!context||!chart||silentRun||ended||root.dataset.state!=='playing'||context.state!=='running'||(!allowAtSongEnd&&songPosition()>=chart.lengthBeats))return;
    const now=context.currentTime,correct=kind==='correct',peak=correct ? .3 : .22;
    const notes=correct?[[1320,0,.07],[1760,.075,.075]]:[[150,0,.12],[150,.16,.12]];
    try{
      const param=base.gain;param.cancelScheduledValues(now);param.setValueAtTime(0,now);
      for(let i=0;i<notes.length;i++){
        const [frequency,offset,duration]=notes[i],osc=context.createOscillator();osc.type=correct?'sine':'square';osc.frequency.setValueAtTime(frequency,now+offset);osc.connect(base);
        param.setValueAtTime(0,now+offset);param.linearRampToValueAtTime(peak,now+offset+.004);param.exponentialRampToValueAtTime(.001,now+offset+duration);
        activeSfxOscillators.push(osc);osc.onended=()=>{try{osc.disconnect()}catch(_){}const index=activeSfxOscillators.indexOf(osc);if(index>=0)activeSfxOscillators.splice(index,1)};
        osc.start(now+offset);osc.stop(now+offset+duration);
      }
    }catch(_){stopFeedbackSfx()}
  }
  function stopCountdownSfx(stopAtAudioTime){
    const context=audioContext,stopAt=Number.isFinite(stopAtAudioTime)?stopAtAudioTime:context&&context.state!=='closed'?context.currentTime:null;
    while(activeCountdownOscillators.length){const osc=activeCountdownOscillators.pop();osc.onended=null;try{if(Number.isFinite(stopAt))osc.stop(stopAt);else osc.stop()}catch(_){}try{osc.disconnect()}catch(_){}if(osc.countdownEnvelope)try{osc.countdownEnvelope.disconnect()}catch(_){}}
  }
  function scheduleCountdownSfx(fromBeat,deadlineBeat,allowPaused=false){
    stopCountdownSfx();
    const context=audioContext,base=output&&output.countdownGain;
    const state=root.dataset.state,canSchedule=state==='playing'||allowPaused&&state==='paused';
    if(!base||!context||!chart||silentRun||ended||!activeQuestion||!canSchedule||context.state!=='running')return;
    const bpm=opts.bpm,latest=Math.min(deadlineBeat,chart.lengthBeats);
    if(!countdownCueBeats.length){updateTimeBarColor(fromBeat,deadlineBeat);return}
    try{
      for(let i=0;i<countdownCueBeats.length;i++){
        const beat=countdownCueBeats[i],sec=countdownCueSeconds[i];
        if(beat<=fromBeat+1e-7||beat>=latest)continue;
        const when=songStart+beat*60/bpm;
        if(when<=context.currentTime||when>=songStart+latest*60/bpm)continue;
        const osc=context.createOscillator(),envelope=context.createGain();
        osc.type='triangle';osc.frequency.setValueAtTime(sec===1?COUNTDOWN.lastFrequency:COUNTDOWN.frequency,when);
        envelope.gain.setValueAtTime(.0001,when);envelope.gain.linearRampToValueAtTime(1,when+.004);envelope.gain.exponentialRampToValueAtTime(.0001,when+COUNTDOWN.duration);
        osc.connect(envelope);envelope.connect(base);osc.countdownEnvelope=envelope;activeCountdownOscillators.push(osc);
        osc.onended=()=>{try{osc.disconnect()}catch(_){}try{envelope.disconnect()}catch(_){}const index=activeCountdownOscillators.indexOf(osc);if(index>=0)activeCountdownOscillators.splice(index,1)};
        osc.start(when);osc.stop(when+COUNTDOWN.duration);
      }
    }catch(_){stopCountdownSfx()}
    updateTimeBarColor(fromBeat,deadlineBeat);
  }
  function countWordMiss(expired=false,selected=''){
    if(wordCounted)return;
    spellingMisses.push({word:currentWord,expired,mastered:false});
    wrong++;wordHadError=true;combo=0;speedGain=0;
    setText(answer,'');
    wordCounted=true;answered++;queueDailyAttempt(false,expired);
    if(selected&&isJikkuriPace()){
      compareSpelling(selected,currentWord.answer);
      updateScore();return;
    }
    const lead=expired?'時間切れ: 正しいつづりは':'正しいつづりは';
    showAnswerReveal(`${lead} ${currentWord.answer}`,`spelling:${wordSlotStart}`);
    updateScore();
  }
  function beginAnswerReview(kind,duration){
    const review={beat:songPosition(),until:performance.now()+duration};
    jikkuriReview=review;
    void endJikkuriHold().then(()=>{
      if(jikkuriReview===review)playFeedbackSfx(kind);
    });
  }
  function missCurrent(expired){
    if(!activeQuestion)return;
    if(isJikkuriPace()&&expired&&!timedExam())return;
    markAttemptAnswered();
    stopCountdownSfx();
    if(timedExam())beginAnswerReview('wrong',2200);
    else playFeedbackSfx('wrong',!!expired&&songPosition()>=chart.lengthBeats);
    activeQuestion=false;freezeQuestionTimer();for(const b of choiceButtons)b.disabled=true;updateChoiceHintButton();
    if(expired&&mode!=='spelling'){
      const prompt=question.textContent;
      const answerText=mode==='singlePack'?answerDisplay(currentPackItem):String(currentCorrect);
      timedOutQuestions.push({prompt,answer:answerText});
    }
    if(mode==='spelling'){
      countWordMiss(expired);
      setFeedback(expired?'× 時間切れ':'× ミス',expired);
    }else if(mode==='singlePack'){
      answered++;wrong++;combo=0;speedGain=0;noteRunMiss(currentPackItem.id);
      queueItemAttempt(currentPackItem.id,false,expired);
      window.StudyFigures?.present(currentPackItem,true,false);
      if(!expired){const reveal=`正解: ${answerDisplay(currentPackItem)}${shortExplanation(currentPackItem)?' · '+shortExplanation(currentPackItem):''}`;setText(answer,reveal)}
      setFeedback(expired?'× 時間切れ':'× ミス',expired);updateScore();
    }else{
      answered++;wrong++;combo=0;speedGain=0;
      queueDailyAttempt(false,expired);
      const reveal=`正解は ${currentCorrect}`;
      if(!expired){setText(answer,reveal);showAnswerReveal(reveal,`math:${questionIndex}`)}
      setFeedback(expired?'× 時間切れ':'× ミス',expired);updateScore();
    }
    setRunOrQuizIdle();
  }
  function setFeedback(text,timeout=false){
    feedbackUntil=timeout?performance.now()+TIMEOUT_FEEDBACK_MS:0;
    feedback.dataset.kind=timeout?'timeout':text.startsWith('○')?'correct':text.startsWith('×')?'wrong':'';
    if(timeout)setText(timeoutBadge,'× 時間切れ');
    timeoutBadge.hidden=!timeout||mode==='spelling';
    panel.dataset.timeoutFlash=timeout&&mode!=='spelling'?'1':'';
    setText(feedback,timeout?'':text);
  }
  function select(index){
    if(retryAnswerActive)return void selectRetryAnswer(index);
    if(document.hidden||root.dataset.state!=='playing'||ended||!activeQuestion||index<0||index>=visibleChoiceValues.length)return;
    if(jikkuriReview?.practicing)return gradePractice(index);
    if(choiceButtons[index]?.classList.contains('hint-eliminated'))return;
    if(checkExamClock())return;
    examClock.hidden=true;
    if(!isJikkuriPace()&&songPosition()>=answerDeadline){missCurrent(true);return}
    markAttemptAnswered();
    const b=choiceButtons[index],correct=valueAtPositionIsCorrect(visibleChoiceValues,index,currentCorrect);
    activeQuestion=false;stopCountdownSfx();freezeQuestionTimer();for(const c of choiceButtons)c.disabled=true;updateChoiceHintButton();
    const jikkuri=isJikkuriPace(),kind=correct?'correct':'wrong';
    if(jikkuri)beginAnswerReview(kind,correct?650:Infinity);
    else playFeedbackSfx(kind);
    if(mode==='singlePack')window.StudyFigures?.present(currentPackItem,true,jikkuri&&!correct);
    if(correct){
      combo++;bestCombo=Math.max(bestCombo,combo);updateScore();setFeedback('○ 正解');b.classList.add('correct');showJudgement('correct',b);
      if(window.QuizStage?.isActive())setRunOrQuizIdle();
      else if(combo>=5&&combo%5===0)celebrateCombo();else playSmallCheer();
      if(mode==='spelling'){
        answered++;
        queueDailyAttempt(true);
        score++;
        unlockedThisRun.add(currentWord.id);
        wordCounted=true;
        setText(answer,currentWord.answer+' · '+gradeName(currentWord.grade));
        updateScore();
      }else if(mode==='singlePack'){
        score++;answered++;unlockedThisRun.add(currentPackItem.id);queueItemAttempt(currentPackItem.id,true);speedGain=Math.min(opts.maxSpeedGain,combo*opts.successSpeedGain);updateScore();
        const explanation=shortExplanation(currentPackItem);setText(answer,explanation?`正解 · ${explanation}`:'正解！');
      }else{
        score++;answered++;queueDailyAttempt(true);speedGain=Math.min(opts.maxSpeedGain,combo*opts.successSpeedGain);updateScore();
      }
    }else{
      b.classList.add('wrong');wordHadError=true;
      const correctIndex=visibleChoiceValues.indexOf(currentCorrect);
      if(correctIndex>=0&&choiceButtons[correctIndex])choiceButtons[correctIndex].classList.add('correct-answer');
      showJudgement('wrong',b);
      if(mode==='spelling'){
        countWordMiss(false,visibleChoiceDisplays[index]);setFeedback('× ミス');
      }else if(mode==='singlePack'){
        answered++;wrong++;combo=0;speedGain=0;noteRunMiss(currentPackItem.id,index);queueItemAttempt(currentPackItem.id,false);
        const explanation=jikkuri?fullExplanation(currentPackItem):shortExplanation(currentPackItem);
        const reveal=`正解: ${answerDisplay(currentPackItem)}${explanation?' · '+explanation:''}`;
        setText(answer,reveal);setFeedback('× ミス');updateScore();
      }else{
        answered++;wrong++;combo=0;speedGain=0;queueDailyAttempt(false);setFeedback('× ミス');
        const reveal=`正解は ${currentCorrect}`;
        setText(answer,reveal);showAnswerReveal(reveal,`math:${questionIndex}`);updateScore();
      }
      setRunOrQuizIdle();
      if(jikkuri){
        jikkuriNextButton.textContent=questionIndex+1<questionLimit?'次の問題へ':'結果を見る';
        jikkuriNextButton.hidden=false;
        answer.scrollTop=0;
        jikkuriNextButton.focus({preventScroll:true});
      }
    }
  }
  function advanceJikkuriReview(){
    const review=jikkuriReview;
    if(review.practicing)activeQuestion=false;
    const restoreFocus=document.activeElement===jikkuriNextButton;
    jikkuriNextButton.hidden=true;
    if(questionIndex+1<questionLimit){
      review.beat=(questionIndex+1)*questionStep;
      if(mode==='spelling')clearAnswerReveal();
      openQuestion(questionIndex+1);
    }else{
      jikkuriReview=null;
      finish();
      return;
    }
    jikkuriReview=null;
    if(restoreFocus)choiceButtons.find(button=>!button.hidden&&!button.disabled)?.focus({preventScroll:true});
  }
  function songPosition(){
    if(jikkuriReview)return jikkuriReview.beat;
    if(jikkuriHold)return jikkuriHoldBeat;
    if(root.dataset.state==='paused')return pauseBeat;
    if(silentRun)return Math.max(0,(performance.now()-songStart)*opts.bpm/60000);
    if(!audioContext)return lastBeat;
    return songPositionAtAudioTime(audioContext,audioContext.currentTime);
  }
  function jikkuriBlocksAutoPause(){return jikkuriHold||jikkuriResuming}
  function beginJikkuriHold(){
    if(!isJikkuriPace()||jikkuriHold||jikkuriResuming||root.dataset.state!=='playing')return;
    jikkuriHoldGen++;
    jikkuriHold=true;
    jikkuriHoldBeat=Number(root.dataset.choiceStartBeat);
    if(!Number.isFinite(jikkuriHoldBeat))jikkuriHoldBeat=songPosition();
    if(audioContext&&!silentRun){
      stopCountdownSfx();
      jikkuriAudioPromise=suspendPausedAudio(audioContext);
    }
  }
  async function endJikkuriHold(){
    if(!jikkuriHold)return;
    const beat=jikkuriHoldBeat,gen=jikkuriHoldGen;
    jikkuriResuming=true;
    const releaseHold=()=>{
      if(gen!==jikkuriHoldGen)return;
      jikkuriHold=false;
      jikkuriResuming=false;
    };
    if(!audioContext||silentRun){
      if(root.dataset.state==='playing'){songStart=performance.now()-beat*60000/opts.bpm;lastBeat=beat}
      releaseHold();
      return;
    }
    if(root.dataset.state!=='playing'){releaseHold();return}
    try{await jikkuriAudioPromise}catch(_){}
    if(gen!==jikkuriHoldGen||!jikkuriHold||root.dataset.state!=='playing'){releaseHold();return}
    if(audioContext.state!=='running'){
      try{await audioContext.resume()}catch(_){}
    }
    if(gen!==jikkuriHoldGen||!jikkuriHold||root.dataset.state!=='playing'){releaseHold();return}
    if(audioContext.state==='running'){
      const resumeAudioAt=rescheduleSourceAtBeat(audioContext,beat);
      if(Number.isFinite(resumeAudioAt)&&jikkuriReview?.until!==Infinity)restorePausedAudioOutput(audioContext,resumeAudioAt);
      lastBeat=beat;
    }
    releaseHold();
  }
  function songPositionAtAudioTime(context,audioTime){
    if(silentRun)return Math.max(0,(performance.now()-songStart)*opts.bpm/60000);
    if(!context||!Number.isFinite(audioTime))return lastBeat;
    if(audioTime<songResumeAt)return songResumeBeat;
    return Math.max(0,(audioTime-songStart)*opts.bpm/60);
  }
  function stopOwnedAudio(context,sourceNode,outputNode){
    stopFeedbackSfx();stopCountdownSfx();
    if(sourceNode){try{sourceNode.stop()}catch(_){}try{sourceNode.disconnect()}catch(_){}}
    if(context)context.onstatechange=null;
    if(outputNode&&outputNode.destination){try{outputNode.destination.disconnect()}catch(_){}}
    if(outputNode&&outputNode.sfxGain){try{outputNode.sfxGain.disconnect()}catch(_){}}
    if(outputNode&&outputNode.countdownGain){try{outputNode.countdownGain.disconnect()}catch(_){}}
    if(context&&context.state!=='closed'){try{const closing=context.close();if(closing&&closing.catch)closing.catch(()=>{})}catch(_){}}
  }
  function suspendPausedAudio(context){
    const gain=output&&output.destination&&output.destination.gain;
    if(gain){
      if(context&&context.state!=='closed'){
        try{gain.cancelScheduledValues(context.currentTime);gain.setValueAtTime(0,context.currentTime)}catch(_){gain.value=0}
      }else gain.value=0;
    }
    if(!context||context.state==='closed')return Promise.resolve(true);
    try{return Promise.resolve(context.suspend()).then(()=>true,()=>false)}catch(_){return Promise.resolve(false)}
  }
  function restorePausedAudioOutput(context,when){
    const gain=output&&output.destination&&output.destination.gain;
    if(gain&&context&&context.state==='running')try{gain.setValueAtTime(1,Number.isFinite(when)?when:context.currentTime)}catch(_){gain.value=1}
  }
  // The quiz clock and sound effects work even if music is disabled or
  // rendering slowly. A late track joins the current beat, never an old run.
  async function attachBackingTrack(out,pending){
    if(out.loadingMusic||source||out!==output)return;
    out.loadingMusic=true;
    try{
      const buffer=await (pending||HidamariMusic.render(opts.chartId));
      if(out!==output||source||!soundPrefs.bgm||ended)return;
      const when=Math.max(out.currentTime+.04,songStart),offset=when-songStart;
      if(offset>=buffer.duration)return;
      const next=out.createBufferSource();
      next.buffer=buffer;next.connect(out.destination);next.start(when,offset);
      source=next;
    }catch(_){
      if(out===output&&soundPrefs.bgm){audioNotice.textContent='BGMを準備できませんでした。効果音は設定どおりに再生します。';audioNotice.hidden=false}
    }finally{out.loadingMusic=false}
  }
  function rescheduleSourceAtBeat(context,beat){
    const previous=source,buffer=previous&&previous.buffer,out=output;
    if(!context||!out||!out.destination)return false;
    const offset=Math.max(0,beat*60/opts.bpm),startAt=context.currentTime+AUDIO_RESUME_LEAD_SECONDS;
    if(!buffer){
      songStart=startAt-offset;songResumeAt=startAt;songResumeBeat=beat;lastBeat=beat;
      return startAt;
    }
    let next=null;
    try{
      if(offset<buffer.duration){next=out.createBufferSource();next.buffer=buffer;next.connect(out.destination);next.start(startAt,offset)}
      try{previous.stop(startAt)}catch(_){}
      try{previous.disconnect()}catch(_){}
      source=offset<buffer.duration?next:null;
      songStart=startAt-offset;songResumeAt=startAt;songResumeBeat=beat;lastBeat=beat;
      return startAt;
    }catch(_){
      if(next){try{next.stop()}catch(_){}try{next.disconnect()}catch(_){}}
      return false;
    }
  }
  function shouldKeepAudioPaused(context,serial){
    return root.dataset.state==='paused'&&audioContext===context&&(document.hidden||serial===pauseSerial||!pauseResumePending);
  }
  function switchToSilentClock(preservedBeat){
    if(!audioContext||silentRun)return;
    const oldContext=audioContext,oldSource=source,oldOutput=output;
    const beat=Number.isFinite(preservedBeat)?Math.max(0,preservedBeat):Math.max(lastBeat,songPosition());
    audioContext=null;source=null;output=null;silentRun=true;audioStatus='silent';songResumeAt=0;lastBeat=beat;
    songStart=performance.now()-beat*60000/opts.bpm;
    if(!jikkuriReview)setText(feedback,'音声を使わずにプレイ中');
    stopOwnedAudio(oldContext,oldSource,oldOutput);
  }
  function pauseRun(fromHistory=false){
    window.StudyFigures?.dismiss();
    if(pairAdvice.open)pairAdvice.close();
    if(root.dataset.state!=='playing'||ended)return;
    suspendAttemptClock();
    clearSmallCheer();
    if(!fromHistory)pushNav('paused');
    if(finishTimer){clearTimeout(finishTimer);finishTimer=0}
    const context=audioContext,pauseAudioTime=context&&!silentRun&&context.state!=='closed'?context.currentTime:null;
    pauseBeat=jikkuriHold||jikkuriReview||!Number.isFinite(pauseAudioTime)?songPosition():songPositionAtAudioTime(context,pauseAudioTime);
    stopFeedbackSfx();stopCountdownSfx(pauseAudioTime);
    pauseStartedAt=performance.now();pauseSerial++;pauseResumePending=false;pauseAudioViolated=false;pauseResumeExpectedSerial=-1;
    pauseScreen.hidden=false;pauseButton.hidden=true;root.dataset.state='paused';retryItemAttemptFlush();if(pendingProgressStorageRefresh)scheduleProgressStorageRefresh();$('pauseMessage').textContent='';$('continueButton').disabled=false;
    clearInterval(timer);timer=0;stopRender();settlePausedCat();for(const button of choiceButtons)button.disabled=true;
    pauseAudioPromise=suspendPausedAudio(context);
    $('continueButton').focus();
  }
  async function continueRun(fromHistory=false){
    if(root.dataset.state!=='paused'||pauseResumePending||document.hidden)return;
    const serial=++pauseSerial,beat=pauseBeat,context=audioContext;clearSmallCheer();pauseResumePending=true;$('continueButton').disabled=true;
    let audioReady=true,barResumeDelayMs=0;
    if(context&&!silentRun&&jikkuriHold&&!jikkuriReview){
      jikkuriAudioPromise=pauseAudioPromise;
    }else if(context&&!silentRun){
      if(pauseAudioViolated){
        switchToSilentClock(beat);audioNotice.textContent='音声を再開できないため、無音で続けます';audioNotice.hidden=false;pauseAudioViolated=false;
      }else{
      let timeoutId=0;
      try{
        const suspended=await Promise.race([pauseAudioPromise,new Promise(resolve=>{timeoutId=window.setTimeout(()=>resolve(false),AUDIO_RESUME_TIMEOUT_MS)})]);
        if(timeoutId)clearTimeout(timeoutId);
        audioReady=!!suspended;
        if(serial!==pauseSerial||root.dataset.state!=='paused'||document.hidden){
          if(shouldKeepAudioPaused(context,serial))pauseAudioPromise=suspendPausedAudio(context);
          return;
        }
        if(audioReady&&context.state!=='running'){
          pauseResumeExpectedSerial=serial;
          const resumed=await Promise.race([Promise.resolve(context.resume()).then(()=>true,()=>false),new Promise(resolve=>{timeoutId=window.setTimeout(()=>resolve(false),AUDIO_RESUME_TIMEOUT_MS)})]);
          if(timeoutId)clearTimeout(timeoutId);
          audioReady=!!resumed&&context.state==='running';
        }
      }catch(_){audioReady=false}
      if(timeoutId)clearTimeout(timeoutId);
      if(serial!==pauseSerial||root.dataset.state!=='paused'||document.hidden){
        if(shouldKeepAudioPaused(context,serial))pauseAudioPromise=suspendPausedAudio(context);
        return;
      }
      let resumeAudioAt=null;
      if(audioReady&&context.state==='running'){
        resumeAudioAt=rescheduleSourceAtBeat(context,beat);audioReady=Number.isFinite(resumeAudioAt);
        if(audioReady)barResumeDelayMs=Math.max(0,(resumeAudioAt-context.currentTime)*1000);
      }
      if(audioReady&&context.state==='running'){
        audioStatus='running';pauseResumeExpectedSerial=-1;
        if(jikkuriReview?.until!==Infinity)restorePausedAudioOutput(context,resumeAudioAt);
        if(activeQuestion&&!silentRun)scheduleCountdownSfx(beat,answerDeadline,true);
      }else{
        pauseResumeExpectedSerial=-1;
        switchToSilentClock(beat);
        audioNotice.textContent='音声を再開できないため、無音で続けます';audioNotice.hidden=false;
      }
      }
    }else{
      songStart=performance.now()-beat*60000/opts.bpm;lastBeat=beat;
    }
    if(serial!==pauseSerial||root.dataset.state!=='paused'||document.hidden)return;
    const pausedFor=performance.now()-pauseStartedAt;
    if(activeQuestion&&timedExam())examEnd+=pausedFor;
    for(let i=0;i<answerReveals.length;i++)answerReveals[i].until+=pausedFor;
    if(jikkuriReview&&jikkuriReview.until>0)jikkuriReview.until+=pausedFor;
    if(idleSettleTimer){clearTimeout(idleSettleTimer);idleSettleTimer=0}
    pauseScreen.hidden=true;pauseButton.hidden=false;root.dataset.state='playing';navScreen='playing';pauseResumePending=false;setRunOrQuizIdle();syncQuizStagePresentation();
    resumeQuestionTimer(barResumeDelayMs);
    for(let i=0;i<choiceButtons.length;i++)choiceButtons[i].disabled=!(activeQuestion&&!choiceButtons[i].hidden&&i<visibleChoiceValues.length);
    if(activeQuestion)resumeAttemptClock();
    if(!fromHistory&&history.state?.studyLabNav&&history.state.screen==='paused'){navResumePopPending=true;history.back()}
    startRender();timer=window.setInterval(tick,TICK_INTERVAL_MS);
    if(jikkuriReview&&!jikkuriNextButton.hidden)jikkuriNextButton.focus({preventScroll:true});else pauseButton.focus();
  }
  function handleVisibilityChange(){
    if(retryAnswerActive&&activeQuestion){
      if(document.hidden)suspendAttemptClock();else resumeAttemptClock();
    }
    if(document.hidden){
      if(root.dataset.state==='playing')pauseRun();
      else if(root.dataset.state==='results'){cancelFinishCheer();stopRender()}
      else if(root.dataset.state==='paused'){
        pauseSerial++;pauseResumePending=false;pauseResumeExpectedSerial=-1;$('continueButton').disabled=false;
        pauseAudioPromise=suspendPausedAudio(audioContext);
      }
    }
  }
  function updateProgress(beat){setProgress(Math.floor(beat/chart.lengthBeats*100))}
  function tick(){
    if(allocationProbeTarget==='tick')allocationProbeSink.push(new Array(8192).fill(0));
    if(root.dataset.state!=='playing')return;
    if(document.hidden){pauseRun();return}
    if(audioContext&&audioContext.state!=='running'&&!jikkuriBlocksAutoPause()&&!silentRun){pauseRun();return}
    tickCalls++;if(ended||!chart||(!audioContext&&!silentRun))return;
    if(checkExamClock())return;
    if(jikkuriReview){
      if(!jikkuriResuming&&performance.now()>=jikkuriReview.until)advanceJikkuriReview();
      return;
    }
    expireAnswerReveals(performance.now());
    const now=silentRun?performance.now():audioContext.currentTime;if(now<songStart)return;
    const beat=songPosition();if(!jikkuriHold&&beat<lastBeat)return;lastBeat=beat;updateProgress(beat);if(activeQuestion&&!isJikkuriPace())updateTimeBarColor(beat,answerDeadline);
    if(feedbackUntil&&performance.now()>=feedbackUntil){feedbackUntil=0;if(feedback.dataset.kind==='timeout'){feedback.dataset.kind='';timeoutBadge.hidden=true;panel.dataset.timeoutFlash='';setText(feedback,'')}}
    if(activeQuestion&&beat>=answerDeadline&&!isJikkuriPace())missCurrent(true);
    const scheduled=Math.floor(beat/questionStep);
    if(!activeQuestion&&scheduled>questionIndex&&scheduled<questionLimit)openQuestion(scheduled);
    if(beat>=chart.lengthBeats){
      if(isJikkuriPace()&&activeQuestion)return;
      if(activeSfxOscillators.length){if(!finishTimer)finishTimer=window.setTimeout(()=>{finishTimer=0;finish()},350);return}
      finish();
    }
  }
  function closeAudio(){
    const oldContext=audioContext,oldOutput=output;audioContext=null;output=null;
    if(finishTimer){clearTimeout(finishTimer);finishTimer=0}
    if(barResumeTimer){clearTimeout(barResumeTimer);barResumeTimer=0}
    stopFeedbackSfx();stopCountdownSfx();
    for(let i=activeSfxOscillators.length-1;i>=0;i--)try{activeSfxOscillators[i].disconnect()}catch(_){}
    activeSfxOscillators.length=0;
    pauseResumeExpectedSerial=-1;pauseAudioViolated=false;
    if(oldOutput&&oldOutput.destination&&oldOutput.destination.gain)oldOutput.destination.gain.value=0;
    if(source){try{source.stop()}catch(_){}try{source.disconnect()}catch(_){}source=null}
    if(oldOutput&&oldOutput.destination){try{oldOutput.destination.disconnect()}catch(_){}}
    if(oldOutput&&oldOutput.countdownGain){try{oldOutput.countdownGain.disconnect()}catch(_){}}
    silentRun=false;
    if(oldContext){audioStatus='closing';try{oldContext.close().then(()=>{audioStatus='closed'},()=>{audioStatus='closed'})}catch(_){audioStatus='closed'}}else audioStatus='closed';
  }
  function finish(){
    if(ended)return;
    clearSmallCheer();
    jikkuriReview=null;jikkuriNextButton.hidden=true;
    ended=true;pauseSerial++;pauseResumePending=false;pauseScreen.hidden=true;pauseButton.hidden=true;activeQuestion=false;clearInterval(timer);timer=0;
    for(const b of choiceButtons)b.disabled=true;
    if(mode==='spelling'&&currentWord&&!wordCounted&&questionIndex>=0){countWordMiss();if(!wordCounted){answered++;wordCounted=true;updateScore()}}
    setProgress(100);$('resultAccessoryToast').hidden=true;$('resultQuizStageToast').hidden=true;$('resultRoomToast').hidden=true;lastBeat=chart.lengthBeats;closeAudio();
    root.dataset.state='results';
    window.StudyFigures?.review(mode==='singlePack'?runItems.slice(0,questionLimit):[],runMistakes);
    resultScreen.querySelector('.eyebrow').textContent=paceCategory==='entrance'?'高校入試 · 採点結果':'学習結果';
    const reaction=$('resultReaction');
    const happy=score>0&&score>=wrong;
    const [stamp,message]=score===0?['sad','くやしいね。もう一回！']:
      !wrong?['cup','やった！ 全問正解！']:
      wrong===1?['wink','あと１問で満点！']:
      score>=wrong*3?['clap','すごい！ よくできたね']:
      bestCombo>=4?['star',bestCombo+'問連続！ いい調子！']:
      happy?['thumb','最後までがんばったね！']:['idea','一緒に復習しよう！'];
    displayStamp(reaction.querySelector('span'),stamp);
    reaction.dataset.mood=happy?'happy':'sad';
    setText(reaction.querySelector('h1'),message);
    resultScreen.querySelector('.result-card-scroll').scrollTop=0;
    setText($('resultCount'),mode==='spelling'?`${score}語完成`:`${score}問正解`);
    setText($('resultDetail'),mode==='spelling'?`\u30df\u30b9 ${wrong}\u8a9e \u00b7 \u6700\u9577\u30b3\u30f3\u30dc ${bestCombo}語`:`\u6b63\u89e3 ${score}\u554f \u00b7 \u30df\u30b9 ${wrong}\u554f \u00b7 \u6700\u9577\u30b3\u30f3\u30dc ${bestCombo}\u554f`);
    const run=makeRunRecord();
    const percent=run.answered?Math.round(100*score/run.answered):0;
    $('resultCount').style.setProperty('--rate',percent+'%');
    $('resultCount').textContent=score+' / '+run.answered+(mode==='spelling'?' 語完成':' 問正解');
    $('resultCount').dataset.rate=percent+'%';
    starsBeforeRun=packStars(selectedPack,progressRead);
    totalStarsBeforeRun=totalPackStars(progressRead);
    $('resultPrizes')?.remove();
    $('resultCampus')?.remove();
    $('resultStickers')?.remove();
    renderResultPackStars(starsBeforeRun,false);
    $('resultCurrentRecord').textContent=formatCount(run);
    $('resultRecord').textContent='';$('resultStorageNote').hidden=true;$('resultStorageNote').textContent='';
    $('resultBestRecord').textContent='保存中…';
    renderTimeoutReview();
    renderRetryWrongButton();
    $('startButton').hidden=true;$('resultBackButton').hidden=false;$('startBookButton').hidden=true;$('backButton').hidden=true;
    resultScreen.hidden=false;history.replaceState(navState('results'),'');navScreen='results';screenBackButton.hidden=false;root.classList.add('has-screen-back');syncQuizStagePresentation();resize();playFinishCheer();
    resultSavePromise=finalizeResultSave(run);
    void resultSavePromise;
  }
  async function finalizeResultSave(run){
    const savedPackId=selectedPack,savedToken=runToken,savedState=root.dataset.state;
    await afterScreenPaint();
    try{lastSaveStatus=await saveRunAfterAttempts(run)}catch(_){lastSaveStatus={ok:false,reason:'このブラウザーでは成績を保存できません。今回の結果は画面で確認できます。'}}
    progressRead=window.StudyProgress.read();pendingProgressStorageRefresh=false;if(progressStorageRefreshTimer){clearTimeout(progressStorageRefreshTimer);progressStorageRefreshTimer=0}refreshCompletedEntrancePackIds();
    if(!$('dayEndScreen').hidden)renderDayEndSummary();
    if(root.dataset.state!==savedState||selectedPack!==savedPackId||runToken!==savedToken)return;
    latestRecord=lastSaveStatus.ok?lastSaveStatus.record:window.StudyProgress.getRecord(progressRead,run);
    const starsAfterRun=packStars(savedPackId,progressRead);
    renderResultPackStars(starsAfterRun,!!(lastSaveStatus&&lastSaveStatus.ok&&starsAfterRun>starsBeforeRun));
    renderRecord('resultRecord','resultStorageNote',run,latestRecord,lastSaveStatus);
    renderResultGrowth();
    if(lastSaveStatus.ok&&progressRead.ok){
      Campus.result($('resultGrowthPanel'),progressRead.state,campusAtStart);
      Town.report($('resultGrowthPanel'),progressRead.state);
      if(prizesAtStart)Wardrobe.result($('resultGrowthPanel'),progressRead.state,prizesAtStart,dyeNames,firstTab=>{
        if(!selectionAbort&&!starting){
          window.QuizStage?.detach();
          openRewards(resultScreen,firstTab);
        }
      });
      StudyMotivation.result($('resultGrowthPanel'),progressRead.state,badgesAtStart,async()=>{
        await openMyRecord('resultScreen');
        const album=$('myRecordContent').querySelector('.study-album');
        if(album&&!$('myRecordScreen').hidden){
          album.open=true;
          album.scrollIntoView({block:'start'});
        }
      });
    }
    const newAccessory=REWARD_ACCESSORIES.find(row=>row.stars>totalStarsBeforeRun&&row.stars<=totalPackStars(progressRead));
    const accessoryToast=$('resultAccessoryToast');if(accessoryToast){accessoryToast.hidden=!newAccessory;if(newAccessory){setText(accessoryToast,newAccessory.name+' を解放！');playFeedbackSfx('correct')}}
    const view=readExperienceTotal();
    const newRoomItems=lastSaveStatus?.ok&&progressRead?.ok&&window.CatRoom&&Number.isInteger(runLevelBefore)
      ?window.CatRoom.newItems(runLevelBefore,view.level):[];
    const roomToast=$('resultRoomToast');
    if(roomToast){roomToast.hidden=!newRoomItems.length;if(newRoomItems.length){setText(roomToast,roomUnlockMessage(newRoomItems));playFeedbackSfx('correct')}}
    const newQuizStages=quizStagesUnlockedBetween(runLevelBefore,view.level);
    const stageToast=$('resultQuizStageToast');
    if(stageToast){
      stageToast.hidden=!newQuizStages.length;
      if(newQuizStages.length)setText(stageToast,'レベルが あがった！\nよるの クイズスタジオが ひらいたよ');
    }
    syncQuizStagePresentation();
    $('resultBestRecord').textContent=progressRead.ok&&!(latestRecord&&latestRecord.error)
      ?latestRecord&&latestRecord.best?`${formatCount(latestRecord.best)} \u00b7 \u5b8c\u8d70 ${latestRecord.completions}\u56de`:'\u672a\u8a18\u9332'
      :'\u4fdd\u5b58\u6210\u7e3e\u3092\u8aad\u307f\u53d6\u308c\u307e\u305b\u3093';
    if(progressRead.ok&&window.StudyProgress.missionProgressView){
      const missionDay=window.StudyProgress.localDate();
      const missionAfter=window.StudyProgress.missionProgressView(progressRead.state,missionDay);
      missionCelebratePending=missionAfter.bonusGranted&&!missionBonusBeforeRun;
    }
    renderSubjectStorageNote();renderTodayMissionCard();refreshBookButtons();
  }
  function renderTimeoutReview(){
    const section=$('timeoutReview'),list=$('timeoutReviewList');
    list.replaceChildren();
    section.hidden=timedOutQuestions.length===0&&!spellingMisses.length;
    if(section.hidden)return;
    setText(section.querySelector('h2'),spellingMisses.length?'つづりの振り返り（'+spellingMisses.length+'語）':'時間切れの問題の振り返り');
    for(let i=0;i<timedOutQuestions.length;i++){
      const entry=timedOutQuestions[i],row=document.createElement('article');row.className='timeout-review-item';
      const title=document.createElement('p');title.className='timeout-review-label';title.textContent=`${i+1}. 時間切れ`;
      const prompt=document.createElement('p');prompt.className='timeout-review-prompt';prompt.textContent=entry.prompt;
      const answerText=document.createElement('p');answerText.className='timeout-review-answer';answerText.textContent=`正解: ${entry.answer}`;
      row.append(title,prompt,answerText);list.append(row);
    }
    for(const {word:spellingMiss,expired,mastered} of spellingMisses){
      const row=document.createElement('article');row.className='timeout-review-item';
      const title=document.createElement('p');title.className='timeout-review-label';title.textContent=mastered?'解き直し正解':expired?'時間切れ':'もう一度覚えよう';
      const prompt=document.createElement('p');prompt.className='timeout-review-prompt';prompt.textContent=spellingMiss.meaning||spellingMiss.prompt;
      const answerText=document.createElement('p');answerText.className='timeout-review-answer';answerText.textContent=`正しいつづりは ${spellingMiss.answer}`;
      row.append(title,prompt,answerText);list.append(row);
    }
  }
  function renderRetryWrongButton(){
    const button=$('resultRetryWrongButton'),note=$('resultRetryNote');
    if(!button)return;
    if(mode!=='singlePack'){button.hidden=true;if(note)note.hidden=true;return}
    const queue=buildRetryQueue();
    if(queue.length){
      button.textContent=`まちがえた問題だけ もう1回（${queue.length}問）`;
      button.hidden=false;
      if(note)note.hidden=true;
    }else{
      button.hidden=true;
      if(note){
        const allClear=wrong===0&&timedOutQuestions.length===0;
        note.hidden=!allClear;
        if(allClear)note.textContent='ぜんぶ正解！';
      }
    }
  }
  function clearRetryAdvanceTimer(){if(retryAdvanceTimer){clearTimeout(retryAdvanceTimer);retryAdvanceTimer=0}}
  function exitRetryAnswerMode(){
    resetAttemptClock();
    retryAnswerActive=false;
    activeQuestion=false;
    root.classList.remove('retry-answer-mode');
    for(const b of choiceButtons)b.disabled=true;
    timeBarFill.classList.remove('is-running','is-locked','is-red','is-yellow');
    timeBarFill.style.removeProperty('--accept-time');
    setText(feedback,'');
  }
  function showRetryExplain(){
    exitRetryAnswerMode();
    clearRetryAdvanceTimer();
    const item=retryQueue[retryQueueIndex];
    if(!item)return finishRetryRoundSummary();
    const total=retryQueue.length;
    setText($('retryRoundEyebrow'),'解き直し · 正解数は本番と分けて記録');
    setText($('retryRoundTitle'),'ここを もう一度');
    setText($('retryRoundProgress'),`${retryQueueIndex+1} / ${total} 問目`);
    setText($('retryRoundPrompt'),item.prompt);
    retryRoundScreen.dataset.longQuestion=item.longVersion===true?'1':'0';
    setText($('retryRoundAnswer'),`正解: ${answerDisplay(item)}`);
    const explanation=fullExplanation(item);
    const box=$('retryRoundExplanation');
    box.replaceChildren();
    if(explanation){const p=document.createElement('p');p.textContent=explanation;box.append(p)}else box.textContent='この問題の ポイントを 思い出してみよう。';
    $('retryExplainPanel').hidden=false;$('retrySummaryPanel').hidden=true;
    retryRoundScreen.hidden=false;
    window.StudyFigures?.retry(item);
    resultScreen.hidden=true;
    root.dataset.state='retry';
    pauseButton.hidden=true;
    history.replaceState(navState('retry'),'');
    navScreen='retry';
    screenBackButton.hidden=false;
    root.classList.add('has-screen-back');
    syncQuizStagePresentation();resize();
  }
  function paintRetryChoices(item){
    resetQuestionHintState();
    currentPackItem=item;currentCorrect=item.answer;
    renderPrompt(item.prompt);
    window.StudyFigures?.present(item);
    setText(answer,item.category&&!categoryIsAnswerClue(item)?item.category:'答えを選ぼう');
    const choices=presentNumericChoices(item,items,Math.random,false,true);
    resetAttemptClock();
    timeBarFill.classList.remove('is-running','is-locked','is-red','is-yellow');
    timeBarFill.style.removeProperty('--accept-time');
    assignChoiceButtons(choices,1);
    for(let i=0;i<choiceButtons.length;i++)choiceButtons[i].classList.remove('falling');
    retryAnswerActive=true;activeQuestion=true;
    resumeAttemptClock();
    setText($('questionLabel'),'解き直し · 時間を気にせず答えられる');
    const control=$('controlHint');if(control)control.textContent='答えをタップ · 時間を気にせず答えられる';
    setText(feedback,'');
    root.classList.add('retry-answer-mode');
    syncQuizStagePresentation();
    setRunOrQuizIdle();
    startRender();
    resize();
  }
  async function startRetryRound(){
    // A fast tap can arrive while the original run is still being saved.
    const token=runToken;
    if(resultSavePromise)await resultSavePromise;
    if(root.dataset.state!=='results'||runToken!==token)return;
    if(token&&token.gen!==StudyProgress.currentGen()){
      $('resultStorageNote').hidden=false;
      setText($('resultStorageNote'),'学習記録が変わりました。教科選択に戻ってね。');
      return;
    }
    const queue=buildRetryQueue();
    if(mode!=='singlePack'||!queue.length)return;
    cancelFinishCheer();
    const before=readExperienceTotal();
    retryXpBefore=before.total;
    retryLevelBefore=before.level;
    retryQueue=queue;
    retryQueueIndex=0;
    retryCorrectCount=0;probeRetryAttemptsQueued=0;
    if(!runToken)runToken=newRunToken();
    $('retryExplainPanel').hidden=false;$('retrySummaryPanel').hidden=true;
    showRetryExplain();
  }
  function beginRetryAnswer(){
    const item=retryQueue[retryQueueIndex];
    if(!item)return;
    if(window.QuizStage?.isActive()){
      window.QuizStage.clearMoment();root.classList.remove('answer-correct-flash','answer-wrong-flash');
      clearSmallCheer();smallCheerPending=0;
      if(actions.cheer){clearActionCleanup(actions.cheer);actions.cheer.stop();if(runAction===actions.cheer){runAction=null;runActionName='idle'}}
    }
    paintRetryChoices(item);
  }
  async function selectRetryAnswer(index){
    if(document.hidden||!retryAnswerActive||!activeQuestion||index<0||index>=visibleChoiceValues.length)return;
    const item=retryQueue[retryQueueIndex];
    if(!item)return;
    markAttemptAnswered();
    activeQuestion=false;
    for(const b of choiceButtons)b.disabled=true;
    const b=choiceButtons[index];
    if(valueAtPositionIsCorrect(visibleChoiceValues,index,currentCorrect)){
      b.classList.add('correct');
      retryCorrectCount++;
      queueItemAttempt(item.id,true);
      setText(answer,RETRY_PRAISE[retryCorrectCount%RETRY_PRAISE.length]);
      setText(feedback,'○ 正解');
      showJudgement('correct',b);
    }else{
      b.classList.add('wrong');
      const correctIndex=visibleChoiceValues.indexOf(currentCorrect);
      if(correctIndex>=0&&choiceButtons[correctIndex])choiceButtons[correctIndex].classList.add('correct-answer');
      queueItemAttempt(item.id,false);
      setText(answer,`正解: ${answerDisplay(item)}`);
      setText(feedback,'× もう一度 確認しよう');
      showJudgement('wrong',b);
    }
    retryAnswerActive=false;
    registerTashikameForRetryItem(item);
    window.StudyFigures?.present(item,true,false);
    retryQueueIndex++;
    clearRetryAdvanceTimer();
    retryAdvanceTimer=window.setTimeout(()=>{
      retryAdvanceTimer=0;
      exitRetryAnswerMode();
      if(retryQueueIndex>=retryQueue.length)finishRetryRoundSummary();
      else showRetryExplain();
    },retryQueueIndex>=retryQueue.length?900:1400);
  }
  async function finishRetryRoundSummary(){
    exitRetryAnswerMode();
    clearRetryAdvanceTimer();
    const savedPackId=selectedPack,savedToken=runToken,savedXpBefore=retryXpBefore;
    const total=retryQueue.length;
    setText($('retryRoundTitle'),'解き直しの結果');
    setText($('retryRoundProgress'),'保存中…');
    $('retryGrowthPanel').hidden=true;
    setText($('retrySummaryText'),`解き直し: ${total}問中 ${retryCorrectCount}問 できた`);
    $('retryExplainPanel').hidden=true;$('retrySummaryPanel').hidden=false;
    retryRoundScreen.hidden=false;
    resultScreen.hidden=true;
    root.dataset.state='retry-summary';
    navScreen='retry-summary';
    const attempts=await flushItemAttempts();
    let xpGained=0,retrySaved=false;
    if(attempts.ok&&savedToken&&savedPackId){
      try{
        const retrySave=await window.StudyProgress.saveRetryRoundComplete(savedToken.id,savedPackId,{gen:savedToken.gen,day:localDay(new Date())});
        if(retrySave&&retrySave.ok){
          progressRead=window.StudyProgress.read();
          retrySaved=!!progressRead.ok;
          xpGained=retrySave.xpAdded||0;
        }
      }catch(_){}
    }
    if(root.dataset.state!=='retry-summary'||selectedPack!==savedPackId||runToken!==savedToken||retryXpBefore!==savedXpBefore)return;
    setText($('retryRoundProgress'),retrySaved?'':'解き直しの結果を保存できませんでした。');
    $('retryGrowthPanel').hidden=!retrySaved;
    if(!retrySaved)return;
    renderRetryGrowth(xpGained);
    const retryRoomToast=$('retryRoomToast');
    const retryView=readExperienceTotal();
    const retryRoomItems=retrySaved&&Number.isInteger(retryLevelBefore)&&window.CatRoom
      ?window.CatRoom.newItems(retryLevelBefore,retryView.level):[];
    if(retryRoomToast){retryRoomToast.hidden=!retryRoomItems.length;if(retryRoomItems.length)setText(retryRoomToast,roomUnlockMessage(retryRoomItems))}
    resize();
  }
  function returnToResultFromRetry(){
    clearRetryAdvanceTimer();
    exitRetryAnswerMode();
    retryQueue=[];retryQueueIndex=0;
    retryRoundScreen.hidden=true;
    resultScreen.hidden=false;
    root.dataset.state='results';
    navScreen='results';
    history.replaceState(navState('results'),'');
    screenBackButton.hidden=false;
    root.classList.add('has-screen-back');
    renderRetryWrongButton();
    syncQuizStagePresentation();resize();
    playFinishCheer();
  }
  function recordIdentity(scope){
    const recordScope=mode==='math100'?`${scope}-math-${MATH_TIMING.questionBeats}beat`:scope;
    return {packId:selectedPack,songId:opts.chartId,difficulty:opts.difficulty||'easy',scope:recordScope,unit:mode==='spelling'?'words':'problems'};
  }
  function activeScope(){return mode==='spelling'?$('grade').value:'all'}
  function makeRunRecord(){
    const identity=activeRunIdentity||recordIdentity(activeScope());
    return {...identity,answered,correctCount:score,resultCount:score,
      completedWords:mode==='spelling'?score:null,correctProblems:mode==='spelling'?null:score,
      maxCombo:bestCombo,lastPlayedAt:new Date().toISOString(),unlockedItemIds:Array.from(unlockedThisRun),...(runToken?{runId:runToken.id,gen:runToken.gen,partner:runToken.partner}:{})};
  }
  function formatCount(best){return mode==='spelling'?`${best.completedWords??best.resultCount}語完成`:`${best.correctProblems??best.resultCount}問正解`}
  function readExperienceTotal(){
    const loaded=window.StudyProgress.read();
    return loaded.ok?window.StudyProgress.experienceLevelView(loaded.state.experienceTotal||0):window.StudyProgress.experienceLevelView(0);
  }
  function renderLevelWidgets({levelLabelId,barId,nextId,xpGainId,toastId,view,xpGained,levelBefore,celebrate,retry=false}){
    const exam=selectedPack?.includes('nyushi_');
    if(exam){
      view=StudyProgress.examView(StudyProgress.read().state);
      levelBefore=retry?view.level:StudyProgress.examView({entranceCorrect:entranceBefore}).level;
      xpGained=Math.max(0,view.total-entranceBefore);
    }
    const pct=view.toNext?view.inLevel/view.toNext*100:100;
    setText($(levelLabelId),`${exam?"受験":"勉強"}レベル ${view.level}`);
    if($(xpGainId))setText($(xpGainId),exam?`入試正解 +${xpGained}問`:`経験値 +${Math.max(0,xpGained||0)}`);
    if($(nextId))setText($(nextId),view.remaining>0?`次のレベルまで あと ${view.remaining}${exam?"問正解":" XP"}`:'次のレベルまで あと 0');
    const bar=$(barId);if(bar){bar.style.width=`${Math.max(0,Math.min(100,pct))}%`}
    if(retry){
      setText($(xpGainId),exam?'入試正解は初回のみ':xpGained?'初回完了ボーナス +'+xpGained+' XP':'完了ボーナス獲得済み');
    }
    const toast=$(toastId);if(toast){
      const leveledUp=Number.isInteger(levelBefore)&&view.level>levelBefore&&(!retry||xpGained>0);
      toast.hidden=!leveledUp;
      if(leveledUp&&!exam){
        const newHoodies=hoodiesUnlockedBetween(levelBefore,view.level),newPants=pantsUnlockedBetween(levelBefore,view.level);
        setText(toast,newHoodies.length||newPants.length?'レベルが あがった！\nあたらしい ごほうびが ひらいたよ':'レベルが あがった！');
        const prizes=new Set();
        for(const [id,levels] of Object.entries(window.StudyProgress.WARDROBE_LEVELS)){
          if(!StudyProgress.roomRoster(progressRead.state).includes(id))continue;
          if(window.StudyProgress.entranceGoals[id] && entranceBefore<window.StudyProgress.entranceGoals[id])continue;
          for(const [kind,values] of Object.entries(levels)){
            values.forEach((level,i)=>{
              if(kind==="outfit"&&!StudyProgress.outfitChoices.includes(i))return;
              if(level>levelBefore&&level<=view.level)prizes.add(window.DressArt.names[id][kind][i]);
            });
          }
        }
        const hoodieLevel=StudyProgress.WARDROBE_LEVELS.cat.outfit[10];
        if(levelBefore<hoodieLevel&&view.level>=hoodieLevel){prizes.delete('おしゃれパーカー');setText(toast,'おしゃれパーカーを解放！')}
        else if(prizes.size)setText(toast,'レベルアップ！ '+[...prizes].slice(0,2).join('・')+(prizes.size>2?' ほか':'')+' を解放！');
        const bonus=CatRoom.poses.filter(p=>p.level>levelBefore&&p.level<=view.level).map(p=>'ポーズ「'+p.name+'」');
        if(levelBefore<6&&view.level>=6)bonus.push('キャラギャラリー');
        if(bonus.length)toast.append(' ＋ '+bonus.join('・')+'を解放！');
        if(celebrate)playFeedbackSfx('correct');
      }
      const total=window.StudyProgress.entranceTotal(window.StudyProgress.read().state);
      const unlocked=retry?[]:Object.entries(window.StudyProgress.entranceGoals).filter(([id,n])=>n>entranceBefore&&n<=total&&!StudyProgress.storyClear(StudyProgress.read().state,id)).map(([id])=>window.Wardrobe.name(id));
      if(!exam&&leveledUp&&levelBefore<3&&view.level>=3)unlocked.unshift('セレナ');
      if(exam&&leveledUp)setText(toast,"受験レベルアップ！");
      if(unlocked.length){
        toast.hidden=false;
        setText(toast,unlocked.join('・')+' が仲間になったよ！'+(leveledUp&&!exam?' '+toast.textContent:''));
      }
    }
  }
  function renderResultGrowth(){
    progressRead=window.StudyProgress.read();
    const today=window.StudyProgress.localDate();
    const totals=progressRead.ok?window.StudyProgress.sumTodayStudy(progressRead.state,today):{nonRetryCorrect:0,spacedCorrect:0,xp:0};
    const view=readExperienceTotal();
    const xpGained=runXpBefore===null?0:Math.max(0,view.total-runXpBefore);
    let todayText=`きょう じぶんで せいかい ${totals.nonRetryCorrect}問`;
    if(totals.spacedCorrect>0)todayText+=` · 日を あけても できた ${totals.spacedCorrect}問`;
    setText($('resultTodayDone'),todayText);
    renderLevelWidgets({levelLabelId:'resultLevelLabel',barId:'resultLevelBar',nextId:'resultLevelNext',xpGainId:'resultXpGain',toastId:'resultLevelUpToast',view,xpGained,levelBefore:runLevelBefore,celebrate:true});
    const missionView=progressRead.ok&&window.StudyProgress.missionProgressView
      ?window.StudyProgress.missionProgressView(progressRead.state,today):{achieved:false,current:0,goal:2};
    renderMissionStatusLine('resultMissionStatus');
    const resultCard=$('resultScreen')?.querySelector('.result-card');
    if(resultCard)resultCard.classList.toggle('mission-achieved',!!missionView.achieved);
  }
  function renderRetryGrowth(xpGained){
    const view=readExperienceTotal();
    renderLevelWidgets({levelLabelId:'retryLevelLabel',barId:'retryLevelBar',nextId:'retryLevelNext',xpGainId:'retryXpGain',toastId:'retryLevelUpToast',view,xpGained,levelBefore:retryLevelBefore,celebrate:true,retry:true});
  }
  function missionPackMetas(){
    const rows=subjectIndex?.packs||[];
    return rows.filter(entry=>!HIDDEN_PACK_IDS.has(entry.id)).map(entry=>({id:entry.id,title:entry.title||entry.id,subject:entry.subject||'',file:entry.file||''}));
  }
  function readMissionView(){
    progressRead=window.StudyProgress.read();
    if(!progressRead.ok||!window.StudyProgress.missionProgressView)return {goal:2,current:0,rawCurrent:0,achieved:false,bonusGranted:false,unitLabel:'セット'};
    return window.StudyProgress.missionProgressView(progressRead.state,window.StudyProgress.localDate());
  }
  function missionStatusText(view){
    if(!view)return '';
    if(view.achieved)return '今日の学習 '+view.goal+'セット達成！';
    return `今日の学習　${view.current} / ${view.goal} セット`;
  }
  function renderMissionStatusLine(elementId,okNoteId=null){
    const view=readMissionView(),line=$(elementId);
    if(line)setText(line,missionStatusText(view));
    if(okNoteId){const ok=$(okNoteId);if(ok){ok.hidden=!view.achieved}}
  }
  function displayStamp(el,kind){
    const state=window.StudyProgress.read().state;
    const w=window.StudyProgress.readWardrobe(state);
    const index=['cup','heart','idea','book','clap','fire','sleep','star','cocoa','hello','wink','thumb','happy','sad'].indexOf(kind);
    const sheet=index<5?'stamps-a':index<10?'stamps-b':index<12?'cheer':'reactions';
    const rows=index<10?5:2;
    const col=w.character==='cat'?0:w.girl.outfit===1?2:1;
    const row=index<10?index%5:index%2;
    el.classList.add('mini-stamp');
    el.dataset.stamp=kind;
    el.style.background='url("home/'+sheet+'.webp") '+(col*50)+'% '+(100*row/(rows-1))+'% / 300% '+rows*100+'% no-repeat';
    el.replaceChildren();
    if(window.DressArt.custom(w)){
      el.style.background='none';
      el.append(window.DressArt.reaction(w,kind));
      el.dataset.badge=['🏆','❤️','💡','📖','👏','🔥','💤','⭐','☕','👋','✌️','👍','✨','💧'][index];
    }else delete el.dataset.badge;
  }
  function addStamp(host,kind){
    let el=host.querySelector('.mini-stamp');
    if(!el){el=document.createElement('span');el.setAttribute('aria-hidden','true');host.append(el)}
    displayStamp(el,kind);
  }
  function renderTodayMissionCard(){
    const card=$('todayMissionCard');if(!card)return;
    const view=readMissionView();
    const goal=window.StudyProgress.DAILY_MISSION?.count||view.goal||2;
    StudyMotivation.goal(card,progressRead.ok?progressRead.state:null);
    setText($('todayCount'),view.achieved?'達成！':view.current+' / '+goal);
    if(menu.page==='today')addStamp(menuCard.querySelector('h1'),view.achieved?'heart':view.current?'fire':'hello');
    setText($('todayMissionGoal'),`今日の学習`);
    const progress=$('todayMissionProgress');
    if(view.achieved){
      if(progress)progress.textContent='';
      $('todayMissionCelebrate').hidden=false;
      $('todayMissionBonus').hidden=view.bonusGranted&&!view.bonusXp;
      setText($('todayMissionBonus'),view.bonusGranted?'+'+view.bonusXp+' XP':'今日の勉強を1セット終えると +'+StudyProgress.XP_RULES.MISSION_DAILY_BONUS+' XP');
      card.classList.add('mission-card--achieved');
      if(missionCelebratePending){
        card.classList.add('mission-card--fresh');
        missionCelebratePending=false;
        playFeedbackSfx('correct');
        window.setTimeout(()=>card.classList.remove('mission-card--fresh'),1200);
      }
    }else{
      if(progress)progress.textContent=`${view.rawCurrent||0} / ${goal} セット`;
      $('todayMissionCelebrate').hidden=true;
      $('todayMissionBonus').hidden=true;
      card.classList.remove('mission-card--achieved');
    }
    const box=$('todayMissionSuggestions');if(!box)return;
    box.replaceChildren();
    const suggestions=(storedProfileName()||sessionOnlyName)&&progressRead.ok&&window.StudyProgress.buildMissionSuggestions
      ?window.StudyProgress.buildMissionSuggestions(progressRead.state,missionPackMetas(),window.StudyProgress.localDate()):[];
    if(menu.page==='today'&&subjectIndex){
      const packs=subjectIndex.packs;
      for(const id of ['kiso_sugaku_seifu','kiso_eigo_tango1','kiso_rika_shokubutsu']){
        if(suggestions.length>=3)break;
        const pack=packs.find(p=>p.id==='study.content.'+id);
        if(pack&&!suggestions.some(row=>row.packId===pack.id)){
          suggestions.push({kind:'first',packId:pack.id,title:pack.title});
        }
      }
    }
    if(!suggestions.length){box.hidden=true;return}
    box.hidden=false;
    for(const row of suggestions){
      const button=document.createElement('button');
      button.type='button';button.className='mission-suggestion';
      button.dataset.pack=row.packId;
      const label=document.createElement('span');label.className='mission-suggestion-label';label.textContent=row.label;
      if(menu.page==='today'){
        const subject=subjectIndex.packs.find(p=>p.id===row.packId)?.subject;
        label.textContent=[subject,row.kind==='first'?'基礎':row.label].filter(Boolean).join('  ·  ');
      }
      const title=document.createElement('span');title.className='mission-suggestion-title';title.textContent=row.title||row.packId;
      button.append(label,title);
      button.addEventListener('click',()=>void chooseSubject(row.packId));
      box.append(button);
    }
  }
  function renderDayEndSummary(){
    progressRead=window.StudyProgress.read();
    const today=window.StudyProgress.localDate();
    const totals=progressRead.ok?window.StudyProgress.sumTodayStudy(progressRead.state,today):{answered:0,correct:0,xp:0};
    StudyMotivation.note($('dayEndTitle'),progressRead.ok?progressRead.state:null,totals,addStamp);
    const earned=totals.xp>0?' · 勉強 +'+totals.xp+' XP':'';
    setText($('dayEndStats'),'解答 '+totals.answered+'問 · 正解 '+totals.correct+'問'+earned);
    renderMissionStatusLine('dayEndMissionStatus','dayEndOkNote');
  }
  async function selectEquippedQuizStage(id){
    if(quizStageSelectBusy)return;
    const view=readExperienceTotal();
    const row=REWARD_QUIZ_STAGES.find(entry=>entry.id===id);
    if(!row||view.level<row.level)return;
    quizStageSelectBusy=true;
    try{
      const result=await window.StudyProgress.setQuizStage(id,{expectedGen:window.StudyProgress.currentGen()});
      if(result&&result.ok){
        progressRead=window.StudyProgress.read();
        syncQuizStagePresentation();
        renderRewardStages(readExperienceTotal());
      }
    }finally{quizStageSelectBusy=false}
  }
  function syncHomeCharacter(){
    displayStamp($('paceCompanion'),'idea');
    if(studyPace==='pair'&&packData)refreshPlayHints();
    const wardrobe=window.StudyProgress.readWardrobe(window.StudyProgress.read().state);
    const illustrated=window.DressArt.custom(wardrobe);
    const storyButton=document.getElementById('schoolOpen');
    if(storyButton)addStamp(storyButton,'book');
    root.classList.toggle('girl-home',wardrobe.character==='girl');
    root.classList.toggle('luna-home',illustrated);
    for(const id of ['titleMenu','modeMenu','subjectMenu']){
      const art=$(id).querySelector('.home-art');
      if(id==='titleMenu'){
        const who=wardrobe.character;
        const dedicated=who!=='cat'&&who!=='girl';
        art.classList.toggle('hero-illustration',dedicated);
        art.style.setProperty('--portrait',dedicated?'url("home/portraits/'+who+'.webp")':'none');
        art.dataset.character=who;
        continue;
      }
      let overlay=art.querySelector('.home-luna');
      if(!illustrated) { overlay?.remove(); continue; }
      if(!overlay){overlay=document.createElement('div');overlay.className='home-luna';overlay.setAttribute('aria-hidden','true');art.append(overlay)}
      const {hair,outfit,color}=wardrobe[wardrobe.character];
      overlay.replaceChildren(window.DressArt.draw(wardrobe.character,hair,outfit,'stand',color,wardrobe[wardrobe.character]));
    }
  }
  syncHomeCharacter();
  function renderLooks(firstTab){
    const expectedGen=window.StudyProgress.currentGen();
    window.Wardrobe.render($('wardrobe'),progressRead.state,async(character,hair,outfit,color,hoodie,pants,accessory,pose,fur,furCharm,extra)=>{
      const result=await window.StudyProgress.setWardrobe(character,hair,outfit,{expectedGen,color,hoodie,pants,accessory,fur,furCharm,extra});
      if(!result.ok)return false;
      progressRead=window.StudyProgress.read();
      if(StudyProgress.currentGen()!==expectedGen)return false;
      try{localStorage.setItem(CatRoom.poseKey(character,progressRead.state),pose)}catch{return false}
      syncHomeCharacter();syncAccessoryAppearance();
      return true;
    },{hoodie:REWARD_HOODIES,pants:REWARD_PANTS,accessory:REWARD_ACCESSORIES},firstTab);
  }
  Campus.init(()=>{
    if(!$('catRoomScreen').hidden){
      illustratedRoom=true;
      renderCatRoom();
    }
  });
  Town.init(()=>{renderCatRoom();syncHomeCharacter()},(tab)=>openRewards($('catRoomScreen'),tab));
  $('roomStyle').onclick=()=>{illustratedRoom=!illustratedRoom;renderCatRoom()};
  $('roomWardrobe').onclick=()=>openRewards($('catRoomScreen'));
  function renderRewardsScreen(firstTab){
    progressRead=window.StudyProgress.read();
    const view=readExperienceTotal();
    renderLooks(firstTab);
    setText($('rewardsLevelLine'),`勉強 Lv.${view.level}　受験 Lv.${StudyProgress.examView(progressRead.state).level}`);
    renderRewardStages(view);
  }
  function renderRewardStages(view){
    const stages=$('rewardsQuizStageList');
    if(stages){
      stages.replaceChildren();
      const equippedStage=readEquippedQuizStageId();
      for(const row of REWARD_QUIZ_STAGES){
        const unlocked=view.level>=row.level;
        const li=document.createElement('li'),card=document.createElement('button');
        card.type='button';
        const active=equippedStage===row.id;
        card.className='reward-card quiz-stage-card'+(unlocked?' is-unlocked':' is-locked')+(active?' is-equipped':'');
        card.dataset.quizStage=row.id;
        card.disabled=!unlocked;
        card.setAttribute('aria-pressed',String(active));
        card.setAttribute('aria-label',row.name+(unlocked?'':' 勉強 Lv.'+row.level+' で解放'));
        const icon=document.createElement('span');icon.className='reward-swatch quiz-stage-swatch';icon.dataset.stage=row.id;
        const title=document.createElement('span');title.textContent=row.id==='hall'?'講堂':'スタジオ';
        const note=document.createElement('span');note.textContent=unlocked?(active?'✓':''):'Lv.'+row.level;
        if(unlocked&&!active)card.addEventListener('click',()=>void selectEquippedQuizStage(row.id));
        card.append(icon,title,note);li.append(card);stages.append(li);
      }
    }
  }
  function openRewards(fromScreen,firstTab){
    if(selectionAbort||starting)return;
    rewardsReturnScreen=fromScreen;fromScreen.hidden=true;rewardsScreen.hidden=false;renderRewardsScreen(firstTab);rewardsScreen.querySelector('.card').scrollTop=0;pushNav('rewards');resize();
  }
  function closeRewards(){
    rewardsScreen.hidden=true;
    const target=rewardsReturnScreen||$('subjectScreen');
    target.hidden=false;rewardsReturnScreen=null;
    if(target===resultScreen)syncQuizStagePresentation();
    // A new visitor can join even when the player keeps the current outfit.
    if(target===$('catRoomScreen'))renderCatRoom();
    resize();
  }
  function openCatRoom(){
    if(selectionAbort||starting)return;
    illustratedRoom=true;
    $('subjectScreen').hidden=true;$('catRoomScreen').hidden=false;$('catRoomScreen').scrollTop=0;document.querySelector('.cat-room-card').scrollTop=0;renderCatRoom();pushNav('catRoom');resize();
  }
  function closeCatRoom(){ $('catRoomScreen').hidden=true;$('subjectScreen').hidden=false;resize(); }
  function openDayEnd(){
    cancelFinishCheer();stopRender();renderDayEndSummary();
    dayEndReturnScreen=!resultScreen.hidden?resultScreen:!retryRoundScreen.hidden?retryRoundScreen:null;
    resultScreen.hidden=true;retryRoundScreen.hidden=true;dayEndScreen.hidden=false;root.dataset.state='day-end';pushNav('dayEnd');resize();
  }
  function renderRecord(recordId,noteId,run,record,status){
    const element=$(recordId),note=$(noteId);
    if(!run){element.textContent='';note.hidden=true;note.textContent='';return}
    const recordLabel=record&&record.best
      ?`\u4fdd\u5b58\u6210\u7e3e\uff1a\u30d9\u30b9\u30c8 ${formatCount(record.best)} \u00b7 \u5b8c\u8d70 ${record.completions}\u56de`
      :'\u4fdd\u5b58\u6210\u7e3e\uff1a\u672a\u8a18\u9332';
    element.textContent=recordId==='resultRecord'?'':`\u4fdd\u5b58\u6210\u7e3e\u3000${recordLabel}`;
    const error=!!(status&&!status.ok||record&&record.error||!progressRead.ok);
    if(record&&record.error&&recordId!=='resultRecord')element.textContent='\u4fdd\u5b58\u6210\u7e3e\u3092\u8aad\u307f\u53d6\u308c\u307e\u305b\u3093';
    if(recordId==='resultRecord'&&(!progressRead.ok||record&&record.error))$('resultBestRecord').textContent='\u4fdd\u5b58\u6210\u7e3e\u3092\u8aad\u307f\u53d6\u308c\u307e\u305b\u3093';
    // GR8: say what actually happened. A failed save keeps the old records (and the answers wait for the next save); only a save
    // that could not be read at all means the records started over.
    const saveFailed=!!(status&&!status.ok),readFailed=!!(record&&record.error||!progressRead.ok),nearlyFull=!!(status&&status.ok&&status.storageFull);
    // r3: the answers count as kept when none of them is still waiting (they may have been saved at a pause before the song ended).
    const answersKept=!!(saveFailed&&(status.answersSaved||!pendingItemAttempts.length));
    note.hidden=!(saveFailed||readFailed||nearlyFull);
    note.textContent=saveFailed?(status.changed?'別の画面で記録が入れ替わったため、このセットの回答と成績は保存しませんでした。'
        :answersKept?(status.storageFull?'ほぞんばしょが いっぱいで、かんそうの きろくは ほぞんできませんでした。こたえの きろくは ほぞんしました。おうちの人に しらせてね。':'かんそうの きろくは ほぞんできませんでした。こたえの きろくは ほぞんしました。')
        :status.storageFull?'ほぞんばしょが いっぱいで、こんかいの きろくを ほぞんできませんでした。こたえは あとで もういちど ほぞんします。おうちの人に しらせてね。':'こんかいの きろくを ほぞんできませんでした。こたえは あとで もういちど ほぞんします。')
      :readFailed?'きろくを あたらしく はじめました':nearlyFull?'ほぞんばしょが のこり すくないです。おうちの人に しらせてね。':'';
  }
  function refreshStartRecord(){
    if(!selectedPack)return;
    progressRead=window.StudyProgress.read();
    refreshCompletedEntrancePackIds();
    const identity=recordIdentity(activeScope());
    latestRecord=window.StudyProgress.getRecord(progressRead,identity);
    renderRecord('startRecord','startStorageNote',null,latestRecord,null);
    $('startRecord').textContent=!progressRead.ok||latestRecord&&latestRecord.error?'\u4fdd\u5b58\u6210\u7e3e\u3092\u8aad\u307f\u53d6\u308c\u307e\u305b\u3093':latestRecord&&latestRecord.best
      ?`\u4fdd\u5b58\u6210\u7e3e\uff1a\u30d9\u30b9\u30c8 ${formatCount(latestRecord.best)} \u00b7 \u5b8c\u8d70 ${latestRecord.completions}\u56de`
      :'\u4fdd\u5b58\u6210\u7e3e\uff1a\u672a\u8a18\u9332';
    const note=$('startStorageNote'),error=!!(latestRecord&&latestRecord.error||!progressRead.ok);note.hidden=!error;note.textContent=error?'きろくを あたらしく はじめました':'';
    $('startRecord').dataset.scope=identity.scope;
    RunGoal.beforeStart(startScreen,{mode,packId:selectedPack,record:latestRecord,error,itemCount:shortPackItems.length,beatStep:cfg.beatStep,chartId:opts.chartId,difficulty:opts.difficulty});
  }
  function renderSubjectStorageNote(){
    const note=$('subjectStorageNote'),lines=[];
    // r2: "nothing is kept" only when this device refuses storage altogether; a name that did not fit is a separate note.
    const storage=sessionOnlyName||attemptSaveFailed?window.StudyProgress.storageStatus():'ok';
    if(!progressRead.ok)lines.push('きろくを あたらしく はじめました');
    if(sessionOnlyName)lines.push(storage==='blocked'?'この たんまつには きろくを ほぞんできません。あそんだ きろくは のこりません。':'なまえを この たんまつに ほぞんできませんでした。');
    if(attemptSaveFailed&&pendingItemAttempts.length&&storage!=='blocked')lines.push('まだ ほぞんできていない こたえが あります。つぎに ほぞんできたときに いっしょに ほぞんします。');
    if((storageNearlyFull||storage==='full')&&storage!=='blocked')lines.push('ほぞんばしょが のこり すくないです。おうちの人に しらせてね。');
    note.hidden=!lines.length;note.textContent=lines.join(' ');
    const unfinished=$('unfinishedOnly');
    if(unfinished){unfinished.disabled=!progressRead.ok||!!selectionAbort;if(!progressRead.ok)unfinished.checked=false}
    for(const id of ['clearEntranceEmptySearch','clearUnfinishedFilter'])$(id).disabled=!!selectionAbort;
  }
  function refreshCompletedEntrancePackIds(){
    const completed=new Set();
    if(progressRead.ok&&subjectCatalog){
      const knownEntrancePackIds=new Set();
      for(const packs of subjectCatalog)for(const pack of packs.entrance)knownEntrancePackIds.add(pack.id);
      const records=progressRead.state.records;
      for(const [key,row] of Object.entries(records)){
        if(!row||typeof row.packId!=='string'||!knownEntrancePackIds.has(row.packId)||!Number.isSafeInteger(row.completions)||row.completions<1)continue;
        const unit=row.best&&row.best.completedWords!==null?'words':row.best&&row.best.correctProblems!==null?'problems':'';
        if(!unit)continue;
        const identity={packId:row.packId,songId:row.songId,difficulty:row.difficulty,scope:row.scope,unit};
        try{
          if(window.StudyProgress.makeKey(identity)!==key)continue;
          const valid=window.StudyProgress.getRecord(progressRead,identity);
          if(valid&&!valid.error)completed.add(row.packId);
        }catch(_){continue}
      }
    }
    completedEntrancePackIds=completed;
  }
  function appendPackCompletion(button,pack,showCompletion){
    button.dataset.completionScope=showCompletion?'entrance':'all';
    syncPackCompletion(button);
  }
  function packStars(packId,read=progressRead){
    return StudyProgress.packStars(packId,read?.ok ? read.state : null);
  }
  function appendPackStars(button,pack,starsById){
    const heading=document.createElement('span');heading.className='pack-heading';
    const title=document.createElement('span');title.className='pack-heading-title';title.textContent=pack.title;
    const stars=document.createElement('span');stars.className='pack-stars';stars.setAttribute('aria-label',`${packStarsLabel(starsById.get(pack.id)||0)} 星`);
    stars.textContent=packStarsText(starsById.get(pack.id)||0);heading.append(title,stars);button.append(heading);
  }
  function packStarsText(count){return '★'.repeat(count)+'☆'.repeat(3-count)}
  function packStarsLabel(count){return count?`${count}つき`:'まだ'}
  function renderResultPackStars(count,increased){
    const stars=$('resultPackStars');stars.textContent=packStarsText(count);stars.setAttribute('aria-label',`${packStarsLabel(count)} 星`);
    stars.classList.toggle('pack-stars-increased',increased);
    const note=$('resultPackStarsNote');note.hidden=!increased;
  }
  function syncPackCompletion(button){
    const shouldShow=button.dataset.completionScope==='entrance'&&completedEntrancePackIds.has(button.dataset.pack);
    let status=button.querySelector('.pack-completion');
    if(shouldShow){
      button.dataset.completed='true';
      if(!status){status=document.createElement('span');status.className='pack-completion';status.textContent='完走済み';button.append(status)}
    }else{
      delete button.dataset.completed;
      if(status)status.remove();
    }
  }
  function syncRenderedCompletionBadges(){
    for(const button of document.querySelectorAll('#subjectList .subject-button'))syncPackCompletion(button);
  }
  function savedIds(packId){
    const current=window.StudyProgress.read();
    if(!current.ok)return [];
    const ids=current.state.encyclopedia[packId];
    return Array.isArray(ids)?Array.from(new Set(ids.filter(id=>typeof id==='string'))):[];
  }
  function refreshBookButtons(){
    const selectedIsBookable=!!selectedPack&&mode!=='math100';
    for(const id of ['startBookButton','resultBookButton']){
      const button=$(id);button.hidden=!selectedIsBookable;
      if(selectedIsBookable)button.textContent=`${packData.pack.title}\u306e\u56f3\u9451 · ${savedIds(selectedPack).length}件`;
    }
    const proverb=$('proverbBookButton');
    if(proverb)proverb.textContent=`ことわざ図鑑 · ${savedIds(PROVERB_PACK_ID).length}件`;
  }
  legacyMigrationPromise.then(()=>{migrationReady=true;if(root.dataset.state!=='playing'){progressRead=window.StudyProgress.read();refreshSubjectBadges();refreshCompletedEntrancePackIds()}$('proverbBookButton').disabled=false;refreshBookButtons();refreshRestoreButtons()});
  const ENCYCLOPEDIA_SUBJECT_LABELS=['\u82f1\u8a9e','\u56fd\u8a9e','\u6570\u5b66','\u7406\u79d1','\u793e\u4f1a','\u305d\u306e\u307b\u304b'];
  function encyclopediaPacks(){
    return (subjectIndex?.packs||[]).filter(entry=>entry&&entry.id!== 'study.math100'&&!HIDDEN_PACK_IDS.has(entry.id)&&['single','legacy'].includes(entry.mode)&&entry.file&&Number.isFinite(Number(entry.questionCount)));
  }
  function renderEncyclopedia(){
    const packs=encyclopediaPacks(),total=packs.reduce((sum,p)=>sum+Math.min(Number(p.questionCount),new Set(savedIds(p.id)).size),0);$('encyclopediaTotal').textContent=`\u3042\u3064\u3081\u305f \u304b\u305a ${total}\u4ef6`;
    addStamp($('encyclopediaTitle'),'book');
    const list=$('encyclopediaList');list.replaceChildren();
    const subjects=[...(subjectIndex?.subjects||[]),...ENCYCLOPEDIA_SUBJECT_LABELS].filter((value,index,array)=>array.indexOf(value)===index);
    for(const subject of subjects){const entries=packs.filter(pack=>pack.subject===subject);if(!entries.length)continue;
      const group=document.createElement('section');group.className='encyclopedia-group';const heading=document.createElement('h2');heading.textContent=subject;group.append(heading);
      for(const entry of entries){const count=Math.min(Number(entry.questionCount),new Set(savedIds(entry.id)).size),complete=count>=Number(entry.questionCount);const button=document.createElement('button');button.type='button';button.className='encyclopedia-row';
        const title=document.createElement('span');title.className='encyclopedia-pack-title';title.textContent=entry.title||entry.id;const tally=document.createElement('span');tally.className='encyclopedia-count';tally.textContent=`${count} / ${entry.questionCount} \u4ef6`;button.append(title,tally);button.style.setProperty('--collected',(100*count/entry.questionCount)+'%');
        if(complete){const mark=document.createElement('span');mark.className='encyclopedia-complete';mark.textContent='\ud83d\udc3e \u30b3\u30f3\u30d7\u30ea\u30fc\u30c8';button.append(mark)}
        button.addEventListener('click',()=>void openBook(entry.id,$('encyclopediaScreen')));group.append(button);
      }list.append(group);
    }
  }
  async function openEncyclopedia(){
    if(selectionAbort||starting)return;
    if(!subjectIndex)try{await loadSubjectIndex()}catch(_){visitMenu('options');$('loadMessage').textContent='\u305a\u304b\u3093\u4e00\u89a7\u3092\u8aad\u307f\u8fbc\u3081\u307e\u305b\u3093\u3067\u3057\u305f';return}
    if(selectionAbort||starting)return;
    renderEncyclopedia();$('subjectScreen').hidden=true;$('encyclopediaScreen').hidden=false;pushNav('encyclopedia');resize();
  }
  function clearBookDetail(){
    const detail=$('bookDetail');
    for(const image of detail.querySelectorAll('img')){image.removeAttribute('src');image.removeAttribute('srcset')}
    detail.replaceChildren();bookDetailItem=null;
  }
  function closeBook(){
    bookSerial++;if(bookAbort){bookAbort.abort();bookAbort=null}
    clearBookDetail();$('bookList').replaceChildren();bookItems=[];bookPackId='';$('bookScreen').hidden=true;
    if(bookReturnScreen)bookReturnScreen.hidden=false;
    bookReturnScreen=null;
  }
  function renderBookRows(packId,sourceItems,title,totalCount=sourceItems.length){
    const ids=new Set(savedIds(packId));
    bookItems=sourceItems.filter(item=>ids.has(item.id));bookPackId=packId;bookTotalCount=Math.max(bookItems.length,Number(totalCount)||0);
    $('bookEyebrow').textContent=title;
    $('bookTitle').textContent=packId===PROVERB_PACK_ID?'\u3053\u3068\u308f\u3056\u56f3\u9451':title+'\u306e\u56f3\u9451';
    $('bookStatus').textContent=`\u96c6\u3081\u305f\u9805\u76ee ${bookItems.length} / ${bookTotalCount}\u4ef6`;
    $('bookInstruction').textContent=packId===PROVERB_PACK_ID?'\u5f15\u304d\u7d99\u3044\u3060\u9805\u76ee\u3092\u4e00\u89a7\u304b\u3089\u9078\u3073\u3001\u8aad\u307f\u65b9\u3084\u610f\u5473\u3092\u78ba\u8a8d\u3067\u304d\u307e\u3059\u3002':'\u66f2\u3092\u6700\u5f8c\u307e\u3067\u904a\u3073\u3001\u6b63\u89e3\u3059\u308b\u3068\u9805\u76ee\u304c\u5897\u3048\u307e\u3059\u3002';
    const list=$('bookList');list.replaceChildren();clearBookDetail();
    const instruction=document.createElement('p');instruction.className='subtle';instruction.textContent='\u4e00\u89a7\u304b\u3089\u9805\u76ee\u3092\u9078\u3076\u3068\u8a73\u7d30\u3092\u78ba\u8a8d\u3067\u304d\u307e\u3059\u3002';$('bookDetail').append(instruction);
    if(!bookItems.length&&bookTotalCount===0){
      const note=document.createElement('p');note.className='book-empty';
      note.textContent=packId===PROVERB_PACK_ID?'\u5f15\u304d\u7d99\u3044\u3060\u3053\u3068\u308f\u3056\u3092\u4e00\u89a7\u304b\u3089\u9078\u3093\u3067\u3001\u8aad\u307f\u3084\u610f\u5473\u3092\u78ba\u8a8d\u3067\u304d\u307e\u3059\u3002':'\u307e\u3060\u9805\u76ee\u306f\u3042\u308a\u307e\u305b\u3093\u30021\u66f2\u3092\u5b8c\u8d70\u3057\u3066\u6b63\u89e3\u3059\u308b\u3068\u3001\u3053\u3053\u306b\u4e26\u3073\u307e\u3059\u3002';
      list.append(note);return;
    }
    for(const item of bookItems){
      const button=document.createElement('button');button.type='button';button.className='book-item';
      button.textContent=answerDisplay(item);button.dataset.itemId=item.id;
      button.addEventListener('click',()=>openBookDetail(item));list.append(button);
    }
    if(packId!==PROVERB_PACK_ID)for(let i=bookItems.length;i<bookTotalCount;i++){const unknown=document.createElement('div');unknown.className='book-item is-unknown';unknown.textContent='\u003f\u003f\u003f';unknown.setAttribute('aria-hidden','true');list.append(unknown)}
    $('bookStatus').textContent=`\u96c6\u3081\u305f\u9805\u76ee ${bookItems.length} / ${bookTotalCount}\u4ef6`;
  }
  function bookBaseTitle(item){return answerDisplay(item)}
  function appendBookField(container,label,value){
    if(value===undefined||value===null||value==='')return;
    const p=document.createElement('p'),strong=document.createElement('strong');strong.textContent=label+'：';p.append(strong,document.createTextNode(Array.isArray(value)?value.join('、'):String(value)));container.append(p);
  }
  function appendBookDetail(item,data){
    const detail=$('bookDetail');detail.replaceChildren();bookDetailItem=item;
    const proverb=bookPackId===PROVERB_PACK_ID,encyclopedia=data&&data.encyclopedia||{};
    const heading=document.createElement('h2');heading.textContent=proverb&&encyclopedia.kanji?encyclopedia.kanji:(data&&data.title||bookBaseTitle(item));detail.append(heading);
    if(proverb&&Array.isArray(encyclopedia.ruby)){
      const reading=encyclopedia.ruby.map(pair=>Array.isArray(pair)?(pair[1]||pair[0]||''):'').join('');
      appendBookField(detail,'表記',encyclopedia.kanji||bookBaseTitle(item));
      appendBookField(detail,'読み',reading);
    }else if(data&&data.grade)appendBookField(detail,'学年',data.grade);
    appendBookField(detail,'正解',bookBaseTitle(item));
    appendBookField(detail,'意味',data&&data.meaning||item.meaning);
    if(encyclopedia.partOfSpeech)appendBookField(detail,'品詞',encyclopedia.partOfSpeech);
    if(encyclopedia.trivia)appendBookField(detail,'解説',encyclopedia.trivia);
    if(Array.isArray(encyclopedia.examples))for(const example of encyclopedia.examples)appendBookField(detail,'例',example);
    if(!data?.meaning&&!item.meaning&&item.explanation)appendBookField(detail,'解説',item.explanation);
  }
  async function openBookDetail(item){
    if(bookAbort)bookAbort.abort();
    const controller=new AbortController(),serial=++bookSerial;bookAbort=controller;
    for(const button of $('bookList').querySelectorAll('.book-item'))button.setAttribute('aria-current',String(button.dataset.itemId===item.id));
    clearBookDetail();const loading=document.createElement('p');loading.className='subtle';loading.textContent='詳細を読み込んでいます…';$('bookDetail').append(loading);
    try{
      let data=null;
      if(item.bookPath){
        const safePath=item.bookPath.split('/').every(part=>part&&part!=='.'&&part!=='..');
        if(!safePath)throw Error('図鑑の参照先を確認できません');
        const response=await fetch('books/'+item.bookPath,{signal:controller.signal});
        if(!response.ok)throw Error('詳細を読み込めません');data=await response.json();
        if(data.packId!==bookPackId||data.itemId!==item.id)throw Error('詳細の項目IDが一致しません');
      }
      if(serial!==bookSerial||controller.signal.aborted)return;
      appendBookDetail(item,data);if(bookAbort===controller)bookAbort=null;
    }catch(error){
      if(error.name==='AbortError'||serial!==bookSerial)return;
      const detail=$('bookDetail');detail.replaceChildren();const message=document.createElement('p');message.className='book-error';message.textContent='詳細を読み込めませんでした。通信を確認して再試行してください。';detail.append(message);
      const retry=document.createElement('button');retry.type='button';retry.className='secondary book-retry';retry.textContent='再試行';retry.addEventListener('click',()=>openBookDetail(item));detail.append(retry);
      bookAbort=null;
    }
  }
  async function openBook(packId,returnScreen){
    if(!packId)return;
    bookReturnScreen=returnScreen;returnScreen.hidden=true;$('bookScreen').hidden=false;pushNav('book');
    if(bookAbort){bookAbort.abort();bookAbort=null}bookSerial++;
    if(packId===selectedPack&&packData){const meta=subjectIndex?.packs?.find(row=>row.id===packId);renderBookRows(packId,items,packData.pack.title,Number(meta?.questionCount)||items.length);if(bookItems.length)openBookDetail(bookItems[0]);return}
    if(packId!==PROVERB_PACK_ID){
      const entry=subjectIndex?.packs?.find(row=>row.id===packId);
      if(!entry||entry.id==='study.math100'||!['single','legacy'].includes(entry.mode)||!entry.file||!Number.isFinite(Number(entry.questionCount))){$('bookStatus').textContent='\u3053\u306e\u56f3\u9451\u306f\u958b\u3051\u307e\u305b\u3093';return}
      $('bookEyebrow').textContent=entry.subject||'\u5b66\u7fd2\u3057\u305f\u9805\u76ee';$('bookTitle').textContent=(entry.title||packId)+'\u306e\u56f3\u9451';
      $('bookInstruction').textContent='\u66f2\u3092\u6700\u5f8c\u307e\u3067\u904a\u3073\u3001\u6b63\u89e3\u3059\u308b\u3068\u9805\u76ee\u304c\u5897\u3048\u307e\u3059\u3002';$('bookList').replaceChildren();clearBookDetail();$('bookStatus').textContent='\u56f3\u9451\u3092\u8aad\u307f\u8fbc\u3093\u3067\u3044\u307e\u3059\u2026';
      const controller=new AbortController(),serial=++bookSerial;bookAbort=controller;
      try{
        const path=entry.mode==='legacy'?entry.file:`packs/${entry.file}`;
        const response=await fetch(`${path}?v=${encodeURIComponent(entry.v||'')}`,{signal:controller.signal});if(!response.ok)throw Error('pack load failed');const data=await response.json();
        if(serial!==bookSerial||controller.signal.aborted)return;
        if(data.pack?.id!==packId||!Array.isArray(data.items))throw Error('invalid pack');
        bookAbort=null;renderBookRows(packId,data.items,entry.title||data.pack.title||packId,Number(entry.questionCount));if(bookItems.length)openBookDetail(bookItems[0]);return;
      }catch(error){if(error.name==='AbortError'||serial!==bookSerial)return;$('bookStatus').textContent='\u56f3\u9451\u3092\u8aad\u307f\u8fbc\u3081\u307e\u305b\u3093\u3067\u3057\u305f\u3002\u623b\u3063\u3066\u518d\u8a66\u884c\u3057\u3066\u304f\u3060\u3055\u3044\u3002';$('bookList').replaceChildren();bookAbort=null;return}
    }
    $('bookEyebrow').textContent='\u3053\u3068\u308f\u3056';$('bookTitle').textContent='\u3053\u3068\u308f\u3056\u56f3\u9451';
    $('bookInstruction').textContent='\u5f15\u304d\u7d99\u3044\u3060\u9805\u76ee\u3092\u4e00\u89a7\u304b\u3089\u9078\u3073\u3001\u8aad\u307f\u65b9\u3084\u610f\u5473\u3092\u78ba\u8a8d\u3067\u304d\u307e\u3059\u3002';
    const controller=new AbortController(),serial=++bookSerial;bookAbort=controller;
    $('bookList').replaceChildren();clearBookDetail();$('bookStatus').textContent='\u5f15\u304d\u7d99\u3044\u3060\u9805\u76ee\u3092\u78ba\u8a8d\u3057\u3066\u3044\u307e\u3059\u2026';
    try{
      const response=await fetch('books/proverb_ja_current/problems.json',{signal:controller.signal});if(!response.ok)throw Error('proverb load failed');const data=await response.json();
      if(data.pack?.id!==PROVERB_PACK_ID||!Array.isArray(data.items))throw Error('invalid proverb pack');
      if(serial!==bookSerial||controller.signal.aborted)return;
      bookAbort=null;renderBookRows(PROVERB_PACK_ID,data.items,'\u3053\u3068\u308f\u3056');if(bookItems.length)openBookDetail(bookItems[0]);
    }catch(error){if(error.name==='AbortError'||serial!==bookSerial)return;$('bookStatus').textContent='\u3053\u3068\u308f\u3056\u56f3\u9451\u3092\u8aad\u307f\u8fbc\u3081\u307e\u305b\u3093\u3067\u3057\u305f';$('bookList').replaceChildren();bookAbort=null}
  }
  function assertStartCurrent(serial,signal){if(signal.aborted||serial!==startSerial)throw new DOMException('開始処理を中断しました','AbortError');if(runToken&&window.StudyProgress.currentGen()!==runToken.gen){const error=new Error('record generation changed');error.code='STALE_RECORDS';throw error}}
  function beginSilentClock(){silentRun=true;audioStatus='silent';songResumeAt=0;songStart=performance.now()+150;lastBeat=0}
  function fallbackToSilent(serial,signal,attempt){
    attempt.discard();assertStartCurrent(serial,signal);beginSilentClock();
  }
  async function boundedAudioOperation(operation,timeoutMs){
    let timeoutId=0;
    const promise=Promise.resolve().then(operation).then(value=>({ok:true,value}),error=>({ok:false,error}));
    const timeout=new Promise(resolve=>{timeoutId=window.setTimeout(()=>resolve({ok:false,timeout:true}),timeoutMs)});
    const result=await Promise.race([promise,timeout]);
    if(timeoutId)clearTimeout(timeoutId);
    return {result,promise};
  }
  function stopLateSource(promise){promise.then(result=>{if(result.ok&&result.value){try{result.value.stop()}catch(_){}try{result.value.disconnect()}catch(_){}}},()=>{})}
  async function loadGameData(serial,signal,selectedScope){
    const response=await fetch('audio/charts.json',{signal});
    if(!response.ok)throw Error('譜面を読み込めません');
    const loadedCharts=await response.json();assertStartCurrent(serial,signal);
    const loadedChart=loadedCharts.find(c=>c.songId===opts.chartId&&c.difficulty===opts.difficulty);if(!loadedChart)throw Error('譜面が見つかりません');
    if(mode==='math100'&&Number(opts.bpm)!==Number(loadedChart.bpm)){const error=Error('配信パックのBPMと譜面のBPMが一致しません。教科を選び直してください。');error.code='PACK_BPM_MISMATCH';throw error}
    chart=loadedChart;if(mode!=='math100')opts.bpm=chart.bpm;questionStep=mode==='math100'?MATH_TIMING.questionBeats:cfg.beatStep;questionLimit=Math.ceil(chart.lengthBeats/questionStep);
    if(mode==='spelling'){
      const grade=selectedScope;wordPool=shuffle(items.filter(w=>grade==='all'?w.grade!=='中1':w.grade===grade));
      if(!wordPool.length)throw Error('この出題範囲には問題がありません');
    }else if(mode==='singlePack'){
      items=shortPackItems.slice();
      const longById=await loadLongQuestions(signal);assertStartCurrent(serial,signal);applyLongQuestions(longById);
      questionStep=Math.max(1,Math.floor(chart.lengthBeats/12));
      questionLimit=Math.min(12,items.length,Math.floor(chart.lengthBeats/questionStep));
      const pickedRun=pickSinglePackRunItems(items,questionLimit,Math.random);
      runItems=pickedRun.items;singlePackReviewIds=pickedRun.reviewIds;singlePackCheckIds=pickedRun.checkIds;
      if(!runItems.length)throw Error('このパックに問題がありません');
    }
    root.dataset.dataReady='1';
  }
  function createAudioAttempt(signal){
    let context=null,ownedSource=null,ownedOutput=null,committed=false,discarded=false;
    try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error('AudioContext unavailable');context=new Audio();preparingAudioContext=context}catch(_){audioStatus='silent';return {context:null,resumePromise:Promise.resolve(false),discard(){},setOutput(){},setSource(){},commit(){}}}
    const ownedContext=context;
    const discard=()=>{
      if(discarded)return;discarded=true;
      if(ownedSource){try{ownedSource.stop()}catch(_){}try{ownedSource.disconnect()}catch(_){}ownedSource=null}
      if(ownedOutput&&ownedOutput.destination){try{ownedOutput.destination.disconnect()}catch(_){}}
      if(ownedContext.state!=='closed'){
        try{const closing=ownedContext.close();if(closing&&closing.then)closing.then(()=>{lastDiscardedAudioState=ownedContext.state},()=>{})}catch(_){}
      }
      lastDiscardedAudioState=ownedContext.state;
      if(preparingAudioContext===ownedContext)preparingAudioContext=null;
      signal.removeEventListener('abort',onAbort);
    };
    const onAbort=()=>{if(!committed)discard()};signal.addEventListener('abort',onAbort,{once:true});
    let resumeResult;try{resumeResult=ownedContext.resume()}catch(_){resumeResult=Promise.reject(_)}
    const resumePromise=Promise.resolve(resumeResult).then(()=>true,()=>false);
    return {context:ownedContext,resumePromise,discard,setOutput(value){ownedOutput=value},setSource(value){ownedSource=value},commit(){committed=true;signal.removeEventListener('abort',onAbort);preparingAudioContext=null}};
  }
  async function beginMusic(serial,signal,attempt){
    const ownedContext=attempt.context;
    if(!ownedContext){assertStartCurrent(serial,signal);beginSilentClock();return}
    let ownedSource=null,ownedOutput=null,committed=false,timeoutId=0;
    try{
      const resumed=await Promise.race([attempt.resumePromise,new Promise(resolve=>{timeoutId=window.setTimeout(()=>resolve(false),AUDIO_RESUME_TIMEOUT_MS)})]);
      if(timeoutId)clearTimeout(timeoutId);assertStartCurrent(serial,signal);
      if(!resumed||ownedContext.state!=='running'){
        fallbackToSilent(serial,signal,attempt);return;
      }
      const gates={bgm:ownedContext.createGain(),effects:ownedContext.createGain()};
      for(const [key,gate] of Object.entries(gates)){
        gate.gain.value=Number(soundPrefs[key]);gate.connect(ownedContext.destination);
      }
      const gain=ownedContext.createGain();gain.connect(gates.bgm);
      const sfxGain=ownedContext.createGain();sfxGain.gain.value=1;sfxGain.connect(gates.effects);
      const countdownGain=ownedContext.createGain();countdownGain.gain.value=COUNTDOWN.gain;countdownGain.connect(gates.effects);
      ownedOutput={gates,destination:gain,sfxGain,countdownGain,get currentTime(){return ownedContext.currentTime},get sampleRate(){return ownedContext.sampleRate},createBufferSource:ownedContext.createBufferSource.bind(ownedContext),createOscillator:ownedContext.createOscillator.bind(ownedContext),createGain:ownedContext.createGain.bind(ownedContext),createBuffer:ownedContext.createBuffer.bind(ownedContext)};attempt.setOutput(ownedOutput);
      const rendered=soundPrefs.bgm?await boundedAudioOperation(()=>HidamariMusic.render(opts.chartId),5000):null;
      assertStartCurrent(serial,signal);
      if(ownedContext.state!=='running'){fallbackToSilent(serial,signal,attempt);return}
      let startAt=ownedContext.currentTime+.25;
      if(rendered?.result.ok){
        const played=await boundedAudioOperation(()=>HidamariMusic.play(ownedOutput,opts.chartId,startAt,0),2500);
        if(played.result.ok){ownedSource=played.result.value;attempt.setSource(ownedSource)}
        if(played.result.timeout)stopLateSource(played.promise);
        assertStartCurrent(serial,signal);
        if(ownedContext.state!=='running'){fallbackToSilent(serial,signal,attempt);return}
        if(!ownedSource)startAt=ownedContext.currentTime+.25;
      }
      attempt.commit();audioContext=ownedContext;output=ownedOutput;syncSounds();source=ownedSource;audioStatus=ownedContext.state;songStart=startAt;lastBeat=0;committed=true;
      if(rendered&&!ownedSource){
        void attachBackingTrack(ownedOutput,rendered.promise.then(result=>{
          if(!result.ok)throw result.error;
          return result.value;
        }));
      }
      ownedContext.onstatechange=()=>{
        if(audioContext!==ownedContext)return;
        if(root.dataset.state==='playing'&&ownedContext.state!=='running'&&!jikkuriBlocksAutoPause())pauseRun();
        else if(root.dataset.state==='paused'&&ownedContext.state==='running'&&pauseResumeExpectedSerial!==pauseSerial){pauseAudioViolated=true;pauseAudioPromise=suspendPausedAudio(ownedContext)}
      };
    }catch(error){
      if(signal.aborted||serial!==startSerial||error.name==='AbortError')throw error;
      fallbackToSilent(serial,signal,attempt);committed=true;
    }finally{if(timeoutId)clearTimeout(timeoutId);if(!committed)attempt.discard()}
  }
  function resetRun(){
    window.StudyFigures?.present(null);
    jikkuriReview=null;jikkuriNextButton.hidden=true;
    cancelFinishCheer();
    clearSmallCheer();
    for(const timerId of actionCleanupTimers.values())clearTimeout(timerId);
    actionCleanupTimers.clear();for(const action of Object.values(actions))action.stop();runAction=null;runActionName='idle';
    if(idleSettleTimer){clearTimeout(idleSettleTimer);idleSettleTimer=0}
    pauseSerial++;pauseResumePending=false;pauseAudioViolated=false;pauseResumeExpectedSerial=-1;pauseAudioPromise=Promise.resolve(true);pauseScreen.hidden=true;pauseButton.hidden=true;
    score=combo=bestCombo=answered=wrong=usedWords=questionIndex=0;questionIndex=-1;shownCombo=0;comboEl.classList.remove('combo-pop','combo-break','combo-milestone');
    runToken=null;runXpBefore=null;runLevelBefore=null;retryXpBefore=null;retryLevelBefore=null;unlockedThisRun.clear();timedOutQuestions.length=0;runMissedItemIds.length=0;runMistakes.clear();retryQueue=[];retryQueueIndex=0;retryCorrectCount=0;probeRetryAttemptsQueued=0;clearRetryAdvanceTimer();exitRetryAnswerMode();retryRoundScreen.hidden=true;$('retryExplainPanel').hidden=false;$('retrySummaryPanel').hidden=true;if($('resultRetryWrongButton'))$('resultRetryWrongButton').hidden=true;if($('resultRetryNote'))$('resultRetryNote').hidden=true;if($('resultLevelUpToast'))$('resultLevelUpToast').hidden=true;if($('retryLevelUpToast'))$('retryLevelUpToast').hidden=true;if($('retryRoomToast'))$('retryRoomToast').hidden=true;if($('resultQuizStageToast'))$('resultQuizStageToast').hidden=true;const resultDetailEl=$('resultDetail');if(resultDetailEl)delete resultDetailEl.dataset.qsAcc;if(window.QuizStage)window.QuizStage.detach();feedbackUntil=0;feedback.dataset.kind='';setText(timeoutBadge,'× 時間切れ');timeoutBadge.hidden=true;panel.dataset.timeoutFlash='';$('timeoutReviewList').replaceChildren();$('timeoutReview').hidden=true;
    currentWord=null;currentPackItem=null;currentCorrect=-1;activeQuestion=false;wordHadError=false;wordCounted=false;spellingMisses.length=0;
    speedGain=0;songStart=0;songResumeAt=0;songResumeBeat=0;lastBeat=0;answerDeadline=0;wordSlotStart=0;countdownRedBeat=null;countdownYellowBeat=null;countdownCueDeadline=-1;countdownCueBeats.length=0;countdownCueSeconds.length=0;ended=false;lastProgress=-1;silentRun=false;jikkuriHold=false;jikkuriHoldBeat=0;jikkuriHoldGen++;jikkuriResuming=false;jikkuriAudioPromise=Promise.resolve(true);
    setText(question,'—');setText(answer,mode==='spelling'?'正しいつづりを選ぼう':'答えを選ぼう');
    setText(feedback,'');audioNotice.hidden=true;audioNotice.textContent='';clearAnswerReveal();updateScore();setProgress(0);root.dataset.score='0';root.dataset.combo='0';
    for(let i=0;i<choiceButtons.length;i++){const b=choiceButtons[i];b.disabled=true;b.hidden=mode==='singlePack'&&i>=3;b.className='choice';if(b.textContent)b.textContent=''}
    if(choiceHintButton){choiceHintButton.hidden=true;choiceHintButton.disabled=true}
  }
  async function start(){
    if(starting||root.dataset.state==='playing')return;
    const serial=++startSerial,controller=new AbortController();startAbort=controller;starting=true;$('startButton').disabled=true;$('startBookButton').disabled=true;document.querySelectorAll('.my-record-open,#openParentScreen').forEach(button=>button.disabled=true);
    const pickedPace=$('pacePicker')?.querySelector('[data-pace][aria-pressed="true"]')?.dataset.pace;
    if(['rhythm','jikkuri','pair'].includes(pickedPace))studyPace=pickedPace;
    syncPaceStyle();
    refreshPlayHints();
    activeRunIdentity=recordIdentity(activeScope());
    $('grade').disabled=true;
    for(const button of document.querySelectorAll('#pacePicker [data-pace]'))button.disabled=true;
    let audioAttempt=null;
    try{
      $('startError').hidden=true;$('startError').textContent='';
      await legacyMigrationPromise;
      resetRun();runToken=newRunToken();
      const beforeXp=readExperienceTotal();runXpBefore=beforeXp.total;runLevelBefore=beforeXp.level;entranceBefore=window.StudyProgress.entranceTotal(window.StudyProgress.read().state);
      const loadedForMission=window.StudyProgress.read();
      campusAtStart=loadedForMission.ok?StudyProgress.campusView(loadedForMission.state):null;
      prizesAtStart=loadedForMission.ok?Wardrobe.prizes(loadedForMission.state):null;
      badgesAtStart=new Set(StudyBadges.list(loadedForMission.state).filter(b=>b.earned).map(b=>b.id));
      missionBonusBeforeRun=loadedForMission.ok&&window.StudyProgress.missionProgressView
        ?window.StudyProgress.missionProgressView(loadedForMission.state,window.StudyProgress.localDate()).bonusGranted:false;
      audioAttempt=createAudioAttempt(controller.signal);await loadGameData(serial,controller.signal,activeRunIdentity.scope);assertStartCurrent(serial,controller.signal);await beginMusic(serial,controller.signal,audioAttempt);assertStartCurrent(serial,controller.signal);
      if(idleSettleTimer){clearTimeout(idleSettleTimer);idleSettleTimer=0}
      startScreen.hidden=true;resultScreen.hidden=true;pauseScreen.hidden=true;root.dataset.state='playing';pauseButton.hidden=false;syncQuizStagePresentation();setRunOrQuizIdle();pushNav('playing');resize();startRender();
      if((audioContext&&audioContext.currentTime>=songStart)||(silentRun&&performance.now()>=songStart))openQuestion(0);
      timer=window.setInterval(tick,TICK_INTERVAL_MS);
      if(document.hidden)pauseRun();
    }catch(e){if(e.name!=='AbortError'&&serial===startSerial){activeRunIdentity=null;if(audioAttempt)audioAttempt.discard();closeAudio();$('startError').hidden=false;$('startError').textContent='読み込みに失敗しました。教科選択へ戻って再度お試しください。';$('startButton').disabled=false;if(e.code==='STALE_RECORDS'){returnToSubjects();$('loadMessage').textContent='\u3079\u3064\u306e \u304c\u3081\u3093\u3067 \u304d\u308d\u304f\u304c \u304b\u308f\u3063\u305f\u3088'}else if(e.code==='PACK_BPM_MISMATCH'){returnToSubjects();$('loadMessage').textContent=e.message}else console.error(e)}}
    finally{if(serial===startSerial){starting=false;startAbort=null;$('grade').disabled=false;$('startBookButton').disabled=false;for(const button of document.querySelectorAll('#pacePicker [data-pace]'))button.disabled=false;document.querySelectorAll('.my-record-open,#openParentScreen').forEach(button=>button.disabled=false)}}
  }
  function replay(fromHistory=false){
    clearRetryAdvanceTimer();retryRoundScreen.hidden=true;cancelFinishCheer();pauseSerial++;pauseResumePending=false;closeAudio();clearInterval(timer);timer=0;stopRender();resetRun();
    settlePausedCat();
    resultScreen.hidden=true;startScreen.hidden=false;if(fromHistory){navScreen='start';screenBackButton.hidden=false;root.classList.add('has-screen-back')}else pushNav('start');$('startButton').hidden=false;$('startButton').disabled=false;$('resultBackButton').hidden=true;$('backButton').hidden=false;$('startError').hidden=true;$('startError').textContent='';    root.dataset.state='ready';refreshStartRecord();refreshPacePicker();refreshBookButtons();syncQuizStagePresentation();resize();
  }

  function configureSubject(id,pack){
    selectedPack=id;packData=pack;items=pack.items||[];shortPackItems=items.slice();
    mode=id==='study.en.spelling'?'spelling':id==='study.math100'?'math100':'singlePack';root.dataset.mode=mode;
    if(mode==='spelling')$('grade').value='中1';
    cfg=mode==='spelling'?{beatStep:8,song:'sun-step',answerRevealMs:4600}:mode==='singlePack'?{beatStep:8,song:'sun-step',answerRevealMs:2200}:{beatStep:MATH_TIMING.questionBeats,song:'sun-step',answerRevealMs:1400};
    Object.assign(opts,window.ModeLabMath.defaults);
    if(mode==='math100')Object.assign(opts,pack.pack.settings);
    if(mode==='spelling'){opts.chartId=cfg.song;opts.difficulty='easy'}
    // Reuse the music renderer's pending job when Start is pressed.
    // Playback and AudioContext creation still require the user's gesture.
    window.HidamariMusic?.render(opts.chartId).catch(()=>{});
    const exam=paceCategoryForPack(pack)==='entrance';
    $('subjectBadge').textContent=pack.pack.title;
    $('startEyebrow').textContent=exam?'高校入試':pack.pack.title;
    $('startTitle').textContent=exam?pack.pack.title.replace(/^高校入試\s*/,''):mode==='spelling'?'意味に合う正しいつづりを選ぼう':mode==='singlePack'?'問題を読んで、答えを選ぼう':'式を見て、答えを選ぼう';
    $('startButton').textContent=exam?'試験問題を始める':'問題を始める';
    const timed=$('pacePicker').querySelector('[data-pace="rhythm"]');
    timed.querySelector('.pace-option-title').textContent='時間あり';
    const note=timed.querySelector('.pace-option-note');
    note.textContent=exam?'1問 '+examSeconds+'秒':'時間内に答える';
    $('pacePicker').querySelector('[data-pace="jikkuri"] .pace-option-note').textContent='時間制限なし';
    if(!exam)fetch('audio/charts.json').then(r=>r.json()).then(charts=>{
      if(pack!==packData)return;
      const track=charts.find(c=>c.songId===opts.chartId&&c.difficulty===opts.difficulty);
      if(!track)return;
      const beats=mode==='singlePack'?Math.max(1,Math.floor(track.lengthBeats/12)):cfg.beatStep;
      note.textContent=(mode==='spelling'?'1語':'1問')+' 約'+Math.round(beats*600/track.bpm)/10+'秒';
    }).catch(()=>{});
    $('gradeRow').hidden=mode!=='spelling';$('grade').disabled=false;$('startError').hidden=true;$('startError').textContent='';
    refreshStartRecord();
    refreshPacePicker();
    refreshBookButtons();
    $('startButton').hidden=false;$('startButton').disabled=false;$('backButton').hidden=false;$('resultBackButton').hidden=true;$('grade').disabled=false;
    resetRun();$('subjectScreen').hidden=true;startScreen.hidden=false;resultScreen.hidden=true;
    settlePausedCat();
    root.dataset.state='ready';pushNav('start');refreshPlayHints();syncQuizStagePresentation();resize();
  }
  function loadSubjectIndex(){
    if(subjectIndex)return Promise.resolve(subjectIndex);
    if(!subjectIndexPromise){
      subjectIndexPromise=fetch('packs/index.json',{cache:'no-cache'}).then(response=>{
        if(!response.ok)throw Error('教科一覧を読み込めません');
        return response.json();
      }).then(index=>legacyMigrationPromise.then(()=>{subjectIndex=index;Festival.setPacks(index.packs);subjectCatalog=buildSubjectCatalog(index);refreshCompletedEntrancePackIds();renderSubjectIndex();renderTodayMissionCard();$('retryIndexButton').hidden=true;$('loadMessage').textContent='';root.dataset.indexReady='1';return index;})).finally(()=>{subjectIndexPromise=null});
    }
    return subjectIndexPromise;
  }
  const HIDDEN_PACK_IDS=new Set(['study.content.nyushi_eigo_dokkai']);
  function packFileName(pack){return String(pack?.file||pack?.pack?.file||'').trim()}
  function isEntrancePackMeta(pack){
    const title=String(pack?.title||pack?.pack?.title||'').trim();
    const file=packFileName(pack),id=String(pack?.id||pack?.pack?.id||selectedPack||'');
    return title.startsWith('高校入試')||file.startsWith('nyushi_')||id.includes('nyushi_');
  }
  function paceCategoryForPack(pack){return isEntrancePackMeta(pack)?'entrance':'regular'}
  function playHintTail(){return timedExam()?'1問につき30秒':isJikkuriPace()?'\u6642\u9593\u3092\u6c17\u306b\u305b\u305a\u7b54\u3048\u3089\u308c\u308b':'\u7de0\u5207\u307e\u3067\u56de\u7b54\u3067\u304d\u307e\u3059'}
  function playHintHeadline(){
    const digitMax=mode==='singlePack'?(isJikkuriPace()||retryAnswerActive?4:3):4;
    return mode==='singlePack'?`\u7b54\u3048\u3092\u30bf\u30c3\u30d7 \u00b7 \u30ad\u30fc1\u301c${digitMax}`:`\u30bf\u30c3\u30d7\u3067\u9078\u629e \u00b7 \u30ad\u30fc1\u301c${digitMax}`;
  }
  function setHintLines(el,headline,tail){
    if(!el)return;
    el.replaceChildren();
    const line1=document.createElement('span');line1.className='play-hint-line';line1.textContent=headline;
    const line2=document.createElement('span');line2.className='play-hint-line';line2.textContent=tail;
    el.append(line1,line2);
  }
  function renderQuestionEyebrow(review=false,check=false){
    const headline=playHintHeadline(),tail=playHintTail(),el=$('questionLabel');
    el.replaceChildren();
    if(check){const tag=document.createElement('span');tag.className='check-tag';tag.textContent='\u305f\u3057\u304b\u3081';el.append(tag)}
    else if(review){const tag=document.createElement('span');tag.className='review-tag';tag.textContent='\u3075\u304f\u3057\u3085\u3046';el.append(tag)}
    const line1=document.createElement('span');line1.className='play-hint-line';line1.textContent=headline;
    const line2=document.createElement('span');line2.className='play-hint-line';line2.textContent=tail;
    el.append(line1,line2);
    const control=$('controlHint');if(control)control.textContent=`${headline} \u00b7 ${tail}`;
  }
  function refreshPlayHints(){
    renderQuestionEyebrow(false);
    const headline=playHintHeadline(),tail=playHintTail();
    const startDesc=$('startDescription');
    if(startDesc){
      if(studyPace==='pair')setHintLines(startDesc,partnerName()+'と一緒に解こう。','時間制限なし · 「相談」でヒント');
      else if(mode==='spelling')startDesc.textContent=`正しいつづりを1つ選ぼう。${tail}\u3002`;
      else if(mode==='singlePack')setHintLines(startDesc,`\u7b54\u3048\u3092\u30bf\u30c3\u30d7\u3002`,`${tail}\u3002`);
      else startDesc.textContent=isJikkuriPace()?`\u0034\u629e\u3092\u30bf\u30c3\u30d7\u3002${tail}\u3002`:'\u0034\u629e\u3092\u30bf\u30c3\u30d7\u30022\u6841\u8a08\u7b97\u306f\u7d048\u79d2\u3002\u7de0\u5207\u307e\u3067\u56de\u7b54\u3067\u304d\u307e\u3059\u3002';
    }
  }
  function syncPaceStyle(){
    const paired=studyPace==='pair';
    root.dataset.studyPace=paired?'jikkuri':studyPace;
    root.classList.toggle('pair-play',paired);
  }
  function refreshPacePicker(){
    const group=$('pacePicker');if(!group||!packData)return;
    paceCategory=paceCategoryForPack(packData);
    const pace=window.StudyProgress?.getPacePreference?window.StudyProgress.getPacePreference(paceCategory):window.StudyProgress?.defaultPaceForCategory?.(paceCategory)||(paceCategory==='entrance'?'jikkuri':'rhythm');
    studyPace=pace;
    for(const button of group.querySelectorAll('[data-pace]')){
      const selected=button.dataset.pace===pace;
      button.setAttribute('aria-pressed',selected?'true':'false');
      button.classList.toggle('is-selected',selected);
    }
    syncPaceStyle();
    refreshPlayHints();syncQuizStagePresentation();
  }
  function setStudyPace(next){
    if(!['rhythm','jikkuri','pair'].includes(next))return;
    studyPace=next;syncPaceStyle();
    const group=$('pacePicker');
    if(group)for(const button of group.querySelectorAll('[data-pace]')){
      const selected=button.dataset.pace===next;
      button.setAttribute('aria-pressed',selected?'true':'false');
      button.classList.toggle('is-selected',selected);
    }
    refreshPlayHints();syncQuizStagePresentation();
    if(window.StudyProgress?.setPacePreference)void window.StudyProgress.setPacePreference(paceCategory,next).then(result=>{if(result&&result.ok)progressRead=window.StudyProgress.read()});
  }
  function buildSubjectCatalog(index){
    const seenPackIds=new Set();
    const isEntrancePack=pack=>isEntrancePackMeta(pack);
    const bySubject=new Map(index.subjects.map(subject=>[subject,{subject,entrance:[],regular:[]} ]));
    for(const pack of index.packs){
      if(!pack||!pack.id||seenPackIds.has(pack.id)||HIDDEN_PACK_IDS.has(pack.id))continue;
      seenPackIds.add(pack.id);
      const buckets=bySubject.get(pack.subject);if(!buckets)continue;
      buckets[isEntrancePack(pack)?'entrance':'regular'].push(pack);
    }
    return index.subjects.map(subject=>bySubject.get(subject));
  }
  const menuHost=$('subjectScreen');
  const menuCard=menuHost.querySelector('.card');
  const subjectTiles=[...$('subjectMenu').querySelectorAll('.home-tile')];
  const homeActions=[
    ()=>{if(menu.page==='subjectMenu')history.go(menu.fromToday?-2:-1)},
    openEncyclopedia,openCatRoom,()=>openRewards(menuHost),()=>openMyRecord('subjectScreen')
  ];

  function renderMenu(next){
    const changed=menu.page!==next.page||menu.subject!==next.subject||menu.filter!==next.filter;
    menu=next;
    const entrance=menu.filter==='entrance';
    const catalog=menu.page==='catalog',options=menu.page==='options',today=menu.page==='today';
    syncHomeCharacter();
    optionSounds.hidden=!options;
    $('playerProfile').hidden=!options;
    if(options)refreshProfile();
    menuHost.dataset.menu=menu.page;
    $('entranceSearch').placeholder=menu.subject==='国語'?'例：古文、敬語':'単元名で検索';
    menuHost.dataset.subject=menu.subject;
    const destination=today?'今日の課題へ':'教科選択へ';
    for(const id of ['backButton','resultBackButton','retryToSubjectsButton','dayEndToSubjectsButton'])setText($(id),destination);
    setText($('pauseBackButton'),'やめて'+destination);
    setText(document.querySelector('.pause-note'),'ここまでの解答とコインは残ります。最後まで解くと、完走記録と図鑑も更新されます。');
    menuHost.classList.toggle('is-catalog',catalog);
    menuHost.classList.toggle('is-entrance',entrance);
    for(const section of menuHost.querySelectorAll('.home-screen'))section.hidden=section.id!==menu.page;
    menuCard.hidden=$('menuBack').hidden=!(catalog||options||today);
    $('todayChoices').hidden=!today;
    if(menu.page==='modeMenu')renderTodayMissionCard();
    $('subjectMenu').setAttribute('aria-label',entrance?'高校入試の教科を選ぶ':'勉強の教科を選ぶ');
    subjectTiles[5].setAttribute('aria-label',entrance?'入試検索':'そのほか');
    if(changed){
      $('subjectList').replaceChildren();
      $('entranceSearch').value='';
      $('unfinishedOnly').checked=false;
      menuCard.scrollTop=0;
      if(subjectIndex)$('loadMessage').textContent='';
    }
    if(catalog||options||today){
      setText(menuCard.querySelector('.eyebrow'),options?'ひだまり学園':entrance?'高校入試':'勉強');
      setText(menuCard.querySelector('h1'),today?'今日の課題':options?'設定・学習情報':menu.subject||'入試検索');
      if(catalog){
        addStamp(menuCard.querySelector('h1'),entrance?'fire':menu.subject==='理科'?'idea':'book');
        if(subjectIndex)renderSubjectIndex();
        else if($('retryIndexButton').hidden)setText($('loadMessage'),'教材を読み込んでいます…');
      }else renderTodayMissionCard();
    }
  }
  function visitMenu(page,filter='all',subject=''){
    if(selectionAbort||navScreen!=='subjects')return;
    renderMenu({page,filter,subject,fromToday:menu.page==='today'});
    history.pushState(navState('subjects',0),'');
    if(page==='modeMenu'){nameEditorReturn='subjects';showNameGate()}
  }
  $('titleMenu').querySelector('.home-start').onclick=()=>visitMenu('modeMenu');
  $('titleMenu').querySelector('.home-settings').onclick=()=>visitMenu('options');
  $('todayShortcut').onclick=()=>visitMenu('today');
  for(const button of $('todayChoices').querySelectorAll('button')){
    button.onclick=()=>visitMenu('subjectMenu',button.dataset.filter);
  }
  $('menuBack').onclick=()=>history.back();
  for(const button of menuHost.querySelectorAll('.home-back'))button.onclick=()=>history.back();
  for(const button of $('modeMenu').querySelectorAll('.home-tile')){
    button.onclick=()=>visitMenu('subjectMenu',button.dataset.tile==='2'?'entrance':'all');
  }
  for(const button of subjectTiles){
    button.onclick=()=>visitMenu('catalog',menu.filter,
      menu.filter==='entrance'&&button.dataset.tile==='6'?'':button.dataset.subject);
  }
  for(const button of menuHost.querySelectorAll('.home-tab')){
    button.addEventListener('click',homeActions[Number(button.dataset.tab)-1]);
  }
  function renderSubjectIndex(refreshBooks=true){
    if(!subjectCatalog)return;
    if(menu.page!=='catalog'){if(refreshBooks)refreshBookButtons();return}
    const starsById=packStars(null);
    const list=$('subjectList');
    const expanded=new Set([...list.querySelectorAll('details[open] > summary')].map(el=>el.dataset.subject));
    list.replaceChildren();
    const showEntranceOnly=menu.filter==='entrance';
    const search=$('entranceSearch'),query=showEntranceOnly?search.value.trim():'';
    const unfinishedOnly=showEntranceOnly&&$('unfinishedOnly').checked&&progressRead.ok;
    renderedSearchQuery=query;
    $('subjectSearch').hidden=!showEntranceOnly;
    const hasEntrancePacks=subjectCatalog.some(packs=>packs.entrance.length>0);
    const visibleBySubject=subjectCatalog.filter(group=>!menu.subject||group.subject===menu.subject).map(packs=>({subject:packs.subject,packs:showEntranceOnly
      ?packs.entrance.filter(pack=>(!unfinishedOnly||!completedEntrancePackIds.has(pack.id))&&(!query||pack.title.includes(query)))
      :packs.regular}));
    const searching=showEntranceOnly&&query.length>0;
    const noVisibleEntrance=showEntranceOnly&&!visibleBySubject.some(group=>group.packs.length);
    const empty=showEntranceOnly&&(!hasEntrancePacks||noVisibleEntrance);
    $('entranceEmpty').hidden=!empty;
    $('entranceEmpty').textContent=!hasEntrancePacks?'高校入試のパックはありません'
      :searching?(unfinishedOnly?'検索語に一致する未完走パックはありません。検索語を消すか、未完走だけを解除してください。':'検索語に一致するパックはありません。検索語を消してください。')
      :unfinishedOnly?'未完走の高校入試パックはありません。未完走だけを解除すると完走済みも表示できます。'
      :'高校入試のパックはありません';
    const emptyActions=$('entranceEmptyActions');
    emptyActions.hidden=!empty;
    $('clearEntranceEmptySearch').hidden=!(empty&&searching);
    $('clearUnfinishedFilter').hidden=!(empty&&unfinishedOnly);
    list.hidden=empty;
    if(empty)return;
    const createPackRows=(packs,subject)=>{
      const rows=document.createElement('div');rows.className='subject-pack-list';
      for(const pack of packs){
        const button=document.createElement('button');button.type='button';button.className='primary subject-button';button.dataset.pack=pack.id;button.dataset.subject=subject;button.disabled=!!selectionAbort;
        const meta=document.createElement('span');meta.className='pack-meta';meta.textContent=`${pack.gradeBand&&pack.gradeBand.length?pack.gradeBand.join('・'):'学年指定なし'} · ${pack.questionCount}問`;
        appendPackStars(button,pack,starsById);button.append(meta);appendPackCompletion(button,pack,showEntranceOnly);window.PackArt.decorate(button,pack);RunGoal.tile(button,pack);button.addEventListener('click',()=>chooseSubject(pack.id));rows.append(button);
      }
      return rows;
    };
    for(const {subject,packs} of visibleBySubject){
      if(!packs.length)continue;
      const rows=createPackRows(packs,subject);
      if(menu.subject)list.append(rows);
      else{
        const group=document.createElement('details');group.className='subject-group';
        const summary=document.createElement('summary');summary.dataset.subject=subject;summary.textContent=`${subject}（${packs.length}）`;
        group.open=searching||unfinishedOnly||expanded.has(subject);
        group.append(summary,rows);list.append(group);
      }
    }
    if(refreshBooks)refreshBookButtons();
  }
  async function retrySubjectIndex(){
    const button=$('retryIndexButton');if(button.disabled)return;
    button.disabled=true;$('loadMessage').textContent='教科一覧を読み込んでいます…';
    subjectIndex=null;subjectIndexPromise=null;
    try{await loadSubjectIndex()}
    catch(error){if(error.name!=='AbortError'){$('loadMessage').textContent='教科一覧を読み込めません。通信を確認して、もう一度お試しください。';button.hidden=false}}
    finally{button.disabled=false}
  }
  async function chooseSubject(id){
    if(starting||root.dataset.state==='playing')return;
    const list=$('subjectList'),row=list.querySelector(`[data-pack="${CSS.escape(id)}"]`);
    if(row){
      const rowRect=row.getBoundingClientRect(),visibleRows=Array.from(list.querySelectorAll('.subject-button')).filter(button=>{const rect=button.getBoundingClientRect();return rect.width>0&&rect.height>0});
      const entry=subjectIndex&&subjectIndex.packs.find(pack=>pack.id===id),subject=entry&&entry.subject||row.dataset.subject||'';
      const sameSubjectRows=visibleRows.filter(button=>button.dataset.subject===subject),subjectRowIndex=sameSubjectRows.indexOf(row);
      const groups=Array.from(list.querySelectorAll(':scope > .subject-group')),groupIndex=groups.indexOf(row.closest('.subject-group'));
      subjectReturnPosition={id,subject,rowIndex:visibleRows.indexOf(row),subjectRowIndex,groupIndex,scrollTop:menuCard.scrollTop,rowOffset:rowRect.top-menuCard.getBoundingClientRect().top,width:window.innerWidth,height:window.innerHeight}
    }
    if(selectionAbort)selectionAbort.abort();
    const controller=new AbortController(),serial=++selectionSerial;selectionAbort=controller;
    let failed=false;
    document.querySelectorAll('.my-record-open,#openParentScreen').forEach(button=>button.disabled=true);
    $('entranceSearch').disabled=true;$('clearEntranceSearch').disabled=true;
    $('unfinishedOnly').disabled=true;$('clearEntranceEmptySearch').disabled=true;$('clearUnfinishedFilter').disabled=true;
    for(const button of document.querySelectorAll('.subject-button'))button.disabled=true;
    $('proverbBookButton').disabled=true;
    $('loadMessage').textContent='教科の問題を読み込んでいます…';$('cancelLoadButton').hidden=false;
    try{
      if(!subjectIndex)await loadSubjectIndex();
      if(serial!==selectionSerial)return;
      const entry=subjectIndex.packs.find(row=>row.id===id);
      if(!entry)throw Error('教科データが見つかりません');
      const path=entry.mode==='legacy'?entry.file:'packs/'+entry.file;
      if(typeof entry.v!=='string'||!entry.v)throw Error('問題データの版を確認できません');
      const versionedPath=`${path}?v=${encodeURIComponent(entry.v)}`;
      const response=await fetch(versionedPath,{signal:controller.signal});
      if(!response.ok)throw Error('問題データを読み込めません');
      const data=await response.json();
      if(serial!==selectionSerial||controller.signal.aborted)return;
      if(!data.pack||data.pack.id!==id||!Array.isArray(data.items))throw Error('問題データを確認できません');
      if(id==='study.math100'&&data.pack.settings.generator!=='mode_lab/math100/math_logic.js::generate')throw Error('計算の設定を確認できません');
      if(id==='study.en.spelling'&&data.items.some(item=>!item.sequence||!Array.isArray(item.sequence.parts)||item.sequence.completionValue!==item.answer))throw Error('つづりの問題を確認できません');
      if(entry.mode==='single'&&data.items.some(item=>item.kind!=='fixed'||!Array.isArray(item.choices)||item.choices.length<2||item.choices.length>4||item.choices.filter(choice=>choice.value===item.answer).length!==1))throw Error('問題と答えを確認できません');
      $('loadMessage').textContent='';$('cancelLoadButton').hidden=true;configureSubject(id,data);
    }catch(error){
      if(error.name!=='AbortError'&&serial===selectionSerial){subjectReturnPosition=null;failed=true;$('loadMessage').textContent='読み込みに失敗しました。教科を選び直してください。'}
    }finally{
       if(serial===selectionSerial){for(const button of document.querySelectorAll('.subject-button'))button.disabled=false;document.querySelectorAll('.my-record-open,#openParentScreen').forEach(button=>button.disabled=false);$('proverbBookButton').disabled=false;$('entranceSearch').disabled=false;$('clearEntranceSearch').disabled=false;selectionAbort=null;$('unfinishedOnly').disabled=!progressRead.ok;$('clearEntranceEmptySearch').disabled=false;$('clearUnfinishedFilter').disabled=false;if(failed){$('cancelLoadButton').hidden=true;if(!subjectIndex)$('retryIndexButton').hidden=false;else renderSubjectIndex(false)}}
    }
  }
  function returnToSubjects(fromHistory=false,invalidateForward=false){
    if(pairAdvice.open)pairAdvice.close();
    const waitingForSubjectPop=!fromHistory&&navDepth>0;
    if(waitingForSubjectPop){const steps=navDepth;navDepth=0;navReturning=true;history.go(-steps)}
    startSerial++;pauseSerial++;pauseResumePending=false;if(startAbort){startAbort.abort();startAbort=null}
    selectionSerial++;if(selectionAbort){selectionAbort.abort();selectionAbort=null}
    for(const button of document.querySelectorAll('.subject-button'))button.disabled=false;document.querySelectorAll('.my-record-open,#openParentScreen').forEach(button=>button.disabled=false);
    $('entranceSearch').disabled=false;$('clearEntranceSearch').disabled=false;$('unfinishedOnly').disabled=!progressRead.ok;$('clearEntranceEmptySearch').disabled=false;$('clearUnfinishedFilter').disabled=false;
    $('startButton').disabled=false;$('startBookButton').disabled=false;$('proverbBookButton').disabled=!migrationReady;$('grade').disabled=false;
    starting=false;activeRunIdentity=null;cancelFinishCheer();closeAudio();clearInterval(timer);timer=0;stopRender();resetRun();
    settlePausedCat();
    items.length=0;shortPackItems.length=0;runItems.length=0;singlePackReviewIds=new Set();singlePackCheckIds=new Set();questionHintUsed=false;hintEliminatedIndex=-1;wordPool.length=0;packData=null;selectedPack=null;currentWord=null;chart=null;visibleChoiceValues.length=0;visibleChoiceDisplays.length=0;
    startScreen.hidden=true;resultScreen.hidden=true;pauseScreen.hidden=true;retryRoundScreen.hidden=true;dayEndScreen.hidden=true;rewardsScreen.hidden=true;$('catRoomScreen').hidden=true;pauseButton.hidden=true;screenBackButton.hidden=true;root.classList.remove('has-screen-back');$('subjectScreen').hidden=false;$('loadMessage').textContent='';$('cancelLoadButton').hidden=true;$('retryIndexButton').hidden=!!subjectIndex;
    root.dataset.state='selecting';root.dataset.mode='';retryItemAttemptFlush();if(pendingProgressStorageRefresh)refreshProgressAfterStorage();$('subjectBadge').textContent='教科を選ぼう';renderSubjectStorageNote();renderTodayMissionCard();syncQuizStagePresentation();resize();
    const returnPosition=subjectReturnPosition;subjectReturnPosition=null;
    if(subjectIndex)renderSubjectIndex(false);
    if(returnPosition){
      const list=$('subjectList');menuCard.scrollTop=returnPosition.scrollTop;
      const rows=Array.from(list.querySelectorAll('.subject-button')).filter(button=>{const rect=button.getBoundingClientRect();return rect.width>0&&rect.height>0});
      let row=rows.find(button=>button.dataset.pack===returnPosition.id);
      const sameSubjectRows=rows.filter(button=>button.dataset.subject===returnPosition.subject);
      if(!row&&sameSubjectRows.length)row=sameSubjectRows[Math.min(Math.max(0,returnPosition.subjectRowIndex||0),sameSubjectRows.length-1)];
      if(!row&&rows.length)row=rows[Math.min(Math.max(0,returnPosition.rowIndex||0),rows.length-1)];
      if(!row){
        const summaries=Array.from(list.querySelectorAll(':scope > .subject-group > summary'));
        row=summaries.find(summary=>summary.dataset.subject===returnPosition.subject)||summaries[Math.min(Math.max(0,returnPosition.groupIndex||0),summaries.length-1)];
      }
      if(row){
        const listRect=menuCard.getBoundingClientRect(),rowRect=row.getBoundingClientRect();
        if(returnPosition.width===window.innerWidth&&returnPosition.height===window.innerHeight){
          menuCard.scrollTop+=rowRect.top-listRect.top-returnPosition.rowOffset;
        }else if(rowRect.top<listRect.top)menuCard.scrollTop-=listRect.top-rowRect.top+1;
        else if(rowRect.bottom>listRect.bottom)menuCard.scrollTop+=rowRect.bottom-listRect.bottom+1;
      }
    }
    if(invalidateForward){navDepth=0;navScreen='subjects';navSelectorGeneration++;history.replaceState(navState('subjects',0),'')}
    if(recordChangedNotice){
      const announce=()=>{if(recordChangedNotice){setText($('loadMessage'),'\u3079\u3064\u306e \u304c\u3081\u3093\u3067 \u304d\u308d\u304f\u304c \u304b\u308f\u3063\u305f\u3088');recordChangedNotice=false}};
      if(waitingForSubjectPop)window.setTimeout(announce,800);else announce();
    }
  }

  const choicePresses=new WeakMap();
  choiceButtons.forEach((b,i)=>{
    b.addEventListener('pointerdown',event=>{
      if(event.button!==0||b.disabled||!activeQuestion||root.dataset.state!=='playing')return;
      choicePresses.set(b,{beat:root.dataset.choiceStartBeat,run:runToken});b.classList.add('is-pressed');
    });
    const clearPressed=()=>b.classList.remove('is-pressed');
    const cancelPress=()=>{choicePresses.delete(b);clearPressed()};
    b.addEventListener('pointerleave',clearPressed);b.addEventListener('pointercancel',cancelPress);b.addEventListener('blur',clearPressed);
    b.addEventListener('pointerup',clearPressed);
    b.addEventListener('click',event=>{
      const press=event.detail?choicePresses.get(b):null;cancelPress();
      if(press&&(press.beat!==root.dataset.choiceStartBeat||press.run!==runToken))return;
      void select(i);
    });
  });
  window.addEventListener('blur',()=>choiceButtons.forEach(b=>{choicePresses.delete(b);b.classList.remove('is-pressed')}));
  choiceHintButton?.addEventListener('click',()=>applyChoiceHint());
  $('startButton').addEventListener('click',start);
  $('pacePicker')?.addEventListener('click',event=>{
    const button=event.target.closest('[data-pace]');
    if(!button||button.disabled||root.dataset.state==='playing')return;
    setStudyPace(button.dataset.pace);
  });
  $('startBookButton').addEventListener('click',()=>openBook(selectedPack,startScreen));
  $('resultBookButton').addEventListener('click',()=>{cancelFinishCheer();stopRender();openBook(selectedPack,resultScreen)});
  $('proverbBookButton').addEventListener('click',()=>openBook(PROVERB_PACK_ID,$('subjectScreen')));
  $('encyclopediaCloseButton').addEventListener('click',()=>history.back());
  $('openMyRecordStart').addEventListener('click',()=>void openMyRecord('startScreen'));
  $('openMyRecordResult').addEventListener('click',()=>void openMyRecord('resultScreen'));
  $('myRecordBackButton').addEventListener('click',()=>history.back());
  function closeParentScreen(){if($('parentScreen').hidden)return;cancelParentDashboardRender();$('parentScreen').hidden=true;$('subjectScreen').hidden=false;window.ParentLock?.lock()}
  function showParentPasswordResetNotice(){const out=$('parentPasswordResetNotice');if(!out)return;const resets=window.ParentLock?.recentResets?.()||[];out.replaceChildren();out.hidden=!resets.length;if(resets.length){const title=document.createElement('strong');title.textContent='パスワードの作り直し:';out.append(title,...resets.map((time,index)=>{const line=document.createElement('span');line.textContent=` ${time}${index<resets.length-1?' ・':''}`;return line}))}}
  let parentOpenSerial=0;
  async function openParentScreen(){
    if(starting||selectionAbort||navScreen!=='subjects')return;
    const serial=++parentOpenSerial;pushNav('parentLock');
    const ok=await window.ParentLock.unlock();
    if(serial!==parentOpenSerial||navScreen!=='parentLock')return;
    const fallback=ok===null&&window.confirm('\u30d1\u30b9\u30ef\u30fc\u30c9\u3092\u4fdd\u5b58\u3067\u304d\u307e\u305b\u3093\u3002\u3053\u306e\u7aef\u672b\u3067\u306f\u6210\u7e3e\u3082\u4fdd\u5b58\u3067\u304d\u307e\u305b\u3093\u3002\u4eca\u307e\u3067\u306e\u78ba\u8a8d\u3067\u3001\u304a\u3046\u3061\u306e\u4eba\u7528\u3092\u958b\u304d\u307e\u3059\u304b\uff1f');
    if(ok||fallback){showParentPasswordResetNotice();parentGenAtOpen=window.StudyProgress.currentGen();$('subjectScreen').hidden=true;$('parentScreen').hidden=false;navScreen='parents';history.replaceState(navState('parents'),'');void renderParentDashboard()}
    else{window.ParentLock?.lock();navDepth=Math.max(0,navDepth-1);navScreen='subjects';history.back()}
  }
  $('openParentScreen').addEventListener('click',()=>void openParentScreen());
  window.addEventListener('parent-lock-fallback-open',()=>{if(navScreen!=='parentLock')pushNav('parentLock');showParentPasswordResetNotice();parentGenAtOpen=window.StudyProgress.currentGen();$('subjectScreen').hidden=true;$('parentScreen').hidden=false;navScreen='parents';history.replaceState(navState('parents'),'');void renderParentDashboard()});
  $('parentBackButton').addEventListener('click',()=>history.back());
  $('changeProfileName').addEventListener('click',()=>openNameEditor());
  $('unfinishedOnly').addEventListener('change',()=>{if(!selectionAbort&&subjectIndex&&menu.filter==='entrance')renderSubjectIndex(false)});
  $('entranceSearch').addEventListener('input',event=>{if(!selectionAbort&&!event.isComposing&&subjectIndex&&menu.filter==='entrance'&&$('entranceSearch').value.trim()!==renderedSearchQuery)renderSubjectIndex(false)});
  function refreshSubjectBadges(){
    refreshCompletedEntrancePackIds();renderSubjectStorageNote();
    if(subjectIndex&&!selectionAbort){if(menu.filter==='entrance')renderSubjectIndex(false);else syncRenderedCompletionBadges()}
  }
  // GR8: another tab changed the save (import, restore, a new name): bring the name, the open screens and the undo button up to date.
  function syncNameFromStorage(){
    const stored=storedProfileName();
    const currentGen=window.StudyProgress.currentGen();
    const staleName=!$('nameScreen').hidden&&!nameSaving&&nameGenAtOpen!==currentGen;
    const staleMyRecord=!$('myRecordScreen').hidden&&myRecordGenAtOpen!==currentGen;
    const staleParent=!$('parentScreen').hidden&&parentGenAtOpen!==currentGen;
    if(staleName||staleMyRecord||staleParent){
      $('myRecordScreen').hidden=true;$('parentScreen').hidden=true;$('nameScreen').hidden=true;
      myRecordRenderId++;if(myRecordAbort)myRecordAbort.abort();myRecordAbort=null;cancelParentDashboardRender();window.ParentLock?.lock();
      nameEditorReturn='subjects';nameExpectedAtOpen=null;nameGenAtOpen=currentGen;nameDraft='';
      recordChangedNotice=true;returnToSubjects();
      if(staleName&&!stored)showNameGate();
    }
    if(stored){setText($('welcomeName'),`${stored}さん、おかえり`);if(!$('nameScreen').hidden&&!nameSaving&&nameEditorReturn==='subjects')closeNameScreen()}
    else if(!sessionOnlyName&&menu.page!=='titleMenu'&&menu.page!=='options'&&root.dataset.state==='selecting'&&$('nameScreen').hidden&&progressRead.ok&&progressRead.exists){nameEditorReturn=$('parentScreen').hidden?'subjects':'parents';showNameGate()}
    if(menu.page==='options')refreshProfile();
    if(!$('parentScreen').hidden)void renderParentDashboard();
    refreshRestoreButtons();
  }
  function refreshProgressAfterStorage(){
    if(progressStorageRefreshTimer){clearTimeout(progressStorageRefreshTimer);progressStorageRefreshTimer=0}
    progressRead=window.StudyProgress.read();pendingProgressStorageRefresh=false;refreshSubjectBadges();syncNameFromStorage();syncHoodieAppearance();syncPantsAppearance();syncAccessoryAppearance();
    if(!$('catRoomScreen').hidden)renderCatRoom();
    if(!rewardsScreen.hidden)renderRewardsScreen();
    if(pendingItemAttempts.length&&root.dataset.state!=='playing')retryItemAttemptFlush();
    if(root.dataset.state==='selecting'&&!$('subjectScreen').hidden)renderTodayMissionCard();
  }
  function scheduleProgressStorageRefresh(){
    if(progressStorageRefreshTimer)clearTimeout(progressStorageRefreshTimer);
    progressStorageRefreshTimer=window.setTimeout(()=>{
      progressStorageRefreshTimer=0;
      if(root.dataset.state==='playing'){pendingProgressStorageRefresh=true;return}
      refreshProgressAfterStorage();
    },100);
  }
  window.addEventListener('storage',event=>{
    if(event.key===window.StudyProgress.BEFORE_IMPORT_KEY){refreshRestoreButtons();return}
    if(event.key!==null&&event.key!==window.StudyProgress.STORAGE_KEY)return;
    if(root.dataset.state==='playing'){pendingProgressStorageRefresh=true;return}
    scheduleProgressStorageRefresh();
  });
  $('entranceSearch').addEventListener('compositionend',()=>{if(!selectionAbort&&subjectIndex&&menu.filter==='entrance'&&$('entranceSearch').value.trim()!==renderedSearchQuery)renderSubjectIndex(false)});
  $('clearEntranceSearch').addEventListener('click',()=>{if(selectionAbort||!$('entranceSearch').value)return;$('entranceSearch').value='';if(subjectIndex&&menu.filter==='entrance')renderSubjectIndex(false);$('entranceSearch').focus()});
  $('clearEntranceEmptySearch').addEventListener('click',()=>{if(selectionAbort)return;$('entranceSearch').value='';if(subjectIndex&&menu.filter==='entrance')renderSubjectIndex(false);$('entranceSearch').focus()});
  $('clearUnfinishedFilter').addEventListener('click',()=>{if(selectionAbort)return;$('unfinishedOnly').checked=false;if(subjectIndex&&menu.filter==='entrance')renderSubjectIndex(false);$('unfinishedOnly').focus()});
  $('bookCloseButton').addEventListener('click',()=>history.back());
  $('grade').addEventListener('change',refreshStartRecord);
  $('backButton').addEventListener('click',()=>history.back());$('pauseBackButton').addEventListener('click',()=>returnToSubjects());$('pauseButton').addEventListener('click',()=>pauseRun());$('continueButton').addEventListener('click',()=>continueRun());$('retryButton').addEventListener('click',()=>history.back());$('resultBackButton').addEventListener('click',()=>returnToSubjects());$('cancelLoadButton').addEventListener('click',()=>returnToSubjects());$('retryIndexButton').addEventListener('click',retrySubjectIndex);
  $('resultRetryWrongButton')?.addEventListener('click',()=>startRetryRound());
  $('retryTryButton')?.addEventListener('click',()=>beginRetryAnswer());
  $('retryBackToResultButton')?.addEventListener('click',()=>returnToResultFromRetry());
  $('retryToSubjectsButton')?.addEventListener('click',()=>returnToSubjects());
  $('finishTodayButton')?.addEventListener('click',()=>openDayEnd());
  $('retryFinishTodayButton')?.addEventListener('click',()=>openDayEnd());
  $('dayEndToSubjectsButton')?.addEventListener('click',()=>returnToSubjects());
  function bounceRoomCat(){
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const image=document.querySelector('#catRoomArt .cr-room-cat-image'),fallback=document.querySelector('#catRoomScreen .cr-room-cat');
    const target=image&&image.style.display!=='none'?image:fallback;
    if(!target)return;target.classList.remove('cr-cat-bounce');void target.getBoundingClientRect();target.classList.add('cr-cat-bounce');
    target.addEventListener('animationend',()=>target.classList.remove('cr-cat-bounce'),{once:true});
  }
  $('openRewardsFromStart')?.addEventListener('click',()=>openRewards(startScreen));

  $('catRoomBackButton')?.addEventListener('click',()=>history.back());
  screenBackButton.addEventListener('click',()=>{if(navScreen==='playing')pauseRun();else if(navScreen==='paused')continueRun();else if(navScreen==='retry'||navScreen==='retry-summary')returnToResultFromRetry();else history.back()});
  window.addEventListener('popstate',()=>queueMicrotask(()=>{if(root.dataset.state!=='playing'&&pendingItemAttempts.length)retryItemAttemptFlush()}));
  window.addEventListener('popstate',event=>{
    if(window.StudyFigures?.navigation(event.state))return;
    // The deferred gallery script attaches after the main navigation listener.
    if($('galleryDialog')?.open||event.state?.hidamariGallery)return;
    const previous=navScreen,target=event.state?.studyLabNav&&event.state.session===navSession?event.state.screen:'subjects';
    const previousDepth=navDepth,targetDepth=event.state?.studyLabNav&&event.state.session===navSession&&Number.isInteger(event.state.depth)?event.state.depth:0;
    const direction=targetDepth<previousDepth?'back':targetDepth>previousDepth?'forward':'same';navDepth=targetDepth;
    if(previous==='subjects'&&target==='subjects'&&targetDepth===0&&!navReturning&&!navIgnoreStaleForward&&event.state?.session===navSession){
      if(selectionAbort)returnToSubjects(true);
      if(!$('nameScreen').hidden&&nameEditorReturn!=='parents'){
        $('nameScreen').hidden=true;menuHost.hidden=false;
      }
      renderMenu(event.state.menu||{page:'titleMenu',filter:'all',subject:''});
      if(menu.page==='modeMenu')showNameGate();
      return;
    }
    const previousBookReturnScreen=previous==='book'?bookReturnScreen:null;
    if(direction==='forward'&&['parentLock','parents','name','myRecord'].includes(target)){navIgnoreStaleForward=true;history.back();return}
    if(previous==='parentLock'){
      parentOpenSerial++;window.ParentLock?.lock();navScreen='subjects';screenBackButton.hidden=true;root.classList.remove('has-screen-back');return;
    }
    if(navReturning){if(target!=='subjects')return;navReturning=false;navScreen='subjects';returnToSubjects(true,true);return}
    if(previous==='myRecord'){
      navScreen=target;closeMyRecord();screenBackButton.hidden=target==='subjects';root.classList.toggle('has-screen-back',target!=='subjects');return;
    }
    if(previous==='rewards'){closeRewards();navScreen=target;screenBackButton.hidden=target==='subjects';root.classList.toggle('has-screen-back',target!=='subjects');return}
    if(previous==='catRoom'){closeCatRoom();navScreen=target;screenBackButton.hidden=target==='subjects';root.classList.toggle('has-screen-back',target!=='subjects');return}
    if(previous==='dayEnd'){
      dayEndScreen.hidden=true;
      const returnScreen=dayEndReturnScreen;dayEndReturnScreen=null;
      if(target==='subjects'||!returnScreen){resultScreen.hidden=true;retryRoundScreen.hidden=true;navScreen='subjects';returnToSubjects(true,true);return}
      resultScreen.hidden=returnScreen!==resultScreen;retryRoundScreen.hidden=returnScreen!==retryRoundScreen;
      root.dataset.state=returnScreen===resultScreen?'results':retryQueue.length?'retry':'retry-summary';
      navScreen=returnScreen===resultScreen?'results':root.dataset.state;
      screenBackButton.hidden=false;root.classList.add('has-screen-back');syncQuizStagePresentation();resize();return
    }
    if(previous==='retry'||previous==='retry-summary'){
      returnToResultFromRetry();return
    }
    if(previous==='name'&&target==='subjects'&&nameEditorReturn==='options'){
      $('nameScreen').hidden=true;
      menuHost.hidden=false;
      nameEditorReturn='subjects';navScreen='subjects';
      renderMenu(event.state?.menu||{page:'titleMenu',filter:'all',subject:''});
      if(menu.page==='options')$('editPlayerName').focus({preventScroll:true});
      return;
    }
    if(previous==='name'&&target==='parents'){
      $('nameScreen').hidden=true;$('parentScreen').hidden=false;navScreen='parents';screenBackButton.hidden=false;root.classList.add('has-screen-back');void renderParentDashboard();return;
    }
    if(previous==='parents'&&target==='subjects'){
      navScreen='subjects';closeParentScreen();screenBackButton.hidden=true;root.classList.remove('has-screen-back');return;
    }
    if(navResumePopPending&&target==='playing'){navResumePopPending=false;navScreen='playing';screenBackButton.hidden=false;root.classList.add('has-screen-back');return}
    if(navHistoryRestorePending&&target!=='start')return;
    if(navRestoreStartBeforePause){navRestoreStartBeforePause=false;navHistoryRestorePending=false;if(target==='start'&&selectedPack){navScreen='start';pushNav('playing');pushNav('paused');$('continueButton').disabled=false;$('pauseBackButton').disabled=false;return}$('continueButton').disabled=false;$('pauseBackButton').disabled=false}
    if(event.state?.studyLabNav&&event.state.session===navSession&&event.state.selectorGeneration!==navSelectorGeneration){
      if(targetDepth>0){navIgnoreStaleForward=true;history.go(-targetDepth);return}
      navScreen='subjects';returnToSubjects(true,true);return
    }
    if(navIgnoreStaleForward&&target==='subjects'){navIgnoreStaleForward=false;navScreen='subjects';returnToSubjects(true,true);return}
    if(direction==='forward'&&target!=='subjects'&&(!selectedPack&&target!=='encyclopedia'||target==='book'&&!bookReturnScreen)){if(targetDepth>0){navIgnoreStaleForward=true;history.go(-targetDepth);return}navScreen='subjects';returnToSubjects(true,true);return}
    if(direction==='back'&&previous==='playing'&&target!=='paused'){
      if(target==='subjects'&&event.state?.studyLabNav&&event.state.session===navSession&&targetDepth===0&&selectedPack){navScreen='playing';navRestoreStartBeforePause=true;navHistoryRestorePending=true;pauseRun(true);$('continueButton').disabled=true;$('pauseBackButton').disabled=true;history.forward();return}
      navScreen='playing';pushNav('playing');pauseRun();return
    }
    if(previous==='book')closeBook();
    navScreen=target;screenBackButton.hidden=target==='subjects';root.classList.toggle('has-screen-back',target!=='subjects');
    if(target==='subjects'){ $('encyclopediaScreen').hidden=true;returnToSubjects(true,true);return}
    if(target==='encyclopedia'){ $('subjectScreen').hidden=true;$('encyclopediaScreen').hidden=false;renderEncyclopedia();return}
    if(target==='start'){
      if(previous==='results'||previousBookReturnScreen===resultScreen)replay(true);
      else{cancelFinishCheer();closeAudio();clearInterval(timer);timer=0;stopRender();resetRun();startScreen.hidden=false;resultScreen.hidden=true;pauseScreen.hidden=true;retryRoundScreen.hidden=true;root.dataset.state='ready';resize()}
      return
    }
    if(target==='playing'&&previous==='paused'){continueRun(true);return}
    if(target==='book')return;
    if(target==='results'){retryRoundScreen.hidden=true;exitRetryAnswerMode();startScreen.hidden=true;resultScreen.hidden=false;root.dataset.state='results';return}
    if(target==='paused'&&previous==='playing')pauseRun(true);
  });
  for(const button of document.querySelectorAll('.subject-button'))button.addEventListener('click',()=>chooseSubject(button.dataset.pack));
  document.addEventListener('keydown',e=>{
    if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
    if(retryAnswerActive){const max=visiblePlayableChoiceCount();if(e.key>='1'&&Number(e.key)<=max){e.preventDefault();void selectRetryAnswer(Number(e.key)-1)}return}
    if(root.dataset.state!=='playing')return;
    const max=visiblePlayableChoiceCount();if(e.key>='1'&&Number(e.key)<=max){e.preventDefault();void select(Number(e.key)-1)}
  });
  document.addEventListener('visibilitychange',handleVisibilityChange);
  window.addEventListener('pagehide',()=>{
    if(document.hidden)handleVisibilityChange();
    if(['parentLock','parents','name'].includes(navScreen)){
      if(!$('parentScreen').hidden)closeParentScreen();
      else{cancelParentDashboardRender();$('nameScreen').hidden=true;$('parentScreen').hidden=true;$('subjectScreen').hidden=false;window.ParentLock?.lock()}
      parentOpenSerial++;navDepth=0;navScreen='subjects';navSelectorGeneration++;
      screenBackButton.hidden=true;root.classList.remove('has-screen-back');history.replaceState(navState('subjects',0),'');
    }else window.ParentLock?.lock();
  });
  window.__modeLab={
    get mode(){return mode},get state(){return root.dataset.state},get score(){return score},get answered(){return answered},get wrong(){return wrong},
    get questionIndex(){return questionIndex},get activeQuestion(){return activeQuestion},get chart(){return chart},get renderer(){return renderer},
    get beat(){return songPosition()},get deadlineBeat(){return answerDeadline},get bpm(){return opts.bpm},get audioState(){return audioContext?audioContext.state:audioStatus},get actionName(){return runActionName},
    get animationActionState(){return Object.entries(actions).map(([name,action])=>({name,weight:action.getEffectiveWeight(),running:action.isRunning()}))},
    setActionForProbe(name){setAction(name)},
    get animationNames(){return Object.keys(actions)},get runAnimationTime(){return actions.run&&actions.run.time},get runTimeScale(){return actions.run&&actions.run.timeScale},get runClipDuration(){return actions.run&&actions.run.getClip().duration},get runPoseSnapshot(){if(!cat)return [];const rows=[];cat.traverse(o=>{if(o.isBone&&rows.length<8)rows.push({name:o.name,q:o.quaternion.toArray()})});return rows},setRunTimeScaleForProbe(value){if(actions.run&&Number.isFinite(value))actions.run.timeScale=value},setCheerTimeScaleForProbe(value){if(actions.cheer&&Number.isFinite(value))actions.cheer.timeScale=value},get cameraAspect(){return camera&&camera.aspect},get cameraPosition(){return camera?camera.position.toArray():null},get canvasSize(){return renderer?{width:renderer.domElement.width,height:renderer.domElement.height}:null},get cheerTime(){return actions.cheer&&actions.cheer.time},get cheerClipDuration(){return actions.cheer&&actions.cheer.getClip().duration},get finishCheerCompletions(){return finishCheerCompletions},get skinningTextureStats(){const seen=new Set(),textures=[];let bytes=0,count=0;if(cat)cat.traverse(o=>{const texture=o.isSkinnedMesh&&o.skeleton&&o.skeleton.boneTexture;if(!texture||seen.has(texture.uuid))return;seen.add(texture.uuid);const image=texture.image;if(image&&image.width&&image.height){const size=image.data&&Number.isFinite(image.data.byteLength)?image.data.byteLength:image.width*image.height*4;count++;bytes+=size;textures.push({width:image.width,height:image.height,format:texture.format,type:texture.type,generateMipmaps:!!texture.generateMipmaps,bytes:size})}});return {count,bytes,textures}},get drawCount(){return drawCount},get renderCalls(){return renderCalls},get tickCalls(){return tickCalls},
    get speedGain(){return speedGain},get renderActive(){return renderActive},get songStart(){return songStart},get questionStep(){return questionStep},get bpm(){return opts.bpm},
    get modelTextureStats(){return modelTextureStats},get rendererTextureCount(){return renderer&&renderer.info.memory.textures},get devicePixelRatio(){return renderer&&renderer.getPixelRatio()}
  };
  function openQuestionForProbe(pool,item,trial=0){
    const saved={items,runItems,questionIndex,questionLimit,mode,currentPackItem,currentCorrect,ended,activeQuestion,silentRun,songStart,answerDeadline,runActionName,random:Math.random};
    try{
      items=pool.slice();runItems=[item];questionIndex=0;questionLimit=1;mode='singlePack';ended=false;activeQuestion=false;silentRun=true;songStart=performance.now();runActionName='cheer';
      currentPackItem=item;currentCorrect=item.answer;
      Math.random=seededRandom(stableItemHash(`${item.id}|trial=${trial}`));
      openQuestion(0);
      return{correctValue:currentCorrect,values:visibleChoiceValues.slice(),displays:visibleChoiceDisplays.slice(),buttonText:choiceButtons.filter(button=>!button.hidden).map(button=>button.textContent),scoreMatches:visibleChoiceValues.map((_,index)=>valueAtPositionIsCorrect(visibleChoiceValues,index,currentCorrect))};
    }finally{
      Math.random=saved.random;items=saved.items;runItems=saved.runItems;questionIndex=saved.questionIndex;questionLimit=saved.questionLimit;mode=saved.mode;currentPackItem=saved.currentPackItem;currentCorrect=saved.currentCorrect;ended=saved.ended;activeQuestion=saved.activeQuestion;silentRun=saved.silentRun;songStart=saved.songStart;answerDeadline=saved.answerDeadline;runActionName=saved.runActionName;
    }
  }
  window.__studyLab={get mode(){return mode},get selectedPack(){return selectedPack},get isStarting(){return starting},get packSettings(){return packData&&packData.pack.settings?{...packData.pack.settings}:null},get pendingAudioState(){return preparingAudioContext?preparingAudioContext.state:'none'},get pendingAudioContext(){return preparingAudioContext},get activeAudioContext(){return audioContext},get lastDiscardedAudioState(){return lastDiscardedAudioState},get indexLoaded(){return !!subjectIndex},get packIndexForProbe(){return subjectIndex},get state(){return root.dataset.state},get score(){return score},get combo(){return combo},get bestCombo(){return bestCombo},get answered(){return answered},get wrong(){return wrong},get activeQuestion(){return activeQuestion},get pendingStorageRefreshForProbe(){return pendingProgressStorageRefresh},get activeSfxCount(){return activeSfxOscillators.length},get activeItemId(){return mode==='spelling'?(currentWord&&currentWord.id):(currentPackItem&&currentPackItem.id)},get correctValue(){return currentCorrect},get wordHasError(){return wordHadError},get visibleChoiceValues(){return visibleChoiceValues.slice()},get visibleChoiceDisplays(){return visibleChoiceDisplays.slice()},get audioState(){return audioContext?audioContext.state:audioStatus},get silentRun(){return silentRun},get answerRevealDuration(){return cfg.answerRevealMs},setAnswerRevealDuration(ms){if(Number.isFinite(ms)&&ms>0)cfg.answerRevealMs=ms},get renderActive(){return renderActive},get dataItemCount(){return items.length},get selectedItemCount(){return mode==='singlePack'?runItems.length:wordPool.length},get runItemIds(){return runItems.map(item=>item.id)},get runItemsForProbe(){return runItems.slice()},get questionItemsForProbe(){return items.slice()},get reviewItemIds(){return Array.from(singlePackReviewIds)},get checkItemIds(){return Array.from(singlePackCheckIds)},get unlockedItemIds(){return Array.from(unlockedThisRun)},get questionHintUsed(){return questionHintUsed},get hintEliminatedIndex(){return hintEliminatedIndex},applyChoiceHintForProbe(){applyChoiceHint();return {used:questionHintUsed,index:hintEliminatedIndex}},pickTashikameCandidateForProbe(source,pool){return pickTashikameCandidate(source,pool,Math.random)},fetchAnalysisCatalogForProbe(ids){return fetchAnalysisCatalog(subjectIndex?.packs||[],ids,new AbortController().signal,3)},valueAtPositionIsCorrect,chooseSubject,returnToSubjects,pauseRun,continueRun,countdownPlanForProbe(startBeat,deadlineBeat,bpm,chartEndBeat){const plan=calculateCountdownPlan(startBeat,deadlineBeat,bpm,chartEndBeat);return{beats:plan.beats.slice(),seconds:plan.seconds.slice(),redBeat:plan.redBeat}},
    pickSinglePackRunItemsForProbe(allItems,limit,seed,context){return pickSinglePackRunItems(allItems,limit,seededRandom(seed>>>0),context)},
    numericChoicesForProbe(pool,item,disableBalance=false,trial=0){const random=seededRandom(stableItemHash(`${item.id}|trial=${trial}`));return presentNumericChoices(item,pool,random,disableBalance)},
    openQuestionForProbe,
    prepareQuestionFixtureForProbe(pool,item){items=pool.slice();runItems=[item];questionIndex=0;questionLimit=1;mode='singlePack';ended=false;activeQuestion=false;retryAnswerActive=false;root.dataset.mode='singlePack';root.dataset.state='playing';resultScreen.hidden=true;retryRoundScreen.hidden=true;openQuestion(0);return{active:activeQuestion,choices:visibleChoiceValues.length,prompt:question.textContent}},
    renderChoiceButtonsForProbe(pool,item,trial=0){const random=seededRandom(stableItemHash(`${item.id}|button-trial=${trial}`));const choices=presentNumericChoices(item,pool,random,true);assignChoiceButtons(choices);return{values:visibleChoiceValues.slice(),displays:visibleChoiceDisplays.slice(),buttonText:choiceButtons.filter(button=>!button.hidden).map(button=>button.textContent)}},
    syncChoiceLayoutForProbe(){syncChoiceLayout();return root.querySelector('.choices')?.dataset.qsChoiceLayout||'three-choices'},
    renderPromptForProbe(value){renderPrompt(value);return{long:question.dataset.qf1Long==='1',text:question.textContent}},
    forceTimeoutForProbe(){if(root.dataset.state!=='playing'||!activeQuestion||isJikkuriPace())return false;missCurrent(true);return true},
    get runMissedItemIds(){return runMissedItemIds.slice()},get retryButtonVisible(){return !$('resultRetryWrongButton')?.hidden},get retryQueueLength(){return buildRetryQueue().length},
    get retryRoundActive(){return root.dataset.state==='retry'||root.dataset.state==='retry-summary'||retryAnswerActive},
    wrongChoiceIndex(){const values=visibleChoiceValues;for(let i=0;i<values.length;i++)if(!valueAtPositionIsCorrect(values,i,currentCorrect))return i;return -1},
    async answerWrongForProbe(){const index=window.__studyLab.wrongChoiceIndex();if(index<0||!activeQuestion)return false;await select(index);return true},
    startRetryRound,startRetryRoundForProbe:startRetryRound,beginRetryAnswer,
    async runRetryProbeStep(correct=true){if(!retryAnswerActive)return false;const index=correct?visibleChoiceValues.findIndex((v,i)=>valueAtPositionIsCorrect(visibleChoiceValues,i,currentCorrect)):window.__studyLab.wrongChoiceIndex();if(index<0)return false;await selectRetryAnswer(index);return true},
    async flushAttemptsForProbe(){return flushItemAttempts()},
    get pendingRetryAttemptCount(){return pendingItemAttempts.filter(row=>row.retry===true).length},
    get retryAttemptsQueued(){return probeRetryAttemptsQueued},
    get experienceView(){return readExperienceTotal()},
    openRewardsForProbe(from='subject'){openRewards(from==='start'?startScreen:$('subjectScreen'))},
    openDayEndForProbe(){openDayEnd()},
    renderTodayMissionCardForProbe(){renderTodayMissionCard()},
    getMissionViewForProbe(){return readMissionView()},
    async seedMissionSongsForProbe(count=1,day){
      const loaded=window.StudyProgress.read();
      if(!loaded.ok)return {ok:false};
      const safeDay=day||window.StudyProgress.localDate();
      const gen=window.StudyProgress.currentGen();
      const packId='study.content.kiso_sugaku_seifu';
      let xpBefore=loaded.state.experienceTotal||0;
      for(let i=0;i<count;i++){
        const runId=window.StudyProgress.newRunId();
        const stamp=new Date().toISOString();
        const run={packId,songId:`probe-chart-${i}`,difficulty:'easy',scope:'all',unit:'problems',answered:4,correctCount:4,resultCount:4,completedWords:null,correctProblems:4,maxCombo:2,lastPlayedAt:stamp,runId,gen,day:safeDay};
        const result=await window.StudyProgress.saveRunWithAttempts(run,[]);
        if(!result||!result.ok)return {ok:false,reason:result&&result.reason||'save-failed'};
      }
      window.StudyProgress.invalidateCacheForProbe?.();
      progressRead=window.StudyProgress.read();
      const view=window.StudyProgress.missionProgressView(progressRead.state,safeDay);
      return {ok:true,view,xpTotal:progressRead.state.experienceTotal,xpAdded:(progressRead.state.experienceTotal||0)-xpBefore};
    },
    showLevelUpShotForProbe(){
      const loaded=window.StudyProgress.read();
      if(!loaded.ok)return;
      const prevLegacy=loaded.state.legacy&&typeof loaded.state.legacy==='object'&&!Array.isArray(loaded.state.legacy)?loaded.state.legacy:{};
      const nextState={...loaded.state,experienceTotal:21,legacy:{...prevLegacy,xpBackfillDone:true}};
      localStorage.setItem(window.StudyProgress.STORAGE_KEY,JSON.stringify(nextState));
      if(window.StudyProgress.invalidateCacheForProbe)window.StudyProgress.invalidateCacheForProbe();
      progressRead=window.StudyProgress.read();
      runXpBefore=19;
      runLevelBefore=1;
      renderResultGrowth();
    },
    renderRewardsForProbe(){renderRewardsScreen()},
    getEquippedHoodieIdForProbe(){return readEquippedHoodieId()},
    async setHoodieColorForProbe(id){const result=await window.StudyProgress.setHoodieColor(id);if(result&&result.ok){progressRead=window.StudyProgress.read();syncHoodieAppearance()}return result},
    getEquippedPantsIdForProbe(){return readEquippedPantsId()},
    async setPantsColorForProbe(id){const result=await window.StudyProgress.setPantsColor(id);if(result&&result.ok){progressRead=window.StudyProgress.read();syncPantsAppearance()}return result},
    getEquippedQuizStageIdForProbe(){return readEquippedQuizStageId()},
    async setQuizStageForProbe(id){const result=await window.StudyProgress.setQuizStage(id);if(result&&result.ok){progressRead=window.StudyProgress.read();syncQuizStagePresentation()}return result},
    syncQuizStageForProbe(){syncQuizStagePresentation();return !!window.QuizStage?.isActive()},
    setExperienceForProbe(total){
      const loaded=window.StudyProgress.read();
      if(!loaded.ok)return false;
      const xp=Number.isSafeInteger(total)&&total>=0?total:0;
      const xpState={...loaded.state,experienceTotal:xp};
      const nextState={...xpState,hoodieColor:window.StudyProgress.readHoodieColor(xpState),pantsColor:window.StudyProgress.readPantsColor(xpState),quizStage:window.StudyProgress.readQuizStage(xpState)};
      localStorage.setItem(window.StudyProgress.STORAGE_KEY,JSON.stringify(nextState));
      if(window.StudyProgress.invalidateCacheForProbe)window.StudyProgress.invalidateCacheForProbe();
      progressRead=window.StudyProgress.read();
      syncHoodieAppearance();
      syncPantsAppearance();
      return true;
    },
    setCatViewForProbe(view){
      if(!camera)return false;
      const positions={front:[0,1.35,4.1],side:[4.1,1.35,0],back:[0,1.35,-4.1]};
      const position=positions[view];if(!position)return false;
      camera.position.set(...position);camera.lookAt(0,.78,0);camera.updateProjectionMatrix();refreshCatAppearance();return true;
    },
    prepareCatShotForProbe(){
      if(root.dataset.modelReady!=='1')return false;
      setAction('idle');
      if(mixer)mixer.update(.36);
      refreshCatAppearance();
      return true;
    },
    startCatRenderForProbe(){if(root.dataset.modelReady!=='1')return false;startRender();return true},
    stopCatRenderForProbe(){stopRender();return true},
    showCatForProbe(){
      if(root.dataset.modelReady!=='1')return false;
      for(const id of ['subjectScreen','startScreen','pauseScreen','retryRoundScreen','dayEndScreen','rewardsScreen']){const el=$(id);if(el)el.hidden=true}
      resultScreen.hidden=false;
      root.dataset.state='results';
      resize();
      setAction('idle');
      if(mixer)mixer.update(.36);
      refreshCatAppearance();
      return true;
    },
    openCatRoomForProbe(){if(!rewardsScreen.hidden)closeRewards();for(const screen of [startScreen,resultScreen,pauseScreen,retryRoundScreen,dayEndScreen])screen.hidden=true;openCatRoom();return true},
    roomCatAppearanceKeyForProbe(){return roomCatAppearanceKey()},
    get equippedAccessoryForProbe(){return accessoryGroups[0]?.id||'none'},
    get studyPace(){return studyPace},get paceCategory(){return paceCategory},get jikkuriHold(){return jikkuriHold},get selectedPace(){return $('pacePicker')?.querySelector('[data-pace][aria-pressed="true"]')?.dataset.pace||studyPace},
    setStudyPaceForProbe(next){setStudyPace(next)},
    arrangeCurrentAnswer(position){if(!activeQuestion||position<0||position>=visibleChoiceValues.length)return false;const from=visibleChoiceValues.indexOf(currentCorrect);if(from<0)return false;const value=visibleChoiceValues[from],display=visibleChoiceDisplays[from];visibleChoiceValues[from]=visibleChoiceValues[position];visibleChoiceValues[position]=value;visibleChoiceDisplays[from]=visibleChoiceDisplays[position];visibleChoiceDisplays[position]=display;for(let i=0;i<choiceButtons.length;i++)choiceButtons[i].textContent=visibleChoiceDisplays[i];return true},
    setAllocationProbe(target){allocationProbeTarget=target;allocationProbeSink.length=0},clearAllocationProbe(){allocationProbeTarget='';allocationProbeSink.length=0}};
  if(new URLSearchParams(location.search).get('uni4check')==='1')window.__modeLab.finish=finish;
  if(new URLSearchParams(location.search).get('cu37')==='1')window.__studyLab.finishRunForProbe=finish;
  window.addEventListener('error',e=>{if(/lock/i.test(e.message||''))root.dataset.accountLock='1'});
  root.dataset.state='selecting';
  if(storedProfileName())showNameGate();
  refreshRestoreButtons();
  loadSubjectIndex().catch(error=>{if(error.name!=='AbortError'){$('loadMessage').textContent='教科一覧を読み込めません。通信を確認して、もう一度お試しください。';$('retryIndexButton').hidden=false}});
  refreshCompletedEntrancePackIds();renderSubjectStorageNote();renderTodayMissionCard();
  initScene();
})();
