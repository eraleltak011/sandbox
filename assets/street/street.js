'use strict';
// 試作通り。町の角（分かれ道）と、ゲームの通り、サイトの通りの3つの場面がある。
// どれも高さ 378 マス。昼と夜の絵を時刻で混ぜ、灯りは1つずつ足す。場面は下の SCENES に並べてある。
let W = 1344;
const H = 378, SEA = 252, DIR = 'assets/street/';
const VERSION = new URL(document.currentScript.src).search;   // ゲームの通りの絵も同じ版を読む。古い絵と新しい動きが混ざらない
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
  if (doors[host].lit.includes(l.id)) v = Math.max(v, inviting);
  return v * (.45 + .55 * nightAt(t));
};

// ---- 絵 ----
let day, night, glow, group, land, sea, cloud;
const load = src => new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ng(new Error(src)); i.src = DIR + src; });
// 1枚は、下から順に重ねた絵でできている。分かれ道は、町と道しるべの2枚
async function pixels(S, kind) {
  const all = await Promise.all(S.art.map(n => load(n + kind + '.webp' + (S.ver ? '?v=' + S.ver : VERSION))));
  const c = document.createElement('canvas'); c.width = S.w; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true }); for (const i of all) x.drawImage(i, 0, 0);
  if (S.sea && kind !== 'glow') wires(x, kind === 'day' ? '#4b5058' : '#141a2c');
  return x.getImageData(0, 0, S.w, H).data;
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
    if (scene.sea && y > SEA && y < 268 && day[p + 2] > day[p] + 14 && day[p + 1] > day[p] + 4 && !(x > 226 && x < 600) && !(x > 763 && x < 972)) sea[i] = 1;
    if (glow[p] + glow[p + 1] + glow[p + 2]) group[i] = lamps.findIndex(({ box: b }) => x >= b[0] && x < b[2] && y >= b[1] && y < b[3]) & 255;
  }
  if (cloud) return;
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
  camX = clamp(Math.round(mid === null ? (vw < 700 ? scene.at[0] : scene.at[1]) - vw / 2 : mid - vw / 2), 0, W - vw);
  dirty = true; hideSay();
}

// ---- 描く ----
let dirty = true, tick = 0;
const rgb = (r, g, b) => 0xff000000 | b << 16 | g << 8 | r;
function composeStreet() {
  const n = nightAt(time), w = warmAt(time) * .8, lv = lamps.map(l => glowLevel(l, time));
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
  if (!scene.sea) return;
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
  if (!scene.sea) return;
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
// 四階半の昇降機と観覧車。4階、四階半、5階と止まりながら行き来する
const LIFT = { x: 725, stops: [253, 203, 173, 147, 173, 203] }, WHEEL = { x: 694, y: 111, r: 18 }, DOOR = { x0: 460, y0: 262, w: 23, h: 60 };
function drawShop() {
  if (scene !== SCENES.sites) return;
  const n = nightAt(time), w = warmAt(time) * .8, T = calm.matches ? 130 : tick; let lit = glowLevel(lamps.find(l => l.id === 'yonkaihan'), time);
  const dot = (wx, wy, c, glow = 0) => {
    const x = wx - camX, y = wy - camY; if (x < 0 || x >= vw || y < 0 || y >= vh) return;
    const v = c.map((q, i) => Math.min(255, q * (1 + (([.36, .39, .5][i]) - 1) * n) * [1 + .07 * w, 1 - .13 * w, 1 - .25 * w][i] + q * glow * lit * [.6, .5, .3][i]));
    buf[y * vw + x] = rgb(...v);
  };
  const LEG = 60, i = T / LEG | 0, k = ease(T % LEG, 24, LEG), at = j => LIFT.stops[j % 6], y = Math.round(at(i) + (at(i + 1) - at(i)) * k);
  for (let a = -7; a <= 7; a++) for (let b = 0; b < 18; b++) {
    const edge = Math.abs(a) === 7 || b === 0 || b === 17, bars = (a + b) % 5 === 0 || (a - b + 20) % 5 === 0;
    const man = b > 5 && Math.hypot(a + 1, b - 7) < 2 ? [232, 184, 150] : b > 8 && Math.abs(a + 1) <= (b > 11 ? 2 : 1) ? [28, 74, 69] : null;
    dot(LIFT.x + a, y + b, edge ? [200, 57, 43] : man ?? (bars ? [150, 104, 44] : [236, 190, 104]), edge ? .3 : man ? .4 : 1);
  }
  for (let q = 0; q < 8; q++) {
    const a = q * Math.PI / 4 + T * .012, x = Math.round(WHEEL.x + Math.cos(a) * WHEEL.r), y = Math.round(WHEEL.y + Math.sin(a) * WHEEL.r);
    for (let u = -2; u <= 2; u++) for (let v = 0; v < 4; v++) if (v || Math.abs(u) < 2) dot(x + u, y + v, v < 2 ? [[200, 57, 43], [227, 179, 65], [241, 223, 192], [28, 74, 69]][q % 4] : [241, 223, 192], .5);
  }
  // 留守の間の引き戸。だれもいないので閉まっている。行き先に選ぶと、左右に開く
  lit = glowLevel(lamps.find(l => l.id === 'rusunoma'), time);
  const slide = host === 'rusunoma' ? Math.round(ease(inviting, 0, 1) * 18) : 0, { x0, y0, w: dw, h: dh } = DOOR;
  for (let v = 0; v < dh; v++) for (let u = slide; u < dw; u++) {
    const glass = v > 3 && v < 38 && u > 2 && u < dw - 3, bar = u % 6 === 2 || v % 11 === 4, board = v > 40 && v < dh - 3 && u > 2 && u < dw - 3;
    const c = glass ? bar ? [70, 120, 124] : [196, 208, 200] : board ? [96, 160, 166] : [78, 136, 142], k = (u === 0 || v === 0 ? 1.12 : 1) * (board && u % 5 === 0 ? .9 : 1) * (.96 + .08 * hash(u, v)), e = glass && !bar ? .9 : 0;
    dot(x0 + u - slide, y0 + v, c.map(q => q * k), e); dot(x0 + dw * 2 - 1 - u + slide, y0 + v, c.map(q => q * k), e);
  }
}
function draw() {
  if (dirty) { composeStreet(); dirty = false; showClock(); }
  for (let i = 0; i < buf.length; i++) if (street[i]) buf[i] = street[i];
  const s = drawSky(); drawSea(s); drawFish(); drawSteam(); drawShop(); g.putImageData(img, 0, 0);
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

// ---- 場面 ----  上の LAMPS、DOORS、SPOTS はゲームの通り。サイトを1軒ふやすときは、sites の lamps、doors、spots に足す
// 分かれ道の絵の名前、押せる所、灯りは kado/scene.json にまとめてある。絵を差し替えるときは、そこだけ直す
// art: 絵の名前の頭（下から順）。ver: その絵の版。at: 狭い画面と広い画面で最初に中央に置く所
const SCENES = {
  kado: { file: 'kado/scene.json', lamps: [], doors: {}, spots: [] },
  games: { w: 1344, art: [''], at: [524, 600], host: 'aquarium', sea: true, lamps: LAMPS, doors: DOORS, spots: SPOTS },
  sites: { w: 1040, art: ['sites/'], ver: '73d616a8', at: [262, 520], host: 'modoriya',
    lamps: [{ id: 'kurehama', on: 16.6, off: 6.5, box: [62, 170, 150, 242] }, { id: 'uta54', on: 16.7, off: 1, box: [829, 264, 854, 284] }, { id: 'orai', on: 16.9, off: 2, box: [890, 200, 1040, 378] }, { id: 'yonkaihan', on: 16.6, off: 6.9, box: [650, 60, 808, 378] }, { id: 'bridge', on: 17.3, off: 5.9, box: [0, 250, 160, 378] }, { id: 'modoriya', on: 16.8, off: 6.7, box: [160, 60, 366, 378] },
      { id: 'lamp', on: 17.7, off: 5.7, box: [780, 170, 1040, 378] }, { id: 'rusunoma', on: 22, off: 4, box: [366, 150, 650, 378] }],
    doors: { modoriya: { x: 269, y: 292, lit: ['modoriya'] }, yonkaihan: { x: 725, y: 316, lit: ['yonkaihan'] }, rusunoma: { x: 482, y: 296, lit: ['rusunoma'] }, orai: { x: 975, y: 300, lit: ['orai'] }, uta54: { x: 845, y: 300, lit: ['uta54'] }, kurehama: { x: 90, y: 230, lit: ['kurehama'] } },
    spots: [
      { box: [40, 174, 164, 254], enter: 'kurehama' },
      { box: [166, 212, 188, 246], say: '長ぐつの看板。つぎ当てのあとが、ちゃんとある。' },
      { box: [188, 160, 362, 332], enter: 'modoriya' }, { box: [212, 86, 326, 160], enter: 'modoriya' },
      { box: [38, 262, 176, 334], say: '掘割にかかる橋。下で、小さな舟がひと休みしている。' },
      { box: [440, 164, 467, 186], say: '屋根の上の猫。この家の、たったひとりの留守番。' },
      { box: [440, 270, 457, 330], say: 'たまった新聞。もう何日も、だれも取りこんでいない。' },
      { box: [608, 214, 655, 330], say: '柿の木。食べごろを、だれも知らない。' },
      { box: [380, 176, 608, 332], enter: 'rusunoma' },
      { box: [676, 92, 713, 136], say: '屋上の観覧車。だれも乗っていないのに、回っている。' },
      { box: [654, 118, 808, 332], enter: 'yonkaihan' },
      { box: [823, 256, 866, 330], enter: 'uta54' },
      { box: [846, 176, 878, 344], lamp: 'lamp' },
      { box: [891, 308, 905, 330], say: '立て看板に「今週の新入荷 11枚」とある。' },
      { box: [898, 220, 1040, 332], enter: 'orai' }] } };
let scene = SCENES.kado, { lamps, doors, spots } = scene;
const at = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / scale | 0, y: (e.clientY - r.top) / scale | 0 }; };
const spotAt = p => spots.find(({ box: b }) => p.x + camX >= b[0] && p.x + camX < b[2] && p.y + camY >= b[1] && p.y + camY < b[3]);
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
  if (!drag) { const s = spotAt(p), over = s && (!isSky(p) || s.lamp || s.turn); cv.style.cursor = over ? 'pointer' : isSky(p) ? 'grab' : vw < W ? 'ew-resize' : ''; invite(over ? s.enter || s.turn : null); return; }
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
  if (!s || (d.sky && !s.lamp && !s.turn)) return;
  if (s.turn) turn(s.turn); else if (s.enter) enter(s.enter); else if (s.lamp) { flip[s.lamp] = !flip[s.lamp]; dirty = true; } else showSay(s.say, d.p);
});
cv.addEventListener('pointercancel', () => { drag = null; });
cv.addEventListener('pointerleave', () => { if (!drag) invite(null); });
addEventListener('keydown', e => { if (e.key === 'Escape') hideSay(); });

let wantInvite = 0;
const invite = id => { if (id && id !== host) { host = id; inviting = 0; dirty = true; } wantInvite = id ? 1 : 0; };

// ---- 入口へ ----  扉に向かって画面を丸く閉じてから移動する
let closing = 0, opening = 0, busy = false, after = null;
function shut(id, then) {
  if (closing || opening || busy) return;
  if (calm.matches) { then(); return; }
  after = then; closing = .001; invite(id); hideSay();
  const x = doors[id].x; if (x < camX + 30 || x > camX + vw - 30) { camX = clamp(x - (vw >> 1), 0, W - vw); dirty = true; }
}
function enter(id) { const a = document.querySelector(`.list a.play[data-id="${id}"]`); if (a) shut(id, () => { location.href = a.href; }); }
function drawIris(closing) {
  const cx = clamp(doors[host].x - camX, 0, vw), cy = doors[host].y - camY, far = Math.hypot(Math.max(cx, vw - cx), Math.max(cy, vh - cy)), r = far * (1 - closing) ** 2.2;
  for (let y = 0, o = 0; y < vh; y++) for (let x = 0; x < vw; x++, o++) if (Math.hypot(x - cx, y - cy) > r + BAYER[(y & 3) * 4 + (x & 3)] * 8 - 8) buf[o] = rgb(8, 12, 28);
  g.putImageData(img, 0, 0);
}
addEventListener('pageshow', e => { if (e.persisted) { closing = opening = 0; after = null; inviting = wantInvite = 0; dirty = true; } });

// ---- 角を曲がる ----  次に来たときは、前にいた側から始める。覚えるのは 'games' か 'sites' だけ
const KEY = 'shisaku.side';
const mark = (how, to) => { try { history[how]({ scene: to }, '', location.pathname + location.search); } catch {} };
const remember = to => { if (to !== 'kado') try { localStorage.setItem(KEY, to); } catch {} };
function start() {
  const from = /#(games|sites)-street$/.exec(location.href)?.[1], kept = history.state?.scene;
  if (from) return from; if (Object.hasOwn(SCENES, kept ?? '')) return kept;
  const back = /\/(games|sites)\//.exec(document.referrer.startsWith(new URL('./', document.baseURI).href) ? document.referrer : '')?.[1]; if (back) return back;
  try { const k = localStorage.getItem(KEY); if (k === 'games' || k === 'sites') return k; } catch {}
  return 'kado';
}
const art = S => S.data ??= (async () => {
  if (S.file) { const res = await fetch(new URL(DIR + S.file, document.baseURI), { cache: 'no-cache' }); if (!res.ok) throw new Error(`HTTP ${res.status}`); Object.assign(S, await res.json()); }
  return Promise.all(['day', 'night', 'glow'].map(k => pixels(S, k)));
})().catch(e => { S.data = null; throw e; });
// 一覧や行き先の板は、絵を待たずに切り替える
function label(to) {
  document.body.dataset.scene = to; document.title = to === 'kado' ? '試作通り' : `${to === 'games' ? 'ゲーム' : 'サイト'}の通り｜試作通り`;
  for (const n of document.querySelectorAll('[data-in]')) n.hidden = !n.dataset.in.split(' ').includes(to);
  for (const n of document.querySelectorAll('#way .go-to')) if (n.dataset.to === to) n.setAttribute('aria-current', 'true'); else n.removeAttribute('aria-current');
}
async function show(to, push) {
  if (busy) return; busy = true;
  if (push) mark('pushState', to); remember(to); label(to);
  const S = SCENES[to];
  try {
    [day, night, glow] = await art(S); scene = S; W = S.w; ({ lamps, doors, spots } = S); host = S.host; inviting = wantInvite = 0; for (const k in flip) delete flip[k];
    prepare(); vw = 0; resize(); stage.classList.remove('failed'); opening = calm.matches ? 0 : 1;
  } catch (e) { console.error(e); stage.classList.add('failed'); }
  busy = false;
}
function turn(to) { if (scene === SCENES.kado && doors[to]) shut(to, () => show(to, true)); else if (!closing && !opening) show(to, true); }
// 曲がるときだけ、行き先へ少し近づく
function lean(k) {
  const z = 1 + k * k * 1.2, cx = doors[host].x - camX, cy = doors[host].y - camY, from = buf.slice();
  for (let y = 0, o = 0; y < vh; y++) { const row = clamp(cy + (y - cy) / z | 0, 0, vh - 1) * vw; for (let x = 0; x < vw; x++, o++) buf[o] = from[row + clamp(cx + (x - cx) / z | 0, 0, vw - 1)]; }
}
$('way').addEventListener('click', e => { const b = e.target.closest('[data-to]'); if (b && document.body.dataset.scene !== b.dataset.to) turn(b.dataset.to); });
for (const [on, v] of [['pointerover', 1], ['pointerout', 0], ['focusin', 1], ['focusout', 0]]) $('way').addEventListener(on, e => { const b = e.target.closest('[data-to]'); if (b && scene === SCENES.kado) invite(v ? b.dataset.to : null); });
addEventListener('popstate', e => { if (!location.hash) show(Object.hasOwn(SCENES, e.state?.scene ?? '') ? e.state.scene : 'kado'); });

// ---- 町を横に動かす矢印 ----  角の絵が画面に入りきらないときだけ出す。一度動かしたら、言葉の案内は消す
let glide = null, panned = false, panState = '';
const pans = document.querySelectorAll('.pan'), hint = $('hint');
for (const b of pans) b.addEventListener('click', () => { const to = clamp(camX + b.dataset.pan * Math.round(vw * .7), 0, W - vw); hideSay(); if (calm.matches) { camX = to; dirty = true; } else glide = to; });
cv.addEventListener('pointerdown', () => { glide = null; });
let restX = null;
function panKeys(dt) {
  const on = scene === SCENES.kado && vw < W && !closing;
  if (!on) glide = restX = null; else if (glide !== null) { const d = glide - camX, v = Math.max(1, Math.round(Math.abs(d) * Math.min(1, dt * 7))); camX += Math.sign(d) * Math.min(Math.abs(d), v); dirty = true; if (camX === glide) glide = null; }
  if (on) { restX ??= camX; if (Math.abs(camX - restX) > 24) panned = true; }
  const st = `${on && camX > 0}${on && camX < W - vw}${on && !panned}`; if (st === panState) return; panState = st;
  pans[0].hidden = !(on && camX > 0); pans[1].hidden = !(on && camX < W - vw); hint.hidden = !on || panned;
}

// ---- 一覧 ----
function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
async function list(ul, dir, file, key, count) {
  const base = new URL(dir, document.baseURI), res = await fetch(new URL(file, base), { cache: 'no-cache' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json(), prototypes = data[key]; if (!Array.isArray(prototypes) || !prototypes.length) return;
  const stages = Array.isArray(data.stages) ? data.stages : [];
  $(count).textContent = prototypes.length;
  $(ul).replaceChildren(...prototypes.map(p => {
    const li = el('li'), t = el('div', 'about'), v = p.verb ?? '遊ぶ', a = el('a', 'play', v), m = el('a', 'memo', '作り方を見る'), n = el('div', 'go'), href = new URL(p.url, base);
    a.href = href; a.setAttribute('aria-label', `${p.title}を${v}`); a.dataset.id = p.id;
    if (ul === 'games') { m.href = new URL('#' + encodeURIComponent(p.id), base); m.setAttribute('aria-label', `${p.title}の作り方を見る`); }
    if (p.thumb) {                                        // 店先の写真。押すと「遊ぶ」と同じ
      const s = el('a', 'shot'), i = el('img'); s.href = href; s.dataset.id = p.id; s.tabIndex = -1; s.setAttribute('aria-hidden', 'true');
      i.alt = ''; i.width = 960; i.height = 540; i.loading = 'lazy'; i.decoding = 'async'; i.addEventListener('error', () => s.remove(), { once: true }); i.src = new URL(p.thumb, base);
      s.append(i); li.append(s);
    }
    t.append(el('h3', '', p.title), el('p', '', p.pitch)); li.append(t);
    const now = stages.indexOf(p.stage), d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(p.updated || '');
    if (now >= 0 || d) {
      const s = el('p', 'state');
      if (now >= 0) { const k = el('span', 'steps'), w = el('span', '', '段階 '); k.setAttribute('aria-hidden', 'true'); stages.forEach((_, j) => k.append(el('i', j === now ? 'on now' : j < now ? 'on' : ''))); w.append(el('b', '', p.stage)); s.append(k, w); }
      if (d) { const u = el('time', '', `${+d[2]}月${+d[3]}日 更新`); u.dateTime = p.updated; s.append(u); }
      li.append(s);
    }
    n.append(a); if (ul === 'games') n.append(m); li.append(n); return li;
  }));
}
for (const ul of ['games', 'sites']) $(ul).addEventListener('click', e => { const a = e.target.closest('a[data-id]'); if (a) remember(ul); if (a && doors[a.dataset.id] && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button)) { e.preventDefault(); enter(a.dataset.id); } });
for (const [on, v] of [['pointerover', 1], ['pointerout', 0], ['focusin', 1], ['focusout', 0]]) for (const ul of ['games', 'sites']) $(ul).addEventListener(on, e => { const a = e.target.closest('a[data-id]'); if (a && doors[a.dataset.id]) invite(v ? a.dataset.id : null); });

// ---- 回す ----  ふだんは毎秒12枚。触っている間だけなめらかに描く
let last = 0, step = 0;
function loop(ts) {
  requestAnimationFrame(loop);
  const dt = Math.min(.1, (ts - last) / 1000); last = ts;
  if (inviting !== wantInvite) { inviting = calm.matches ? wantInvite : clamp(inviting + Math.sign(wantInvite - inviting) * dt * 5, 0, 1); dirty = true; }
  if (live) { const n = now(); if (n !== time) { time = n; dirty = true; } }
  step += dt; const beat = step > 1 / 12; if (beat) { step = 0; tick++; }
  if (busy) return;                                       // 次の場面の絵を読む間は、閉じたまま待つ
  panKeys(dt);
  if (closing) { closing = Math.min(1, closing + dt / .8); draw(); if (scene === SCENES.kado) lean(closing); drawIris(closing); if (closing === 1 && after) { const f = after; after = null; f(); if (busy) closing = 0; } return; }
  if (opening) { opening = Math.max(0, opening - dt / .6); draw(); if (opening) drawIris(opening); return; }
  if (dirty || (beat && !calm.matches)) draw();
}
// 一覧の取り込みに失敗しても、HTML に書いた控えが残る
list('games', 'games/lab/', 'prototypes.json', 'prototypes', 'nGames').catch(console.error);
list('sites', 'sites/', 'sites.json', 'sites', 'nSites').catch(console.error);
const first = start(); label(first); if (first !== 'kado') remember(first); mark('replaceState', first);
art(SCENES[first]).then(d => {
  [day, night, glow] = d; const S = scene = SCENES[first]; W = S.w; ({ lamps, doors, spots } = S); host = S.host;
  prepare(); resize(); new ResizeObserver(resize).observe(stage); stage.classList.add('ready'); requestAnimationFrame(loop);
  for (const k of ['kado', 'games', 'sites']) if (k !== first) setTimeout(() => art(SCENES[k]).catch(() => {}), 1500);   // 曲がった先を先に読んでおく
}).catch(e => { console.error(e); stage.classList.add('failed'); });
