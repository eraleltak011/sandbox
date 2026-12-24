// 蒸し小屋の親方「湯気の源じい」。node A/src/mushi.mjs で works/mushi-style-sprite.json と mushi-style-talk.json を書き出す
import path from 'node:path'; import { A, sprite, talk, save, rim, ring } from '../kit/kit.mjs';
const CHAR = 'mushi', NAME = '蒸し小屋の源さん';

// ---------- 操作キャラ(右向き、足もと 40,60) ----------
const head = [
  { note: 'つんつんの短髪', fill: 'hairk2', poly: [[36, 22], [36, 15], [39, 16], [41, 12], [44, 15], [47, 12], [50, 15], [53, 16], [53, 22]] },
  { fill: 'hairk2', rect: [36, 20, 4, 8] },
  { note: '角ばった顔', fill: 'skin3', poly: [[39, 20], [53, 20], [54, 27], [52, 32], [43, 32], [39, 28]] },
  { fill: 'skin4', on: 'skin3', rect: [41, 22, 3, 4] },
  { note: 'あごの影(ひげの青み)', fill: 'skin2', on: 'skin3', poly: [[45, 30], [53, 26], [54, 28], [52, 32], [44, 32]] },
  { note: 'ねじり鉢巻', fill: 'aka3', rect: [36, 17, 18, 4] }, { fill: 'aka2', on: 'aka3', rect: [48, 17, 6, 4] }, { fill: 'aka2', on: 'aka3', rect: [40, 19, 3, 2] },
  { note: '結び目が角のように立つ', fill: 'aka3', poly: [[37, 18], [32, 12], [30, 15], [34, 21]] }, { fill: 'aka2', poly: [[36, 20], [30, 21], [31, 25], [36, 23]] },
  { note: '太い眉', fill: 'hairk1', rect: [44, 22, 4, 1], also: [{ rect: [50, 22, 3, 1] }] },
  { note: '目', fill: 'ink', rect: [45, 24, 2, 3], also: [{ rect: [50, 24, 2, 3] }] },
  { note: '口', fill: 'skin1', rect: [48, 29, 3, 1] },
  ...rim({ hairk2: 'hairk1', skin3: 'skin1', skin4: 'skin1', aka3: 'aka2', aka2: 'aka1' })];
const torso = [
  { note: '生成りのそでなし。肩が広い', fill: 'kina3', poly: [[32, 32], [49, 32], [51, 37], [50, 47], [35, 47], [32, 38]] },
  { fill: 'kina4', on: 'kina3', poly: [[32, 32], [39, 32], [37, 39], [32, 38]] },
  { fill: 'kina2', on: 'kina3', poly: [[47, 33], [51, 37], [50, 47], [47, 47]] },
  { note: 'こげ茶の前掛け', fill: 'cha2', poly: [[37, 40], [50, 40], [51, 50], [37, 50]] },
  { fill: 'cha3', on: 'cha2', rect: [37, 40, 4, 10] }, { fill: 'cha1', on: 'cha2', rect: [48, 41, 3, 9] },
  { note: '茜の帯', fill: 'aka3', rect: [34, 38, 17, 2] }, { fill: 'aka2', on: 'aka3', rect: [46, 38, 5, 2] },
  ...rim({ kina3: 'kina2', kina4: 'kina2', cha2: 'cha1', cha3: 'cha1', aka3: 'aka2' })];
const PIV = [38, 35], HAND = [10.5, 4.5];
const arm = [
  { note: '丸太の腕(素肌)', line: 'skin3', pts: [[37.5, 35], [39.5, 42]], w: 6 },
  { line: 'skin3', pts: [[40, 42.5], [47, 40.5]], w: 5 },
  { fill: 'skin4', on: 'skin3', rect: [35, 35, 2, 5] },
  { fill: 'skin2', on: 'skin3', poly: [[40, 44], [47, 42], [47, 43], [40, 45]] },
  { note: 'こぶし', fill: 'skin3', ellipse: [48.5, 39.5, 3, 3] }, { fill: 'skin2', on: 'skin3', rect: [49, 41, 3, 1] },
  { note: 'まくった袖', fill: 'kina4', poly: [[34, 31], [42, 31], [42, 35], [34, 36]] }, { fill: 'kina2', on: 'kina4', rect: [39, 34, 3, 2] },
  ...ring()];
const seiro = [
  { note: 'せいろ2段', fill: 'kara2', rect: [48, 34, 14, 9] },
  { fill: 'kara3', on: 'kara2', rect: [48, 34, 4, 9] }, { fill: 'kara1', on: 'kara2', rect: [59, 34, 3, 9] },
  { note: '段の継ぎ目', fill: 'kara1', rect: [48, 38, 14, 1] },
  ...rim({ kara2: 'kara1', kara3: 'kara1' })];
const lid = [
  { note: 'ふた', fill: 'kara3', path: 'M47 34 C48 29 62 29 63 34 Z' }, { fill: 'kara2', on: 'kara3', poly: [[56, 31], [61, 32], [63, 34], [55, 34]] },
  { note: 'つまみ', fill: 'cha2', rect: [53, 28, 4, 2] },
  ...rim({ kara3: 'kara1', cha2: 'cha1' })];
const puff = (x, y, s = 1) => ({ note: '湯気', group: [
  { fill: 'kina4', ellipse: [x, y, 2.2 * s, 1.8 * s] }, { fill: 'kina4', ellipse: [x + 2.5 * s, y - 1.5 * s, 2 * s, 1.6 * s] },
  { fill: 'kina3', on: 'kina4', rect: [Math.round(x + s), Math.round(y), Math.round(2 * s), 1] }, { edge: 'kina2' }] });
const off = (deg) => { const t = deg * Math.PI / 180, [x, y] = HAND; return [Math.round(x * Math.cos(t) - y * Math.sin(t) - x), Math.round(x * Math.sin(t) + y * Math.cos(t) - y)]; };
const lift = (deg, dx = 0) => { const [x, y] = off(deg); return { arm: { rot: deg }, lid: { at: [x + dx, y] } }; };

const sp = sprite({
  char: CHAR, name: NAME,
  brief: '朝霧の茶の村の画風で「蒸し小屋の源さん」の操作キャラ。80x64、足もと(40,60)、右向き。茶を蒸す小屋の親方。特徴は3つ。逆三角の広い肩と、袖をまくった丸太のような素肌の腕。茜のねじり鉢巻と、後ろで角のように立つ結び目、つんつんの黒い短髪と太い眉。腹の前に抱えた、からし色の竹のせいろ2段(ふた付き)と、白い湯気。服は生成りのそでなしに、こげ茶の前掛け、茜の帯、生成りの脚絆にわらじ。光は左上で、輪郭は光の側だけ素材の段1、影の側は ink。立ち: 息づかいで沈み、ふたのすき間から湯気がひと筋ずつ上がる。歩き8コマ: 腕を振らず、せいろを抱えたままどっしり歩く(stride 24)。頭とせいろが1コマ遅れて揺れ、湯気が後ろへ流れる。しぐさ6コマ: ふたを持ち上げると湯気がどっと上がり、顔を寄せて葉に小声で話しかけ、ふたを下ろして腰を沈める。',
  defs: { head, torso, arm, seiro, lid },
  layers: [
    'legs',
    { use: 'torso', y: 40 },
    { use: 'head', lag: 1, y: 24 },
    { use: 'seiro', lag: 1, y: 38 },
    { use: 'lid', lag: 1, y: 32 },
    { use: 'arm', pivot: PIV, y: 38 }],
  legs: { mode: 'std', hip: [42, 47], gap: 3, pants: 'cha2', shin: 'kina3', shoe: 'kara2', sole: 'kara1', w: 5, shoeLen: 7, shoeH: 3 },
  walk: { stride: 24, fps: 8, bob: 1, lean: 0, lift: 3, name: 'どっしり歩き',
    frames: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ add: [puff(59 + (i % 4), 29 - (i % 4) * 3, i % 4 === 3 ? 0.8 : 1)] })) },
  idle: { fps: 3, name: '立ち', frames: [{ add: [puff(59, 28)] }, { add: [puff(60, 24)] }, { add: [puff(61, 20, 0.8)] }, { add: [puff(59, 29, 0.8)] }] },
  act: { name: 'ふたを上げて、葉に小声', fps: 6, frames: [
    { set: lift(-15, 1), add: [puff(55, 29)] },
    { set: lift(-40, 4), add: [puff(53, 30, 1.3), puff(58, 26)] },
    { set: { ...lift(-40, 4), head: { at: [2, 2] } }, add: [puff(54, 31, 1.2), puff(60, 20, 1.5)] },
    { set: { ...lift(-40, 4), head: { at: [2, 2] } }, add: [puff(55, 32), puff(62, 16, 1.4)] },
    { set: lift(-15, 1), add: [puff(63, 14)] },
    { body: 1, set: lift(0) }] },
});
save(path.join(A, `works/${CHAR}-style-sprite.json`), sp);

// ---------- 会話絵 ----------
const SK = { skin3: 'skin1', skin4: 'skin1', skin2: 'skin1' }, KI = { kina3: 'kina1', kina4: 'kina1', kina2: 'kina1' }, AK = { aka3: 'aka1', aka4: 'aka1', aka2: 'aka1' }, KA = { kara2: 'kara1', kara3: 'kara1' }, CH = { cha2: 'cha1', cha3: 'cha1' }, HK = { hairk2: 'hairk1', hairk3: 'hairk1' };
const stitch = (x, y, n, c = 'kina4') => ({ px: [Array.from({ length: n }, (_, i) => (i % 2 ? '.' : 'k')).join('')], at: [x, y], map: { k: c } });
const body = [
  { note: '太い首', fill: 'skin2', poly: [[68, 96], [100, 96], [103, 120], [65, 120]] }, { fill: 'skin3', on: 'skin2', poly: [[68, 96], [79, 96], [76, 110], [66, 118]] },
  { note: '素肌の肩と腕', fill: 'skin3', path: 'M6 166 L10 138 L30 122 L62 113 L108 113 L136 122 L154 138 L158 166 Z' },
  { note: '光の塊', fill: 'skin4', on: 'skin3', poly: [[12, 138], [30, 123], [46, 118], [34, 134], [22, 146], [18, 166], [8, 166]] },
  { note: '影の塊', fill: 'skin2', on: 'skin3', poly: [[134, 122], [154, 138], [158, 166], [136, 166], [140, 142]] },
  { note: '腕と胸の境、力こぶの線', fill: 'skin2', on: ['skin3', 'skin4'], poly: [[36, 142], [40, 138], [42, 166], [38, 166]], also: [{ poly: [[14, 150], [24, 147], [25, 149], [15, 153]] }] },
  { note: '生成りのそでなし', fill: 'kina3', poly: [[44, 118], [66, 111], [84, 136], [102, 111], [124, 118], [132, 166], [36, 166]] },
  { fill: 'kina4', on: 'kina3', poly: [[44, 118], [60, 113], [68, 124], [54, 134], [50, 166], [36, 166]] },
  { fill: 'kina2', on: 'kina3', poly: [[110, 114], [124, 118], [132, 166], [116, 166], [119, 138]] },
  { note: 'えりの折りと、肩からのしわ', fill: 'kina2', on: ['kina3', 'kina4'], poly: [[66, 111], [70, 112], [86, 134], [84, 136]], also: [{ poly: [[46, 120], [58, 128], [56, 131], [45, 124]] }, { poly: [[52, 140], [60, 136], [61, 139], [53, 144]] }] },
  { fill: 'kina1', on: 'kina2', poly: [[112, 120], [122, 126], [121, 129], [112, 124]] },
  { note: '藍の継ぎ当て', fill: 'ai2', rect: [44, 146, 10, 9] }, { fill: 'ai3', on: 'ai2', rect: [44, 146, 5, 4] }, { fill: 'ai1', on: 'ai2', rect: [50, 151, 4, 4] }, stitch(44, 146, 10), stitch(44, 154, 10),
  { note: '茜の継ぎ当て', fill: 'aka3', rect: [118, 148, 8, 8] }, { fill: 'aka2', on: 'aka3', rect: [122, 152, 4, 4] }, stitch(118, 148, 8),
  { note: 'こげ茶の前掛けの胸当て', fill: 'cha2', poly: [[62, 138], [108, 138], [112, 166], [58, 166]] },
  { fill: 'cha3', on: 'cha2', poly: [[62, 138], [78, 138], [70, 152], [64, 166], [58, 166]] },
  { fill: 'cha1', on: 'cha2', poly: [[98, 138], [108, 138], [112, 166], [102, 166]] },
  { note: '折りじわ', fill: 'cha1', on: ['cha2', 'cha3'], poly: [[64, 147], [96, 145], [96, 146], [64, 149]] },
  { note: '肩ひも', fill: 'cha2', poly: [[62, 138], [69, 138], [77, 117], [71, 114]], also: [{ poly: [[101, 138], [108, 138], [100, 113], [95, 116]] }] }, { fill: 'cha3', on: 'cha2', poly: [[62, 138], [65, 138], [74, 116], [71, 114]] },
  { note: '生成りの継ぎ当て', fill: 'kina2', rect: [82, 152, 9, 8] }, stitch(82, 152, 9), stitch(82, 159, 9),
  ...rim({ ...SK, ...KI, ...CH })];
const headBack = [
  { note: '左の耳', fill: 'skin3', ellipse: [51, 75, 5, 8] }, { fill: 'skin2', on: 'skin3', rect: [50, 71, 3, 7] },
  { note: '鉢巻の結び目と、角のように立つ端', fill: 'aka3', poly: [[42, 46], [28, 26], [20, 36], [38, 54]] }, { fill: 'aka4', on: 'aka3', poly: [[28, 28], [35, 37], [30, 41], [23, 35]] },
  { fill: 'aka2', poly: [[44, 52], [24, 56], [27, 68], [45, 60]] }, { fill: 'aka1', on: 'aka2', poly: [[32, 62], [44, 57], [45, 60], [28, 67]] },
  { fill: 'aka3', poly: [[40, 43], [53, 41], [53, 55], [42, 57]] }, { fill: 'aka2', on: 'aka3', poly: [[46, 48], [53, 47], [53, 55], [46, 56]] },
  ...rim({ ...AK, ...SK })];
const tHead = [
  { note: 'つんつんの短髪。束の先をとがらせる', fill: 'hairk2', path: 'M51 44 L48 30 L57 35 L59 19 L69 29 L76 13 L84 27 L93 14 L98 28 L109 19 L109 32 L120 29 L119 44 Z' },
  { fill: 'hairk3', on: 'hairk2', poly: [[51, 42], [49, 32], [56, 36], [55, 42]], also: [{ poly: [[60, 22], [68, 30], [65, 38], [60, 36]] }, { poly: [[76, 16], [80, 25], [77, 32], [74, 25]] }] },
  { fill: 'hairk1', on: 'hairk2', poly: [[101, 27], [109, 21], [109, 33], [119, 31], [119, 44], [103, 44]], also: [{ poly: [[87, 27], [92, 17], [94, 29], [91, 40], [86, 40]] }] },
  { note: '顔。ほお骨とあごで角を付ける', fill: 'skin3', poly: [[54, 50], [116, 50], [118, 74], [112, 93], [100, 105], [74, 106], [60, 96], [53, 78]] },
  { note: '額と左ほおの光の塊', fill: 'skin4', on: 'skin3', poly: [[56, 53], [86, 53], [78, 61], [64, 65], [63, 85], [56, 79]] },
  { note: '右とあごの影の塊', fill: 'skin2', on: 'skin3', poly: [[108, 53], [116, 53], [118, 74], [112, 93], [100, 105], [80, 106], [96, 99], [106, 86], [110, 70]] },
  { note: 'もみあげ', fill: 'hairk2', poly: [[53, 50], [62, 50], [60, 64], [58, 84], [54, 76]] }, { fill: 'hairk3', on: 'hairk2', rect: [55, 56, 2, 8] }, { fill: 'hairk1', poly: [[109, 50], [117, 50], [118, 72], [114, 84], [111, 62]] },
  { note: 'ねじり鉢巻', fill: 'aka3', poly: [[49, 40], [120, 38], [121, 51], [50, 53]] },
  { fill: 'aka4', on: 'aka3', poly: [[50, 41], [74, 40], [68, 45], [50, 47]] },
  { fill: 'aka2', on: 'aka3', poly: [[100, 39], [120, 38], [121, 51], [104, 52]] },
  { note: 'ねじり目', fill: 'aka2', on: ['aka3', 'aka4'], poly: [[58, 53], [64, 40], [67, 40], [61, 53]], also: [{ poly: [[73, 53], [79, 40], [82, 40], [76, 53]] }, { poly: [[88, 53], [94, 39], [97, 39], [91, 53]] }] },
  { fill: 'aka1', on: 'aka2', poly: [[105, 52], [110, 38], [112, 38], [107, 52]] },
  { note: '鼻の影', fill: 'skin2', on: ['skin3', 'skin4'], rect: [90, 79, 2, 8], also: [{ rect: [85, 86, 7, 2] }] }, { fill: 'skin1', rect: [91, 86, 3, 2] },
  { note: 'ほお紅', fill: 'aka4', rect: [59, 87, 6, 2], also: [{ rect: [104, 86, 5, 2] }] },
  { note: '目じりと額のしわ', fill: 'skin2', on: ['skin3', 'skin4'], rect: [58, 72, 5, 1], also: [{ rect: [59, 75, 3, 1] }, { rect: [70, 56, 14, 1] }, { rect: [68, 91, 2, 5] }] },
  { note: '無精ひげ。あごの際に寄せる', fill: 'skin2', on: 'skin3', rect: [66, 98, 3, 2], also: [{ rect: [72, 101, 4, 2] }, { rect: [79, 103, 3, 1] }] },
  { fill: 'skin1', on: 'skin2', rect: [86, 103, 6, 1], also: [{ rect: [95, 100, 5, 1] }, { rect: [103, 94, 4, 1] }] },
  ...rim({ ...HK, ...SK, ...AK })];
const EM = { k: 'ink', w: 'kina4', b: 'hairk3', d: 'hairk1', s: 'kina4', l: 'skin2' };
const eyeL = ['.llllllll.', 'kkkkkkkkkk', 'kkkkkkkkkk', 'kwssbbbbwk', '.wssdbbbw.', '.wbdddbbw.', '.wbbdbbbw.', '..wbbbbw..', '..llllll..'];
const eyeR = ['.lllllll.', 'kkkkkkkkk', 'kkkkkkkkk', 'kwssbbbwk', '.wssdbbw.', '.wbddbbw.', '.wbbdbbw.', '..wbbbw..', '..lllll..'];
const pair = (a, b, dy = 0) => [{ px: a, at: [66, 67 + dy], map: EM }, { px: b, at: [94, 67 + dy], map: EM }];
const eyes = {
  eyesN: pair(eyeL, eyeR),
  eyesBlink: pair(['k........k', 'kkkkkkkkkk', '.kkkkkkkk.', '..llllll..'], ['k.......k', 'kkkkkkkkk', '.kkkkkkk.', '..lllll..'], 5),
  eyesSmile: pair(['..kkkkkk..', '.kkkkkkkk.', 'kkk....kkk', 'kk......kk', 'l........l'], ['..kkkkk..', '.kkkkkkk.', 'kkk...kkk', 'kk.....kk', 'l.......l'], 3),
  eyesSurprise: pair(['..kkkkkk..', '.kwwwwwwk.', 'kwwwwwwwwk', 'kwwssbbwwk', 'kwwsdbbwwk', 'kwwbddbwwk', 'kwwbbbbwwk', 'kwwwwwwwwk', '.kwwwwwwk.', '..kkkkkk..'], ['..kkkkk..', '.kwwwwwk.', 'kwwwwwwwk', 'kwssbbwwk', 'kwsdbbwwk', 'kwbddbwwk', 'kwbbbbwwk', '.kwwwwwk.', '..kkkkk..'], -1),
  eyesTrouble: pair(['.llllllll.', 'kkkkkkkkkk', 'kkkkkkkkkk', 'kkkkkkkkkk', 'kwbdddbbwk', '.wbbdbbbw.', '..wbbbbw..', '..llllll..'], ['.lllllll.', 'kkkkkkkkk', 'kkkkkkkkk', 'kkkkkkkkk', 'kwbddbbwk', '.wbbdbbw.', '..wbbbw..', '..lllll..'], 2) };
const brow = (l, r) => [{ line: 'hairk1', pts: l, w: 3 }, { line: 'hairk1', pts: r, w: 3 }];
const brows = {
  browN: brow([[64.5, 61.5], [71.5, 61.5], [78.5, 64.5]], [[93.5, 64.5], [99.5, 61.5], [105.5, 61.5]]),
  browSmile: brow([[63.5, 63.5], [70.5, 59.5], [78.5, 61.5]], [[93.5, 61.5], [100.5, 59.5], [106.5, 63.5]]),
  browTrouble: brow([[63.5, 65.5], [71.5, 63.5], [78.5, 59.5]], [[93.5, 59.5], [100.5, 63.5], [106.5, 65.5]]) };
const mouths = {
  mNC: [{ line: 'skin1', pts: [[78.5, 94.5], [85.5, 95.5], [93.5, 93.5]], w: 1 }, { fill: 'skin2', rect: [82, 98, 7, 1] }],
  mNO: [{ fill: 'aka1', poly: [[77, 91], [95, 91], [93, 100], [79, 100]] }, { fill: 'kina4', rect: [79, 91, 14, 2] }, { fill: 'aka3', rect: [82, 97, 8, 2] }, { edge: 'skin1' }],
  mSC: [{ line: 'skin1', pts: [[77.5, 91.5], [80.5, 95.5], [91.5, 95.5], [94.5, 91.5]], w: 1 }],
  mSO: [{ fill: 'aka1', path: 'M76 90 L96 90 C95 101 77 101 76 90 Z' }, { fill: 'kina4', rect: [78, 90, 16, 3] }, { fill: 'aka3', rect: [82, 96, 8, 2] }, { edge: 'skin1' }],
  mUC: [{ fill: 'skin1', rect: [84, 92, 5, 5] }, { fill: 'aka1', rect: [85, 93, 3, 3] }],
  mUO: [{ fill: 'aka1', ellipse: [86.5, 95.5, 4.5, 5.5] }, { fill: 'kina4', rect: [84, 91, 5, 2] }, { edge: 'skin1' }],
  mTC: [{ line: 'skin1', pts: [[80.5, 96.5], [84.5, 94.5], [89.5, 94.5], [93.5, 96.5]], w: 1 }],
  mTO: [{ fill: 'aka1', rect: [89, 93, 5, 3] }, { edge: 'skin1' }] };
// 持ち物。せいろ(右下)、ふた、蒸した葉、湯気、しおれた葉
const box = [
  { note: 'せいろの胴2段', fill: 'kara2', rect: [106, 138, 48, 30] },
  { fill: 'kara3', on: 'kara2', rect: [106, 138, 11, 30] }, { fill: 'kara1', on: 'kara2', rect: [144, 138, 10, 30] },
  { note: '編み目。面の半分だけ', fill: 'kara1', on: 'kara2', rect: [120, 144, 14, 1], also: [{ rect: [120, 148, 14, 1] }, { rect: [126, 145, 1, 3] }, { rect: [120, 158, 14, 1] }, { rect: [130, 159, 1, 4] }, { rect: [120, 163, 14, 1] }] },
  { note: '段の継ぎ目', fill: 'kara1', rect: [106, 152, 48, 2] }, { fill: 'kara3', on: 'kara1', rect: [106, 152, 8, 1] },
  { note: '口の縁', fill: 'kara3', rect: [104, 134, 52, 5] }, { fill: 'kara2', on: 'kara3', rect: [130, 136, 26, 3] }, { fill: 'kara1', on: 'kara2', rect: [146, 137, 10, 2] },
  ...rim(KA)];
const cap = [
  { note: 'ふた', fill: 'kara2', path: 'M104 134 C108 118 152 118 156 134 Z' },
  { fill: 'kara3', on: 'kara2', poly: [[108, 132], [112, 124], [126, 120], [122, 127], [116, 133]] },
  { fill: 'kara1', on: 'kara2', poly: [[140, 122], [152, 128], [155, 134], [142, 134]] }, { fill: 'kara1', on: 'kara2', rect: [122, 128, 16, 1] },
  { note: 'つまみ', fill: 'cha2', rect: [126, 114, 9, 6] }, { fill: 'cha3', on: 'cha2', rect: [126, 114, 4, 2] },
  ...rim({ ...KA, ...CH })];
const greens = [
  { note: '蒸した葉の山', fill: 'leaf4', path: 'M106 134 C110 123 150 123 154 134 Z' },
  { fill: 'leaf5', on: 'leaf4', poly: [[110, 132], [116, 127], [126, 125], [120, 131]], also: [{ poly: [[128, 128], [135, 127], [134, 131], [129, 131]] }] },
  { fill: 'leaf3', on: 'leaf4', poly: [[138, 126], [150, 130], [153, 134], [140, 134]] },
  ...rim({ leaf4: 'leaf3', leaf5: 'leaf3' })];
const grip = [
  { note: '太い手', fill: 'skin3', path: 'M94 146 L112 141 L117 148 L116 163 L100 167 L93 158 Z' },
  { fill: 'skin4', on: 'skin3', poly: [[95, 146], [109, 142], [106, 148], [96, 152]] },
  { fill: 'skin2', on: 'skin3', poly: [[111, 148], [117, 148], [116, 163], [109, 165]] },
  { note: '指の節。間隔は不ぞろい', fill: 'skin2', on: ['skin3', 'skin4'], rect: [98, 153, 12, 1], also: [{ rect: [99, 159, 10, 1] }, { rect: [104, 147, 1, 6] }] },
  ...rim(SK)];
const cloud = (x, y, s = 1) => ({ note: '湯気', group: [
  { fill: 'mist3', ellipse: [x, y, 9 * s, 7 * s] }, { fill: 'mist3', ellipse: [x + 9 * s, y - 6 * s, 8 * s, 6 * s] }, { fill: 'mist3', ellipse: [x - 5 * s, y - 9 * s, 6 * s, 5 * s] },
  { fill: 'kina4', on: 'mist3', poly: [[x - 6 * s, y - 2 * s], [x - 7 * s, y - 11 * s], [x - 2 * s, y - 12 * s], [x, y - 4 * s]] },
  { fill: 'mist2', on: 'mist3', poly: [[x + 2 * s, y + 4 * s], [x + 8 * s, y - 1 * s], [x + 15 * s, y - 4 * s], [x + 12 * s, y + 1 * s], [x + 5 * s, y + 6 * s]] },
  { edge: 'mist1' }] });
const wilt = [
  { note: 'しおれた芽。茎から左右に葉がたれる', line: 'leaf3', pts: [[128.5, 142], [127.5, 114]], w: 3 },
  { note: '左の葉(顔のほうへたれる)', fill: 'leaf3', path: 'M128 116 C120 104 104 106 98 124 L102 130 C106 122 116 120 126 124 Z' },
  { fill: 'leaf4', on: 'leaf3', poly: [[124, 114], [116, 109], [107, 111], [103, 117], [112, 114], [120, 117]] },
  { fill: 'leaf2', on: 'leaf3', poly: [[100, 122], [106, 120], [103, 128], [99, 127]] },
  { note: '右の葉', fill: 'leaf3', path: 'M128 114 C136 104 150 110 152 128 L147 132 C146 124 138 120 129 121 Z' },
  { fill: 'leaf2', on: 'leaf3', poly: [[140, 112], [150, 116], [152, 128], [147, 132], [146, 122]] },
  { note: '枯れた先', fill: 'kara1', poly: [[98, 124], [102, 124], [103, 130], [100, 132]], also: [{ poly: [[147, 127], [152, 127], [150, 134], [147, 132]] }] },
  { note: '芯', fill: 'leaf5', poly: [[126, 114], [128, 104], [131, 108], [130, 115]] },
  ...rim({ leaf3: 'leaf2', leaf4: 'leaf2', leaf5: 'leaf3', kara1: 'kara1' })];

const tk = talk({
  char: CHAR, name: NAME,
  brief: '朝霧の茶の村の画風で「蒸し小屋の源さん」の会話絵。160x160、胸から上、斜め右向き。茶を蒸す小屋の親方。ほお骨とあごの角ばった広い顔、太い眉、無精ひげ、先のとがった黒い短髪の束、茜のねじり鉢巻と左後ろで角のように立つ結び目。太い首と素肌の広い肩、生成りのそでなしに、こげ茶の前掛けの胸当て。藍、茜、生成りの継ぎ当てに点線の縫い目。右下に太い手で抱えた竹のせいろ(編み目は面の半分)と湯気。光は左上で、額と左ほおと左肩が角ばった明るい塊、右とあごが影。ふつう: ふたをしたせいろから湯気がひと筋。口をあけると歯の見える大きな四角い口(声が大きい)。笑い: 目が弧になり、ふたを取って蒸した葉と大きな湯気を見せる。驚き: 肩が上がり目が丸く、ふたが跳ねる。困る: 眉を寄せまぶたを下げ、しおれた葉をつまんで、口を小さくすぼめて小声で話しかける。',
  defs: { body, headBack, tHead, ...eyes, ...brows, ...mouths, box, cap, greens, grip, wilt,
    handN: [{ use: 'box' }, { use: 'cap' }, { use: 'grip' }, cloud(136, 104, 0.7)],
    handOpen: [{ use: 'box' }, { use: 'greens' }, { use: 'grip' }, cloud(132, 104, 1.1), cloud(146, 78, 0.8)],
    handJump: [{ use: 'box' }, { use: 'greens' }, { use: 'grip' }, { group: [{ use: 'cap' }], rot: [14, 130, 126], at: [8, -34] }, cloud(128, 112, 0.9)],
    handWilt: [{ use: 'wilt' }, { use: 'grip', at: [22, -4] }] },
  pivot: [84, 108],
  layers: ['body', { use: 'headBack', on: 'head' }, { use: 'tHead', on: 'head' }, { slot: 'eyes' }, { slot: 'brows' }, { slot: 'mouth' }, { slot: 'hand' }],
  blink: 'eyesBlink',
  faces: {
    normal: { eyes: 'eyesN', brows: 'browN', mouthC: 'mNC', mouthO: 'mNO', hand: 'handN' },
    smile: { eyes: 'eyesSmile', brows: 'browSmile', mouthC: 'mSC', mouthO: 'mSO', hand: 'handOpen' },
    surprise: { eyes: 'eyesSurprise', brows: 'browSmile', mouthC: 'mUC', mouthO: 'mUO', hand: 'handJump' },
    trouble: { eyes: 'eyesTrouble', brows: 'browTrouble', mouthC: 'mTC', mouthO: 'mTO', hand: 'handWilt' } },
  lines: [
    { face: 'normal', text: 'おう、来たか! 湯はもう沸いとる。葉を持ってこい!' },
    { face: 'smile', text: 'どうだ、この青い湯気。三十数えたら上げる。それより長くても短くてもいかん。' },
    { face: 'surprise', text: 'なにっ、二かご目がもう? ふたが足りんぞ、ふたが!' },
    { face: 'trouble', text: '……すまんな。熱いだろうが、もうちょっとの辛抱だ。いい茶になれよ。' },
    { face: 'normal', text: 'せいろは腕で上げるんじゃない。腰だ、腰!' },
    { face: 'smile', text: 'わしの声がでかい? 葉っぱは、そうは言わんぞ。' }],
});
save(path.join(A, `works/${CHAR}-style-talk.json`), tk);
