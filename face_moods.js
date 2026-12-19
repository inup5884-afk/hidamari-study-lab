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
  const shades={cat:'#fff4f2',girl:'#fff0f0',luna:'#ffe7e4',takuya:'#ffe4da'};
  const glasses=new Set(['michelle','yuto','ren','aqua']);
  // These base sprites have a wink or closed, smiling eyes.
  const cheerfulEyes=new Set(['rio','noir','etoile','fiona','aqua','haru']);
  const results=new Set(['sad','idea','cup','happy','wink','clap','star','thumb']);
  let count=0;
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
    const skin=shades[id]||'#ffedeb';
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
    if(sad){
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
      const shut=sad||mood==='clap'||(thinking&&cheerfulEyes.has(id))||
        (mood==='wink'&&!cheerfulEyes.has(id)&&side===-1);
      if(!shut)continue;
      const specs=glasses.has(id);
      patch(cx,cy,(specs?28:50)*unit,(specs?19:38)*unit);
      const eye=local(paint,cx,cy,side);
      if(sad){
        path(eye,'M-22 1 Q-4 14 18 -2 Q1 20 -22 1Z','#502639','#502639',3);
        path(eye,'M-12 -10 Q0 -10 11 -18','none','#99505e',3.5);
      }else if(thinking){
        path(eye,'M-18 2 Q-2 6 17 0','none','#582c3d',5);
        path(eye,side<0?'M-13 -13 Q-5 -18 11 -14':'M-13 -10 Q3 -9 11 -15','none','#954650',3);
      }else{
        path(eye,'M-22 4 Q-1 -20 18 2 Q0 -11 -22 4Z','#502639','#502639',4);
      }
      if(!specs){
        for(const bx of [-14,-7,0])path(eye,'M'+bx+' 17 l-3 5','none','#f8b2b4',2);
      }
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
