// node games/lab/yubin/sim.test.mjs
// 物語の抜けと、決まりと、町を歩けるかを確かめる
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { LETTERS, PEOPLE, LOOK, INTRO, FOUND, DAWN } from './js/story.js';
import * as sim from './js/sim.js';
import { walkable } from './js/town.js';

const town = JSON.parse(fs.readFileSync(new URL('./assets/town.json', import.meta.url)));
const ids = town.people.map((p) => p.id), who = (id) => town.people.find((p) => p.id === id);
let n = 0; const test = (name, f) => { f(); n++; console.log('ok', name); };

test('手紙は住人1人に1通ずつ', () => { assert.deepEqual(LETTERS.map((l) => l.to).sort(), [...ids].sort()); assert.equal(new Set(LETTERS.map((l) => l.id)).size, LETTERS.length); });
test('住人ごとに、断る文・受け取る文・ひとことがある', () => { for (const id of ids) { const p = PEOPLE[id]; assert.ok(p?.no && p.reply && p.got.length >= 2, id); } });
test('手がかりは2つずつあり、受取人の名前をそのまま書かない', () => { for (const l of LETTERS) { assert.equal(l.hints.length, 2, l.id); for (const t of [l.cover, l.body, ...l.hints]) assert.ok(!t.includes(who(l.to).name), `${l.id}: ${t}`); } });
test('文は画面に収まる長さ', () => { const all = [...INTRO, ...FOUND, ...DAWN].map((q) => q.text).concat(Object.values(LOOK), ids.flatMap((id) => [PEOPLE[id].no, ...PEOPLE[id].got]), LETTERS.flatMap((l) => l.hints), town.people.flatMap((p) => p.lines.map((q) => q.text))); for (const t of all) assert.ok(t.length <= 46, `${t.length}字: ${t}`); });
test('せりふの表情は、その人の顔の絵にある', () => { for (const p of town.people) { for (const f of ['normal', 'smile', 'surprise', 'trouble']) assert.ok(p.faces[f]?.every((n) => n >= 0), `${p.id}: ${f}`); for (const l of p.lines) assert.ok(p.faces[l.face], `${p.id}: ${l.face}`); assert.ok(p.idle.frames.every((n) => n >= 0) && p.act.frames.every((n) => n >= 0), p.id); } });
test('調べられる物は、町に実在する', () => { for (const k of Object.keys(LOOK)) assert.ok(town.props.some((p) => p.name === k && p.block.length), k); });

test('ぜんぶ正しく渡すと、金の消印', () => { const s = sim.newGame(); let r; for (const l of LETTERS) r = sim.give(s, l.to, l.id); assert.ok(r.ok && r.done); assert.equal(s.over, 'all'); const e = sim.result(s); assert.equal(e.stamp, '金の消印'); assert.equal(e.replies.length, 7); });
test('渡しまちがいは20分かかり、手がかりが順に出る', () => { const s = sim.newGame(), l = LETTERS[0], other = ids.find((i) => i !== l.to); const a = sim.give(s, other, l.id), b = sim.give(s, other, l.id), c = sim.give(s, other, l.id); assert.equal(a.ok, false); assert.equal(s.min, 60); assert.equal(a.hint, l.hints[0]); assert.equal(b.hint, l.hints[1]); assert.equal(c.hint, l.hints[1]); assert.equal(sim.clock(s), '23:00'); });
test('まちがえても、ぜんぶ届ければ銀の消印', () => { const s = sim.newGame(); sim.give(s, ids.find((i) => i !== LETTERS[0].to), LETTERS[0].id); for (const l of LETTERS) sim.give(s, l.to, l.id); assert.equal(sim.result(s).stamp, '銀の消印'); });
test('届けた手紙は、もう渡せない', () => { const s = sim.newGame(), l = LETTERS[0]; sim.give(s, l.to, l.id); assert.equal(sim.give(s, l.to, l.id), null); });
test('5時になると始発で終わり、朝の消印', () => { const s = sim.newGame(); sim.give(s, LETTERS[0].to, LETTERS[0].id); assert.equal(sim.tick(s, 419), ''); assert.equal(sim.tick(s, 2), 'dawn'); assert.equal(sim.clock(s), '5:00'); assert.equal(sim.give(s, LETTERS[1].to, LETTERS[1].id), null); const e = sim.result(s); assert.equal(e.stamp, '朝の消印'); assert.equal(e.n, 1); });
test('まちがい続きでも、時計は5時で止まる', () => { const s = sim.newGame(), l = LETTERS[0], other = ids.find((i) => i !== l.to); let r; for (let i = 0; i < 30 && !s.over; i++) r = sim.give(s, other, l.id); assert.ok(r.dawn); assert.equal(sim.clock(s), '5:00'); });
test('世間話はひと回りして、帳面に残る', () => { const s = sim.newGame(), p = town.people[0]; const L = Array.from({ length: p.lines.length + 1 }, () => sim.chat(s, p).text); assert.equal(L[0], L[p.lines.length]); assert.equal(s.heard[p.id].length, p.lines.length); });
test('状態は JSON にして戻せる', () => { const s = sim.newGame(); sim.give(s, LETTERS[2].to, LETTERS[2].id); sim.tick(s, 33.5); const t = JSON.parse(JSON.stringify(s)); assert.deepEqual(t, s); assert.equal(sim.left(t).length, 6); });
test('どの手紙も、世間話か町の物に手がかりがある', () => {
  // 文面の言葉のうち、受取人の世間話か、町の物の説明にも出てくるもの
  const KEY = { susu: ['灰の中で二時間', '芋'], happa: ['葉', '小銭'], washi: ['鳥', '手をふ'], nuno: ['継ぎ', '骨'], bane: ['ラジオ', 'ばね'], shimeri: ['ぽたぽた', '蛇口'], koke: ['石垣', '卵'] };
  for (const l of LETTERS) for (const k of KEY[l.id]) { assert.ok(l.body.includes(k), `${l.id}: 文面に「${k}」がない`); assert.ok(who(l.to).lines.some((q) => q.text.includes(k)), `${l.id}: ${who(l.to).name}の話に「${k}」がない`); for (const o of town.people) if (o.id !== l.to) assert.ok(!o.lines.some((q) => q.text.includes(k)), `${l.id}: 「${k}」が${o.name}の話にもある`); }
});

const land = walkable({ w: town.w, h: town.h, solid: town.solid, open: town.open, props: town.props }), reach = land.reach(...sim.HOME);
test('出発地点に立てる', () => assert.ok(land.free(...sim.HOME)));
test('住人のとなりまで歩ける', () => { for (const p of town.people) assert.ok([-30, 30].some((k) => land.free(p.at[0] + k, p.at[1]) && reach(p.at[0] + k, p.at[1])), p.id); });
test('調べられる物のそばまで歩ける', () => { for (const p of town.props.filter((q) => LOOK[q.name])) { let ok = false; for (let y = 0; y < town.h && !ok; y += 2) for (let x = 0; x < town.w && !ok; x += 2) if (land.free(x, y) && reach(x, y) && Math.min(...p.block.map(([a, b, c, d]) => Math.hypot(Math.max(a - x, 0, x - a - c), Math.max(b - y, 0, y - b - d)))) < 20) ok = true; assert.ok(ok, p.name); } });
test('ひと回りの道のりは、夜のうちに歩ける', () => { let at = sim.HOME, d = 0; for (const l of LETTERS) { const p = who(l.to), to = [-30, 30].map((k) => [p.at[0] + k, p.at[1]]).find((q) => land.free(...q)); let a = at; for (const b of land.route(...at, ...to)) { d += Math.hypot(b[0] - a[0], b[1] - a[1]); a = b; } at = to; } const min = d / 88 / 1.4; assert.ok(min < 60, `歩くだけで${min.toFixed(0)}分`); console.log(`   ひと回り ${Math.round(d)}ドット、時計で${min.toFixed(0)}分`); });
console.log(`${n}件すべて通った`);
