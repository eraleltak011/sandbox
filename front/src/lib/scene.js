// トップの2枚の絵を動かす。動かさない設定の人には、はじめの1枚のまま見せる
import { camera, path, place, draw, bus, sedan, mirror } from './ride.js';

{
  const still = matchMedia('(prefers-reduced-motion:reduce)');
  const key = 'top-motion', mem = { get() { try { return localStorage.getItem(key); } catch { return null; } }, set(v) { try { localStorage.setItem(key, v); } catch {} } };
  const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  // 水：1行ずつ左右にずらす。xの区切りごとに揺れをずらすので、光の筋が別々に揺れる
  const water = (cv, tex, o) => {
    const c = cv.getContext('2d'), W = cv.width = tex.naturalWidth, H = cv.height = tex.naturalHeight;
    if (o.clip) { c.beginPath(); o.clip.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.clip(); }
    const cuts = [0, ...(o.cuts || []), W], st = o.step;
    return (t, st8) => {
      c.globalAlpha = 1;
      for (let y = 0; y < H; y += st) {
        const d = y / H, a = o.amp[0] + (o.amp[1] - o.amp[0]) * d, f = 1.9 - d;
        for (let k = 0; k < cuts.length - 1; k++) {
          const p = k * 1.7, dx = a * (Math.sin(y * 0.085 * f - t * 1.5 + p) * 0.6 + Math.sin(y * 0.31 * f + t * 2.3 + p * 2) * 0.4);
          const x = cuts[k], w = cuts[k + 1] - x;
          c.drawImage(tex, x, y, w, st, x + dx, y, w, st);
          if (!k && dx > 0) c.drawImage(tex, 0, y, 1, st, 0, y, dx, st);
          if (k === cuts.length - 2 && dx < 0) c.drawImage(tex, W - 1, y, 1, st, W + dx, y, -dx, st);
        }
      }
      if (o.after) o.after(c, t, W, H, st8);
    };
  };
  // 海のきらめき：横に細い光が、ついたり消えたりする
  const rnd = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(20);
  const spark = Array.from({ length: 130 }, () => { const d = Math.pow(rnd(), 1.5); return { x: 0.1 + rnd() * 0.9, d, l: 0.5 + rnd(), p: rnd() * 9, s: 0.5 + rnd() * 0.9 }; });
  const glint = (c, t, W, H) => {
    c.fillStyle = '#dff6fb';
    for (const s of spark) {
      const v = Math.sin(t * s.s + s.p * 7) - 0.45; if (v <= 0) continue;
      const y = 8 + s.d * (H - 14), w = (7 + 40 * s.d) * s.l * Math.min(1, v * 3), h = 1.4 + 3 * s.d;
      c.globalAlpha = Math.min(0.85, v * 2.2); c.fillRect(s.x * W - w / 2 + Math.sin(t * 0.4 + s.p) * 5, y, w, h);
    }
    c.globalAlpha = 1;
  };
  // 夜の明かり。はじめに下の階から順に点き、そのあとは管と輪がときどき点きなおす。値は 0（消えている）から 1
  const step = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  const lights = (t) => {
    if (t < 14) return { w4: step(t, 0.7, 0.75), w3: step(t, 1.1, 1.15), w2: step(t, 1.5, 1.55), w1: step(t, 1.9, 1.95), ring: t < 2.4 || (t > 2.55 && t < 2.75) ? 0 : 1, tube: step(t, 3, 3.9) };
    const u = t % 14, out = (a, b) => (u > a && u < b ? 0 : 1);
    return { w4: 1, w3: out(9.5, 11.6), w2: out(10.4, 12.6), w1: 1, ring: out(5, 5.15) * out(5.35, 5.6), tube: u < 5.8 ? 1 : u < 7.6 ? step(u, 6.1, 6.9) * out(7.2, 7.6) : step(u, 7.7, 8.5) };
  };
  // 映った光も、いっしょに暗くする
  const dim = (c, t, W, H, on) => { if (!on) return; c.fillStyle = '#071a2b'; for (const [x, w, v] of [[886, 80, on.ring], [992, 140, on.tube], [1140, 110, (on.w1 + on.w3) / 2]]) if (v < 1) { c.globalAlpha = 0.86 * (1 - v); c.fillRect(x, 0, w, H); } c.globalAlpha = 1; };

  // 昼：バスが手前から来て停留所に止まり、岬の向こうへ曲がっていく
  const day = () => {
    const cam = camera(450, 474, 2.57), road = path([[-1.6, 3.2], [-2.5, 6.4], [-3.75, 9.2], [-4.25, 12], [-3.75, 14.3], [-2.65, 16.4], [-1.75, 18.4], [-1.3, 20.6], [-1.85, 22.6], [-3.3, 24], [-5.6, 24.9], [-9, 25.5], [-13, 26]]);
    const halt = 16.4, run = 16, b = bus((t) => ({ stop: (t % run) > 2.6 && (t % run) < 6.7, left: (t % run) > 3.4 && (t % run) < 6.6 && (t * 2.6) % 1 < 0.55 }));
    const s = (u) => (u < 4.4 ? 1.5 + (halt - 1.5) * (1 - Math.pow(1 - Math.max(0, u) / 4.4, 2)) : u < 6.7 ? halt : halt + 0.62 * Math.pow(u - 6.7, 2));
    return { ping: (t) => (t % run > 4.3 && t % run < 6.6 ? 'ping' : ''), box: [0, 430, 520, 470], paint(c, t, pic) { const u = t % run, d = s(u); if (d < road.len + 3) { const p = place(road, d, b.wheel), rear = p.z - p.cos * b.len / 2; draw(c, cam, p, b, t); if (rear > 16.9) c.drawImage(pic.stop, 50, 440, 450, 380); } c.drawImage(pic.rail, 50, 440, 450, 380); } };
  };
  // 夜：タクシーが向こうから来て、入れかわりに赤い車が走っていく
  const night = () => {
    const cam = camera(450, 618, 2.4), come = path([[7.4, 41], [5.6, 34], [3.7, 26], [2.35, 19], [1.6, 14], [1.25, 10], [1.2, 6], [1.3, 2], [1.4, -3]]), go = path([[-0.9, 1], [-0.9, 5], [-0.75, 10], [-0.4, 15], [0.3, 20], [1.6, 26], [3.4, 32], [6, 39]]);
    const taxi = sedan({ body: '#f2c14b', dark: '#a87a22', roof: '#d9a334', lamp: true }), red = sedan({ body: '#b3262a', dark: '#6d1620', roof: '#8d1d24' });
    const one = (c, t, road, d, car, away) => {
      const p = place(road, d, car.low.wheel); if (p.z < 1.5) return; c.globalAlpha = Math.min(1, Math.max(0, away ? (road.len - d) / 5 : d / 5));
      const at = (u, w) => cam.at(p.x + u * p.cos + w * p.sin, 0, p.z - u * p.sin + w * p.cos), k = 900 / Math.max(p.z - 2, 1), a = c.globalAlpha, e = away ? -2.1 : 2.1;
      c.globalAlpha = a * 0.9; for (const u of [-0.6, 0.6]) mirror(c, at(u, e), 0.34 * k, Math.min(1.9 * k, 330), away ? '#ff3b30' : '#ffe08a', t, u * 3);
      if (!away && p.z > 4) { c.globalAlpha = a * 0.2; c.fillStyle = '#ffe9a0'; c.beginPath(); [[-0.7, 2.1], [0.7, 2.1], [1.9, 9], [-1.9, 9]].map(([u, w]) => at(u, Math.min(w, p.z - 1.2))).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.fill(); }
      c.globalAlpha = a; draw(c, cam, p, car.low, t); if (p.z > 3) car.cab(c, cam, p);
      if (!away) for (const u of [-0.6, 0.6]) { const [x, y] = cam.at(p.x + u * p.cos + 2.15 * p.sin, 0.6, p.z - u * p.sin + 2.15 * p.cos), r = 0.5 * k, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, '#fff6cfe0'); g.addColorStop(0.3, '#ffe9a066'); g.addColorStop(1, '#ffe9a000'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
      c.globalAlpha = 1;
    };
    return { ping: (t) => (t < 4.1 ? 'unlit' : t < 6 || (t > 14 && t % 14 > 8.6 && t % 14 < 10.4) ? 'ping' : ''), box: [100, 560, 800, 340], paint(c, t) { const u = t % 14; c.save(); c.beginPath(); c.moveTo(0, 0); c.lineTo(900, 0); c.lineTo(900, 960); c.lineTo(500, 912); c.lineTo(0, 843); c.clip(); const d = (u - 7) * 9.5; if (u > 7 && d < go.len) one(c, t, go, d, red, true); const e = (u - 0.4) * 8.6; if (u > 0.4 && e < come.len) one(c, t, come, e, taxi, false); c.restore(); } };
  };
  const kinds = {
    noon: { step: 3, amp: [0.6, 7], after: glint, ride: day },
    neon: { after: dim, ride: night, lights, step: 2, amp: [0.8, 6.5], cuts: [440, 525, 700, 868, 968, 1128], clip: [[70, 385], [300, 255], [545, 77], [640, 35], [760, 7], [935, 7], [945, 75], [1100, 170], [1250, 257], [1250, 457], [750, 457], [400, 425]] },
  };
  const all = [];
  for (const pl of document.querySelectorAll('.plane')) {
    const k = kinds[pl.dataset.scene], me = { pl, on: false, draw: null, ready: false }; all.push(me);
    me.start = async () => {
      if (me.ready) return; me.ready = true;
      try {
        const tpl = pl.querySelector('template').content.cloneNode(true);
        const jobs = [...tpl.querySelectorAll('[data-src]')].map((e) => load(e.dataset.src).then(() => { if (e.tagName === 'IMG') e.src = e.dataset.src; else e.style.backgroundImage = `url(${JSON.stringify(e.dataset.src)})`; }));
        const tex = await load(pl.dataset.tex); await Promise.all(jobs);
        const pic = Object.fromEntries(await Promise.all([...tpl.querySelectorAll('[data-pic]')].map(async (e) => { const r = [e.dataset.pic, await load(e.dataset.of)]; e.remove(); return r; })));
        const sea = water(tpl.querySelector('.water'), tex, k), ride = k.ride(), cv = tpl.querySelector('.ride'), c = cv.getContext('2d'), z = 1.8, [x, y, w, h] = ride.box; cv.width = w * z; cv.height = h * z;
        const lamp = k.lights ? Object.fromEntries(['w1', 'w2', 'w3', 'w4', 'ring', 'tube'].map((n) => [n, tpl.querySelector('.' + n)])) : null; let n = 0;
        me.draw = (t, all) => {
          const on = k.lights?.(t); if (all || n++ % 2 === 0) sea(t, on);
          c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(z, 0, 0, z, -x * z, -y * z); ride.paint(c, t, pic);
          // バスが着いたら標識が、明かりが点き終わったら看板が、最後に光る
          const p = ride.ping(t); if (me.p !== p) { me.p = p; const go = pl.closest('.d').querySelector('.go'); go.classList.remove('ping', 'unlit'); if (p) go.classList.add(p); }
          if (on) for (const [m, e] of Object.entries(lamp)) { const v = m === 'tube' ? on.tube * 100 : 1 - on[m]; if (e.v !== v) { e.v = v; if (m === 'tube') e.style.clipPath = `inset(0 0 ${v}% 0)`; else e.style.opacity = v; } }
        };
        me.t = 0; me.draw(0, true);
        pl.append(tpl); await Promise.all([...pl.querySelectorAll('img')].map((i) => i.decode().catch(() => {})));
        pl.classList.add('live');
      } catch { me.draw = null; }
    };
  }
  if (!all.length) return;
  const btn = document.querySelector('.stop');
  let off = still.matches || mem.get() === 'off', raf = 0, last = 0;
  const tick = (n) => {
    raf = requestAnimationFrame(tick);
    if (n - last < 21) return; // 1秒に40回ほど
    const d = Math.min(0.1, (n - last) / 1000); last = n;
    for (const m of all) if (m.on && m.draw && m.pl.classList.contains('live')) m.draw((m.t += d));
  };
  const apply = () => {
    const go = !off && !document.hidden;
    for (const m of all) { if (go && m.on) m.start(); m.pl.classList.toggle('run', go && m.on); }
    cancelAnimationFrame(raf); raf = 0; if (go && all.some((m) => m.on)) { last = performance.now(); raf = requestAnimationFrame(tick); }
    if (btn) { btn.hidden = still.matches; btn.setAttribute('aria-pressed', off); btn.setAttribute('aria-label', off ? '絵を動かす' : '絵の動きを止める'); }
  };
  const io = new IntersectionObserver((es) => { for (const e of es) all.find((m) => m.pl.parentElement === e.target).on = e.isIntersecting; apply(); });
  all.forEach((m) => io.observe(m.pl.parentElement));
  btn && btn.addEventListener('click', () => { off = !off; mem.set(off ? 'off' : 'on'); apply(); });
  still.addEventListener('change', () => { off = still.matches || mem.get() === 'off'; apply(); });
  document.addEventListener('visibilitychange', apply);
  if (import.meta.env.DEV || new URLSearchParams(location.search).has('at')) window.__at = (t) => all.forEach((m) => m.draw?.((m.t = t), true)); // 決まった秒の絵を見る（確かめ用）
}
