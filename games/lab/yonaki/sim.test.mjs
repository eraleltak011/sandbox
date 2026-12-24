// node --test games/lab/yonaki/sim.test.mjs   いろいろな遊び方を機械にさせて、決まりの抜け道を探す
import nodeTest from 'node:test'; import assert from 'node:assert/strict';
import { NIGHTS, create, step, radius, distance, busy, marks } from './js/sim.js'; import { hungry, doing, ahead, nearest } from './js/bot.js'; import { R_MIN, R_MAX, X_MIN, X_MAX } from './js/town.js';
const DT = 1 / 60, test = process.argv[1]?.endsWith('sim.test.mjs') ? nodeTest : () => {};   // tools/shot.mjs からも機械の遊び方だけ借りる
export function play(n, bot, log) { const s = create(n), mem = {}; for (let i = 0; i < 60 * 400 && !s.over; i++) { step(s, bot(s, mem), DT); if (log) for (const e of s.events) log(s, e); s.events.length = 0; } return s; }
export const BOTS = {
  'なにもしない': () => ({}),
  'いつも最大で吹く': (s, m) => doing(s, m, () => ({ x: s.cart.x, r: R_MAX - 1 })),
  '腹ぺこがいたら最大で吹く': (s, m) => doing(s, m, () => hungry(s).length && ({ x: s.cart.x, r: R_MAX - 1 })),
  '真下まで行って小さく吹く（寝ている人は見ない）': (s, m) => doing(s, m, () => { const h = hungry(s).sort((a, b) => Math.abs(a.x - s.cart.x) - Math.abs(b.x - s.cart.x))[0]; const x = h && Math.max(X_MIN, Math.min(X_MAX, h.x)); return h && { x, r: distance(s, h, x) + 4 }; }),
  '近くの安全な所から一人ずつ': nearest,
  '先を読む': ahead(),
  '先を読むが、指がぶれる': ahead(0.06),
  '汽車と鐘だけを待って最大で吹く': (s, m) => doing(s, m, () => hungry(s).length && s.loud && ({ x: s.cart.x, r: R_MAX - 1 })),
};
// 人の手に近づける: 見て考える 1.6 秒の間をおき、指も少しぶれる
BOTS['考えながら先を読む'] = (s, m) => { if (busy(s) || s.ring) m.free = s.time; if (s.hold === null && s.time - (m.free ?? 0) < 1.6) return {}; return BOTS['先を読むが、指がぶれる'](s, m); };
BOTS['考えながら近くから一人ずつ'] = (s, m) => { if (busy(s) || s.ring) m.free = s.time; if (s.hold === null && s.time - (m.free ?? 0) < 1.6) return {}; return BOTS['近くの安全な所から一人ずつ'](s, m); };
const line = (s) => `${s.bowls}/${s.want} 起こした${s.angry} 吹いた${s.blows} 最多${s.best} ${s.over} ${Math.round(s.time)}秒`;
if (process.argv.includes('--table')) { for (const [k, b] of Object.entries(BOTS)) console.log(k.padEnd(26, '　'), NIGHTS.map((_, n) => line(play(n, b))).join(' ｜ ')); process.exit(); }

test('よく見て吹けば、どの夜も全員に届き、だれも起こさない', () => { for (const n of NIGHTS.keys()) { const s = play(n, BOTS['先を読む']); assert.equal(s.bowls, s.want, `${n} ${line(s)}`); assert.equal(s.angry, 0); } });
test('見ずに吹く遊び方では、二日めから満点にならない', () => { for (const k of ['なにもしない', 'いつも最大で吹く', '腹ぺこがいたら最大で吹く', '真下まで行って小さく吹く（寝ている人は見ない）', '汽車と鐘だけを待って最大で吹く']) for (const n of [1, 2, 3, 4, 5]) { const s = play(n, BOTS[k]); assert.ok(s.bowls < s.want || s.angry > 0, `${k} ${n} ${line(s)}`); } });
test('どの夜も必ず終わる', () => { for (const b of Object.values(BOTS)) for (const n of NIGHTS.keys()) assert.ok(play(n, b).over); });
test('食べた人は寝て、次からは起こすと怒る', () => { const s = create(0); Object.assign(s.homes.find((h) => h.id === 'kasa'), { state: 'home', t: 9, fed: true }); step(s, {}, DT); assert.equal(s.homes.find((h) => h.id === 'kasa').state, 'sleep'); });
test('笛は、ためすぎるとまた小さくなる', () => { assert.equal(Math.round(radius(0)), R_MIN); assert.equal(Math.round(radius(1.7)), R_MAX); assert.ok(radius(2.5) < radius(1.7)); });
const at = (s, id) => s.homes.find((h) => h.id === id), blow = (s, r) => { s.hold = (r - R_MIN) / (R_MAX - R_MIN) * 1.7; step(s, { blow: false }, DT); for (let i = 0; i < 150; i++) step(s, {}, DT); };
test('新しいことは、一晩に一つずつ増える', () => { const seen = new Set(); NIGHTS.forEach((n, i) => { const now = ['wind', 'strings', 'noise'].filter((k) => n[k] && !seen.has(k)); now.forEach((k) => seen.add(k)); assert.ok(now.length <= 1, `${i}`); }); assert.equal(seen.size, 3); });
test('風、糸電話、汽車、鐘がないと、先を読む人でも届かないか、笛が増える', () => { for (const n of [2, 3, 4, 5]) { const N = NIGHTS[n], keep = { ...N }, a = play(n, BOTS['先を読む']); for (const k of ['wind', 'strings', 'noise']) delete N[k]; const b = play(n, BOTS['先を読む']); Object.assign(N, keep); assert.ok(b.bowls < a.bowls || b.blows > a.blows, `${n} ${line(a)} / ${line(b)}`); } });
test('糸電話は、片方に届けばもう片方にも伝わる。寝ていれば起こす', () => { const s = create(3); Object.assign(at(s, 'toki'), { state: 'hungry', wait: 99 }); at(s, 'kama').state = 'sleep'; s.cart.x = 140; blow(s, 104); assert.equal(at(s, 'toki').state === 'out' || at(s, 'toki').state === 'home', true); assert.equal(s.angry, 1); });
test('汽車が通る間は、寝ている人が起きない', () => { for (const [clock, want] of [[19, 0], [10, 1]]) { const s = create(4); s.clock = clock; s.cart.x = 338 + 17; for (const h of s.homes) if (h.id !== 'kasa') h.state = 'away'; at(s, 'toki').state = 'awake'; at(s, 'toki').at = 1e9; blow(s, 60); assert.equal(s.angry, want); } });
test('三つの印は、どの夜でも取れる', () => { for (const n of NIGHTS.keys()) assert.deepEqual(marks(play(n, BOTS['先を読む'])), [true, true, true], `${n}`); });
