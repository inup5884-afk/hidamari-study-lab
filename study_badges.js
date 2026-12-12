// The sticker book is a view of the player's existing saved results.
(() => {
  'use strict';
  const designs={
    first:['はじめの一歩','🐾','最後まで１回解く',1,
      `<g fill="#ffa3ae" transform="rotate(-12 32 32)">
        <ellipse cx="14" cy="27" rx="6" ry="8"/><ellipse cx="25" cy="17" rx="6" ry="8"/>
        <ellipse cx="40" cy="17" rx="6" ry="8"/><ellipse cx="51" cy="27" rx="6" ry="8"/>
        <path d="M17 39Q32 17 47 39C56 52 44 57 36 53Q32 51 28 53C17 57 8 51 17 39Z"/>
        <path d="M32 46Q21 39 27 36Q30 35 32 38Q34 35 37 36Q43 39 32 46Z" fill="white" stroke="none"/>
      </g>`],
    combo:['５連コンボ','🌠','５コンボを出す',5,
      `<path fill="#78dfcd" d="M8 49Q14 23 37 17L44 33Q30 37 19 56L19 44Z"/>
      <path d="M17 38Q25 28 36 26" fill="none" stroke="#fff"/>
      <path fill="#ffdc69" d="M38 6L44 17L57 20L48 30L49 43L37 37L25 43L26 29L17 20L31 17Z"/>
      <path d="M32 24V26M43 24V26M35 30Q38 33 41 30" fill="none"/>
      <path d="M48 46L50 50L54 52L50 54L48 58L46 54L42 52L46 50Z" fill="#ff98be" stroke-width="1.6"/>`],
    perfect:['満点の王冠','👑','１回で全問正解',1,
      `<path fill="#ffd558" d="M9 19L22 28L32 13L42 28L55 19L49 48H15Z"/>
      <g fill="#ff9e9d"><circle cx="9" cy="18" r="4"/><circle cx="32" cy="12" r="4"/><circle cx="55" cy="18" r="4"/></g>
      <rect x="13" y="44" width="38" height="8" rx="4" fill="#ffad56"/>
      <path fill="#ff82a1" d="M32 40C12 26 29 25 32 31C35 25 52 26 32 40Z"/>
      <path d="M19 34V37M45 34V37"/>`],
    explorer:['単元探検家','💐','５つの単元を完走',5,
      `<path fill="#83dabe" d="M33 42Q5 39 6 20Q27 19 33 42Q36 18 58 19Q55 43 33 42Z"/>
      <path fill="#b2e9ff" d="M9 31Q32 45 55 31L38 56H26Z"/>
      <g fill="#ff9ab9"><circle cx="19" cy="27" r="9"/><circle cx="45" cy="27" r="9"/></g>
      <path fill="#ffdc70" d="M32 9C43 2 45 12 42 16C54 20 44 29 39 26C43 38 25 37 26 27C17 32 12 17 22 16C18 7 28 4 32 9Z"/>
      <circle cx="32" cy="20" r="4" fill="#fff9dc"/>
      <path d="M32 46Q14 32 19 52Q22 55 32 48Q50 59 45 41Q43 37 32 46Z" fill="#ff89a6"/>`],
    hundred:['百問の達人','🐣','合計100問正解',100,
      `<path fill="#ffe280" d="M13 37Q7 15 28 14Q21 3 34 11Q49 3 38 15Q56 18 51 38Z"/>
      <path fill="#fff6df" d="M9 32L21 39L29 32L39 40L54 31Q55 56 32 56Q9 56 9 32Z"/>
      <path d="M23 24V27M41 24V27"/><path fill="#ff9b46" d="M27 29L32 26L37 29L32 33Z" stroke-width="1.5"/>
      <path d="M16 30H20M44 30H48" stroke="#ff946e" stroke-width="3"/>
      <path d="M19 45H23M39 47H42" stroke="#9ad5f0" stroke-width="5"/>`],
    thousand:['千問の星','🏅','合計1,000問正解',1000,
      `<path fill="#7ab8f2" d="M18 33L11 55L22 52L27 59L33 40L39 59L44 52L54 55L46 33Z"/>
      <circle cx="32" cy="26" r="22" fill="#ffcd54"/>
      <path fill="#fff0b6" d="M16 28L18 11L27 17H37L46 11L48 28Q48 41 32 41Q16 41 16 28Z"/>
      <path d="M24 25V28M40 25V28M27 32Q30 36 32 32Q34 36 37 32" fill="none"/>
      <path d="M18 30H21M43 30H46" stroke="#ff99a4" stroke-width="3"/>`]
  };
  const count=n=>Number.isSafeInteger(n)&&n>0?n:0;
  function list(state){
    let combo=0,perfect=0,total=0;
    const units=new Set();
    for(const row of Object.values(state?.records||{})){
      if(!row?.packId||!count(row.completions))continue;
      units.add(row.packId);
      if(row.hadPerfect===true)perfect=1;
      combo=Math.max(combo,count(row.peakCombo));
      for(const run of [row.best,row.latest]){
        combo=Math.max(combo,count(run?.maxCombo));
        if(count(run?.answered)&&run.correctCount===run.answered)perfect=1;
      }
    }
    // Question totals survive the 400-day limit on the daily report.
    const items=Object.values(state?.itemProgress||{});
    for(const item of items)total+=count(item?.correct??item?.clean);
    if(!items.length){
      for(const day of Object.values(state?.daily||{}))
        for(const row of Object.values(day||{}))total+=Math.min(count(row?.correct),count(row?.answered));
    }
    const values={first:units.size?1:0,combo,perfect,explorer:units.size,hundred:total,thousand:total};
    return Object.entries(designs).map(([id,[name,icon,detail,goal]])=>{
      const current=Math.min(goal,values[id]);
      return {id,name,icon,detail,current,goal,earned:current>=goal};
    });
  }

  function sticker(id){
    const art=document.createElementNS('http://www.w3.org/2000/svg','svg');
    for(const [k,v] of Object.entries({viewBox:'0 0 64 64',width:48,height:48,'aria-hidden':'true',
      stroke:'#593847','stroke-width':2.5,'stroke-linejoin':'round','stroke-linecap':'round'}))art.setAttribute(k,v);
    art.style.cssText='border-radius:50%;box-shadow:0 2px 3px #37584c30';
    // Only fixed path templates are used, never data from the save file.
    art.innerHTML='<circle cx="32" cy="32" r="32" fill="white" stroke="none"/>'+(designs[id]?.[4]||designs.first[4]);
    return art;
  }

  const rules=`
    details.study-album{margin:0 0 14px;overflow:hidden;border:2px solid #173e3b;border-radius:18px;box-shadow:0 4px #bfe6d8;color:#173e3b;background:#fff;font:700 14px/1.45 ZenRound,sans-serif}
    .study-album summary{min-height:64px;display:grid;align-items:center;grid-template-columns:auto 1fr auto;gap:2px 8px;list-style:none;padding:12px;background:linear-gradient(100deg,#fff8d9,#ffeff2);cursor:pointer}
    .study-album summary::-webkit-details-marker{display:none}
    .study-album summary:focus-visible{outline:3px solid #2367aa;outline-offset:-4px}
    .study-album summary svg{grid-row:1/3;width:42px;height:42px;transform:rotate(-8deg)}
    .study-album summary strong{font-size:clamp(14px,4.4vw,18px)}
    .study-album summary b{display:flex;align-items:center;gap:10px;font-size:14px}
    .study-album summary b::after{content:"";width:7px;height:7px;border-right:2px solid;border-bottom:2px solid;transform:rotate(45deg);margin:-3px 2px 0 0}
    .study-album[open] summary b::after{transform:rotate(225deg);margin-top:4px}
    .study-album summary span{grid-column:2/4;font-size:13px;color:#754052}
    .study-album ul{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;list-style:none;margin:0;padding:10px;background:repeating-linear-gradient(white 0 23px,#e5eff9 23px 24px)}
    .study-album li{display:grid;justify-items:center;align-content:start;padding:8px 3px;border:1px dashed #92afa8;border-radius:14px;background:#f5fafbe8;text-align:center}
    .study-album li:not(.earned) svg{filter:grayscale(.85) opacity(.6)}
    .study-album li strong{font-size:15px;margin-top:4px}
    .study-album li span{color:#41615e;font-size:12px}
    .study-album li b{color:#345950;font-size:13px;margin-top:4px}
    .study-album li.earned{background:#e4f8f1;border:1px solid #8ccaba}
    .study-album li.earned svg{transform:rotate(-5deg)}
    .study-album li.earned b{color:#0f7156}
    @media(min-width:460px){.study-album ul{grid-template-columns:repeat(3,minmax(0,1fr))}}
  `;
  function el(tag,text){
    const node=document.createElement(tag);
    if(text!==undefined)node.textContent=text;
    return node;
  }
  const pinKey='hidamari.sticker';
  let favorite='';
  try{favorite=localStorage.getItem(pinKey)||''}catch(_){}
  function pinned(state){
    return favorite&&list(state).some(b=>b.id===favorite&&b.earned)?favorite:'';
  }

  function render(host,state){
    if(!document.getElementById('study-album-style')){
      const css=el('style',rules);
      css.id='study-album-style';
      document.head.append(css);
    }
    const badges=list(state);
    const earned=badges.filter(b=>b.earned);
    const next=earned.length===0?badges[0]:badges.filter(b=>!b.earned).sort((a,b)=>b.current/b.goal-a.current/a.goal)[0];
    const goal=!next?'ぜんぶ集めたよ！':next.goal>=100?
      next.name+'まで あと'+(next.goal-next.current)+'問正解':
      'つぎは '+next.detail+(next.goal>1?'　'+next.current+' / '+next.goal:'');
    const album=el('details'),summary=el('summary'),grid=el('ul');
    album.className='study-album';
    summary.append(sticker(next?.id||'thousand'),el('strong','相棒のシール帳'),el('b',earned.length+' / '+badges.length),
      el('span',goal));
    const hint=el('p','集めたシールをタップして「今日の課題」に貼ろう');
    hint.className='sticker-hint';
    hint.setAttribute('role','status');
    const buttons=new Map();
    const updatePins=()=>{
      for(const [id,button] of buttons){
        const active=id===favorite;
        button.setAttribute('aria-pressed',String(active));
        button.querySelector('b').textContent=active?'✓ 貼っています':'今日の課題に貼る';
      }
    };
    for(const badge of badges){
      const li=el('li');
      if(badge.earned)li.className='earned';
      li.append(sticker(badge.id),el('strong',badge.name),el('span',badge.detail),
        el('b',badge.earned?'✓ ゲット！':badge.current+' / '+badge.goal));
      if(badge.earned){
        const btn=el('button');
        btn.type='button';
        btn.append(...li.childNodes);
        btn.addEventListener('click',()=>{
          favorite=favorite===badge.id?'':badge.id;
          try{localStorage.setItem(pinKey,favorite)}catch(_){}
          hint.textContent=favorite?badge.name+' を「今日の課題」に貼ったよ！':'シールをはずしました';
          updatePins();
        });
        buttons.set(badge.id,btn);
        li.append(btn);
      }
      grid.append(li);
    }
    updatePins();
    album.append(summary);
    if(earned.length)album.append(hint);
    album.append(grid);
    host.append(album);
    return album;
  }
  window.StudyBadges={list,sticker,render,pinned};
})();
