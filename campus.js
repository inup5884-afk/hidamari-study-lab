// UI for studying with a partner. Both entry points share one sheet.
(() => {
  'use strict';
  const byId=id=>document.getElementById(id);
  const api=window.StudyProgress;
  const {visit,card}=api.bondTargets;
  const sections={
    life:['友達とお花',()=>RoomLife],
    shop:['学園ショップ',()=>CampusShop],
    cards:['思い出カード',()=>MemoryCards]
  };
  const art={
    coin:'<circle cx="20" cy="20" r="17" fill="#ffbf3f"/><circle cx="20" cy="19" r="13" fill="#ffe582" stroke="#df9226"/><g fill="#bd6d1b" stroke="none"><circle cx="13" cy="18" r="2.3"/><circle cx="17" cy="14" r="2.4"/><circle cx="23" cy="14" r="2.4"/><circle cx="27" cy="18" r="2.3"/><path d="M14 24Q20 13 26 24C29 30 22 27 20 27S11 30 14 24Z"/></g>',
    bond:'<path fill="#ff91a7" stroke="#8f334c" d="M20 35C-11 15 10-1 20 11 30-1 51 15 20 35Z"/><path stroke="#ffecf1" stroke-width="3" d="M10 16Q10 12 14 12"/>',
    life:'<path d="M20 32V16" stroke-width="3" fill="none"/><path d="M20 31Q18 22 6 23Q6 32 20 31M20 35Q23 25 35 26Q32 37 20 35" fill="#71d9a7"/><path fill="#ffacc0" d="M15 8C16-1 25 0 25 8 35 4 38 15 30 18 34 28 22 28 20 22 14 29 6 25 10 18 0 13 6 4 15 8Z"/><circle fill="#ffe677" cx="20" cy="14" r="5"/>',
    shop:'<path d="M6 14H34V34H6Z" fill="#fff9de"/><path d="M11 34V22H19V34M23 22H30V28H23Z" fill="#7cdbd6"/><path fill="#ff9680" d="M3 14 8 5H32L37 14Q34 22 29 16Q24 22 20 16Q16 22 11 16Q6 22 3 14Z"/><path stroke-width="3.8" stroke="#fff5d6" d="M14 8 12 14M25 8 27 14"/>',
    cards:'<g transform="rotate(-11 19 20)"><rect x="6" y="4" width="26" height="32" rx="4" fill="#ffcbdb"/></g><g transform="rotate(8 22 20)"><rect x="10" y="4" width="25" height="32" rx="4" fill="#fff"/><path d="M14 9H31V26H14Z" fill="#afa1eb"/><path fill="#fff29a" stroke="none" d="M22 10 24 15 30 16 26 20 27 25 22 22 17 25 18 20 15 16 20 15Z"/><path d="M17 31H28"/></g>'
  };
  function icon(key){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 40 40');
    svg.setAttribute('aria-hidden','true');
    svg.setAttribute('stroke',key==='coin'?'#7a5019':'#164446');
    svg.setAttribute('stroke-width','2.1');
    svg.setAttribute('stroke-linecap','round');
    svg.setAttribute('stroke-linejoin','round');
    svg.classList.add('campus-icon');
    svg.innerHTML=art[key];
    return svg;
  }
  function el(tag,cls,label){
    const node=document.createElement(tag);
    node.className=cls;
    if(tag==='button')node.type='button';
    if(label)node.textContent=label;
    return node;
  }
  function wallet(view){
    const money=el('span','campus-wallet');
    money.append(icon('coin'),view.coins.toLocaleString('ja-JP')+' 枚');
    money.setAttribute('aria-label','学園コイン '+view.coins+'枚');
    return money;
  }
  const dialog=el('dialog','campus-dialog'),tabs=el('nav','campus-tabs');
  const header=el('header','campus-head'),content=el('div','campus-content');
  const body=el('section','campus-body'),help=el('p','campus-help');
  dialog.id='campusDialog';
  dialog.setAttribute('aria-label','相棒と過ごす放課後');
  tabs.setAttribute('aria-label','放課後のメニュー');
  const exit=el('button','campus-close','×');
  exit.setAttribute('aria-label','閉じる');
  dialog.append(header,tabs,content);
  let tab,refreshRoom,returnFocus;

  function switchSection(key,changed=false){
    tab=key;
    const saved=api.read();
    const view=api.campusView(saved.state||{});
    const partner=el('b','campus-partner',Wardrobe.name(view.id));
    const points=el('span','campus-points');
    points.append(icon('bond'),'親密度 '+view.bond);
    header.replaceChildren(partner,points,wallet(view),exit);
    for(const btn of tabs.children)btn.setAttribute('aria-pressed',String(btn.dataset.campus===key));
    if(!changed)content.scrollTop=0;
    const offset=content.scrollTop;
    const at=el('div','campus-tab-content');
    body.replaceChildren(at);
    content.replaceChildren(body,help);
    if(saved.ok){
      sections[key][1]().render(at,saved.state,reply=>{
        refreshRoom();
        if(dialog.open && tab===key){
          switchSection(key,true);
          if(key==='life'&&reply){
            content.querySelector('.room-life')?.prepend(reply);
            content.scrollTop=0;
            reply.tabIndex=-1;reply.focus({preventScroll:true});
          }
        }
      });
    }else{
      at.textContent='記録が読み込めません。閉じてもう一度開いてね。';
    }
    help.textContent='勉強・高校入試の1問正解でコイン1枚と親密度＋1。1セット終えると親密度がさらに＋2。';
    content.scrollTop=offset;
  }
  function show(key){
    if(dialog.open)return;
    returnFocus=document.activeElement;
    history.pushState({...history.state,campusSheet:true},'');
    dialog.showModal();
    switchSection(key);
    exit.focus({preventScroll:true});
  }
  function close(){
    if(!dialog.open)return;
    dialog.close();
    if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
  }
  function dismiss(){
    if(history.state?.campusSheet)history.back();
    else close();
  }
  function init(redraw){
    refreshRoom=redraw;
    document.body.append(dialog);
    exit.onclick=dismiss;
    dialog.oncancel=e=>{e.preventDefault();dismiss()};
    // Back closes this sheet without also leaving the room or the result.
    window.addEventListener('popstate',e=>{
      if(dialog.open){
        e.stopImmediatePropagation();
        close();
      }else if(e.state?.campusSheet && tab){
        e.stopImmediatePropagation();
        dialog.showModal();
        switchSection(tab);
      }
    },true);
    const dock=el('nav','campus-dock');
    dock.setAttribute('aria-label','相棒と過ごす放課後');
    byId('catRoomArt').after(dock);
    for(const [id,[label]] of Object.entries(sections)){
      for(const target of [tabs,dock]){
        const button=el('button','campus-choice');
        button.dataset.campus=id;
        button.append(icon(id),label);
        button.onclick=()=>target===dock?show(id):switchSection(id);
        target.append(button);
      }
    }
    const shortcut=byId('campusPrize');
    shortcut.append(icon('shop'),'ショップ');
    shortcut.onclick=()=>show('shop');
    window.addEventListener('storage',e=>{
      if(e.key!==api.STORAGE_KEY&&e.key!==null)return;
      if(dialog.open)switchSection(tab,true);
      refreshRoom();
    });
  }
  function room(state,illustrated){
    const view=api.campusView(state);
    const host=byId('campusStatus');
    host.hidden=!illustrated;
    document.querySelector('.campus-dock').hidden=!illustrated;
    if(!illustrated)return;
    const title=el('span','campus-partner',Wardrobe.name(view.id));
    const score=el('b','campus-points','親密度 '+view.bond);
    score.prepend(icon('bond'));
    host.replaceChildren(title,score,wallet(view));
    const status=el('small','campus-caption');
    if(view.guest)status.textContent=Wardrobe.name(view.guest)+'が遊びに来たよ！';
    else if(view.bond<visit)status.textContent='親密度'+visit+'で、仲間を招待できるよ';
    else if(!view.visitors.length)status.textContent='仲間を解放したら招待できるよ';
    else status.textContent='「友達とお花」から仲間を呼べるよ';
    if(view.bond<card)status.textContent+=' · カードまであと'+(card-view.bond);
    if(view.guest&&RoomLife.pairs.some(p=>[p.first,p.second].includes(view.id)&&[p.first,p.second].includes(view.guest)))status.textContent=Wardrobe.name(view.guest)+'と「友達とお花」でお話を読もう';
    if(view.invitation){
      host.append(RoomLife.invitationCard(view,state,reply=>{
        refreshRoom();
        if(dialog.open)switchSection(tab,true);
        else if(reply&&!host.hidden&&api.campusView(api.read().state).id===view.id){
          host.querySelector('.campus-caption')?.replaceWith(reply);
          reply.tabIndex=-1;reply.focus({preventScroll:true});
          const guest=byId('catRoomArt').querySelector('.rl-guest');
          if(guest?.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
            guest.animate([{opacity:0,transform:'translateX(38px)'},{opacity:1,transform:'translateX(0)'}],{duration:400,easing:'ease-out'});
        }
      }));
    }else{
      host.append(status);
      if(view.guest){
        const chat=el('button','campus-chat',Wardrobe.name(view.guest)+'と話す');
        chat.type='button';
        chat.onclick=()=>show('life');
        host.append(chat);
      }
    }
  }
  function result(anchor,state,before){
    if(!before)return;
    const view=api.campusView(state);
    const id=before.id,bond=view.bonds[id]||0;
    const delta=bond-before.bond,earned=view.total-before.total;
    if(delta<=0 && earned<=0)return;
    const row=el('button','campus-receipt');
    row.id='resultCampus';
    const gains=el('span','campus-gains');
    if(earned>0)gains.append(icon('coin'),'＋'+earned+'枚');
    gains.append(icon('bond'),Wardrobe.name(id)+'の親密度 ＋'+Math.max(0,delta));
    let key='shop',label='学園ショップで部屋を飾ろう';
    if(bond>=card && before.bond<card){
      key='cards';label='限定カードと手紙が届いたよ！';
    }else if(view.invitation&&view.invitation!==before.invitation){
      key='life';label=Wardrobe.name(view.invitation)+'からお誘いが届いたよ！';
    }else if(bond<card){
      key='cards';label='思い出カードまで 親密度あと'+(card-bond);
    }else if(view.total>=60&&before.total<60){
      key='life';label='お部屋の花が咲いたよ！';
    }
    const text=el('span','');
    text.append(gains,el('small','',label));
    row.append(icon(key),text,el('strong','','›'));
    row.onclick=()=>show(key);
    anchor.before(row);
    window.dispatchEvent(new Event('campus-progress'));
  }
  window.Campus={init,room,result};
})();
