// 音はすべてその場で合成する（録音なし）。最初に画面を押したときに start() で鳴らせるようになる
let ac = null, out = null, on = true, timer = 0;
const KEY = 'lab.yubin.sound';
try { on = localStorage.getItem(KEY) !== '0'; } catch { /* 保存できなくても鳴らす */ }
export const enabled = () => on;
export function start() { if (ac) { ac.resume(); return; } const A = globalThis.AudioContext ?? globalThis.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = on ? 1 : 0; out.connect(ac.destination); music(); }
export function toggle() { on = !on; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* 無視 */ } if (out) out.gain.setTargetAtTime(on ? 1 : 0, ac.currentTime, .05); return on; }

function tone(freq, len, vol = .08, type = 'sine', when = 0, slide = 0) {
  if (!ac || !on) return; const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + .02);
}
function hiss(len, vol, freq) {
  if (!ac || !on) return; const n = Math.floor(ac.sampleRate * len), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .8; g.gain.value = vol; s.connect(f).connect(g).connect(out); s.start();
}
export const blip = (low) => tone(low ? 330 : 520, .045, .035, 'square');
export const paper = () => { hiss(.16, .2, 3200); hiss(.1, .12, 5200); };
export const step = () => hiss(.05, .05, 900);
export const good = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .5, .07, 'triangle', i * .09));
export const bad = () => { tone(196, .28, .08, 'triangle', 0, .8); tone(147, .4, .08, 'triangle', .14, .8); };
export const bell = () => [1568, 1175, 1568, 1175].forEach((f, i) => { tone(f, 1.1, .05, 'sine', i * .42); tone(f * 2.01, .5, .015, 'sine', i * .42); });

// 夜の音楽: 5つの音から、間をあけてぽつぽつ鳴らす
const SCALE = [220, 261.6, 293.7, 329.6, 392, 440, 523.3, 587.3];
function music() { let i = 3; const play = () => { i = Math.max(0, Math.min(SCALE.length - 1, i + Math.floor(Math.random() * 5) - 2)); tone(SCALE[i], 2.4, .028, 'sine'); if (Math.random() < .35) tone(SCALE[i] / 2, 3, .03, 'triangle'); timer = setTimeout(play, 900 + Math.random() * 1700); }; clearTimeout(timer); timer = setTimeout(play, 600); }
