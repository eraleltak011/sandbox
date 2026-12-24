// node --test games/lab/yonaki/sim.test.mjs   いろいろな遊び方を機械にさせて、決まりの抜け道を探す
import nodeTest from 'node:test'; import assert from 'node:assert/strict';
import { NIGHTS, create, step, radius, distance, within, busy, canBlow } from './js/sim.js'; import { R_MIN, R_MAX, X_MIN, X_MAX } from './js/town.js';
const DT = 1 / 60, test = process.argv[1]?.endsWith('sim.test.mjs') ? nodeTest : () => {};   // tools/shot.mjs からも機械の遊び方だけ借りる
export function play(n, bot, log) { const s = create(n), mem = {}; for (let i = 0; i < 60 * 400 && !s.over; i++) { step(s, bot(s, mem), DT); if (log) for (const e of s.events) log(s, e); s.events.length = 0; } return s; }
const hungry = (s) => s.homes.filter((h) => h.state === 'hungry');
// 目標（立つ所 x と、響かせる距離 r）へ動いて吹く。err は指のずれ（秒）
const doing = (s, m, plan, err = 0) => {
  if (s.hold !== null) return { blow: s.hold < m.need };
  if (!canBlow(s) || (busy(s))) return {};
  const p = plan(s, m); if (!p) return {};
  if (Math.abs(p.x - s.cart.x) > 2) return { move: p.x > s.cart.x ? 1 : -1 };
  if (Math.abs(s.cart.v) > 3) return {};
  m.need = Math.max(0.02, (p.r - R_MIN) / (R_MAX - R_MIN) * 1.7 + (Math.sin(s.time * 77) * err)); return { blow: true };
};
const spots = (s) => { const out = [], from = s.cart.x; for (let x = X_MIN; x <= X_MAX; x += 4) { const L = s.homes.map((h) => ({ h, d: distance(s, h, x) })), wall = Math.min(R_MAX + 1, ...L.filter((q) => ['sleep', 'home', 'out'].includes(q.h.state)).map((q) => q.d)); const got = L.filter((q) => q.h.state === 'hungry' && q.d < wall - 3 && q.d <= R_MAX - 1); if (got.length) { const far = Math.max(...got.map((q) => q.d)); out.push({ x, r: Math.min((far + wall) / 2, far + 9), n: got.length, got: got.map((q) => q.h), gap: wall - far, go: Math.abs(x - from), left: Math.min(...got.map((q) => q.h.wait - q.h.t)), high: far }); } } return out; };
// 先を読む人: その人たちが寝たあと、残りの人にまだ届くか
const later = (s, fed) => { const S = s.homes.filter((h) => h.state === 'sleep' || h.state === 'home' || h.state === 'out' || fed.includes(h)), L = s.homes.filter((h) => ['hungry', 'awake'].includes(h.state) && !fed.includes(h)); let n = 0; for (const h of L) for (let x = X_MIN; x <= X_MAX; x += 8) { const d = distance(s, h, x); if (d <= R_MAX - 2 && S.every((q) => distance(s, q, x) > d + 5)) { n++; break; } } return n - L.length; };
const pick = (L, f) => L.sort((a, b) => f(b) - f(a))[0];
export const BOTS = {
  'なにもしない': () => ({}),
  'いつも最大で吹く': (s, m) => doing(s, m, () => ({ x: s.cart.x, r: R_MAX - 1 })),
  '腹ぺこがいたら最大で吹く': (s, m) => doing(s, m, () => hungry(s).length && ({ x: s.cart.x, r: R_MAX - 1 })),
  '真下まで行って小さく吹く（寝ている人は見ない）': (s, m) => doing(s, m, () => { const h = hungry(s).sort((a, b) => Math.abs(a.x - s.cart.x) - Math.abs(b.x - s.cart.x))[0]; const x = h && Math.max(X_MIN, Math.min(X_MAX, h.x)); return h && { x, r: distance(s, h, x) + 4 }; }),
  '近くの安全な所から一人ずつ': (s, m) => doing(s, m, () => pick(spots(s), (p) => -p.go - (p.n > 1 ? 1e3 : 0))),
  '先を読む': (s, m) => doing(s, m, () => pick(spots(s), (p) => p.n * 40 + later(s, p.got) * 400 - p.go - p.left * 1.2 + Math.min(p.gap, 16) * 3)),
  '先を読むが、指がぶれる': (s, m) => doing(s, m, () => pick(spots(s), (p) => p.n * 40 + later(s, p.got) * 400 - p.go - p.left * 1.2 + Math.min(p.gap, 16) * 3), 0.06),
};
// 人の手に近づける: 見て考える 1.6 秒の間をおき、指も少しぶれる
BOTS['考えながら先を読む'] = (s, m) => { if (busy(s) || s.ring) m.free = s.time; if (s.hold === null && s.time - (m.free ?? 0) < 1.6) return {}; return BOTS['先を読むが、指がぶれる'](s, m); };
BOTS['考えながら近くから一人ずつ'] = (s, m) => { if (busy(s) || s.ring) m.free = s.time; if (s.hold === null && s.time - (m.free ?? 0) < 1.6) return {}; return BOTS['近くの安全な所から一人ずつ'](s, m); };
const line = (s) => `${s.bowls}/${s.want} 起こした${s.angry} 吹いた${s.blows} 最多${s.best} ${s.over} ${Math.round(s.time)}秒`;
if (process.argv.includes('--table')) { for (const [k, b] of Object.entries(BOTS)) console.log(k.padEnd(26, '　'), NIGHTS.map((_, n) => line(play(n, b))).join(' ｜ ')); process.exit(); }

test('よく見て吹けば、どの夜も全員に届き、だれも起こさない', () => { for (const n of NIGHTS.keys()) { const s = play(n, BOTS['先を読む']); assert.equal(s.bowls, s.want, `${n} ${line(s)}`); assert.equal(s.angry, 0); } });
test('見ずに吹く遊び方では、二日めから満点にならない', () => { for (const k of ['なにもしない', 'いつも最大で吹く', '腹ぺこがいたら最大で吹く', '真下まで行って小さく吹く（寝ている人は見ない）']) for (const n of [1, 2]) { const s = play(n, BOTS[k]); assert.ok(s.bowls < s.want || s.angry > 0, `${k} ${n} ${line(s)}`); } });
test('どの夜も必ず終わる', () => { for (const b of Object.values(BOTS)) for (const n of NIGHTS.keys()) assert.ok(play(n, b).over); });
test('食べた人は寝て、次からは起こすと怒る', () => { const s = create(0); Object.assign(s.homes.find((h) => h.id === 'kasa'), { state: 'home', t: 9, fed: true }); step(s, {}, DT); assert.equal(s.homes.find((h) => h.id === 'kasa').state, 'sleep'); });
test('笛は、ためすぎるとまた小さくなる', () => { assert.equal(Math.round(radius(0)), R_MIN); assert.equal(Math.round(radius(1.7)), R_MAX); assert.ok(radius(2.5) < radius(1.7)); });
