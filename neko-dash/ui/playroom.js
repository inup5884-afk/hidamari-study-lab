// New boards share the arcade's audio, clock, visibility pause and results.
function createPlayroom({s,el,root,feel,portraits,icons,sfx,quiet,collection,catName,result}){
  const board=el('arcBoard'),help=el('arcHelp'),hint=el('arcHint'),time=el('arcTime'),bar=el('arcFill');
  const art=icons.map(c=>c.toDataURL()),ac=new AbortController();
  const on=(node,name,fn)=>node.addEventListener(name,fn,{signal:ac.signal});
  const rng=n=>Math.floor(Math.random()*n);
  function shuffle(list){
    for(let i=list.length-1;i>0;i--){const j=rng(i+1);[list[i],list[j]]=[list[j],list[i]]}
    return list
  }
  const center=b=>{const r=b.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]};
  function score(n){
    s.points=n;el('arcScore').textContent=n;feel.spring(el('arcScore').parentNode,.7)
  }
  function animate(b,frames,duration){
    if(!quiet())b.animate(frames,{duration,easing:'ease-out'})
  }
  let pending=null;
  function later(delay,fn){pending={at:s.elapsed+delay,fn}}
  function update(t){
    if(pending&&t>=pending.at){const run=pending.fn;pending=null;run();return}
    mode.frame?.(t)
  }
  function end(pay,line,levels){
    s.phase='ending';
    later(850,()=>result(pay,line,levels))
  }
  const mode=({pair,link,catch:catcher})[s.kind]();
  return {update,pause(){mode.cancel?.()},destroy(){ac.abort();pending=null}};

  function pair(){
    const ids=shuffle([...new Set([...collection(),0,1,2,3,4,5])]).slice(0,6);
    const deck=shuffle([...ids,...ids]);
    let first=null,locked=false,round=0,matches=0,series=0,peak=0;
    bar.style.width='0%';time.textContent='0 / 6 組';
    help.textContent='同じねこを2枚めくろう！';
    hint.textContent='時間制限なし ・ 少ない手数で高得点！';
    board.innerHTML=deck.map((id,i)=>'<button class="memo" aria-label="'+(i+1)+'枚目" data-card="'+i+'"><span><i><img alt="" src="'+art[0]+'"></i><em><img src="'+portraits[id]+'" alt=""></em></span></button>').join('');
    function open(b){
      if(!b||s.paused||locked||b.disabled||first===b)return;
      const i=+b.dataset.card,cat=deck[i];
      b.classList.add('faceUp');b.setAttribute('aria-label',catName(cat));
      const [x,y]=center(b);
      feel.press(x,y);
      if(!first){first=b;feel.note(392,.10,.19,1.33);help.textContent=catName(cat)+'は、もう1匹どこかな？';return}
      const a=first;first=null;round++;
      hint.textContent=round+'回め　・　あと'+(6-matches)+'組';
      if(deck[+a.dataset.card]!==cat){
        locked=true;series=0;
        const next=Math.max(matches,matches*4-(round-matches));
        help.textContent=next<s.points?'おしい！ −1点　場所を覚えてね':'おしい！ 場所を覚えてね';
        if(next!==s.points)score(next);
        feel.note(329.63,.08,.24,.9);
        later(940,()=>{
          for(const c of [a,b]){
            c.classList.remove('faceUp');c.setAttribute('aria-label',(+c.dataset.card+1)+'枚目')
          }
          locked=false;help.textContent='次はどのペアにする？'
        });return
      }
      matches++;hint.textContent=round+'回め　・　あと'+(6-matches)+'組';series++;peak=Math.max(series,peak);
      for(const c of [a,b]){c.classList.add('paired');c.disabled=true;feel.spring(c,.62)}
      score(Math.max(matches,matches*4-(round-matches)));
      time.textContent=matches+' / 6 組';bar.style.width=matches/6*100+'%';
      help.textContent=series>=2?series+'組連続！ にゃいす！':catName(cat)+'、みつけた！';
      feel.press(x,y,series>=2?'gold':'great',icons[3],matches-1);
      if(matches===6){
        locked=true;help.textContent='6組ぜんぶおそろい！';
        sfx('meow');end(3+Math.floor(s.points/4),round+'回で完成　最高 '+peak+'組連続',[6,14,19])
      }
    }
    on(board,'pointerdown',e=>{
      if(e.button!==0)return;e.preventDefault();open(e.target.closest('.memo'))
    });
    on(board,'click',e=>{if(!e.detail)open(e.target.closest('.memo'))});
    return {}
  }

  function link(){
    const kinds=[1,2,3,5,6],words=['','おさかな','星','ハート','','花','毛糸玉'];
    const paths=Array.from({length:25},(_,i)=>Array.from({length:25},(_,j)=>j)
      .filter(j=>i!==j&&Math.abs(i%5-j%5)<=1&&Math.abs(Math.floor(i/5)-Math.floor(j/5))<=1));
    let cells=Array.from({length:25},()=>kinds[rng(5)]),moves=10,peak=0,sweeps=0,chain=[],hintAt=0;
    let finger=null,prev=null,moving=false,locked=false,tapAgain=false;
    const helper='<button id="linkHint">ヒント</button>';
    help.insertAdjacentHTML('beforebegin','<div id="linkBuddy"><img alt="" src="'+portraits[s.leader]+'"><div>'+('<i></i>'.repeat(6))+'</div></div>');
    const buddy=el('linkBuddy'),pips=buddy.querySelectorAll('i');
    hint.innerHTML=helper+'<span>ななめもOK！ 6個で同じ色が全部消えるよ</span>';
    time.textContent='のこり 10 手';
    board.innerHTML=cells.map((_,i)=>'<button class="linkCell" data-cell="'+i+'"><img alt=""></button>').join('')+
     '<svg viewBox="0 0 100 100" aria-hidden="true"><polyline id="yarn" points=""/></svg>';
    const nodes=Array.from(board.querySelectorAll('button')),cord=el('yarn');
    function possible(){
      for(let i=0;i<25;i++){
        const adjacent=paths[i].filter(j=>cells[j]===cells[i]);
        if(adjacent.length>=2)return [adjacent[0],i,adjacent[1]]
      }
    }
    function showHint(){
      if(locked||finger!==null)return;
      clear();const p=possible();
      p.forEach(i=>nodes[i].classList.add('clue'));
      help.textContent='光る3個を指でなぞってね'
    }
    function sync(){
      if(!possible()){
        const row=rng(5)*5+1;
        cells[row-1]=cells[row+1]=cells[row]
      }
      nodes.forEach((b,i)=>{
        b.firstChild.src=art[cells[i]];b.dataset.color=cells[i];b.setAttribute('aria-label',words[cells[i]]+' '+(i+1))
      })
    }
    // The first layout includes an obvious long chain to try.
    const color=kinds[rng(kinds.length)];
    for(const i of [5,6,12,13,18,19])cells[i]=color;
    sync();[5,6,12].forEach(i=>nodes[i].classList.add('clue'));help.textContent='光る3個をなぞろう！ タップでもOK';
    on(el('linkHint'),'click',showHint);
    function clear(){
      chain=[];cord.setAttribute('points','');
      pips.forEach(p=>p.className='');
      for(const b of nodes)b.classList.remove('joined','clue','preview');
      hintAt=s.elapsed+5400
    }
    function add(i){
      if(i<0||i>=25||locked||chain.at(-1)===i)return;
      if(chain.length>=2&&i===chain.at(-2))chain.pop();
      else{
        if(chain.length&&(!paths[chain.at(-1)].includes(i)||cells[chain[0]]!==cells[i]||chain.includes(i)))return;
        chain.push(i);const [x,y]=center(nodes[i]);
        feel.press(x,y);feel.note(349.23*Math.pow(2,Math.min(12,(chain.length-1)*2)/12),.098,.17,.87);
        feel.spring(nodes[i].firstChild,.55)
      }
      const n=chain.length;
      pips.forEach((p,k)=>p.className=k<n?'full':'');
      if(n===6)feel.spring(buddy.firstChild);
      for(let j=0;j<25;j++){
        nodes[j].classList.toggle('joined',chain.includes(j));
        nodes[j].classList.toggle('preview',n>=6&&cells[j]===cells[chain[0]])
      }
      cord.setAttribute('points',chain.map(k=>(k%5*20+10)+','+(Math.floor(k/5)*20+10)).join(' '));
      const gain=pointsFor(n);
      help.textContent=n<3?'あと'+(3-n)+'つつなごう':(n<6?'はなして消そう':'同じ色を全部消そう')+' ＋'+gain+'点'
    }
    function pointsFor(n){
      const count=n<6?n:cells.filter(v=>v===cells[chain[0]]).length;
      return count+Math.max(0,n-3)*2
    }
    function confirmHint(){
      help.textContent='最後をもう一度タップで ＋'+pointsFor(chain.length)+'点'
    }
    function settle(){
      const n=chain.length;
      if(locked||!n)return;
      if(n<3){clear();help.textContent='3つ以上つないでみよう';return}
      locked=true;peak=Math.max(n,peak);
      const group=n>=6?cells.flatMap((v,i)=>v===cells[chain[0]]?[i]:[]):[...chain];
      const gain=pointsFor(n);
      if(n>=6)sweeps++;
      const [x,y]=center(nodes[chain.at(-1)]);
      feel.press(x,y,n>=6?'gold':'great',icons[cells[chain[0]]],n-3,null,523.25,gain);
      feel.spring(buddy.firstChild,n>=6?1:.54);
      clear();score(s.points+gain);moves--;
      help.textContent=(n>=6?'まとめて消えた！ ':n+'個つないだ！ ')+'＋'+gain+'点';
      time.textContent='のこり '+moves+' 手';bar.style.width=moves*10+'%';
      group.forEach(i=>nodes[i].classList.add('poof'));
      later(230,()=>{
        for(let x=0;x<5;x++){
          let write=4;
          for(let y=4;y>=0;y--){
            const old=y*5+x;if(group.includes(old))continue;
            const slot=write*5+x;cells[slot]=cells[old];
            if(write>y)animate(nodes[slot],[{translate:'0 -'+(write-y)*100+'%'},{translate:'0 0'}],230);
            write--
          }
          for(let y=write;y>=0;y--){
            cells[y*5+x]=kinds[rng(5)];
            animate(nodes[y*5+x],[{translate:'0 -110%',opacity:0},{translate:'0 0',opacity:1}],235)
          }
        }
        group.forEach(i=>nodes[i].classList.remove('poof'));sync();
        if(!moves){end(Math.floor(s.points/6),'最長 '+peak+'個　まとめ消し '+sweeps+'回',[30,50,75]);return}
        later(210,()=>{locked=false;hintAt=s.elapsed+4100})
      })
    }
    // Coordinates stay in board units even on high-DPI screens.
    function pos(e){
      const r=board.getBoundingClientRect();
      return [(e.clientX-r.left)/r.width*5,(e.clientY-r.top)/r.height*5]
    }
    function index([x,y]){
      return x<0||x>=5||y<0||y>=5?-1:Math.floor(y)*5+Math.floor(x)
    }
    function visit(e){
      if(e.pointerId!==finger)return;
      const next=pos(e),dx=next[0]-prev[0],dy=next[1]-prev[1];
      const samples=Math.max(1,Math.ceil(Math.hypot(dx,dy)*4));
      for(let k=1;k<=samples;k++){
        const x=prev[0]+dx*k/samples,y=prev[1]+dy*k/samples;
        if(Math.hypot(x-Math.floor(x)-.5,y-Math.floor(y)-.5)>.49)continue;
        const i=index([x,y]);if(i<0||chain.at(-1)===i)continue;
        const n=chain.length;add(i);if(chain.length!==n)moving=true
      }
      prev=next
    }
    function start(i){
      if(i<0)return;
      if(!chain.length||cells[i]!==cells[chain[0]]||(!paths[chain.at(-1)].includes(i)&&i!==chain.at(-1)))clear();
      tapAgain=chain.at(-1)===i;add(i)
    }
    function cancel(){
      const id=finger;finger=null;prev=null;moving=tapAgain=false;
      if(id!==null&&board.hasPointerCapture(id))board.releasePointerCapture(id);
      if(!locked&&chain.length>=3)confirmHint()
    }
    on(board,'pointerdown',e=>{
      if(e.button!==0||finger!==null||locked||s.paused)return;
      e.preventDefault();finger=e.pointerId;board.setPointerCapture(finger);prev=pos(e);moving=false;start(index(prev))
    });
    on(board,'pointermove',visit);
    on(board,'pointerup',e=>{
      if(e.pointerId!==finger)return;
      visit(e);finger=null;
      if(moving||tapAgain)settle();
      else if(chain.length>=3)confirmHint()
    });
    on(board,'pointercancel',cancel);
    on(board,'lostpointercapture',e=>{if(e.pointerId===finger)cancel()});
    on(board,'click',e=>{
      const b=e.target.closest('[data-cell]');
      if(!e.detail&&b&&!locked&&!s.paused){
        start(+b.dataset.cell);if(tapAgain)settle();
        else if(chain.length>=3)confirmHint()
      }
    });
    return {cancel,frame(t){if(!locked&&!chain.length&&finger===null&&hintAt&&t>hintAt){showHint();hintAt=0}}}
  }

  function catcher(){
    const duration=20000,drops=[];
    let startAt=null,spawnAt=0,serial=0,streak=0,total=0,record=0,bonusAt=-1,bonus=0;
    let finger=null,target=.5,x=.5,last=0,direction=0;
    time.textContent='20 秒';help.textContent='かごを左右に動かして、お魚をキャッチ！';
    hint.textContent='画面をさわるとスタート　・　金の魚は3点';
    board.innerHTML='<i class="puff p1"></i><i class="puff p2"></i><i class="puff p3"></i>'+
      '<div class="shoal"></div><div class="bask"><img alt="" src="'+portraits[s.leader]+'"><div><img alt="" src="'+art[0]+'"></div></div>'+
      '<div class="readyFish"><img src="'+art[1]+'" alt="">← 指でスライド →</div><div class="waterline"></div>';
    board.tabIndex=0;board.setAttribute('aria-label','左右にスライド。キーボードの左右キーでも遊べます');
    const hero=board.querySelector('.bask'),shoal=board.querySelector('.shoal');
    function begin(){
      if(startAt!==null)return;
      startAt=s.elapsed;last=s.elapsed;board.querySelector('.readyFish').hidden=true;
      hint.textContent='金の魚は3点　・　5匹取るたびにお魚ラッシュ！';
      feel.note(523,.11,.25,.72)
    }
    function aim(e){
      if(e.pointerId!==finger)return;
      const r=board.getBoundingClientRect();
      target=Math.min(.875,Math.max(.125,(e.clientX-r.left)/r.width))
    }
    on(board,'pointerdown',e=>{
      if(e.button!==0||finger!==null||s.paused||s.phase==='ending')return;
      e.preventDefault();finger=e.pointerId;board.setPointerCapture(finger);begin();aim(e)
    });
    on(board,'pointermove',aim);
    const release=e=>{if(e.pointerId===finger)finger=null};
    on(board,'pointerup',release);on(board,'pointercancel',release);on(board,'lostpointercapture',release);
    on(window,'keydown',e=>{
      if(s.paused||s.phase==='ending'||!['ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();begin();direction=e.key==='ArrowLeft'?-1:1
    });
    on(window,'keyup',e=>{if(['ArrowLeft','ArrowRight'].includes(e.key))direction=0});
    let lane=2;
    function spawn(t,fast){
      const golden=serial>0&&(serial%6===4||(fast&&serial%3===0));
      const item=document.createElement('img');
      if(serial>0)lane=(lane+1+rng(4))%5;
      item.alt='';item.src=art[golden?8:1];item.className=golden?'shiny':'';
      const pos=.14+.18*lane;item.style.left=pos*100+'%';
      shoal.append(item);serial++;
      drops.push({item,pos,golden,at:t,fall:Math.max(1180,1840-t*.027),miss:false})
    }
    function frame(now){
      if(startAt===null||s.phase==='ending')return;
      const dt=Math.min(.08,(now-last)/1000),t=now-startAt;last=now;
      if(direction)target=Math.max(.125,Math.min(.875,target+direction*dt*1.27));
      x+=(target-x)*(1-Math.exp(-34*dt));hero.style.left=x*100+'%';
      if(!quiet())hero.style.rotate=Math.max(-9,Math.min(9,(target-x)*-52))+'deg';
      const fast=t<bonusAt;
      board.classList.toggle('rush',fast);
      const seconds=Math.max(0,Math.ceil((duration-t)/1000))+' 秒';
      if(time.textContent!==seconds)time.textContent=seconds;
      bar.style.width=Math.max(0,100-t/duration*100)+'%';
      if(t>=spawnAt&&t<duration-1150){spawn(t,fast);spawnAt=t+(fast?365:Math.max(495,845-t*.019))}
      for(let i=drops.length-1;i>=0;i--){
        const f=drops[i],u=(t-f.at)/f.fall;
        const y=-.07+.86*(.62*u+.38*u*u);
        f.item.style.top=y*100+'%';
        if(!quiet())f.item.style.rotate=Math.sin(u*7)*11+'deg';
        if(!f.miss&&y>=.705&&Math.abs(f.pos-x)<.172){
          const [cx,cy]=center(f.item);f.item.remove();drops.splice(i,1);
          total++;streak++;record=Math.max(streak,record);
          const points=f.golden?3:1;score(s.points+points);
          if(f.golden)bonus++;
          if(total%5===0){bonusAt=t+3000;help.textContent='お魚ラッシュ！ どんどん拾おう'}
          else if(!fast)help.textContent=streak>=2?streak+'匹連続！　あと'+(5-total%5)+'匹でラッシュ':'いいね！ あと'+(5-total%5)+'匹でラッシュ';
          feel.spring(hero.firstChild,.66);
          feel.press(cx,cy,f.golden||total%5===0?'gold':'great',null,(streak-1)%8,null,440,points);
          continue
        }
        if(y>.86&&!f.miss){streak=0;f.miss=true;if(!fast)help.textContent='次のお魚の下へスライド！'}
        if(y>1.10){drops.splice(i,1);f.item.remove()}
      }
      if(t>=duration){
        help.textContent=total+'匹キャッチ！';shoal.replaceChildren();board.classList.remove('rush');
        end(Math.floor(s.points/3),'金の魚 '+bonus+'匹　最高 '+record+'匹連続',[5,15,30])
      }
    }
    return {frame,cancel(){finger=null;direction=0}}
  }
}
