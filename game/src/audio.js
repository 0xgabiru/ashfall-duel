// ASHFALL DUEL — sound. Every effect is synthesized with WebAudio, no
// audio files: a punch is filtered noise plus a low thump, a block is a
// metallic tick, a KO is a falling boom. The context starts on the first
// keypress, so the page never asks for sound before the player touches it.

let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.25;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
}

function noiseBuffer(seconds) {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return buf;
}

function playNoise({ seconds, freq, gain, slideTo }) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(seconds);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(freq, t);
  if (slideTo) filter.frequency.exponentialRampToValueAtTime(slideTo, t + seconds);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + seconds);
  src.connect(filter).connect(g).connect(master);
  src.start(t);
  src.stop(t + seconds);
}

function playTone({ freq, endFreq, seconds, type, gain }) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + seconds);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + seconds);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + seconds);
}

// A punch: a short noise burst with a low thump under it.
export function playPunch(heavy) {
  playNoise({ seconds: heavy ? 0.16 : 0.09, freq: heavy ? 900 : 1400, gain: heavy ? 0.9 : 0.6 });
  playTone({ freq: heavy ? 140 : 180, endFreq: 55, seconds: 0.14, type: 'sine', gain: 0.8 });
}

// A blocked hit: a short metallic tick, no thump.
export function playBlock() {
  playTone({ freq: 2200, endFreq: 1500, seconds: 0.05, type: 'square', gain: 0.25 });
  playNoise({ seconds: 0.04, freq: 4000, gain: 0.2 });
}

export function playJump() {
  playTone({ freq: 300, endFreq: 520, seconds: 0.12, type: 'sine', gain: 0.25 });
}

export function playDash() {
  playNoise({ seconds: 0.12, freq: 1800, slideTo: 500, gain: 0.3 });
}

// A special: a rising sweep with a burst at the end.
export function playSpecial() {
  playTone({ freq: 200, endFreq: 1200, seconds: 0.35, type: 'sawtooth', gain: 0.35 });
  playNoise({ seconds: 0.3, freq: 600, slideTo: 3500, gain: 0.4 });
}

// A KO: a low boom that falls away.
export function playKO() {
  playTone({ freq: 220, endFreq: 40, seconds: 0.8, type: 'sine', gain: 0.9 });
  playNoise({ seconds: 0.5, freq: 500, slideTo: 120, gain: 0.6 });
}

export function playRoundStart() {
  playTone({ freq: 660, seconds: 0.09, type: 'square', gain: 0.3 });
  setTimeout(() => playTone({ freq: 880, seconds: 0.14, type: 'square', gain: 0.3 }), 110);
}
