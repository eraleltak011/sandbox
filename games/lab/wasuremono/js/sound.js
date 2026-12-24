// 音はその場で作る。ファイルも通信もない。どの音も、曲、効果音、声、まわりの音のどれか1つの通り道を通る
import { bar, scene } from './score.js';
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
/** つまみ 0〜1 を大きさに。2乗すると、耳には均等に近い */
const taper = (v) => v * v;
/** 通り道と楽器。ふつうの再生と、書き出しての検査の両方で使う */
export function engine(ctx) {
  const node = (gain, to) => { const g = ctx.createGain(); g.gain.value = gain; g.connect(to); return g; }, limit = ctx.createDynamicsCompressor(); Object.assign(limit.threshold, { value: -8 }); limit.ratio.value = 12; limit.attack.value = 0.003; limit.release.value = 0.2; limit.connect(ctx.destination);
  const master = node(1, limit), music = node(1, master), duck = node(1, music), sfx = node(1, master), voice = node(1, sfx), amb = node(1, sfx);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); { const d = noise.getChannelData(0); let s = 7; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823 - 1; } }
  // 部屋の響き。ざらざらの減衰を1つ作って使い回す
  const verb = ctx.createConvolver(), ir = ctx.createBuffer(2, ctx.sampleRate * 1.8, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let s = 11 + c * 31; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 1073741823 - 1) * (1 - i / d.length) ** 3.2; } } verb.buffer = ir; const wet = node(0.3, duck); verb.connect(wet);
  const env = (t, a, peak, len, to, rel = 0.12) => { const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, t + Math.max(a, len)); g.gain.linearRampToValueAtTime(0, t + Math.max(a, len) + rel); g.connect(to); return g; }, die = (t, peak, len, to) => { const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.004); g.gain.exponentialRampToValueAtTime(peak * 0.001, t + len); g.connect(to); return g; };
  const osc = (type, f, t, len, to, det = 0) => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = det; o.connect(to); o.start(t); o.stop(t + len); return o; }, low = (f, to, type = 'lowpass', q = 0.6) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const hiss = (t, len, peak, f, q, to, type = 'bandpass', rate = 1) => { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.playbackRate.value = rate; s.connect(low(f, die(t, peak, len, to), type, q)); s.start(t, (f * 0.37) % 1.7); s.stop(t + len); };
  const both = (g) => { g.connect(verb); return g; };
  const PLAY = {
    flute(f, t, len, v) { const g = both(env(t, 0.07, 0.085 * v, len * 0.94, duck)), a = osc('sine', f, t, len + 0.3, g), h = osc('triangle', f * 2, t, len + 0.3, node(0.13, g)), l = ctx.createOscillator(), m = ctx.createGain(); l.frequency.value = 5.1; m.gain.setValueAtTime(0, t); m.gain.linearRampToValueAtTime(f * 0.006, t + 0.5); l.connect(m); m.connect(a.frequency); m.connect(h.frequency); l.start(t); l.stop(t + len + 0.3); hiss(t, 0.09, 0.012, f * 2, 1.5, duck); },
    fue(f, t, len, v) { const g = both(env(t, 0.03, 0.07 * v, len * 0.86, duck)); const a = osc('triangle', f * 1.06, t, len + 0.2, g); a.frequency.exponentialRampToValueAtTime(f, t + 0.05); osc('sine', f * 2, t, len + 0.2, node(0.22, g)); hiss(t, 0.1, 0.02, f * 3, 1, duck); },
    vibe(f, t, len, v) { const d = Math.max(1.6, len * 1.6), g = both(die(t, 0.085 * v, d, duck)); osc('sine', f, t, d, g); osc('sine', f * 4, t, 0.5, both(die(t, 0.02 * v, 0.45, duck))); },
    box(f, t, len, v) { const g = both(die(t, 0.06 * v, 1.9, duck)); osc('sine', f * 2, t, 1.9, g); osc('sine', f * 10.8, t, 0.2, die(t, 0.012 * v, 0.18, duck)); },
    pluck(f, t, len, v) { const g = both(die(t, 0.05 * v, 1.1, duck)), b = low(f * 6, g); b.frequency.setValueAtTime(f * 7, t); b.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.5); osc('triangle', f, t, 1.1, b); osc('sawtooth', f, t, 0.4, node(0.18, b)); },
    piano(f, t, len, v) { const g = both(die(t, 0.07 * v, 1.9, duck)); osc('triangle', f, t, 1.9, low(f * 5, g)); osc('sine', f * 2, t, 0.8, die(t, 0.014 * v, 0.7, duck)); },
    bass(f, t, len, v) { osc('triangle', f, t, len + 0.3, low(420, env(t, 0.02, 0.13 * v, len, duck, 0.2))); osc('sine', f * 2, t, 0.5, die(t, 0.035 * v, 0.45, duck)); },
    pad(f, t, len, v) { const b = low(760, both(env(t, 0.9, 0.0125 * v, len - 0.5, duck, 0.9))); osc('sawtooth', f, t, len + 0.6, b, -6); osc('sawtooth', f, t, len + 0.6, b, 6); },
    don(f, t, len, v) { const g = die(t, 0.26 * v, 0.42, duck), o = osc('sine', 118, t, 0.42, g); o.frequency.exponentialRampToValueAtTime(58, t + 0.12); hiss(t, 0.06, 0.09 * v, 420, 0.7, duck); }, ka(f, t, len, v) { hiss(t, 0.05, 0.12 * v, 2300, 2.2, duck); osc('sine', 940, t, 0.05, die(t, 0.035 * v, 0.05, duck)); },
  };
  // ずっと鳴る、まわりの音。大きさだけを動かす
  const loop = (f, q, type) => { const s = ctx.createBufferSource(), g = node(0, amb); s.buffer = noise; s.loop = true; s.connect(low(f, g, type, q)); s.start(); return g.gain; }, rain = loop(2600, 0.4, 'bandpass'), under = loop(420, 0.5, 'lowpass'), fire = loop(700, 0.8, 'bandpass'); let next = 0, n = 0, now = '', bug = 0, last = -1;
  const near = (p, v, s = 0.4) => p.setTargetAtTime(v, ctx.currentTime, s);
  const api = {
    /** 曲を先の小節まで並べる。場面が変わるのは、かならず小節の頭 */
    play(name, until) { const t = ctx.currentTime; if (next < t) next = t + 0.06; while (next < until) { const swap = name.replace('odori', 'matsuri') !== now.replace('odori', 'matsuri'); if (swap && now && (name === 'matsuri' || now === 'matsuri')) n = 0; now = name; const b = bar(name, n++); for (const q of b.notes) PLAY[q.by](hz(q.note), next + q.at, q.len, q.vol); next += b.len; } },
    /** 話している間は曲を下げる */
    duck(on) { duck.gain.setTargetAtTime(on ? 0.32 : 1, ctx.currentTime, on ? 0.08 : 0.35); }, level(m, s) { near(music.gain, taper(m) * 1.55, 0.03); near(sfx.gain, taper(s) * 1.4, 0.03); },
    around({ rain: r = 0, bath = 0, fire: f = 0, bugs = 0 }) { near(rain, 0.05 * r); near(under, 0.05 * r + 0.03 * bath); near(fire, 0.03 * f * (0.6 + 0.4 * Math.random()), 0.08); const t = ctx.currentTime; if (bugs && t > bug) { bug = t + 1.7 + Math.random() * 2.2; const v = 0.012 * bugs, f = 3900 + Math.random() * 500; for (let i = 0; i < 9; i++) osc('sine', f, t + i * 0.055, 0.05, die(t + i * 0.055, v * Math.sin((i + 1) / 10 * Math.PI), 0.05, amb)); } if (bath && t > bug) { bug = t + 1.2 + Math.random() * 3; const o = osc('sine', 900 + Math.random() * 500, t, 0.09, die(t, 0.03, 0.09, amb)); o.frequency.exponentialRampToValueAtTime(1900, t + 0.07); } },
    tone(f, at = 0, len = 0.3, vol = 0.1, type = 'triangle', to = f, out = sfx) { const t = ctx.currentTime + at, o = osc(type, f, t, len + 0.02, die(t, vol, len, out)); o.frequency.exponentialRampToValueAtTime(to, t + len); },
    say(f) { api.tone(f, 0, 0.055, 0.045, 'triangle', f * 0.94, voice); },
    /** 足音。4通りから、続けて同じにならないように選び、高さと大きさも少し変える */
    step(kind) { const t = ctx.currentTime; let k; do k = Math.floor(Math.random() * 4); while (k === last); last = k; const r = 0.94 + Math.random() * 0.12, v = 0.8 + Math.random() * 0.4; if (kind === 'wood') { hiss(t, 0.05, 0.1 * v, (300 + k * 45) * r, 2.5, sfx); hiss(t, 0.02, 0.03 * v, 1400 * r, 1, sfx); } else if (kind === 'wet') { hiss(t, 0.09, 0.07 * v, (900 + k * 130) * r, 0.8, sfx); hiss(t + 0.03, 0.06, 0.03 * v, 2600 * r, 1.4, sfx); } else hiss(t, 0.045, 0.085 * v, (760 + k * 90) * r, 1.6, sfx); },
  };
  return Object.assign(api, { ctx, buses: { master, music, duck, sfx } });
}
let e = null, on = true, vol = { music: 0.8, sfx: 0.8 };
const VOICE = { stoker: 55, tanuki: 52, kagee: 62, kasa: 59, scavenger: 71, diver: 57, iwa: 43, tako: 50, yadokari: 47 }, tone = (...a) => { if (e && on) e.tone(...a); }, set = () => e?.level(on ? vol.music : 0, on ? vol.sfx : 0);
export const sound = {
  start() { if (!e) try { e = engine(new AudioContext()); set(); } catch { e = null; } e?.ctx.resume(); },
  set on(v) { on = v; set(); }, get on() { return on; }, get vol() { return { ...vol }; }, set vol(v) { vol = { ...vol, ...v }; set(); }, get engine() { return e; },
  /** 毎コマ呼ぶ。s = { mode, where, kind, clock, dark, fire 釜の近さ, walked, ground } */
  tick(s) { if (!e || e.ctx.state !== 'running') return; e.play(scene(s), e.ctx.currentTime + 0.3); e.duck(s.mode === 'talk'); const town = s.where === 'town' && s.mode !== 'title', still = s.kind === 'futsu' || s.kind === 'teiden'; e.around({ rain: s.kind === 'ame' ? (town ? 1 : 0.4) : 0, bath: s.where === 'sento' ? 1 : 0, fire: town ? s.fire : 0, bugs: town && still && s.clock > 18.8 ? 1 : 0 }); },
  step: (kind) => { if (e && on) e.step(kind); },
  /** 声の高さは、人ごとにちがう */
  talk: (c) => { if (e && on) e.say(hz((VOICE[c] ?? 60) + [0, 2, 4, 7][Math.floor(Math.random() * 4)])); }, door: () => { tone(hz(86), 0, 0.5, 0.05, 'sine'); tone(hz(83), 0.12, 0.6, 0.04, 'sine'); }, take: () => tone(hz(67), 0, 0.12, 0.09, 'triangle', hz(74)),
  note: () => { tone(hz(83), 0, 0.1, 0.05); tone(hz(86), 0.08, 0.2, 0.05); }, lights: (off) => off ? tone(330, 0, 0.8, 0.1, 'triangle', 55) : [67, 71, 74].forEach((m, i) => tone(hz(m), i * 0.07, 0.5, 0.06)),
  right: () => [79, 83, 86, 91].forEach((m, i) => tone(hz(m), i * 0.09, 0.6, 0.08)), wrong: () => { tone(hz(57), 0, 0.22, 0.1, 'triangle', hz(54)); tone(hz(51), 0.14, 0.34, 0.09, 'triangle', hz(48)); }, bell: () => [0, 1, 2].forEach((a) => { tone(hz(55), a, 1.9, 0.12, 'sine'); tone(hz(67.2), a, 1.3, 0.04, 'sine'); }), milk: () => [0, 0.22, 0.44].forEach((a) => tone(240, a, 0.1, 0.08, 'sine', 420)),
};
document.addEventListener('visibilitychange', () => { if (document.hidden) e?.ctx.suspend(); else e?.ctx.resume(); });
