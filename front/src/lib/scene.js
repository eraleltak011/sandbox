// トップの2枚の絵を動かす。動かさない設定の人には、はじめの1枚のまま見せる
(() => {
  const still = matchMedia('(prefers-reduced-motion:reduce)');
  const key = 'top-motion', mem = { get() { try { return localStorage.getItem(key); } catch { return null; } }, set(v) { try { localStorage.setItem(key, v); } catch {} } };
  const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  // 水：1行ずつ左右にずらす。xの区切りごとに揺れをずらすので、光の筋が別々に揺れる
  const water = (cv, tex, o) => {
    const c = cv.getContext('2d'), W = cv.width = tex.naturalWidth, H = cv.height = tex.naturalHeight;
    if (o.clip) { c.beginPath(); o.clip.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.clip(); }
    const cuts = [0, ...(o.cuts || []), W], st = o.step;
    return (t) => {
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
      if (o.after) o.after(c, t, W, H);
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
  const kinds = {
    noon: { step: 3, amp: [0.6, 7], after: glint },
    neon: { step: 2, amp: [0.8, 6.5], cuts: [440, 525, 700, 868, 968, 1128], clip: [[70, 385], [300, 255], [545, 77], [640, 35], [760, 7], [935, 7], [945, 75], [1100, 170], [1250, 257], [1250, 457], [750, 457], [400, 425]] },
  };
  const all = [];
  for (const pl of document.querySelectorAll('.plane')) {
    const k = kinds[pl.dataset.scene], me = { pl, on: false, draw: null, ready: false }; all.push(me);
    me.start = async () => {
      if (me.ready) return; me.ready = true;
      try {
        const tpl = pl.querySelector('template').content.cloneNode(true);
        const jobs = [...tpl.querySelectorAll('[data-src]')].map((e) => load(e.dataset.src).then(() => { if (e.tagName === 'IMG') e.src = e.dataset.src; else e.style.backgroundImage = `url(${e.dataset.src})`; }));
        const tex = await load(pl.dataset.tex); await Promise.all(jobs);
        me.draw = water(tpl.querySelector('canvas'), tex, k); me.draw(0);
        pl.append(tpl); await Promise.all([...pl.querySelectorAll('img')].map((i) => i.decode().catch(() => {})));
        pl.classList.add('live');
      } catch { me.draw = null; }
    };
  }
  if (!all.length) return;
  const btn = document.querySelector('.stop');
  let off = still.matches || mem.get() === 'off', raf = 0, last = 0, t = 0;
  const tick = (n) => {
    raf = requestAnimationFrame(tick);
    if (n - last < 40) return; // 1秒に24回ほど
    t += Math.min(0.1, (n - last) / 1000); last = n;
    for (const m of all) if (m.on && m.draw) m.draw(t);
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
})();
