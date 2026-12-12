(function () {
  'use strict';
  function mount(root, ctx, getOffsets, destination = ctx.destination) {
    let clock, judge, frame, start, sources = [], generation = 0, feedbackIndex = 0, noteVisible = true, positionIndex = -1;
    let queuedGeneration = -1;
    root.innerHTML = `<h2>はじめてのれんしゅう</h2><p class="tutorial-lead">足あとが肉球に重なったらトン！</p><div class="practice"><span class="practice-note">🐾</span><button class="practice-paw" aria-label="練習でタップ">🐾</button></div><p class="feedback" aria-live="polite">ゆっくり3回、いっしょにやってみよう。</p><div class="actions"><button class="practice-start">れんしゅう</button><button class="practice-skip">スキップ</button></div>`;
    const q = s => root.querySelector(s), note = q('.practice-note'), feedback = q('.feedback'), feedbackText=feedback.firstChild;
    const positions=Array.from({length:751},(_,i)=>(i/10)+'%'), noteStyle=note.style;
    const frameTimes=new Float64Array(3);
    const beats=new Float64Array([1.5,3,4.5]);
    const messages=['おっと、つぎは音を聴いてみよう','ぴったり！ にゃいす！','ちょっと早いよ','ちょっと遅いよ'];
    const finished=messages.map(message=>message+'　れんしゅうおしまい！ もういちどもできるよ。');
    function stop() { generation++; cancelAnimationFrame(frame); for (let i=0;i<sources.length;i++) { try { sources[i].stop(); } catch (_) {} } sources.length=0; if(noteVisible){noteStyle.visibility = 'hidden';noteVisible=false} clock = null; }
    function draw(p) {
      if (!clock) return;
      const active=clock.readFrame(p,frameTimes);
      // Let pending input settle before applying the display clock's miss cutoff.
      if (!judge.queueLength) judge.updateAt(frameTimes,2,active);
      if (judge.cursor >= 3) { feedbackText.nodeValue=finished[feedbackIndex]; stop(); return; }
      const distance=judge.times[judge.cursor]-frameTimes[1], visible=distance<=1.4&&distance>=-.15;
      if(visible!==noteVisible){noteStyle.visibility=visible?'visible':'hidden';noteVisible=visible}
      if(visible){
        const index=Math.round(Math.max(5,Math.min(75,(1-distance/1.4)*75))*10);
        if(index!==positionIndex){noteStyle.top=positions[index];positionIndex=index}
      }
      frame=requestAnimationFrame(draw);
    }
    function updateFeedback(i,code,classification) {
      feedbackIndex=classification;
      feedbackText.nodeValue=messages[feedbackIndex];
    }
    function flushInput() {
      if (clock && queuedGeneration === generation) judge.flushInput();
      queuedGeneration = -1;
    }
    function queueInput() {
      if (queuedGeneration === generation) return;
      queuedGeneration = generation;
      queueMicrotask(flushInput);
    }
    const startButton=q('.practice-start');
    startButton.onclick=async()=>{
      stop();
      const token=generation;
      await ctx.resume();
      if(token!==generation)return;
      clock=new window.HidamariTiming.Clock(ctx,getOffsets());
      start=ctx.currentTime+.5;
      clock.start(start);
      judge=new window.HidamariTiming.Judge(beats,updateFeedback,{timingDelta:false,feedbackWindow:.015});
      for(const t of beats){
        const at=start+t+clock.audioOffsetMs/1000,o=ctx.createOscillator(),gain=ctx.createGain();
        o.frequency.value=660;
        gain.gain.setValueAtTime(.1,at);
        gain.gain.exponentialRampToValueAtTime(.001,at+.07);
        o.connect(gain).connect(destination);
        o.start(at);o.stop(at+.08);sources.push(o);
      }
      startButton.textContent='もういちど';
      feedbackText.nodeValue='足あとを見てトン！';
      frame=requestAnimationFrame(draw);
    };
    const paw = q('.practice-paw');
    paw.onpointerdown = e => { if (clock && clock.active(performance.now())) { try { paw.setPointerCapture(e.pointerId); } catch (_) {} if (judge.pointerDown(e.pointerId, clock.inputTime(clock.normalizeTimestamp(e.timeStamp)))) queueInput(); } };
    paw.addEventListener('lostpointercapture', e => { if (judge) judge.pointerUp(e.pointerId); });
    window.addEventListener('pointerup', e => { if (judge) judge.pointerUp(e.pointerId); });
    window.addEventListener('pointercancel', e => { if (judge) judge.pointerUp(e.pointerId); });
    window.addEventListener('keydown', e => { if (e.code === 'Space' && clock && clock.active(performance.now())) { e.preventDefault(); if (judge.keyDown(e, clock.inputTime(clock.normalizeTimestamp(e.timeStamp)))) queueInput(); } });
    q('.practice-skip').onclick = () => { stop(); feedbackText.nodeValue = 'スキップしました。いつでも練習できるよ。'; };
    return { stop };
  }
  window.HidamariTutorial = { mount };
}());

