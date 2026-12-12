// Show one round's size separately from the number of questions in the library.
(() => {
  'use strict';
  const css=document.createElement('style');
  css.textContent=`
    #subjectScreen.is-catalog .subject-pack-list .pack-art-tile .pack-heading{
      flex-flow:column nowrap;align-items:center;gap:4px
    }
    #subjectScreen.is-catalog .subject-pack-list .pack-heading .pack-heading-title{flex:none}
    #subjectScreen.is-catalog .pack-heading .run-summary{
      display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:2px 6px
    }
    #subjectScreen.is-catalog .subject-pack-list .run-summary .pack-stars{
      font-size:12px;letter-spacing:0;color:#674615
    }
    #subjectScreen.is-catalog .run-count{
      background:#fff;border:1px solid #99c5bc;border-radius:8px;padding:2px 5px;
      font:800 clamp(11px,3.2vw,14px)/1.2 ZenRound,sans-serif;color:#114c48;white-space:nowrap
    }
    #subjectScreen.is-catalog .subject-pack-list .pack-art-tile .pack-meta{
      font:700 clamp(11px,3vw,13px)/1.25 ZenRound,sans-serif;color:#294947;text-wrap:balance
    }
    #subjectScreen.is-catalog .pack-art-tile .pack-meta span{display:inline-block}
    #subjectScreen.is-catalog .subject-pack-list .pack-art-tile .pack-completion{
      align-self:center;margin:0;padding:1px 6px;font-size:11px
    }
    #game #startScreen #startTitle{text-wrap:balance}
    #game #startScreen #startRecord.run-goal{
      display:grid;grid-template-columns:1fr 1fr 1.25fr;align-items:stretch;gap:0;
      border-radius:15px;border:1px solid #96cdc3;background:#f5fffc;padding:4px;
      color:#143f43;margin:0;font:700 13px/1.3 ZenRound,sans-serif;text-align:center
    }
    #startRecord.run-goal>span{display:grid;align-content:center;gap:1px;padding:3px 0}
    #startRecord.run-goal>span+span:not(:last-child){border-left:1px solid #bfdfdb}
    #startRecord.run-goal strong{font-size:clamp(16px,4.6vw,20px);color:#104f4e}
    #startRecord.run-goal>span:last-child{background:#ffe68c;border-radius:11px;color:#543b0e}
    #startRecord.run-goal>span:last-child strong{color:inherit}
    @media(max-height:710px) {
      #game #startScreen .card{gap:8px;padding-top:3px}
      #game #startScreen .pace-option{min-height:104px;padding:5px 3px}
      #game #startScreen .pace-option svg{width:39px}
      #game #startScreen #startDescription{font-size:14px}
      #game #startScreen #startTitle{font-size:21px}
    }
  `;
  document.head.append(css);

  // Same cap as loadGameData(). The two legacy activities use the 128-beat
  // sun-step chart, with a word every 8 beats or a calculation every 16.
  function round(packId,available,step){
    if(packId==='study.en.spelling')return [Math.ceil(128/(step||8)),'語'];
    if(packId==='study.math100')return [Math.ceil(128/(step||16)),'問'];
    return [Math.min(12,Number(available)),'問'];
  }
  function span(text,cls){
    const node=document.createElement('span');
    node.textContent=text;
    if(cls)node.className=cls;
    return node;
  }

  function tile(button,pack){
    const meta=button.querySelector('.pack-meta');
    const stars=button.querySelector('.pack-stars');
    if(!meta||!stars||button.querySelector('.run-summary'))return;
    const [count,unit]=round(pack.id,pack.questionCount);
    if(!Number.isSafeInteger(count)||count<1)return;
    const line=span('','run-summary');
    stars.replaceWith(line);
    line.append(stars,span('1回 '+count+unit,'run-count'));
    const total=pack.id==='study.math100'?'自動出題':'収録 '+pack.questionCount+unit;
    const grades=(pack.gradeBand||[]).join('・');
    meta.replaceChildren();
    if(grades)meta.append(span(grades),' ');
    meta.append(span(total));
  }

  function beforeStart(host,info){
    const row=host.querySelector('#startRecord');
    if(!row)return;
    row.classList.remove('run-goal');
    row.removeAttribute('title');
    if(info.error)return; // Leave the original storage warning in place.
    const [count,unit]=round(info.packId,info.itemCount,info.beatStep);
    if(!Number.isSafeInteger(count)||count<1)return;
    const best=info.record?.best?.correctCount;
    const played=Number.isSafeInteger(best)&&best>=0;
    const perfect=played&&best>=count;
    // A first try aims for half the set. Then one more correct answer is
    // enough to beat this pack's record for the selected grade.
    const aim=played?Math.min(count,best+1):Math.ceil(count/2);
    const result=unit==='語'?'完成':'正解';
    function stat(caption,value){
      const block=span(caption);
      const score=document.createElement('strong');
      score.textContent=value;
      block.append(score);
      return block;
    }
    row.classList.add('run-goal');
    if(played)row.title='完走 '+info.record.completions+'回';
    row.replaceChildren(
      stat('今回',count+unit),
      stat('自己ベスト',played?best+unit:'初挑戦'),
      stat(perfect?'もう一度':played?'更新目標':'まずは',perfect?'満点':aim+unit+result)
    );
  }
  window.RunGoal={beforeStart,tile};
})();
