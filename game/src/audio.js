// Sound effects made with the Web Audio API — no audio files, no network.
// One clear job: whistle, kick thump, and a crowd that swells on a goal.

let ctx = null;
let crowdGain = null;
let crowdNodes = [];

function ensureCtx() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  // A bed of filtered noise = the crowd murmur, kept very quiet.
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf; src.loop = true;
  const filt = ctx.createBiquadFilter();
  filt.type = 'bandpass'; filt.frequency.value = 480; filt.Q.value = 0.6;
  crowdGain = ctx.createGain(); crowdGain.gain.value = 0.015;
  src.connect(filt); filt.connect(crowdGain); crowdGain.connect(ctx.destination);
  src.start();
  return ctx;
}

function blip(freq, dur, type, vol, slideTo) {
  const c = ensureCtx();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, c.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
  g.gain.setValueAtTime(vol, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  o.connect(g); g.connect(c.destination);
  o.start(); o.stop(c.currentTime + dur);
}

export function unlockAudio() { ensureCtx(); }

export function playWhistle(long) {
  blip(2350, long ? 0.9 : 0.35, 'square', 0.06);
  if (long) setTimeout(() => blip(2350, 0.7, 'square', 0.06), 950);
}

export function playKick(hard) {
  blip(hard ? 130 : 95, 0.12, 'sine', hard ? 0.22 : 0.13, 55);
}

export function playBounce() { blip(180, 0.06, 'sine', 0.07, 120); }

export function playCheer() {
  const c = ensureCtx();
  if (!c || !crowdGain) return;
  // Crowd roar: swell the murmur, then let it settle back down.
  const now = c.currentTime;
  crowdGain.gain.cancelScheduledValues(now);
  crowdGain.gain.setValueAtTime(crowdGain.gain.value, now);
  crowdGain.gain.linearRampToValueAtTime(0.16, now + 0.25);
  crowdGain.gain.exponentialRampToValueAtTime(0.015, now + 3.2);
  // A few scattered whistles inside the roar.
  for (let i = 0; i < 5; i++) {
    setTimeout(() => blip(2000 + Math.random() * 900, 0.18, 'sine', 0.03), 120 + i * 160);
  }
}

export function playGroan() {
  const c = ensureCtx();
  if (!c || !crowdGain) return;
  const now = c.currentTime;
  crowdGain.gain.cancelScheduledValues(now);
  crowdGain.gain.setValueAtTime(crowdGain.gain.value, now);
  crowdGain.gain.linearRampToValueAtTime(0.05, now + 0.2);
  crowdGain.gain.exponentialRampToValueAtTime(0.015, now + 1.6);
}
