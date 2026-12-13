// audio.js — tiny synthesized sounds, no files: a whoosh for the cast,
// a plip for the bobber, clicks for the reel, coins for the shop.
// Everything is built from oscillators and filtered noise on first input.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }

function tone(freqFrom, freqTo, seconds, type, gainPeak, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t0 + seconds);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

function noiseBurst(seconds, filterFreq, gainPeak, delay = 0, sweepTo = null) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(filterFreq, t0);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + seconds);
  filter.Q.value = 0.9;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(gainPeak, t0 + seconds * 0.25);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  castWhoosh() { noiseBurst(0.42, 500, 0.16, 0, 2400); },
  plip() { tone(620, 210, 0.16, 'sine', 0.14); noiseBurst(0.1, 1400, 0.05); },
  nibble() { tone(880, 660, 0.07, 'triangle', 0.06); },
  bite() { tone(1180, 1560, 0.12, 'triangle', 0.16); tone(1560, 1560, 0.14, 'triangle', 0.12, 0.1); },
  hookSet() { noiseBurst(0.18, 900, 0.18, 0, 300); tone(240, 120, 0.2, 'sine', 0.16); },
  reelClick() { tone(2100, 1900, 0.025, 'square', 0.028); },
  splash(big = false) { noiseBurst(big ? 0.55 : 0.3, big ? 700 : 1000, big ? 0.22 : 0.12, 0, 240); },
  snap() { tone(1500, 180, 0.22, 'sawtooth', 0.14); noiseBurst(0.12, 2600, 0.1); },
  landed() { tone(523, 523, 0.14, 'triangle', 0.14); tone(659, 659, 0.14, 'triangle', 0.14, 0.12); tone(784, 1046, 0.3, 'triangle', 0.16, 0.24); },
  coin() { tone(1568, 1568, 0.09, 'square', 0.05); tone(2093, 2093, 0.22, 'square', 0.05, 0.08); },
  buy() { sfx.coin(); tone(1046, 1318, 0.2, 'triangle', 0.1, 0.16); },
  denied() { tone(220, 185, 0.18, 'triangle', 0.1); },
  spooked() { noiseBurst(0.3, 1100, 0.1, 0, 400); },
  phaseShift() { tone(392, 392, 0.35, 'sine', 0.1); tone(587, 587, 0.45, 'sine', 0.09, 0.22); },
};
