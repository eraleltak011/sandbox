// レコードの箱。手前に倒しながら、1枚ずつめくる。
import * as T from 'three';

const SP = 0.25, W = 4, IN = 0.68;            // 盤の間、12インチの幅、7インチの比
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function wood(seed, w = 512, h = 128, base = [176, 132, 86]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 150; i++) {
    const y = rnd(seed + i) * h, d = rnd(seed + i * 3.3), a = .05 + rnd(seed + i * 7) * .13;
    g.strokeStyle = d > .5 ? `rgba(84,50,24,${a})` : `rgba(236,200,150,${a})`; g.lineWidth = .5 + rnd(seed + i * 2) * 2.2;
    g.beginPath(); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * .012 + seed + i * .05) * 5); g.stroke();
  }
  for (let i = 0; i < 2; i++) { const x = rnd(seed + 50 + i) * w, y = rnd(seed + 60 + i) * h; g.fillStyle = 'rgba(70,40,20,.45)'; g.beginPath(); g.ellipse(x, y, 9, 4, 0, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(40,24,12,.3)'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 4, w, 4);
  return c;
}
const tex = (c, r) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = r.capabilities.getMaxAnisotropy(); return t; };

export function makeHako(canvas, ban, hako, { src, onMove, onSettle, calm }) {
  const R = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
  R.toneMapping = T.NoToneMapping;
  const S = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 100);
  S.add(new T.HemisphereLight(0xeaf0f4, 0x8a7a66, 1.9));
  const sun = new T.DirectionalLight(0xfff1dc, 2.1); sun.position.set(-3.2, 15, 7); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 11, bottom: -11, near: 1, far: 40 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 7;
  S.add(sun, sun.target);

  const floor = new T.Mesh(new T.PlaneGeometry(80, 80), new T.ShadowMaterial({ opacity: .34 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; S.add(floor);

  // ---- 箱
  const box = new T.Group(); S.add(box);
  const depth = ban.length * SP + 6.4, front = 4.95, inW = 4.5, wallH = 2.15;
  const plank = (w, h, d, x, y, z, seed, base) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshStandardMaterial({ map: tex(wood(seed, 512, 96, base), R), roughness: .85 }));
    m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; box.add(m); return m;
  };
  const midZ = front - depth / 2, tones = [[178, 132, 84], [164, 118, 74], [186, 142, 94]];
  for (let k = 0; k < 3; k++) {
    const y = .36 + k * .72;
    for (const s of [-1, 1]) { const m = plank(depth, .66, .16, s * (inW / 2 + .08), y, midZ, 10 + k + s * 4, tones[k]); m.rotation.y = Math.PI / 2; }
    plank(inW + .32, .66, .16, 0, y, front + .08, 30 + k, tones[(k + 1) % 3]); plank(inW + .32, .66, .16, 0, y, front - depth - .08, 40 + k, tones[k]);
  }
  for (const x of [-1, 1]) plank(.22, wallH, .1, x * (inW / 2 - .02), wallH / 2, front + .2, 50 + x, [150, 106, 64]);
  const bed = new T.Mesh(new T.BoxGeometry(inW, .1, depth), new T.MeshStandardMaterial({ color: 0x5a412a, roughness: 1 })); bed.position.set(0, .05, midZ); bed.receiveShadow = true; box.add(bed);

  // ---- 盤
  const load = new T.TextureLoader(), G12 = new T.BoxGeometry(W, W, .055), G7 = new T.BoxGeometry(W * IN, W * IN, .04);
  const items = ban.map((b, j) => {
    const f7 = b.f === '7インチ', edge = new T.MeshStandardMaterial({ color: new T.Color(b.col).lerp(new T.Color('#efe6d4'), .55), roughness: .95 });
    const face = new T.MeshStandardMaterial({ color: b.col, roughness: .72 }), back = new T.MeshStandardMaterial({ color: 0xe6dcc8, roughness: .95 });
    const m = new T.Mesh(f7 ? G7 : G12, [edge, edge, edge, edge, face, back]); m.castShadow = m.receiveShadow = true;
    const g = new T.Group(); g.add(m); m.position.y = (f7 ? W * IN : W) / 2; box.add(g);
    return { b, g, m, face, back, f7, jx: (rnd(j) - .5) * .16, jr: (rnd(j + 9) - .5) * .022, on: 0, want: 0 };
  });
  // 裏は、題と曲の名前だけの簡単な版
  const ura = (j) => { const it = items[j]; if (!it || it.ura) return; it.ura = 1; const c = document.createElement('canvas'); c.width = c.height = 640; const g = c.getContext('2d'), b = it.b;
    g.fillStyle = '#e9e2d2'; g.fillRect(0, 0, 640, 640); g.fillStyle = '#2a2724'; g.font = '700 40px "Orai Body",sans-serif'; g.fillText(b.t, 48, 92, 540); g.font = '500 24px "Orai Body",sans-serif'; g.fillText(b.a, 48, 130, 540);
    (b.men ?? []).forEach((l, m) => l.forEach((t, k) => g.fillText(`${m ? 'B' : 'A'}${k + 1}　${t}`, 48 + m * 286, 210 + k * 44, 262))); g.fillRect(48, 560, 544, 2); g.font = '500 18px "Orai Body",sans-serif'; g.fillText(`${b.l}　${b.y}`, 48, 592, 500);
    it.back.map = tex(c, R); it.back.color.set(0xffffff); it.back.needsUpdate = true; };
  const need = (j) => { const it = items[j]; if (!it || it.asked) return; it.asked = 1; load.load(src(it.b.id), (t) => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = R.capabilities.getMaxAnisotropy(); it.face.map = t; it.face.color.set(0xffffff); it.face.needsUpdate = true; wake(); }); };

  const mix = items.some((i) => !i.f7);
  // ---- 仕切り板
  const tabs = hako.map((h, k) => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 200; const g = c.getContext('2d');
    g.fillStyle = '#f2ead9'; g.fillRect(0, 0, 1024, 200); g.fillStyle = '#ff6a1f'; g.fillRect(0, 0, 40, 200); g.textBaseline = 'middle';
    g.fillStyle = '#23211e'; g.textAlign = 'left'; g.font = '110px "Orai Pop",sans-serif'; g.fillText(h.name, 80, 106, 900);
    const lab = new T.MeshStandardMaterial({ map: tex(c, R), roughness: .9 }), pl = new T.MeshStandardMaterial({ color: 0xe8decb, roughness: .9 });
    const gr = new T.Group(), body = new T.Mesh(new T.BoxGeometry(W + .1, 4.05, .05), pl); body.position.y = 2.02;
    const tab = new T.Mesh(new T.BoxGeometry(2.7, .53, .05), [pl, pl, pl, pl, lab, pl]); tab.position.set(-.62 + (k % 2) * 1.24, 4.3, 0);
    for (const m of [body, tab]) { m.castShadow = m.receiveShadow = true; gr.add(m); } box.add(gr);
    return { gr, at: ban.findIndex((b) => b.h === h.id) - .93 };
  });

  // ---- 盤（鳴らすと顔を出す）
  const dc = document.createElement('canvas'); dc.width = dc.height = 512;
  const dt = tex(dc, R), disc = new T.Mesh(new T.CylinderGeometry(1.86, 1.86, .03, 96), [new T.MeshStandardMaterial({ color: 0x111111 }), new T.MeshStandardMaterial({ map: dt, roughness: .38, metalness: .1 }), new T.MeshStandardMaterial({ color: 0x151515 })]);
  disc.rotation.x = Math.PI / 2; disc.castShadow = true; const dg = new T.Group(); dg.add(disc); box.add(dg); dg.visible = false;
  const paintDisc = (b) => {
    const g = dc.getContext('2d'); g.fillStyle = '#17171a'; g.fillRect(0, 0, 512, 512);
    for (let r = 84; r < 252; r += 2.2) { g.strokeStyle = `rgba(255,255,255,${.03 + rnd(r) * .07})`; g.beginPath(); g.arc(256, 256, r, 0, 7); g.stroke(); }
    const sh = g.createConicGradient(.6, 256, 256); for (const [p, a] of [[0, 0], [.08, .17], [.16, 0], [.5, 0], [.58, .17], [.66, 0], [1, 0]]) sh.addColorStop(p, `rgba(255,255,255,${a})`); g.fillStyle = sh; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill();
    g.fillStyle = b.lab ?? '#ff6a1f'; g.beginPath(); g.arc(256, 256, 82, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.92)'; g.textAlign = 'center'; g.font = '600 19px "Orai Body",sans-serif'; g.fillText(b.l, 256, 222, 140); g.font = '600 15px "Orai Body",sans-serif'; g.fillText(b.a, 256, 306, 130);
    g.fillStyle = '#d9d4ca'; g.beginPath(); g.arc(256, 256, 8, 0, 7); g.fill(); dt.needsUpdate = true;
  };

  // ---- 動き
  let cur = 0, goal = 0, play = -1, moto = 0, out = 0, raf = 0, last = 0, moving = false, drag = null, wide = true, lastShown = -1;
  const N = ban.length;
  function pose() {
    const a = clamp(cur, 0, N - 1), cz = -a * SP;
    box.position.z = -cz;                    // 箱のほうが手前に寄ってくる
    items.forEach((it, j) => {
      const d = j - a, k = ease(1 - Math.abs(d) / .9), fall = ease(clamp(-d, 0, 1));
      const back = -.2 - clamp(d, 0, 1) * .05, ang = back * (1 - fall) + (1.13 + Math.min(-d - 1, 8) * .006) * fall;
      it.g.rotation.x = d >= 0 ? back + k * .06 : ang;
      const lift = k * (it.f7 && mix ? .95 : .14);
      it.g.position.set(it.jx * (1 - k), .12 + lift - fall * .02, -j * SP + (d > 0 ? -.35 * clamp(d, 0, 1) : .62 * fall));
      it.g.rotation.z = it.jr * (1 - k);
      it.g.visible = d > -9 && d < 16;
      if (d > -3 && d < 7) need(j); if (d < 2 && d > -4) ura(j);
    });
    for (const t of tabs) { const d = t.at - a, f = ease(clamp(-d, 0, 1)); t.gr.rotation.x = -.22 * (1 - f) + 1.12 * f; t.gr.position.set(0, .1, -t.at * SP + (d > 0 ? -.35 * clamp(d, 0, 1) : .62 * f)); t.gr.visible = d > -8 && d < 34; }
    if (out > .001) { const it = items[moto], s = it.f7 ? IN : 1; dg.visible = true; dg.scale.setScalar(s); dg.rotation.x = it.g.rotation.x; const h = (it.f7 ? W * IN : W) / 2 + out * 1.55 * s; dg.position.set(it.g.position.x, it.g.position.y + Math.cos(it.g.rotation.x) * h, it.g.position.z + Math.sin(it.g.rotation.x) * h - .05); } else dg.visible = false;
  }
  function frame(t) {
    const dt2 = Math.min(.05, (t - last) / 1000 || .016); last = t;
    const far = Math.abs(goal - cur), k = 1 - Math.exp(-dt2 * (far > 3 ? 5.2 : 8.5)); cur += (goal - cur) * k;
    if (far < .002) cur = goal;
    const wantOut = play >= 0 && Math.abs(cur - play) < .3 ? 1 : 0; out += (wantOut - out) * (1 - Math.exp(-dt2 * 5));
    if (Math.abs(wantOut - out) < .002) out = wantOut;
    if (out > 0 && !calm) disc.rotation.y -= dt2 * 3.49;            // 33回転
    const now = Math.round(clamp(cur, 0, N - 1)); if (now !== lastShown) { lastShown = now; onMove?.(now, far); }
    if (moving && far < .06 && !drag) { moving = false; onSettle?.(Math.round(goal)); }
    pose(); R.render(S, cam);
    raf = (cur !== goal || out !== wantOut || (out > 0 && !calm) || drag) && !document.hidden ? requestAnimationFrame(frame) : 0;
  }
  function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function go(j, jump) { goal = clamp(j, 0, N - 1); moving = true; if (jump || calm) cur = goal; wake(); }
  function size() {
    const r = canvas.getBoundingClientRect(); if (!r.width) return; R.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; wide = cam.aspect > 1;
    // 盤がいつも同じくらいの大きさに見えるように、狭い画面では下がる
    const need = 5.5 / Math.min(1, cam.aspect * 1.02), dist = Math.max(need / (2 * Math.tan(Math.PI / 12)) * 1.02, 14.4), Y = 2.95;
    const el = .53; cam.position.set(0, Y + Math.sin(el) * dist, Math.cos(el) * dist); cam.lookAt(0, Y, 0); cam.updateProjectionMatrix(); wake();
  }
  new ResizeObserver(size).observe(canvas); document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });

  // ---- 手でめくる。下へ引くと次、上へ押すと前。スマホは横へ払う
  canvas.addEventListener('pointerdown', (e) => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, g: goal, t: e.timeStamp, touch: e.pointerType === 'touch', d: 0 }; });
  addEventListener('pointermove', (e) => {
    if (!drag) return; const dx = drag.x - e.clientX, dy = e.clientY - drag.y, v = drag.touch ? dx : Math.abs(dx) > Math.abs(dy) ? dx : dy; drag.d = Math.max(drag.d, Math.abs(dx), Math.abs(dy));
    if (drag.d > 6) { canvas.classList.add('tsukami'); goal = clamp(drag.g + v / (drag.touch ? 44 : 38), 0, N - 1); moving = true; wake(); }
  });
  const drop = (e) => {
    if (!drag) return; const d = drag; drag = null; canvas.classList.remove('tsukami');
    if (d.d <= 6 && e.type === 'pointerup') { // 押しただけ: 奥を押すと次、手前を押すと前
      const r = canvas.getBoundingClientRect(), y = (e.clientY - r.top) / r.height; go(Math.round(goal) + (y > .74 ? -1 : 1));
    } else go(Math.round(goal));
  };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  size(); pose();
  return { go, wake, get at() { return Math.round(goal); }, play(j) { play = j; if (j >= 0) { moto = j; paintDisc(ban[j]); } wake(); }, sute() { cancelAnimationFrame(raf); raf = 1; R.dispose(); R.forceContextLoss(); }, warm() { need(0); for (let i = 0; i < 9; i++) need(i); } };
}
