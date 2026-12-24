// 1フレームを 576×324 の画素配列へ直接描く。乾いた館内と海の2枚を、水のある所だけ切り替える。
import { W, H, TANK, TUNE, homeCount, route } from './sim.js';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const rgb = (r, g, b) => (255 << 24 | b << 16 | g << 8 | r) >>> 0;
const FOAM = rgb(196, 246, 240), RIM = rgb(96, 205, 208), GOLD = rgb(255, 206, 110), ROSE = rgb(255, 110, 150), RED = rgb(255, 84, 66), INK = rgb(12, 16, 34), PALE = rgb(214, 248, 255), GHOST = rgb(120, 138, 160);

async function pixels(url) {
  const im = new Image(); im.src = url; await im.decode();
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
  return { w: c.width, h: c.height, d: new Uint32Array(x.getImageData(0, 0, c.width, c.height).data.buffer) };
}
const scale = (c, k) => rgb((c & 255) * k | 0, (c >> 8 & 255) * k | 0, (c >> 16 & 255) * k | 0);
const grey = (c, k) => { const v = ((c & 255) * 0.3 + (c >> 8 & 255) * 0.6 + (c >> 16 & 255) * 0.1) * k; return rgb(v * 0.8 | 0, v * 0.95 | 0, Math.min(255, v * 1.2) | 0); };

const LANTERN = [
  '...ggg...', '..g...g..', '..g...g..', '.ggggggg.', '..kwwwk..', '.kwyyywk.', '.kyywyyk.', '.kyywyyk.', '.kwyyywk.', '..kwwwk..', '.ggggggg.', '..ggggg..'];
const DROP = ['...a...', '...a...', '..aba..', '..aba..', '.abbba.', 'abwbbba', 'abwbbba', 'abbbbba', '.abbba.', '..aaa..'];

const ARROW = ['kk.......kk', 'kwk.....kwk', 'kwwk...kwwk', '.kwwk.kwwk.', '..kwwkwwk..', '...kwwwk...', '....kwk....', '.....k.....'];

export async function createRenderer(canvas, base) {
  const [dry, sea, sheet, meta] = await Promise.all([
    pixels(base + 'dry.png'), pixels(base + 'sea.png'), pixels(base + 'sprites.png'), fetch(base + 'sprites.json').then((r) => r.json())]);
  const sprite = {};
  for (const [k, list] of Object.entries(meta)) sprite[k] = list.map(([x, y, w, h]) => {
    const d = new Uint32Array(w * h); for (let j = 0; j < h; j++) d.set(sheet.d.subarray((y + j) * sheet.w + x, (y + j) * sheet.w + x + w), j * w); return { w, h, d };
  });
  // 夜の館内を4段階の暗さで持っておく。灯りの外側ほど暗い。
  const night = (c, k) => rgb((c & 255) * k * 0.9 | 0, (c >> 8 & 255) * k | 0, Math.min(255, (c >> 16 & 255) * k * 1.14 + 3) | 0);
  const dark = [1, 0.84, 0.7, 0.6].map((k) => dry.d.map((c) => night(c, k)));
  // 建物の外（縁からつながる暗い画素）は背景と同じ色にし、水も入れない。
  const outside = new Uint8Array(W * H), queue = [0, W - 1, W * (H - 1), W * H - 1];
  const sky = (k) => { const c = dry.d[k]; return (c & 255) + (c >> 8 & 255) + (c >> 16 & 255) < 84; };
  while (queue.length) { const k = queue.pop(); if (outside[k] || !sky(k)) continue; outside[k] = 1; const x = k % W; if (x) queue.push(k - 1); if (x < W - 1) queue.push(k + 1); if (k >= W) queue.push(k - W); if (k < W * (H - 1)) queue.push(k + W); }
  for (let k = 0; k < W * 2; k++) if (k % W < 330) outside[k] = 1;
  for (let k = W * (H - 3); k < W * H; k++) outside[k] = 1;
  for (let k = 0; k < W * H; k++) if (outside[k]) for (const d of dark) d[k] = rgb(12, 16, 29);
  const ctx = canvas.getContext('2d', { alpha: false });
  const img = new ImageData(W, H), px = new Uint32Array(img.data.buffer), wetMap = new Uint8Array(W * H);
  const bubbles = Array.from({ length: 70 }, (_, i) => ({ x: (i * 83.7) % W, y: (i * 47.3) % H, v: 9 + (i % 7) * 3, s: i % 5 === 0 ? 2 : i % 3 === 0 ? 1 : 0, p: i }));
  const sparks = [];

  const put = (x, y, c) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < W && y < H) px[y * W + x] = c; };
  const isWet = (x, y) => { x |= 0; y |= 0; return x >= 0 && y >= 0 && x < W && y < H && wetMap[y * W + x]; };
  function blit(s, cx, cy, { flip = false, wetOnly = false, map = null, wave = 0, t = 0 } = {}) {
    const x0 = Math.round(cx - s.w / 2), y0 = Math.round(cy - s.h / 2);
    for (let i = 0; i < s.w; i++) {
      const u = flip ? s.w - 1 - i : i, X = x0 + i; if (X < 0 || X >= W) continue;
      const far = flip ? 1 - i / s.w : i / s.w, dy = wave ? Math.round(Math.sin(t * 2.2 - far * 3.4) * wave * far * far) : 0;
      for (let j = 0; j < s.h; j++) {
        const c = s.d[j * s.w + u], Y = y0 + j + dy;
        if (c >>> 24 < 128 || Y < 0 || Y >= H) continue;
        const k = Y * W + X; if (wetOnly && !wetMap[k]) continue;
        px[k] = map ? map(c, j / s.h) : c;
      }
    }
  }
  const glyph = (rows, cx, cy, pal, map) => rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') put(cx - (r.length >> 1) + i, cy - (rows.length >> 1) + j, map ? map(pal[ch], j / rows.length) : pal[ch]); }));
  // ウツボ：巣穴から頭の位置まで、必要な長さだけ伸びる。
  function reach(s, ox, oy, tx, ty, len) {
    const L = Math.hypot(tx - ox, ty - oy) || 1, ux = (tx - ox) / L, uy = (ty - oy) / L, f = ux < 0 ? -1 : 1, hh = s.h / 2;
    const ex = ox + ux * len, ey = oy + uy * len;
    for (let y = Math.max(0, Math.min(oy, ey) - hh | 0); y < Math.min(H, Math.max(oy, ey) + hh); y++) for (let x = Math.max(0, Math.min(ox, ex) - hh | 0); x < Math.min(W, Math.max(ox, ex) + hh); x++) {
      const a = (x + 0.5 - ox) * ux + (y + 0.5 - oy) * uy; if (a < 0 || a >= len) continue;
      const wob = Math.sin(a * 0.12 + len * 0.1) * 2 * (1 - a / len);
      const b = (-(x + 0.5 - ox) * uy + (y + 0.5 - oy) * ux + wob) * f, u = s.w - len + a | 0, v = b + hh | 0;
      if (v < 0 || v >= s.h) continue; const c = s.d[v * s.w + ((u % s.w) + s.w) % s.w]; if (c >>> 24 > 127) px[y * W + x] = c;
    }
  }

  function burst(x, y, n, color, speed = 40) { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random(); sparks.push({ x, y, vx: Math.cos(a) * speed * (0.4 + Math.random()), vy: Math.sin(a) * speed * (0.4 + Math.random()), life: 0.5 + Math.random() * 0.5, t: 0, color }); } if (sparks.length > 240) sparks.splice(0, sparks.length - 240); }
  function react(e) {
    if (e.type === 'wake' || e.type === 'rejoin') burst(e.x, e.y, 14, PALE);
    if (e.type === 'home') burst(e.x, e.y, 34, GOLD, 70);
    if (e.type === 'jelly') burst(e.x, e.y, 24, RIM, 55);
    if (e.type === 'strand') burst(e.x, e.y, 8, RIM, 26);
    if (e.type === 'flee') burst(e.x, e.y, 20, FOAM, 80);
  }

  function draw(g, dt, { showLamp = true, calm = false } = {}) {
    const t = g.t, L = g.lamp, home = homeCount(g);
    // 水のある円。[x, y, 半径]
    const src = [[L.x, L.y, L.r]];
    for (const j of g.jellies) if (j.lit) src.push([j.x, j.y, TUNE.poolR * j.glow]);
    const flood = g.phase === 'play' ? 0 : g.phase === 'done' ? 999 : Math.pow(g.bloom / 3.6, 1.7) * 640;
    if (flood) src.push([466, 240, Math.min(flood, 900)]);
    const tankLevel = g.tank = Math.min(home / g.fish.length, (g.tank || 0) + dt * 0.35);
    const tankTop = TANK[3] + 2 - (TANK[3] + 2 - TANK[1] + 2) * tankLevel;
    const wob = calm ? 0 : 1, drift = t * 1.6;

    for (let y = 0, k = 0; y < H; y++) {
      const wy = wob * (Math.sin(y * 0.19 - t * 1.7) * 1.1), sx = wob ? Math.round(Math.sin(y * 0.16 + drift) * 1.1) : 0, by = (y & 3) << 2;
      for (let x = 0; x < W; x++, k++) {
        const bay = BAYER[by | x & 3], wx = wob * Math.sin(x * 0.15 + t * 1.3) * 1.1;
        let edge = -999;
        for (let i = 0; i < src.length; i++) {
          const s = src[i], dx = x - s[0], dy = y - s[1], r = s[2]; if (dx > r + 60 || dx < -r - 60 || dy > r + 60 || dy < -r - 60) continue;
          const e = r + wx + wy - Math.sqrt(dx * dx + dy * dy); if (e > edge) edge = e;
        }
        if (tankLevel > 0 && x > TANK[0] - 4 && x < TANK[2] + 1 && y > tankTop && y < TANK[3] + 1) { const e = Math.min(y - tankTop, 9); if (e > edge) edge = e; }
        if (edge > 0 && !outside[k]) {
          wetMap[k] = 1;
          const X = x + sx, c = sea.d[k - x + (X < 0 ? 0 : X >= W ? W - 1 : X)];
          px[k] = edge < 1.3 ? FOAM : edge < 4 && bay > 0.62 ? RIM : c;
        } else {
          wetMap[k] = 0;
          const f = -edge / 15 + bay * 0.9; px[k] = dark[f < 0.9 ? 0 : f < 1.8 ? 1 : f < 2.8 ? 2 : 3][k];
        }
      }
    }

    // 目的地の合図：大水槽の金の縁と、迎えを待つ魚の影
    if (g.phase === 'play') {
      const pulse = 0.5 + 0.5 * Math.sin(t * 2);
      for (let x = TANK[0] - 4; x < TANK[2] + 1; x++) if ((x + (t * 14 | 0)) % 14 < 5 + pulse * 3) { put(x, TANK[1] - 3, GOLD); put(x, TANK[3] + 1, GOLD); }
      g.fish.forEach((f, i) => { if (f.state !== 'home') { const s = sprite[f.kind][0], x = 414 + i * 52, y = 236; blit(s, x, y, { map: (c, v) => ((v * s.h | 0) & 1 ? GHOST : scale(GHOST, 0.7)) }); } });
    }

    for (const b of bubbles) {
      b.y -= b.v * dt; if (b.y < 30) { b.y = 296; b.x = (b.x * 1.7 + 91) % W; }
      const x = b.x + Math.sin(t * 2 + b.p) * 2, y = b.y; if (!isWet(x, y)) continue;
      if (!b.s) put(x, y, RIM); else { put(x - 1, y, RIM); put(x + 1, y, RIM); put(x, y - 1, FOAM); put(x, y + 1, RIM); if (b.s > 1) { put(x - 1, y - 1, FOAM); } }
    }

    for (const j of g.jellies) {
      const s = sprite.jelly[(t * 5 | 0) % 4], y = j.y + Math.sin(t * 1.4 + j.i * 2) * 3;
      if (j.lit || g.phase !== 'play') blit(s, j.x, y);
      else { const fill = 1 - j.hold / TUNE.jellyHold; // 光だけでも身じろぎする。魚がいなければ、上に大水槽と同じ魚の影を出す（魚が要る、のしるし）。
        const beat = j.seen ? 0.85 + 0.25 * Math.sin(t * 5) : 0.55; blit(sprite.jelly[j.seen ? (t * 5 | 0) % 4 : 0], j.x, j.seen && !calm ? y : j.y, { map: (c, v) => (v > fill ? c : grey(c, beat)) });
        if (j.seen && !j.near && (calm || t % 1.2 < 0.9)) { const s = sprite.clown[0]; blit(s, j.x, j.y - 25, { map: (c, v) => ((v * s.h | 0) & 1 ? GHOST : rgb(34, 48, 78)) }); } }
    }

    const whale = g.phase === 'play' ? null : g.bloom;
    if (whale !== null && whale > 1.1) {
      const s = sprite.whale[0], q = Math.max(0, whale - 2.4);
      let x, y, flip = false;
      if (q < 11) { x = 462 - 3 * q * q * 1.7 - q * 6; y = 112 + Math.sin(q * 0.7) * 10; }
      else { const c = (q - 11) % 44, back = c < 22; flip = back; x = back ? -130 + c * 38 : W + 130 - (c - 22) * 38; y = (back ? 232 : 104) + Math.sin(c * 0.6) * 9; }
      blit(s, x, y, { flip, wave: calm ? 0 : 7, t, wetOnly: q < 0.5 || q > 3 });
    }

    for (const e of g.eels) {
      if (g.phase !== 'play') continue;
      if (e.state === 'lunge') {
        const q = e.since / 0.7, d = Math.min(92, Math.hypot(e.tx - e.x, e.ty - e.y) + 8);
        reach(sprite.eel[0], e.x, e.y, e.tx, e.ty, Math.max(2, d * (q < 0.3 ? q / 0.3 : q < 0.55 ? 1 : 1 - (q - 0.55) / 0.45)));
      } else if (e.state === 'sleep') {
        // ふだんは薄目で灯りを追い、ときどきまばたきする。
        const open = e.stir, shake = open > 0.6 && !calm ? Math.round(Math.sin(t * 50)) : 0, c = open > 0.6 ? RED : ROSE, look = Math.max(-1, Math.min(1, Math.round((L.x - e.x) / 40)));
        const lids = open > 0.35 ? 2 : open > 0.05 || (t + e.i * 1.7) % 4.2 > 0.25 ? 1 : 0;
        if (lids >= 0) for (const side of [-4, 4]) for (let j = -lids; j <= lids; j++) for (let i = -2; i <= 2; i++) if (Math.abs(i) + Math.abs(j) < 4) put(e.x + side + i + shake, e.y + j, i === look && lids && Math.abs(j) < lids ? INK : c);
        // 目覚めの目盛り
        if (open > 0.05) for (let a = 0; a < 40 * open; a++) { const th = a / 40 * 6.283 - 1.571; put(e.x + Math.cos(th) * 14 + 0.5, e.y + Math.sin(th) * 14 + 0.5, c); }
      } else if (Math.sin(t * 3) > 0) for (const side of [-4, 4]) for (let i = -2; i <= 2; i++) put(e.x + side + i, e.y + (Math.abs(i) < 2 ? 1 : 0), GHOST);
    }

    // 床の穴の矢印：起きている魚が次に通る所。灯りと床で隔てられたら、魚から穴まで泡の点でつなぐ。
    if (g.phase === 'play') {
      const holes = new Map();
      for (const f of g.fish) {
        const r = (f.state === 'swim' || f.state === 'drop') && route(f, L); if (!r) continue;
        holes.set(r.x + (r.down ? 1 : 0), r);
        if (!r.apart || (f.state === 'drop' ? f.since > 8 : Math.hypot(f.x - L.x, f.y - L.y) > L.r + 14)) continue;
        const ty = r.down ? 152 : 192, d = Math.hypot(r.x - f.x, ty - f.y) || 1;
        for (let a = 14 + (calm ? 0 : t * 16 % 8); a < d - 6; a += 8) { const x = f.x + (r.x - f.x) / d * a, y = f.y + (ty - f.y) / d * a; for (const [i, j] of [[-1, 0], [2, 0], [0, -1], [0, 2], [1, -1], [1, 2], [-1, 1], [2, 1]]) put(x + i, y + j, INK); put(x, y, FOAM); put(x + 1, y, FOAM); put(x, y + 1, FOAM); put(x + 1, y + 1, FOAM); }
      }
      for (const r of holes.values()) for (let n = 0; n < 3; n++) {
        glyph(r.down ? ARROW : [...ARROW].reverse(), r.x | 0, 174 + (n - 1) * 9 * (r.down ? 1 : -1), { k: INK, w: calm || (t * 4 | 0) % 4 === n ? PALE : RIM });
      }
    }

    for (const f of g.fish) {
      if (f.state === 'sleep' || f.state === 'drop') {
        const fill = f.state === 'drop' ? 1 - f.revive / TUNE.revive : 0.45, y = f.y + Math.sin(t * 2 + f.seed) * 1.5;
        glyph(DROP, f.x | 0, y | 0, { a: PALE, b: { clown: rgb(240, 120, 50), tang: rgb(70, 110, 230), ray: rgb(230, 180, 80) }[f.kind], w: FOAM }, (c, v) => (v < fill ? scale(c, 0.6) : c));
        const q = (t * 0.6 + f.seed) % 1.6; if (q < 0.5) { const r = 7 + q * 14; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let n = 0; n < 3; n++) put(f.x + i * (r + n), y + j * (r + n), n ? RIM : PALE); }
      } else {
        const v = Math.hypot(f.vx, f.vy), s = sprite[f.kind]; blit(s[(t * (4 + v * 0.07) + f.seed | 0) % 4], f.x, (f.state === 'home' && g.phase === 'play' ? Math.max(f.y, Math.min(tankTop + 11, 282)) : f.y) + Math.sin(t * 2 + f.seed), { flip: f.face < 0 });
      }
    }

    for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.t += dt; if (s.t > s.life) { sparks.splice(i, 1); continue; } s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.97; s.vy *= 0.97; put(s.x, s.y, s.color); if (s.t < s.life * 0.4) put(s.x + 1, s.y, s.color); }
    if (showLamp) glyph(LANTERN, L.x | 0, L.y | 0, { g: rgb(196, 140, 62), k: INK, w: rgb(255, 250, 214), y: GOLD });
    ctx.putImageData(img, 0, 0);
  }
  return { draw, react, sprite };
}
