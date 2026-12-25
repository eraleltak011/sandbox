import { retry } from './gfx.js?v=1225k';
// 曲と効果音。最初の操作のあとで始める。読めない音は飛ばして遊べるようにする。
const base = new URL('../assets/audio/', import.meta.url).href;
export async function createAudio() {
  let man = { records: {}, sfx: {} }; try { man = await retry(async () => (await fetch(base + 'audio.json')).json()); } catch { /* 音なしで続ける */ }
  let ctx, out, music, sfx, cur = null, muted = false, rainG, far = 1, ducked = false;
  const level = () => { if (!ctx) return; music.gain.setTargetAtTime((ducked ? 0.62 : 1) * far, ctx.currentTime, 0.25); if (cur?.c) cur.c.g.gain.setTargetAtTime(cur.c.v * far, ctx.currentTime, 0.25); }; const buf = {}, last = {};
  const get = (f) => (buf[f] ??= fetch(base + f).then((r) => { if (!r.ok) throw Error(f); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b)).catch(() => { delete buf[f]; return null; }));
  // flip1〜4 のような番号つきは、ひとつの名前にまとめる
  for (const k of ['flip', 'step']) { const v = [1, 2, 3, 4].map((i) => man.sfx[k + i]).filter(Boolean); if (v.length) man.sfx[k] = { files: v.flatMap((x) => x.files ?? [x.file]), gain: v[0].gain }; }
  const files = (s) => s.files ?? [s.file];
  async function shot(id, { gain = 1, rate = 1, pan = 0 } = {}) {
    const s = man.sfx[id]; if (!ctx || !s) return; const fs = files(s); let i = Math.floor(Math.random() * fs.length); if (fs.length > 1 && i === last[id]) i = (i + 1) % fs.length; last[id] = i;
    const b = await get(fs[i]); if (!b) return; const n = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(); n.buffer = b; n.playbackRate.value = rate; g.gain.value = (s.gain ?? 1) * gain; p.pan.value = pan; n.connect(g).connect(p).connect(sfx); n.start();
  }
  async function loop(id) { const s = man.sfx[id]; if (!s) return null; const b = await get(files(s)[0]); if (!b) return null; const n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = b; n.loop = true; if (s.loopEnd) { n.loopStart = s.loopStart; n.loopEnd = s.loopEnd; } g.gain.value = s.gain ?? 1; n.connect(g).connect(sfx); n.start(0, s.loopStart ?? 0); return { n, g, v: s.gain ?? 1 }; }
  const A = {
    man, get muted() { return muted; },
    async start() { if (ctx) return ctx.resume(); ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); music = ctx.createGain(); sfx = ctx.createGain(); music.connect(out); sfx.connect(out); out.connect(ctx.destination); out.gain.value = muted ? 0 : 1; rainG = await loop('rain'); },
    mute(m) { muted = m; if (ctx) out.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.03); },
    shot,
    /** 針を落とす。鳴り始めの時刻を覚え、拍を数えられるようにする */
    async play(id) {
      A.stop(false); const token = (A.token = {}), r = man.records[id]; if (!ctx || !r) { cur = { id, r, t0: performance.now() / 1000, fake: true }; return; }
      shot('needle'); const [b] = await Promise.all([get(r.file), new Promise((ok) => setTimeout(ok, 700))]); if (A.token !== token) return; if (!b) { cur = { id, r, t0: performance.now() / 1000, fake: true }; return; }
      const n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = b; n.loop = true; n.loopStart = r.loopStart; n.loopEnd = r.loopEnd; g.gain.value = 1; n.connect(g).connect(music); const t0 = ctx.currentTime + 0.05; n.start(t0, r.loopStart); cur = { id, r, n, g, t0 };
      const c = await loop('crackle'); if (c && A.token !== token) c.n.stop(); else if (cur) { cur.c = c; level(); }
    },
    stop(sound = true) { A.token = null; const c = cur; cur = null; if (!c) return; if (sound) shot('needle_up'); if (c.n) { c.g.gain.setTargetAtTime(0, ctx.currentTime, 0.08); c.n.stop(ctx.currentTime + 0.5); } if (c.c) c.c.n.stop(ctx.currentTime + 0.3); },
    /** 鳴り始めてからの拍。鳴っていなければ null */
    beat() { if (!cur) return null; const t = (cur.fake ? performance.now() / 1000 : ctx.currentTime) - cur.t0; if (t < 0) return 0; const r = cur.r ?? { bpm: 90, beat0: 0, loopStart: 0 }; return Math.max(0, t - ((r.beat0 ?? 0) - (r.loopStart ?? 0))) * r.bpm / 60; },
    duck(on) { ducked = on; level(); },
    /** 店の外にいるときは、曲を遠くする。1 店内、0 聴こえない */
    far(v) { far = v; level(); },
    rain(v) { if (rainG) rainG.g.gain.setTargetAtTime(rainG.v * v, ctx.currentTime, 1.6); },
    pause(p) { if (ctx) p ? ctx.suspend() : ctx.resume(); }, get state() { return { id: cur?.id ?? null, ctx: ctx?.state, loaded: Object.keys(buf).length }; },
  };
  return A;
}
