// node games/lab/yubin/tools/hero.mjs
// 配達員の操作キャラを描く。Gemini に作らせた配達員の絵（art/gemini/hero_walk.png）をお手本にして、
// 形は倉庫の描画手順（soko/FORMAT.md）で1から組む。部品を defs に置き、コマごとに位置と角度だけ変える。
// 出力: art/hero.json（手順）と assets/hero.png（立ち2コマ、歩き6コマの順）
import fs from 'node:fs';
import { render } from '../../soko/js/draw.js';
import { write } from '../../soko/tools/png.mjs';
const here = new URL('..', import.meta.url).pathname;

const palette = {
  ink: '#1f1b29',
  c1: '#1e2244', c2: '#2e3566', c3: '#434d86',              // 制服と帽子の紺
  h1: '#1b1a26', h2: '#3c4258',                              // 髪
  s1: '#d9a887', s2: '#fad6ad', s3: '#e8a48c',               // 肌、ほお
  r1: '#722c32', r2: '#9c4441', r3: '#c4544a',               // マフラー
  b1: '#58463f', b2: '#79523e', b3: '#9a6f4c',               // かばんと手袋
  p1: '#2b2b36', p2: '#454653',                              // ズボン
  k1: '#3b2b2c', k2: '#5c4136',                              // 靴
  l1: '#cab8a9', l2: '#f1ebd2', gold: '#d5b15c',             // 手紙、金具
};
const E = { edge: 'ink' };
const defs = {
  leg: [
    { note: 'ズボン', fill: 'p2', path: 'M29.4 41.5 L35 41.5 L34.4 56 L30 56 Z' }, { fill: 'p1', on: 'p2', rect: [29, 41, 2, 16] },
    { note: '靴', fill: 'k1', path: 'M29.6 55.4 L34.6 55.4 L37.4 58 L37.4 60 L29.6 60 Z' }, { fill: 'k2', on: 'k1', path: 'M33 56.4 L35 56.4 L37 58.4 L33 58.4 Z' }, E],
  farArm: [{ note: '奥の腕', fill: 'c1', path: 'M35 33 L39 33 L39.4 42 L35.4 42 Z' }, { fill: 'b1', rect: [35.4, 42, 4, 3] }, E],
  tail: [
    { note: '2本めのしっぽ', fill: 'r1', path: 'M28 32 L21.6 34.6 L18.6 40 L21.4 41 L23.6 37 L28.6 35 Z' },
    { note: 'マフラーのしっぽ', fill: 'r2', path: 'M28 29 L20 30.6 L15.4 36.4 L19 38 L22.4 34 L29 33 Z' }, { fill: 'r1', on: 'r2', path: 'M20 35 L23 32.6 L29 32 L29 34 L22.4 35 L19 38.4 L15 37 Z' },
    { fill: 'r3', on: 'r2', path: 'M27 29.6 L20.6 31 L18 34 L24 31.4 Z' }, E],
  torso: [
    { note: '上着', fill: 'c2', path: 'M26 30 L39 30 C41 34 41 40 40 44 L25.4 44 C24.4 40 25 34 26 30 Z' },
    { fill: 'c1', on: 'c2', path: 'M24 30 L29 30 C28 35 28.4 40 29.4 45 L24 45 Z' }, { fill: 'c1', on: 'c2', rect: [24, 42, 18, 3] },
    { fill: 'c3', on: 'c2', path: 'M35.4 33 L38.6 33 L39.2 39 L36 39.6 Z' }, { fill: 'gold', rect: [36, 36, 1, 1], also: [{ rect: [36, 40, 1, 1] }] }, E,
    { note: 'かばんのひも', line: 'b1', pts: [[38.5, 31.5], [28.5, 41.5]], w: 2 }],
  bag: [
    { note: 'かばん', fill: 'b2', path: 'M20.6 39 L30.4 39 L31 48 L20 48 Z' }, { fill: 'b3', on: 'b2', path: 'M20.6 39 L30.4 39 L30.6 43 L25.6 44.4 L20.4 43 Z' },
    { fill: 'b1', on: 'b2', rect: [20, 46, 12, 2] }, { fill: 'gold', rect: [25, 43, 1, 2] }, E],
  wrap: [{ note: '首に巻いたマフラー', fill: 'r2', path: 'M26.4 28 L39.4 28 L40.2 32 L39 33.4 L27 33.4 L25.8 32 Z' }, { fill: 'r3', on: 'r2', rect: [29, 28, 9, 2] }, { fill: 'r1', on: 'r2', rect: [25, 32, 16, 2] }, E],
  head: [
    { note: '後ろの髪。あごの高さで外へはねるボブ', fill: 'h1', ellipse: [31.6, 21.4, 9.4, 8.4] }, { fill: 'h1', path: 'M22.4 18 L27 18 L28 28 L25 32 L20 31.4 L22.6 27 Z' },
    { note: '顔', fill: 's2', ellipse: [35.4, 22.6, 6.4, 6.2] }, { fill: 's1', on: 's2', path: 'M28 26 L34 28.6 L40 27.4 L40 30 L28 30 Z' },
    { note: '前髪と横の髪', fill: 'h1', path: 'M24 14 L41 14 L41.4 19.4 L38 18.6 L35 20.4 L32.4 19 L32.6 27 L30 29.6 L24 28 Z' }, { fill: 'h2', on: 'h1', path: 'M26 20 L28.4 19 L28 26 L26 26 Z' }, { fill: 'h2', on: 'h1', rect: [21, 30, 2, 1] },
    { note: '目とほお', px: ['e..e', 'e..e'], at: [36, 22], map: { e: 'h1' } }, { fill: 's3', rect: [37, 26, 2, 1] }, E,
    { note: '帽子。上が広くて平たい制帽、前に金の記章', group: [
      { fill: 'c2', path: 'M22 16.6 L22.6 10 C27 6.4 39 5.4 44.4 8.6 L45 16 Z' }, { fill: 'c3', on: 'c2', path: 'M30 7.6 L40 7.4 L44 10 L43.6 12 L38 9.6 L30 9.6 Z' }, { fill: 'c1', on: 'c2', path: 'M22 16.6 L22.6 10 L25 8.6 L25.6 16.6 Z' },
      { fill: 'c1', path: 'M23.6 14.6 L43.4 14.2 L43.6 17.8 L23.8 18.2 Z' }, { fill: 'c1', path: 'M36 16.6 L47.4 18.2 L47 20.6 L35 19.4 Z' },
      { fill: 'gold', rect: [39, 10, 2, 3] }, { fill: 'gold', rect: [38, 11, 4, 1] }, E] }],
  nearArm: [
    { note: '手前の腕。足と逆に振る', fill: 'c2', path: 'M28.4 32.4 L33 32.4 L33.6 41 L29 41 Z' }, { fill: 'c3', on: 'c2', rect: [31, 33, 2, 5] }, { fill: 'c1', on: 'c2', rect: [28, 39, 6, 2] },
    { note: '手袋', fill: 'b2', path: 'M29 41 L33.6 41 L33.6 44.6 L29.4 44.6 Z' }, { fill: 'b3', on: 'b2', rect: [30, 41, 2, 1] }, E],
};

/** 1コマ。body: 体の上下、head: 頭の上下、near/far: 足の角度（負が前）、lift: 上げた足の高さ、tail: しっぽの角度、swing: 奥の腕、bag: かばんの上下 */
const pose = ({ body = 0, head = body, near = 0, far = 0, liftN = 0, liftF = 0, tail = 0, swing = 0, bag = body, arm = body, reach = 0 }) => [
  { use: 'farArm', at: [0, body], rot: [swing, 37, 34] },
  { use: 'leg', at: [1, body - liftF], rot: [far, 33, 42], recolor: { p2: 'p1', k2: 'k1' } },
  { use: 'leg', at: [0, body - liftN], rot: [near, 32, 42] },
  { use: 'tail', at: [0, head], rot: [tail, 28, 31] },
  { use: 'torso', at: [0, body] }, { use: 'bag', at: [0, bag] }, { use: 'wrap', at: [0, head] }, { use: 'head', at: [0, head] }, { use: 'nearArm', at: [0, arm], rot: [reach, 31, 33] },
];
// 歩き6コマ。着いた足は1コマ約4ドットずつ後ろへ下がる。体は着地で沈み、頭とかばんとしっぽは1コマ遅れる
const A = [-26, -10, 6, 22, 12, -14], LIFT = [0, 0, 0, 0, 3, 2], BODY = [1, 0, -1, 1, 0, -1], at = (L, i) => L[(i + 6) % 6];
const frames = {
  idle1: { name: '立ち1', draw: pose({}) },
  idle2: { name: '立ち2', draw: pose({ head: 1, arm: 1, tail: 6, bag: 0 }) },
  ...Object.fromEntries(A.map((_, i) => [`walk${i + 1}`, { name: `歩き${i + 1}`, draw: pose({ body: BODY[i], head: at(BODY, i - 1), near: A[i], far: at(A, i + 3), liftN: LIFT[i], liftF: at(LIFT, i + 3), tail: [-4, -12, -16, -6, -12, -16][i], swing: at(A, i) * .8, reach: -at(A, i) * .8, bag: at(BODY, i - 1), arm: at(BODY, i - 1) }) }])),
};
const spec = { style: 'gendai', kind: 'sprite', char: 'haitatsu', method: 'guided', name: '夜間郵便の配達員', size: [64, 64], foot: [32, 60],
  brief: 'Gemini に文だけで頼んで作った配達員の絵（art/gemini/hero_walk.png）をお手本に、見ながら描いた。64x64、足もと(32,60)、右向き。紺の帽子と上着、赤いマフラーのしっぽ、肩から下げた茶色のかばん、茶色の手袋。歩き6コマは着いた足が後ろへ流れ、頭とかばんとマフラーが1コマ遅れる。',
  palette, defs, frames, anims: { idle: { name: '立ち', fps: 2, frames: ['idle1', 'idle2'] }, walk: { name: '歩き', fps: 9, stride: 30, frames: A.map((_, i) => `walk${i + 1}`) } } };
fs.writeFileSync(here + 'art/hero.json', JSON.stringify(spec));

const ids = Object.keys(frames), sheet = { w: 64 * ids.length, h: 64, rgba: new Uint8ClampedArray(64 * ids.length * 64 * 4) };
ids.forEach((id, n) => { const f = render({ ...spec, draw: frames[id].draw }); for (let y = 0; y < 64; y++) sheet.rgba.set(f.rgba.subarray(y * 64 * 4, (y + 1) * 64 * 4), (y * sheet.w + n * 64) * 4); });
write(here + 'assets/hero.png', sheet);
console.log('配達員', ids.join(' '));
