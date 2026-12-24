// node games/lab/yubin/tools/hero.mjs
// 配達員の操作キャラを描く。Gemini に作らせた配達員の絵（art/gemini/hero_walk.png）をお手本にして、
// 住人の操作キャラと同じ描き方（なめらかな形を重ね、3段の明暗、顔は目・ほお・口まで描く、約2.3頭身）で描く。
// 部品を defs に置き、コマごとに位置と角度だけ変える。
// 出力: art/hero.json（手順）と assets/hero.png（立ち2コマ、歩き6コマの順）
import fs from 'node:fs';
import { render } from '../../soko/js/draw.js';
import { write } from '../../soko/tools/png.mjs';
const here = new URL('..', import.meta.url).pathname;

const palette = {
  ink: '#1d1824', eye: '#2b2230', iris: '#7a4c38',
  n1: '#1e2244', n2: '#2e3566', n3: '#434d86', n4: '#6470ad',   // 制帽と上着の紺
  h1: '#1b1a26', h2: '#2c2d3c', h3: '#4a5170',                  // 髪
  s1: '#f6d3a6', s2: '#dca47e', s3: '#a9664f', bl: '#e79a80',   // 肌、ほお
  r1: '#6b2530', r2: '#a03a3c', r3: '#cc584c', r4: '#e58268',   // マフラー
  b1: '#4a3328', b2: '#7a5238', b3: '#a37449', b4: '#c79c68',   // かばんと手袋
  p1: '#2b2b36', p2: '#474857',                                  // ズボン
  k1: '#3b2b2c', k2: '#6a4a3a',                                  // 靴
  g1: '#d5b15c', g2: '#f3dc8a',                                  // 金具
};
const E = { edge: 'ink' };
const defs = {
  leg: [
    { note: 'ズボン。ひざで少しふくらむ', fill: 'p2', smooth: [[29, 44, 1], [35.6, 44, 1], [36, 50], [35, 56, 1], [30.4, 56, 1], [29.6, 50]] }, { fill: 'p1', on: 'p2', smooth: [[29, 44], [31, 44], [31.6, 50], [32, 56], [30, 56], [29.4, 50]] }, { line: 'p1', pts: [[33.5, 49.5], [35.5, 50.5]], w: 1 }, E,
    { note: '靴', group: [{ fill: 'k1', smooth: [[29.6, 55, 1], [35, 55, 1], [38, 57], [38.6, 59.9, 1], [29.6, 59.9, 1]] }, { fill: 'k2', on: 'k1', poly: [[32.6, 56], [35, 56], [37.4, 58], [33, 58]] }, E] }],
  farArm: [{ note: '奥の腕', fill: 'n1', smooth: [[35, 32], [39, 32], [40, 37], [39.6, 42, 1], [35.6, 42, 1]] }, { fill: 'b1', ellipse: [37.6, 43.4, 2.2, 2] }, E],
  tail2: [{ note: '奥のしっぽ', fill: 'r1', path: 'M28 31 L22 34 L18.6 39.6 L20 42 L23 41 L24.6 37 L29 34.6 Z' }, { fill: 'r2', on: 'r1', path: 'M27 32 L22.6 34.6 L20.4 38.6 L22 38 L24 35.4 L28 33.4 Z' }, E],
  tail: [
    { note: '手前のしっぽ', fill: 'r2', path: 'M28 28.6 L21 30 L15 34.6 L13.6 38 L17.6 38.6 L21 34.6 L28.6 33 Z' },
    { fill: 'r1', on: 'r2', path: 'M27 32 L21 33.6 L17.6 37.6 L17.6 38.6 L13.6 38 L16 36.6 L20.4 32.6 Z' }, { fill: 'r3', on: 'r2', path: 'M27 29.4 L21.4 30.6 L17 33.6 L22 32 Z' },
    { note: 'ふさ', px: ['r.r', '.r.'], at: [13, 38], map: { r: 'r1' } }, E],
  torso: [
    { note: '上着。すそが少し広がる', fill: 'n2', smooth: [[27, 30], [31, 28.6], [38, 28.6], [42, 31], [43, 37], [43.4, 46, 1], [25.6, 46, 1], [26, 37]] },
    { fill: 'n1', on: 'n2', smooth: [[25, 31], [29, 31], [30, 38], [31, 47, 1], [25, 47, 1]] }, { fill: 'n1', on: 'n2', rect: [25, 44, 19, 2] },
    { note: '胸の光', fill: 'n3', on: 'n2', poly: [[38, 31], [41, 32.4], [42, 38], [39.4, 39]] }, { fill: 'n4', on: 'n3', rect: [40, 33, 1, 3] },
    { note: 'すそのしわ', line: 'n1', pts: [[36.5, 40.5], [35.5, 44.5]], w: 1 }, { line: 'n3', pts: [[40.5, 41.5], [41.5, 44.5]], w: 1, on: 'n2' },
    { fill: 'g1', rect: [38, 35, 1, 1] }, { fill: 'g1', rect: [38, 39, 1, 1] }, E,
    { note: 'かばんのひも', line: 'b1', pts: [[40.5, 30.5], [29.5, 41.5]], w: 2.4 }, { line: 'b3', pts: [[40.5, 30.5], [30.5, 40.5]], w: 1 }],
  bag: [
    { note: 'かばん', fill: 'b2', path: 'M19.6 39 L30 38.4 L31 47 L29.6 48.6 L20 48.6 L19 47 Z' }, { note: 'ふた', fill: 'b3', on: 'b2', path: 'M19.6 39 L30 38.4 L30.6 43 L25 44.6 L19.6 43 Z' }, { fill: 'b4', on: 'b3', rect: [21, 39, 7, 1] },
    { fill: 'b1', on: 'b2', rect: [19, 47, 12, 2] }, { line: 'b1', pts: [[20.5, 43.5], [25, 45.2], [30.5, 43.5]], w: 1 }, { note: '留め金', fill: 'g1', rect: [24, 43, 2, 3] }, { fill: 'g2', rect: [24, 43, 1, 1] }, E],
  wrap: [
    { note: '首に巻いたマフラー', fill: 'r2', smooth: [[28, 27], [34, 29], [41, 28], [43.6, 29.6], [43, 32.6], [36, 34.4], [29, 33.4], [26.6, 30]] },
    { fill: 'r3', on: 'r2', poly: [[30, 27.6], [34, 29.4], [41, 28.4], [42.6, 29.8], [35, 31.4], [29, 29.8]] }, { fill: 'r4', on: 'r3', rect: [37, 29, 4, 1] },
    { fill: 'r1', on: 'r2', poly: [[27, 31.6], [35, 33.2], [43.4, 31.6], [43, 33.2], [35, 35], [27.6, 33.4]] }, { line: 'r1', pts: [[33.5, 30.5], [34.5, 33.5]], w: 1 }, E],
  head: [
    { note: '後ろの髪。あごの高さで外へはねるボブ', group: [
      { fill: 'h2', smooth: [[24, 20], [26, 14], [33, 11], [40, 12], [44, 17], [44, 24], [40, 30], [30, 31], [25.6, 33.4], [20.6, 31.6], [23.4, 27]] },
      { fill: 'h1', on: 'h2', smooth: [[20, 32], [23.6, 27], [24.4, 20], [27, 22], [27.6, 29], [25.6, 34]] }, { line: 'h3', curve: [[27.5, 17], [26.5, 23], [26.5, 28]], w: 1 }, { line: 'h3', pts: [[22.5, 31.5], [24.5, 29.5]], w: 1 }, E] },
    { note: '顔', group: [
      { fill: 's1', smooth: [[30, 17], [36, 15.5], [42, 17], [44.4, 21], [44.4, 26], [42, 29.6], [37, 31], [32, 30], [29.6, 26]] },
      { note: 'つばの影と、髪の落とす影', fill: 's2', on: 's1', rect: [29, 15, 17, 5] }, { fill: 's2', on: 's1', smooth: [[29, 20], [31.6, 20], [32, 27], [35, 30.8], [31, 31], [29, 26]] }, { fill: 's3', on: 's2', poly: [[30, 27], [32, 29.6], [35, 31], [31, 31]] },
      { note: 'ほお', fill: 'bl', on: 's1', rect: [39, 26, 3, 1] }, E,
      { note: '目。ひとみの下を茶色に', px: ['ee', 'ee', 'ii'], at: [36, 21], map: { e: 'eye', i: 'iris' } }, { px: ['ee', 'ee', 'ii'], at: [41, 21], map: { e: 'eye', i: 'iris' } },
      { note: '口', fill: 's3', rect: [39, 28, 2, 1] }] },
    { note: '前髪と、耳の前の房', group: [
      { fill: 'h2', path: 'M28.6 17 L44.4 16.4 L44.8 19 L42.4 20.6 L40.6 18.6 L38.6 21 L36.4 18.6 L34 21.4 L32.6 19 L31.8 24 L31 29.4 L28.6 27 Z' },
      { fill: 'h1', on: 'h2', poly: [[28.6, 17], [30.4, 17], [30.6, 24], [30, 28.6], [28.6, 27]] }, { fill: 'h3', rect: [34, 18, 1, 2] }, { fill: 'h3', rect: [38, 18, 1, 2] }, { fill: 'h3', rect: [42, 18, 1, 1] }, E] },
    { note: '帽子。ふくらんだ制帽、前に金の十字', group: [
      { fill: 'n2', path: 'M24.6 15.6 C21.6 9 26 5.4 34 5 C42 4.6 47.6 7.6 46.2 15 Z' },
      { fill: 'n3', on: 'n2', path: 'M32 6.4 C39 5.6 45 8 45.4 12 C42 9.4 38 8.4 31 8.8 Z' }, { fill: 'n4', on: 'n3', rect: [39, 6, 4, 1] },
      { fill: 'n1', on: 'n2', path: 'M24.6 15.6 C22.6 10 25 7 28.4 6.2 C26.8 10 27 13 28.4 15.6 Z' }, { line: 'n1', curve: [[29.5, 11.5], [34, 10.5], [38.5, 11.5]], w: 1 },
      { note: '帯', fill: 'n1', path: 'M24.4 13.6 L46.2 13 L46.4 16.6 L24.6 17.2 Z' }, { line: 'n3', pts: [[26.5, 14.2], [45.5, 13.6]], w: 1 }, { fill: 'g1', rect: [26, 15, 1, 1] },
      { note: 'つば', fill: 'n1', path: 'M36.6 15.6 L49 17 L49.6 19 L47 20.2 L36 18.6 Z' }, { line: 'n3', pts: [[38.5, 16.5], [47.5, 17.6]], w: 1 }, E,
      { note: '記章', fill: 'g1', rect: [40, 8, 2, 4] }, { fill: 'g1', rect: [39, 9, 4, 2] }, { fill: 'g2', rect: [40, 8, 1, 2] }] }],
  nearArm: [
    { note: '手前の腕。足と逆に振る', fill: 'n2', smooth: [[28.6, 32], [31, 30.8], [33.6, 32], [34.6, 37], [34.6, 41.4, 1], [30.4, 41.6, 1], [29, 37]] },
    { fill: 'n3', on: 'n2', poly: [[31.6, 32], [33, 32.6], [33.8, 37], [32.6, 37]] }, { fill: 'n1', on: 'n2', poly: [[28.6, 33], [30, 33], [31, 41.6], [30.4, 41.6], [29, 37]] }, { fill: 'n1', on: 'n2', rect: [30, 40, 5, 2] },
    { note: '手袋', fill: 'b2', ellipse: [32.6, 43.4, 2.4, 2.2] }, { fill: 'b3', on: 'b2', rect: [32, 42, 2, 1] }, E],
};

/** 1コマ。body: 体の上下、head: 頭の上下、near/far: 足の角度（負が前）、lift: 上げた足の高さ、tail: しっぽの角度、swing: 奥の腕、reach: 手前の腕、bag: かばんの上下 */
const pose = ({ body = 0, head = body, near = 0, far = 0, liftN = 0, liftF = 0, tail = 0, tail2 = tail, swing = 0, reach = 0, bag = body }) => [
  { use: 'farArm', at: [0, body], rot: [swing, 37, 33] },
  { use: 'leg', at: [1, body - liftF], rot: [far, 33, 45], recolor: { p2: 'p1', k2: 'k1' } },
  { use: 'leg', at: [0, body - liftN], rot: [near, 32, 45] },
  { use: 'tail2', at: [0, head], rot: [tail2, 28, 32] }, { use: 'tail', at: [0, head], rot: [tail, 28, 30] },
  { use: 'torso', at: [0, body] }, { use: 'bag', at: [0, bag] }, { use: 'wrap', at: [0, head] }, { use: 'head', at: [0, head] }, { use: 'nearArm', at: [0, body], rot: [reach, 31, 33] },
];
// 歩き6コマ。着いた足は1コマ約4ドットずつ後ろへ下がる。体は着地で沈み、頭とかばんとしっぽは1コマ遅れる
const A = [-26, -10, 6, 22, 12, -14], LIFT = [0, 0, 0, 0, 3, 2], BODY = [1, 0, -1, 1, 0, -1], at = (L, i) => L[(i + 6) % 6];
const frames = {
  idle1: { name: '立ち1', draw: pose({}) },
  idle2: { name: '立ち2', draw: pose({ head: 1, tail: 6, tail2: 3, bag: 0 }) },
  ...Object.fromEntries(A.map((_, i) => [`walk${i + 1}`, { name: `歩き${i + 1}`, draw: pose({ body: BODY[i], head: at(BODY, i - 1), near: A[i], far: at(A, i + 3), liftN: LIFT[i], liftF: at(LIFT, i + 3), tail: [-4, -12, -16, -6, -12, -16][i], tail2: [-10, -2, -10, -14, -4, -10][i], swing: at(A, i) * .8, reach: -at(A, i) * .8, bag: at(BODY, i - 1) }) }])),
};
const spec = { style: 'gendai', kind: 'sprite', char: 'haitatsu', method: 'guided', name: '夜間郵便の配達員', size: [64, 64], foot: [32, 60],
  brief: 'Gemini に文だけで頼んで作った配達員の絵（art/gemini/hero_walk.png）をお手本に、見ながら描いた。夜間郵便の配達員の操作キャラ。64x64、足もと(32,60)、右向き、約2.3頭身。ふくらんだ紺の制帽と金の十字、外へはねた黒いボブ、2本の赤いマフラーのしっぽ、紺の上着、肩から下げた茶色のかばん、茶色の手袋、灰色のズボン。顔は目2つ、ほお、口まで描く。歩き6コマは着いた足が後ろへ流れ、頭とかばんとマフラーが1コマ遅れる。',
  palette, defs, frames, anims: { idle: { name: '立ち', fps: 2, frames: ['idle1', 'idle2'] }, walk: { name: '歩き', fps: 9, stride: 30, frames: A.map((_, i) => `walk${i + 1}`) } } };
fs.writeFileSync(here + 'art/hero.json', JSON.stringify(spec));

const ids = Object.keys(frames), sheet = { w: 64 * ids.length, h: 64, rgba: new Uint8ClampedArray(64 * ids.length * 64 * 4) };
ids.forEach((id, n) => { const f = render({ ...spec, draw: frames[id].draw }); for (let y = 0; y < 64; y++) sheet.rgba.set(f.rgba.subarray(y * 64 * 4, (y + 1) * 64 * 4), (y * sheet.w + n * 64) * 4); });
write(here + 'assets/hero.png', sheet);
console.log('配達員', ids.join(' '));
