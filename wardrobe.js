(() => {
  const roster=window.FriendRoster||[];
  const say = (key) => ({character:'キャラ',accessory:'アクセ',pose:'ポーズ',hoodie:'服の色',pants:'ズボン色',cat:'ソル',girl:'セレナ',luna:'ルナ',hair:'\u9aea\u578b',outfit:'\u8863\u88c5',color:'\u9aea\u8272'}[key] || roster.find(f=>f.id===key)?.name || key);
  const names = () => window.DressArt?.names || {};
  const levels = () => window.StudyProgress?.WARDROBE_LEVELS || {};
  const lengthFor = (character, kind) => names()[character]?.[kind]?.length || (kind === 'color' ? 8 : character === 'cat' ? 10 : kind === 'hair' ? 4 : 10);
  const node = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  };

  function render(container, state, onSave, palettes) {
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
    const ids=['cat','girl','luna',...roster.map(f=>f.id)];
    const saved=Object.fromEntries(ids.map(id=>[id,{...savedWardrobe[id],pose:savedPose(id)}]));
    let character=savedWardrobe.character;
    let savedCharacter = character;
    let selection = {...saved[character]};
    let tab = 'character';
    let saving = false;
    let statusText = '';

    const root = node('div','wardrobe-root');
    const switcher = node('div','wardrobe-characters');
    switcher.setAttribute('role','group');
    switcher.setAttribute('aria-label','キャラクターを選ぶ');
    const chooser=node('div','wardrobe-chooser');
    const filters=node('div','wardrobe-filters');
    const isBoy=id=>id==='cat'||roster.some(f=>f.id===id&&f.boy);
    let boys=isBoy(character);
    const drafts=new Map(), recent=new Map([[boys,character]]);
    function choose(id){
      if(character===id||!id)return;
      drafts.set(character,selection);
      character=id;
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
      button.onclick=()=>{boys=male;applyFilter();choose(recent.get(male)||ids.find(id=>isBoy(id)===male))};
      filters.append(button);
    }
    chooser.append(filters,switcher);
    const preview = node('section','wardrobe-preview');
    preview.setAttribute('aria-label','\u3057\u3061\u3083\u304f\u3057\u306e\u30d7\u30ec\u30d3\u30e5\u30fc');
    const previewArt = node('div','wardrobe-preview-art');
    const previewCaption = node('p','wardrobe-preview-caption');
    preview.append(previewArt,previewCaption);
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
    const required=id=>entranceGoals[id]&&!wardrobeLevel(state,id,currentLevel)?'入試 '+entranceGoals[id]+'問':'';
    function unlocked(kind,index){
      const allowed=wardrobeLevel(state,character,currentLevel);
      if(kind==='accessory')return allowed>0&&stars>=StudyProgress.ACCESSORY_UNLOCK_STARS[index];
      return allowed>0&&(cloth[kind]||kind==='outfit'?currentLevel:allowed)>=minLevelFor(character,kind,index);
    }
    function lockText(kind,i){
      if(required(character))return required(character);
      if(kind==='accessory')return 'あと★'+Math.max(0,StudyProgress.ACCESSORY_UNLOCK_STARS[i]-stars);
      return 'Lv.'+minLevelFor(character,kind,i);
    }
    function canSave(){return Object.keys(selection).every(k=>unlocked(k,selection[k]))}
    function itemName(kind,index){if(cloth[kind])return cloth[kind].find(c=>c.id===index).name;const value=names()[character]?.[kind]?.[index];return typeof value==='string'&&value.trim()?value:`${index+1}`}
    for(const id of ids){
      const button=node('button','wardrobe-character');
      const level=minLevelFor(id,'hair',0);
      button.type='button';
      button.append(node('span','',say(id)));
      if(wardrobeLevel(state,id,currentLevel)<level)button.append(node('small','',required(id)||'Lv.'+level));
      button.addEventListener('click',()=>choose(id));
      switcher.append(button);
    }
    function update(){
      const focused=document.activeElement;
      const restore=[switcher,tabs,grid].find(group=>group.contains(focused));
      const focusIndex=restore?[...restore.children].indexOf(focused):-1;
      ids.forEach((id,i)=>switcher.children[i].setAttribute('aria-pressed',String(character===id)));
      previewArt.replaceChildren();
      const art=window.DressArt?.draw?.(character,selection.hair,selection.outfit,selection.pose,selection.color,selection);
      if(art instanceof Node)previewArt.append(art);
      const details=[['hair','color'],['outfit'],['accessory','pose']].map(parts=>
        node('span','wardrobe-detail',parts.filter(k=>selection[k]!=='none').map(k=>itemName(k,selection[k])).join(' ・ ')));
      previewCaption.replaceChildren(node('strong','',say(character)),...details);
      if(!canSave()){
        const need=Object.keys(selection).filter(k=>!unlocked(k,selection[k]));
        const req=need.filter(k=>k!=='accessory').map(k=>minLevelFor(character,k,selection[k]));
        const locks=[];
        if(req.length)locks.push('勉強 Lv.'+Math.max(...req));
        if(need.includes('accessory'))locks.push(lockText('accessory',selection.accessory));
        const goal=required(character)?'物語 第'+(StudyProgress.storyRoster.indexOf(character)+1)+'巻 または 入試であと'+(entranceGoals[character]-total)+'問正解':locks.join(' ・ ')+' で解放';
        previewCaption.append(node('span','wardrobe-trial',goal));
      }
      tabs.replaceChildren();
      for(const kind of ['character','hair','color','outfit','hoodie','pants','accessory','pose']){
        const button=node('button','wardrobe-tab',say(kind));
        button.type='button';button.setAttribute('role','tab');button.setAttribute('aria-selected',String(tab===kind));
        button.addEventListener('click',()=>{tab=kind;grid.scrollTop=0;update()});tabs.append(button);
      }
      chooser.hidden=tab!=='character';grid.hidden=!chooser.hidden;
      const scroll=grid.scrollTop;
      grid.replaceChildren();grid.dataset.kind=tab;
      const choices=tab==='character'?[]:cloth[tab]?cloth[tab].map(c=>c.id):
        tab==='outfit'?outfitChoices:Array.from({length:lengthFor(character,tab)},(_,i)=>i);
      for(const i of choices){
        const isOpen=unlocked(tab,i),button=node('button','wardrobe-option');
        button.type='button';button.setAttribute('aria-pressed',String(selection[tab]===i));
        const title=itemName(tab,i);
        button.setAttribute('aria-label',say(tab)+' '+title+(isOpen?'':' ・ '+lockText(tab,i)));
        const thumb=node('span','wardrobe-thumb');
        if(tab==='accessory'){
          button.dataset.accessory=i;
          thumb.append(DressArt.accessoryIcon(i));
        }else if(tab==='pose'){
          button.dataset.pose=i;
          thumb.append(DressArt.draw(character,selection.hair,selection.outfit,i,selection.color,selection));
        }else if(cloth[tab])thumb.style.backgroundColor=cloth[tab].find(c=>c.id===i).color;
        else thumb.append(DressArt.thumb(character,tab,i,selection.color,selection.hair,selection));
        button.append(thumb,node('span','wardrobe-option-label',tab==='outfit'?(i===0?'無地':'おしゃれ'):itemName(tab,i)));
        if(!isOpen)button.append(node('span','wardrobe-lock',lockText(tab,i)));
        button.addEventListener('click',()=>{selection={...selection,[tab]:i};statusText='';update()});
        grid.append(button);
      }
      grid.scrollTop=scroll;
      save.disabled=saving||!canSave()||(character===savedCharacter&&Object.keys(selection).every(k=>selection[k]===saved[character][k]));
      save.textContent=saving?'\u4fdd\u5b58\u4e2d\u2026':'\u3053\u306e\u3059\u304c\u305f\u3067\u4fdd\u5b58';
      status.textContent=statusText||(!canSave()?'未解放のアイテムを試着中':save.disabled?'着用中':'試着中 ・ 保存すると部屋に反映');
      if(tab==='accessory'&&!statusText)status.textContent='★ '+stars+'　'+status.textContent;
      for(const button of root.querySelectorAll('button:not(.wardrobe-save)'))button.disabled=saving;
      if(focusIndex>=0)restore.children[focusIndex]?.focus({preventScroll:true});
    }
    save.addEventListener('click',async()=>{
      if(saving||!canSave()||typeof onSave!=='function')return;
      saving=true;statusText='';update();
      try{
        const ok=await onSave(character,selection.hair,selection.outfit,selection.color,selection.hoodie,selection.pants,selection.accessory,selection.pose);
        if(ok){saved[character]={...selection};savedCharacter=character;statusText='\u3053\u306e\u3059\u304c\u305f\u3067\u4fdd\u5b58\u3057\u305f\u3088'}
        else statusText='\u4fdd\u5b58\u3067\u304d\u306a\u304b\u3063\u305f\u3088\u3002\u3082\u3046\u3044\u3061\u3069\u305f\u3081\u3057\u3066\u306d';
      }catch{statusText='\u4fdd\u5b58\u3067\u304d\u306a\u304b\u3063\u305f\u3088\u3002\u3082\u3046\u3044\u3061\u3069\u305f\u3081\u3057\u3066\u306d'}
      finally{saving=false;update()}
    });
    root.append(preview,tabs,chooser,grid,status,save);
    container.append(root);
    update();
    applyFilter();
    const active=switcher.children[ids.indexOf(character)];
    switcher.scrollTop=active.offsetTop-3;
  }

  window.Wardrobe = {render,name:say};
})();
