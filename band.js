// A stage has a single lifetime, from mounting the Band tab to the next paint.
(() => {
  'use strict';
  const roles=['ボーカル','ギター','ベース','ドラム','キーボード'];
  const paths={
    mic:'M8.5 6a3.5 3.5 0 0 1 7 0v5a3.5 3.5 0 0 1-7 0V6ZM5 10v1a7 7 0 0 0 14 0v-1M12 18v4M8 22h8',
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
    if(who===w.character)el.append(node('span','band-me','自分'));
    return el;
  }
  // Keep joint centres in the 512px costume atlas. Only the display layers move.
  function instruments(rig,kit,k){
    if(k===3){
      for(const left of [true,false]){
        const stick=node('i',left?'stick stick-left':'stick stick-right');
        rig.append(stick);
      }
    }
    const layers=[['stage-front'],['strumming'],['plucking'],['stage-front'],['keys-left','keys-right']][k];
    for(const cls of layers){
      const piece=kit.cloneNode();
      piece.className=cls;rig.append(piece);
    }
  }
  function performer(who,k,w,name,style,playing=false){
    const player=node('div','band-player part-'+k);
    const rig=node('div','band-rig'),kit=node('img','stage-suit');
    player.dataset.part=k;
    kit.alt='';kit.src=suit(style,who?k:5);
    rig.append(kit);player.append(rig);
    if(!who){player.classList.add('vacant');return player}
    player.setAttribute('role','img');
    player.setAttribute('aria-label',roles[k]+'・'+name(who));
    const portrait=node('div','stage-head');
    portrait.append(head(who,w));
    rig.append(node('i','stage-neck'),portrait);
    if(playing)instruments(rig,kit,k);
    else if(k===0||k===3){
      const front=kit.cloneNode();front.className='stage-front';rig.append(front);
    }
    return player;
  }
  function openPanel(body,title,sub,render){
    const panel=node('dialog','band-picker');
    panel.setAttribute('aria-label',title);
    const top=node('div','band-line'),contents=node('div','band-menu');
    top.append(node('h3','',title),button('','閉じる',()=>panel.close(),'close',true));
    panel.append(top,node('p','',sub),contents);
    render(contents,()=>panel.close());
    panel.onclick=e=>{
      if(e.target!==panel)return;
      const r=panel.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();
    };
    panel.onclose=()=>panel.remove();
    body.append(panel);panel.showModal();
    (contents.querySelector('[aria-pressed=true]')||contents.firstElementChild)?.focus();
  }
  function picker({body,band,pool,name,wardrobe,choose},part){
    openPanel(body,roles[part]+'を選ぶ','担当のあるメンバーを選ぶと、2人が入れ替わるよ。',(grid,close)=>{
      grid.classList.add('band-roster');
      for(const who of pool){
        const role=band.indexOf(who);
        const b=button('band-option part-'+role,'',()=>{
          close();
          if(role!==part)choose(part,who);
        });
        b.setAttribute('aria-pressed',String(role===part));
        b.append(face(who,wardrobe),node('b','',name(who)),node('small','',roles[role]||'交代'));
        if(role===part)b.append(icon('check'));
        grid.append(b);
      }
    });
  }
  function scout({body,band,pool,visit}){
    openPanel(body,'バンドの仲間をさがす','あと'+(5-band.length)+'人で結成！　行き先を選んで、街で仲間と出会おう。',(grid,close)=>{
      for(const [id,place,hint] of [
        ['minato',9,'貝がらを拾う'],['koharu',1,'季節を春にして種をまく'],
        ['yozora',3,'夜にして星を探す'],['hane',7,'星集めで3個以上取る']
      ]){
        if(pool.includes(id))continue;
        const b=button('band-destination','',()=>{close();visit(place)});
        const photo=node('span');
        photo.style.backgroundImage='url(home/town/place'+place+'.webp)';
        const line=node('span');line.append(node('b','',Festival.locations[place]),node('small','',hint));
        b.append(photo,line,icon('next'));grid.append(b);
      }
    });
  }
  const suit=(style,k)=>'home/town/'+(style==='pop'?'band':style)+'-'+k+'.webp';
  const venue=style=>'home/town/'+(style==='pop'?'skyline':'venue-'+style)+'.webp';
  function songPicker({body,band,wardrobe,name},select){
    openPanel(body,'曲と衣装','曲を選ぶと、全員のステージ衣装と会場が変わるよ。',(grid,close)=>{
      songs.forEach((song,i)=>{
        const b=button('band-track','',()=>{close();if(i!==track)select(i)});
        b.dataset.style=song.style;
        b.setAttribute('aria-pressed',String(i===track));
        const thumbnail=node('span','track-cover');
        thumbnail.style.backgroundImage='url('+venue(song.style)+')';
        thumbnail.append(performer(band[0],0,wardrobe,name,song.style));
        thumbnail.setAttribute('aria-hidden','true');
        const copy=node('span','track-copy');
        copy.append(node('small','',song.genre+'   ·   '+song.bpm+' BPM'),node('b','',song.name));
        b.append(thumbnail,copy,icon(i===track?'check':'next'));
        grid.append(b);
      });
    });
  }
  function camera(art,opts){
    const {body,band,name}=opts;
    const reset=button('band-return','',()=>show(-1));
    art.append(reset);
    const players=[...art.querySelectorAll('.band-player:not(.vacant)')];
    let selected=-1;
    function show(k){
      selected=selected===k?-1:k;
      art.classList.toggle('close-up',selected>=0);
      for(const player of players)player.classList.toggle('featured',Number(player.dataset.part)===selected);
      body.querySelectorAll('.band-slot').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));
      if(selected>=0)reset.replaceChildren(icon('back'),name(band[selected])+'　／　全員に戻す');
    }
    // The fixed hit area is independent of the animated arms and head.
    for(const player of players)player.onclick=()=>show(Number(player.dataset.part));
    return show;
  }
  function stage({action,shows,band,wardrobe,name,choose}){
    const art=node('div','town-band'+(action?' playing':''));
    // Drop the low-opacity halo outside the rock atlas without darkening the ink.
    if(!document.getElementById('rock-alpha')){
      const defs=document.createElementNS('http://www.w3.org/2000/svg','svg');
      defs.setAttribute('width','0');defs.setAttribute('height','0');
      defs.style.position='absolute';
      defs.setAttribute('aria-hidden','true');
      defs.innerHTML='<defs><filter id="rock-alpha"><feComponentTransfer><feFuncA type="linear" slope="1.14" intercept="-.14"/></feComponentTransfer></filter></defs>';
      document.body.append(defs);
    }
    const sky=node('div','band-sky');
    sky.style.backgroundImage='url('+venue(songs[track].style)+')';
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
      if(band[k]||k>2)art.append(performer(band[k],k,wardrobe,name,songs[track].style,!!action));
    }
    const me=wardrobe.character;
    if(action){
      const badge=node('div','band-badge',action==='live'?'LIVE':'REHEARSAL');
      if(action==='live')badge.append(node('span','','#'+String(shows).padStart(2,'0')));
      art.append(badge);
    }else if(band[0]===me){
      const lead=node('span','band-lead');
      lead.append(icon('mic'),name(me)+'がボーカル');
      art.append(lead);
    }else{
      const sing=button('band-sing','自分をボーカルに',()=>choose(0,me));
      sing.prepend(face(me,wardrobe));
      sing.setAttribute('aria-label','自分をボーカルに');
      sing.title=name(me)+'をボーカルにする';
      art.append(sing);
    }
    return art;
  }
  function lineup(opts,focus){
    const {band,wardrobe,name,action}=opts;
    const section=node('div','band-crew');
    const title=node('div','band-line');
    title.append(node('b','','メンバー'),node('small','','タップで入れ替え'));
    if(!action&&band.length<5)title.lastChild.textContent=band.length+' / 5 人';
    else if(!action)title.lastChild.prepend(icon('switch'));
    else title.lastChild.textContent='タップでクローズアップ';
    const list=node('div','band-cast');
    roles.forEach((role,k)=>{
      const who=band[k];
      const slot=button('band-slot part-'+k,'',()=>action?focus(k):who?picker(opts,k):scout(opts));
      slot.disabled=!!action&&!who;
      if(action)slot.setAttribute('aria-pressed','false');
      slot.append(face(who,wardrobe),node('b','',who?name(who):'さがす'),node('small','',role));
      const label=who?name(who)+(who===wardrobe.character?'（自分）':''):'仲間をさがす';
      slot.setAttribute('aria-label',role+'　'+label+(action&&who?'のカメラ':''));
      list.append(slot);
    });
    section.append(title,list);return section;
  }
  function controls(opts){
    const {practice,band,action,ready,rehearse,confirm,finish}=opts;
    const section=node('div','band-desk'),line=node('div','band-line'),actions=node('div','band-actions');
    if(action){
      if(action==='live'){
        const next=Festival.nextShow(opts.shows);
        line.append(node('small','',next?'次の秘密の衣装まであと'+(next-opts.shows)+'公演':'ライブ衣装のごほうびをコンプリート！'));
      }
      line.append(node('span','',action==='live'?'練習ポイント　残り '+practice:'音合わせでは練習ポイントは減りません'));
      actions.append(button('town-main',action==='live'?'ライブを終える':'音合わせを終える',finish,'stop'));
    }else{
      if(band.length<5){
        line.append(node('span','','5人で結成まで、あと'+(5-band.length)+'人。音合わせは今すぐ遊べるよ。'));
        actions.append(button('town-main','仲間をさがす',()=>scout(opts),'add'));
      }else{
        const label=node('span','','練習ポイント ');
        label.append(node('strong','',practice));
        line.append(label,node('small','',practice<12?'開催まであと'+(12-practice)+'問正解':'1問正解で1 pt ・ 1公演12 pt'));
        const meter=node('div','band-meter');
        for(let i=0;i<12;i++)meter.append(node('i',i<practice?'lit':''));
        line.append(meter);
        const main=button('town-main',ready?'ライブを開催する':opts.formed?'編成を保存':'この5人で結成',confirm,'star');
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
    const focus=action?camera(art,opts):null;
    const toggle=button('band-expand','ステージを拡大',()=>wide(!sheet.classList.contains('is-wide')),'full',true);
    function wide(isWide){
      sheet.classList.toggle('is-wide',isWide);
      const label=isWide?'元のサイズに戻す':'ステージを拡大';
      toggle.setAttribute('aria-label',label);toggle.title=label;
      toggle.replaceChildren(icon(isWide?'back':'full'));
      if(isWide)body.scrollTop=0;
    }
    function cancel(e){
      if(art.classList.contains('close-up')){e.preventDefault();focus(-1)}
      else if(sheet.classList.contains('is-wide')){e.preventDefault();wide(false)}
    }
    sheet.addEventListener('cancel',cancel);
    art.append(toggle);
    const player=node('div','band-playerbar');
    body.append(art,player,feedback,lineup(opts,focus),controls(opts));
    const stop=music(player,art,opts);
    return ()=>{
      stop();sheet.removeEventListener('cancel',cancel);
      sheet.classList.remove('is-band','is-wide');delete sheet.dataset.show;
      sheet.insertBefore(feedback,body);
    };
  }

  // Original eight-bar loops. Each pair is one beat, 0 indicates a rest.
  const songs=[
    {style:'pop',genre:'アイドルポップ',name:'星降る放課後',bpm:120,roots:[41,43,40,45,41,43,36,36],
      lead:[69,72,76,0,76,74,72,69,71,74,79,0,76,74,71,0,67,71,76,0,74,72,71,67,69,72,76,79,81,0,76,0,
        77,76,72,0,69,72,76,0,74,71,67,71,74,0,79,0,76,74,72,67,72,0,76,0,74,0,72,0,0,0,67,0]},
    {style:'rock',genre:'ロック',name:'ネオン・スプリント',bpm:144,roots:[45,41,36,43,45,41,43,43],
      lead:[76,0,76,79,81,0,79,76,77,0,72,74,76,72,0,69,67,0,67,72,76,0,74,72,74,0,71,74,79,74,0,71,
        72,76,0,76,81,79,76,72,77,0,76,72,69,72,0,69,71,74,79,0,76,74,71,0,67,0,71,74,79,0,0,76]},
    {style:'jazz',genre:'ジャズ',name:'月と帰り道',bpm:92,roots:[38,43,36,45,38,40,45,45],
      lead:[65,0,69,0,72,0,0,69,67,0,0,0,62,0,67,71,72,0,0,76,74,0,72,0,69,0,0,0,0,0,64,0,
        65,0,69,0,74,0,0,72,71,0,67,0,64,0,0,67,69,0,72,76,72,0,71,0,69,0,0,0,0,0,0,0]},
    {style:'wa',genre:'和ロック',name:'千夜の花火',bpm:132,roots:[38,36,41,45,38,36,45,38],
      lead:[74,0,77,79,81,0,84,81,79,77,74,0,72,0,69,72,74,77,79,0,81,84,81,79,77,0,76,74,69,0,72,0,
        74,77,0,79,81,0,86,84,81,79,77,74,72,0,79,77,76,69,72,76,81,79,77,76,74,0,69,72,74,0,0,0]},
    {style:'edm',genre:'EDM',name:'シグナル・ゼロ',bpm:128,roots:[40,36,43,38,40,36,43,38],
      lead:[0,76,76,79,0,76,83,0,0,72,72,76,79,76,0,72,0,71,74,0,79,0,83,79,81,78,74,0,0,69,74,78,
        76,0,76,83,0,86,83,79,0,76,79,84,0,83,79,76,0,71,74,79,83,79,74,71,69,0,74,78,81,0,78,0]}
  ];
  let track=0;
  function sequence(ctx,song,start){
    const {style,bpm}=song,step=30/bpm;
    const jazz=style==='jazz',rock=style==='rock',wa=style==='wa',edm=style==='edm';
    const output=ctx.createGain();
    output.gain.value=.68;
    output.connect(ctx.destination);
    const noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.18),ctx.sampleRate);
    const samples=noise.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    // The same notes can sound like a warm reed, picked string or bright synth.
    function voice(...partials){
      return ctx.createPeriodicWave(new Float32Array(partials.length+1),Float32Array.from([0,...partials]));
    }
    const lead=jazz?voice(1,.32,.15,.05):rock?voice(1,.62,.5,.31,.18,.21,.1):
      wa?voice(1,.44,.23,.11,.07,.18,.12,.09):edm?voice(1,0,.4,0,.18,0,.09):voice(1,.18,.25,.09);
    const bass=voice(1,.3,.15,.05);
    function play(source,t,volume,length,filter){
      const env=ctx.createGain();
      env.gain.setValueAtTime(0,t);
      env.gain.linearRampToValueAtTime(volume,t+.006);
      env.gain.exponentialRampToValueAtTime(.0001,t+length);
      if(filter)source.connect(filter).connect(env);
      else source.connect(env);
      env.connect(output);source.start(t);source.stop(t+length+.01);
    }
    function tone(midi,t,volume,length,timbre=lead){
      const osc=ctx.createOscillator();
      osc.setPeriodicWave(timbre);
      osc.frequency.value=440*2**((midi-69)/12);
      play(osc,t,volume,length);
    }
    function drum(t,low){
      const kick=ctx.createOscillator();
      kick.frequency.setValueAtTime(wa?185:144,t);
      kick.frequency.exponentialRampToValueAtTime(wa?(low?57:97):43,t+(wa?.17:.095));
      play(kick,t,jazz?.12:.27,wa?.46:.28);
    }
    function hat(t,snare){
      const hit=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
      filter.type='highpass';filter.frequency.value=snare?1200:6500;
      hit.buffer=noise;
      play(hit,t,snare?(rock?.13:.075):.038,snare?.165:.07,filter);
    }
    let next=start,i=0;
    const tick=()=>{
      if(ctx.state!=='running')return;
      if(next<ctx.currentTime-.1)next=ctx.currentTime+.02;
      while(next<ctx.currentTime+.13){
        const root=song.roots[i>>3],beat=i%8,note=song.lead[i];
        const minor=[38,40,45].includes(root),third=minor?3:4;
        const duration=step*(song.lead[(i+1)%64]?1.6:3);
        if(note){
          tone(note,next,.138,duration);
          if(wa)tone(note+12,next+.011,.057,.19);
          if(edm)tone(note-12,next+.017,.066,duration);
        }
        if(jazz){
          if(!(beat%2))tone(root+[0,third,7,third][beat/2],next,.17,step*3.4,bass);
          if([0,3,6].includes(beat)){
            for(const n of [third,7,root===36?11:10])tone(root+12+n,next,.05,step*3.8);
          }
          if(!beat)drum(next,true);
        }else if(edm){
          if(beat%2){
            tone(root,next,.21,step*1.8,bass);
            tone(root+19,next,.067,step*1.3);
          }else drum(next,true);
        }else{
          const bassNotes=rock?[0,1,2,3,4,5,6,7]:[0,4,7];
          if(bassNotes.includes(beat))tone(root+(beat===7?7:0),next,.17,step*(rock?1.8:2.9),bass);
          if(beat===0||beat===4||beat===7||wa&&beat===3)drum(next,beat%4===0);
          if([0,3,6].includes(beat)){
            for(const n of (rock||wa?[12,19,24]:[12,12+third,19]))tone(root+n,next,.051,step*3);
          }
        }
        hat(next,beat%4===2);
        i=(i+1)%64;
        next+=step*(jazz?(beat%2?2/3:4/3):1);
      }
    };
    tick();const timer=setInterval(tick,45);
    return ()=>{clearInterval(timer);output.disconnect()};
  }
  function music(bar,art,opts){
    const {action}=opts;
    const title=node('div','band-song'),disc=node('span','band-disc');
    const audio=window.AudioContext||window.webkitAudioContext;
    let ctx,halt,enabled=false,closed=false;
    const listen=button('music-toggle','音を出す',()=>sound(!enabled),'off',true);
    const prev=button('','前の曲',()=>select(track-1),'prev',true),next=button('','次の曲',()=>select(track+1),'next',true);
    title.setAttribute('aria-live','polite');
    const open=()=>songPicker(opts,select);
    const menu=button('track-library','曲と衣装',open);
    menu.prepend(icon('music'));
    const now=button('track-current','',open);
    now.append(disc,title);
    bar.append(now,menu,prev,next);
    art.append(button('wide-track','曲と衣装',open,'music'));
    if(action&&audio)art.append(listen);
    function label(on){
      enabled=on;
      const text=on?'音を止める':'音を出す';
      listen.setAttribute('aria-label',text);listen.title=text;
      listen.setAttribute('aria-pressed',String(on));
      listen.replaceChildren(icon(on?'on':'off'));
    }
    function restartMotion(){
      // Restart every instrumental cue together, including when audio is enabled mid-song.
      for(const a of art.getAnimations({subtree:true})){
        if(a.animationName?.startsWith('band-'))a.currentTime=0;
      }
    }
    async function sound(on){
      label(on);
      halt?.();halt=null;
      if(!on){ctx?.suspend().catch(()=>{});return}
      try{
        ctx??=new audio();
        await ctx.resume();
        if(!closed&&enabled&&!halt){
          restartMotion();
          halt=sequence(ctx,songs[track],ctx.currentTime+.04);
        }
      }catch{
        if(!closed){label(false);listen.textContent='再試行'}
      }
    }
    function select(i){
      track=(i+songs.length)%songs.length;
      const song=songs[track];
      title.replaceChildren(node('small','',song.genre+'　'+song.bpm+' BPM'),node('b','',song.name));
      bar.dataset.style=art.dataset.style=song.style;
      art.querySelector('.band-sky').style.backgroundImage='url('+venue(song.style)+')';
      for(const player of art.querySelectorAll('.band-player')){
        const k=player.classList.contains('vacant')?5:Number(player.dataset.part);
        const file=suit(song.style,k);
        for(const image of player.querySelectorAll('img')){
          if(image.getAttribute('src')!==file)image.src=file;
        }
      }
      art.parentElement.style.setProperty('--beat',60/song.bpm+'s');
      restartMotion();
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
