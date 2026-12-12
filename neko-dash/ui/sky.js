// The illustrated meadow is painted only on resize. Activity stays in the foreground.
function drawJumpSky(canvas,w,h,base,strip){
  const dpr=Math.min(2,devicePixelRatio||1),tau=Math.PI*2;
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  const g=canvas.getContext('2d');
  g.scale(dpr,dpr);
  const s=Math.min(w/390,h/763),cx=w/2;
  function gradient(y,b,...colors){
    const grad=g.createLinearGradient(0,y,0,b);
    colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));return grad
  }
  function oval(x,y,rx,ry,col,a=0){
    g.fillStyle=col;g.beginPath();g.ellipse(x,y,rx,ry,a,0,tau);g.fill()
  }
  function path(d,col,edge,b=1){
    const p=new Path2D(d);
    if(edge){g.strokeStyle=edge;g.lineWidth=b;g.stroke(p)}
    if(col){g.fillStyle=col;g.fill(p)}
  }
  let seed=1224;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  g.lineCap='round';g.lineJoin='round';
  g.fillStyle=gradient(0,base,'#59bbec','#92def4','#d1f4ef','#fff4c9');g.fillRect(0,0,w,h);
  const sun=g.createRadialGradient(cx+strip*.27,h*.23,0,cx+strip*.27,h*.23,strip*.6);
  sun.addColorStop(0,'#ffffe388');sun.addColorStop(.38,'#ffffed38');sun.addColorStop(1,'#ffffed00');
  g.fillStyle=sun;g.fillRect(0,0,w,h);
  // A fine, translucent rainbow through the cloud banks.
  g.save();g.globalAlpha=.25;
  for(const [i,c] of ['#ffa399','#ffdaa0','#fffeb4','#adffc1','#8fdbff','#c8aff8'].entries()){
    g.beginPath();g.arc(cx+.05*strip,base*.816,strip*.762-i*strip*.024,Math.PI,2*Math.PI);
    g.lineWidth=strip*.025;g.strokeStyle=c;g.stroke()
  }
  g.restore();
  function cloud(x,y,r,alpha){
    g.save();g.translate(x,y);g.scale(r,r);g.globalAlpha=alpha;
    const d='M-111 28C-142 21 -121 -16 -87 -10 C-78 -43 -48 -54 -25 -38 C-6 -94 69 -81 65 -25 C86 -35 115 -18 110 2 C144 4 149 36 110 39 Q0 53 -111 28Z';
    path(d,gradient(-34,45,'#fffef2','#fffdf2','#c0ecf9'));
    path('M-105 26 Q-113 6 -94 1M-77 -14 Q-69 -39 -41 -37 M-12 -44 Q9 -85 48 -54',null,'#ffffff',6);
    g.restore()
  }
  for(let i=0;i<12;i++){
    const x=i%2?cx+.49*strip:cx-.54*strip;
    cloud(x+(random()-.5)*.19*strip,base*(.17+i*.047),(.47+random()*.53)*s,.44+random()*.38)
  }
  for(let i=0;i<Math.ceil(w/(157*s));i++)cloud(i*157*s,base*.78+random()*32*s,1.13*s,.84);
  function balloon(x,y,q){
    g.save();g.translate(x,y);g.scale(q,q);g.globalAlpha=.74;
    path('M-15 15L-6 41H6L15 15',null,'#a66c4e',1.6);
    path('M-10 36H10L7 48Q0 52 -7 48Z','#da9250','#fff7cc',2);
    path('M-22 -19L-22 -37Q-20 -41 -8 -29Q0 -32 8 -29Q21 -40 22 -37L22 -18C36 1 19 25 0 25C-22 25 -36 0 -22 -19Z','#ffac96','#fff8e4',4);
    oval(0,3,20,19,'#ffedd4');
    for(const k of [-1,1]){oval(9*k,1,1.9,3.1,'#834c46');oval(13*k,6,4,2,'#ffafa0')}
    path('M-5 6Q-2 10 0 6Q3 10 5 6',null,'#8b5046',1.7);g.restore()
  }
  balloon(cx-strip*.417,base*.28,s*.74);balloon(cx+strip*.414,base*.485,s*.51);
  for(let i=0;i<46;i++){
    const x=random()*w,y=random()*base*.77,r=(.4+random()*2.3)*s;
    oval(x,y,r*.6,r*1.7,'#ffffffa6');oval(x,y,r*1.7,r*.51,'#ffffffa6')
  }
  for(let i=-2;i<w/(136*s)+2;i++){
    const x=i*136*s;
    oval(x,base+19*s,156*s,(96+random()*42)*s,gradient(base-130*s,base,'#a4dfc0','#dff0a4'))
  }
  const f=base-24*s;
  for(let i=0;i<2;i++){
    const y=f+i*17*s;g.fillStyle='#e9b77b';g.fillRect(0,y,w,11*s);g.fillStyle='#fff1c5';g.fillRect(0,y,w,7*s)
  }
  for(let i=0;i<w/(46*s)+1;i++){
    g.save();g.translate(i*46*s,f);g.scale(s,s);
    path('M-8 37V-9L0 -16L8 -9V37Z','#fff3ce','#dfb583',2);
    oval(0,4,2,2,'#e8ba83');g.restore()
  }
  for(let i=0;i<w/(19*s)+1;i++)oval(i*19*s,base+16*s,27*s,(random()*23+15)*s,'#82c670');
  g.fillStyle=gradient(base-4*s,h,'#c9ed81','#82c95f','#55a762');
  g.beginPath();g.moveTo(-4,h);g.lineTo(-4,base+25*s);g.quadraticCurveTo(cx,base-45*s,w+4,base+25*s);g.lineTo(w+4,h);g.fill();
  for(let i=0;i<w*.44;i++){
    const x=random()*w,y=base+(8+random()*149)*s;
    oval(x,y,(1+random()*2)*s,5*s,random()<.5?'#ffffa846':'#6099483b',random()*2-1)
  }
  for(let i=0;i<38;i++){
    const x=cx+(i%2?1:-1)*(.213+random()*.43)*strip,y=base+(10+random()*67)*s;
    const col=['#fffef1','#ffe98b','#ffb3b9','#fffdf3'][i%4];
    const r=(.35+random()*.64)*s;
    for(let j=0;j<5;j++)oval(x+Math.cos(tau*j/5)*5*r,y+Math.sin(tau*j/5)*5*r,4*r,4*r,col);
    oval(x,y,3*r,3*r,'#ffa735')
  }
}
