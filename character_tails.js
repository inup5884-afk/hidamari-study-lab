// Native tail contours from the pose atlases. The art supplies the fur, shadows
// and transparent edge. Only the coat colours and the placement of rings vary.
(() => {
  'use strict';
  // Base, tip and optional rings. These stay with the character when dyeing hair.
  const coats={
    cat:     ['#f9eff0','#fff9f6'],
    girl:    ['#f9e1e9','#fff3f1'],
    luna:    ['#f9994e','#fff1d6',true],
    iris:    ['#cfb7e9','#fff3fa'],
    michelle:['#ffd1e1','#fff0f2'],
    rio:     ['#a897b4','#faeaf5',true],
    celine:  ['#ffdeba','#fff3db'],
    noir:    ['#502a4c','#d780ad',true],
    shion:   ['#50415f','#d8c7e7'],
    etoile:  ['#ff9bc1','#ffdfed'],
    fiona:   ['#d0d4b3','#fff4e3'],
    arca:    ['#ad90cd','#f8eaf9',true],
    leo:     ['#ed772a','#ffe9c0',true],
    kyle:    ['#c3bde0','#f6f1ff'],
    yuto:    ['#594453','#95818c'],
    haru:    ['#f9bb89','#ffefde'],
    ryu:     ['#403455','#897499'],
    aqua:    ['#b095d8','#f8f3ff',true],
    gai:     ['#b63448','#682034'],
    sora:    ['#c6d7ff','#f8fbff'],
    ren:     ['#898763','#dcd0aa'],
    takuya:  ['#242336','#74738c'],
    yulios:  ['#634464','#ead6e7']
  };
  for(const f of window.Festival?.hidden||[])coats[f.id]=[f.tone,'#fff2e9'];
  // Leave the image alpha to trace the outside. Trace the inside precisely
  // where the tail meets the sleeve, hands, trousers, stool or cushion.
  const standing={
    box:[14,267,200,193],
    edge:'M14 267H124L139 353L175 361L202 335L203 349L208 355L200 403L195 415L165 440L145 460H14Z',
    tip:'M14 267H125V358Q91 322 22 339Z',
    rings:'M14 364Q69 346 116 374L123 391Q70 395 27 415Z M83 459Q89 417 132 380L153 375Q121 417 141 460Z'
  };
  const sitting={
    box:[24,805,138,216],
    edge:'M24 805H162V855L127 899L123 943L159 965Q143 978 148 1002L143 1013Q120 1014 92 1001L24 964Z',
    tip:'M24 805H162V893Q119 852 24 849Z',
    rings:'M24 881Q65 876 117 903L113 930Q67 907 24 927Z M37 976Q81 943 123 946L134 961Q109 965 93 1011Z'
  };
  const folded={
    box:[389,209,131,172],
    edge:'M425 209H520V381H399L403 359L404 301L426 299Z',
    tip:'M425 209H520V261Q477 240 428 272Z',
    rings:'M452 282Q486 263 520 279V313Q483 296 445 300Z M442 307Q473 304 494 342L459 372Q460 338 425 314Z'
  };
  const waving={
    box:[968,197,187,173],
    edge:'M1070 197H1155V370H968L984 305L991 305L993 282L1022 277L1064 253Z',
    tip:'M1055 197H1155V250Q1102 226 1058 263Z',
    rings:'M1084 269Q1122 247 1155 269V305Q1125 284 1072 291Z M1057 299Q1100 300 1115 346L1077 365Q1078 325 1037 303Z'
  };
  const chair={
    box:[70,377,220,192],
    edge:'M70 377H221L217 425L265 427L281 463Q227 481 214 511L199 539Q172 561 135 555L70 532Z',
    tip:'M129 377H217V450H168Q155 408 129 377Z',
    rings:'M77 442Q102 428 160 458L152 479Q107 456 77 491Z M88 524Q139 525 149 490L170 493Q169 531 137 565Z M190 481Q219 504 216 529L244 491Q231 461 216 454Z'
  };
  const atlases={
    'pose-bodies':{stand:[standing],wave:[standing,620],sit:[sitting],read:[sitting,617,2]},
    'pose-girls':{stand:[folded],wave:[waving]},
    seated:{sit:[chair],read:[chair,887]}
  };

  // Preserve the central highlights and near-black strokes of the original fur.
  function tint(svg,key,hex,[x,y,width,height]){
    const filter=svg('filter',{id:key,x,y,width,height,filterUnits:'userSpaceOnUse','color-interpolation-filters':'sRGB'});
    const gray='.3 .59 .11 0 0 ';
    filter.append(svg('feColorMatrix',{values:gray.repeat(3)+'0 0 0 1 0'}));
    const transfer=svg('feComponentTransfer');
    for(const [index,channel] of ['R','G','B'].entries()){
      const value=parseInt(hex.slice(1+index*2,3+index*2),16)/255;
      const ramp=[0,.1,.2,.3,.4,.5,.6,.7,.83,.93].map(percent=>percent*value);
      ramp.push(value+(1-value)*.24);
      transfer.append(svg('feFunc'+channel,{type:'table',tableValues:ramp.join(' ')}));
    }
    filter.append(transfer);
    return filter;
  }

  window.paintCharacterTail=function(view,id,pose,large,outfit,svg,furSet){
    const source=view.querySelector('g[id^="garment-"] image');
    const file=source?.getAttribute('href')?.split('/').pop().split('.')[0];
    const cell=atlases[file]?.[pose];
    if(!source||!cell||!coats[id])return;
    const [shape,dx=0,dy=0]=cell;
    if(furSet){
      Salon.hideTail(source,shape.edge,dx,dy,svg);
      return;
    }
    const [base,accent,striped]=coats[id];
    const sprite=source.parentNode;
    const key='tail-'+sprite.parentNode.id;
    source.id=key+'-art';
    // Inherit the exact wardrobe/portrait transform, with the mask origin at
    // the matching pose, so switching resolution cannot shift the markings.
    const layer=svg('g',{'data-tail':id,transform:sprite.getAttribute('transform')+' translate('+dx+' '+dy+')'});
    const contour=svg('clipPath',{id:key+'-edge'});
    const marks=svg('clipPath',{id:key+'-pattern'});
    contour.append(svg('path',{d:shape.edge}));
    marks.append(svg('path',{d:shape.tip}));
    if(striped)marks.append(svg('path',{d:shape.rings}));
    const fur=svg('g',{'clip-path':'url(#'+contour.id+')'});
    const pattern=svg('g',{'clip-path':'url(#'+marks.id+')'});
    for(const [suffix,color,parent] of [['-base',base,fur],['-accent',accent,pattern]]){
      const dye=tint(svg,key+suffix,color,shape.box);
      const pass=svg('g',{filter:'url(#'+dye.id+')'});
      pass.append(svg('use',{href:'#'+source.id,transform:'translate('+(-dx)+' '+(-dy)+')'}));
      layer.append(dye);
      parent.append(pass);
    }
    fur.append(pattern);
    layer.append(contour,marks,fur);
    sprite.parentNode.append(layer);
  };
})();
