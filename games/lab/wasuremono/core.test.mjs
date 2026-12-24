// node games/lab/wasuremono/core.test.mjs [晩の種類]   機械に遊ばせて、遊びが成り立つかを見る
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { begin, after, RULE } from './js/core.js'; import { PEOPLE, ITEMS, HABIT, THINGS, NIGHT, STORY, GOSSIP } from './js/words.js'; import { time } from './js/life.js';
const town = JSON.parse(fs.readFileSync(new URL('./assets/town.json', import.meta.url))), chars = Object.keys(PEOPLE), all = [...Object.keys(THINGS.jobs), ...Object.values(THINGS.habits)];
// 言葉と絵のそろい
assert.deepEqual([...all].sort(), Object.keys(ITEMS).sort()); assert.deepEqual([...town.icons].sort(), Object.keys(ITEMS).sort()); for (const k of Object.keys(HABIT)) assert.equal(town.life.stops[k]?.for, 'habit', k);
for (const c of chars) { assert.equal(STORY[c].length, 3); assert.ok(GOSSIP[c]('あ', 'い')); for (const k of ['ame', 'matsuri', 'teiden']) assert.ok(NIGHT[k].say[c]); } for (const k of Object.keys(NIGHT)) assert.ok(town.nights[k]);
assert.deepEqual(['futsu', 'ame', 'matsuri', 'teiden'].map((k) => after(k)), ['ame', 'matsuri', 'teiden', 'futsu']);

/** 機械の遊び手。画面と同じ操作だけを使う。know(k, g) は、だれに渡すか。分からなければ null。look は、分からないときの動き */
function play(seed, kind, { know, lazy = false, pause = 1, look = true }) {
  const g = begin(town, THINGS, seed, kind), dt = 0.05; let busy = 0, seen = 0, rumor = 0, first = null, n = seed * 7 + 3; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647, spoke = {}, tried = {};
  for (let t = 0; t < 700 && !g.over; t += dt) {
    assert.ok(g.maps[g.where].free(g.me.x, g.me.y), `${seed} ${kind}: 歩けない所にいる ${g.where} ${g.me.x},${g.me.y}`);
    const act = g.tick(dt); for (const q of g.news.splice(0)) q.how === 'saw' ? seen++ : rumor++; if (g.done.length && first == null) first = g.clock; if (lazy) continue; if ((busy -= dt) > 0) continue; busy = pause; if (g.path.length && !act) { busy = 0.4; continue; }
    const at = g.near(), sento = () => at.some((q) => q.room === 'sento') ? g.enter('sento') : g.go(...town.doors.sento.out), out = () => at.some((q) => q.do === 'exit') ? g.exit() : g.go(160, 168);
    const todo = g.bag.map((k) => [k, know(k, g, tried)]).filter(([, c]) => c), stuck = g.bag.length === RULE.carry && !todo.length;
    if (!g.bag.length || (stuck && g.shelf.some((k) => know(k, g, tried)))) { // 銭湯の棚へ。分かる物を先に持つ
      if (g.where === 'sento') { if (at.some((q) => q.do === 'shelf')) { for (const k of [...g.bag]) if (!know(k, g, tried)) g.back(k); for (const k of [...g.shelf].sort((a, b) => !!know(b, g, tried) - !!know(a, g, tried))) if (g.bag.length < RULE.carry) g.take(k); } else g.go(92, 140); } else if (g.where === 'town') sento(); else out(); continue; }
    const here = todo.find(([, c]) => at.some((q) => q.do === 'talk' && q.char === c)); if (here) { if (!g.give(...here)) (tried[here[0]] ??= new Set()).add(here[1]); continue; }
    if (todo.length) { const wait = todo.map(([, c]) => ({ c, ...g.whereIs(c) })), same = wait.find((q) => (q.room ?? 'town') === g.where); if (same) { const p = g.seen().find((q) => q.char === same.c); g.go(p.x, p.y, { do: 'talk', char: same.c, at: [p.x, p.y] }); } else if (g.where !== 'town') out(); else { const r = wait[0].room; if (at.some((q) => q.room === r)) g.enter(r); else g.go(...town.doors[r].out); } continue; }
    // 分からない: 近くの人と話し、町を歩いて寄り道を見る
    if (!look) continue; if (g.where !== 'town') { out(); continue; } const chat = at.find((q) => q.do === 'talk' && t - (spoke[q.char] ?? -99) > 25); if (chat) { spoke[chat.char] = t; g.tip(chat.char); busy = pause; continue; }
    const p = g.seen().filter((q) => t - (spoke[q.char] ?? -99) > 25)[Math.floor(rnd() * 3)]; if (p) g.go(p.x, p.y, { do: 'talk', char: p.char, at: [p.x, p.y] }); else g.go(60 + rnd() * 660, 190 + rnd() * 270);
  }
  return { n: g.done.length, wrong: g.wrong, at: g.clock, over: g.over, seen, rumor, first, g };
}
const JOB = Object.fromEntries(Object.entries(THINGS.jobs)), HOLDS = Object.fromEntries(Object.entries(THINGS.habits).map(([s, k]) => [k, s]));
/** 見たことと聞いたことだけで決める人 */ const watcher = (k, g) => JOB[k] ?? Object.keys(g.known).find((c) => g.habits[c].stop === HOLDS[k]) ?? null;
/** 仕事の物は分かるが、寄り道は見ないで順に試す人 */ const guesser = (k, g, tried) => JOB[k] ?? chars.filter((c) => !tried[k]?.has(c) && !g.done.some((d) => d.char === c))[0];
/** 覚えた答えだけで済ませようとする人 */ const memory = (k) => JOB[k] ?? null;
const N = 8, mean = (L, f) => L.reduce((a, q) => a + f(q), 0) / L.length, kinds = process.argv[2] ? [process.argv[2]] : Object.keys(NIGHT);
for (const kind of kinds) {
  const run = (o) => Array.from({ length: N }, (_, i) => play(i + 1, kind, o)), look = run({ know: watcher, pause: 1.5 }), guess = run({ know: guesser, pause: 1.5 }), rote = run({ know: memory, look: false }), omni = run({ know: (k, g) => g.owner[k] });
  for (const [name, L] of [['見て聞いて決める人', look], ['寄り道を見ない人  ', guess], ['覚えた答えだけの人', rote], ['全部知っている人  ', omni]]) console.log(NIGHT[kind].name, name, `届けた数 ${mean(L, (q) => q.n).toFixed(2)}`, `おわり ${time(mean(L, (q) => q.at))}`, `人ちがい ${mean(L, (q) => q.wrong).toFixed(1)}`, `見た ${mean(L, (q) => q.seen).toFixed(1)} 聞いた ${mean(L, (q) => q.rumor).toFixed(1)}`);
  assert.ok(omni.every((q) => q.n === RULE.count), '全部知っていれば、必ず届けきれる'); assert.ok(mean(look, (q) => q.n) >= 6.5, '見て聞けば、ほとんど届く'); assert.ok(rote.every((q) => q.n <= RULE.jobs), '前の晩の答えだけでは、足りない'); assert.ok(mean(look, (q) => q.wrong) < 0.5 && mean(guess, (q) => q.wrong) > 3); assert.ok(mean(look, (q) => q.at) < mean(guess, (q) => q.at) - 1.5, '見るほうが、あてずっぽうより1時間半は早い');
}
{ const idle = play(3, 'futsu', { know: () => null, lazy: true }); assert.equal(idle.n, 0); assert.equal(idle.over, 'close'); assert.equal(idle.at, town.life.to); }
{ const a = play(9, 'ame', { know: watcher }), b = play(9, 'ame', { know: watcher }); assert.equal(a.at, b.at); }
// 同じ物でも、晩がちがえば持ち主がちがう
{ const who = {}; for (let s = 1; s < 40; s++) { const g = begin(town, THINGS, s); assert.equal(new Set(Object.values(g.owner)).size, RULE.count); for (const [k, c] of Object.entries(g.owner)) (who[k] ??= new Set()).add(c); } for (const k of Object.values(THINGS.habits)) assert.ok(who[k].size >= 3, k); }
console.log('ok');
