// TWIN TIDES — sea sounds from oscillators and filtered noise. No files,
// no network, and nothing plays until the player's first gesture.

let ctx = null, master = null, muted = false;

function wake() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(ctx.destination);
  // the shore itself: brown noise breathing through a slow filter
  const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
  const g = ctx.createGain(); g.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11;
  const depth = ctx.createGain(); depth.gain.value = 0.032;
  lfo.connect(depth); depth.connect(g.gain);
  src.connect(f); f.connect(g); g.connect(master); src.start(); lfo.start();
  return ctx;
}

function tone(freq, at, dur, type = 'sine', vol = 0.16, slide = 0) {
  const c = wake(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}

// A find rings the harbour bell, higher the longer the streak runs.
export function findChime(streak = 0) {
  const base = 659.25 * Math.pow(2, Math.min(streak, 8) / 12);
  tone(base, 0, 0.7, 'sine', 0.18); tone(base * 2, 0, 0.42, 'sine', 0.07);
  tone(base * 1.5, 0.07, 0.55, 'triangle', 0.1);
}
export function missThud() { tone(130, 0, 0.22, 'triangle', 0.14, -45); tone(87, 0, 0.28, 'sine', 0.12); }
export function hintSparkle() { [1318, 1568, 2093].forEach((f, i) => tone(f, i * 0.07, 0.4, 'sine', 0.08)); }
export function gullCry() { tone(1780, 0, 0.16, 'sawtooth', 0.025, -620); tone(1640, 0.19, 0.2, 'sawtooth', 0.02, -540); }
export function winFanfare() {
  [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.13, 0.8, 'triangle', 0.15));
  tone(261.63, 0, 1.4, 'sine', 0.1); tone(392, 0.26, 1.2, 'sine', 0.08);
}
export function tideWarning() { tone(440, 0, 0.3, 'triangle', 0.1); tone(440, 0.36, 0.3, 'triangle', 0.1); }
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.8;
  return muted;
}
export const isMuted = () => muted;
