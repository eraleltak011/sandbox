// 使う字だけを書体（IBM Plex Sans JP、LINE Seed JP、Jost。どれも SIL OFL 1.1）から抜き出して public/front/f/ に置く。組み立てのたびに作り直す
import fs from 'node:fs'; import path from 'node:path'; import subset from 'subset-font'; import { load } from '../src/lib/works.mjs';
const top = path.resolve(import.meta.dirname, '..'); process.chdir(top);
const src = fs.readdirSync('src', { recursive: true }).filter((f) => /\.(astro|js|mjs|md)$/.test(f)).map((f) => fs.readFileSync(path.join('src', f), 'utf8')).join('');
const text = [...new Set(src + JSON.stringify([load('game'), load('site')]) + Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join(''))].filter((c) => c >= ' ').join('');
const from = 'node_modules/@fontsource/ibm-plex-sans-jp', to = 'public/front/f'; fs.mkdirSync(to, { recursive: true });
for (const w of [400, 700]) for (const [s, end] of [['japanese', ''], ['latin', '-l']]) { const out = await subset(fs.readFileSync(`${from}/files/ibm-plex-sans-jp-${s}-${w}-normal.woff2`), text, { targetFormat: 'woff2' }); fs.writeFileSync(`${to}/px${w}${end}.woff2`, out); console.log(`px${w}${end}`, out.length); }
fs.copyFileSync(`${from}/LICENSE`, `${to}/OFL.txt`);
// 帯と題の太い字（LINE Seed JP）は、作品の名前と種類、ページの短い字だけ。欧文の題（Jost）は手前で絞ってある
const names = [...load('game'), ...load('site')].map((w) => w.title + w.kind).join(''), seed = await subset(fs.readFileSync('src/type/LINESeedJP-800.woff2'), [...new Set(`${names}試作通り新着新しい作品ゲームサイト全本軒面ーで遊ぶを見る・背景ABGS-0123456789`)].join(''), { targetFormat: 'woff2' });
fs.writeFileSync(`${to}/obi.woff2`, seed); console.log('obi', seed.length); fs.copyFileSync('src/type/Jost-700.woff2', `${to}/en.woff2`); for (const f of ['LINESeedJP', 'Jost']) fs.copyFileSync(`src/type/OFL-${f}.txt`, `${to}/OFL-${f}.txt`);
