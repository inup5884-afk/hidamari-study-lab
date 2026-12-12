(() => {
  const say = (key) => ({cat:'ソル',girl:'セレナ',luna:'ルナ',hair:'\u9aea\u578b',outfit:'\u8863\u88c5',color:'\u9aea\u8272'}[key] || key);
  const names = () => window.DressArt?.names || {};
  const levels = () => window.StudyProgress?.WARDROBE_LEVELS || {};
  const lengthFor = (character, kind) => names()[character]?.[kind]?.length || (kind === 'color' ? 8 : character === 'cat' ? 10 : kind === 'hair' ? 4 : 10);
  const minLevelFor = (character, kind, index) => {
    const arr = levels()[character]?.[kind];
    const value = Array.isArray(arr) ? Number(arr[index]) : 1;
    return Number.isFinite(value) && value > 0 ? value : 1;
  };
  const safeIndex = (value, max) => Number.isInteger(value) && value >= 0 && value < max ? value : 0;
  const node = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  };

  function render(container, state, onSave) {
    if (!container) return;
    container.replaceChildren();
    const experience = window.StudyProgress?.experienceLevelView(state?.experienceTotal || 0) || {level:1};
    const currentLevel = Number.isInteger(experience.level) ? experience.level : 1;
    const savedWardrobe = window.StudyProgress?.readWardrobe(state) || {character:'cat',cat:{hair:0,outfit:0,color:0},girl:{hair:0,outfit:0,color:0},luna:{hair:0,outfit:0,color:0}};
    const saved = {
      cat:{hair:safeIndex(savedWardrobe.cat?.hair,lengthFor('cat','hair')),outfit:safeIndex(savedWardrobe.cat?.outfit,lengthFor('cat','outfit')),color:safeIndex(savedWardrobe.cat?.color,lengthFor('cat','color'))},
      girl:{hair:safeIndex(savedWardrobe.girl?.hair,lengthFor('girl','hair')),outfit:safeIndex(savedWardrobe.girl?.outfit,lengthFor('girl','outfit')),color:safeIndex(savedWardrobe.girl?.color,lengthFor('girl','color'))},
      luna:{hair:safeIndex(savedWardrobe.luna?.hair,lengthFor('luna','hair')),outfit:safeIndex(savedWardrobe.luna?.outfit,lengthFor('luna','outfit')),color:safeIndex(savedWardrobe.luna?.color,lengthFor('luna','color'))}
    };
    let character = ['cat','girl','luna'].includes(savedWardrobe.character) ? savedWardrobe.character : 'cat';
    let savedCharacter = character;
    let selection = {...saved[character]};
    let tab = 'hair';
    let saving = false;
    let statusText = '';

    const root = node('div','wardrobe-root');
    const switcher = node('div','wardrobe-characters');
    switcher.setAttribute('role','group');
    switcher.setAttribute('aria-label','\u304d\u3087\u3046\u3060\u3044\u3092\u3048\u3089\u3076');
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

    function unlocked(kind,index){return currentLevel>=minLevelFor(character,kind,index)}
    function canSave(){return unlocked('hair',selection.hair)&&unlocked('color',selection.color)&&unlocked('outfit',selection.outfit)}
    function itemName(kind,index){const value=names()[character]?.[kind]?.[index];return typeof value==='string'&&value.trim()?value:`${index+1}`}
    function update(){
      const focused=document.activeElement;
      const restore=[switcher,tabs,grid].find(group=>group.contains(focused));
      const focusIndex=restore?[...restore.children].indexOf(focused):-1;
      switcher.replaceChildren();
      for (const id of ['cat','girl','luna']) {
        const button=node('button','wardrobe-character',say(id));
        button.type='button';button.setAttribute('aria-pressed',String(character===id));
        button.addEventListener('click',()=>{if(character===id)return;character=id;selection={...saved[id]};statusText='';update()});
        switcher.append(button);
      }
      previewArt.replaceChildren();
      const art=window.DressArt?.draw?.(character,selection.hair,selection.outfit,'wave',selection.color);
      if(art instanceof Node)previewArt.append(art);
      const kinds=['hair','color','outfit'];
      previewCaption.replaceChildren(...kinds.map(kind=>node('span','wardrobe-detail',itemName(kind,selection[kind]))));
      const needed=Math.max(...kinds.map(kind=>minLevelFor(character,kind,selection[kind])));
      if(!canSave())previewCaption.append(node('span','wardrobe-trial','試着中 · Lv.'+needed+' で解放'));
      tabs.replaceChildren();
      for(const kind of ['hair','color','outfit']){
        const button=node('button','wardrobe-tab',say(kind));
        button.type='button';button.setAttribute('role','tab');button.setAttribute('aria-selected',String(tab===kind));
        button.addEventListener('click',()=>{tab=kind;update()});tabs.append(button);
      }
      grid.replaceChildren();grid.dataset.kind=tab;
      const count=lengthFor(character,tab);
      for(let i=0;i<count;i++){
        const isOpen=unlocked(tab,i),button=node('button','wardrobe-option');
        button.type='button';button.setAttribute('aria-pressed',String(selection[tab]===i));
        button.setAttribute('aria-label',`${say(tab)} ${itemName(tab,i)}${isOpen?'':' · '+ '\u30ec\u30d9\u30eb '+minLevelFor(character,tab,i)+' \u3067\u3072\u3089\u304f'}`);
        const artThumb=window.DressArt.thumb(character,tab,i,selection.color,selection.hair);
        if(artThumb instanceof Node){const thumb=node('span','wardrobe-thumb');thumb.append(artThumb);button.append(thumb)}
        const label=node('span','wardrobe-option-label',`${i+1}`);button.append(label);
        if(!isOpen){const lock=node('span','wardrobe-lock',`Lv.${minLevelFor(character,tab,i)}`);button.append(lock)}
        button.addEventListener('click',()=>{selection={...selection,[tab]:i};statusText='';update()});
        grid.append(button);
      }
      save.disabled=saving||!canSave()||(character===savedCharacter&&selection.hair===saved[character].hair&&selection.outfit===saved[character].outfit&&selection.color===saved[character].color);
      save.textContent=saving?'\u4fdd\u5b58\u4e2d\u2026':'\u3053\u306e\u3059\u304c\u305f\u3067\u4fdd\u5b58';
      status.textContent=statusText||(!canSave()?'まだ保存できないアイテムを試着中です':'');
      for(const button of root.querySelectorAll('button:not(.wardrobe-save)'))button.disabled=saving;
      if(focusIndex>=0)restore.children[focusIndex]?.focus({preventScroll:true});
    }
    save.addEventListener('click',async()=>{
      if(saving||!canSave()||typeof onSave!=='function')return;
      saving=true;statusText='';update();
      try{
        const ok=await onSave(character,selection.hair,selection.outfit,selection.color);
        if(ok){saved[character]={...selection};savedCharacter=character;statusText='\u3053\u306e\u3059\u304c\u305f\u3067\u4fdd\u5b58\u3057\u305f\u3088'}
        else statusText='\u4fdd\u5b58\u3067\u304d\u306a\u304b\u3063\u305f\u3088\u3002\u3082\u3046\u3044\u3061\u3069\u305f\u3081\u3057\u3066\u306d';
      }catch{statusText='\u4fdd\u5b58\u3067\u304d\u306a\u304b\u3063\u305f\u3088\u3002\u3082\u3046\u3044\u3061\u3069\u305f\u3081\u3057\u3066\u306d'}
      finally{saving=false;update()}
    });
    root.append(switcher,preview,tabs,grid,save,status);
    container.append(root);
    update();
  }

  window.Wardrobe = {render};
})();
