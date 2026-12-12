(() => {
  'use strict';
  // Pixel bounds on the 1536 x 1024 sheets, excluding the transparent gutters.
  // A single crop works in the room, album, shop and flower progress panel.
  const crops={
    hidamari:  ['hidamari',0,20,2172,694,2172,724],
    cardboard: ['furniture',102,40,425,274],
    plant:     ['furniture',622,3,894,274],
    'food-bowl':['furniture',1128,89,1348,231],
    bookshelf: ['furniture',107,306,418,643],
    lamp:      ['furniture',663,287,840,640],
    sofa:      ['furniture',1022,305,1496,638],
    goldfish:  ['furniture',135,680,391,1019],
    tower:     ['furniture',588,644,891,1018],
    chandelier:['furniture',1077,648,1417,1002],
    picnic:    ['shop',  18, 65, 495,252],
    blossom:   ['shop', 527, 68,1008,254],
    starlight: ['shop',1033, 68,1524,257],
    calico:    ['shop',  72,310, 438,711],
    bunny:     ['shop', 611,261, 940,711],
    teddy:     ['shop',1094,310,1450,716],
    mint:      ['shop',   8,755, 504,999],
    peach:     ['shop', 515,750,1011,1003],
    midnight:  ['shop',1021,751,1530,1001],
    trophy:    ['props', 60, 84, 479,516],
    clock:     ['props',586, 39, 927,525],
    picture:   ['props',1078,70,1456,500],
    zabuton:   ['props', 18,598, 513,971],
    yarn:      ['props',564,609, 943,920],
    'makeover-10':['props',970,630,1528,918]
  };
  // Register the six stages on the base of the pot, not the top of the flower.
  [273,766,1262,273,766,1262].forEach((cx,i)=>{
    const base=i<3?425:970;
    crops['plant-'+i]=['plant',cx-218,Math.max(base-520,i<3?0:438),cx+218,base];
  });
  let serial=0;
  function svg(tag,attrs={}){
    const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
    return node;
  }
  function sprite(key,x,y,w,h,shadow='wall'){
    const [sheet,left,top,right,bottom,sourceWidth=1536,sourceHeight=1024]=crops[key];
    const id='room-art-'+(++serial);
    const group=svg('g',{'pointer-events':'none',transform:'translate('+x+' '+y+')'});
    const defs=svg('defs');
    const clip=svg('clipPath',{id});
    clip.append(svg('rect',{width:w,height:h}));
    defs.append(clip);
    group.append(defs);
    // Clip before shading so neighbouring objects can never cast a shadow.
    const sx=w/(right-left),sy=h/(bottom-top);
    const art=svg('g',{'clip-path':'url(#'+id+')'});
    art.append(svg('image',{href:'home/room-'+sheet+'.webp',preserveAspectRatio:'none',
      x:-left*sx,y:-top*sy,width:sourceWidth*sx,height:sourceHeight*sy}));
    const layer=svg('g');
    if(sheet==='shop'||shadow==='wall'||shadow==='rug'){
      const filter=svg('filter',{id:id+'-light',filterUnits:'userSpaceOnUse',
        x:-20,y:-20,width:w+40,height:h+40,'color-interpolation-filters':'sRGB'});
      if(sheet==='shop'){
        // Preserve soft edges but suppress the faint coloured haze in the gutters.
        const alpha=svg('feComponentTransfer');
        alpha.append(svg('feFuncA',{type:'linear',slope:1.45,intercept:-.41}));
        filter.append(alpha);
      }
      if(shadow==='wall'||shadow==='rug'){
        filter.append(svg('feDropShadow',{dx:3,dy:5,stdDeviation:3,
          'flood-color':'#53250e','flood-opacity':shadow==='rug' ? .35 : .24}));
      }
      defs.append(filter);
      layer.setAttribute('filter','url(#'+id+'-light)');
    }
    if(shadow==='floor'||shadow==='pot'){
      const shade=svg('radialGradient',{id:id+'-shade'});
      for(const [offset,a] of [[0,.5],[.48,.3],[1,0]]){
        shade.append(svg('stop',{offset,'stop-color':'#532306','stop-opacity':a}));
      }
      defs.append(shade);
      group.append(svg('ellipse',{cx:w*.53,cy:h*.967,rx:w*(shadow==='pot' ? .4 : .61),
        ry:Math.min(w*.13,18),fill:'url(#'+id+'-shade)'}));
    }
    layer.append(art);
    group.append(layer);
    return group;
  }
  window.RoomArt=Object.freeze({sprite});
})();
