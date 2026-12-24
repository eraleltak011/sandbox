// node games/lab/yubin/tools/hero_gemini.mjs
// 配達員の絵を、Gemini に文だけで頼んで作った絵（art/gemini/）から作る。倉庫の「Gemini の絵を加工」と同じやり方:
// 並んだ姿を1つずつ切り出し、背景のマゼンタを抜き、縮めて、全コマ共通の色にそろえる。
// 出力: assets/hero.png（立ち1コマ、歩き4コマ）と assets/hero_face.png（ふつう3、笑う2、おどろく2、困る2 の順）、手順の控え art/hero_gemini.json
import fs from 'node:fs';
import { process as shrink } from '../../soko/js/draw.js';
import { read, write } from '../../soko/tools/png.mjs';
const here = new URL('..', import.meta.url).pathname, G = here + 'art/gemini/';
const hexOf = (r, g, b) => '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');

/** 背景でない所のかたまりを、左から順に [x, y, w, h] で返す */
function boxes(p, key) {
  const k = [1, 3, 5].map((i) => parseInt(key.slice(i, i + 2), 16)), solid = (x, y) => { const i = (y * p.w + x) * 4; return Math.abs(p.rgba[i] - k[0]) + Math.abs(p.rgba[i + 1] - k[1]) + Math.abs(p.rgba[i + 2] - k[2]) >= 110; };
  const cols = Array.from({ length: p.w }, (_, x) => { let n = 0; for (let y = 0; y < p.h; y++) if (solid(x, y)) n++; return n > 1; }), out = []; let s = -1;
  for (let x = 0; x <= p.w; x++) { if (cols[x] && s < 0) s = x; if (!cols[x] && s >= 0) { if (x - s > 20) { let t = p.h, b = 0; for (let y = 0; y < p.h; y++) for (let i = s; i < x; i++) if (solid(i, y)) { t = Math.min(t, y); b = Math.max(b, y); } out.push([s, t, x - s, b - t + 1]); } s = -1; } }
  return out;
}
/** 1枚の絵から、共通の色（colors 色）を決める */
function paletteOf(src, base, scale, colors) { const r = shrink(src, { ...base, size: [Math.round(src.w * scale), Math.round(src.h * scale)], colors }), seen = new Set(); for (let i = 0; i < r.rgba.length; i += 4) if (r.rgba[i + 3]) seen.add(hexOf(r.rgba[i], r.rgba[i + 1], r.rgba[i + 2])); return [...seen]; }
/** 切り出して縮め、コマの中の at に置く */
function cut(src, box, base, scale, palette, size, place) {
  const w = Math.max(1, Math.round(box[2] * scale)), h = Math.max(1, Math.round(box[3] * scale)), r = shrink(src, { ...base, crop: box, size: [w, h], palette }), [ax, ay] = place(r), o = { w: size[0], h: size[1], rgba: new Uint8ClampedArray(size[0] * size[1] * 4) };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, X = x + ax, Y = y + ay; if (r.rgba[i + 3] && X >= 0 && Y >= 0 && X < o.w && Y < o.h) o.rgba.set(r.rgba.subarray(i, i + 4), (Y * o.w + X) * 4); }
  return { o, at: [ax, ay] };
}
const sheetOf = (L, w, h) => { const s = { w: w * L.length, h, rgba: new Uint8ClampedArray(w * L.length * h * 4) }; L.forEach((f, n) => { for (let y = 0; y < h; y++) s.rgba.set(f.rgba.subarray(y * w * 4, (y + 1) * w * 4), (y * s.w + n * w) * 4); }); return s; };
const keyOf = (p) => hexOf(p.rgba[0], p.rgba[1], p.rgba[2]);
const note = { brief: 'Gemini（ブラウザ版）に文だけで頼んだ。歩き: マゼンタの背景に、夜間郵便の配達員の少女の全身を右向きで横1列に5つ（立ち、歩き4つ）。顔: 同じ人物の胸から上を横1列に5つ、表情ちがいで2枚。現代のインディーゲーム風のドット絵、紺の輪郭、つやのない平らな色。', frames: {} };

// ---- 歩く絵 ----  足もとを (32, 60) にそろえ、頭の中心で左右を合わせる
{
  const src = read(G + 'hero_walk.png'), key = keyOf(src), base = { key, tolerance: 90, fringe: 1, spill: 30, holes: true, tint: 40, keepDark: .4, despeckle: 1 }, B = boxes(src, key); if (B.length !== 5) throw Error(`歩きの姿が ${B.length} つ見つかった（5つのはず）`);
  const scale = 54 / Math.max(...B.map((b) => b[3])), palette = paletteOf(src, base, scale, 24);
  const head = (r) => { let sx = 0, n = 0; for (let y = 0; y < Math.round(r.h * .3); y++) for (let x = 0; x < r.w; x++) if (r.rgba[(y * r.w + x) * 4 + 3]) { sx += x; n++; } return sx / n; };
  const ids = ['idle1', 'walk1', 'walk2', 'walk3', 'walk4'], L = B.map((b, n) => { const f = cut(src, b, base, scale, palette, [64, 64], (r) => [Math.round(33 - head(r)), 61 - r.h]); note.frames[ids[n]] = { source: 'hero_walk.png', crop: b, at: f.at }; return f.o; });
  write(here + 'assets/hero.png', sheetOf(L, 64, 64)); note.walk = { scale, key, palette };
}
// ---- 会話の顔 ----  2枚の絵から9つ。胸の下の端を、コマの下にそろえる
{
  const A = read(G + 'hero_face_a.png'), Bm = read(G + 'hero_face_b.png'), key = keyOf(A), base = { key, tolerance: 90, fringe: 1, spill: 30, holes: true, tint: 40, keepDark: .25 }, a = boxes(A, key), b = boxes(Bm, keyOf(Bm)); if (a.length !== 5 || b.length !== 5) throw Error(`顔が ${a.length} と ${b.length}（5つずつのはず）`);
  const scale = 150 / Math.max(...a.map((q) => q[3])), palette = paletteOf(A, base, scale, 32);
  // [コマの名前, どちらの絵か, 左から何番め]
  const PICK = [['normal_c', A, a, 0], ['normal_o', A, a, 1], ['normal_b', Bm, b, 0], ['smile_c', Bm, b, 1], ['smile_o', A, a, 2], ['surprise_c', Bm, b, 2], ['surprise_o', A, a, 3], ['trouble_c', A, a, 4], ['trouble_o', Bm, b, 3]];
  const L = PICK.map(([id, src, boxesOf, n]) => { const box = boxesOf[n], f = cut(src, box, { ...base, key: keyOf(src) }, scale, palette, [160, 160], (r) => [Math.round((160 - Math.round(boxesOf[0][2] * scale)) / 2), 160 - r.h]); note.frames[id] = { source: src === A ? 'hero_face_a.png' : 'hero_face_b.png', crop: box, at: f.at }; return f.o; });
  write(here + 'assets/hero_face.png', sheetOf(L, 160, 160)); note.face = { scale, key, palette };
}
fs.writeFileSync(here + 'art/hero_gemini.json', JSON.stringify(note, null, 1));
console.log('配達員: 歩き', note.walk.palette.length, '色、顔', note.face.palette.length, '色');
