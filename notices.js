(()=>{
  const trigger=document.createElement('button');
  trigger.id='newsOpen';trigger.type='button';trigger.textContent='🔔 お知らせ';
  document.querySelector('#titleMenu .home-board').append(trigger);
  const panel=document.createElement('dialog');
  panel.id='newsPanel';
  panel.setAttribute('aria-labelledby','newsTitle');
  panel.innerHTML='<header><strong id="newsTitle">お知らせ</strong><form method="dialog"><button>閉じる</button></form></header><p></p><section></section><details><summary>解放した着せ替え</summary><div></div></details>';
  document.body.append(panel);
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
    for(const id of ids){
      const row=document.createElement('article');
      row.append(DressArt.thumb(id,'hair',0,0),Wardrobe.name(id)+(id==='cat'?' は最初の仲間':' を解放！'));
      const detail=document.createElement('small');
      detail.textContent=api.storyClear(state,id)?'物語 第'+(api.storyRoster.indexOf(id)+1)+'巻クリア':api.entranceGoals[id]?'入試 '+api.entranceGoals[id]+'問正解':id==='cat'?'スタート':'Lv.3';
      row.append(detail);list.append(row);
      const available=api.wardrobeLevel(state,id,level);
      const line=document.createElement('p');
      line.textContent=Wardrobe.name(id)+'　'+Object.entries(api.WARDROBE_LEVELS[id]).flatMap(([kind,levels])=>levels.flatMap((n,i)=>i&&n<=available&&(kind!=='outfit'||(api.outfitChoices.includes(i)&&level>=n))?[DressArt.names[id][kind][i]]:[])).join('・');
      if(line.textContent.trim()!==Wardrobe.name(id))items.append(line);
    }
    for(const prize of [...CatRoom.poses.filter(p=>p.level>1),{name:'キャラギャラリー',level:6}]){
      if(level>=prize.level)list.append(elNotice(prize));
    }
    function elNotice(p){const row=document.createElement('article');row.textContent='Lv.'+p.level+'　'+(p.id?'ポーズ「'+p.name+'」':p.name)+' を解放！';return row}
    panel.showModal();panel.scrollTop=0;
  };
})();
