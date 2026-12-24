// 使う字だけを書体から抜き出して public/f/ に置く。作品の題や説明が変わったら、組み立てのたびに作り直される
import fs from 'node:fs'; import path from 'node:path'; import subset from 'subset-font';
import { LOOK } from '../src/lib/look.js';
const top = path.resolve(import.meta.dirname, '..'), root = path.resolve(top, '..'), nm = path.join(top, 'node_modules/@fontsource');
const FACES = { dot: 'dotgothic16', ud: 'biz-udpgothic', udb: 'biz-udpgothic:700', cherry: 'cherry-bomb-one', reggae: 'reggae-one', antique: 'shippori-antique', mochiy: 'mochiy-pop-one', kaisei: 'kaisei-decol:700', dela: 'dela-gothic-one', zen: 'zen-antique', boku: 'yuji-boku' };
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const works = [...JSON.parse(fs.readFileSync(path.join(root, 'games/lab/prototypes.json'))).prototypes, ...JSON.parse(fs.readFileSync(path.join(root, 'sites/sites.json'))).sites];
const all = [...new Set(walk(path.join(top, 'src')).filter(f => /\.(astro|svelte|js|md)$/.test(f)).map(f => fs.readFileSync(f, 'utf8')).join('') + works.map(w => w.title + w.pitch + w.stage + (w.verb ?? '')).join('') + '0123456789月日更新' + fs.readFileSync(path.join(root, 'games/lab/prototypes.json'), 'utf8'))].filter(c => c >= ' ').join('');
fs.rmSync(path.join(top, 'public/f'), { recursive: true, force: true }); fs.mkdirSync(path.join(top, 'public/f'), { recursive: true });
let css = '';
for (const [id, spec] of Object.entries(FACES)) {
  const [pkg, w = '400'] = spec.split(':'), text = ['dot', 'ud', 'udb'].includes(id) ? all : works.filter(p => LOOK[p.id]?.face === id).map(p => p.title).join(''); if (!text) continue;
  const dir = path.join(nm, pkg, 'files'), pick = ['japanese', 'latin'].map(s => path.join(dir, `${pkg}-${s}-${w}-normal.woff2`)).filter(f => fs.existsSync(f));
  for (const f of pick) { const s = /latin/.test(f) ? [...text].filter(c => c < '\u0250').join('') : text; if (!s) continue; const out = await subset(fs.readFileSync(f), s, { targetFormat: 'woff2' }), name = `${id}${/latin/.test(f) ? '-l' : ''}.woff2`; fs.writeFileSync(path.join(top, 'public/f', name), out);
    css += `@font-face{font-family:f-${id === 'udb' ? 'ud' : id};src:url(${name}) format("woff2");font-weight:${id === 'udb' ? 700 : id === 'ud' ? 400 : '100 900'};font-display:swap${/latin/.test(f) ? ';unicode-range:U+20-24F' : ''}}\n`; console.log(name, out.length); }
  fs.copyFileSync(path.join(nm, pkg, 'LICENSE'), path.join(top, 'public/f', `${pkg}-OFL.txt`));
}
fs.writeFileSync(path.join(top, 'public/f/fonts.css'), css);
