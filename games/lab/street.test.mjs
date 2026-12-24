// トップの試作通りの調べ物。node --test games/lab/street.test.mjs
// 通りの入り口、扉、灯り、一覧、控えの一覧(index.html)が食い違っていないかを見る。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const at = (p) => new URL('../../' + p, import.meta.url), read = (p) => fs.readFileSync(at(p), 'utf8');
const js = read('assets/street/street.js'), html = read('index.html'), { prototypes } = JSON.parse(read('games/lab/prototypes.json'));
const pick = (name) => { const a = js.indexOf(`const ${name} = `) + `const ${name} = `.length, open = js[a], close = open === '[' ? ']' : '}'; let d = 0, i = a; do { if (js[i] === open) d++; else if (js[i] === close) d--; i++; } while (d); return new Function('return ' + js.slice(a, i))(); };
const LAMPS = pick('LAMPS'), DOORS = pick('DOORS'), SPOTS = pick('SPOTS'), ids = prototypes.map((p) => p.id);
const inside = (b, x, y) => x >= b[0] && x < b[2] && y >= b[1] && y < b[3];

test('通りの入り口は、どれも一覧にあるゲームへつながる', () => {
  for (const id of [...Object.keys(DOORS), ...SPOTS.filter((s) => s.enter).map((s) => s.enter)]) assert.ok(ids.includes(id), id);
});
test('扉を押すと、その建物に入る', () => {
  for (const [id, d] of Object.entries(DOORS)) assert.equal(SPOTS.find((s) => inside(s.box, d.x, d.y))?.enter, id, id);
});
test('入り口に近づいたときに灯る灯りがある', () => {
  for (const [id, d] of Object.entries(DOORS)) for (const l of d.lit) assert.ok(LAMPS.some((x) => x.id === l), `${id}: ${l}`);
});
test('範囲は絵の中に収まり、裏返っていない', () => {
  for (const { box: b } of [...LAMPS, ...SPOTS]) assert.ok(b[0] >= 0 && b[1] >= 0 && b[2] <= 1344 && b[3] <= 378 && b[0] < b[2] && b[1] < b[3], String(b));
});
test('どの場所も、手前の場所に隠れきっていない', () => {
  SPOTS.forEach((s, n) => { let seen = 0; for (let y = s.box[1]; y < s.box[3]; y += 2) for (let x = s.box[0]; x < s.box[2]; x += 2) if (SPOTS.findIndex((q) => inside(q.box, x, y)) === n) seen++; assert.ok(seen > 40, `${n}: ${s.say ?? s.enter ?? s.lamp}`); });
});
test('控えの一覧は prototypes.json と同じ順、同じ中身', () => {
  const cards = [...html.matchAll(/<li>[\s\S]*?<\/li>/g)].map((m) => m[0]);
  assert.deepEqual(cards.map((c) => c.match(/class="play" data-id="([^"]+)"/)[1]), ids);
  prototypes.forEach((p, n) => { for (const t of [p.title, p.pitch, p.stage, p.updated, `games/lab/${p.url}`, `games/lab/${p.thumb}`]) assert.ok(cards[n].includes(t), `${p.id}: ${t}`); });
});
test('ゲームと写真の置き場所が、本当にある', () => {
  for (const p of prototypes) for (const f of [p.url + 'index.html', p.thumb]) assert.ok(fs.existsSync(at('games/lab/' + f)), f);
});
test('通りの絵か動きを変えたら、index.html の ?v= も新しくする', () => {
  const h = createHash('sha256'); for (const f of ['street.js', 'street.css', 'day.webp', 'night.webp', 'glow.webp']) h.update(fs.readFileSync(at('assets/street/' + f)));
  const v = h.digest('hex').slice(0, 8); for (const f of ['street.js', 'street.css']) assert.ok(html.includes(`assets/street/${f}?v=${v}"`), `${f}?v=${v} にする`);
});
