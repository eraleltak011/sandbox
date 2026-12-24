// 紙の部品。描いて、切り抜いて、厚みを付けて、折り目で動かす。
// もとは画風の倉庫「紙町」(games/lab/soko/kado/tools/src/paper.js) の sheet。ここでは裏面、蝶つがい、透ける影を足した。
import * as T from '../vendor/three/three.module.js';
export { T };
export const C = (h) => new T.Color(h);
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (t) => t * t * (3 - 2 * t);
export const rng = (s) => { s = (s * 7919 + 13) % 2147483647 || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
// 色は「紙町」と同じ
export const P = { ind: '#3c5080', indD: '#2a3a60', indL: '#6f8bb5', ver: '#d2533d', verD: '#a23a30', verL: '#e88468', must: '#e0ab45', mustD: '#b27e2c', cream: '#f3e6c8', creamD: '#dcc8a0', moss: '#6f8c50', mossD: '#4d6b42', mossL: '#9db068', brown: '#8d5d40', brownD: '#593a30', brownL: '#b98a5c', ink: '#372a35', plum: '#7d5283', plumD: '#5d3a66', plumL: '#a98ab0', teal: '#4f9088', tealL: '#8fc0b4', gray: '#a8a09c', grayD: '#7f7881', road: '#8a7f9b', skin: '#f3c9a0', skinB: '#e0a478', white: '#faf4e6', hair: '#3a3049', pink: '#ec9a7e', edge: '#f8efdc', card: '#d8c6a4' };

const all = { glow: [], tint: [], shade: [], bytes: 0, count: 0 };
export const reg = all;

/** 描くための筆。座標は y が上。(0,0) は、その紙を留める所（蝶つがい、割りピン、足もと） */
function pen(x, R) {
  const j = (s) => (R() - .5) * 2 * s;
  const paint = (c, q) => { if (c === null) { x.save(); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.fill(); x.restore(); } else if (c) { x.fillStyle = c; x.fill(); } if (q.l) { x.strokeStyle = q.lc ?? 'rgba(55,42,53,.5)'; x.lineWidth = q.l; x.stroke(); } };
  const g = { x, R, j,
    poly(p, c, q = {}) { const d = q.j ?? .01; x.beginPath(); p.forEach(([a, b], i) => { const X = a + j(d), Y = b + j(d); if (!i) x.moveTo(X, Y); else { const [u, v] = p[i - 1]; x.quadraticCurveTo((u + a) / 2 + j(d), (v + b) / 2 + j(d), X, Y); } }); x.closePath(); paint(c, q); return g; },
    // 角の丸い形。点の間をなめらかにつなぐ
    blob(p, c, q = {}) { const d = q.j ?? .006, n = p.length, P2 = p.map(([a, b]) => [a + j(d), b + j(d)]), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; x.beginPath(); x.moveTo(...mid(P2[n - 1], P2[0])); for (let i = 0; i < n; i++) x.quadraticCurveTo(...P2[i], ...mid(P2[i], P2[(i + 1) % n])); x.closePath(); paint(c, q); return g; },
    box(a, b, w, h, c, q) { return g.poly([[a, b], [a + w, b], [a + w, b + h], [a, b + h]], c, q); },
    el(a, b, r, s, c, q = {}) { x.beginPath(); const e = q.t ?? 0, n = r > .4 ? 30 : 18; for (let i = 0; i <= n; i++) { const t = (i % n) / n * 6.2832, u = 1 + j(q.j ?? .015), X = Math.cos(t) * r * u, Y = Math.sin(t) * s * u, px = a + X * Math.cos(e) - Y * Math.sin(e), py = b + X * Math.sin(e) + Y * Math.cos(e); i ? x.lineTo(px, py) : x.moveTo(px, py); } x.closePath(); paint(c, q); return g; },
    cv(p, c, l = .02, q = {}) { x.beginPath(); x.moveTo(...p[0]); if (p.length === 3) x.quadraticCurveTo(...p[1], ...p[2]); else for (const u of p.slice(1)) x.lineTo(u[0] + j(.004), u[1] + j(.004)); x.strokeStyle = c; x.lineWidth = l; if (q.dash) x.setLineDash(q.dash); x.stroke(); x.setLineDash([]); return g; },
    fold(a, b) { return g.cv([a, b], 'rgba(60,34,48,.28)', .022, { dash: [.07, .05] }); }, // 折り目の点線
    at(a, b, r, s, f) { x.save(); x.translate(a, b); if (r) x.rotate(r); if (s) Array.isArray(s) ? x.scale(...s) : x.scale(s, s); f(g); x.restore(); return g; },
    clip(p, f) { x.save(); x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.clip(); f(g); x.restore(); return g; },
  };
  return g;
}

/** 描いて切り抜いた 1 枚の canvas。bb = [左, 下, 右, 上] */
let seed = 1;
export function cut([x0, y0, x1, y1], draw, o = {}) {
  const k = o.k ?? 120, m = o.margin ?? .03, pad = m + .05, W = x1 - x0 + pad * 2, H = y1 - y0 + pad * 2, R = rng(o.seed ?? seed++);
  const mk = () => { const c = document.createElement('canvas'); c.width = Math.ceil(W * k); c.height = Math.ceil(H * k); return c; };
  const a = mk(), x = a.getContext('2d'); x.setTransform(k, 0, 0, -k, (pad - x0) * k, (y1 + pad) * k); x.lineJoin = x.lineCap = 'round'; draw(pen(x, R));
  if (o.dark) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = o.dark; x.fillRect(0, 0, a.width, a.height); const b = mk(), y = b.getContext('2d'); y.filter = `blur(${k * .012}px)`; y.drawImage(a, 0, 0); return { c: b, W, H, k, pad }; }
  if (o.fibre !== 0) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; const n = a.width * a.height / 240, z = k / 100; for (let i = 0; i < n; i++) { const X = R() * a.width, Y = R() * a.height, t = R() * 6.3, l = (2 + R() * 7) * z; x.strokeStyle = R() < .5 ? 'rgba(255,250,235,.12)' : 'rgba(60,30,40,.09)'; x.lineWidth = .8 * z; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(t) * l, Y + Math.sin(t) * l); x.stroke(); } }
  let c = a; if (m) { c = mk(); const y = c.getContext('2d'), r = m * k; for (let i = 0; i < 16; i++) { const t = i / 16 * 6.2832, u = r * (.8 + .4 * R()); y.drawImage(a, Math.cos(t) * u, Math.sin(t) * u); } y.globalCompositeOperation = 'source-in'; y.fillStyle = o.edge ?? P.edge; y.fillRect(0, 0, c.width, c.height); y.globalCompositeOperation = 'source-over'; y.drawImage(a, 0, 0); }
  return { c, W, H, k, pad };
}
const tex = (c) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; all.bytes += c.width * c.height * 5.3; all.count++; return t; };
// 切り口。同じ形を少しずつ後ろへずらして、紙の厚みにする
const edgeMat = (t, c) => { const m = new T.MeshLambertMaterial({ map: t, color: c, alphaTest: .5, side: T.DoubleSide }); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.a *= texture2D( map, vMapUv ).a;'); }; m.customProgramCacheKey = () => 'edge'; return m; };
export const STEP = .012;

/** 1枚の紙を立体にする。
 *  back: 裏の色か、裏に描く関数（めくる紙だけ）。glow: 夜に後ろから光る色。lit: いつも光る強さ。glim: うす明かり */
export function sheet(bb, draw, o = {}) {
  const s = cut(bb, draw, o), [x0, y0, x1, y1] = bb, ge = new T.PlaneGeometry(s.W, s.H); ge.translate((x0 + x1) / 2, (y0 + y1) / 2, 0);
  const t = tex(s.c), m = new T.MeshLambertMaterial({ map: t, alphaTest: .5, alphaToCoverage: true, side: o.back ? T.FrontSide : T.DoubleSide });
  if (o.lit || o.glim || o.glow) { m.emissiveMap = t; m.emissive = C(o.glow || '#ffffff'); m.emissiveIntensity = o.lit ?? o.glim ?? 0; if (o.glow) { m.userData = { base: o.lit ?? o.glim ?? 0, to: o.glowTo ?? 1, on: o.on ?? 1 }; all.glow.push(m); } }
  const g = new T.Group(), f = new T.Mesh(ge, m); f.castShadow = !o.lit && !o.noCast; f.receiveShadow = true; g.add(f); g.sheet = f; g.mat = m; g.bb = bb;
  const n = o.thick ?? 2; if (n) { const em = edgeMat(t, o.card ?? P.card); for (let i = 1; i <= n; i++) { const e = new T.Mesh(ge, em); e.position.z = -STEP * i; e.receiveShadow = true; g.add(e); } }
  if (o.back) { const b = document.createElement('canvas'); b.width = s.c.width; b.height = s.c.height; const y = b.getContext('2d'); y.save(); y.translate(b.width, 0); y.scale(-1, 1); y.drawImage(s.c, 0, 0); y.restore(); y.globalCompositeOperation = 'source-atop'; y.fillStyle = typeof o.back === 'string' ? o.back : '#efe3c8'; y.fillRect(0, 0, b.width, b.height); y.setTransform(s.k, 0, 0, -s.k, (s.pad + x1) * s.k, (y1 + s.pad) * s.k); y.lineJoin = y.lineCap = 'round'; const R = rng(77); if (typeof o.back === 'function') o.back(pen(y, R)); y.setTransform(1, 0, 0, 1, 0, 0); for (let i = 0; i < b.width * b.height / 260; i++) { const X = R() * b.width, Y = R() * b.height, a = R() * 6.3; y.strokeStyle = R() < .5 ? 'rgba(255,250,235,.16)' : 'rgba(60,30,40,.08)'; y.beginPath(); y.moveTo(X, Y); y.lineTo(X + Math.cos(a) * 7, Y + Math.sin(a) * 7); y.stroke(); }
    const bm = new T.MeshLambertMaterial({ map: tex(b), alphaTest: .5, alphaToCoverage: true, side: T.FrontSide }), be = new T.PlaneGeometry(s.W, s.H); be.translate(-(x0 + x1) / 2, (y0 + y1) / 2, 0); const bk = new T.Mesh(be, bm); bk.rotation.y = Math.PI; bk.position.z = -STEP * (n + 1); bk.receiveShadow = true; g.add(bk); g.back = bk; }
  return g;
}
/** 後ろの灯りで紙に映る影。夜だけ濃くなる */
export function shade(bb, draw, o = {}) { const s = cut(bb, draw, { k: 90, margin: 0, dark: '#3a1c26', ...o }), ge = new T.PlaneGeometry(s.W, s.H); ge.translate((bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2, 0); const m = new T.MeshBasicMaterial({ map: tex(s.c), transparent: true, opacity: 0, depthWrite: false }); const me = new T.Mesh(ge, m); me.renderOrder = 3; m.userData = { to: o.to ?? .92, on: 1 }; all.shade.push(m); const g = new T.Group(); g.add(me); g.mat = m; return g; }
export const put = (parent, s, x, y, z, rx = 0, ry = 0, rz = 0) => { s.position.set(x, y, z); s.rotation.set(rx, ry, rz); parent.add(s); return s; };
export const img = (bb, draw, o) => cut(bb, draw, o).c;
