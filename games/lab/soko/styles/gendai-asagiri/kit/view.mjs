// node A/kit/view.mjs 絵.json 出力.png   全コマ(明るい背景と暗い背景、3倍)、等倍に近い2倍、顔の拡大(6倍)を1枚にまとめる
import fs from 'node:fs'; import { render } from '../../../js/draw.js'; import * as png from '../../../tools/png.mjs'; import { PAL } from './kit.mjs';
const [src, out] = process.argv.slice(2), s = JSON.parse(fs.readFileSync(src, 'utf8')), [w, h] = s.size, rgb = (k) => [1, 3, 5].map((i) => parseInt(PAL[k].slice(i, i + 2), 16));
const rows = s.anims ? Object.values(s.anims).map((a) => a.frames) : Object.values(s.faces).map((q) => [q.closed, q.open, q.blink].filter(Boolean)), F = {}; for (const id of rows.flat()) F[id] = render({ ...s, draw: s.frames[id].draw });
const sprite = s.kind === 'sprite', Z = sprite ? 3 : 2, N = Math.max(...rows.map((r) => r.length)), first = rows[0][0];
// 顔の範囲: 操作キャラは絵の上半分、会話絵は真ん中
const face = sprite ? (() => { let t = h, l = w, r = 0; const f = F[first]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (f.rgba[(y * w + x) * 4 + 3]) { t = Math.min(t, y); l = Math.min(l, x); r = Math.max(r, x); } return [Math.max(0, l - 1), Math.max(0, t - 1), Math.min(w, r - l + 3), 26]; })() : [44, 40, 80, 72];
const FZ = sprite ? 8 : 4, sheetW = N * w * Z, sheetH = rows.length * h * Z, smallZ = sprite ? 2 : 1, sideW = Math.max(face[2] * FZ * (sprite ? 2 : 3), w * smallZ * N), W = Math.max(sheetW, sideW), DH = sprite ? (rows.length - 1) * h * Z : 0, H = sheetH + DH + face[3] * FZ + h * smallZ + 8, o = new Uint8ClampedArray(W * H * 4);
const box = (x0, y0, ww, hh, c) => { for (let y = y0; y < Math.min(H, y0 + hh); y++) for (let x = x0; x < Math.min(W, x0 + ww); x++) o.set([...c, 255], (y * W + x) * 4); };
const put = (f, x0, y0, z, crop = [0, 0, w, h]) => { const [cx, cy, cw, ch] = crop; for (let y = 0; y < ch * z; y++) for (let x = 0; x < cw * z; x++) { const i = ((cy + (y / z | 0)) * w + cx + (x / z | 0)) * 4, X = x0 + x, Y = y0 + y; if (f.rgba[i + 3] && X < W && Y < H) o.set(f.rgba.subarray(i, i + 4), (Y * W + X) * 4); } };
const light = rgb('mist2'), dark = rgb('leaf1'), mid = rgb('soil3');
box(0, 0, W, H, light); if (sprite) box(0, sheetH, W, DH, dark);
rows.forEach((r, j) => r.forEach((id, i) => { put(F[id], i * w * Z, j * h * Z, Z); if (sprite && j) put(F[id], i * w * Z, sheetH + (j - 1) * h * Z, Z); }));
let y = sheetH + DH + 4; const faces = sprite ? [first, rows[1]?.[2] ?? first] : rows.slice(1).map((r) => r[0]).concat(rows[0][1]).slice(0, 3);
faces.forEach((id, i) => { if (i % 2) box(i * face[2] * FZ, y, face[2] * FZ, face[3] * FZ, sprite ? dark : mid); put(F[id], i * face[2] * FZ, y, FZ, face); });
y += face[3] * FZ + 4; box(0, y, W, h * smallZ, mid); (sprite ? rows[1] ?? rows[0] : rows.map((r) => r[0])).forEach((id, i) => put(F[id], i * w * smallZ, y, smallZ));
png.write(out, { w: W, h: H, rgba: o });
console.log(`${out}  上: 全コマ ${Z}倍${sprite ? '(明るい背景、その下に歩きとしぐさを暗い背景で)' : ''} / 中: 顔 ${FZ}倍 / 下: ${smallZ}倍`);
