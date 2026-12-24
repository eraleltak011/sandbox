// トップの分かれ道と、サイトの通りの調べ物。node --test sites/sites.test.mjs
// ゲームの通りは games/lab/street.test.mjs が見る。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const at = (p) => new URL('../' + p, import.meta.url), read = (p) => fs.readFileSync(at(p), 'utf8');
const js = read('assets/street/street.js'), html = read('index.html'), { sites, stages } = JSON.parse(read('sites/sites.json')), { prototypes } = JSON.parse(read('games/lab/prototypes.json'));
const cut = (name) => { const a = js.indexOf(`const ${name} = `) + `const ${name} = `.length, open = js[a], close = open === '[' ? ']' : '}'; let d = 0, i = a; do { if (js[i] === open) d++; else if (js[i] === close) d--; i++; } while (d); return js.slice(a, i); };
const SCENES = new Function(`const LAMPS = ${cut('LAMPS')}, DOORS = ${cut('DOORS')}, SPOTS = ${cut('SPOTS')}; return ${cut('SCENES')}`)();
for (const S of Object.values(SCENES)) if (S.file) Object.assign(S, JSON.parse(read('assets/street/' + S.file)));
const inside = (b, x, y) => x >= b[0] && x < b[2] && y >= b[1] && y < b[3], ids = sites.map((s) => s.id);
const card = html.slice(html.indexOf('id="sites"'));

test('分かれ道の道しるべは、ある通りへつながる', () => {
  for (const s of SCENES.kado.spots) assert.ok(s.enter ? prototypes.some((p) => p.id === s.enter) : SCENES[s.turn], s.enter ?? s.turn);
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
test('サイトの通りの扉と、一覧と、控えの一覧が同じ', () => {
  assert.deepEqual(Object.keys(SCENES.sites.doors).sort(), [...ids].sort());
  assert.deepEqual([...card.matchAll(/class="play" data-id="([^"]+)"/g)].map((m) => m[1]), ids);
  for (const s of sites) { assert.ok(stages.includes(s.stage), s.stage); for (const t of [s.title, s.pitch, s.stage, s.updated, `sites/${s.url}`, `sites/${s.thumb}`]) assert.ok(card.includes(t), `${s.id}: ${t}`); }
});
test('行き先の板の数は、一覧の数と同じ', () => {
  assert.ok(html.includes(`id="nGames">${prototypes.length}<`), `ゲームは ${prototypes.length}`); assert.ok(html.includes(`id="nSites">${sites.length}<`), `サイトは ${sites.length}`);
});
test('サイトは置いてあり、見本と分かり、書いた内容を送らない', () => {
  for (const s of sites) {
    for (const f of [s.url + 'index.html', s.thumb]) assert.ok(fs.existsSync(at('sites/' + f)), f);
    const h = read(`sites/${s.url}index.html`) + fs.readdirSync(at(`sites/${s.url}`)).filter((f) => f.endsWith('.js')).map((f) => read(`sites/${s.url}${f}`)).join('');
    assert.match(h, /架空/, s.id); assert.ok(h.includes('../../#sites-street'), `${s.id}: 通りへ戻るリンク`);
    assert.doesNotMatch(h, /href="(tel|mailto):|\bfetch\(|XMLHttpRequest|sendBeacon|<form[^>]*action=|(src|href)="https?:/, s.id);
  }
});
test('分かれ道の動きを変えたら、index.html の ?v= も新しくする。読む絵がそろっている', () => {
  const src = read('assets/street/kado/ugoki.js'), v = createHash('sha256').update(src).digest('hex').slice(0, 8);
  assert.ok(html.includes(`assets/street/kado/ugoki.js?v=${v}"`), `ugoki.js?v=${v} にする`);
  assert.ok(html.indexOf('kado/ugoki.js') < html.indexOf('assets/street/street.js'), 'street.js より前に読む');
  for (const n of /names = \[([^\]]+)\]/.exec(src)[1].match(/\w+/g)) assert.ok(fs.existsSync(at(`assets/street/${SCENES.kado.move}ugoki_${n}.webp`)), n);
});
test('分かれ道とサイトの通りの絵を変えたら、ver も新しくする', () => {
  for (const [name, S] of Object.entries(SCENES)) {
    if (!S.ver) continue;
    const h = createHash('sha256'); for (const a of S.art) for (const k of ['day', 'night', 'glow']) h.update(fs.readFileSync(at(`assets/street/${a}${k}.webp`)));
    assert.equal(S.ver, h.digest('hex').slice(0, 8), name);
  }
});
