// node tools/build.mjs [--fonts]   src/ と ../../soko.json の scenes から、kado.js と index.html を作る。
// 先に npm ci。--fonts は、ページの字が増えたときだけ（Python の fonttools と brotli が要る）。
import esbuild from 'esbuild'; import { createHash } from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(HERE, '..'), here = (...p) => path.join(HERE, ...p), out = (...p) => path.join(OUT, ...p);
const scenes = JSON.parse(fs.readFileSync(path.join(OUT, '../soko.json'), 'utf8')).scenes;
await esbuild.build({ entryPoints: [here('src/ui.js')], bundle: true, minify: true, format: 'iife', outfile: out('kado.js'), loader: { '.png': 'dataurl' }, target: 'es2022', legalComments: 'inline' });
let page = fs.readFileSync(here('src/page.html'), 'utf8');
if (process.argv.includes('--fonts')) { // ページで使う字だけを抜き出す
  const chars = [...new Set(page + fs.readFileSync(here('src/ui.js'), 'utf8') + JSON.stringify(scenes) + 'かし本ほん百円宵町')].join(''), txt = here('chars.tmp'); fs.writeFileSync(txt, chars); fs.mkdirSync(out('fonts'), { recursive: true });
  for (const [to, pkg, w] of [['kanban', 'dela-gothic-one', 400], ['page-400', 'zen-kaku-gothic-new', 400], ['page-700', 'zen-kaku-gothic-new', 700]]) { const parts = ['japanese', 'latin'].map((s) => { const f = here(`${to}-${s}.tmp.ttf`); execFileSync('python3', ['-m', 'fontTools.subset', here(`node_modules/@fontsource/${pkg}/files/${pkg}-${s}-${w}-normal.woff2`), `--text-file=${txt}`, `--output-file=${f}`]); return f; }), m = here(to + '.tmp.ttf'); execFileSync('python3', ['-m', 'fontTools.merge', ...parts, `--output-file=${m}`]); execFileSync('python3', ['-m', 'fontTools.ttLib.woff2', 'compress', '-o', out('fonts', to + '.woff2'), m]); for (const f of [...parts, m]) fs.rmSync(f); }
  fs.rmSync(txt);
}
// 版の印。更新した直後に、古い js や絵が混ざらない
const h = createHash('sha1'); for (const f of ['kado.js', ...scenes.map((s) => `img/${s.id}.webp`), ...fs.readdirSync(out('fonts')).sort().map((f) => 'fonts/' + f)]) h.update(f).update(fs.readFileSync(out(f))); const V = '?v=' + h.update(JSON.stringify(scenes)).digest('hex').slice(0, 8);
page = page.replace('/*DATA*/', () => `window.KADO=${JSON.stringify(scenes).replaceAll('<', '\\u003c')};window.KADO_V="${V}"`).replace('src="kado.js"', `src="kado.js${V}"`).replaceAll('.woff2)', `.woff2${V})`); fs.writeFileSync(out('index.html'), page);
console.log(scenes.length + '場面', 'kado.js', fs.statSync(out('kado.js')).size, V);
