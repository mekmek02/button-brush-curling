// Tiny WebAudio rink sounds, made on the spot: no files, no network.
let ctx = null, muted = false;
export const toggleMute = () => (muted = !muted);
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur, gain, type = "sine", slide = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
}
export const sfx = {
  release: () => tone(210, 0.16, 0.05, "triangle", -90),
  granite: (hard) => { tone(1500 + hard * 4, 0.07, Math.min(0.16, 0.03 + hard / 900), "square"); tone(320, 0.1, 0.06, "triangle", -140); },
  sweep: () => tone(880, 0.05, 0.012, "sawtooth", 240),
  score: (good) => { tone(good ? 660 : 330, 0.18, 0.07, "triangle"); setTimeout(() => tone(good ? 880 : 262, 0.24, 0.07, "triangle"), 130); },
};
