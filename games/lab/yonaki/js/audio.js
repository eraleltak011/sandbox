// 音はすべてその場で合成する。録音も外部の読み込みもない。最初の操作のあとで始める
export function createAudio() {
  let ac, out, muted = false, noise, horn, breath;
  const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  const hiss = (t, d, f, q, v, to = f) => { const n = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noise; n.loop = true; b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); b.frequency.linearRampToValueAtTime(to, t + d); b.Q.value = q; env(g, t, d * .2, v, d * .8); n.connect(b).connect(g).connect(out); n.start(t, Math.random()); n.stop(t + d + .05); };
  const tone = (t, f, d, v, type = 'sine', to = f) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d); env(g, t, .006, v, d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .05); };
  // 夜鳴きそばの節（昔からの節）。音の大きさで、吹く長さが変わる
  const TUNE = [[392, 1], [440, 1], [494, 2.4], [440, 1], [392, 1.6], [392, 1], [440, 1], [494, 1], [440, 1], [392, 1], [440, 3.4]];
  function flute(k) {
    if (!ac) return; const t0 = ac.currentTime + .01; if (horn) { horn.g.gain.cancelScheduledValues(t0); horn.g.gain.setTargetAtTime(0, t0, .02); horn.o.forEach((o) => o.stop(t0 + .15)); }
    const g = ac.createGain(), o = [0, 1].map((i) => { const v = ac.createOscillator(); v.type = i ? 'square' : 'sawtooth'; v.detune.value = i * 7; return v; }), vib = ac.createOscillator(), depth = ac.createGain(); vib.frequency.value = 6.2; depth.gain.value = 9; vib.connect(depth); o.forEach((v) => depth.connect(v.detune));
    for (const [f, q, v] of [[950, 3, .55], [1750, 5, .5], [2900, 6, .3]]) { const b = ac.createBiquadFilter(), m = ac.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; m.gain.value = v; o.forEach((s) => s.connect(b)); b.connect(m).connect(g); }
    let t = t0; const L = TUNE.slice(0, k < .3 ? 3 : k < .65 ? 5 : 11), vol = .1 + .3 * k; g.gain.setValueAtTime(0, t);
    for (const [f, n] of L) { const d = n * .135; o.forEach((v) => { v.frequency.setValueAtTime(f * .955, t); v.frequency.exponentialRampToValueAtTime(f, t + .05); }); g.gain.setTargetAtTime(vol, t, .012); g.gain.setTargetAtTime(vol * .55, t + d - .03, .012); t += d; }
    g.gain.setTargetAtTime(0, t, .06); g.connect(out); [...o, vib].forEach((v) => { v.start(t0); v.stop(t + .5); }); horn = { g, o };
  }
  const cricket = () => { if (ac && ac.state === 'running') { const t = ac.currentTime + .05, f = 3900 + Math.random() * 500, n = 3 + Math.random() * 5 | 0; for (let i = 0; i < n; i++) tone(t + i * .075, f, .05, .011, 'triangle'); } setTimeout(cricket, 700 + Math.random() * 2600); };
  const S = {
    call: () => { const t = ac.currentTime; hiss(t, .2, 500, 2, .13, 900); },
    door: () => { const t = ac.currentTime; hiss(t, .26, 320, 1.2, .3, 700); tone(t + .24, 150, .09, .2, 'triangle', 90); },
    serve: () => { const t = ac.currentTime; tone(t, 1900, .1, .1); tone(t + .012, 2750, .07, .06); tone(t, 240, .06, .12, 'triangle'); },
    slurp: () => { const t = ac.currentTime; hiss(t, .3, 900, 5, .15, 2600); hiss(t + .42, .22, 1000, 5, .11, 2400); },
    fed: () => { const t = ac.currentTime; tone(t, 2093, .22, .06); tone(t + .07, 2637, .3, .05); },
    sleep: () => { const t = ac.currentTime; tone(t, 1300, .02, .07, 'square'); },
    miss: () => { const t = ac.currentTime; tone(t, 330, .3, .08, 'triangle', 220); },
    wake: () => { const t = ac.currentTime; hiss(t, .1, 1500, .8, .4); tone(t, 170, .16, .3, 'square', 110); },
    baby: () => { const t = ac.currentTime; for (let i = 0; i < 3; i++) tone(t + i * .42, 520, .34, .1, 'sawtooth', 400); },
    creak: () => { const t = ac.currentTime; tone(t, 620 + Math.random() * 90, .05, .012, 'sawtooth', 520); tone(t, 90, .05, .05, 'triangle'); },
    end: () => { const t = ac.currentTime; [523, 659, 784, 1047].forEach((f, i) => tone(t + i * .16, f, .7, .06, 'triangle')); },
  };
  return {
    start() { if (ac) return void ac.resume(); const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); out = ac.createGain(); out.gain.value = muted ? 0 : .9; const lim = ac.createDynamicsCompressor(); out.connect(lim).connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; cricket(); },
    play(id) { if (ac) S[id]?.(); }, flute,
    /** 息をためている音。k は 0〜1、やめるときは null */
    breath(k) { if (!ac) return; if (k === null) { if (breath) { breath.g.gain.setTargetAtTime(0, ac.currentTime, .02); breath.n.stop(ac.currentTime + .2); breath = null; } return; } if (!breath) { const n = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noise; n.loop = true; b.type = 'bandpass'; b.Q.value = 1.5; g.gain.value = 0; n.connect(b).connect(g).connect(out); n.start(); breath = { n, b, g }; } breath.b.frequency.setTargetAtTime(500 + k * 1600, ac.currentTime, .03); breath.g.gain.setTargetAtTime(.02 + k * .07, ac.currentTime, .03); },
    mute(m) { muted = m; if (ac) out.gain.setTargetAtTime(m ? 0 : .9, ac.currentTime, .03); }, pause(p) { if (ac) p ? ac.suspend() : ac.resume(); }, get state() { return ac?.state ?? 'なし'; },
  };
}
