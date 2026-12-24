// 絵を出す。1ドット単位で小さく描き、整数倍に広げる
import { air, bob } from './air.js';
/** 時刻ごとの空気の色。mul 掛ける、add 足す、lamp 灯りの強さ */
const SKY = [[16.5, [255, 218, 180], [70, 34, 22], 0], [17.4, [255, 188, 146], [66, 26, 22], 0.25], [18.2, [236, 168, 162], [46, 22, 30], 0.8], [19.2, [206, 188, 226], [12, 8, 22], 1], [21, [190, 194, 232], [0, 2, 12], 1], [24, [156, 166, 216], [0, 0, 8], 1]];
export function sky(h) { let i = 0; while (i < SKY.length - 2 && h > SKY[i + 1][0]) i++; const [a, b] = [SKY[i], SKY[i + 1]], u = Math.max(0, Math.min(1, (h - a[0]) / (b[0] - a[0]))), mix = (p, q) => p.map((v, k) => Math.round(v + (q[k] - v) * u)); return { mul: mix(a[1], b[1]), add: mix(a[2], b[2]), lamp: a[3] + (b[3] - a[3]) * u }; }
const rgb = (c) => `rgb(${c})`, load = (n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(Error(`絵が読めない: ${n}`)); i.src = new URL(`../assets/${n}.png`, import.meta.url); });
const layer = () => { const c = document.createElement('canvas'), x = c.getContext('2d'); return { c, x, size(w, h) { if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } x.imageSmoothingEnabled = false; } }; };
const INN = { sento: { steam: [{ at: [152, 100], h: 44, w: 20, n: 6, life: 5, color: '#f6ebcd' }, { at: [186, 100], h: 40, w: 20, n: 5, life: 4.4, color: '#f6ebcd' }], glow: [{ at: [105, 20], r: 11, color: '#ffdc9a' }, { at: [271, 20], r: 11, color: '#ffdc9a' }] }, mise: { glow: [{ at: [113, 20], r: 11, color: '#ffdc9a' }, { at: [239, 20], r: 11, color: '#ffdc9a' }] } };

export async function open(town, canvas) {
  const names = ['ground', 'pools', 'props', 'lights', 'items', ...Object.keys(town.rooms), ...Object.keys(town.cast).flatMap((c) => [`${c}_walk`, `${c}_face`])], img = Object.fromEntries(await Promise.all(names.map(async (n) => [n, await load(n)])));
  const ctx = canvas.getContext('2d'), glow = layer(), cam = { x: 0, y: 0, room: null }; let W = 1, H = 1, unit = 1;
  /** 画面に合わせて、1ドットを何画素で出すかを決める */
  function fit(where = cam.room) { const d = window.devicePixelRatio || 1, w = canvas.parentElement.clientWidth, h = canvas.parentElement.clientHeight, z = Math.max(1, Math.floor(Math.min(w * d / 190, h * d / (where && where !== 'town' ? 180 : 200)))); W = Math.ceil(w * d / z); H = Math.ceil(h * d / z); unit = z / d; canvas.width = W; canvas.height = H; canvas.style.width = `${W * unit}px`; canvas.style.height = `${H * unit}px`; ctx.imageSmoothingEnabled = false; glow.size(W, H); cam.jump = true; }
  const frame = (p, t, act, still) => { const c = town.cast[p.char], a = c.anims[p.moving ? 'walk' : act ? 'act' : 'idle'], n = p.moving ? Math.floor(p.walked / a.stride * a.frames.length) : still ? 0 : Math.floor(t * a.fps + p.char.length); return c.frames.indexOf(a.frames[n % a.frames.length]); };
  function body(x, p, t, act, still) { const c = town.cast[p.char], n = frame(p, t, act, still), X = Math.round(p.x) - cam.x, Y = Math.round(p.y) - cam.y; x.save(); x.translate(X, 0); if (p.dir < 0) x.scale(-1, 1); x.drawImage(img[`${p.char}_walk`], n * c.w, 0, c.w, c.h, -c.foot[0], Y - c.foot[1], c.w, c.h); x.restore(); }
  const shade = (x, p) => { const X = Math.round(p.x) - cam.x, Y = Math.round(p.y) - cam.y; x.fillStyle = 'rgba(18,14,30,.34)'; x.fillRect(X - 11, Y - 1, 22, 3); x.fillRect(X - 8, Y - 2, 16, 5); };
  const dots = (x, L) => { for (const [a, b, w, h, c] of L) { x.fillStyle = c; x.fillRect(a - cam.x, b - cam.y, w, h); } };
  function look(at, w, h, snap) { const to = (v, view, size, up = 0) => size <= view ? Math.round((size - view) / 2) + up : Math.max(0, Math.min(size - view, v - view / 2)), tx = to(at.x, W, w), ty = to(at.y - 22 + (at.lift ?? 0), H, h, at.lift ?? 0); if (snap) { cam.fx = tx; cam.fy = ty; } else { cam.fx += (tx - cam.fx) * 0.12; cam.fy += (ty - cam.fy) * 0.12; } cam.x = Math.round(cam.fx); cam.y = Math.round(cam.fy); }
  /** s = { where, at, people, acting(p), clock, t, still, mark } */
  function draw(s) {
    if (cam.room !== s.where) { fit(s.where); cam.room = null; } const t = s.still ? 3 : s.t, snap = cam.room !== s.where || cam.jump || s.still; cam.room = s.where; cam.jump = false; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.fillStyle = s.where === 'town' ? '#1c2a26' : '#120d14'; ctx.fillRect(0, 0, W, H);
    if (s.where !== 'town') {
      const r = town.rooms[s.where]; look(s.at, r.w, r.h, snap); const a = air(INN[s.where], t); ctx.drawImage(img[s.where], -cam.x, -cam.y); ctx.save(); ctx.beginPath(); ctx.rect(122 - cam.x, 32 - cam.y, 88, 86); ctx.clip(); if (s.where === 'sento') dots(ctx, a.over.filter((q) => q[4] === '#f6ebcd')); ctx.restore();
      // 番台や帳場の人は、台から上だけ見える
      const h = r.host, host = { char: h.char, x: h.at[0], y: h.at[1], dir: s.at.x < h.at[0] ? -1 : 1, moving: false, walked: 0 }; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, h.line - cam.y); ctx.clip(); body(ctx, host, t, s.acting(host), s.still); ctx.restore();
      if (s.where === 'sento') s.shelf.forEach((k, i) => icon(ctx, k, r.shelf[0] + i * r.shelf[2] - cam.x, r.shelf[1] - cam.y)); dots(ctx, a.over.filter((q) => q[4] !== '#f6ebcd'));
      const L = [...s.people].sort((p, q) => p.y - q.y); for (const p of L) { shade(ctx, p); body(ctx, p, t, s.acting(p), s.still); } return;
    }
    look(s.at, town.w, town.h, snap); const k = sky(s.clock), a = air(town.air, t), g = glow.x; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
    ctx.drawImage(img.ground, -cam.x, -cam.y); if (k.lamp) { ctx.globalAlpha = k.lamp; ctx.drawImage(img.pools, -cam.x, -cam.y); ctx.globalAlpha = 1; } dots(ctx, a.under); for (const p of s.people) shade(ctx, p);
    // 奥から順に。灯りの層では、手前の物と人が奥の灯りを隠す
    const all = [...town.props.map((p) => ({ y: p.base, p })), ...s.people.map((q) => ({ y: q.y, q }))].sort((m, n) => m.y - n.y);
    for (const { p, q } of all) {
      if (q) { body(ctx, q, t, s.acting(q), s.still); if (k.lamp) { g.globalCompositeOperation = 'destination-out'; body(g, q, t, s.acting(q), s.still); } continue; }
      const X = p.x - cam.x, Y = p.y - cam.y + bob(town.air, p.name, t); if (X > W || Y > H || X + p.w < 0 || Y + p.h < 0) continue; const arg = [...p.at, p.w, p.h, X, Y, p.w, p.h];
      ctx.drawImage(img.props, ...arg); if (k.lamp) { g.globalCompositeOperation = 'destination-out'; g.drawImage(img.props, ...arg); g.globalCompositeOperation = 'source-over'; g.drawImage(img.lights, ...arg); }
    }
    const smoke = new Set(town.air.steam.map((q) => q.color)); dots(ctx, a.over.filter((q) => smoke.has(q[4]) || q[4] === town.air.leaves[0].color));
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = rgb(k.mul); ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = rgb(k.add); ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
    if (k.lamp) { ctx.globalAlpha = k.lamp; ctx.drawImage(glow.c, 0, 0); if (k.lamp > 0.5) dots(ctx, a.over.filter((q) => !smoke.has(q[4]) && q[4] !== town.air.leaves[0].color)); ctx.globalAlpha = 1; }
  }
  const icon = (x, k, X, Y, z = 1) => { x.imageSmoothingEnabled = false; x.drawImage(img.items, town.icons.indexOf(k) * 16, 0, 16, 16, X, Y, 16 * z, 16 * z); };
  /** 会話の顔。口は話している間だけ動く */
  function face(x, char, mood, t, talking, still) { const c = town.cast[char].talk, f = c.faces[mood] ?? c.faces.normal, blink = !talking && f.blink && !still && t % 3.7 < 0.14, n = c.frames.indexOf(blink ? f.blink : talking && Math.floor(t * 9) % 2 ? f.open : f.closed); x.imageSmoothingEnabled = false; x.clearRect(0, 0, 160, 160); x.drawImage(img[`${char}_face`], n * 160, 0, 160, 160, 0, 0, 160, 160); }
  return { fit, draw, icon, face, toWorld: (cx, cy) => { const b = canvas.getBoundingClientRect(); return [(cx - b.left) / unit + cam.x, (cy - b.top) / unit + cam.y]; }, toScreen: (x, y) => [(x - cam.x) * unit, (y - cam.y) * unit] };
}
