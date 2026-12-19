/* Sol & Serena | Canvas 2D character animation. No game state, I/O or frame loop in draw(). */
(function(global){
 'use strict';
 const files=Object.freeze({heroes:'heroes.webp',walk:'walk.png',run:'run.png',emote:'emote.png',jump:'jump.png'});
 const durations=Object.freeze({idle:3.6,walk:.54,run:.34,wave:1.16,smile:.48,place:.38,surprise:.58,hurt:.46,jump:.84,cheer:.66});
 const directions=['up','right','down','left'];
 const unit=n=>n-Math.floor(n);
 const arc=t=>4*t*(1-t);
 const tau=Math.PI*2;
 function frame(opts={}){
  const who=opts.who===1||opts.who==='serena'?1:0;
  const row=1-who;
  const index=typeof opts.direction==='string'?directions.indexOf(opts.direction):opts.direction;
  const dir=directions[index]?index:2;
  const reduced=!!opts.reduced,action=opts.motion||'idle';
  const time=Math.max(0,opts.time||0);
  const phase=unit(opts.phase??time/(durations[action]||1));
  const p=reduced ? .48 : Math.min(1,time/(durations[action]||1));
  let sheet='heroes',col=0,flip=false,rise=0,tilt=0;
  switch(action){
   case 'walk':
   case 'run':{
    const k=Math.floor(phase*4);
    const side=dir===1||dir===3;
    if(reduced){col=[2,3,0,1][dir];break}
    if(side){
     sheet='run';flip=dir===3;col=[3,0,1,2][k];
     if(action==='walk'&&k%2){sheet='heroes';col=dir===1?3:1;flip=false}
     rise=.028*arc(unit(phase*2));
    }else{
     col=dir===0?2:0;
     if(k%2){sheet='walk';col+=k===3?1:0}
     rise=(action==='run' ? .042 : .025)*arc(unit(phase*2))
    }
    break
   }
   case 'wave':
    sheet='emote';col=0;
    tilt=.046*Math.sin(p*tau*2.5)*Math.sin(p*Math.PI);
    rise=.015*Math.sin(p*tau*2)**2;
    break;
   case 'smile':sheet='emote';col=1;break;
   case 'place':
    sheet=p<.16||p>.91?'jump':'emote';col=sheet==='jump'?0:2;break;
   case 'surprise':
   case 'hurt':
    sheet='emote';col=3;
    rise=.088*arc(Math.min(1,p*1.6));tilt=.08*Math.sin(p*tau*2)*(1-p);break;
   case 'jump':
    sheet='jump';col=p<.16||p>.9?0:p<.59?1:2;
    if(p>=.16&&p<=.9)rise=.28*arc((p-.16)/.74);
    break;
   case 'cheer':
    sheet='jump';col=p<.45?1:2;rise=.13*arc(p);break;
   default:
    col=[2,3,0,1][dir]??0;
    if(!reduced){
     if(col===0&&unit(phase+who*.25)>.95){sheet='emote';col=1}
     rise=.013*(1-Math.cos(phase*tau))*.5
    }
  }
  if(reduced){rise=0;tilt=0}
  return {sheet,col,row,flip,rise,tilt}
 }
 function create(images){
  // Slices use the original artwork. Anchor every frame at the soles rather than the image center.
  const cache=Object.create(null);
  for(const name of Object.keys(files)){
   const im=images[name];if(!im||!im.width)continue;
   const cols=name==='jump'?3:4;
   const frames=cache[name]=[];
   for(let row=0;row<2;row++)for(let col=0;col<cols;col++){
    const x=Math.round(im.width*col/cols),y=Math.round(im.height*row/2);
    const w=Math.round(im.width*(col+1)/cols)-x,h=Math.round(im.height*(row+1)/2)-y;
    let anchor=.5,foot=.956,scale=1;
    if(name==='run'){anchor=row ? .564 : .62;foot=row ? .981 : .987;scale=.96}
    if(name==='walk'){anchor=col<2 ? .522 : .505;foot=row ? .96 : .985;scale=.955}
    if(name==='emote'){anchor=.513;foot=row ? .957 : .98;scale=.96}
    if(name==='jump'){anchor=col===1 ? .488 : .506;foot=.957;scale=.91}
    frames[row*4+col]={im,x,y,w,h,anchor,foot,scale}
   }
  }
  if(!cache.heroes)throw Error('SolSerena requires heroes.webp');
  function draw(ctx,opts={}){
   const f=frame(opts);
   const part=cache[f.sheet]?.[f.row*4+f.col]||cache.heroes[f.row*4];
   const size=opts.size||100,s=size*part.scale;
   const dy=Math.min(size*f.rise,opts.maxRise??Infinity);
   ctx.save();ctx.translate(opts.x??0,(opts.y??0)-dy);
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
   if(f.flip)ctx.scale(-1,1);
   if(f.tilt)ctx.rotate(f.tilt);
   ctx.drawImage(part.im,part.x,part.y,part.w,part.h,-s*part.anchor,-s*part.foot,s,s);
   ctx.restore();
   return f
  }
  return Object.freeze({draw})
 }
 async function load(path='assets/'){
  const map={};
  await Promise.all(Object.entries(files).map(([key,file])=>new Promise((resolve,reject)=>{
   const img=map[key]=new Image();img.onload=resolve;
   img.onerror=()=>reject(new Error('Missing sprite: '+file));
   img.src=typeof path==='string'?path+file:path[key]
  })));
  return create(map)
 }
 global.SolSerena=Object.freeze({files,durations,frame,create,load});
})(globalThis);
