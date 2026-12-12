// The welcome illustration is optional. The 3D portrait is also available offline.
function gardenArt(){
  return window.hidamariArt||['ginger','snow','cocoa','calico','suzu','tux','guide'].map(p=>'art/'+p+'.webp')
}
function prepareGarden(id){
  const art=gardenArt(),images=[];
  for(const src of [art[id%6],art[6],typeof localGarden==='string'?localGarden:'art/garden.webp']){
    const img=new Image();if(src===art[id%6])img.crossOrigin='anonymous';img.fetchPriority='high';img.src=src;images.push(img)
  }
  return {images,ready:Promise.allSettled(images.map(img=>img.decode()))}
}
function createVeranda({garden,nameOf,stage,feel,icons,quiet,unlock}) {
  const lawn=document.getElementById('lawn'),speech=document.getElementById('speech');
  const paths=gardenArt();
  // Tint midtones in the six watercolour portraits while preserving the
  // highlights and dark eyes. The same filter applies to both expressions.
  const colours=[[1,.35,.58],[.49,.81,1],[.66,.46,1],[1,.68,.18],[.33,.89,.57],[1,.49,.23]];
  const filters=document.createElementNS('http://www.w3.org/2000/svg','svg');
  filters.setAttribute('width',0);filters.setAttribute('height',0);filters.style.position='absolute';
  filters.setAttribute('aria-hidden','true');
  filters.innerHTML='<defs>'+colours.map((rgb,i)=>{
    const curves=rgb.map((tone,j)=>{
      const values=Array.from({length:11},(_,k)=>{
        const x=k/10,weight=Math.sin(Math.PI*x)**1.6;
        return (x+(tone-.62)*weight*(i===1?.91:.64)).toFixed(3)
      }).join(' ');
      return '<feFunc'+'RGB'[j]+' type="table" tableValues="'+values+'"/>'
    }).join('');
    return '<filter id="rareCoat'+i+'" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values=".21"/><feComponentTransfer>'+curves+'</feComponentTransfer></filter>'
  }).join('')+'</defs>';
  document.body.appendChild(filters);
  const guide=paths[6];
  let group=false;
  const first=id=>'<img crossorigin="anonymous" src="'+paths[id%6]+'" alt="'+nameOf(id)+'">';
  const pin=()=>garden.wear<3?'':'<img class="pin" alt="" src="'+stage().pins[garden.wear-3]+'">';
  const avatar=i=>'<img src="'+stage().portraits[i]+'" alt="'+nameOf(i)+'">';
  let stroke=null,ignore=null,timer=0,serial=0,side=1;
  const petPics=window.hidamariHappy||Array.from({length:6},(_,i)=>'art/pet-'+i+'.webp');
  function preparePet(id){
    stroke=null;ignore=null;clearTimeout(timer);serial++;
    const button=lawn.querySelector('.host');
    if(!button)return;
    const image=button.querySelector('img'),smile=new Image();
    button.setAttribute('aria-label',image.alt+'をなでる');
    image.draggable=false;
    smile.className='petSmile';smile.alt='';smile.draggable=false;
    if(id>=6){image.style.filter=smile.style.filter='url(#rareCoat'+(id%6)+') drop-shadow(0 4px 3px #6b402536)'}
    smile.style.maskImage='url("'+paths[id%6]+'")';
    smile.onload=()=>button.classList.add('canSmile');
    smile.src=petPics[id%6];image.after(smile);
  }
  function love(button){
    if(quiet()||button.querySelectorAll('.petHeart').length>=4)return;
    const heart=document.createElement('i');heart.className='petHeart';
    heart.setAttribute('aria-hidden','true');heart.textContent='♥';
    heart.style.left=side>0?'87%':'20%';heart.style.top=side>0?'12%':'19%';
    button.append(heart);
    const anim=heart.animate([{opacity:0,transform:'scale(.42)'},{opacity:1,transform:'translate(0,-6px) scale(1.13)',offset:.24},{opacity:1,transform:'translate('+(side*7)+'px,-14px) scale(.91)',offset:.66},{opacity:0,transform:'translate('+(side*13)+'px,-26px) scale(.69)'}],{duration:735,easing:'ease-out'});
    anim.onfinish=()=>heart.remove();side=-side
  }
  function pleased(button){
    button.classList.add('purring');
    clearTimeout(timer);timer=setTimeout(()=>button.classList.remove('purring'),1350);
  }
  function pet(button,id){
    if(!button.classList.contains('host'))return false;
    const tick=++serial;
    const replies=['ゴロゴロ…♪','そこ、きもちいいにゃ','もっとなでてにゃ','にゃ〜ん ♪','だいすき！'];
    const idx=garden.diary.pats>=5?tick%5:garden.diary.pats;
    speech.textContent=nameOf(id)+'「'+replies[idx]+'」';
    pleased(button);love(button);feel.purr(id);
    return true
  }
  // A stroke can continue across the fur. A stationary touch uses the native
  // click, including assistive technology and keyboard activation.
  lawn.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    ignore=null;
    const b=e.target.closest('.host');if(!b)return;
    unlock();
    stroke={id:e.pointerId,b,x:e.clientX,y:e.clientY,path:0,last:-Infinity,active:false};
    try{b.setPointerCapture(e.pointerId)}catch{}
  });
  lawn.addEventListener('pointermove',e=>{
    const st=stroke;if(!st||e.pointerId!==st.id)return;
    const r=st.b.getBoundingClientRect();
    const dist=Math.hypot(e.clientX-st.x,e.clientY-st.y);
    st.x=e.clientX;st.y=e.clientY;
    if(st.x<r.left||st.x>r.right||st.y<r.top||st.y>r.bottom){st.path=0;return}
    st.path+=dist;
    if(st.active)pleased(st.b);
    if(st.path<(st.active?34:14)||performance.now()-st.last<465)return;
    st.active=true;st.last=performance.now();st.path=0;
    st.b.click()
  });
  function finishStroke(e){
    if(stroke?.id!==e.pointerId)return;
    if(stroke.active)ignore={b:stroke.b,until:performance.now()+450};
    stroke=null
  }
  for(const kind of ['pointerup','pointercancel','lostpointercapture'])lawn.addEventListener(kind,finishStroke);
  lawn.addEventListener('click',e=>{
    if(e.detail&&ignore&&ignore.b===e.target.closest('.host')&&performance.now()<ignore.until){
      ignore=null;e.stopPropagation();e.preventDefault()
    }
  },true);
  function display(fresh=[]){
    const leader=garden.leader,cats=garden.cats.includes(leader)?garden.cats:[leader,...garden.cats];
    if(cats.length===1)group=false;
    lawn.dataset.wear=garden.wear;
    lawn.dataset.size=cats.length>6?'large':'small';
    lawn.dataset.layout=group?'all':'duo';
    lawn.style.setProperty('--cols',cats.length<=4?2:cats.length<=9?3:4);
    lawn.style.setProperty('--rows',Math.ceil(cats.length/(cats.length<=4?2:cats.length<=9?3:4)));
    const change=cats.length===1?'':'<button id="gather">'+(group?'ふたりに戻る':'みんなを呼ぶ')+'</button>';
    if(group){
      lawn.innerHTML='<div class="allCats">'+cats.map((i,j)=>'<button data-pet="'+i+'" aria-pressed="'+(leader===i)+'" class="pet '+(fresh.includes(i)?'fresh':'')+'" style="--delay:-'+j*.41+'s">'+avatar(i)+(i===leader?pin():'')+'</button>').join('')+'</div>'+change;
    }else{
      lawn.innerHTML='<button class="pet host" style="--delay:0s" data-pet="'+leader+'">'+first(leader)+pin()+'</button>'+
        '<button id="catGuide" aria-label="猫耳の子とタップの練習"><img alt="" src="'+guide+'"><b>あそび方</b></button>'+change;
      const cat=lawn.querySelector('.host img');
      cat.onerror=()=>{cat.onerror=null;cat.style.filter='none';cat.src=stage().portraits[leader]};
      if(!cat.naturalWidth){
        cat.classList.add('awaitArt');
        cat.parentElement.style.setProperty('--standin','url("'+stage().portraits[leader]+'")');
        cat.onload=()=>cat.classList.remove('awaitArt')
      }
      const friend=lawn.querySelector('#catGuide img');
      friend.onerror=()=>{friend.hidden=true}
    }
    preparePet(leader)
  }
  function toggle(){
    group=!group;display();
    speech.textContent=group?'先頭にしたいねこをタップ！':nameOf(garden.leader)+'といっしょにおさんぽしよう！';
    document.getElementById('gather')?.focus({preventScroll:true})
  }
  function pick(button,id){
    if(!group)return;
    lawn.querySelectorAll('[data-pet]').forEach(el=>el.setAttribute('aria-pressed',String(el===button)));
    const badge=lawn.querySelector('.pin');if(badge)button.append(badge)
  }
  function lesson(sheet,retry=false){
    const disk=icons()[2].toDataURL();
    sheet('タップのれんしゅう','<div class="lesson"><div class="buddyWords"><img alt="" src="'+guide+'"><p id="buddyText" role="status">星が輪に入ったら<br>輪をトン！</p></div>'+
    '<div class="demoTrack"><button id="lessonTap" aria-label="星が来たらタップ"><img src="'+disk+'" alt=""><b>トン！</b></button></div>'+
    '<div class="lessonCount" aria-label="3回の練習">☆　☆　☆</div><button data-mode="walk" class="sunBtn">'+(retry?'同じ曲でもう一度 ♪':'おさんぽに出発 ♪')+'</button></div>');
    const tap=document.getElementById('lessonTap'),text=document.getElementById('buddyText');
    const count=document.querySelector('.lessonCount'),icon=tap.querySelector('img');
    const sheetBox=document.getElementById('yardDialog');
    let start=performance.now(),ready=false,got=0,last=-200;
    function loop(now){
      if(!tap.isConnected||sheetBox.hidden||document.getElementById('yard').hidden||got===3)return;
      // Let a first-time player discover the target at their own pace.
      const dt=got===0?Math.min(960,Math.max(0,now-start)):Math.max(0,now-start)%1600;
      setReady(dt>=830&&dt<=1330);
      icon.style.translate='0 '+(quiet()||ready?'0':dt<830?(-Math.min(88,tap.parentElement.clientHeight-tap.offsetHeight-15)*(1-dt/830)).toFixed(1):0)+'px';
      icon.style.opacity=ready?1:dt>1330?0:quiet()?.12:.32+dt/1250;
      requestAnimationFrame(loop)
    }
    function setReady(v){ready=v;tap.classList.toggle('now',v)}
    function attempt(e){
      if(got>=3||performance.now()-last<160)return;
      last=performance.now();unlock();
      if(!ready){text.textContent='輪が光るまで、ちょっと待ってね';return}
      const box=tap.getBoundingClientRect();got++;start=last;setReady(false);
      feel.press(box.left+box.width/2,box.top+box.height/2,got===3?'gold':'great',null,got);
      text.textContent=['','ぴったり！ あと2回だよ','いいね！ もう1回！','できたね！ なかまを呼びにいこう'][got];
      count.setAttribute('aria-label','3回のうち'+got+'回成功');count.textContent=Array.from({length:3},(_,j)=>j<got?'★':'☆').join('　');
      if(got===3){tap.disabled=true;tap.classList.add('done');icon.style.translate='0 0';icon.style.opacity=1;feel.spring(count)}
    }
    tap.onpointerdown=e=>{if(e.isPrimary&&e.button===0)attempt(e)};
    tap.onclick=e=>{if(!e.detail)attempt(e)};
    requestAnimationFrame(loop)
  }
  return {display,toggle,pick,lesson,pet,single(){group=false}}
}