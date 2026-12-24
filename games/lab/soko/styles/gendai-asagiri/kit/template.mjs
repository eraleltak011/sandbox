// ひな形。A/src/<char>.mjs にコピーし、import を '../kit/kit.mjs' に、OUT を works に直してから、部品の絵を自分の人物に描きかえる。
// このままでも動く: node A/kit/template.mjs <出力フォルダ>  (works には書かない)
import path from 'node:path'; import { A, sprite, talk, save, rim, ring, shade } from './kit.mjs';
const OUT = process.argv[2] ?? null; if (!OUT) throw Error('出力フォルダを渡す。src にコピーしたら const OUT = path.join(A, "works") にする');
const CHAR = 'hinagata', NAME = 'ひな形の人';

// ---- 操作キャラ: 部品は「右向きで立った形」を 80x64 の座標でそのまま描く(足もと 40,60、腰は 41,47 あたり) ----
const torso = [{ fill: 'kara2', poly: [[35, 34], [47, 34], [48, 49], [34, 49]] }, { fill: 'kara3', on: 'kara2', poly: [[35, 34], [39, 34], [37, 45], [34, 45]] }, { fill: 'kara1', on: 'kara2', rect: [45, 35, 3, 14] }, ...rim({ kara2: 'kara1', kara3: 'kara1' })];
const head = [{ fill: 'hairb2', ellipse: [42, 26, 8, 8] }, { fill: 'hairb3', on: 'hairb2', rect: [37, 20, 6, 2] }, { fill: 'skin3', ellipse: [45, 28.5, 5.5, 5.5] }, { fill: 'skin2', on: 'skin3', rect: [49, 27, 2, 6] },
  { note: '目', fill: 'ink', rect: [45, 27, 2, 3], also: [{ rect: [49, 27, 2, 3] }] }, ...rim({ hairb2: 'hairb1', hairb3: 'hairb1', skin3: 'skin1' })];
const arm = [{ fill: 'kara3', poly: [[39, 35], [43, 35], [44, 43], [40, 44]] }, { fill: 'skin3', ellipse: [42.5, 46, 2, 2] }, ...ring()];
const sp = sprite({
  char: CHAR, name: NAME,
  brief: 'ここに、この絵をもう一度描かせるための指示を100字以上で書く。画風、大きさ、足もと、向き、特徴を3つ、色、光の向き、立ち・歩き・しぐさの動きの中身。ひな形のままでは短いので、検査を通すためにこの文を長くしてある。',
  defs: { torso, head, arm, armFar: [{ group: arm, at: [5, 0] }] },
  layers: [ // 奥から順。'legs' の所に足が入る
    { use: 'armFar', far: true, swing: 20, phase: 0.5, pivot: [46, 36] },
    'legs', { use: 'torso', y: 40 }, { use: 'head', lag: 1, y: 27 }, { use: 'arm', swing: 20, pivot: [41, 36] }],
  legs: { mode: 'std', hip: [41, 47], pants: 'cha2', shoe: 'cha1', w: 5 },
  walk: { stride: 24, fps: 9, bob: 1, lean: 0, lift: 4, name: '歩き' },
  act: { name: '手を上げる', fps: 6, frames: [{}, { set: { arm: { rot: -60 } } }, { set: { arm: { rot: -140 } } }, { set: { arm: { rot: -150 }, head: { at: [0, -1] } } }, { set: { arm: { rot: -140 } } }, { set: { arm: { rot: -40 } } }] },
});
save(path.join(OUT, `${CHAR}-style-sprite.json`), sp);

// ---- 会話絵: 160x160。体は y=166 まで描く(驚きで肩が3ドット上がっても下の端が空かない)。顔の幅 60〜70、首の付け根が pivot ----
const body = [{ fill: 'skin2', rect: [74, 98, 22, 18] }, { fill: 'kara2', path: 'M24 166 L28 132 L44 120 L70 112 L100 112 L126 120 L140 134 L144 166 Z' }, { fill: 'kara3', on: 'kara2', poly: [[28, 132], [44, 120], [64, 114], [50, 132], [38, 166], [24, 166]] }, { fill: 'kara1', on: 'kara2', poly: [[112, 116], [126, 120], [140, 134], [144, 166], [124, 166]] }, ...rim({ kara2: 'kara1', kara3: 'kara1', skin2: 'skin1' })];
const face = [{ fill: 'hairb2', ellipse: [84, 66, 35, 34] }, { fill: 'skin3', path: 'M57 68 C57 52 70 46 88 46 C106 46 115 54 115 70 C115 84 106 96 96 100 L88 102 L78 100 C66 96 57 84 57 68 Z' },
  { fill: 'skin4', on: 'skin3', poly: [[60, 62], [70, 50], [86, 47], [72, 60], [66, 80], [60, 76]] }, { fill: 'skin2', on: 'skin3', poly: [[111, 56], [116, 62], [115, 78], [104, 95], [88, 103], [100, 90], [109, 76]] },
  { fill: 'hairb2', poly: [[56, 64], [60, 46], [114, 46], [117, 64], [104, 56], [90, 62], [76, 55], [64, 62]] }, { fill: 'hairb3', on: 'hairb2', poly: [[64, 44], [78, 40], [76, 44], [64, 48]] },
  { note: '鼻', fill: 'skin2', rect: [90, 85, 2, 3] }, ...rim({ hairb2: 'hairb1', hairb3: 'hairb1', skin3: 'skin1', skin4: 'skin1', skin2: 'skin1' })];
const EM = { k: 'ink', w: 'kina4', b: 'hairb2', d: 'hairb1', s: 'kina4', l: 'skin2' };
const eye = ['.kkkkkkk.', 'kkkkkkkkk', 'kwssbbbwk', 'kwssdbbwk', 'kwbddbbwk', '.wbddbbw.', '.wbbdbbw.', '..wbbbw..', '..lllll..'], two = (px, dy = 0) => [{ px, at: [67, 70 + dy], map: EM }, { px, at: [94, 70 + dy], map: EM }];
const brow = (a, b) => [{ line: 'hairb1', pts: [[66.5, 66.5 + a], [76.5, 66.5 + b]], w: 2 }, { line: 'hairb1', pts: [[94.5, 66.5 + b], [104.5, 66.5 + a]], w: 2 }];
const tk = talk({
  char: CHAR, name: NAME,
  brief: 'ここに会話絵の指示を100字以上で書く。画風、大きさ、向き、顔と髪と服の特徴、持ち物、光の向き、表情ごとの違い(ふつう、笑い、驚き、困る)で何が変わるか。ひな形のままでは短いので、検査を通すためにこの文を長くしてある。',
  defs: { body, face, eyesN: two(eye), eyesBlink: two(['k.......k', 'kkkkkkkkk', '.kkkkkkk.'], 5), eyesSmile: two(['..kkkkk..', '.kkkkkkk.', 'kkk...kkk'], 3), eyesWide: two(['.kkkkkkk.', 'kwwwwwwwk', 'kwssbbwwk', 'kwsdbbwwk', 'kwbddbwwk', 'kwbbbbwwk', '.kwwwwwk.', '..kkkkk..'], -1),
    browN: brow(0, -1), browT: brow(1, -3),
    mC: [{ line: 'skin1', pts: [[82.5, 92.5], [89.5, 92.5]], w: 1 }], mO: [{ fill: 'aka1', ellipse: [86, 93.5, 3.2, 2.6] }, { edge: 'skin1' }],
    mSC: [{ line: 'skin1', pts: [[80.5, 90.5], [83.5, 93.5], [88.5, 93.5], [91.5, 90.5]], w: 1 }], mTC: [{ line: 'skin1', pts: [[81.5, 94.5], [84.5, 92.5], [88.5, 92.5], [91.5, 94.5]], w: 1 }] },
  pivot: [84, 108],
  layers: ['body', { use: 'face', on: 'head' }, { slot: 'eyes' }, { slot: 'brows' }, { slot: 'mouth' }], // 持ち物は { slot: 'hand' } を足し、faces の hand に部品名を書く
  blink: 'eyesBlink',
  faces: { normal: { eyes: 'eyesN', brows: 'browN', mouthC: 'mC', mouthO: 'mO' }, smile: { eyes: 'eyesSmile', brows: 'browN', mouthC: 'mSC', mouthO: 'mO' },
    surprise: { eyes: 'eyesWide', brows: 'browN', mouthC: 'mO', mouthO: 'mO' }, trouble: { eyes: 'eyesN', brows: 'browT', mouthC: 'mTC', mouthO: 'mO' } },
  lines: ['normal', 'smile', 'surprise', 'trouble', 'normal', 'smile'].map((face, i) => ({ face, text: `せりふ${i + 1}。その人にしか言えないことを書く。` })),
});
save(path.join(OUT, `${CHAR}-style-talk.json`), tk);
