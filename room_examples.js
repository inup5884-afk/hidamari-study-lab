(() => {
  'use strict';
  const ns='http://www.w3.org/2000/svg';
  function svg(tag,attrs={}){
    const node=document.createElementNS(ns,tag);
    for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
    return node;
  }
  // One postcard per reward. Crops and character centres use the room's
  // 760×504 viewBox. The offset maps the furniture accents to the painted room.
  const sets={
    cardboard:    [0,324,'wink',  '0 293 158 158',   'translate(-89 53) scale(.87)'],
    zabuton:      [8,300,'clap',  '419 315 231 184','translate(-49 31)'],
    window:       [1,310,'happy', '0 63 171 138',    'translate(-221 -3) scale(.89)'],
    'food-bowl':  [1,535,'idea',  '589 341 156 104', 'translate(356 12)'],
    'makeover-5': [9,392,'thumb', '213 58 250 233'],
    plant:        [2,352,'happy', '68 191 174 224',  'translate(-20 -26)'],
    curtain:      [2,344,'wink',  '0 64 208 165',     'translate(-52 34)'],
    bookshelf:    [2,462,null,    '546 20 214 373',  'translate(-12 -22)'],
    yarn:         [2,362,'happy', '445 352 159 135','translate(21 51)'],
    'makeover-10':[10,380,'thumb','69 278 626 224','translate(-131 59)'],
    lamp:         [3,364,null,    '82 164 134 153',  'translate(-402 5)'],
    picture:      [1,342,'wink',  '434 69 192 194',  'translate(428 29)'],
    clock:        [2,304,'idea',  '403 38 195 204','translate(-205 5)'],
    tower:        [5,490,'happy', '67 58 308 365',  'translate(-37 -139)'],
    'makeover-15':[11,383,'clap', '147 0 456 144'],
    goldfish:     [4,334,'idea',  '494 138 225 195','translate(-110 -9)'],
    sofa:         [3,349,'clap',  '445 207 294 219', 'translate(-30 -56)'],
    trophy:       [2,438,'star',  '145 60 190 194',  'translate(22 -26)'],
    chandelier:   [6,331,'happy', '422 32 229 210', 'translate(130 66)'],
    'makeover-20':[7,318,'cup',   '222 10 340 260', 'translate(-132 7)'],
    picnic:       [1,395,'wink'], blossom:[2,398,'happy'], starlight:[0,380,'star'],
    calico:       [1,290,'happy'],bunny:[2,312,'clap'],teddy:[3,343,null],
    mint:         [0,378,'wink'],peach:[2,376,'happy'],midnight:[1,388,'star']
  };
  const labels={
    cardboard:'段ボール箱',zabuton:'座布団',window:'窓','food-bowl':'ごはんのお皿',
    'makeover-5':'肉球の壁紙',plant:'ねこ草',curtain:'カーテン',bookshelf:'本棚',yarn:'毛糸玉',
    'makeover-10':'肉球ラグ',lamp:'ランプ',picture:'ねこの絵',clock:'ねこ時計',tower:'キャットタワー',
    'makeover-15':'ひだまりの旗',goldfish:'金魚鉢',sofa:'ねこソファ',trophy:'トロフィー',
    chandelier:'シャンデリア','makeover-20':'星空のごてん'
  };
  const nameOf=item=>labels[item.id]||item.name;
  // Entries without a separate layer are already painted into the background.
  const props={
    zabuton:['zabuton',437,355,195,116,'floor'],
    yarn:['yarn',462,370,118,100,'floor'],
    'makeover-10':['makeover-10',98,371,564,128,'rug'],
    picture:['picture',454,71,144,166],
    clock:['clock',435,54,126,179],
    'makeover-15':['hidamari',147,5,454,101],
    trophy:['trophy',164,66,138,144]
  };
  function photo(item,look){
    const {id,slot}=item;
    if(!look&&slot)return CampusShop.illustration(item,true);
    const [index,x,mood,crop,offset]=sets[id];
    const room=svg('svg',{viewBox:look?'0 0 760 504':crop,'aria-hidden':'true',
      preserveAspectRatio:look?'xMidYMid meet':'xMidYMid slice'});
    const backdrop=CatRoom.backdrop(slot==='rug'?index+12:index);
    room.append(backdrop);
    if(slot){
      room.append(CampusShop.illustration(item,false));
    }else{
      const featured=props[id]?RoomArt.sprite(...props[id]):backdrop;
      featured.setAttribute('data-cr-id',id);
      if(featured!==backdrop)room.append(featured);
    }
    if(!look)return room;
    const {pose}=RoomMoments.entries[id];
    room.dataset.item=id;
    room.dataset.pose=pose;
    const effects=svg('g',offset?{transform:offset}:{});
    RoomMoments.accent(effects,id);
    room.append(effects);
    CatRoom.exampleFigure(room,look,pose,x,mood);
    return room;
  }
  const byId=id=>document.getElementById(id);
  const open=byId('roomExamplesOpen');
  const album=document.createElement('dialog');
  album.id='roomExamples';
  album.setAttribute('aria-labelledby','exampleTitle');
  album.innerHTML=`
    <header><h2 id="exampleTitle">お部屋アルバム</h2><button id="roomExamplesClose" aria-label="閉じる" autofocus>×</button></header>
    <nav aria-label="作例の種類"><button data-category="furniture">レベル家具 <span>${CatRoom.ITEMS.length}</span></button>
    <button data-category="shop">ショップ <span>${CampusShop.items.length}</span></button></nav>
    <div id="roomExampleScene"></div>
    <div class="album-caption" aria-live="polite" aria-atomic="true">
      <button class="album-prev" aria-label="前の作例"></button>
      <div><small></small><strong></strong></div>
      <button class="album-next" aria-label="次の作例"></button>
      <p></p>
    </div>
    <div class="album-strip" role="group" aria-label="アイテムを選ぶ"></div>
    <footer>作例を見てもコインは減りません</footer>`;
  document.body.append(album);
  const strip=album.querySelector('.album-strip');
  const caption=album.querySelector('.album-caption');
  const categories={furniture:CatRoom.ITEMS,shop:CampusShop.items};
  const tabs=album.querySelectorAll('[data-category]');
  let category='furniture',index=0,look,owned,level;
  const last={furniture:0,shop:0};
  function select(i){
    const items=categories[category];
    index=(i+items.length)%items.length;
    last[category]=index;
    const item=items[index],moment=RoomMoments.entries[item.id];
    const status=item.slot ? (owned.includes(item.id)?'持っているよ':item.price+'コイン') :
      'Lv.'+item.level+(level<item.level?' で解放':' 解放済み');
    byId('roomExampleScene').replaceChildren(photo(item,look));
    caption.querySelector('small').textContent=nameOf(item)+' ・ '+status;
    caption.querySelector('strong').textContent=moment.title;
    caption.querySelector('p').textContent=moment.line;
    [...strip.children].forEach((button,n)=>button.setAttribute('aria-pressed',String(index===n)));
    const active=strip.children[index];
    strip.scrollLeft=active.offsetLeft+(active.offsetWidth-strip.clientWidth)/2;
  }
  function switchTo(key){
    category=key;
    for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.category===category));
    strip.replaceChildren();
    for(const [i,item] of categories[key].entries()){
      const card=document.createElement('button');
      card.dataset.example=item.id;
      const label=document.createElement('span');
      label.textContent=nameOf(item);
      card.append(photo(item),label);
      card.onclick=()=>select(i);
      strip.append(card);
    }
    select(last[key]);
  }
  function show(){
    const state=StudyProgress.read().state||{};
    look=StudyProgress.readWardrobe(state);
    owned=StudyProgress.campusView(state).owned;
    level=StudyProgress.experienceLevelView(state.experienceTotal||0).level;
    album.showModal();
    switchTo(category);
  }
  open.onclick=()=>{
    history.pushState({...history.state,roomAlbum:true},'');
    show();
  };
  function dismiss(){
    if(history.state?.roomAlbum)history.back();
    else album.close();
  }
  byId('roomExamplesClose').onclick=dismiss;
  album.oncancel=e=>{e.preventDefault();dismiss()};
  album.onclose=()=>{
    if(album.open)return;
    byId('roomExampleScene').replaceChildren();
    strip.replaceChildren();
    open.focus({preventScroll:true});
  };
  window.addEventListener('popstate',e=>{
    if(album.open){
      e.stopImmediatePropagation();
      album.close();
    }else if(e.state?.roomAlbum){
      e.stopImmediatePropagation();
      show();
    }
  },true);
  for(const tab of tabs)tab.onclick=()=>switchTo(tab.dataset.category);
  album.querySelector('.album-prev').onclick=()=>select(index-1);
  album.querySelector('.album-next').onclick=()=>select(index+1);
  album.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    select(index+(e.key==='ArrowRight'?1:-1));
    if(strip.contains(e.target))strip.children[index].focus({preventScroll:true});
  });
  const stage=byId('roomExampleScene');
  let startX;
  stage.onpointerdown=e=>{if(e.isPrimary){startX=e.clientX;stage.setPointerCapture(e.pointerId)}};
  stage.onpointercancel=()=>{startX=undefined};
  stage.onpointerup=e=>{
    if(!e.isPrimary||startX===undefined)return;
    const dx=e.clientX-startX;
    startX=undefined;
    if(Math.abs(dx)>40)select(index+(dx<0?1:-1));
  };
})();
