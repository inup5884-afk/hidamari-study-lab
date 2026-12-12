// Coordinates are local to the costume sprite, including for printed portraits.
(() => {
  const raspberry='#9f3458';
  function bow(g,svg,fill='#f47ca2',edge=raspberry){
    g.append(svg('path',{d:'M-10 0L-32 42 -16 36 -10 44 0 13 14 44 19 35 34 38 9 0Z',fill,stroke:edge,'stroke-width':3}),
      svg('path',{d:'M0 -5 C-38 -31 -54 -31 -49 1 S-31 26 0 6 C36 28 52 31 50 -3 S31 -26 0 -5Z',fill,stroke:edge,'stroke-width':3}),
      svg('path',{d:'M-42 -12 Q-38 -18 -15 -6 M42 -12 Q38 -18 15 -6',fill:'none',stroke:'#fff7dc','stroke-width':4,'stroke-linecap':'round'}),
      svg('rect',{x:-10,y:-11,width:20,height:24,rx:7,fill:'#ffedb7',stroke:edge,'stroke-width':3}));
  }
  function star(g,svg){
    g.append(svg('path',{d:'M0 -37 11 -13 39 -10 19 10 24 38 0 25 -24 38 -19 10 -39 -10 -11 -13Z',fill:'#ffcb4f',stroke:'#fff3cf','stroke-width':5}),
      svg('path',{d:'M-21 -5L-6 -7 0 -20',fill:'none',stroke:'#fffde5','stroke-width':4,'stroke-linecap':'round'}));
  }
  // Emblem, sleeve trim and pocket seams track the elbows and knees.
  const trims={
    girl:{
      stand:[[313,150,1],[[244,152,-25],[385,152,25]],[[261,367,5],[366,367,-5]]],
      wave:[[278,135,1],[[181,173,-35],[411,144,32]],[[225,350,-6],[326,333,35]]],
      sit:[[448,173,1.24],[[319,217,-20],[577,217,20]],[[368,454,10],[528,454,-10]]],
      read:[[448,164,1.2],[[306,227,-20],[590,227,20]],[[349,462,10],[551,462,-10]]]
    },
    boy:{
      stand:[[320,162,1],[[188,192,23],[448,192,-23]]],
      wave:[[311,159,1],[[179,187,23],[462,186,20]]],
      sit:[[320,142,.9],[[203,174,32],[437,174,-32]]],
      read:[[311,106,.84],[[179,172,23],[444,172,-23]]]
    }
  };
  function trim(view,local,girl,pose,svg){
    const group=svg('g',{transform:local,'data-trim':girl?'bow':'star','stroke-linejoin':'round'});
    const [[x,y,z],sleeves,pockets]=trims[girl?'girl':'boy'][pose];
    const mark=svg('g',{transform:'translate('+x+' '+y+') scale('+z+')'});
    if(girl)bow(mark,svg,'#ffdbec','#895579');else star(mark,svg);
    group.append(mark);
    for(const [x,y,a] of sleeves){
      const sleeve=svg('g',{transform:'translate('+x+' '+y+') rotate('+a+') scale('+(girl?z*.42:1)+')'});
      if(girl)bow(sleeve,svg,'#ffd9eb','#86506c');
      else sleeve.append(svg('path',{d:'M-10 -31V31M6 -31V31',stroke:'#87f2e0','stroke-width':7,'stroke-linecap':'round'}));
      group.append(sleeve);
    }
    for(const [x,y,a] of pockets||[]){
      const pocket=svg('g',{transform:'translate('+x+' '+y+') rotate('+a+') scale('+(z*.87)+')'});
      pocket.append(svg('path',{d:'M-21 0 H21 V38 L0 45 -21 38Z',stroke:'#ffdded','stroke-width':2.5,fill:'#402537','fill-opacity':.22}),
        svg('path',{d:'M-22 0H22V10L0 17 -22 10Z',fill:'#ffd9ea',stroke:'#71455c','stroke-width':2}));
      group.append(pocket);
    }
    view.append(group);
  }
  function ornament(g,key,svg){
    if(key==='ribbon')bow(g,svg);
    if(key==='scarf'){
      g.append(svg('path',{d:'M8 7Q3 34 22 68L47 56Q28 19 32 5Z',fill:'#cd3947',stroke:'#862437','stroke-width':3}),
        svg('path',{d:'M15 55L40 44 M18 61L43 50',stroke:'#ffda99','stroke-width':3}),
        svg('path',{d:'M-65 -9Q-57 -23 -40 -14Q0 -5 44 -14Q64 -22 66 -2L64 15Q42 36 -54 21Q-72 17 -65 -9Z',fill:'#e04451',stroke:'#852735','stroke-width':3}),
        svg('path',{d:'M-59 0Q-7 15 60 0',fill:'none',stroke:'#ff9281','stroke-width':5}),
        svg('path',{d:'M-55 11Q-3 21 58 9',fill:'none',stroke:'#ffe3b6','stroke-width':3}));
    }
    if(key==='flower'){
      for(let i=0;i<5;i++)g.append(svg('ellipse',{transform:'rotate('+72*i+')',cy:-22,cx:0,rx:16,ry:21,fill:'#ff98b5',stroke:'#92334f','stroke-width':3}));
      g.append(svg('circle',{r:14,fill:'#ffdb72',stroke:'#ae554f','stroke-width':3}));
    }
    if(key==='star-badge'){
      g.append(svg('circle',{r:48,fill:'#345085',stroke:'#ffce68','stroke-width':6}));star(g,svg);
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
