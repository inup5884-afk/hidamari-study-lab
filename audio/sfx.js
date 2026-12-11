(function (global) {
  'use strict';

  var NAMES = [
    'uiTap', 'uiSelect', 'uiBack', 'cardBounce', 'countdown3', 'countdown2',
    'countdown1', 'countdownGo', 'stamp', 'confetti', 'newRecord',
    'fullCombo', 'allPerfect', 'meow', 'meow2', 'meow3', 'pause', 'resume', 'missSoft'
  ];
  var LIMIT = Math.pow(10, -3 / 20);
  var buffers = Object.create(null);
  var master = null;
  var audioContext = null;
  var ready = null;

  function hz(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }
  function tone(ctx, out, t, midi, len, shape, level, opts) {
    opts = opts || {};
    var osc = ctx.createOscillator();
    var amp = ctx.createGain();
    var end = t + len;
    osc.type = shape || 'sine';
    if (opts.startMidi !== undefined) {
      osc.frequency.setValueAtTime(hz(opts.startMidi), t);
      osc.frequency.exponentialRampToValueAtTime(hz(midi), Math.max(t + 0.025, t + len * 0.72));
    } else osc.frequency.setValueAtTime(hz(midi), t);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.linearRampToValueAtTime(level, t + Math.min(0.012, len * 0.16));
    amp.gain.setValueAtTime(level * (opts.sustain || 0.62), Math.max(t + 0.018, end - len * 0.24));
    amp.gain.exponentialRampToValueAtTime(0.0001, end);
    osc.connect(amp);
    amp.connect(out);
    osc.start(t);
    osc.stop(end + 0.004);
  }
  function noise(ctx, out, t, len, level, filterHz, seed) {
    var n = Math.max(1, Math.ceil(ctx.sampleRate * len));
    var b = ctx.createBuffer(1, n, ctx.sampleRate);
    var d = b.getChannelData(0), state = seed >>> 0 || 19;
    for (var i = 0; i < n; i++) {
      state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
      d[i] = ((state >>> 0) / 2147483648 - 1) * (1 - i / n);
    }
    var src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), amp = ctx.createGain();
    src.buffer = b;
    filter.type = 'lowpass'; filter.frequency.value = filterHz;
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.linearRampToValueAtTime(level, t + Math.min(0.008, len * 0.2));
    amp.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(filter); filter.connect(amp); amp.connect(out);
    src.start(t); src.stop(t + len + 0.002);
  }
  function sequence(ctx, out, notes, step, len, wave, level) {
    for (var i = 0; i < notes.length; i++) if (notes[i] !== null) tone(ctx, out, i * step, notes[i], len, wave || 'sine', level);
  }
  function renderOne(name, Offline) {
    var duration = name === 'allPerfect' ? 3.25 : name === 'fullCombo' ? 2.8 : name === 'newRecord' ? 1.45 : name.indexOf('meow') === 0 ? 0.95 : 0.72;
    var rate = 44100, frames = Math.ceil(duration * rate), ctx = new Offline(1, frames, rate);
    var bus = ctx.createGain(); bus.gain.value = 0.72; bus.connect(ctx.destination);
    // In-song sounds use only the root, fifth and octave of C so they sit in
    // both major and minor songs. Results fanfares keep their major thirds.
    var C = 60;
    switch (name) {
      case 'uiTap':
        tone(ctx, bus, 0.008, 48, 0.10, 'triangle', 0.29, { startMidi: 54, sustain: 0.3 });
        tone(ctx, bus, 0.008, 72, 0.065, 'sine', 0.11, { startMidi: 79, sustain: 0.25 }); break;
      case 'uiSelect':
        tone(ctx, bus, 0.015, C + 12, 0.26, 'sine', 0.20); tone(ctx, bus, 0.13, C + 19, 0.34, 'triangle', 0.16); break;
      case 'uiBack':
        tone(ctx, bus, 0.012, C + 19, 0.19, 'sine', 0.16, { startMidi: C + 16 });
        tone(ctx, bus, 0.12, C + 12, 0.22, 'triangle', 0.14); break;
      case 'cardBounce':
        tone(ctx, bus, 0.012, 55, 0.15, 'sine', 0.22, { startMidi: 60, sustain: 0.26 });
        tone(ctx, bus, 0.045, C + 16, 0.24, 'triangle', 0.17, { startMidi: C + 12 }); break;
      case 'countdown3': case 'countdown2': case 'countdown1':
        var num = Number(name.slice(-1));
        var step = [C + 12, C + 5, C][num - 1]; // 3,2,1 -> G4, C5, G5
        tone(ctx, bus, 0.012, step + 7, 0.34, 'triangle', 0.20);
        tone(ctx, bus, 0.018, step + 19, 0.29, 'sine', 0.08); break;
      case 'countdownGo':
        sequence(ctx, bus, [C + 12, C + 19, C + 24, C + 31], 0.075, 0.36, 'triangle', 0.17);
        tone(ctx, bus, 0.24, C + 36, 0.42, 'sine', 0.09); break;
      case 'stamp':
        tone(ctx, bus, 0.012, 43, 0.22, 'sine', 0.30, { startMidi: 50, sustain: 0.24 });
        tone(ctx, bus, 0.02, C + 12, 0.25, 'triangle', 0.16);
        tone(ctx, bus, 0.16, C + 24, 0.32, 'sine', 0.10); break;
      case 'confetti':
        [0, .07, .14, .23, .33, .44].forEach(function (at, i) {
          tone(ctx, bus, at, [C + 24, C + 19, C + 31, C + 24, C + 36, C + 31][i], .25, 'sine', .105);
        });
        noise(ctx, bus, .025, .39, .028, 9000, 51); break;
      case 'newRecord': sequence(ctx, bus, [C + 12, C + 16, C + 19, C + 24, C + 28], .20, .34, 'triangle', .15); break;
      case 'fullCombo':
        sequence(ctx, bus, [C + 12, C + 16, C + 19, C + 16, C + 19, C + 24, C + 28], .22, .42, 'triangle', .15);
        tone(ctx, bus, 1.58, C + 24, .85, 'sine', .11); break;
      case 'allPerfect':
        sequence(ctx, bus, [C + 12, C + 16, C + 19, C + 24, C + 19, C + 24, C + 28, C + 31, C + 36], .205, .47, 'triangle', .145);
        tone(ctx, bus, 2.02, C + 36, .95, 'sine', .105); tone(ctx, bus, 2.02, C + 31, .95, 'triangle', .055); break;
      case 'meow': case 'meow2': case 'meow3':
        // A gentle rising then falling glide gives a clear, non-realistic kitten vowel.
        var variant = name === 'meow2' ? 2 : name === 'meow3' ? 3 : 1;
        tone(ctx, bus, .015, 71 + variant, .68, 'sine', .18, { startMidi: 63 + variant, sustain: .72 });
        tone(ctx, bus, .018, 78 + variant, .55, 'triangle', .055, { startMidi: 69 + variant, sustain: .62 });
        tone(ctx, bus, .54, 66 + variant, .30, 'sine', .10, { startMidi: 71 + variant, sustain: .4 }); break;
      case 'pause':
        tone(ctx, bus, .014, C + 19, .20, 'sine', .15, { startMidi: C + 24 });
        tone(ctx, bus, .11, C + 12, .25, 'triangle', .12, { startMidi: C + 19 }); break;
      case 'resume':
        tone(ctx, bus, .014, C + 12, .21, 'sine', .14, { startMidi: C + 7 });
        tone(ctx, bus, .12, C + 19, .28, 'triangle', .15, { startMidi: C + 12 }); break;
      case 'missSoft':
        noise(ctx, bus, .015, .20, .075, 1250, 88);
        tone(ctx, bus, .012, C - 5, .22, 'sine', .10, { startMidi: C, sustain: .28 }); break;
    }
    return ctx.startRendering().then(function (buffer) {
      var data = buffer.getChannelData(0), peak = 0;
      // A 5 ms edge ramp guarantees a clean buffer boundary even for transient samples.
      var fade = Math.floor(rate * 0.005);
      for (var i = 0; i < data.length; i++) {
        var edge = Math.min(1, i / fade, (data.length - 1 - i) / fade);
        data[i] *= Math.max(0, edge);
        peak = Math.max(peak, Math.abs(data[i]));
      }
      if (peak > LIMIT) {
        var scale = LIMIT / peak;
        for (var j = 0; j < data.length; j++) data[j] *= scale;
      }
      return { buffer: buffer, peak: Math.min(peak, LIMIT) };
    });
  }

  function init(ctx) {
    if (!ctx || typeof ctx.createBufferSource !== 'function') return Promise.reject(new Error('init requires an AudioContext'));
    if (ready && audioContext === ctx) return ready;
    if (ready && audioContext !== ctx) return Promise.reject(new Error('HidamariSfx is already initialized with another context'));
    audioContext = ctx;
    master = ctx.createGain(); master.gain.value = 0.72; master.connect(ctx.destination);
    var Offline = global.OfflineAudioContext || global.webkitOfflineAudioContext;
    if (!Offline) return Promise.reject(new Error('OfflineAudioContext is unavailable'));
    ready = Promise.all(NAMES.map(function (name) {
      return renderOne(name, Offline).then(function (result) { buffers[name] = result.buffer; });
    })).then(function () { return api; });
    return ready;
  }

  function play(name, when, options) {
    if (!audioContext || !buffers[name]) throw new Error('Call HidamariSfx.init(ctx) before play');
    options = options || {};
    var source = audioContext.createBufferSource();
    source.buffer = buffers[name];
    source.playbackRate.value = Math.max(0.25, Math.min(4, Number(options.rate) || 1));
    var at = when === undefined ? audioContext.currentTime : when;
    // Each play gets its own gain node so one sound's level never touches another's.
    var level = options.gain === undefined ? 1 : Math.max(0, Math.min(1, Number(options.gain) || 0));
    var amp = audioContext.createGain();
    amp.gain.value = level;
    source.connect(amp);
    amp.connect(master);
    // addEventListener keeps game.js free to assign source.onended itself.
    source.addEventListener('ended', function () { source.disconnect(); amp.disconnect(); });
    source.start(at);
    return source;
  }

  var api = { init: init, play: play, names: NAMES.slice() };
  global.HidamariSfx = api;
}(window));
