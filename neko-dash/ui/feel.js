// Feedback starts in the input event, independently of the 3D render cycle.
function createTouchFeedback({context, sound, quiet}) {
  const layer=document.getElementById('sparkCanvas'), g=layer.getContext('2d');
  let width=0,height=0,frame=0,previousNote=-1000,notes=new Set();
  const particles=[],limit=18;
  const vibe=document.getElementById('buzz');
  vibe.parentElement.hidden=typeof navigator.vibrate!=='function';
  try {vibe.checked=localStorage.getItem('hidamari.buzz')!=='0'}catch{}
  vibe.onchange=()=>{try{localStorage.setItem('hidamari.buzz',vibe.checked?'1':'0')}catch{}};
  function resize(){
    width=innerWidth;height=innerHeight;
    const scale=Math.min(2,devicePixelRatio||1);
    layer.width=Math.ceil(width*scale);layer.height=Math.ceil(height*scale);
    g.setTransform(scale,0,0,scale,0,0)
  }
  resize();addEventListener('resize',resize);
  function note(hz,volume,decay,glide=1,delay=0,type='sine'){
    const ctx=context();
    if(!sound()||!ctx||ctx.state==='closed'||notes.size>=32)return;
    const start=ctx.currentTime+delay,osc=ctx.createOscillator(),gain=ctx.createGain();
    osc.type=type;
    osc.frequency.setValueAtTime(hz*glide,start);
    osc.frequency.exponentialRampToValueAtTime(hz,start+Math.min(.062,decay*.55));
    gain.gain.setValueAtTime(.0001,start);
    gain.gain.exponentialRampToValueAtTime(volume,start+.003);
    gain.gain.exponentialRampToValueAtTime(.0001,start+decay);
    osc.connect(gain);gain.connect(ctx.destination);
    notes.add(osc);osc.onended=()=>{notes.delete(osc);osc.disconnect();gain.disconnect()};
    osc.start(start);osc.stop(start+decay+.01)
  }
  function chime(step=0,strong=false,jackpot=false,root=523.25){
    if(!sound())return;
    const pitch=root*[1,1.125,1.25,1.5,1.667,2,1.667,1.5][step%8];
    // A short padded impact, a rising bubble, then a pitched glass tail.
    note(114,.135,.083,2.35);
    note(pitch,strong?.153:.115,.205,.58);
    note(pitch*2,.044,strong?.29:.15,1.004,.009);
    if(jackpot){
      for(let i=0;i<4;i++)note(root*[1,1.25,1.5,2][i],.085,.42,1.03,.045+i*.055)
    }
  }
  function haptic(strong=false,bonus=false){
    if(!vibe.checked||quiet()||!navigator.vibrate||document.hidden)return;
    try{navigator.vibrate(bonus?[16,28,22]:strong?12:7)}catch{}
  }
  function press(x,y,kind='tap',toy=null,step=0,dest=null,root=523.25,points=0){
    const now=performance.now(),strong=kind==='great'||kind==='gold',bonus=kind==='gold',small=kind==='tap';
    if(small){
      if(now-previousNote>55)note(197,.055,.07,1.8);
    }else{
      chime(step,strong,bonus,root);
      const run=dest?.perfect&&dest.streak>=3&&dest.streak%3===0;
      if(run&&!bonus){
        note(root*1.5,.063,.2,1.01,.047);
        note(root*2,.057,.24,1.01,.102)
      }
      if(dest?.hand&&strong&&!bonus)note(root*(run?2.5:2),.043,.179,1.013,.205);
      if(dest?.gift){
        note(root*1.25,.063,.24,1.005,.113);
        note(root*1.875,.052,.32,1.005,.188)
      }
      haptic(strong,bonus||run||dest?.gift)
    }
    previousNote=now;
    if(particles.length>=limit)particles.shift();
    particles.push({x,y,now,small,strong,bonus,toy,dest,points});
    if(!frame)paint(now)
  }
  function star(x,y,r,color){
    g.fillStyle=color;g.beginPath();
    g.moveTo(x,y-r);g.quadraticCurveTo(x+r*.14,y-r*.2,x+r*.87,y);
    g.quadraticCurveTo(x+r*.16,y+r*.12,x,y+r);
    g.quadraticCurveTo(x-r*.22,y+r*.12,x-r*.87,y);
    g.quadraticCurveTo(x-r*.14,y-r*.22,x,y-r);g.fill()
  }
  function pawPrint(e,age,still){
    const a=e.dest,t=age/320;
    if(t>=1)return;
    const size=e.bonus?1.24:a.perfect?.99:.82;
    const k=size*(still?1:t<.19?.63+t*2.9:1+.182*Math.cos((t-.19)*10)*Math.exp(-6*(t-.19)));
    g.save();g.translate(a.ringX,a.ringY);g.rotate(-.17);g.scale(k,k);
    g.globalAlpha=still?.65:Math.min(1,(1-t)*1.65);
    g.beginPath();g.arc(0,0,33,0,Math.PI*2);
    g.fillStyle='#fff8e8';g.fill();g.lineWidth=4;
    g.fillStyle=g.strokeStyle=e.bonus?'#e69220':a.perfect?'#ef7389':'#50b2ae';g.stroke();
    g.beginPath();g.ellipse(0,10,15,11,0,0,Math.PI*2);g.fill();
    for(let j=0;j<4;j++){
      const x=(j-1.5)*12;
      g.beginPath();g.ellipse(x,Math.abs(x)*.6-18,5.3,7.4,x*.022,0,Math.PI*2);g.fill()
    }
    g.restore()
  }
  const confetti=['#ffb433','#fffaf2','#fc7770','#71eed1','#ffe655'];
  function paint(p){
    frame=0;g.clearRect(0,0,width,height);
    const still=quiet();
    for(let i=particles.length-1;i>=0;i--){
      const e=particles[i],age=Math.max(0,p-e.now),t=!still&&e.dest?.hand?Math.min(1,Math.max(age/1100,e.dest.flight||0)):age/(still?145:e.small?180:e.bonus?670:460);
      if(t>=1){particles.splice(i,1);continue}
      const ease=1-Math.pow(1-t,3),span=e.small?25:e.bonus?88:e.strong?67:52;
      g.globalAlpha=(1-t)*(e.small?.56:1);
      g.lineWidth=e.small?2:e.strong?5:3;g.strokeStyle=e.strong?'#ffe26d':'#fffdf0';
      g.beginPath();g.arc(e.x,e.y,still?21:8+span*ease,0,Math.PI*2);g.stroke();
      g.fillStyle=e.bonus?'#ffcf4c77':'#fffaf133';g.fill();
      if(Number.isFinite(e.dest?.ringX))pawPrint(e,age,still);
      if(still||e.small)continue;
      const n=e.bonus?22:e.strong?12:7;
      for(let j=0;j<n;j++){
        const angle=(j/n)*Math.PI*2+.32,travel=(span*(j%2?1.1:1.58))*ease;
        const x=e.x+Math.cos(angle)*travel,y=e.y+Math.sin(angle)*travel*.82-29*ease+44*t*t;
        star(x,y,(j%3?6:10)*(1-t*.65),confetti[j%5])
      }
      if(e.points){
        g.lineJoin='round';g.lineWidth=5;g.strokeStyle='#fff9ec';
        g.fillStyle=e.bonus?'#bd5420':'#1b7176';g.font='900 '+(e.bonus?'27':'21')+'px sans-serif';
        g.textAlign='center';g.globalAlpha=Math.min(1,(1-t)*2.5);
        const x=Math.min(width-27,Math.max(27,e.x+(e.x>width*.5?-32:32))),y=e.y-16-39*ease;
        g.strokeText('+'+e.points,x,y);g.fillText('+'+e.points,x,y)
      }
      // The game owns this clock so the arc follows the paw during a jump or turn.
      if(e.toy&&e.dest?.hand){
        const d=e.dest,progress=d.flight??0;
        const u=Math.min(1,Math.max(0,(progress-.082)/.374));
        const smooth=u*u*(3-2*u);
        const impact=Math.min(1,Math.max(0,(progress-.456)/.544));
        const sway=d.double?0:d.hand*Math.min(64,width*.15);
        const x=e.x+(d.x-e.x)*smooth+Math.sin(Math.PI*u)*sway;
        const y=e.y+(d.y-e.y)*smooth+Math.sin(Math.PI*u)*5;
        const squash=Math.sin(Math.PI*Math.min(1,progress/.19));
        const size=(d.double?73:58)*(1-.42*smooth)*(1-.94*Math.pow(impact,.45));
        if(u>.08&&u<1){
          for(let k=1;k<5;k++){
            const a=Math.max(0,u-k*.056),v=a*a*(3-2*a);
            g.globalAlpha=.68-k*.112;
            star(e.x+(d.x-e.x)*v+Math.sin(Math.PI*a)*sway,e.y+(d.y-e.y)*v,8-k,d.double?'#ffdb57':'#fffdeb')
          }
        }
        g.save();g.translate(x,y);g.rotate(.26*d.hand*Math.sin(u*Math.PI));
        g.globalAlpha=1-impact;
        const w=size*(1+.24*squash),h=size*(1-.41*squash);
        g.drawImage(e.toy,-w/2,-h/2,w,h);g.restore();
        if(impact>0){
          const radius=1-(1-impact)**3;
          g.globalAlpha=(1-impact)*.96;
          g.lineWidth=3;g.strokeStyle=d.double?'#ffe369':'#fff4d8';
          g.beginPath();g.arc(d.x,d.y,8+radius*(d.double?37:22),0,Math.PI*2);g.stroke();
          for(let i=0;i<(d.double?10:6);i++){
            const a=i*Math.PI*2/(d.double?10:6)+.4,len=(d.double?54:31)*radius;
            star(d.x+Math.cos(a)*len,d.y+Math.sin(a)*len*.81,(1-impact)*8,confetti[i%5])
          }
          if(d.perfect||d.double||d.gift){
            const s=Math.sin(Math.PI*Math.min(.97,impact*1.35))**.38;
            const hx=d.x+(d.double?1:d.hand)*radius*(d.double?44:25);
            const hy=d.y-14-18*radius;
            g.save();g.translate(hx,hy);g.rotate(.18*d.hand);g.scale(s*(d.gift?1.37:1),s*(d.gift?1.37:1));
            g.lineWidth=2.8;g.fillStyle=d.double?'#ffbf35':'#ff7190';g.strokeStyle='#fff9ea';g.lineJoin='round';
            g.beginPath();g.moveTo(0,10);g.bezierCurveTo(-23,-5,-6,-15,0,-6);g.bezierCurveTo(7,-15,22,-5,0,10);g.stroke();g.fill();g.restore()
          }
        }
        continue
      }
      if(e.toy){
        // Compress at contact, spring up, then carry the toy to the kitten.
        const u=Math.min(1,Math.max(0,(age-85)/325));
        const squish=Math.sin(Math.min(1,age/96)*Math.PI);
        const side=(e.bonus?76:58)*(1-.76*u),w=side*(1+.22*squish),h=side*(1-.42*squish);
        const x=e.x+((e.dest?.x??e.x)-e.x)*u*u;
        const y=e.y+((e.dest?.y??e.y-90)-e.y)*u-Math.sin(u*Math.PI)*55;
        g.globalAlpha=Math.min(1,(1-u)*3);
        g.drawImage(e.toy,x-w/2,y-h/2,w,h);
        if(u>.76&&e.dest)star(e.dest.x,e.dest.y,20*(1-t),'#fff49b')
      }
    }
    g.globalAlpha=1;
    if(particles.length)frame=requestAnimationFrame(paint)
  }
  function spring(el,amount=1){
    if(!el||quiet())return;
    el.getAnimations().forEach(a=>{if(a.id==='softPress')a.cancel()});
    const a=el.animate([{scale:'1'},{scale:(1+.12*amount)+' '+(1-.23*amount),offset:.18},
      {scale:(1-.07*amount)+' '+(1+.16*amount),offset:.46,translate:'0 -8px'},
      {scale:'1.04 .97',offset:.74},{scale:'1'}],{duration:355,easing:'ease-out'});
    a.id='softPress'
  }
  let lastPurr=-1000;
  function purr(id){
    const ctx=context(),now=performance.now();
    if(now-lastPurr<380)return;
    lastPurr=now;
    haptic(false,false);
    if(!sound()||!ctx||ctx.state==='closed')return;
    const t=ctx.currentTime,base=23+id*.86,osc=ctx.createOscillator(),gain=ctx.createGain();
    // A quiet, breath-shaped rumble. The upper partials also reach phone speakers.
    const harmonics=ctx.createPeriodicWave(new Float32Array(11),new Float32Array([0,.24,.42,.46,.51,.38,.33,.2,.15,.114,.086]));
    osc.setPeriodicWave(harmonics);
    osc.frequency.setValueAtTime(base,t);osc.frequency.linearRampToValueAtTime(base*1.12,t+.22);osc.frequency.linearRampToValueAtTime(base*.93,t+.63);
    gain.gain.setValueAtTime(.0001,t);
    for(const [when,volume] of [[.06,.119],[.209,.087],[.304,.046],[.402,.11],[.52,.074],[.68,.0001]])gain.gain.linearRampToValueAtTime(volume,t+when);
    osc.connect(gain);gain.connect(ctx.destination);notes.add(osc);
    osc.onended=()=>{notes.delete(osc);osc.disconnect();gain.disconnect()};
    osc.start(t);osc.stop(t+.689);
    note(784,.037,.21,1.05,.03);note(1174,.024,.31,1.008,.095)
  }
  function stop(){
    for(const osc of notes){try{osc.stop()}catch{}}
    notes.clear();particles.length=0;cancelAnimationFrame(frame);frame=0;g.clearRect(0,0,width,height)
  }
  return {press,spring,chime,note,stop,purr}
}
