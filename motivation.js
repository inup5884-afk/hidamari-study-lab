// Personal goals use the same local-day totals as the player's report.
// Only the chosen target is a preference. Rewards are derived from records.
(() => {
  'use strict';
  const key='hidamari.targetCorrect', levels=[3,6,12];
  let target=levels[0];
  try{
    const value=Number(localStorage.getItem(key));
    if(levels.includes(value))target=value;
  }catch(_){}

  function node(tag,cls,text){
    const el=document.createElement(tag);
    el.className=cls;
    if(text)el.textContent=text;
    return el;
  }

  function partner(state){
    const id=StudyProgress.readWardrobe(state).character;
    const flowers=id!=='cat'&&!window.FriendRoster.some(f=>f.id===id&&f.boy);
    return {flowers,name:Wardrobe.name(id),correct:StudyProgress.sumTodayStudy(state,StudyProgress.localDate()).correct};
  }
  function decoration(flowers){
    const el=node('span','goal-pin');
    el.setAttribute('aria-hidden','true');
    const drawing=flowers?
      '<path fill="#ff90a9" d="M18 19 10 31l6-1 2 5 4-14 6 12 1-6 6 1-10-11Z"/>'+
      '<path fill="#ffadbe" d="M20 15Q4-3 4 12T20 19Q37 29 36 13T20 15Z"/>'+
      '<path fill="none" d="m12 14 8 3 8-4"/><circle cx="20" cy="17" r="5" fill="#ffe28a"/>'+
      '<path fill="#fff8e4" d="M34 7c-5-5 2-8 3-3 4-4 7 2 1 3 5 5-3 7-3 2-5 3-6-3-1-2Z"/>':
      '<path fill="#ffdb69" d="m19 3 6 10 11 2-8 8 1 11-10-5-10 5 2-11-8-8 11-2Z"/>'+
      '<path fill="#7ceace" d="m34 2 1 4 4 2-4 1-1 4-2-4-4-1 4-2Z"/><path fill="none" d="M16 22q3 4 6 0"/>';
    el.innerHTML='<svg viewBox="0 0 42 38" stroke="'+(flowers?'#914858':'#625038')+'" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6">'+drawing+'</svg>';
    return el;
  }

  function goal(card,state){
    const pin=state&&StudyBadges.pinned(state);
    const shortcut=document.getElementById('todayShortcut');
    shortcut.querySelector('svg')?.remove();
    if(pin)shortcut.prepend(StudyBadges.sticker(pin));
    const previous=card.querySelector('.daily-target');
    if(!state||!card.closest('[data-menu="today"]')){
      previous?.remove();
      return;
    }
    const {flowers,name,correct}=partner(state);
    const box=node('section','daily-target'+(flowers?' is-floral':''));
    const line=node('div','goal-title');
    const status=node('strong','goal-progress');
    const meter=node('div','goal-meter'),fill=node('i','');
    meter.setAttribute('aria-hidden','true');
    meter.append(fill);
    line.append(pin?StudyBadges.sticker(pin):decoration(flowers),node('b','','今日のめあて'),status);
    const choices=node('div','goal-choices');
    choices.setAttribute('role','group');
    choices.setAttribute('aria-label','今日の正解数の目標');
    const message=node('div','goal-message');
    function update(){
      const done=correct>=target;
      status.textContent=correct>target?'今日は'+correct+'問正解':correct+' / '+target+' 問正解';
      fill.style.width=Math.min(100,correct/target*100)+'%';
      for(const button of choices.children)button.setAttribute('aria-pressed',String(Number(button.value)===target));
      message.textContent=done?name+'と目標達成！':correct?'あと'+(target-correct)+'問で達成！':name+'と何問正解をめざす？';
    }
    for(const level of levels){
      const btn=node('button','',level+'問');
      btn.type='button';
      btn.value=level;
      btn.addEventListener('click',()=>{
        target=level;
        try{localStorage.setItem(key,String(level))}catch(_){}
        update();
      });
      choices.append(btn);
    }
    update();
    box.append(line,meter,message,choices);
    if(previous)previous.replaceWith(box);
    else card.prepend(box);
  }

  function result(anchor,state,before,open){
    const all=StudyBadges.list(state);
    const fresh=all.filter(b=>b.earned&&!before.has(b.id));
    const {flowers,name,correct}=partner(state);
    const btn=node('button','sticker-receipt'+(flowers?' is-floral':''));
    btn.type='button';
    btn.id='resultStickers';
    const pile=node('span','receipt-pile');
    for(const b of fresh.slice(0,3))pile.append(StudyBadges.sticker(b.id));
    if(!fresh.length)pile.append(decoration(flowers));
    const text=node('span','receipt-label');
    const progress=correct>=target?'今日のめあて達成！':'今日のめあてまで あと'+(target-correct)+'問';
    const title=fresh.length===1?fresh[0].name+' をゲット！':name+'からシールが'+fresh.length+'枚！';
    text.append(node('strong','',fresh.length?title:progress),
      node('small','',fresh.length?progress+' · シール帳へ':'相棒のシール帳を見る'));
    btn.append(pile,text,node('span','receipt-arrow','›'));
    btn.addEventListener('click',open);
    anchor.before(btn);
  }
  function note(title,state,totals,addStamp){
    document.getElementById('partnerNote')?.remove();
    if(!state||!totals.answered)return;
    const {flowers,name,correct}=partner(state);
    const card=node('aside','partner-note'+(flowers?' is-floral':''));
    card.id='partnerNote';
    const lines=node('div','');
    const [kind,message]=totals.answered===correct
      ?['cup','今日は全問正解！ 花まるだね。']
      :totals.spacedCorrect>0?['star','前に解いた問題、覚えていたね！']
      :correct>=target?['heart','今日のめあて、いっしょに達成できたね！']
      :correct?['clap','できた'+correct+'問を大切にしよう。']
      :['cocoa','最後まで考えたね。ひと休みしよう。'];
    lines.append(node('b','',name+'より'),node('div','',message));
    addStamp(card,kind);
    card.append(lines,decoration(flowers));
    title.after(card);
  }
  window.StudyMotivation={goal,result,note};
})();
