// 音。録音は使わず、その場で合成する。押されるまで鳴らさない
let ac, out, noise, amb;
export const sound = { on: false, night: 0,
  toggle() { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; ac = new A(); out = ac.createGain(); const cp = ac.createDynamicsCompressor(); out.connect(cp); cp.connect(ac.destination); out.gain.value = 0; noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; ambience(); } ac.resume?.(); this.on = !this.on; out.gain.setTargetAtTime(this.on ? .8 : 0, ac.currentTime, .08); return this.on; },
  hush(h) { if (ac) h ? ac.suspend() : this.on && ac.resume(); },
  /** 紙のこすれる音。k は大きさ */
  rustle(k = 1, len = .22) { if (!this.on) return; for (let i = 0; i < 4; i++) grain(ac.currentTime + i * len / 4 * (0.6 + Math.random() * .8), .05 + Math.random() * .05, 1800 + Math.random() * 3600, .12 * k); },
  flap(k = 1) { if (!this.on) return; grain(ac.currentTime, .035, 900, .3 * k); grain(ac.currentTime + .02, .07, 3200, .16 * k); },
  book() { if (!this.on) return; for (let i = 0; i < 26; i++) grain(ac.currentTime + i * .05 + Math.random() * .03, .06, 900 + Math.random() * 3800, .1 + Math.random() * .08); },
  thud() { if (this.on) { tone(ac.currentTime, 90, .22, .5, 'sine', 45); grain(ac.currentTime, .09, 420, .5); } },
  pop(f = 420) { if (this.on) tone(ac.currentTime, f, .13, .28, 'triangle', f * 1.9); },
  hop(i = 0) { if (this.on) tone(ac.currentTime, 330 + i * 40, .08, .12, 'triangle', 480 + i * 40); },
  found(n) { if (!this.on) return; const s = [523, 659, 784, 1047]; s.forEach((f, i) => bell(ac.currentTime + i * .075, f * (1 + n * .0), .14)); },
  /** 声のかわり。母音のような音で、ことばの長さだけ鳴らす */
  voice(notes, { base = 300, v = .13, step = .17 } = {}) { if (!this.on) return; let t = ac.currentTime + .02; for (const [n, l = 1] of notes) { sing(t, base * 2 ** (n / 12), step * l * .92, v); t += step * l; } },
  call() { this.voice([[0, 1.6], [0, 1], [2, 1], [0, 1.2], [2, 2]], { base: 392, v: .16 }); }, reply(b = 560) { this.voice([[0, 1.3], [0, .9], [2, .9], [0, 1.8]], { base: b, v: .09, step: .14 }); }, giggle() { this.voice([[5, .5], [3, .5], [5, .5], [2, .6]], { base: 620, v: .05, step: .11 }); },
  lamp(i) { if (this.on) { const s = [294, 349, 392, 440, 523, 440, 587]; bell(ac.currentTime, s[i % 7], .2, 1.8); bell(ac.currentTime + .02, s[i % 7] * 2, .06, 1.4); } },
  meow() { this.voice([[4, 1], [7, 1], [2, 1.4]], { base: 520, v: .07 }); } };
function env(t, a, l, v) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + l); g.connect(out); return g; }
function grain(t, l, f, v) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = .9; s.connect(b); b.connect(env(t, .004, l, v * 3)); s.start(t, Math.random() * 1.5, l + .02); }
function tone(t, f, l, v, type = 'sine', to) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + l * .8); o.connect(env(t, .005, l, v)); o.start(t); o.stop(t + l + .05); }
function bell(t, f, v, l = .7) { tone(t, f, l, v); tone(t, f * 2.76, l * .4, v * .22); }
function sing(t, f, l, v) { const o = ac.createOscillator(), a = ac.createBiquadFilter(), b = ac.createBiquadFilter(), g = ac.createGain(), vb = ac.createOscillator(), vg = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .97, t); o.frequency.linearRampToValueAtTime(f, t + .05); vb.frequency.value = 6; vg.gain.value = f * .012; vb.connect(vg); vg.connect(o.frequency); a.type = b.type = 'bandpass'; a.frequency.value = 640; a.Q.value = 4; b.frequency.value = 1150; b.Q.value = 6; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v * 3, t + .03); g.gain.setValueAtTime(v * 3, t + l * .7); g.gain.linearRampToValueAtTime(.0001, t + l); o.connect(a); o.connect(b); a.connect(g); b.connect(g); g.connect(out); o.start(t); vb.start(t); o.stop(t + l + .02); vb.stop(t + l + .02); }
// 夕方はひぐらし、夜は鈴虫
function ambience() { const next = () => { if (sound.on && !document.hidden) { const t = ac.currentTime + .05; if (sound.night < .55) { const n = 9 + Math.random() * 6 | 0; for (let i = 0; i < n; i++) tone(t + i * .13 + i * i * .002, 3900 - i * 22, .09, .016 * Math.sin((i + 1) / (n + 1) * 3.14)); } else for (let i = 0; i < 14; i++) tone(t + i * .062, 4300 + (i % 2) * 40, .055, .011 * Math.sin((i + 1) / 15 * 3.14)); } setTimeout(next, sound.night < .55 ? 3200 + Math.random() * 3600 : 1500 + Math.random() * 1500); }; next(); }
