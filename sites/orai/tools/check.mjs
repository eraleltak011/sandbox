// 組み立てたあとに見る。node tools/check.mjs [distの場所] [URLの頭]
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict';
const D = process.argv[2] ?? 'dist', B = process.argv[3] ?? '/';
const files = fs.readdirSync(D, { recursive: true }).map(String), htmls = files.filter((f) => f.endsWith('.html'));
assert.equal(htmls.length, 50);
for (const f of htmls) {
  const h = fs.readFileSync(path.join(D, f), 'utf8');
  assert.match(h, /架空/, f); const back = h.match(/href="([./]*#sites-street)"/)?.[1], depth = f.split('/').length - 1; assert.equal(back, '../'.repeat(depth) + '../../#sites-street', `${f}: 通りへ戻るリンク`);
  assert.doesNotMatch(h, /href="(tel|mailto):|<form[^>]*action=|(src|href)="https?:/, f);
  for (const [, u0] of h.matchAll(/(?:src|href)="([^"#]+)[^"]*"/g)) {
    if (u0.startsWith('../') || u0.startsWith('#')) continue; assert.ok(u0.startsWith(B), `${f}: ${u0}`);
    const p = path.join(D, u0.slice(B.length)); assert.ok(fs.existsSync(u0.endsWith('/') ? path.join(p, 'index.html') : p), `${f}: ${u0} がない`);
  }
}
// 盤どうしのつながり（借りている音）と、曜日
const d = JSON.parse(fs.readFileSync(path.join(D, 'index.html'), 'utf8').match(/id="daicho">(.*?)<\/script>/s)[1]);
assert.equal(d.dai.length, 38); assert.equal(new Set(d.dai.map((b) => b.id)).size, 38);
for (const b of d.dai) { for (const s of ['', '-s']) assert.ok(fs.existsSync(path.join(D, `j/${b.id}${s}.webp`)), b.id); assert.ok(b.p > 0 && b.men[0].length && b.men[1].length && d.BUNRUI.some((g) => g.id === b.h), b.id); }
const top = fs.readFileSync(path.join(D, 'index.html'), 'utf8');
for (const [, day, y] of top.matchAll(/<time datetime="([\d-]+)">[^<]*<small>(.)<\/small>/g)) assert.equal(y, '日月火水木金土'[new Date(day + 'T00:00:00Z').getUTCDay()], day);
for (const f of files.filter((x) => x.endsWith('.js'))) { const s = fs.readFileSync(path.join(D, f), 'utf8'); assert.doesNotMatch(s, /sendBeacon|localStorage\.setItem/, f); }
const own = fs.readdirSync(new URL('../src/lib/', import.meta.url)).map((f) => fs.readFileSync(new URL('../src/lib/' + f, import.meta.url), 'utf8')).join('\n'); assert.doesNotMatch(own, /\bfetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage/);
console.log(`${htmls.length}ページ、38枚、リンクと絵と曜日はそろっている`);
