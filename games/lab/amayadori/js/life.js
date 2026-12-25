// 背景の小さな動き。背景の絵そのものは替えず、焼いた絵のドットを1〜2ドットずらす・回す・段を変えるだけで描く。
// 動きを減らす設定のときは呼ばれない(main.js)。t は秒、c はカメラの左端。
import { H, shift } from './gfx.js?v=1225p';
const TAU = Math.PI * 2, { sin, cos, round, floor, abs, max, min, hypot } = Math, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16), bay = (x, y) => B[(y & 3) * 4 + (x & 3)];
const hash = (n) => { const v = sin(n * 127.1 + 11.7) * 43758.5453; return v - floor(v); };

export function createLife({ scr, names, art }) {
  const M = (s) => new Set(s.split(' ').map((n) => names.indexOf(n))), matOf = (v) => v ? ((v - 1) / 5) | 0 : -1, idx = (n, l) => 1 + names.indexOf(n) * 5 + l, memo = new Map();
  const seen = (c, x, w) => x + w > c && x < c + scr.w, get = (key, f) => { let v = memo.get(key); if (!v) memo.set(key, v = f()); return v; };

  /** 範囲のドットを横へずらす。mats があれば、その素材だけを動かし、空いた所は同じ行のとなりの色で埋める */
  function warp(s, key, c, [x0, y0, w, h], mats, dx) {
    if (!seen(c, x0, w)) return;
    const q = get(key, () => { const src = new Uint8Array(w * h), on = new Uint8Array(w * h), bg = new Uint8Array(w * h), set = mats && M(mats);
      for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) { const i = y * w + x, v = src[i] = s.d[(y + y0) * s.w + x + x0]; on[i] = v && (!set || set.has(matOf(v))) ? 1 : 0; }
        for (let x = 0; x < w; x++) for (let k = 1; k < w && !bg[y * w + x]; k++) { if (x - k >= 0 && !on[y * w + x - k]) bg[y * w + x] = src[y * w + x - k]; else if (x + k < w && !on[y * w + x + k]) bg[y * w + x] = src[y * w + x + k]; } }
      return { src, on, bg }; });
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = round(dx(x, y, h)); if (!d) continue; const i = y * w + x, f = x - d; if (f < 0 || f >= w) continue; const j = y * w + f; if (q.on[j]) scr.px(x + x0 - c, y + y0, q.src[j]); else if (q.on[i] && q.bg[i]) scr.px(x + x0 - c, y + y0, q.bg[i]); }
  }
  /** 上でつるした物 / 下から生えた物。amp は先の振れ幅 */
  const hang = (s, k, c, box, mats, t, amp, sp = 1.3, wave = 0.05) => warp(s, k, c, box, mats, (x, y, h) => amp * (y / h) * (0.75 * sin(t * sp + x * wave) + 0.4 * sin(t * sp * 2.3 + 1 + x * wave)));
  const grow = (s, k, c, box, mats, t, amp, sp = 1.1) => warp(s, k, c, box, mats, (x, y, h) => amp * (1 - y / h) * (0.75 * sin(t * sp + box[0]) + 0.4 * sin(t * sp * 2.1 + box[0])));
  /** ぬれた路面の映り込み。行ごとに左右へゆれる */
  const ripple = (s, k, c, box, mats, t) => warp(s, k, c, box, mats, (x, y) => 1.25 * sin(t * 2.6 + y * 0.9 + box[0]) * (0.6 + 0.4 * sin(t * 0.7 + y * 0.3)));
  /** 羽根を回す */
  function spin(s, c, cx, cy, r, a) {
    if (!seen(c, cx - r, r * 2)) return; const C = cos(-a), S = sin(-a);
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { if (x * x + y * y > r * r + 1) continue; const v = s.d[round(cy + x * S + y * C) * s.w + round(cx + x * C - y * S)]; if (v) scr.px(floor(cx + x) - c, floor(cy + y), v); }
  }
  /** 範囲のうち、素材と条件に合うドットの段を変える */
  function tone(s, c, [x0, y0, w, h], mats, f) {
    if (!seen(c, x0, w)) return; const set = get('m:' + mats, () => M(mats));
    for (let y = y0; y < y0 + h; y++) for (let x = max(x0, c); x < min(x0 + w, c + scr.w); x++) { const v = s.d[y * s.w + x]; if (v && set.has(matOf(v))) { const n = f(x, y, (v - 1) % 5); if (n) scr.up(x - c, y, n); } }
  }
  /** 湯気・煙。粒の位置は時刻だけで決まる */
  function steam(c, x0, y0, t, { n = 5, rise = 26, life = 3, wide = 3, r = 1, seed = 0, lean = 0, ink = 0 } = {}) {
    if (!seen(c, x0 - 20, 40)) return;
    for (let i = 0; i < n; i++) { const q = t / life + i / n + seed * 0.37, p = q % 1, id = floor(q) * 7 + i + seed * 31, x = x0 + (hash(id) - 0.5) * wide + sin(t * 1.4 + i * 2 + p * 4) * (0.6 + p * 2.2) + lean * p, y = y0 - p * rise, R = r * (0.6 + p * 1.3);
      for (let j = -Math.ceil(R); j <= Math.ceil(R); j++) for (let k = -Math.ceil(R); k <= Math.ceil(R); k++) { if (k * k + j * j > R * R + 0.4) continue; const X = round(x) + k, Y = round(y) + j; if (bay(X, Y) < (p < 0.12 ? 1 - p * 8 : p * 1.15 - 0.15)) continue; if (ink) scr.px(X - c, Y, ink); else scr.up(X - c, Y, 1); } }
  }
  /** 窓を走る雨すじ */
  function streaks(s, c, [x0, y0, w, h], mats, t, n = 9) {
    if (!seen(c, x0, w)) return; const set = get('m:' + mats, () => M(mats));
    for (let i = 0; i < n; i++) { const sp = 26 + hash(i) * 40, l = 4 + floor(hash(i + 9) * 6), run = h + l + 20, q = (t * sp + hash(i + 3) * run), lap = floor(q / run), x = x0 + floor(hash(i * 5 + lap) * w), y = y0 + (q % run) - l; for (let k = 0; k < l; k++) { const Y = floor(y + k); if (Y < y0 || Y >= y0 + h) continue; if (set.has(matOf(s.d[Y * s.w + x]))) scr.up(x - c, Y, 1); } }
  }
  /** 遠くの窓あかりが、ときどき消えて、またつく */
  function windows(s, key, c, [x0, y0, w, h], mats, t) {
    if (!seen(c, x0, w)) return; const L = get(key, () => { const set = M(mats), out = []; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (set.has(matOf(s.d[y * s.w + x]))) out.push([x, y]); return out; });
    const off = idx('night', 1); for (const [x, y] of L) { const k = floor(x / 5) * 13 + floor(y / 5) * 7, q = t / (9 + hash(k) * 14) + hash(k + 2) * 5; if (hash(floor(q) * 3 + k) < 0.3) scr.px(x - c, y, off); }
  }
  /** 看板の輪のネオンを、暗い切れ目が回る */
  const ring = (s, c, cx, cy, r, t) => tone(s, c, [cx - r, cy - r, r * 2 + 1, r * 2 + 1], 'neon', (x, y, l) => { if (l < 2) return 0; const a = ((Math.atan2(y - cy, x - cx) / TAU + 1.25 - t * 0.22) % 1 + 1) % 1; return a < 0.1 ? 1 : a > 0.8 ? -1 : 0; });
  /** 通りすぎる車のあかり。路面と壁の下をなめていく */
  function car(c, w, t, every, top) {
    const q = t % every, dir = floor(t / every) % 2 ? -1 : 1, run = 3.4; if (q > run) return; const p = q / run, x = dir > 0 ? -160 + p * (w + 320) : w + 160 - p * (w + 320);
    for (let y = top; y < H; y++) for (let i = 0; i < scr.w; i++) { const d = (i + c - x) * dir, floorY = y >= 172, k = floorY ? (d > 0 ? 1.35 - d / 140 : 1.35 + d / 18) - abs(y - 194) / 50 : 0.85 - abs(d - 60) / 80 - (172 - y) / 130; if (k > 0 && bay(i + c, y) < k) scr.up(i, y, floorY && k > 0.85 ? 2 : 1); }
    if (dir > 0 ? x > -40 : x < w + 40) for (const o of [0, 7]) for (let j = 0; j < 14; j++) if ((j + floor(t * 9)) % 3) for (let k = -1; k <= 1; k++) scr.px(x - dir * (18 + o) + k + round(sin(j + t * 7)) - c, 196 + j, idx('rust', 3));   // 走り去る尾灯の映り込み
  }
  /** 壁の時計の秒針 */
  const second = (c, cx, cy, r, m) => { const a = floor(Date.now() / 1000) % 60 / 60 * TAU - TAU / 4; for (let k = 0; k <= r; k++) scr.px(cx + cos(a) * k - c + 0.5, cy + sin(a) * k + 0.5, idx(m, 2)); };
  /** 灯りの下をただよう、ほこり */
  const motes = (c, x0, y0, w, h, t, n) => { for (let i = 0; i < n; i++) { const y = y0 + ((hash(i + x0) * h + t * (1.5 + hash(i + 4) * 2)) % h), k = (y - y0) / h, x = x0 + (hash(i + 8) - 0.5) * w * (0.35 + 0.65 * k) + sin(t * 0.5 + i * 2) * 5; if (sin(t * 0.9 + i * 1.9) > -0.2) scr.up(x - c, y, 1); } };
  let rub = 0;   // 服のそばを歩いたときのゆれ

  const DRAW = {
    shop(s, c, t, o) {
      grow(s, 'shop.pl', c, [720, 120, 70, 42], 'plant', t, 1.9); hang(s, 'shop.ch', c, [951, 73, 4, 9], 'brass', t, 1.4, 2);
      hang(s, 'shop.n1', c, [525, 60, 9, 11], null, t, 0.9, 1.7); hang(s, 'shop.n2', c, [544, 86, 9, 9], null, t, 1, 1.5); hang(s, 'shop.n3', c, [526, 75, 11, 7], null, t + 2, 0.8, 1.9);
      if (o.neon) ring(s, c, 354, 30, 12, t); second(c, 543, 35, 5, 'rust');
      if (t % 3 < 1.5) tone(s, c, [252, 19, 2, 1], 'plant', () => -2);   // エアコンの表示灯
      { const g = sin(t * 1.3) + 0.5 * sin(t * 3.1); tone(s, c, [694, 116, 40, 9], 'vu', (x, y, l) => g > 0.7 && l > 1 ? 1 : 0); }   // 真空管の明滅
      for (const [x, y] of [[398, 34], [470, 34], [642, 30], [790, 34]]) motes(c, x, y, 90, 126, t, 9); if (o.lamp) motes(c, 934, 78, 60, 88, t, 7);
    },
    street(s, c, t, o) {
      windows(s, 'st.w1', c, [150, 18, 90, 50], 'teal neon lamp', t); windows(s, 'st.w2', c, [355, 18, 26, 25], 'lamp', t); windows(s, 'st.w3', c, [534, 60, 14, 28], 'lamp teal', t);
      tone(s, c, [246, 28, 10, 30], 'neon', (x, y, l) => l > 1 && floor((y - 30) / 6) === floor(t * 2.5) % 6 ? 2 : 0); tone(s, c, [432, 14, 22, 8], 'teal', (x) => floor((x - 432) / 7) === floor(t * 1.4) % 4 ? 1 : 0);   // 遠くの看板
      grow(s, 'st.tr', c, [345, 60, 26, 45], 'plant', t, 2.2, 0.9); grow(s, 'st.p0', c, [110, 150, 24, 11], 'plant', t, 1.5); grow(s, 'st.p1', c, [519, 144, 27, 20], 'plant', t, 1.7); grow(s, 'st.p2', c, [557, 149, 28, 16], 'plant', t, 1.5); grow(s, 'st.p3', c, [684, 148, 28, 15], 'plant', t, 1.5); grow(s, 'st.p4', c, [936, 148, 24, 15], 'plant', t, 1.5);
      hang(s, 'st.fr', c, [368, 87, 152, 5], null, t, 1.4, 1.8, 0.11); hang(s, 'st.rk', c, [495, 122, 23, 36], 'rust ash olive denim sand brick navy', t, 1.8, 1.2, 0.12); hang(s, 'st.sg', c, [894, 104, 15, 8], 'paper rust brick', t, 1.1, 1.6, 0);
      spin(s, c, 430.5, 28.5, 4, t * 7); spin(s, c, 552, 142.5, 6, t * 8); spin(s, c, 942.5, 48.5, 4, t * 6);
      if (o.neon) ring(s, c, 756, 34, 19, t);
      { const v = [0, 1, 0, 0, -1, 1, 0, 1][floor(t * 3) % 8] + (hash(floor(t * 0.4)) > 0.7 ? 1 : 0); tone(s, c, [101, 9, 10, 30], 'brass', () => v > 0 ? 1 : v); }   // 二階のテレビのあかり
      { const p = (t % 23) / 5; if (p < 1) { const x = 936 - p * 40; tone(s, c, [906, 10, 24, 31], 'brass', (X, Y) => abs(X - x) < (Y < 25 ? 3 : 6) && Y > 18 ? -2 : 0); } }   // レコード屋の二階を人が横切る
      for (const [i, b] of [[64, 180, 12, 20], [178, 176, 60, 30], [400, 176, 72, 26], [590, 176, 18, 38], [736, 180, 40, 34], [860, 176, 14, 30]].entries()) ripple(s, 'st.r' + i, c, b, 'lamp teal neon paper', t);
      for (let i = 0; i < 12; i++) { const p = (t * (1.7 + hash(i) * 0.8) + hash(i + 5)) % 1, y = 48 + p * 122, x = 601 + (hash(i + 1 + floor(t * 1.7) * 3) - 0.5) * (18 + p * 62) - p * 8; for (let k = 0; k < 5; k++) scr.up(x - c, y + k, 1); }   // 街灯の中の雨
      for (let i = 0; i < 5; i++) { const q = t * 0.55 + i * 0.37, p = (q % 1) * 1.9 - 0.9, x = 736 + i * 45 + floor(hash(i + floor(q)) * 6); if (p < 0) { scr.up(x - c, 75, p > -0.4 ? 3 : 2); } else { const y = 76 + p * p * 98; if (y < 172) { scr.up(x - c, y, 3); scr.up(x - c, y - 1, 2); } } }   // ひさしのしずく
      car(c, s.w, t + 14, 27, 128);
    },
    furugi(s, c, t, o, dt) {
      const near = o.me.moving && o.me.x > 52 && o.me.x < 215; rub += ((near ? 1 : 0) - rub) * min(1, dt * (near ? 6 : 1.2));
      warp(s, 'fu.rk', c, [63, 79, 144, 67], null, (x, y) => { const e = min(1, x / 5, (143 - x) / 5), d = (x + 63 - o.me.x) / 24; return e * (y / 67) * (0.75 * sin(t * 1.1 + x * 0.16) + 2.6 * rub * Math.exp(-d * d) * sin(t * 6 + x * 0.1)); });
      hang(s, 'fu.cu', c, [252, 67, 24, 46], 'burg', t, 1.5, 0.9, 0.12); hang(s, 'fu.bu', c, [143, 11, 15, 46], 'lamp brass black', t, 1.7, 1.5, 0); hang(s, 'fu.sg', c, [17, 62, 18, 9], 'paper rust', t, 0.8, 1.2, 0);
      streaks(s, c, [10, 53, 30, 53], 'night', t, 10); second(c, 373, 69, 6, 'rust');
      { const b = (t * 1.6) % 1; for (const x of [364, 384]) if (b < 0.35) for (let a = 0; a < 16; a++) scr.up(x + cos(a / 16 * TAU) * 3 - c, 138 + sin(a / 16 * TAU) * 3, 2); for (let i = 0; i < 7; i++) if (sin(t * 5 + i * 2.1) + sin(t * 3.3 + i) > 0.2) scr.up(370 + i - c, 138, 2); }   // ラジカセ
      motes(c, 150, 58, 110, 116, t, 13); motes(c, 432, 66, 60, 62, t, 6);
    },
    sangai(s, c, t, o, dt) {
      const near = o.me.moving && o.me.x > 130 && o.me.x < 285; rub += ((near ? 1 : 0) - rub) * min(1, dt * (near ? 6 : 1.2));
      warp(s, 'sa.rk', c, [140, 84, 134, 38], 'plant paper brick rust cream black navy neon burg ash metal tee must hairB scarf', (x, y) => { const e = min(1, x / 4, (133 - x) / 4), d = (x + 140 - o.me.x) / 22; return e * (y / 38) * (0.5 * sin(t * 0.9 + floor(x / 32) * 1.7) + 2.2 * rub * Math.exp(-d * d) * sin(t * 5.5 + floor(x / 32))); });
      streaks(s, c, [60, 40, 70, 76], 'night navy dark black', t, 14); windows(s, 'sa.w', c, [60, 58, 70, 46], 'lamp brass must vu', t);
      tone(s, c, [83, 60, 5, 24], 'neon', (x, y, l) => l > 1 ? (floor((y - 60) / 6) === floor(t * 2) % 4 ? 1 : -1) : 0);   // 窓の外の看板
      { const q = t % 11, off = q < 0.7 && floor(q * 13) % 2 === 0; if (off) tone(s, c, [180, 26, 46, 44], 'neon teal', (x, y, l) => l > 1 ? -2 : 0); else tone(s, c, [184, 54, 40, 16], 'teal', (x, y) => floor(x / 7) % 5 === floor(t * 2.5) % 5 ? 1 : -1); }   // 傘のネオンと、しずく
      motes(c, 210, 24, 120, 140, t, 8); motes(c, 332, 24, 90, 130, t, 6);
    },
    gai(s, c, t, o) {
      windows(s, 'ga.w', c, [20, 20, 13, 90], 'lamp teal neon', t); tone(s, c, [25, 117, 9, 11], 'neon teal', () => sin(t * 2.2) > 0.3 ? -1 : 0);
      hang(s, 'ga.no', c, [118, 102, 78, 21], null, t, 2.1, 1.4, 0.07); hang(s, 'ga.la', c, [92, 104, 20, 31], 'rust black lamp brass', t, 1.8, 1.2, 0); hang(s, 'ga.sm', c, [200, 102, 40, 11], 'rust black', t, 1.2, 1.7, 0.09); hang(s, 'ga.st', c, [56, 108, 30, 19], 'cream paper dark', t, 1.7, 2, 0.16); hang(s, 'ga.ta', c, [404, 84, 11, 24], 'paper neon', t, 0.9, 2.4, 0);
      grow(s, 'ga.p0', c, [32, 150, 24, 15], 'plant', t, 1.6); grow(s, 'ga.pa', c, [840, 118, 50, 36], 'plant', t, 1.9, 0.9); grow(s, 'ga.f1', c, [700, 101, 27, 34], 'plant neon paper lamp', t, 1); grow(s, 'ga.f2', c, [728, 101, 27, 34], 'plant neon paper lamp', t + 1, 1);
      { const p = (t % 17) / 8; if (p < 1) { const x = 58 + p * 72, y = 50 + round(abs(sin(t * 5))); tone(s, c, [65, 38, 56, 33], 'cream', (X, Y) => hypot(X - x, Y - y) < 4.5 || (Y > y + 4 && abs(X - x) < min(8, 3 + (Y - y - 4))) ? -1 : 0); } }   // 障子に映る人
      { const k = floor(t * 7), bulb = (x, y, l) => l === 1 || l === 4 ? ((floor((x + y) / 5) + k) % 3 ? 0 : l === 4 ? -3 : 3) : 0; for (const b of [[606, 59, 118, 4], [606, 87, 118, 4], [607, 63, 4, 24], [718, 60, 7, 28]]) tone(s, c, b, 'lamp', bulb); const run = (x, y, l) => floor(y / 7) % 4 === floor(t * 5) % 4 ? 0 : -(l > 3 ? 2 : 1); tone(s, c, [631, 104, 8, 58], 'lamp', run); tone(s, c, [692, 104, 7, 58], 'lamp', run); }   // 電球が追いかける
      { const q = floor(t * 2) % 14, on = (i) => q < 5 ? i <= q : q < 8 || q === 9 || q > 10, L = [9, 23, 37, 51, 65, 80]; for (let i = 0; i < 5; i++) if (!on(i)) tone(s, c, [761, L[i], 10, L[i + 1] - L[i]], 'neon', (x, y, l) => l > 1 ? -3 : l ? -1 : 0); }   // HOTEL の字が上からつく
      { const L = 272, h = (t * 70) % (L + 50); const run = (d) => { const k = h - d; return k > 0 && k < 26 ? (k < 8 ? 1 : -1) : 0; }; tone(s, c, [776, 0, 6, 84], 'neon', (x, y) => run(y)); tone(s, c, [778, 84, 180, 6], 'neon', (x) => run(x - 778 + 84)); }   // 管を走る光
      tone(s, c, [446, 108, 34, 58], 'teal', (x, y) => { const k = ((y - t * 34) % 29 + 29) % 29; return k < 6 ? 1 : 0; }); if (t % 1.2 < 0.5) tone(s, c, [477, 75, 11, 10], 'teal', () => -2);
      spin(s, c, 310, 33, 4, t * 7); spin(s, c, 743, 40.5, 4, t * 8);
      for (const [i, b] of [[94, 176, 80, 12], [446, 174, 46, 27], [606, 176, 104, 26], [762, 176, 14, 32], [892, 175, 58, 22], [360, 174, 56, 20]].entries()) ripple(s, 'ga.r' + i, c, b, 'lamp teal neon stock rust', t);
      steam(c, 601, 186, t, { n: 11, rise: 62, life: 4.2, wide: 14, r: 2.2, seed: 1, lean: 8 }); steam(c, 229, 100, t, { n: 7, rise: 34, life: 3, wide: 8, r: 1.8, seed: 2, lean: 12 });
      car(c, s.w, t + 9, 24, 132);
    },
    izakaya(s, c, t) {
      spin(s, c, 169.5, 74.5, 11, t * 5); warp(s, 'iz.s1', c, [66, 32, 54, 26], null, (x, y) => (y / 26) * min(1, (53 - x) / 3) * 1.5 * sin(t * 3 + floor(x / 6) * 1.3)); warp(s, 'iz.s2', c, [126, 32, 72, 26], null, (x, y) => (y / 26) * min(1, (71 - x) / 3) * 2 * sin(t * 3.6 + floor(x / 6) * 1.1));   // 扇風機と、あおられる短冊
      hang(s, 'iz.no', c, [388, 66, 30, 30], 'burg sand', t, 1.7, 1.3, 0.09); hang(s, 'iz.co', c, [68, 104, 20, 34], 'sand', t, 1, 1.1, 0); hang(s, 'iz.pu', c, [170, 97, 5, 9], null, t, 1.2, 2.2, 0);
      streaks(s, c, [5, 52, 41, 94], 'night navy', t, 16); { const g = sin(t * 1.1) + sin(t * 2.7); tone(s, c, [28, 54, 18, 56], 'rust lamp brass', (x, y, l) => g > 0.9 && l > 1 ? 1 : g < -1 ? -1 : 0); }
      tone(s, c, [250, 116, 44, 5], 'rust lamp brass', (x) => { const k = hash(floor(x / 3) + floor(t * 7) * 17); return k > 0.65 ? 1 : k < 0.3 ? -1 : 0; }); tone(s, c, [340, 120, 26, 3], 'teal', (x) => hash(x + floor(t * 9) * 13) < 0.35 ? -2 : 0);   // 炭と、こんろの火
      for (let i = 0; i < 3; i++) steam(c, 258 + i * 13, 113, t, { n: 5, rise: 30, life: 2.4, wide: 8, r: 1.4, seed: i + 3 }); steam(c, 352, 98, t, { n: 7, rise: 40, life: 3.2, wide: 14, r: 1.9, seed: 7 });
      { const p = t % 4.2; if (p < 1.8 && floor(p / 0.3) % 2 === 0) { const x0 = 350, y0 = 64, w = 6, h = 7, buf = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) buf.push(s.d[(y + y0) * s.w + x + x0]); for (let y = 0; y < 2; y++) for (let x = 0; x < w; x++) scr.px(x + x0 - c, y + y0, s.d[(y + y0 - 2) * s.w + x + x0 + 6]); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (matOf(buf[y * w + x]) === names.indexOf('paper')) scr.px(x + x0 - c, y + y0 + 2, buf[y * w + x]); } }   // 招き猫が手をふる
      tv(c, t);
    },
    club(s, c, t) {
      hang(s, 'cl.cu', c, [476, 40, 109, 62], 'burg', t, 1.3, 0.8, 0.06); streaks(s, c, [16, 67, 17, 26], 'night', t, 5); tone(s, c, [8, 96, 34, 74], 'teal', (x, y) => ((y - t * 22) % 37 + 37) % 37 < 5 ? 1 : 0);
      ball(s, c, t); specks(s, c, t);
      const b = floor(t * 2.07); [[349, 42, 12, 50, 'teal'], [374, 42, 13, 51, 'neon burg scarf'], [427, 42, 12, 50, 'teal']].forEach(([x, y, w, h, m], i) => { const on = (b + i) % 3 === 0; tone(s, c, [x, y, w, h], m, (X, Y) => on ? 1 : ((Y - t * 30) % 23 + 23) % 23 < 4 ? 1 : 0); });   // 光の筋
      for (const [x, a] of [[493, 3.5], [563, 3.5]]) for (const o of [0, Math.PI]) for (let r = 4; r < 10; r++) scr.up(x + cos(t * a + o) * r - c, 124.5 + sin(t * a + o) * r * 0.42, 2);   // 盤
      for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) if (i / 9 < 0.35 + 0.6 * max(0, 1 - ((t * 2.07 + r * 0.2) % 1) * 1.3)) scr.px(516 + i * 2 - c, 127 + r * 2, idx(i > 7 ? 'rust' : i > 5 ? 'lamp' : 'plant', 3));   // 音の目盛り
      steam(c, 341, 147, t, { n: 6, rise: 40, life: 3.6, wide: 1, r: 0.8, seed: 5 });
      for (let y = 150; y < 206; y++) for (let i = 0; i < scr.w; i++) { const X = i + c; if (X < 320 || X > 470) continue; const k = sin(X * 0.045 + t * 0.5 + sin(y * 0.12) * 1.2) + sin(X * 0.021 - t * 0.33 + y * 0.06) - abs(y - 178) / 22 - 0.35 - max(0, abs(X - 395) - 40) / 32; if (k > 0 && bay(X, y) < k * 0.5) scr.up(i, y, 1); }   // 床をはう煙
    },
    home(s, c, t, o) {
      const k = o.lampOn ? 'hm.' : 'ho.'; hang(s, k + 'cl', c, [12, 36, 18, 90], 'knit', t, 1.5, 0.8, 0.1); hang(s, k + 'cr', c, [104, 36, 32, 90], 'knit', t + 1, 1.8, 0.8, 0.08); hang(s, k + 'sh', c, [254, 35, 26, 34], 'ash black', t, 1, 0.9, 0); hang(s, k + 'co', c, [239, 31, 5, 17], 'paper cream', t, 1.6, 1.4, 0); hang(s, k + 'to', c, [323, 134, 11, 22], 'tee rust', t, 0.9, 1.1, 0); hang(s, k + 'ca', c, [290, 82, 23, 13], null, t, 0.8, 1.6, 0);
      spin(s, c, 375.5, 57.5, 11, t * (o.me.face === 'smoke' ? 9 : 3.2));
      if (o.lampOn) { steam(c, 226, 145, t, { n: 5, rise: 17, life: 2.8, wide: 3, r: 0.7, seed: 4, ink: idx('cream', 3) }); motes(c, 243, 78, 110, 64, t, 11); }
      { const p = (t % 3.4) / 0.42, x = 343; if (p < 1) { const y = 115 + p * p * 8; scr.up(x - c, y, 2); scr.up(x - c, y - 1, 1); } else if (p < 1.5) { scr.up(x - 1 - c, 123, 1); scr.up(x + 1 - c, 123, 1); } }   // 蛇口のしずく
      if (o.beat !== null) { const a = t * 3; for (const x of [300, 307]) { scr.px(x + round(cos(a)) - c, 149 + round(sin(a)), idx('metal', 4)); scr.px(x - round(cos(a)) - c, 149 - round(sin(a)), idx('black', 1)); } if (o.beat % 1 < 0.35) for (const x of [295, 312]) for (let i = 0; i < 24; i++) scr.up(x + cos(i / 24 * TAU) * 5 - c, 166 + sin(i / 24 * TAU) * 5, 2); }   // ラジカセ
    },
  };
  /** 居酒屋のテレビ: 天気の図、夜の道、野球の3本を切り替える */
  function tv(c, t) {
    const X = 437, Y = 25, w = 27, h = 23; if (!seen(c, X, w)) return; const q = t % 21, n = floor(q / 7), u = q % 7, P = (x, y, m, l) => { if (x >= 0 && x < w && y >= 0 && y < h) scr.px(X + x - c, Y + y, idx(m, l)); };
    if (n === 1) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = y - 9; if (d < 0) P(x, y, 'night', y < 5 ? 1 : 2); else { const half = 1 + d * 0.95, e = abs(x - 13); if (e < half) { const z = 9 / (d + 1) + u * 3; P(x, y, e < 0.6 + d * 0.05 && z % 1 < 0.5 ? 'paper' : 'stock', e < 0.6 + d * 0.05 && z % 1 < 0.5 ? 4 : 1); } else P(x, y, 'navy', (floor(9 / (d + 1) * 2 + u * 6) & 1) ? 1 : 2); } }
    if (n === 1) for (let i = 0; i < 4; i++) { const p = (u * 0.7 + i / 4) % 1, z = p * p; for (const g of [-1, 1]) { P(round(13 + g * (2 + z * 14)), round(9 - z * 8), 'lamp', 3); if (p > 0.6) P(round(13 + g * (2 + z * 14)), round(10 - z * 8), 'lamp', 3); } }
    if (n === 2) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) P(x, y, y < 6 ? 'navy' : 'plant', y < 6 ? 1 + ((x * 7 + y * 3) % 5 === 0 ? 2 : 0) : 1 + ((x + y) >> 2 & 1)); for (let y = 12; y < h; y++) for (let x = 0; x < w; x++) if (abs(x - 13) + abs(y - 17) * 1.6 < 8) P(x, y, 'sand', 2); for (const [x, y] of [[13, 16], [5, 11], [21, 11]]) { P(x, y, 'cream', 4); P(x, y + 1, 'paper', 4); P(x, y + 2, 'navy', 3); } const p = (u % 2.4) / 1.1; if (p < 1) P(round(13 + p * 10), round(15 - sin(p * 3) * 11), 'paper', 4); }
    if (n === 0) for (let k = 0; k < 11; k++) { const a = t * 1.5, x = 6 + cos(a) * k, y = 7 + sin(a) * k; if (x >= 0 && x < w && y >= 0 && y < h) scr.up(X + x - c, Y + y, 1); }   // 雨雲のレーダー
    const L = floor(t * 14) % (h + 8); if (L < h) for (let x = 0; x < w; x++) scr.up(X + x - c, Y + L, 1); if (u < 0.12) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) scr.up(X + x - c, Y + y, 2);
  }
  /** 鏡の玉。球のますめを回す */
  function ball(s, c, t) {
    const cx = 393.5, cy = 45.5, R = 10.8; if (!seen(c, cx - R, R * 2)) return;
    for (let y = -11; y <= 11; y++) for (let x = -11; x <= 11; x++) { const e = R * R - x * x - y * y; if (e < 0) continue; const z = Math.sqrt(e), u = floor((Math.atan2(x, z) + t * 0.55) / 0.27), v = floor(Math.asin(y / R) / 0.25), k = (x * 0.45 - y * 0.6 + z * 0.65) / R, g = hash(u * 3.1 + v * 17.7), hot = hash(floor(t * 3) * 5 + u + v * 9) > 0.965; scr.px(cx + x - c, cy + y, hot ? idx('paper', 4) : idx('metal', max(0, min(4, round(k * 2.4 + g * 1.7 - 0.3))))); }
  }
  /** 壁に焼いてある光の粒を消して、玉の回転に合わせて流す */
  function specks(s, c, t) {
    const L = get('cl.sp', () => { const W = s.w, set = names.indexOf('metal'), on = (x, y) => { const v = s.d[y * W + x]; return matOf(v) === set && (v - 1) % 5 >= 2; }, out = [];
      for (let y = 30; y < 170; y++) for (let x = 262; x < 620; x++) { if (!on(x, y) || !on(x + 1, y) || x > 380 && x < 407 && y < 58) continue; let n = 0; for (let j = -2; j <= 3; j++) for (let k = -2; k <= 3; k++) if (matOf(s.d[(y + j) * W + x + k]) === set) n++; if (n <= 4 && !out.some((p) => abs(p[0] - x) < 3 && abs(p[1] - y) < 3)) out.push([x, y, s.d[y * W + x - 3]]); } return out; });
    for (const [x, y, bg] of L) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) if (matOf(s.d[(y + j) * s.w + x + k]) === names.indexOf('metal')) scr.px(x + k - c, y + j, bg);
    for (let i = 0; i < 46; i++) { const a = hash(i) * TAU + t * 0.28, r = 40 + hash(i + 50) * 230, x = 393 + sin(a) * r, y = 26 + hash(i + 20) * 142 + cos(a) * 9; if (x < 262 || x > 620 || cos(a) < -0.55) continue; const w = r > 150 ? 2 : 1; for (let k = 0; k <= w; k++) { scr.up(x + k - c, y, 3); scr.up(x + k - c, y + 1, 1); } }
  }

  /** 三階の服屋の小さな画面: 板で坂をすべる人 */
  function screen(c, t) {
    const X = 421, Y = 121, w = 18, h = 12; if (!seen(c, X, w)) return; const P = (x, y, m, l) => { x = round(x); y = round(y); if (x >= 0 && x < w && y >= 0 && y < h) scr.px(X + x - c, Y + y, idx(m, l)); };
    const gy = (x) => 9 + 1.6 * sin((x + t * 9) * 0.22), hop = max(0, sin(t * 1.9)) * 3; for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) P(x, y, y > gy(x) ? 'must' : 'denim', y > gy(x) ? 2 : 4);
    for (let i = 0; i < 3; i++) P(((i * 8 - t * 3) % 24 + 24) % 24 - 3, 2 + i % 2, 'paper', 4);
    const y = gy(7) - 1 - hop; for (let k = -2; k <= 2; k++) P(7 + k, y, 'black', 1); P(6, y - 1, 'navy', 1); P(8, y - 1, 'navy', 1); P(7, y - 2, 'rust', 3); P(7, y - 3, 'rust', 3); P(6 + (hop > 1), y - 3, 'rust', 3); P(7, y - 4, 'skinA', 3);
  }

  return {
    screen,
    /** レコード屋の窓の外(背景より先に描く): 傘をさした人が通る。車のあかりがよぎる */
    behind(P, c, t) {
      if (P !== 'shop' || !seen(c, 28, 292)) return; const E = 21, q = (t + 12) % E, dir = floor((t + 12) / E) % 2 ? -1 : 1;
      if (q < 9) { const x = round(dir > 0 ? -50 + q * 46 : 370 - q * 46), n = 48 + floor(q * 46 / 46 * 8) % 8, map = get('sil', () => Uint8Array.from({ length: 256 }, (_, v) => v ? idx('black', min(2, ((v - 1) % 5) >> 1)) : 0)), clip = { l: 28, r: 322 };
        const sx = (n % 8) * 72, sy = (n >> 3) * 104; for (let j = 0; j < 104; j++) for (let i = 0; i < 72; i++) { const X = x + i - 36; if (X < clip.l || X > clip.r) continue; const s = art.clerk, f = dir < 0 ? 71 - i : i, v = s.d[(sy + j) * s.w + sx + f]; if (v) scr.px(X - c, 58 + j, map[v]); } }
      const p = (t + 4) % 26; if (p < 1.6) { const x = 380 - p * 300; for (let y = 60; y < 144; y++) for (let i = 0; i < scr.w; i++) { const X = i + c; if (X < 28 || X > 322) continue; const k = 0.75 - hypot(X - x, (y - 122) * 1.5) / 80; if (k > 0 && bay(X, y) < k) scr.up(i, y, 1); } }
    },
    /** 背景の絵のすぐあとに描く */
    draw(P, s, c, t, o, dt) { DRAW[P]?.(s, c, t, o, dt); },
  };
}
