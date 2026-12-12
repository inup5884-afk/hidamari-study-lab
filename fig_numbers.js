// A number line for signed arithmetic. Keep the destination and the direction
// of a move hidden until the learner has answered.
(() => {
  'use strict';
  const fmt=n=>String(n).replace('-','−');
  window.StudyFigures?.register(({id,prompt,answer},solved,k)=>{
    if(!id.startsWith('kiso_sugaku_seifu-'))return null;
    const q=prompt.replaceAll('−','-').replaceAll('＋','+').replace(/[()]/g,'');
    const move=/^(-?\d+)([+-])(-?\d+)は？$/.exec(q);
    const abs=/^(-?\d+)の絶対値は？$/.exec(q);
    const expr=/^｜(\d+)-(\d+)｜は？$/.exec(q);
    const compare=/最大|最小|右の数/.test(q);
    if(!move&&!abs&&!expr&&!compare)return null;
    // For ordering tasks the diagram itself is the solution.
    if(!solved&&(expr||compare))return null;
    const {ink,blue,warm,mint,arrow,circle,line,text}=k;
    let points,heading,caption,start,finish;
    if(compare){
      points=q.match(/-?\d+/g).map(Number).sort((a,b)=>a-b);
      const min=q.includes('最小');
      finish=min?points[0]:points[points.length-1];
      heading=min?'左ほど小さい':'右ほど大きい';
      caption=points.map(fmt).join(' ＜ ');
    }else{
      start=move?Number(move[1]):abs?Number(abs[1]):Number(expr[1])-Number(expr[2]);
      const delta=move?Number(move[3])*(move[2]==='-'?-1:1):-start;
      finish=start+delta;
      points=[start,finish];
      heading='１目盛りは１';
      caption=move?'青い点から、どちらにいくつ進むかな？':'青い点と０の間の目盛りを見よう。';
      if(solved&&move){
        heading=(delta>0?'右':'左')+'に '+Math.abs(delta)+' 進む';
        caption=move[2]==='-'&&Number(move[3])<0?'負の数を引くと、その分だけ右に進むよ。':
          fmt(start)+' から '+heading+'と '+fmt(finish)+' になるよ。';
      }else if(solved){
        heading='０からの距離は '+Math.abs(start);
        caption=(expr?expr[1]+' − '+expr[2]+' ＝ '+fmt(start)+'。':'')+'絶対値は０からの距離だよ。';
      }
    }
    const result=move||compare?finish:Math.abs(start);
    if(solved&&result!==Number(String(answer).replace('−','-')))return null;
    const lo=Math.min(-1,...points)-1,hi=Math.max(1,...points)+1;
    const step=Math.min(36,270/(hi-lo));
    const x=n=>153+(n-(lo+hi)/2)*step;
    let svg=text(160,17,heading,ink,17)+arrow(x(lo)-7,78,x(hi)+11,78,ink,2);
    for(let n=lo;n<=hi;n++)svg+=line(x(n),n?73:64,x(n),n?83:88,n?ink:mint,n?1.4:3);
    if(solved&&!compare&&start!==finish){
      svg+=line(x(start),73,x(start),46,blue,1.6,true)+line(x(finish),73,x(finish),46,warm,1.6,true);
      svg+=move?arrow(x(start),46,x(finish),46,warm,3):line(x(start),46,x(finish),46,warm,4);
    }
    const labels=[...new Set([0,...(solved?points:[start])])].sort((a,b)=>a-b);
    let last=-Infinity;
    for(const n of labels){
      const mark=compare||n===start||solved&&n===finish;
      const color=solved&&n===finish&&(move||compare)?warm:mark?blue:mint;
      if(mark)svg+=circle(x(n),78,5.5,'white',color,1.6);
      const offset=x(n)-last<32;
      if(!offset)last=x(n);
      svg+=text(x(n),offset?119:99,fmt(n),color,16);
    }
    return {svg,alt:'数直線。'+(solved?heading+'。'+caption:'青い点は '+fmt(start)+'。１目盛りは１。'),caption};
  });
})();
