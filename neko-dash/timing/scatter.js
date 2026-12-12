(function (global) {
  'use strict';

  const TAP = 0, JUMP = 1, FISH = 2, BELL = 3, STAR = 4;
  const TYPES = new Map([['tap', TAP], ['jump', JUMP], ['fish', FISH], ['bell', BELL], ['star', STAR]]);
  const TUNING = {
    easy: { slots: 4, span: .57, stride: .19 },
    normal: { slots: 5, span: .76, stride: .19 },
    hard: { slots: 0, span: .96, stride: .25 }
  };
  const FAST_SECONDS = .35;
  const FAST_SPAN = .20;

  function validChart(chart, songs) {
    const song = chart && Object.hasOwn(songs, chart.songId) && songs[chart.songId];
    if (!song || chart.schemaVersion !== 1 || !Object.hasOwn(TUNING, chart.difficulty) ||
        chart.bpm !== song.bpm || !Number.isFinite(chart.offsetMs) ||
        !Number.isFinite(chart.lengthBeats) || chart.lengthBeats <= 0 || chart.lengthBeats > song.beats ||
        !Array.isArray(chart.notes) || !chart.notes.length || chart.notes.length > 1024) return false;
    const beatSeconds = 60 / chart.bpm;
    let previous = -Infinity, previousType, bells = 0;
    for (const note of chart.notes) {
      if (!note || !TYPES.has(note.type) || note.lane !== 0 || !Number.isFinite(note.beat) ||
          note.beat < 0 || note.beat >= chart.lengthBeats ||
          chart.offsetMs / 1000 + note.beat * beatSeconds < 0 ||
          (note.beat - previous) * beatSeconds < .25 - 1e-9) return false;
      if ((note.type === 'jump' || previousType === 'jump') && note.beat - previous < 1 - 1e-9) return false;
      if (note.type === 'bell' && ++bells > 1) return false;
      if (note.type === 'fish' && Number.isInteger(note.beat)) return false;
      previous = note.beat;
      previousType = note.type;
    }
    return chart.offsetMs / 1000 + previous * beatSeconds + .15 < chart.lengthBeats * beatSeconds;
  }

  function seededRandom(key) {
    let state = 2166136261;
    for (let i = 0; i < key.length; i++) state = Math.imul(state ^ key.charCodeAt(i), 16777619);
    if (!state) state = 1;
    return () => {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      return (state >>> 0) / 4294967296;
    };
  }

  function phraseLengths(chart, random) {
    const notes = chart.notes, n = notes.length;
    const triggers = new Uint8Array(n), lengths = new Uint8Array(n);
    let combo = 0;
    for (let i = 0; i < n; i++) {
      const type = notes[i].type;
      if (type !== 'star') combo++;
      triggers[i] = type === 'bell' ? 2 : type === 'jump' || type !== 'star' && combo % 30 === 0 ? 1 : 0;
    }
    if (n < 4) { lengths[0] = n; return lengths; }
    const scores = new Float64Array(n + 1).fill(-Infinity);
    scores[n] = 0;
    for (let first = n - 4; first >= 0; first--) {
      let shared = 0, joins = 0;
      for (let length = 1; length <= 8 && first + length <= n; length++) {
        const trigger = triggers[first + length - 1];
        if (trigger) joins++;
        if (trigger === 2 && length !== 1) shared = 40;
        if (length < 4) continue;
        const score = scores[first + length] - Math.max(0, joins - 1) * 9 - shared + random();
        if (score > scores[first]) {
          scores[first] = score;
          lengths[first] = length;
        }
      }
    }
    return lengths;
  }

  function arrange(chart, meter) {
    const {slots, span, stride} = TUNING[chart.difficulty];
    const random = seededRandom(chart.songId + '/' + chart.difficulty);
    const lengths = phraseLengths(chart, random);
    const beat = 60 / chart.bpm, n = chart.notes.length;
    const times = new Float64Array(n), positions = new Float64Array(n);
    const kinds = new Uint8Array(n), phrases = new Uint16Array(n);
    const repeats = new Uint8Array(n), enabled = new Uint8Array(n);
    const obstacles = [];
    const lo = (1 - span) / 2, hi = 1 - lo;
    let phrase = 0, left = 0, direction = 1, zigzag = false, old = .5, older = .5;
    for (let i = 0; i < n; i++) {
      const note = chart.notes[i], kind = TYPES.get(note.type);
      const time = chart.offsetMs / 1000 + note.beat * beat;
      const fast = i > 0 && time - times[i - 1] <= FAST_SECONDS + 1e-9;
      // A dormant fever slot must also obey spacing when omitted.
      const canSkip = i > 1 && kinds[i - 1] === STAR;
      const fastAcrossStar = canSkip && time - times[i - 2] <= FAST_SECONDS + 1e-9;
      const startsPhrase = left === 0;
      if (startsPhrase) {
        phrase++;
        left = lengths[i];
        direction = random() < .5 ? -1 : 1;
        zigzag = random() < .38;
      }
      left--;
      if (old <= lo + 1e-9) direction = 1;
      if (old >= hi - 1e-9) direction = -1;
      const accent = startsPhrase || note.beat % meter === 0;
      const double = fast && kind === TAP && kinds[i - 1] === TAP && !repeats[i - 1] && random() < .13;
      let x = old;
      if (kind === JUMP) {
        x = .5;
        obstacles.push(time);
      } else if (double) {
        repeats[i] = 1;
      } else if (slots) {
        let step = Math.round((old - lo) / stride);
        // On easy, the jump lies halfway between the two central slots.
        if (old === .5 && slots === 4) step = direction > 0 ? 2 : 1;
        else {
          let amount = !fast && accent ? 2 : 1;
          if (step + direction * amount < 0 || step + direction * amount >= slots) amount = 1;
          if (step + direction * amount < 0 || step + direction * amount >= slots) direction *= -1;
          step += direction * amount;
        }
        x = lo + step * stride;
        if (canSkip && Math.abs(x - older) < 1e-9) {
          const alternate = lo + (step - 2 * direction) * stride;
          if (alternate >= lo && alternate <= hi && (!fast || Math.abs(alternate - old) <= FAST_SPAN)) x = alternate;
        }
      } else {
        const distance = fast ? .05 + random() * .14 : accent ? stride + random() * .15 : .12 + random() * .13;
        x = Math.max(lo, Math.min(hi, old + direction * distance));
        if (fastAcrossStar) x = Math.max(older - FAST_SPAN, Math.min(older + FAST_SPAN, x));
        if (Math.abs(x - old) < .014 || (canSkip && Math.abs(x - older) < .014)) {
          const center = fastAcrossStar ? (old + older) / 2 : old;
          x = center + (center > .5 ? -.023 : .023);
        }
      }
      // Keep the centre clear for a following jump, including a skipped star.
      if (kind !== JUMP && Math.abs(x - .5) < (slots ? 1e-9 : .015) &&
          (chart.notes[i + 1]?.type === 'jump' || chart.notes[i + 2]?.type === 'jump' && chart.notes[i + 1]?.type === 'star')) {
        if (slots) {
          x += direction * stride;
          if (Math.abs(x - old) < 1e-9 || fast && Math.abs(x - old) > FAST_SPAN) {
            // Leave the middle vacant by taking the adjacent slot on the same side.
            x = old + (old < .5 ? -stride : stride);
            if (x < lo || x > hi) x = .5 - direction * stride;
          }
        } else x += direction * .02;
        repeats[i] = 0;
      }
      positions[i] = x;
      times[i] = time;
      kinds[i] = kind;
      phrases[i] = phrase;
      enabled[i] = kind === STAR ? 0 : 1;
      older = old;
      old = x;
      if (zigzag && !fast) direction *= -1;
    }
    return { times, positions, kinds, phrases, repeats, enabled, obstacles: Float64Array.from(obstacles), beat, meter };
  }

  function isMilestone(combo) {
    return combo === 10 || combo === 25 || combo === 50 || combo === 75 || combo >= 100 && combo % 50 === 0;
  }

  global.HidamariScatter = { TAP, JUMP, FISH, BELL, STAR, validChart, arrange, isMilestone };
})(window);

