// Tiny synthesized sound kit — no audio files, everything is WebAudio.
// The context is created lazily on the first user gesture so browsers
// never complain about autoplay.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, { type = 'sine', gain = 0.12, delay = 0, slide = 0 } = {}) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  get muted() { return muted; },
  toggleMute() {
    muted = !muted;
    if (!muted) tone(660, 0.12, { type: 'triangle' });
    return muted;
  },
  unlock() { ensure(); },
  click() { tone(520, 0.07, { type: 'triangle', gain: 0.06 }); },
  found(streak = 1) {
    const base = 523 * Math.pow(2, Math.min(streak - 1, 7) / 12);
    tone(base, 0.16, { type: 'triangle', gain: 0.14 });
    tone(base * 1.5, 0.22, { type: 'triangle', gain: 0.12, delay: 0.07 });
    tone(base * 2, 0.3, { type: 'sine', gain: 0.08, delay: 0.14 });
  },
  wrong() { tone(160, 0.22, { type: 'sawtooth', gain: 0.05, slide: -60 }); },
  hint() {
    tone(880, 0.18, { type: 'sine', gain: 0.1 });
    tone(1174, 0.26, { type: 'sine', gain: 0.09, delay: 0.1 });
  },
  levelDone() {
    [523, 659, 784, 1046].forEach((f, i) =>
      tone(f, 0.34, { type: 'triangle', gain: 0.13, delay: i * 0.11 }));
  },
  victory() {
    [392, 523, 659, 784, 1046, 1318].forEach((f, i) =>
      tone(f, 0.5, { type: 'triangle', gain: 0.13, delay: i * 0.13 }));
    tone(1568, 0.9, { type: 'sine', gain: 0.09, delay: 0.85 });
  },
  tick() { tone(980, 0.05, { type: 'square', gain: 0.03 }); },
};
