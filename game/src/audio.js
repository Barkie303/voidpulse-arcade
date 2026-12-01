// Synthesized WebAudio sound effects: no audio files, everything is an oscillator or noise burst.
let ctx = null;
let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() { return muted; }

function tone(freqFrom, freqTo, seconds, type, gain, when = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t + seconds);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + seconds + 0.02);
}

function noise(seconds, gain, filterFreq) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = filterFreq;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  source.connect(filter).connect(amp).connect(ctx.destination);
  source.start(t);
}

export function playLaser() { tone(880, 240, 0.07, "square", 0.05); }
export function playExplosion(big = false) { noise(big ? 0.5 : 0.22, big ? 0.4 : 0.22, big ? 900 : 1600); tone(160, 40, 0.3, "sine", 0.25); }
export function playGraze() { tone(1560, 2100, 0.06, "sine", 0.09); }
export function playHurt() { noise(0.4, 0.4, 700); tone(300, 50, 0.45, "sawtooth", 0.3); }
export function playDash() { tone(300, 900, 0.12, "sine", 0.08); }
export function playBomb() { noise(0.8, 0.5, 500); tone(90, 30, 0.7, "sine", 0.5); }
export function playWaveJingle() { tone(523, 523, 0.1, "triangle", 0.15); tone(659, 659, 0.1, "triangle", 0.15, 0.1); tone(784, 784, 0.16, "triangle", 0.18, 0.2); }
export function playGameOver() { tone(392, 392, 0.22, "triangle", 0.2); tone(311, 311, 0.22, "triangle", 0.2, 0.22); tone(233, 180, 0.5, "triangle", 0.22, 0.44); }
export function playExtraLife() { tone(659, 659, 0.09, "square", 0.1); tone(880, 880, 0.09, "square", 0.1, 0.09); tone(1175, 1175, 0.18, "square", 0.12, 0.18); }
