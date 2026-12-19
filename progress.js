(() => {
  'use strict';

  const STORAGE_KEY = 'hidamari.study.unify.v1';
  const PREV_KEY = `${STORAGE_KEY}.prev`;
  const PROFILE_PENDING_KEY = `${STORAGE_KEY}.pending-profile`;
  // GR8 (12-09): the save as it was just before the last import. Normal saves never touch it, so a wrong import can be undone later.
  const BEFORE_IMPORT_KEY = `${STORAGE_KEY}.before-import`;
  // r4: an import whose main write could not be confirmed leaves {gen, raw} here: the generation it would have put in place and the
  // records from before it. The next start-up, or the next undo, settles it (see settleImportPending).
  const IMPORT_PENDING_KEY = `${STORAGE_KEY}.import-pending`;
  // GR8 r2: while a song plays, each answer is also written to a small journal key (r4: one key per answer), so a tab that is closed or killed
  // mid-song loses nothing: the next save (or the next start-up) adds the journal's answers. `state.applied` remembers, per song
  // (runId), the highest answer number (seq) already counted and whether the completion was counted, so a retry never counts twice.
  const JOURNAL_PREFIX = `${STORAGE_KEY}.journal.`;
  // r3: 200 songs (about 10 KB). The playing tab also drops answers from its journal once its own save has counted them, so a
  // paused song does not depend on its entry staying in this window.
  const APPLIED_LIMIT = 200;
  const ID_PATTERN = /^[A-Za-z0-9-]{1,64}$/;
  const MAX_COUNT = 1000000000;
  const MAX_ATTEMPT_MS = 600000;
  const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
  const PACE_PREF_KEYS = new Set(['regular', 'entrance']);
  const PACE_VALUES = new Set(['rhythm', 'jikkuri', 'pair']);
  const DAILY_MISSION = Object.freeze({unit: 'songs', count: 2});
  const XP_RULES = Object.freeze({SONG_COMPLETE: 2, CORRECT: 4, REVIEW_BONUS: 1, RETRY_ROUND_COMPLETE: 5, MISSION_DAILY_BONUS: 5});
  const extraDyes={mint:4,coral:9,ice:15};
  const HOODIE_UNLOCK_LEVEL = Object.freeze({chaiiro:1,midori:3,aka:5,ao:8,murasaki:12,kiiro:16,kon:2,kuro:13,sakura:18,...extraDyes});
  const PANTS_UNLOCK_LEVEL = Object.freeze({midori:1,kon:2,chairo:7,aka:10,kuro:13,sakura:18,ao:8,murasaki:12,kiiro:16,...extraDyes});
  const HOODIE_COLOR_IDS = new Set(Object.keys(HOODIE_UNLOCK_LEVEL));
  const PANTS_COLOR_IDS = new Set(Object.keys(PANTS_UNLOCK_LEVEL));
  const DEFAULT_HOODIE_COLOR = 'chaiiro';
  const DEFAULT_PANTS_COLOR = 'midori';
  const ROOM_LOOK_LEVEL = Object.freeze({cat: 1, lilac: 3, sakura: 5});
  const DEFAULT_ROOM_LOOK = 'cat';
  const friendRoster = typeof window !== 'undefined' && Array.isArray(window.FriendRoster) ? window.FriendRoster : [];
  // Save indices are stable. Keep existing haircuts and dyes in their original slots.
  const furCharms=Object.freeze(['なし','星','リボン','チェーン']);
  const furLevels=Object.freeze([1,1,2,3,4,5,6,7,8,9,10,12,14,16,18,20,22,24,26,28,30]);
  const originalOutfitLevel=(base,serena,i)=>i===10?5:base+i+(serena&&i?1:0);
  function styleLevels(boy,baseLevel,serena=false){
    const offset=baseLevel-(boy?1:10);
    const hair=boy?[1,2,3,4,5,6,7,8,9,10]:[10,14,18,22];
    const color=boy?[1,2,4,6,8,10,12,14]:[10,10,11,13,15,17,19,21];
    const scale=list=>list.map(n=>n+offset);
    const cuts=serena?[3,7,10,15]:scale(hair);
    const tones=serena?[3,3,4,6,8,10,12,14]:scale(color);
    const outfit=Array.from({length:11},(_,i)=>
      i?outfitTarget('Lv',originalOutfitLevel(baseLevel,serena,i)):baseLevel);
    // Fill the early gaps for girls without moving a previously earned style.
    for(let n=baseLevel+1;cuts.length<20;n++){
      if(!cuts.includes(n)&&(n<=baseLevel+12||(n-baseLevel)%2===0))cuts.push(n);
    }
    for(let n=tones.at(-1)+1;tones.length<20;n+=tones.length>=14?2:1)tones.push(n);
    return Object.freeze({hair:Object.freeze(cuts),color:Object.freeze(tones),outfit:Object.freeze(outfit),fur:furLevels});
  }
  const wardrobeLevels={cat:styleLevels(true,1),girl:styleLevels(false,3,true),luna:styleLevels(false,10)};
  for (const friend of friendRoster) {
    if (!friend || typeof friend.id !== 'string' || !ID_PATTERN.test(friend.id) || friend.id in wardrobeLevels || typeof friend.boy !== 'boolean') continue;
    const baseLevel = Number.isSafeInteger(friend.level) && friend.level > 0 ? friend.level : 1;
    wardrobeLevels[friend.id]=styleLevels(friend.boy,baseLevel);
  }
  const WARDROBE_LEVELS = Object.freeze(wardrobeLevels);
  function isWardrobeCharacter(character) {
    return typeof character === 'string' && Object.prototype.hasOwnProperty.call(WARDROBE_LEVELS, character);
  }
  function validWardrobeIndex(index, levels) {
    return Number.isInteger(index) && index >= 0 && index < levels.length;
  }
  function validWardrobePick(character, hair, outfit, color) {
    return isWardrobeCharacter(character) && validWardrobeIndex(hair, WARDROBE_LEVELS[character].hair) &&
      outfitChoices.includes(outfit) &&
      (color === undefined || validWardrobeIndex(color, WARDROBE_LEVELS[character].color));
  }
  function isValidRoomLook(id) {
    return typeof id === 'string' && Object.prototype.hasOwnProperty.call(ROOM_LOOK_LEVEL, id);
  }
  const entranceGoals = Object.freeze(Object.fromEntries(['luna',...friendRoster.filter(f=>!f.secret).sort((a,b)=>a.level-b.level).map(f=>f.id)]
    .map((id,i)=>[id,[5,12,24,36,48,60,75,90,110,130,150,175,200,230,260,300,350,400,450,500][i]])));
  function entranceTotal(state){
    if(Number.isSafeInteger(state?.entranceCorrect))return state.entranceCorrect;
    let total=0;
    for(const packs of Object.values(state?.daily||{}))
      for(const [id,row] of Object.entries(packs))if(id.includes('nyushi_'))total=Math.min(MAX_COUNT,total+row.correct);
    return total;
  }
  function examView(state){
    const total=entranceTotal(state),steps=[0,...Object.values(entranceGoals)];
    const last=steps.at(-1);
    const level=steps.filter(n=>n<=total).length+Math.floor(Math.max(0,total-last)/50);
    const floor=steps[level-1]??last+(level-steps.length)*50,next=steps[level]??floor+50;
    return {level,total,inLevel:total-floor,toNext:next-floor,remaining:next-total};
  }
  const storyRoster='luna leo iris yuto michelle haru rio kyle shion arca celine noir etoile fiona ryu aqua gai sora ren yulios cat girl'.split(' ');
  // A hidden guest has no book or entrance milestone. Only expose him after the encore.
  const encoreFound=state=>state?.campus?.encore===true;
  const roomRoster=state=>[...storyRoster,...(encoreFound(state)?['takuya']:[]),
    ...(window.Festival?.hidden||[]).filter(f=>Festival.unlocked(state,f.id)).map(f=>f.id)];
  const liveRock=i=>Number.isInteger(i)&&i>=125&&i<135;
  function storyClear(state,id){
    const score=state?.storyBooks?.[id]?.score;
    return Number.isInteger(score)&&score>=11&&score<=20;
  }
  // Read volumes stay available to players who finished them before book locks were added.
  function storyBookOpen(state,id){
    const index=storyRoster.indexOf(id);
    return index===0 || (index>0 && (storyClear(state,id)||storyClear(state,storyRoster[index-1])));
  }
  // Ending numbers already in players' saves stay fixed. The last two belong to the alternate story.
  const firstForkEnding=id=>id==='luna'?20:2;
  const forkTarget=6;
  const forkAvailable=(state,id)=>storyClear(state,id)||state?.storyBooks?.[id]?.fork===true;
  function unlockStoryFork(id,correct,expectedGen){
    return withWriteLock(()=>{
      const loaded=readRecovering(),state=loaded.state;
      if(expectedGen!==undefined&&expectedGen!==genOf(state))return {ok:false,reason:'changed'};
      if(loaded.archiveFailed||!storyBookOpen(state,id)||!Number.isInteger(correct)||correct<forkTarget||correct>8||
         levelFromExperience(state.experienceTotal||0)<5)return {ok:false};
      if(forkAvailable(state,id))return {ok:true,unchanged:true};
      // A discovered path is not a clear. Do not grant a character or a certificate yet.
      const entry={...state.storyBooks?.[id],fork:true};
      return writeState({...state,storyBooks:{...state.storyBooks,[id]:entry}},loaded.raw,false,false,genOf(state));
    });
  }
  function finishStory(id,score,end,expectedGen){
    return withWriteLock(()=>{
      const loaded=readRecovering(),state=loaded.state;
      if(expectedGen!==undefined&&expectedGen!==genOf(state))return {ok:false,reason:'changed'};
      if(loaded.archiveFailed||!storyBookOpen(state,id)||!Number.isInteger(score)||score<11||score>20||
         !Number.isInteger(end)||end<0||end>=firstForkEnding(id)+2||levelFromExperience(state.experienceTotal||0)<5)return {ok:false};
      if(end>=firstForkEnding(id)&&!forkAvailable(state,id))return {ok:false};
      const old=state.storyBooks?.[id];
      const entry={fork:true,score:Math.max(score,storyClear(state,id)?old.score:0),ends:[...new Set([...(Array.isArray(old?.ends)?old.ends:[]),end])]};
      return writeState({...state,storyBooks:{...state.storyBooks,[id]:entry}},loaded.raw,false,false,genOf(state));
    });
  }
  // The council match is a separate challenge, not a volume or a story fork.
  function councilOpen(state) {
    return storyClear(state, 'luna') && sanitizeExperienceTotal(state.experienceTotal) >= totalXpForLevel(5);
  }
  function councilEnding(score) {
    if (!Number.isInteger(score) || score < 11 || score > 20) return -1;
    return score < 15 ? 0 : score < 19 ? 1 : 2;
  }
  function validCouncilMatch(entry) {
    if (entry === undefined) return true;
    if (!isObject(entry)) return false;
    const {score, ends} = entry, best = councilEnding(score);
    // A lower-scoring clear can add an ending but cannot erase a better one.
    return best >= 0 && Array.isArray(ends) && ends.length <= 3 && ends.includes(best) &&
      ends.every(n => Number.isInteger(n) && n >= 0 && n <= best) && new Set(ends).size === ends.length;
  }
  function finishCouncil(score, expectedGen = window.StudyProgress.currentGen()) {
    const end = councilEnding(score);
    if (end < 0) return Promise.resolve({ok: false, reason: 'score'});
    return withWriteLock(() => {
      const loaded = readRecovering(), state = loaded.state;
      if (loaded.archiveFailed) return {ok: false, reason: 'storage'};
      if (genOf(state) !== expectedGen) return {ok: false, reason: 'changed'};
      if (!councilOpen(state)) return {ok: false, reason: 'locked'};
      const previous = state.councilMatch;
      if (previous && previous.score >= score && previous.ends.includes(end)) return {ok: true, unchanged: true};
      const councilMatch = {
        score: Math.max(score, previous?.score ?? 0),
        ends: [...new Set([...(previous?.ends ?? []), end])]
      };
      const saved = writeState({...state, councilMatch}, loaded.raw, false, false, expectedGen);
      return saved.ok ? saved : {...saved, reason: saved.changed ? 'changed' : 'storage'};
    });
  }
  function wardrobeLevel(state,id,level){
    if(id==='takuya'&&!encoreFound(state)||window.Festival&&!Festival.unlocked(state,id))return 0;
    if(!entranceGoals[id])return level;
    return storyClear(state,id)||entranceTotal(state)>=entranceGoals[id]?Math.max(level,WARDROBE_LEVELS[id].hair[0]):0;
  }
  // Stable save IDs. The original two hoodies stay at the front of the closet.
  const outfitGoals=[
    '正解1',
    '正解5','星2','物語1','入試5',
    '正解10','星3','正解25','入試10','物語2','正解50','星6','入試15','物語3','星9',
    '正解30','入試3','星5','物語4','物語5','正解80','入試25','星12','正解120','物語6',
    '正解15','入試50','星8','正解75','物語7','正解100',
    '星18','物語10','入試150','星21','正解300','物語12','入試200','正解500',
    // Quiz prizes, seasonal collection and hobbies.
    '完走1','連続3','完走5','連続8',
    '勉強2','勉強6','勉強12','勉強20','勉強35','勉強55','勉強90','勉強150',
    '連続5','完走3','勉強8','完走10','勉強45','勉強70','勉強25','勉強250',
    // Sport, school uniforms, alternative fashion and band costumes.
    '勉強4','完走2','勉強18','連続6','勉強32','完走8','勉強65','星11','勉強125','完走16',
    '勉強3','完走4','勉強15','星7','勉強28','連続7','勉強50','完走12','勉強110','星20',
    '勉強10','完走6','勉強22','星10','勉強38','完走14','勉強80','星16','勉強135','完走22',
    '勉強14','完走7','勉強27','星13','勉強48','完走15','勉強95','星19','勉強175','完走25',
    // Technopop, street and Ura-Harajuku.
    '勉強16','完走11','勉強60','星22','勉強200',
    '勉強7','完走9','勉強40','星14','勉強85',
    '勉強24','完走13','勉強75','星17','勉強160',
    '勉強5','連続4','勉強19','完走18','勉強42','星15','勉強100','完走20','勉強180','勉強300',
    '完走2','勉強11','星6','連続6','勉強33','完走9','勉強66','星18','勉強140','完走30',
    // Photo collections. The same design is shared by both body types.
    '勉強9','連続5','完走4','勉強23','星8','勉強36','完走8','勉強53','星16','勉強99',
    '勉強13','星4','勉強29','完走6','勉強46','完走10','連続7','勉強82','星21','勉強165',
    '勉強6','完走3','連続3','勉強21','星5','勉強44','完走12','勉強71','星12','勉強115',
    '勉強10','完走5','連続6','勉強26','星7','勉強51','完走11','勉強87','星17','勉強130',
    '完走1','勉強17','星9','連続5','勉強37','完走7','勉強48','星14','勉強90','完走16'
  ];
  const outfitChoices=Object.freeze([0,10,...Array.from({length:9},(_,i)=>i+1),...outfitGoals.map((_,i)=>i+11),
    ...Array.from({length:window.Festival?31:0},(_,i)=>195+i)]);
  const sharedDyes={kon:'正解2',ao:'入試2',murasaki:'物語1',kiiro:'正解40',kuro:'星4',sakura:'正解60',
    mint:'完走1',coral:'連続4',ice:'勉強30'};
  const dyeGoals={
    hoodie:{...sharedDyes,midori:'正解3',aka:'星1'},
    pants:{...sharedDyes,chairo:'入試1',aka:'物語2'}
  };
  const goalLabels={
    Lv:['勉強レベル','段階','「勉強」で正解したり、セットを最後まで終えたりして経験値を集めよう。'],
    正解:['累計正解','問','「勉強」と「高校入試」の正解を合計。解き直しは含みません。コインを使っても減りません。'],
    勉強:['勉強で正解','問','ホームの「勉強」から好きな教科を選ぼう。全教科の正解を合計します。高校入試と解き直しは対象外です。'],
    星:['獲得した星','個','各パックの最高評価を合計。完走で星1個、正解率70%以上で2個、90%以上で3個です。'],
    物語:['物語をクリア','巻','ひだまり学園の物語で20問中11問以上正解しよう。同じ巻は1回だけ数えます。'],
    入試:['高校入試で正解','問','「高校入試」で好きな教科に挑戦しよう。解き直しを除く正解数の合計です。'],
    完走:['クイズを完走','セット','「勉強」か「高校入試」で最後まで答えて結果を保存しよう。同じパックの再挑戦も数えます。'],
    連続:['クイズで連続正解','問','「勉強」か「高校入試」で、1セット内の最高コンボに挑戦。最後まで答えて記録を残そう。']
  };
  // Read the existing counters so old saves earn the same prizes. A quiz
  // completion and its combo are counted only when the run record is saved.
  function clothingCounter(state){
    const totals={Lv:levelFromExperience(sanitizeExperienceTotal(state.experienceTotal))};
    function value(key){
      if(key in totals)return totals[key];
      if(key==='完走'||key==='連続'){
        totals.完走=totals.連続=0;
        for(const row of Object.values(state.records||{})){
          if(!campusCount(row?.completions))continue;
          totals.完走+=row.completions;
          totals.連続=Math.max(totals.連続,campusCount(row.peakCombo),campusCount(row.best?.maxCombo),campusCount(row.latest?.maxCombo));
        }
        return totals[key];
      }
      return totals[key]=key==='星'?earnedStars(state):key==='入試'?entranceTotal(state):
        key==='物語'?storyRoster.filter(id=>storyClear(state,id)).length:
        key==='勉強'?Math.max(0,value('正解')-value('入試')):
        state.campus?.total===undefined?oldCorrectTotal(state):campusCount(state.campus.total);
    }
    return value;
  }
  // Snapshot only the outfit saved on each character before the balance change.
  // Do this before readWardrobe filters selections against the new thresholds.
  function carryOutfits(state){
    const worn={};
    for(const id of Object.keys(WARDROBE_LEVELS)){
      const i=state.wardrobe?.[id]?.outfit;
      if(i&&outfitChoices.includes(i))worn[id]=i;
    }
    return worn;
  }
  function outfitTarget(key,n){
    if(key==='Lv')return n+(n<10?1:2);
    if(key==='連続')return n+(n<6?1:2);
    if(key==='物語')return n+1;
    if(key==='星')return Math.ceil(n*1.25);
    return Math.ceil(n*13/10);
  }
  function clothingGoals(state={}){
    const value=clothingCounter(state);
    function describe(code,id,i){
      const [,key,n]=code.match(/^(\D+)(\d+)$/);
      const [label,unit,info]=goalLabels[key],now=value(key);
      const previous=Number(n);
      const target=id?outfitTarget(key,previous):previous;
      const kept=!!id&&state.outfitCarry?.[id]===i&&now>=previous&&now<target;
      const hint=kept?'更新時に着ていたので、このキャラは引き続き着られます。':info;
      return {key,label,unit,hint,now,target:kept?previous:target,remaining:kept?0:Math.max(0,target-now),kept};
    }
    return (id,kind,i)=>{
      if(kind==='outfit'){
        if(i>=195)return [Festival.goal(state,i)];
        if(i>=11)return [describe(outfitGoals[i-11],id,i)];
        return i===0?[]:[describe('Lv'+originalOutfitLevel(WARDROBE_LEVELS[id].hair[0],id==='girl',i),id,i)];
      }
      if(i==='natural')return [];
      const n=(kind==='hoodie'?HOODIE_UNLOCK_LEVEL:PANTS_UNLOCK_LEVEL)[i];
      const goal=dyeGoals[kind][i];
      return [describe('Lv'+n),...(goal?[describe(goal)]:[])];
    };
  }
  function clothingLocks(state){
    const goals=clothingGoals(state);
    return (id,kind,i)=>{
      const rows=goals(id,kind,i);
      if(rows.some(r=>!r.remaining))return '';
      return rows.map(r=>r.key==='Lv'?'Lv.'+r.target:r.key+' '+r.target+r.unit).join(' または ');
    };
  }
  // The journal's existing run/sequence checks guard both the study record
  // and these rewards. A restored backup carries the balance and room with it.
  const bondTargets = Object.freeze({visit:6, card:12});
  const campusCount = n => Number.isSafeInteger(n) && n >= 0 ? Math.min(n, MAX_COUNT) : 0;
  function oldCorrectTotal(state) {
    // These are overlapping accounts of the same work, not separate awards.
    let items=0, daily=0;
    for (const row of Object.values(state.itemProgress || {})) items+=campusCount(row?.correct ?? row?.clean);
    for (const packs of Object.values(state.daily || {}))
      for (const row of Object.values(packs || {})) daily+=campusCount(row?.correct);
    return Math.min(MAX_COUNT, Math.max(items, daily, entranceTotal(state)));
  }
  function campusState(state) {
    const data=state.campus || {};
    const total=data.total===undefined ? oldCorrectTotal(state) : campusCount(data.total);
    const bonds={},guests={},visitDays={},equipped={};
    for (const id of roomRoster(state)) {
      const points=campusCount(data.bonds?.[id]);
      if (points) bonds[id]=points;
      if(realDay(data.visitDays?.[id]))visitDays[id]=data.visitDays[id];
      const friend=data.guests?.[id];
      if (friend==='none' || (isWardrobeCharacter(friend) && friend!==id)) guests[id]=friend;
    }
    const owned=[];
    for (const item of window.CampusShop?.items || []) {
      if (!Array.isArray(data.owned) || !data.owned.includes(item.id)) continue;
      owned.push(item.id);
      if (data.equipped?.[item.slot]===item.id) equipped[item.slot]=item.id;
    }
    return {total, spent:Math.min(total,campusCount(data.spent)), bonds, guests, visitDays, owned, equipped,
      ...(encoreFound(state)?{encore:true}:{})};
  }
  function campusUnlocked(state,id) {
    const level=levelFromExperience(sanitizeExperienceTotal(state.experienceTotal));
    return isWardrobeCharacter(id) && wardrobeLevel(state,id,level)>=WARDROBE_LEVELS[id].hair[0];
  }
  function campusView(state) {
    const data=campusState(state);
    const id=state.wardrobe?.character && campusUnlocked(state,state.wardrobe.character) ? state.wardrobe.character : 'cat';
    const bond=data.bonds[id]||0;
    const visitors=roomRoster(state).filter(who=>who!==id && campusUnlocked(state,who));
    const favorite={cat:'leo',leo:'cat',girl:'luna',luna:'girl'}[id];
    const choice=data.guests[id];
    const match=(window.RoomLife?.pairs||[]).find(p=>p.first===id&&visitors.includes(p.second)||p.second===id&&visitors.includes(p.first));
    const automatic=visitors.includes(favorite)?favorite:match?(match.first===id?match.second:match.first):visitors[0];
    // A saved name (including older saves) is only a suggestion until today's reply.
    const eligible=bond>=bondTargets.visit && visitors.length>0;
    const replied=data.visitDays[id]===localDate();
    const guest=eligible&&replied&&visitors.includes(choice)?choice:null;
    const invitation=eligible&&!replied?(visitors.includes(choice)?choice:automatic):null;
    return {...data,id,bond,visitors,guest,invitation,coins:data.total-data.spent};
  }
  function campusEarn(next, previous, who, answers, completed) {
    const data=campusState(previous);
    const id=campusUnlocked(previous,who)?who:campusView(previous).id;
    data.total=grow(data.total,answers);
    data.bonds[id]=grow(data.bonds[id]||0,answers+(completed?2:0));
    next.campus=data;
  }
  function afterSchool(kind,value,generation=window.StudyProgress.currentGen()){
    return withWriteLock(()=>{
      const loaded=readRecovering();
      if(loaded.archiveFailed||generation!==genOf(loaded.state))return {ok:false,reason:'changed'};
      const update=Festival.act(loaded.state,kind,value);
      if(!update)return {ok:false,reason:'locked'};
      const saved=writeState({...loaded.state,club:update.club},loaded.raw,false,false,generation);
      return {ok:saved.ok,message:saved.ok?update.message:''};
    });
  }
  function campusAction(action,id,owner,generation=window.StudyProgress.currentGen()) {
    return withWriteLock(()=>{
      const loaded=readRecovering(),state=loaded.state;
      if (loaded.archiveFailed) return {ok:false,reason:'storage'};
      if (generation!==genOf(state)) return {ok:false,reason:'changed'};
      const view=campusView(state),data=campusState(state);
      if (action==='encore') {
        if (!liveRock(id)||!campusUnlocked(state,owner)||clothingLocks(state)(owner,'outfit',id))
          return {ok:false,reason:'locked'};
        if (data.encore) return {ok:true,unchanged:true};
        data.encore=true;
      } else if (action==='visit'||action==='acceptVisit'||action==='declineVisit') {
        if ((owner!==undefined&&owner!==view.id)||
            (action!=='visit'&&(!view.invitation||id!==view.invitation)))
          return {ok:false,reason:'changed'};
        if (view.bond<bondTargets.visit || (id!=='none' && !view.visitors.includes(id)))
          return {ok:false,reason:'locked'};
        data.guests[view.id]=action==='declineVisit'?'none':id;
        data.visitDays[view.id]=localDate();
      } else {
        const item=window.CampusShop.items.find(item=>item.id===id);
        if (!item) return {ok:false,reason:'invalid'};
        if (action==='buy') {
          if (data.owned.includes(id)) return {ok:false,reason:'owned'};
          if (view.coins<item.price) return {ok:false,reason:'coins'};
          data.owned.push(id);
          data.spent+=item.price;
          data.equipped[item.slot]=id;
        } else if (action==='equip' && data.owned.includes(id)) {
          data.equipped[item.slot]=id;
        } else if (action==='remove' && data.equipped[item.slot]===id) {
          delete data.equipped[item.slot];
        } else return {ok:false,reason:'locked'};
      }
      const saved=writeState({...state,campus:data},loaded.raw,false,false,generation);
      return saved.ok?saved:{ok:false,reason:saved.changed?'changed':'storage'};
    });
  }
  function packStars(packId,state){
    const allPacks=packId===null,result=new Map();
    if(!state?.records||(!allPacks&&typeof packId!=='string'))return allPacks?result:0;
    let stars=0;
    for(const row of Object.values(state.records)){
      if(!row||typeof row.packId!=='string'||(!allPacks&&row.packId!==packId)||!Number.isSafeInteger(row.completions)||row.completions<1)continue;
      let rowStars=1;
      const best=row.best;
      if(best&&Number.isSafeInteger(best.answered)&&best.answered>0&&Number.isSafeInteger(best.correctCount)&&best.correctCount>=0){
        if(best.correctCount*10>=best.answered*9)rowStars=3;
        else if(best.correctCount*10>=best.answered*7)rowStars=2;
      }
      if(allPacks)result.set(row.packId,Math.max(result.get(row.packId)||0,rowStars));
      else stars=Math.max(stars,rowStars);
    }
    return allPacks?result:stars;
  }
  function earnedStars(state){
    let total=0;
    for(const n of packStars(null,state).values())total+=n;
    return total;
  }
  function readWardrobe(state) {
    const locked=clothingLocks(state);
    const stored = state?.wardrobe;
    const level = levelFromExperience(sanitizeExperienceTotal(state?.experienceTotal));
    const legacy = state?.roomLook;
    const legacyGirl = isValidRoomLook(legacy) && legacy !== DEFAULT_ROOM_LOOK && level >= ROOM_LOOK_LEVEL[legacy];
    const requestedCharacter = stored?.character;
    const character = isWardrobeCharacter(requestedCharacter) && wardrobeLevel(state,requestedCharacter,level) >= WARDROBE_LEVELS[requestedCharacter].hair[0]
      ? requestedCharacter
      : !stored && legacyGirl && level >= WARDROBE_LEVELS.girl.hair[0] ? 'girl' : 'cat';
    const unlockedIndex = (id,index, levels) => validWardrobeIndex(index, levels) && wardrobeLevel(state,id,level) >= levels[index] ? index : 0;
    function readCloth(kind,id,levels,original){
      const legacyColor=id==='cat'?state?.[kind+'Color']:null;
      const chosen=stored?.[id]?.[kind]??(legacyColor!==original?legacyColor:null);
      return Object.hasOwn(levels,chosen)&&!locked(id,kind,chosen)?chosen:'natural';
    }
    // Sol's accessory predates the wardrobe. Keep his original save key.
    let stars;
    function accessoryFor(id){
      const item=id==='cat'?readAccessory(state):stored?.[id]?.accessory;
      if(!isValidAccessoryId(item)||item==='none')return 'none';
      stars??=earnedStars(state);
      return stars>=ACCESSORY_UNLOCK_STARS[item]?item:'none';
    }
    function furFor(pick){
      const fur=validWardrobeIndex(pick?.fur,furLevels)&&level>=furLevels[pick.fur]?pick.fur:0;
      return {fur,furCharm:fur&&validWardrobeIndex(pick.furCharm,furCharms)?pick.furCharm:0};
    }
    const readPick = id => ({
      accessory: accessoryFor(id),
      hoodie: readCloth('hoodie',id,HOODIE_UNLOCK_LEVEL,'chaiiro'),
      pants: readCloth('pants',id,PANTS_UNLOCK_LEVEL,'midori'),
      ...furFor(stored?.[id]),
      extra:window.Boutique?.sanitize(state,id,stored?.[id]?.extra)||{},
      evolution:window.Festival?.evolution(state,id,stored?.[id]?.outfit||0)||0,
      hair: unlockedIndex(id,stored?.[id]?.hair, WARDROBE_LEVELS[id].hair),
      outfit: outfitChoices.includes(stored?.[id]?.outfit)&&!locked(id,'outfit',stored[id].outfit)?stored[id].outfit:0,
      color: unlockedIndex(id,stored?.[id]?.color, WARDROBE_LEVELS[id].color)
    });
    return {character,...Object.fromEntries(roomRoster(state).filter(isWardrobeCharacter).map(id => [id,readPick(id)]))};
  }
  function roomLookForWardrobe(wardrobe) {
    if (wardrobe.character === 'cat') return 'cat';
    return wardrobe[wardrobe.character].outfit === 1 ? 'sakura' : 'lilac';
  }
  function validSavedWardrobe(wardrobe) {
    if (!isObject(wardrobe) || !isWardrobeCharacter(wardrobe.character)) return false;
    if (!validWardrobePick('cat', wardrobe.cat?.hair, wardrobe.cat?.outfit, wardrobe.cat?.color) ||
        !validWardrobePick('girl', wardrobe.girl?.hair, wardrobe.girl?.outfit, wardrobe.girl?.color)) return false;
    return Object.keys(WARDROBE_LEVELS).every(id => ['cat','girl'].includes(id) || wardrobe[id] === undefined ||
      validWardrobePick(id, wardrobe[id]?.hair, wardrobe[id]?.outfit, wardrobe[id]?.color));
  }
  function readRoomLook(state) {
    return roomLookForWardrobe(readWardrobe(state));
  }
  const QUIZ_STAGE_IDS = new Set(['hall', 'studio']);
  const DEFAULT_QUIZ_STAGE = 'hall';
  const QUIZ_STAGE_UNLOCK_LEVEL = 6;
  function isValidQuizStageId(id) {
    return typeof id === 'string' && QUIZ_STAGE_IDS.has(id);
  }
  function quizStageUnlockLevel(id) {
    if (id === 'studio') return QUIZ_STAGE_UNLOCK_LEVEL;
    return 1;
  }
  function sanitizeQuizStage(value, experienceTotal) {
    const level = levelFromExperience(sanitizeExperienceTotal(experienceTotal));
    let id = isValidQuizStageId(value) ? value : DEFAULT_QUIZ_STAGE;
    if (level < quizStageUnlockLevel(id)) id = DEFAULT_QUIZ_STAGE;
    return id;
  }
  function readQuizStage(state) {
    return sanitizeQuizStage(state && state.quizStage, state && state.experienceTotal);
  }
  const ACCESSORY_IDS = new Set(['none', 'scarf', 'ribbon', 'star-badge', 'flower']);
  const DEFAULT_ACCESSORY = 'none';
  const ACCESSORY_UNLOCK_STARS = Object.freeze({none: 0, scarf: 3, ribbon: 8, 'star-badge': 15, flower: 25});
  function isValidAccessoryId(id) { return typeof id === 'string' && ACCESSORY_IDS.has(id); }
  function readAccessory(state) { return isValidAccessoryId(state && state.accessory) ? state.accessory : DEFAULT_ACCESSORY; }
  const LEGACY_XP_BACKFILL_CAP = 5000;
  function hoodieUnlockLevel(id) {
    return Object.prototype.hasOwnProperty.call(HOODIE_UNLOCK_LEVEL, id) ? HOODIE_UNLOCK_LEVEL[id] : 1;
  }
  function isValidHoodieColorId(id) {
    return typeof id === 'string' && HOODIE_COLOR_IDS.has(id);
  }
  function sanitizeHoodieColor(value, experienceTotal) {
    const level = levelFromExperience(sanitizeExperienceTotal(experienceTotal));
    let id = isValidHoodieColorId(value) ? value : DEFAULT_HOODIE_COLOR;
    if (level < hoodieUnlockLevel(id)) id = DEFAULT_HOODIE_COLOR;
    return id;
  }
  function readHoodieColor(state) {
    return sanitizeHoodieColor(state && state.hoodieColor, state && state.experienceTotal);
  }
  function isValidPantsColorId(id) { return typeof id === 'string' && PANTS_COLOR_IDS.has(id); }
  function pantsUnlockLevel(id) { return Object.prototype.hasOwnProperty.call(PANTS_UNLOCK_LEVEL, id) ? PANTS_UNLOCK_LEVEL[id] : 1; }
  function sanitizePantsColor(value, experienceTotal) {
    const level = levelFromExperience(sanitizeExperienceTotal(experienceTotal));
    let id = isValidPantsColorId(value) ? value : DEFAULT_PANTS_COLOR;
    if (level < pantsUnlockLevel(id)) id = DEFAULT_PANTS_COLOR;
    return id;
  }
  function readPantsColor(state) { return sanitizePantsColor(state && state.pantsColor, state && state.experienceTotal); }
  const xpCostLevelUp = level => 20 + 10 * (level - 1);
  function totalXpForLevel(level) {
    if (!Number.isSafeInteger(level) || level <= 1) return 0;
    let sum = 0;
    for (let n = 1; n < level; n++) sum += xpCostLevelUp(n);
    return sum;
  }
  function levelFromExperience(total) {
    const xp = Number.isSafeInteger(total) && total >= 0 ? total : 0;
    let level = 1;
    while (xp >= totalXpForLevel(level + 1)) level++;
    return level;
  }
  function experienceLevelView(total) {
    const safe = Number.isSafeInteger(total) && total >= 0 ? total : 0;
    const level = levelFromExperience(safe);
    const floor = totalXpForLevel(level);
    const next = totalXpForLevel(level + 1);
    return {level, total: safe, inLevel: safe - floor, toNext: next - floor, remaining: Math.max(0, next - safe)};
  }
  function sanitizeExperienceTotal(value) {
    return Number.isSafeInteger(value) && value >= 0 && value <= MAX_COUNT ? value : 0;
  }
  function addExperience(state, amount) {
    if (!Number.isSafeInteger(amount) || amount <= 0) return 0;
    const previous = sanitizeExperienceTotal(state.experienceTotal);
    const next = grow(previous, amount);
    state.experienceTotal = next;
    return next - previous;
  }
  function xpFromAttempt(attempt) {
    if (!attempt.correct || attempt.timeout === true) return 0;
    let amount = XP_RULES.CORRECT;
    if (attempt.review === true) amount += XP_RULES.REVIEW_BONUS;
    return amount;
  }
  function growDailyField(row, field, by) {
    const base = Number.isSafeInteger(row[field]) ? row[field] : 0;
    return {...row, [field]: grow(base, by)};
  }
  function addDailyExperience(state, day, packId, amount, extras = {}) {
    if (!realDay(day) || typeof packId !== 'string' || !packId || !Number.isSafeInteger(amount) || amount <= 0) return;
    const today = localDate(), oldest = addDays(today, -399);
    if (day > today) day = today;
    if (day < oldest) return;
    const rows = {...(state.daily[day] || {})};
    let totals = rows[packId] || {answered: 0, correct: 0, studyMs: 0};
    totals = growDailyField(totals, 'xp', amount);
    if (extras.nonRetryCorrect) totals = growDailyField(totals, 'nonRetryCorrect', extras.nonRetryCorrect);
    if (extras.spacedCorrect) totals = growDailyField(totals, 'spacedCorrect', extras.spacedCorrect);
    rows[packId] = totals;
    state.daily[day] = rows;
  }
  function sumTodayStudy(state, day) {
    const packs = isObject(state.daily) ? state.daily[day] : null;
    const totals = {answered: 0, correct: 0, xp: 0, nonRetryCorrect: 0, spacedCorrect: 0};
    if (!packs) return totals;
    for (const row of Object.values(packs)) {
      if (!isObject(row)) continue;
      if (Number.isSafeInteger(row.answered)) totals.answered += row.answered;
      if (Number.isSafeInteger(row.correct)) totals.correct += row.correct;
      if (Number.isSafeInteger(row.xp)) totals.xp += row.xp;
      if (Number.isSafeInteger(row.nonRetryCorrect)) totals.nonRetryCorrect += row.nonRetryCorrect;
      if (Number.isSafeInteger(row.spacedCorrect)) totals.spacedCorrect += row.spacedCorrect;
    }
    return totals;
  }
  function countDailyMissionUnits(state, day) {
    if (!realDay(day)) return 0;
    const packs = isObject(state.daily) ? state.daily[day] : null;
    if (!packs) return 0;
    let sum = 0;
    for (const row of Object.values(packs)) {
      if (isObject(row) && Number.isSafeInteger(row.songs) && row.songs > 0) sum += row.songs;
    }
    return sum;
  }
  function missionDailyRow(state, day) {
    if (!realDay(day) || !isObject(state.missionDaily)) return null;
    const row = state.missionDaily[day];
    return isObject(row) ? row : null;
  }
  function isMissionBonusGranted(state, day) {
    return missionDailyRow(state, day)?.bonusGranted === true;
  }
  function missionProgressView(state, day = localDate()) {
    const safeDay = realDay(day) ? day : localDate();
    const current = countDailyMissionUnits(state, safeDay);
    const goal = DAILY_MISSION.count;
    const achieved = current >= goal;
    const unitLabel = DAILY_MISSION.unit === 'songs' ? 'セット' : '問';
    return {
      day: safeDay,
      unit: DAILY_MISSION.unit,
      unitLabel,
      goal,
      current: Math.min(current, goal),
      rawCurrent: current,
      achieved,
      bonusXp: missionDailyRow(state, safeDay)?.xpAdded || 0,
      bonusGranted: isMissionBonusGranted(state, safeDay)
    };
  }
  function growDailySongs(state, day, packId) {
    if (!realDay(day) || typeof packId !== 'string' || !packId) return;
    const today = localDate(), oldest = addDays(today, -399);
    if (day > today) day = today;
    if (day < oldest) return;
    const rows = {...(state.daily[day] || {})};
    let totals = rows[packId] || {answered: 0, correct: 0, studyMs: 0};
    totals = growDailyField(totals, 'songs', 1);
    rows[packId] = totals;
    state.daily[day] = rows;
  }
  function markMissionBonusGranted(state, day) {
    if (!realDay(day)) return;
    const missionDaily = {...(isObject(state.missionDaily) ? state.missionDaily : {})};
    missionDaily[day] = {...(missionDaily[day] || {}), bonusGranted: true};
    state.missionDaily = missionDaily;
  }
  function tryGrantMissionDailyBonus(state, day, packId) {
    const view = missionProgressView(state, day);
    if (!view.achieved || view.bonusGranted) return {xpAdded: 0, newlyGranted: false};
    // An exam can finish the mission, but study XP belongs to a completed study set.
    // With only exams played, leave the bonus available for today's first study set.
    const studyPack = packId && !packId.includes('nyushi_') ? packId
      : Object.keys(state.daily?.[day] || {}).find(id => !id.includes('nyushi_') && state.daily[day][id]?.songs > 0);
    if (!studyPack) return {xpAdded: 0, newlyGranted: false};
    markMissionBonusGranted(state, day);
    const xpAdded = addExperience(state, XP_RULES.MISSION_DAILY_BONUS);
    if (realDay(day)) state.missionDaily[day].xpAdded = xpAdded;
    if (xpAdded) addDailyExperience(state, day, studyPack, xpAdded);
    return {xpAdded, newlyGranted: true};
  }
  function packItemIdPrefix(packMeta) {
    if (!packMeta || typeof packMeta !== 'object') return '';
    if (typeof packMeta.itemPrefix === 'string' && packMeta.itemPrefix) return packMeta.itemPrefix;
    if (typeof packMeta.file === 'string' && packMeta.file) {
      const base = packMeta.file.replace(/\.json$/i, '').replace(/^.*\//, '');
      return base ? `${base}-` : '';
    }
    return '';
  }
  function resolvePackIdForItem(itemId, packMetas) {
    if (typeof itemId !== 'string' || !itemId || !Array.isArray(packMetas)) return '';
    if (itemId.startsWith('word:')) return 'study.en.spelling';
    if (itemId.startsWith('math100:')) return 'study.math100';
    for (const meta of packMetas) {
      const prefix = packItemIdPrefix(meta);
      if (prefix && itemId.startsWith(prefix)) return meta.id;
    }
    return '';
  }
  function hasPlayHistory(state) {
    if (!isObject(state)) return false;
    if (isObject(state.packProgress) && Object.values(state.packProgress).some(row => isObject(row) && Number.isSafeInteger(row.plays) && row.plays > 0)) return true;
    if (isObject(state.itemProgress) && Object.keys(state.itemProgress).length > 0) return true;
    if (isObject(state.daily) && Object.values(state.daily).some(packs => isObject(packs) && Object.values(packs).some(row => isObject(row) && Number.isSafeInteger(row.answered) && row.answered > 0))) return true;
    return false;
  }
  function buildMissionSuggestions(state, packMetas, today = localDate()) {
    const safeToday = realDay(today) ? today : localDate();
    const packs = Array.isArray(packMetas) ? packMetas.filter(row => row && typeof row.id === 'string' && row.id) : [];
    const titleOf = id => packs.find(row => row.id === id)?.title || id;
    if (!hasPlayHistory(state)) {
      const starter = packs.find(row => row.id === 'study.content.kiso_sugaku_seifu') || packs.find(row => !String(row.id).includes('proverb')) || packs[0];
      if (!starter) return [];
      return [{kind: 'first', packId: starter.id, label: 'はじめての パック', title: starter.title || starter.id}];
    }
    const dueByPack = Object.create(null), wrongByPack = Object.create(null);
    for (const [itemId, raw] of Object.entries(isObject(state.itemProgress) ? state.itemProgress : {})) {
      if (!isObject(raw)) continue;
      const packId = resolvePackIdForItem(itemId, packs);
      if (!packId) continue;
      if (typeof raw.nextReviewDate === 'string' && raw.nextReviewDate <= safeToday) {
        dueByPack[packId] = (dueByPack[packId] || 0) + 1;
      }
      const wrong = Number.isSafeInteger(raw.wrong) ? raw.wrong : 0;
      if (wrong > 0) wrongByPack[packId] = (wrongByPack[packId] || 0) + wrong;
    }
    const lastPlayed = Object.create(null);
    for (const row of Object.values(isObject(state.records) ? state.records : {})) {
      if (!isObject(row) || typeof row.packId !== 'string' || !row.packId) continue;
      const stamp = Date.parse(row.lastPlayedAt || '');
      if (!Number.isFinite(stamp)) continue;
      if (!lastPlayed[row.packId] || stamp > lastPlayed[row.packId]) lastPlayed[row.packId] = stamp;
    }
    const pickTop = (map, label, kind) => {
      const entries = Object.entries(map).filter(([packId]) => packs.some(row => row.id === packId));
      if (!entries.length) return null;
      entries.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      const packId = entries[0][0];
      return {kind, packId, label, title: titleOf(packId), score: entries[0][1]};
    };
    const ordered = [];
    const used = new Set();
    const pushUnique = row => {
      if (!row || used.has(row.packId)) return;
      used.add(row.packId);
      ordered.push(row);
    };
    pushUnique(pickTop(dueByPack, 'ふくしゅう', 'review'));
    pushUnique(pickTop(wrongByPack, 'にがて', 'weak'));
    const continueEntries = Object.entries(lastPlayed).filter(([packId]) => packs.some(row => row.id === packId));
    continueEntries.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    if (continueEntries.length) {
      const packId = continueEntries[0][0];
      pushUnique({kind: 'continue', packId, label: 'つづき', title: titleOf(packId)});
    }
    if (!ordered.length) {
      const starter = packs.find(row => row.id === 'study.content.kiso_sugaku_seifu') || packs[0];
      if (starter) ordered.push({kind: 'first', packId: starter.id, label: 'はじめての パック', title: starter.title || starter.id});
    }
    return ordered.slice(0, 3);
  }
  function rawHasNumericExperienceTotal(raw) {
    return typeof raw === 'string' && /"experienceTotal"\s*:\s*-?\d/.test(raw);
  }

  function applyLegacyXpBackfill(state, rawLacksExperienceTotal) {
    const legacy = isObject(state.legacy) ? state.legacy : {};
    if (legacy.xpBackfillDone === true) return;
    if (rawLacksExperienceTotal) {
      let sum = 0;
      for (const row of Object.values(isObject(state.itemProgress) ? state.itemProgress : {})) {
        if (Number.isSafeInteger(row.correct) && row.correct > 0) sum += row.correct;
      }
      if (sum > LEGACY_XP_BACKFILL_CAP) sum = LEGACY_XP_BACKFILL_CAP;
      if (sum > 0) addExperience(state, sum);
    }
    state.legacy = {...legacy, xpBackfillDone: true};
  }
  // GR8 r2: `state.gen` changes on every import and every undo of an import. A song, a name screen or an undo that started under
  // another generation is refused, so it cannot land on records that another tab swapped in meanwhile.
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)), v => v.toString(16).padStart(2, '0')).join(''));
  const genOf = state => (typeof state?.gen === 'string' ? state.gen : '');
  // r3: a short fingerprint of a saved text (two FNV-1a hashes and the length), used to recognise an import backup again.
  function textId(text) {
    let a = 0x811c9dc5, b = 0x01000193 ^ text.length;
    for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x5bd1e995) ^ (b >>> 15); }
    return `${(a >>> 0).toString(16)}-${(b >>> 0).toString(16)}-${text.length.toString(16)}`;
  }
  let cachedRaw = Symbol('unset'), cachedParse = null, fallbackWriteQueue = Promise.resolve();
  function withWriteLock(task) {
    if (typeof navigator !== 'undefined' && navigator.locks && typeof navigator.locks.request === 'function') {
      return navigator.locks.request(STORAGE_KEY, {mode: 'exclusive'}, task);
    }
    const next = fallbackWriteQueue.then(task, task);
    fallbackWriteQueue = next.then(() => undefined, () => undefined);
    return next;
  }
  const MAX_PACK_CHECKS = 32;

  const emptyState = () => ({
    version: 1,
    experienceTotal: 0,
    hoodieColor: DEFAULT_HOODIE_COLOR,
    pantsColor: DEFAULT_PANTS_COLOR,
    roomLook: DEFAULT_ROOM_LOOK,
    outfitCarry: {},
    wardrobe: readWardrobe(),
    quizStage: DEFAULT_QUIZ_STAGE,
    accessory: DEFAULT_ACCESSORY,
    records: {},
    packProgress: {},
    packChecks: {},
    itemProgress: {},
    daily: {},
    encyclopedia: {},
    badges: [],
    legacy: {migrationSources: {}, rhythmBestRecords: {}, orphanIds: [], quarantine: {}, xpBackfillDone: true}
  });

  function sanitizePackChecks(packChecks) {
    if (!isObject(packChecks)) return {};
    const next = {};
    for (const [packId, ids] of Object.entries(packChecks)) {
      if (typeof packId !== 'string' || !packId || !Array.isArray(ids)) continue;
      const seen = new Set();
      const list = [];
      for (const id of ids) {
        if (typeof id !== 'string' || !id || seen.has(id)) continue;
        seen.add(id);
        list.push(id);
        if (list.length >= MAX_PACK_CHECKS) break;
      }
      if (list.length) next[packId] = list;
    }
    return next;
  }

  function mergePackCheckIds(packChecks, packId, itemIds) {
    const base = sanitizePackChecks(packChecks);
    if (typeof packId !== 'string' || !packId || !Array.isArray(itemIds) || !itemIds.length) return base;
    const prev = Array.isArray(base[packId]) ? base[packId] : [];
    const seen = new Set(prev);
    const list = [...prev];
    for (const id of itemIds) {
      if (typeof id !== 'string' || !id || seen.has(id)) continue;
      seen.add(id);
      list.push(id);
      if (list.length >= MAX_PACK_CHECKS) break;
    }
    if (!list.length) {
      const {[packId]: _, ...rest} = base;
      return rest;
    }
    return {...base, [packId]: list};
  }

  function removePackCheckId(packChecks, packId, itemId) {
    const base = sanitizePackChecks(packChecks);
    if (typeof packId !== 'string' || !packId || typeof itemId !== 'string' || !itemId) return base;
    const prev = Array.isArray(base[packId]) ? base[packId] : [];
    const list = prev.filter(id => id !== itemId);
    if (!list.length) {
      const {[packId]: _, ...rest} = base;
      return rest;
    }
    return {...base, [packId]: list};
  }

  function isObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function entriesMatch(value, predicate) {
    return isObject(value) && Object.entries(value).every(([key, item]) => typeof key === 'string' && predicate(item));
  }

  function requiredIntegerTokensMatch(raw, state) {
    const tokens = new Map();
    let index = 0;
    const whitespace = () => { while (/\s/.test(raw[index] || '')) index++; };
    const stringValue = () => {
      const start = index++;
      while (index < raw.length) {
        if (raw[index] === '\\') { index += 2; continue; }
        if (raw[index++] === '"') break;
      }
      return JSON.parse(raw.slice(start, index));
    };
    const scan = path => {
      whitespace();
      if (raw[index] === '{') {
        index++; whitespace();
        while (raw[index] !== '}') {
          whitespace(); const key = stringValue(); whitespace(); index++; scan([...path, key]); whitespace();
          if (raw[index] !== ',') break;
          index++;
        }
        index++; return;
      }
      if (raw[index] === '[') {
        index++; whitespace(); let item = 0;
        while (raw[index] !== ']') {
          scan([...path, item++]); whitespace();
          if (raw[index] !== ',') break;
          index++;
        }
        index++; return;
      }
      if (raw[index] === '"') { stringValue(); return; }
      const start = index;
      while (index < raw.length && !/[\s,\]}]/.test(raw[index])) index++;
      if (start !== index && !['true', 'false', 'null'].includes(raw.slice(start, index))) {
        tokens.set(JSON.stringify(path), raw.slice(start, index));
      }
    };
    try { scan([]); } catch (_) { return false; }
    const isIntegerToken = path => {
      const token = tokens.get(JSON.stringify(path));
      return token === undefined || /^-?(?:0|[1-9]\d*)$/.test(token);
    };
    if (state.version !== null && Object.prototype.hasOwnProperty.call(state, 'version') && !isIntegerToken(['version'])) return false;
    for (const [packId, row] of Object.entries(state.packProgress)) {
      if (Object.prototype.hasOwnProperty.call(row, 'plays') && !isIntegerToken(['packProgress', packId, 'plays'])) return false;
    }
    for (const [itemId, row] of Object.entries(state.itemProgress)) {
      for (const field of ['clean', 'dirtyStreak', 'due', 'lastPlay', 'epochOffset', 'correct', 'wrong', 'correctStreak', 'nonRetryCorrect', 'spacedCorrect']) {
        if (Object.prototype.hasOwnProperty.call(row, field) && !isIntegerToken(['itemProgress', itemId, field])) return false;
      }
    }
    if (Object.prototype.hasOwnProperty.call(state, 'experienceTotal') && !isIntegerToken(['experienceTotal'])) return false;
    for (const [day, packs] of Object.entries(isObject(state.daily) ? state.daily : {})) {
      for (const [packId, row] of Object.entries(isObject(packs) ? packs : {})) {
        for (const field of ['studyMs', 'xp', 'nonRetryCorrect', 'spacedCorrect', 'songs']) {
          if (Object.prototype.hasOwnProperty.call(row, field) && !isIntegerToken(['daily', day, packId, field])) return false;
        }
      }
    }
    for (const [recordId, row] of Object.entries(state.legacy.rhythmBestRecords)) {
      for (const field of ['score', 'maxCombo']) {
        if (Object.prototype.hasOwnProperty.call(row, field) && !isIntegerToken(['legacy', 'rhythmBestRecords', recordId, field])) return false;
      }
    }
    return true;
  }

  // Detailed session rows are optional for saves made before timing was recorded.
  const STUDY_LOG_LIMIT = 200;
  function validStudyLogRow(row) {
    return isObject(row) && typeof row.runId === 'string' && ID_PATTERN.test(row.runId) &&
      realDay(row.day) && typeof row.packId === 'string' && row.packId.length > 0 && row.packId.length <= 512 &&
      Number.isSafeInteger(row.startedAt) && row.startedAt >= 0 && row.startedAt <= 8640000000000000 &&
      Number.isSafeInteger(row.endedAt) && row.endedAt >= row.startedAt && row.endedAt <= 8640000000000000 &&
      ['answered','correct','timeouts','studyMs'].every(key => Number.isSafeInteger(row[key]) && row[key] >= 0 && row[key] <= MAX_COUNT) &&
      row.answered > 0 && row.correct <= row.answered && row.timeouts <= row.answered && typeof row.retry === 'boolean';
  }
  function validStoryDaily(value) {
    return isObject(value) && Object.keys(value).length <= 400 && Object.entries(value).every(([day,row]) =>
      realDay(day) && isObject(row) && Number.isSafeInteger(row.studyMs) && row.studyMs >= 0 && row.studyMs <= 86400000 &&
      Number.isSafeInteger(row.answered) && row.answered >= 0 && row.answered <= MAX_COUNT &&
      Number.isSafeInteger(row.correct) && row.correct >= 0 && row.correct <= row.answered);
  }
  // Mutates only the supplied state; callers commit it under the normal write lock.
  function mergeStudyLog(state, row) {
    if (!isObject(state) || !validStudyLogRow(row)) return false;
    const list = Array.isArray(state.studyLog) ? state.studyLog.slice() : [];
    const index = list.findIndex(entry => entry.runId === row.runId && entry.day === row.day && entry.packId === row.packId && entry.retry === row.retry);
    let next = {...row};
    if (index >= 0) {
      const previous = list.splice(index, 1)[0];
      next = {...previous, startedAt: Math.min(previous.startedAt, row.startedAt), endedAt: Math.max(previous.endedAt, row.endedAt),
        answered: grow(previous.answered, row.answered), correct: grow(previous.correct, row.correct),
        timeouts: grow(previous.timeouts, row.timeouts), studyMs: grow(previous.studyMs, row.studyMs)};
    }
    list.push(next);
    list.sort((a,b) => b.endedAt - a.endedAt || b.startedAt - a.startedAt);
    state.studyLog = list.slice(0, STUDY_LOG_LIMIT);
    return true;
  }
  function validSharedState(state) {
    if (Object.prototype.hasOwnProperty.call(state, 'profile') &&
      (!isObject(state.profile) || !validProfileName(state.profile.name) ||
        typeof state.profile.createdDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(state.profile.createdDate))) return false;
    if (!entriesMatch(state.records, isObject) || !entriesMatch(state.packProgress, row =>
      isObject(row) && Number.isSafeInteger(row.plays) && row.plays >= 0 && typeof row.slow === 'boolean')) return false;
    for (const [recordKey, row] of Object.entries(state.records)) {
      if (isGenericRecord(row)) continue;
      if (typeof row.packId !== 'string' || typeof row.songId !== 'string' || typeof row.difficulty !== 'string' || typeof row.scope !== 'string' ||
        recordKey !== makeKey(row) || !validRecord(row, row)) return false;
    }
    if (state.daily !== undefined && (!isObject(state.daily) || !Object.entries(state.daily).every(([date, packs]) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !isObject(packs)) return false;
      return Object.values(packs).every(row => isObject(row) && Number.isSafeInteger(row.answered) && row.answered >= 0 &&
        Number.isSafeInteger(row.correct) && row.correct >= 0 && row.correct <= row.answered &&
        (row.timeouts === undefined || Number.isSafeInteger(row.timeouts) && row.timeouts >= 0 && row.timeouts <= row.answered) &&
        (row.studyMs === undefined || Number.isSafeInteger(row.studyMs) && row.studyMs >= 0) &&
        (row.xp === undefined || Number.isSafeInteger(row.xp) && row.xp >= 0) &&
        (row.nonRetryCorrect === undefined || Number.isSafeInteger(row.nonRetryCorrect) && row.nonRetryCorrect >= 0) &&
        (row.spacedCorrect === undefined || Number.isSafeInteger(row.spacedCorrect) && row.spacedCorrect >= 0) &&
        (row.songs === undefined || Number.isSafeInteger(row.songs) && row.songs >= 0));
    }))) return false;
    if (state.missionDaily !== undefined && (!isObject(state.missionDaily) || !Object.entries(state.missionDaily).every(([date, row]) =>
      /^\d{4}-\d{2}-\d{2}$/.test(date) && isObject(row) &&
      (row.bonusGranted === undefined || typeof row.bonusGranted === 'boolean')))) return false;
    if (state.studyLog !== undefined && (!Array.isArray(state.studyLog) || state.studyLog.length > STUDY_LOG_LIMIT || !state.studyLog.every(validStudyLogRow))) return false;
    if (state.storyDaily !== undefined && !validStoryDaily(state.storyDaily)) return false;
    if (state.entranceCorrect !== undefined && (!Number.isSafeInteger(state.entranceCorrect) || state.entranceCorrect < 0 || state.entranceCorrect > MAX_COUNT)) return false;
    if (state.experienceTotal !== undefined && (!Number.isSafeInteger(state.experienceTotal) || state.experienceTotal < 0 || state.experienceTotal > MAX_COUNT)) return false;
    if (state.hoodieColor !== undefined && !isValidHoodieColorId(state.hoodieColor)) return false;
    if (state.pantsColor !== undefined && !isValidPantsColorId(state.pantsColor)) return false;
    if (state.roomLook !== undefined && !isValidRoomLook(state.roomLook)) return false;
    if (state.wardrobe !== undefined && !validSavedWardrobe(state.wardrobe)) return false;
    if (state.quizStage !== undefined && !isValidQuizStageId(state.quizStage)) return false;
    if (state.accessory !== undefined && typeof state.accessory !== 'string') return false;
    if (state.itemProgress !== undefined && !entriesMatch(state.itemProgress, row =>
      isObject(row) && (
        ['clean', 'dirtyStreak', 'due', 'lastPlay'].every(key => Number.isSafeInteger(row[key]) && row[key] >= 0) &&
        (row.epochOffset === undefined || Number.isSafeInteger(row.epochOffset) && row.epochOffset >= 0) ||
        Number.isSafeInteger(row.correct) && row.correct >= 0 && Number.isSafeInteger(row.wrong) && row.wrong >= 0 &&
        typeof row.lastDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(row.lastDate) &&
        typeof row.nextReviewDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(row.nextReviewDate) &&
        (row.correctStreak === undefined || Number.isSafeInteger(row.correctStreak) && row.correctStreak >= 0) &&
        (row.firstTryCorrect === undefined || typeof row.firstTryCorrect === 'boolean') &&
        (row.nonRetryCorrect === undefined || Number.isSafeInteger(row.nonRetryCorrect) && row.nonRetryCorrect >= 0) &&
        (row.spacedCorrect === undefined || Number.isSafeInteger(row.spacedCorrect) && row.spacedCorrect >= 0) &&
        (row.lastCorrectDate === undefined || realDay(row.lastCorrectDate)) &&
        (row.lastAttemptDate === undefined || realDay(row.lastAttemptDate)) &&
        (row.hint === undefined || typeof row.hint === 'boolean')
      ))) return false;
    if (state.packChecks !== undefined && (!isObject(state.packChecks) || !Object.entries(state.packChecks).every(([packId, ids]) =>
      typeof packId === 'string' && packId && Array.isArray(ids) && ids.every(id => typeof id === 'string' && id)))) return false;
    if (state.encyclopedia !== undefined && !entriesMatch(state.encyclopedia, ids => Array.isArray(ids) && ids.every(id => typeof id === 'string'))) return false;
    if (state.badges !== undefined && !Array.isArray(state.badges)) return false;
    if (state.legacy !== undefined) {
      if (!isObject(state.legacy)) return false;
      const legacy = state.legacy;
      if (legacy.migrationSources !== undefined && !entriesMatch(legacy.migrationSources, source =>
        isObject(source) && typeof source.sha256 === 'string' && Array.from(source.sha256).length === 64)) return false;
      if (legacy.rhythmBestRecords !== undefined && !entriesMatch(legacy.rhythmBestRecords, row =>
        isObject(row) && typeof row.sourceSongId === 'string' && Number.isSafeInteger(row.score) && row.score >= 0 && row.score <= 2500000 &&
        Number.isSafeInteger(row.maxCombo) && row.maxCombo >= 0 && row.maxCombo <= 1000000 && ['S', 'A', 'B', 'C'].includes(row.rank))) return false;
      if (legacy.orphanIds !== undefined && (!Array.isArray(legacy.orphanIds) || !legacy.orphanIds.every(id => typeof id === 'string'))) return false;
      if (legacy.quarantine !== undefined && !entriesMatch(legacy.quarantine, isObject)) return false;
      if (legacy.skipDeviceSources !== undefined && typeof legacy.skipDeviceSources !== 'boolean') return false;
      if (legacy.xpBackfillDone !== undefined && typeof legacy.xpBackfillDone !== 'boolean') return false;
    }
    if (state.restoredFrom !== undefined && (typeof state.restoredFrom !== 'string' || !ID_PATTERN.test(state.restoredFrom))) return false;
    if (state.gen !== undefined && (typeof state.gen !== 'string' || !ID_PATTERN.test(state.gen))) return false;
    if (state.applied !== undefined && !(isObject(state.applied) && Object.entries(state.applied).every(([runId, row]) =>
      ID_PATTERN.test(runId) && isObject(row) && typeof row.run === 'boolean' &&
      (row.retryRound === undefined || typeof row.retryRound === 'boolean') &&
      (Array.isArray(row.done) ? validRanges(row.done) : Number.isSafeInteger(row.seq) && row.seq >= -1)))) return false;
    if (state.pacePrefs !== undefined && (!isObject(state.pacePrefs) || !Object.entries(state.pacePrefs).every(([key, value]) =>
      PACE_PREF_KEYS.has(key) && PACE_VALUES.has(value)))) return false;
    return true;
  }

  function validProfileName(name) {
    return typeof name === 'string' && Array.from(name).length >= 2 && Array.from(name).length <= 8 &&
      /^[ぁ-ゖー]+$/u.test(name);
  }

  function normalizeSharedState(state, raw) {
    if (!isObject(state)) return null;
    if (state.version !== undefined && state.version !== null &&
      (!Number.isSafeInteger(state.version) || state.version !== 1)) return null;
    const expectedTypes = {
      records: isObject,
      packProgress: isObject,
      itemProgress: isObject,
      daily: isObject,
      encyclopedia: isObject,
      badges: Array.isArray,
      legacy: isObject,
      pacePrefs: isObject,
      packChecks: isObject
    };
    for (const [key, accepts] of Object.entries(expectedTypes)) {
      if (Object.prototype.hasOwnProperty.call(state, key) && !accepts(state[key])) return null;
    }
    if (!Object.prototype.hasOwnProperty.call(state, 'version')) state.version = 1;
    if (!Object.prototype.hasOwnProperty.call(state, 'records')) state.records = {};
    if (!Object.prototype.hasOwnProperty.call(state, 'packProgress')) state.packProgress = {};
    if (!Object.prototype.hasOwnProperty.call(state, 'packChecks')) state.packChecks = {};
    if (!Object.prototype.hasOwnProperty.call(state, 'itemProgress')) state.itemProgress = {};
    if (!Object.prototype.hasOwnProperty.call(state, 'daily')) state.daily = {};
    if (!Object.prototype.hasOwnProperty.call(state, 'encyclopedia')) state.encyclopedia = {};
    if (!Object.prototype.hasOwnProperty.call(state, 'badges')) state.badges = [];
    if (!Object.prototype.hasOwnProperty.call(state, 'legacy')) state.legacy = {};
    if (Object.prototype.hasOwnProperty.call(state, 'pacePrefs')) state.pacePrefs = sanitizePacePrefs(state.pacePrefs);
    // Damage to an optional match record must not erase the rest of a device's progress.
    if (!validCouncilMatch(state.councilMatch)) delete state.councilMatch;

    const legacy = state.legacy;
    const legacyTypes = {
      migrationSources: isObject,
      rhythmBestRecords: isObject,
      orphanIds: Array.isArray,
      quarantine: isObject
    };
    for (const [key, accepts] of Object.entries(legacyTypes)) {
      if (Object.prototype.hasOwnProperty.call(legacy, key) && !accepts(legacy[key])) return null;
    }
    if (!Object.prototype.hasOwnProperty.call(legacy, 'migrationSources')) legacy.migrationSources = {};
    if (!Object.prototype.hasOwnProperty.call(legacy, 'rhythmBestRecords')) legacy.rhythmBestRecords = {};
    if (!Object.prototype.hasOwnProperty.call(legacy, 'orphanIds')) legacy.orphanIds = [];
    if (!Object.prototype.hasOwnProperty.call(legacy, 'quarantine')) legacy.quarantine = {};
    const rawLacksExperienceTotal = !rawHasNumericExperienceTotal(raw);
    state.experienceTotal = sanitizeExperienceTotal(state.experienceTotal);
    if (!Object.prototype.hasOwnProperty.call(state, 'experienceTotal')) state.experienceTotal = 0;
    if (!Object.prototype.hasOwnProperty.call(state, 'hoodieColor')) state.hoodieColor = DEFAULT_HOODIE_COLOR;
    state.hoodieColor = sanitizeHoodieColor(state.hoodieColor, state.experienceTotal);
    if (!Object.prototype.hasOwnProperty.call(state, 'pantsColor')) state.pantsColor = DEFAULT_PANTS_COLOR;
    state.pantsColor = sanitizePantsColor(state.pantsColor, state.experienceTotal);
    state.entranceCorrect = entranceTotal(state);
    if(state.outfitCarry===undefined)state.outfitCarry=carryOutfits(state);
    state.wardrobe = readWardrobe(state);
    state.roomLook = roomLookForWardrobe(state.wardrobe);
    if (!Object.prototype.hasOwnProperty.call(state, 'quizStage')) state.quizStage = DEFAULT_QUIZ_STAGE;
    state.quizStage = sanitizeQuizStage(state.quizStage, state.experienceTotal);
    if (!isValidAccessoryId(state.accessory)) state.accessory = DEFAULT_ACCESSORY;
    state.packChecks = sanitizePackChecks(state.packChecks);
    state.itemProgress = Object.fromEntries(Object.entries(state.itemProgress).map(([itemId, row]) => [itemId, sanitizeItemProgressRow(row)]));
    state.daily = Object.fromEntries(Object.entries(state.daily)
      .filter(([day, packs]) => realDay(day) && isObject(packs))
      .map(([day, packs]) => [day, Object.fromEntries(Object.entries(packs)
        .filter(([, row]) => isObject(row))
        .map(([packId, row]) => [packId, sanitizeDailyPackRow(row)]))]));
    if (Object.prototype.hasOwnProperty.call(state, 'missionDaily')) state.missionDaily = sanitizeMissionDaily(state.missionDaily);
    applyLegacyXpBackfill(state, rawLacksExperienceTotal);
    if (!validSharedState(state) || !requiredIntegerTokensMatch(raw, state)) return null;
    const dailyDays = Object.keys(state.daily).sort();
    if (dailyDays.length > 400) state.daily = Object.fromEntries(dailyDays.slice(-400).map(day => [day, state.daily[day]]));
    if (isObject(state.missionDaily)) {
      const missionDays = Object.keys(state.missionDaily).sort();
      if (missionDays.length > 400) state.missionDaily = Object.fromEntries(missionDays.slice(-400).map(day => [day, state.missionDaily[day]]));
    }
    return state;
  }

  function parseRaw(raw) {
    if (raw === cachedRaw && cachedParse) return cachedParse;
    const finish = result => { cachedRaw = raw; cachedParse = result; return result; };
    if (raw === null) return finish({ok: true, state: emptyState(), exists: false});
    if (raw === '') return finish({ok: false, reason: '保存データが空です。'});
    const source = raw;
    let state;
    try {
      state = JSON.parse(source);
    } catch (_) {
      return finish({ok: false, reason: '保存データを読み取れません。内容を保護しました。'});
    }
    state = normalizeSharedState(state, source);
    if (!state) {
      return finish({ok: false, reason: '未対応または壊れた保存データです。内容を保護しました。'});
    }
    return finish({ok: true, state, exists: true});
  }

  function read() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY), parsed = parseRaw(raw);
      if (parsed.ok) return parsed;
      const previous = parseRaw(localStorage.getItem(PREV_KEY));
      withWriteLock(() => readRecovering()).catch(() => {});
      if (previous.ok && previous.exists) return {...previous, recovered: true};
      return {ok: true, state: emptyState(), exists: false, recovered: true};
    } catch (_) {
      return {ok: false, reason: 'このブラウザーでは成績を読み取れません。'};
    }
  }

  function localDate(date = new Date()) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  function realDay(value) {
    if (typeof value !== 'string' || !DAY_PATTERN.test(value)) return false;
    const [year, month, day] = value.split('-').map(Number), date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  }

  function addDays(day, count) {
    const [year, month, date] = day.split('-').map(Number);
    return localDate(new Date(year, month - 1, date + count));
  }

  function dayGapDays(fromDay, toDay) {
    if (!realDay(fromDay) || !realDay(toDay)) return 0;
    const [y1, m1, d1] = fromDay.split('-').map(Number), [y2, m2, d2] = toDay.split('-').map(Number);
    const start = Date.UTC(y1, m1 - 1, d1), end = Date.UTC(y2, m2 - 1, d2);
    return Math.round((end - start) / 86400000);
  }

  function clampAttemptMs(value) {
    return Number.isSafeInteger(value) && value >= 0 ? Math.min(value, MAX_ATTEMPT_MS) : 0;
  }

  function defaultPaceForCategory(category) {
    return category === 'entrance' ? 'jikkuri' : 'rhythm';
  }

  function sanitizePacePrefs(prefs) {
    if (!isObject(prefs)) return {};
    const next = {};
    for (const [key, value] of Object.entries(prefs)) {
      if (PACE_PREF_KEYS.has(key) && PACE_VALUES.has(value)) next[key] = value;
    }
    return next;
  }

  function pacePreference(state, category) {
    const prefs = sanitizePacePrefs(state && state.pacePrefs);
    return PACE_VALUES.has(prefs[category]) ? prefs[category] : defaultPaceForCategory(category);
  }

  function validAttemptExtras(row) {
    return (row.retry === undefined || typeof row.retry === 'boolean') &&
      (row.timeout === undefined || typeof row.timeout === 'boolean') &&
      (row.hint === undefined || typeof row.hint === 'boolean') &&
      (row.confirm === undefined || typeof row.confirm === 'boolean') &&
      (row.review === undefined || typeof row.review === 'boolean') &&
      (row.pace === undefined || PACE_VALUES.has(row.pace)) &&
      (row.ms === undefined || Number.isSafeInteger(row.ms) && row.ms >= 0 && row.ms <= MAX_ATTEMPT_MS);
  }

  function sanitizeItemProgressRow(row) {
    if (!isObject(row)) return row;
    const next = {...row};
    if (next.firstTryCorrect !== undefined && typeof next.firstTryCorrect !== 'boolean') delete next.firstTryCorrect;
    if (next.hint !== undefined && typeof next.hint !== 'boolean') delete next.hint;
    for (const field of ['nonRetryCorrect', 'spacedCorrect']) {
      if (next[field] !== undefined && (!Number.isSafeInteger(next[field]) || next[field] < 0 || next[field] > MAX_COUNT)) delete next[field];
    }
    for (const field of ['lastCorrectDate', 'lastAttemptDate']) {
      if (next[field] !== undefined && !realDay(next[field])) delete next[field];
    }
    return next;
  }

  function sanitizeDailyPackRow(row) {
    if (!isObject(row)) return row;
    const next = {...row};
    if (next.studyMs !== undefined && (!Number.isSafeInteger(next.studyMs) || next.studyMs < 0 || next.studyMs > MAX_COUNT)) delete next.studyMs;
    for (const field of ['xp', 'nonRetryCorrect', 'spacedCorrect', 'songs', 'retryAnswered', 'retryCorrect']) {
      if (next[field] !== undefined && (!Number.isSafeInteger(next[field]) || next[field] < 0 || next[field] > MAX_COUNT)) delete next[field];
    }
    if (next.retryCorrect > (next.retryAnswered || 0)) delete next.retryCorrect;
    return next;
  }
  function sanitizeMissionDaily(missionDaily) {
    if (!isObject(missionDaily)) return {};
    return Object.fromEntries(Object.entries(missionDaily).filter(([day]) => realDay(day)).map(([day, row]) => {
      const next = isObject(row) ? {...row} : {};
      if (next.bonusGranted !== undefined && typeof next.bonusGranted !== 'boolean') delete next.bonusGranted;
      return [day, next];
    }));
  }

  function isQuotaError(error) {
    return !!error && (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED' || error.code === 22 || error.code === 1014);
  }

  function archiveCorrupt(raw) {
    try {
      const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').replace(/\.\d{3}Z$/, 'Z');
      let key = `${STORAGE_KEY}.corrupt.${stamp}`, suffix = 1;
      while (localStorage.getItem(key) !== null) key = `${STORAGE_KEY}.corrupt.${stamp}.${suffix++}`;
      localStorage.setItem(key, raw);
      return localStorage.getItem(key) === raw;
    } catch (_) { return false; }
  }

  function readRecovering(retry = 0) {
    let raw;
    try { raw = localStorage.getItem(STORAGE_KEY); } catch (_) { return {ok: true, state: emptyState(), exists: false, recovered: true, archiveFailed: true}; }
    const parsed = parseRaw(raw);
    if (parsed.ok) return {...parsed, raw};
    if (retry >= 4) return {ok: true, state: emptyState(), exists: false, recovered: true, archiveFailed: true, raw};
    try { if (localStorage.getItem(STORAGE_KEY) !== raw) return readRecovering(retry + 1); } catch (_) { return {ok: true, state: emptyState(), exists: false, recovered: true, archiveFailed: true, raw}; }
    const archived = archiveCorrupt(raw);
    try {
      if (localStorage.getItem(STORAGE_KEY) !== raw) return readRecovering(retry + 1);
      const previous = parseRaw(localStorage.getItem(PREV_KEY));
      if (previous.ok && previous.exists) {
        if (!archived) return {...previous, recovered: true, archiveFailed: true, raw};
        const restoredRaw = JSON.stringify(previous.state);
        localStorage.setItem(STORAGE_KEY, restoredRaw);
        const persistedRaw = localStorage.getItem(STORAGE_KEY);
        if (persistedRaw !== restoredRaw) return readRecovering(retry + 1);
        const restored = parseRaw(persistedRaw);
        return {...restored, recovered: true, archiveFailed: !restored.ok, raw: persistedRaw};
      }
      const fresh = emptyState();
      if (!archived) return {ok: true, state: fresh, exists: false, recovered: true, archiveFailed: true, raw};
      const freshRaw = JSON.stringify(fresh);
      localStorage.setItem(STORAGE_KEY, freshRaw);
      const persistedRaw = localStorage.getItem(STORAGE_KEY);
      if (persistedRaw !== freshRaw) return readRecovering(retry + 1);
      return {...parseRaw(persistedRaw), recovered: true, archiveFailed: false, raw: persistedRaw};
    } catch (_) { return {ok: true, state: emptyState(), exists: false, recovered: true, archiveFailed: true, raw}; }
  }

  function hasPendingProfileImport(current) {
    return localStorage.getItem(PROFILE_PENDING_KEY) === '1' && current.ok && current.exists &&
      !validProfileName(current.state.profile?.name);
  }

  function restoreItem(key, value) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
      return localStorage.getItem(key) === value;
    } catch (_) { return false; }
  }

  // GR8 r2: one place that replaces the main save. The main key is written first; only after it is in place does `.prev` get the
  // save it replaced. A failed main write therefore changes nothing (no backup is moved and nothing has to be put back), and a
  // failed `.prev` write leaves the older backup in `.prev`, which is still a whole, valid save.
  function commitRaw(rawCurrent, nextRaw, rotatePrevious, expectedGen, expectedState) {
    try {
      const currentRaw = localStorage.getItem(STORAGE_KEY);
      if (currentRaw !== rawCurrent) return {ok: false, changed: true};
      if (expectedGen !== undefined) {
        const latest = parseRaw(currentRaw);
        const latestGen = latest.ok ? genOf(latest.state) : expectedState ? genOf(expectedState) : '';
        if (latestGen !== expectedGen) return {ok: false, changed: true};
      }
    } catch (_) { return {ok: false}; }
    try { localStorage.setItem(STORAGE_KEY, nextRaw); } catch (error) { return {ok: false, storageFull: isQuotaError(error)}; }
    let persisted;
    try { persisted = localStorage.getItem(STORAGE_KEY); } catch (_) { persisted = undefined; }
    // The write may have happened even though it cannot be read back; answer numbers and song IDs make a retry harmless.
    if (persisted !== nextRaw) return {ok: false, uncertain: true};
    if (!rotatePrevious || rawCurrent === null) return {ok: true};
    try { localStorage.setItem(PREV_KEY, rawCurrent); return {ok: true}; } catch (error) { return {ok: true, previousStale: true, storageFull: isQuotaError(error)}; }
  }

  // Play data only: when the storage is full, keep the newest records rather than the one-step backup.
  function commitPlayRaw(rawCurrent, nextRaw, rotatePrevious, expectedGen, expectedState) {
    const first = commitRaw(rawCurrent, nextRaw, rotatePrevious, expectedGen, expectedState);
    if (first.ok || !first.storageFull) return first;
    let oldPrevious;
    try { oldPrevious = localStorage.getItem(PREV_KEY); if (oldPrevious === null) return first; localStorage.removeItem(PREV_KEY); } catch (_) { return first; }
    const second = commitRaw(rawCurrent, nextRaw, false, expectedGen, expectedState);
    if (second.ok) return {ok: true, storageFull: true, previousDropped: true};
    // Nothing was written, so the space `.prev` used is free again; putting it back can only fail if something else took it.
    return {...second, storageFull: true, previousLost: !restoreItem(PREV_KEY, oldPrevious)};
  }

  function writeState(nextState, expectedRaw, preservePrevious = false, forcePrevious = false, expectedGen) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw !== expectedRaw) return {ok: false, changed: true};
      const current = parseRaw(raw);
      const keepImportedPrevious = !forcePrevious && hasPendingProfileImport(current);
      if (!current.ok && (!archiveCorrupt(raw) || localStorage.getItem(STORAGE_KEY) !== raw)) return {ok: false, changed: true};
      const rotatePrevious = current.ok && current.exists && !preservePrevious && !keepImportedPrevious;
      const nextRaw = JSON.stringify(nextState);
      const result = commitRaw(raw, nextRaw, rotatePrevious, expectedGen, current.state);
      if (result.ok) {
        cachedRaw = nextRaw;
        const reparsed = normalizeSharedState(JSON.parse(nextRaw), nextRaw);
        cachedParse = reparsed ? {ok: true, state: reparsed, exists: true} : {ok: true, state: nextState, exists: true};
      }
      return result;
    } catch (_) { return {ok: false}; }
  }

  function validAttempts(attempts) {
    return Array.isArray(attempts) && attempts.every(row => row && typeof row.correct === 'boolean' && validAttemptExtras(row) &&
      (row.itemId === undefined || typeof row.itemId === 'string' && !!row.itemId) &&
      (row.packId === undefined || typeof row.packId === 'string' && !!row.packId) &&
      (row.day === undefined || realDay(row.day)) &&
      (row.runId === undefined || typeof row.runId === 'string' && ID_PATTERN.test(row.runId) && Number.isSafeInteger(row.seq) && row.seq >= 0) &&
      (row.gen === undefined || typeof row.gen === 'string' && (row.gen === '' || ID_PATTERN.test(row.gen))) &&
      (!!row.itemId || !!row.packId));
  }

  const grow = (value, by) => (value >= MAX_COUNT ? value : Math.min(value + by, MAX_COUNT));
  // r6: `state.applied[runId].done` lists the counted answer numbers of a song as sorted ranges [[from, to], ...] (usually one).
  // r4/r5 kept only the highest counted number, so an answer counted out of order (an earlier key could not be read once, or was
  // held in another tab) hid the earlier one for good. The older `{seq}` shape still reads as "0 to seq".
  function validRanges(ranges) {
    let last = -2;
    return ranges.length <= 1000 && ranges.every(range => Array.isArray(range) && range.length === 2 && Number.isSafeInteger(range[0]) &&
      Number.isSafeInteger(range[1]) && range[0] > last + 1 && range[1] >= range[0] && ((last = range[1]), true));
  }
  function doneRanges(row) {
    if (!isObject(row)) return [];
    if (Array.isArray(row.done)) return row.done;
    return Number.isSafeInteger(row.seq) && row.seq >= 0 ? [[0, row.seq]] : [];
  }
  function counted(state, runId, seq) {
    const row = isObject(state.applied) ? state.applied[runId] : null;
    return doneRanges(row).some(([from, to]) => seq >= from && seq <= to);
  }
  function addDone(ranges, seq) {
    const merged = [];
    for (const range of [...ranges, [seq, seq]].sort((a, b) => a[0] - b[0])) {
      const last = merged[merged.length - 1];
      if (last && range[0] <= last[1] + 1) last[1] = Math.max(last[1], range[1]); else merged.push([...range]);
    }
    return merged;
  }
  function markApplied(state, runId, patch) {
    const applied = {...(isObject(state.applied) ? state.applied : {})};
    const previous = applied[runId], done = doneRanges(previous);
    const row = {run: isObject(previous) && previous.run === true || patch.run === true,
      retryRound: isObject(previous) && previous.retryRound === true || patch.retryRound === true,
      done: Number.isSafeInteger(patch.seq) ? addDone(done, patch.seq) : done.map(range => [...range])};
    delete applied[runId]; applied[runId] = row;   // newest last; keep only the most recent songs
    // r8: when the journal keys could not be listed (liveJournalRuns is null), no song's mark is dropped in this save.
    const ids = liveJournalRuns ? Object.keys(applied).filter(id => !liveJournalRuns.has(id)) : [];
    for (const id of ids.slice(0, Math.max(0, ids.length - APPLIED_LIMIT))) delete applied[id];
    state.applied = applied;
  }

  // GR8: answers carry the local day they were answered on (`day`), so an answer given at 23:59 and saved after midnight still
  // counts for the day it was given. r2: a day after today counts as today; a day older than the 400 kept days still counts for
  // the question but not for the daily table; an answer from an earlier day than the question's last one never moves its dates
  // back. Answers already counted (same runId, seq not above the remembered one) are skipped, and answers from a song that
  // started under another generation (`gen`, see above) are not added to these records. Counts stop growing at MAX_COUNT.
  function applyAttempts(source, attempts, now = new Date()) {
    const result = {state: source, applied: 0, discarded: 0, xpAdded: 0};
    if (!attempts.length) return result;
    const state = {...source, itemProgress: {...source.itemProgress}, daily: {...(source.daily || {})},
      packChecks: {...sanitizePackChecks(source.packChecks)},
      experienceTotal: sanitizeExperienceTotal(source.experienceTotal)};
    const gaps = [1, 3, 7, 14], today = localDate(now), oldest = addDays(today, -399), gen = genOf(source);
    const ordered = [], songs = new Map();
    for (const attempt of attempts) {
      if (!attempt.runId) { ordered.push(attempt); continue; }
      if (!songs.has(attempt.runId)) songs.set(attempt.runId, []);
      songs.get(attempt.runId).push(attempt);
    }
    for (const rows of songs.values()) ordered.push(...rows.sort((a, b) => a.seq - b.seq));
    const correctByPartner=new Map();
    for (const attempt of ordered) {
      if (attempt.gen !== undefined && attempt.gen !== gen) { result.discarded++; continue; }
      if (attempt.runId && counted(state, attempt.runId, attempt.seq)) continue;
      result.applied++;
      const {itemId, packId, correct} = attempt;
      let day = realDay(attempt.day) ? attempt.day : today;
      if (day > today) day = today;
      const timedOut = attempt.timeout === true;
      const attemptMs = clampAttemptMs(attempt.ms);
      if (attempt.runId) markApplied(state, attempt.runId, {seq: attempt.seq});
      if (attempt.runId && packId && Number.isSafeInteger(attempt.startedAt) && Number.isSafeInteger(attempt.endedAt)) {
        mergeStudyLog(state, {runId: attempt.runId, day, packId, startedAt: attempt.startedAt, endedAt: attempt.endedAt,
          answered: 1, correct: correct && !timedOut ? 1 : 0, timeouts: timedOut ? 1 : 0, studyMs: attemptMs, retry: attempt.retry === true});
      }
      if (packId && itemId && attempt.confirm === true && correct && !timedOut) {
        state.packChecks = removePackCheckId(state.packChecks, packId, itemId);
      }
      // Re-answering a missed question records practice time and effort only.
      // The one-time study round bonus is handled by saveRetryRoundComplete.
      if (attempt.retry === true) {
        if (packId && day >= oldest) {
          const rows = {...(state.daily[day] || {})}, totals = rows[packId] || {answered: 0, correct: 0};
          if ((totals.retryAnswered || 0) < MAX_COUNT) {
            rows[packId] = {...totals,
              retryAnswered: (totals.retryAnswered || 0) + 1,
              retryCorrect: (totals.retryCorrect || 0) + (correct && !timedOut ? 1 : 0),
              studyMs: grow(totals.studyMs || 0, attemptMs)};
            state.daily[day] = rows;
          }
        }
        continue;
      }
      const usedHint = attempt.hint === true;
      const selfEligible = correct && !timedOut && !usedHint;
      const previous = itemId ? state.itemProgress[itemId] || {} : {};
      if(window.Festival&&packId){
        if(state.club===source.club)state.club=Festival.read(source);
        Festival.record(state.club,source,attempt,previous);
      }
      const lastAttemptDate = itemId && (realDay(previous.lastAttemptDate) ? previous.lastAttemptDate : (realDay(previous.lastDate) ? previous.lastDate : null));
      const spacedGain = selfEligible && lastAttemptDate && dayGapDays(lastAttemptDate, day) >= 1 ? 1 : 0;
      if (correct && !timedOut && packId) {
        const who=attempt.partner || source.wardrobe?.character;
        correctByPartner.set(who, (correctByPartner.get(who)||0)+1);
      }
      if(correct && !timedOut && packId?.includes('nyushi_')) state.entranceCorrect=grow(entranceTotal(state),1);
      const xp = packId?.includes('nyushi_')?0:xpFromAttempt(attempt);
      if (xp) {
        const added = addExperience(state, xp);
        if (added && packId) addDailyExperience(state, day, packId, added, {
          nonRetryCorrect: selfEligible ? 1 : 0,
          spacedCorrect: spacedGain
        });
        result.xpAdded += added;
      }
      if (packId && day >= oldest) {
        const rows = {...(state.daily[day] || {})}, totals = rows[packId] || {answered: 0, correct: 0, studyMs: 0};
        if (totals.answered < MAX_COUNT) {
          const studyMs = Number.isSafeInteger(totals.studyMs) ? totals.studyMs : 0;
          const nextRow = {...totals, answered: totals.answered + 1, correct: totals.correct + (correct ? 1 : 0),
            studyMs: grow(studyMs, attemptMs)};
          if(timedOut)nextRow.timeouts=grow(Number.isSafeInteger(totals.timeouts)?totals.timeouts:0,1);
          if(!xp && selfEligible && packId.includes('nyushi_')){
            nextRow.nonRetryCorrect=grow(totals.nonRetryCorrect||0,1);
            if(spacedGain)nextRow.spacedCorrect=grow(totals.spacedCorrect||0,1);
          }
          rows[packId] = nextRow;
        }
        state.daily[day] = rows;
      }
      if (!itemId) continue;
      const oldShape = Number.isSafeInteger(previous.clean);
      const priorCorrect = Number.isSafeInteger(previous.correct) ? previous.correct : oldShape ? previous.clean : 0;
      const priorWrong = Number.isSafeInteger(previous.wrong) ? previous.wrong : oldShape ? previous.dirtyStreak : 0;
      const priorAttempts = priorCorrect + priorWrong;
      const priorNonRetryCorrect = Number.isSafeInteger(previous.nonRetryCorrect) ? previous.nonRetryCorrect
        : previous.hint === true ? 0 : priorCorrect;
      const priorSpacedCorrect = Number.isSafeInteger(previous.spacedCorrect) ? previous.spacedCorrect : 0;
      const streakBase = Number.isSafeInteger(previous.correctStreak) ? previous.correctStreak : oldShape ? previous.clean : 0;
      const streak = correct ? grow(streakBase, 1) : timedOut ? streakBase : 0;
      const gap = correct ? gaps[Math.min(streak - 1, gaps.length - 1)] : 1;
      const keepDates = realDay(previous.lastDate) && previous.lastDate > day && realDay(previous.nextReviewDate);
      let nextReviewDate = keepDates ? previous.nextReviewDate : addDays(day, gap);
      let lastDate = keepDates ? previous.lastDate : day;
      const next = {...previous,
        lastAttemptDate: day,
        correct: correct ? grow(priorCorrect, 1) : priorCorrect,
        wrong: correct || timedOut ? priorWrong : grow(priorWrong, 1),
        correctStreak: streak,
        lastDate,
        nextReviewDate};
      if (timedOut) {
        if (realDay(previous.lastDate)) next.lastDate = previous.lastDate; else delete next.lastDate;
        if (realDay(previous.nextReviewDate)) next.nextReviewDate = previous.nextReviewDate; else delete next.nextReviewDate;
        if (previous.firstTryCorrect !== undefined) next.firstTryCorrect = previous.firstTryCorrect; else delete next.firstTryCorrect;
      } else if (priorAttempts === 0 && previous.firstTryCorrect === undefined) next.firstTryCorrect = correct && !usedHint;
      if (correct) {
        if (usedHint) next.hint = true;
        else delete next.hint;
      } else if (previous.hint === true) next.hint = true;
      if (selfEligible) {
        next.nonRetryCorrect = grow(priorNonRetryCorrect, 1);
        next.lastCorrectDate = day;
        if (lastAttemptDate && dayGapDays(lastAttemptDate, day) >= 1) next.spacedCorrect = grow(priorSpacedCorrect, 1);
      } else {
        if (Number.isSafeInteger(previous.nonRetryCorrect)) next.nonRetryCorrect = previous.nonRetryCorrect;
        if (Number.isSafeInteger(previous.spacedCorrect)) next.spacedCorrect = previous.spacedCorrect;
        if (realDay(previous.lastCorrectDate)) next.lastCorrectDate = previous.lastCorrectDate;
      }
      const hasReviewDates = realDay(next.lastDate) && realDay(next.nextReviewDate);
      const oldShapeRow = Number.isSafeInteger(next.clean) && Number.isSafeInteger(next.dirtyStreak) &&
        Number.isSafeInteger(next.due) && Number.isSafeInteger(next.lastPlay);
      if (hasReviewDates || oldShapeRow) state.itemProgress[itemId] = next;
      else if (Object.keys(previous).length) delete state.itemProgress[itemId];
    }
    let base=source;
    for (const [who,answers] of correctByPartner) {
      campusEarn(state,base,who,answers,false);
      base=state;
    }
    const retainedDays = Object.keys(state.daily).sort().slice(-400);
    state.daily = Object.fromEntries(retainedDays.map(day => [day, state.daily[day]]));
    result.state = result.applied ? state : source;
    return result;
  }

  // GR8 r2: the song journal (see JOURNAL_PREFIX), written on every answer without the lock; a failed write is not an error, the
  // answers are also kept in memory for the end of the song. r4: one key per answer (`journal.<runId>.<seq>`), written once and
  // never rewritten, so removing the keys a save has counted can never take away an answer added after that save read them.
  function journalAttempts(runId, gen, attempts) {
    if (typeof runId !== 'string' || !ID_PATTERN.test(runId) || !Array.isArray(attempts) || !validAttempts(attempts.map(row => ({...row, runId})))) return false;
    let ok = true;
    for (const row of attempts) {
      const attempt = {correct: row.correct};
      for (const field of ['itemId', 'packId', 'partner', 'day', 'ms', 'timeout', 'retry', 'review', 'hint', 'confirm', 'pace', 'startedAt', 'endedAt']) if (row[field] !== undefined) attempt[field] = row[field];
      try { localStorage.setItem(`${JOURNAL_PREFIX}${runId}.${row.seq}`, JSON.stringify({v: 2, gen, attempt})); } catch (_) { ok = false; }
    }
    return ok;
  }
  // The playing tab drops the answers its own save has counted.
  function dropJournal(runId, seqs) {
    if (typeof runId !== 'string' || !ID_PATTERN.test(runId) || !Array.isArray(seqs)) return false;
    let ok = true;
    for (const seq of seqs) if (Number.isSafeInteger(seq)) { try { localStorage.removeItem(`${JOURNAL_PREFIX}${runId}.${seq}`); } catch (_) { ok = false; } }
    return ok;
  }
  // r5: a key without an answer number is the earlier one-key-per-song form ({v: 1, gen, attempts}); it is still read.
  function parseJournal(key, raw) {
    const name = key.slice(JOURNAL_PREFIX.length), dot = name.lastIndexOf('.');
    const numbered = dot > 0 && /^\d{1,15}$/.test(name.slice(dot + 1));
    const runId = numbered ? name.slice(0, dot) : name, seq = numbered ? Number(name.slice(dot + 1)) : NaN;
    let value = null;
    try { value = raw === null ? null : JSON.parse(raw); } catch (_) { value = null; }
    const gen = isObject(value) && typeof value.gen === 'string' ? value.gen : null;
    const rows = !isObject(value) ? null : numbered ? (isObject(value.attempt) ? [{...value.attempt, runId, seq, gen}] : null)
      : (Array.isArray(value.attempts) ? value.attempts.map(row => ({...row, runId, gen})) : null);
    return {key, runId, seq, gen, raw, numbered, attempts: ID_PATTERN.test(runId) && gen !== null && rows && validAttempts(rows) ? rows : null};
  }
  // r5: journal keys a full-storage save took out and could not put back stay here, in this tab, until a save has counted them.
  let heldJournals = [];
  // r3: a journal key that could not be read this time (the read threw) is kept for a later save, not treated as broken.
  function readJournals() {
    const journals = [];
    let keys = [];
    // r9: a listing that fails once is tried once more; only a second failure leaves every counted-mark in place (see markApplied).
    const list = () => { const found = []; for (let i = 0; i < localStorage.length; i++) { const key = localStorage.key(i); if (key && key.startsWith(JOURNAL_PREFIX)) found.push(key); } return found; };
    try { keys = list(); } catch (_) { try { keys = list(); } catch (_) { journals.listFailed = true; return journals; } }
    for (const key of keys) {
      let raw;
      try { raw = localStorage.getItem(key); } catch (_) { journals.push({...parseJournal(key, null), attempts: null, readFailed: true}); continue; }
      if (raw !== null) journals.push(parseJournal(key, raw));
    }
    const inStorage = new Set(journals.map(journal => journal.key));
    heldJournals = heldJournals.filter(([key]) => !inStorage.has(key));
    for (const [key, raw] of heldJournals) journals.push({...parseJournal(key, raw), held: raw});
    return journals;
  }
  // r4: songs that still have journal keys keep their counted-mark in `state.applied` (see markApplied), so a key that could not
  // be removed is never counted a second time.
  let liveJournalRuns = new Set();
  function journalDone(journal, state) {
    if (journal.readFailed) return false;
    if (!journal.attempts) return true;
    if (journal.gen !== genOf(state)) return true;
    return journal.attempts.every(row => counted(state, journal.runId, row.seq));
  }
  // r3: storage full: take the journals out while the main save is written (their answers are in that save), and put back the
  // ones the save did not cover, or all of them if it failed. Nothing was written on failure, so their space is free again.
  function stashJournals(journals) {
    const stash = [];
    for (const journal of journals) {
      // r6: an older one-key-per-song journal may still grow, so it is never taken out.
      if (journal.readFailed || !journal.numbered) continue;
      try { const raw = localStorage.getItem(journal.key); if (raw === null) continue; localStorage.removeItem(journal.key); stash.push([journal.key, raw]); } catch (_) {}
    }
    return stash;
  }
  function unstashJournals(stash, savedState) {
    for (const [key, raw] of stash) {
      if (savedState && journalDone(parseJournal(key, raw), savedState)) continue;
      try { if (localStorage.getItem(key) === null) localStorage.setItem(key, raw); } catch (_) { heldJournals.push([key, raw]); }
    }
  }
  function mergeAttempts(given, journals) {
    const seen = new Set(), merged = [];
    for (const row of [...given, ...journals.flatMap(journal => journal.attempts || [])]) {
      if (row.runId) { const id = `${row.runId}:${row.seq}`; if (seen.has(id)) continue; seen.add(id); }
      merged.push(row);
    }
    return merged;
  }
  // After a save: drop the numbered journal keys whose answer is counted, belongs to another generation, or is broken. Each such
  // key holds one answer and is never rewritten, so what is removed is exactly what was checked. Older un-numbered keys stay (r7).
  function clearJournals(journals, state) {
    for (const journal of journals) {
      if (journal.held !== undefined) {
        // A held key: drop it once counted, otherwise try to put it back into storage.
        if (journalDone(journal, state) || restoreItem(journal.key, journal.held)) heldJournals = heldJournals.filter(([key]) => key !== journal.key);
        continue;
      }
      if (!journalDone(journal, state)) continue;
      // r7: an older one-key-per-song journal (written only by an unreleased build) may still grow, so it is never removed: its
      // song keeps its counted-marks while the key is there (see markApplied), and later saves count only its new answers.
      if (!journal.numbered) continue;
      try { localStorage.removeItem(journal.key); } catch (_) {}
    }
  }

  function saveItemAttempts(attempts) {
    if (!validAttempts(attempts)) return {ok: false};
    if (!attempts.length) return {ok: true};
    return withWriteLock(() => saveUnlocked(null, 0, attempts));
  }
  function saveItemAttempt(itemId, correct) { return saveItemAttempts([{itemId, correct}]); }

  function setQuizStage(id, options = {}) {
    if (!isValidQuizStageId(id)) return Promise.resolve({ok: false, reason: 'quizStage'});
    return withWriteLock(() => {
      const loaded = readRecovering();
      if (loaded.archiveFailed) return {ok: false, reason: 'storage'};
      if (isObject(options) && typeof options.expectedGen === 'string' && options.expectedGen !== genOf(loaded.state)) return {ok: false, reason: 'changed'};
      const level = levelFromExperience(sanitizeExperienceTotal(loaded.state.experienceTotal));
      if (level < quizStageUnlockLevel(id)) return {ok: false, reason: 'locked'};
      const nextId = sanitizeQuizStage(id, loaded.state.experienceTotal);
      if (loaded.state.quizStage === nextId) return {ok: true, unchanged: true, quizStage: nextId};
      const result = writeState({...loaded.state, quizStage: nextId}, loaded.raw, false, false, genOf(loaded.state));
      return result.ok ? {ok: true, quizStage: nextId} : {ok: false, reason: result.changed ? 'changed' : 'storage'};
    });
  }

  function setHoodieColor(id, options = {}) {
    if (!isValidHoodieColorId(id)) return Promise.resolve({ok: false, reason: 'hoodie'});
    return withWriteLock(() => {
      const loaded = readRecovering();
      if (loaded.archiveFailed) return {ok: false, reason: 'storage'};
      if (isObject(options) && typeof options.expectedGen === 'string' && options.expectedGen !== genOf(loaded.state)) return {ok: false, reason: 'changed'};
      const level = levelFromExperience(sanitizeExperienceTotal(loaded.state.experienceTotal));
      if (level < hoodieUnlockLevel(id)) return {ok: false, reason: 'locked'};
      const nextId = sanitizeHoodieColor(id, loaded.state.experienceTotal);
      if (loaded.state.hoodieColor === nextId) return {ok: true, unchanged: true, hoodieColor: nextId};
      const result = writeState({...loaded.state, hoodieColor: nextId}, loaded.raw, false, false, genOf(loaded.state));
      return result.ok ? {ok: true, hoodieColor: nextId} : {ok: false, reason: result.changed ? 'changed' : 'storage'};
    });
  }

  function updateWardrobe(options, requestedPick) {
    return withWriteLock(() => {
      const loaded = readRecovering();
      if (loaded.archiveFailed) return {ok: false, reason: 'storage'};
      const gen = genOf(loaded.state);
      if (isObject(options) && typeof options.expectedGen === 'string' && options.expectedGen !== gen) return {ok: false, reason: 'changed'};
      const level = levelFromExperience(sanitizeExperienceTotal(loaded.state.experienceTotal));
      const wardrobe = readWardrobe(loaded.state);
      const {character, hair, outfit, color: requestedColor} = requestedPick(wardrobe);
      const previous = wardrobe[character];
      if (!previous) return {ok:false,reason:'locked'};
      const color = requestedColor === undefined ? previous.color : requestedColor;
      const levels = WARDROBE_LEVELS[character];
      const available=wardrobeLevel(loaded.state,character,level);
      const locked=clothingLocks(loaded.state);
      if (!outfitChoices.includes(outfit) || locked(character,'outfit',outfit) || available < levels.hair[hair] || available < levels.color[color]) return {ok: false, reason: 'locked'};
      const hoodie=options?.hoodie??previous.hoodie,pants=options?.pants??previous.pants;
      if((hoodie!=='natural'&&(!isValidHoodieColorId(hoodie)||locked(character,'hoodie',hoodie)))||
         (pants!=='natural'&&(!isValidPantsColorId(pants)||locked(character,'pants',pants))))return {ok:false,reason:'locked'};
      const accessory=options?.accessory??previous.accessory;
      if(!isValidAccessoryId(accessory)|| (accessory!=='none'&&earnedStars(loaded.state)<ACCESSORY_UNLOCK_STARS[accessory]))return {ok:false,reason:'locked'};
      const fur=options?.fur??previous.fur;
      if(!validWardrobeIndex(fur,furLevels)||level<furLevels[fur])return {ok:false,reason:'locked'};
      const furCharm=options?.furCharm??(fur?previous.furCharm:0);
      if(!validWardrobeIndex(furCharm,furCharms)||(!fur&&furCharm))return {ok:false,reason:'wardrobe'};
      const extra=options?.extra??previous.extra;
      const clean=window.Boutique?.sanitize(loaded.state,character,extra)||{};
      if(!isObject(extra)||Object.keys(extra).some(k=>extra[k]!==clean[k]))return {ok:false,reason:'locked'};
      const unchanged = JSON.stringify(previous.extra)===JSON.stringify(clean) && furCharm===previous.furCharm && fur===previous.fur && accessory===previous.accessory && hoodie===previous.hoodie && pants===previous.pants && wardrobe.character === character && previous.hair === hair && previous.outfit === outfit && previous.color === color;
      wardrobe.character = character;
      wardrobe[character] = {hair, outfit, color, hoodie, pants, accessory, fur, furCharm, extra:clean};
      const roomLook = roomLookForWardrobe(wardrobe);
      if (unchanged) return {ok: true, unchanged: true, wardrobe, roomLook};
      const combo=window.Festival?.combination(wardrobe[character])??-1;
      const change={};
      if(combo>=0){
        change.club=Festival.read(loaded.state);
        change.club.sets[combo]=1;
      }
      const result = writeState({...loaded.state,...change, wardrobe, roomLook, accessory:character==='cat'?accessory:loaded.state.accessory}, loaded.raw, false, false, gen);
      return result.ok ? {ok: true, wardrobe, roomLook} : {ok: false, reason: result.changed ? 'changed' : 'storage'};
    });
  }
  function setWardrobe(character, hair, outfit, options = {}) {
    const color = options?.color;
    if (!validWardrobePick(character, hair, outfit, color)) return Promise.resolve({ok: false, reason: 'wardrobe'});
    return updateWardrobe(options, () => ({character, hair, outfit, color}));
  }
  function setRoomLook(id, options = {}) {
    if (!isValidRoomLook(id)) return Promise.resolve({ok: false, reason: 'roomLook'});
    return updateWardrobe(options, wardrobe => id === 'cat'
      ? {character: 'cat', ...wardrobe.cat}
      : {character: 'girl', hair: wardrobe.girl.hair, outfit: id === 'sakura' ? 1 : 0});
  }

  function setPantsColor(id, options = {}) {
    if (!isValidPantsColorId(id)) return Promise.resolve({ok: false, reason: 'pants'});
    return withWriteLock(() => {
      const loaded = readRecovering();
      if (loaded.archiveFailed) return {ok: false, reason: 'storage'};
      if (isObject(options) && typeof options.expectedGen === 'string' && options.expectedGen !== genOf(loaded.state)) return {ok: false, reason: 'changed'};
      const level = levelFromExperience(sanitizeExperienceTotal(loaded.state.experienceTotal));
      if (level < pantsUnlockLevel(id)) return {ok: false, reason: 'locked'};
      const nextId = sanitizePantsColor(id, loaded.state.experienceTotal);
      if (loaded.state.pantsColor === nextId) return {ok: true, unchanged: true, pantsColor: nextId};
      const result = writeState({...loaded.state, pantsColor: nextId}, loaded.raw, false, false, genOf(loaded.state));
      return result.ok ? {ok: true, pantsColor: nextId} : {ok: false, reason: result.changed ? 'changed' : 'storage'};
    });
  }

  function setAccessory(id, totalStars, options = {}) {
    if (!isValidAccessoryId(id) || !Number.isSafeInteger(totalStars) || totalStars < 0) return Promise.resolve({ok: false, reason: 'accessory'});
    if (totalStars < ACCESSORY_UNLOCK_STARS[id]) return Promise.resolve({ok: false, reason: 'locked'});
    return withWriteLock(() => {
      const loaded = readRecovering();
      if (loaded.archiveFailed) return {ok: false, reason: 'storage'};
      if (isObject(options) && typeof options.expectedGen === 'string' && options.expectedGen !== genOf(loaded.state)) return {ok: false, reason: 'changed'};
      if (loaded.state.accessory === id) return {ok: true, unchanged: true, accessory: id};
      const result = writeState({...loaded.state, accessory: id}, loaded.raw, false, false, genOf(loaded.state));
      return result.ok ? {ok: true, accessory: id} : {ok: false, reason: result.changed ? 'changed' : 'storage'};
    });
  }

  function setPacePreference(category, pace) {
    if (!PACE_PREF_KEYS.has(category) || !PACE_VALUES.has(pace)) return Promise.resolve({ok: false, reason: 'pace'});
    return withWriteLock(() => {
      const loaded = readRecovering();
      if (loaded.archiveFailed) return {ok: false, reason: 'storage'};
      const prefs = sanitizePacePrefs(loaded.state.pacePrefs);
      if (prefs[category] === pace) return {ok: true, unchanged: true};
      const result = writeState({...loaded.state, pacePrefs: {...prefs, [category]: pace}}, loaded.raw, false, false, genOf(loaded.state));
      return result.ok ? {ok: true} : {ok: false, reason: result.changed ? 'changed' : 'storage'};
    });
  }

  function setProfileName(name, options = {}) {
    if (!validProfileName(name)) return Promise.resolve({ok: false, reason: 'name'});
    const explicitlyPreservePrevious = isObject(options) && options.preservePrevious === true;
    // GR8: a name screen opened before another tab imported or renamed must not write over the newer save.
    const hasExpectedName = isObject(options) && Object.prototype.hasOwnProperty.call(options, 'expectedName');
    return withWriteLock(() => {
      const loaded = readRecovering();
      if (loaded.archiveFailed) return {ok: false, reason: 'storage'};
      if (hasExpectedName) {
        const storedName = validProfileName(loaded.state.profile?.name) ? loaded.state.profile.name : null;
        if (storedName !== (options.expectedName || null)) return {ok: false, reason: 'changed'};
      }
      // r2: the same name can come back with other records (an import of a file with that name), so the generation is checked too.
      if (isObject(options) && typeof options.expectedGen === 'string' && options.expectedGen !== genOf(loaded.state)) return {ok: false, reason: 'changed'};
      let pendingProfileImport = false;
      try { pendingProfileImport = localStorage.getItem(PROFILE_PENDING_KEY) === '1'; } catch (_) {}
      if (validProfileName(loaded.state.profile?.name) && loaded.state.profile.name === name) {
        if (pendingProfileImport) {
          try { localStorage.removeItem(PROFILE_PENDING_KEY); } catch (_) { return {ok: false, reason: 'storage'}; }
        }
        return {ok: true, unchanged: true};
      }
      const preservePrevious = explicitlyPreservePrevious || pendingProfileImport && !validProfileName(loaded.state.profile?.name);
      const profile = {name, createdDate: loaded.state.profile?.createdDate || localDate()};
      const expectedGen = typeof options.expectedGen === 'string' ? options.expectedGen : genOf(loaded.state);
      const result = writeState({...loaded.state, profile}, loaded.raw, preservePrevious, false, expectedGen);
      if (result.ok && pendingProfileImport) {
        try { localStorage.removeItem(PROFILE_PENDING_KEY); } catch (_) {}
      }
      return result;
    });
  }

  function validImportedBooks(books) {
    if (books === undefined) return true;
    if (!isObject(books)) return false;
    for (const [id, entry] of Object.entries(books)) {
      if (!storyRoster.includes(id) || !isObject(entry)) return false;
      const {score, ends, fork} = entry;
      // v2.2 saves have no fork flag and may have been completed out of order.
      // From v2.3 onwards a discovered path alone is saved as {fork:true}.
      if (fork !== undefined && typeof fork !== 'boolean') return false;
      if (score === undefined && ends === undefined && fork === true) continue;
      if (!Number.isInteger(score) || score < 11 || score > 20) return false;
      const limit = firstForkEnding(id) + (fork === true ? 2 : 0);
      if (!Array.isArray(ends) || !ends.length || ends.length > limit ||
          !ends.every(n => Number.isInteger(n) && n >= 0 && n < limit) ||
          new Set(ends).size !== ends.length) return false;
    }
    return true;
  }

  // GR8: a file must not carry values the next save would trip over: real calendar days only, counts within MAX_COUNT.
  function importValuesInRange(value) {
    if (!validImportedBooks(value.storyBooks) || !validCouncilMatch(value.councilMatch)) return false;
    if (isObject(value.profile) && value.profile.createdDate !== undefined && !realDay(value.profile.createdDate)) return false;
    for (const [day, packs] of Object.entries(isObject(value.daily) ? value.daily : {})) {
      if (!realDay(day)) return false;
      for (const row of Object.values(packs)) {
        if (row.answered > MAX_COUNT) return false;
        const {retryAnswered = 0, retryCorrect = 0} = row;
        if (!Number.isSafeInteger(retryAnswered) || !Number.isSafeInteger(retryCorrect) ||
            retryCorrect < 0 || retryCorrect > retryAnswered || retryAnswered > MAX_COUNT) return false;
        if (Number.isSafeInteger(row.studyMs) && row.studyMs > MAX_COUNT) return false;
      }
    }
    if (value.experienceTotal !== undefined && (!Number.isSafeInteger(value.experienceTotal) || value.experienceTotal < 0 || value.experienceTotal > MAX_COUNT)) return false;
    for (const row of Object.values(isObject(value.itemProgress) ? value.itemProgress : {})) {
      for (const field of ['correct', 'wrong', 'correctStreak', 'clean', 'dirtyStreak', 'nonRetryCorrect', 'spacedCorrect']) if (Number.isSafeInteger(row[field]) && row[field] > MAX_COUNT) return false;
      for (const field of ['lastDate', 'nextReviewDate']) if (row[field] !== undefined && !realDay(row[field])) return false;
    }
    // r2: song and subject play counts follow the same limit.
    for (const row of Object.values(isObject(value.packProgress) ? value.packProgress : {})) if (isObject(row) && row.plays > MAX_COUNT) return false;
    for (const row of Object.values(isObject(value.records) ? value.records : {})) if (isObject(row) && Number.isSafeInteger(row.completions) && row.completions > MAX_COUNT) return false;
    return true;
  }

  function validImportRaw(raw) {
    if (typeof raw !== 'string' || !parseRaw(raw).ok) return false;
    try {
      const value = JSON.parse(raw);
      return isObject(value) && isObject(value.records) && isObject(value.packProgress) &&
        (value.itemProgress === undefined || isObject(value.itemProgress)) &&
        (value.appVersion === undefined || typeof value.appVersion === 'string') &&
        (value.anonymousId === undefined || typeof value.anonymousId === 'string') &&
        importValuesInRange(value);
    } catch (_) { return false; }
  }

  // GR8: this device's old game data (rhythm best scores, proverb lists) belongs to the records it was merged into before. After an
  // import, mark those sources as handled so the start-up migration does not mix them into the imported records.
  // r3: imported records also carry `legacy.skipDeviceSources`, which the start-up migration reads: it never merges this device's
  // old keys into them, even when the old keys could not be read here or the migration script was not loaded during the import.
  // The per-key marks below are kept for older copies of the migration script.
  function markDeviceLegacySources(state) {
    state.legacy.skipDeviceSources = true;
    const legacyApi = window.StudyLegacyMigration;
    if (!legacyApi || typeof legacyApi.sha256 !== 'function' || !Array.isArray(legacyApi.SOURCES)) return;
    for (const key of legacyApi.SOURCES) {
      let raw;
      try { raw = localStorage.getItem(key); } catch (_) { continue; }
      if (raw === null) continue;
      const sha256 = legacyApi.sha256(raw);
      if (state.legacy.migrationSources[key]?.sha256 === sha256) continue;
      state.legacy.migrationSources[key] = {sha256, skippedOnImport: true};
    }
  }

  function importRaw(raw, options = {}) {
    if (!validImportRaw(raw)) return Promise.resolve({ok: false, reason: 'invalid'});
    const imported = parseRaw(raw);
    if (!imported.ok || !imported.exists) return Promise.resolve({ok: false, reason: 'invalid'});
    // The file's device ID and app version describe the exporting device, and its song IDs belong to that device's songs: none of
    // them are part of this device's records. A new generation marks the records as swapped.
    const importedState = JSON.parse(JSON.stringify(imported.state));
    delete importedState.anonymousId; delete importedState.appVersion; delete importedState.applied; delete importedState.restoredFrom;
    importedState.gen = newId();
    markDeviceLegacySources(importedState);
    const importedRaw = JSON.stringify(importedState);
    // r3: the main save is replaced first and the import backup is written only after that is confirmed, so a failed import
    // leaves the older import backup as it was. The records from before are always kept somewhere: in `.prev` (moved there by the
    // main write) and in the import backup; if neither could be written, the import is taken back.
    return withWriteLock(() => {
      settleImportPending();
      const current = readRecovering();
      if (current.archiveFailed) return {ok: false, reason: 'storage'};
      if (typeof options.expectedGen === 'string' && current.ok && genOf(current.state) !== options.expectedGen) return {ok:false,reason:'changed'};
      let previousMarker;
      try { previousMarker = localStorage.getItem(PROFILE_PENDING_KEY); } catch (_) { return {ok: false, reason: 'storage'}; }
      const fail = (reason, extra = {}) => (restoreItem(PROFILE_PENDING_KEY, previousMarker) ? {ok: false, reason, ...extra} : {ok: false, reason, markerLeft: true, ...extra});
      const needsProfile = !validProfileName(imported.state.profile?.name);
      try {
        if (needsProfile) localStorage.setItem(PROFILE_PENDING_KEY, '1');
        else localStorage.removeItem(PROFILE_PENDING_KEY);
        if (localStorage.getItem(PROFILE_PENDING_KEY) !== (needsProfile ? '1' : null)) return fail('storage');
      } catch (_) { return fail('storage'); }
      const hasCurrent = current.ok && current.exists && typeof current.raw === 'string';
      let result = writeState(importedState, current.raw, false, true);
      if (!result.ok && result.uncertain) {
        // The write may or may not be in place. Read once more; if that still cannot tell, keep the backup and the marker and put
        // the records from before into `.prev` (the older one-step backup is the least valuable copy).
        let now;
        try { now = localStorage.getItem(STORAGE_KEY); } catch (_) { now = undefined; }
        if (now === importedRaw) { cachedRaw = importedRaw; cachedParse = {ok: true, state: importedState, exists: true}; result = {ok: true, previousStale: true}; }
        else if (now !== current.raw) {
          // r4: also leave the import's generation with the records from before, so that once it is known whether the import
          // took, the undo goes back to these records and not to an older import backup.
          if (hasCurrent) { restoreItem(PREV_KEY, current.raw); restoreItem(IMPORT_PENDING_KEY, JSON.stringify({gen: importedState.gen, raw: current.raw})); }
          return {ok: false, reason: 'storage', uncertain: true};
        }
      }
      if (!result.ok) return fail(result.storageFull ? 'storage-full' : 'storage', {storageFull: !!result.storageFull});
      if (!hasCurrent) { restoreItem(BEFORE_IMPORT_KEY, null); return {ok: true, backupSaved: false}; }
      if (restoreItem(BEFORE_IMPORT_KEY, current.raw)) return {ok: true, backupSaved: true};
      // The records from before are in neither backup: take the import back rather than lose them. r4: the older import backup
      // is left as it was on this path.
      if (result.previousStale) {
        if (restoreItem(STORAGE_KEY, current.raw)) return fail('storage-full', {storageFull: true});
        return {ok: true, backupSaved: false, previousLost: true};
      }
      // The import stands and the records from before are in `.prev`. An older import backup must not stay: undoing to it would
      // skip these records.
      restoreItem(BEFORE_IMPORT_KEY, null);
      return {ok: true, backupSaved: false};
    });
  }

  // r4: settle an import that could not be confirmed. If the main save now carries that import's generation, the import took: its
  // records from before become the import backup. Otherwise it did not take and the note is dropped. Runs inside the write lock.
  function settleImportPending() {
    let pendingRaw, mainRaw;
    try { pendingRaw = localStorage.getItem(IMPORT_PENDING_KEY); if (pendingRaw === null) return true; mainRaw = localStorage.getItem(STORAGE_KEY); } catch (_) { return false; }
    let pending = null;
    try { pending = JSON.parse(pendingRaw); } catch (_) { pending = null; }
    if (!isObject(pending) || typeof pending.gen !== 'string' || typeof pending.raw !== 'string' || !parseRaw(pending.raw).ok) return restoreItem(IMPORT_PENDING_KEY, null);
    const main = parseRaw(mainRaw);
    if (!main.ok) return false;
    if (main.exists && genOf(main.state) === pending.gen && !restoreItem(BEFORE_IMPORT_KEY, pending.raw)) return false;
    return restoreItem(IMPORT_PENDING_KEY, null);
  }

  function readBeforeImport() {
    try {
      const raw = localStorage.getItem(BEFORE_IMPORT_KEY);
      if (raw === null) return null;
      const parsed = parseRaw(raw);
      return parsed.ok && parsed.exists ? parsed : null;
    } catch (_) { return null; }
  }

  // GR8: put back the save that was there before the last import. The imported records go to `.prev`, so this is undoable too.
  // r2: `expectedGen` is the generation the person saw when they chose to undo; if another tab imported or undid since then, the
  // undo is refused. The restored records get a new generation, so a song started on the imported records cannot land on them.
  function restoreBeforeImport(options = {}) {
    return withWriteLock(() => {
      if (!settleImportPending()) return {ok: false, reason: 'storage'};
      let backupRaw;
      try { backupRaw = localStorage.getItem(BEFORE_IMPORT_KEY); } catch (_) { return {ok: false, reason: 'storage'}; }
      const backup = backupRaw === null ? null : parseRaw(backupRaw);
      if (!backup || !backup.ok || !backup.exists) return {ok: false, reason: 'none'};
      const current = readRecovering();
      if (current.archiveFailed) return {ok: false, reason: 'storage'};
      if (isObject(options) && typeof options.expectedGen === 'string' && options.expectedGen !== genOf(current.state)) return {ok: false, reason: 'changed'};
      // Already undone (the backup could not be removed last time): only remove it now; writing again would push the imported
      // records out of `.prev`. r3: the restored records remember which backup they came from (`restoredFrom`), so this holds
      // even after they were played or renamed.
      const backupId = textId(backupRaw);
      const withoutGen = state => JSON.stringify({...state, gen: undefined, restoredFrom: undefined});
      if (current.ok && current.exists && (current.state.restoredFrom === backupId || withoutGen(current.state) === withoutGen(backup.state))) {
        return restoreItem(BEFORE_IMPORT_KEY, null) ? {ok: true, alreadyRestored: true} : {ok: false, reason: 'storage'};
      }
      // r3: the records being replaced go to `.prev` first; if that cannot be written, nothing is changed.
      if (current.ok && current.exists && typeof current.raw === 'string') {
        try {
          localStorage.setItem(PREV_KEY, current.raw);
          if (localStorage.getItem(PREV_KEY) !== current.raw) return {ok: false, reason: 'storage'};
        } catch (error) { return {ok: false, reason: isQuotaError(error) ? 'storage-full' : 'storage'}; }
      }
      const restoredState = JSON.parse(JSON.stringify(backup.state));
      restoredState.gen = newId();
      restoredState.restoredFrom = backupId;
      const result = writeState(restoredState, current.raw, true, true);
      if (!result.ok) return {...result, reason: result.storageFull ? 'storage-full' : 'storage'};
      // The backup is used up. If it cannot be removed, the new generation still stops a second undo from the same screen.
      const removed = restoreItem(BEFORE_IMPORT_KEY, null) & restoreItem(PROFILE_PENDING_KEY, null);
      return removed ? {ok: true} : {ok: true, backupLeft: true};
    });
  }

  function makeKey(record) {
    return [record.packId, record.songId, record.difficulty, record.scope]
      .map(value => encodeURIComponent(String(value))).join('|');
  }

  function bestIsBetter(next, previous) {
    if (!previous) return true;
    if (next.resultCount !== previous.resultCount) return next.resultCount > previous.resultCount;
    const nextAccuracy = next.answered ? next.correctCount / next.answered : 0;
    const previousAccuracy = previous.answered ? previous.correctCount / previous.answered : 0;
    if (nextAccuracy !== previousAccuracy) return nextAccuracy > previousAccuracy;
    return next.maxCombo > previous.maxCombo;
  }

  function validTimestamp(value) {
    return typeof value === 'string' && Number.isFinite(Date.parse(value)) &&
      new Date(value).toISOString() === value;
  }

  function validBest(best, unit) {
    return isObject(best) && Number.isSafeInteger(best.answered) && best.answered >= 0 &&
      Number.isSafeInteger(best.correctCount) && best.correctCount >= 0 && best.correctCount <= best.answered &&
      Number.isSafeInteger(best.resultCount) && best.resultCount === best.correctCount &&
      Number.isSafeInteger(best.maxCombo) && best.maxCombo >= 0 &&
      validTimestamp(best.lastPlayedAt) &&
      (best.completedWords === null || (Number.isSafeInteger(best.completedWords) && best.completedWords >= 0 && best.completedWords <= best.answered && best.completedWords === best.correctCount)) &&
      (best.correctProblems === null || (Number.isSafeInteger(best.correctProblems) && best.correctProblems >= 0 && best.correctProblems <= best.answered && best.correctProblems === best.correctCount)) &&
      ((best.completedWords === null) !== (best.correctProblems === null)) &&
      (unit === 'words' ? best.completedWords !== null && best.correctProblems === null :
        unit === 'problems' ? best.correctProblems !== null && best.completedWords === null : true);
  }

  function validRecord(record, identity) {
    return isObject(record) && Number.isSafeInteger(record.completions) && record.completions > 0 &&
      validTimestamp(record.lastPlayedAt) && validBest(record.best, identity.unit) && validBest(record.latest, identity.unit) &&
      record.packId === identity.packId && record.songId === identity.songId &&
      record.difficulty === identity.difficulty && record.scope === identity.scope;
  }

  function isGenericRecord(record) {
    if (!isObject(record)) return false;
    const studyFields = [
      'packId', 'songId', 'difficulty', 'scope', 'completions', 'lastPlayedAt', 'best', 'latest',
      'unit', 'scoreUnit', 'answered', 'correctCount', 'resultCount', 'completedWords', 'correctProblems',
      'maxCombo', 'score', 'bestScore'
    ];
    return studyFields.every(field => !Object.prototype.hasOwnProperty.call(record, field));
  }

  function save(run) { return withWriteLock(() => saveUnlocked(run, 0, [])); }
  // GR8: the song's answers and its completion record are written together, once, at the end of the song. One write means no
  // stutter per answer during play, one `.prev` rotation, and no state where the completion is saved but its answers are not.
  function saveRunWithAttempts(run, attempts = []) {
    if (!validAttempts(attempts)) return Promise.resolve({ok: false, reason: '回答の記録を確認できないため保存できません。'});
    if (!run && !attempts.length) return Promise.resolve({ok: true});
    return withWriteLock(() => saveUnlocked(run || null, 0, attempts));
  }
  const CHANGED_RECORDS = '別の画面で記録が入れ替わったため、このセットの回答と成績は保存しませんでした。';
  function runUpdate(state, run) {
    const key = makeKey(run);
    const previous = state.records[key];
    const previousIsGeneric = previous !== undefined && isGenericRecord(previous);
    // r2: a song started under another generation is not added; a song already counted (same runId) is not counted again.
    if (run.gen !== undefined && run.gen !== genOf(state)) return {error: CHANGED_RECORDS, changed: true};
    if (run.runId !== undefined && isObject(state.applied) && state.applied[run.runId]?.run) {
      return {nextState: state, record: previousIsGeneric ? null : previous || null, packProgress: state.packProgress[run.packId], duplicate: true};
    }
    if (previous !== undefined && !previousIsGeneric && !validRecord(previous, run)) {
      return {error: 'この成績データが壊れているため保存できません。内容を保護しました。'};
    }
    if (!validBest(run, run.unit)) {
      return {error: '今回の成績を確認できないため保存できません。既存の成績は保護しました。'};
    }
    const priorBest = previous && !previousIsGeneric ? previous.best : null;
    const best = bestIsBetter(run, priorBest) ? {
      ...(priorBest || {}),
      answered: run.answered,
      correctCount: run.correctCount,
      resultCount: run.resultCount,
      completedWords: run.completedWords,
      correctProblems: run.correctProblems,
      maxCombo: run.maxCombo,
      lastPlayedAt: run.lastPlayedAt
    } : priorBest;
    const record = {
      ...(previous || {}),
      peakCombo: Math.max(previous?.peakCombo || 0, priorBest?.maxCombo || 0, previous?.latest?.maxCombo || 0, run.maxCombo || 0),
      hadPerfect: previous?.hadPerfect === true || [priorBest, previous?.latest, run].some(r => r?.answered > 0 && r.answered === r.correctCount),
      packId: run.packId,
      songId: run.songId,
      difficulty: run.difficulty,
      scope: run.scope,
      completions: grow(previous && !previousIsGeneric ? previous.completions : 0, 1),
      lastPlayedAt: run.lastPlayedAt,
      latest: {
        ...((previous && !previousIsGeneric && previous.latest) || {}),
        answered: run.answered,
        correctCount: run.correctCount,
        resultCount: run.resultCount,
        completedWords: run.completedWords,
        correctProblems: run.correctProblems,
        maxCombo: run.maxCombo,
        lastPlayedAt: run.lastPlayedAt
      },
      best
    };
    const packPrevious = state.packProgress[run.packId];
    if (packPrevious !== undefined && (!isObject(packPrevious) || !Number.isSafeInteger(packPrevious.plays) || packPrevious.plays < 0 || typeof packPrevious.slow !== 'boolean')) {
      return {error: 'この教科の保存データが壊れているため保存できません。内容を保護しました。'};
    }
    const packProgress = {
      ...state.packProgress,
      [run.packId]: {...(packPrevious || {slow: false}), plays: grow(packPrevious ? packPrevious.plays : 0, 1)}
    };
    const encyclopedia = {...state.encyclopedia};
    if (Array.isArray(run.unlockedItemIds) && run.unlockedItemIds.length) {
      const unlocked = new Set(Array.isArray(encyclopedia[run.packId]) ? encyclopedia[run.packId] : []);
      for (const id of run.unlockedItemIds) if (typeof id === 'string' && id) unlocked.add(id);
      encyclopedia[run.packId] = Array.from(unlocked);
    }
    const songDay = realDay(run.day) ? run.day : localDate(new Date(run.lastPlayedAt || Date.now()));
    const daily = {...state.daily};
    if (run.runId !== undefined) {
      const dayRows = {...(isObject(state.daily[songDay]) ? state.daily[songDay] : {})};
      if (isObject(dayRows[run.packId])) dayRows[run.packId] = {...dayRows[run.packId]};
      daily[songDay] = dayRows;
    }
    const nextState = {...state, records: {...state.records, [key]: record}, packProgress, encyclopedia, daily,
      experienceTotal: sanitizeExperienceTotal(state.experienceTotal)};
    let xpAdded = 0;
    if (run.runId !== undefined) {
      const hadRun = isObject(state.applied) && state.applied[run.runId]?.run === true;
      markApplied(nextState, run.runId, {run: true});
      if (!hadRun) {
        xpAdded = run.packId.includes('nyushi_')?0:addExperience(nextState, XP_RULES.SONG_COMPLETE);
        if (xpAdded) addDailyExperience(nextState, songDay, run.packId, xpAdded);
        campusEarn(nextState,state,run.partner,0,true);
        growDailySongs(nextState, songDay, run.packId);
        tryGrantMissionDailyBonus(nextState, songDay, run.packId);
      }
    }
    return {nextState, record, packProgress: packProgress[run.packId], xpAdded};
  }

  function listPackChecks(packId) {
    if (typeof packId !== 'string' || !packId) return [];
    const loaded = read();
    if (!loaded.ok) return [];
    return [...(sanitizePackChecks(loaded.state.packChecks)[packId] || [])];
  }

  function addPackCheck(packId, itemId) {
    if (typeof packId !== 'string' || !packId || typeof itemId !== 'string' || !itemId) {
      return Promise.resolve({ok: false});
    }
    return withWriteLock(() => {
      const loaded = readRecovering();
      if (loaded.archiveFailed) return {ok: false, reason: 'storage'};
      const before = sanitizePackChecks(loaded.state.packChecks)[packId] || [];
      if (before.includes(itemId)) return {ok: true, duplicate: true};
      const nextState = {...loaded.state, packChecks: mergePackCheckIds(loaded.state.packChecks, packId, [itemId])};
      const result = writeState(nextState, loaded.raw, false, false, genOf(loaded.state));
      return result.ok ? {ok: true} : {ok: false, reason: result.changed ? 'changed' : 'storage'};
    });
  }

  function saveRetryRoundComplete(runId, packId, options = {}) {
    if (typeof runId !== 'string' || !ID_PATTERN.test(runId) || typeof packId !== 'string' || !packId) return Promise.resolve({ok: false});
    const expectedGen = isObject(options) && typeof options.gen === 'string' ? options.gen : undefined;
    const day = isObject(options) && realDay(options.day) ? options.day : localDate();
    return withWriteLock(() => {
      const loaded = readRecovering();
      if (loaded.archiveFailed) return {ok: false, reason: 'storage'};
      if (expectedGen !== undefined && expectedGen !== genOf(loaded.state)) return {ok: false, reason: 'changed'};
      const previous = isObject(loaded.state.applied) ? loaded.state.applied[runId] : null;
      if (previous?.retryRound === true) return {ok: true, duplicate: true, xpAdded: 0};
      const nextState = {...loaded.state, daily: {...loaded.state.daily}, experienceTotal: sanitizeExperienceTotal(loaded.state.experienceTotal)};
      if (isObject(loaded.state.daily[day])) {
        const dayRows = {...loaded.state.daily[day]};
        if (isObject(dayRows[packId])) dayRows[packId] = {...dayRows[packId]};
        nextState.daily[day] = dayRows;
      }
      markApplied(nextState, runId, {retryRound: true});
      const xpAdded = packId.includes('nyushi_')?0:addExperience(nextState, XP_RULES.RETRY_ROUND_COMPLETE);
      if (xpAdded) addDailyExperience(nextState, day, packId, xpAdded);
      if (nextState === loaded.state) return {ok: true, xpAdded: 0};
      const result = writeState(nextState, loaded.raw, false, false, genOf(loaded.state));
      return result.ok ? {ok: true, xpAdded} : {ok: false, reason: result.changed ? 'changed' : 'storage', xpAdded: 0};
    });
  }
  function saveUnlocked(run, retry = 0, attempts = []) {
    let current, rawAtStart;
    try {
      rawAtStart = localStorage.getItem(STORAGE_KEY);
      current = parseRaw(rawAtStart);
    } catch (_) {
      return {ok: false, reason: 'このブラウザーでは成績を読み取れず、保存できません。'};
    }
    if (!current.ok) {
      current = readRecovering();
      if (retry >= 4) return {ok: false, reason: '保存データが更新中のため、今回の成績を保存できませんでした。'};
      if (current.archiveFailed) return {ok: false, reason: 'storage'};
      rawAtStart = current.raw;
    }
    if (current.archiveFailed) return {ok: false, reason: 'storage'};

    // Answers first (the given ones plus any song journals left by a closed tab); if the completion record cannot be added, the
    // answers are still saved and the run error is reported. `attemptsSaved` counts answers newly added by this save.
    const journals = readJournals();
    liveJournalRuns = journals.listFailed ? null : new Set(journals.map(journal => journal.runId));
    // r6: answers are marked one by one (see counted), so a key that could not be read is simply counted by a later save.
    // Never transfer a stale tab's answers into a newly imported profile.
    const runAttempts = run && run.gen !== undefined
      ? attempts.map(attempt => attempt.gen === undefined ? {...attempt, gen: run.gen} : attempt)
      : attempts;
    const added = applyAttempts(current.state, mergeAttempts(runAttempts, journals));
    const withAttempts = added.state;
    const update = run ? runUpdate(withAttempts, run) : {nextState: withAttempts};
    const nextState = update.error ? withAttempts : update.nextState;
    const busy = '保存データが更新中のため、今回の成績を保存できませんでした。';
    const blocked = 'このブラウザーでは成績を保存できません。今回の結果は画面で確認できます。';
    const full = 'この端末の保存場所がいっぱいで、今回の成績を保存できませんでした。今回の結果は画面で確認できます。';
    // r3: `answersSaved` says the given answers are in the save now (newly or from before), whatever happened to the completion.
    const answers = {attemptsSaved: added.applied, discarded: added.discarded, answersSaved: !update.changed};
    const runResult = (storage, ok = !update.error) => (ok
      ? (run ? {ok: true, record: update.record, packProgress: update.packProgress, duplicate: !!update.duplicate, ...answers, ...storage} : {ok: true, ...answers, ...storage})
      : {ok: false, reason: update.error, changed: !!update.changed, ...answers, ...storage});
    try {
      const rawCurrent = localStorage.getItem(STORAGE_KEY), validatedCurrent = parseRaw(rawCurrent);
      if (rawCurrent !== rawAtStart || !validatedCurrent.ok) {
        if (retry < 4) return saveUnlocked(run, retry + 1, attempts);
        return {ok: false, reason: busy, attemptsSaved: 0};
      }
      if (nextState === current.state) { clearJournals(journals, nextState); return runResult({storageFull: false, previousDropped: false}); }
      const rotatePrevious = validatedCurrent.exists && !hasPendingProfileImport(validatedCurrent);
      const nextRaw = JSON.stringify(nextState);
      const expectedGen = update.changed ? genOf(validatedCurrent.state) : run && typeof run.gen === 'string' ? run.gen : genOf(validatedCurrent.state);
      // r2: the answers and the completion together do not fit, but the answers alone may: keep the answers.
      const tryWrite = () => {
        const whole = commitPlayRaw(rawCurrent, nextRaw, rotatePrevious, expectedGen, validatedCurrent.state);
        if (whole.ok || !whole.storageFull || !run || update.error || withAttempts === current.state) return {written: whole, state: nextState, raw: nextRaw, runSaved: true};
        const answersRaw = JSON.stringify(withAttempts), answersOnly = commitPlayRaw(rawCurrent, answersRaw, rotatePrevious, expectedGen, validatedCurrent.state);
        return answersOnly.ok ? {written: answersOnly, state: withAttempts, raw: answersRaw, runSaved: false} : {written: whole, state: nextState, raw: nextRaw, runSaved: true};
      };
      let outcome = tryWrite();
      // r3: the song journals take space too, and their answers are in this save: take them out for one more try.
      if (!outcome.written.ok && outcome.written.storageFull && journals.length) {
        const stash = stashJournals(journals);
        if (stash.length) { outcome = tryWrite(); unstashJournals(stash, outcome.written.ok ? outcome.state : null); }
      }
      const {written, state: savedState, raw: savedRaw, runSaved} = outcome;
      if (!written.ok) {
        if (written.changed && retry < 4) return saveUnlocked(run, retry + 1, attempts);
        return {ok: false, storageFull: !!written.storageFull, previousLost: !!written.previousLost, attemptsSaved: 0,
          reason: written.changed ? busy : written.storageFull ? full : blocked};
      }
      cachedRaw = savedRaw; cachedParse = {ok: true, state: savedState, exists: true};
      clearJournals(journals, savedState);
      const storage = {storageFull: !!written.storageFull, previousDropped: !!written.previousDropped};
      if (!runSaved) return {ok: false, reason: full, ...answers, ...storage, storageFull: true, runSaved: false};
      return runResult(storage);
    } catch (_) {
      return {ok: false, reason: blocked, attemptsSaved: 0};
    }
  }

  function getRecord(state, identity) {
    if (!state || !state.ok) return null;
    const row = state.state.records[makeKey(identity)];
    if (row !== undefined && isGenericRecord(row)) return null;
    if (row !== undefined && !validRecord(row, identity)) return {error: true, reason: 'この成績データが壊れているため読み取れません。内容を保護しました。'};
    const pack = state.state.packProgress[identity.packId];
    if (pack !== undefined && (!isObject(pack) || !Number.isSafeInteger(pack.plays) || pack.plays < 0 || typeof pack.slow !== 'boolean')) return {error: true, reason: 'この教科の保存データが壊れているため読み取れません。内容を保護しました。'};
    return row || null;
  }

  window.StudyProgress = {
    read,
    recover: () => withWriteLock(() => readRecovering()),
    withLockedState: task => withWriteLock(() => task({read: readRecovering, write: writeState})),
    save, saveRunWithAttempts, saveRetryRoundComplete, saveItemAttempt, saveItemAttempts, listPackChecks, addPackCheck,
    getRecord, makeKey, STORAGE_KEY, campusView, campusAction, afterSchool, bondTargets, roomRoster, liveRock, encoreFound,
    XP_RULES, DAILY_MISSION, xpCostLevelUp, totalXpForLevel, levelFromExperience, experienceLevelView, sumTodayStudy,
    countDailyMissionUnits, missionProgressView, buildMissionSuggestions, hasPlayHistory, tryGrantMissionDailyBonus,
    getPacePreference: category => { const loaded = read(); return loaded.ok ? pacePreference(loaded.state, category) : defaultPaceForCategory(category); },
    setPacePreference, defaultPaceForCategory,
    DEFAULT_HOODIE_COLOR, HOODIE_UNLOCK_LEVEL, isValidHoodieColorId, readHoodieColor, setHoodieColor,
    DEFAULT_PANTS_COLOR, PANTS_UNLOCK_LEVEL, isValidPantsColorId, readPantsColor, setPantsColor,
    ROOM_LOOK_LEVEL, readRoomLook, setRoomLook,
    packStars, earnedStars, WARDROBE_LEVELS, outfitChoices, clothingLocks, furCharms, clothingGoals, readWardrobe, setWardrobe, storyRoster, storyClear, storyBookOpen, finishStory, firstForkEnding, forkTarget, forkAvailable, unlockStoryFork, entranceGoals, entranceTotal, wardrobeLevel, examView,
    councilOpen, councilEnding, finishCouncil,
    DEFAULT_QUIZ_STAGE, QUIZ_STAGE_UNLOCK_LEVEL, isValidQuizStageId, readQuizStage, setQuizStage,
    DEFAULT_ACCESSORY, ACCESSORY_UNLOCK_STARS, isValidAccessoryId, readAccessory, setAccessory,
    setProfileName, importRaw, restoreBeforeImport, journalAttempts, dropJournal, BEFORE_IMPORT_KEY,
    hasBeforeImport: () => !!readBeforeImport(),
    // r2: add answers left in song journals by a closed tab (start-up), the generation of the records now, a new song ID, and
    // whether this device can write at all ('ok'), is full ('full') or refuses storage ('blocked').
    recoverPending: () => withWriteLock(() => { settleImportPending(); return saveUnlocked(null, 0, []); }),
    currentGen: () => { const loaded = read(); return loaded.ok ? genOf(loaded.state) : ''; },
    newRunId: newId,
    storageStatus: () => {
      const key = `${STORAGE_KEY}.probe`;
      try { localStorage.setItem(key, '1'); localStorage.removeItem(key); return 'ok'; } catch (error) { return isQuotaError(error) ? 'full' : 'blocked'; }
    },
    localDate, isRealDay: realDay,
    mergeStudyLog,
    isValidName: validProfileName,
    isValidRaw: raw => parseRaw(raw).ok,
    isValidImportRaw: validImportRaw,
    invalidateCacheForProbe: () => { cachedRaw = Symbol('unset'); cachedParse = null; }
  };
})();
