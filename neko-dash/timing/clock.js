(function () {
  'use strict';
  const EPS = 1e-9;
  const NO_POSITION = -2147483648;
  class Clock {
    constructor(context, options = {}) {
      this.context = context; this.audioOffsetMs = options.audioOffsetMs || 0;
      this.inputOffsetMs = options.inputOffsetMs || 0; this.songStartCtx = 0;
      this.paused = true; this.savedPosition = 0; this.resumeAt = 0;
      this.sync();
    }
    sync() {
      let t;
      try { t = this.context.getOutputTimestamp && this.context.getOutputTimestamp(); } catch (_) {}
      if (t && Number.isFinite(t.contextTime) && Number.isFinite(t.performanceTime) && (t.contextTime || t.performanceTime)) {
        this.ctxAnchor = t.contextTime; this.perfAnchor = t.performanceTime;
      } else { this.ctxAnchor = this.context.currentTime; this.perfAnchor = performance.now(); }
    }
    audioAt(p) { return this.ctxAnchor + (p - this.perfAnchor) / 1000; }
    normalizeTimestamp(t, received = performance.now()) {
      if (!Number.isFinite(t) || t < 0) return received;
      if (t > 1e11) t -= performance.timeOrigin;
      return Math.abs(t - received) <= 60000 ? t : received;
    }
    start(when) { this.songStartCtx = when; this.savedPosition = 0; this.resumeAt = -Infinity; this.paused = false; }
    songTime(p) { return (this.paused || this.audioAt(p) < this.resumeAt ? this.savedPosition : this.audioAt(p) - this.songStartCtx) - this.audioOffsetMs / 1000; }
    inputTime(p) { return this.songTime(p) - this.inputOffsetMs / 1000; }
    active(p) { return !this.paused && this.audioAt(p) >= this.resumeAt; }
    readFrame(p, times) {
      const audio = this.ctxAnchor + (p - this.perfAnchor) / 1000;
      const active = !this.paused && audio >= this.resumeAt;
      const song = (active ? audio - this.songStartCtx : this.savedPosition) - this.audioOffsetMs / 1000;
      times[0] = audio;
      times[1] = song;
      times[2] = song - this.inputOffsetMs / 1000;
      return active;
    }
    pause(p) { if (!this.paused) { this.savedPosition = this.audioAt(p) < this.resumeAt ? this.savedPosition : this.audioAt(p) - this.songStartCtx; this.paused = true; } return this.savedPosition; }
    resume(when) { this.sync(); this.songStartCtx = when - this.savedPosition; this.resumeAt = when; this.paused = false; return this.savedPosition; }
  }
  class Judge {
    constructor(times, onJudge, {timingDelta = true, feedbackWindow = 0, hitTest = null, enabled = null} = {}) {
      this.times = Float64Array.from(times); this.results = new Uint8Array(times.length);
      for (let i = 0; i < times.length; i++) if (!Number.isFinite(times[i]) || (i && times[i] <= times[i-1])) throw new Error('notes must be finite and ordered');
      this.goodStart = this.times.map(t => t - .110 - EPS);
      this.goodEnd = this.times.map(t => t + .110 + EPS);
      this.perfectStart = this.times.map(t => t - .050 - EPS);
      this.perfectEnd = this.times.map(t => t + .050 + EPS);
      this.missEnd = this.times.map(t => t + .150 + EPS);
      this.cursor = 0; this.perfect = 0; this.good = 0; this.miss = 0; this.onJudge = onJudge || null;
      this.queueTimes = new Float64Array(Math.max(64, times.length * 4)); this.queueLength = 0;
      this.hitTest = hitTest;
      this.enabled = enabled;
      this.queueX = hitTest ? new Int32Array(this.queueTimes.length) : null;
      this.queueY = hitTest ? new Int32Array(this.queueTimes.length) : null;
      this.pointer = null; this.lastInput = new Float64Array(1); this.lastInput[0] = -Infinity;
      this.inputSample = new Float64Array(1);
      this.deltaSample = new Float64Array(1);
      this.timingDelta = timingDelta;
      this.classifyFeedback = Boolean(feedbackWindow);
      this.earlyFeedback = -feedbackWindow;
      this.feedbackWindow = feedbackWindow;
      this.feedbackClass = 0;
    }
    emit(code) {
      const i = this.cursor++;
      if (this.enabled && !this.enabled[i]) {
        this.results[i] = 4;
        return;
      }
      this.results[i] = code;
      if (code === 1) this.perfect++;
      else if (code === 2) this.good++;
      else this.miss++;
      if (this.onJudge) this.onJudge(i, code, this.timingDelta ? this.deltaSample[0] : code === 3 ? 0 : this.feedbackClass);
    }
    enqueue(time, x = NaN, y = NaN) {
      if (!Number.isFinite(time) || this.queueLength === this.queueTimes.length) return false;
      let i = this.queueLength++;
      while (i && this.queueTimes[i - 1] > time) {
        this.queueTimes[i] = this.queueTimes[i - 1];
        if (this.hitTest) {
          this.queueX[i] = this.queueX[i - 1];
          this.queueY[i] = this.queueY[i - 1];
        }
        i--;
      }
      this.queueTimes[i] = time;
      if (this.hitTest) {
        this.queueX[i] = Number.isFinite(x) && Number.isFinite(y) ? Math.round(x) : NO_POSITION;
        this.queueY[i] = Math.round(y);
      }
      return true;
    }
    tap(time) {
      if (!Number.isFinite(time)) return 0;
      this.inputSample[0] = time;
      return this.tapAt(this.inputSample, 0);
    }
    tapAt(sample, index) {
      const time = sample[index];
      if (!Number.isFinite(time) || time < this.lastInput[0]) return 0;
      this.lastInput[0] = time - EPS;
      while (this.cursor < this.times.length && time > this.goodEnd[this.cursor]) {
        if (this.timingDelta) this.deltaSample[0] = time - this.times[this.cursor];
        this.emit(3);
      }
      if (this.cursor === this.times.length) return 0;
      if (time >= this.goodStart[this.cursor] && time <= this.goodEnd[this.cursor]) {
        if (this.enabled && !this.enabled[this.cursor]) return 0;
        if (this.hitTest && sample === this.queueTimes && this.queueX[index] !== NO_POSITION &&
            !this.hitTest(this.cursor, this.queueX[index], this.queueY[index])) return 0;
        const code = time >= this.perfectStart[this.cursor] && time <= this.perfectEnd[this.cursor] ? 1 : 2;
        if (this.timingDelta) this.deltaSample[0] = time - this.times[this.cursor];
        if (this.classifyFeedback) {
          const delta = time - this.times[this.cursor];
          this.feedbackClass = delta > this.earlyFeedback && delta < this.feedbackWindow ? 1 : delta < 0 ? 2 : 3;
        }
        this.emit(code);
        return code;
      }
      return 0;
    }
    update(time, active = true) {
      this.inputSample[0] = time;
      this.updateAt(this.inputSample, 0, active);
    }
    flushInput() {
      for (let i = 0; i < this.queueLength; i++) this.tapAt(this.queueTimes, i);
      this.queueLength = 0;
    }
    updateAt(sample, index, active) {
      if (!active) return;
      const time = sample[index];
      if (this.queueLength) this.flushInput();
      while (this.cursor < this.times.length && time > this.missEnd[this.cursor]) {
        if (this.timingDelta) this.deltaSample[0] = time - this.times[this.cursor];
        this.emit(3);
      }
    }
    resetInput() { this.pointer = null; this.queueLength = 0; this.lastInput[0] = -Infinity; }
    pointerDown(id, time, x, y) { if (this.pointer !== null || !this.enqueue(time, x, y)) return false; this.pointer = id; return true; }
    pointerUp(id) { if (this.pointer === id) this.pointer = null; }
    keyDown(event, time) { if (event.repeat) return false; return this.enqueue(time); }
    finish() { while (this.cursor < this.times.length) { this.deltaSample[0] = 0; this.emit(3); } }
  }
  window.HidamariTiming = { Clock, Judge };
}());

