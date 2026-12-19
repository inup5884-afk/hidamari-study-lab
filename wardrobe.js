(() => {
  const roster=window.FriendRoster||[];
  const say = (key) => ({extra:'顔・小物',character:'キャラ',fur:'耳・しっぽ',accessory:'アクセ',pose:'ポーズ',hoodie:'上の色',pants:'下の色',cat:'ソル',girl:'セレナ',luna:'ルナ',hair:'\u9aea\u578b',outfit:'\u8863\u88c5',color:'\u9aea\u8272'}[key] || roster.find(f=>f.id===key)?.name || key);
  const names = () => window.DressArt?.names || {};
  const levels = () => window.StudyProgress?.WARDROBE_LEVELS || {};
  const lengthFor = (character, kind) => names()[character]?.[kind]?.length || (kind==='fur'?21:20);
  const node = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  };

  const isBoy=id=>id==='cat'||roster.some(f=>f.id===id&&f.boy);
  const collections=[
    [12,'定番'],[26,'現代'],[36,'和装・歴史'],[42,'仕事'],[50,'幻想'],[54,'仕事'],[62,'季節'],[70,'趣味'],
    [80,'スポーツ'],[90,'制服'],[100,'サブカル'],[110,'バンド'],[115,'テクノポップ'],[120,'ストリート'],
    [125,'裏原'],[135,'ライブロック'],[145,'ツアーウェア'],
    [155,'フォト 01'],[165,'フォト 02'],[175,'フォト 03'],[185,'フォト 04'],[195,'フォト 05'],[217,Festival.titles],[226,'特別賞']
  ];
  const categories=['全ジャンル',...new Set(collections.map(([,genre])=>genre)),'写真コーデ'];
  function genres(id,i){
    const list=[i===14||i===15?'和装・歴史':collections.find(([end])=>i<end)[1]];
    if([isBoy(id)?1:4,21,51,60,62,63,145,151,152,153,167,169,177,187,191,193,194].includes(i))list.push('スポーツ');
    if(i>=125&&i<217)list.push('バンド');
    if(i>=145&&i<195)list.push('写真コーデ');
    if([isBoy(id)?3:2,24,32].includes(i))list.push('制服');
    if([isBoy(id)?7:6,56].includes(i))list.push('和装・歴史');
    return list;
  }
  function render(container, state, onSave, palettes, firstTab='character') {
    if(!container)return;
    const currentLevel=StudyProgress.experienceLevelView(state.experienceTotal||0).level;
    const cloth={};
    for(const kind of ['hoodie','pants'])cloth[kind]=[{id:'natural',level:1,name:'もとの色',color:'#37343b'},...palettes[kind]];
    const stars=StudyProgress.earnedStars(state);
    cloth.accessory=palettes.accessory;
    cloth.pose=CatRoom.poses;
    const poses=cloth.pose.filter(p=>p.level<=currentLevel);
    const savedPose=id=>{
      const pose=CatRoom.readPose(id,state);
      return poses.find(p=>p.id===pose)?.id||'stand';
    };
    function minLevelFor(id,kind,index){
      if(cloth[kind])return cloth[kind].find(c=>c.id===index).level;
      return kind==='outfit'&&index===0?1:levels()[id][kind][index];
    }
    container.replaceChildren();
    const savedWardrobe=window.StudyProgress.readWardrobe(state);
    const generation=StudyProgress.currentGen();
    const ids=['cat','girl','luna',...roster.map(f=>f.id)].filter(id=>savedWardrobe[id]);
    const saved=Object.fromEntries(ids.map(id=>[id,{...savedWardrobe[id],pose:savedPose(id)}]));
    let character=savedWardrobe.character;
    let savedCharacter = character;
    let selection = {...saved[character]};
    const justWon=Array.isArray(firstTab)?firstTab:[];
    let tab=justWon.length?'outfit':firstTab;
    const locked=StudyProgress.clothingLocks(state),goals=StudyProgress.clothingGoals(state);
    const isDye=k=>k==='hoodie'||k==='pants';
    const goalKind=k=>k==='outfit'||isDye(k);
    let category=0,availability=justWon.length?'new':'all',whole=false;
    const matches=i=>category===0||genres(character,i).includes(categories[category]);
    let extraKind='eye';
    const labelExtra=(k,i)=>i?Boutique.catalog[k][1][i-1]:'もとに戻す';
    const hiddenOutfit=i=>Festival.secret(i)&&!!locked(character,'outfit',i);
    const collectionName=()=>Festival.kLooks.some((_,n)=>!hiddenOutfit(195+n))?Festival.titles:'ひみつのコレクション';
    let pendingCharm=0;
    let saving = false;
    let statusText = '';

    const root = node('div','wardrobe-root');
    const switcher = node('div','wardrobe-characters');
    switcher.setAttribute('role','group');
    switcher.setAttribute('aria-label','キャラクターを選ぶ');
    const chooser=node('div','wardrobe-chooser');
    const filters=node('div','wardrobe-filters');
    let boys=isBoy(character);
    const drafts=new Map(), recent=new Map([[boys,character]]);
    function choose(id){
      if(character===id||!id)return;
      if(!available(id)){explain('character',id);return}
      drafts.set(character,selection);
      character=id;category=0;pendingCharm=0;
      recent.set(boys,id);
      selection={...(drafts.get(id)||saved[id])};
      statusText='';
      update();
    }
    function applyFilter(){
      [...filters.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(boys===(i===0))));
      ids.forEach((id,i)=>{
        const button=switcher.children[i];
        button.hidden=isBoy(id)!==boys;
        if(!button.hidden&&!button.querySelector('svg'))button.prepend(window.DressArt.thumb(id,'hair',0,0));
      });
      switcher.scrollTop=0;
    }
    for(const male of [true,false]){
      const button=node('button','wardrobe-tab',male?'男子':'女子');
      button.type='button';
      button.onclick=()=>{
        boys=male;applyFilter();
        const next=recent.get(male)||ids.find(id=>isBoy(id)===male&&available(id));
        if(next)choose(next);
      };
      filters.append(button);
    }
    chooser.append(filters,switcher);
    const preview = node('section','wardrobe-preview');
    preview.setAttribute('aria-label','\u3057\u3061\u3083\u304f\u3057\u306e\u30d7\u30ec\u30d3\u30e5\u30fc');
    const previewArt = node('div','wardrobe-preview-art');
    const previewCaption = node('p','wardrobe-preview-caption');
    const enlarge=node('button','wardrobe-enlarge');
    enlarge.type='button';
    enlarge.title='試着中の姿を拡大';
    enlarge.setAttribute('aria-label',enlarge.title);
    enlarge.setAttribute('aria-haspopup','dialog');
    enlarge.onclick=()=>{
      // Only inspect the active selection. Never take items from the rack,
      // mutate the draft, or replace the original tap-to-clap button.
      const mirror=node('dialog','wardrobe-mirror');
      mirror.setAttribute('aria-label',say(character)+'の試着プレビュー');
      mirror.addEventListener('keydown',e=>e.stopPropagation());
      const header=node('div','mirror-title');
      const close=node('button','mirror-close','×');
      close.type='button';
      close.setAttribute('aria-label','閉じる');
      close.onclick=()=>mirror.close();
      const caption=node('div');
      caption.append(node('strong','',say(character)),
        node('span','',itemName('hair',selection.hair)+' ・ '+itemName('outfit',selection.outfit)));
      header.append(caption,close);
      const canvas=node('div','mirror-art');
      const art=DressArt.draw(character,selection.hair,selection.outfit,selection.pose,selection.color,selection);
      canvas.append(art);
      const head=art.querySelector('[data-head]');
      const chin=head.transform.baseVal.getItem(0).matrix.f;
      // Use the painted eye line even on a seated, tilted or short portrait.
      const cell=head.querySelector('clipPath rect').closest('g');
      const [,,,,,lx,ly,rx,ry]=faceLandmarks(character,+head.dataset.baseHair);
      const eyes=new DOMPoint((lx+rx)/2,(ly+ry)/2)
        .matrixTransform(cell.transform.baseVal.consolidate().matrix)
        .matrixTransform(head.transform.baseVal.consolidate().matrix);
      const modes=node('div','mirror-modes');
      modes.setAttribute('role','group');
      modes.setAttribute('aria-label','拡大する範囲');
      const views=[['全身','0 0 520 720'],['顔・首元','92 '+(chin-257)+' 336 344'],
        ['目もと',[eyes.x-84,eyes.y-85,168,182].join(' ')]];
      function focusView(i){
        art.setAttribute('viewBox',views[i][1]);
        canvas.dataset.detail=String(i!==0);
        for(const [n,b] of Array.from(modes.children).entries())b.setAttribute('aria-pressed',String(i===n));
      }
      views.forEach(([label],i)=>{
        const button=node('button','',label);
        button.type='button';
        button.onclick=()=>focusView(i);
        modes.append(button);
      });
      const eyeDetail=tab==='extra'&&['eye','odd','iris'].includes(extraKind);
      const faceDetail=['hair','color'].includes(tab)||tab==='extra'&&!['shoe','print','back','aura'].includes(extraKind);
      focusView(eyeDetail?2:faceDetail?1:0);
      mirror.append(header,canvas,modes);
      mirror.onclose=()=>mirror.remove();
      mirror.onclick=e=>{
        if(e.target!==mirror)return;
        const r=mirror.getBoundingClientRect();
        if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)mirror.close();
      };
      root.append(mirror);
      mirror.showModal();
    };
    preview.append(previewArt,previewCaption,enlarge);
    const tabs = node('div','wardrobe-tabs');
    tabs.setAttribute('role','tablist');
    tabs.setAttribute('aria-label','\u304d\u305b\u304b\u3048');
    const grid = node('div','wardrobe-grid');
    grid.setAttribute('role','group');
    const status = node('p','wardrobe-status');
    status.setAttribute('role','status');
    const save = node('button','wardrobe-save','\u3053\u306e\u3059\u304c\u305f\u3067\u4fdd\u5b58');
    save.type = 'button';

    const {outfitChoices:outfitChoices,entranceGoals,entranceTotal,wardrobeLevel}=window.StudyProgress;
    const total=entranceTotal(state);
    const available=id=>wardrobeLevel(state,id,currentLevel)>=levels()[id].hair[0];
    const required=id=>entranceGoals[id]&&!wardrobeLevel(state,id,currentLevel)?'入試 '+entranceGoals[id]+'問':'';
    function unlocked(kind,index){
      const allowed=wardrobeLevel(state,character,currentLevel);
      if(goalKind(kind))return available(character)&&!locked(character,kind,index);
      if(kind==='evolution')return true;
      if(kind==='extra')return typeof index==='object'?true:!Boutique.need(state,character,extraKind,index);
      if(kind==='furCharm')return index===0||!!selection.fur;
      if(kind==='fur')return available(character)&&currentLevel>=minLevelFor(character,kind,index);
      if(kind==='accessory')return allowed>0&&stars>=StudyProgress.ACCESSORY_UNLOCK_STARS[index];
      return allowed>0&&(cloth[kind]?currentLevel:allowed)>=minLevelFor(character,kind,index);
    }
    function lockText(kind,i){
      if(required(character))return required(character);
      if(kind==='extra')return Boutique.need(state,character,extraKind,i);
      if(goalKind(kind))return locked(character,kind,i);
      if(kind==='accessory')return 'あと★'+Math.max(0,StudyProgress.ACCESSORY_UNLOCK_STARS[i]-stars);
      return 'Lv.'+minLevelFor(character,kind,i);
    }
    function pair(kind,i){
      if(!isDye(kind)||!whole)return {[kind]:i};
      return {hoodie:i==='chairo'?'chaiiro':i,pants:i==='chaiiro'?'chairo':i};
    }
    function canSave(){return Object.keys(selection).every(k=>unlocked(k,selection[k]))}
    function itemName(kind,index){
      if(kind==='outfit'&&hiddenOutfit(index))return 'シークレット '+String(index-124).padStart(2,'0');
      if(kind==='extra')return labelExtra(extraKind,index);
      if(cloth[kind])return cloth[kind].find(c=>c.id===index).name;const value=names()[character]?.[kind]?.[index];return typeof value==='string'&&value.trim()?value:`${index+1}`}
    const dialog=node('dialog','wardrobe-goal');
    dialog.setAttribute('aria-labelledby','wardrobeGoalTitle');
    dialog.addEventListener('keydown',e=>e.stopPropagation());
    function explain(kind,i){
      const title=kind==='character'?say(i):itemName(kind,i);
      const head=node('div','goal-head');
      const icon=node('div','goal-icon');
      if(kind==='outfit'&&hiddenOutfit(i)||kind==='extra')icon.textContent='？';
      else if(kind==='outfit')icon.append(DressArt.thumb(character,kind,i,0));
      else if(kind==='character')icon.append(DressArt.thumb(i,'hair',0,0));
      else if(isDye(kind))icon.style.background=cloth[kind].find(c=>c.id===i).color;
      else if(kind==='accessory')icon.append(DressArt.accessoryIcon(i));
      else if(kind==='pose')icon.textContent='🐾';
      else icon.append(DressArt.thumb(character,kind,i,selection.color,selection.hair,selection));
      const heading=node('h2','',title);heading.id='wardrobeGoalTitle';
      const caption=node('div');
      caption.append(node('small','',kind==='outfit'&&unlocked(kind,i)?'解放済み':'解放条件'),heading);
      head.append(icon,caption);dialog.replaceChildren(head);
      function progress(label,now,target,unit,hint){
        const card=node('section','goal-line');
        const bar=node('progress');bar.max=target;bar.value=Math.min(now,target);bar.setAttribute('aria-label',label);
        const rest=Math.max(0,target-now);
        card.append(node('strong','',label+'　'+now+' / '+target+unit),bar,
          node('b','',rest?(label==='クイズで連続正解'?'最高記録をあと '+rest+'問伸ばそう':'あと '+rest+unit):'達成！'),node('p','',hint));
        dialog.append(card);
      }
      function levelGoal(target){
        const view=StudyProgress.experienceLevelView(state.experienceTotal||0);
        progress('勉強レベル',currentLevel,target,'','「勉強」で正解・完走して経験値を集めよう。次のレベルまであと '+view.remaining+' XP。');
      }
      if(kind==='extra'){
        progress(...Boutique.describe(state,character,extraKind,i));
      }else if(kind==='character'&&entranceGoals[i]){
        const volume=StudyProgress.storyRoster.indexOf(i)+1;
        dialog.append(node('p','','次のどちらかを達成しよう。'));
        progress('高校入試で正解',total,entranceGoals[i],'問','「高校入試」の正解数を全教科で合計します。');
        progress('物語 第'+volume+'巻',state.storyBooks?.[i]?.score||0,11,'問','ひだまり学園で'+title+'の物語をクリアしよう。');
      }else if(kind==='accessory'){
        progress('獲得した星',stars,StudyProgress.ACCESSORY_UNLOCK_STARS[i],'個','各パックの最高評価を合計。完走で星1個、正解率70%以上で2個、90%以上で3個です。');
      }else if(goalKind(kind)){
        const pending=Object.entries(pair(kind,i)).filter(([k,n])=>!unlocked(k,n));
        const rows=pending.length?pending:[[kind,i]];
        const seen=new Set();
        for(const [k,n] of rows){
          const options=goals(character,k,n);
          const signature=options.map(r=>r.key+r.target).join();
          if(seen.has(signature))continue;
          seen.add(signature);
          if(!options.length)dialog.append(node('p','','キャラが仲間になると使えます。'));
          if(whole&&isDye(k))dialog.append(node('b','',rows.every(([other,v])=>locked(character,other,v)===locked(character,k,n))&&rows.length===2?'上下共通':say(k)));
          if(options.length>1)dialog.append(node('p','','次のどちらかを達成しよう。'));
          for(const r of options){
            if(r.key==='Lv'&&!r.kept)levelGoal(r.target);
            else progress(r.label,r.now,r.target,r.unit,r.hint);
          }
        }
      }else levelGoal(kind==='character'?minLevelFor(i,'hair',0):minLevelFor(character,kind,i));
      if(kind==='outfit'&&unlocked(kind,i)){
        const used=Festival.wear(state,character,i);
        dialog.append(node('p','','衣装の進化　'+used+'問正解 ／ 15・50・120問で進化。このキャラで着用して正解を重ねよう。'));
      }
      const done=node('button','goal-close','閉じる');
      done.type='button';done.onclick=()=>dialog.close();dialog.append(done);
      dialog.showModal();dialog.scrollTop=0;
    }
    function addCharacter(id){
      const button=node('button','wardrobe-character');
      const level=minLevelFor(id,'hair',0);
      button.type='button';
      button.append(node('span','',say(id)));
      if(wardrobeLevel(state,id,currentLevel)<level)button.append(node('small','',required(id)||'Lv.'+level));
      button.addEventListener('click',()=>choose(id));
      switcher.append(button);
    }
    ids.forEach(addCharacter);

    // The beat belongs to the current preview. Changing looks starts it over.
    function encoreButton(art){
      const beat=node('button','encore-beat');
      beat.type='button';
      beat.setAttribute('aria-label','手拍子をする');
      beat.append(art);
      let taps=0;
      beat.onclick=async()=>{
        if(saving)return;
        taps++;
        if(taps<8){
          beat.dataset.notes='♪'+taps;
          status.textContent='アンコール！　'+taps+' / 8 拍';
          return;
        }
        const outfit=selection.outfit;
        saving=true;
        for(const b of root.querySelectorAll('button,select'))b.disabled=true;
        try{
          const result=await StudyProgress.campusAction('encore',outfit,character,generation);
          if(!result.ok||generation!==StudyProgress.currentGen())throw Error('encore');
          state=StudyProgress.read().state;
          saved.takuya={...StudyProgress.readWardrobe(state).takuya,pose:savedPose('takuya')};
          ids.push('takuya');
          addCharacter('takuya');
          applyFilter();
          statusText='タクヤが仲間になったよ！';
        }catch{
          statusText='記録できなかったよ。着せ替えを開き直してね。';
        }finally{
          saving=false;
          update();
        }
        if(!saved.takuya||!root.getClientRects().length)return;
        const portrait=node('img');
        portrait.src='home/portraits/takuya.webp';portrait.alt='';
        const title=node('h2','','タクヤが仲間になった！');
        title.id='wardrobeGoalTitle';
        const card=node('div','encore-card');
        card.append(portrait,node('small','','♪　ひみつのアンコール　♪'),title,
          node('p','','「いいリズム！　次は僕も一緒にいい？」'));
        const select=node('button','','タクヤを選ぶ');
        select.type='button';
        select.onclick=()=>{
          dialog.close();
          boys=true;tab='character';
          if(!locked('takuya','outfit',outfit))drafts.set('takuya',{...saved.takuya,outfit});
          applyFilter();
          choose('takuya');
          switcher.lastElementChild.focus();
        };
        const later=node('button','encore-later','今のまま続ける');
        later.type='button';later.onclick=()=>dialog.close();
        card.append(select,later);
        dialog.replaceChildren(card);
        dialog.showModal();
        dialog.scrollTop=0;
      };
      return beat;
    }
    function update(){
      const focused=document.activeElement;
      const restore=[switcher,tabs,grid].find(group=>group.contains(focused));
      const focusIndex=restore?[...restore.children].indexOf(focused):-1;
      ids.forEach((id,i)=>switcher.children[i].setAttribute('aria-pressed',String(character===id)));
      previewArt.replaceChildren();
      selection.evolution=Festival.evolution(state,character,selection.outfit);
      const art=window.DressArt?.draw?.(character,selection.hair,selection.outfit,selection.pose,selection.color,selection);
      const canClap=!StudyProgress.encoreFound(state)&&StudyProgress.liveRock(selection.outfit);
      if(art instanceof Node)previewArt.append(canClap?encoreButton(art):art);
      const details=[['hair','color'],['outfit'],['accessory','pose'],['fur']].map(parts=>
        node('span','wardrobe-detail',parts.filter(k=>selection[k]!=='none'&&(k!=='fur'||selection[k])).map(k=>itemName(k,selection[k])).join(' ・ ')));
      if(selection.furCharm)details[3].append(' ・ '+StudyProgress.furCharms[selection.furCharm]);
      if(!selection.fur)details.pop();
      previewCaption.replaceChildren(node('strong','',say(character)),...details);
      const combo=Festival.combination(selection);
      if(combo>=0)details[1].textContent='✦ '+Festival.combos[combo][0];
      const check=node('button','outfit-info',Festival.rarity(selection.outfit)+' ・ 衣装の条件');
      check.type='button';check.onclick=()=>explain('outfit',selection.outfit);
      previewCaption.append(check);
      tabs.replaceChildren();
      for(const kind of ['character','hair','color','outfit','hoodie','pants','accessory','pose','fur','extra']){
        const button=node('button','wardrobe-tab',say(kind));
        button.type='button';button.setAttribute('role','tab');button.setAttribute('aria-selected',String(tab===kind));
        button.addEventListener('click',()=>{tab=kind;pendingCharm=0;grid.scrollTop=0;update()});tabs.append(button);
      }
      chooser.hidden=tab!=='character';grid.hidden=!chooser.hidden;
      const scroll=grid.scrollTop;
      grid.replaceChildren();grid.dataset.kind=tab;
      const choices=tab==='character'?[]:tab==='extra'?Array.from({length:Boutique.catalog[extraKind][1].length+1},(_,i)=>i):cloth[tab]?cloth[tab].map(c=>c.id):
        tab==='outfit'?outfitChoices:Array.from({length:lengthFor(character,tab)},(_,i)=>i);
      if(tab==='outfit'){
        const bar=node('div','costume-filters');
        function filter(label,items,value,set){
          const select=node('select');select.setAttribute('aria-label',label);
          for(const [v,text] of items)select.append(new Option(text,v,false,String(v)===String(value)));
          select.onchange=()=>{set(select.value);grid.scrollTop=0;update();grid.querySelector('[aria-label="'+label+'"]')?.focus({preventScroll:true})};
          bar.append(select);
        }
        const pool=choices.filter(matches);
        const count=pool.filter(i=>unlocked(tab,i)).length;
        filter('ジャンル',categories.map((t,n)=>[n,t===Festival.titles?collectionName():t]),category,v=>category=Number(v));
        filter('解放状況',[...(justWon.length?[['new','今回のプライズ']]:[]),['all','すべて '+count+'/'+pool.length],['open','着用可'],['locked','未解放'],['study','勉強で解放'],['quiz','クイズで解放'],['secret','シークレット']],availability,v=>availability=v);
        grid.append(bar);
      }else if(tab==='extra'){
        const bar=node('div','costume-filters detail-choice'),select=node('select');
        select.setAttribute('aria-label','顔・小物の種類');
        for(const k of Boutique.keys){
          select.append(new Option(Boutique.catalog[k][0]+'　'+Boutique.catalog[k][1].length+'種'+(selection.extra[k]?'　✓':''),k,false,k===extraKind));
        }
        select.onchange=()=>{extraKind=select.value;grid.scrollTop=0;statusText='';update();grid.querySelector('select').focus({preventScroll:true})};
        const reset=node('button','wardrobe-tab','小物を外す');reset.type='button';
        reset.onclick=()=>{selection.extra={};statusText='';update()};
        bar.append(select,reset);grid.append(bar);
      }else if(tab==='fur'){
        const bar=node('div','costume-filters fur-charms');
        bar.setAttribute('role','group');
        bar.setAttribute('aria-label','耳としっぽのアクセ');
        bar.append(node('span','','アクセ'));
        StudyProgress.furCharms.forEach((name,n)=>{
          const b=node('button','wardrobe-tab',name);
          b.type='button';b.dataset.charm=n;
          if(n)b.prepend(DressArt.charmIcon(n));
          b.setAttribute('aria-pressed',String((pendingCharm||selection.furCharm)===n));
          b.onclick=()=>{
            if(selection.fur)selection.furCharm=n;
            else pendingCharm=n;
            statusText='';update();
            grid.querySelector('[data-charm="'+n+'"]').focus({preventScroll:true});
          };
          bar.append(b);
        });
        grid.append(bar);
      }else if(isDye(tab)){
        const bar=node('div','costume-filters');
        for(const both of [false,true]){
          const b=node('button','wardrobe-tab',both?'全体':say(tab)+'だけ');
          b.type='button';b.setAttribute('aria-pressed',String(whole===both));
          b.onclick=()=>{whole=both;update()};bar.append(b);
        }
        grid.append(bar);
      }
      for(const i of choices){
        const changes=Object.entries(pair(tab,i));
        const blocked=changes.filter(([k,n])=>!unlocked(k,n));
        const isOpen=!blocked.length,active=tab==='extra'?(selection.extra[extraKind]||0)===i:changes.every(([k,n])=>selection[k]===n);
        if(tab==='outfit'){
          if(availability==='secret'&&!Festival.secret(i))continue;
          if(!matches(i)||availability==='new'&&!justWon.includes(i))continue;
          if(availability==='open'&&!isOpen||availability==='locked'&&isOpen)continue;
          const key=goals(character,tab,i)[0]?.key;
          if(availability==='study'&&!['Lv','正解','勉強','連続で正解','星の図書館のボスを撃破','苦手を克服',...Festival.subjects].includes(key))continue;
          if(availability==='quiz'&&!['完走','連続','星','連続で正解','星の図書館のボスを撃破'].includes(key))continue;
        }
        const button=node('button','wardrobe-option');
        button.type='button';button.dataset.item=i;
        button.setAttribute('aria-pressed',String(active));
        const title=itemName(tab,i);
        const reason=[...new Set(blocked.map(([k,n])=>lockText(k,n)))].join(' ＋ ');
        button.setAttribute('aria-label',(whole&&isDye(tab)?'全体':say(tab))+' '+title+(isOpen?'':' ・ 解放条件 '+reason));
        const thumb=node('span','wardrobe-thumb');
        if(tab==='extra'){
          const trial={...selection,extra:{...selection.extra,[extraKind]:i}};
          if(!i)thumb.textContent='↺';
          else if(!isOpen)thumb.textContent='◇';
          else if(extraKind==='eye'||extraKind==='odd'){
            const chip=node('i','eye-chip');chip.style.setProperty('--iris',Boutique.colors[i-1]);thumb.append(chip);
          }else {
            const figure=DressArt.draw(character,selection.hair,selection.outfit,'stand',selection.color,trial);
            const crop={left:'95 190 154 169',right:'280 190 154 169',neck:'168 238 184 168',print:'159 294 202 203',shoe:'133 556 254 155',hat:'45 0 430 246',iris:'120 113 280 198',mood:'82 89 356 229'};
            if(crop[extraKind])figure.setAttribute('viewBox',crop[extraKind]);
            thumb.append(figure);
          }
        }else if(tab==='accessory'){
          button.dataset.accessory=i;
          thumb.append(DressArt.accessoryIcon(i));
        }else if(tab==='outfit'&&hiddenOutfit(i)){
          button.classList.add('veiled-look');thumb.append(node('b','','？'));
        }else if(tab==='outfit'&&i!==0&&i!==10){
          const img=node('img');img.loading='lazy';img.alt='';
          img.src=DressArt.outfitFile(character,i);thumb.append(img);
        }else if(tab==='pose'){
          button.dataset.pose=i;
          thumb.append(DressArt.draw(character,selection.hair,selection.outfit,i,selection.color,selection));
        }else if(cloth[tab])thumb.style.backgroundColor=cloth[tab].find(c=>c.id===i).color;
        else thumb.append(DressArt.thumb(character,tab,i,selection.color,selection.hair,
          pendingCharm?{...selection,furCharm:pendingCharm}:selection));
        if(tab==='color'&&i){
          const [,base,streak]=Salon.palette[i],chip=node('i','hair-swatch');
          chip.style.background=streak?'linear-gradient(120deg,'+base+' 40%,'+streak+' 41% 64%,'+base+' 65%)':base;
          thumb.append(chip);
        }
        button.append(thumb,node('span','wardrobe-option-label',title));
        if(tab==='outfit')button.dataset.rarity=Festival.rarity(i);
        if(!isOpen){
          button.setAttribute('aria-haspopup','dialog');
          button.append(node('span','wardrobe-lock',reason));
        }
        button.addEventListener('click',()=>{
          if(!isOpen){explain(tab,i);return}
          if(tab==='extra'){
            const extra={...selection.extra};
            if(i)extra[extraKind]=i;else delete extra[extraKind];
            selection.extra=extra;
          }else selection={...selection,...pair(tab,i)};
          if(pendingCharm){selection.furCharm=pendingCharm;pendingCharm=0}
          if(!selection.fur)selection.furCharm=0;
          statusText='';update();
        });
        grid.append(button);
      }
      if(tab==='outfit'&&!grid.querySelector('.wardrobe-option'))grid.append(node('p','closet-empty','この条件に合う衣装はありません。'));
      grid.scrollTop=scroll;
      const unchanged=character===savedCharacter&&Object.keys(selection).every(k=>k==='extra'?Boutique.keys.every(n=>selection.extra[n]===saved[character].extra[n]):selection[k]===saved[character][k]);
      save.disabled=saving||!canSave()||unchanged;
      save.textContent=saving?'\u4fdd\u5b58\u4e2d\u2026':'\u3053\u306e\u3059\u304c\u305f\u3067\u4fdd\u5b58';
      const action=unchanged?'着用中':'試着中';
      const guidance=grid.querySelector('.wardrobe-lock')?' ・ 未解放はタップで条件を確認':unchanged?'':' ・ 保存すると部屋に反映';
      const starsText=tab==='accessory'?'★ '+stars+'　':'';
      status.textContent=saving?'保存中…':statusText||(pendingCharm?
        StudyProgress.furCharms[pendingCharm]+'を付けるセットを選んでね':starsText+action+guidance);
      for(const button of root.querySelectorAll('button:not(.wardrobe-save)'))button.disabled=saving;
      if(focusIndex>=0)restore.children[focusIndex]?.focus({preventScroll:true});
    }
    save.addEventListener('click',async()=>{
      if(saving||!canSave()||typeof onSave!=='function')return;
      saving=true;pendingCharm=0;statusText='';update();
      try{
        const ok=await onSave(character,selection.hair,selection.outfit,selection.color,selection.hoodie,selection.pants,selection.accessory,selection.pose,selection.fur,selection.furCharm,selection.extra);
        if(ok){saved[character]={...selection};savedCharacter=character;statusText='\u3053\u306e\u3059\u304c\u305f\u3067\u4fdd\u5b58\u3057\u305f\u3088'}
        else statusText='\u4fdd\u5b58\u3067\u304d\u306a\u304b\u3063\u305f\u3088\u3002\u3082\u3046\u3044\u3061\u3069\u305f\u3081\u3057\u3066\u306d';
      }catch{statusText='\u4fdd\u5b58\u3067\u304d\u306a\u304b\u3063\u305f\u3088\u3002\u3082\u3046\u3044\u3061\u3069\u305f\u3081\u3057\u3066\u306d'}
      finally{saving=false;update()}
    });
    root.append(preview,tabs,chooser,grid,status,save,dialog);
    container.append(root);
    update();
    applyFilter();
    const active=switcher.children[ids.indexOf(character)];
    switcher.scrollTop=active.offsetTop-3;
  }

  // Compare with the snapshot from before the first answer, not the last
  // question. Individual correct answers are committed during the round.
  function prizes(state,character=StudyProgress.readWardrobe(state).character){
    const goals=StudyProgress.clothingGoals(state),earned=new Map(),pending=[];
    for(const [kind,ids] of [['outfit',StudyProgress.outfitChoices],
        ['hoodie',Object.keys(StudyProgress.HOODIE_UNLOCK_LEVEL)],['pants',Object.keys(StudyProgress.PANTS_UNLOCK_LEVEL)]]){
      for(const i of ids){
        const rows=goals(character,kind,i);
        if(!rows.length||rows.some(r=>!r.remaining))earned.set(kind+i,{kind,i});
        else if(kind==='outfit')pending.push({i,...rows[0]});
      }
    }
    return {character,earned,pending};
  }
  function result(host,state,before,dyeNames,open){
    const id=before.character,after=prizes(state,id);
    const fresh=[...after.earned].filter(([k])=>!before.earned.has(k)).map(([,v])=>v);
    const outfits=fresh.filter(v=>v.kind==='outfit');
    const quizIds=new Set(before.pending.filter(t=>t.key==='完走'||t.key==='連続').map(t=>t.i));
    outfits.sort((a,b)=>Number(quizIds.has(b.i))-Number(quizIds.has(a.i)));
    const colors=new Map();
    for(const {kind,i} of fresh){
      if(kind==='outfit')continue;
      const name=dyeNames[i];
      colors.set(name,{part:colors.has(name)?'上下':say(kind),hex:DressArt.tones[i]});
    }
    const targets=after.pending.filter(t=>['完走','連続','勉強','正解','星','入試'].includes(t.key));
    const next=targets.filter(t=>before.pending.some(r=>r.i===t.i&&r.now<t.now));
    const goal=(next.length?next:targets.filter(t=>t.key==='完走'||t.key==='正解')).sort((a,b)=>a.remaining-b.remaining)[0];
    if(!fresh.length&&!goal)return;
    const box=node('section','quiz-prizes');box.id='resultPrizes';
    const title=node('strong','',fresh.length?'プライズ獲得！':'次のプライズ');
    const link=node('button','',fresh.length?'着替える':'衣装を見る');link.type='button';link.onclick=()=>open(outfits.length?outfits.map(v=>v.i):colors.size?'hoodie':'outfit');
    const header=node('div','prize-title');header.append(title,link);box.append(header);
    if(fresh.length){
      const list=node('div','prize-list');
      for(const {i} of outfits){
        const tile=node('span');
        tile.append(DressArt.thumb(id,'outfit',i,0),(Festival.kpop(i)?Festival.titles+' ・ ':'')+names()[id].outfit[i]);list.append(tile);
      }
      for(const [name,{part,hex}] of colors){
        const tile=node('span'),chip=node('i');chip.style.background=hex;
        tile.append(chip,part+'・'+name);list.append(tile);
      }
      if(list.children.length>3){
        const more=node('button','prize-more','全'+list.children.length+'件を見る');
        more.type='button';more.setAttribute('aria-expanded','false');list.classList.add('compact');
        more.onclick=()=>{
          const compact=list.classList.toggle('compact');
          more.setAttribute('aria-expanded',String(!compact));
          more.textContent=compact?'全'+list.children.length+'件を見る':'閉じる';
        };
        box.append(list,more);
      }else box.append(list);
    }
    if(goal){
      const need=goal.key==='連続'?goal.target+'問連続正解':goal.label+' あと'+goal.remaining+goal.unit;
      box.append(node('p','',need+'で「'+(Festival.secret(goal.i)?'シークレット':names()[id].outfit[goal.i])+'」'));
    }
    host.prepend(box);
  }
  window.Wardrobe = {render,name:say,prizes,result,genres};
})();
