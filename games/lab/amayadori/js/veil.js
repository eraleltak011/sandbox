// 背景だけを少し沈め、灯りをにじませ、影に網をかける。人と猫はそのまま、主人公には黒いふち。
// scr.t[i] は、そのドットをだれが描いたか(0 背景 / 1 ほかの人と猫 / 2 主人公)
const DIM = { club: 1.3, street: 1.05, gai: 1.1 };   // もとから暗い場面は弱めにかける
const MATTE = { rainco: 0, must: 0, tee: 0, paper: 0.35, cream: 0.5 };   // 紙や服は、明るくても光らせない
const BLOOM = 0.9, HATCH = 0.42, EDGE = 0xff140c08, FAR = 9, NEAR = 3;
const cl = (v) => Math.max(0, Math.min(1, v)), lum = (r, g, b) => r * 0.3 + g * 0.59 + b * 0.11;
const glow = (r, g, b) => Math.max(cl((lum(r, g, b) - 150) / 70), r > b + 55 ? cl((r - 130) / 70) : 0);
const R = new Uint8Array(256), G = new Uint8Array(256), B = new Uint8Array(256), gr = new Int32Array(256), gg = new Int32Array(256), gb = new Int32Array(256);
let sr, sg, sb, matte;

/** 色の表(256色)から、背景の色と、にじむ光の強さを作る。曲で色が変わる間も毎回作り直す */
function tables(lut, place) {
  let a = 0; for (let i = 1; i < 236; i++) a += lum(lut[i] & 255, (lut[i] >> 8) & 255, (lut[i] >> 16) & 255);
  const d = (DIM[place] ?? 1) * Math.max(1, Math.min(1.3, 82 * 235 / a));   // 暗い曲のときは弱めにかける
  for (let i = 0; i < 256; i++) {
    const r = lut[i] & 255, g = (lut[i] >> 8) & 255, b = (lut[i] >> 16) & 255, y = lum(r, g, b), k = Math.min(1, (0.76 + 0.24 * glow(r, g, b)) * d);
    R[i] = Math.max(0, y + (r - y) * 0.95) * k; G[i] = Math.max(0, y + (g - y) * 0.95) * k; B[i] = Math.max(0, y + (b - y) * 0.95) * k;
    const l = glow(R[i], G[i], B[i]) * matte[i] * 16; gr[i] = R[i] * l; gg[i] = G[i] * l; gb[i] = B[i] * l;
  }
}
export function veil(scr, lut, pal, place, cam) {
  const { f, t, o, w, h } = scr, W = w + 1;
  if (!matte) { matte = new Float32Array(256).fill(1); for (const n in MATTE) { const k = pal.names.indexOf(n); if (k >= 0) matte.fill(MATTE[n], 1 + k * 5, 6 + k * 5); } }
  if (sr?.length !== W * (h + 1)) [sr, sg, sb] = [0, 0, 0].map(() => new Int32Array(W * (h + 1)));
  tables(lut, place);
  for (let y = 0, i = 0; y < h; y++) { let a = 0, b = 0, c = 0, p = (y + 1) * W; for (let x = 0; x < w; x++, i++) { if (!t[i]) { const v = f[i]; a += gr[v]; b += gg[v]; c += gb[v]; } p++; sr[p] = sr[p - W] + a; sg[p] = sg[p - W] + b; sb[p] = sb[p - W] + c; } }
  const kf = BLOOM / 16 / (2 * FAR + 1) ** 2, kn = BLOOM / 16 / (2 * NEAR + 1) ** 2;
  for (let y = 0, i = 0; y < h; y++) {
    const a0 = Math.max(0, y - FAR) * W, a1 = Math.min(h, y + FAR + 1) * W, b0 = Math.max(0, y - NEAR) * W, b1 = Math.min(h, y + NEAR + 1) * W;
    for (let x = 0; x < w; x++, i++) {
      const v = f[i]; if (t[i]) { o[i] = lut[v]; continue; }
      const l = Math.max(0, x - FAR), r = Math.min(w, x + FAR + 1), m = Math.max(0, x - NEAR), n = Math.min(w, x + NEAR + 1);
      const p = a1 + r, q = a0 + r, s = a1 + l, u = a0 + l, P = b1 + n, Q = b0 + n, S = b1 + m, U = b0 + m;
      let cr = R[v] + (sr[p] - sr[q] - sr[s] + sr[u]) * kf * 0.5 + (sr[P] - sr[Q] - sr[S] + sr[U]) * kn * 0.3;
      let cg = G[v] + (sg[p] - sg[q] - sg[s] + sg[u]) * kf * 0.42 + (sg[P] - sg[Q] - sg[S] + sg[U]) * kn * 0.26;
      let cb = B[v] + (sb[p] - sb[q] - sb[s] + sb[u]) * kf * 0.4 + (sb[P] - sb[Q] - sb[S] + sb[U]) * kn * 0.25;
      if (cr > 255) cr = 255; if (cg > 255) cg = 255; if (cb > 255) cb = 255;
      if ((x + cam + y) & 1) { const k = 1 - HATCH * (1 - 0.75 * Math.min(1, lum(cr, cg, cb) / 150)); cr *= k; cg *= k; cb *= k; }   // 影ほど濃く、灯りは避ける
      o[i] = 0xff000000 | (cb << 16) | (cg << 8) | cr;
    }
  }
  for (let y = 1; y < h - 1; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) if (t[i] !== 2 && (t[i - 1] === 2 || t[i + 1] === 2 || t[i - w] === 2 || t[i + w] === 2)) o[i] = EDGE;
  scr.g.putImageData(scr.im, 0, 0);
}
