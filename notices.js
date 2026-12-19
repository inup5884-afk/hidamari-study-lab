(()=>{
  const trigger=document.createElement('button');
  trigger.id='newsOpen';trigger.type='button';trigger.textContent='🔔 お知らせ';
  document.querySelector('#titleMenu .home-board').append(trigger);
  const panel=document.createElement('dialog');
  panel.id='newsPanel';
  panel.setAttribute('aria-labelledby','newsTitle');
  panel.innerHTML='<header><strong id="newsTitle">お知らせ</strong><form method="dialog"><button>閉じる</button></form></header><p></p><section></section><details><summary>解放した着せ替え</summary><div></div></details>';
  document.body.append(panel);
  // Rebuild the log from the reading record so old clears and restored saves work too.
  const api=window.StudyProgress;
  const updates=document.createElement('details');
  updates.className='fork-news';
  panel.querySelector('p').before(updates);
  function refreshStories(){
    const state=api.read().state;
    const items=[];
    for(const [i,id] of api.storyRoster.entries()){
      if(i>0&&api.storyClear(state,api.storyRoster[i-1])){
        items.push({key:'vol-'+id,label:'第'+(i+1)+'巻 解放',title:window.SchoolBookTitles?.[id]||Wardrobe.name(id),info:'本棚から第1話を読めます'});
      }
      if(!api.forkAvailable(state,id)||!window.SchoolForks?.[id])continue;
      const record=state.storyBooks[id];
      const read=Array.isArray(record.ends)&&record.ends.some(n=>n>=api.firstForkEnding(id));
      items.push({key:id,label:'第'+(i+1)+'巻 別編解放',title:window.SchoolForks[id].title,info:read?'別編を読了しました':'第2話のあとに別編を選べます'});
    }
    const campus=api.campusView(state);
    for(const [id,points] of Object.entries(campus.bonds)){
      if(points>=api.bondTargets.card){
        items.push({key:'card-'+id,label:'思い出カード 解放',title:Wardrobe.name(id)+'から手紙が届いたよ',info:'ねこのへや → 思い出カードで読めます'});
      }
    }
    const key='hidamari.forkNews.v1.'+api.currentGen();
    let seen=[];
    try{const saved=JSON.parse(localStorage.getItem(key));if(Array.isArray(saved))seen=saved}catch{}
    const unread=items.filter(item=>!seen.includes(item.key));
    trigger.classList.toggle('has-fork',unread.length>0);
    trigger.setAttribute('aria-label',unread.length?'お知らせ　新着が'+unread.length+'件':'お知らせ');
    updates.hidden=!items.length;
    updates.open=unread.length>0;
    updates.replaceChildren();
    const summary=document.createElement('summary');
    summary.textContent='物語とカードのお知らせ　'+items.length+'件';
    updates.append(summary);
    for(const item of [...unread.reverse(),...items.filter(item=>seen.includes(item.key)).reverse()]){
      const row=document.createElement('article');
      const title=document.createElement('strong');
      title.textContent=item.title;
      const caption=document.createElement('span');
      caption.textContent=(seen.includes(item.key)?'':'NEW　')+item.label;
      row.append(caption,title,item.info);
      updates.append(row);
    }
    if(panel.open){
      try{localStorage.setItem(key,JSON.stringify(items.map(item=>item.key)))}catch{}
      trigger.classList.remove('has-fork');trigger.setAttribute('aria-label','お知らせ');
    }
  }
  window.addEventListener('school-fork-change',refreshStories);
  window.addEventListener('campus-progress',refreshStories);
  refreshStories();
  trigger.onclick=()=>{
    const api=window.StudyProgress,state=api.read().state;
    const total=api.entranceTotal(state),level=api.experienceLevelView(state.experienceTotal||0).level;
    const list=panel.querySelector('section'),items=panel.querySelector('details div');
    list.replaceChildren();items.replaceChildren();
    const goals=Object.entries(api.entranceGoals);
    const next=goals.find(([id,n])=>n>total&&!api.storyClear(state,id));
    panel.querySelector('p').textContent='高校入試で '+total+' 問正解！ '+(next?'あと '+(next[1]-total)+' 問で '+Wardrobe.name(next[0]):'入試の仲間が全員そろったよ！');
    const ids=goals.filter(([id,n])=>n<=total||api.storyClear(state,id)).reverse().map(([id])=>id);
    if(level>=3)ids.push('girl');
    ids.push('cat');
    if(api.encoreFound(state))ids.unshift('takuya');
    ids.unshift(...api.roomRoster(state).filter(Festival.isExtra));
    const locked=api.clothingLocks(state);
    for(const id of ids){
      const row=document.createElement('article');
      row.append(DressArt.thumb(id,'hair',0,0),Wardrobe.name(id)+(id==='cat'?' は最初の仲間':' を解放！'));
      const detail=document.createElement('small');
      detail.textContent=Festival.isExtra(id)?'放課後の出会い':id==='takuya'?'ひみつのアンコール':api.storyClear(state,id)?'物語 第'+(api.storyRoster.indexOf(id)+1)+'巻クリア':api.entranceGoals[id]?'入試 '+api.entranceGoals[id]+'問正解':id==='cat'?'スタート':'Lv.3';
      row.append(detail);list.append(row);
      const available=api.wardrobeLevel(state,id,level);
      const line=document.createElement('p');
      const unlocked=api.outfitChoices.filter(i=>!locked(id,'outfit',i));
      const styles=['hair','color'].map((kind,i)=>
        (i?'髪色 ':'髪型 ')+api.WARDROBE_LEVELS[id][kind].filter(n=>n<=available).length+'/20');
      line.textContent=Wardrobe.name(id)+'　衣装 '+unlocked.length+'/'+api.outfitChoices.length+'着　'+styles.join('・');
      if(line.textContent.trim()!==Wardrobe.name(id))items.append(line);
    }
    const sets=document.createElement('p');
    sets.textContent='耳・しっぽ　'+(api.WARDROBE_LEVELS.cat.fur.filter(v=>v<=level).length-1)+' / 20セット　アクセは星・リボン・チェーンから選べます。';
    items.prepend(sets);
    for(const prize of [...CatRoom.poses.filter(p=>p.level>1),{name:'キャラギャラリー',level:6}]){
      if(level>=prize.level)list.append(elNotice(prize));
    }
    function elNotice(p){const row=document.createElement('article');row.textContent='Lv.'+p.level+'　'+(p.id?'ポーズ「'+p.name+'」':p.name)+' を解放！';return row}
    panel.showModal();refreshStories();panel.scrollTop=0;
  };
})();
