// 作品を足したり直したりしたときの検査。node tools/check.mjs（全部） ／ node tools/check.mjs <ID>（その作品だけ）
// 部品の準備（npm ci）は要らない。表示まで確かめるときは docs/publish.md の「手元で確かめる」
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { KINDS, wrong } from '../front/src/lib/works.mjs';
const ROOT = process.env.SANDBOX ?? path.resolve(import.meta.dirname, '..'), only = process.argv[2], bad = [], tip = [], seen = new Map();
const has = (...p) => fs.existsSync(path.join(ROOT, ...p)), read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');
const SKIP = new Set(['node_modules', 'dist', 'tools', 'tests', 'vendor', '.astro']);
const walk = (d) => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap((f) => (SKIP.has(f.name) ? [] : f.isDirectory() ? walk(path.posix.join(d, f.name)) : [path.posix.join(d, f.name)]));
// webp の幅と高さ
const size = (f) => { const b = fs.readFileSync(path.join(ROOT, f)), k = b.toString('latin1', 12, 16); return k === 'VP8 ' ? [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383] : k === 'VP8L' ? [1 + (b.readUInt32LE(21) & 16383), 1 + (b.readUInt32LE(21) >> 14 & 16383)] : k === 'VP8X' ? [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)] : [0, 0]; };
const works = Object.entries(KINDS).flatMap(([type, { dir }]) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).filter((f) => f.isDirectory() && !['tools', 'tests'].includes(f.name)).map((f) => ({ type, id: f.name, dir: `${dir}${f.name}` }))).filter((w) => ['work.json', 'index.html', 'package.json'].some((f) => has(w.dir, f)));

for (const { type, id, dir } of works) {
  const ng = (t) => { if (!only || only === id) bad.push(`${dir}: ${t}`); }, hint = (t) => { if (!only || only === id) tip.push(`${dir}: ${t}`); }, made = has(dir, 'package.json');
  if (!/^[a-z][a-z0-9-]*$/.test(id)) ng('フォルダの名前は、小文字の英字で始め、英字と数字と - だけにする');
  if (seen.has(id)) ng(`${seen.get(id)} と同じ名前`); seen.set(id, dir);
  if (!has(dir, 'work.json')) { ng('work.json がない。書き方は docs/add.md'); continue; }
  let w; try { w = JSON.parse(read(dir, 'work.json')); } catch (e) { ng(`work.json が読めない（${e.message}）`); continue; }
  wrong(type, w).forEach((t) => ng(`work.json: ${t}`));
  if (!('order' in w) && !w.opened) ng('work.json: opened（足した日時）がない。同じ日に足した物の順番に使う');
  if (w.line && [...w.line].length > 34) hint(`line は30字くらいまで（今は${[...w.line].length}字）`);
  if (made) { for (const f of ['package-lock.json', 'tools/check.mjs']) if (!has(dir, f)) ng(`${f} がない`); if (type === 'game') ng('ゲームは組み立てずに動く形で置く'); } else if (!has(dir, 'index.html')) ng('index.html がない');
  if (w.thumb && !has(dir, made ? 'public' : '', w.thumb)) ng(`小さい絵 ${w.thumb} がない`);
  const [a, b] = ['wide', 'tall'].map((n) => has(dir, 'cover', `${n}.webp`));
  if (a !== b) ng('表紙は cover/wide.webp と cover/tall.webp の両方がいる'); else if (!a) hint('表紙がないので、小さい絵が代わりに出る');
  else for (const [n, r] of [['wide', 16 / 9], ['tall', 4 / 5]]) { const [x, y] = size(`${dir}/cover/${n}.webp`); if (Math.abs(x / y - r) > .02) ng(`cover/${n}.webp の形がちがう（${x}×${y}。${n === 'wide' ? '1600×900' : '1080×1350'} の形にする）`); }
  if (has(dir, 'cover/title.svg') && !has(dir, 'cover/pic.webp')) ng('cover/title.svg を使うなら cover/pic.webp もいる');
  const code = walk(dir).filter((f) => /\.(html|js|mjs|ts|css|astro|svelte|jsx|tsx)$/.test(f) && !f.includes('.test.')).map((f) => [f, read(f)]);
  // ほかの作品を読んでいないか。開くだけのリンク（href）はよい
  for (const [f, t] of code) for (const [, a, u] of t.matchAll(/(href=)?["'`(]((?:\.\.\/)+[^"'`)\s]+)/g)) {
    if (a && /(\/|\.html)([?#].*)?$/.test(u)) continue;
    const to = path.posix.join(path.posix.dirname(f), u), o = works.find((x) => x.id !== id && to.startsWith(`${x.dir}/`));
    if (o) ng(`${path.posix.relative(dir, f)} が ${o.dir} の物を読んでいる。自分のフォルダに写して使う`);
  }
  if (type === 'site' && !made) {   // 組み立てるサイトの中身は、そのサイトの tools/check.mjs が見る
    const t = code.map(([, s]) => s).join('');
    if (!/架空/.test(t)) ng('架空の見本だと分かる言葉がない'); if (!t.includes('../../#sites-street')) ng('一覧へ戻るリンク ../../#sites-street がない');
    if (/href="(tel|mailto):|\bfetch\(|XMLHttpRequest|sendBeacon|<form[^>]*action=|(src|href)="https?:/.test(t)) ng('外へ送る物か、外から読む物がある');
  }
}
if (only && ![...seen.keys()].includes(only)) bad.push(`${only} という作品がない`);
const kept = spawnSync('git', ['ls-files', 'games/lab/prototypes.json', 'sites/sites.json'], { cwd: ROOT, encoding: 'utf8' }).stdout?.trim();
if (kept) bad.push(`${kept.replace('\n', ' と ')} は公開のときに作る物。中身を作品の work.json へ移し、git rm --cached で外す`);
tip.forEach((t) => console.log(`気づき  ${t}`)); bad.forEach((t) => console.log(`直す    ${t}`));
let ok = !bad.length;
if (!only) { const r = spawnSync(process.execPath, ['--test', '--test-reporter=dot', ...['front/tools/publish.test.mjs', 'sites/tools/publish.test.mjs', 'games/lab/street.test.mjs', 'sites/sites.test.mjs'].map((f) => path.join(import.meta.dirname, '..', f))], { stdio: 'inherit' }); ok &&= r.status === 0; }
console.log(ok ? `検査は全部通った（${only ?? `${works.length}作品`}）` : '直す所がある'); process.exit(ok ? 0 : 1);
