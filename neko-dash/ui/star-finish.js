// The last five judgements are part of the existing chart. All visual timing
// uses the song's playhead, including after a pause, a retry or a resize.
function createStarFinish(chart,feel,quiet,root){
  const first=chart.times.length-5,hitTimes=[],answers=[];
  const goal=document.getElementById('goal'),help=document.getElementById('walkHelp');
  const hud=document.getElementById('playHud');
  const colours=['#ffde68','#ffe3c9','#85f6f5','#ffbbdb','#fff68c'];
  const tau=Math.PI*2;
  let begin=Infinity,done=Infinity,sky=null,canvasWidth=0,canvasHeight=0;
  const bonus=()=>hitTimes.length===5?5:hitTimes.length>=3?2:0;
  // Introduce the motif as each toy enters, so no object changes shape mid-fall.
  chart.toys.fill(2,first);
  function mark(index,code,time){
    if(index<first-1||answers.length===5)return;
    if(index===first-1){
      begin=time;
      hud.classList.add('skyRound');
      feel.note(root,.08,.27,1,0);feel.note(root*1.5,.07,.34,1,.075)
    }else{
      if(index!==first+answers.length)return;
      answers.push(code!==3);
      if(code!==3){
        hitTimes.push(time);
        const pitch=root*[1,1.125,1.25,1.5,2][hitTimes.length-1];
        feel.note(pitch,.089,.33,1.003,.028);
        if(hitTimes.length===5){
          for(const [i,f] of [1,1.25,1.5,2,2.5].entries())feel.note(root*f,.068,.54,1,.12+i*.079)
        }
      }
      if(answers.length===5)done=time
    }
    const n=hitTimes.length,remaining=5-answers.length;
    goal.innerHTML='<strong>'+(remaining?'星あつめ':n===5?'大成功！':'ゴール！')+'</strong><em aria-hidden="true">'+
      Array.from({length:5},(_,k)=>'<i class="'+(k>=answers.length?'wait':answers[k]?'lit':'out')+'">'+(k>=answers.length?'☆':answers[k]?'★':'·')+'</i>').join('')+'</em>';
    goal.setAttribute('aria-label','星あつめ　5個のうち'+n+'個成功　残り'+remaining+'回');
    if(answers.at(-1)&&!quiet())feel.spring(goal.querySelectorAll('i')[answers.length-1],1.5);
    if(!remaining){
      help.textContent=n===5?'星が5つ！ お魚 ＋5匹':n>=3?'星が'+n+'つ！ お魚 ＋2匹':'星が'+n+'つ！ 最後まで走れたね';
    }else{
      const free=chart.anywhere||index+1<chart.magnet;
      const next=chart.toys[index+1]===8?'金の魚も星になる！ ':n+remaining<3?'最後までいこう！ ':n<3?'星3つでお魚＋2匹 ':n===answers.length?'全部でお魚＋5匹！ ':'星3つ達成！ ';
      help.textContent=next+(free?'拍に合わせてどこでもタップ':'光った輪をタップ！')
    }
  }
  function star(g,x,y,r,color){
    g.fillStyle=color;g.beginPath();g.moveTo(x,y-r);
    g.quadraticCurveTo(x+.12*r,y-.1*r,x+.8*r,y);
    g.quadraticCurveTo(x+.12*r,y+.1*r,x,y+r);
    g.quadraticCurveTo(x-.12*r,y+.1*r,x-.8*r,y);
    g.quadraticCurveTo(x-.12*r,y-.1*r,x,y-r);g.fill()
  }
  function firework(g,x,y,r,age,k){
    if(age<0||age>1)return;
    const spread=r*(1-(1-age)**3),drop=age*age*r*.46;
    g.globalAlpha=Math.min(1,(1-age)*2.4);
    for(let j=0;j<13;j++){
      const a=j*tau/13+k,l=spread*(j%2?.74:1),dx=Math.cos(a)*l,dy=Math.sin(a)*l;
      const tone=colours[(j+k)%5];
      const trail=Math.max(.54,age);
      g.beginPath();g.moveTo(x+dx*trail,y+dy*trail+drop*.78);
      g.lineTo(x+dx,y+dy+drop);g.strokeStyle=tone;g.lineWidth=2.2;g.stroke();
      star(g,x+dx,y+dy+drop,(1-age*.7)*(j%2?4:7),tone)
    }
  }
  function draw(g,w,h,t,still,touch){
    if(!Number.isFinite(begin))return;
    const age=Math.max(0,t-begin),end=t-done;
    if(!sky||canvasWidth!==w||canvasHeight!==h){
      canvasWidth=w;canvasHeight=h;sky=g.createLinearGradient(0,0,0,h*.68);
      sky.addColorStop(0,'#282765f7');sky.addColorStop(.26,'#654497a8');
      sky.addColorStop(.53,'#ff98c01c');sky.addColorStop(1,'#ffda8200')
    }
    touch(4,0,0,w,h);
    g.save();g.globalAlpha=still?1:Math.min(1,age*2.2);
    g.fillStyle=sky;g.fillRect(0,0,w,h*.68);
    for(let j=0;j<52;j++){
      const u=(.13+j*.61803399)%1;
      const y=(.03+(j*.414214)%1*.28)*h;
      const radius=(1+j%4)*(still?1:1+.31*Math.sin(age*3+j));
      star(g,u*w,y,radius,j%5?'#fffaea':'#ffd470')
    }
    if(!still){
      const r=Math.min(w*.123,h*.113,96);
      g.lineCap='round';
      hitTimes.forEach((when,k)=>{
        firework(g,w*(k%2?.84:.16),h*(.21+.048*(k%3)),r,(t-when)/.86,k)
      });
      if(end>=0&&bonus()){
        for(let k=0;k<(hitTimes.length===5?6:3);k++){
          firework(g,w*[.73,.25,.85,.16,.68,.32][k],h*(.16+.04*(k%3)),r*1.28,(end-.14-k*.17)/1.04,k)
        }
      }
    }
    g.restore()
  }
  return {mark,draw,bonus,get stars(){return hitTimes.length}}
}

