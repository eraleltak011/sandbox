// node --test front/tools/publish.test.mjs　トップの組み立てが失敗しても公開が止まらないこと、記録から一覧ができることを調べる
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { place } from './publish.mjs'; import { load, legacy } from '../src/lib/works.mjs';
const repo = path.resolve(import.meta.dirname, '../..'), box = (n) => fs.mkdtempSync(path.join(os.tmpdir(), n)), put = (d, f, s) => { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), s); }, get = (d, f) => fs.readFileSync(path.join(d, f), 'utf8');
const set = () => { const a = box('new-'), b = box('last-'), pub = box('pub-'); put(a, 'index.html', '新しい'); put(a, 'games/index.html', '新しい一覧'); put(b, 'index.html', '前の'); put(b, 'games/index.html', '前の一覧'); put(pub, 'index.html', '素の'); put(pub, 'games/lab/x/index.html', 'ゲーム'); return { a, b, pub }; };
test('組み立てられたら、新しいトップになり、ゲームは変わらない', () => { const { a, b, pub } = set(); assert.equal(place(a, b, pub, repo).used, 'new'); assert.equal(get(pub, 'index.html'), '新しい'); assert.equal(get(pub, 'games/lab/x/index.html'), 'ゲーム'); });
test('組み立てられなければ、前の良い版になる', () => { const { b, pub } = set(); assert.equal(place('/nonexistent', b, pub, repo).used, 'last'); assert.equal(get(pub, 'index.html'), '前の'); });
test('前の版もなければ、素のトップのまま', () => { const { pub } = set(); assert.equal(place('/nonexistent', '/nonexistent', pub, repo).used, 'plain'); assert.equal(get(pub, 'index.html'), '素の'); });
test('ゲームやサイトのファイルと名前がぶつかる物は、置かない', () => { const { a, b, pub } = set(); put(a, 'games/lab/x/index.html', '上書き'); const r = place(a, b, pub, repo); assert.equal(r.used, 'last'); assert.match(r.why.join(), /ぶつかる/); assert.equal(get(pub, 'games/lab/x/index.html'), 'ゲーム'); });
test('公開の場所に、全部の作品がのった一覧と前のトップができる', () => {
  const pub = box('pub-'); put(pub, 'index.html', get(repo, 'index.html')); place('/nonexistent', '/nonexistent', pub, repo);
  const html = get(pub, 'index.html'), plays = [...html.matchAll(/class="play" data-id="([^"]+)"/g)].map((m) => m[1]), all = [];
  for (const [t, num] of [['game', 'nGames'], ['site', 'nSites']]) { const { file, data } = legacy(t, repo), list = Object.values(data)[1]; assert.deepEqual(JSON.parse(get(pub, file)), data); assert.ok(html.includes(`id="${num}">${list.length}<`), num); all.push(...list); }
  assert.deepEqual(plays, all.map((p) => p.id)); for (const p of all) assert.ok(html.includes(p.pitch.replace(/&/g, '&amp;')), p.id);
});
const W = { title: 'あ', line: '一言', kind: 'さがす', thumb: 't.webp', pitch: '説明。', stage: '仕上げ', updated: '2026-12-24' }, work = (d, id, o) => put(d, `games/lab/${id}/work.json`, JSON.stringify({ ...W, ...o }));
test('フォルダを置いた順に、一覧のうしろへ足される', () => {
  const d = box('repo-'); work(d, 'a', { order: 2 }); work(d, 'z', { order: 1 }); work(d, 'c', { opened: '2026-12-26 09:00' }); work(d, 'b', { opened: '2026-12-26 10:00' }); work(d, 'd', { changelog: [{ date: '2026-12-27', text: '直した' }, { date: '2026-12-25', text: '最初の公開' }] });
  assert.deepEqual(load('game', d).map((w) => w.id), ['z', 'a', 'd', 'c', 'b']);
});
test('記録が1つこわれていても、公開の一覧はほかの作品で作られ、わけが残る', () => {
  const d = box('repo-'), pub = box('pub-'); work(d, 'a', {}); work(d, 'b', { obi: ['赤', '白'] }); put(d, 'games/lab/c/work.json', '{'); fs.mkdirSync(path.join(d, 'sites'));
  assert.throws(() => load('game', d)); const r = place('/nonexistent', '/nonexistent', pub, d);
  assert.deepEqual(JSON.parse(get(pub, 'games/lab/prototypes.json')).prototypes.map((p) => p.id), ['a']); assert.match(r.why.join(), /b\/work\.json: obi/); assert.match(r.why.join(), /c\/work\.json/);
});
