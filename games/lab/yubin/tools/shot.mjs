// node games/lab/yubin/tools/shot.mjs   一覧に出す画面写真（assets/thumb.png）を、ゲームと同じ重ね方で作る。
// そのあと cwebp -lossless assets/thumb.png -o assets/thumb.webp で webp にする
import fs from 'node:fs';
import { read, write } from '../../soko/tools/png.mjs';
const A = new URL('../assets/', import.meta.url).pathname, town = JSON.parse(fs.readFileSync(A + 'town.json')), VW = 320, VH = 180, CAM = [176, 72], ME = [398, 206];
const o = { w: VW, h: VH, rgba: new Uint8ClampedArray(VW * VH * 4) };
/** src の一部を、町の座標 (x, y) に重ねる。flip で左右を返す */
function put(src, sx, sy, w, h, x, y, flip = false) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const X = x + (flip ? w - 1 - i : i) - CAM[0], Y = y + j - CAM[1]; if (X < 0 || Y < 0 || X >= VW || Y >= VH) continue; const s = ((sy + j) * src.w + sx + i) * 4; if (src.rgba[s + 3] > 127) o.rgba.set(src.rgba.subarray(s, s + 4), (Y * VW + X) * 4); } }
function shadow(x, y, r) { for (let j = -2; j <= 2; j++) { const w = Math.round(r * Math.sqrt(1 - (j / 2.6) ** 2)); for (let i = -w; i < w; i++) { const X = x + i - CAM[0], Y = y + j - CAM[1]; if (X < 0 || Y < 0 || X >= VW || Y >= VH) continue; const k = (Y * VW + X) * 4; for (let c = 0; c < 3; c++) o.rgba[k + c] = Math.round(o.rgba[k + c] * .58 + [8, 10, 18][c] * .42); } } }
const ground = read(A + 'ground.png'), atlas = read(A + 'atlas.png'), hero = read(A + 'hero.png');
put(ground, CAM[0], CAM[1], VW, VH, CAM[0], CAM[1]);
const L = [...town.props.map((p) => ({ y: p.base, p })), ...town.people.map((q) => ({ y: q.at[1], q })), { y: ME[1], me: true }].sort((a, b) => a.y - b.y);
for (const e of L) {
  if (e.p) put(atlas, e.p.sx, e.p.sy, e.p.w, e.p.h, e.p.x, e.p.y);
  else if (e.q) { shadow(e.q.at[0], e.q.at[1], Math.round(e.q.w * .2)); const fx = e.q.dir < 0 ? e.q.w - e.q.foot[0] : e.q.foot[0]; put(read(A + `p_${e.q.id}.png`), 0, 0, e.q.w, e.q.h, e.q.at[0] - fx, e.q.at[1] - e.q.foot[1], e.q.dir < 0); }
  else { shadow(ME[0], ME[1], 10); put(hero, 64 * 5, 0, 64, 64, ME[0] - 32, ME[1] - 60); }
}
write(A + 'thumb.png', o, 3);
