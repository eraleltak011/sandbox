// トップと一覧を公開の場所へ置く。node front/tools/publish.mjs build <出す所> ／ place <できた物> <前の良い版> <公開の場所>
// 組み立てられなかったら前の良い版、それもなければ、もとからある素のトップ（index.html）のまま公開する
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { fill, writeLists } from './lists.mjs';
const FRONT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), REPO = path.resolve(FRONT, '..');
const walk = (d) => fs.readdirSync(d, { recursive: true, withFileTypes: true }).filter((f) => !f.isDirectory()).map((f) => { if (f.isSymbolicLink()) throw new Error(`リンクがある: ${f.name}`); return path.relative(d, path.join(f.parentPath, f.name)); });

export function build(out, { base = process.env.SITE_BASE ?? '/sandbox/', minutes = 5 } = {}) {
  // 組み立ての間は、公開の鍵などを環境変数から外す
  const env = { PATH: process.env.PATH, HOME: process.env.HOME, LANG: 'C.UTF-8', CI: '1', ASTRO_TELEMETRY_DISABLED: '1', SITE_BASE: base, ...Object.fromEntries(['HTTPS_PROXY', 'HTTP_PROXY', 'NO_PROXY', 'NODE_EXTRA_CA_CERTS', 'npm_config_cache'].filter((k) => process.env[k]).map((k) => [k, process.env[k]])) };
  for (const args of [['ci', '--ignore-scripts', '--no-audit', '--no-fund'], ['run', 'build']]) { const r = spawnSync('npm', args, { cwd: FRONT, env, stdio: 'inherit', timeout: minutes * 60e3 }); if (r.status !== 0) throw new Error(`npm ${args.join(' ')} が失敗した（${r.status ?? r.signal}）`); }
  walk(path.join(FRONT, 'dist')); fs.cpSync(path.join(FRONT, 'dist'), out, { recursive: true });
}
/** 置ける物なら置く。index.html 以外で、すでにあるファイルと名前がぶつかったら置かない */
function put(from, dest) {
  if (!fs.existsSync(path.join(from, 'index.html'))) throw new Error('index.html がない');
  const files = walk(from), hit = files.filter((f) => f !== 'index.html' && fs.existsSync(path.join(dest, f))); if (hit.length) throw new Error(`名前がぶつかる: ${hit.slice(0, 5).join('、')}`);
  for (const f of files) { fs.mkdirSync(path.dirname(path.join(dest, f)), { recursive: true }); fs.copyFileSync(path.join(from, f), path.join(dest, f)); }
}
export function place(built, last, dest, root = REPO) {
  let used = 'plain'; const why = [], broken = [];
  // 試作室と前のトップが読む一覧を、作品ごとの記録から作る。記録のこわれた作品は、一覧から抜けるだけで、ページは残る
  try { writeLists(dest, root, broken); const top = path.join(dest, 'index.html'); if (fs.existsSync(top)) fs.writeFileSync(top, fill(fs.readFileSync(top, 'utf8'), root, [])); } catch (e) { why.push(`一覧: ${e.message}`); }
  for (const [name, dir] of [['new', built], ['last', last]]) { try { put(dir, dest); used = name; break; } catch (e) { why.push(`${name}: ${e.message}`); } }
  return { used, why: [...broken, ...why] };
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [, , what, ...a] = process.argv, d = a.map((x) => path.resolve(x));
  if (what === 'build') build(d[0]);
  else if (what === 'place') { const r = place(d[0], d[1], d[2]); console.log({ new: '新しいトップを置いた', last: '前の良い版を置いた', plain: '素のトップのまま' }[r.used], r.why.join(' ')); if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `used=${r.used}\nwhy=${r.why.join(' ').replace(/\n/g, ' ')}\n`); }
  else { console.error('build か place を付けてください'); process.exit(2); }
}
