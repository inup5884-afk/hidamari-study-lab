// The award is derived from delivered letters. No second currency or unlock flag.
const Treasure=(()=>{
  const items=[['恋文リボン',3],['三日月の髪飾り',6],['花咲くティアラ',12]];
  const count=g=>g.gifts.filter(n=>n===3).length;
  function unlock(g){
    const n=count(g);
    items.forEach((item,i)=>{if(n>=item[1]&&!g.items.includes(i+9))g.items.push(i+9)})
  }
  function rewardLabel(g){
    const item=items.find(x=>x[1]===count(g));
    return item?'<small>おみせで「'+item[0]+'」を獲得！</small>':''
  }
  function shelf(g,pins){
    const n=count(g);
    return '<section class="treasures"><h3>お手紙のごほうび <small>'+n+' / 12通</small></h3><div>'+items.map(([title,need],i)=>{
      const id=i+9,active=id===g.wear,locked=n<need;
      return '<button class="treasure" data-buy="'+id+'" aria-pressed="'+active+'" '+(locked?'disabled':'')+'><img alt="" src="'+pins[i+6]+'"><strong>'+title+'</strong><small>'+(locked?'あと'+(need-n)+'通':active?'はずす':'つける')+'</small></button>'
    }).join('')+'</div></section>'
  }
  const pictures=[];
  function badge(id){
    if(pictures[id])return pictures[id];
    const c=document.createElement('canvas');c.width=c.height=256;
    const g=c.getContext('2d');g.scale(2,2);
    g.lineJoin=g.lineCap='round';
    function gloss(a,b,top=22,end=98){
      const f=g.createLinearGradient(0,top,0,end);f.addColorStop(0,a);f.addColorStop(1,b);return f
    }
    const gilt=gloss('#fff8b5','#ed9126'),rose=gloss('#ffadbe','#da376b'),silk=gloss('#fff4df','#ffc3a1');
    const edge='#995138';
    function paint(path,fill,stroke=edge,w=2.6){
      g.fillStyle=fill;g.strokeStyle=stroke;g.lineWidth=w;
      if(stroke)g.stroke(path);g.fill(path)
    }
    function shape(path,...rest){paint(new Path2D(path),...rest)}
    function oval(x,y,r,h,fill,stroke=edge,w=2.6){
      const p=new Path2D();p.ellipse(x,y,r,h,0,0,Math.PI*2);paint(p,fill,stroke,w)
    }
    function jewel(x,y,r,fill){
      oval(x,y,r,r,fill,'#a95445',2);oval(x-.27*r,y-.34*r,r*.38,r*.32,'#fffafa',null)
    }
    function flower(x,y,r){
      g.save();g.translate(x,y);
      for(let i=0;i<5;i++){
        g.rotate(2*Math.PI/5);oval(0,-r*.63,r*.47,r*.64,gloss('#fff6eb','#ff89a7',-r,0),'#b54c65',1.6)
      }
      jewel(0,0,r*.4,gilt);g.restore()
    }
    function star(x,y,r){
      const p=new Path2D();
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5-Math.PI*.5,k=(i%2?.52:1)*r;
        p.lineTo(x+Math.cos(a)*k,y+Math.sin(a)*k)
      }
      p.closePath();paint(p,gilt,'#ae652c',2.8)
    }
    g.shadowColor='#68272355';g.shadowBlur=5;g.shadowOffsetY=3;
    if(id===0){
      for(const mirror of [1,-1]){
        g.save();g.translate(64,62);g.scale(mirror,1);
        shape('M0 1 Q18 11 37 39 L24 36 L17 46 L0 20Z',gloss('#ff9ca8','#ce3256',0,38));
        shape('M0 1 Q40 -38 52 -27 Q65 -3 49 20 Q37 31 0 9Z',gloss('#ffc1c6','#eb4c76',-28,19));
        shape('M9 4 Q39 -7 43 -1 Q34 4 9 7Z','#bc3b63',null);g.restore()
      }
      shape('M38 43H90V81H38Z',silk);
      shape('M38 43H90L64 66Z','#fffbef');
      shape('M64 75 C36 58 58 49 64 59 C71 49 92 58 64 75Z',rose,'#bc3d55',2);
      oval(59,60,2,1.6,'#fff7fb',null)
    }else if(id===1){
      shape('M80 16 C12 5 4 93 64 100 Q98 101 111 70 C65 95 34 44 80 16Z',gilt);
      shape('M54 24 Q20 43 38 73 Q28 43 54 24Z','#fffde8',null);
      star(84,46,21);star(107,22,9);star(48,82,13);
      oval(77,103,3,9,gilt);jewel(77,115,7,'#79dcef');
      flower(37,83,13);jewel(83,46,7,'#a381eb')
    }else{
      shape('M9 43L36 67L64 20L90 67L119 43L108 96Q64 85 20 96Z',gilt);
      shape('M16 57L37 78L64 36L90 78L112 57L104 88Q64 78 24 88Z',rose);
      for(const x of [9,64,119])jewel(x,x===64?19:43,6.4,x===64?'#ff719a':'#fff8cb');
      flower(31,84,14);flower(97,84,14);flower(64,76,24);
      jewel(64,76,10,'#ec407e');star(64,43,10);
      for(const x of [13,115])star(x,24,7)
    }
    return pictures[id]=c
  }
  return {items,count,unlock,badge,rewardLabel,shelf}
})();
