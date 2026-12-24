// できたページの調べ物。npm run build のあとに node tools/check.mjs
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import { koyomi } from '../src/lib/koyomi.js';
const D = path.resolve(import.meta.dirname, '../dist'), B = process.env.SITE_BASE ?? '/';
const pages = fs.readdirSync(D, { recursive: true }).map(String).filter((f) => f.endsWith('.html')); assert.equal(pages.length, 5);
const ids = new Set([...fs.readFileSync(path.join(D, 'hito/index.html'), 'utf8').matchAll(/<article id="([^"]+)"/g)].map((m) => m[1])); assert.equal(ids.size, 10);
for (const f of pages) {
  const h = fs.readFileSync(path.join(D, f), 'utf8').replaceAll('<wbr>', '');
  assert.ok(h.includes('これは架空の番組'), f); assert.ok(h.includes('#sites-street'), f); assert.equal((h.match(/<h1/g) ?? []).length, 1, f);
  assert.ok(!/href="(tel|mailto):|<form|<input|fetch\(|sendBeacon|(src|href)="https?:/.test(h), f);
  for (const m of h.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if (m[1].includes('#sites-street') || m[1][0] === '#') continue;
    assert.ok(m[1].startsWith(B), m[1]); const [u, k] = m[1].slice(B.length).split('#');
    assert.ok(fs.existsSync(path.join(D, u.endsWith('/') || !u ? u + 'index.html' : u)), `${f}: ${m[1]}`); if (k) assert.ok(ids.has(k), k);
  }
}
const t = (s) => koyomi(Date.parse(s + '+09:00')), hi = (k) => `${k.nen}/${k.tsuki}/${k.hi}${k.yobi} ${k.state}`;
assert.equal(hi(t('2026-12-25T04:00:00')), '101/12/30水 mae'); assert.equal(hi(t('2026-12-30T19:59:00')), '101/12/30水 mae');
assert.equal(hi(t('2026-12-30T20:00:00')), '101/12/30水 nama'); assert.equal(hi(t('2026-12-30T20:54:00')), '101/12/30水 nokori');
assert.equal(hi(t('2026-12-30T21:00:00')), '102/1/6水 mae'); console.log('5ページ、リンク、暦はすべてよし');
