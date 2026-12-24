// node games/lab/yubin/tools/hero_face.mjs
// 配達員の会話絵（160×160、4つの表情）を、住人の会話絵と同じ画風で描く。
// 画風の決まり: 肌は平らに塗り、密度は上まぶたの太い線と大きいひとみに集める。鼻と口は最小限。髪は大きな塊に鈍い照りを数か所。
// 布は広い中間色に、合わせ目だけ角ばった影。表情は顔だけでなく、帽子、手紙、マフラーのしっぽでも変える。
// 出力: art/hero_face.json（手順）と assets/hero_face.png（normal_c, normal_o, normal_b, smile_c, smile_o, surprise_c, surprise_o, trouble_c, trouble_o の順）
import fs from 'node:fs';
import { render } from '../../soko/js/draw.js';
import { write } from '../../soko/tools/png.mjs';
const here = new URL('..', import.meta.url).pathname;

const palette = {
  ink: '#1a1822', skin0: '#f9dcae', skin1: '#f0c79b', skin2: '#d9a07c', skin3: '#a9664f', blush: '#e39c7f',
  hD: '#1f1a24', hM: '#322c3a', hL: '#4b4554', hH: '#6e6878',
  nD: '#1f2740', nM: '#2f3a5c', nL: '#44537a', nH: '#6477a0',
  rD: '#6b2530', rM: '#a03a3c', rL: '#c9544a', rH: '#e27c64',
  bD: '#4a3328', bM: '#7a5238', bL: '#a37449',
  g1: '#d5b15c', g2: '#f3dc8a', pp: '#f1ebd2', ppS: '#cab8a9', smudge: '#8fa0bd',
  eyW: '#f3ead3', eyS: '#c4b6a6', irD: '#3a2a2e', irM: '#6e4636', irL: '#b07a4e', mo: '#6e2a30', to: '#c9695c', drop: '#9fd4e0',
};
const E = { edge: 'ink' };
const defs = {
  hairBack: [
    { fill: 'hM', smooth: [[52, 62], [56, 48], [70, 40], [96, 38], [114, 44], [122, 58], [124, 78], [122, 98], [127, 111], [115, 109], [108, 102], [66, 104], [58, 113], [47, 109], [52, 94], [50, 78]] },
    { fill: 'hD', on: 'hM', path: 'M44 96 L60 92 L64 106 L56 116 L44 112 Z' }, { fill: 'hD', on: 'hM', path: 'M112 94 L126 92 L130 114 L112 110 Z' }, E],
  neck: [{ fill: 'skin2', rect: [78, 100, 24, 18] }, { fill: 'skin3', on: 'skin2', rect: [78, 100, 24, 8] }],
  face: [
    { fill: 'skin1', smooth: [[60, 70], [64, 56], [80, 49], [102, 49], [114, 56], [118, 70], [118, 86], [113, 98], [102, 106], [90, 108.6], [78, 106], [66, 98], [60, 86]] },
    { note: '前髪の影', fill: 'skin2', on: 'skin1', path: 'M58 50 L120 50 L120 66 L112 70 L104 64 L96 71 L88 63 L80 71 L72 63 L64 70 L58 68 Z' },
    { note: '画面左のほおの影', fill: 'skin2', on: 'skin1', path: 'M58 70 L65 72 L66 90 L74 102 L88 108 L78 109 L62 100 L58 86 Z' },
    { note: '灯りの当たる側', fill: 'skin0', on: 'skin1', path: 'M114 72 L120 72 L119 88 L112 99 L104 104 L112 92 Z' }, E],
  hairFront: [
    { fill: 'hM', path: 'M55 64 L57 48 L72 42 L96 40 L114 46 L120 60 L122 84 L117 97 L115 78 L111 62 L105 67 L100 57 L94 68 L88 57 L81 68 L76 57 L70 68 L65 61 L62 78 L61 97 L55 88 Z' },
    { fill: 'hD', on: 'hM', path: 'M55 64 L60 60 L61 97 L55 88 Z' }, { fill: 'hD', on: 'hM', path: 'M116 60 L122 62 L122 84 L117 97 Z' },
    { note: '鈍い照り', line: 'hL', pts: [[73.5, 52.5], [70.5, 62.5]], w: 2 }, { line: 'hL', pts: [[86.5, 52.5], [88.5, 53.5]], w: 2 }, { line: 'hH', pts: [[99.5, 51.5], [100.5, 54.5]], w: 2 }, { line: 'hL', pts: [[108.5, 53.5], [110.5, 59.5]], w: 2 }, E],
  cap: [
    { note: '平たい制帽。上は広く、前が少し高い', fill: 'nM', path: 'M50 46 C44 34 46 24 58 21 L104 17 C120 17 128 28 121 46 Z' },
    { fill: 'nL', on: 'nM', path: 'M70 20 L106 17 C116 18 122 24 122 32 L112 27 C106 23 96 22 72 24 Z' }, { fill: 'nH', on: 'nL', path: 'M100 18 L110 19 L118 25 L108 22 Z' },
    { fill: 'nD', on: 'nM', path: 'M44 46 C44 34 48 24 58 20 C55 28 55 38 58 46 Z' },
    { note: '帯', fill: 'nD', path: 'M49 41 L120 41 L121 53 L50 53 Z' }, { line: 'nL', pts: [[52.5, 42.5], [118.5, 42.5]], w: 1 },
    { note: 'つば', fill: 'nD', path: 'M62 51 C86 50 112 52 134 61 C132 67 126 69 119 67 C100 61 80 59 60 59 Z' }, { line: 'nM', curve: [[66.5, 52.5], [90.5, 52.5], [114.5, 55.5], [130.5, 61.5]], w: 1.4 },
    { note: '記章', fill: 'g1', ellipse: [89, 32, 6.4, 6.4] }, { fill: 'g2', on: 'g1', ellipse: [91, 30, 3, 2.6] }, { px: ['ttttt', '.....', 'ttttt', '..t..', '..t..'], at: [87, 29], map: { t: 'rD' } }, E],
  body: [
    { fill: 'nM', path: 'M24 160 L29 134 C33 121 50 114 70 112 L108 112 C127 114 139 122 143 137 L147 160 Z' },
    { fill: 'nD', on: 'nM', path: 'M24 160 L29 134 C32 124 42 118 54 115 C48 126 46 142 48 160 Z' }, { fill: 'nD', on: 'nM', path: 'M60 118 L118 118 L112 134 L88 138 L66 134 Z' },
    { fill: 'nL', on: 'nM', path: 'M118 118 C130 122 137 128 140 138 L142 152 L134 150 C132 138 127 128 116 124 Z' }, { fill: 'nH', on: 'nL', path: 'M128 124 L136 132 L138 140 L133 134 Z' },
    { note: '合わせ目とボタン', line: 'nD', pts: [[90.5, 134.5], [92.5, 160.5]], w: 1.6 }, { fill: 'g1', ellipse: [99, 148, 2.6, 2.6] }, { fill: 'g2', rect: [99, 146, 2, 2] }, E,
    { note: 'かばんのひも', line: 'bD', pts: [[114, 116], [62, 162]], w: 8 }, { line: 'bM', pts: [[114, 116], [62, 162]], w: 5.4 }, { line: 'bL', pts: [[113.5, 118.5], [78.5, 149.5]], w: 1.4 }],
  tail: [
    { fill: 'rM', path: 'M108 118 L126 118 L134 148 L129 158 L113 155 L116 138 Z' }, { fill: 'rD', on: 'rM', path: 'M108 118 L118 120 L121 140 L118 156 L113 155 L116 138 Z' }, { fill: 'rL', on: 'rM', path: 'M122 120 L126 120 L132 146 L128 146 Z' },
    { px: ['r.r.r.r.r', 'r.r.r.r.r'], at: [113, 156], map: { r: 'rD' } }, E],
  wrap: [
    { fill: 'rM', smooth: [[57, 99], [70, 106], [90, 110], [110, 106], [121, 98], [125, 110], [121, 121], [104, 127], [88, 129], [70, 127], [55, 119], [53, 108]] },
    { fill: 'rL', on: 'rM', path: 'M62 101 L72 107 L90 111 L110 107 L120 100 L122 106 L110 113 L90 117 L70 113 L60 106 Z' }, { fill: 'rH', on: 'rL', path: 'M96 111 L110 108 L118 102 L119 105 L110 111 L98 114 Z' },
    { fill: 'rD', on: 'rM', path: 'M54 114 L70 121 L88 124 L106 121 L122 114 L122 124 L104 130 L88 132 L70 130 L54 122 Z' }, { line: 'rD', pts: [[76.5, 113.5], [80.5, 126.5]], w: 1.4 }, { line: 'rD', pts: [[100.5, 114.5], [98.5, 126.5]], w: 1.4 },
    { note: '結び目', fill: 'rM', ellipse: [117, 116, 8, 7] }, { fill: 'rL', on: 'rM', ellipse: [119, 114, 4, 3] }, E],
  letter: [
    { fill: 'pp', poly: [[22, 118], [58, 109], [65, 137], [29, 147]] }, { fill: 'ppS', on: 'pp', poly: [[27, 138], [63, 128], [65, 137], [29, 147]] },
    { note: 'にじんだ宛名', fill: 'smudge', ellipse: [39, 124, 8, 2.4, -14] }, { fill: 'smudge', ellipse: [42, 131, 6, 2, -14] }, { fill: 'ppS', on: 'pp', ellipse: [47, 121, 4, 1.6, -14] },
    { note: '切手', fill: 'rM', poly: [[52, 113], [58, 111.6], [59.6, 118], [53.6, 119.6]] }, E,
    { note: '手袋の手', group: [
      { fill: 'bM', smooth: [[34, 140], [44, 134], [56, 136], [60, 146], [56, 158], [42, 162], [32, 154]] }, { fill: 'bL', on: 'bM', path: 'M40 138 L54 138 L57 144 L44 143 Z' }, { fill: 'bD', on: 'bM', path: 'M32 152 L44 158 L58 152 L56 162 L40 164 Z' },
      { line: 'bD', pts: [[42.5, 143.5], [41.5, 151.5]], w: 1.2 }, { line: 'bD', pts: [[48.5, 143.5], [48.5, 152.5]], w: 1.2 }, { line: 'bD', pts: [[54.5, 144.5], [55.5, 151.5]], w: 1.2 }, E] },
    { note: '手紙を押さえる親指', group: [{ fill: 'bM', ellipse: [41, 137, 5, 3.4, -20] }, { fill: 'bL', on: 'bM', rect: [39, 135, 4, 1] }, E] }],
};

/** 目。cx, cy は中心、rx は白目の幅の半分。kind: open, wide, half, smile, shut */
function eye(cx, cy, rx, kind) {
  if (kind === 'smile') return [{ line: 'ink', curve: [[cx - rx - .5, cy + 2.5], [cx - rx / 2, cy - 2.5], [cx + rx / 2, cy - 2.5], [cx + rx + .5, cy + 2.5]], w: 2.4 }];
  if (kind === 'shut') return [{ line: 'ink', curve: [[cx - rx - .5, cy - .5], [cx, cy + 2.5], [cx + rx + .5, cy - .5]], w: 2.4 }, { line: 'skin3', pts: [[cx - 2.5, cy + 5.5], [cx + 2.5, cy + 5.5]], w: 1 }];
  const wide = kind === 'wide', ry = wide ? 8 : 6.6, ir = wide ? [3.6, 4.2] : [rx - 1.2, 6], top = cy - ry;
  const L = [
    { fill: 'eyW', ellipse: [cx, cy, rx, ry] }, { fill: 'eyS', on: 'eyW', rect: [cx - rx, top, rx * 2, wide ? 2 : 3] },
    { fill: 'irD', ellipse: [cx + .5, cy + (wide ? 0 : .4), ir[0], ir[1]] }, { fill: 'irM', on: 'irD', ellipse: [cx + .5, cy + 3, ir[0] - .6, ir[1] - 2.6] }, { fill: 'irL', on: 'irM', ellipse: [cx + .5, cy + 4.6, ir[0] - 2, 1.6] },
    { fill: 'ink', ellipse: [cx + .8, cy - .4, wide ? 1.6 : 2.2, wide ? 2 : 2.8] }, { fill: 'eyW', rect: [Math.round(cx - ir[0] + 1), Math.round(cy - 4), 2, 2] },
    { note: '上まぶた', line: 'ink', curve: [[cx - rx - 1.5, cy - ry + 3.5], [cx - rx / 2, top - .5], [cx + rx / 2, top - .5], [cx + rx + 1.5, cy - ry + 3]], w: 2.6 },
    { line: 'skin3', pts: [[cx - 2.5, cy + ry + .5], [cx + 2.5, cy + ry + .5]], w: 1 }];
  if (kind === 'half') L.push({ note: '落ちたまぶた', fill: 'skin2', rect: [cx - rx - 1, top - 1, rx * 2 + 2, 5] }, { line: 'ink', pts: [[cx - rx - 1.5, cy - 1.5], [cx + rx + 1.5, cy - 2.5]], w: 2.6 });
  return L;
}
/** まゆ。lift: 全体の高さ、inner: 内側の端の上げ下げ（困ると上がる） */
const brows = (lift = 0, inner = 0) => [
  { line: 'hD', curve: [[66.5, 63.5 + lift], [73.5, 60.5 + lift], [82.5, 62.5 + lift + inner]], w: 2.2 },
  { line: 'hD', curve: [[97.5, 62.5 + lift + inner], [105.5, 60.5 + lift], [111.5, 63.5 + lift]], w: 2.2 }];
const MOUTH = {
  line: [{ line: 'mo', curve: [[85.5, 97.5], [90.5, 98.5], [95.5, 97.5]], w: 1.4 }],
  talk: [{ fill: 'mo', ellipse: [90.5, 98.5, 4, 3] }, { fill: 'to', on: 'mo', rect: [88, 99, 5, 3] }],
  smile: [{ line: 'mo', curve: [[82.5, 95.5], [90.5, 100.5], [98.5, 95.5]], w: 1.6 }],
  laugh: [{ fill: 'mo', path: 'M82 95 L99 95 C98 102 94 105 90.5 105 C87 105 83 102 82 95 Z' }, { fill: 'to', on: 'mo', ellipse: [90.5, 103, 4.4, 2.4] }, { fill: 'eyW', on: 'mo', rect: [85, 95, 11, 2] }],
  oh: [{ fill: 'mo', ellipse: [90.5, 99, 2.6, 3] }],
  ohBig: [{ fill: 'mo', ellipse: [90.5, 99.5, 4, 5] }, { fill: 'to', on: 'mo', ellipse: [90.5, 102.5, 2.6, 1.8] }],
  wavy: [{ line: 'mo', pts: [[84.5, 98.5], [87.5, 96.5], [90.5, 98.5], [93.5, 96.5], [96.5, 98.5]], w: 1.4 }],
  wavyTalk: [{ fill: 'mo', path: 'M85 96 L96 96 L95 102 L86 102 Z' }, { fill: 'to', on: 'mo', rect: [88, 99, 5, 3] }],
};
/** 1コマ。head: 頭の [x, y, 傾き]、cap: 帽子の浮き、eyes / mouth / brow、letter: 手紙の [x, y, 傾き]、tail: しっぽの傾き、extra: 汗やきらめき */
const frame = (name, { head = [0, 0, 0], cap = 0, eyes = 'open', mouth = 'line', brow = [0, 0], letter = [0, 0, 0], tail = 0, blush = true, extra = [] }) => ({ name, draw: [
  { use: 'hairBack', at: [head[0], head[1]], rot: [head[2], 88, 108] }, { use: 'body' }, { use: 'tail', rot: [tail, 118, 118] }, { use: 'neck' }, { use: 'wrap' },
  { note: '頭', at: [head[0], head[1]], rot: [head[2], 88, 108], group: [
    { use: 'face' }, ...(blush ? [{ fill: 'blush', on: ['skin1', 'skin2'], ellipse: [70, 90, 5, 2.6] }, { fill: 'blush', on: ['skin1', 'skin0'], ellipse: [109, 89, 4.4, 2.4] }] : []),
    { note: '鼻', px: ['n', 'nn'], at: [92, 88], map: { n: 'skin3' } },
    { note: '目', group: [...eye(75, 78, 6.6, eyes), ...eye(103, 77, 5.6, eyes)] }, { note: '口', group: MOUTH[mouth] },
    { use: 'hairFront' }, { note: 'まゆ', group: brows(...brow) }, { use: 'cap', at: [0, -cap] }] },
  { use: 'letter', at: [letter[0], letter[1]], rot: [letter[2], 46, 146] }, ...extra] });
const sweat = [{ note: '汗', fill: 'drop', path: 'M128 70 C131 76 133 79 133 82 C133 85 131 87 128 87 C125 87 123 85 123 82 C123 79 125 76 128 70 Z' }, { fill: 'eyW', rect: [125, 80, 2, 3] }, { edge: 'ink' }];
const pop = [{ note: 'おどろきの線', line: 'g2', pts: [[130.5, 22.5], [137.5, 14.5]], w: 2 }, { line: 'g2', pts: [[136.5, 32.5], [146.5, 29.5]], w: 2 }, { line: 'g2', pts: [[122.5, 14.5], [124.5, 5.5]], w: 2 }];
const frames = {
  normal_c: frame('ふつう', {}), normal_o: frame('ふつう・話す', { mouth: 'talk' }), normal_b: frame('ふつう・まばたき', { eyes: 'shut' }),
  smile_c: frame('笑う', { head: [0, 1, 3], eyes: 'smile', mouth: 'smile', brow: [-2, 0], letter: [0, -3, -4], tail: -4 }),
  smile_o: frame('笑う・話す', { head: [0, 0, 3], eyes: 'smile', mouth: 'laugh', brow: [-2, 0], letter: [0, -4, -4], tail: -6 }),
  surprise_c: frame('おどろく', { head: [0, -1, 0], cap: 5, eyes: 'wide', mouth: 'oh', brow: [-5, 0], letter: [2, -8, -10], tail: -10, blush: false, extra: pop }),
  surprise_o: frame('おどろく・話す', { head: [0, -2, 0], cap: 6, eyes: 'wide', mouth: 'ohBig', brow: [-5, 0], letter: [2, -9, -10], tail: -12, blush: false, extra: pop }),
  trouble_c: frame('困る', { head: [0, 2, -3], eyes: 'half', mouth: 'wavy', brow: [0, -4], letter: [-2, 4, 9], tail: 5, extra: sweat }),
  trouble_o: frame('困る・話す', { head: [0, 2, -3], eyes: 'half', mouth: 'wavyTalk', brow: [0, -4], letter: [-2, 4, 9], tail: 5, extra: sweat }),
};
const spec = { style: 'gendai', kind: 'talk', char: 'haitatsu', method: 'style', name: '夜間郵便の配達員', size: [160, 160],
  brief: '夜間郵便の配達員の会話絵。160x160、胸から上、画面の右へ少し向く。紺の帽子と金の記章、あごの高さの黒い髪、茶色の大きなひとみ、赤いマフラー、手袋の手に宛名のにじんだ手紙。笑うと首をかしげて目が弓になる。おどろくと帽子が浮いて手紙がはね上がる。困るとまぶたが落ち、まゆの内側が上がり、手紙が下がって汗が出る。',
  palette, defs, frames,
  faces: { normal: { name: 'ふつう', closed: 'normal_c', open: 'normal_o', blink: 'normal_b' }, smile: { name: '笑う', closed: 'smile_c', open: 'smile_o' }, surprise: { name: 'おどろく', closed: 'surprise_c', open: 'surprise_o' }, trouble: { name: '困る', closed: 'trouble_c', open: 'trouble_o' } } };
fs.writeFileSync(here + 'art/hero_face.json', JSON.stringify(spec));
const ids = Object.keys(frames), sheet = { w: 160 * ids.length, h: 160, rgba: new Uint8ClampedArray(160 * ids.length * 160 * 4) };
ids.forEach((id, n) => { const f = render({ ...spec, draw: frames[id].draw }); for (let y = 0; y < 160; y++) sheet.rgba.set(f.rgba.subarray(y * 160 * 4, (y + 1) * 160 * 4), (y * sheet.w + n * 160) * 4); });
write(here + 'assets/hero_face.png', sheet);
console.log('配達員の顔', ids.join(' '));
