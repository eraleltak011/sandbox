// 組み立てたあとに見る。node tools/check.mjs [distの場所] [URLの頭]
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
const D = process.argv[2] ?? 'dist', B = process.argv[3] ?? '/';
const files = fs.readdirSync(D, { recursive: true }).map(String), htmls = files.filter((f) => f.endsWith('.html'));
for (const f of htmls) {
  const h = fs.readFileSync(path.join(D, f), 'utf8');
  assert.match(h, /架空/, f); assert.ok(h.includes('../../#sites-street'), `${f}: 通りへ戻るリンク`);
  assert.doesNotMatch(h, /href="(tel|mailto):|<form|(src|href)="https?:/, f);
  for (const [, u] of h.matchAll(/(?:src|href)="([^"#]+)"/g)) {
    if (u.includes('../../')) continue;
    assert.ok(u.startsWith(B), `${f}: ${u}`); const p = path.join(D, u.slice(B.length)); assert.ok(fs.existsSync(p.endsWith('/') || p === D ? path.join(p, 'index.html') : p), `${f}: ${u} がない`);
  }
  for (const [, u, id] of h.matchAll(/href="([^"#]*)#([^"]+)"/g)) {
    if (u.includes('../../')) continue; if (id.startsWith('h') && u.endsWith('kagi/')) { assert.match(fs.readFileSync(path.join(D, 'kagi/index.html'), 'utf8'), new RegExp(`data-no="${id.slice(1)}"`), id); continue; }
    const t = u ? fs.readFileSync(path.join(D, u.slice(B.length), 'index.html'), 'utf8') : h; assert.ok(t.includes(`id="${id}"`), `${f}: #${id} がない`);
  }
  for (const [, set] of h.matchAll(/srcset="([^"]+)"/g)) for (const s of set.split(', ')) assert.ok(fs.existsSync(path.join(D, s.split(' ')[0].slice(B.length))), s);
  for (const [, d, y] of h.matchAll(/<time datetime="([\d-]+)"[^>]*><b[^>]*>[^<]*<\/b><span[^>]*>(.)曜/g)) assert.equal(y, '日月火水木金土'[new Date(d + 'T00:00:00Z').getUTCDay()], d);
}
for (const f of files.filter((x) => x.endsWith('.js'))) assert.doesNotMatch(fs.readFileSync(path.join(D, f), 'utf8'), /\bfetch\(|XMLHttpRequest|sendBeacon/, f);
console.log(`${htmls.length}ページ、リンクと写真と曜日はそろっている`);
