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
    wall:{name:'壁かざり',place:'壁の上',box:'-4 -10 328 100',transform:'translate(150 4) scale(1.45 .95)'},
    toy:{name:'ぬいぐるみ',place:'左の床',box:'-76 -2 152 158',transform:'translate(84 329) scale(.95)'},
    rug:{name:'ラグ',place:'足もと',box:'-147 -80 294 160',transform:'translate(380 452) scale(1.75 .73)'}
  };
  const NS='http://www.w3.org/2000/svg';
  let serial=0;
  const star='M0 -12L3.6 -4L12 -3L5.6 2.5L7.3 11L0 7L-7.3 11L-5.6 2.5L-12 -3L-3.6 -4Z';
  const flower='<path d="M0 -8C-12 -23 -22 -3 -9 -2C-25 6 -9 19 -5 8C-5 26 13 18 7 7C25 12 21 -7 9 -4C19 -19 0 -22 0 -8Z"/><circle r="5" fill="#ffdd72"/>';
  const paw='<path d="M-12 6C-8 0 -5 -5 0 -5S9 0 12 6S10 16 4 14Q0 12 -4 14C-10 16 -16 12 -12 6Z"/><ellipse cx="-14" cy="-4" rx="4" ry="5"/><ellipse cx="-5" cy="-12" rx="4" ry="6"/><ellipse cx="5" cy="-12" rx="4" ry="6"/><ellipse cx="14" cy="-4" rx="4" ry="5"/>';
  function garland(item){
    const flags=item.id==='picnic',lights=item.id==='starlight';
    const ink=lights?'#a45e29':flags?'#904743':'#96395d';
    const palette=flags?['#70e0c1','#ff919b','#ffdb72','#7bc5fe']:lights?['#ffdc72','#fff1ac']:['#ffe4ea','#ff9eb5'];
    const cord='M4 5Q82 65 160 5Q238 65 316 5';
    let out='<path d="'+cord+'" fill="none" stroke="#845644" stroke-width="4"/><path d="'+cord+'" fill="none" stroke="#ffe6a1" stroke-width="1.8"/>';
    for(const x of [4,160,316])out+='<circle cx="'+x+'" cy="5" r="5" fill="#ffdc80" stroke="#8c5636" stroke-width="2"/>';
    for(let j=0;j<10;j++){
      const t=(j%5+.5)/5, x=4+156*t+(j>=5?156:0),y=5+120*t*(1-t);
      const drop=j%2?17:8;
      out+='<g transform="translate('+x+' '+y+')" fill="'+palette[j%palette.length]+'" stroke="'+ink+'" stroke-width="2" stroke-linejoin="round">';
      if(flags){
        out+='<g transform="rotate('+Math.atan((1-2*t)*120/156)*180/Math.PI+')"><path d="M-13 0H13L0 36Z"/><path d="M-8 5H8L0 25Z" fill="none" stroke="#fff" stroke-dasharray="3 3" opacity=".85"/></g>';
      }else{
        out+='<path d="M0 0V'+drop+'" stroke-width="1.7"/><g transform="translate(0 '+(drop+10)+')">';
        if(lights)out+='<circle r="22" fill="#ffef98" opacity=".4" stroke="none"/><path d="'+star+'"/><circle cx="-2" cy="-2" r="3" fill="white" stroke="none"/>';
        else out+='<g transform="scale(.84)">'+flower+'</g>';
        out+='</g>';
      }
      out+='</g>';
    }
    return out;
  }
  function plush(item,key){
    const cat=item.id==='calico',bear=item.id==='teddy';
    const fur=cat?'#fff7db':bear?'#dfa56c':'#ffccda',ear=cat?'#eda548':bear?'#b86645':'#f890a9';
    let out='<defs><radialGradient id="'+key+'" cx=".4" cy=".3" r=".8"><stop stop-color="'+fur+'"/><stop offset=".5" stop-color="'+fur+'"/><stop offset="1" stop-color="'+item.tone+'"/></radialGradient></defs>';
    out+='<ellipse cy="143" rx="69" ry="10" fill="#65302e" opacity=".23"/><g stroke="#663e48" stroke-width="3.3" stroke-linejoin="round" stroke-linecap="round" fill="url(#'+key+')">';
    for(const k of [-1,1]){
      out+='<g transform="scale('+k+' 1)">';
      if(bear)out+='<circle cx="38" cy="35" r="19"/><circle cx="38" cy="35" r="11" fill="'+ear+'" stroke="none"/>';
      else if(cat)out+='<path d="M12 35Q45 -1 50 16L49 61Z" fill="'+(k<0?ear:'#615268')+'"/><path d="M25 34L43 19L44 47Z" fill="#ffb4ae" stroke="none"/>';
      else out+='<ellipse cx="24" cy="33" rx="14" ry="33" transform="rotate(11 24 33)"/><ellipse cx="24" cy="32" rx="7" ry="23" transform="rotate(11 24 32)" fill="'+ear+'" stroke="none"/>';
      out+='</g>';
    }
    out+='<ellipse cy="110" rx="39" ry="34"/><ellipse cy="118" rx="24" ry="20" fill="#fff9ea" stroke="none"/>';
    for(const k of [-1,1]){
      out+='<g transform="scale('+k+' 1)"><ellipse cx="35" cy="106" rx="12" ry="20" transform="rotate(-26 35 106)"/><ellipse cx="33" cy="133" rx="19" ry="16"/><g transform="translate(33 133) scale(.55)" fill="'+ear+'" stroke="none">'+paw+'</g></g>';
    }
    out+='<path d="M0 96Q-39 73 -21 110L0 101Q36 119 21 87Z" fill="'+(bear?'#67ccb1':'#e65a76')+'"/><circle cy="99" r="6" fill="#ffde70"/>';
    out+='<rect x="-54" y="24" width="108" height="69" rx="34"/>';
    if(cat)out+='<path d="M-49 46Q-45 25 -16 26Q-19 49 -49 46" fill="#efaa4c" stroke="none"/><path d="M23 26Q46 28 50 48Q27 46 23 26" fill="#615268" stroke="none"/>';
    out+='<path d="M-15 30Q0 24 16 30" fill="none" stroke="#fff7df" stroke-dasharray="3 4"/><ellipse cy="74" rx="17" ry="12" fill="#fff6e0" stroke="none"/>';
    for(const k of [-1,1])out+='<g transform="scale('+k+' 1)"><ellipse cx="22" cy="59" rx="5" ry="7" fill="#392939" stroke="none"/><circle cx="21" cy="56" r="2" fill="white" stroke="none"/><ellipse cx="33" cy="70" rx="8" ry="4" fill="#ff8491" opacity=".67" stroke="none"/>'+(cat?'<path d="M42 68L59 64M41 73L58 77" stroke-width="2"/>':'')+'</g>';
    return out+'<path d="M-4 69H4L0 73Z" fill="#8b4657"/><path d="M-9 76Q-5 81 0 74Q5 81 9 76" fill="none" stroke-width="2.5"/></g>';
  }
  function rug(item,key){
    const night=item.id==='midnight',mint=item.id==='mint';
    const base=night?'#473775':mint?'#209789':'#d45177';
    const edge=night?'#342958':mint?'#13635e':'#903d62';
    const trim=night?'#ffdb86':'#fff4d3';
    let out='<defs><linearGradient id="'+key+'" x2="0" y2="1"><stop stop-color="'+item.tone+'"/><stop offset="1" stop-color="'+base+'"/></linearGradient></defs>';
    out+='<ellipse cy="5" rx="139" ry="64" fill="'+edge+'"/><ellipse rx="139" ry="64" fill="url(#'+key+')" stroke="'+edge+'" stroke-width="2.5"/>';
    out+='<g fill="none" stroke="'+trim+'"><ellipse rx="130" ry="57" stroke-width="3" stroke-dasharray="4 3"/><ellipse rx="91" ry="34" stroke-width="2"/></g>';
    const pattern=mint?paw:night?'<path d="'+star+'"/>':flower;
    out+='<g fill="'+trim+'" opacity=".9"><g transform="scale(1.65)">'+pattern+'</g>';
    for(let j=0;j<16;j++){
      const angle=Math.PI*j/8;
      out+='<g transform="translate('+(111*Math.cos(angle))+' '+(45*Math.sin(angle))+') scale('+(mint ? .50 : .68)+' .5)">'+pattern+'</g>';
    }
    return out+'</g>';
  }
  const draw={wall:garland,toy:plush,rug};
  function illustration(item,preview){
    const graphic=document.createElementNS(NS,preview?'svg':'g');
    graphic.setAttribute('aria-hidden','true');
    graphic.setAttribute('pointer-events','none');
    const slot=slots[item.slot];
    if(preview)graphic.setAttribute('viewBox',slot.box);
    else{
      graphic.setAttribute('transform',slot.transform);
      graphic.setAttribute('data-room-decor',item.id);
    }
    graphic.innerHTML=draw[item.slot](item,'decor-'+(++serial));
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
