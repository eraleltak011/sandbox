// 試聴の音。録音も実在の曲も使わず、その場で合成する。押すまで鳴らない。
let ac, out, timer, step, next, cfg, noise, crackle;
const mul = (a) => () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
// k:キック s:スネア h:ハット（16分で1小節） / sw:はね / ch:和音の進み（根音, 形）/ b:低い音 / i:和音の楽器
const m7 = [0, 3, 7, 10], M7 = [0, 4, 7, 11], d7 = [0, 4, 7, 10], M = [0, 4, 7], P = [0, 7, 12], m9 = [3, 7, 10, 14];
const KATA = {
  bap: { k: 'x......x..x.....', s: '....x.......x..x', h: 'x.x.x.x.x.x.x.x.', sw: .3, ch: [[0, m9], [0, m9], [-4, M7], [-2, d7]], b: 'x..x..x...x..x..', i: 'ep', cut: 2400 },
  night: { k: 'x.........x.....', s: '....x.......x...', h: '..x...x...x...x.', sw: .24, ch: [[0, m9], [-5, m7], [-4, M7], [-5, m7]], b: 'x.....x...x.....', i: 'pad', cut: 1500 },
  old: { k: 'x..x..x...x..x..', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx', sw: 0, ch: [[0, P], [0, P], [0, P], [-2, P]], b: 'x..x..x...x.....', i: 'stab', cut: 5000 },
  funk: { k: 'x..x......x..x..', s: '....x..x.x..x...', h: 'x.xxx.xxx.xxx.xx', sw: .12, ch: [[0, d7], [0, d7], [5, d7], [0, d7]], b: 'x.xx..x.x..x.xx.', i: 'cut', cut: 4200 },
  soul: { k: 'x.....x.x.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', sw: .16, ch: [[0, M7], [-3, m7], [5, M7], [7, d7]], b: 'x.....x.x...x...', i: 'ep', cut: 3000 },
  organ: { k: 'x...x...x...x...', s: '......x.......x.', h: 'x..xx..xx..xx..x', sw: .33, ch: [[0, d7], [5, d7], [0, d7], [7, d7]], b: 'x...x...x...x...', i: 'org', cut: 4500 },
  punk: { k: 'x...x...x...x...', s: '..x...x...x...x.', h: 'x.x.x.x.x.x.x.x.', sw: 0, ch: [[0, P], [5, P], [7, P], [5, P]], b: 'x.x.x.x.x.x.x.x.', i: 'gtr', cut: 5200 },
  surf: { k: 'x.....x.x.......', s: '....x.x.....x...', h: 'x.x.x.x.x.x.x.x.', sw: 0, ch: [[0, [0, 3, 7]], [-2, M], [-4, M], [-5, M]], b: 'x..x..x.x..x..x.', i: 'pick', cut: 5000 },
  road: { k: 'x.......x.x.....', s: '....x.......x...', h: 'x.xxx.xxx.xxx.xx', sw: .06, ch: [[0, M7], [2, m7], [-3, m7], [7, d7]], b: 'x..x..x.x..x..x.', i: 'ep', cut: 4200 },
  kayo: { k: 'x...x...x...x...', s: '..x...x...x...x.', h: 'x...x...x...x...', sw: 0, ch: [[0, M], [5, M], [7, M], [0, M]], b: 'x...x...x...x...', i: 'org', cut: 2000 },
  chip: { k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.', sw: 0, ch: [[0, M], [-3, [0, 3, 7]], [5, M], [7, M]], b: 'x.x.x.x.x.x.x.x.', i: 'sq', cut: 9000 },
};
function env(t, a, d, v, to = out) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(to); return g; }
function osc(type, f, t, d, g, det = 0) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = det; o.connect(g); o.start(t); o.stop(t + d + .1); return o; }
function nz(t, d, v, f, q = 1, type = 'bandpass') { const s = ac.createBufferSource(); s.buffer = noise; const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b); b.connect(env(t, .001, d, v)); s.start(t, Math.random()); s.stop(t + d + .1); }
const kick = (t) => { const g = env(t, .002, .26, .85), o = osc('sine', 130, t, .3, g); o.frequency.exponentialRampToValueAtTime(44, t + .1); };
const snare = (t, v = 1) => { nz(t, .15, .5 * v, 1900, .7); osc('triangle', 190, t, .1, env(t, .001, .09, .28 * v)); };
const hat = (t, v) => nz(t, .045, v, 8200, .8, 'highpass');
function tone(kind, n, t, d, v) {
  const f = hz(n);
  if (kind === 'ep') { const g = env(t, .006, d * 1.2, v); osc('sine', f, t, d * 1.3, g); osc('sine', f * 2, t, d, env(t, .003, d * .3, v * .35)); }
  else if (kind === 'pad') { const g = env(t, .25, d, v * .7); osc('triangle', f, t, d + .4, g, -6); osc('triangle', f, t, d + .4, g, 7); }
  else if (kind === 'org') { const g = env(t, .01, d, v * .6); for (const [m, a] of [[1, 0], [2, 3], [3, -2]]) osc('sine', f * m, t, d, g, a); }
  else if (kind === 'gtr') { const g = env(t, .003, d, v * .42); osc('sawtooth', f / 2, t, d, g, -7); osc('sawtooth', f / 2, t, d, g, 8); }
  else if (kind === 'sq') osc('square', f, t, d, env(t, .002, d * .6, v * .4));
  else osc(kind === 'stab' ? 'sawtooth' : 'triangle', f, t, d, env(t, .002, d * (kind === 'cut' ? .35 : .6), v * .7));
}
function tick(i, t) {
  const { K, beat, key, r, mel } = cfg, p = i % 16, bar = Math.floor(i / 16), on = (s) => s[p] === 'x', fill = bar % 4 === 3 && p > 11;
  const [root, form] = K.ch[bar % 4], base = 57 + key + root, d = beat * 4;
  if (on(K.k)) kick(t); if (on(K.s) || (fill && r() > .55)) snare(t, on(K.s) ? 1 : .4); if (on(K.h)) hat(t, .1 + (p % 4 === 0 ? .06 : 0));
  if (on(K.b)) { const n = base - 24 + (p > 10 && r() > .5 ? 7 : p === 6 && r() > .6 ? 12 : 0); osc(cfg.type === 'chip' ? 'square' : 'triangle', hz(n), t, .3, env(t, .006, Math.min(.42, d * .8), cfg.type === 'chip' ? .2 : .5)); }
  const hit = { ep: [0, 7, 10], pad: [0], org: [2, 6, 10, 14], gtr: [0, 2, 4, 6, 8, 10, 12, 14], sq: [0, 4, 8, 12], stab: [3, 11], cut: [2, 5, 10, 13], pick: [0, 4, 8, 12] }[K.i];
  if (hit.includes(p)) for (const x of form) tone(K.i, base + x, t, K.i === 'pad' ? d * 14 / 4 : K.i === 'ep' ? d * 1.6 : beat * 1.4, .13);
  const m = mel[(bar % 2) * 16 + p]; if (m != null && bar >= 2) tone(K.i === 'gtr' || K.i === 'pick' ? 'cut' : K.i === 'pad' ? 'ep' : K.i, base + 12 + m, t, beat * 1.6, .15);
}
export function stop() { clearInterval(timer); timer = 0; if (out) { const o = out; o.gain.cancelScheduledValues(ac.currentTime); o.gain.setTargetAtTime(0, ac.currentTime, .06); setTimeout(() => o.disconnect(), 500); out = null; } if (crackle) { crackle.stop(ac.currentTime + .3); crackle = null; } }
export async function play([type, bpm, key, seed]) {
  stop(); ac ??= new (window.AudioContext || window.webkitAudioContext)(); await ac.resume();
  if (!noise) { noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const K = KATA[type], r = mul(seed), scale = [0, 3, 5, 7, 10, 12], maj = [0, 2, 4, 7, 9, 12], sc = ['soul', 'road', 'kayo', 'chip'].includes(type) ? maj : scale;
  let at = 2; const mel = Array.from({ length: 32 }, (_, i) => (i % 2 === 0 && r() < .36 ? sc[at = Math.max(0, Math.min(5, at + Math.round(r() * 4 - 2)))] : null));
  cfg = { K, type, key, r, mel, beat: 60 / bpm };
  out = ac.createGain(); out.gain.value = .5; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = K.cut; const c = ac.createDynamicsCompressor(); c.threshold.value = -16; out.connect(lp); lp.connect(c); c.connect(ac.destination);
  // 針の音
  const cb = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = cb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * .006 + (Math.random() < .00007 ? (Math.random() * 2 - 1) * .5 : 0);
  crackle = ac.createBufferSource(); crackle.buffer = cb; crackle.loop = true; const cg = ac.createGain(); cg.gain.value = .3; crackle.connect(cg); cg.connect(ac.destination); crackle.start();
  step = 0; next = ac.currentTime + .55; const six = 60 / bpm / 4;
  timer = setInterval(() => { while (next < ac.currentTime + .16) { tick(step, next + (step % 2 ? six * K.sw : 0)); next += six; step++; } }, 40);
}
export const playing = () => !!timer;
