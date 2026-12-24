// 町の空気: 湯気、火のゆらぎ、灯り、水面の光、落ち葉、虫。時刻 t だけで決まるので、同じ t なら同じ絵になる
// 決まり: 動く物は必ず絵の中の何かに結びつける。風は全部で1つ。1つの波だけで動かさない。1ドット単位で置き、なめらかにしない
const rnd = (i, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
/** 町じゅうで同じ風。-1〜1 */
export const wind = (t) => Math.sin(t * 0.31) * 0.6 + Math.sin(t * 0.83 + 1) * 0.4;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** 重ねる四角の一覧 [x, y, w, h, 色]。under は人や物より下、over は上 */
export function air(a, t) {
  const under = [], over = [], w = wind(t), slow = Math.floor(t * 7) / 7;
  (a.water ?? []).forEach((q, m) => { const [x, y, W, H] = q.rect, n = Math.round(W * H / (q.every ?? 420)); for (let i = 0; i < n; i++) { const k = i + m * 97, on = Math.sin(slow * (0.9 + rnd(k, 1)) + rnd(k, 2) * 6.3) + 0.4 * Math.sin(slow * 2.3 + k); if (on < 0.55) continue; const L = 2 + Math.round(on * 3 + rnd(k, 3) * 4), X = Math.round(x + rnd(k, 4) * (W - L) + Math.sin(slow * 0.4 + k) * 2), Y = Math.round(y + rnd(k, 5) * (H - 1)); if (X < x || X + L > x + W || (q.dry ?? []).some(([c, d, e, f]) => X < c + e && X + L > c && Y >= d && Y < d + f)) continue; under.push([X, Y, L, 1, on > 1.05 ? q.color[1] : q.color[0]]); } });
  (a.glow ?? []).forEach((q, m) => { const f = 0.5 + 0.3 * Math.sin(t * (q.fire ? 7.3 : 1.1) + m * 2) * Math.sin(t * (q.fire ? 13.1 : 0.47) + 1 + m), r = q.r + (q.fire ? f * 2 : f), [x, y] = q.at; for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) { const d = Math.hypot(i, j * 1.15) / r, X = x + i, Y = y + j; if (d < 1 && d > 0.42 && (1 - d) * 0.6 * (0.7 + f * 0.6) > (BAYER[(Y & 3) * 4 + (X & 3)] + 0.5) / 16) over.push([X, Y, 1, 1, q.color]); } });
  (a.steam ?? []).forEach((q, m) => { const n = q.n ?? 5; for (let i = 0; i < n; i++) { const life = q.life ?? 3.2, u = ((t / life + i / n + rnd(i, m) * 0.12) % 1 + 1) % 1, h = q.h ?? 26, X = q.at[0] + (rnd(i, m + 3) - 0.5) * (q.w ?? 6) + w * 9 * u ** 1.4 + Math.sin(t * 1.3 + i * 2.1) * 2 * u, Y = q.at[1] - u * h, s = u < 0.15 ? 1 : u < 0.6 ? 3 : 2; if (u > 0.92) continue; for (let j = 0; j < s; j++) for (let k = 0; k < s; k++) if (u < 0.35 || (Math.round(X) + k + Math.round(Y) + j) % 2 === 0) over.push([Math.round(X) + k, Math.round(Y) + j, 1, 1, q.color]); } });
  (a.leaves ?? []).forEach((q, m) => { const [x, y, W, H] = q.rect; for (let i = 0; i < (q.n ?? 3); i++) { const life = 7 + rnd(i, m) * 4, u = ((t / life + rnd(i, m + 1)) % 1.6 + 1.6) % 1.6; if (u >= 1) continue; const X = x + rnd(i, m + 2 + Math.floor(t / life / 1.6 + rnd(i, m + 1) / 1.6)) * W + w * 12 * u + Math.sin(t * 2.1 + i * 3) * 4, Y = y + u * H; over.push([Math.round(X), Math.round(Y), Math.sin(t * 2.1 + i * 3) > 0 ? 2 : 1, 1, q.color]); } });
  (a.bugs ?? []).forEach((q, m) => { for (let i = 0; i < (q.n ?? 2); i++) { const k = i + m * 5; if (Math.sin(t * 1.4 + k * 3) < -0.2) continue; over.push([Math.round(q.at[0] + Math.cos(t * (1.1 + rnd(k)) + k) * (q.r ?? 9) + 3 * Math.sin(t * 2.3 + k)), Math.round(q.at[1] + Math.sin(t * (1.7 + rnd(k, 1)) + k) * (q.r ?? 9) * 0.55), 1, 1, q.color]); } });
  return { under, over };
}
/** 置いた物の小さな上下（舟など）。なければ 0 */
export const bob = (a, name, t) => { const q = a?.bob?.[name]; return q ? Math.round(q * (Math.sin(t * 0.9) * 0.6 + Math.sin(t * 0.37 + 1) * 0.6)) : 0; };
