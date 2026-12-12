// The welcome illustration is optional. The 3D portrait is also available offline.
function createVeranda({garden,nameOf,stage,feel,icons,quiet,unlock}) {
  const lawn=document.getElementById('lawn'),speech=document.getElementById('speech');
  const paths=window.hidamariArt||['ginger','snow','cocoa','calico','suzu','tux','guide'].map(p=>'art/'+p+'.webp');
  const guide=paths[6];
  let group=false;
  const first=id=>'<img src="'+paths[id]+'" alt="'+nameOf(id)+'">';
  const pin=()=>garden.wear<3?'':'<img class="pin" alt="" src="'+stage().pins[garden.wear-3]+'">';
  const avatar=i=>'<img src="'+stage().portraits[i]+'" alt="'+nameOf(i)+'">';
  function display(fresh=[]){
    const cats=garden.cats,leader=garden.leader;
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
      cat.onerror=()=>{cat.onerror=null;cat.src=stage().portraits[leader]};
      const friend=lawn.querySelector('#catGuide img');
      friend.onerror=()=>{friend.hidden=true}
    }
  }
  function toggle(){
    group=!group;display();
    speech.textContent=group?'先頭にしたいねこをタップ！':nameOf(garden.leader)+'といっしょにおさんぽしよう！';
    document.getElementById('gather')?.focus({preventScroll:true})
  }
  function pick(button,id){
    if(id>=6||!group)return;
    lawn.querySelectorAll('[data-pet]').forEach(el=>el.setAttribute('aria-pressed',String(el===button)));
    const badge=lawn.querySelector('.pin');if(badge)button.append(badge)
  }
  function lesson(sheet){
    const disk=icons()[2].toDataURL();
    sheet('タップのれんしゅう','<div class="lesson"><div class="buddyWords"><img alt="" src="'+guide+'"><p id="buddyText" role="status">星が輪に入ったら<br>輪をトン！</p></div>'+
    '<div class="demoTrack"><button id="lessonTap" aria-label="星が来たらタップ"><img src="'+disk+'" alt=""><b>トン！</b></button></div>'+
    '<div class="lessonCount" aria-label="3回の練習">☆　☆　☆</div><button data-mode="walk" class="sunBtn">おさんぽに出発 ♪</button></div>');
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
  return {display,toggle,pick,lesson}
}