// node --test sites/tools/publish.test.mjs
// 小さなサイトを3つ作り、1つが壊れていても、ほかがそのまま公開できるかを調べる。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const tool = fileURLToPath(new URL('./publish.mjs', import.meta.url));
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sites-')), sites = path.join(root, 'sites'), built = path.join(root, 'built'), pub = path.join(root, 'pub');
const put = (p, s) => { const f = path.join(sites, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
const app = (id, build) => {
  put(`${id}/package.json`, JSON.stringify({ name: id, version: '1.0.0', private: true, scripts: { build } }));
  put(`${id}/package-lock.json`, JSON.stringify({ name: id, version: '1.0.0', lockfileVersion: 3, packages: { '': { name: id, version: '1.0.0' } } }));
};
put('sites.json', '{}'); put('sites.test.mjs', ''); put('tools/x.mjs', '');
put('plain/index.html', '素のHTML'); put('plain/tools/make.py', ''); put('plain/README.md', '');
app('good', 'node make.mjs'); put('good/make.mjs', "import fs from 'node:fs';fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/index.html',process.env.SITE_BASE+' '+(process.env.SECRET_KEY??'鍵なし'))");
app('broken', 'node -e "process.exit(1)"');
app('nolock', 'true'); fs.rmSync(path.join(sites, 'nolock/package-lock.json'));
const go = (...a) => spawnSync(process.execPath, [tool, ...a], { env: { ...process.env, SITES_DIR: sites, SECRET_KEY: 'ひみつ', GITHUB_OUTPUT: path.join(root, 'out.txt') }, encoding: 'utf8' });
const read = (p) => fs.readFileSync(path.join(pub, p), 'utf8');

test('組み立ては、壊れたサイトがあっても最後まで進む', () => {
  const r = go('build', built); assert.equal(r.status, 0, r.stderr);
  assert.match(fs.readFileSync(path.join(root, 'out.txt'), 'utf8'), /failed=broken nolock/);
});
test('並べると、素のサイトも組み立てたサイトもあり、壊れた所だけ工事中になる', () => {
  assert.equal(go('place', built, pub).status, 0);
  assert.equal(read('plain/index.html'), '素のHTML'); assert.equal(read('good/index.html'), '/sandbox/sites/good/ 鍵なし');
  for (const id of ['broken', 'nolock']) { assert.match(read(`${id}/index.html`), /工事中/); assert.match(read(`${id}/index.html`), /#sites-street/); }
  for (const p of ['tools', 'sites.test.mjs', 'plain/tools', 'plain/README.md', 'good/package.json', 'good/make.mjs']) assert.ok(!fs.existsSync(path.join(pub, p)), p);
  assert.ok(fs.existsSync(path.join(pub, 'sites.json')));
});
test('組み立てが丸ごと届かなくても、素のサイトは公開できる', () => {
  const p2 = path.join(root, 'pub2'); assert.equal(go('place', path.join(root, 'ない'), p2).status, 0);
  assert.ok(fs.existsSync(path.join(p2, 'plain/index.html'))); assert.match(fs.readFileSync(path.join(p2, 'good/index.html'), 'utf8'), /工事中/);
});
