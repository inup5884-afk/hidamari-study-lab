// Emotional expressions follow the source portrait through every pose and hair dye.
(() => {
  'use strict';
  // Atlas landmarks: mouth centre, original half-width and half-height, tilt,
  // and both eye centres. All measurements are in native image pixels.
  const friends={
    iris:[239,294,15,10,-5,189,256,277,249],
    michelle:[644,295,15,10,-7,598,258,682,248],
    rio:[1059,309,21,16,-6,1009,271,1104,261],
    celine:[244,706,17,12,-8,192,671,282,658],
    noir:[654,705,21,16,-9,601,675,691,660],
    shion:[1073,709,10,4,-6,1020,672,1110,664],
    etoile:[250,1106,19,16,-7,198,1071,292,1056],
    fiona:[646,1110,18,5,-8,594,1076,692,1063],
    arca:[1071,1131,13,5,-5,1015,1095,1105,1089],
    leo:[237,320,35,24,-14,170,274,273,246],
    kyle:[625,323,26,10,-10,559,275,667,253],
    yuto:[1013,327,25,13,-8,950,267,1057,254],
    haru:[1415,313,34,24,-13,1348,271,1457,242],
    ryu:[1806,324,26,14,-11,1744,275,1849,249],
    aqua:[230,712,31,18,-14,159,667,268,641],
    gai:[633,718,34,17,-14,566,671,673,643],
    sora:[1025,715,24,12,-11,958,664,1065,644],
    ren:[1421,718,26,14,-10,1355,663,1463,645],
    takuya:[201,345,28,5,0,145,286,257,286],
    yulios:[1810,725,26,16,-10,1745,675,1852,655]
  };
  const eyePairs=[[167,267,276,266],[145,266,253,266],[136,268,246,267],[147,270,257,269],[145,267,257,266],
    [164,260,271,258],[141,260,248,258],[138,259,245,258],[151,260,259,259],[135,258,240,256]];
  for(const [i,f] of Festival.hidden.entries()){
    const eyes=eyePairs[i],x=f.cx,y=f.cy-33;
    friends[f.id]=[x,y,17,6,0,...eyes];
    const [lx,ly,rx,ry]=eyes;
    HairGuards[f.id]=['M'+(lx-46)+' '+(ly-29)+' Q'+x+' '+(ly-8)+' '+(rx+43)+' '+(ry-33)+
      ' Q'+(rx+44)+' '+(ry+56)+' '+x+' '+f.cy+' Q'+(lx-45)+' '+(ly+57)+' '+(lx-46)+' '+(ly-29)+'Z'];
  }
  window.faceLandmarks=marks;
  const serena=[
    [303,1011,18,5,0,246,959,356,959],
    [924,422,18,5,0,869,372,976,372],
    [339,412,18,5,0,285,362,390,362],
    [934,1016,18,5,0,879,967,987,967]
  ];
  function marks(id,hair){
    if(id==='girl')return serena[hair];
    if(id==='luna'){
      const x=hair%2*627,y=hair<2?0:627;
      return [x+359,y+426,34,24,0,x+277,y+351,x+424,y+351];
    }
    if(id==='cat'){
      const x=[224,618,1000,1386,1777][hair%5],y=hair<5?0:384;
      return [x,y+315,15,5,0,x-45,y+270,x+45,y+270];
    }
    return friends[id];
  }
  const shades={cat:'#fff4f1',girl:'#fff0f0',luna:'#ffe6e2',takuya:'#ffe4da',
    ren:'#ffe5db',yuto:'#ffe4db',leo:'#ffebe2',kyle:'#fff0ed',gai:'#ffe6df',sora:'#ffebe8'};
  const glasses=new Set(['michelle','yuto','ren','aqua']);
  // These base sprites have a wink or closed, smiling eyes.
  const cheerfulEyes=new Set(['rio','noir','etoile','fiona','aqua','haru']);
  const results=new Set(['sad','idea','cup','happy','wink','clap','star','thumb','sleep']);
  let count=0;
  // Normalise to 90 units between pupils. Negative x points to the temple
  // on either side. Stay inside the frames on portraits with glasses.
  const contours={
    cat:'M-48 -25 Q-5 -50 23 -21 Q30 -10 21 16 Q15 28 -13 23 L-37 9Z',
    girl:'M-49 -17 L-19 -32 Q6 -32 24 -15 L24 11 Q15 25 -16 23 L-35 8Z',
    luna:'M-49 -14 L-36 -31 L-24 -34 Q11 -30 25 -12 L23 14 Q10 22 -23 23Z',
    soft:'M-41 -12 Q-7 -42 23 -12 Q28 20 -6 21 Q-32 21 -41 -12Z',
    sharp:'M-38 -13 C-21 -20 -8 -31 23 -8 Q26 19 -2 19 Q-32 20 -38 -13Z',
    large:'M-42 -11 Q-12 -43 21 -18 Q30 21 2 22 Q-31 25 -42 -11Z',
    specs:'M-29 -5 Q-16 -25 10 -16 Q28 -9 21 12 Q12 19 -13 17 Q-25 12 -29 -5Z',
    michelle:'M-34 -10 Q-17 -30 10 -19 Q31 -7 20 13 Q3 26 -20 15Z'
  };
  const hidden=new Set(Festival.hidden.map(f=>f.id));
  const alreadyShut=(id,right)=>cheerfulEyes.has(id)&&
    (id==='noir'?!right:id==='rio'||id==='etoile'?right:true);
  // Noir already winks with the left eye. Keep the other eye open.
  const winkSide=(id,right)=>id==='noir'?!right:!!right;
  function lid(svg,id,side,shift,kind,hair){
    const key='lid-'+(++count);
    const shape=contours[id]||contours[glasses.has(id)?'specs':hidden.has(id)?'large':
      ['leo','kyle','gai','sora','yulios','takuya'].includes(id)?'sharp':'soft'];
    const skin=shades[id]||(hidden.has(id)?'#ffe9de':'#ffebea');
    const g=svg('g',{transform:shift+' scale('+(side?-1:1)+' 1)','data-lid':side?'right':'left'});
    const tone=svg('linearGradient',{id:key,x1:0,x2:0,y1:0,y2:1});
    for(const [offset,color] of [[0,skin],[.28,skin],[.54,'#ffe0da'],[.7,skin],[1,skin]])
      tone.append(svg('stop',{offset,'stop-color':color}));
    const smile=kind==='clap'||kind==='wink';
    const ink=kind==='sad'?'M-24 1 Q-5 12 20 -3 Q1 13 -20 8 L-26 6 L-20 5Z':
      smile?'M-30 1 L-24 2 Q-7 -15 19 -3 L23 3 Q-3 -9 -22 8 L-31 4 L-24 5Z':
      'M-26 -4 C-15 2 4 5 22 -3 Q5 10 -18 4 L-28 5 L-22 2 L-30 -1 L-23 0Z';
    // Fade the seam onto the cheek without erasing the frame of the glasses.
    const specs=glasses.has(id);
    const blush=svg('radialGradient',{id:key+'-blush'});
    for(const [offset,alpha] of [[0,.46],[1,0]])
      blush.append(svg('stop',{offset,'stop-color':'#ff979e','stop-opacity':alpha}));
    g.append(tone,blush,
      svg('path',{d:shape,fill:'url(#'+key+')',stroke:skin,'stroke-width':specs?2:6,
        'stroke-opacity':.32,'stroke-linejoin':'round'}),
      svg('ellipse',{cx:-10,cy:16,rx:specs?16:24,ry:10,fill:'url(#'+blush.id+')'}),
      svg('path',{d:smile?'M-19 -11Q-7 -20 11 -15Q-7 -22 -19 -11':'M-19 -7Q-6 -1 11 -6Q-6 -3 -19 -7',fill:'#cc837f',opacity:.65}),
      svg('path',{d:ink,fill:'#482331',transform:specs?'scale(.84 1)':'scale(1 1)'}));
    if(!specs)g.append(svg('path',{d:'M-18 14l-3 4m10 -4l-3 4m10 -4l-3 4',
      stroke:'#ee939b','stroke-width':1.25,'stroke-linecap':'round',opacity:.75}));
    const mask=window.HairGuards[id];
    const d=Array.isArray(mask?.[0])?mask[hair][0]:mask?.[0];
    if(!d||hidden.has(id))return g;
    const cut=svg('clipPath',{id:key+'-cut'});
    const [,,,,,lx,ly,rx,ry]=marks(id,hair);
    const x=(lx+rx)/2,y=(ly+ry)/2;
    cut.append(svg('path',{d,transform:'translate('+x+' '+y+') scale(1.04) translate('+(-x)+' '+(-y)+')'}));
    const inside=svg('g',{'clip-path':'url(#'+cut.id+')'});
    inside.append(cut,g);
    return inside;
  }
  window.FaceEyes={lid,alreadyShut,winkSide};
  window.applyFaceMood=function(face,id,hair,mood,svg){
    if(!results.has(mood))return;
    const cell=face?.querySelector('clipPath rect')?.closest('g');
    hair=Number(face?.dataset.baseHair??hair);
    const mark=marks(id,hair);
    if(!cell||!mark)return;
    const [x,y,w,h,angle,lx,ly,rx,ry]=mark;
    const key='expression-'+(++count);
    const unit=id==='luna'?1.5:id==='girl'?1.28:(rx-lx)/90;
    const sad=mood==='sad',thinking=mood==='idea',perfect=mood==='cup';
    const paint=svg('g',{'data-expression':mood,'stroke-linecap':'round','stroke-linejoin':'round'});
    const guard=window.HairGuards?.[id];
    const outline=Array.isArray(guard?.[0])?guard[hair][0]:guard?.[0];
    if(outline){
      const clip=svg('clipPath',{id:key});
      clip.append(svg('path',{d:outline}));
      cell.append(clip);
      paint.setAttribute('clip-path','url(#'+key+')');
    }
    // A feathered edge matches the existing blush without a rectangular patch.
    const blend=svg('radialGradient',{id:key+'-skin'});
    const skin=shades[id]||(hidden.has(id)?'#ffe9de':'#ffedeb');
    for(const at of [.75,1])blend.append(svg('stop',{offset:at,'stop-color':skin,'stop-opacity':at===1?0:1}));
    cell.append(blend,paint);
    const patch=(cx,cy,wide,tall)=>paint.append(svg('ellipse',{cx,cy,rx:wide,ry:tall,fill:'url(#'+blend.id+')',transform:'rotate('+angle+' '+cx+' '+cy+')'}));
    const local=(parent,cx,cy,reflect=1)=>{
      const layer=svg('g',{transform:'translate('+cx+' '+cy+') rotate('+angle+') scale('+(reflect*unit)+' '+unit+')'});
      parent.append(layer);
      return layer;
    };
    patch(x,y,w*1.55,Math.max(h*1.5,12*unit));
    const mouth=local(paint,x,y);
    const path=(parent,d,fill,stroke,width)=>parent.append(svg('path',{d,fill,stroke,'stroke-width':width}));
    if(mood==='sleep'){
      path(mouth,'M-9 0Q0 5 9 0','none','#883f50',3);
    }else if(sad){
      path(mouth,'M-17 6 Q-2 -10 17 6','none','#7c354a',4.8);
    }else if(thinking){
      path(mouth,'M-12 1 Q-5 -7 5 -4 Q13 -3 12 3 Q8 7 -8 6 Q-13 6 -12 1Z','#e9949f','#8c4252',3);
    }else if(mood==='thumb'){
      path(mouth,'M-16 -3 Q-1 12 16 -3','none','#953c4a',4);
    }else{
      const open=perfect?1.14:mood==='clap'?0.97:0.83;
      const smile=svg('g',{transform:'scale('+open+')'});
      mouth.append(smile);
      path(smile,'M-21 -10 Q0 -4 21 -10 C18 22 -18 22 -21 -10Z','#9a384f','#792b44',3.5);
      path(smile,'M-14 4 Q0 -2 14 4 C6 16 -6 16 -14 4Z','#fb8994','none',0);
    }
    const eyes=[[lx,ly,1],[rx,ry,-1]];
    for(const [cx,cy,side] of eyes){
      const right=side===-1;
      const shut=mood==='sleep'||sad||mood==='clap'||(mood==='wink'&&winkSide(id,right));
      if(!shut)continue;
      // A result expression can replace a blinking, customised eye.
      const which=right?'right':'left';
      cell.querySelector('.hl-blink [data-lid="'+which+'"]')?.remove();
      cell.querySelector('[data-eye="'+which+'"]')?.remove();
      if(alreadyShut(id,right))continue;
      const shift='translate('+cx+' '+cy+') rotate('+angle+') scale('+((rx-lx)/90)+')';
      cell.append(lid(svg,id,right,shift,mood,hair));
    }
    // Tears and glints may cross a side lock, but never recolour the hair itself.
    if(!sad&&!perfect&&mood!=='star')return;
    const accents=svg('g');
    cell.append(accents);
    if(sad){
      for(const [cx,cy,side] of eyes){
        const drop=local(accents,cx,cy,side);
        path(drop,'M-17 5 C-20 13 -34 19 -28 29 Q-21 37 -14 29 C-9 22 -17 13 -17 5Z','#87d9f9','#3886ac',2);
        drop.append(svg('ellipse',{cx:-23,cy:23,rx:2.8,ry:4,fill:'white'}));
      }
    }else{
      for(const [cx,cy,side] of eyes){
        const glint=local(accents,cx,cy,side);
        path(glint,'M-45 -26 Q-42 -9 -30 -8 Q-43 -5 -45 11 Q-48 -5 -60 -8 Q-48 -10 -45 -26Z','#fff488','#d77e1e',2.5);
      }
    }
  };
})();
