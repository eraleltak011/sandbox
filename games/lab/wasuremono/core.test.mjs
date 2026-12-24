// node games/lab/wasuremono/core.test.mjs   機械に遊ばせて、遊びが成り立つかを見る
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { begin, RULE } from './js/core.js'; import { PEOPLE, ITEMS } from './js/words.js'; import { time } from './js/life.js';
const town = JSON.parse(fs.readFileSync(new URL('./assets/town.json', import.meta.url))), owner = Object.fromEntries(Object.entries(PEOPLE).map(([c, p]) => [p.gives, c]));
assert.deepEqual(Object.keys(owner).sort(), Object.keys(ITEMS).sort()); assert.deepEqual([...town.icons].sort(), Object.keys(ITEMS).sort());

/** 機械の遊び手。画面と同じ操作（g.go、g.tick、g.take、g.give）だけを使う。know(k) は、その忘れ物をだれに渡すか */
function play(seed, { know, lazy = false, pause = 0 }) {
  const g = begin(town, owner, seed); let busy = 0, inRoom = 0;
  const start = g.clock, dt = 0.05, m = () => g.maps[g.where];
  for (let t = 0; t < 600 && !g.over; t += dt) {
    assert.ok(m().free(g.me.x, g.me.y), `${seed}: 歩けない所にいる ${g.where} ${g.me.x},${g.me.y}`);
    if (g.where !== 'town') inRoom += dt; const act = g.tick(dt); if (lazy) continue; if ((busy -= dt) > 0) continue; busy = pause; if (g.path.length && !act) { busy = 0.3; continue; }
    const at = g.near();
    if (!g.bag.length) { // 銭湯へ戻って、棚から取る
      if (g.where === 'sento') { if (at.some((q) => q.do === 'shelf')) { while (g.bag.length < RULE.carry && g.shelf.length) g.take(g.shelf[0]); } else g.go(92, 140, null); }
      else if (g.where === 'town') { if (at.some((q) => q.room === 'sento')) g.enter('sento'); else g.go(...town.doors.sento.out); } else if (at.some((q) => q.do === 'exit')) g.exit(); else g.go(160, 168);
      continue;
    }
    const todo = g.bag.map((k) => [k, know(k, g)]), here = todo.find(([, c]) => at.some((q) => q.do === 'talk' && q.char === c)); if (here) { g.give(...here); continue; }
    const wait = todo.map(([, c]) => ({ c, ...g.whereIs(c) })), same = wait.find((q) => (q.room ?? 'town') === g.where);
    if (same) { const p = g.seen().find((q) => q.char === same.c); g.go(p.x, p.y, { do: 'talk', char: same.c, at: [p.x, p.y] }); }
    else if (g.where !== 'town') { if (at.some((q) => q.do === 'exit')) g.exit(); else g.go(160, 168); }
    else { const r = wait[0].room; if (at.some((q) => q.room === r)) g.enter(r); else g.go(...town.doors[r].out); }
  }
  return { n: g.done.length, wrong: g.wrong, at: g.clock, over: g.over, first: g.done[0]?.at - start, inRoom, g };
}
const N = 12, run = (o) => Array.from({ length: N }, (_, i) => play(i + 1, o(i))), mean = (L, f) => L.reduce((a, q) => a + f(q), 0) / L.length;
const best = run(() => ({ know: (k) => owner[k] })), slow = run(() => ({ know: (k) => owner[k], pause: 6 }));
// あてずっぽう: 忘れ物ごとに、まだ試していない人へ順に渡してみる
const guess = run((i) => { const no = {}; let n = i + 11; return { pause: 1, know: (k, g) => { const s = (no[k] ??= { c: null, w: -1, left: Object.keys(PEOPLE) }); if (!s.c || (g.wrong > s.w && s.w >= 0 && s.last === g.wrong - 1)) { n = (n * 16807) % 2147483647; s.c = s.left.splice(n % s.left.length, 1)[0] ?? owner[k]; } s.w = s.last = g.wrong; return s.c; } }; });
const idle = play(3, { know: () => null, lazy: true });
for (const [name, L] of [['迷わない人', best], ['ゆっくり読む人', slow], ['あてずっぽう', guess]]) console.log(name, `届けた数 ${mean(L, (q) => q.n).toFixed(2)}`, `おわり ${time(mean(L, (q) => q.at))}`, `まちがい ${mean(L, (q) => q.wrong).toFixed(1)}`, `最初の1つ ${(mean(L, (q) => q.first ?? 9)).toFixed(2)}時間`);
assert.ok(best.every((q) => q.n === RULE.count && q.wrong === 0 && q.at < 23), '迷わなければ、余裕をもって全部届く'); assert.ok(mean(slow, (q) => q.n) > 4.6); assert.ok(mean(guess, (q) => q.n) < mean(slow, (q) => q.n) - 0.3 && mean(guess, (q) => q.wrong) > 4, 'あてずっぽうは、観察より損をする');
assert.equal(idle.n, 0); assert.equal(idle.over, 'close'); assert.equal(idle.at, town.life.to);
const a = play(9, { know: (k) => owner[k] }), b = play(9, { know: (k) => owner[k] }); assert.equal(a.at, b.at); assert.notDeepEqual(best[0].g.items, best[1].g.items);
// 住人は、町のどこかに必ずいて、部屋の席は重ならない
{ const g = begin(town, owner, 5); let rooms = 0; while (!g.over) { g.tick(0.1); for (const k of Object.keys(town.rooms)) { const L = g.people.filter((p) => g.whereIs(p.char).room === k); rooms += L.length > 0; assert.ok(L.length <= town.rooms[k].seats.length); } } assert.ok(rooms > 200, `部屋に人がほとんど来ない ${rooms}`); const s = g.tip('iwa'); assert.ok(PEOPLE[s.char] && s.name); assert.equal(g.watch().length, 3); }
console.log('ok');
