(function (global) {
  'use strict';

  var SONGS = {
    'sun-step': { id: 'sun-step', title: 'おひさまステップ', bpm: 120, key: 'G major', rootMidi: 67, seconds: 64, beats: 128, meter: 4, scale: [0, 2, 4, 5, 7, 9, 11], waveform: 'square' },
    'hidamari-stroll': { id: 'hidamari-stroll', title: 'ひだまりさんぽ', bpm: 108, key: 'C major', rootMidi: 72, seconds: 128 * 60 / 108, beats: 128, meter: 4, scale: [0, 2, 4, 5, 7, 9, 11], waveform: 'sine' },
    'nap-musicbox': { id: 'nap-musicbox', title: 'おひるねオルゴール', bpm: 96, key: 'F major', rootMidi: 65, seconds: 80, beats: 128, meter: 4, scale: [0, 2, 4, 5, 7, 9, 11], waveform: 'triangle' },
    'nekojarashi-polka': { id: 'nekojarashi-polka', title: 'ねこじゃらしポルカ', bpm: 132, key: 'D major', rootMidi: 62, seconds: 60, beats: 132, meter: 4, scale: [0, 2, 4, 5, 7, 9, 11], style: 'polka', waveform: 'square' },
    'ameagari-waltz': { id: 'ameagari-waltz', title: 'あめあがりワルツ', bpm: 90, key: 'A-flat major', rootMidi: 68, seconds: 76, beats: 114, meter: 3, scale: [0, 2, 4, 5, 7, 9, 11], style: 'waltz', waveform: 'sine' },
    'yoru-no-sakana-matsuri': { id: 'yoru-no-sakana-matsuri', title: 'よるのさかなまつり', bpm: 112, key: 'D minor, happy ending', rootMidi: 62, seconds: 128 * 60 / 112, beats: 128, meter: 4, scale: [0, 2, 3, 5, 7, 8, 10], style: 'swing', waveform: 'triangle' }
  };
  var currentJob = null, runningJob = null;
  var renderTail = Promise.resolve();
  function liveRequest(check) { return !check || check(); }
  function hasLiveRequest(job) { return job.requests.some(liveRequest); }
  function superseded() { return new DOMException('Superseded', 'AbortError'); }

  function frequency(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }
  function sectionAt(bar, bars) {
    var p = bar / bars;
    return p < 0.125 ? 0 : p < 0.5 ? 1 : p < 0.875 ? 2 : 3;
  }
  function scheduleTone(ctx, destination, when, hz, duration, waveform, volume, decay) {
    var osc = ctx.createOscillator();
    var amp = ctx.createGain();
    osc.type = waveform;
    osc.frequency.setValueAtTime(hz, when);
    amp.gain.setValueAtTime(0.0001, when);
    amp.gain.exponentialRampToValueAtTime(volume, when + 0.008);
    amp.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    osc.connect(amp);
    amp.connect(destination);
    osc.start(when);
    osc.stop(when + duration + 0.015);
  }

  function scheduleKick(ctx, destination, when, beatDuration, analysisDestination) {
    var osc = ctx.createOscillator();
    var amp = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(105, when);
    osc.frequency.exponentialRampToValueAtTime(48, when + 0.105);
    amp.gain.setValueAtTime(0.0001, when);
    amp.gain.exponentialRampToValueAtTime(0.17, when + 0.003);
    amp.gain.exponentialRampToValueAtTime(0.0001, when + Math.min(0.15, beatDuration * 0.48));
    osc.connect(amp);
    amp.connect(destination);
    if (analysisDestination) amp.connect(analysisDestination);
    osc.start(when);
    osc.stop(when + 0.17);
  }

  function scheduleHat(ctx, destination, when, duration, seed) {
    // Quantize both the source start and gain envelope to a sample boundary.
    when = Math.round(when * ctx.sampleRate) / ctx.sampleRate;
    var frames = Math.max(1, Math.ceil(ctx.sampleRate * 0.055));
    var noise = ctx.createBufferSource();
    var buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    var randomState = (seed >>> 0) || 1;
    for (var i = 0; i < frames; i++) {
      randomState ^= randomState << 13;
      randomState ^= randomState >>> 17;
      randomState ^= randomState << 5;
      data[i] = ((randomState >>> 0) / 2147483648 - 1) * (1 - i / frames);
    }
    noise.buffer = buffer;
    var filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6500;
    var amp = ctx.createGain();
    var envelopeStart = Math.max(0, when - 0.002);
    amp.gain.setValueAtTime(0.0001, envelopeStart);
    amp.gain.linearRampToValueAtTime(0.045, when + 0.002);
    amp.gain.exponentialRampToValueAtTime(0.0001, when + Math.min(0.052, duration));
    noise.connect(filter);
    filter.connect(amp);
    amp.connect(destination);
    noise.start(when);
    noise.stop(when + 0.06);
  }

  function noteFor(song, bar, beatInBar, section) {
    var motif = song.meter === 3 ? [0, 2, 4, 3, 2, 1] : [0, 2, 4, 2, 3, 2, 0, -1, 4, 5, 4, 2, 0, 2, 1, -1];
    var phrase = Math.floor(bar / 2) % 8;
    var cell = Math.floor(beatInBar * 2) % (song.meter * 2);
    var idx = (phrase * (song.meter === 3 ? 3 : 2) + cell + (section === 2 ? 3 : 0)) % motif.length;
    var degree = motif[idx];
    if (section === 0) degree = song.meter === 3 ? [0, -1, 2, -1, 4, -1][cell] : [0, -1, 2, -1, 4, -1, 2, -1][cell];
    if (section === 3) degree = song.meter === 3 ? [4, -1, 2, -1, 0, -1][cell] : [4, -1, 2, -1, 0, -1, -1, -1][cell];
    if (song.id === 'yoru-no-sakana-matsuri' && bar >= Math.floor(song.beats / song.meter) - 2) {
      return song.rootMidi + [7, 4, 7, 12][Math.floor(beatInBar)];
    }
    if (degree < 0) return null;
    var octave = section === 2 && (bar % 4 === 2) ? 1 : 0;
    return song.rootMidi + song.scale[degree % 7] + octave * 12;
  }

  function renderInternal(songId, analyzeKicks) {
    var song = SONGS[songId];
    if (!song) return Promise.reject(new Error('Unknown song: ' + songId));
    try {
        var rate = 44100;
        var frames = Math.round(song.seconds * rate);
        var Offline = global.OfflineAudioContext || global.webkitOfflineAudioContext;
        var offline = new Offline(analyzeKicks ? 3 : 2, frames, rate);
        var output = offline.createChannelMerger(analyzeKicks ? 3 : 2);
        var master = offline.createGain();
        // Each arrangement has a different crest factor.  These measured gains
        // bring their rendered peaks close to -3 dBFS without clipping.
        master.gain.value = songId === 'sun-step' ? 2.30 : songId === 'hidamari-stroll' ? 2.52 : songId === 'nap-musicbox' ? 2.50 : songId === 'ameagari-waltz' ? 2.27 : 2.30;
        master.connect(output, 0, 0);
        master.connect(output, 0, 1);
        var kickAnalysis = analyzeKicks ? offline.createGain() : null;
        if (kickAnalysis) kickAnalysis.connect(output, 0, 2);
        output.connect(offline.destination);
        var beat = 60 / song.bpm;
        var bars = song.beats / song.meter;
        for (var b = 0; b < song.beats; b++) {
          var bar = Math.floor(b / song.meter);
          var beatInBar = b % song.meter;
          var beatTime = b * beat;
          var section = sectionAt(bar, bars);
          scheduleKick(offline, master, beatTime, beat, kickAnalysis);
          if (song.meter === 3) {
            if (beatInBar > 0 || section > 0) scheduleHat(offline, master, beatTime + beat * 0.5, beat, b + 1);
          } else if (song.style === 'swing') {
            if (b % 2 === 1 || section > 0) scheduleHat(offline, master, beatTime + beat * 2 / 3, beat, b + 1);
            if (b % 2 === 0 && section > 0) scheduleHat(offline, master, beatTime + beat * 2 / 3, beat * 0.72, b + 101);
          } else if (b % 2 === 1 || section > 0) scheduleHat(offline, master, beatTime + beat * 0.5, beat, b + 1);
          if (song.meter === 3 ? beatInBar === 0 || section >= 2 : b % 2 === 0 || section >= 2) {
            var bassDegree = song.meter === 3 ? (beatInBar === 0 ? [0, 4, 3, 0][Math.floor(bar / 2) % 4] : 4) : [0, 3, 4, 0][Math.floor(bar / 2) % 4];
            var bassMidi = song.rootMidi - 24 + song.scale[bassDegree];
            if (song.id === 'yoru-no-sakana-matsuri' && bar >= Math.floor(song.beats / song.meter) - 2) bassMidi = song.rootMidi - 24 + [0, 4, 7][beatInBar % 3];
            scheduleTone(offline, master, beatTime, frequency(bassMidi), beat * 0.68, 'triangle', 0.115, 0.62);
          }
          var melody = noteFor(song, bar, beatInBar, section);
          if (melody !== null) scheduleTone(offline, master, beatTime, frequency(melody + (song.waveform === 'square' ? 12 : 0)), beat * (section === 0 ? 0.28 : 0.42), song.waveform, 0.07, 0.44);
          if (song.style === 'polka' && beatInBar % 2 === 1) {
            var bounce = song.rootMidi + song.scale[[4, 2, 0, 2][beatInBar]] + 12;
            scheduleTone(offline, master, beatTime + beat * 0.5, frequency(bounce), beat * 0.2, 'square', 0.035, 0.35);
          }
          if (song.style === 'swing' && b % 2 === 1 && melody !== null) {
            scheduleTone(offline, master, beatTime + beat * 2 / 3, frequency(melody), beat * 0.18, 'triangle', 0.032, 0.3);
          }
        }
      return offline.startRendering();
    } catch (err) { return Promise.reject(err); }
  }

  function render(songId, isValid) {
    if (!liveRequest(isValid)) return Promise.reject(superseded());
    var job = currentJob && currentJob.id === songId ? currentJob :
      runningJob && runningJob.id === songId ? runningJob : null;
    if (!job) {
      job = { id: songId, requests: [], done: false, promise: null };
      (function (task) {
        var pending = renderTail.then(function () {
          if (!hasLiveRequest(task)) throw superseded();
          runningJob = task;
          return renderInternal(task.id, false);
        });
        task.promise = pending.then(function (buffer) {
          if (runningJob === task) runningJob = null;
          task.done = true;
          if (currentJob === task && !hasLiveRequest(task)) currentJob = null;
          return buffer;
        }, function (err) {
          if (runningJob === task) runningJob = null;
          if (currentJob === task) currentJob = null;
          task.requests = [];
          throw err;
        });
        renderTail = task.promise.then(function () {}, function () {});
      }(job));
    }
    currentJob = job;
    job.requests = job.requests.filter(liveRequest);
    if (!isValid) job.requests = [null];
    else if (job.requests.indexOf(null) < 0) job.requests.push(isValid);
    return job.promise.then(function (buffer) {
      if (!liveRequest(isValid)) throw superseded();
      return buffer;
    });
  }

  function discardUnneeded() {
    if (currentJob && !hasLiveRequest(currentJob)) currentJob = null;
  }

  function renderForAnalysis(songId) {
    return renderInternal(songId, true);
  }

  function play(ctx, songId, when, offset, isValid) {
    var active = true;
    function wanted() { return active && liveRequest(isValid); }
    var pending = render(songId, wanted);
    var task = currentJob;
    return pending.then(function (buffer) {
      if (!wanted()) throw superseded();
      var source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(when === undefined ? ctx.currentTime : when, Math.max(0, offset || 0));
      if (currentJob === task) task.requests = [null];
      return source;
    }).catch(function (err) {
      active = false;
      discardUnneeded();
      throw err;
    });
  }

  function hitNote(ctx, songId, comboStep, grade, when) {
    var song = SONGS[songId];
    if (!song) throw new Error('Unknown song: ' + songId);
    var index = Math.max(0, Math.min(14, Math.floor(comboStep) - 1));
    var hz = frequency(song.rootMidi + song.scale[index % 7] + Math.floor(index / 7) * 12);
    var perfect = String(grade).toUpperCase() === 'PERFECT';
    var t = when === undefined ? ctx.currentTime : when;
    var osc = ctx.createOscillator();
    var amp = ctx.createGain();
    var tail = perfect ? 0.34 : 0.22;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(hz, t);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(perfect ? 0.22 : 0.15, t + 0.006);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + tail);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + tail + 0.02);
  }

  global.HidamariMusic = { songs: SONGS, render: render, renderForAnalysis: renderForAnalysis, play: play, hitNote: hitNote, discardUnneeded: discardUnneeded };
}(window));

