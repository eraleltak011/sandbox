// できたページの調べ物。リンク切れ、絵の大きさ、置き場所、作品の抜け。だめなら組み立てを失敗にする
import fs from 'node:fs'; import path from 'node:path'; import { load, ROOT } from '../src/lib/works.mjs';
const out = path.resolve(process.argv[2] ?? 'dist'), base = (process.env.SITE_BASE ?? '/').replace(/\/?$/, '/'), bad = [], say = (f, t) => bad.push(`${f}: ${t}`);
const files = fs.readdirSync(out, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => path.relative(out, path.join(f.parentPath, f.name)));
for (const f of files) if (!/^(index\.html|games\/index\.html|sites\/index\.html|front\/.+)$/.test(f)) say(f, '決めた場所の外にある');
const has = (u) => { const p = u.slice(base.length).replace(/[?#].*/, ''), q = p === '' || p.endsWith('/') ? p + 'index.html' : p; if (fs.existsSync(path.join(out, q)) || fs.existsSync(path.join(ROOT, q))) return true; const m = /^(sites\/[^/]+)\/(.*)$/.exec(q); return !!m && fs.existsSync(path.join(ROOT, m[1], 'package.json')) && (m[2] === 'index.html' || fs.existsSync(path.join(ROOT, m[1], 'public', m[2]))); };
for (const f of files.filter((x) => x.endsWith('.html'))) {
  const h = fs.readFileSync(path.join(out, f), 'utf8'), ids = new Set([...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  for (const [, u] of h.matchAll(/\s(?:href|src)="([^"]+)"/g)) { if (u.startsWith('#')) { if (!ids.has(u.slice(1))) say(f, `行き先がない ${u}`); } else if (/^https?:/.test(u)) say(f, `外の物を読んでいる ${u}`); else if (!u.startsWith(base) || !has(u)) say(f, `リンク切れ ${u}`); else if (/^(games|sites)\/#./.test(u.slice(base.length)) && !fs.readFileSync(path.join(out, u.slice(base.length).split('#')[0], 'index.html'), 'utf8').includes(`id="${u.split('#')[1]}"`)) say(f, `行き先がない ${u}`); }
  for (const [, s] of h.matchAll(/srcset="([^"]+)"/g)) for (const u of s.split(',')) if (!has(u.trim().split(' ')[0])) say(f, `絵がない ${u}`);
  for (const [t] of h.matchAll(/<img[^>]*>/g)) { if (!/\swidth=/.test(t) || !/\sheight=/.test(t)) say(f, `大きさのない絵 ${t.slice(0, 80)}`); if (!/\salt(=|\s|>)/.test(t)) say(f, `alt のない絵 ${t.slice(0, 80)}`); }
  if ((h.match(/<h1[\s>]/g) ?? []).length !== 1) say(f, 'h1 が1つではない'); if (/〔|undefined|\[object/.test(h)) say(f, '書きかけの字が残っている');
}
for (const [type, page] of [['game', 'games'], ['site', 'sites']]) { const h = fs.readFileSync(path.join(out, page, 'index.html'), 'utf8'); for (const w of load(type)) if (!h.includes(`href="${base}${w.dir}"`)) say(page, `${w.title} への入口がない`); }
if (bad.length) { console.error(bad.join('\n')); process.exit(1); } console.log(`調べ物は全部通った（${files.length}ファイル、${Math.round(files.reduce((n, f) => n + fs.statSync(path.join(out, f)).size, 0) / 1024)}KB）`);
