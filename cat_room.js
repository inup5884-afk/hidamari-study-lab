(() => {
  'use strict';

  const VIEW_W = 760;
  const VIEW_H = 504;
  const FACE_BOX = { x: 320, y: 135, w: 160, h: 135 };

  const ITEMS = Object.freeze([
    Object.freeze({ level: 1, id: 'cardboard', name: '\u3060\u3093\u30dc\u30fc\u30eb\u3070\u3053', kind: 'item' }),
    Object.freeze({ level: 2, id: 'zabuton', name: '\u3056\u3076\u3068\u3093', kind: 'item' }),
    Object.freeze({ level: 3, id: 'window', name: '\u307e\u3069', kind: 'item' }),
    Object.freeze({ level: 4, id: 'food-bowl', name: '\u3054\u306f\u3093\u306e \u304a\u3055\u3089\uff08\u306d\u3053\u5f62\uff09', kind: 'item' }),
    Object.freeze({ level: 5, id: 'makeover-5', name: '\u3082\u3088\u3046\u304c\u3048: \u3042\u305f\u305f\u304b\u3044\u6728\u306e\u5e8a\u3068\u8089\u7403\u304c\u3089\u306e\u58c1\u7d19', kind: 'makeover' }),
    Object.freeze({ level: 6, id: 'plant', name: '\u3057\u3087\u304f\u3076\u3064\uff08\u306d\u3053\u8349\uff09', kind: 'item' }),
    Object.freeze({ level: 7, id: 'curtain', name: '\u30ab\u30fc\u30c6\u30f3', kind: 'item' }),
    Object.freeze({ level: 8, id: 'bookshelf', name: '\u307b\u3093\u3060\u306a', kind: 'item' }),
    Object.freeze({ level: 9, id: 'yarn', name: '\u3051\u3044\u3068\u3060\u307e', kind: 'item' }),
    Object.freeze({ level: 10, id: 'makeover-10', name: '\u3082\u3088\u3046\u304c\u3048: \u307e\u308b\u3044\u8089\u7403\u30e9\u30b0\u3068\u3001\u4e8c\u8272\u306e\u58c1', kind: 'makeover' }),
    Object.freeze({ level: 11, id: 'lamp', name: '\u30e9\u30f3\u30d7', kind: 'item' }),
    Object.freeze({ level: 12, id: 'picture', name: '\u306d\u3053\u306e\u7d75\u306e \u304c\u304f\u3076\u3061', kind: 'item' }),
    Object.freeze({ level: 13, id: 'clock', name: '\u306d\u3053\u6642\u8a08', kind: 'item' }),
    Object.freeze({ level: 14, id: 'tower', name: '\u30ad\u30e3\u30c3\u30c8\u30bf\u30ef\u30fc', kind: 'item' }),
    Object.freeze({ level: 15, id: 'makeover-15', name: '\u3082\u3088\u3046\u304c\u3048: \u5bc4\u305b\u6728\u306e\u5e8a\u3001\u8170\u58c1\u3001\u30ac\u30fc\u30e9\u30f3\u30c9\uff08\u65d7\u304b\u3056\u308a\uff09', kind: 'makeover' }),
    Object.freeze({ level: 16, id: 'goldfish', name: '\u304d\u3093\u304e\u3087\u3070\u3061', kind: 'item' }),
    Object.freeze({ level: 17, id: 'sofa', name: '\u306d\u3053\u306e \u30bd\u30d5\u30a1', kind: 'item' }),
    Object.freeze({ level: 18, id: 'trophy', name: '\u30c8\u30ed\u30d5\u30a3\u30fc\u3060\u306a', kind: 'item' }),
    Object.freeze({ level: 19, id: 'chandelier', name: '\u30b7\u30e3\u30f3\u30c7\u30ea\u30a2\uff08\u732b\u8033\u306e\u5f62\uff09', kind: 'item' }),
    Object.freeze({ level: 20, id: 'makeover-20', name: '\u3082\u3088\u3046\u304c\u3048: \u3054\u3066\u3093\u3002\u91d1\u306e\u3075\u3061\u98fe\u308a\u3001\u661f\u7a7a\u306e\u5927\u304d\u306a\u7a93\u3001\u738b\u3055\u307e\u306e\u8d64\u3044\u3058\u3085\u3046\u305f\u3093\u3068\u738b\u51a0\u3064\u304d\u30af\u30c3\u30b7\u30e7\u30f3', kind: 'makeover' }),
  ]);

  const NS = 'http://www.w3.org/2000/svg';

  function clampLevel(level) {
    const n = Number(level);
    if (!Number.isFinite(n)) return 1;
    if (n < 1) return 1;
    if (n > 20) return 20;
    return Math.floor(n);
  }

  function makeoverTier(level) {
    const lv = clampLevel(level);
    if (lv >= 20) return 4;
    if (lv >= 15) return 3;
    if (lv >= 10) return 2;
    if (lv >= 5) return 1;
    return 0;
  }

  function hasItem(level, id) {
    const row = ITEMS.find(i => i.id === id);
    return row ? clampLevel(level) >= row.level : false;
  }

  function newItems(beforeLevel, afterLevel) {
    const before = clampLevel(beforeLevel);
    const after = clampLevel(afterLevel);
    if (after <= before) return Object.freeze([]);
    return Object.freeze(ITEMS.filter(i => i.level > before && i.level <= after));
  }

  function nextItem(level) {
    const lv = clampLevel(level);
    if (lv >= 20) return null;
    return ITEMS.find(i => i.level === lv + 1) || null;
  }

  function unlockedCount(level) {
    return ITEMS.filter(i => i.level <= clampLevel(level)).length;
  }

  function itemShownInRoom(level, item) {
    const lv = clampLevel(level);
    if (item.level > lv) return false;
    if (item.id === 'curtain' && hasItem(lv, 'makeover-20')) return false;
    return true;
  }

  function ariaItemList(level) {
    const names = ITEMS.filter(i => itemShownInRoom(level, i)).map(i => i.name);
    return names.length ? names.join('、') : 'まだ何もありません';
  }

  function elSvg(tag, attrs) {
    const node = document.createElementNS(NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === undefined || v === null) continue;
        node.setAttribute(k, String(v));
      }
    }
    return node;
  }

  const scenes = [
    {item:'cardboard', name:'はじまりの部屋', pose:'wave'},
    {item:'zabuton', name:'ひなたの座布団', pose:'rest'},
    {item:'bookshelf', name:'読書の部屋', pose:'read'},
    {item:'sofa', name:'夕暮れのリビング', pose:'rest'}
  ];
  const poses=[{id:'stand',name:'立つ',level:1},{id:'sit',name:'座る',level:1},{id:'wave',name:'手を振る',level:3},{id:'read',name:'読書',level:7}];
  let selectedPose='stand';
  // Ground contacts measured on DressArt's 520 x 720 room figures. Keep the
  // shadows on the floor when the character bounces, and above any fitted rug.
  let shadowSerial=0;
  function floorShadow(figure){
    const id=figure.dataset.guest||figure.dataset.roomId;
    const boy=id==='cat'||window.FriendRoster?.some(f=>f.id===id&&f.boy);
    const pose=figure.dataset.pose;
    const seated=pose==='sit'||pose==='read';
    const box=figure.viewBox.baseVal;
    const width=figure.width.baseVal.value,height=figure.height.baseVal.value;
    const scale=Math.min(width/box.width,height/box.height);
    const x=figure.x.baseVal.value+(width-box.width*scale)/2;
    const y=figure.y.baseVal.value+(height-box.height*scale)/2;
    const layer=elSvg('g',{class:'cr-room-cat-shadow','pointer-events':'none','aria-hidden':'true',
      transform:'translate('+x+' '+y+') scale('+scale+')'});
    const key='room-shadow-'+(++shadowSerial);
    const fade=elSvg('radialGradient',{id:key});
    for(const [offset,opacity] of [[0,1],[.48,.75],[.8,.22],[1,0]]){
      fade.append(elSvg('stop',{offset,'stop-color':'#482235','stop-opacity':opacity}));
    }
    layer.append(fade);
    function shade(cx,cy,rx,ry,opacity){
      layer.append(elSvg('ellipse',{cx,cy,rx,ry,fill:'url(#'+key+')',opacity}));
    }
      if(figure.querySelector('[data-costume]')){
        // Paper-doll outfits have two planted feet and a four-legged chair.
        shade(260,691,seated?171:119,22,.28);
        for(const side of [-1,1]){
          if(seated)shade(260+side*114,684,18,6,.46);
          shade(260+side*36,694,43,9,.5);
        }
      }else if(seated&&boy){
      // Both seated poses share a low, round cushion.
      const center=pose==='read'?251:255;
      shade(center+6,657,211,58,.27);
      shade(center,648,193,58,.44);
    }else if(seated){
      shade(266,671,144,40,.26);
      for(const side of [-1,1]){
        shade(260+side*80,671,21,7,.50); // stool foot
        shade(260+side*22,694,31,9,.52); // toe
      }
    }else{
      shade(272,690,boy?168:139,27,.26);
      if(boy){
        const center=pose==='wave'?261:260;
        for(const side of [-1,1])shade(center+side*40,694,54,11,.52);
      }else if(pose==='wave'){
        shade(256,694,40,11,.55);
        shade(326,681,49,18,.12); // raised sneaker
      }else{
        for(const side of [-1,1])shade(260+side*23,693,33,10,.53);
      }
    }
    return layer;
  }
  function roomCharacter(saved=StudyProgress.readWardrobe(StudyProgress.read().state),pose=selectedPose){
    const figure=DressArt.posed(saved,pose);
    figure.dataset.roomId=saved.character;
    for(const [key,v] of Object.entries({width:360,height:380,x:220,y:44,class:'cr-room-cat'}))figure.setAttribute(key,v);
    return figure;
  }
  function backdrop(index){
    const sheet=['rooms.webp','room-special.webp','room-interiors.webp','room-clear.webp'][Math.floor(index/4)];
    index%=4;
    return elSvg('image',{href:'home/'+sheet,width:1536,height:1024,
      x:-4-(index%2)*768,y:-4-Math.floor(index/2)*512});
  }
  // Previews have an independent pose and must not affect the saved room.
  function exampleFigure(room,look,pose,center,mood){
    const figure=roomCharacter(look,pose);
    figure.setAttribute('x',center-180);
    figure.setAttribute('y',80);
    if(mood)window.applyFaceMood(figure.querySelector('[data-head]'),look.character,look[look.character].hair,mood,elSvg);
    room.append(floorShadow(figure),figure);
  }
  function illustratedRoom(level) {
    const index=scenes.reduce((i,scene,n)=>hasItem(level,scene.item)?n:i,0);
    const room=elSvg('svg',{class:'cr-illustration',viewBox:'0 0 760 504','data-pose':selectedPose});
    const sprite=roomCharacter();
    sprite.setAttribute('x',200);
    sprite.setAttribute('y',80);
    const state=StudyProgress.read().state;
    // The original scenes already include mats, a cardboard box or a light string.
    // Use their bare variants when the player decorates that space.
    const {equipped}=StudyProgress.campusView(state);
    const bare=equipped.rug||(index===0&&equipped.toy)||(index===3&&equipped.wall);
    room.append(backdrop(bare?index+12:index),sprite);
    RoomLife.decorate(room,state,index===1&&!bare);
    sprite.before(floorShadow(sprite));
    const guest=room.querySelector('.rl-guest');
    if(guest)sprite.before(floorShadow(guest));
    CampusShop.decorate(room,state);
    return room;
  }

  // Back to front. Put small pieces in front of the bookcase or sofa and
  // leave the middle aisle clear in all poses, even with every reward unlocked.
  const furnishings=[
    ['makeover-10',107,394,540,107,'rug'],
    ['makeover-15',150,2,411,81,'wall','hidamari'],
    ['chandelier',322,-4,99,93,'none'],
    ['picture',166,94,98,110,'wall'],
    ['clock',504,85,83,118,'wall'],
    ['trophy',618,62,103,108,'wall'],
    ['bookshelf',573,186,178,229,'floor'],
    ['tower',3,139,182,282,'floor'],
    ['lamp',467,220,89,193,'floor'],
    ['sofa',503,288,246,168,'floor'],
    ['goldfish',155,281,113,153,'floor'],
    ['cardboard',6,366,137,102,'floor'],
    ['plant',140,329,86,91,'floor'],
    ['zabuton',531,415,158,75,'floor'],
    ['food-bowl',175,432,98,57,'floor'],
    ['yarn',461,425,76,64,'floor']
  ];
  function buildSvg(level,popIds){
    const room=elSvg('svg',{class:'cr-illustration',viewBox:'0 0 '+VIEW_W+' '+VIEW_H,
      'aria-hidden':'true','data-pose':selectedPose});
    const palace=hasItem(level,'makeover-20');
    // Empty attic, window, paw wallpaper, curtains, parquet and finally the palace.
    const index=[[20,7],[15,11],[7,10],[5,9],[3,8],[1,12]].find(([min])=>level>=min)[1];
    let wall=backdrop(index);
    // Architectural upgrades are baked into the scenery, including the floor.
    for(const item of ITEMS){
      const {id}=item;
      if(!['window','makeover-5','curtain','makeover-20'].includes(id)||!itemShownInRoom(level,item))continue;
      const wrap=elSvg('g',{'data-cr-id':id});
      wrap.append(wall);
      wall=wrap;
    }
    room.append(wall);
    for(const [id,x,y,w,h,shadow,key=id] of furnishings){
      if(!hasItem(level,id))continue;
      const layer=elSvg('g',{'data-cr-id':id});
      let position=[x,y,w,h];
      if(id==='plant'&&level>=16)position=[96,393,87,92];
      if(id==='cardboard'&&level>=16)position=[3,372,115,92];
      if(id==='lamp'&&level<17)position=[464,193,104,225];
      if(id==='makeover-15'&&level>=19)position=[118,0,217,60];
      if(id==='zabuton'&&level<17)position=[531,387,186,100];
      if(palace){
        if(id==='tower')position=[0,137,177,283];
        if(id==='sofa')position=[482,275,165,125];
        if(id==='zabuton')position=[546,423,143,69];
        if(id==='makeover-10')position=[147,393,470,101];
        if(id==='bookshelf')position=[550,185,165,214];
      }
      layer.append(RoomArt.sprite(key,...position,shadow));
      room.append(layer);
    }
    const figure=roomCharacter();
    figure.setAttribute('x',200);
    figure.setAttribute('y',80);
    room.append(floorShadow(figure),figure);
    if(popIds)room.querySelectorAll('[data-cr-id]').forEach(node=>{
      if(popIds.includes(node.dataset.crId))node.classList.add('cr-pop');
    });
    return room;
  }

  function mount(container) {
    if (!container) return { setLevel() {}, setCatImage() {}, destroy() {} };
    const art = document.createElement('div');
    art.className = 'cr-art';
    art.setAttribute('role', 'img');
    const wrap = document.createElement('div');
    wrap.className = 'cr-mount';
    wrap.append(art);
    container.appendChild(wrap);

    let currentLevel = 1, currentLook = 'cat', illustrated = true;
    let catHref = '';
    let destroyed = false;

    function render(popIds) {
      if(illustrated){
        const scene=scenes.filter(row=>hasItem(currentLevel,row.item)).pop();
        art.replaceChildren(illustratedRoom(currentLevel));
        art.setAttribute('aria-label',scene.name+'・'+poses.find(p=>p.id===selectedPose).name);
        return;
      }
      art.replaceChildren(buildSvg(currentLevel,popIds));
      const lv = clampLevel(currentLevel);
      art.setAttribute('aria-label', `レベル${lv}のねこのへや。あるもの: ${ariaItemList(lv)}`);
      const title = art.querySelector('title');
      if (title) title.textContent = ariaItemList(lv);
      else {
        const t = elSvg('title');
        t.textContent = ariaItemList(lv);
        art.querySelector('svg')?.prepend(t);
      }
    }

    function setLevel(level, animate = true, look = currentLook, useIllustration = illustrated) {
      illustrated = useIllustration;
      currentLook = look;
      if (destroyed) return;
      const before = currentLevel;
      const after = clampLevel(level);
      const pops = animate ? newItems(before, after).map(i => i.id) : [];
      currentLevel = after;
      render(pops.length ? pops : null);
    }

    function setCatImage(dataUrl) {
      if (destroyed) return;
      catHref = typeof dataUrl === 'string' && dataUrl ? dataUrl : '';
      const image = art.querySelector('.cr-room-cat-image');
      const fallback = art.querySelector('.cr-room-cat');
      if (image) {
        image.setAttribute('href', catHref);
        image.style.display = catHref ? '' : 'none';
      }
      if (fallback) fallback.style.display = catHref ? 'none' : '';
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      wrap.remove();
    }

    render(null);
    function setPose(id){
      if(!poses.some(p=>p.id===id&&p.level<=currentLevel))return;
      selectedPose=id;
      render(null);
    }
    return { setLevel, setCatImage, destroy, setPose };
  }

  function renderNext(container, level, illustrated=false) {
    if (!container) return;
    const lv = clampLevel(level);
    const next = nextItem(lv);
    container.replaceChildren();
    const plate = document.createElement('div');
    plate.className = 'cr-next-plate';
    const line = document.createElement('p');
    line.className = 'cr-next-line';
    line.textContent = next ? `Lv ${next.level} で ${next.name}` : 'ぜんぶ そろいました！';
    const count = document.createElement('p');
    count.className = 'cr-next-count';
    count.textContent = `${unlockedCount(lv)} / 20`;
    if(illustrated){
      const upcoming=scenes.find(scene=>!hasItem(lv,scene.item));
      const current=scenes.filter(scene=>hasItem(lv,scene.item)).pop();
      line.textContent=current.name;
      count.textContent=upcoming?'Lv.'+ITEMS.find(item=>item.id===upcoming.item).level+' で「'+upcoming.name+'」を解放':'すべての部屋を解放！';
    }
    plate.append(line, count);
    container.append(plate);
  }

  // Existing installations keep their original unprefixed pose keys until an import.
  const poseKey=(id,state)=>'hidamari.pose.'+(state.roomAlbumId?state.roomAlbumId+'.':'')+id;
  function readPose(id,state){
    let pose;
    try{pose=localStorage.getItem(poseKey(id,state))}catch{}
    pose=pose||state.roomPoses?.[id];
    return poses.some(p=>p.id===pose)?pose:'stand';
  }
  window.CatRoom = Object.freeze({
    poseKey, readPose,
    ITEMS,poses,backdrop,exampleFigure,
    mount,
    newItems,
    nextItem,
    renderNext,
    _probe: Object.freeze({ clampLevel, makeoverTier, FACE_BOX, VIEW_W, VIEW_H }),
  });
})();
