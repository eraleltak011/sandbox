// 村の場面「朝霧の蒸し小屋」。kit/props.mjs の部品を奥から順に並べるだけ。`node src/scene.mjs` で works/scene.json を書き出す。
// 歩ける帯: top 144, bottom 170, left 8, right 312(下の WALK)。人より手前の物は note が「手前の」で始まる。
import path from 'node:path'; import { fileURLToPath } from 'node:url';
import * as K from '../kit/props.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
export const WALK = { top: 144, bottom: 170, left: 8, right: 312 };
const draw = [], tally = {};
const part = (name, arg) => { tally[name] = (tally[name] ?? 0) + 1; return K[name](arg); };
const P = (name, arg, x, y, note, opt) => draw.push(...K.put(part(name, arg), x, y, note, opt));
const raw = (name, arg, x, y, note) => draw.push({ note, group: K.shift(part(name, arg), x, y) });

// ── 1. 空と朝日(左上)
draw.push({ note: '空', group: [
  { fill: 'sky1', rect: [0, 0, 320, 12] }, { fill: 'sky2', rect: [0, 10, 320, 16] }, { fill: 'sky1', rect: [150, 10, 170, 2] }, { fill: 'sky1', rect: [230, 12, 90, 1] },
  { fill: 'sky3', rect: [0, 24, 320, 26] }, { fill: 'sky3', rect: [0, 21, 130, 3] }, { fill: 'sky3', rect: [0, 18, 80, 3] }, { fill: 'sky2', rect: [200, 24, 120, 3] }, { fill: 'sky2', rect: [262, 27, 58, 2] },
  { fill: 'sun1', ellipse: [46.5, 27.5, 9, 9] }, { fill: 'sun2', ellipse: [46.5, 27.5, 6, 6] },
  { fill: 'sun2', rect: [18, 31, 20, 1] }, { fill: 'sun2', rect: [58, 24, 26, 1] }, { fill: 'sun2', rect: [62, 33, 16, 1] },
] });
// ── 2. 遠い山(輪郭なし、面の段だけ)
draw.push({ note: '遠い山', group: [
  { fill: 'mist1', smooth: [[-10, 52], [20, 40], [60, 34], [100, 40], [150, 30], [200, 24], [240, 30], [290, 22], [330, 30], [330, 60], [-10, 60]] },
  { fill: 'mist2', smooth: [[130, 34], [160, 29], [200, 24], [196, 30], [168, 34], [150, 40]] }, { fill: 'mist2', smooth: [[262, 28], [290, 22], [300, 26], [280, 34]] }, { fill: 'mist2', smooth: [[30, 40], [60, 34], [74, 36], [50, 44]] },
  { fill: 'tin2', smooth: [[-10, 56], [30, 50], [90, 46], [150, 49], [210, 43], [270, 45], [330, 40], [330, 64], [-10, 64]] },
  { fill: 'mist1', smooth: [[190, 46], [210, 43], [270, 45], [250, 48], [215, 49]] },
] });
raw('kiri', { w: 330, h: 6, col: 'mist3', seed: 2 }, 150, 52, '山すその霧');

// ── 3. 奥の段々畑。うねは左下から右上へ弧を描き、山の丸みに沿う。奥ほど細く薄く、手前ほど太い
// arc(yL, yR): 左端で yL、右端で yR を通る、上にふくらんだ弧(うねの下の線)
const arc = (yL, yR, x0 = -170, x1 = 170) => { const v = []; for (let x = x0; x <= x1; x += 34) { const t = (x + 170) / 340; v.push([x, Math.round(yL + (yR - yL) * (1 - (1 - t) * (1 - t)))]); } return v; };
const hill = (yL, yR, col, note) => draw.push({ note, fill: col, poly: [...arc(yL, yR).map(([x, y]) => [x + 160, y]), [330, 124], [-10, 124]] });
const row = (yL, yR, r, cols, seed, note, x0, x1) => raw('une', { via: arc(yL, yR, x0, x1), r, seed, cols }, 160, 0, note);
const FAR = { body: 'leaf3', top: 'mist1', tip: null, root: null }, MID = { body: 'leaf2', top: 'leaf3', tip: 'leaf4', root: null }, STEP = { body: 'stone2', top: 'stone3', tip: null, root: 'stone1' }, STEPF = { body: 'tin2', top: 'mist1', tip: null, root: null }, DIRT = { body: 'soil2', top: 'soil3', tip: null, root: 'leaf1' };
// A: いちばん奥(高さ4、霧の色)
hill(66, 45, 'leaf3', '奥の畑の地');
row(70, 49, 2, FAR, 3, 'いちばん奥のうね'); row(75, 54, 2, FAR, 4, 'いちばん奥のうね'); row(80, 59, 2, FAR, 5, 'いちばん奥のうね');
row(84, 63, 2, STEPF, 1, '奥の段差(石垣)', -170, 68); row(84, 63, 1, { body: 'leaf2', top: 'leaf2', tip: null, root: null }, 1, '奥の段差(土)', 68, 170);
// B: 中の段(高さ6)
hill(84, 63, 'leaf2', '中の畑の地');
row(91, 70, 3, MID, 6, '中の段のうね'); row(98, 77, 3, MID, 7, '中の段のうね');
draw.push(...K.put(part('house', { w: 34, h: 12, roof: 'kaya', roofH: 11, wall: 'tsuchi', door: { x: -6, w: 6, h: 9, open: true }, seed: 9, outline: false, wornN: 0 }), 34, 88, '霧の向こうの農家', { fog: true, shadow: false }));
row(102, 81, 2, DIRT, 2, '中の段差(土)', -170, -34); row(102, 81, 2, STEP, 2, '中の段差(石垣)', -34, 102); row(101, 80, 1, DIRT, 3, '中の段差(土)', 102, 170);
raw('kiri', { w: 150, h: 4, col: 'mist2', seed: 5, hi: 'mist3' }, 232, 66, 'うねを横切る霧(奥)');
// C: 近い段(高さ8、色がはっきりする)
hill(102, 81, 'leaf1', '近い畑の地');
row(111, 90, 4, {}, 11, '近い段のうね'); row(120, 99, 4, {}, 12, '近い段のうね'); row(130, 109, 4, {}, 13, '近い段のうね');
draw.push(...K.put(part('house', { w: 46, h: 15, roof: 'kaya', roofH: 13, wall: 'tsuchi', door: { x: 8, w: 8, h: 11 }, windows: [{ x: -11, y: 5, w: 8, h: 6, lit: true }], seed: 4, outline: false, wornN: 1 }), 268, 99, '段の上の農家', { shadow: false }));
raw('kiri', { w: 120, h: 3, col: 'mist2', seed: 8, hi: 'mist3' }, 60, 97, 'うねを横切る霧(手前)');
// D: 庭との境。石垣は途中で切れ、高さが変わり、石段と茶の木がさえぎる
draw.push({ note: '庭の奥の土の段差', group: [{ fill: 'soil2', rect: [0, 116, 320, 6] }, { fill: 'leaf1', rect: [0, 114, 320, 2] }, { fill: 'leaf2', rect: [70, 113, 60, 1] }, { fill: 'leaf2', rect: [226, 113, 40, 1] }] });
raw('ishigaki', { w: 46, h: 10, seed: 6, moss: 2 }, 23, 122, '庭の石垣(左)');
raw('ishigaki', { w: 44, h: 11, seed: 7, moss: 2 }, 198, 122, '庭の石垣(中)');
raw('ishidan', { w: 22, steps: 3, seed: 2 }, 234, 122, '畑へ上がる石段');
raw('ishigaki', { w: 40, h: 7, seed: 8, moss: 3 }, 300, 122, '庭の石垣(右、低い)');
draw.push(...K.put(part('chanoki', { w: 20, h: 12, seed: 8, shoots: 2 }), 262, 122, '石垣の切れ目の茶の木', { shadow: false }), ...K.put(part('chanoki', { w: 14, h: 9, seed: 9, shoots: 1 }), 276, 122, '石垣の切れ目の茶の木', { shadow: false }), ...K.put(part('chanoki', { w: 16, h: 10, seed: 4, shoots: 2 }), 56, 121, '石垣の切れ目の茶の木', { shadow: false }));

// ── 4. 庭(小屋の前の土)と、道
draw.push({ note: '庭の土', group: [{ fill: 'soil3', rect: [0, 120, 320, 22] }, { fill: 'soil2', rect: [0, 120, 320, 2] }, { fill: 'soil4', poly: [[0, 128], [50, 126], [62, 134], [40, 140], [0, 140]] }, { fill: 'soil4', poly: [[176, 131], [226, 128], [300, 131], [320, 136], [320, 140], [170, 140]] }, { fill: 'soil2', rect: [206, 133, 5, 1] }, { fill: 'soil2', rect: [284, 135, 6, 1] }] });
raw('ogawa', { len: 64, wd: 6, bend: 3, seed: 3, rocks: 1, tilt: 4 }, 26, 129, '庭の小川');
raw('ishidatami', { w: 320, h: 30, seed: 5, n: 20 }, 160, 172, '石畳の道');
draw.push({ note: '道の下の土手', group: [{ fill: 'leaf2', rect: [0, 172, 320, 8] }, { fill: 'leaf3', rect: [0, 172, 320, 2] }, { fill: 'leaf1', rect: [0, 178, 320, 2] }, { fill: 'leaf4', rect: [20, 172, 60, 1] }, { fill: 'leaf4', rect: [120, 172, 40, 1] }, { fill: 'leaf4', rect: [210, 172, 30, 1] }] });

// ── 5. 茶を蒸す小屋と、その周りの小物(奥から手前へ)
P('house', { w: 104, h: 38, roof: 'tin', roofH: 22, wall: 'ita', door: { x: -18, w: 18, h: 30, open: true, noren: 'ai' }, windows: [{ x: 24, y: 15, w: 14, h: 11, lit: true }], hisashi: { x: -18, w: 30, d: 6, kind: 'wood' }, chimney: 30, seed: 3, wornN: 2, paper: true, side: 14 }, 116, 134, '茶を蒸す小屋');
draw.push({ note: '煙突の湯気', group: [{ fill: 'mist3', ellipse: [150, 58, 5, 3] }, { fill: 'mist3', ellipse: [157, 51, 7, 4] }, { fill: 'mist3', ellipse: [152, 43, 5, 3] }, { fill: 'mist3', rect: [150, 53, 5, 4] }, { fill: 'mist2', ellipse: [159, 52.5, 5, 2] , on: ['mist3'] }, { fill: 'mist2', rect: [148, 59, 6, 1], on: ['mist3'] }] });
P('taru', { seed: 5, w: 16, h: 20, worn: 1 }, 56, 135, '軒先の樽');
P('mizuoke', {}, 43, 138, '小川のそばの水おけ');
P('chabako', { seed: 4, w: 20, h: 13, worn: 2 }, 148, 137, '戸口の茶箱');
P('chabako', { seed: 8, w: 14, h: 10, label: false, worn: 1 }, 145, 124, '積んだ茶箱', { shadow: false });
P('chatsubo', { seed: 2 }, 164, 138, '茶つぼ');
P('seiro', { seed: 1, w: 24, tiers: 3 }, 190, 137, '外の蒸しかまど');
P('maki', { seed: 3, cols: 4, rows: 3 }, 214, 137, 'まきの山');
P('hoshidana', { seed: 2, w: 38, h: 24 }, 262, 136, '干し棚');
P('kago', { seed: 4 }, 79, 139, '茶葉のかご');
P('kago', { seed: 6, w: 12, h: 10, full: false }, 66, 141, '空のかご');
P('nobori', { seed: 2, h: 42, cloth: 'ai', faded: true, patch: true }, 34, 140, '茶ののぼり');
P('niguruma', { seed: 2, w: 42, load: 'bako' }, 294, 143, '荷車');
P('chochin', { seed: 1, h: 34 }, 236, 142, '道ばたの提灯');
P('michishirube', { seed: 3, h: 26, worn: 1 }, 12, 143, '道しるべ');
raw('kusa', { w: 10, h: 5, seed: 3 }, 96, 142, '道ばたの草'); raw('kusa', { w: 12, h: 6, seed: 5 }, 176, 142, '道ばたの草'); raw('kusa', { w: 9, h: 5, seed: 8 }, 121, 142, '道ばたの草');

// ── 6. 人より手前の物(note は「手前の」で始める)
const front = { front: true, shadow: false };
P('saku', { w: 46, h: 14, posts: 4, seed: 7, broke: 1, moss: 1 }, 38, 183, '柵', front);
P('saku', { w: 40, h: 14, posts: 3, seed: 9 }, 196, 183, '柵', front);
P('chanoki', { w: 30, h: 16, seed: 3, shoots: 3 }, 104, 186, '茶の木', front);
P('chanoki', { w: 24, h: 13, seed: 6, shoots: 2 }, 136, 187, '茶の木', front);
P('ishidoro', { h: 32, seed: 2, moss: 2 }, 304, 181, '石灯ろう', front);
for (const [x, s, w] of [[76, 2, 14], [166, 4, 12], [240, 6, 16], [272, 9, 10]]) draw.push(...K.put(part('kusa', { w, h: 8, seed: s, edge: true }), x, 181, '草', front));

const rep = await K.save(path.join(here, '..', 'works', 'scene.json'), {
  kind: 'scene', name: '朝霧の蒸し小屋', size: [320, 180],
  brief: '斜め上から見た、朝霧の茶の村の一角。左上に淡い金色の朝日。奥は霧にかすむ山と、左下から右上へ弧を描く段々畑で、奥の段ほど色が霧に溶け、手前の段ほど茶の葉の緑がはっきりする。中ほどにトタン屋根の茶を蒸す小屋(藍ののれん、灯りの窓、煙突の湯気)と、蒸しかまど、茶箱、樽、干し棚、荷車。手前は左右に歩ける石畳の道で、いちばん手前に柵と茶の木と石灯ろうが人物の前に重なる。人物は描かない。全部を kit/props.mjs の部品で組む。',
  walk: WALK, draw,
});
const n = Object.values(tally).reduce((a, b) => a + b, 0), kinds = Object.keys(tally).length;
console.log(`部品 ${n} 個(${kinds} 種)、使い回し ${n - kinds} 回、命令 ${K.countCmds(draw)}`); console.log(Object.entries(tally).map(([k, v]) => `${k}×${v}`).join(' '));
console.log('歩ける帯', JSON.stringify(WALK));
