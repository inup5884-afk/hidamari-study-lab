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
  function present(item,solved=false,interactive=true){
    dismiss();
    disposeJump?.();
    const panel=byId('question').parentElement;
    panel.querySelector('.study-figure')?.remove();
    const data=describe(item,solved);
    panel.classList.toggle('with-figure',!!data);
    panel.classList.toggle('figure-given',!!data&&!solved);
    if(data){
      const image=draw(data,solved);
      if(interactive)enlarge(image,data,item,solved);
      byId('question').after(image);
      monitorPanel(panel,image,solved);
    }
    panel.scrollTop=0;
  }
  function retry(item){
    const panel=byId('retryExplainPanel');
    panel.querySelector('.study-figure')?.remove();
    const data=describe(item,true);
    if(data){
      const image=draw(data,true);
      enlarge(image,data,item,true);
      byId('retryRoundAnswer').after(image);
    }
    panel.closest('.card').scrollTop=0;
  }
  const icons={
    book:'M3 5q4-2 9 1 5-3 9-1v15q-4-2-9 1-5-3-9-1z M12 6v15 M6 10h3 M6 14h3 M15 10h3 M15 14h3',
    plus:'M10 3a7 7 0 1 0 0 14 7 7 0 1 0 0-14M15 15l6 6M7 10h6M10 7v6',
    minus:'M10 3a7 7 0 1 0 0 14 7 7 0 1 0 0-14M15 15l6 6M7 10h6',
    next:'m9 5 7 7-7 7',prev:'m15 5-7 7 7 7',close:'M6 6l12 12M6 18 18 6'
  };
  function icon(key){
    const mark=node('span','figure-icon');
    mark.setAttribute('aria-hidden','true');
    mark.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[key]+'"/></svg>';
    return mark;
  }
  function action(cls,label,fn){
    const b=node('button',cls,label);
    b.type='button';b.onclick=fn;
    return b;
  }
  let activeBook;
  function dismiss(){
    if(!activeBook)return;
    const {dialog,clock}=activeBook;
    clock?.disconnect();
    activeBook=null;
    dialog.close();
    dialog.remove();
  }
  function navigation(state){
    if(activeBook?.review){dismiss();return true}
    dismiss();
    if(!state?.figureReview)return false;
    if(byId('game').dataset.state==='results')byId('figureReview')?.click();
    return true;
  }
  function enlarge(figure,data,item,solved){
    const button=action('figure-open','',()=>openBook([{item,data}],solved,false));
    button.setAttribute('aria-label',solved?'図と解説を大きく見る':'問題と図を大きく見る');
    button.append(icon('plus'));
    figure.append(button);
  }
  function openBook(rows,solved,review){
    if(activeBook)return;
    const dialog=node('dialog','figure-book');
    dialog.id='figureBook';
    activeBook={dialog,review};
    const back=()=>{
      if(review&&history.state?.figureReview)history.back();
      else dismiss();
    };
    dialog.oncancel=e=>{e.preventDefault();back()};
    const head=node('header','');
    const title=node('h2','',review?'図でふり返る':solved?'解説を読む':'問題と図');
    title.id='figureBookTitle';
    dialog.setAttribute('aria-labelledby',title.id);
    const close=action('figure-close','閉じる',back);
    close.prepend(icon('close'));
    head.append(icon('book'),title,close);
    dialog.append(head);
    const exam=byId('examClock');
    if(!solved&&!exam.hidden&&byId('game').dataset.state==='playing'){
      const remaining=node('span','figure-time',exam.textContent);
      head.insertBefore(remaining,close);
      activeBook.clock=new MutationObserver(()=>remaining.textContent=exam.textContent);
      activeBook.clock.observe(exam,{childList:true,characterData:true,subtree:true});
    }
    const missed=rows.filter(row=>row.miss);
    let list=rows,page=Math.max(0,list.indexOf(missed[0]));
    const frame=node('div','figure-pages');
    frame.tabIndex=0;
    const nav=node('footer','figure-nav');
    const step=by=>{
      if(!review||page+by<0||page+by>=list.length)return;
      page+=by;display();
    };
    const previous=action('','前へ',()=>step(-1)),next=action('','次へ',()=>step(1));
    previous.prepend(icon('prev'));next.append(icon('next'));
    const count=node('span','');
    count.setAttribute('aria-live','polite');
    if(review&&missed.length&&missed.length!==rows.length){
      const tabs=node('div','figure-tabs');
      for(const [group,label] of [[rows,'すべて'],[missed,'ミスだけ']]){
        const pick=action('',label+'　'+group.length+'問',()=>{
          const current=list[page];
          list=group;page=Math.max(0,list.indexOf(current));
          for(const b of tabs.children)b.setAttribute('aria-pressed',String(b===pick));
          display();
        });
        pick.setAttribute('aria-pressed',String(list===group));
        tabs.append(pick);
      }
      dialog.append(tabs);
    }
    dialog.append(frame,nav);
    if(review)nav.append(previous,count,next);
    else nav.append(action('return-figure',solved?'解説を閉じる':'問題に戻る',back));
    dialog.onkeydown=e=>{
      e.stopPropagation();
      if(e.altKey||e.ctrlKey||e.metaKey||frame.querySelector('.magnified'))return;
      if(e.key==='ArrowLeft')step(-1);
      if(e.key==='ArrowRight')step(1);
    };
    function display(){
      const {item,data,index,miss}=list[page];
      frame.replaceChildren();
      if(review){
        const status=miss?(miss.timeout?'時間切れ':'もう一度確認'):'正解';
        frame.append(node('strong',miss?'is-miss':'','第'+(index+1)+'問　'+status));
      }
      const figure=draw(data,solved);
      const viewport=node('div','figure-viewport');
      const source=figure.firstElementChild;
      source.replaceWith(viewport);
      viewport.append(source);
      const commands=node('div','figure-tools');
      const zoom=action('figure-zoom','',()=>{
        const big=viewport.classList.toggle('magnified');
        zoom.setAttribute('aria-pressed',String(big));
        zoom.replaceChildren(icon(big?'minus':'plus'),big?'元の大きさ':'図を拡大');
        viewport.tabIndex=big?0:-1;
        viewport.scrollLeft=(viewport.scrollWidth-viewport.clientWidth)/2;
        commands.firstChild.textContent=big?'左右に動かせます':'';
        viewport.scrollIntoView({block:'nearest'});
      });
      zoom.append(icon('plus'),'図を拡大');
      zoom.setAttribute('aria-pressed','false');
      commands.append(node('span',''),zoom);
      frame.append(node('p','figure-prompt',item.prompt),figure,commands);
      if(solved){
        const value=item.choices?.find(row=>row.value===item.answer)?.display??item.answer;
        const solution=node('div','figure-answer');
        if(miss){
          const yours=node('div','figure-yours');
          yours.append(node('small','','あなたの答え'),node('b','',miss.timeout?'時間切れ':miss.label));
          solution.append(yours);
        }
        const correct=node('div','');
        correct.append(node('small','','正解'),node('b','',value));
        solution.append(correct);
        frame.append(solution);
        if(item.explanation&&item.explanation!==data.caption)frame.append(node('p','explain',item.explanation));
      }
      count.textContent=(page+1)+' / '+list.length;
      previous.disabled=page===0;
      next.disabled=page===list.length-1;
      frame.scrollTop=0;
    }
    display();
    document.body.append(dialog);
    if(review&&!history.state?.figureReview)history.pushState({...history.state,figureReview:true},'');
    dialog.showModal();
    close.focus({preventScroll:true});
  }
  function review(items,mistakes){
    dismiss();
    disposeJump?.();
    byId('figureReview')?.remove();
    const pages=[];
    items.forEach((item,index)=>{
      const data=describe(item,true);
      if(data)pages.push({data,item,index,miss:mistakes.get(index)});
    });
    if(!pages.length)return;
    const wrong=pages.filter(row=>row.miss).length;
    const entry=action('figure-review','',()=>openBook(pages,true,true));
    entry.id='figureReview';
    entry.setAttribute('aria-haspopup','dialog');
    const label=node('span','');
    label.append(node('strong','','図でふり返る'),node('small','',pages.length+'問'+(wrong?'　ミス '+wrong+'問から確認':'')));
    entry.append(icon('book'),label,icon('next'));
    byId('resultPackStarsNote').after(entry);
  }
  window.StudyFigures=Object.freeze({register:painter=>painters.push(painter),describe,present,retry,review,dismiss,navigation});
})();
