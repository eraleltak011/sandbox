// 使う字だけを書体（IBM Plex Sans JP、SIL OFL 1.1）から抜き出して public/front/f/ に置く。組み立てのたびに作り直す
import fs from 'node:fs'; import path from 'node:path'; import subset from 'subset-font'; import { load } from '../src/lib/works.mjs';
const top = path.resolve(import.meta.dirname, '..'); process.chdir(top);
const src = fs.readdirSync('src', { recursive: true }).filter((f) => /\.(astro|js|mjs|md)$/.test(f)).map((f) => fs.readFileSync(path.join('src', f), 'utf8')).join('');
const text = [...new Set(src + JSON.stringify([load('game'), load('site')]) + Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join(''))].filter((c) => c >= ' ').join('');
const from = 'node_modules/@fontsource/ibm-plex-sans-jp', to = 'public/front/f'; fs.mkdirSync(to, { recursive: true });
for (const w of [400, 700]) for (const [s, end] of [['japanese', ''], ['latin', '-l']]) { const out = await subset(fs.readFileSync(`${from}/files/ibm-plex-sans-jp-${s}-${w}-normal.woff2`), text, { targetFormat: 'woff2' }); fs.writeFileSync(`${to}/px${w}${end}.woff2`, out); console.log(`px${w}${end}`, out.length); }
fs.copyFileSync(`${from}/LICENSE`, `${to}/OFL.txt`);
