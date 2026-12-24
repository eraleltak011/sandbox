// 1画面ぶんのドットを配列に描く。DOM を使わないので、node でも同じ絵が出せる（tools/shot.mjs）。
import { W, H, GROUND, MOUTH, HOMES } from './town.js'; import { PAL, NAMES, at, COOL, WARM, HOT } from './palette.js'; import { NIGHTS, radius, within, busy, centre, noise } from './sim.js';
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + .5) / 16), bay = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
const hash = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const SKY = ['0b0f22', '10152e', '161d3c', '1f2749', '2b3156', '3c3c60', '52496a'], DAWN = ['2b3560', '43508a', '6d6fa0', 'a07f9c', 'd2967f', 'eeb47c', 'f8d79a'];

/** 画像（RGBA）を、色番号の配列にする */
export function createAssets({ town, cart, people, info }) {
  const pal = NAMES.map((n) => PAL[n] ?? '000000'), map = new Map(pal.map((h, i) => [h, i])); map.delete('000000');
  const add = (h) => { let v = map.get(h); if (v === undefined) { v = pal.length; pal.push(h); map.set(h, v); } return v; };
  const sky = SKY.map((h) => { pal.push(h); return pal.length - 1; });
  const index = (im) => { const o = new Uint16Array(im.w * im.h); for (let i = 0; i < o.length; i++) { const p = i * 4; if (im.rgba[p + 3] > 127) o[i] = add([0, 1, 2].map((k) => im.rgba[p + k].toString(16).padStart(2, '0')).join('')); } return { w: im.w, h: im.h, px: o }; };
  const A = { town: index(town), cart: index(cart), people: index(people), info, sky };
  if (pal.length > 4096) throw Error('色が多すぎる');
  A.rgb = pal.map((h) => [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)));
  A.lum = A.rgb.map(([r, g, b]) => (r * 3 + g * 6 + b) / 10);
  return A;
}
/** 夜明け dawn 0〜1 に合わせた、色番号 → 画面の色 */
export function colors(A, dawn = 0) {
  const o = new Uint32Array(A.rgb.length), D = DAWN.map((h) => [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)));
  A.rgb.forEach((c, i) => { const k = A.sky.indexOf(i), t = k >= 0 ? D[k] : [c[0] * 1.32 + 30, c[1] * 1.22 + 24, c[2] * 1.1 + 26], v = c.map((q, j) => Math.min(255, q + (t[j] - q) * dawn)); o[i] = 0xff000000 | v[2] << 16 | v[1] << 8 | v[0]; });
  return o;
}
const G = {
  z: ['####', '..#.', '.#..', '####'], bang: ['##', '##', '##', '##', '..', '##'], note: ['...##', '...#.#', '...#', '.###', '####', '.##.'],
  bowl: ['..s..s...', '.s..s....', '..s..s...', 'wwwwwwwww', 'rwrwrwrwr', '.wwwwwww.', '..wwwww..', '...www...'],
  leaf: ['.#', '##'], cup: ['wwww', 'wrrw', '.ww.'],
};
// 住人からもらって、屋台に飾る物。[置く所 x, y, 絵]。x は屋台の左はしから、y は上から
const GIFTS = {
  kasa: [-7, 5, ['...r...', '.rrRrr.', 'rrRrRrr', '...e...', '...e...', '...e...', '..ee...']],
  toki: [62, 38, ['wwwww', 'wkwkw', 'wwkww', 'wkwkw', 'wwwww', '..e..', '..e..', '..e..']],
  hiroi: [40, 6, ['....k....', '...k.....', 'eeeeeeeee', 'eaakkkkke', 'eaakwkwke', 'eeeeeeeee'], 28],
  nagi: [8, 30, ['..k..', '.ccc.', 'c5c5c', 'cc5cc', '..k..', '..w..', '..r..']],
  kama: [22, 56, ['eEeEeE.', 'EeEeEeE', 'eEeEeE.']],
  towa: [16, 41, ['cccccc', 'cwcc5c', 'cccwcc', 'c5cccc']],
  kage: [55, 12, ['k...k', 'kk.kk', '.kkk.', '..k..']],
  sensui: [47, 32, ['.aaa.', 'aa.aa', '...aa', '...a.']],
  iwa: [30, 37, ['.g.g.', 'gGgGg', 'GgGgG', '.eee.', '.eee.'], -2],
  inkyo: [-3, 18, ['..k..', '.rrr.', 'raaar', 'rakar', 'raaar', 'rakar', '.rrr.', '..k..']],
};
export const giftArt = (id) => GIFTS[id][2];
export const giftMap = { r: at.r3, R: at.r4, e: at.e3, E: at.e2, w: at.w2, k: at.n0, a: at.a4, c: at.c3, 5: at.a5, g: at.g2, G: at.g3 };
const glyph = (F, rows, x, y, map) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = map[r[i]]; if (c) F.set(x + i, y + j, c); } });

export function frame(vw, vh) {
  const F = { vw, vh, px: new Uint16Array(vw * vh), cx: 0, cy: 0 };
  F.set = (x, y, c) => { x = Math.round(x) - F.cx; y = Math.round(y) - F.cy; if (x >= 0 && y >= 0 && x < vw && y < vh) F.px[y * vw + x] = c; };
  F.tone = (x, y, t) => { x = Math.round(x) - F.cx; y = Math.round(y) - F.cy; if (x >= 0 && y >= 0 && x < vw && y < vh) { const i = y * vw + x; F.px[i] = t[F.px[i]]; } };
  F.box = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) F.set(x + i, y + j, c); };
  return F;
}
function sprite(F, A, id, n, x, y, flip) { const p = A.info.people[id], s = A.people, w = A.info.w, h = A.info.h, ox = n * w, oy = p.row * h; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = s.px[(oy + j) * s.w + ox + i]; if (v) F.set(x + (flip ? p.foot[0] - i : i - p.foot[0]), y + j - p.foot[1], v); } }
const idle = (A, id, t) => Math.floor(t * 3.2) % A.info.people[id].idle;
const walking = (A, id, d) => { const p = A.info.people[id]; return p.idle + Math.floor(d / p.stride * p.walk) % p.walk; };

/** cam: 画面の左上が町のどこか。t: 秒。fx: { dawn, calm } */
export function render(F, A, s, cam, t, fx = {}) {
  const { vw, vh, px } = F, calm = fx.calm; F.cx = cam.x; F.cy = cam.y;
  // 空
  for (let y = 0; y < vh; y++) { const wy = y + cam.y, k = Math.max(0, Math.min(5.99, (wy + 190) / 330 * 6)); for (let x = 0; x < vw; x++) px[y * vw + x] = A.sky[Math.min(6, k + bay(x, y) | 0)]; }
  if (!fx.dawn || fx.dawn < .6) for (let i = 0; i < 170; i++) { const x = hash(i, 1) * W + cam.x * .7 | 0, y = -230 + hash(i, 2) * 350 | 0; if (calm || hash(i, t * 1.5 | 0) > .05) F.set(x, y, hash(i, 3) > .8 ? at.a5 : at.c3); }
  const mx = cam.x + vw * (.74 - .3 * Math.min(1, s.clock / 90)) | 0, my = cam.y + Math.min(34 + vh * .05, 60) | 0; if (!(NIGHTS[s.night].snow && fx.dawn > .35)) for (let j = -11; j <= 11; j++) for (let i = -11; i <= 11; i++) if (Math.hypot(i, j) < 10.6 && Math.hypot(i + 5, j + 3) > 9.4) F.set(mx + i, my + j, Math.hypot(i + 4, j + 2) < 10.8 ? at.w2 : at.a5);
  far(F, A, s, t, calm, fx);
  // 町
  const T = A.town; for (let y = 0; y < vh; y++) { const wy = y + cam.y; if (wy < 0) continue; const sy = wy < H ? wy : H - 30 + (wy - H) % 30; for (let x = 0; x < vw; x++) { let wx = x + cam.x; if (wx < 0) wx = -1 - wx; else if (wx >= W) wx = 2 * W - 1 - wx; if (wx < 0 || wx >= W) continue; const v = T.px[sy * W + wx]; if (v) px[y * vw + x] = v; else if (wy > 120) px[y * vw + x] = at.p1; } }
  rail(F, A, s, t, calm);
  if (NIGHTS[s.night].snow) for (const [a, b, y] of SNOW) for (let x = Math.max(a, F.cx); x < Math.min(b, F.cx + vw); x++) { const h = 1 + (hash(x >> 2, y) * 2.4 | 0) + (hash(x, y) > .8 ? 1 : 0); for (let j = 0; j < h; j++) F.set(x, y - j, j === h - 1 ? at.a5 : at.w2); if (hash(x, y + 1) > .7) F.set(x, y + 1, at.w1); }
  // 煙突の煙
  for (let k = 0; k < 7; k++) { const a = ((calm ? 0 : t * .16) + k / 7) % 1, r = 2 + a * 8, x = 300 + a * (NIGHTS[s.night].wind ? s.wind * 1.7 : 40) + Math.sin(a * 7 + k) * 4, y = 8 - a * (62 - Math.abs(s.wind) * .3); for (let j = -r | 0; j <= r; j++) for (let i = -r | 0; i <= r; i++) if (Math.hypot(i, j) < r && bay(x + i | 0, y + j | 0) > a * 1.05) F.set(x + i, y + j, j < -r * .3 ? at.p3 : at.p2); }
  const near = new Set(s.hold !== null ? within(s, radius(s.hold)).map((h) => h.id) : []);
  const c = s.cart, cx = Math.round(c.x), foot = GROUND + 28;
  // 屋台の灯り。提灯のまわりだけ暖かくする
  const lx = cx - 24, flick = calm ? 0 : Math.sin(t * 7) * .8 + Math.sin(t * 3.1); if (!s.off) for (let j = -64; j <= 40; j++) for (let i = -92; i <= 92; i++) { const wy = foot - 30 + j, d = Math.hypot(i / 1.45, wy > GROUND ? j / .8 : j) + flick, b = bay(lx + i - cam.x, wy - cam.y) * 14; if (d < 34 + b - 7) F.tone(lx + i, wy, HOT); else if (d < 56 + b - 7) F.tone(lx + i, wy, WARM); else if (d < 64 + b - 7) F.tone(lx + i, wy, COOL); }
  strings(F, s, t, calm);
  for (const h of s.homes) window_(F, A, s, h, t, near.has(h.id), calm);
  for (const g of s.guests) if (g.state === 'back' || g.state === 'come') person(F, A, g, GROUND + 14, walking(A, g.id, g.walk));
  wagon(F, A, s, cx, foot, t, calm, fx.gifts);
  // 狸
  const moving = Math.abs(c.v) > 4, serve = busy(s) && s.guests.some((g) => g.state === 'eat' && g.t < 1), hold = s.hold !== null, P = A.info.people.tanuki;
  shadow(F, cx, foot, 17); sprite(F, A, 'tanuki', serve ? P.idle + P.walk + Math.floor(t * 6) % P.act : moving ? walking(A, 'tanuki', c.roll) : idle(A, 'tanuki', t), cx, foot + (hold && !calm ? Math.floor(t * 14) & 1 : 0), serve ? s.guests.some((g) => g.x < c.x) : c.dir < 0);
  for (const g of s.guests) if (g.state === 'eat') { person(F, A, g, foot, idle(A, g.id, t + g.x)); const bx = g.x + g.dir * 17 - 4, y = foot - 24; glyph(F, G.bowl, bx, y - (calm ? 0 : Math.floor(t * 4) & 1), { w: at.w2, r: at.r3, s: (t * 4 | 0) & 1 ? at.n5 : 0 }); }
  weather(F, s, t, calm);
  sound(F, A, s, cx, t, calm);
  // 画面の外で待っている人。はしに小さなどんぶりと矢印を出す
  for (const h of s.homes) if (h.state === 'hungry') { const left = h.win[0] + h.win[2] < cam.x + 8, right = h.win[0] > cam.x + vw - 8; if (!left && !right) continue; const x = left ? cam.x + 3 : cam.x + vw - 22, y = h.win[1] + 2 + (calm ? 0 : Math.sin(t * 4) > 0 ? 1 : 0), hot = h.t / h.wait > .75 && (t * 6 | 0) & 1, bg = hot ? at.r4 : at.w2; F.box(x - 1, y, 21, 14, at.n0); F.box(x, y - 1, 19, 16, at.n0); F.box(x, y, 19, 14, bg); glyph(F, G.bowl, left ? x + 8 : x + 2, y + 3, { w: at.r2, r: at.a3, s: at.w1 }); for (let k = 0; k < 4; k++) F.box(left ? x + 2 + k : x + 16 - k, y + 7 - k, 1, 1 + k * 2, at.r2); }
}
function shadow(F, x, y, w) { for (let i = -w; i <= w; i++) for (let j = -1; j <= 2; j++) if ((i / w) ** 2 + (j / 2.6) ** 2 < 1) F.set(x + i, y + j, at.e0); }
function person(F, A, g, y, n) { shadow(F, Math.round(g.x), y, 13); sprite(F, A, g.id, n, Math.round(g.x), y, g.dir < 0); }
function wagon(F, A, s, cx, foot, t, calm, gifts = []) {
  const C = A.cart, fw = 84, n = ((Math.floor(s.cart.roll / 3.2) % 4) + 4) % 4, x = cx - 86, y = foot - 67 - (Math.abs(s.cart.v) > 10 && !calm ? Math.floor(s.cart.roll / 9) & 1 : 0); shadow(F, cx - 55, foot, 32);
  for (let j = 0; j < C.h; j++) for (let i = 0; i < fw; i++) { const v = C.px[j * C.w + n * fw + i]; if (v) F.set(x + i, y + j, v); }
  glyph(F, ['.#####..', '....#...', '..##....', '#######.', '...#....', '..#.....', '..#.....', '...###..'], x + 13, y + 19, { '#': at.w2 }); glyph(F, ['#...#.#.', '#.#####.', '#...#...', '#...#...', '#.###...', '##..##..', '#.##..#.'], x + 34, y + 19, { '#': at.w2 });
  for (const id of gifts) { const [gx, gy, rows] = GIFTS[id], sway = id === 'nagi' && !calm && Math.abs(s.cart.v) > 8 ? Math.round(Math.sin(t * 9)) : 0; glyph(F, rows, x + gx + sway, y + gy, giftMap); }
  if (!calm) for (let k = 0; k < 6; k++) { const a = (t * .5 + k / 6) % 1; if (bay(k, t * 6 | 0) > a * .8) F.box(x + 47 + Math.sin(a * 6 + k) * 3, y + 21 - a * 34, 2, 2, a < .5 ? at.w1 : at.n5); }
}
const LIT = { awake: 1, hungry: 1, out: 1, home: 1, woken: 1 };
function window_(F, A, s, h, t, near, calm) {
  const [x, y, w, hh] = h.win; if (x > F.cx + F.vw + 40 || x + w < F.cx - 40) return;
  let lit = LIT[h.state]; const st = h.state;
  if ((st === 'woken' || st === 'sleep') && h.t < .25 && s.time > .3 && !calm) lit = (h.t * 24 | 0) & 1;       // 蛍光灯のまたたき
  if (lit) {
    const X = x + w / 2, Y = y + hh / 2, big = st === 'woken' || st === 'hungry' ? 1 : .86;
    for (let j = -30; j <= 34; j++) for (let i = -36; i <= 36; i++) { const d = Math.hypot(Math.max(0, Math.abs(i) - w / 2), Math.max(0, Math.abs(j) - hh / 2) * 1.1) / big, b = bay(x + i, y + j) * 6; if (d < 5 + b - 3) F.tone(X + i, Y + j, HOT); else if (d < 12 + b - 3) F.tone(X + i, Y + j, WARM); }
    if (y > 180) for (let j = 0; j < 17; j++) for (let i = -20 - j; i <= 20 + j; i++) if (Math.abs(i) < 17 + j + bay(X + i, j) * 5) F.tone(X + i, GROUND + j, j < 9 ? WARM : COOL);
    const cold = h.id === 'towa' || h.id === 'kage';
    for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) { const d = Math.hypot((i - w / 2) / w, (j - hh * .4) / hh) * 2.3 + bay(x + i, y + j) * .5; F.set(x + i, y + j, d < (cold ? .6 : .95) ? at.a5 : d < 1.35 ? at.a4 : at.a3); }
    // 部屋の人の影
    if (!h.stay && st !== 'out') { const p = A.info.people[h.id], S = A.people, n = calm ? 0 : Math.floor(t * (st === 'hungry' ? 4 : 2) + h.x) % p.idle, dx = Math.round(X - 40), top = p.foot[1] - 52; for (let j = 0; j < hh - 1; j++) for (let i = 0; i < 80; i++) { const v = S.px[(p.row * 64 + top + j) * S.w + n * 80 + i], q = dx + i + 40 - p.foot[0]; if (v && q >= x && q < x + w) F.set(q, y + j + 1, A.lum[v] > 150 ? at.a1 : A.lum[v] > 70 ? at.e2 : at.e1); } }
    if (h.stay) { for (let j = 0; j < 15; j++) for (let i = -9; i <= 9; i++) if (Math.hypot(i, j - 7) < 7.4 - (h.id === 'akago' ? 1 : 0)) F.set(X + i, y + hh - 17 + j, at.e1); F.box(X - 11, y + hh - 5, 22, 5, at.e1); }
    F.box(x + (w >> 1), y, 1, hh, at.e2); F.box(x, y + 9, w, 1, at.e2);
  } else if (st !== 'away') {                                  // カーテンを閉めて寝ている
    for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) F.set(x + i, y + j, i % 6 === 5 || i === w >> 1 ? at.n1 : i % 6 === 0 ? at.c3 : at.c2);
    if (s.loud) for (let k = 0; k < 3; k++) F.box(x + 6 + k * 9, y + 13 + (calm ? 0 : Math.round(Math.sin(t * 22 + k * 2))), 6, 2, at.n5); else for (let k = 0; k < 2; k++) { const a = ((calm ? .4 : t * .35) + k / 2 + h.x * .13) % 1; if (a < .92) { const c = a < .7 ? at.w2 : at.n5; glyph(F, G.z, x + w - 5 + a * 9 + Math.sin(a * 6) * 2, y + 5 - a * 22, { '#': c }); } }
  }
  if (near) { const good = st === 'hungry', bad = st === 'sleep' && !s.loud, c = good ? at.a5 : bad ? ((t * 9 | 0) & 1 || calm ? at.r4 : at.r3) : 0; if (c) for (let k = 3; k < 5; k++) { F.box(x - k, y - k, w + k * 2, 1, c); F.box(x - k, y + hh + k - 1, w + k * 2, 1, c); F.box(x - k, y - k, 1, hh + k * 2, c); F.box(x + w + k - 1, y - k, 1, hh + k * 2, c); } }
  if (st === 'hungry') {                                       // 吹き出し。下の線が、待ってくれる残り
    const left = 1 - h.t / h.wait, up = calm ? 0 : Math.sin(t * 3 + h.x) > 0 ? 1 : 0, bx = x + w - 9, by = y - 15 - up, hot = left < .25 && (t * 6 | 0) & 1;
    F.box(bx, by - 1, 19, 20, at.n0); F.box(bx - 1, by, 21, 18, at.n0); F.box(bx, by, 19, 18, hot ? at.r4 : at.w2); F.box(bx + 4, by + 18, 4, 2, at.n0); F.box(bx + 5, by + 18, 2, 1, hot ? at.r4 : at.w2);
    glyph(F, G.bowl, bx + 5, by + 3, { w: at.r2, r: at.a3, s: at.w1 }); F.box(bx + 2, by + 14, 15, 2, at.w1); F.box(bx + 2, by + 14, Math.max(1, Math.round(15 * left)), 2, left < .25 ? at.r3 : at.g2);
  }
  if (st === 'woken') { const sh = calm ? 0 : Math.round(Math.sin(t * 40) * Math.max(0, 1 - h.t) * 2); for (let k = 0; k < 2; k++) glyph(F, G.bang, x + w / 2 - 4 + k * 6 + sh, y - 13, { '#': at.r3 }); }
}
function circle(F, x, y, r, f) { const n = Math.ceil(r * 7); let lx, ly; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, i = Math.round(x + Math.cos(a) * r), j = Math.round(y + Math.sin(a) * r); if (i === lx && j === ly) continue; lx = i; ly = j; if (j < GROUND + 20) f(i, j, a); } }
function sound(F, A, s, cx, t, calm) {
  if (s.hold !== null) { const r = radius(s.hold), [x, y] = centre(cx, s.wind, r); circle(F, x, y, r, (i, j, a) => { const v = (a * r / 5 + (calm ? 0 : t * 5) | 0) % 2; if (v) F.set(i, j, at.a4); }); circle(F, x, y, r - 1, (i, j) => F.tone(i, j, COOL)); if (Math.abs(s.wind) > 20) for (let k = .2; k < 1; k += .2) { const [q, w] = centre(cx, s.wind, r * k); F.box(q, w, 2, 2, at.a4); } }
  const g = s.ring; if (!g) return; const mid = (r) => centre(g.x, g.wind, Math.min(r, g.max));
  for (const [back, w] of [[0, 1], [9, .7], [20, .45], [33, .25]]) { const r = Math.min(g.r - back, g.max + 4), over = Math.max(0, g.r - g.max) / 60; if (r < 4) continue; const [x, y] = mid(r); circle(F, x, y, r, (i, j) => { const b = bay(i, j); if (b < w - over) F.set(i, j, back ? at.a4 : at.a5); else if (b < w + .4 - over) F.tone(i, j, WARM); }); }
  if (!calm) for (let k = 0; k < 5; k++) { const a = -.35 - k * .6, r = Math.min(g.r, g.max) * (.55 + k % 2 * .25), [x, y] = mid(r); if (g.r < g.max + 45) glyph(F, G.note, x + Math.cos(a) * r - 2, y + Math.sin(a) * r - 3 + Math.sin(t * 9 + k) * 2, { '#': at.a5 }); }
}
// ---- 夜ごとの景色 ----
const SNOW = [[16, 164, 90], [8, 172, 171], [229, 288, 90], [314, 330, 90], [352, 410, 30], [334, 424, 97], [440, 610, 94], [436, 614, 171], [289, 313, 11], [612, 680, 195], [88, 110, 145], [222, 244, 145], [560, 582, 145]];   // 雪の積もる所 [左, 右, 高さ]
const HIDE = [[288, 314], [340, 424], [198, 208], [620, 630]], shown = (x) => !HIDE.some(([a, b]) => x >= a && x < b), RAIL = 89;   // 線路より手前にある、煙突と三階と電柱
/** 町の後ろ。大みそかの明け方だけ、日がのぼる */
function far(F, A, s, t, calm, fx) {
  if (!NIGHTS[s.night].snow || !fx.dawn) return; const r = 26, x = F.cx + F.vw * .2, y = 96 - fx.dawn * 78; for (let j = -r - 12; j <= r + 12; j++) for (let i = -r - 12; i <= r + 12; i++) { const d = Math.hypot(i, j); if (d < r) F.set(x + i, y + j, at.a5); else if (bay(i + 64, j + 64) > (d - r) / 12) F.set(x + i, y + j, at.a4); }
}
/** 屋根の向こうの高架と夜汽車、鐘つき堂 */
function rail(F, A, s, t, calm) {
  const N = NIGHTS[s.night].noise; if (!N) return; const z = noise(s), put = (x, y, c) => { if (shown(x)) F.set(x, y, c); }, box = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(Math.round(x) + i, y + j, c); };
  if (N.kind === 'train') {
    for (let x = Math.max(0, F.cx); x < Math.min(W, F.cx + F.vw); x++) { put(x, RAIL, at.n4); put(x, RAIL + 1, at.n2); put(x, RAIL + 2, at.n0); if (x % 46 < 5) for (let y = RAIL + 3; y < RAIL + 12; y++) put(x, y, at.n1); }
    const on = z && (z.left || z.till < 4), lamp = on && (t * 5 | 0) & 1; box(188, RAIL - 15, 2, 15, at.n3); box(186, RAIL - 18, 6, 5, at.n0); box(187, RAIL - 17, 4, 3, on ? (lamp || calm ? at.r3 : at.a4) : at.g1);
    const e = z ? (z.left ? z.len - z.left : -z.till) : -9; if (e < -1.4) return; const head = Math.round(W + 20 - (e + 1.4) / (z.len + 1.4) * (W + 490));   // 右から左へ。笛をかき消す少し前に、もう見えている
    for (let k = 0; k < 7; k++) { const x = head + k * 66, w = 62, y = RAIL - 19 - (calm ? 0 : (t * 13 + k | 0) & 1); if (x > F.cx + F.vw || x + w < F.cx) continue; box(x, y, w, 17, at.n0); box(x + 1, y + 1, w - 2, 15, k ? at.r1 : at.c2); box(x + 1, y + 1, w - 2, 2, k ? at.r2 : at.c3); box(x + 1, y + 12, w - 2, 1, at.w1);
      if (k) for (let i = 0; i < 6; i++) { box(x + 5 + i * 9, y + 4, 7, 6, at.a4); box(x + 6 + i * 9, y + 5, 5, 3, at.a5); if (hash(k, i) > .45) { box(x + 7 + i * 9, y + 6, 3, 4, at.e1); } } else { box(x + 6, y + 4, 10, 6, at.a5); box(x + 40, y - 5, 6, 6, at.n1); box(x - 2, y + 9, 3, 4, at.a5); for (let j = -5; j < 7; j++) for (let i = 1; i < 46; i++) if (Math.abs(j) < 1 + i * .13 && bay(i, j + 8) > i / 40 && shown(x - i)) F.tone(x - i, y + 11 + j, HOT); }
      for (let i = 6; i < w - 6; i += 12) box(x + i, y + 16, 7, 3, at.n0); if (k) for (let i = 0; i < w; i++) if (shown(x + i)) for (let j = 0; j < 8; j++) if (bay(i, j) > j / 8) F.tone(x + i, RAIL + 5 + j, WARM); }
    if (!calm) for (let k = 0; k < 16; k++) { const a = k / 16, x = head + 44 + a * 210, r = 3 + a * 8; for (let j = -r | 0; j <= r; j++) for (let i = -r | 0; i <= r; i++) if (Math.hypot(i, j) < r && bay(x + i | 0, j + 32) > a * .9 + .1 && shown(Math.round(x + i))) F.set(x + i, RAIL - 28 - a * 24 + j + Math.sin(k * 3) * 3, j < 0 ? at.p3 : at.p2); }
  } else {
    const x = 540, y = 58; for (let i = -22; i <= 22; i++) for (let j = 0; j < 9; j++) if (Math.abs(i) < 7 + j * 1.8) put(x + i, y + j, j > 6 ? at.n1 : j === 0 || (i + j) % 5 === 0 ? at.n4 : at.n3); box(x - 14, y + 9, 3, 28, at.e1); box(x + 12, y + 9, 3, 28, at.e1); box(x - 17, y + 30, 35, 6, at.e0); box(x - 17, y + 30, 35, 1, at.e2);
    const sway = z?.left && !calm ? Math.round(Math.sin(t * 5) * z.left / z.len * 2) : 0; for (let j = 0; j < 15; j++) { const w = j < 3 ? 3 + j : j > 12 ? 7 : 6; box(x - w + sway, y + 11 + j, w * 2, 1, j === 5 || j === 10 ? at.n2 : at.g1); } for (let j = 0; j < 14; j++) for (let i = -10; i < 11; i++) if (Math.hypot(i / 1.2, j - 7) < 8) F.tone(x + i + sway, y + 12 + j, COOL);
    if (z?.left) { const e = z.len - z.left; for (let k = 0; k < 4; k++) { const r = (e - k * .8) * 95; if (r > 4 && r < 420) circle(F, x, y + 18, r, (i, j) => { if (bay(i, j) < .55 - r / 900) F.tone(i, j, HOT); }); } }
  }
}
/** 風で流れる木の葉、雪 */
function weather(F, s, t, calm) {
  const N = NIGHTS[s.night]; if (N.wind && !calm) for (let k = 0; k < 26; k++) { const v = s.wind * (.9 + hash(k, 41) * .9), x = ((hash(k, 42) * 700 + (s.drift ?? 0) * (.9 + hash(k, 41) * .9)) % 700 + 700) % 700 - 10, y = 20 + hash(k, 43) * 225 + Math.sin(t * 2 + k) * 7; if (k % 3) { for (let i = 0; i < Math.abs(v) * .16; i++) if (bay(i, k) > .3) F.set(x - Math.sign(v) * i, y, i < 4 ? at.n5 : at.c3); } else glyph(F, G.leaf, x, y, { '#': k % 2 ? at.a2 : at.g2 }); }
  if (N.snow) for (let k = 0; k < 260; k++) { const v = 14 + hash(k, 52) * 16, y = (hash(k, 53) * 460 + (calm ? 0 : t * v)) % 460 - 160, x = (hash(k, 51) * W + Math.sin(t * .7 + k) * 7) % W; if (y > 292 || y < F.cy) continue; F.set(x, y, k % 3 ? at.w2 : at.a5); if (k % 4 === 0) { F.set(x + 1, y, at.w2); F.set(x, y + 1, at.w2); F.set(x + 1, y + 1, at.n5); } }
}
/** 糸電話。二つの窓を糸で結ぶ。音が伝わると、糸がふるえる */
function strings(F, s, t, calm) {
  for (const [a, b] of NIGHTS[s.night].strings ?? []) { let [p, q] = [a, b].map((id) => s.homes.find((h) => h.id === id)); if (p.x > q.x) [p, q] = [q, p]; const x0 = p.win[0] + p.win[2] + 3, y0 = p.win[1] + 8, x1 = q.win[0] - 6, y1 = q.win[1] + 8, n = x1 - x0, e = s.pulse && [a, b].includes(s.pulse.id) ? s.time - s.pulse.t : 9, live = e < 1.2; for (let i = 0; i <= n; i++) { const k = i / n, y = y0 + (y1 - y0) * k + 26 * k * (1 - k) + (live && !calm ? Math.sin(i * .55 - t * 40) * 2.4 * (1 - e / 1.2) * Math.sin(k * Math.PI) : 0); F.set(x0 + i, y + 1, at.n0); F.set(x0 + i, y, live ? at.a5 : at.w2); } glyph(F, G.cup, x0 - 2, y0 - 1, { w: at.w2, r: at.r3 }); glyph(F, G.cup, x1, y1 - 1, { w: at.w2, r: at.r3 }); }
}
/** 画面の大きさと狸の位置から、町のどこを映すか */
export function camera(s, vw, vh) { const x = Math.round(Math.max(0, Math.min(W - vw, s.cart.x - 26 - vw / 2))); return { x: vw >= W ? -((vw - W) >> 1) : x, y: H - 6 - vh }; }
