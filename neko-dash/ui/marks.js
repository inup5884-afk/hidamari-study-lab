(function (global) {
  'use strict';
  const { JUMP, FISH, STAR, isMilestone } = HidamariScatter;
  const STAMPS = ['', 'stamp_perfect', 'stamp_good', 'stamp_miss', 'stamp_jump'];
  const FX = ['fx_paw_burst', 'fx_fish_confetti', 'fx_star_confetti', 'fx_sparkle'];
  const SPECIAL = ['', 'note_jump', 'note_fish', 'note_bell', 'note_star'];
  const OPACITY = Array(256).fill(null);
  for (let i=0;i<OPACITY.length;i++) OPACITY[i]=i/255;
  const BOUNCE=Int16Array.from({length:150},(_,i)=>Math.round(1024*(1+Math.sin(i/8)*Math.exp(-i/20)*.17)));
  const DRIFT=Int8Array.from({length:76},(_,i)=>Math.round(Math.sin(i*Math.PI/38)*4));

  async function load() {
    const response = await fetch('art/marks_atlas.json');
    if (!response.ok) throw Error('marks atlas index');
    const rects = await response.json();
    const image = new Image();
    image.src = 'art/marks_atlas.png';
    await image.decode();
    return {rects, image};
  }

  // Soft toy motifs, baked once at 2x. The outline follows the object.
  function toyAtlas(){
    const forms=[
      ['#ffadc3','#e74c7b','M24 48C31 46 35 34 41 32Q50 28 59 38C68 46 76 48 74 61C71 80 56 73 46 71C35 70 26 83 18 68Q11 56 24 48Z'],
      ['#82efff','#2083cb','M24 36Q47 10 76 32L86 42Q89 46 85 50Q55 84 24 56L9 66Q4 68 6 58L9 46L6 33Q4 24 12 28Z'],
      ['#fff38e','#f49a24','M40 10Q46 0 52 10L61 28L81 31Q91 34 84 42L69 56L72 77Q73 86 64 82L46 72L27 82Q18 86 20 76L23 56L8 41Q2 34 11 31L32 28Z'],
      ['#ff9a9e','#eb3852','M46 81C31 69 7 51 7 31C7 10 32 5 46 23C60 5 85 10 85 31C85 51 61 69 46 81Z'],
      ['#ffdf69','#ef8626','M20 43Q20 22 39 19Q36 7 46 7Q56 7 53 19Q72 22 72 43L81 59Q86 68 76 68H16Q6 68 11 59Z'],
      ['#e7c4ff','#9559dd','M46 6C57 6 62 15 62 22C81 15 93 40 77 48C93 63 75 81 61 72C55 91 32 91 30 72C11 80 0 60 15 48C-1 34 13 16 30 22Q30 6 46 6Z'],
      ['#8af5bf','#19a887','M11 46A35 35 0 1 0 81 46A35 35 0 1 0 11 46Z'],
      ['#ffc18d','#ea7240','M12 45L13 17Q14 6 24 12L37 21Q46 19 55 21L68 12Q79 6 79 18L80 45C91 90 1 90 12 45Z']
    ];
    forms.push(['#fff997','#f38900',forms[1][2]]);
    return forms.map(([hi,lo,d],i)=>{
      const c=document.createElement('canvas');c.width=c.height=184;
      const a=c.getContext('2d');a.scale(2,2);a.lineCap=a.lineJoin='round';
      const p=new Path2D(d);
      function oval(x,y,r,h,fill,angle=0,path=null){
        const o=path||new Path2D();o.moveTo(x+r*Math.cos(angle),y+r*Math.sin(angle));o.ellipse(x,y,r,h,angle,0,Math.PI*2);
        if(!path){a.fillStyle=fill;a.fill(o)}
      }
      if(!i)for(const [x,y,z] of [[14,33,-.45],[34,18,-.16],[56,18,.16],[77,33,.45]])oval(x,y,7.6,10,hi,z,p);
      if(i===4)oval(46,71,10,10,lo,0,p);
      function line(path,col,w){a.strokeStyle=col;a.lineWidth=w;a.stroke(typeof path==='string'?new Path2D(path):path)}
      a.save();a.translate(0,2);line(p,'#77412499',9);a.restore();line(p,'#fffdf0',8);
      const grad=a.createLinearGradient(0,14,16,78);grad.addColorStop(0,hi);grad.addColorStop(1,lo);
      a.fillStyle=grad;a.fill(p);line(p,lo,2);
      a.save();a.clip(p);a.setLineDash([2,5]);line(p,'#fff6dbaa',7);a.restore();
      const ink='#693630';
      if(i===8){line('M54 25Q41 45 55 65','#dd7915',3);line('M32 37L38 46L32 55M39 37L45 46L39 55','#fff8b0',3);oval(67,41,5,5,ink);oval(68,40,2,2,'white');line('M42 26L35 9L47 15L54 5L59 16L73 10L66 26Z','#fff6bd',4);a.fillStyle='#ffb111';a.fill(new Path2D('M42 26L35 9L47 15L54 5L59 16L73 10L66 26Z'))}
      if(i===1){line('M54 25Q41 45 55 65','#197799',3);line('M35 40L27 46L35 51','#c2faff',3);oval(67,41,5,5,ink);oval(68,40,1.9,1.9,'white')}
      if(i===2||i===3||i===5||i===7){
        if(i===5)oval(46,46,18,18,'#ffe98a');
        for(const x of [36,56])oval(x,44,3,4,ink);
        line(i===7?'M38 54Q41 59 46 54Q51 59 54 54':'M42 52Q46 57 50 52',ink,2.7);
        if(i===7){oval(46,50,3,2,'#a14c49');for(const x of [24,68])oval(x,53,6,3,'#ff9291')}
      }
      if(i===4){line('M18 56H74','#fff2a3',5);line('M28 42Q28 30 36 29','#fffee9',4)}
      if(i===6){
        a.save();a.clip(p);
        for(let j=-2;j<=2;j++){a.save();a.translate(0,j*9);line('M0 14Q62 28 66 85','#12795f',6);line('M0 12Q62 26 66 83','#b5ffdf',3);a.restore()}
        line('M18 75Q40 26 78 25M27 81Q48 38 83 35M37 87Q54 50 86 45','#d2ffeb',5);a.restore()
      }
      if(i===0||i===3)oval(i?24:30,i?26:55,6,3,'#fff9',-.7);
      return c
    })
  }

  // Move one or two thumb positions per beat, with a different path on each walk.
  function scatterToys(pattern,route){
    let seed=(Math.random()*4294967296)>>>0;
    const random=n=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.floor(seed/4294967296*n)};
    const n=pattern.times.length, toys=new Uint8Array(n), heights=new Float32Array(n);
    const bag=[0,1,2,3,4,5,6,7];
    let lane=2,previous=2;
    const opening=[[2,1,0,2,4,3],[2,0,1,3,4,2],[2,3,4,2,0,1],[2,4,3,1,0,2]][random(4)];
    for(let i=0;i<n;i++){
      if(i%8===0){
        for(let k=7;k>0;k--){const j=random(k+1);[bag[k],bag[j]]=[bag[j],bag[k]]}
        const first=i===0?route%8:bag[0]===toys[i-1]?bag[1]:bag[0];
        const ix=bag.indexOf(first);[bag[0],bag[ix]]=[bag[ix],bag[0]]
      }
      toys[i]=bag[i%8];
      if(i){
        const options=[0,1,2,3,4].filter(x=>x!==lane&&Math.abs(x-lane)<=2&&x!==previous);
        previous=lane;lane=i<opening.length?opening[i]:options[random(options.length)]
      }
      pattern.positions[i]=.08+lane*.21;
      heights[i]=i===0?0:[-.045,0,.035][random(3)]
    }
    // Give each melody a recognisable movement while keeping taps on the same beats.
    pattern.route=route;
    const side=random(2)?1:-1;
    for(let i=1;i<n;i++){
      const ramp=(i-1)%3;
      if(route===1)pattern.positions[i]=.5+side*(i%2?1:-1)*(.16+.037*random(3));
      else if(route===2){
        if(i%2){
          pattern.positions[i]=pattern.positions[i-1];heights[i]=heights[i-1]
        }else if(Math.abs(pattern.positions[i]-pattern.positions[i-1])<.17){
          pattern.positions[i]=pattern.positions[i-1]<.5?.71:.29
        }
      }else if(route===3)pattern.positions[i]=i%2?.5+side*(i%4===1?1:-1)*(.25+.045*random(3)):.5;
      else if(route===4){
        pattern.positions[i]=.5+side*(ramp-1)*.26*(Math.floor((i-1)/3)%2?-1:1);
        heights[i]=(.037-ramp*.039)
      }
    }
    pattern.toys=toys;pattern.heights=heights
  }


  function create(canvas, atlas, glass) {
    const g = canvas.getContext('2d');
    const {rects, image} = atlas;
    const toys=toyAtlas();
    const slots = new Uint16Array(16);
    const effects = Array.from({length: 18}, () => ({index: 0, time: -Infinity, stamp: 0}));
    const particles = Array.from({length: 30}, (_, i) => ({
      x: ((i * 31) % 101) / 101, y: ((i * 23) % 99) / 99, sprite: rects[FX[i % FX.length]]
    }));
    const confetti = new Int32Array(15 * particles.length * 3);
    const band = { left: 0, right: 0, top: 0, y: 0, bottom: 0 };
    const dirty = new Int32Array(16);
    const badge = rects.stamp_combo_badge;
    const labelRows = new Uint8Array(1025), labelWidth=216, labelHeight=44;
    const labels = document.createElement('canvas');
    let labelCount=0;
    for(let i=1;i<labelRows.length;i++)if(isMilestone(i))labelRows[i]=++labelCount;
    labels.width=labelWidth;labels.height=labelHeight*labelCount;
    const atlasBudget=[
      {name:'marks',width:image.naturalWidth,height:image.naturalHeight,bytes:image.naturalWidth*image.naturalHeight*4},
      {name:'combo labels',width:labels.width,height:labels.height,bytes:labels.width*labels.height*4}
    ];
    const ink=labels.getContext('2d');
    ink.font='900 32px "Yu Gothic",sans-serif';
    ink.textAlign='center';ink.textBaseline='middle';ink.fillStyle='#6a352b';
    ink.strokeStyle='#fff5d5';ink.lineWidth=7;ink.lineJoin='round';
    for(let i=1;i<labelRows.length;i++){
      if(!labelRows[i])continue;
      const caption=i+' COMBO!',y=(labelRows[i]-1)*labelHeight+(labelHeight>>1);
      ink.strokeText(caption,labelWidth>>1,y,labelWidth-9);
      ink.fillText(caption,labelWidth>>1,y,labelWidth-9);
    }
    const trailPositions = new Int32Array(12);
    const api = { toys, resize, prepare, draw, clear, hitTest, burst, band, slots, effects, trailPositions, atlasBudget, noteSize: 0, x: null, observe: null, overflow: 0 };
    let chart, skins, rings, stampRow = 0, stampTick = -600, puffTick = -600;
    let width, height, safeTop, impact, size, next = 0, cursor = 0, upper = 0;
    let progressLeft, progressWidth, badgeWidth;

    function prepare(arrangement, song) {
      chart = arrangement;
      skins = SPECIAL.map(name => rects[name || ('note_' + song)]);
      rings = [rects.ring_normal, rects.ring_jump, rects.ring_special, rects.ring_special, rects.ring_special];
      api.x = new Int32Array(chart.times.length);api.y = new Int32Array(chart.times.length);
      placeNotes();
      next = cursor = api.overflow = 0;
      slots.fill(0);
      for (const effect of effects) effect.time = -Infinity;
      stampTick = puffTick = -600;
    }

    function placeNotes() {
      if (!chart || width === undefined) return;
      const span=chart.toys?Math.min(480,band.right-band.left):band.right-band.left;
      for(let i=0;i<api.x.length;i++){
        api.x[i]=Math.round((band.left+band.right)/2+span*(chart.positions[i]-.5));
        api.y[i]=chart.toys?Math.round(Math.min(band.bottom-(width>height?46:91),band.y+chart.heights[i]*height)):band.y
      }
    }

    function resize(w, h, dpr, safe) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      width = w;
      height = h;
      safeTop = Math.ceil(safe.top);
      const landscape = w > h;
      size = api.noteSize = landscape ? 39 : Math.min(54, Math.round(w * .138));
      const usable = safe.right - safe.left;
      const inset = landscape ? Math.max(size * .63, usable * .155) : size * .60;
      band.left = safe.left + inset;
      band.right = safe.right - inset;
      band.bottom = safe.bottom - (landscape ? 6 : 12);
      band.top = Math.max(safeTop + 74, Math.round(h * (landscape ? .665 : .614)));
      band.y = Math.round(Math.min(band.bottom - (landscape ? 47 : 58), h * (landscape ? .868 : .80)));
      impact = band.y + (landscape ? 27 : 33);
      upper = safeTop + (landscape ? 78 : Math.min(184, Math.round(h * .218)));
      progressLeft = Math.ceil(safe.left);
      progressWidth = Math.floor(usable);
      badgeWidth = landscape?49:Math.min(112, Math.round(width*.27));
      for(let step=0;step<15;step++){
        for(let i=0;i<particles.length;i++){
          const p=particles[i], j=(step*particles.length+i)*3;
          let y=Math.round(upper+(p.y-.5)*54+step);
          if(p.x>.27&&p.x<.73&&Math.abs(y-upper)<22)y=upper+(y<upper?-26:26);
          confetti[j]=Math.round(progressLeft+progressWidth*(.06+p.x*.88)+(p.x-.5)*step);
          confetti[j+1]=landscape?Math.min(y,safeTop+94):y;
          confetti[j+2]=12+Math.round(p.y*7);
        }
      }
      glass.style.left = band.left - size * .43 + 'px';
      glass.style.top = band.y - 14 + 'px';
      glass.style.width = band.right - band.left + size * .86 + 'px';
      dirty.fill(0);
      placeNotes();
    }

    function hitTest(index, x, y) {
      const radius = 1 + Math.max(56, .6 * size * (chart.kinds[index] === JUMP ? 2 : 1));
      const dx=x-api.x[index],dy=y-api.y[index];
      if(chart.toys)return Math.abs(dx)<=Math.min(66,Math.max(47,width*.145))&&dy>=-78&&dy<=62;
      return dx * dx + dy * dy <= radius * radius;
    }

    function touch(region, left, top, w, h) {
      const right = Math.ceil(left + w + 2), bottom = Math.ceil(top + h + 2);
      left = Math.floor(left - 2);
      top = Math.floor(top - 2);
      if (dirty[region + 2] === 0) {
        dirty[region] = left;
        dirty[region + 1] = top;
        dirty[region + 2] = right;
        dirty[region + 3] = bottom;
      } else {
        dirty[region] = Math.min(left, dirty[region]);
        dirty[region + 1] = Math.min(top, dirty[region + 1]);
        dirty[region + 2] = Math.max(right, dirty[region + 2]);
        dirty[region + 3] = Math.max(bottom, dirty[region + 3]);
      }
    }

    function sprite(rect, x, y, w, h, alpha, kind, region) {
      const left = x - (w >> 1), top = y - (h >> 1);
      touch(region, left, top, w, h);
      g.globalAlpha = OPACITY[alpha];
      g.drawImage(image, rect[0], rect[1], rect[2], rect[3], left, top, w, h);
      if (api.observe) api.observe(kind, left, top, left + w, top + h);
    }

    function clear() {
      for (let i = 0; i < dirty.length; i += 4) {
        if (dirty[i + 2] !== 0) g.clearRect(dirty[i], dirty[i + 1], dirty[i + 2] - dirty[i], dirty[i + 3] - dirty[i + 1]);
        dirty[i + 2] = 0;
      }
    }

    function burst(index, code, sample, broken, milestone) {
      const e = effects[cursor++ % effects.length];
      e.time = sample[0];
      e.index = index;
      e.stamp = code !== 3 && chart.kinds[index] === JUMP ? 4 : code;
      if(broken)puffTick=Math.round(sample[0]*120);
      if (milestone) {
        stampRow = labelRows[milestone]-1;
        stampTick = Math.round(sample[0]*120);
      }
    }

    // Draw this only on the active target. The other rings preview later beats.
    function readyRing(x,y,r,delta,guide,magic,gold,reduced,upcoming){
      const pulse=reduced?0:Math.max(0,1-Math.abs(delta)/.215);
      const reach=r+8+4*pulse;
      touch(4,x-reach-12,y-reach-12,reach*2+24,reach*2+24);
      g.save();g.lineCap='round';g.lineWidth=4;
      for(let k=0;k<8;k++){
        const angle=(k+.5)*Math.PI/4,dx=Math.cos(angle),dy=Math.sin(angle);
        g.beginPath();g.moveTo(x+reach*dx,y+reach*dy);
        g.lineTo(x+(reach+4+4*pulse)*dx,y+(reach+4+4*pulse)*dy);
        g.strokeStyle=magic?'#9fffe5':gold?'#ffeb68':'#fff9d9';g.stroke()
      }
      if(guide){
        const label=magic?'どこでも！':'いま！';
        const w=magic?84:64,h=29,side=x>width/2?-1:1;
        const cy=y-r-23;
        // A second and sometimes third toy is already visible. Clear both
        // the descending shape and its landing ring, including the glow.
        const clear=c=>c>=w/2+4&&c<=width-w/2-4&&upcoming.every(p=>
          Math.abs(c-p.x)>p.r+w/2 || (Math.abs(cy-p.y)>p.r+21&&Math.abs(cy-p.dest)>p.r+21));
        const cx=[x+side*(r+23),x-side*(r+23),x].find(clear);
        if(cx===undefined)return;
        touch(4,cx-w/2-4,cy-h/2-4,w+8,h+15);
        g.beginPath();g.roundRect(cx-w/2,cy-h/2,w,h,14);
        g.lineWidth=4;g.strokeStyle='#fff8de';g.stroke();
        g.fillStyle=magic?'#5960a1':'#a74030';g.fill();
        g.font='900 14px sans-serif';g.textAlign='center';g.textBaseline='middle';
        g.fillStyle='#fffaf0';g.fillText(label,cx+2,cy+1)
      }
      g.restore()
    }
    function drawToys(t,results,reduced){
      const landscape=width>height,period=2*chart.beat;
      const travel=Math.min(1.52,period*1.52),upcoming=[];
      while(next<results.length&&(results[next]||chart.times[next]<t-.225))next++;
      for(let i=Math.min(next+(chart.dash?2:1),results.length-1);i>=next;i--){
        const delta=chart.times[i]-t;
        if(delta>travel||results[i]||(i>next&&chart.pendingGold)||(i>next+1&&chart.charge===3))continue;
        const x=api.x[i],y=api.y[i],gold=chart.toys[i]===8,s=gold?(landscape?56:Math.min(82,width*.212)):landscape?44:Math.max(50,Math.min(69,Math.round(width*.162)));
        const start=landscape?height*.48:Math.max(safeTop+90,Math.round(height*(Math.abs(chart.positions[i]-.5)<.25?.575:.43)));
        const top=Math.min(start,y-s*1.32);
        const u=Math.max(0,delta/travel),py=y-(y-top)*u;
          // Keep the last 215 ms aligned with the ring, including at a very fast tempo.
          const curve=chart.route===5&&!reduced?(x>width*.5?-1:1)*Math.min(48,width*.1,Math.max(0,(y-top)*.26)):0;
          const turn=curve*Math.sin(Math.PI*Math.max(0,(u-.19)/.81));
          const near=delta<=.215&&delta>=-.215,focus=i===next;
        const magic=i<chart.magnet;
        const wish=chart.mail,featured=wish&&wish.before+wish.got<3&&i<wish.end&&chart.toys[i]===wish.toy;
        const fast=chart.dash&&i>0&&chart.times[i]-chart.times[i-1]<chart.beat*1.5;
        const r=s*.60,rd=r*(near&&!reduced?1.07:1);
        touch(4,x-r-18-Math.abs(curve),top-s*.66,2*r+36+2*Math.abs(curve),y-top+s*1.57);
        g.save();
        const beside=!focus&&Math.hypot(api.x[next]-x,api.y[next]-y)<r*2.4;
        g.globalAlpha=focus?1:.62;
        g.strokeStyle='#fff9dabb';g.lineWidth=3;g.lineCap='round';
          if(py<y-r-5&&!beside){
          g.beginPath();g.setLineDash([2,9]);g.moveTo(x+turn,py);g.quadraticCurveTo(x+(u>.46?turn:0),py+(y-py)*.35,x,y-r);g.stroke();g.setLineDash([])
        }
          if(!beside&&focus){g.beginPath();g.arc(x,y,rd,0,Math.PI*2);
        g.fillStyle=magic?'#c664b5aa':near?'#ffd346aa':'#572c2277';g.fill();
        g.strokeStyle='#92482f80';g.lineWidth=8;g.stroke();
        g.strokeStyle=magic?'#adfff0':near?'#ffffb2':fast?'#ffb7e2':'#fff6dd';g.lineWidth=near?5:3;g.stroke();
        g.beginPath();g.arc(x,y,rd-5,-Math.PI*.5,Math.PI*(1.5-2*u));
        g.strokeStyle='#ffbd49';g.lineWidth=4;g.stroke();
        }
          if(!focus)upcoming.push({x:x+turn,y:py,dest:y,r:r+(featured?13:5)});
        if(near&&focus)readyRing(x,y,rd,delta,chart.coaching,magic||chart.anywhere,gold,reduced,upcoming);
        const toy=toys[chart.toys[i]];
        g.globalAlpha=focus?.26:.14;if(!beside&&focus)g.drawImage(toy,x-s*.34,y-s*.34,s*.68,s*.68);
        g.globalAlpha=Math.min(1,(1-u)*8)*(focus?1:.9);
        g.translate(x+turn,py);
        if(!reduced)g.rotate(.10*Math.sin(u*6.28));
        if(near&&!reduced){const compression=Math.max(0,1-Math.abs(delta)*9);g.scale(1+compression*.08,1-compression*.12)}
        if(gold){g.shadowBlur=15;g.shadowColor="#ffd000";g.fillStyle="#fff394";for(let j=0;j<6;j++){const angle=j*1.047+(reduced?0:u*2);g.beginPath();g.arc(s*.51*Math.cos(angle),s*.43*Math.sin(angle),2+j%2,0,6.29);g.fill()}}
        if(featured){g.shadowBlur=9;g.shadowColor='#ff819a'}
        g.drawImage(toy,-s/2,-s/2,s,s);
        if(featured){
          g.shadowBlur=0;
          g.translate(s*.345,-s*.33);
          const k=s/62*(reduced?1:1+.085*Math.cos(t*9));
          g.scale(k,k);g.beginPath();g.moveTo(0,11);
          g.bezierCurveTo(-24,-4,-9,-18,0,-7);
          g.bezierCurveTo(10,-18,23,-4,0,11);g.closePath();
          g.lineWidth=4.5;g.lineJoin='round';g.strokeStyle='#fffdf1';g.stroke();g.fillStyle='#f1365c';g.fill()
        }
        g.restore()
      }
    }

    function drawNotes(sample, results, fever) {
      const t=sample[1];
      while (next < chart.times.length && chart.times[next] <= t + chart.beat * 2) {
        // Keep dormant stars in the fixed slots; a fever can arm one while it approaches.
        if (!results[next]) {
          let slot = 0;
          while (slot < slots.length && slots[slot]) slot++;
          if (slot < slots.length) slots[slot] = next + 1;
          else api.overflow++;
        }
        next++;
      }
      for (let i = 0; i < slots.length; i++) {
        if (!slots[i]) continue;
        const id = slots[i] - 1, delta = chart.times[id] - t;
        if (delta < -.151 || results[id]) { slots[i] = 0; continue; }
        if (!chart.enabled[id]) continue;
        const kind = chart.kinds[id], big = kind === JUMP, x = api.x[id];
        const approach = chart.beat * (big ? 2 : 1.65), ringTime = chart.beat * (big ? 2 : 1);
        if (delta > approach) continue;
        if (delta <= ringTime) {
          const phase = Math.max(0, delta / ringTime);
          const w = Math.round(size * (big ? 2.0 : 1.13) * (1 + phase * .18));
          const h = Math.round(w * (big ? .43 : .36));
          sprite(rings[kind], x, band.y + (big ? -6 : 3), w, h, Math.round(255 - phase * 44), 'ring', 4);
        }
        const w = size * (big ? 2 : 1);
        const fraction = Math.max(0, delta / approach);
        const y = Math.round(band.y - (band.y - band.top - w / 2) * fraction);
        if (delta > 0 && y - w / 2 > band.top + 9) {
          sprite(rects.fx_sparkle, x, y - (w >> 1) - 4, big ? 15 : 9, 10, big ? 204 : 132, 'note-shine', 4);
        }
        if (fever && kind !== STAR) {
          const spark = Math.round(w*.31);
          sprite(rects.fx_sparkle, x+Math.round(w*.39), y-spark, spark, spark, 227, 'note-shine', 4);
        }
        sprite(skins[kind], x, y, w, kind === FISH ? Math.round(w*.72) : w, delta < 0 ? 224 : 255, 'note', 4);
      }
    }

    function drawTrails(tick,count,reduced,stumble){
      for(let i=0;i<count;i++){
        const x=trailPositions[i*2], y=trailPositions[i*2+1]+5;
        if(x<14||x>width-14||y>band.top-14)continue;
        const shine=stumble&&i===0?rects.fx_star_confetti:rects.fx_sparkle;
        const drift=reduced?0:DRIFT[((tick>>1)+i*24)%DRIFT.length];
        sprite(shine,x,y+drift,stumble?17:13,stumble?17:13,211,'trail',12);
        if(!reduced) sprite(shine,x+(i%2?7:-7),y-6+drift,8,8,150,'trail',12);
      }
    }

    function drawBursts(sample, reduced) {
      const t=sample[1];
      const latest = (cursor + effects.length - 1) % effects.length;
      for (let i = 0; i < effects.length; i++) {
        const e = effects[i], age = t - e.time;
        if (age < 0 || age > .67) continue;
        if(chart.toys&&e.stamp===3)continue;
        const x = api.x[e.index], alpha = Math.min(1, (1 - age / .67) * 2.4);
        const w = Math.round(size * (e.stamp === 4 ? 1.94 : 1.36));
        sprite(rects[e.stamp === 3 ? 'fx_star_confetti' : 'fx_paw_burst'],
          x, api.y[e.index], w, Math.round(w * .66), Math.round(alpha * 168), 'burst', 4);
        if (i !== latest) continue;
        if(chart.toys){
          const label=e.stamp===1?'ぴったり！':'いいね！';
          // Keep the reward off the next falling toy, especially on adjacent lanes.
          const nextX=api.x[e.index+1],pad=53;
          const dir=Number.isFinite(nextX)?Math.sign(x-nextX):(x<width*.5?1:-1);
          const lx=Math.max(pad,Math.min(width-pad,x+dir*36)),ly=api.y[e.index]-58-(reduced?0:age*39);
          touch(4,lx-62,ly-21,124,42);
          g.save();g.globalAlpha=alpha;g.textAlign='center';g.textBaseline='middle';
          g.font='900 17px "Yu Gothic",sans-serif';g.lineJoin='round';g.strokeStyle='#74362f';g.lineWidth=6;
          g.strokeText(label,lx,ly);g.fillStyle=e.stamp===1?'#fff59e':'#faf9f0';g.fillText(label,lx,ly);g.restore();continue
        }
        const rect=rects[STAMPS[e.stamp]];
        const labelHeight=width>height?37:e.stamp===4?67:54;
        const labelWidth=Math.max(30,Math.round(labelHeight*rect[2]/rect[3]));
        const labelX = Math.round(Math.min(band.right + size * .50 - labelWidth / 2, Math.max(band.left - size * .50 + labelWidth / 2, x)));
        sprite(rect, labelX, chart.toys?api.y[e.index]-(width>height?25:38):impact + (width>height?1:11) - (reduced ? 0 : Math.round(age * 8)), labelWidth, labelHeight, Math.round(alpha*255), 'stamp', 4);
      }
    }

    function drawComboBreak(tick,reduced) {
      const age=tick-puffTick;
      if(age<0||age>=64)return;
      const y=safeTop+(width>height?104:119)-(reduced?0:age>>3);
      sprite(rects.fx_puff_break,progressLeft+41,y,43,30,Math.min(255,(64-age)*6),'combo-break',8);
    }

    function drawMilestone(tick, reduced) {
      const ageFrame = tick - stampTick;
      if (ageFrame < 0 || ageFrame >= 150) return;
      const opacity = Math.min(255, (150 - ageFrame) * 6);
      const scale = reduced ? 1024 : BOUNCE[ageFrame];
      const w = (badgeWidth * scale) >> 10, h = Math.round(w*badge[3]/badge[2]);
      const mid = width >> 1;
      sprite(badge, mid, upper, w, h, opacity, 'combo', 8);
      const textWidth=width>height?136:190,textHeight=width>height?23:35;
      const textX=mid-(textWidth>>1),textY=upper+(height>width?16:6);
      g.drawImage(labels,0,stampRow*labelHeight,labelWidth,labelHeight,textX,textY,textWidth,textHeight);
      touch(8,textX,textY,textWidth,textHeight);
      if(api.observe)api.observe('combo-label',textX,textY,textX+textWidth,textY+textHeight);
      const count = reduced ? 10 : particles.length;
      const geometry=(reduced?0:Math.floor(ageFrame/10))*particles.length*3;
      for (let i = 0; i < count; i++) {
        const j=geometry+i*3,d=confetti[j+2];
        sprite(particles[i].sprite,confetti[j],confetti[j+1],d,d,(opacity*232)>>8,'confetti',8);
      }
    }

    function draw(sample, display, results, fever, reduced, trailCount, stumble) {
      clear();
      chart.finale?.draw(g,width,height,sample[1],reduced,touch);
      const remaining=fever?display[1]:Math.min(1,Math.max(0,sample[1]/display[0]));
      touch(0, progressLeft, safeTop, progressWidth, 6);
      g.globalAlpha = 1;
      g.fillStyle = '#fff1d7';
      g.fillRect(progressLeft, safeTop, progressWidth, 6);
      g.fillStyle = fever ? '#f5b451' : '#c76f57';
      g.fillRect(progressLeft, safeTop, Math.round(progressWidth * remaining), 6);
      if(chart.toys)drawToys(sample[1],results,reduced);else drawNotes(sample, results, fever);
      drawBursts(sample, reduced);
      const tick=Math.floor(sample[1]*120);
      drawMilestone(tick, reduced);
      drawComboBreak(tick, reduced);
      if(trailCount)drawTrails(tick,trailCount,reduced,stumble);
      g.globalAlpha = 1;
    }
    return api;
  }
  global.HidamariMarks = { load, create, scatterToys, toyAtlas };
})(window);

