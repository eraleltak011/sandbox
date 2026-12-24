// 自前で焼いた絵が実際に動くかを見る試験場。2D canvas の drawImage だけ（WebGL なし）。
const A = new URL('assets/', import.meta.url).href, $ = (id) => document.getElementById(id), cv = $('v'), g = cv.getContext('2d');
const img = (n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = A + n + '.png'; });
const [S, ground, props, man, manShadow, hitFx, dust] = await Promise.all([fetch(A + 'sprites.json').then((r) => r.json()), ...['ground', 'props', 'man', 'man_shadow', 'hit', 'dust'].map(img)]);
const GW = ground.width, GH = ground.height, SQ = 0.5, M = S.man, STRIDE = 19, calm = matchMedia('(prefers-reduced-motion: reduce)');
// x,y は地面の座標。画面の縦は y の半分（見下ろし30度）
const START = [['house', 130, 150], ['frame', 300, 210], ['crane', 415, 160], ['tree', 40, 300], ['tree', 520, 260], ['tree', 60, 560], ['tree', 500, 610], ['tree', 540, 420], ['lamp', 190, 560], ['mixer', 400, 330], ['table', 210, 390], ['bricks', 455, 400], ['planks', 380, 470], ['fence', 150, 620], ['fence', 118, 620], ['fence', 380, 640], ['fence', 412, 640], ['cone', 250, 600], ['cone', 325, 610],
  ['crate', 300, 430], ['crate', 340, 400], ['crate', 120, 420], ['barrel', 160, 470], ['barrel', 440, 500], ['barrel', 250, 330]];
const MOVES = new Set(['crate', 'barrel', 'cone']);
const things = START.map(([n, x, y]) => ({ n, x, y, r: S.props[n].r, move: MOVES.has(n), hp: MOVES.has(n) ? 3 : 0, shake: 0 }));
const me = { x: 285, y: 520, d: 0, dist: 0, moving: false, swing: -1, t: 0 }, fx = [], keys = new Set(); let aim = null, scale = 2, W = 0, H = 0, camX = 0, camY = 0;
export const state = { me, things, ms: [] }; globalThis.yard = state;

function fit() {
  const d = devicePixelRatio || 1, n = Math.max(1, Math.round(Math.max(Math.min(innerWidth, innerHeight) * d / 250, innerWidth * d / GW, innerHeight * d / GH)));
  scale = n / d; W = Math.min(GW, Math.ceil(innerWidth / scale)); H = Math.min(GH, Math.ceil(innerHeight / scale)); cv.width = W; cv.height = H; cv.style.width = W * scale + 'px'; cv.style.height = H * scale + 'px';
}
const DIR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
const free = (t) => t.x > t.r + 4 && t.x < GW - t.r - 4 && t.y > 110 && t.y < GH / SQ - 20 && things.every((o) => o === t || Math.hypot(o.x - t.x, o.y - t.y) >= o.r + t.r - 0.5);
function hit() { if (me.swing < 0) me.swing = 0; }
function strike() {
  const a = me.d * Math.PI / 4, x = me.x + Math.sin(a) * 15, y = me.y + Math.cos(a) * 15;
  const t = things.filter((o) => Math.hypot(o.x - x, o.y - y) < o.r + 9).sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y))[0]; if (!t) return;
  t.shake = 0.25; fx.push({ i: hitFx, s: 32, x: (x + t.x) / 2, y: Math.max(me.y, t.y) + 1, z: 14, t: 0 });
  if (t.hp && --t.hp === 0) { things.splice(things.indexOf(t), 1); for (const k of [-7, 0, 7]) fx.push({ i: dust, s: 24, x: t.x + k, y: t.y + 2, z: 8, t: -Math.abs(k) / 70 }); }
}
function step(dt) {
  let dx = 0, dy = 0; for (const k of keys) { dx += DIR[k][0]; dy += DIR[k][1]; }
  if (!keys.size && aim) { dx = aim[0] / scale + camX - me.x; dy = (aim[1] / scale + camY) / SQ - me.y; if (Math.hypot(dx, dy) < 6) dx = dy = 0; }
  const m = Math.hypot(dx, dy), ox = me.x, oy = me.y; me.t += dt;
  if (me.swing >= 0) { const b = me.swing; me.swing += dt / 0.36; if (b < 0.6 && me.swing >= 0.6) strike(); if (me.swing >= 1) me.swing = -1; }
  if (m) {
    me.d = (Math.round(Math.atan2(dx, dy) / (Math.PI / 4)) + 8) % 8; const v = (me.swing >= 0 ? 0.35 : 1) * 62 * dt; me.x += dx / m * v; me.y += dy / m * v;
    for (const t of things) { // 当たり: 押せる物は先へ動かし、動けなければ自分が戻る
      let ex = t.x - me.x, ey = t.y - me.y, l = Math.hypot(ex, ey) || 1, over = t.r + 6 - l; if (over <= 0) continue; ex /= l; ey /= l;
      if (t.move) { const px = t.x, py = t.y; t.x += ex * over; t.y += ey * over; if (free(t)) { me.x -= ex * over * 0.45; me.y -= ey * over * 0.45; t.x = px + ex * over * 0.55; t.y = py + ey * over * 0.55; continue; } t.x = px; t.y = py; }
      me.x -= ex * over; me.y -= ey * over;
    }
    me.x = Math.max(12, Math.min(GW - 12, me.x)); me.y = Math.max(110, Math.min(GH / SQ - 14, me.y));
  }
  const moved = Math.hypot(me.x - ox, me.y - oy); me.dist += moved; me.moving = moved > 0.12 * dt * 60 * 0.5;
  for (const t of things) t.shake = Math.max(0, t.shake - dt);
  for (const f of fx) f.t += dt; while (fx.length && fx[0].t > 0.5) fx.shift();
}
function part(q, x, y) { g.drawImage(props, q[0], q[1], q[2], q[3], Math.round(x) - q[4], Math.round(y) - q[5], q[2], q[3]); }
function draw() {
  camX = Math.round(Math.max(0, Math.min(GW - W, me.x - W / 2))); camY = Math.round(Math.max(0, Math.min(GH - H, me.y * SQ - 14 - H / 2)));
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(ground, -camX, -camY); g.setTransform(1, 0, 0, 1, -camX, -camY);
  const c = me.swing >= 0 ? M.clips.hit : me.moving ? M.clips.walk : M.clips.idle, f = me.swing >= 0 ? Math.min(5, Math.floor(me.swing * 6)) : me.moving ? Math.floor(me.dist / STRIDE * 8) % 8 : calm.matches ? 0 : Math.floor(me.t * 3) % 4;
  const sx = (c[0] + f) * M.w, sy = me.d * M.h, mx = Math.round(me.x) - M.ox, my = Math.round(me.y * SQ) - M.oy;
  for (const t of things) part(S.props[t.n].shadow, t.x, t.y * SQ); g.drawImage(manShadow, sx, sy, M.w, M.h, mx, my, M.w, M.h);
  const list = [...things, me, ...fx.filter((q) => q.t >= 0)].sort((a, b) => a.y - b.y);
  for (const t of list) {
    if (t === me) g.drawImage(man, sx, sy, M.w, M.h, mx, my, M.w, M.h);
    else if (t.i) { const k = Math.floor(t.t / 0.07); if (k < 6) g.drawImage(t.i, k * t.s, 0, t.s, t.s, Math.round(t.x - t.s / 2), Math.round(t.y * SQ - t.z - t.s / 2), t.s, t.s); }
    else part(S.props[t.n].img, t.x + (t.shake > 0 ? Math.round(Math.sin(t.shake * 70) * 1.4) : 0), t.y * SQ);
  }
}
let last = performance.now();
function frame(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; const a = performance.now(); step(dt); draw(); state.ms.push(performance.now() - a); if (state.ms.length > 600) state.ms.shift(); requestAnimationFrame(frame); }
const key = (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; return Object.hasOwn(DIR, k) ? k : null; };
addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey) { keys.clear(); return; } const k = key(e); if (k) { keys.add(k); e.preventDefault(); } else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { hit(); e.preventDefault(); } });
addEventListener('keyup', (e) => keys.delete(key(e))); addEventListener('blur', () => { keys.clear(); aim = null; });
cv.addEventListener('pointerdown', (e) => { aim = [e.clientX, e.clientY]; try { cv.setPointerCapture(e.pointerId); } catch { /* 合成イベント */ } });
cv.addEventListener('pointermove', (e) => { if (aim) aim = [e.clientX, e.clientY]; });
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => { aim = null; });
$('hit').addEventListener('click', hit); addEventListener('resize', fit); fit(); requestAnimationFrame(frame);
