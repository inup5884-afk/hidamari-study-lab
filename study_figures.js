// Small diagrams share a 320 × 136 drawing space. Unit modules receive
// the current question, never the index of the correct answer button.
(() => {
  'use strict';
  const ink='#23465b',blue='#2166bd',mint='#087e71',warm='#b74519',pale='#def2ff',gold='#fff0be';
  const escapes={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
  const esc=value=>String(value).replace(/[&<>"']/g,ch=>escapes[ch]);
  const stroke=(color,width,dashed)=>`stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${dashed?' stroke-dasharray="5 5"':''}`;
  const path=(d,color=ink,fill='none',width=2.5,dashed=false)=>`<path d="${d}" ${stroke(color,width,dashed)} fill="${fill}"/>`;
  const line=(x1,y1,x2,y2,color=ink,width=2.5,dashed=false)=>path(`M${x1} ${y1}L${x2} ${y2}`,color,'none',width,dashed);
  const circle=(cx,cy,r,color=ink,fill='none',width=2.5)=>`<circle cx="${cx}" cy="${cy}" r="${r}" ${stroke(color,width)} fill="${fill}"/>`;
  const text=(x,y,value,color=ink,size=15,anchor='middle')=>`<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="700" text-anchor="${anchor}" dominant-baseline="central">${esc(value)}</text>`;
  function arrow(x1,y1,x2,y2,color=blue,width=2.5){
    const angle=Math.atan2(y2-y1,x2-x1);
    const head=a=>[x2-9*Math.cos(a),y2-9*Math.sin(a)].join(' ');
    return line(x1,y1,x2,y2,color,width)+path(`M${head(angle-.52)} L${x2} ${y2} L${head(angle+.52)}`,color,'none',width);
  }
  const kit=Object.freeze({ink,blue,mint,warm,pale,gold,esc,line,path,circle,text,arrow});
  const painters=[];
  function describe(item,solved=false){
    if(!item?.id||!item.prompt)return null;
    for(const painter of painters){
      const figure=painter(item,solved,kit);
      if(figure)return figure;
    }
    return null;
  }
  function node(tag,cls,value){
    const n=document.createElement(tag);
    n.className=cls;
    if(value!=null)n.textContent=value;
    return n;
  }
  function draw(data,solved){
    const image=node('figure','study-figure');
    image.dataset.solved=String(solved);
    if(data.art){
      const icon=node('div','specimen '+data.art.sheet);
      icon.style.backgroundPosition=data.art.position;
      icon.setAttribute('role','img');
      icon.setAttribute('aria-label',data.alt);
      image.append(icon);
    }else{
      const canvas=document.createElementNS('http://www.w3.org/2000/svg','svg');
      canvas.setAttribute('viewBox','0 0 320 136');
      canvas.setAttribute('role','img');
      canvas.setAttribute('aria-label',data.alt);
      // Painters emit only local SVG primitives. Pack text is escaped by kit.text.
      canvas.innerHTML=data.svg;
      image.append(canvas);
    }
    if(data.caption)image.append(node('figcaption','',data.caption));
    return image;
  }
  const byId=id=>document.getElementById(id);
  // The long-question and small-phone layouts can put the diagram below
  // the fold. Keep one scroll area and offer a shortcut beside the hint.
  let disposeJump;
  function monitorPanel(panel,figure,solved){
    const hint=byId('choiceHintButton');
    const button=node('button','figure-jump');
    button.hidden=true;
    button.type='button';
    hint.after(button);
    let followSolution=solved,lastLimit=-1;
    function sync(){
      const bottom=panel.scrollHeight-panel.clientHeight;
      // A scroll event for the previous layout may precede the resize event.
      // Preserve the solution until the learner scrolls back to the question.
      if(followSolution&&bottom!==lastLimit)panel.scrollTop=bottom;
      lastLimit=bottom;
      button.hidden=bottom<=3;
      const atEnd=panel.scrollTop>=bottom-3;
      followSolution=solved&&atEnd;
      const title=atEnd?'↑ 問題へ':solved?'解説へ ↓':'図へ ↓';
      if(button.textContent!==title)button.textContent=title;
    }
    const observer=new ResizeObserver(sync);
    for(const el of [panel,figure,byId('question'),byId('answer')])observer.observe(el);
    panel.addEventListener('scroll',sync,{passive:true});
    button.onclick=()=>{
      panel.scrollTop=panel.scrollTop>=panel.scrollHeight-panel.clientHeight-3?0:panel.scrollHeight;
      sync();
    };
    const first=requestAnimationFrame(sync);
    disposeJump=()=>{
      cancelAnimationFrame(first);
      observer.disconnect();
      panel.removeEventListener('scroll',sync);
      button.remove();
      disposeJump=null;
    };
  }
  function present(item,solved=false){
    disposeJump?.();
    const panel=byId('question').parentElement;
    panel.querySelector('.study-figure')?.remove();
    const data=describe(item,solved);
    panel.classList.toggle('with-figure',!!data);
    panel.classList.toggle('figure-given',!!data&&!solved);
    if(data){
      const image=draw(data,solved);
      byId('question').after(image);
      monitorPanel(panel,image,solved);
    }
    panel.scrollTop=0;
  }
  function retry(item){
    const panel=byId('retryExplainPanel');
    panel.querySelector('.study-figure')?.remove();
    const data=describe(item,true);
    if(data)byId('retryRoundAnswer').after(draw(data,true));
    panel.closest('.card').scrollTop=0;
  }
  function review(items,missed){
    disposeJump?.();
    byId('figureReview')?.remove();
    const pages=[];
    items.forEach((item,index)=>{
      const data=describe(item,true);
      if(data)pages.push({data,item,index,miss:missed.includes(item.id)});
    });
    if(!pages.length)return;
    const section=node('details','figure-review');
    section.id='figureReview';
    const heading=node('summary','', '図でふり返る　'+pages.length+'問');
    const frame=node('div','figure-pages');
    frame.setAttribute('aria-live','polite');
    const nav=node('div','figure-nav');
    const previous=node('button','','‹ 前へ'), next=node('button','','次へ ›');
    const count=node('span','');
    previous.type=next.type='button';
    let page=Math.max(0,pages.findIndex(row=>row.miss));
    function display(){
      const {item,data,index,miss}=pages[page];
      const label=node('strong',miss?'is-miss':'','第'+(index+1)+'問　'+(miss?'もう一度確認':'正解'));
      const value=item.choices?.find(row=>row.value===item.answer)?.display??item.answer;
      frame.replaceChildren(label,node('p','',item.prompt),draw(data,true),node('b','','答え　'+value));
      if(item.explanation&&item.explanation!==data.caption)frame.append(node('p','explain',item.explanation));
      count.textContent=(page+1)+' / '+pages.length;
      previous.disabled=page===0;
      next.disabled=page===pages.length-1;
    }
    const reveal=()=>heading.scrollIntoView({block:'start'});
    previous.onclick=()=>{page--;display();reveal()};
    next.onclick=()=>{page++;display();reveal()};
    nav.append(previous,count,next);
    section.append(heading,nav,frame);
    section.ontoggle=()=>{
      if(section.open){display();reveal()}
    };
    byId('resultPackStarsNote').after(section);
  }
  window.StudyFigures=Object.freeze({register:painter=>painters.push(painter),describe,present,retry,review});
})();
