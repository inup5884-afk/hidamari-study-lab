// A self-contained 30-second round. All motion, timeouts and hits use active play time.
function createSkyJump({stage,replay,garden,icons,feel,nameOf,sfx,quiet,finish,leave}){
  const el=id=>document.getElementById(id);
  const make=(tag,id)=>Object.assign(document.createElement(tag),{id});
  const area=make('section','jumpArea'),sky=make('canvas','skyPaper');
  const ac=new AbortController(),on=(node,ev,fn)=>node.addEventListener(ev,fn,{signal:ac.signal});
  const art=icons.map(i=>i.toDataURL());
  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),tau=Math.PI*2;
  const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
  // A rematch replays the drop schedule. Wings and art have independent streams.
  const seed=replay?.seed??Math.floor(Math.random()*4294967296);
  let state=seed,wingSeed=seed^0x673ca4d9;
  const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(random()*a.length)];
  const skills=['毛糸の幅がアップ','ジャンプが早くたまる','金の魚が高得点','ハートで広く集める','ねらうとスロー','鈴のひびきが広がる'];
  let hero=garden.cats.includes(replay?.hero)?replay.hero:garden.leader,skill=hero%6;
  const friends=[...new Set([hero,...garden.cats])];
  const run={seed,lastScore:replay?.score,score:0,chain:0,burst:0,hauls:0,wings:0,hero,boss:false,flights:0};
  area.setAttribute('aria-label','ねこジャンプ');
  area.innerHTML=`<canvas id="jumpField" tabindex="0" aria-label="空のおもちゃをタップ。キーボードは左右で選んでエンター"></canvas>
  <div id="jumpHud">
   <div class="jClock"><svg viewBox="0 0 42 42" aria-hidden="true"><circle cx="21" cy="21" r="18"/><circle id="jumpDial" pathLength="100" cx="21" cy="21" r="18"/></svg><b id="jumpTime">30</b></div>
   <div class="jScore"><img src="`+art[2]+`" alt=""><b id="jumpScore">0</b><small>点</small><i><u id="jStarBar"></u></i><strong id="jGoal">★ 120</strong></div>
   <button id="jumpPause" aria-label="一時停止">Ⅱ</button>
  </div>
  <div id="jMessage" role="status"></div>
  <button id="jSkill"></button>
  <div id="jumpPad"><button id="jumpFire"><img src="`+art[0]+`" alt=""><span><b id="padLabel"></b><i id="jumpPips"></i></span><strong>↑</strong></button></div>
  <div id="jumpDialog" hidden><section role="dialog" aria-modal="true" aria-labelledby="jpTitle">
  <h2 id="jpTitle">ひとやすみ</h2><p id="jpTip"></p><button id="jpResume">つづける</button><button id="jpLeave">お庭にもどる</button></section></div>`;
  document.body.append(sky,area);
  const field=el('jumpField'),g=field.getContext('2d'),pad=el('jumpFire'),msg=el('jMessage');
  const actor=stage.skyActor?.(),portraits=stage.portraits.map(src=>Object.assign(new Image(),{src}));
  const pin=garden.wear<3?null:Object.assign(new Image(),{src:stage.pins[garden.wear-3]});
  const targets=[],waves=[],popups=[],sparks=[],bursts=[],ribbons=[];
  let w,h,base,strip,s,top,depth,cx,petSize,y0,bottom,compact;
  let active=false,paused=false,disposed=false,over=false,exitAsk=false,frame=0,last=performance.now();
  let t=0,clock=0,atEnd=0,nextDrop=.46,lane=0,nextId=0,prevKind=1,repeat=0,beat=0;
  let power=0,limit=6,aim=null,leap=null,land=-2,petAt=-2,petSide=1,faceTo=.1;
  let wingSide=0,cheerAt=-2,surpriseAt=-2;
  const best=garden.jump||0;
  const lanes=[];
  let bannerUntil=0,focus=0,keys=false,boss=null;
  const assist=quiet(),rush=pick([4,6,3]);
  const X=x=>cx+(x-195)*s,Y=y=>top+y/460*depth;
  const toX=x=>195+(x-cx)/s,toY=y=>(y-top)*460/depth;
  function resize(){
    w=innerWidth;h=innerHeight;compact=h<510&&w>h;
    const dpr=Math.min(2,devicePixelRatio||1);
    field.width=Math.round(w*dpr);field.height=Math.round(h*dpr);
    g.setTransform(dpr,0,0,dpr,0,0);g.lineJoin=g.lineCap='round';
    cx=w/2;strip=Math.min(w,compact?h*1.19:h*.68,590);s=strip/390;
    bottom=el('jumpPad').getBoundingClientRect().height;
    base=h-bottom-Math.min(14,.016*h);
    top=el('jumpHud').getBoundingClientRect().bottom+(compact?34:39);
    petSize=Math.min(strip*.407,h*.195);
    depth=base-top-.37*petSize;
    y0=base-petSize*.51;
    drawJumpSky(sky,w,h,base,strip);
    area.style.setProperty('--skill-y',(base-petSize-(pin&&h>555?39:22))+'px');
    area.style.setProperty('--pet-bottom',(h-base)+'px');
    area.style.setProperty('--sky-top',top+'px');
    if(paused)paint()
  }
  function show(line,sec=1.12,mode=''){
    msg.textContent=line;msg.dataset.style=mode;bannerUntil=t+sec;
    msg.hidden=!line;
    if(line&&!assist)feel.spring(msg,.6)
  }
  function pickHero(){
    run.hero=hero;skill=hero%6;limit=skill===1?5:6;
    el('jSkill').innerHTML='<b>'+nameOf(hero)+'</b>　'+skills[skill]+(friends.length>1?'　↻':'');
    el('jSkill').disabled=friends.length<2;
    el('jSkill').setAttribute('aria-label',el('jSkill').textContent+(friends.length>1?'　タップで次の子へ':''));
    gauge()
  }
  function gauge(){
    const full=power>=limit;
    if(boss&&active&&!full&&!leap){
      pad.classList.remove('aiming','charged');
      pad.setAttribute('aria-label','毛糸玉をたたく');
      el('padLabel').textContent='ここでも連打！　あと'+boss.hp+'回';
      el('jumpPips').innerHTML='';return
    }
    pad.classList.toggle('charged',full);
    pad.classList.toggle('aiming',!!aim);
    pad.setAttribute('aria-label',full?'大ジャンプ。長押しでねらって、はなす':'大ジャンプまであと'+(limit-power)+'こ');
    el('padLabel').textContent=!active?'おもちゃをタップ！':aim?'左右にねらって はなす！':leap?'大ジャンプ！':full?'長押しで大ジャンプ！':'あと'+(limit-power)+'こで 大ジャンプ';
    el('jumpPips').innerHTML=Array.from({length:limit},(_,i)=>'<em class="'+(i<power?'lit':'')+'"></em>').join('');
    if(full&&!aim&&!assist)feel.spring(pad)
  }
  function updateScore(n){
    run.score+=n;
    el('jumpScore').textContent=run.score;
    const goal=[120,360,750].find(v=>v>run.score);
    const prev=!goal?750:goal===120?0:goal===360?120:360;
    const gap=best+1-run.score;
    const chase=best>0&&gap<=100;
    const goalEl=el('jGoal');
    goalEl.textContent=chase?(gap<=0?'新記録！':'更新まで\nあと'+gap+'点'):goal?'★ '+goal:'★★★';
    goalEl.classList.toggle('chase',chase);
    if(best&&gap<=0&&gap+n>0){
      cheerAt=clock;feel.chime(3,true,true);
      if(!assist)spray(195,32,24,212)
    }
    el('jStarBar').style.transform='scaleX('+(goal?(run.score-prev)/(goal-prev):1)+')';
    if(n>=10&&!assist)feel.spring(el('jumpScore'),.9)
  }
  let fxSeed=27031;
  const scatter=()=>((fxSeed=Math.imul(fxSeed,1664525)+1013904223>>>0)/4294967296);
  function add(k,x,y,v=86,scale=1){
    const o={k,x,y,v,sz:scale,id:++nextId,phase:scatter()*tau};
    targets.push(o);return o
  }
  // Open on a real, guaranteed three-toy chain. The clock waits for the first catch.
  add(1,67,104,76);add(3,184,87,78);add(4,319,108,78);
  add(6,114,224,79);add(6,196,200,79);add(6,276,225,79);
  add(2,48,314,82);add(8,341,311,86,1.15);
  function spawn(at){
    // Reserve each lane by scheduled time, independent of what the player collected.
    const cols=[37,115,195,275,353];
    lane=pick(cols.filter((x,i)=>lanes[i]==null||at-lanes[i]>.79));
    lanes[cols.indexOf(lane)]=at;
    if(!repeat){
      prevKind=pick(at>17&&at<21?[8,8,8,1]:[6,1,1,3,4,2,6,8,2,1,4]);
      repeat=prevKind===8?1:pick([1,2,2,3])
    }
    repeat--;
    const v=79+random()*14+at*.81;
    add(prevKind,lane+random()*11-5,-24,v,prevKind===8?1.13:1)
  }
  function popup(x,y,str,col='#b44f2d',big=false){
    if(popups.length>7)popups.shift();
    popups.push({x,y,str,col,big,start:clock})
  }
  // Cosmetic effects never advance the random sequence for drops.

  const sparkleColors=['#fffcb3','#ffffff','#ff88a1','#ffe349','#9ffff1'];
  function spray(x,y,n,range=115,start=clock){
    const size=assist?2:n;
    for(let j=0;j<size&&sparks.length<106;j++){
      const a=scatter()*tau,speed=(.28+scatter())*range;
      sparks.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed-70,
        col:sparkleColors[Math.floor(scatter()*5)],start,ttl:.3+scatter()*.3,r:2+scatter()*6})
    }
  }
  function linkable(a,b){return a.k===b.k&&Math.hypot(a.x-b.x,a.y-b.y)<121}
  function collect(seeds,jump=false){
    if(!seeds.length)return;
    // Flood from the tapped toy. Let hit bells and yarn trigger one another, once per object.
    const set=new Set(seeds),queue=[...set],depths=new Map(queue.map(o=>[o,0]));
    for(let i=0;i<queue.length;i++){
      const a=queue[i];
      for(const b of targets){
        if(set.has(b))continue;
        const distance=Math.hypot(a.x-b.x,a.y-b.y);
        if(linkable(a,b)||a.k===4&&distance<(skill===5?162:114)||
          a.k===6&&Math.abs(a.y-b.y)<(skill===0?54:35)||
          a.k===3&&distance<(skill===3?147:97)){
          queue.push(b);set.add(b);
          const level=depths.get(a)+1;
          depths.set(b,level);
          if(!assist)ribbons.push({a,b,start:clock+Math.min(4,level-1)*.054})
        }
      }
    }
    let value=0;
    for(const o of queue){
      value+=o.k===8?(skill===2?10:7):2;
      targets.splice(targets.indexOf(o),1);
      const start=clock+(assist?0:.054*Math.min(5,depths.get(o)));
      if(!assist){
        bursts.push({...o,start});
        if(o.k===4||o.k===6||o.k===3)waves.push({...o,start})
      }
      spray(o.x,o.y,o.k===8?12:6,115,start)
    }
    const n=set.size,first=seeds[0];
    run.chain=Math.max(n,run.chain);
    value+=Math.min(18,(n-1)*2);
    if(jump){
      value*=2;leap.n+=n;leap.value+=value;run.burst=Math.max(run.burst,leap.n)
    }else{
      // A chain feeds the meter. A jump cannot refill itself.
      const old=power;
      power=Math.min(limit,power+n);
      if(power!==old)gauge();
      if(power===limit&&old<limit){
        wingSeed=Math.imul(wingSeed,1664525)+1013904223>>>0;
        wingSide=wingSeed<2147483648?-1:1;
        feel.chime(2,true,true);
        if(!boss)show(run.flights?'8こまとめて取ると ＋30点！':'力が満タン！ 下のボタンを長押し',1.52,'gold')
      }
    }
    updateScore(value);
    popup(first.x,first.y,(n>1?n+'連鎖  ':'')+'+'+value,jump?'#b34aa4':n>1?'#bb481e':'#266b91',n>1);
    if(n>=3){
      cheerAt=clock;
      [659,784,988,1175,1568].slice(0,Math.min(n,5)).forEach((hz,i)=>feel.note(hz,.048,.22,1.01,.052*i))
    }else if(n>1||first.k===8)feel.note(784,.053,.26,1.07,.075)
  }
  function hitBall(n){
    if(!boss)return;
    boss.hp=Math.max(0,boss.hp-n);boss.hit=clock;
    updateScore(n);spray(boss.x,boss.y,8);
    feel.note(216+47*(8-boss.hp),.104,.18,.64);
    if(boss.hp){gauge();return}
    run.boss=true;cheerAt=clock;
    popup(boss.x,boss.y,'ほどけた！ +24','#bf4c82',true);
    updateScore(24);
    spray(boss.x,boss.y,55,310);
    for(let i=0;i<6;i++){
      const a=i*tau/6;
      add(8,boss.x+Math.cos(a)*112,boss.y+Math.sin(a)*93,84,1.13)
    }
    boss=null;gauge();feel.chime(4,true,true);show('金のお魚をつかまえよう！',1.36,'gold')
  }
  function tap(x,y){
    if(paused||over||aim||leap)return;
    // Let the illustration's callout and the first toy share the same action.
    const callout=!active&&Math.abs(x-cx)<60&&Math.abs(y-Y(200)-toySize()*.71-14)<28;
    if(callout){x=cx;y=Y(200)}
    const a=toX(x);
    const ball=boss&&Math.hypot(x-X(boss.x),y-Y(boss.y))<=Math.max(52,bossSize()*.58);
    let hit,nearest=Infinity;
    for(const o of targets){
      const dst=Math.hypot(x-X(o.x),y-Y(o.y));
      if(dst<nearest&&dst<Math.max(29,toySize()*.695*o.sz)){nearest=dst;hit=o}
    }
    if(!ball&&!hit){
      if(!active)show('空のおもちゃをタップ！',1.8);
      else feel.press(x,y);
      return
    }
    if(!active){
      active=true;last=performance.now();
      el('jSkill').hidden=true;power=limit-3;gauge();
      show('近くの同じおもちゃも取れるよ！',1.85)
    }
    petAt=clock;faceTo=clamp((a-195)/135,-1,1);petSide=a===195?-petSide:a<195?-1:1;
    feel.press(x,y,ball?'good':hit.k===8?'gold':'great',null,run.chain%7);
    if(ball)hitBall(1);else collect([hit]);
    focus=0
  }
  // The jump path and preview share a parabola. The kitten turns in the air
  // and lands back on the lawn, keeping the landing zone clear of the button.
  function pathAt(to,q,phase){
    const lift=4*phase*(1-phase),dx=Math.sin(Math.PI*phase);
    return {x:195+(to-195)*dx,y:toY(y0)-(toY(y0)-(138-115*q))*lift,lift}
  }
  const strength=()=>aim?clamp((clock-aim.start)/.44):0;
  function arm(id,x,fromButton=true){
    if(paused||over||leap||aim)return;
    if(!active){tap(X(195),Y(200));return}
    if(boss&&power<limit){tap(X(boss.x),Y(boss.y));return}
    if(power<limit){
      show('あと'+(limit-power)+'こ集めよう！',1);feel.spring(pad,.55);return
    }
    const to=fromButton?195:clamp(toX(x),35,355);
    aim={id,x0:x,to,origin:to,start:clock};
    feel.note(330,.088,.26,.5);feel.note(660,.06,.27,.71,.12);
    gauge();show(boss?'毛糸玉に当てて 5回分！':t<24.7?'羽の魚をねらおう！ ＋40点':'光ったおもちゃが 2倍！',1.8)
  }
  // A winged catch is only live in the aiming window. Lock its position on launch.
  function wing(){
    if(!wingSide||boss||t>=24.7)return null;
    return {x:195+wingSide*(119+(assist?0:18*Math.sin(2*t))),y:74}
  }
  function lined(to,q,fish){
    // Evaluate the same path as the cat. Include the apex as well as the ascent.
    if(!fish)return false;
    for(let j=3;j<=10;j++){
      const p=pathAt(to,q,j*.05);
      if(Math.hypot(fish.x-p.x,fish.y-p.y)<=47)return true
    }
    return false
  }
  function release(id){
    if(!aim||aim.id!==id||paused||over)return;
    const q=strength();
    leap={to:aim.to,q,start:t,n:0,value:0,struck:false,fish:wing()};
    power=0;aim=null;run.flights++;
    el('padLabel').textContent='ひと跳び 0こ';pad.classList.remove('aiming');pad.classList.remove('charged');el('jumpPips').innerHTML='';feel.chime(3,true,true);feel.note(1175,.102,.38,.23);
    if(!boss)show('大ジャンプ！ 得点2倍',.84,'gold')
  }
  function abortAim(){aim=null;gauge()}
  function jumpTick(){
    const a=leap,v=clamp((t-a.start)/.84);
    const p=pathAt(a.to,a.q,v);
    const radius=56+a.q*27;
    if(a.fish&&Math.hypot(a.fish.x-p.x,a.fish.y-p.y)<49){
      const fish=a.fish;a.fish=null;
      run.wings++;a.value+=40;updateScore(40);
      show('羽の魚をキャッチ！ ＋40点',1.05,'gold');
      spray(fish.x,fish.y,26,168);feel.chime(4,true,true)
    }
    collect(targets.filter(o=>Math.hypot(p.x-o.x,p.y-o.y)<radius),true);
    if(boss&&!a.struck&&Math.hypot(p.x-boss.x,p.y-boss.y)<radius+61){
      a.struck=true;hitBall(5)
    }
    if(v===1){
      if(a.n>=8){
        run.hauls++;cheerAt=clock;updateScore(30);
        popup(195,329,'大漁！ '+a.n+'こ ＋30','#af315a',true);
        feel.chime(2,true,true);spray(195,345,24,210)
      }else if(a.n)popup(195,344,a.n+'こキャッチ！','#b03263',true);
      else if(!a.struck)show('次はおもちゃが集まったら跳ぼう',1.4);
      land=clock;petAt=clock;leap=null;gauge();feel.note(196,.095,.19,1.75)
    }
  }
  function music(){
    // A short original marimba phrase. It rests while paused and obeys the sound setting.
    if(t<beat*.25)return;
    const k=beat%32;
    const notes=[659,0,784,880,0,784,523,0,587,0,659,784,659,0,0,0,523,659,784,0,880,0,988,880,784,659,587,0,523,0,0,0];
    if(k%4===0)feel.note([131,165,147,196,131,175,196,131][k>>2],.055,.43,1.016);
    if(notes[k])feel.note(notes[k],.032,.29,1.009);
    beat++
  }
  function tick(dt){
    clock+=dt;
    if(!active)return;
    if(over){
      if(clock>atEnd+.76)close(true);
      return
    }
    const prev=t;
    // A release just before the buzzer gets the full flight, but no extra spawns.
    t+=dt;
    if(t<30){
      music();
      const dtFall=dt*(aim?(skill===4?.16:.49):1);
      for(let i=targets.length-1;i>=0;i--){
        const o=targets[i];o.y+=o.v*dtFall;
        if(o.y>458)targets.splice(i,1)
      }
      if(t>=nextDrop&&t<25){
        spawn(nextDrop);nextDrop+=nextDrop>17&&nextDrop<21?.205:nextDrop<7?.43:.342
      }
      if(prev<9&&t>=9){
        const line=rush===6?'毛糸で横いちれつキャッチ！':rush===3?'ハートが大集合！':'鈴を鳴らして大れんさ！';
        show(line,1.49,'gold');
        for(let i=0;i<4;i++)add(rush,53+93*i,-32-(i%2)*11,96)
      }
      if(prev<17&&t>=17){
        show('金のお魚タイム！',1.8,'gold');feel.chime(3,true,true);repeat=0;
        for(let i=0;i<4;i++)add(8,46+98*i,-35-(i%2)*18,87,1.14)
      }
      if(prev<24&&t>=24)show('もうすぐ大きな毛糸玉！',1);
      if(prev<25&&t>=25){
        surpriseAt=clock;boss={x:195,y:182,hp:8,hit:-1};gauge();
        targets.splice(0,targets.length);
        show('毛糸玉を連打！ 大ジャンプも効くよ',5,'boss');
        feel.note(262,.09,.47,.52);feel.note(392,.12,.43,.74,.14)
      }
      if(boss){
        if(!assist)boss.x=195+Math.sin((t-25)*2.15)*32;
        boss.y=187+(assist?0:Math.sin((t-25)*4.14)*15)
      }
    }
    if(leap){
      jumpTick();
      if(leap&&leap.label!==leap.value){
        leap.label=leap.value;el('padLabel').textContent=leap.n?'ひと跳び '+leap.n+'こ　+'+leap.value+'点':leap.value?'羽の魚！ ＋40点':'大ジャンプ！'
      }
    }
    if(t>=30&&!over){
      if(aim)abortAim();
      if(!leap){
        over=true;atEnd=clock;boss=null;
        show('おしまい！',2,'gold');feel.chime(4,true,true);el('jumpPause').disabled=true
      }
    }
  }
  function pause(){
    if(disposed||paused||over)return;
    paused=true;abortAim();cancelAnimationFrame(frame);feel.stop();
    ask(false);el('jumpDialog').hidden=false;el('jpResume').focus({preventScroll:true})
  }
  function ask(v){
    exitAsk=v;
    el('jpTitle').textContent=v?'お庭にもどる？':'ひとやすみ';
    el('jpTip').textContent=v?'今回の'+run.score+'点は保存されません。':
      '近くの同じおもちゃは一気に取れるよ。長押しして左右にねらって、はなすと得点2倍！ 羽の魚を取ると＋40点。ひと跳びで8こ取ると、さらに30点。';
    el('jpResume').textContent=v?'ゲームに戻る':'つづける';
    el('jpLeave').textContent=v?'保存せずに戻る':'お庭にもどる'
  }
  function resume(){
    if(!paused||disposed||document.hidden)return;
    paused=false;last=performance.now();el('jumpDialog').hidden=true;
    field.focus({preventScroll:true});frame=requestAnimationFrame(loop)
  }
  function close(success){
    if(disposed)return;
    disposed=true;ac.abort();cancelAnimationFrame(frame);feel.stop();
    actor?.end();area.remove();sky.remove();
    if(success)finish(run);else leave()
  }
  on(el('jumpPause'),'click',pause);
  on(el('jpResume'),'click',resume);
  on(el('jpLeave'),'click',()=>{if(!exitAsk&&run.score>0)ask(true);else close(false)});
  on(el('jSkill'),'click',()=>{
    if(active||paused)return;
    hero=friends[(friends.indexOf(hero)+1)%friends.length];pickHero();sfx('meow')
  });
  on(document,'visibilitychange',()=>{if(document.hidden)pause()});
  on(window,'blur',pause);on(window,'pagehide',pause);
  on(window,'resize',()=>{if(aim)abortAim();resize()});
  on(pad,'pointerdown',e=>{
    if(e.button||!e.isPrimary)return;e.preventDefault();keys=false;
    pad.setPointerCapture(e.pointerId);arm(e.pointerId,e.clientX)
  });
  on(field,'pointerdown',e=>{
    if(e.button||!e.isPrimary)return;e.preventDefault();keys=false;
    field.setPointerCapture(e.pointerId);
    tap(e.clientX,e.clientY)
  });
  on(area,'pointermove',e=>{
    if(aim?.id===e.pointerId)aim.to=clamp(aim.origin+(e.clientX-aim.x0)*1.36/s,35,355)
  });
  on(area,'pointerup',e=>release(e.pointerId));
  for(const type of ['pointercancel','lostpointercapture'])on(area,type,e=>{if(aim?.id===e.pointerId)abortAim()});
  on(area,'contextmenu',e=>e.preventDefault());
  on(pad,'click',e=>{if(!e.detail){arm('assist',cx);if(aim?.id==='assist'){aim.start=clock-.44;release('assist')}}});
  on(window,'keydown',e=>{
    if(e.code==='Escape'){e.preventDefault();if(!e.repeat)(paused?resume():pause());return}
    if(paused||over||e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.('button')&&e.code==='Enter')return;
    if(!['ArrowRight','ArrowLeft','Space','Enter'].includes(e.code))return;
    e.preventDefault();keys=true;
    if(e.code==='Space'){if(!e.repeat)arm('key',cx);return}
    if(e.code==='Enter'){
      const o=boss||targets[focus%targets.length];if(o&&!e.repeat)tap(X(o.x),Y(o.y));return
    }
    const step=e.code==='ArrowRight'?1:-1;
    if(aim)aim.to=clamp(aim.to+step*32,35,355);
    else if(targets.length)focus=(focus+step+targets.length)%targets.length
  });
  on(window,'keyup',e=>{if(e.code==='Space')release('key')});

  const toySize=()=>clamp(Math.min(s*61,depth*.221),36,84);
  const bossSize=()=>Math.min(strip*.423,depth*.47);
  function circle(x,y,r,color,stroke=0){
    if(r<=0)return;
    g.beginPath();g.arc(x,y,r,0,tau);
    if(stroke){g.strokeStyle=color;g.lineWidth=stroke;g.stroke()}
    else {g.fillStyle=color;g.fill()}
  }
  function shine(x,y,r,color){
    g.save();g.translate(x,y);g.scale(r,r);g.fillStyle=color;
    g.fill(new Path2D('M0 -1 Q.11 -.11 .82 0 Q.11 .11 0 1 Q-.11 .11 -.82 0 Q-.11 -.11 0 -1'));g.restore()
  }
  function label(str,x,y,px,col='#803e37'){
    g.font='900 '+px+'px "Hiragino Maru Gothic ProN","Yu Gothic",Meiryo,sans-serif';
    g.textAlign='center';g.textBaseline='middle';
    const edge=g.measureText(str).width/2+8;
    x=clamp(x,edge,w-edge);
    g.lineWidth=px*.29;g.strokeStyle='#fffff3';g.strokeText(str,x,y);
    g.fillStyle=col;g.fillText(str,x,y)
  }
  function segment(x,y,x2,y2,width,color){
    g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke()
  }
  // Emotes only drive the rig and sparkles, never the catch radius or flight.
  function reaction(){
    const age=clock-cheerAt;
    const cheer=assist||aim||leap?0:Math.sin(Math.PI*clamp(age/.56));
    const surprise=assist?0:Math.sin(Math.PI*clamp((clock-surpriseAt)/.43));
    return {cheer,surprise,tilt:[.18,-.22,.11,-.14,.23,-.18][skill]*cheer}
  }
  function drawHero(){
    const mood=reaction();
    const a=leap?clamp((t-leap.start)/.84):0;
    const pos=leap?pathAt(leap.to,leap.q,a):null;
    const lift=pos?.lift||0,k=clock-petAt;
    const hop=assist?0:Math.sin(Math.PI*clamp(k/.315));
    const desired=aim?aim.to:leap?leap.to:null;
    const look=desired===null?faceTo*clamp(1-k)+.11*Math.sin(clock*3):(desired-195)/140;
    const squat=assist?0:aim?.86*strength():Math.sin(Math.PI*clamp((clock-land)/.22));
    const y=pos?Y(pos.y)+petSize*.5:base-petSize*(.088*hop+.053*mood.cheer+.043*mood.surprise);
    const x=pos?X(pos.x):cx+look*7*hop;
    const size=petSize*(1-.21*lift);
    if(actor){
      actor.paint({id:hero,wear:garden.wear-3,w,h,x,y,size,t:assist?.45:clock,look:assist?0:look,squat,fly:assist?0:lift,
        ...mood,reach:hop,spin:petSide*hop,joy:k<.308||over||mood.cheer>.15?1:0})
    }else{
      const img=portraits[hero];
      if(img.naturalWidth)g.drawImage(img,x-size*.568,y-size*1.127,size*1.136,size*1.136);
      if(pin?.naturalWidth){
        const cap=[5,8,11].includes(garden.wear);
        g.drawImage(pin,x-size*(cap?.2:.37),y-size*(cap?1.16:1.06),size*.39,size*.39)
      }
    }
    if(mood.cheer>.02){
      for(const side of [-1,1]){
        const dx=side*size*(.42+.15*mood.cheer);
        shine(x+dx,y-size*(side>0?.68:.53),size*.105*mood.cheer,'#ffbf32');
        shine(x+dx,y-size*(side>0?.68:.53),size*.062*mood.cheer,'white')
      }
    }
    if(leap&&!assist){
      for(let j=1;j<=6;j++){
        const p=pathAt(leap.to,leap.q,Math.max(0,a-.016*j));
        shine(X(p.x)+Math.sin(j*3.7)*13,Y(p.y)+petSize*.45,(12-j)*s,j%2?'#fffdeb':'#ffcc45')
      }
    }
    return lift
  }
  function paintWings(o,lit){
    if(!o)return;
    const k=clamp(toySize()/63,.65,1.25);
    g.save();g.translate(X(o.x),Y(o.y));g.scale(k,k);
    const glow=g.createRadialGradient(0,0,2,0,0,54);glow.addColorStop(0,lit?'#fffc80':'#fff8cf');glow.addColorStop(1,'#fff8cd00');
    circle(0,0,54,glow);
    for(const side of [-1,1]){
      g.save();g.scale(side,1);g.translate(18,-2);
      if(!assist)g.rotate(.22*Math.cos(15*clock));
      g.fillStyle='#fffef4';g.strokeStyle='#70acc7';g.lineWidth=2.4;
      const wing=new Path2D('M1 -3 Q7 -23 30 -24 Q31 -15 23 -10 Q35 -13 26 -3 Q35 6 6 7Z');
      g.stroke(wing);g.fill(wing);g.restore()
    }
    g.drawImage(icons[8],-32,-32,64,64);
    if(lit){circle(0,0,37,'#fffbc0',4);shine(31,-25,12,'#fff')}
    g.restore();
    label(lit?'はなす！':'+40',X(o.x),Y(o.y)+33*k,Math.max(13,16*k),lit?'#b2234a':'#b36716')
  }
  function paint(){
    const at=clock;
    g.clearRect(0,0,w,h);
    const left=Math.ceil(Math.max(0,30-t));
    if(el('jumpTime').textContent!==String(left))el('jumpTime').textContent=left;
    el('jumpDial').style.strokeDasharray=(100*left/30)+' 100';
    area.classList.toggle('hurry',left<=5);
    if(t>bannerUntil)msg.hidden=true;
    if(t>=17&&t<21&&!assist){
      g.fillStyle='#ffdb5023';g.fillRect(0,0,w,h);
      for(let i=0;i<28;i++)shine((i*.618%1)*w,((i*.113+t*.29)%1)*h,(4+Math.sin(t*5+i)*3)*s,'#fff9ad')
    }
    let point;
    if(aim){
      const q=strength();
      point=pathAt(aim.to,q,.5);
      g.fillStyle='#21456628';g.fillRect(0,0,w,h);
      const radius=56+q*27;
      const gradient=g.createLinearGradient(0,Y(point.y),0,y0);
      gradient.addColorStop(0,'#fff3a78c');gradient.addColorStop(1,'#fffacf00');
      g.strokeStyle=gradient;g.lineWidth=2*radius*s;g.beginPath();g.moveTo(cx,y0);g.lineTo(X(point.x),Y(point.y));g.stroke();
      for(let i=1;i<15;i++){
        const p=pathAt(aim.to,q,i/30);
        circle(X(p.x),Y(p.y),i%3?3:5,'#ffffff')
      }
      circle(X(point.x),Y(point.y),22*s,'#ffffff',3);
      circle(X(point.x),Y(point.y),7*s,'#ffbd38')
    }
    const lift=drawHero();
    g.save();g.globalAlpha=(1-.7*lift)*.27;
    g.fillStyle='#708849';g.beginPath();g.ellipse(cx,base+1,petSize*.38,petSize*.052,0,0,tau);g.fill();g.restore();
    if(!over){
      const size=toySize();
      g.save();g.beginPath();g.rect(0,top-size*.42,w,depth+size*.78);g.clip();
      for(let i=0;i<targets.length;i++)for(let j=0;j<i;j++){
        const a=targets[i],b=targets[j];
        if(!linkable(a,b))continue;
        const line=(th,c)=>segment(X(a.x),Y(a.y),X(b.x),Y(b.y),th,c);
        line(7,'#ffffffbd');g.setLineDash([4,6]);line(3.5,'#f3af44');g.setLineDash([])
      }
      targets.forEach((o,i)=>{
        const x=X(o.x),y=Y(o.y);
        const lit=point&&o.y>=point.y-74&&Math.abs(o.x-(195+(point.x-195)*Math.sqrt(clamp((toY(y0)-o.y)/(toY(y0)-point.y)))))<56+strength()*27;
        const scale=size*o.sz;
        g.save();g.translate(x,y);
        const a=clamp((o.y+25)/36)*clamp((462-o.y)/53);
        const fish=aim?wing():leap?.fish;
        const under=fish&&Math.hypot(X(fish.x)-x,Y(fish.y)-y)<scale*.98;
        g.globalAlpha=a*(under?.13:aim&&!lit?.46:1);
        if(lit||keys&&focus%targets.length===i){
          circle(0,0,scale*.57,'#fff9a8a3');circle(0,0,scale*.56,'#fffcec',3.2)
        }
        if(!assist)g.rotate(Math.sin(at*3+o.phase)*.115);
        if(o.k===8){
          const aura=g.createRadialGradient(0,0,0,0,0,scale*.75);
          aura.addColorStop(0,'#ffef35df');aura.addColorStop(1,'#ffffb200');
          circle(0,0,scale*.75,aura);
          for(let j=0;j<3;j++){
            const ang=j*tau/3+(assist?0:at*1.74);
            shine(Math.cos(ang)*scale*.5,Math.sin(ang)*scale*.45,7,'#fffcc4')
          }
        }
        g.drawImage(icons[o.k],-scale/2,-scale/2,scale,scale);
        g.restore()
      });
      g.restore();
      if(aim){
        const prize=wing();
        paintWings(prize,lined(aim.to,strength(),prize))
      }else if(leap?.fish)paintWings(leap.fish,false);
      if(!active){
        const y=Y(200)+size*.71;
        const bump=assist?0:Math.sin(at*6)*3;
        g.save();g.translate(cx,y+bump);if(compact){g.translate(0,-6);g.scale(.77,.65)}else if(h<550)g.scale(.84,.78);g.fillStyle='#c3495d';g.shadowColor='#813c4566';g.shadowBlur=6;g.shadowOffsetY=3;
        g.beginPath();g.roundRect(-47,0,94,29,14);g.fill();
        g.beginPath();g.moveTo(-8,1);g.lineTo(0,-8);g.lineTo(8,1);g.fill();g.shadowColor='transparent';
        g.fillStyle='white';g.textBaseline='middle';g.textAlign='center';g.font='bold 14px Meiryo,sans-serif';g.fillText('タップ！',0,15);g.restore()
      }
      if(boss){
        const x=X(boss.x),y=Y(boss.y),k=clock-boss.hit;
        const r=bossSize()*(1-.038*(8-boss.hp));
        g.save();g.translate(x,y);
        if(!assist){g.rotate(.14*Math.sin(at*5)+.24*Math.sin(k*24)*clamp(1-k*5));g.scale(1,1-.16*clamp(1-7*k))}
        g.drawImage(icons[6],-r/2,-r/2,r,r);
        for(let i=0;i<2;i++){
          const d=i?1:-1;
          circle(d*r*.129,-.014*r,r*.043,'#523836');circle(d*r*.129-.009*r,-.03*r,.013*r,'white')
        }
        g.lineWidth=3;g.strokeStyle='#553537';g.beginPath();g.arc(0,.03*r,r*.052,0,Math.PI);g.stroke();g.restore();
        label('あと '+boss.hp+' 回！',x,y+r*.52,clamp(22*s,15,26),'#b84151')
      }
    }
    function fx(list,life,paintOne){
      for(let j=list.length-1;j>=0;j--){
        const o=list[j],v=(at-o.start)/(o.ttl||life);
        if(v<0&&list!==bursts)continue;
        if(v>=1){list.splice(j,1);continue}
        g.save();g.globalAlpha=1-clamp(v);paintOne(o,clamp(v));g.restore()
      }
    }
    fx(ribbons,.29,({a,b},v)=>{
      const f=ease(v*4),x=X(a.x+(b.x-a.x)*f),y=Y(a.y+(b.y-a.y)*f);
      segment(X(a.x),Y(a.y),x,y,10*s,'#ffc445');
      segment(X(a.x),Y(a.y),x,y,5*s,'#fffde0');
      shine(x,y,16*s,'#fff')
    });
    if(!assist){
      fx(waves,.32,(o,f)=>{
        const x=X(o.x),y=Y(o.y),r=(1-(1-f)**3)*s;
        if(o.k===6){
          segment(x-401*r,y,x+401*r,y,16*(1-f),'#acffe3');
          segment(x-401*r,y,x+401*r,y,5*(1-f),'#f5ffdd')
        }else circle(x,y,(o.k===3?92:118)*r,o.k===3?'#ffabc0':'#fff195',8*(1-f))
      });
      fx(bursts,.34,(o,v)=>{
        const a=v*v,size=s*52*(1-.78*a);
        const x=X(o.x)+(cx-X(o.x))*a,y=Y(o.y)+(y0-Y(o.y))*a-41*s*Math.sin(v*Math.PI);
        g.drawImage(icons[o.k],x-size/2,y-size/2,size,size)
      })
    }
    fx(sparks,.54,(o,v)=>{
      const dt=at-o.start;
      shine(X(o.x+o.vx*dt),Y(o.y+o.vy*dt+229*dt*dt),o.r*(1-v*.45),o.col)
    });
    fx(popups,.79,(o,v)=>{
      g.globalAlpha=clamp(3-3*v);
      let px=X(o.x),py=Math.max(top+25,Y(o.y)-10-47*ease(v));
      if(leap){
        const cat=pathAt(leap.to,leap.q,clamp((t-leap.start)/.84));
        const x=X(cat.x),y=Y(cat.y);
        if(Math.abs(px-x)<petSize*.88&&Math.abs(py-y)<petSize*.56){
          px=x+(x>=cx?-1:1)*Math.min(strip*.37,petSize*.93+22)
        }
      }
      label(o.str,px,py,clamp((o.big?23:19)*s,15,29),o.col)
    })
  }
  function loop(now){
    if(paused||disposed)return;
    let dt=Math.max(0,(now-last)/1000);last=now;
    if(dt>1.25&&active&&!over){pause();return}
    dt=Math.min(dt,1.25);
    while(dt>0&&!disposed){const d=Math.min(dt,1/60);tick(d);dt-=d}
    if(disposed)return;
    paint();frame=requestAnimationFrame(loop)
  }
  resize();pickHero();updateScore(0);
  show(replay?'同じ順番で再挑戦！ 前回 '+replay.score+'点':best?'ベスト '+best+'点をこえよう！':'30秒で 120点をめざそう！',Infinity);
  field.focus({preventScroll:true});frame=requestAnimationFrame(loop)
}
