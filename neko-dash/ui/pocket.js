// Cached pictures of the same cats keep the rhythm games playable without WebGL.
function createPocketStage({portraits,pins}){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  canvas.setAttribute('aria-hidden','true');canvas.className='pocket-stage';
  document.body.prepend(canvas);
  const load=src=>{const image=new Image();image.src=src;return image};
  const cats=portraits.map(load),hats=pins.map(load),garden=load('art/garden.webp');
  let party=[0],extras=[],hat=-1,t=0,jump=-1,bonk=-1,gold=-1,win=false;
  let expression=null;
  function reset(id=0,face=0){
    expression=face&&window.catIcons[id]?.[face]?load(window.catIcons[id][face]):null;
    party=[id];extras=[];t=0;jump=bonk=gold=-1;win=false;hat=-1
  }
  function react(code,at,kind,streak,breaks,milestone,invite){
    if(code===3)bonk=at[0];else jump=at[0];
    if(!invite||party.length>=6)return -1;
    const id=(party[0]+party.length)%6;party.push(id);return id
  }
  function draw(sample,playing,reduced,length,frozen){
    const w=innerWidth,h=innerHeight,scale=Math.min(devicePixelRatio,2);
    if(playing)t=sample[1];
    if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
      canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
      canvas.style.width=w+'px';canvas.style.height=h+'px'
    }
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.fillStyle='#bce6ff';ctx.fillRect(0,0,w,h);
    if(garden.naturalWidth){
      const r=Math.max(w/garden.width,h/garden.height);
      ctx.drawImage(garden,(w-garden.width*r)/2,(h-garden.height*r)/2,garden.width*r,garden.height*r)
    }
    const size=Math.min(w*.35,h*.195),origin=w/2;
    const fly=(dt,d)=>dt>=0&&dt<d?4*dt*(d-dt)/(d*d):0;
    const bounce=reduced?0:fly(t-jump,.34)*.13+fly(t-gold,.6)*.23;
    function kitten(id,x,y,k,i){
      const image=(!i&&expression?.naturalWidth)?expression:cats[id];if(!image?.naturalWidth)return;
      const step=reduced||frozen?0:Math.abs(Math.sin(t*7+i*.45))*(win?.11:.038);
      ctx.fillStyle='rgba(117,82,41,.18)';ctx.beginPath();
      ctx.ellipse(x,y,k*.34,k*.064,0,0,2*Math.PI);ctx.fill();
      y-=(bounce+step)*k;
      ctx.drawImage(image,x-k/2,y-k,k,k);
      if(!i&&hats[hat]?.naturalWidth)ctx.drawImage(hats[hat],x+k*.03,y-k*.98,k*.4,k*.36)
    }
    const friends=party.concat(extras);
    for(let i=friends.length-1;i>0;i--){
      const row=i<3?0:i<6?1:i<11?2:i<16?3:4;
      const first=[1,3,6,11,16][row],cols=[2,3,5,5,4][row];
      const k=size*(.78-.09*row);
      const x=origin+(i-first-(cols-1)/2)*(row===0?size*1.52:k*.92);
      kitten(friends[i],x,h*.553-size*(.14+row*.277),k,i)
    }
    kitten(party[0],origin,h*(document.getElementById('title').hidden?.59:.54),size*1.16,0)
  }
  return {portraits,pins,images:cats,renderer:{domElement:canvas},reset,react,draw,
    getFriends:()=>party.length-1,dress:i=>{hat=i},pat:()=>{jump=t},
    goldJump:()=>{gold=t},parade:id=>{if(party.length+extras.length<20)extras.push(id)},
    freeze(){},cheer(){win=true},stumbling:()=>t-bonk<.3,trails:()=>0,
    getDraw:()=>0,frame(time,dt,p,r,l){draw([0,time,0,dt],p,r,l)}}
}
