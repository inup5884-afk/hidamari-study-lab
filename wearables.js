// Coordinates are local to the costume sprite, including for printed portraits.
(() => {
  // Each inline SVG carries its own paint so exported portraits work on their own.
  let paintId=0;
  function satin(g,svg,colors){
    const id='wear-shade-'+(++paintId);
    const grad=svg('linearGradient',{id,x1:'25%',y1:'0%',x2:'39%',y2:'100%'});
    colors.forEach((color,i)=>grad.append(svg('stop',{offset:i/(colors.length-1),'stop-color':color})));
    g.append(grad);
    return 'url(#'+id+')';
  }
  function shape(svg,d,fill,stroke='none',width=0,opacity=1){
    return svg('path',{d,fill,stroke,'stroke-width':width,'stroke-linejoin':'round','stroke-linecap':'round',opacity});
  }
  function bow(g,svg,fill,edge='#9f3458'){
    const pearl=Boolean(fill);
    const fabric=satin(g,svg,[pearl?'#fff6fa':'#ffb1c7',fill||'#f47ca2',pearl?'#e89fc4':'#d74776']);
    const ends='M-9 0Q-14 21 -32 42L-17 36 -10 44Q-3 32 0 13Q5 34 14 44L19 35 34 38Q18 19 9 0Z';
    const loops='M0 -5C-32 -26 -52 -34 -49 1S-31 25 0 6C36 28 52 31 50 -3S31 -26 0 -5Z';
    const shadow=shape(svg,ends+' '+loops,'#391730','#391730',4,.25);
    shadow.setAttribute('transform','translate(1 3)');
    g.append(shadow,
      shape(svg,ends,fabric,edge,2.5),
      shape(svg,'M-26 21L-13 11 -9 25 -4 18 9 20 15 27 24 22 11 3 -13 5Z',edge,'none',0,.45),
      shape(svg,loops,fabric,edge,2.6),
      shape(svg,'M-8 -1Q-29 -12 -40 -4Q-24 -5 -15 2L-35 12Q-24 13 -8 6ZM8 -1Q32 -12 41 -2Q25 -5 15 2L37 12Q23 13 8 6Z',edge,'none',0,.47),
      shape(svg,'M-44 7Q-41 23 -18 13M45 7Q42 21 20 14','none','#ffe9e4',2,.7),
      shape(svg,'M-43 -11Q-38 -19 -20 -9M42 -12Q35 -18 18 -8','none','#fff8ef',3.6,.96),
      svg('rect',{x:-10,y:-11,width:20,height:24,rx:7,fill:'#ffda94',stroke:edge,'stroke-width':2.5}),
      shape(svg,'M-7 2V-4Q-7 -10 1 -8L7 -7Q6 6 -7 5Z','#fff4c8'),
      shape(svg,'M-4 -4L-3 -5','none','#fff',3.4));
  }
  function star(g,svg,patch=true){
    const edge='M0 -37 11 -13 39 -10 19 10 24 38 0 25 -24 38 -19 10 -39 -10 -11 -13Z';
    const gold=satin(g,svg,['#fff7bf','#ffcb4f','#ee942f']);
    if(patch){
      const shadow=shape(svg,edge,'#482841','#482841',7,.39);
      shadow.setAttribute('transform','translate(0 4)');
      g.append(shadow);
    }
    g.append(
      shape(svg,edge,gold,'#fff3cf',5),
      shape(svg,'M0 4L0 -34 10 -12ZM0 4L36 -9 18 9ZM0 4L22 35 0 23ZM0 4L-22 35 -17 9Z','#c76526','none',0,.37),
      shape(svg,'M0 4L-36 -9 -10 -12ZM0 4L17 9 22 35ZM0 4L-1 23 -22 35Z','#fff1ae','none',0,.58),
      shape(svg,'M-21 -6L-7 -8 0 -22','none','#fffef1',3.4));
  }
  // Emblem, sleeve trim and pocket seams track the elbows and knees.
  const trims={
    girl:{
      stand:[[313,150,1],[[244,152,-25],[385,152,25]],[[261,367,5],[366,367,-5]]],
      wave:[[278,135,1],[[181,173,-35],[411,144,32]],[[219,337,-6],[316,334,35]]],
      sit:[[448,173,1.24],[[319,217,-20],[577,217,20]],[[373,443,10],[523,443,-10]]],
      read:[[448,164,1.2],[[306,227,-20],[604,227,20]],[[370,443,10],[526,443,-10]]]
    },
    boy:{
      stand:[[320,162,1],[[188,192,23],[448,192,-23]]],
      wave:[[311,159,1],[[179,187,23],[456,189,20,.82]]],
      sit:[[320,142,.9],[[209,174,29,.86],[431,174,-29,.86]]],
      read:[[311,119,.84],[[182,192,27,.57],[441,192,-27,.57]]]
    }
  };
  function trim(view,local,girl,pose,svg){
    const group=svg('g',{transform:local,'data-trim':girl?'bow':'star','stroke-linejoin':'round'});
    const [[x,y,z],sleeves,pockets]=trims[girl?'girl':'boy'][pose];
    const mark=svg('g',{transform:'translate('+x+' '+y+') scale('+z+')'});
    if(girl)bow(mark,svg,'#ffdbec','#895579');else star(mark,svg);
    group.append(mark);
    for(const [x,y,a,size=1] of sleeves){
      const sleeve=svg('g',{transform:'translate('+x+' '+y+') rotate('+a+') scale('+(girl?z*.42:size)+')'});
      if(girl)bow(sleeve,svg,'#ffd9eb','#86506c');
      else sleeve.append(
        shape(svg,'M-10 -30V31M6 -30V31','none','#193237',10,.75),
        shape(svg,'M-10 -31V29M6 -31V29','none','#87f2e0',6.5),
        shape(svg,'M-11 -29V12M5 -29V12','none','#e0ffef',1.8,.85));
      group.append(sleeve);
    }
    for(const [x,y,a] of pockets||[]){
      const pocket=svg('g',{transform:'translate('+x+' '+y+') rotate('+a+') scale('+(z*.87)+')'});
      pocket.append(svg('path',{d:'M-21 0 H21 V38 L0 45 -21 38Z',stroke:'#ffdded','stroke-width':2.5,fill:'#402537','fill-opacity':.22}),
        svg('path',{d:'M-22 0H22V10L0 17 -22 10Z',fill:'#ffd9ea',stroke:'#71455c','stroke-width':2}),
        shape(svg,'M-17 15V34L0 40L17 34V15','none','#ffcde6',1.6,.67),
        svg('circle',{cy:9,r:3.6,fill:'#ffdd92',stroke:'#754561','stroke-width':1.6}));
      group.append(pocket);
    }
    view.append(group);
  }
  function ornament(g,key,svg){
    if(key==='ribbon')bow(g,svg);
    if(key==='scarf'){
      const wool=satin(g,svg,['#f97273','#e04451','#ae2946']);
      const neck='M-65 -7Q-61 -20 -43 -14Q-5 -3 44 -13Q64 -19 66 -2L64 13Q54 25 11 26Q-28 26 -56 18Q-69 15 -65 -7Z';
      const end='M8 7Q5 32 25 64L47 54Q30 26 32 5Z';
      const shadow=shape(svg,end+' '+neck,'#33142c','#33142c',3,.35);
      shadow.setAttribute('transform','translate(1 4)');
      g.append(shadow,
        shape(svg,end,'#cd3947','#862437',2.5),
        shape(svg,'M10 20Q12 36 24 58Q18 40 18 31Q22 26 33 27L30 13Z','#8a1632','none',0,.72),
        shape(svg,'M20 51L39 43 M23 57L42 49','none','#ffda99',2.7),
        shape(svg,'M26 65L28 69M32 63L34 67M38 60L40 64M44 57L46 61','none','#ad3047',3.2),
        shape(svg,neck,wool,'#852735',2.7),
        shape(svg,'M-60 -6Q-37 3 -3 0Q-26 -3 -44 -10Q-58 -15 -60 -6M11 3Q47 2 60 -6Q59 -12 46 -9Z','#ff9e95','none',0,.73),
        shape(svg,'M-52 5Q2 15 61 -1Q47 10 -4 11Q-32 10 -52 5Z','#952037','none',0,.72),
        shape(svg,'M-57 10Q-14 25 57 10','none','#ffe3b6',2.6),
        shape(svg,'M-55 4Q-19 16 47 7','none','#ff9281',1.9),
        shape(svg,'M-52 -8Q-41 -5 -32 -4M41 -6L51 -8','none','#ffd6bb',2.4,.75));
    }
    if(key==='flower'){
      const petals=satin(g,svg,['#ffe6e8','#ff98b5','#d3537d']);
      for(let i=0;i<5;i++){
        const petal=svg('g',{transform:'rotate('+72*i+')'});
        petal.append(shape(svg,'M0 -5C-25 -12 -21 -47 -6 -43L0 -40Q8 -49 15 -37Q24 -18 0 -5Z',petals,'#92334f',2.4),
          shape(svg,'M-4 -10L-7 -28 0 -16 7 -24 4 -10Z','#bc4167','none',0,.57));
        g.append(petal);
      }
      g.append(svg('circle',{r:14,fill:'#ffdb72',stroke:'#ae554f','stroke-width':3}),
        svg('circle',{cx:-4,cy:-4,r:4,fill:'#fff8d2'}));
    }
    if(key==='star-badge'){
      const navy=satin(g,svg,['#6684b7','#345085','#1c2b55']);
      g.append(svg('circle',{cy:4,r:49,fill:'#30182e',opacity:.4}),
        svg('circle',{r:48,fill:navy,stroke:'#ffce68','stroke-width':6}),
        shape(svg,'M-46 -8A47 47 0 0 1 14 -45','none','#fff6d5',3.5));
      star(g,svg,false);
    }
    if(key==='none')g.append(svg('circle',{r:37,fill:'none',stroke:'#73939d','stroke-width':7}),svg('path',{d:'M-26 -26L26 26',stroke:'#73939d','stroke-width':7}));
  }
  function icon(key,svg){
    const el=svg('svg',{viewBox:'-83 -53 166 132','aria-hidden':'true'});
    ornament(el,key,svg);return el;
  }
  function equip(view,face,key,id,anchor,scale,girl,pose,svg){
    const g=svg('g',{'data-accessory':key,'stroke-linejoin':'round'});
    ornament(g,key,svg);
    if(key==='ribbon'||key==='flower'){
      const side=['luna','leo','iris','ryu','sora','fiona','shion','yulios','rio'].includes(id)?1:-1;
      g.setAttribute('transform','translate('+(260+side*89)+' 136) rotate('+(side*13)+') scale(.92)');
      face.append(g);
      return;
    }
    const chair=girl&&(pose==='read'||pose==='sit');
    const scarf=key==='scarf';
    const offset=scarf?0:(girl?-1:1)*(chair?89:girl?55:73);
    const drop=scarf?(chair?52:girl?39:47):(chair?112:girl?86:92);
    const z=scarf?(chair?1.48:girl ? .94 : 1.21):(chair ? .65 : girl ? .47 : .54);
    g.setAttribute('transform','translate('+(260+offset*scale)+' '+(anchor+drop*scale)+') scale('+(scale*z)+')');
    view.insertBefore(g,face);
  }
  window.Wearables={trim,equip,icon};
})();
