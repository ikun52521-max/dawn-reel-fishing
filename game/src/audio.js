// audio.js — all sound is synthesized with WebAudio, no audio files.
// The context is created lazily on the first gesture so the page never
// complains in a headless screenshot run.
let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

export function unlockAudio() {
  ac();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  try {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), c.currentTime + dur);
    g.gain.setValueAtTime(gain, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g).connect(c.destination);
    o.start();
    o.stop(c.currentTime + dur);
  } catch {
    /* audio is decoration; never break the game */
  }
}

function noise(dur, gain, filterFreq) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  try {
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = filterFreq;
    const g = c.createGain();
    g.gain.value = gain;
    src.connect(f).connect(g).connect(c.destination);
    src.start();
  } catch {
    /* ignore */
  }
}

export const sfx = {
  cast() { noise(0.25, 0.25, 900); tone(320, 0.18, 'sine', 0.08, 140); },
  splash() { noise(0.35, 0.35, 700); },
  plip() { tone(660, 0.09, 'sine', 0.12, 520); },
  bite() { tone(880, 0.12, 'square', 0.1, 880); tone(1320, 0.1, 'square', 0.06, 1320); },
  hook() { tone(220, 0.15, 'triangle', 0.16, 440); },
  reelTick() { tone(1900, 0.03, 'square', 0.04); },
  strain() { tone(140, 0.2, 'sawtooth', 0.08, 90); },
  snap() { noise(0.12, 0.4, 2400); tone(180, 0.3, 'sawtooth', 0.14, 60); },
  escape() { tone(420, 0.4, 'sine', 0.1, 180); },
  catch() {
    tone(523, 0.14, 'triangle', 0.14);
    setTimeout(() => tone(659, 0.14, 'triangle', 0.14), 120);
    setTimeout(() => tone(784, 0.24, 'triangle', 0.16), 240);
  },
  coin() { tone(988, 0.1, 'sine', 0.1); setTimeout(() => tone(1319, 0.16, 'sine', 0.1), 90); },
  click() { tone(1200, 0.04, 'square', 0.05); },
  dayEnd() {
    tone(392, 0.3, 'triangle', 0.12);
    setTimeout(() => tone(330, 0.3, 'triangle', 0.12), 260);
    setTimeout(() => tone(262, 0.5, 'triangle', 0.12), 520);
  },
};
