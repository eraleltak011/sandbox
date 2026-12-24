// 機械の遊び手。決まりを調べる sim.test.mjs と、題の画面の見本に使う
import { radius, distance, busy, canBlow, noise } from './sim.js'; import { R_MIN, R_MAX, X_MIN, X_MAX } from './town.js';
export const hungry = (s) => s.homes.filter((h) => h.state === 'hungry');
// 目標（立つ所 x と、響かせる距離 r）へ動いて吹く。err は指のずれ（秒）
export const doing = (s, m, plan, err = 0) => {
  if (s.hold !== null) return { blow: s.hold < m.need };
  if (!canBlow(s) || (busy(s))) return {};
  const p = plan(s, m); if (!p) return {};
  if (Math.abs(p.x - s.cart.x) > 2) return { move: p.x > s.cart.x ? 1 : -1 };
  if (Math.abs(s.cart.v) > 3) return {};
  m.need = Math.max(0.02, (p.r - R_MIN) / (R_MAX - R_MIN) * 1.7 + (Math.sin(s.time * 77) * err)); return { blow: true };
};
export const spots = (s, sure = false) => { const z = noise(s), from0 = s.cart.x, inTime = (x, r) => !!z?.left && !sure && z.left > Math.abs(x - from0) / 58 + (r - R_MIN) / (R_MAX - R_MIN) * 1.7 + r / 210 + .5; const out = [], from = s.cart.x; for (let x = X_MIN; x <= X_MAX; x += 4) { const L = s.homes.map((h) => ({ h, d: distance(s, h, x) })), mask = inTime(x, R_MAX), wall = mask ? R_MAX + 1 : Math.min(R_MAX + 1, ...L.filter((q) => ['sleep', 'home', 'out'].includes(q.h.state)).map((q) => q.d)); const got = L.filter((q) => q.h.state === 'hungry' && q.d < wall - 3 && q.d <= R_MAX - 1); if (got.length) { const far = Math.max(...got.map((q) => q.d)); out.push({ x, r: Math.min((far + wall) / 2, far + 9), n: got.length, got: got.map((q) => q.h), gap: wall - far, go: Math.abs(x - from), left: Math.min(...got.map((q) => q.h.wait - q.h.t)), high: far }); } } return out; };
// 先を読む人: その人たちが寝たあと、残りの人にまだ届くか
export const later = (s, fed) => { const S = s.homes.filter((h) => h.state === 'sleep' || h.state === 'home' || h.state === 'out' || fed.includes(h)), L = s.homes.filter((h) => ['hungry', 'awake'].includes(h.state) && !fed.includes(h)); let n = 0; for (const h of L) for (let x = X_MIN; x <= X_MAX; x += 8) { const d = distance(s, h, x); if (d <= R_MAX - 2 && S.every((q) => distance(s, q, x) > d + 5)) { n++; break; } } return n - L.length; };
export const pick = (L, f) => L.sort((a, b) => f(b) - f(a))[0];
/** いま呼ぶと、あとで届かなくなる人が増えるなら、待てるあいだは待つ */
const choose = (s, m) => {
  const L = spots(s), z = noise(s), base = later(s, []), score = (p) => p.n * 40 + (p.after - base) * 400 - p.go - p.left * 1.2 + Math.min(p.gap, 16) * 3; for (const p of L) p.after = later(s, p.got);
  const p = pick(L, score), patience = Math.min(99, ...hungry(s).map((h) => h.wait - h.t));
  // 汽車や鐘が近いなら、寝ている人に囲まれた窓へ先に寄っておく
  if (z && (!p || z.left) && hungry(s).length) { const from = s.cart.x, T = []; for (let x = X_MIN; x <= X_MAX; x += 6) { const got = hungry(s).map((h) => distance(s, h, x)).filter((d) => d < R_MAX - 4); if (got.length) T.push({ x, n: got.length, r: Math.max(...got) + 4, go: Math.abs(x - from) }); } const q = pick(T, (v) => v.n * 90 - v.go); if (q && (!p || q.n > p.n)) { const land = (q.r - R_MIN) / (R_MAX - R_MIN) * 1.7 + q.r / 210; if (q.go > 3) return q; if (z.left > land + .3 || (z.till > 0 && z.till < land - .9)) return q; if (!p) return null; } }
  return p && p.after < base && patience > 14 ? null : p;
};
const far = (s, m, err) => doing(s, m, () => { if (s.time < m.next || !hungry(s).length) return null; const p = choose(s, m); m.next = p ? 0 : s.time + .3; return p; }, err);
export const ahead = (err = 0) => (s, m) => far(s, m, err);
export const nearest = (s, m) => doing(s, m, () => { if (!hungry(s).length) return null; return pick(spots(s), (p) => -p.go - (p.n > 1 ? 1e3 : 0)); });
