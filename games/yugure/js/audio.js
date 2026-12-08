/** 効果音と環境音をすべて WebAudio で合成する（音声ファイルは使わない）。 */
export class Sound {
  constructor() {
    this.ctx = null;
    this.night = 0;
  }

  start() {
    if (this.ctx) return this.ctx.resume();
    const ctx = (this.ctx = new (window.AudioContext || window.webkitAudioContext)());
    this.master = ctx.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(ctx.destination);
    this.noise = this.makeNoise(2);
    // 境内の残響
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this.makeImpulse(3.2);
    this.wet = ctx.createGain();
    this.wet.gain.value = 0.55;
    this.reverb.connect(this.wet).connect(this.master);
    this.wind();
    this.music();
    this.crossingLoop();
    this.insects();
    this.trickleSetup();
    setTimeout(() => this.templeBell(), 1200);
  }

  setMuted(muted) {
    if (this.master) this.master.gain.setTargetAtTime(muted ? 0 : 0.9, this.ctx.currentTime, 0.1);
  }

  makeImpulse(seconds) {
    const ctx = this.ctx;
    const len = ctx.sampleRate * seconds;
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2) * (i < 200 ? i / 200 : 1);
    }
    return buf;
  }

  /** 琴のような爪弾き（都節音階）。夕暮れはやや多く、夜はゆっくり低く。 */
  music() {
    const scale = [146.83, 155.56, 196.0, 220.0, 233.08, 293.66, 311.13, 392.0, 440.0, 466.16, 587.33, 622.25];
    const pluck = (f, t, vol) => {
      const ctx = this.ctx;
      const out = ctx.createGain();
      out.gain.value = vol;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(5200, t);
      lp.frequency.exponentialRampToValueAtTime(900, t + 1.2);
      out.connect(lp);
      lp.connect(this.master);
      lp.connect(this.reverb);
      [[1, 1, 2.6], [2.003, 0.5, 1.4], [3.01, 0.32, 0.9], [4.02, 0.16, 0.6], [5.04, 0.08, 0.4]].forEach(([m, a, d]) => {
        const o = ctx.createOscillator();
        o.type = m === 1 ? 'triangle' : 'sine';
        o.frequency.setValueAtTime(f * m * 1.004, t);
        o.frequency.exponentialRampToValueAtTime(f * m, t + 0.06);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(a, t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(g).connect(out);
        o.start(t);
        o.stop(t + d + 0.05);
      });
    };
    const phrase = () => {
      if (!this.musicOn) { setTimeout(phrase, 4000); return; }
      const ctx = this.ctx;
      let t = ctx.currentTime + 0.1;
      let idx = 4 + Math.floor(Math.random() * 5);
      const n = 3 + Math.floor(Math.random() * 4);
      const low = this.night > 0.5 ? -2 : 0;
      for (let i = 0; i < n; i++) {
        idx = Math.max(0, Math.min(scale.length - 1, idx + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)] + (i === 0 ? low : 0)));
        pluck(scale[idx], t, 0.05);
        if (Math.random() < 0.18 && idx >= 5) pluck(scale[idx - 5], t + 0.01, 0.035);
        t += 0.3 + Math.random() * 0.6 + (this.night > 0.5 ? 0.25 : 0);
      }
      setTimeout(phrase, (t - ctx.currentTime) * 1000 + 5000 + Math.random() * (this.night > 0.5 ? 11000 : 7000));
    };
    this.musicOn = true;
    setTimeout(phrase, 3500);
  }

  setMusic(on) {
    this.musicOn = on;
  }

  /** 遠くの踏切：カンカンという鐘と、通り過ぎる電車の低い響き。 */
  crossingLoop() {
    const ring = () => {
      const ctx = this.ctx;
      const t0 = ctx.currentTime + 0.1;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1800;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.05, t0 + 1.5);
      g.gain.setValueAtTime(0.05, t0 + 9);
      g.gain.linearRampToValueAtTime(0, t0 + 11);
      lp.connect(g);
      g.connect(this.master);
      g.connect(this.reverb);
      for (let i = 0; i < 22; i++) {
        const t = t0 + i * 0.5;
        const f = i % 2 ? 720 : 760;
        [[1, 0.5], [2.4, 0.25], [3.9, 0.12]].forEach(([m, a]) => {
          const o = ctx.createOscillator();
          o.type = 'square';
          o.frequency.value = f * m;
          const e = ctx.createGain();
          e.gain.setValueAtTime(0, t);
          e.gain.linearRampToValueAtTime(a, t + 0.004);
          e.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
          o.connect(e).connect(lp);
          o.start(t);
          o.stop(t + 0.4);
        });
      }
      // 電車の通過音
      const src = this.noiseSource(true);
      const bp = ctx.createBiquadFilter();
      bp.type = 'lowpass';
      bp.frequency.value = 260;
      const tg = ctx.createGain();
      tg.gain.setValueAtTime(0, t0 + 3);
      tg.gain.linearRampToValueAtTime(0.18, t0 + 6);
      tg.gain.linearRampToValueAtTime(0, t0 + 10.5);
      src.connect(bp).connect(tg).connect(this.master);
      src.start(t0 + 3);
      src.stop(t0 + 11);
      setTimeout(ring, 70000 + Math.random() * 60000);
    };
    setTimeout(ring, 25000);
  }

  makeNoise(seconds) {
    const ctx = this.ctx;
    const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      d[i] = white * 0.5 + last * 3;
    }
    return buf;
  }

  noiseSource(loop = false) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    s.loop = loop;
    return s;
  }

  wind() {
    const ctx = this.ctx;
    const src = this.noiseSource(true);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 380;
    const g = ctx.createGain();
    g.gain.value = 0.05;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.035;
    lfo.connect(lfoGain).connect(g.gain);
    const lfo2 = ctx.createOscillator();
    lfo2.frequency.value = 0.13;
    const lfo2Gain = ctx.createGain();
    lfo2Gain.gain.value = 160;
    lfo2.connect(lfo2Gain).connect(lp.frequency);
    src.connect(lp).connect(g).connect(this.master);
    src.start();
    lfo.start();
    lfo2.start();
  }

  /** 秋の虫（鈴虫のような短いさえずり）。夜ほど多く、大きく。 */
  insects() {
    const ctx = this.ctx;
    const chirp = () => {
      const t = ctx.currentTime + 0.05;
      const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      const g = ctx.createGain();
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = 4100 + Math.random() * 600;
      const vol = (0.006 + 0.018 * this.night) * (0.5 + Math.random());
      const pulses = 3 + Math.floor(Math.random() * 4);
      g.gain.setValueAtTime(0, t);
      for (let i = 0; i < pulses; i++) {
        const s = t + i * 0.07;
        g.gain.linearRampToValueAtTime(vol, s + 0.012);
        g.gain.linearRampToValueAtTime(0, s + 0.05);
      }
      if (pan) { pan.pan.value = Math.random() * 2 - 1; o.connect(g).connect(pan).connect(this.master); }
      else o.connect(g).connect(this.master);
      o.start(t);
      o.stop(t + pulses * 0.07 + 0.1);
      setTimeout(chirp, (1400 - 900 * this.night) * (0.4 + Math.random()));
    };
    chirp();
  }

  trickleSetup() {
    const ctx = this.ctx;
    const src = this.noiseSource(true);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2400;
    bp.Q.value = 1.5;
    const am = ctx.createGain();
    am.gain.value = 0.6;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 9;
    const lg = ctx.createGain();
    lg.gain.value = 0.4;
    lfo.connect(lg).connect(am.gain);
    this.trickleGain = ctx.createGain();
    this.trickleGain.gain.value = 0;
    src.connect(bp).connect(am).connect(this.trickleGain).connect(this.master);
    src.start();
    lfo.start();
  }

  setTrickle(v) {
    if (this.trickleGain) this.trickleGain.gain.setTargetAtTime(v * 0.08, this.ctx.currentTime, 0.2);
  }

  setNight(k) {
    this.night = k;
  }

  /** 金属的な倍音を重ねた鐘の音。 */
  partials(freqs, { t = this.ctx.currentTime, decay = 3, vol = 0.2, attack = 0.005, wet = 0.4 } = {}) {
    const ctx = this.ctx;
    const out = ctx.createGain();
    out.gain.value = vol;
    out.connect(this.master);
    if (wet > 0) {
      const send = ctx.createGain();
      send.gain.value = wet;
      out.connect(send).connect(this.reverb);
    }
    freqs.forEach(([f, a, d = 1]) => {
      const o = ctx.createOscillator();
      o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(a, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay * d);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + decay * d + 0.1);
    });
  }

  templeBell() {
    if (!this.ctx) return;
    const f = 98;
    this.partials([[f, 0.6, 1], [f * 2.02, 0.35, 0.8], [f * 2.76, 0.25, 0.6], [f * 4.07, 0.12, 0.4], [f * 5.4, 0.06, 0.3], [f * 0.5, 0.3, 1.1]], { decay: 9, vol: 0.22, attack: 0.02 });
  }

  step(surface) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const grains = surface === 'gravel' ? 5 : 1;
    for (let i = 0; i < grains; i++) {
      const src = this.noiseSource();
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = surface === 'gravel' ? 2500 + Math.random() * 2500 : 900 + Math.random() * 300;
      bp.Q.value = surface === 'gravel' ? 1.2 : 2;
      const g = ctx.createGain();
      const s = t + i * (0.012 + Math.random() * 0.02);
      const vol = surface === 'gravel' ? 0.16 : 0.22;
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(vol, s + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, s + (surface === 'gravel' ? 0.06 : 0.09));
      src.connect(bp).connect(g).connect(this.master);
      src.start(s, Math.random());
      src.stop(s + 0.15);
    }
  }

  coin() {
    const t = this.ctx.currentTime;
    [0, 0.09, 0.15].forEach((d, i) => this.partials([[3200 + i * 340, 0.4], [5100 + i * 200, 0.2], [7400, 0.1]], { t: t + d, decay: 0.25, vol: 0.12 }));
    this.thump(t + 0.25, 140, 0.15);
  }

  suzu() {
    const t = this.ctx.currentTime;
    for (let i = 0; i < 22; i++) {
      const s = t + i * 0.045 + Math.random() * 0.03;
      const base = 2300 + Math.random() * 1400;
      this.partials([[base, 0.4], [base * 1.51, 0.25], [base * 2.3, 0.12]], { t: s, decay: 0.35 + Math.random() * 0.3, vol: 0.06 * (1 - i / 30) });
    }
  }

  clap(at = 0) {
    const ctx = this.ctx, t = ctx.currentTime + at;
    const src = this.noiseSource();
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1300;
    bp.Q.value = 0.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.7, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    src.connect(bp).connect(g).connect(this.master);
    src.start(t, Math.random());
    src.stop(t + 0.2);
    // 境内の反響
    const eg = ctx.createGain();
    eg.gain.value = 0.6;
    g.connect(eg).connect(this.reverb);
  }

  thump(t, f = 90, vol = 0.3) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 0.5, t + 0.15);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.25);
  }

  water() {
    const ctx = this.ctx, t = ctx.currentTime;
    for (let i = 0; i < 14; i++) {
      const s = t + i * 0.06 + Math.random() * 0.05;
      const o = ctx.createOscillator();
      const f = 600 + Math.random() * 900;
      o.frequency.setValueAtTime(f, s);
      o.frequency.exponentialRampToValueAtTime(f * 2.2, s + 0.05);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(0.05, s + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, s + 0.07);
      o.connect(g).connect(this.master);
      o.start(s);
      o.stop(s + 0.1);
    }
  }

  rattle() {
    const ctx = this.ctx, t = ctx.currentTime;
    for (let i = 0; i < 16; i++) {
      const s = t + i * 0.07 + Math.random() * 0.03;
      const src = this.noiseSource();
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 700 + Math.random() * 500;
      bp.Q.value = 4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, s);
      g.gain.linearRampToValueAtTime(0.35, s + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, s + 0.05);
      src.connect(bp).connect(g).connect(this.master);
      src.start(s, Math.random());
      src.stop(s + 0.08);
    }
  }

  vending() {
    const t = this.ctx.currentTime;
    this.partials([[1760, 0.3]], { t, decay: 0.12, vol: 0.12 });
    this.thump(t + 0.5, 110, 0.4);
    this.thump(t + 0.62, 80, 0.3);
  }

  paper() {
    const ctx = this.ctx, t = ctx.currentTime;
    const src = this.noiseSource();
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 3000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.12, t + 0.05);
    g.gain.linearRampToValueAtTime(0, t + 0.35);
    src.connect(hp).connect(g).connect(this.master);
    src.start(t, Math.random());
    src.stop(t + 0.4);
  }
}
