// 茶箱の運び屋「霧読みの早太」。node A/src/katsugi.mjs で works/katsugi-style-sprite.json と katsugi-style-talk.json を書き出す
import path from 'node:path'; import { A, sprite, talk, save, rim, ring } from '../kit/kit.mjs';
const CHAR = 'katsugi', NAME = '霧読みの早太';

// ---------- 操作キャラ ----------
const box = (x, y) => [
  { note: '茶箱', fill: 'cha2', rect: [x, y, 13, 12] },
  { note: '光の面', fill: 'cha3', on: 'cha2', rect: [x, y, 4, 12] },
  { note: '影の面', fill: 'cha1', on: 'cha2', rect: [x + 11, y, 2, 12] },
  { note: 'ふた', fill: 'cha3', rect: [x, y, 13, 2] }, { fill: 'cha1', rect: [x, y + 2, 13, 1] },
  { note: '貼り紙と印', fill: 'kina3', rect: [x + 5, y + 4, 5, 6] }, { fill: 'aka3', rect: [x + 6, y + 6, 3, 3] },
  { note: '角の金具', fill: 'kara2', rect: [x, y + 10, 2, 2], also: [{ rect: [x + 11, y + 10, 2, 2] }] },
  ...rim({ cha2: 'cha1', cha3: 'cha1', kara2: 'kara1' }),
  { note: '吊り縄', line: 'kara1', pts: [[x + 6.5, y - 7.5], [x + 1.5, y - 1.5]], w: 1 }, { line: 'kara1', pts: [[x + 6.5, y - 7.5], [x + 11.5, y - 1.5]], w: 1 }];
const pole = [
  { note: '天秤棒', fill: 'kara2', rect: [15, 33, 52, 2] }, { fill: 'kara3', on: 'kara2', rect: [15, 33, 30, 1] },
  { note: '端の縄かけ', fill: 'kara1', rect: [17, 33, 2, 2], also: [{ rect: [62, 33, 2, 2] }] },
  ...ring()];
const torso = [
  { note: '藍の半纏', fill: 'ai2', poly: [[35, 34], [46, 34], [47, 48], [35, 48]] },
  { fill: 'ai3', on: 'ai2', poly: [[35, 34], [39, 34], [38, 43], [35, 43]] },
  { fill: 'ai1', on: 'ai2', poly: [[44, 36], [47, 36], [47, 48], [45, 48]] },
  { note: '生成りのえり', fill: 'kina3', poly: [[43, 34], [46, 34], [47, 43], [45, 43]] },
  { note: '茜の帯', fill: 'aka3', rect: [35, 43, 13, 3] }, { fill: 'aka2', on: 'aka3', rect: [44, 43, 4, 3] },
  ...rim({ ai2: 'ai1', ai3: 'ai1', aka3: 'aka2', kina3: 'kina2' })];
const head = [
  { note: '鉢巻きの結びの先', fill: 'aka3', poly: [[35, 22], [29, 23], [27, 27], [31, 27], [35, 25]] }, { fill: 'aka2', on: 'aka3', poly: [[29, 25], [33, 25], [31, 27], [27, 27]] },
  { note: 'はねた短い髪', fill: 'hairk2', ellipse: [42, 25, 8, 7.6] },
  { fill: 'hairk2', poly: [[35, 22], [33, 16], [39, 19]], also: [{ poly: [[39, 19], [40, 14], [45, 18]] }, { poly: [[44, 18], [48, 14], [50, 20]] }] },
  { fill: 'hairk3', on: 'hairk2', poly: [[36, 19], [41, 17], [41, 19], [36, 21]] },
  { fill: 'hairk1', on: 'hairk2', rect: [35, 27, 4, 5] },
  { note: '顔', fill: 'skin3', ellipse: [45.5, 28, 5.6, 5.4] },
  { fill: 'skin4', on: 'skin3', rect: [41, 26, 4, 3] },
  { fill: 'skin2', on: 'skin3', path: 'M50 26 L52 26 L52 32 L46 34 L46 32.5 L49.5 31 Z' },
  { note: '茜のねじり鉢巻き', fill: 'aka3', on: ['hairk2', 'hairk3', 'skin3', 'skin4', 'skin2', 'hairk1'], path: 'M34 21 L52 20 L52 23.5 L34 24.5 Z' },
  { fill: 'aka2', on: 'aka3', rect: [38, 21, 2, 4], also: [{ rect: [44, 20, 2, 4] }, { rect: [50, 20, 2, 4] }] },
  { note: '目', fill: 'ink', rect: [45, 26, 2, 3], also: [{ rect: [49, 26, 2, 3] }] },
  { note: 'ほお', fill: 'aka4', rect: [42, 30, 2, 1] },
  ...rim({ hairk2: 'hairk1', hairk3: 'hairk1', skin3: 'skin1', skin4: 'skin1', aka3: 'aka2' })];
const armHold = [ // 手前の腕: 棒の前を握る
  { note: 'そで', fill: 'ai3', poly: [[39, 36], [43, 35], [48, 38], [46, 41], [40, 41]] }, { fill: 'ai2', on: 'ai3', poly: [[42, 39], [47, 39], [46, 41], [40, 41]] },
  { note: '前腕と手', line: 'skin3', pts: [[47, 39], [50, 36]], w: 2.4 }, { fill: 'skin3', ellipse: [51, 34.5, 2, 2] },
  ...ring()];
const armFree = [
  { fill: 'ai3', poly: [[39, 36], [43, 36], [44, 42], [40, 43]] }, { fill: 'ai2', on: 'ai3', poly: [[42, 37], [44, 37], [44, 42], [42, 43]] },
  { line: 'skin3', pts: [[42, 43], [42.5, 46]], w: 2.4 }, { fill: 'skin3', ellipse: [43, 47.5, 1.9, 1.9] }, ...ring()];
const note = (x, y) => ({ note: '口笛の音', group: [{ fill: 'kara3', rect: [x, y + 4, 3, 2] }, { fill: 'kara3', rect: [x + 2, y, 1, 5] }, { fill: 'kara3', rect: [x + 3, y, 2, 2] }, ...ring()] });

const sp = sprite({
  char: CHAR, name: NAME,
  brief: '朝霧の茶の村の画風で「霧読みの早太」の操作キャラ。80x64、足もと(40,60)、右向き。茶箱を天秤棒でかついで山道を町まで下る、足の速い運び屋の若者。特徴は3つ。肩にのせた竹の天秤棒が前後へ水平に伸び、両端に縄で下がる四角い茶箱(こげ茶、生成りの貼り紙に茜の印)で、影絵が横に長い T の字になる。茜のねじり鉢巻きと、後ろへ流れる結びの先。上にはねた短い黒髪。藍の半纏に茜の帯、生成りの股引に藍の脚絆、わらじ。上が暗く下が明るい。光は左上で、輪郭は光の側だけ素材の段1、影の側は ink。立ち: 息づかいで箱が1コマ遅れて沈む。歩き8コマ: 歩幅の大きい前のめりの早足(stride 32)。箱は前後で逆に、1コマ遅れて振れる。手前の手は棒を握ったまま、奥の腕だけ振る。しぐさ6コマ: 顔を上げて口笛を吹く。音が2つ、口もとから上へのぼり、箱が拍子をとって1ドットはねる。',
  defs: { pole, boxB: box(12, 42), boxF: box(56, 42), torso, head, arm: armHold, armFar: [{ group: armFree, at: [5, 0] }] },
  layers: [
    { use: 'armFar', far: true, swing: 30, phase: 0.5, pivot: [46, 37] },
    'legs',
    { use: 'torso', y: 40 },
    { use: 'boxB', lag: 1, swing: 5, pivot: [18, 34], y: 47 },
    { use: 'boxF', lag: 1, swing: 5, phase: 0.5, pivot: [62, 34], y: 47 },
    { use: 'pole', y: 47 },
    { use: 'head', lag: 1, y: 30 },
    { use: 'arm', y: 47 }],
  legs: { mode: 'std', hip: [41, 47], gap: 3, pants: 'kina3', shin: 'ai2', shoe: 'kara2', sole: 'kara1', w: 5, shoeLen: 7, shoeH: 2, lift: 5 },
  walk: { stride: 32, fps: 10, bob: 1, lean: 4, lift: 5, name: '早足' },
  idle: { fps: 3, name: '立ち' },
  act: { name: '口笛を吹く', fps: 6, frames: [
    { set: { head: { at: [1, -1] } } },
    { set: { head: { at: [1, -1] } }, add: [note(55, 25)] },
    { set: { head: { at: [1, -1] }, boxB: { at: [0, -1] }, boxF: { at: [0, -1] } }, add: [note(57, 20)] },
    { set: { head: { at: [1, -1] } }, add: [note(59, 14), note(55, 25)] },
    { set: { head: { at: [1, -1] }, boxB: { at: [0, -1] }, boxF: { at: [0, -1] } }, add: [note(57, 19)] },
    { add: [note(60, 13)] }] },
});
save(path.join(A, `works/${CHAR}-style-sprite.json`), sp);

// ---------- 会話絵 ----------
const SK = { skin3: 'skin1', skin4: 'skin1', skin2: 'skin1' }, KI = { kina3: 'kina1', kina4: 'kina1', kina2: 'kina1' }, AI = { ai2: 'ai1', ai3: 'ai1', ai4: 'ai1' }, KA = { kara2: 'kara1', kara3: 'kara1' }, CH = { cha2: 'cha1', cha3: 'cha1' }, AK = { aka3: 'aka1', aka4: 'aka1', aka2: 'aka1' }, HK = { hairk2: 'hairk1', hairk3: 'hairk1' }, LF = { leaf4: 'leaf2', leaf5: 'leaf2', leaf3: 'leaf2' };
const stitch = (x, y, n, c = 'kina3') => ({ px: [Array.from({ length: n }, (_, i) => (i % 2 ? '.' : 'k')).join('')], at: [x, y], map: { k: c } });
const tBox = (x) => [
  { note: '吊り縄', fill: 'kina2', rect: [x + 9, 112, 3, 34] }, { fill: 'kina1', rect: [x + 9, 118, 3, 1], also: [{ rect: [x + 9, 124, 3, 1] }, { rect: [x + 9, 130, 3, 1] }, { rect: [x + 9, 136, 3, 1] }] },
  { note: '茶箱の上の角', fill: 'cha2', rect: [x, 144, 22, 24] }, { fill: 'cha3', on: 'cha2', rect: [x, 144, 7, 24] }, { fill: 'cha1', on: 'cha2', rect: [x + 18, 144, 4, 24] },
  { fill: 'cha3', rect: [x, 144, 22, 4] }, { fill: 'cha1', rect: [x, 148, 22, 1] },
  { note: '貼り紙', fill: 'kina3', rect: [x + 8, 152, 9, 16] }, { fill: 'kina2', rect: [x + 8, 155, 9, 1] }, { fill: 'aka3', rect: [x + 10, 158, 5, 5] }, { fill: 'aka2', rect: [x + 13, 158, 2, 5] },
  { note: '金具', fill: 'kara2', rect: [x, 144, 4, 5] }, { fill: 'kara3', rect: [x, 144, 2, 2] },
  ...rim({ ...CH, ...KA, ...KI })];
const tPole = [
  { note: '天秤棒。首の後ろを通る', fill: 'kara2', poly: [[0, 110], [160, 100], [160, 109], [0, 119]] },
  { fill: 'kara3', on: 'kara2', poly: [[0, 110], [70, 106], [70, 109], [0, 113]] },
  { fill: 'kara1', on: 'kara2', poly: [[0, 117], [160, 107], [160, 109], [0, 119]] },
  { note: '竹の節', fill: 'kara1', on: ['kara2', 'kara3'], rect: [22, 109, 1, 9], also: [{ rect: [44, 108, 1, 8] }, { rect: [132, 102, 1, 8] }] },
  { note: '縄かけ', fill: 'kina2', rect: [7, 108, 7, 12] }, { fill: 'kina1', rect: [7, 112, 7, 1], also: [{ rect: [7, 116, 7, 1] }] },
  { fill: 'kina2', rect: [147, 99, 7, 12] }, { fill: 'kina1', rect: [147, 103, 7, 1], also: [{ rect: [147, 107, 7, 1] }] },
  ...rim({ ...KA, ...KI })];
const body = [
  { note: '首。顔より細い', fill: 'skin2', poly: [[75, 96], [95, 96], [97, 116], [73, 116]] }, { fill: 'skin1', poly: [[75, 100], [95, 100], [93, 104], [84, 106]] },
  { note: '藍の半纏', fill: 'ai2', path: 'M18 166 L24 134 L42 122 L70 114 L74 109 L98 109 L102 114 L128 122 L142 136 L146 166 Z' },
  { note: '胸もと', fill: 'skin3', poly: [[75, 109], [97, 109], [87, 138]] }, { fill: 'skin2', on: 'skin3', poly: [[75, 109], [97, 109], [93, 122], [86, 118], [80, 122]] },
  { note: '光の面。左上からの角ばった塊', fill: 'ai3', on: 'ai2', poly: [[24, 134], [42, 122], [66, 115], [60, 130], [46, 138], [38, 166], [18, 166]] },
  { fill: 'ai4', on: 'ai3', poly: [[30, 133], [42, 124], [54, 120], [47, 130]] },
  { note: '影の面', fill: 'ai1', on: 'ai2', poly: [[112, 117], [128, 122], [142, 136], [146, 166], [124, 166], [126, 140]] },
  { note: 'しわ。肩、えり、ひじから', fill: 'ai1', on: 'ai2', poly: [[58, 132], [66, 127], [64, 152]], also: [{ poly: [[98, 138], [106, 134], [102, 160]] }, { poly: [[108, 120], [118, 124], [110, 132]] }] },
  { fill: 'ai2', on: ['ai3', 'ai4'], poly: [[34, 140], [43, 137], [36, 160]], also: [{ poly: [[44, 123], [50, 122], [42, 132]] }] },
  { note: 'そでの縫い目', fill: 'ai1', on: ['ai2', 'ai3'], poly: [[48, 137], [50, 137], [44, 166], [42, 166]] },
  { note: '生成りのえり', fill: 'kina3', poly: [[64, 115], [74, 108], [88, 142], [82, 150]] }, { fill: 'kina4', on: 'kina3', poly: [[64, 115], [72, 110], [76, 122], [70, 124]] }, { fill: 'kina2', on: 'kina3', poly: [[78, 130], [84, 136], [88, 142], [82, 150]] },
  { fill: 'kina2', poly: [[108, 115], [98, 108], [87, 136], [91, 146]] }, { fill: 'kina1', on: 'kina2', poly: [[104, 120], [108, 115], [98, 134], [95, 136]] },
  { note: '継ぎ当て', fill: 'kara2', rect: [50, 143, 11, 9] }, { fill: 'kara1', on: 'kara2', rect: [57, 143, 4, 9] }, stitch(50, 143, 11), stitch(50, 151, 11),
  { fill: 'cha3', rect: [108, 146, 9, 8] }, stitch(108, 146, 9), stitch(108, 153, 9),
  { fill: 'aka3', rect: [26, 148, 7, 7] }, stitch(26, 148, 7, 'kina4'),
  { note: '茜の帯', fill: 'aka3', rect: [40, 160, 86, 8] }, { fill: 'aka2', on: 'aka3', rect: [96, 160, 30, 8] }, { fill: 'aka4', on: 'aka3', rect: [44, 160, 12, 2] },
  ...rim({ ...AI, ...KI, ...SK, ...KA, ...CH, aka3: 'aka2', aka4: 'aka2' })];
const headBack = [
  { note: '鉢巻きの結びと先', fill: 'aka3', poly: [[52, 50], [42, 54], [26, 50], [18, 58], [30, 62], [44, 62], [52, 60]] },
  { fill: 'aka3', poly: [[50, 56], [40, 64], [32, 80], [40, 82], [48, 70], [54, 62]] },
  { fill: 'aka4', on: 'aka3', poly: [[42, 54], [28, 51], [24, 55], [38, 57]] },
  { fill: 'aka2', on: 'aka3', poly: [[40, 66], [46, 66], [40, 82], [34, 80]], also: [{ poly: [[20, 57], [30, 59], [30, 62], [18, 58]] }] },
  ...rim(AK),
  { note: '後ろの髪', group: [{ fill: 'hairk2', path: 'M50 74 L49 50 L57 34 L74 26 L96 24 L112 30 L121 44 L121 66 L116 72 L58 78 Z' },
    { fill: 'hairk2', poly: [[56, 38], [50, 22], [66, 30]], also: [{ poly: [[68, 29], [70, 13], [82, 26]] }, { poly: [[84, 25], [93, 11], [98, 25]] }, { poly: [[100, 26], [112, 15], [112, 31]] }, { poly: [[114, 33], [127, 27], [122, 46]] }, { poly: [[49, 56], [42, 44], [52, 46]] }] },
    { note: '光の束', fill: 'hairk3', on: 'hairk2', poly: [[58, 36], [54, 26], [64, 32], [74, 28], [72, 18], [78, 27], [70, 34], [60, 42]] },
    { fill: 'hairk3', on: 'hairk2', poly: [[86, 27], [92, 16], [93, 28]] },
    { note: '影の束', fill: 'hairk1', on: 'hairk2', poly: [[112, 31], [121, 44], [121, 66], [116, 72], [114, 50]], also: [{ poly: [[100, 27], [110, 20], [108, 32]] }, { poly: [[50, 60], [56, 58], [58, 76], [52, 72]] }] },
    ...rim(HK)] }];
const tHead = [
  { note: '耳', fill: 'skin3', poly: [[53, 70], [59, 67], [61, 84], [56, 86]] }, { fill: 'skin2', on: 'skin3', rect: [56, 73, 2, 8] },
  { note: '顔。ほお骨とあごに角', fill: 'skin3', path: 'M58 62 L61 48 L110 45 L116 58 L116 76 L112 88 L103 98 L91 104 L81 103 L68 96 L60 84 Z' },
  { note: '左ほおの光。角ばった塊', fill: 'skin4', on: 'skin3', poly: [[60, 62], [78, 61], [72, 72], [71, 88], [63, 84], [60, 76]] },
  { note: '右とあごの影', fill: 'skin2', on: 'skin3', poly: [[109, 58], [116, 58], [116, 76], [112, 88], [103, 98], [91, 104], [84, 103], [98, 95], [106, 84], [110, 72]] },
  { note: '鉢巻きの下の影', fill: 'skin2', on: ['skin3', 'skin4'], poly: [[58, 58], [118, 52], [118, 54], [58, 61]] },
  { note: 'まぶたの影', fill: 'skin2', on: ['skin3', 'skin4'], rect: [66, 68, 10, 1], also: [{ rect: [94, 68, 9, 1] }] },
  { note: '鼻', fill: 'skin2', on: ['skin3', 'skin4'], poly: [[91, 76], [93, 76], [96, 87], [90, 88], [90, 86], [93, 85]] }, { fill: 'skin1', rect: [91, 88, 3, 1] },
  { note: 'ほお', fill: 'aka4', rect: [62, 88, 6, 2], also: [{ rect: [104, 87, 5, 2] }] },
  { note: 'あごの面', fill: 'skin2', on: 'skin3', rect: [82, 100, 8, 1] },
  ...rim(SK),
  { note: '茜のねじり鉢巻き', group: [{ fill: 'aka3', poly: [[52, 49], [118, 42], [120, 52], [53, 59]] },
    { fill: 'aka4', on: 'aka3', poly: [[54, 49], [64, 48], [60, 53], [54, 54]], also: [{ poly: [[70, 47], [78, 46], [74, 51], [68, 52]] }, { poly: [[86, 46], [92, 45], [89, 49], [84, 50]] }] },
    { fill: 'aka2', on: ['aka3', 'aka4'], poly: [[64, 48], [67, 48], [61, 58], [58, 58]], also: [{ poly: [[79, 46], [82, 46], [76, 56], [73, 57]] }, { poly: [[94, 45], [97, 44], [91, 55], [88, 55]] }, { poly: [[108, 43], [111, 43], [105, 53], [102, 54]] }, { poly: [[113, 45], [120, 47], [120, 52], [108, 53]] }] },
    ...rim({ aka3: 'aka2', aka4: 'aka2', aka2: 'aka1' })] },
  { note: '鉢巻きにかかる前髪。先のとがった束', group: [{ fill: 'hairk2', poly: [[57, 45], [66, 40], [61, 52]], also: [{ poly: [[67, 41], [80, 40], [75, 61]] }, { poly: [[80, 40], [89, 40], [86, 49]] }, { poly: [[91, 40], [103, 40], [101, 57]] }, { poly: [[105, 40], [116, 41], [114, 48]] }] },
    { fill: 'hairk3', on: 'hairk2', poly: [[68, 42], [73, 41], [73, 54]] }, { fill: 'hairk1', on: 'hairk2', poly: [[98, 40], [103, 40], [101, 57]], also: [{ poly: [[111, 41], [116, 41], [114, 48]] }] },
    ...rim(HK)] },
  { note: '鉢巻きにさした茶の小枝', group: [{ line: 'leaf3', pts: [[116.5, 52], [121.5, 36]], w: 2 },
    { fill: 'leaf4', path: 'M120 42 C126 40 132 34 134 26 C126 27 120 33 119 40 Z' }, { fill: 'leaf5', on: 'leaf4', poly: [[122, 36], [128, 30], [132, 28], [127, 35]] },
    { fill: 'leaf4', path: 'M119 40 C114 36 112 30 114 23 C120 27 122 33 121 39 Z' }, { fill: 'leaf3', on: 'leaf4', poly: [[117, 30], [120, 32], [121, 39], [118, 37]] },
    ...rim(LF)] }];
const EM = { k: 'ink', w: 'kina4', b: 'hairb2', d: 'hairb1', s: 'kina4', l: 'skin2' };
const pair = (a, b, dy = 0) => [{ px: a, at: [66, 70 + dy], map: EM }, { px: b, at: [94, 70 + dy], map: EM }];
const eyes = {
  eyesN: pair(['kkkkkkkkk.', 'kkkkkkkkkk', '.wssbbbbwk', '.wssdbbbwk', '.wbdddbbwk', '.wbdddbbw.', '.wbbdbbbw.', '..wbbbbw..', '..llllll..'], ['kkkkkkkk.', 'kkkkkkkkk', '.wssbbbwk', '.wssdbbwk', '.wbddbbwk', '.wbddbbw.', '.wbbdbbw.', '..wbbbw..', '..lllll..']),
  eyesBlink: pair(['k........k', 'kkkkkkkkkk', '.kkkkkkkk.', '..llllll..'], ['k.......k', 'kkkkkkkkk', '.kkkkkkk.', '..lllll..'], 5),
  eyesSmile: pair(['..kkkkkk..', '.kkkkkkkk.', 'kkk....kkk', 'kk......kk'], ['..kkkkk..', '.kkkkkkk.', 'kkk...kkk', 'kk.....kk'], 3),
  eyesSurprise: pair(['..kkkkkk..', '.kwwwwwwk.', 'kwwwwwwwwk', 'kwwssbbwwk', 'kwwsdbbwwk', 'kwwbddbwwk', 'kwwbbbbwwk', 'kwwwwwwwwk', '.kwwwwwwk.', '..kkkkkk..'], ['..kkkkk..', '.kwwwwwk.', 'kwwwwwwwk', 'kwssbbwwk', 'kwsdbbwwk', 'kwbddbwwk', 'kwbbbbwwk', '.kwwwwwk.', '..kkkkk..'], -1),
  eyesTrouble: pair(['kkkkkkkkkk', 'kkkkkkkkkk', 'kwwbbssbwk', '.wwbdddbw.', '.wwbdddbw.', '..wbbbbw..', '..llllll..'], ['kkkkkkkkk', 'kkkkkkkkk', 'kwbbssbwk', '.wbdddbw.', '.wbdddbw.', '..wbbbw..', '..lllll..'], 3) };
const brow = (l, r) => [{ line: 'hairk1', pts: l, w: 2.4 }, { line: 'hairk1', pts: r, w: 2.4 }];
const brows = {
  browN: brow([[64.5, 66.5], [70.5, 63.5], [77.5, 64.5]], [[93.5, 64.5], [99.5, 63.5], [104.5, 66.5]]),
  browSmile: brow([[64.5, 65.5], [70.5, 62.5], [77.5, 63.5]], [[93.5, 63.5], [99.5, 62.5], [104.5, 65.5]]),
  browTrouble: brow([[65.5, 67.5], [71.5, 65.5], [78.5, 62.5]], [[92.5, 62.5], [98.5, 65.5], [103.5, 67.5]]) };
const mouths = {
  mNC: [{ line: 'skin1', pts: [[81.5, 93.5], [88.5, 93.5], [91.5, 91.5]], w: 1 }],
  mNO: [{ note: '口笛の口', fill: 'aka1', rect: [85, 91, 4, 5] }, { edge: 'skin1' }, { fill: 'skin2', rect: [84, 98, 6, 1] }],
  mSC: [{ line: 'skin1', pts: [[78.5, 89.5], [81.5, 93.5], [90.5, 93.5], [93.5, 89.5]], w: 1 }],
  mSO: [{ fill: 'aka1', path: 'M78 90 L95 90 L92 97 L81 97 Z' }, { fill: 'kina4', rect: [80, 90, 13, 3] }, { fill: 'aka3', rect: [83, 95, 7, 1] }, { edge: 'skin1' }],
  mUC: [{ fill: 'aka1', ellipse: [86.5, 94, 2.4, 2.8] }, { edge: 'skin1' }],
  mUO: [{ fill: 'aka1', ellipse: [86.5, 94.5, 3.6, 4.6] }, { edge: 'skin1' }],
  mTC: [{ line: 'skin1', pts: [[80.5, 95.5], [84.5, 92.5], [89.5, 92.5], [92.5, 94.5]], w: 1 }],
  mTO: [{ fill: 'aka1', poly: [[83, 92], [91, 92], [93, 96], [81, 96]] }, { edge: 'skin1' }] };
const fist = [
  { note: 'そで', fill: 'ai2', poly: [[122, 116], [142, 112], [146, 136], [128, 130]] }, { fill: 'ai1', on: 'ai2', poly: [[136, 113], [142, 112], [146, 136], [138, 133]] }, { fill: 'ai3', on: 'ai2', poly: [[122, 116], [130, 114], [130, 124], [125, 126]] },
  { note: '棒を握る手。指の間隔は不ぞろい', fill: 'skin3', path: 'M120 96 L138 93 L143 99 L142 113 L124 117 L118 109 Z' },
  { fill: 'skin4', on: 'skin3', poly: [[120, 96], [132, 94], [130, 99], [121, 102]] },
  { fill: 'skin2', on: 'skin3', poly: [[136, 99], [143, 99], [142, 113], [134, 115]] },
  { fill: 'skin2', on: ['skin3', 'skin4'], rect: [126, 96, 1, 8], also: [{ rect: [131, 95, 1, 9] }, { rect: [122, 106, 13, 1] }] },
  ...rim({ ...SK, ...AI })];
const openHand = [
  { note: 'そで', fill: 'ai2', poly: [[120, 112], [142, 108], [146, 136], [128, 130]] }, { fill: 'ai1', on: 'ai2', poly: [[136, 109], [142, 108], [146, 136], [138, 133]] }, { fill: 'ai3', on: 'ai2', poly: [[120, 112], [129, 110], [130, 122], [124, 124]] },
  { note: 'ひらいた手', fill: 'skin3', path: 'M120 92 L140 90 L143 108 L124 112 Z' },
  { fill: 'skin3', poly: [[120, 93], [118, 74], [123, 73], [126, 92]], also: [{ poly: [[126, 92], [126, 68], [131, 68], [132, 91]] }, { poly: [[132, 91], [134, 70], [139, 71], [138, 91]] }, { poly: [[138, 92], [143, 78], [147, 80], [142, 96]] }, { poly: [[121, 100], [110, 92], [113, 88], [123, 94]] }] },
  { fill: 'skin4', on: 'skin3', poly: [[119, 76], [122, 75], [124, 92], [128, 96], [122, 100], [120, 92]] },
  { fill: 'skin2', on: 'skin3', poly: [[136, 92], [141, 92], [143, 108], [134, 110]] }, { fill: 'skin2', on: ['skin3', 'skin4'], rect: [124, 102, 12, 1] },
  ...rim({ ...SK, ...AI })];
const tNote = (x, y) => ({ group: [{ fill: 'kara3', ellipse: [x + 3, y + 13, 3.4, 2.6] }, { fill: 'kara3', rect: [x + 5, y, 2, 13] }, { fill: 'kara3', poly: [[x + 7, y], [x + 13, y + 3], [x + 13, y + 7], [x + 7, y + 4]] }, { fill: 'kara2', rect: [x + 2, y + 14, 4, 1] }, ...rim(KA)] });
const fog = [
  { note: '流れてくる霧。平らな帯、端は階段', fill: 'mist3', rect: [96, 124, 64, 5] }, { fill: 'mist3', rect: [102, 122, 40, 2], also: [{ rect: [90, 126, 6, 2] }, { rect: [110, 129, 50, 2] }] },
  { fill: 'mist2', rect: [104, 128, 56, 1], also: [{ rect: [118, 131, 42, 1] }] },
  { fill: 'mist3', rect: [0, 136, 52, 4] }, { fill: 'mist3', rect: [0, 134, 34, 2], also: [{ rect: [52, 138, 6, 2] }, { rect: [0, 140, 40, 2] }] }, { fill: 'mist2', rect: [0, 140, 46, 1] }];

const tk = talk({
  char: CHAR, name: NAME,
  brief: '朝霧の茶の村の画風で「霧読みの早太」の会話絵。160x160、胸から上、斜め右向き。茶箱を天秤棒でかついで山道を町まで下る、足の速い運び屋の若者。上にはねた短い黒髪を束で描き、茜のねじり鉢巻き(ねじりの影を斜めに5本)を締め、結びの先が左へ流れる。鉢巻きに茶の小枝を1本さす。顔はほお骨とあごに角があり、太い眉、茶色のひとみ。藍の半纏は角ばった面で4段、生成りのえり、からし・こげ茶・茜の継ぎ当てに点線の縫い目、茜の帯。首の後ろを竹の天秤棒が横切り、両端の縄から茶箱の角がのぞく。右の手で棒を握る。光は左上で、左ほおと左肩が明るい塊、右とあご下が影。ふつう: 棒を握り、口をあけると口笛の小さな口。笑い: 首をかしげ、目は弧、歯を見せ、音が2つ浮かぶ。驚き: 肩が上がり目が丸く、手を棒から放してひらく。困る: 眉を寄せてまぶたを下げ、横目で、胸の前を霧の帯が流れる。',
  defs: { tPole, tBoxL: tBox(0), tBoxR: tBox(140), body, headBack, tHead, ...eyes, ...brows, ...mouths, fist, openHand, fog,
    handN: [{ use: 'fist' }],
    handSmile: [{ use: 'fist' }, tNote(126, 52), tNote(140, 68)],
    handUp: [{ use: 'openHand' }],
    handFog: [{ use: 'fist' }, { use: 'fog' }] },
  pivot: [85, 108],
  layers: [{ use: 'tBoxL', on: 'body' }, { use: 'tBoxR', on: 'body' }, { use: 'tPole', on: 'body' }, { use: 'headBack', on: 'head' }, 'body', { use: 'tHead', on: 'head' }, { slot: 'eyes' }, { slot: 'brows' }, { slot: 'mouth' }, { slot: 'hand' }],
  blink: 'eyesBlink',
  faces: {
    normal: { eyes: 'eyesN', brows: 'browN', mouthC: 'mNC', mouthO: 'mNO', hand: 'handN' },
    smile: { eyes: 'eyesSmile', brows: 'browSmile', mouthC: 'mSC', mouthO: 'mSO', hand: 'handSmile' },
    surprise: { eyes: 'eyesSurprise', brows: 'browSmile', mouthC: 'mUC', mouthO: 'mUO', hand: 'handUp' },
    trouble: { eyes: 'eyesTrouble', brows: 'browTrouble', mouthC: 'mTC', mouthO: 'mTO', hand: 'handFog' } },
  lines: [
    { face: 'normal', text: '霧が谷の底までなら、近道の沢ぞい。尾根まで白けりゃ、遠回りだ。' },
    { face: 'smile', text: '口笛が聞こえたら道をあけてくれよ。箱より先に、音が町へ着くんだ。' },
    { face: 'surprise', text: 'うわっ、縄がゆるんだ! 箱が、箱が先に下りてっちまう!' },
    { face: 'trouble', text: '……今朝の霧は読めないな。足もとが見えない道は、足が速くても同じだ。' },
    { face: 'normal', text: '茶箱は前と後ろで同じ重さ。片方でも軽いと、まっすぐ走れない。' },
    { face: 'smile', text: '帰りは空箱だからな。上りのほうが、じつは速いんだぜ。' }],
});
save(path.join(A, `works/${CHAR}-style-talk.json`), tk);
