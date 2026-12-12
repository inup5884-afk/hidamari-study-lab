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
    zabuton:      [1,300,'clap',  '419 315 231 184','translate(-49 31)'],
    window:       [1,310,'happy', '0 63 171 138',    'translate(-221 -3) scale(.89)'],
    'food-bowl':  [1,535,'idea',  '589 341 156 104', 'translate(356 12)'],
    'makeover-5': [1,392,'thumb', '213 58 250 233'],
    plant:        [2,352,'happy', '68 191 174 224',  'translate(-20 -26)'],
    curtain:      [2,344,'wink',  '0 64 208 165',     'translate(-52 34)'],
    bookshelf:    [2,462,null,    '546 20 214 373',  'translate(-12 -22)'],
    yarn:         [2,362,'happy', '450 360 159 133', 'translate(0 26)'],
    'makeover-10':[1,380,'thumb', '69 278 626 224','translate(-131 59)'],
    lamp:         [3,364,null,    '82 164 134 153',  'translate(-402 5)'],
    picture:      [1,342,'wink',  '434 69 192 194',  'translate(428 29)'],
    clock:        [2,304,'idea',  '403 38 195 189',  'translate(-205 5)'],
    tower:        [1,486,'happy', '146 145 226 292', 'translate(0 -4)'],
    'makeover-15':[2,383,'clap',  '147 0 456 144'],
    goldfish:     [1,345,'idea',  '439 170 207 235', 'translate(-145 17)'],
    sofa:         [3,349,'clap',  '445 207 294 219', 'translate(-30 -56)'],
    trophy:       [2,438,'star',  '145 60 190 194',  'translate(22 -26)'],
    chandelier:   [2,302,'happy', '335 0 275 166',   'translate(68 30)'],
    'makeover-20':[1,308,'cup',   '267 8 364 278',   'translate(-52 22)'],
    picnic:       [1,395,'wink'], blossom:[2,398,'happy'], starlight:[0,380,'star'],
    calico:       [1,290,'happy'],bunny:[2,312,'clap'],teddy:[3,343,null],
    mint:         [0,378,'wink'],peach:[2,376,'happy'],midnight:[1,388,'star']
  };
  const labels={
    cardboard:'段ボール箱',zabuton:'座布団',window:'窓','food-bowl':'ごはんのお皿',
    'makeover-5':'肉球の壁紙',plant:'ねこ草',curtain:'カーテン',bookshelf:'本棚',yarn:'毛糸玉',
    'makeover-10':'肉球ラグ',lamp:'ランプ',picture:'ねこの絵',clock:'ねこ時計',tower:'キャットタワー',
    'makeover-15':'旗のかざり',goldfish:'金魚鉢',sofa:'ねこソファ',trophy:'トロフィー',
    chandelier:'シャンデリア','makeover-20':'星空のごてん'
  };
  const nameOf=item=>labels[item.id]||item.name;
  const paw='<path d="M-15 4Q0 -14 15 4C24 22 6 15 0 15S-24 22 -15 4Z"/>'+
          '<ellipse cx="-16" cy="-6" rx="5" ry="6"/>'+
          '<ellipse cx="-6" cy="-14" rx="5" ry="7"/>'+
          '<ellipse cx="6" cy="-14" rx="5" ry="7"/>'+
          '<ellipse cx="16" cy="-6" rx="5" ry="6"/>';
  const feet=(x,y,s=1)=>'<g transform="translate('+x+' '+y+') rotate(-14) scale('+s+')">'+paw+'</g>';
  const rim='<path d="M-58 0H58L50 10H-51Z" fill="#aa6640" stroke="#714335" stroke-width="3"/><path d="M-56 1H56" stroke="#ffdfaa" stroke-width="3"/>';
  // Extra props occupy the free wall or ground in the four room illustrations.
  // Geometry is shared between the filmstrip and its full-size scene.
  function stars(){
    return Array.from({length:32},(_,i)=>{
      const x=216+(i*77)%339, y=84+(i*43)%255;
      return '<circle cx="'+x+'" cy="'+y+'" r="'+(1+i%3)+'" fill="#fff9ca" opacity=".87"/>';
    }).join('');
  }
  function props(id){
    switch(id){
      case 'zabuton':
        return '<g transform="translate(342 134) scale(.51 .69)">'+
          '<ellipse cx="378" cy="449" rx="185" ry="39" fill="#8d4337" opacity=".18"/>'+
          '<path d="M198 448Q187 421 213 406Q370 379 541 406Q572 410 555 450Q536 483 376 478Q226 481 198 448" fill="#df877d" stroke="#994f54" stroke-width="3"/>'+
          '<path d="M200 433Q356 459 555 432Q578 412 540 404Q387 377 216 405Q193 411 200 433" fill="#ffd0ad" stroke="#fff1d4" stroke-width="3"/>'+
          '<g fill="#c36960">'+feet(240,424,.71)+feet(514,424,.71)+'</g>'+
          '</g>';
      case 'makeover-5':{
        let marks='';
        for(let y=0;y<4;y++)for(let x=0;x<6;x++)marks+=feet(152+x*102+(y%2)*44,76+y*86,.93);
        return '<g opacity=".32" fill="#ba7144">'+marks+'</g>';
      }
      case 'yarn':
        return '<ellipse cx="529" cy="459" rx="51" ry="10" fill="#6d352a" opacity=".27"/>'+
          '<circle cx="528" cy="422" r="37" fill="#d66588" stroke="#89385a" stroke-width="3"/>'+
          '<g fill="none" stroke-linecap="round">'+
          '<path d="M498 403Q504 438 551 447M494 414Q502 449 537 454M505 396Q511 427 561 439M513 391Q537 394 558 420M534 391Q520 394 511 414M547 398Q535 405 523 424M556 408Q547 414 534 431" stroke="#ffaec0" stroke-width="5"/>'+
          '<path d="M501 398Q507 432 556 444M516 417Q531 396 544 393M527 430Q540 411 554 403" stroke="#ffe5d8" stroke-width="2"/>'+
          '</g>';
      case 'makeover-10':
        return '<path d="M105 248H760V392H105Z" fill="#9c6048" opacity=".24"/>'+
          '<path d="M107 245H760" stroke="#fae1a5" stroke-width="7"/>'+
          '<ellipse cx="380" cy="446" rx="281" ry="54" fill="#ffdaa0" stroke="#ac613b" stroke-width="3"/>'+
          '<ellipse cx="380" cy="446" rx="266" ry="46" fill="#b86150" stroke="#fff4ce" stroke-width="3"/>'+
          '<g fill="#f6d3a5">'+feet(187,441)+feet(574,441)+feet(250,470,.62)+feet(511,470,.62)+'</g>';
      case 'picture':
        return '<path d="M457 105L527 70 594 105" fill="none" stroke="#8c562e" stroke-width="4"/>'+
          '<rect x="456" y="108" width="146" height="132" rx="4" fill="#71402b" opacity=".3"/>'+
          '<rect x="452" y="102" width="146" height="132" rx="4" fill="#ad6738" stroke="#713920" stroke-width="4"/>'+
          '<rect x="460" y="110" width="130" height="116" fill="#fff2c6" stroke="#ffca78" stroke-width="3"/>'+
          '<rect x="470" y="120" width="110" height="96" fill="#91b6a6"/>'+
          '<path d="M485 178L489 133 512 149Q528 143 542 149L562 133 568 177Q566 206 526 206T485 178" fill="#ffedcf" stroke="#704636" stroke-width="3"/>'+
          '<path d="M490 136L511 149 490 167M562 136L542 149 564 168" fill="#de935e"/>'+
          '<path d="M504 175q6-10 12 0M536 175q6-10 12 0M517 185q6 7 9-2 4 9 10 2" stroke="#58352e" stroke-width="3" fill="none" stroke-linecap="round"/>';
      case 'clock':
        return '<g transform="translate(495 123)" stroke="#723e30" stroke-width="4">'+
          '<path d="M-55 -18L-50 -66 -10 -41H10L50 -66 55 -18" fill="#9f5939"/>'+
          '<circle r="58" fill="#a86347"/>'+
          '<circle r="49" fill="#fff4cf" stroke="#efb160"/>'+
          '<path d="M0 -42V-36M0 42V36M-42 0H-36M42 0H36M0 -33V0H26" fill="none" stroke-linecap="round"/>'+
          '<circle r="5" fill="#f1af54"/>'+
          '<g stroke="none" fill="#cd7347">'+feet(0,25,.44)+'</g>'+
          '</g>';
      case 'tower':
        return '<g stroke="#805239" stroke-width="3">'+
          '<ellipse cx="260" cy="421" rx="90" ry="11" fill="#9b513a" opacity=".3" stroke="none"/>'+
          '<rect x="185" y="397" width="154" height="22" rx="10" fill="#b57845"/>'+
          '<path d="M220 398V258M302 398V219" stroke-width="24"/>'+
          '<path d="M220 398V258M302 398V219" stroke-width="19" stroke="#efc379" stroke-dasharray="5 1"/>'+
          '<rect x="172" y="255" width="120" height="19" rx="10" fill="#ffa973"/>'+
          '<rect x="247" y="209" width="103" height="19" rx="10" fill="#ffc187"/>'+
          '<rect x="201" y="318" width="122" height="83" rx="20" fill="#f1ac61"/>'+
          '<path d="M231 398V369a29 29 0 0 1 58 0V398Z" fill="#694534"/>'+
          '<path d="M190 274V322"/>'+
          '<circle cx="190" cy="330" r="12" fill="#e99099"/>'+
          '</g>';
      case 'makeover-15':
        return '<g transform="translate(116 12) scale(1.53 1.2)">'+Array.from({length:12},(_,i)=>{
          const x=i*26,y=Math.sin(i*Math.PI/12)*44;
          return '<path d="M'+x+' '+y+'l24 '+(Math.sin((i+1)*Math.PI/12)*44-y)+' -12 31Z" stroke="#9a6744" stroke-width="1.8" fill="'+['#ffb675','#f6db80','#9ecbac','#f9928b'][i%4]+'"/>';
        }).join('')+'</g>';
      case 'goldfish':
        return '<ellipse cx="547" cy="410" rx="94" ry="12" fill="#572118" opacity=".19"/>'+
          '<g transform="translate(547 309)">'+
          '<path d="M-56 4L-69 98M56 4L69 98" stroke="#934e2c" stroke-width="13"/>'+
          '<g transform="scale(1.4)">'+rim+'</g>'+
          '<path d="M-36 -108C-97 -93 -75 -3 -30 -3H30C75 -3 97 -93 36 -108Z" fill="#ebfcff" fill-opacity=".62" stroke="#67808a" stroke-width="4"/>'+
          '<path d="M-61 -74Q-38 -79 0 -73T61 -74Q68 -16 27 -8H-27Q-69 -17 -61 -74" fill="#79cbdb" opacity=".83"/>'+
          '<ellipse cy="-108" rx="43" ry="9" fill="#e2fcfc" stroke="#7293a2" stroke-width="4"/>'+
          '<path d="M-54 -64Q-59 -45 -47 -34" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>'+
          '<path d="M-33 -44Q-15 -68 10 -50Q32 -63 33 -62L28 -45 33 -33 10 -40Q-12 -20 -33 -44" fill="#ff7940" stroke="#ba4724" stroke-width="2"/>'+
          '<circle cx="-19" cy="-47" r="3" fill="#433137"/>'+
          '</g>';
      case 'trophy':
        return '<g transform="translate(243 202)">'+rim+'<path d="M-31 -90H-55Q-55 -52 -20 -52M31 -90H55Q55 -52 20 -52" fill="none" stroke="#b06823" stroke-width="10"/>'+
          '<path d="M-31 -90H-55Q-55 -52 -20 -52M31 -90H55Q55 -52 20 -52" fill="none" stroke="#ffe881" stroke-width="5"/>'+
          '<path d="M-33 -101H33Q31 -51 7 -39V-23L23 -16H-23L-7 -23V-39Q-31 -51 -33 -101" fill="#efae36" stroke="#a6601c" stroke-width="3"/>'+
          '<path d="M-23 -95Q-21 -66 -11 -59L-11 -95" fill="#fff2a3"/>'+
          '<g fill="#ad5819">'+feet(0,-75,.64)+'</g>'+
          '<rect x="-31" y="-17" width="62" height="16" rx="3" fill="#864c33"/>'+
          '<path d="M-17 -9H17" stroke="#ffd87d" stroke-width="7"/>'+
          '</g>';
      case 'chandelier':
        return '<g transform="translate(469 66)" stroke="#9b5524" stroke-width="4">'+
          '<path d="M0 -66V-9M-32 6L-49 -39 -7 -19H7L49 -39 32 6" fill="#ffe396"/>'+
          '<path d="M-81 -4Q-66 35 0 17Q66 35 81 -4M0 0V51" fill="none" stroke-width="9"/>'+
          '<g fill="#fff4b2" stroke="#efad52">'+
          '<circle r="28"/>'+
          '<circle cx="-80" cy="-8" r="15"/>'+
          '<circle cx="80" cy="-8" r="15"/>'+
          '<path d="M0 37L10 54 0 68 -10 54Z"/>'+
          '</g>'+
          '</g>';
      case 'makeover-20':
        return '<rect width="760" height="504" fill="#473151" opacity=".43"/>'+
          '<path d="M176 379V144C176 -3 584 -3 584 144V379Z" fill="#252c59" stroke="#f6be64" stroke-width="13"/>'+stars()+'<circle cx="505" cy="111" r="39" fill="#ffe7b0"/>'+
          '<circle cx="486" cy="99" r="36" fill="#252c59"/>'+
          '<path d="M380 36V379M177 207H582" stroke="#d39960" stroke-width="7"/>'+
          '<ellipse cx="376" cy="446" rx="317" ry="65" fill="#952944" stroke="#ffc96a" stroke-width="9"/>'+
          '<ellipse cx="376" cy="446" rx="294" ry="51" fill="none" stroke="#ffc96a" stroke-width="3"/>'+
          '<g transform="translate(545 418)" stroke="#b67232" stroke-width="4">'+
          '<ellipse rx="83" ry="32" fill="#bb4852"/>'+
          '<path d="M-46 -64L-22 -42 0 -75 22 -42 46 -64 36 -14H-36Z" fill="#ffcf56"/>'+
          '<path d="M-35 -23H35" stroke="#fff8bc"/>'+
          '<circle cy="-42" r="7" fill="#d44968"/>'+
          '</g>';
      default:return '';
    }
  }
  function photo(item,look){
    const {id,slot}=item;
    if(!look&&slot)return CampusShop.illustration(item,true);
    const [index,x,mood,crop,offset]=sets[id];
    const room=svg('svg',{viewBox:look?'0 0 760 504':crop,'aria-hidden':'true',
      preserveAspectRatio:look?'xMidYMid meet':'xMidYMid slice'});
    const backdrop=CatRoom.backdrop(index);
    room.append(backdrop);
    if(slot){
      if(slot==='toy')room.append(svg('ellipse',{cx:84,cy:474,rx:66,ry:10,fill:'#68261e',opacity:.2}));
      room.append(CampusShop.illustration(item,false));
    }else{
      const prop=props(id);
      const featured=prop?svg('g'):backdrop;
      featured.setAttribute('data-cr-id',id);
      if(prop){
        featured.innerHTML=prop;
        room.append(featured);
      }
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
