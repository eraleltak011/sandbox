// 朝霧の茶の村: 共有の色。ここを直して `node src/palette.mjs` で kit/palette.json と kit/palette.png を書き出す。
// 段は数字が小さいほど暗い。暗い方は青緑へ、明るい方は金色へ色相をずらしてある。
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { write } from '../../../tools/png.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), kit = path.join(here, '..', 'kit');

// [名前, 用途, 色...]  見本の png はこの順に上から1行ずつ並ぶ
export const ramps = [
  ['ink',   '輪郭',   '#17232b', '#3a4a52'],                                   // ink, ink2
  // ---- 背景用(彩度低め) ----
  ['leaf',  '背景',   '#1e3a3c', '#2e5643', '#4b7647', '#77994e', '#abbd66'],
  ['soil',  '背景',   '#3e4244', '#74634f', '#a88b60', '#d3bb84'],
  ['stone', '背景',   '#35434a', '#59696a', '#88918a', '#bcbba4'],
  ['wood',  '背景',   '#3a2d31', '#5a3e33', '#82593c', '#b48751'],
  ['tin',   '背景',   '#43565e', '#788b8c', '#b1bbb0'],
  ['rust',  '背景',   '#77402f', '#ae643c'],
  ['water', '背景',   '#234857', '#3b7383', '#73a9aa', '#cfe5da'],
  ['mist',  '背景',   '#9db8b6', '#c7d8cc', '#ecefd9'],
  ['sky',   '背景',   '#7ea4b5', '#a8c6c9', '#f1dfae'],
  ['sun',   '光',     '#f2c768', '#fceeb6'],
  // ---- キャラ用(鮮やか) ----
  ['skin',  'キャラ', '#8c4f47', '#cb8768', '#edba8d', '#f9ddb1'],
  ['hairk', 'キャラ', '#1c2231', '#353c50', '#5b647c'],                        // 黒髪
  ['hairb', 'キャラ', '#3a2329', '#6c4031', '#a36c40'],                        // 茶髪
  ['ai',    'キャラ', '#1b2b4b', '#2a4b7b', '#4376a9', '#80abca'],             // 藍
  ['aka',   'キャラ', '#5d1e2f', '#9d2e34', '#d05238', '#ef8c62'],             // 茜
  ['kara',  'キャラ', '#80561f', '#c98c24', '#efc34b'],                        // からし
  ['kina',  'キャラ', '#7b7e79', '#b6ad95', '#ded4b5', '#f7efd8'],             // 生成り
  ['cha',   'キャラ', '#2f2129', '#553427', '#7e5335'],                        // こげ茶
];
export const palette = {};
for (const [n, , ...cs] of ramps) cs.forEach((c, i) => { palette[n === 'ink' ? (i ? 'ink2' : 'ink') : n + (i + 1)] = c; });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fs.writeFileSync(path.join(kit, 'palette.json'), JSON.stringify(palette, null, 1) + '\n');
  // 見本: 1行=1ランプ、暗→明。左の細い帯は ink、右の帯は mist2 の上に置いた時の見え方
  const cw = 10, ch = 7, cols = 5, w = 4 + cols * cw + 4, h = ramps.length * (ch + 1) + 1, rgba = new Uint8Array(w * h * 4);
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const put = (x, y, c) => { const [r, g, b] = hex(c), o = (y * w + x) * 4; rgba[o] = r; rgba[o + 1] = g; rgba[o + 2] = b; rgba[o + 3] = 255; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) put(x, y, x < 4 ? palette.ink : palette.mist2);
  ramps.forEach(([, , ...cs], r) => cs.forEach((c, i) => { for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) put(4 + i * cw + x, 1 + r * (ch + 1) + y, c); }));
  write(path.join(kit, 'palette.png'), { w, h, rgba }, 8);
  console.log(Object.keys(palette).length + ' colors');
}
