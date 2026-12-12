(function () {
  'use strict';
  const KEY = 'hidamari.rhythm.timing.v1';
  const clamp = n => Math.max(-150, Math.min(150, Number.isFinite(+n) ? +n : 0));
  function load() { try { const v = JSON.parse(localStorage.getItem(KEY)); return { audioOffsetMs: clamp(v.audioOffsetMs), inputOffsetMs: clamp(v.inputOffsetMs) }; } catch (_) { return { audioOffsetMs: 0, inputOffsetMs: 0 }; } }
  function save(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (_) {} }
  function median(clicks, taps, audioOffsetMs) {
    const diffs = [], used = new Array(taps.length).fill(false), offset = (audioOffsetMs || 0) / 1000;
    for (let i = 0; i < clicks.length; i++) {
      const target = clicks[i] + offset; let best = -1, distance = Infinity;
      for (let j = 0; j < taps.length; j++) { const d = Math.abs(taps[j] - target); if (!used[j] && d < distance) { distance = d; best = j; } }
      if (best >= 0 && distance <= 0.2) { used[best] = true; if (i >= 2) diffs.push((taps[best] - target) * 1000); }
    }
    if (diffs.length < 8) return null;
    diffs.sort((a,b) => a-b); const m = diffs.length >> 1;
    return clamp(Math.round(diffs.length % 2 ? diffs[m] : (diffs[m-1]+diffs[m])/2));
  }
  function click(ctx, at, destination) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.12, at); g.gain.exponentialRampToValueAtTime(.001, at + .07); o.connect(g).connect(destination); o.start(at); o.stop(at + .08); return o; }
  function mount(root, ctx, onChange, destination = ctx.destination) {
    const values = load(); let timer = 0, frame = 0, running = false, mode = 0, start = 0, taps = [], clicks = [], sources = [], clock, generation = 0;
    root.innerHTML = `<h2>タイミング調整</h2><p>音と画面を合わせて、心地よくトン。</p><div class="steps"><button data-step="0">1 音と画面</button><button data-step="1">2 タップ</button></div><div class="cal-body"><div class="flash" aria-label="拍のリング">♪</div><p class="cal-help"></p><button class="cal-start">メトロノームを鳴らす</button><button class="cal-tap" hidden>音に合わせてトン！</button><p class="cal-result" aria-live="polite"></p></div><div class="controls"><label>音と画面 <output class="audio-value"></output><input class="audio-range" type="range" min="-150" max="150" step="5"></label><div><button data-adjust="audioOffsetMs:-5">−5</button><button data-adjust="audioOffsetMs:5">＋5</button></div><label>タップ <output class="input-value"></output><input class="input-range" type="range" min="-150" max="150" step="5"></label><div><button data-adjust="inputOffsetMs:-5">−5</button><button data-adjust="inputOffsetMs:5">＋5</button></div><button class="reset">リセット</button></div>`;
    const q = s => root.querySelector(s), ring = q('.flash'), result = q('.cal-result');
    function render() { q('.audio-value').textContent = values.audioOffsetMs + ' ms'; q('.input-value').textContent = values.inputOffsetMs + ' ms'; q('.audio-range').value = values.audioOffsetMs; q('.input-range').value = values.inputOffsetMs; q('.cal-help').textContent = mode ? '音だけを聴いて12拍トン。最初の2拍は練習です。' : '音とリングが重なるようにスライダーを動かそう。＋でリングが遅れます。'; q('.cal-start').textContent = mode ? 'タップテストを始める' : 'メトロノームを鳴らす'; q('.cal-tap').hidden = !mode || !running; root.querySelectorAll('[data-step]').forEach(b => b.classList.toggle('selected', +b.dataset.step === mode)); }
    function changed() { save(values); render(); if (onChange) onChange(values); }
    function stop() { generation++; running = false; clearTimeout(timer); cancelAnimationFrame(frame); for (const source of sources) { try { source.stop(); } catch (_) {} } sources = []; ring.classList.remove('lit'); render(); }
    function animate(p) { if (!running) return; const elapsed = clock.audioAt(p) - start - values.audioOffsetMs / 1000; ring.classList.toggle('lit', !mode && elapsed >= 0 && elapsed % .6 < .12); frame = requestAnimationFrame(animate); }
    async function begin() { stop(); const token=generation; await ctx.resume(); if(token!==generation)return; clock = new window.HidamariTiming.Clock(ctx); running = true; taps = []; clicks = []; start = ctx.currentTime + .3; const count = mode ? 12 : 32; for (let i = 0; i < count; i++) { clicks.push(start + i*.6); sources.push(click(ctx, clicks[i], destination)); } render(); frame = requestAnimationFrame(animate); timer = setTimeout(() => { if (mode) { const m = median(clicks, taps, values.audioOffsetMs); if (m === null) result.textContent = '有効なタップが8回未満でした。もういちど試してね。'; else { values.inputOffsetMs = m; changed(); result.textContent = '測定できたよ！ タップ補正 ' + m + ' ms'; } } stop(); }, (count*.6+.5)*1000); }
    q('.cal-start').onclick = begin;
    q('.cal-tap').onpointerdown = e => { if (running) taps.push(clock.audioAt(clock.normalizeTimestamp(e.timeStamp))); };
    root.querySelectorAll('[data-step]').forEach(b => b.onclick = () => { stop(); mode = +b.dataset.step; result.textContent = ''; render(); });
    root.querySelectorAll('[data-adjust]').forEach(b => b.onclick = () => { const [key, n] = b.dataset.adjust.split(':'); values[key] = clamp(values[key] + +n); changed(); });
    q('.audio-range').oninput = e => { values.audioOffsetMs = clamp(+e.target.value); changed(); }; q('.input-range').oninput = e => { values.inputOffsetMs = clamp(+e.target.value); changed(); };
    q('.reset').onclick = () => { values.audioOffsetMs = values.inputOffsetMs = 0; changed(); }; render();
    return { values, stop };
  }
  window.HidamariCalibration = { load, save, median, mount };
}());

