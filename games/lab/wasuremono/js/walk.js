// 歩ける所と道順。画風の倉庫の地図（soko/js/map.js の walkable）と同じ計算で、描画の部分を持たない
const inside = (L, x, y) => { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) { const [a, b] = L[i], [d, e] = L[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const STEP = 4, FOOT = [6, 2];
/** 歩ける所。m は { w, h, solid, open, props:[{block}] }。足もとの幅のぶん、かべから離す */
export function walkable(m) {
  const { w, h } = m, hard = new Uint8Array(w * h), put = (shape, v) => { const r = Array.isArray(shape), L = r ? null : shape.poly, xs = r ? [shape[0], shape[0] + shape[2]] : L.map((p) => p[0]), ys = r ? [shape[1], shape[1] + shape[3]] : L.map((p) => p[1]); for (let y = Math.max(0, Math.floor(Math.min(...ys))); y < Math.min(h, Math.max(...ys)); y++) for (let x = Math.max(0, Math.floor(Math.min(...xs))); x < Math.min(w, Math.max(...xs)); x++) if (r || inside(L, x + .5, y + .5)) hard[y * w + x] = v; };
  for (const q of m.solid ?? []) put(q, 1); for (const q of m.open ?? []) put(q, 0); for (const p of m.props) for (const q of p.block) put(q, 1);
  const free = (x, y) => { x = Math.round(x); y = Math.round(y); if (x < FOOT[0] || y < 4 || x >= w - FOOT[0] || y >= h - 2) return false; for (const dx of [-FOOT[0], 0, FOOT[0]]) for (const dy of [-FOOT[1], 0, FOOT[1] - 1]) if (hard[(y + dy) * w + x + dx]) return false; return true; };
  const W = Math.floor(w / STEP), H = Math.floor(h / STEP), ok = new Uint8Array(W * H), at = (n) => [n % W * STEP + 2, Math.floor(n / W) * STEP + 2]; for (let n = 0; n < W * H; n++) ok[n] = free(...at(n)) ? 1 : 0;
  const cell = (x, y) => { let best = -1, d = 1e9; for (let r = 0; r < 3 && best < 0; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const a = Math.floor(x / STEP) + i, b = Math.floor(y / STEP) + j; if (a < 0 || b < 0 || a >= W || b >= H || !ok[b * W + a]) continue; const [u, v] = at(b * W + a), q = Math.hypot(u - x, v - y); if (q < d) { d = q; best = b * W + a; } } return best; };
  /** 行ける所すべてまでの距離と、来た向き */
  const flood = (x, y) => { const s = cell(x, y), from = new Int32Array(W * H).fill(-1); if (s < 0) return from; from[s] = s; let Q = [s]; while (Q.length) { const N = []; for (const n of Q) { const a = n % W, b = (n - a) / W; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const c = a + i, d = b + j, k = d * W + c; if (c < 0 || d < 0 || c >= W || d >= H || !ok[k] || from[k] >= 0) continue; if (i && j && !(ok[b * W + c] && ok[d * W + a])) continue; from[k] = n; N.push(k); } } Q = N; } return from; };
  const clear = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2); for (let i = 0; i <= n; i++) if (!free(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true; };
  /** 道順（曲がり角の点）。行けない所を指したら、いちばん近い行ける所まで */
  const route = (x, y, tx, ty) => { const from = flood(x, y); let best = -1, d = 1e9; for (let n = 0; n < from.length; n++) if (from[n] >= 0) { const [u, v] = at(n), q = Math.hypot(u - tx, v - ty); if (q < d) { d = q; best = n; } } if (best < 0) return []; const L = [at(best)]; for (let n = best; from[n] !== n; n = from[n]) L.unshift(at(from[n])); if (free(tx, ty) && d < STEP * 1.5) L.push([tx, ty]); const out = []; let p = [x, y], i = 0; while (i < L.length) { let j = i; for (let k = L.length - 1; k > i; k--) if (clear(p, L[k])) { j = k; break; } out.push(p = L[j]); i = j + 1; } return out; };
  const reach = (x, y) => { const f = flood(x, y); return (u, v) => { const c = cell(u, v); return c >= 0 && f[c] >= 0; }; };
  return { free, route, reach, hard };
}
