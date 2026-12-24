// 町の止まった絵を作る。WebGLが動かない環境、動きを減らす設定、縦長の画面で使う
import sharp from 'sharp'; import path from 'node:path';
const D = path.resolve(import.meta.dirname, '../public/town'), f = n => path.join(D, `${n}.webp`), H = 378;
const sky = (w, stops, stars) => { let s = ''; for (let y = 0; y < 252; y += 6) { const k = y / 252, i = k < .6 ? 0 : 1, t = i ? (k - .6) / .4 : k / .6, a = stops[i], b = stops[i + 1]; s += `<rect y="${y}" width="${w}" height="6" fill="rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * t))})"/>`; } if (stars) { let r = 7; for (let i = 0; i < w / 9; i++) { r = r * 16807 % 2147483647; const x = r % w; r = r * 16807 % 2147483647; s += `<rect x="${x}" y="${r % 170}" width="1" height="1" fill="${i % 5 ? '#8c9fd0' : '#fff0c8'}"/>`; } } return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${H}">${s}</svg>`); };
const NIGHT = [[11, 16, 48], [22, 34, 79], [44, 63, 112]], DAY = [[79, 155, 208], [140, 196, 224], [210, 236, 236]];
const join = async (names, w, night) => sharp(sky(w, night ? NIGHT : DAY, night)).composite(names.flatMap(n => night ? [{ input: f(`${n}_night`) }, { input: f(`${n}_glow`), blend: 'add' }] : [{ input: f(`${n}_day`) }])).removeAlpha().png().toBuffer();
const out = async (buf, n) => { const r = await sharp(buf).webp({ quality: 88, effort: 6 }).toFile(f(n)); console.log(n, r.width, r.size); };
await out(await join(['games'], 1344, true), 'still_games'); await out(await join(['sites'], (await sharp(f('sites_day')).metadata()).width, false), 'still_sites');
const kado = ['machi', 'michishirube', 'temae'], a = await join(kado, 1344, true), b = await join(kado, 1344, false);
await out(await sharp(a).composite([{ input: await sharp(b).extract({ left: 672, top: 0, width: 672, height: H }).toBuffer(), left: 672, top: 0 }]).png().toBuffer(), 'still_split');
