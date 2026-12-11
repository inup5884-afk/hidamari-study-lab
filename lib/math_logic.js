(function (root) {
  'use strict';

  const defaults = {
    bpm: 120,
    operandMin: 10,
    operandMax: 99,
    answerMin: 70,
    answerMax: 130,
    carryBias: 0.72,
    additionProbability: 0.53,
    questionStepMath: 2,
    baseFallSeconds: 1.15,
    successSpeedGain: 0.018,
    maxSpeedGain: 0.36,
    chartId: 'sun-step',
    difficulty: 'easy'
  };

  function findFallback(addition, preferRegrouping, cfg) {
    const lo = cfg.operandMin;
    const hi = cfg.operandMax;
    const minAnswer = cfg.answerMin;
    const maxAnswer = cfg.answerMax;
    for (let pass = 0; pass < 2; pass++) {
      const requireRegrouping = pass === 0 ? preferRegrouping : null;
      for (let a = lo; a <= hi; a++) {
        for (let b = lo; b <= hi; b++) {
          if (!addition && a < b) continue;
          const answer = addition ? a + b : a - b;
          if (answer < minAnswer || answer > maxAnswer) continue;
          const carry = addition && a % 10 + b % 10 >= 10;
          const borrow = !addition && a % 10 < b % 10;
          const hasRegrouping = carry || borrow;
          if (requireRegrouping === null || hasRegrouping === requireRegrouping) {
            return { a, b, answer, carry, borrow };
          }
        }
      }
    }
    throw new Error('No valid math fallback in the configured operand and answer ranges');
  }

  function generate(options, random) {
    const cfg = options || defaults;
    const rng = random || Math.random;
    const addition = rng() < cfg.additionProbability;
    const targetRegrouping = rng() < cfg.carryBias;
    const lo = cfg.operandMin;
    const hi = cfg.operandMax;
    const minAnswer = cfg.answerMin;
    const maxAnswer = cfg.answerMax;
    let a = lo;
    let b = lo;
    let answer = 0;
    let carry = false;
    let borrow = false;
    let valid = false;

    for (let attempt = 0; attempt < 200; attempt++) {
      a = lo + Math.floor(rng() * (hi - lo + 1));
      b = lo + Math.floor(rng() * (hi - lo + 1));
      if (!addition && a < b) {
        const swap = a;
        a = b;
        b = swap;
      }
      answer = addition ? a + b : a - b;
      carry = addition && (a % 10 + b % 10 >= 10);
      borrow = !addition && (a % 10 < b % 10);
      valid = answer >= minAnswer && answer <= maxAnswer &&
        (!targetRegrouping || carry || borrow);
      if (valid) break;
    }

    if (!valid) {
      const fallback = findFallback(addition, targetRegrouping, cfg);
      a = fallback.a;
      b = fallback.b;
      answer = fallback.answer;
      carry = fallback.carry;
      borrow = fallback.borrow;
    }

    const wrongs = [];
    const addWrong = value => {
      if (wrongs.length < 3 && value >= minAnswer && value <= maxAnswer && value !== answer && !wrongs.includes(value)) {
        wrongs.push(value);
      }
    };
    if (addition) {
      if (carry) addWrong(answer - 10);
      addWrong(answer + 10);
    } else {
      if (borrow) addWrong(answer + 10);
      addWrong(answer - 10);
    }
    for (let distance = 1; wrongs.length < 3 && distance <= maxAnswer - minAnswer; distance++) {
      addWrong(answer - distance);
      addWrong(answer + distance);
    }
    if (wrongs.length !== 3) throw new Error('Could not create three distinct math distractors');
    const choices = [answer, wrongs[0], wrongs[1], wrongs[2]];
    for (let i = choices.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const swap = choices[i];
      choices[i] = choices[j];
      choices[j] = swap;
    }
    return { a, b, operator: addition ? '+' : '−', answer, carry, borrow, choices };
  }

  const api = { defaults, generate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ModeLabMath = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
