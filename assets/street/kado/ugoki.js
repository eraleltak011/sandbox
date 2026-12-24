'use strict';
// 分かれ道の動く所。海、けむり、観覧車、のれんと日よけ、灯り、窓の人影、通りの人。毎秒12枚、street.js の1マスにそのまま描く。
// 使い方は 動かし方.md。動きを減らす設定では何もせず、止まった絵のまま。
const KadoUgoki = (() => {
  const NIGHT = [.36, .40, .52], H = 378, CW = 80, CH = 64;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, S = Math.sin, TAU = Math.PI * 2;
  const hash = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
  const pack = (r, g, b) => (0xff000000 | (b > 255 ? 255 : b) << 16 | (g > 255 ? 255 : g) << 8 | (r > 255 ? 255 : r)) >>> 0;
  const wind = t => S(t * .11) * .5 + S(t * .047 + 1) * .35 + S(t * .23 + 2) * .15;      // 風は町に1つ

  let art = null, front = null, sea = null, W = 1344;
  async function load(dir, tail = '') {
    const names = ['ato_day', 'ato_glow', 'mae', 'kago', 'hito'];
    const all = await Promise.all(names.map(n => new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ng(new Error(n)); i.src = dir + 'ugoki_' + n + '.webp' + tail; })));
    const get = {}; all.forEach((im, k) => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); get[names[k]] = { w: im.width, h: im.height, d: x.getImageData(0, 0, im.width, im.height).data }; });
    art = get; W = art.ato_day.w; front = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) front[i] = art.mae.d[i * 4 + 3] > 127 ? 1 : 0;
  }
  // 止まった絵から、人と観覧車を抜く。3枚の絵（day, night, glow）を直に書きかえるので、1回だけ呼ぶ
  function put(day, night, glow) {
    const a = art.ato_day.d, g = art.ato_glow.d;
    for (let p = 0; p < a.length; p += 4) {
      if (a[p + 3] < 128) continue;
      if (a[p] > 250 && a[p + 1] < 5 && a[p + 2] > 250) { day[p + 3] = night[p + 3] = 0; glow[p] = glow[p + 1] = glow[p + 2] = 0; continue; }
      for (let k = 0; k < 3; k++) { day[p + k] = a[p + k]; night[p + k] = a[p + k] * NIGHT[k]; glow[p + k] = g[p + k]; }
      day[p + 3] = night[p + 3] = glow[p + 3] = 255;
    }
    sea = new Uint8Array(W * H);
    for (const [x0, x1] of [[0, 187], [280, 293], [868, 912], [957, W]]) for (let y = 250; y < 274; y++) for (let x = x0; x < x1; x++) { const i = y * W + x, p = i * 4; if (day[p + 3] > 127 && !front[i] && day[p + 2] > day[p] + 34 && day[p + 1] > day[p] + 10) sea[i] = 1; }
  }

  // 影を落とす灯り: [x, y, 広がり, つく側]
  const LIGHTS = [[485, 300, 44, 'left'], [607, 310, 34, 'left'], [768, 310, 46, 'right'], [958, 350, 46, 'right'], [527, 318, 40, 'left']];
  const WHO = ['nagi', 'kasa', 'toki', 'towa', 'kage', 'kama'], FOOT = { nagi: [40, 61], kasa: [39, 60], toki: [34, 61], towa: [32, 60], kage: [30, 60], kama: [37, 61] }, STRIDE = { toki: 40, towa: 24, kage: 32, kama: 32 };

  // o: { buf, street, vw, vh, camX, camY, T, n, w, level(id), sun:{x}, face:[r,g,b] }
  function draw(o) {
    if (!sea) return;
    const { buf, street, vw, vh, camX, camY, T, n, w } = o, L = { left: o.level('left'), right: o.level('right') };
    const tone = [0, 1, 2].map(i => (1 + (NIGHT[i] - 1) * n) * [1 + .056 * w, 1 - .104 * w, 1 - .2 * w][i]);
    const at = (wx, wy) => { const x = wx - camX, y = wy - camY; return x < 0 || x >= vw || y < 0 || y >= vh ? -1 : y * vw + x; };
    const blend = (i, c, k) => { const v = buf[i]; buf[i] = pack((v & 255) + (c[0] - (v & 255)) * k, (v >> 8 & 255) + (c[1] - (v >> 8 & 255)) * k, (v >> 16 & 255) + (c[2] - (v >> 16 & 255)) * k); };
    const mul = (v, k) => pack((v & 255) * k, (v >> 8 & 255) * k, (v >> 16 & 255) * k);
    const dot = (wx, wy, r, g, b, ok, e = 1) => { const i = at(wx, wy); if (i >= 0 && ok(i, wx, wy)) buf[i] = pack(r * tone[0] * e, g * tone[1] * e, b * tone[2] * e); };
    const inSky = i => !street[i], notFront = (i, x, y) => !front[y * W + x];
    const gust = wind(T);

    // 海: 行ごとに、別々の速さで寄せては返す。遠い行ほど小さい。光の粒は太陽と月の下に集まる
    for (let wy = Math.max(250, camY); wy < Math.min(274, camY + vh); wy++) {
      const u = (wy - 250) / 16, dx = Math.round(S(T * (.05 + u * .02) + wy * 1.7) * (1 + u * 3));
      for (let x = 0; x < vw; x++) {
        const wx = x + camX, q = wy * W + wx; if (!sea[q]) continue;
        const i = (wy - camY) * vw + x, from = wx + dx, src = x + dx; if (src >= 0 && src < vw && from >= 0 && from < W && sea[wy * W + from]) buf[i] = street[(wy - camY) * vw + src];
        const near = 1 - Math.abs(x - o.sun.x) / (14 + (wy - 250) * 4), h = hash((wx >> 1) + (T >> 3), wy * 7 + (T >> 2));
        if (h < near * .45) buf[i] = pack(...o.face); else if (h > .982) { const v = buf[i]; buf[i] = pack((v & 255) + 34, (v >> 8 & 255) + 38, (v >> 16 & 255) + 40); }
      }
    }
    // 灯台: 夜だけ、6秒で1周。光がこちらを向くと、灯の部屋が強く光る
    if (n > .4) {
      const a = T / 72 * TAU, c = Math.cos(a), k = (n - .4) / .6, len = 230 * c, half = Math.abs(c);
      if (half > .12) for (let s = 6; s < Math.abs(len); s++) { const wx = 100 + Math.sign(c) * s, r = 1.5 + s * .07; for (let j = -r | 0; j <= r; j++) { const i = at(wx, 191 + j); if (i >= 0 && !street[i] && BAYER[(191 + j & 3) * 4 + (wx & 3)] < (1 - s / Math.abs(len)) * .8 * k) blend(i, [255, 236, 180], .26); } }
      const flash = .45 + .55 * Math.max(0, S(a)) ** 6; for (let y = 188; y < 195; y++) for (let x = 96; x < 105; x++) { const i = at(x, y); if (i >= 0) blend(i, [255, 240, 190], flash * k); }
    }
    // 銭湯の煙突のけむり。空にだけ描くので、屋根の後ろを流れて見える
    const ash = [0, 1, 2].map(i => ([236, 240, 244][i] * (1 - w) + [255, 214, 186][i] * w) * (1 - n) + [96, 108, 146][i] * n);
    const puff = (px, py, r, thin, c, k, ok) => { for (let y = -r | 0; y <= r; y++) for (let x = -r | 0; x <= r; x++) { if (x * x + y * y > r * r) continue; const wx = Math.floor(px + x), wy = Math.floor(py + y), i = at(wx, wy); if (i >= 0 && ok(i, wx, wy) && BAYER[(wy & 3) * 4 + (wx & 3)] < thin * (1 - (x * x + y * y) / (r * r) * .5)) blend(i, c, k); } };
    for (let j = 0; j < 9; j++) { const a = (T * .0075 + j / 9) % 1; puff(444 + a ** 1.5 * (46 + gust * 8) + S(a * 7 + j) * 3, 123 - a * 66, 2.5 + a * 10, (1 - a) * .85, ash, .6, inSky); }
    // 観覧車: かごはいつも下を向く。1周80秒。屋根と手すりの後ろへ回りこむ
    const turn = T / 960 * TAU, hub = [938, 101], R = 21, K = art.kago, ends = [0, 1, 2, 3, 4, 5].map(j => { const a = turn - Math.PI / 2 + j * TAU / 6; return [hub[0] + Math.cos(a) * R, hub[1] + S(a) * R]; });
    const rod = (x0, y0, x1, y1, c) => { const m = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))); for (let j = 0; j <= m; j++) dot(Math.round(x0 + (x1 - x0) * j / m), Math.round(y0 + (y1 - y0) * j / m), ...c, inSky); };
    ends.forEach((e, j) => { const f = ends[(j + 1) % 6]; rod(e[0], e[1], f[0], f[1], [122, 84, 62]); rod(...hub, e[0], e[1], [104, 72, 66]); });
    ends.forEach((e, j) => { const s = [0, 2, 4, 1, 3, 2][j], x0 = Math.round(e[0]) - 8, y0 = Math.round(e[1]) - 2; for (let y = 0; y < 17; y++) for (let x = 0; x < 17; x++) { const p = (y * K.w + s * 17 + x) * 4; if (K.d[p + 3] < 128) continue; const lamp = y > 3 && y < 8 ? L.right * n * 1.5 : 0; dot(x0 + x, y0 + y, K.d[p], K.d[p + 1], K.d[p + 2], inSky, 1 + lamp); } });
    // 布: 裾が風の順に少しずつ上がり、ひだの明るい所が流れる
    for (const [x0, y0, x1, y1, lift, len] of [[392, 256, 439, 273, 2.4, 15], [459, 306, 519, 319, 2.4, 14], [828, 137, 926, 186, 0, 26]])
      for (let wx = x0; wx < x1; wx++) {
        const f = S((wx - x0) / len * TAU - T * .22), up = lift ? Math.round(clamp(f * .8 + gust, 0, 1) * lift) : 0;
        for (let wy = y0; wy < y1; wy++) {
          const i = at(wx, wy); if (i < 0) continue; const h = y1 - y0, u = (wy - y0) / h;
          if (!lift) { const v = street[i]; if (v && (v >> 16 & 255) > (v & 255) * 1.35) buf[i] = mul(v, 1 + .13 * u * S((wx - x0 + (wy - y0) * .4) / len * TAU - T * .16) * (.5 + Math.abs(gust))); continue; }
          if (y0 > 300 !== !!front[wy * W + wx]) continue;                                  // 屋台ののれんは手前の絵、銭湯は奥の絵
          const from = wy < y1 - up ? y0 + Math.floor((wy - y0) * h / (h - up)) : y1, q = at(wx, from); if (q >= 0) buf[i] = mul(street[q], wy < y1 - up ? 1 + .2 * u * f : 1);
        }
      }
    // 日よけの裾
    for (const [x0, x1, ya, yb] of [[437, 526, 256, 258], [711, 839, 258, 260]]) for (let wx = x0; wx < x1; wx++) { if (S((wx - x0) / 17 * TAU - T * .2) + gust < .75) continue; for (let wy = ya; wy < yb; wy++) { const i = at(wx, wy), q = at(wx, wy + 1); if (i >= 0 && q >= 0 && !front[wy * W + wx]) buf[i] = street[q]; } }
    // 屋台のちょうちん、街灯のまたたき
    const near = (cx, cy, r, k) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y); if (d > r) continue; const i = at(cx + x, cy + y); if (i >= 0 && buf[i]) buf[i] = mul(buf[i], 1 + k * (1 - d / r)); } };
    if (L.left > .2) near(527, 316, 16, (S(T * .9) * .4 + S(T * .37 + 1) * .6) * .16 * L.left);
    const out = T % 340; if (L.right > .2 && (out === 3 || out === 5 || out === 6)) near(934, 208, 9, -.6);
    // もどりやの2階: ときどき人影が横切る
    if (L.right > .3) { const q = T % 620 - 60, cx = q < 0 ? -99 : 716 + q * .55; if (cx < 840) for (const [x0, x1, y0, y1] of [[726, 750, 204, 232], [767, 790, 205, 231], [805, 825, 206, 230]]) for (let wx = x0; wx < x1; wx++) for (let wy = y0 + 2; wy < y1 - 1; wy++) { const d = wx - cx, body = wy > y0 + 15 ? Math.abs(d) < 7 : Math.hypot(d, wy - y0 - 10) < 4.6; const i = at(wx, wy); if (body && i >= 0) { const v = buf[i]; if ((v & 255) + (v >> 8 & 255) > 230) buf[i] = mul(v, .55); } } }
    // くまのまばたき
    if (T % 51 < 2) for (const x of [321, 322, 327, 328]) { const i = at(x, 329); if (i >= 0) buf[i] = pack(36 * tone[0] + 10, 24 * tone[1] + 8, 20 * tone[2] + 8); }

    // 人: 立っている2人は息をして、まばたく。ときどき、だれかが道を横切る
    const M = art.hito, person = (name, col, x, y, flip, shade) => {
      const [fx, fy] = FOOT[name], r = WHO.indexOf(name) * CH, X0 = x - (flip ? CW - 1 - fx : fx), Y0 = y - fy;
      if (X0 > camX + vw || X0 + CW < camX) return;
      if (shade) for (let j = -4; j <= 4; j++) for (let i = -17; i <= 17; i++) if ((i / 17) ** 2 + (j / 4) ** 2 <= 1) { const q = at(x + 3 + i, y + j); if (q >= 0 && notFront(q, x + 3 + i, y + j)) buf[q] = mul(buf[q], .62); }
      let k = 0; for (const [lx, ly, lr, side] of LIGHTS) k += Math.exp(-Math.hypot(x - lx, (y - 20 - ly) * 1.1) / lr) * L[side] * .9; k = Math.min(1, k) * (.45 + .55 * n);
      for (let v = 0; v < CH; v++) for (let u = 0; u < CW; u++) { const p = ((r + v) * M.w + col * CW + (flip ? CW - 1 - u : u)) * 4; if (M.d[p + 3] < 128) continue; const wx = X0 + u, wy = Y0 + v, i = wx < 0 || wx >= W || wy >= H ? -1 : at(wx, wy); if (i < 0 || !notFront(i, wx, wy)) continue; buf[i] = pack(M.d[p] * (tone[0] + .72 * k), M.d[p + 1] * (tone[1] + .47 * k), M.d[p + 2] * (tone[2] + .21 * k)); }
    };
    person('kasa', [0, 1, 2, 1][(T / 7 | 0) % 4], 842, 350, true, false);
    person('nagi', (T % 58 < 2) ? 3 : [0, 1, 2, 1][(T / 5 | 0) % 4], 736, 356, false, false);
    const names = ['toki', 'towa', 'kage', 'kama'], TRIP = 660, t = T + 215, k = t / TRIP | 0, who = names[k % 4], back = (k >> 1) & 1, way = (t % TRIP) * STRIDE[who] / 8, x = Math.round(back ? W + 40 - way : way - 40);
    if (x > -60 && x < W + 60) person(who, 4 + t % 8, x, 361, !!back, true);
    // そば鍋の湯気。いちばん手前
    for (let j = 0; j < 5; j++) { const a = (T * .035 + j / 5) % 1; puff(473 + S(a * 6 + j) * 3, 329 - a * 13, 1.5 + a * 2, (1 - a) * .8, [255, 255 - 29 * n, 255 - 75 * n], .42, (i, x, y) => y > 319); }
  }
  return { load, put, draw };
})();
if (typeof module !== 'undefined') module.exports = KadoUgoki;
