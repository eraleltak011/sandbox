// トップの絵の中を走る乗り物。絵の遠近に合わせたカメラで、箱を組んだバスと車を平塗りで描く。
// 絵は1辺900の板として数える。地面の点 (X, Z) は、幅 X メートル、奥行き Z メートル
export const camera = (cx, horizon, high, f = 900) => ({ cx, horizon, high, f, at: (X, Y, Z) => { const s = f / Math.max(Z, 0.25); return [cx + X * s, horizon + (high - Y) * s]; } });
const lerp = (a, b, t) => a + (b - a) * t;
/** 道の点をなめらかにつなぎ、進んだ距離から場所と向きを返す */
export const path = (pts) => {
  const P = [], n = pts.length, g = (i) => pts[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 24; k++) { const t = k / 24, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)], q = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); P.push([q(0), q(1)]); }
  P.push(pts[n - 1]); const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const len = L.at(-1), at = (s) => { const e = s < 0 ? s : s > len ? s - len : 0; s = Math.max(0, Math.min(len, s)); let i = 1; while (i < L.length - 1 && L[i] < s) i++; const t = (s - L[i - 1]) / (L[i] - L[i - 1] || 1), a = P[i - 1], b = P[i], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [lerp(a[0], b[0], t) + (e * (b[0] - a[0])) / m, lerp(a[1], b[1], t) + (e * (b[1] - a[1])) / m]; };
  return { len, at };
};
/** 前輪と後輪が道の上に乗るように置く */
export const place = (road, s, wheel) => { const f = road.at(s), r = road.at(s - wheel), a = Math.atan2(f[0] - r[0], f[1] - r[1]); return { x: (f[0] + r[0]) / 2, z: (f[1] + r[1]) / 2, sin: Math.sin(a), cos: Math.cos(a), s }; };

// 車の中の座標: u 右、v 上、w 前
const world = (p, u, w) => [p.x + u * p.cos + w * p.sin, p.z - u * p.sin + w * p.cos];
export function draw(c, cam, p, car, t) {
  const H = car.width / 2, F = car.len / 2, scr = (u, v, w) => { const [X, Z] = world(p, u, w); return cam.at(X, v, Z); };
  const poly = (pts, fill) => { c.fillStyle = fill; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
  if ([[H, F], [H, -F], [-H, F], [-H, -F]].some(([u, w]) => world(p, u, w)[1] < 1.2)) return;
  if (car.shadow) poly([[-H, F], [-H - 1, F - 0.3], [-H - 1, -F - 0.3], [-H, -F - 0.2], [H, -F - 0.2], [H, F]].map(([u, w]) => { const [X, Z] = world(p, u, w); return cam.at(X, 0, Z); }), car.shadow);
  // 見えている面だけを、遠い順に
  const sides = [['right', [1, 0], (a, v) => scr(H, v, a), F], ['left', [-1, 0], (a, v) => scr(-H, v, -a), F], ['front', [0, 1], (a, v) => scr(a, v, F), H], ['back', [0, -1], (a, v) => scr(-a, v, -F), H]]
    .map(([name, [nu, nw], at, half]) => { const [mx, mz] = world(p, nu * H, nw * F), nx = nu * p.cos + nw * p.sin, nz = -nu * p.sin + nw * p.cos; return { name, at, half, d: Math.hypot(mx, mz), see: nx * mx + nz * mz < 0 }; }).filter((s) => s.see).sort((a, b) => b.d - a.d);
  const pen = (s) => ({ q: (a, v0, b, v1, fill) => poly([s.at(a, v0), s.at(b, v0), s.at(b, v1), s.at(a, v1)], fill), p: (pts, fill) => poly(pts.map(([a, v]) => s.at(a, v)), fill), o: (a, v, r, fill, n = 20) => poly(Array.from({ length: n }, (_, i) => s.at(a + r * Math.cos((i / n) * 6.2832), v + r * Math.sin((i / n) * 6.2832))), fill), h: s.half });
  for (const s of sides) (s.name === 'left' || s.name === 'right' ? car.side : car[s.name])(pen(s), s.name, t);
  if (car.top) car.top((u, v, w, fill, pts) => poly((pts ?? [[-u, w], [u, w], [u, -w], [-u, -w]]).map(([a, b]) => scr(a, v, b)), fill), cam, t);
}

/** 岬を回る小さなバス。クリームと青の2色 */
export const bus = (blink) => {
  const cream = { right: '#fbf6e6', left: '#cfd9ea', back: '#e9e6da', front: '#e9e6da' }, blue = { right: '#1f7fd6', left: '#12529c', back: '#1a6cbc', front: '#1a6cbc' }, glass = { right: '#14385c', left: '#0d2747', back: '#123253', front: '#123253' }, top = 2.12, base = 0.24;
  const wheel = (f, a) => { f.o(a, 0.34, 0.37, '#0d1a30'); f.o(a, 0.3, 0.29, '#1b2536'); f.o(a, 0.3, 0.14, '#c9d2dc'); };
  return { len: 5.6, width: 1.72, wheel: 3.2, shadow: '#0a1f52',
    side(f, k) {
      const h = f.h, dir = 1; f.q(-h, base, h, top, cream[k]); f.q(-h, base, h, 0.95, blue[k]); f.q(-h, 1.02, h, 1.08, '#e8552c'); f.q(-h, top - 0.1, h, top, k === 'right' ? '#ffffff' : '#dbe5f3');
      const n = 5, w = (h * 2 - 0.5) / n; for (let i = 0; i < n; i++) { const a = -h + 0.25 + i * w; f.q(a + 0.05, 1.2, a + w - 0.05, 1.82, glass[k]); f.p([[a + w * 0.55, 1.82], [a + w * 0.8, 1.82], [a + w * 0.5, 1.2], [a + w * 0.25, 1.2]], k === 'right' ? '#2f6f9f' : '#1d4a72'); }
      if (k === 'left') { f.q(-h + 0.25, 0.32, -h + 0.95, 1.86, '#0d2747'); f.q(-h + 0.57, 0.32, -h + 0.63, 1.86, cream.left); }
      wheel(f, -h * 0.58 * dir); wheel(f, h * 0.58 * dir);
    },
    back(f, k, t) {
      const h = f.h; f.q(-h, base, h, top, cream.back); f.q(-h, base, h, 0.95, blue.back); f.q(-h, 1.02, h, 1.08, '#e8552c'); f.q(-h, top - 0.1, h, top, '#f8f6ee');
      f.q(-h + 0.2, 1.2, h - 0.2, 1.84, glass.back); f.p([[0.1, 1.84], [0.45, 1.84], [0.1, 1.2], [-0.25, 1.2]], '#2a5f8a');
      f.q(-0.24, 0.4, 0.24, 0.55, '#f4f1e2'); f.q(-h, base, h, base + 0.1, '#22324d'); const b = blink(t), stop = b.stop ? '#ff4a30' : '#a92a20';
      for (const s of [-1, 1]) { f.q(s * (h - 0.1), 0.6, s * (h - 0.32), 0.9, stop); f.q(s * (h - 0.32), 0.6, s * (h - 0.48), 0.9, b.left && s > 0 ? '#ffc23a' : '#c98322'); }
    },
    front(f) { const h = f.h; f.q(-h, base, h, top, cream.front); f.q(-h, base, h, 0.95, blue.front); f.q(-h + 0.12, 1.1, h - 0.12, 1.84, glass.front); f.o(-h + 0.25, 0.7, 0.12, '#fff8dc'); f.o(h - 0.25, 0.7, 0.12, '#fff8dc'); },
  };
};

/** 夜の車。屋根が一段せまい箱を2つ重ねる。lamp があればタクシーのあんどん */
export const sedan = ({ body, dark, roof, lamp }) => {
  const C = 0.86, belt = 0.86;
  const low = { len: 4.3, width: 1.7, wheel: 2.6,
    side(f, k) { const h = f.h; f.q(-h, 0.22, h, belt, k === 'right' ? body : dark); f.q(-h, 0.5, h, 0.55, roof); for (const a of [-h * 0.62, h * 0.62]) { f.o(a, 0.33, 0.35, '#030b14'); f.o(a, 0.31, 0.16, '#51707c'); } },
    front(f) { const h = f.h; f.q(-h, 0.22, h, belt, body); f.q(-h, 0.22, h, 0.36, '#0a1826'); f.q(-h + 0.42, 0.46, h - 0.42, 0.68, '#0a1826'); f.q(-0.25, 0.3, 0.25, 0.42, '#d9e6d2'); for (const s of [-1, 1]) f.q(s * (h - 0.05), 0.46, s * (h - 0.4), 0.7, '#fff6cf'); },
    back(f) { const h = f.h; f.q(-h, 0.22, h, belt, dark); f.q(-h, 0.22, h, 0.36, '#0a1826'); f.q(-0.25, 0.44, 0.25, 0.58, '#d9e6d2'); for (const s of [-1, 1]) f.q(s * (h - 0.05), 0.5, s * (h - 0.48), 0.72, '#ff3b30'); },
    top(q) { q(low.width / 2, belt, low.len / 2, body); } };
  const cab = (c, cam, p) => { // 上の部屋は台形
    const H = low.width / 2, S = (u, v, w) => { const [X, Z] = world(p, u, w); return cam.at(X, v, Z); }, P = (pts, fill) => { c.fillStyle = fill; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
    const b = [H - 0.06, 0.95, -1.75], r = [H - 0.24, 0.3, -1.2], top = 1.36, away = p.cos > 0, bw = away ? b[2] : b[1], rw = away ? r[2] : r[1];
    // 見える横の窓
    const s = away ? (p.x < 0 ? 1 : -1) : (p.x < 0 ? -1 : 1); P([S(s * b[0], belt, b[1]), S(s * b[0], belt, b[2]), S(s * r[0], top, r[2]), S(s * r[0], top, r[1])], roof); P([S(s * (b[0] - 0.01), belt + 0.07, b[1] - 0.24), S(s * (b[0] - 0.01), belt + 0.07, b[2] + 0.24), S(s * (r[0] + 0.01), top - 0.06, r[2] + 0.06), S(s * (r[0] + 0.01), top - 0.06, r[1] - 0.06)], '#12394a');
    P([S(-b[0], belt, bw), S(b[0], belt, bw), S(r[0], top, rw), S(-r[0], top, rw)], roof); P([S(-b[0] + 0.12, belt + 0.05, bw), S(b[0] - 0.12, belt + 0.05, bw), S(r[0] - 0.07, top - 0.05, rw), S(-r[0] + 0.07, top - 0.05, rw)], '#174a58'); P([S(0.05, belt + 0.05, bw), S(0.38, belt + 0.05, bw), S(0.3, top - 0.05, rw), S(0.06, top - 0.05, rw)], '#2d6f78');
    P([S(-r[0], top, r[1]), S(r[0], top, r[1]), S(r[0], top, r[2]), S(-r[0], top, r[2])], body);
    if (lamp) P([S(-0.26, top, -0.35), S(0.26, top, -0.35), S(0.2, top + 0.2, -0.35), S(-0.2, top + 0.2, -0.35)], '#ffd76a');
  };
  return { low, cab };
};
/** 濡れた道に映る光。横にぎざぎざの帯を、下へ重ねる */
export const mirror = (c, [x, y], w, h, color, t, seed) => { c.fillStyle = color; const n = Math.ceil(h / 3); for (let i = 0; i < n; i++) { const k = i / n, a = Math.sin(i * 1.9 + seed + t * 5) * 0.35 + Math.sin(i * 0.7 - t * 3.1 + seed) * 0.35, ww = w * (0.75 + a * (0.4 + k)) * (1 - k * 0.55); if (ww > 0) c.fillRect(x - ww / 2 + Math.sin(i * 0.5 + t * 2) * w * 0.12 * k, y + i * 3, ww, 3.3); } };
