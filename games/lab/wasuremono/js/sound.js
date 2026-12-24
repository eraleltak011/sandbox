// 音はその場で作る。ファイルも通信もない
let ctx = null, out = null, on = true, timer = 0;
const SCALE = [220, 261.6, 293.7, 329.6, 392, 440, 523.3, 587.3];
function tone(f, at = 0, len = 0.3, vol = 0.1, type = 'triangle', to = f) { if (!ctx || !on) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02); }
export const sound = {
  start() { if (!ctx) try { ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = 0.7; out.connect(ctx.destination); } catch { ctx = null; } ctx?.resume(); },
  set on(v) { on = v; }, get on() { return on; },
  /** 夕暮れの、まばらな音。にぎやかにはしない */
  hum(dt, quiet) { if ((timer -= dt) > 0) return; timer = 1.6 + Math.random() * 2.8; if (quiet) return; const i = Math.floor(Math.random() * SCALE.length); tone(SCALE[i], 0, 2.2, 0.022, 'sine'); if (Math.random() < 0.4) tone(SCALE[(i + 2) % SCALE.length], 0.35, 2, 0.016, 'sine'); },
  talk: () => tone(300 + Math.random() * 60, 0, 0.05, 0.03, 'square'), door: () => { tone(1320, 0, 0.5, 0.05, 'sine'); tone(990, 0.12, 0.6, 0.04, 'sine'); }, take: () => tone(420, 0, 0.12, 0.08, 'triangle', 640),
  note: () => tone(660, 0, 0.09, 0.05, 'triangle', 880), lights: (off) => off ? tone(330, 0, 0.7, 0.07, 'triangle', 70) : [392, 523.3, 659.3].forEach((f, i) => tone(f, i * 0.07, 0.4, 0.05)),
  right: () => [523.3, 659.3, 784, 1046.5].forEach((f, i) => tone(f, i * 0.09, 0.45, 0.07)), wrong: () => { tone(220, 0, 0.22, 0.08, 'triangle', 180); tone(165, 0.14, 0.3, 0.07, 'triangle', 140); }, bell: () => [0, 0.9, 1.8].forEach((a) => { tone(196, a, 1.6, 0.09, 'sine'); tone(393, a, 1.1, 0.03, 'sine'); }), milk: () => { [0, 0.22, 0.44].forEach((a) => tone(240, a, 0.1, 0.06, 'sine', 420)); },
};
document.addEventListener('visibilitychange', () => { if (document.hidden) ctx?.suspend(); else ctx?.resume(); });
