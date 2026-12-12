(() => {
  'use strict';
  const items=[
    {id:'picnic',name:'虹のフラッグ',slot:'wall',price:5,tone:'#ff797e'},
    {id:'blossom',name:'桜の花かざり',slot:'wall',price:15,tone:'#ed8fa6'},
    {id:'starlight',name:'星のライト',slot:'wall',price:30,tone:'#8c80d0'},
    {id:'calico',name:'みけねこ',slot:'toy',price:8,tone:'#edb161'},
    {id:'bunny',name:'桜うさぎ',slot:'toy',price:20,tone:'#f0a5bb'},
    {id:'teddy',name:'森のくま',slot:'toy',price:40,tone:'#cc8952'},
    {id:'mint',name:'肉球マット',slot:'rug',price:10,tone:'#4ebba7'},
    {id:'peach',name:'お花のラグ',slot:'rug',price:20,tone:'#f08795'},
    {id:'midnight',name:'星空のラグ',slot:'rug',price:35,tone:'#7168b3'}
  ];
  const slots={
    wall:{name:'壁かざり',place:'壁の上',bounds:[150,3,460,101]},
    toy:{name:'ぬいぐるみ',place:'左の床',bounds:[20,330,128,144]},
    rug:{name:'ラグ',place:'足もと',bounds:[113,393,534,108]}
  };
  const NS='http://www.w3.org/2000/svg';
  const paw='<path d="M-12 6C-8 0 -5 -5 0 -5S9 0 12 6S10 16 4 14Q0 12 -4 14C-10 16 -16 12 -12 6Z"/><ellipse cx="-14" cy="-4" rx="4" ry="5"/><ellipse cx="-5" cy="-12" rx="4" ry="6"/><ellipse cx="5" cy="-12" rx="4" ry="6"/><ellipse cx="14" cy="-4" rx="4" ry="5"/>';
  function illustration(item,preview){
    const graphic=document.createElementNS(NS,preview?'svg':'g');
    graphic.setAttribute('aria-hidden','true');
    graphic.setAttribute('pointer-events','none');
    const [x,y,w,h]=item.id==='bunny'?[29,323,110,151]:slots[item.slot].bounds;
    const height=preview?({wall:177,rug:264})[item.slot]||h:h;
    if(preview)graphic.setAttribute('viewBox','-4 -4 '+(w+8)+' '+(height+8));
    else graphic.setAttribute('data-room-decor',item.id);
    const shadow=preview?'none':item.slot==='toy'?'floor':item.slot;
    graphic.append(RoomArt.sprite(item.id,preview?0:x,preview?0:y,w,height,shadow));
    return graphic;
  }
  function decorate(svg,state){
    svg.querySelectorAll('[data-room-decor]').forEach(node=>node.remove());
    const {equipped}=StudyProgress.campusView(state);
    const background=svg.querySelector('image');
    for(const item of items){
      if(equipped[item.slot]!==item.id)continue;
      const layer=illustration(item,false);
      if(item.slot==='toy'||!background)svg.append(layer);
      else background.after(layer);
    }
  }
  function add(parent,tag,cls,text=''){
    const node=document.createElement(tag);
    node.className=cls;
    node.textContent=text;
    if(tag==='button')node.type='button';
    parent.append(node);
    return node;
  }
  let receipt;
  function render(host,state,onChange){
    const {coins,owned,equipped}=StudyProgress.campusView(state);
    const shop=add(host,'div','room-shop');
    const top=add(shop,'div','shop-summary');
    add(top,'strong','','お部屋の雑貨');
    add(top,'span','','持ちもの '+owned.length+' / '+items.length);
    let busy=false;
    function notice(section,text){
      const msg=add(section,'div','shop-receipt',text);
      msg.setAttribute('role','status');
      msg.tabIndex=-1;
      requestAnimationFrame(()=>{
        if(msg.isConnected){
          msg.focus({preventScroll:true});
          msg.scrollIntoView({block:'nearest'});
        }
      });
    }
    function reset(){
      shop.querySelectorAll('.shop-confirm,.shop-receipt').forEach(n=>n.remove());
      shop.querySelector('[aria-expanded="true"]')?.setAttribute('aria-expanded','false');
    }
    async function save(section,item,action){
      if(busy)return;
      busy=true;
      shop.setAttribute('aria-busy','true');
      let result;
      try{result=await StudyProgress.campusAction(action,item.id)}catch{}
      busy=false;
      shop.removeAttribute('aria-busy');
      if(!result?.ok){
        reset();
        const reasons={coins:'コインが足りないよ。',owned:'もう持っているよ。',changed:'記録が変わったよ。もう一度開いてね。'};
        notice(section,reasons[result?.reason]||'保存できなかったよ。もう一度試してね。');
        return;
      }
      if(section.isConnected){
        const note=action==='remove'?'を片づけたよ。':action==='buy'?'を買って飾ったよ！':'を飾ったよ！';
        receipt={slot:item.slot,text:item.name+note};
      }
      onChange();
      receipt=null;
    }
    for(const [slot,info] of Object.entries(slots)){
      const section=add(shop,'section','shop-section');
      const title=add(section,'div','shop-title');
      add(title,'b','',info.name);
      add(title,'span','',info.place+'に1つ');
      const row=add(section,'div','shop-row');
      const current=items.find(i=>i.id===equipped[slot]);
      for(const item of items.filter(i=>i.slot===slot)){
        const active=item===current,has=owned.includes(item.id),short=item.price-coins;
        const card=add(row,'button','shop-item');
        card.dataset.item=item.id;
        card.dataset.slot=slot;
        card.style.setProperty('--shop-accent',item.tone);
        card.classList.toggle('is-placed',active);
        if(!has)card.setAttribute('aria-expanded','false');
        const img=add(card,'span','shop-art');
        img.append(illustration(item,true));
        add(card,'b','',item.name);
        const action=active?'片づける':has?'飾る':item.price+'枚';
        const label=add(card,'span',has?'shop-own':'shop-price',action);
        if(active)card.setAttribute('aria-label',item.name+'を片づける');
        if(!has){
          const coin=document.createElementNS(NS,'svg');
          coin.setAttribute('viewBox','-25 -25 50 50');
          coin.setAttribute('aria-hidden','true');
          coin.innerHTML='<circle r="23" fill="#ffda61" stroke="#ae5b18" stroke-width="3"/><g fill="#b0641b">'+paw+'</g>';
          label.prepend(coin);
        }
        card.onclick=()=>{
          if(busy)return;
          const collapse=card.getAttribute('aria-expanded')==='true';
          reset();
          if(collapse)return;
          if(has)return save(section,item,active?'remove':'equip');
          if(short>0){
            notice(section,item.name+'まで、あと'+short+'問正解しよう！');
            return;
          }
          card.setAttribute('aria-expanded','true');
          const panel=add(section,'div','shop-confirm');
          add(panel,'b','',item.name+'を'+item.price+'枚で買う？');
          add(panel,'span','',info.place+'に飾るよ。残り '+(coins-item.price)+'枚');
          if(current)add(panel,'span','',current.name+'は持ちものに戻るよ。');
          const actions=add(panel,'div','shop-actions');
          add(actions,'button','','やめる').onclick=()=>{if(!busy){reset();card.focus()}};
          add(actions,'button','shop-buy','買って飾る').onclick=()=>save(section,item,'buy');
          panel.scrollIntoView({block:'nearest'});
        };
      }
      if(receipt?.slot===slot)notice(section,receipt.text);
    }
  }
  window.CampusShop={items,decorate,render,illustration};
})();
