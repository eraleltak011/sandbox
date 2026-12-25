// 前のトップ（控え）の、分かれ道とサイトの通りの調べ物。node --test sites/sites.test.mjs
// 町は今の姿で止めてある。新しいサイトの建物は要らない。
// ゲームの通りは games/lab/street.test.mjs が見る。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { load } from '../front/src/lib/works.mjs';
const at = (p) => new URL('../' + p, import.meta.url), read = (p) => fs.readFileSync(at(p), 'utf8');
const js = read('assets/street/street.js'), html = read('index.html'), root = fileURLToPath(at('')), games = load('game', root).map((w) => w.id), ids = load('site', root).map((w) => w.id);
const cut = (name) => { const a = js.indexOf(`const ${name} = `) + `const ${name} = `.length, open = js[a], close = open === '[' ? ']' : '}'; let d = 0, i = a; do { if (js[i] === open) d++; else if (js[i] === close) d--; i++; } while (d); return js.slice(a, i); };
const SCENES = new Function(`const LAMPS = ${cut('LAMPS')}, DOORS = ${cut('DOORS')}, SPOTS = ${cut('SPOTS')}; return ${cut('SCENES')}`)();
for (const S of Object.values(SCENES)) if (S.file) Object.assign(S, JSON.parse(read('assets/street/' + S.file)));
const inside = (b, x, y) => x >= b[0] && x < b[2] && y >= b[1] && y < b[3];

test('分かれ道の道しるべは、ある通りへつながる', () => {
  for (const s of SCENES.kado.spots) assert.ok(s.enter ? games.includes(s.enter) : SCENES[s.turn], s.enter ?? s.turn);
  assert.deepEqual([...new Set(SCENES.kado.spots.map((s) => s.turn).filter(Boolean))].sort(), ['games', 'sites']);
  for (const id of ['games', 'sites']) assert.ok(html.includes(`data-to="${id}"`), id);
});
test('どの場面も、扉を押すとその先に入り、灯る灯りがある', () => {
  for (const [name, S] of Object.entries(SCENES)) {
    assert.ok(S.doors[S.host], name);
    for (const [id, d] of Object.entries(S.doors)) {
      const s = S.spots.find((q) => inside(q.box, d.x, d.y)); assert.equal(s?.enter ?? s?.turn, id, `${name} ${id}`);
      for (const l of d.lit) assert.ok(S.lamps.some((x) => x.id === l), `${name} ${id} ${l}`);
    }
    for (const { box: b } of [...S.lamps, ...S.spots]) assert.ok(b[0] >= 0 && b[1] >= 0 && b[2] <= S.w && b[3] <= 378 && b[0] < b[2] && b[1] < b[3], `${name} ${b}`);
  }
});
test('サイトの通りの扉は、どれも今あるサイトへつながる', () => {
  for (const id of Object.keys(SCENES.sites.doors)) assert.ok(ids.includes(id), id);
});
test('分かれ道とサイトの通りの絵を変えたら、ver も新しくする', () => {
  for (const [name, S] of Object.entries(SCENES)) {
    if (!S.ver) continue;
    const h = createHash('sha256'); for (const a of S.art) for (const k of ['day', 'night', 'glow']) h.update(fs.readFileSync(at(`assets/street/${a}${k}.webp`)));
    assert.equal(S.ver, h.digest('hex').slice(0, 8), name);
  }
});
