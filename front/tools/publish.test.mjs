// node --test front/tools/publish.test.mjs　トップの組み立てが失敗しても公開が止まらないこと、記録の一覧が合っていることを調べる
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { place } from './publish.mjs'; import { load, legacy, ROOT } from '../src/lib/works.mjs';
const repo = path.resolve(import.meta.dirname, '../..'), box = (n) => fs.mkdtempSync(path.join(os.tmpdir(), n)), put = (d, f, s) => { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), s); }, get = (d, f) => fs.readFileSync(path.join(d, f), 'utf8');
const set = () => { const a = box('new-'), b = box('last-'), pub = box('pub-'); put(a, 'index.html', '新しい'); put(a, 'games/index.html', '新しい一覧'); put(b, 'index.html', '前の'); put(b, 'games/index.html', '前の一覧'); put(pub, 'index.html', '素の'); put(pub, 'games/lab/x/index.html', 'ゲーム'); return { a, b, pub }; };
test('組み立てられたら、新しいトップになり、ゲームは変わらない', () => { const { a, b, pub } = set(); assert.equal(place(a, b, pub, repo).used, 'new'); assert.equal(get(pub, 'index.html'), '新しい'); assert.equal(get(pub, 'games/lab/x/index.html'), 'ゲーム'); });
test('組み立てられなければ、前の良い版になる', () => { const { b, pub } = set(); assert.equal(place('/nonexistent', b, pub, repo).used, 'last'); assert.equal(get(pub, 'index.html'), '前の'); });
test('前の版もなければ、素のトップのまま', () => { const { pub } = set(); assert.equal(place('/nonexistent', '/nonexistent', pub, repo).used, 'plain'); assert.equal(get(pub, 'index.html'), '素の'); });
test('ゲームやサイトのファイルと名前がぶつかる物は、置かない', () => { const { a, b, pub } = set(); put(a, 'games/lab/x/index.html', '上書き'); const r = place(a, b, pub, repo); assert.equal(r.used, 'last'); assert.match(r.why.join(), /ぶつかる/); assert.equal(get(pub, 'games/lab/x/index.html'), 'ゲーム'); });
test('記録から作る一覧は、いまの prototypes.json と sites.json の作品を1つも落とさず、中身も同じ', () => {
  for (const t of ['game', 'site']) { const { file, data } = legacy(t, repo), now = JSON.parse(get(repo, file)); assert.deepEqual(data, now, `${file}: node front/tools/lists.mjs で作り直す`); }
});
test('一覧の方だけに書き足された更新も拾う', () => {
  const d = box('repo-'); put(d, 'games/lab/prototypes.json', JSON.stringify({ prototypes: [{ id: 'a', title: 'あ', url: 'a/', thumb: 'a/t.webp', pitch: '新しい説明。', stage: '仕上げ', updated: '2026-12-30', changelog: [{ date: '2026-12-30', text: '足した' }, { date: '2026-12-24', text: '最初の公開' }] }, { id: 'b', title: 'い', url: 'b/', thumb: 'b/t.webp', pitch: '記録がまだない作品。続き。', stage: '仕上げ', updated: '2026-12-30' }] }));
  put(d, 'games/lab/a/work.json', JSON.stringify({ title: 'あ', line: '一言', kind: 'さがす', thumb: 't.webp', pitch: '古い説明。', stage: '遊べる形', updated: '2026-12-24', changelog: [{ date: '2026-12-24', text: '最初の公開' }] })); put(d, 'games/lab/c/work.json', JSON.stringify({ title: 'う', line: '一言', kind: 'さがす', thumb: 't.webp', pitch: 'う', stage: '仕上げ', updated: '2026-12-25' }));
  const [a, b, c] = load('game', d); assert.equal(a.changelog.length, 2); assert.equal(a.changelog[0].text, '足した'); assert.equal(a.pitch, '新しい説明。'); assert.equal(a.line, '一言'); assert.equal(b.line, '記録がまだない作品'); assert.equal(c.title, 'う');
});
