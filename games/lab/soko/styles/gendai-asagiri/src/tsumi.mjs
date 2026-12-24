// 茶摘みの人「早摘みのおはる」。node A/src/tsumi.mjs で works/tsumi-style-sprite.json と tsumi-style-talk.json を書き出す
import path from 'node:path'; import { A, sprite, talk, save, rim, ring, shade } from '../kit/kit.mjs';

// ---------- 操作キャラ ----------
const basket = [
  { note: 'かごの胴。上が広い', fill: 'kara2', poly: [[23, 18], [36, 18], [35, 43], [27, 43]] },
  { note: '光の面', fill: 'kara3', on: 'kara2', poly: [[23, 18], [28, 18], [29, 43], [27, 43]] },
  { note: '影の面', fill: 'kara1', on: 'kara2', rect: [33, 18, 3, 25] },
  { note: '編み目。面の半分だけ', fill: 'kara1', on: 'kara2', rect: [29, 24, 4, 1], also: [{ rect: [29, 29, 4, 1] }, { rect: [29, 34, 4, 1] }, { rect: [30, 38, 3, 1] }] },
  { note: '口の縁', fill: 'kara3', rect: [22, 17, 15, 2] }, { fill: 'kara2', rect: [31, 18, 6, 1] },
  { note: '山盛りの葉', fill: 'leaf4', path: 'M23 17 C24 12 28 11 31 12 C34 12 36 14 36 17 Z' },
  { fill: 'leaf5', on: 'leaf4', path: 'M24 16 C25 13 27 12 30 12.5 L29 15 L25 16.5 Z' },
  { fill: 'leaf3', on: 'leaf4', rect: [33, 14, 3, 3] },
  ...rim({ kara2: 'kara1', kara3: 'kara1', leaf4: 'leaf3', leaf5: 'leaf3' })];
const torso = [
  { note: '藍の着物', fill: 'ai2', poly: [[35, 35], [46, 35], [47, 48], [35, 48]] },
  { fill: 'ai3', on: 'ai2', poly: [[36, 35], [40, 35], [38, 44], [36, 44]] },
  { fill: 'ai1', on: 'ai2', poly: [[44, 36], [47, 36], [47, 48], [45, 48]] },
  { note: '茜の前掛け', fill: 'aka3', poly: [[39, 42], [47, 42], [48, 50], [39, 50]] },
  { fill: 'aka2', on: 'aka3', poly: [[45, 42], [48, 42], [48, 50], [46, 50]] },
  { note: '背負いひも', line: 'kara3', pts: [[35.5, 36.5], [41.5, 41.5]], w: 2 },
  ...rim({ ai2: 'ai1', ai3: 'ai1', aka3: 'aka2' })];
const head = [
  { note: '手ぬぐい(姉さんかぶり)', fill: 'kina3', ellipse: [42, 26.5, 8.6, 7.6] },
  { fill: 'kina3', poly: [[34, 26], [31, 29], [33, 32], [36, 30]] },
  { fill: 'kina4', on: 'kina3', path: 'M35 25 C36 21 40 19.5 44 20 L43 22 C40 22 38 23.5 37 26 Z' },
  { fill: 'kina2', on: 'kina3', poly: [[33, 29], [36, 28], [37, 33], [34, 32]] },
  { note: '髪', fill: 'hairk2', ellipse: [44.5, 28.5, 6.6, 6.2] },
  { note: '顔', fill: 'skin3', ellipse: [45.5, 30, 5.6, 5.2] },
  { fill: 'skin4', on: 'skin3', rect: [41, 27, 4, 3] },
  { fill: 'skin2', on: 'skin3', path: 'M50 27 L52 27 L52 34 L46 36 L46 34.5 L49.5 33 Z' },
  { note: '手ぬぐいの前のへり', fill: 'kina2', on: ['hairk2', 'skin3', 'skin4'], path: 'M39 25 L51 24 L51 25.5 L39 26.5 Z' },
  { note: '目', fill: 'ink', rect: [45, 29, 2, 3], also: [{ rect: [49, 29, 2, 3] }] },
  { note: 'ほお', fill: 'aka4', rect: [42, 32, 2, 1] },
  ...rim({ kina3: 'kina2', kina4: 'kina2', skin3: 'skin1', skin4: 'skin1' })];
const armCmd = [
  { note: 'そで', fill: 'ai3', poly: [[39, 36], [43, 36], [44, 42], [40, 43]] },
  { fill: 'ai2', on: 'ai3', poly: [[42, 37], [44, 37], [44, 42], [42, 43]] },
  { note: '前腕と手', line: 'skin3', pts: [[42, 43], [42.5, 46]], w: 2.4 }, { fill: 'skin3', ellipse: [43, 47.5, 1.9, 1.9] },
  ...ring()];
const PIV = [41, 37], hand = (deg, dy = 0) => { const t = deg * Math.PI / 180, x = 2, y = 10.5; return [Math.round(PIV[0] + x * Math.cos(t) - y * Math.sin(t)), Math.round(PIV[1] + x * Math.sin(t) + y * Math.cos(t)) + dy]; };
const leaf = (deg, dy) => { const [x, y] = hand(deg, dy); return { note: '摘んだ芽', group: [{ fill: 'leaf5', rect: [x, y - 2, 2, 2] }, { fill: 'leaf4', rect: [x + 1, y - 1, 2, 2] }, ...ring()] }; };
const fly = (x, y) => ({ note: '飛ぶ芽', group: [{ fill: 'leaf5', rect: [x, y, 2, 2] }, { fill: 'leaf4', rect: [x + 1, y + 1, 2, 1] }, ...ring()] });

const sp = sprite({
  char: 'tsumi', name: '早摘みのおはる',
  brief: '朝霧の茶の村の画風で「早摘みのおはる」の操作キャラ。80x64、足もと(40,60)、右向き。朝いちばんに畑へ出る摘み手の娘。特徴は3つ。頭の上まで伸びる、上の広い竹の背負いかご(からし色、編み目は面の半分だけ)と、もう山盛りの茶の葉。生成りの手ぬぐいの姉さんかぶり。藍の着物に茜の前掛け、生成りの脚絆。光は左上で、輪郭は光の側だけ素材の段1、影の側は ink。立ち: 息づかいで胴が沈み、かごが1コマ遅れる。歩き8コマ: 歩幅の小さい前のめりの小走り(stride 16)。かごは1コマ遅れて揺れ、腕は大きく振る。しぐさ6コマ: 手前の手を前へ伸ばして芽をつまみ、もう一度つまみ、肩ごしにかごへ放る。芽が弧を描いて落ち、かごが1ドット沈む。',
  defs: { basket: [{ group: basket, at: [0, 1] }], torso, head, arm: armCmd, armFar: [{ group: armCmd, at: [5, 0] }] },
  layers: [
    { use: 'armFar', far: true, swing: 26, phase: 0.5, pivot: [46, 37] },
    'legs',
    { use: 'basket', lag: 1, swing: 2, pivot: [36, 38] },
    { use: 'torso', y: 40 },
    { use: 'head', lag: 1, y: 27 },
    { use: 'arm', swing: 26, pivot: PIV }],
  legs: { mode: 'std', hip: [41, 47], pants: 'ai2', shin: 'kina3', shoe: 'cha2', w: 5, shoeLen: 7, shoeH: 2 },
  walk: { stride: 16, fps: 11, bob: 1, lean: 5, lift: 3, name: '小走り' },
  idle: { fps: 3, name: '立ち' },
  act: { name: '摘んで、かごへ放る', fps: 7, frames: [
    { lean: 4, set: { arm: { rot: -70 } } },
    { lean: 6, set: { arm: { rot: -85 }, head: { at: [1, 1] } }, add: [leaf(-85, 0)] },
    { lean: 6, set: { arm: { rot: -60 }, head: { at: [1, 1] } }, add: [leaf(-60, 0)] },
    { lean: 2, set: { arm: { rot: -150 } }, add: [leaf(-150, 0)] },
    { set: { arm: { rot: -175 }, head: { at: [0, -1] } }, add: [fly(37, 11)] },
    { set: { arm: { rot: -40 }, basket: { at: [0, 1] } }, add: [fly(29, 11)] }] },
});
save(path.join(A, 'works/tsumi-style-sprite.json'), sp);

// ---------- 会話絵 ----------
const SK = { skin3: 'skin1', skin4: 'skin1', skin2: 'skin1' }, KI = { kina3: 'kina1', kina4: 'kina1', kina2: 'kina1' }, AI = { ai2: 'ai1', ai3: 'ai1', ai4: 'ai1' }, KA = { kara2: 'kara1', kara3: 'kara1' }, LF = { leaf4: 'leaf2', leaf5: 'leaf2', leaf3: 'leaf2' };
const tBasket = [
  { note: '背のかご。左の肩ごしに見える', fill: 'kara2', poly: [[4, 62], [56, 62], [54, 160], [10, 160]] },
  { fill: 'kara3', on: 'kara2', poly: [[4, 62], [22, 62], [24, 160], [10, 160]] },
  { fill: 'kara1', on: 'kara2', poly: [[44, 62], [56, 62], [54, 160], [44, 160]] },
  { note: '編み目。面の半分だけ', fill: 'kara1', on: 'kara2', rect: [24, 78, 20, 1], also: [{ rect: [24, 90, 20, 1] }, { rect: [24, 102, 20, 1] }, { rect: [30, 79, 1, 11] }, { rect: [38, 91, 1, 11] }, { rect: [30, 103, 1, 11] }, { rect: [24, 114, 20, 1] }] },
  { note: '口の縁', fill: 'kara3', rect: [2, 58, 56, 6] }, { fill: 'kara2', rect: [30, 61, 28, 3] }, { fill: 'kara1', rect: [48, 62, 10, 2] },
  { note: '山盛りの葉', fill: 'leaf4', path: 'M5 58 C6 44 18 36 30 38 C44 37 54 46 55 58 Z' },
  { fill: 'leaf5', on: 'leaf4', path: 'M9 54 C11 45 19 40 28 41 L26 46 L17 48 L13 55 Z' },
  { fill: 'leaf5', on: 'leaf4', poly: [[30, 46], [37, 44], [38, 48], [32, 50]] },
  { fill: 'leaf3', on: 'leaf4', path: 'M40 42 C48 44 53 50 54 58 L44 58 L46 50 Z' },
  { fill: 'leaf2', on: ['leaf4', 'leaf3'], poly: [[20, 52], [26, 50], [27, 53], [22, 55]], also: [{ poly: [[36, 53], [42, 52], [42, 55], [37, 56]] }] },
  ...rim({ ...KA, ...LF })];
const body = [
  { note: '首', fill: 'skin2', rect: [74, 98, 22, 20] },
  { note: '藍の着物の肩', fill: 'ai2', path: 'M22 166 L26 132 L40 120 L70 112 L100 112 L128 120 L142 134 L146 166 Z' },
  { note: '光の面。角ばった大きな面', fill: 'ai3', on: 'ai2', poly: [[26, 132], [40, 120], [66, 113], [58, 128], [44, 134], [36, 166], [22, 166]] },
  { fill: 'ai4', on: 'ai3', poly: [[30, 131], [41, 122], [54, 118], [46, 127]] },
  { note: '影の面', fill: 'ai1', on: 'ai2', poly: [[112, 116], [128, 120], [142, 134], [146, 166], [124, 166], [126, 138]] },
  { note: 'あごの下の影', fill: 'ai1', on: 'ai2', poly: [[70, 114], [100, 114], [96, 124], [86, 132]] },
  { note: '生成りのえり', fill: 'kina3', poly: [[68, 111], [76, 110], [88, 136], [84, 142]] }, { fill: 'kina2', poly: [[100, 110], [92, 111], [86, 132], [89, 138]] },
  { note: '背負いひも', fill: 'kara2', poly: [[44, 119], [54, 116], [60, 166], [48, 166]] }, { fill: 'kara3', on: 'kara2', poly: [[44, 119], [48, 118], [53, 166], [48, 166]] },
  { fill: 'kara2', poly: [[116, 117], [125, 119], [122, 166], [112, 166]] }, { fill: 'kara1', on: 'kara2', poly: [[121, 118], [125, 119], [122, 166], [118, 166]] },
  { note: '継ぎ当て', fill: 'aka3', rect: [66, 140, 9, 8] }, { px: ['k.k.k.k.k'], at: [66, 140], map: { k: 'kina3' } }, { px: ['k.k.k.k.k'], at: [66, 147], map: { k: 'kina3' } },
  { fill: 'kina2', rect: [98, 146, 7, 7] }, { px: ['k.k.k.k'], at: [98, 146], map: { k: 'kina4' } },
  { note: '茜の前掛けのひも', fill: 'aka3', rect: [60, 154, 52, 12] }, { fill: 'aka2', on: 'aka3', rect: [92, 154, 20, 12] },
  ...rim({ ...AI, ...KA, ...KI, skin2: 'skin1' })];
const headBack = [
  { note: '手ぬぐいの後ろと結び目', fill: 'kina3', ellipse: [78, 62, 39, 34] }, { fill: 'kina3', poly: [[42, 70], [30, 84], [38, 96], [50, 88]] },
  { fill: 'kina2', on: 'kina3', poly: [[38, 82], [50, 78], [50, 90], [40, 94]] },
  ...rim(KI)];
const tHead = [
  { note: '髪', fill: 'hairk2', ellipse: [84, 68, 34, 34] },
  { fill: 'hairk1', on: 'hairk2', poly: [[108, 60], [120, 60], [118, 96], [108, 100]] },
  { note: '顔', fill: 'skin3', path: 'M57 68 C57 52 70 46 88 46 C106 46 115 54 115 70 C115 84 106 96 96 100 L88 102 L78 100 C66 96 57 84 57 68 Z' },
  { note: '額と左ほおの光', fill: 'skin4', on: 'skin3', path: 'M60 62 C62 52 72 47 86 47 L82 56 L70 62 L66 80 L60 76 Z' },
  { note: '右とあご下の影', fill: 'skin2', on: 'skin3', path: 'M111 56 L116 62 L115 78 L104 95 L88 103 L80 101 L92 98 L102 89 L109 76 Z' },
  { note: '横の毛束', fill: 'hairk2', poly: [[55, 58], [61, 56], [62, 84], [58, 92], [54, 80]] }, { fill: 'hairk3', on: 'hairk2', rect: [56, 62, 2, 8] },
  { note: '前髪。先のとがった束', fill: 'hairk2', path: 'M58 62 L60 50 L112 48 L116 62 L110 54 L106 62 L100 55 L94 63 L88 56 L80 63 L74 57 L68 63 L64 58 Z' },
  { fill: 'hairk3', on: 'hairk2', poly: [[66, 53], [74, 52], [73, 55], [66, 56]] },
  { note: '手ぬぐい', fill: 'kina3', path: 'M44 64 C42 38 60 26 84 26 C106 26 122 38 122 58 L118 52 L56 54 L50 70 Z' },
  { note: '光の帯', fill: 'kina4', on: 'kina3', poly: [[50, 54], [54, 40], [66, 31], [80, 29], [70, 38], [60, 44], [57, 54]] },
  { note: '折り目の影', fill: 'kina2', on: 'kina3', poly: [[100, 30], [112, 36], [121, 52], [108, 50]] }, { fill: 'kina2', on: 'kina3', rect: [56, 51, 62, 2] },
  { note: '鼻', fill: 'skin2', rect: [90, 85, 2, 3] },
  { note: 'ほお', fill: 'aka4', rect: [61, 88, 6, 2], also: [{ rect: [103, 88, 5, 2] }] },
  ...rim({ ...KI, ...SK, hairk2: 'hairk1', hairk3: 'hairk1' })];
const EM = { k: 'ink', w: 'kina4', b: 'hairb2', d: 'hairb1', s: 'kina4', l: 'skin2' };
const eyeL = ['.kkkkkkkk.', 'kkkkkkkkkk', 'kwssbbbbwk', 'kwssdbbbwk', 'kwbdddbbwk', '.wbdddbbw.', '.wbdddbbw.', '.wbbdbbbw.', '..wbbbbw..', '..llllll..'];
const eyeR = ['.kkkkkkk.', 'kkkkkkkkk', 'kwssbbbwk', 'kwssdbbwk', 'kwbddbbwk', '.wbddbbw.', '.wbddbbw.', '.wbbdbbw.', '..wbbbw..', '..lllll..'];
const pair = (a, b, dy = 0) => [{ px: a, at: [66, 70 + dy], map: EM }, { px: b, at: [94, 70 + dy], map: EM }];
const eyes = {
  eyesN: pair(eyeL, eyeR),
  eyesBlink: pair(['k........k', 'kkkkkkkkkk', '.kkkkkkkk.', '..llllll..'], ['k.......k', 'kkkkkkkkk', '.kkkkkkk.', '..lllll..'], 5),
  eyesSmile: pair(['..kkkkkk..', '.kkkkkkkk.', 'kkk....kkk', 'kk......kk'], ['..kkkkk..', '.kkkkkkk.', 'kkk...kkk', 'kk.....kk'], 3),
  eyesSurprise: pair(['..kkkkkk..', '.kwwwwwwk.', 'kwwwwwwwwk', 'kwwssbbwwk', 'kwwsdbbwwk', 'kwwbddbwwk', 'kwwbbbbwwk', 'kwwwwwwwwk', '.kwwwwwwk.', '..kkkkkk..'], ['..kkkkk..', '.kwwwwwk.', 'kwwwwwwwk', 'kwssbbwwk', 'kwsdbbwwk', 'kwbddbwwk', 'kwbbbbwwk', '.kwwwwwk.', '..kkkkk..'], -1),
  eyesTrouble: pair(['kkkkkkkkkk', 'kkkkkkkkkk', 'kwbssbbbwk', '.wbdddbbw.', '.wbdddbbw.', '.wbbdbbbw.', '..wbbbbw..', '..llllll..'], ['kkkkkkkkk', 'kkkkkkkkk', 'kwssbbbwk', '.wbddbbw.', '.wbddbbw.', '..wbbbw..', '..lllll..'], 3) };
const up = (p) => p.map(([x, y]) => [x, y + 4]), brow = (l, r) => [{ line: 'hairk1', pts: up(l).map(([x, y]) => [x - 1, y]), w: 2 }, { line: 'hairk1', pts: up(r), w: 2 }];
const brows = {
  browN: brow([[67.5, 62.5], [72.5, 60.5], [76.5, 61.5]], [[95.5, 61.5], [99.5, 60.5], [103.5, 62.5]]),
  browSmile: brow([[66.5, 62.5], [71.5, 59.5], [76.5, 60.5]], [[95.5, 60.5], [100.5, 59.5], [104.5, 62.5]]),
  browTrouble: brow([[67.5, 63.5], [72.5, 61.5], [77.5, 58.5]], [[94.5, 58.5], [99.5, 61.5], [103.5, 63.5]]) };
const mouths = {
  mNC: [{ line: 'skin1', pts: [[82.5, 92.5], [85.5, 93.5], [89.5, 92.5]], w: 1 }],
  mNO: [{ fill: 'aka1', ellipse: [86, 93.5, 3.2, 2.6] }, { edge: 'skin1' }],
  mSC: [{ line: 'skin1', pts: [[80.5, 90.5], [83.5, 93.5], [88.5, 93.5], [91.5, 90.5]], w: 1 }],
  mSO: [{ fill: 'aka1', path: 'M80 90 L93 90 C92 97 81 97 80 90 Z' }, { fill: 'kina4', rect: [82, 90, 9, 2] }, { fill: 'aka3', rect: [84, 94, 5, 1] }, { edge: 'skin1' }],
  mUC: [{ fill: 'skin1', rect: [85, 92, 3, 3] }, { fill: 'aka1', rect: [86, 93, 1, 1] }],
  mUO: [{ fill: 'aka1', ellipse: [86.5, 94, 3, 4.2] }, { edge: 'skin1' }],
  mTC: [{ line: 'skin1', pts: [[81.5, 94.5], [84.5, 92.5], [88.5, 92.5], [91.5, 94.5]], w: 1 }],
  mTO: [{ fill: 'aka1', poly: [[83, 92], [90, 92], [92, 96], [81, 96]] }, { edge: 'skin1' }] };
const fist = [
  { note: 'そで口', fill: 'ai3', poly: [[112, 150], [136, 146], [140, 160], [112, 160]] }, { fill: 'ai2', on: 'ai3', poly: [[126, 148], [136, 146], [140, 160], [128, 160]] },
  { note: 'にぎった手。指の間隔は不ぞろい', fill: 'skin3', path: 'M114 132 L132 128 L137 134 L136 148 L118 152 L112 144 Z' },
  { fill: 'skin4', on: 'skin3', poly: [[114, 132], [126, 129], [124, 134], [115, 137]] },
  { fill: 'skin2', on: 'skin3', poly: [[130, 134], [137, 134], [136, 148], [128, 150]] },
  { fill: 'skin2', on: ['skin3', 'skin4'], rect: [117, 139, 12, 1], also: [{ rect: [118, 144, 9, 1] }, { rect: [121, 134, 1, 5] }] },
  ...rim({ ...SK, ...AI })];
const sprout = (hole) => [
  { note: '一芯二葉', line: 'leaf3', pts: [[124.5, 134], [125.5, 116]], w: 2 },
  { fill: 'leaf4', path: 'M125 122 C114 120 106 110 106 100 C116 102 124 110 126 120 Z' }, { fill: 'leaf5', on: 'leaf4', poly: [[108, 102], [116, 106], [120, 113], [112, 110]] },
  { fill: 'leaf4', path: 'M126 120 C128 108 136 100 146 98 C146 110 138 118 127 122 Z' }, { fill: 'leaf3', on: 'leaf4', poly: [[136, 108], [145, 100], [144, 110], [134, 118]] },
  { note: '芯', fill: 'leaf5', path: 'M124 116 C122 108 124 100 127 96 C130 102 129 110 127 116 Z' },
  ...(hole ? [{ note: '虫くいの穴', fill: 'none', ellipse: [113, 108, 2.6, 2.2] }, { fill: 'none', ellipse: [138, 108, 3, 2.4] }, { fill: 'none', poly: [[143, 98], [147, 98], [147, 103]] }] : []),
  ...rim(LF)];
const bit = (x, y) => ({ group: [{ fill: 'leaf4', poly: [[x, y + 3], [x + 4, y], [x + 8, y + 2], [x + 5, y + 6]] }, { fill: 'leaf5', on: 'leaf4', rect: [x + 2, y + 2, 3, 2] }, ...rim(LF)] });

const tk = talk({
  char: 'tsumi', name: '早摘みのおはる',
  brief: '朝霧の茶の村の画風で「早摘みのおはる」の会話絵。160x160、胸から上、斜め右向き。朝いちばんに畑へ出る摘み手の娘。生成りの手ぬぐいの姉さんかぶり、先のとがった黒い前髪、茶色のひとみ。藍の着物は角ばった面で4段、茜と生成りの継ぎ当てに点線の縫い目。左の肩ごしに、葉が山盛りの竹の背負いかご(編み目は面の半分)。右下の手に、摘んだばかりの一芯二葉。光は左上で、額と左ほおが明るく、右とあご下が影。ふつう: 芽を胸の前に持つ。笑い: 首をかしげ、目は弧、芽を高く見せる。驚き: 肩が上がり目が丸く、葉が3枚はねる。困る: 眉を寄せ、まぶたを下げ、虫くいの葉を持つ。口をあけたコマは口だけ変える。',
  defs: { tBasket, body, headBack, tHead, ...eyes, ...brows, ...mouths, fist,
    handN: [{ group: sprout(false) }, { use: 'fist' }],
    handHi: [{ group: [{ group: sprout(false) }, { use: 'fist' }], at: [-2, -12] }],
    handHole: [{ group: sprout(true) }, { use: 'fist' }],
    handJump: [{ use: 'fist', at: [0, -4] }, bit(112, 108), bit(128, 96), bit(140, 114)] },
  pivot: [84, 108],
  layers: [{ use: 'tBasket', on: 'still' }, { use: 'headBack', on: 'head' }, 'body', { use: 'tHead', on: 'head' }, { slot: 'eyes' }, { slot: 'brows' }, { slot: 'mouth' }, { slot: 'hand' }],
  blink: 'eyesBlink',
  faces: {
    normal: { eyes: 'eyesN', brows: 'browN', mouthC: 'mNC', mouthO: 'mNO', hand: 'handN' },
    smile: { eyes: 'eyesSmile', brows: 'browSmile', mouthC: 'mSC', mouthO: 'mSO', hand: 'handHi' },
    surprise: { eyes: 'eyesSurprise', brows: 'browSmile', mouthC: 'mUC', mouthO: 'mUO', hand: 'handJump' },
    trouble: { eyes: 'eyesTrouble', brows: 'browTrouble', mouthC: 'mTC', mouthO: 'mTO', hand: 'handHole' } },
  lines: [
    { face: 'normal', text: 'おはよう。霧が上がる前の芽が、いちばんやわらかいんだよ。' },
    { face: 'smile', text: 'ほら、一芯二葉。指が先に動くから、目はあとから付いてくるの。' },
    { face: 'surprise', text: 'えっ、もう蒸し場の煙が? まだ二かご目なのに!' },
    { face: 'trouble', text: '……この畝、虫に先を越された。朝いちばんは、わたしのはずなのに。' },
    { face: 'normal', text: 'かごが頭より高くなったら、ひと休み。それが、うちの決まり。' },
    { face: 'smile', text: '帰りは軽いよ。かごは重いけど、足が勝手に走るから。' }],
});
save(path.join(A, 'works/tsumi-style-talk.json'), tk);
