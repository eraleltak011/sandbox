// サイトの通りを公開用のフォルダにまとめる。
//   node sites/tools/publish.mjs build 出力先   … package.json のあるサイトだけを組み立てる
//   node sites/tools/publish.mjs place 組み立てた物 公開先 … 素のサイトを写し、組み立てた物を並べる
// 組み立てに失敗したサイトは「工事中」のページになり、ゲームとほかのサイトはそのまま公開される。
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SITES = process.env.SITES_DIR ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.env.SITES_BASE ?? '/sandbox/sites/';
const MINUTES = 4;
const isDir = (p) => fs.statSync(p).isDirectory();
export const listSites = (dir = SITES) => fs.readdirSync(dir).filter((f) => isDir(path.join(dir, f)) && f !== 'tools' && f !== 'tests').sort();
export const needsBuild = (id, dir = SITES) => fs.existsSync(path.join(dir, id, 'package.json'));

// 組み立ての間は、公開の鍵などを環境変数から外す
const cleanEnv = (id) => ({
  PATH: process.env.PATH, HOME: process.env.HOME, LANG: 'C.UTF-8', CI: '1', NODE_ENV: 'production',
  ...Object.fromEntries(['HTTPS_PROXY', 'HTTP_PROXY', 'NO_PROXY', 'NODE_EXTRA_CA_CERTS', 'npm_config_cache'].filter((k) => process.env[k]).map((k) => [k, process.env[k]])),
  ASTRO_TELEMETRY_DISABLED: '1', NEXT_TELEMETRY_DISABLED: '1', SITE_BASE: `${BASE}${id}/`,
});
const run = (cmd, args, cwd, id) => {
  const r = spawnSync(cmd, args, { cwd, env: cleanEnv(id), stdio: 'inherit', timeout: MINUTES * 60e3 });
  if (r.error?.code === 'ETIMEDOUT') throw new Error(`${cmd} ${args.join(' ')} が${MINUTES}分で終わらなかった`);
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')} が失敗した（${r.status ?? r.signal}）`);
};
const noLinks = (dir) => { for (const f of fs.readdirSync(dir, { recursive: true, withFileTypes: true })) if (f.isSymbolicLink()) throw new Error(`組み立てた物にリンクがある: ${f.name}`); };

export function build(out) {
  const failed = [];
  fs.mkdirSync(out, { recursive: true });
  for (const id of listSites().filter((s) => needsBuild(s))) {
    const from = path.join(SITES, id), dist = path.join(from, 'dist');
    console.log(`\n== ${id}`);
    try {
      if (!fs.existsSync(path.join(from, 'package-lock.json'))) throw new Error('package-lock.json がない');
      fs.rmSync(dist, { recursive: true, force: true });
      run('npm', ['ci', '--ignore-scripts', '--include=dev', '--no-audit', '--no-fund'], from, id);
      run('npm', ['run', 'build'], from, id);
      if (!fs.existsSync(path.join(dist, 'index.html'))) throw new Error('dist/index.html がない');
      noLinks(dist);
      fs.cpSync(dist, path.join(out, id), { recursive: true });
    } catch (e) {
      failed.push(id);
      console.log(`::warning title=${id} を組み立てられなかった::${e.message}`);
    }
  }
  return failed;
}

const kojichu = (id) => `<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>工事中</title><style>body{margin:0;min-height:100svh;display:grid;place-content:center;gap:1rem;padding:1.5rem;font:1rem/1.8 system-ui,sans-serif;text-align:center}a{display:inline-block;padding:.75rem 1rem;color:inherit}</style><h1>ただいま工事中です</h1><p>このサイト（${id}）は直しているところです。</p><p><a href="../../#sites-street">通りへもどる</a></p></html>\n`;

export function place(built, dest) {
  const missing = [];
  fs.mkdirSync(dest, { recursive: true });
  for (const f of fs.readdirSync(SITES)) if (!isDir(path.join(SITES, f)) && !f.startsWith('.') && f !== 'README.md' && !f.includes('.test.')) fs.copyFileSync(path.join(SITES, f), path.join(dest, f));
  for (const id of listSites()) {
    const to = path.join(dest, id);
    if (!needsBuild(id)) {
      fs.cpSync(path.join(SITES, id), to, { recursive: true, filter: (p) => { const b = path.basename(p); return !(['tests', 'tools', 'README.md'].includes(b) || b.includes('.test.')); } });
    } else if (fs.existsSync(path.join(built, id, 'index.html'))) {
      fs.cpSync(path.join(built, id), to, { recursive: true });
    } else {
      fs.mkdirSync(to, { recursive: true }); fs.writeFileSync(path.join(to, 'index.html'), kojichu(id)); missing.push(id);
    }
  }
  return missing;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [, , what, a, b] = process.argv;
  const bad = what === 'build' ? build(path.resolve(a)) : what === 'place' ? place(path.resolve(a), path.resolve(b)) : null;
  if (!bad) { console.error('build か place を付けてください'); process.exit(2); }
  console.log(bad.length ? `できなかったサイト: ${bad.join('、')}` : 'すべてそろった');
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `failed=${bad.join(' ')}\n`);
}
