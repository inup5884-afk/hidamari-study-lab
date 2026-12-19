// A stage has a single lifetime, from mounting the Band tab to the next paint.
(() => {
  'use strict';
  const roles=['ボーカル','ギター','ベース','ドラム','キーボード'];
  const paths={
    close:'M6 6l12 12M18 6 6 18',prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
    full:'M3 9V4h6M15 4h6v5M21 15v5h-6M9 20H3v-5',
    back:'M9 3v6H3M21 9h-6V3M15 21v-6h6M3 15h6v6',
    on:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',
    off:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
    switch:'M3 8h17l-4-4M21 16H4l4 4',add:'M12 5v14M5 12h14',
    star:'M12 2l3 6.5 7 1-5 5 1.2 7L12 18l-6.2 3.5L7 14.5l-5-5 7-1Z',
    music:'M9 17V6L21 3v11M9 17a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0M21 14a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0',
    check:'M4 12l5 5L20 6',stop:'M5 5h14v14H5z'
  };
  const node=(tag,cls='',text='')=>{
    const el=document.createElement(tag);el.className=cls;el.textContent=text;return el;
  };
  function icon(key){
    const el=node('span','band-icon');
    el.setAttribute('aria-hidden','true');
    el.innerHTML='<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>';
    return el;
  }
  function button(cls,text,click,key,labelOnly=false){
    const b=node('button',cls);
    b.type='button';b.onclick=click;
    if(key)b.append(icon(key));
    if(labelOnly){b.setAttribute('aria-label',text);b.title=text}
    else b.append(text);
    return b;
  }
  function head(who,w){
    const pick=w[who];
    const el=DressArt.thumb(who,'hair',pick.hair,pick.color,0,pick);
    el.setAttribute('viewBox','0 0 520 520');
    return el;
  }
  function face(who,w){
    const el=node('span','band-face');
    el.append(who?head(who,w):icon('add'));
    return el;
  }
  function performer(who,k,w,name){
    const player=node('div','band-player part-'+k);
    const rig=node('div','band-rig'),kit=node('img','stage-suit');
    kit.alt='';kit.src='home/town/band-'+(who?k:5)+'.webp';
    rig.append(kit);player.append(rig);
    if(!who){player.classList.add('vacant');return player}
    player.setAttribute('role','img');
    player.setAttribute('aria-label',roles[k]+'・'+name(who));
    const portrait=node('div','stage-head');
    portrait.append(head(who,w));
    rig.append(portrait);
    // Mic and drumsticks sit in front of the jaw, with the collar behind it.
    if(k===0||k===3){
      const front=kit.cloneNode();front.className='stage-front';rig.append(front);
    }
    return player;
  }
  function picker({body,band,pool,name,wardrobe,choose},part){
    const panel=node('dialog','band-picker');
    const title=node('h3','',roles[part]+'を選ぶ');title.id='roleTitle';
    panel.setAttribute('aria-labelledby',title.id);
    const top=node('div','band-line');
    top.append(title,button('','閉じる',()=>panel.close(),'close',true));
    const grid=node('div','band-roster');
    panel.append(top,node('p','','担当のあるメンバーを選ぶと、2人が入れ替わるよ。'),grid);
    for(const who of pool){
      const role=band.indexOf(who);
      const b=button('band-option part-'+role,'',()=>{
        panel.close();
        if(role!==part)choose(part,who);
      });
      b.setAttribute('aria-pressed',String(role===part));
      b.append(face(who,wardrobe),node('b','',name(who)),node('small','',roles[role]||'交代'));
      if(role===part)b.append(icon('check'));
      grid.append(b);
    }
    panel.onclick=e=>{
      if(e.target!==panel)return;
      const r=panel.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();
    };
    panel.onclose=()=>panel.remove();
    body.append(panel);panel.showModal();
    grid.querySelector('[aria-pressed=true]')?.focus();
  }
  function stage({action,shows,band,wardrobe,name}){
    const art=node('div','town-band'+(action?' playing':''));
    const sky=node('div','band-sky');
    art.append(sky);
    if(action){
      for(let i=0;i<4;i++)art.append(node('i','light-beam beam-'+i));
      if(action==='live'){
        for(let i=0;i<22;i++){
          const fleck=node('i','band-confetti');
          fleck.style.cssText='left:'+((i*37+1)%100)+'%;animation-delay:-'+(i*.67)+'s;animation-duration:'+(3.1+i%4*.65)+'s';
          art.append(fleck);
        }
      }
    }
    for(const k of [3,4,1,2,0]){
      if(band[k]||k>2)art.append(performer(band[k],k,wardrobe,name));
    }
    const badge=node('div','band-badge',action==='live'?'LIVE':action?'REHEARSAL':'STANDBY');
    if(action==='live')badge.append(node('span','','#'+String(shows).padStart(2,'0')));
    art.append(badge);
    return art;
  }
  function lineup(opts){
    const {band,wardrobe,name,visit,action}=opts;
    const section=node('div','band-crew');
    const title=node('div','band-line');
    title.append(node('b','','メンバー'),node('small','','タップで入れ替え'));
    if(!action)title.lastChild.prepend(icon('switch'));
    else title.lastChild.textContent=action==='live'?'第'+opts.shows+'回公演':'リハーサル';
    const list=node('div','band-cast');
    roles.forEach((role,k)=>{
      const who=band[k];
      const slot=button('band-slot part-'+k,'',()=>who?picker(opts,k):visit());
      slot.disabled=!!action;
      slot.append(face(who,wardrobe),node('b','',who?name(who):'さがす'),node('small','',role));
      slot.setAttribute('aria-label',role+'　'+(who?name(who):'仲間をさがす'));
      list.append(slot);
    });
    section.append(title,list);return section;
  }
  function controls(opts){
    const {practice,band,action,ready,visit,rehearse,confirm,finish}=opts;
    const section=node('div','band-desk'),line=node('div','band-line'),actions=node('div','band-actions');
    if(action){
      line.append(node('span','',action==='live'?'練習ポイント　残り '+practice:'音合わせでは練習ポイントは減りません'));
      actions.append(button('town-main',action==='live'?'ライブを終える':'音合わせを終える',finish,'stop'));
    }else{
      if(band.length<5){
        line.append(node('span','','あと'+(5-band.length)+'人。庭や屋上、海で仲間を探そう！'));
        actions.append(button('town-main','街へ出かける',visit,'add'));
      }else{
        const label=node('span','','練習ポイント ');
        label.append(node('strong','',practice));
        line.append(label,node('small','',practice<12?'開催まであと'+(12-practice)+'問正解':'1問正解で1 pt ・ 1公演12 pt'));
        const meter=node('div','band-meter');
        for(let i=0;i<12;i++)meter.append(node('i',i<practice?'lit':''));
        line.append(meter);
        const main=button('town-main',ready?'ライブを開催する':'この5人で結成',confirm,'star');
        main.disabled=ready&&practice<12;
        actions.append(main);
      }
      actions.prepend(button('band-trial','音合わせ',rehearse,'music'));
    }
    section.append(line,actions);
    return section;
  }
  function mount(opts){
    const {sheet,body,feedback,action}=opts;
    sheet.classList.add('is-band');
    sheet.dataset.show=action;
    const art=stage(opts);
    const toggle=button('band-expand','ステージを拡大',()=>wide(!sheet.classList.contains('is-wide')),'full',true);
    function wide(isWide){
      sheet.classList.toggle('is-wide',isWide);
      const label=isWide?'元のサイズに戻す':'ステージを拡大';
      toggle.setAttribute('aria-label',label);toggle.title=label;
      toggle.replaceChildren(icon(isWide?'back':'full'));
      if(isWide)body.scrollTop=0;
    }
    function cancel(e){
      if(sheet.classList.contains('is-wide')){e.preventDefault();wide(false)}
    }
    sheet.addEventListener('cancel',cancel);
    art.append(toggle);
    const player=node('div','band-playerbar');
    body.append(art,player,feedback,lineup(opts),controls(opts));
    const stop=music(player,art,action);
    return ()=>{
      stop();sheet.removeEventListener('cancel',cancel);
      sheet.classList.remove('is-band','is-wide');delete sheet.dataset.show;
      sheet.insertBefore(feedback,body);
    };
  }

  // Original eight-bar loops. Each pair is one beat, 0 indicates a rest.
  const songs=[
    {name:'星降る放課後',bpm:120,roots:[41,43,40,45,41,43,36,36],
      lead:[69,72,76,0,76,74,72,69,71,74,79,0,76,74,71,0,67,71,76,0,74,72,71,67,69,72,76,79,81,0,76,0,
        77,76,72,0,69,72,76,0,74,71,67,71,74,0,79,0,76,74,72,67,72,0,76,0,74,0,72,0,0,0,67,0]},
    {name:'ネオン・スプリント',bpm:144,roots:[45,41,36,43,45,41,43,43],
      lead:[76,0,76,79,81,0,79,76,77,0,72,74,76,72,0,69,67,0,67,72,76,0,74,72,74,0,71,74,79,74,0,71,
        72,76,0,76,81,79,76,72,77,0,76,72,69,72,0,69,71,74,79,0,76,74,71,0,67,0,71,74,79,0,0,76]},
    {name:'月と帰り道',bpm:92,roots:[38,43,36,45,38,40,45,45],
      lead:[65,0,69,0,72,0,0,69,67,0,0,0,62,0,67,71,72,0,0,76,74,0,72,0,69,0,0,0,0,0,64,0,
        65,0,69,0,74,0,0,72,71,0,67,0,64,0,0,67,69,0,72,76,72,0,71,0,69,0,0,0,0,0,0,0]}
  ];
  let track=0;
  function sequence(ctx,song,start){
    const output=ctx.createGain(),step=30/song.bpm;
    output.gain.value=.65;output.connect(ctx.destination);
    const noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.16),ctx.sampleRate);
    const samples=noise.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    function play(source,t,volume,length){
      const gain=ctx.createGain();
      gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(volume,t+.008);
      gain.gain.exponentialRampToValueAtTime(.0001,t+length);
      source.connect(gain).connect(output);source.start(t);source.stop(t+length+.01);
    }
    function tone(midi,t,volume,length,type='triangle'){
      const osc=ctx.createOscillator();
      osc.type=type;osc.frequency.value=440*2**((midi-69)/12);
      play(osc,t,volume,length);
    }
    let next=start,i=0;
    const tick=()=>{
      if(ctx.state!=='running')return;
      if(next<ctx.currentTime-.1)next=ctx.currentTime+.02;
      while(next<ctx.currentTime+.13){
        const root=song.roots[i>>3],beat=i%8,note=song.lead[i];
        if(note)tone(note,next,.125,step*(song.lead[(i+1)%64]?1.35:2.8));
        if(beat===0||beat===4||beat===7){
          tone(root+(beat===7?7:0),next,.16,step*2.8,'sine');
          const kick=ctx.createOscillator();
          kick.frequency.setValueAtTime(155,next);kick.frequency.exponentialRampToValueAtTime(43,next+.115);
          play(kick,next,.23,.21);
        }
        if(beat===0||beat===3||beat===6){
          const minor=[38,40,45].includes(root);
          for(const offset of [12,minor?15:16,19])tone(root+offset,next,.044,step*2.9);
        }
        const hit=ctx.createBufferSource();hit.buffer=noise;
        const snare=beat%4===2;
        play(hit,next,snare?.065:.014,snare?.145:.058);
        i=(i+1)%64;next+=step;
      }
    };
    tick();const timer=setInterval(tick,45);
    return ()=>{clearInterval(timer);output.disconnect()};
  }
  function music(bar,art,action){
    const title=node('div','band-song'),disc=node('span','band-disc');
    const audio=window.AudioContext||window.webkitAudioContext;
    let ctx,halt,enabled=false,closed=false;
    const listen=button('music-toggle','音を出す',()=>sound(!enabled),'off',true);
    const prev=button('','前の曲',()=>select(track-1),'prev',true),next=button('','次の曲',()=>select(track+1),'next',true);
    const bars=node('div','band-level');
    for(let i=0;i<7;i++)bars.append(node('i'));
    title.setAttribute('aria-live','polite');
    bar.append(disc,title,bars,prev,next);
    if(action&&audio)art.append(listen);
    function label(on){
      enabled=on;
      const text=on?'音を止める':'音を出す';
      listen.setAttribute('aria-label',text);listen.title=text;
      listen.setAttribute('aria-pressed',String(on));
      listen.replaceChildren(icon(on?'on':'off'));
    }
    async function sound(on){
      label(on);
      halt?.();halt=null;
      if(!on){ctx?.suspend().catch(()=>{});return}
      try{
        ctx??=new audio();
        await ctx.resume();
        if(!closed&&enabled&&!halt)halt=sequence(ctx,songs[track],ctx.currentTime+.04);
      }catch{
        if(!closed){label(false);listen.textContent='再試行'}
      }
    }
    function select(i){
      track=(i+songs.length)%songs.length;
      const song=songs[track];
      title.replaceChildren(node('small','','TRACK 0'+(track+1)+'   /   '+song.bpm+' BPM'),node('b','',song.name));
      art.dataset.track=track;
      art.parentElement.style.setProperty('--beat',60/song.bpm+'s');
      if(enabled)sound(true);
    }
    function hide(){if(document.hidden&&enabled)sound(false)}
    select(track);label(false);
    document.addEventListener('visibilitychange',hide);
    return ()=>{
      closed=true;halt?.();ctx?.close().catch(()=>{});
      document.removeEventListener('visibilitychange',hide);
      art.parentElement?.style.removeProperty('--beat');
    };
  }
  window.LiveBand={mount};
})();
