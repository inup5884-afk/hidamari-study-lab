// One active game owns timing and every pending cue.
function createGardenGames({root,feel,portraits,icons,sfx,quiet,getBest,finish,leave,collection,catName}){
  let session=null;
  const el=id=>document.getElementById(id);
  function button(text,attrs){return '<button '+attrs+'>'+text+'</button>'}
  const names={pop:'ぷちぷちシャボン',echo:'ねこまねピアノ',link:'おもちゃつなぎ',catch:'おさかなキャッチ',pair:'ねこペアさがし'};
  const keys=['ド','ミ','ソ'],solfege=[523.25,659.25,783.99];
  function endSession(){
    if(!session)return;
    cancelAnimationFrame(session.raf);
    session.more?.destroy();
    session=null;root.hidden=true;root.replaceChildren();feel.stop()
  }
  function start(kind,leader){
    endSession();
    const pop=kind==='pop';
    const s=session={kind,leader,pop,elapsed:0,last:performance.now(),phase:'ready',paused:false,
      points:0,runs:0,chain:0,peak:0,lastPop:-9999,pops:0,bonus:0,refills:[],seq:[],shown:0,
      step:0,strikes:0,hints:0,round:0,lastPad:-1,lastAt:-999};
    root.className=kind;
    root.innerHTML='<div class="backdrop"></div><section class="arcade">'+
      '<div class="arcHead"><button id="arcPause" aria-label="ひとやすみ">Ⅱ</button><h2>'+names[kind]+'</h2><div class="arcScore">★ <b id="arcScore">0</b></div></div>'+
      '<div id="arcTrack"><div id="arcFill"></div></div>'+
      '<div class="miniStatus"><span id="arcTime"></span><span>ベスト '+getBest(kind)+'</span></div>'+
      (pop?'<div class="bubbleKit"><img id="poppet" src="'+portraits[leader]+'" alt=""><div id="chain"></div></div>':'<div id="sequence"></div>')+
      '<p id="arcHelp" role="status"></p><div id="arcBoard"></div>'+
      '<div id="arcHint">'+(pop?'金色は3点 ・ 5れんさごとに＋2点':'左から ド・ミ・ソ。数字キー 1〜3 でも遊べるよ')+'</div>'+
      '</section><div id="miniPause" hidden><div class="card"><h2>ひとやすみ</h2><button id="miniResume">つづける</button><button id="miniExit">お庭にもどる</button></div></div>';
    root.hidden=false;
    if(!pop&&kind!=='echo'){
      s.phase='play';
      el('sequence').remove();
      s.more=createPlayroom({s,el,root,feel,portraits,icons,sfx,quiet,collection,catName,
        result(earned,detail,levels){
          if(s!==session)return;
          endSession();finish(kind,names[kind],s.points,earned,detail,levels)
        }});
    }else if(pop){
      const art=icons.map(c=>c.toDataURL());
      s.art=art;
      el('arcTime').textContent='15 秒';
      el('arcHelp').textContent='1個割ってスタート！';
      el('arcBoard').innerHTML=Array.from({length:9},(_,i)=>button('<span><img alt=""></span>','data-bubble="'+i+'" style="--shift:-'+i*.38+'s"')).join('');
      s.cells=Array.from(root.querySelectorAll('[data-bubble]'));
      s.spawn=0;
      for(let i=0;i<9;i++)refill(s,i)
    }else{
      el('arcBoard').innerHTML=keys.map((key,i)=>button('<img src="'+portraits[[0,4,3][i]]+'" alt=""><b>'+key+'</b>','data-key="'+i+'" aria-label="'+key+'"')).join('');
      s.pads=Array.from(root.querySelectorAll('[data-key]'));
      el('arcHint').innerHTML=button('もういちど聴く','id="hearAgain"')+'<small> 光った順にねこをタップ</small>';
      s.seq=[Math.floor(Math.random()*3)];advance(s)
    }
    el('arcPause').onclick=pause;el('miniResume').onclick=resume;
    el('miniExit').onclick=()=>{endSession();leave()};
    tick(s,performance.now())
  }
  function refill(s,i){
    const b=s.cells[i],id=(++s.spawn%10===0)?8:Math.floor(Math.random()*8);
    b.dataset.toy=id;b.disabled=false;b.className=id===8?'gold':'';
    b.firstChild.firstChild.src=s.art[id];
    b.setAttribute('aria-label',id===8?'金のシャボン 3点':'シャボン '+(i+1));
    if(!quiet())b.animate([{scale:'.2',opacity:.3},{scale:'1.07',offset:.72},{scale:'1'}],{duration:235,easing:'ease-out'})
  }
  function popOne(s,b,x,y){
    if(b.disabled||s.phase==='ending'||s.elapsed>=15000)return;
    if(s.phase==='ready'){s.phase='play';s.last=performance.now()}
    const id=+b.dataset.toy,gold=id===8;
    s.chain=s.elapsed-s.lastPop<=750?s.chain+1:1;
    s.lastPop=s.elapsed;s.peak=Math.max(s.chain,s.peak);s.pops++;
    const extra=s.chain%5===0?2:0;
    s.points+=(gold?3:1)+extra;
    if(gold)s.bonus++;
    el('arcScore').textContent=s.points;feel.spring(el('arcScore').parentElement,.55);
    el('chain').textContent=s.chain>=2?s.chain+' れんさ！':'';
    el('arcHelp').textContent=extra?s.chain+'れんさ！ ボーナス ＋2':gold?'金のシャボン！ ＋3':'あと'+(5-s.chain%5)+'個つづけて ＋2点！';
    feel.press(x,y,gold||extra?'gold':'great',icons[id],(s.chain-1)%8,null,523.25,(gold?3:1)+extra);
    feel.spring(el('poppet'),gold?1:.58);
    b.disabled=true;b.classList.add('empty');
    s.refills.push({id:+b.dataset.bubble,when:s.elapsed+420+Math.random()*420})
  }
  function advance(s){
    const last=s.seq[s.seq.length-1];
    s.seq.push((last+1+Math.floor(Math.random()*2))%3);
    s.strikes=0;s.hints=0;s.roundBase=s.points;
    el('arcTime').textContent='ステージ '+(s.round+1)+' / 5';
    el('arcFill').style.width=(s.round+1)*20+'%';
    el('sequence').innerHTML=s.seq.map(()=>'<i>?</i>').join('');
    playBack(s,'まずは見てね')
  }
  function playBack(s,caption){
    s.phase='listen';s.shown=0;s.step=0;s.next=s.elapsed+670;
    el('arcHelp').textContent=caption;el('hearAgain').disabled=true;
    for(const item of el('sequence').children){item.textContent='?';item.className=''}
    for(const pad of s.pads)pad.classList.remove('lit')
  }
  function light(s,i,duration){
    for(const pad of s.pads)pad.classList.remove('lit');
    const pad=s.pads[i];pad.classList.add('lit');s.dim=s.elapsed+duration;
    feel.spring(pad.firstChild);
  }
  function echo(s,i,x,y){
    if(s.phase!=='copy'||(s.lastPad===i&&s.elapsed-s.lastAt<100))return;
    s.lastPad=i;s.lastAt=s.elapsed;light(s,i,205);
    if(i!==s.seq[s.step]){
      feel.press(x,y);sfx('missSoft');
      if(!quiet())s.pads[i].animate([{translate:'0 0'},{translate:'-5px 4px'},{translate:'5px 4px'},{translate:'0 0'}],{duration:225});
      if(++s.strikes>1){s.phase='ending';s.next=s.elapsed+870;el('arcHelp').textContent='ここまで！ また遊ぼうね'}
      else playBack(s,'おしい！ 同じ順でもう一度');
      return
    }
    feel.press(x,y,'great',null,0,null,solfege[i]);
    const mark=el('sequence').children[s.step++];mark.textContent=keys[i];mark.className='done';
    // Replaying a phrase must not score the same notes twice.
    s.points=Math.max(s.points,s.roundBase+s.step);el('arcScore').textContent=s.points;
    if(s.step===s.seq.length){
      s.round++;s.phase=s.round===5?'ending':'won';s.next=s.elapsed+1000;
      el('arcHelp').textContent=s.round===5?'ぜんぶ弾けたね！':'せいかい！ 次は '+(s.seq.length+1)+' 音';
      el('hearAgain').disabled=true;sfx('meow')
    }
  }
  function tick(s,now){
    if(session!==s||s.paused)return;
    if(s.phase!=='ready')s.elapsed+=Math.max(0,now-s.last);
    s.last=now;
    if(s.more){
      s.more.update(s.elapsed);
      if(session!==s)return;
    }else if(s.pop){
      if(s.elapsed>=15000)return complete(s);
      el('arcFill').style.width=(100-s.elapsed/150)+'%';
      el('arcTime').textContent=Math.ceil((15000-s.elapsed)/1000)+' 秒';
      for(let i=s.refills.length-1;i>=0;i--)if(s.refills[i].when<=s.elapsed){refill(s,s.refills[i].id);s.refills.splice(i,1)}
      if(s.elapsed-s.lastPop>750&&s.chain){s.chain=0;el('chain').textContent='';el('arcHelp').textContent='テンポよく割って、5れんさを狙おう！'}
    }else{
      if(s.dim&&s.elapsed>=s.dim){for(const p of s.pads)p.classList.remove('lit');s.dim=0}
      if(s.elapsed>=s.next){
        if(s.phase==='ending')return complete(s);
        if(s.phase==='won')advance(s);
        else if(s.phase==='listen'){
          if(s.shown<s.seq.length){
            const i=s.seq[s.shown++];light(s,i,435);feel.note(solfege[i],.17,.47,1.06);
            el('arcHelp').textContent='聴いてね ♪　'+keys[i];s.next=s.elapsed+705
          }else{
            s.phase='copy';el('arcHelp').textContent='きみの番！ 同じ順でタップ';
            el('hearAgain').disabled=s.hints>0
          }
        }
      }
    }
    s.raf=requestAnimationFrame(p=>tick(s,p))
  }
  function complete(s){
    const earned=s.pop?Math.floor(s.points/4):s.round*2;
    endSession();finish(s.kind,names[s.kind],s.points,earned,s.pop?'割った数 '+s.pops+'個　最高 '+s.peak+'れんさ':'クリア '+s.round+' / 5 ステージ',s.pop?[8,20,35]:[2,9,20])
  }
  function pause(){
    if(!session||session.paused)return;
    session.paused=true;cancelAnimationFrame(session.raf);feel.stop();
    session.more?.pause();
    root.querySelector('.arcade').inert=true;el('miniPause').hidden=false
  }
  function resume(){
    const s=session;if(!s||!s.paused)return;
    s.paused=false;s.last=performance.now();el('miniPause').hidden=true;root.querySelector('.arcade').inert=false;
    if(s.phase==='listen')playBack(s,'もういちど聴いてね');
    tick(s,s.last)
  }
  function action(e,b){
    const s=session;if(!s||s.paused||!b||b.disabled)return;
    const rect=b.getBoundingClientRect(),x=e?.clientX??rect.left+rect.width/2,y=e?.clientY??rect.top+rect.height/2;
    if('bubble'in b.dataset)popOne(s,b,x,y);
    if('key'in b.dataset)echo(s,+b.dataset.key,x,y)
  }
  root.addEventListener('pointerdown',e=>{
    const b=e.target.closest('[data-key],[data-bubble]');
    if(!b||e.button!==0)return;
    e.preventDefault();action(e,b)
  });
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b||!session||session.paused)return;
    if(b.id==='hearAgain'&&session.phase==='copy'&&!session.hints){session.hints++;playBack(session,'もう一度いくよ！')}
    else if(!e.detail)action(null,b)
  });
  addEventListener('keydown',e=>{
    if(!session||session.paused||e.repeat)return;
    if(e.key==='Escape'){pause();return}
    if(!session.more&&/^[1-9]$/.test(e.key))action(null,(session.cells||session.pads)[+e.key-1])
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  return {start,endSession}
}
