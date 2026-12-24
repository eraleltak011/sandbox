'use strict';
// 試作通り。世界は 1344×378 マス。昼と夜の絵を時刻で混ぜ、灯りは1つずつ足す。
const W = 1344, H = 378, SEA = 252, DIR = 'assets/street/';
const VERSION = new URL(document.currentScript.src).search;   // 絵も同じ版を読む。古い絵と新しい動きが混ざらない
const $ = id => document.getElementById(id);
const cv = $('street'), g = cv.getContext('2d'), stage = $('stage');
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ease = (t, a, b) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);

// ---- 時刻 ----
const now = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
let time = now(), live = true;
const nightAt = t => t < 12 ? 1 - ease(t, 4.8, 6.6) : ease(t, 16.7, 18.9);
const warmAt = t => Math.max(0, 1 - Math.abs(t - 17.5) / 1.3, 1 - Math.abs(t - 5.9) / 1.1);
// 時刻, 空の上・中・水平線
const SKY = [[0, '0b1030', '16224f', '2c3f70'], [4.4, '0d1235', '1c2858', '3d4b7c'], [5.5, '2a2f63', '7a5a86', 'e8a07a'], [6.6, '5c8fc4', 'a9c8d8', 'f6d9a8'], [9, '4f9bd0', '8cc4e0', 'd2ecec'], [15, '4f9bd0', '8cc4e0', 'd2ecec'], [16.2, '5a93c6', 'a7c3cf', 'f3dca6'], [17.3, '3f4f8f', 'c77f86', 'f7b267'], [18.2, '232a5e', '6a4a7e', 'd9796a'], [19.3, '101639', '22305f', '45507f'], [24, '0b1030', '16224f', '2c3f70']]
  .map(([t, ...c]) => [t, ...c.map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)))]);
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
function skyAt(t) {
  let i = 1; while (SKY[i][0] < t) i++;
  const a = SKY[i - 1], b = SKY[i], k = (t - a[0]) / (b[0] - a[0]);
  return [1, 2, 3].map(c => mix(a[c], b[c], k));
}

// ---- 灯り ---- [つく, 消える, x範囲, y範囲]。上から順に当てはまるもの
const LAMPS = [
  { id: 'win', on: 17.15, off: 6.5, box: [250, 178, 297, 224] }, { id: 'win', on: 17.5, off: 6.35, box: [375, 178, 422, 224] },
  { id: 'win', on: 17.7, off: 6.6, box: [250, 258, 297, 303] }, { id: 'win', on: 17.3, off: 6.45, box: [375, 258, 422, 303] },
  { id: 'cart', on: 17.6, off: 5.7, box: [100, 254, 252, 330] }, { id: 'yu', on: 16.4, off: 6.9, box: [452, 150, 618, 378] },
  { id: 'soko', on: 16.8, off: 6.75, box: [0, 214, 100, 356] },
  { id: 'door', on: 16.9, off: 6.7, box: [286, 230, 380, 378] }, { id: 'lamp', on: 17.6, off: 5.7, box: [0, 170, 286, 378] },
  { id: 'record', on: 16.6, off: 6.8, box: [735, 130, 972, 378] },
  { id: 'bus', on: 17.4, off: 5.9, box: [1040, 198, 1180, 378] }, { id: 'vend', on: 16.5, off: 7, box: [1180, 226, 1232, 378] },
  { id: 'post', on: 16.7, off: 6.6, box: [1232, 205, 1344, 330] }, { id: 'lamp2', on: 17.8, off: 5.6, box: [1212, 170, 1344, 378] }];
const flip = {};                       // 触って切り替えた街灯
const DOORS = { aquarium: { x: 331, y: 295, lit: ['win', 'door'] }, amayadori: { x: 793, y: 284, lit: ['record'] }, yard: { x: 680, y: 290, lit: [] }, soko: { x: 47, y: 304, lit: ['soko'] },
  yonaki: { x: 147, y: 306, lit: ['cart', 'lamp'] }, wasuremono: { x: 527, y: 300, lit: ['yu'] }, 'mofu-home': { x: 1132, y: 290, lit: ['bus'] }, yubin: { x: 1297, y: 302, lit: ['post'] } };
let inviting = 0, host = 'aquarium';   // 入口に近づいた間は、その建物が明るくなる
const glowLevel = (l, t) => {
  let v = t > 12 ? ease(t, l.on, l.on + .12) : 1 - ease(t, l.off - .12, l.off);
  if (flip[l.id]) v = 1 - v;
  if (DOORS[host].lit.includes(l.id)) v = Math.max(v, inviting);
  return v * (.45 + .55 * nightAt(t));
};

// ---- 絵 ----
let day, night, glow, group, land, sea, cloud;
const load = src => new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ng(new Error(src)); i.src = DIR + src + VERSION; });
async function pixels(src) {
  const i = await load(src), c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0);
  if (src !== 'glow.webp') wires(x, src === 'day.webp' ? '#4b5058' : '#141a2c');
  return x.getImageData(0, 0, W, H).data;
}
// 切り抜きで消えた細い電線
function wires(x, color) {
  x.fillStyle = color;
  for (const [x0, y0, x1, y1, sag] of [[0, 143, 141, 138, 9], [0, 151, 141, 146, 8], [156, 138, 244, 154, 5], [156, 146, 230, 160, 5], [156, 190, 227, 193, 7]])
    for (let i = x0; i <= x1; i++) { const k = (i - x0) / (x1 - x0); x.fillRect(i, Math.round(y0 + (y1 - y0) * k + sag * 4 * k * (1 - k)), 1, 1); }
}
function prepare() {
  group = new Uint8Array(W * H).fill(255); land = new Uint8Array(W * H); sea = new Uint8Array(W * H);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const p = i * 4;
    land[i] = day[p + 3] > 127 ? 1 : 0;
    if (y > SEA && y < 268 && day[p + 2] > day[p] + 14 && day[p + 1] > day[p] + 4 && !(x > 226 && x < 600) && !(x > 763 && x < 972)) sea[i] = 1;
    if (glow[p] + glow[p + 1] + glow[p + 2]) group[i] = LAMPS.findIndex(({ box: b }) => x >= b[0] && x < b[2] && y >= b[1] && y < b[3]) & 255;
  }
  // 横に長い雲
  cloud = new Uint8Array(1024 * 256);
  const val = (x, y, px) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, h = (a, b) => hash((a % px + px) % px, b), s = v => v * v * (3 - 2 * v); return (h(xi, yi) * (1 - s(fx)) + h(xi + 1, yi) * s(fx)) * (1 - s(fy)) + (h(xi, yi + 1) * (1 - s(fx)) + h(xi + 1, yi + 1) * s(fx)) * s(fy); };
  for (let y = 0; y < 256; y++) for (let x = 0; x < 1024; x++)
    cloud[y * 1024 + x] = 255 * (.55 * val(x / 128, y / 26, 8) + .28 * val(x / 32, y / 11 + 50, 32) + .17 * val(x / 8, y / 5 + 90, 128));
}

// ---- 画面の大きさ ----
let vw = 0, vh = 0, scale = 1, camX = 0, camY = 0, img, buf, street;
function resize() {
  const r = stage.getBoundingClientRect(), dpr = devicePixelRatio || 1, dw = Math.round(r.width * dpr), dh = Math.round(r.height * dpr);
  const tall = r.width < r.height * 1.2, want = Math.min((tall ? dh - 100 * dpr : dh) / 270, dw / (r.width < 700 ? 225 : 790));   // 縦長の画面では題字のぶん空をあける
  let s = Math.max(1, Math.floor(want));
  if (s < want * .72) s = Math.floor(want * 4) / 4;      // 整数倍だと小さくなりすぎるとき
  s = Math.max(s, dw / W);
  const mid = vw ? camX + vw / 2 : null;
  scale = s / dpr; vw = Math.min(W, Math.ceil(dw / s)); vh = Math.ceil(dh / s);
  cv.width = vw; cv.height = vh; cv.style.width = vw * scale + 'px'; cv.style.height = vh * scale + 'px';
  img = g.createImageData(vw, vh); buf = new Uint32Array(img.data.buffer); street = new Uint32Array(vw * vh);
  camY = Math.min(H, Math.max(362, 92 + vh)) - vh;       // 上は空を足し、下は道路を少し切る
  // 広い画面ではそばの屋台からレコード屋までを一目に、狭い画面ではいちばん新しい店を中央に置く
  camX = clamp(Math.round(mid === null ? (vw < 700 ? 524 : 600) - vw / 2 : mid - vw / 2), 0, W - vw);
  dirty = true; hideSay();
}

// ---- 描く ----
let dirty = true, tick = 0;
const rgb = (r, g, b) => 0xff000000 | b << 16 | g << 8 | r;
function composeStreet() {
  const n = nightAt(time), w = warmAt(time) * .8, lv = LAMPS.map(l => glowLevel(l, time));
  const wr = 1 + .07 * w, wg = 1 - .13 * w, wb = 1 - .25 * w;
  for (let y = 0, o = 0; y < vh; y++) {
    const wy = y + camY;
    if (wy < 0) { street.fill(0, o, o += vw); continue; }
    for (let x = 0, i = wy * W + camX; x < vw; x++, i++, o++) {
      if (!land[i]) { street[o] = 0; continue; }
      const p = i * 4;
      let r = (day[p] + (night[p] - day[p]) * n) * wr, gr = (day[p + 1] + (night[p + 1] - day[p + 1]) * n) * wg, b = (day[p + 2] + (night[p + 2] - day[p + 2]) * n) * wb;
      if (group[i] !== 255) { const k = lv[group[i]]; r += glow[p] * k; gr += glow[p + 1] * k; b += glow[p + 2] * k; }
      street[o] = rgb(r > 255 ? 255 : r, gr > 255 ? 255 : gr, b > 255 ? 255 : b);
    }
  }
}
const bodyAt = t => { const sun = t >= 6 && t < 18, k = ((t - (sun ? 6 : 18)) + 24) % 24 / 12; return { sun, k, x: Math.round(k * vw), y: Math.round(SEA + 14 - camY - Math.sin(Math.PI * k) * Math.max(60, (SEA - camY) * .8)) }; };
function drawSky() {
  const c = skyAt(time), hz = SEA + 2 - camY, n = nightAt(time), w = warmAt(time), BANDS = 30, col = [];
  for (let i = 0; i <= BANDS; i++) { const k = i / BANDS; col.push(k < .55 ? mix(c[0], c[1], k / .55) : mix(c[1], c[2], (k - .55) / .45)); }
  const lit = mix(mix([255, 255, 250], [255, 190, 150], w), [70, 88, 140], n), shade = mix(lit, c[1], .55);
  const L = col.map(v => rgb(...v)), A = col.map(v => rgb(...mix(v, shade, .55))), B = col.map(v => rgb(...mix(v, lit, .8)));
  const drift = calm.matches ? 0 : tick * .06 | 0;
  for (let y = 0; y < Math.min(vh, hz); y++) {
    const f = y / hz * BANDS, cy = (hz - y) * 1.1 | 0, thin = 148 + Math.abs(cy - 78) * .42 + n * 8;
    for (let x = 0; x < vw; x++) {
      const o = y * vw + x; if (street[o]) continue;
      const d = BAYER[(y & 3) * 4 + (x & 3)], i = Math.min(BANDS, f + d | 0);
      const v = cy < 256 ? cloud[(cy & 255) * 1024 + (x + camX * .3 + drift & 1023)] + d * 9 : 0;
      buf[o] = v > thin + 17 ? B[i] : v > thin ? A[i] : L[i];
    }
  }
  const put = (x, y, v) => { if (x >= 0 && x < vw && y >= 0 && y < hz && y < vh && !street[y * vw + x]) buf[y * vw + x] = v; };
  const veil = new Set([...A, ...B]);
  if (n > .55) for (let i = 0; i < 150; i++) {
    const x = hash(i, 1) * vw | 0, y = hash(i, 2) * hz * .85 | 0;
    if (hash(i, 3) > (n - .55) / .45 || (!calm.matches && hash(i, tick >> 3) < .06) || veil.has(buf[y * vw + x])) continue;
    put(x, y, hash(i, 4) < .25 ? rgb(255, 240, 205) : rgb(140, 160, 210));
    if (i < 7) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(x + a, y + b, rgb(90, 112, 170));
  }
  const b = bodyAt(time), R = b.sun ? 13 : 11, face = b.sun ? mix([255, 250, 214], [255, 214, 130], w) : [255, 243, 212];
  for (let y = -R - 12; y <= R + 12; y++) for (let x = -R - 12; x <= R + 12; x++) {
    const d = Math.hypot(x, y), q = BAYER[(b.y + y & 3) * 4 + (b.x + x & 3)];
    if (d < R + .3) {
      const crater = !b.sun && (Math.hypot(x + 3, y + 2) < 3 || Math.hypot(x - 4, y - 4) < 2.2 || Math.hypot(x - 3, y + 5) < 1.6);
      put(b.x + x, b.y + y, rgb(...(crater ? [226, 208, 178] : face)));
    } else if ((1 - (d - R) / 12) * .55 > q) put(b.x + x, b.y + y, rgb(...mix(col[clamp((b.y + y) / hz * BANDS | 0, 0, BANDS)], face, .35)));
  }
  return { b, face };
}
// 丸窓の向こうを通る魚。窓4枚は1つの水槽としてつながっている
const FISH = ['..xxx..x', '.xxxxxxx', 'xxxxxxxx', '.xxxxxxx', '..xxx..x'], WINDOWS = [[273.5, 201], [398, 201], [273.5, 281], [398, 281]];
function drawFish() {
  const T = calm.matches ? 260 : tick, lv = [0, 1, 2, 3].map(i => glowLevel(LAMPS[i], time));
  if (Math.max(...lv) < .3) return;
  const dark = (wx, wy) => WINDOWS.forEach(([cx, cy], i) => {
    if (lv[i] < .3 || Math.hypot(wx - cx, wy - cy) > 13.5) return;
    const x = wx - camX, y = wy - camY; if (x < 0 || x >= vw || y < 0 || y >= vh) return;
    const o = y * vw + x, v = street[o]; buf[o] = rgb((v & 255) * .35, (v >> 8 & 255) * .55, (v >> 16 & 255) * .66);
  });
  for (let k = 0; k < 7; k++) {
    const span = 230, x = 440 - ((T * (.55 + hash(k, 7) * .3) + hash(k, 8) * span) % span) | 0, y = (k & 1 ? 281 : 201) + Math.sin(T * .06 + k * 2) * 3 + (hash(k, 9) - .5) * 14 | 0;
    FISH.forEach((row, j) => { for (let i = 0; i < 8; i++) if (row[i] === 'x' && !(i > 6 && T + k & 4 && j === 2)) dark(x + i, y + j); });
  }
  const wx = 470 - T * .5 % 620;                          // ときどき大きな影が横切る
  if (wx > 190) for (let y = -9; y <= 9; y++) for (let x = -34; x < 40; x++) if ((x / 34) ** 2 + (y / (x > 0 ? 9 - x * .22 : 9)) ** 2 < 1 || (x > 30 && Math.abs(y) < (x - 28) * .8)) dark(wx + x | 0, 201 + y);
}
function drawSea({ b, face }) {
  const lit = rgb(...face), t = calm.matches ? 0 : tick >> 1;
  for (let wy = SEA + 1; wy < 268; wy++) {
    const y = wy - camY; if (y < 0 || y >= vh) continue;
    for (let x = 0; x < vw; x++) {
      const i = wy * W + x + camX; if (!sea[i]) continue;
      const near = 1 - Math.abs(x - b.x) / (12 + (wy - SEA) * 3), h = hash((x + camX >> 1) + (t >> 2), wy * 7 + (t >> 1));
      if (h < near * .5) buf[y * vw + x] = lit; else if (h > .985) { const v = street[y * vw + x]; buf[y * vw + x] = rgb(Math.min(255, (v & 255) + 34), Math.min(255, (v >> 8 & 255) + 38), Math.min(255, (v >> 16 & 255) + 40)); }
    }
  }
}
// 煙突のけむり、鍋の湯気、くまのまばたき。湯気は通りの前、けむりは空にだけ描く
function drawSteam() {
  const T = calm.matches ? 40 : tick, n = nightAt(time), w = warmAt(time), ash = mix(mix([236, 240, 244], [255, 214, 186], w), [96, 108, 146], n);
  const puff = (wx, wy, r, thin, c, k, front) => {
    for (let y = -r | 0; y <= r; y++) for (let x = -r | 0; x <= r; x++) {
      const px = wx + x - camX | 0, py = wy + y - camY | 0; if (x * x + y * y > r * r || px < 0 || px >= vw || py < 0 || py >= vh) continue;
      const o = py * vw + px; if (!front && street[o]) continue;
      if (BAYER[(py & 3) * 4 + (px & 3)] < thin * (1 - (x * x + y * y) / (r * r) * .5)) { const v = buf[o]; buf[o] = rgb(...mix([v & 255, v >> 8 & 255, v >> 16 & 255], c, k)); }
    }
  };
  for (let i = 0; i < 7; i++) { const a = (T * .009 + i / 7) % 1; puff(582 + a * a * 46 + Math.sin(a * 7 + i) * 3, 151 - a * 62, 3 + a * 9, (1 - a) * .85, ash, .6, false); }
  for (let i = 0; i < 5; i++) { const a = (T * .035 + i / 5) % 1; puff(142 + Math.sin(a * 6 + i) * 3, 298 - a * 24, 1.5 + a * 2.5, (1 - a) * .8, mix([255, 255, 255], [255, 226, 180], n), .45, true); }
  if (!calm.matches && tick % 46 < 2) for (const x of [1128, 1129, 1135, 1136]) for (let y = 276; y < 278; y++) {
    const px = x - camX, py = y - camY; if (px >= 0 && px < vw && py >= 1 && py < vh) buf[py * vw + px] = y === 277 ? rgb(36, 24, 20) : street[(275 - camY) * vw + px];
  }
}
function draw() {
  if (dirty) { composeStreet(); dirty = false; showClock(); }
  for (let i = 0; i < buf.length; i++) if (street[i]) buf[i] = street[i];
  const s = drawSky(); drawSea(s); drawFish(); drawSteam(); g.putImageData(img, 0, 0);
}

// ---- 時計 ----
const range = $('time');
function showClock() {
  const m = Math.round(time * 60) % 1440, text = `${m / 60 | 0}:${String(m % 60).padStart(2, '0')}`;
  if ($('clock').textContent !== text) { $('clock').textContent = text; range.value = m; range.setAttribute('aria-valuetext', text); }
  $('reset').hidden = live;
}
const setTime = t => { time = (t % 24 + 24) % 24; live = false; dirty = true; };
range.addEventListener('input', () => setTime(range.value / 60));
$('reset').addEventListener('click', () => { live = true; time = now(); for (const k in flip) delete flip[k]; dirty = true; range.focus(); });

// ---- 触る ----
const SPOTS = [
  { box: [102, 254, 250, 350], enter: 'yonaki' },
  { box: [547, 296, 608, 340], say: 'だれかの自転車。のれんの向こうから、鼻歌が聞こえる。' },
  { box: [464, 304, 500, 328], say: '長いすに、桶と手ぬぐい。だれかが忘れていったらしい。' },
  { box: [452, 183, 602, 328], enter: 'wasuremono' }, { box: [574, 154, 590, 226], enter: 'wasuremono' },
  { box: [1074, 262, 1096, 332], say: 'モフ村ゆき。時刻表は白紙だけれど、くまが待っているから、きっと来る。' },
  { box: [228, 100, 452, 156], say: '屋根の上のクジラの骨。館内にも、同じ骨がぶら下がっている。' },
  { box: [226, 156, 452, 332], enter: 'aquarium' },
  { box: [0, 176, 138, 332], enter: 'soko' },
  { box: [180, 176, 214, 344], lamp: 'lamp' },
  { box: [905, 286, 990, 332], say: '家を建てたときの残り。隣の資材置き場へ運ぶ予定らしい。' },
  { box: [745, 134, 972, 330], enter: 'amayadori' },
  { box: [596, 224, 768, 336], enter: 'yard' },
  { box: [1052, 200, 1180, 334], enter: 'mofu-home' },
  { box: [1180, 258, 1232, 334], say: '自動販売機。夜になると、この通りでいちばん明るい。' },
  { box: [1250, 172, 1284, 204], lamp: 'lamp2' }, { box: [1250, 204, 1261, 344], lamp: 'lamp2' },
  { box: [1232, 206, 1344, 332], enter: 'yubin' }];
const at = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / scale | 0, y: (e.clientY - r.top) / scale | 0 }; };
const spotAt = p => SPOTS.find(({ box: b }) => p.x + camX >= b[0] && p.x + camX < b[2] && p.y + camY >= b[1] && p.y + camY < b[3]);
const isSky = p => { const y = clamp(p.y, 0, vh - 1), x = clamp(p.x, 0, vw - 1); return y + camY < SEA && !street[y * vw + x]; };
const say = $('say');
function hideSay() { say.hidden = true; }
function showSay(text, p) {
  say.textContent = text; say.hidden = false;
  const w = say.offsetWidth, h = say.offsetHeight, full = stage.clientWidth, off = cv.getBoundingClientRect().left - stage.getBoundingClientRect().left;
  say.style.left = clamp(off + p.x * scale - w / 2, 12, full - w - 12) + 'px';
  say.style.top = clamp(p.y * scale - h - 22, 12, stage.clientHeight - h - 12) + 'px';
}
let drag = null;
cv.addEventListener('pointerdown', e => {
  if (e.button) return;
  const p = at(e); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, p, sky: isSky(p) && !spotAt(p)?.lamp, time, camX, moved: false };
  cv.setPointerCapture(e.pointerId);
});
cv.addEventListener('pointermove', e => {
  const p = at(e);
  if (!drag) { const s = spotAt(p), over = s && (!isSky(p) || s.lamp); cv.style.cursor = over ? 'pointer' : isSky(p) ? 'grab' : vw < W ? 'ew-resize' : ''; invite(over ? s.enter : null); return; }
  if (e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x;
  if (!drag.moved && Math.abs(dx) < 6) return;
  if (!drag.moved) { drag.moved = true; hideSay(); invite(null); }
  if (drag.sky) { cv.style.cursor = 'grabbing'; setTime(drag.time + dx / (vw * scale) * 12); }
  else { const c = clamp(Math.round(drag.camX - dx / scale), 0, W - vw); if (c !== camX) { camX = c; dirty = true; } }
});
cv.addEventListener('pointerup', e => {
  const d = drag; drag = null; if (!d || d.moved || e.pointerId !== d.id) return;
  const s = spotAt(d.p); hideSay();
  if (!s || (d.sky && !s.lamp)) return;
  if (s.enter) enter(s.enter); else if (s.lamp) { flip[s.lamp] = !flip[s.lamp]; dirty = true; } else showSay(s.say, d.p);
});
cv.addEventListener('pointercancel', () => { drag = null; });
cv.addEventListener('pointerleave', () => { if (!drag) invite(null); });
addEventListener('keydown', e => { if (e.key === 'Escape') hideSay(); });

let wantInvite = 0;
const invite = id => { if (id && id !== host) { host = id; inviting = 0; dirty = true; } wantInvite = id ? 1 : 0; };

// ---- 入口へ ----  扉に向かって画面を丸く閉じてから移動する
let closing = 0, goTo = '';
function enter(id) {
  const a = document.querySelector(`#games a.play[data-id="${id}"]`); if (closing || !a) return;
  if (calm.matches) { location.href = a.href; return; }
  goTo = a.href; closing = .001; invite(id); hideSay();
  const x = DOORS[id].x; if (x < camX + 30 || x > camX + vw - 30) { camX = clamp(x - (vw >> 1), 0, W - vw); dirty = true; }
}
function drawIris() {
  const cx = DOORS[host].x - camX, cy = DOORS[host].y - camY, far = Math.hypot(Math.max(cx, vw - cx), Math.max(cy, vh - cy)), r = far * (1 - closing) ** 2.2;
  for (let y = 0, o = 0; y < vh; y++) for (let x = 0; x < vw; x++, o++) if (Math.hypot(x - cx, y - cy) > r + BAYER[(y & 3) * 4 + (x & 3)] * 8 - 8) buf[o] = rgb(8, 12, 28);
  g.putImageData(img, 0, 0);
}
addEventListener('pageshow', e => { if (e.persisted) { closing = 0; inviting = wantInvite = 0; dirty = true; } });

// ---- 一覧 ----
function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
async function list() {
  const base = new URL('games/lab/', document.baseURI), res = await fetch(new URL('prototypes.json', base), { cache: 'no-cache' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json(), { prototypes } = data; if (!Array.isArray(prototypes) || !prototypes.length) return;
  const stages = Array.isArray(data.stages) ? data.stages : [];
  $('games').replaceChildren(...prototypes.map(p => {
    const li = el('li'), t = el('div', 'about'), v = p.verb ?? '遊ぶ', a = el('a', 'play', v), m = el('a', 'memo', '作り方を見る'), n = el('div', 'go'), href = new URL(p.url, base);
    a.href = href; a.setAttribute('aria-label', `${p.title}を${v}`); a.dataset.id = p.id;
    m.href = new URL('#' + encodeURIComponent(p.id), base); m.setAttribute('aria-label', `${p.title}の作り方を見る`);
    if (p.thumb) {                                        // 店先の写真。押すと「遊ぶ」と同じ
      const s = el('a', 'shot'), i = el('img'); s.href = href; s.dataset.id = p.id; s.tabIndex = -1; s.setAttribute('aria-hidden', 'true');
      i.alt = ''; i.width = 960; i.height = 540; i.loading = 'lazy'; i.decoding = 'async'; i.addEventListener('error', () => s.remove(), { once: true }); i.src = new URL(p.thumb, base);
      s.append(i); li.append(s);
    }
    t.append(el('h2', '', p.title), el('p', '', p.pitch)); li.append(t);
    const now = stages.indexOf(p.stage), d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(p.updated || '');
    if (now >= 0 || d) {
      const s = el('p', 'state');
      if (now >= 0) { const k = el('span', 'steps'), w = el('span', '', '段階 '); k.setAttribute('aria-hidden', 'true'); stages.forEach((_, j) => k.append(el('i', j === now ? 'on now' : j < now ? 'on' : ''))); w.append(el('b', '', p.stage)); s.append(k, w); }
      if (d) { const u = el('time', '', `${+d[2]}月${+d[3]}日 更新`); u.dateTime = p.updated; s.append(u); }
      li.append(s);
    }
    n.append(a, m); li.append(n); return li;
  }));
}
$('games').addEventListener('click', e => { const a = e.target.closest('a[data-id]'); if (a && DOORS[a.dataset.id] && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button)) { e.preventDefault(); enter(a.dataset.id); } });
for (const [on, v] of [['pointerover', 1], ['pointerout', 0], ['focusin', 1], ['focusout', 0]]) $('games').addEventListener(on, e => { const a = e.target.closest('a[data-id]'); if (a && DOORS[a.dataset.id]) invite(v ? a.dataset.id : null); });

// ---- 回す ----  ふだんは毎秒12枚。触っている間だけなめらかに描く
let last = 0, step = 0;
function loop(ts) {
  requestAnimationFrame(loop);
  const dt = Math.min(.1, (ts - last) / 1000); last = ts;
  if (inviting !== wantInvite) { inviting = calm.matches ? wantInvite : clamp(inviting + Math.sign(wantInvite - inviting) * dt * 5, 0, 1); dirty = true; }
  if (live) { const n = now(); if (n !== time) { time = n; dirty = true; } }
  step += dt; const beat = step > 1 / 12; if (beat) { step = 0; tick++; }
  if (closing) { closing = Math.min(1, closing + dt / .8); draw(); drawIris(); if (closing === 1 && goTo) { location.href = goTo; goTo = ''; } return; }
  if (dirty || (beat && !calm.matches)) draw();
}
list().catch(console.error);                              // 失敗しても、HTML に書いた1件が残る
Promise.all(['day.webp', 'night.webp', 'glow.webp'].map(pixels)).then(p => {
  [day, night, glow] = p; prepare(); resize(); new ResizeObserver(resize).observe(stage); stage.classList.add('ready'); requestAnimationFrame(loop);
}).catch(e => { console.error(e); stage.classList.add('failed'); });
