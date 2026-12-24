// 音はすべてその場で合成する。録音も外部の読み込みもない。最初の操作のあとで始める
//   笛 ─────────────┐
//   効果音 ─────────┼→ 全体の音量 → 音割れ止め → 少し持ち上げる → 出口
//   汽車、鐘 ───────┤
//   虫、風、曲 → くぐり ┘   くぐりは、笛や声のあいだだけ音を下げる。曲の音量そのものには触らない
const db = (v) => 10 ** (v / 20), LEVEL = [1, .5, 0];          // 音量の段。耳に合わせて二乗して使う
const BUS = { flute: 1, sfx: 5, scene: 0, amb: 0, music: 3 };
// 曲。ト長調の五音。笛の節（ト、イ、ロ）と重なっても濁らない
const BEAT = 60 / 76 / 2, N = { d: 293.7, e: 329.6, g: 392, a: 440, b: 493.9, D: 587.3, E: 659.3, G: 784 };
const BASS = [98, 82.4, 130.8, 146.8, 98, 82.4, 110, 146.8];
const PLUCK = ['g...d.b.', 'e...b.g.', 'e.g...a.', 'a...d...', 'b...g.D.', 'b...e.g.', 'a.b...e.', 'd.....a.'].join('');
const SONG = ['b--ag---', 'e---g-a-', 'g-----e-', 'd-------', 'g-b-D---', 'E--Db---', 'a---g-e-', 'a-------'].join('');
const RADIO = ['D.b.D.b.', 'E.b.g.b.', 'E.G.E.a.', 'D.a.D.a.', 'D.b.G.b.', 'E.b.E.g.', 'E.a.E.D.', 'D.a.b.a.'].join('');
// 夜鳴きそばの節（昔からの節）。音の大きさで、吹く長さが変わる
const TUNE = [[392, 1], [440, 1], [494, 2.4], [440, 1], [392, 1.6], [392, 1], [440, 1], [494, 1], [440, 1], [392, 1], [440, 3.4]];

/** make: 別の AudioContext を使うとき（音量を測る tools/mix.js）だけ渡す */
export function createAudio(make) {
  let ac, master, noise, horn, breath, level = 0, low = 0, until = 0, next = 0, beat = 0, chirp = 0, wind, timer;
  const bus = {}, layer = {}, mood = { warm: false, radio: false, wind: 0, snow: false };
  const jit = (v) => v * 2 ** ((Math.random() - .5) / 6), vol = (v) => v * db((Math.random() - .5) * 3);   // くり返す音は、高さと大きさを少しずつ変える
  const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  const place = (node, pan, to) => { if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-.8, Math.min(.8, pan)); node.connect(p).connect(to); } else node.connect(to); };
  const hiss = (t, d, f, q, v, to = f, pan = 0, out = bus.sfx) => { const n = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noise; n.loop = true; b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); b.frequency.linearRampToValueAtTime(to, t + d); b.Q.value = q; env(g, t, d * .2, v, d * .8); n.connect(b).connect(g); place(g, pan, out); n.start(t, Math.random()); n.stop(t + d + .05); };
  const tone = (t, f, d, v, type = 'sine', to = f, pan = 0, out = bus.sfx, a = .006) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d); env(g, t, a, v, d); o.connect(g); place(g, pan, out); o.start(t); o.stop(t + a + d + .05); };

  /** 曲と虫の声を amount デシベル下げ、hold 秒たったら 0.4 秒ほどで戻す */
  function dip(amount, hold) {
    if (!ac) return; const t = ac.currentTime, g = bus.duck.gain; if (t > until) low = 0; low = Math.max(low, amount); until = Math.max(until, t + hold);
    g.cancelScheduledValues(t); g.setTargetAtTime(db(-low), t, .03); g.setTargetAtTime(1, until, .16);
  }
  function flute(k) {
    if (!ac) return 0; const t0 = ac.currentTime + .01; if (horn) { horn.g.gain.cancelScheduledValues(t0); horn.g.gain.setTargetAtTime(0, t0, .02); horn.o.forEach((o) => o.stop(t0 + .15)); }
    const g = ac.createGain(), o = [0, 1].map((i) => { const v = ac.createOscillator(); v.type = i ? 'square' : 'sawtooth'; v.detune.value = i * 7; return v; }), vib = ac.createOscillator(), depth = ac.createGain(); vib.frequency.value = 6.2; depth.gain.value = 9; vib.connect(depth); o.forEach((v) => depth.connect(v.detune));
    for (const [f, q, v] of [[950, 3, .55], [1750, 5, .5], [2900, 6, .3]]) { const b = ac.createBiquadFilter(), m = ac.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; m.gain.value = v; o.forEach((s) => s.connect(b)); b.connect(m).connect(g); }
    // 遠くの家にはね返る音。大きく吹いた時ほど残る
    const echo = ac.createDelay(1), wet = ac.createGain(), dull = ac.createBiquadFilter(); echo.delayTime.value = .27; wet.gain.value = .1 + .24 * k; dull.type = 'lowpass'; dull.frequency.value = 1500; g.connect(echo).connect(dull).connect(wet).connect(bus.flute);
    let t = t0; const L = TUNE.slice(0, k < .3 ? 3 : k < .65 ? 5 : 11), v0 = .16 + .3 * k; g.gain.setValueAtTime(0, t);
    for (const [f, n] of L) { const d = n * .135; o.forEach((v) => { v.frequency.setValueAtTime(f * .955, t); v.frequency.exponentialRampToValueAtTime(f, t + .05); }); g.gain.setTargetAtTime(v0, t, .012); g.gain.setTargetAtTime(v0 * .55, t + d - .03, .012); t += d; }
    g.gain.setTargetAtTime(0, t, .06); g.connect(bus.flute); [...o, vib].forEach((v) => { v.start(t0); v.stop(t + .5); }); horn = { g, o }; dip(11, t - t0 + .1); return t - t0;
  }
  const S = {
    hungry: (t, p) => { tone(t, jit(784), .5, .11, 'triangle', undefined, p); tone(t + .13, jit(587), .6, .09, 'triangle', undefined, p); },
    call: (t, p) => hiss(t, .2, jit(500), 2, vol(.13), 900, p),
    door: (t, p) => { hiss(t, .26, jit(320), 1.2, vol(.3), 700, p); tone(t + .24, jit(150), .09, .2, 'triangle', 90, p); },
    serve: (t) => { tone(t, jit(1900), .1, .1); tone(t + .012, jit(2750), .07, .06); tone(t, 240, .06, .12, 'triangle'); },
    slurp: (t) => { hiss(t, .3, jit(900), 5, vol(.7), 2600); hiss(t + .42, .22, jit(1000), 5, vol(.5), 2400); },
    fed: (t) => { tone(t, 1568, .22, .07); tone(t + .07, 1976, .3, .06); },
    sleep: (t, p) => { tone(t, 1300, .02, .07, 'square', undefined, p); },
    miss: (t, p) => { tone(t, 330, .3, .09, 'triangle', 220, p); },
    wake: (t, p) => { hiss(t, .1, 1500, .8, .4, 1500, p); tone(t, 170, .16, .3, 'square', 110, p); },
    baby: (t, p) => { for (let i = 0; i < 3; i++) tone(t + i * .42, 520, .34, .1, 'sawtooth', 400, p); },
    string: (t, p) => { for (let i = 0; i < 5; i++) tone(t + i * .05, 880 + i * 90, .07, .035, 'triangle', 1100, p); },
    creak: (t) => { tone(t, 620 + Math.random() * 90, .05, .012, 'sawtooth', 520); tone(t, 90, .05, .05, 'triangle'); },
    chime: (t) => { tone(t, jit(2637), .9, .022); tone(t + .06, jit(3520), .7, .012); },
    gift: (t) => { [784, 988, 1175, 1568].forEach((f, i) => tone(t + i * .11, f, .6, .07, 'triangle')); },
    end: (t) => { [523, 659, 784, 1047].forEach((f, i) => tone(t + i * .16, f, .7, .08, 'triangle')); },
    // 汽車と鐘。遊びの合図なので、くぐりを通さない
    cross: (t) => { for (let i = 0; i < 8; i++) { tone(t + i * .42, i & 1 ? 700 : 880, .3, .045, 'triangle', undefined, -.3, bus.scene); tone(t + i * .42, i & 1 ? 1410 : 1770, .2, .015, 'sine', undefined, -.3, bus.scene); } },
    train: (t) => {
      const n = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner?.(); n.buffer = noise; n.loop = true; b.type = 'lowpass'; b.frequency.value = 520; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.95, t + 1.2); g.gain.setValueAtTime(.95, t + 5); g.gain.linearRampToValueAtTime(0, t + 7.2); n.connect(b).connect(g);
      if (p) { p.pan.setValueAtTime(.7, t); p.pan.linearRampToValueAtTime(-.7, t + 7); g.connect(p).connect(bus.scene); } else g.connect(bus.scene); n.start(t); n.stop(t + 7.4);
      for (let i = 0; i < 11; i++) for (const d of [0, .13]) hiss(t + .5 + i * .58 + d, .07, 420, 1.4, 1.1 * Math.sin((i + 1) / 12 * Math.PI), 300, .6 - i * .11, bus.scene);
      for (const f of [523, 659, 784]) tone(t + .2, f * .5, 1.1, .11, 'triangle', f * .49, .6, bus.scene, .12);
    },
    bell: (t) => { for (const [f, v, d] of [[98, .4, 5], [196.5, .16, 3.6], [262, .11, 2.6], [415, .06, 1.6], [640, .04, .8]]) tone(t, f, d, v, 'sine', f * .995, .3, bus.scene, .012); hiss(t, .08, 300, 1, .3, 200, .3, bus.scene); },
  };
  /** 曲と虫を、少し先まで並べる。1秒に10回ほど呼ぶ */
  function tick() {
    if (!ac) return; const t = ac.currentTime; if (next < t) next = t + .08;
    for (const [k, on] of [['song', mood.warm], ['radio', mood.radio]]) layer[k].gain.setTargetAtTime(on ? 1 : 0, t, .5);
    wind.gain.setTargetAtTime(Math.abs(mood.wind) / 84 * (.1 + .05 * Math.sin(t * .9)), t, .5);
    while (next < t + .35) {
      const i = beat % 64, u = next;
      if (i % 8 === 0) { tone(u, BASS[i / 8], 2.6, .14, 'triangle', undefined, 0, bus.music, .05); tone(u, BASS[i / 8] * 2, 2.2, .035, 'sine', undefined, 0, bus.music, .3); }
      const p = N[PLUCK[i]]; if (p) { tone(u + Math.random() * .012, p, 1.1, vol(.085), 'triangle', p * .998, -.25, bus.music, .004); tone(u, p * 2, .3, .014, 'sine', undefined, -.25, bus.music, .003); }
      const s = N[SONG[i]]; if (s) { let n = 1; while (SONG[i + n] === '-') n++; tone(u, s, n * BEAT * 1.15, .075, 'sine', undefined, .2, layer.song, .05); tone(u, s * 2, n * BEAT, .016, 'triangle', undefined, .2, layer.song, .06); }
      const r = N[RADIO[i]]; if (r) tone(u, r, .16, .05, 'square', undefined, .1, layer.radio, .008);
      next += BEAT; beat++;
    }
    if (!mood.snow && t > chirp) { chirp = t + .9 + Math.random() * 2.6; const f = 3900 + Math.random() * 500, n = 3 + Math.random() * 5 | 0, p = Math.random() * 1.4 - .7; for (let i = 0; i < n; i++) tone(t + .05 + i * .075, f, .05, .014, 'triangle', undefined, p, bus.amb); }
  }
  function build() {
    master = ac.createGain(); master.gain.value = LEVEL[level] ** 2; const lim = ac.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .12; const lift = ac.createGain(); lift.gain.value = db(2); master.connect(lim).connect(lift).connect(ac.destination);
    bus.duck = ac.createGain(); bus.duck.connect(master);
    for (const k of Object.keys(BUS)) { bus[k] = ac.createGain(); bus[k].gain.value = db(BUS[k]); bus[k].connect(k === 'amb' || k === 'music' ? bus.duck : master); }
    layer.song = ac.createGain(); layer.radio = ac.createGain(); layer.song.gain.value = layer.radio.gain.value = 0; layer.song.connect(bus.music);
    const small = ac.createBiquadFilter(); small.type = 'bandpass'; small.frequency.value = 1300; small.Q.value = .9; layer.radio.connect(small).connect(bus.music);   // 小さなスピーカーの音
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = ac.createBufferSource(), b = ac.createBiquadFilter(); wind = ac.createGain(); wind.gain.value = 0; n.buffer = noise; n.loop = true; b.type = 'bandpass'; b.frequency.value = 420; b.Q.value = .7; n.connect(b).connect(wind).connect(bus.amb); n.start();
  }
  return {
    start() { if (ac) return void ac.resume?.(); const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!make && !C) return; ac = make ? make() : new C(); build(); if (!make) timer = setInterval(() => ac.state === 'running' && tick(), 100); },
    /** pan: -1（左）〜 1（右） */
    play(id, pan = 0, wait = 0) { if (ac) S[id]?.(ac.currentTime + .005 + wait, pan); },
    flute, dip, tick,
    /** いまの場面。warm: 屋台に客がいる、radio: ラジオをもらった、wind: 風、snow: 雪（虫は鳴かない） */
    scene(v) { Object.assign(mood, v); },
    /** 息をためている音。k は 0〜1、やめるときは null */
    breath(k) {
      if (!ac) return; const t = ac.currentTime;
      if (k === null) { if (breath) { breath.g.gain.setTargetAtTime(0, t, .02); breath.n.stop(t + .2); breath = null; } return; }
      if (!breath) { const n = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noise; n.loop = true; b.type = 'bandpass'; b.Q.value = 1.5; g.gain.value = 0; n.connect(b).connect(g).connect(bus.flute); n.start(); breath = { n, b, g, t: 0 }; }
      if (t > breath.t) { breath.t = t + .1; dip(6, .25); } breath.b.frequency.setTargetAtTime(500 + k * 1600, t, .03); breath.g.gain.setTargetAtTime(.03 + k * .09, t, .03);
    },
    /** 音量の段。0 が大、1 が小、2 がなし */
    volume(v) { level = v; if (ac) master.gain.setTargetAtTime(LEVEL[v] ** 2, ac.currentTime, .03); }, pause(p) { if (ac) p ? ac.suspend() : ac.resume(); }, get state() { return ac?.state ?? 'なし'; }, bus,
  };
}
