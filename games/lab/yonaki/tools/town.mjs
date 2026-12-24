// node tools/town.mjs   町と屋台を、画像を使わずに描いて assets/ に焼く。窓の灯りは焼かず、遊ぶときに render.js が足す
import { fileURLToPath } from 'node:url'; import * as png from '../../soko/tools/png.mjs';
import { W, H, GROUND as G, HOMES } from '../js/town.js'; import { PAL, at, NAMES, COOL, WARM } from '../js/palette.js';
const out = (n) => fileURLToPath(new URL('../assets/' + n, import.meta.url));
let cw, ch, px; const sheet = (w, h) => { cw = w; ch = h; px = new Uint16Array(w * h); };
const hash = (x, y, s = 0) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s, 1442695041) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const cloud = (x, y, s) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, q = (t) => t * t * (3 - 2 * t), m = (p, r, t) => p + (r - p) * q(t); return m(m(hash(a, b, s), hash(a + 1, b, s), u), m(hash(a, b + 1, s), hash(a + 1, b + 1, s), u), v); };
const set = (x, y, c) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < cw && y < ch) px[y * cw + x] = c === 'none' ? 0 : at[c] ?? (() => { throw Error('色がない: ' + c); })(); };
const get = (x, y) => x >= 0 && y >= 0 && x < cw && y < ch ? NAMES[px[y * cw + x]] : 'none';
const R = (c, x, y, w = 1, h = 1) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c); };
const L = (c, x0, y0, x1, y1, w = 1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) R(c, Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), w, 1); };
const sag = (c, x0, y0, x1, y1, d) => { const n = Math.abs(x1 - x0); for (let i = 0; i <= n; i++) { const k = i / n; set(x0 + i, Math.round(y0 + (y1 - y0) * k + d * 4 * k * (1 - k)), c); } };
const T = (rows, map, x, y) => rows.forEach((r, j) => [...r].forEach((q, i) => { if (map[q]) set(x + i, y + j, map[q]); }));
const D = (c, x, y, r, r2 = -1) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j); if (d <= r + .3 && d > r2 + .3) set(x + i, y + j, c); } };
/** 2〜6ドットのかたまりで、はげ、苔、錆を入れる */
const wear = (map, x, y, w, h, much, s, sx = 4, sy = 2.5) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (cloud(i / sx, j / sy, s) > 1 - much) { const c = map[get(i, j)]; if (c) set(i, j, c); } };

const KANA = { ゆ: ['...#....', '#..####.', '#.#.#..#', '##..#..#', '#...#..#', '#...#.#.', '....##..', '...#....'], そ: ['.#####..', '....#...', '..##....', '#######.', '...#....', '..#.....', '..#.....', '...###..'], ば: ['#...#.#.', '#.#####.', '#...#...', '#...#...', '#.###...', '##..##..', '#.##..#.', '........'], か: ['..#.....', '..#..#..', '#####.#.', '..#.#..#', '.#..#..#', '.#..#...', '#...#...', '#..#....'], さ: ['...#....', '#######.', '....#...', '.#####..', '#...#...', '#.......', '.#......', '..####..'] };
const kana = (t, c, x, y) => T(KANA[t], { '#': c }, x, y);

// ---- 部品 ----
function boards(x, y, w, h, [dark, mid, lite], s, step = 7) { for (let i = 0, k = 0; i < w; k++) { const b = Math.min(step - 1 + (hash(k, s) * 3 | 0), w - i); R(hash(k, s, 3) > .72 ? lite : mid, x + i, y, b, h); R(dark, x + i + b - 1, y, 1, h); i += b; } for (let j = y + 17; j < y + h; j += 23) for (let i = x; i < x + w; i++) if (hash(i / 9, j, s) > .5) set(i, j, dark); }
function siding(x, y, w, h, [dark, mid, lite], s) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, j % 5 === 4 ? dark : j % 5 === 0 && hash((i + s * 7) / 13, j / 5, s) > .45 ? lite : mid); }
function tin(x, y, w, h, s) { for (let i = 0; i < w; i++) R(['n2', 'n3', 'n4', 'n3', 'n2', 'n1'][i % 6], x + i, y, 1, h); for (let j = y + 14; j < y + h; j += 22) { R('n1', x, j, w, 1); } wear({ n2: 'a1', n3: 'a1', n4: 'a2' }, x, y, w, h, .24, s, 5, 3); }
function plaster(x, y, w, h, s) { R('n3', x, y, w, h); wear({ n3: 'n2' }, x, y, w, h, .44, s, 9, 4); wear({ n3: 'n4' }, x, y, w, h, .22, s + 1, 7, 3); wear({ n2: 'p3' }, x, y, w, h, .2, s + 2, 5, 3); }
/** 瓦屋根。上が狭い台形 */
function roof(x, y, w, h, lean, s, base = ['n1', 'n2', 'n3', 'n4']) {
  for (let j = 0; j < h; j++) { const k = Math.round(lean * (1 - j / h)), row = j / 6 | 0, m = j % 6; for (let i = k; i < w - k; i++) { const u = i + (row & 1) * 4, q = u % 8, b = hash(u / 8 | 0, row, s); set(x + i, y + j, m === 5 ? base[0] : q === 0 ? base[0] : m === 0 && q < 6 ? base[b > .4 ? 3 : 2] : base[b > .75 ? 2 : b < .12 ? 0 : 1]); } }
  R(base[3], x + lean, y - 2, w - lean * 2, 1); R(base[1], x + lean - 1, y - 1, w - lean * 2 + 2, 1); wear({ n2: 'g1', n3: 'g1' }, x, y, w, h, .13, s + 4, 6, 3);
  for (let i = 0; i < w; i++) { set(x + i, y + h, i % 8 < 5 ? base[2] : base[0]); set(x + i, y + h + 1, i % 8 < 5 ? base[1] : 'n0'); } R('n0', x + 3, y + h + 2, w - 6, 3);
}
/** 窓のまわり。硝子は暗いまま。カーテンの形だけ家ごとに変える */
function pane(h, frame = ['e0', 'e2', 'e3'], sill = 'e3') { const [x, y, w, hh] = h.win; R('n0', x - 3, y - 3, w + 6, hh + 6); R(frame[1], x - 2, y - 2, w + 4, hh + 4); R(frame[2], x - 2, y - 2, w + 4, 1); R(frame[0], x - 1, y - 1, w + 2, hh + 2); R('c1', x, y, w, hh); for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) if ((i + j * 1.0 | 0) % 23 < 4 && j < hh * .7) set(x + i, y + j, 'c2'); R(sill, x - 4, y + hh + 2, w + 8, 2); R('n0', x - 3, y + hh + 4, w + 6, 1); }
function door(x, w, kind) { const h = 54, y = G - h, l = x - w / 2; R('n0', l - 3, y - 3, w + 6, h + 3); R('e2', l - 2, y - 2, w + 4, h + 2); R('e3', l - 2, y - 2, w + 4, 1); R('e0', l, y, w, h);
  if (kind === 'slide') { for (let k = 0; k < 2; k++) { const a = l + k * (w / 2); R('e1', a, y, w / 2 - 1, h); R('c1', a + 2, y + 3, w / 2 - 5, h - 22); for (let i = a + 5; i < a + w / 2 - 3; i += 4) R('e1', i, y + 3, 1, h - 22); R('e1', a, y + 17, w / 2 - 1, 1); R('e2', a + 2, y + h - 15, w / 2 - 5, 11); } }
  else { R('e1', l + 1, y + 1, w - 2, h - 1); R('e2', l + 3, y + 4, w - 6, 18); R('e2', l + 3, y + 26, w - 6, h - 31); R('e1', l + 4, y + 5, w - 8, 16); R('e1', l + 4, y + 27, w - 8, h - 33); R('a3', l + w - 5, y + 25, 2, 2); }
  R('n4', l - 4, G - 2, w + 8, 2); R('n2', l - 4, G, w + 8, 1); }
const pot = (x, s) => { R('a1', x, G - 6, 9, 6); R('a2', x - 1, G - 7, 11, 2); for (let k = 0; k < 15; k++) { const a = hash(k, s) * 13 - 6, b = hash(k, s, 1) * 12; L(k % 3 ? 'g1' : 'g2', x + 4 + a * .3, G - 8 - b * .4, x + 4 + a, G - 9 - b); } };
const crate = (x, y, w, h) => { R('n0', x - 1, y - 1, w + 2, h + 1); R('e1', x, y, w, h); for (let j = y; j < y + h; j += 5) { R('e2', x, j, w, 3); R('e3', x, j, w, 1); } R('e1', x + 2, y, 2, h); R('e1', x + w - 4, y, 2, h); };
const paper = (x, y, c = 'r2') => { R('w1', x, y, 9, 12); R('w2', x, y, 9, 1); R(c, x + 1, y + 2, 7, 2); R('p3', x + 1, y + 6, 6, 1); R('p3', x + 1, y + 8, 7, 1); };
const cooler = (x, y) => { R('n0', x - 1, y - 1, 24, 17); R('n4', x, y, 22, 15); R('n5', x, y, 22, 1); D('n2', x + 8, y + 7, 5); D('n3', x + 8, y + 7, 3); for (let j = 3; j < 12; j += 2) R('n2', x + 16, y + j, 4, 1); R('a1', x + 1, y + 13, 4, 2); };
function plants(x, w, s, y = G) { for (let i = 0; i < w; i++) if (hash(i, s) > .35) { const h = 2 + hash(i, s, 1) * 8; L(hash(i, s, 2) > .5 ? 'g1' : 'g0', x + i, y, x + i + (hash(i, s, 3) - .5) * 6, y - h); } }

// ==== 町 ====
sheet(W, H);
// 遠くの町なみ
for (let i = 0, x = -6; x < W; i++) { const w = 24 + hash(i, 5) * 34 | 0, h = 74 + hash(i, 6) * 52 | 0; R('p1', x, G - 70 - h, w, h + 70); R('p2', x, G - 70 - h, w, 1); if (hash(i, 7) > .5) R('p1', x + 8, G - 78 - h, 2, 8); for (let k = 0; k < 9; k++) { const c = hash(i, k, 8); if (c > .62) R(c > .93 ? 'a2' : c > .86 ? 'a1' : 'p2', x + 4 + (k % 3) * 9, G - 62 - h + (k / 3 | 0) * 11, 3, 4); } x += w + (hash(i, 9) * 8 | 0) - 3; }
for (let i = 0, x = -10; x < W; i++) { const w = 30 + hash(i, 15) * 40 | 0, h = 30 + hash(i, 16) * 46 | 0; R('n1', x, G - 60 - h, w, h + 60); R('n0', x + w - 3, G - 60 - h, 3, h + 60); L('n2', x - 2, G - 61 - h, x + w + 1, G - 61 - h); x += w + 2; }
R('n0', 0, G - 40, W, 40);

// 銭湯の煙突（建物の後ろ）
R('n0', 291, 14, 20, 190); for (let y = 15; y < 200; y++) for (let x = 292; x < 310; x++) { const row = y / 4 | 0; set(x, y, y % 4 === 3 || (x + row % 2 * 4) % 8 === 0 ? 'r0' : x > 305 ? 'r0' : x < 295 ? 'a1' : hash((x + row % 2 * 4) / 8, row) > .6 ? 'r1' : 'r0'); } R('n3', 289, 12, 24, 5); R('n4', 289, 12, 24, 1); R('n2', 291, 46, 20, 3); R('n2', 291, 96, 20, 3);

// ひので荘（木のアパート）
R('n0', 9, 104, 160, G - 104); boards(12, 116, 156, 66, ['e0', 'e1', 'e2'], 3); plaster(12, 184, 156, G - 184, 11); R('n2', 12, G - 9, 156, 9); R('n1', 12, G - 10, 156, 1);
roof(2, 92, 176, 20, 14, 21); roof(8, 172, 164, 6, 0, 22);
R('n0', 9, 116, 3, G - 116); R('e2', 10, 116, 2, 56); cooler(88, 146); R('n4', 97, 162, 2, 10);
// 外階段
for (let k = 0; k < 12; k++) { const x = 168 + k * 2.4 | 0, y = 172 + k * 6.5 | 0; R('n0', x - 1, y + 1, 14, 3); R('n4', x, y, 13, 1); R('a1', x + 3, y + 1, 5, 1); } L('n4', 169, 152, 196, 228); L('n3', 169, 160, 196, 236); for (const [x, y] of [[169, 152], [182, 189], [195, 226]]) { R('n3', x, y, 2, 22); R('n4', x, y, 1, 22); } R('n3', 207, 228, 2, 22); R('n3', 166, 170, 18, 2);
// 銭湯
R('n0', 209, 112, 122, G - 112); siding(212, 118, 116, 64, ['e0', 'e1', 'e2'], 4); plaster(212, 184, 116, G - 184, 31); R('c2', 212, G - 22, 116, 22); for (let x = 212; x < 328; x += 6) R('c1', x, G - 22, 1, 22); for (let y = G - 22; y < G; y += 6) R('c1', 212, y, 116, 1); wear({ c2: 'c3' }, 212, G - 22, 116, 22, .3, 8, 6, 5);
roof(202, 92, 136, 22, 26, 41); roof(206, 170, 128, 10, 4, 42);
// 銭湯の入口。のれん「ゆ」
{ const x = 262; for (let k = 0; k < 15; k++) { const y = 176 - Math.round(12 * Math.cos(k / 15 * 1.5)); R('n4', x - k * 2 - 1, y + 2, 2, 2); R('n4', x + k * 2, y + 2, 2, 2); R('n1', x - k * 2 - 1, y + 4, 2, 8); R('n1', x + k * 2, y + 4, 2, 8); } R('e1', x - 24, 184, 48, 8); R('e2', x - 24, 184, 48, 1); door(x, 38, 'slide'); R('n0', x - 21, 193, 42, 24); for (let k = 0; k < 3; k++) { R('c2', x - 20 + k * 14, 194, 12, 21); R('c3', x - 20 + k * 14, 194, 12, 1); R('c1', x - 10 + k * 14, 195, 1, 20); } kana('ゆ', 'w2', x - 4, 200); R('e3', x - 23, 192, 46, 1); }
paper(218, 200); paper(301, 198, 'g2'); crate(294, G - 15, 24, 15); R('w1', 298, G - 19, 7, 4); R('c3', 308, G - 18, 7, 3); cooler(222, 146);
// 三階だての傘屋
R('n0', 331, 104, 100, G - 104); R('n0', 341, 48, 80, 60); boards(334, 116, 94, 66, ['e0', 'e1', 'e2'], 9, 6); siding(334, 184, 94, G - 184, ['e0', 'e1', 'e2'], 6); siding(344, 54, 74, 48, ['p1', 'p2', 'p3'], 7);
roof(336, 32, 90, 18, 16, 51); roof(326, 98, 110, 14, 6, 52); R('r1', 330, 176, 102, 9); for (let i = 0; i < 102; i++) { const c = (i / 8 | 0) % 2 ? 'r1' : 'e3'; R(c, 330 + i, 176, 1, 8); if (i % 8 > 0 && i % 8 < 7) set(330 + i, 184, c); } R('n0', 332, 186, 98, 2); R('r2', 330, 175, 102, 1);
door(398, 28, 'slide'); R('e2', 410, 118, 14, 44); R('e3', 410, 118, 14, 1); R('e1', 411, 120, 12, 41); kana('か', 'w2', 413, 124); kana('さ', 'w2', 413, 140); for (let k = 0; k < 4; k++) { const x = 416 + k * 4, c = ['r2', 'g2', 'c3', 'a2'][k]; L(c, x, 214, x + 1, 236, 2); R('e3', x, 210, 1, 4); R('e3', x - 1, 209, 2, 1); } R('n3', 414, 234, 18, 16); R('n4', 414, 234, 18, 1); R('n2', 414, 240, 18, 1);
// トタンの二階家
R('n0', 439, 108, 172, G - 108); tin(442, 118, 166, 64, 61); plaster(442, 184, 166, G - 184, 71); boards(442, G - 24, 166, 24, ['e0', 'e1', 'e2'], 13, 8);
roof(432, 96, 186, 18, 8, 72, ['n0', 'p1', 'p2', 'p3']); roof(436, 172, 178, 7, 0, 73); door(516, 26, 'wood');
// 物干し
R('n4', 452, 134, 42, 1); for (const [x, c, w, h] of [[455, 'w1', 9, 15], [466, 'c3', 8, 12], [477, 'r2', 7, 9], [486, 'w1', 6, 13]]) { R(c, x, 135, w, h); R(c === 'w1' ? 'w2' : c, x, 135, 1, h); R('n1', x + w - 1, 136, 1, h - 1); } R('n3', 450, 156, 48, 1); for (let x = 450; x < 498; x += 4) R('n3', x, 156, 1, 15); R('n4', 450, 155, 48, 1);
cooler(560, 146); paper(535, 204); R('n3', 592, 184, 3, 66); R('n4', 592, 184, 1, 66); wear({ n3: 'a1', n4: 'a2' }, 592, 184, 3, 66, .4, 5);
for (const h of HOMES) pane(h, h.id === 'nagi' || h.id === 'hiroi' ? ['n1', 'n4', 'n5'] : undefined, h.y > 180 ? 'n4' : 'e3');
door(70, 22, 'wood'); door(144, 22, 'wood');
pot(498, 3); pot(8, 4); pot(326, 5); pot(596, 6); pot(180, 9);
// 右はし: 塀、自動販売機、電柱
R('n0', 611, 196, 70, 54); R('n2', 612, 198, 68, 52); R('n4', 612, 196, 68, 2); for (let y = 206; y < 250; y += 10) for (let x = 612; x < 680; x++) { set(x, y, 'n1'); if ((x + (y / 10 % 2 | 0) * 9) % 18 === 0) R('n1', x, y, 1, 10); } wear({ n2: 'g0' }, 612, 198, 68, 52, .3, 88, 6, 4); plants(612, 68, 91); plants(196, 16, 92); plants(431, 10, 93);
R('n0', 640, 200, 28, 50); R('r1', 641, 201, 26, 48); R('r2', 641, 201, 26, 2); R('r2', 641, 201, 2, 48); R('e1', 644, 205, 20, 20); for (let k = 0; k < 10; k++) R(['r3', 'g2', 'a3', 'c3', 'w1'][k * 3 % 5], 646 + (k % 5) * 4, 207 + (k / 5 | 0) * 9, 2, 6); R('n1', 645, 230, 12, 3); R('n0', 645, 240, 18, 5); R('w1', 660, 229, 3, 5);
const pole = (x) => { R('n0', x - 1, 26, 8, G - 22); R('n2', x, 26, 6, G - 24); R('n3', x, 26, 2, G - 24); R('n1', x - 14, 34, 34, 3); R('n3', x - 14, 34, 34, 1); for (const i of [-12, -4, 9, 16]) R('n5', x + i, 30, 2, 4); R('w1', x, 204, 6, 13); R('r2', x, 206, 6, 3); for (let k = 0; k < 4; k++) R('a1', x, 226 + k * 5, 6, 2); }; pole(200); pole(622);
sag('n0', 202, 33, 624, 33, 26); sag('n0', 210, 36, 632, 35, 34); sag('n0', 0, 40, 196, 33, 12); sag('n0', 0, 52, 200, 34, 9); sag('n0', 632, 34, 680, 40, 3); L('n0', 206, 60, 226, 96); L('n0', 622, 66, 606, 100);
// 猫。塀の上で寝ている
T(['.k....k....', '.kk..kk....', '.kkkkkk.kk.', 'kkkkkkkkkkk', 'kkkkkkkkkkk', '.kkkkkkkkkk'], { k: 'n0' }, 614, 191);
// 地面
R('n2', 0, G, W, 18); for (let x = 0, k = 0; x < W; k++) { const w = 18 + hash(k, 3) * 12 | 0; if (hash(k, 4) > .6) R('n3', x, G + 1, w, 16); R('n1', x + w, G + 1, 1, 16); x += w + 1; } R('n1', 0, G + 8, W, 1); R('n4', 0, G + 17, W, 1); wear({ n4: 'n3' }, 0, G + 17, W, 1, .5, 3); R('n3', 0, G + 18, W, 3); R('n0', 0, G + 21, W, 1);
R('n1', 0, G + 22, W, H - G - 22); for (let y = G + 23, r = 0; y < H; r++) { const h = 5 + (r >> 1); for (let x = -(r % 2) * 9, k = 0; x < W; k++) { const w = 15 + r * 2 + hash(k, r, 5) * 9 | 0, b = hash(k, r, 6); R(b > .8 ? 'n3' : b > .32 ? 'n2' : b < .08 ? 'p2' : 'n1', x, y, w - 1, h - 1); if (b > .5) R(b > .8 ? 'n4' : 'n3', x + 1, y, w - 4, 1); x += w; } y += h; }
wear({ n2: 'g0' }, 0, G, W, H - G, .1, 99, 7, 2);
for (const [x, y, w] of [[120, 280, 34], [428, 286, 44], [566, 277, 26]]) for (let j = -3; j <= 3; j++) for (let i = -w / 2; i < w / 2; i++) if ((i / (w / 2)) ** 2 + (j / 3.4) ** 2 < 1) set(x + i, y + j, j < -1 ? 'c1' : (i + j * 5) % 11 < 3 ? 'c3' : 'c2');
const save = (n, zoom) => { const rgba = new Uint8ClampedArray(cw * ch * 4); px.forEach((v, i) => { if (v) { const h = PAL[NAMES[v]]; rgba.set([0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)).concat(255), i * 4); } }); png.write(out(n), { w: cw, h: ch, rgba }); if (process.argv[2]) png.write(`${process.argv[2]}/${n}`, { w: cw, h: ch, rgba }, zoom, [22, 26, 46]); };
save('town.png', 3);

// ==== 屋台 ==== 右向き。車輪のコマ4つ。のれんの字は render.js が裏返さずに置く
sheet(84 * 4, 72);
for (let f = 0; f < 4; f++) { const o = f * 84, x = (v) => o + v, FY = 66;
  L('e3', x(54), 47, x(82), 43, 1); L('e2', x(54), 48, x(82), 44, 1); R('e4', x(81), 41, 2, 4);
  R('n0', x(7), 14, 3, 34); R('e2', x(8), 14, 2, 33); R('n0', x(53), 14, 3, 34); R('e2', x(53), 14, 2, 33);
  R('e0', x(10), 20, 43, 18); R('e1', x(11), 30, 41, 7); for (let k = 0; k < 5; k++) { R(k % 2 ? 'w1' : 'w2', x(13 + k * 6), 31, 4, 4); R('r2', x(13 + k * 6), 32, 4, 1); } R('n5', x(44), 24, 7, 12); R('n4', x(46), 24, 5, 12); R('n5', x(43), 23, 9, 2);
  R('n0', x(4), 37, 53, 20); R('e2', x(5), 40, 51, 15); R('e4', x(3), 37, 55, 2); R('e3', x(3), 39, 55, 1); for (const k of [6, 22, 38]) { R('e1', x(k), 42, 15, 12); R('e3', x(k + 1), 43, 13, 1); R('e2', x(k + 1), 44, 13, 9); R('a3', x(k + 6), 47, 3, 1); }
  for (let i = 0; i < 61; i++) { const y = 11 - Math.round(9 * Math.sin((i + 4) / 68 * Math.PI)); R('n0', x(i), y, 1, 17 - y); R(i % 7 === 0 ? 'r1' : 'r2', x(i), y + 1, 1, 15 - y); set(x(i), y + 1, 'r3'); if (i % 7 && i > 8 && i < 30) set(x(i), y + 2, 'r3'); } R('e3', x(0), 14, 61, 2); R('e4', x(0), 14, 61, 1);
  R('n0', x(11), 17, 42, 1); for (let k = 0; k < 4; k++) { R('c2', x(11 + k * 10.4 | 0), 17, 10, 12); R('c3', x(11 + k * 10.4 | 0), 17, 10, 1); R('c1', x(20 + k * 10.4 | 0), 18, 1, 11); }
  const W2 = (cx) => { D('n0', cx, 57, 10); D('e3', cx, 57, 9, 7); D('e2', cx, 57, 7, 6); D('n1', cx, 57, 6); for (let k = 0; k < 4; k++) { const a = (k / 4 + f / 16) * Math.PI; L('e3', cx - 6 * Math.cos(a), 57 - 6 * Math.sin(a), cx + 6 * Math.cos(a), 57 + 6 * Math.sin(a)); } D('e4', cx, 57, 1); D('a1', cx, 57, 0); }; W2(x(20)); W2(x(42));
  R('n0', x(58), 16, 1, 5); R('n0', x(54), 20, 9, 16); R('r3', x(55), 22, 7, 12); R('a3', x(56), 22, 5, 12); R('a4', x(57), 23, 3, 10); R('r3', x(55), 25, 7, 1); R('r3', x(55), 30, 7, 1); R('e1', x(56), 20, 5, 2); R('e1', x(56), 34, 5, 2); }
save('cart.png', 5);
