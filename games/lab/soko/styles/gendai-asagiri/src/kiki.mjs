// 利き茶のばあさん「利き茶のおきく」。node A/src/kiki.mjs で works/kiki-style-sprite.json と kiki-style-talk.json を書き出す
import path from 'node:path'; import { A, sprite, talk, save, rim, ring } from '../kit/kit.mjs';
const CHAR = 'kiki', NAME = '利き茶のおきく';

// ---------- 操作キャラ(小さな体。上に白髪のお団子、前に急須) ----------
const head = [
  { note: '白髪', fill: 'kina3', ellipse: [41.5, 29, 8.2, 7.6] },
  { note: 'お団子', fill: 'kina3', ellipse: [38, 20, 4.4, 3.8] },
  { fill: 'kina4', on: 'kina3', rect: [35, 18, 3, 2], also: [{ rect: [35, 24, 5, 2] }] },
  { fill: 'kina2', on: 'kina3', poly: [[33, 30], [37, 29], [38, 37], [34, 36]], also: [{ rect: [40, 21, 2, 3] }] },
  { note: 'かんざしの玉', fill: 'aka3', rect: [42, 19, 3, 3] },
  { note: '顔', fill: 'skin3', ellipse: [45.5, 30.5, 5.6, 5.4] },
  { fill: 'skin2', on: 'skin3', path: 'M50 28 L52 28 L52 35 L46 36.5 L46 35 L49.5 33.5 Z' },
  { note: '生えぎわ', fill: 'kina3', on: ['skin3'], path: 'M39 25 L51 24 L51 26.5 L39 27.5 Z' },
  { note: '目', fill: 'ink', rect: [45, 30, 2, 2], also: [{ rect: [49, 30, 2, 2] }] },
  { note: 'ほお', fill: 'aka4', rect: [42, 33, 2, 1] },
  ...rim({ kina3: 'kina1', kina4: 'kina1', skin3: 'skin1', aka3: 'aka2' })];
const torso = [
  { note: '藍の着物のすそ', fill: 'ai2', poly: [[34, 45], [48, 45], [48, 52], [35, 52]] },
  { fill: 'ai3', on: 'ai2', rect: [35, 46, 3, 6] }, { fill: 'ai1', on: 'ai2', rect: [45, 46, 3, 6] },
  { note: 'からしのちゃんちゃんこ。丸い背', fill: 'kara2', poly: [[35, 37], [45, 36], [48, 40], [48, 47], [34, 47], [33, 41]] },
  { fill: 'kara3', on: 'kara2', poly: [[35, 37], [39, 37], [37, 44], [34, 45], [33, 41]] },
  { fill: 'kara1', on: 'kara2', rect: [46, 39, 2, 8] },
  ...rim({ kara2: 'kara1', kara3: 'kara1', ai2: 'ai1', ai3: 'ai1' })];
const armFar = [
  { note: '奥の腕。急須の柄へのびる', fill: 'kara3', poly: [[44, 38], [48, 38], [53, 43], [51, 46], [45, 42]] },
  { fill: 'skin3', ellipse: [52.5, 46, 2, 2] }, ...ring()];
const pot = [
  { note: '横手', fill: 'cha3', poly: [[50, 45], [54, 44], [54, 46], [50, 47]] },
  { note: '急須の口。短く', fill: 'aka3', poly: [[61, 42], [64, 40], [65, 41], [62, 45]] },
  { note: '胴', fill: 'aka3', ellipse: [57, 44, 5, 4] },
  { fill: 'aka2', on: 'aka3', poly: [[58, 45], [62, 43], [62, 48], [55, 48]] },
  { note: 'ふたと、つまみ', fill: 'aka2', rect: [54, 39, 6, 1] }, { fill: 'cha3', rect: [56, 37, 2, 2] },
  ...ring()];
const arm = [
  { note: 'そで', fill: 'kara3', poly: [[38, 38], [42, 38], [45, 44], [42, 46], [38, 42]] },
  { fill: 'kara2', on: 'kara3', poly: [[41, 39], [45, 44], [42, 46]] },
  { note: '手', fill: 'skin3', ellipse: [45, 46.5, 2, 2] },
  { note: '湯のみ', fill: 'kina4', rect: [46, 43, 4, 4] }, { fill: 'ai3', rect: [46, 45, 4, 1] },
  ...ring()];

const sp = sprite({
  char: CHAR, name: NAME,
  brief: '朝霧の茶の村の画風で「利き茶のおきく」の操作キャラ。80x64、足もと(40,60)、右向き。村でいちばん舌の利く、小さな体のばあさん。特徴は3つ。頭のてっぺんの白髪の大きなお団子と茜のかんざしの玉。体より前へ腕をのばして運ぶ、朱色の横手の急須。からし色のちゃんちゃんこに藍の着物、白い足袋に茜の鼻緒。背は46で丸く、足は短い。光は左上で、輪郭は光の側だけ素材の段1、影の側は ink。立ち: 息づかいで胴が沈み、急須が1コマ遅れる。歩き8コマ: 歩幅の小さい、ゆっくりした前かがみのすり足(stride 16)。体が左右に1ドット揺れ、急須はこぼさないよう揺らさない。しぐさ6コマ: 手前の手の湯のみを口へ運び、あごを上げてひと口ふくみ、うなずいて、急須をかかげる。',
  defs: { head, torso, armFar, pot, arm },
  layers: [
    { use: 'armFar', far: true, lag: 1, pivot: [46, 39] },
    'legs',
    { use: 'torso', y: 42, sway: 1 },
    { use: 'head', lag: 1, y: 28, sway: 1 },
    { use: 'pot', lag: 1, y: 43 },
    { use: 'arm', swing: 5, pivot: [40, 39] }],
  legs: { mode: 'std', hip: [41, 50], gap: 3, pants: 'kina3', shoe: 'cha2', shoeTop: 'aka3', w: 5, shoeLen: 7, shoeH: 2 },
  walk: { stride: 16, fps: 7, bob: 1, lean: 4, lift: 2, name: 'すり足' },
  idle: { fps: 3, name: '立ち' },
  act: { name: 'ひと口ふくんで、うなずく', fps: 5, frames: [
    { set: { arm: { rot: -25 } } },
    { set: { arm: { rot: -50 } } },
    { set: { arm: { rot: -62 }, head: { at: [-1, -1] } } },
    { set: { arm: { rot: -62 }, head: { at: [-1, -1] } } },
    { set: { arm: { rot: -25 }, head: { at: [1, 1] } } },
    { set: { head: { at: [0, -1] }, pot: { at: [1, -4] }, armFar: { at: [1, -4] } } }] },
});
save(path.join(A, `works/${CHAR}-style-sprite.json`), sp);

// ---------- 会話絵 ----------
const SK = { skin3: 'skin1', skin4: 'skin1', skin2: 'skin1' }, KI = { kina3: 'kina1', kina4: 'kina1', kina2: 'kina1' }, AI = { ai2: 'ai1', ai3: 'ai1', ai4: 'ai1' }, KA = { kara2: 'kara1', kara3: 'kara1' }, AK = { aka3: 'aka1', rust2: 'rust1' };
const dots = (x, y, n, c = 'kina3', v = false) => ({ px: v ? Array.from({ length: n }, (_, i) => (i % 2 ? '.' : 'k')) : [Array.from({ length: n }, (_, i) => (i % 2 ? '.' : 'k')).join('')], at: [x, y], map: { k: c } });
const body = [
  { note: '首。顔より細い', fill: 'skin2', rect: [77, 96, 18, 24] },
  { fill: 'skin1', rect: [84, 106, 1, 9], also: [{ rect: [90, 108, 1, 6] }] },
  { note: '藍の着物。小さな、なで肩', fill: 'ai2', path: 'M28 166 L32 140 L46 127 L72 116 L98 116 L124 125 L138 140 L142 166 Z' },
  { note: 'そでの光と影', fill: 'ai3', on: 'ai2', poly: [[32, 140], [46, 127], [50, 130], [42, 144], [40, 166], [28, 166]] },
  { fill: 'ai4', on: 'ai3', poly: [[34, 140], [44, 130], [42, 138], [37, 146]] },
  { fill: 'ai1', on: 'ai2', poly: [[128, 130], [138, 140], [142, 166], [130, 166]] },
  { note: 'あごの下の影', fill: 'ai1', on: 'ai2', poly: [[72, 117], [98, 117], [94, 132], [86, 142]] },
  { note: '生成りのえり', fill: 'kina3', poly: [[70, 115], [77, 114], [88, 138], [85, 143]] }, { fill: 'kina2', poly: [[100, 115], [94, 114], [87, 133], [89, 139]] },
  { note: 'ちゃんちゃんこ(左)', fill: 'kara2', poly: [[44, 129], [69, 117], [83, 143], [81, 166], [40, 166], [38, 142]] },
  { note: '左上からの角ばった光の塊', fill: 'kara3', on: 'kara2', poly: [[44, 129], [62, 120], [58, 133], [49, 139], [46, 158], [40, 166], [38, 142]] },
  { note: 'えりから出るしわ', fill: 'kara1', on: ['kara2', 'kara3'], poly: [[69, 119], [72, 121], [81, 143], [77, 150]] },
  { note: '肩から出るしわ', fill: 'kara1', on: ['kara2', 'kara3'], poly: [[52, 127], [55, 126], [63, 146], [60, 147]], also: [{ poly: [[40, 150], [47, 146], [49, 149], [41, 154]] }] },
  { note: 'ちゃんちゃんこ(右)', fill: 'kara2', poly: [[101, 117], [122, 125], [131, 141], [131, 166], [90, 166], [90, 143]] },
  { fill: 'kara1', on: 'kara2', poly: [[114, 122], [122, 125], [131, 141], [131, 166], [118, 166], [121, 142]] },
  { fill: 'kara1', on: 'kara2', poly: [[101, 119], [98, 124], [91, 144], [94, 150]] },
  { fill: 'kara3', on: 'kara2', poly: [[102, 122], [110, 124], [106, 132], [99, 134]] },
  { note: '継ぎ当て3か所と縫い目', fill: 'aka3', rect: [62, 150, 11, 9] }, { fill: 'aka2', rect: [69, 150, 4, 9] }, dots(62, 150, 11), dots(62, 158, 11), dots(62, 151, 7, 'kina3', true),
  { fill: 'ai3', rect: [103, 137, 9, 8] }, { fill: 'ai2', rect: [109, 137, 3, 8] }, dots(103, 137, 9), dots(103, 144, 9),
  { fill: 'cha3', rect: [96, 154, 8, 7] }, dots(96, 154, 8, 'kina2'),
  { note: 'えりのへりの縫い目', px: ['k', '.', '.', 'k', '.', '.', 'k', '.', '.', 'k', '.', '.', 'k'], at: [87, 147], map: { k: 'kina3' } },
  ...rim({ ...AI, ...KA, ...KI, skin2: 'skin1', aka3: 'aka1', cha3: 'cha1' })];
const tPot = [
  { note: '横手(木)', fill: 'cha3', poly: [[50, 142], [66, 135], [69, 141], [53, 149]] }, { fill: 'cha2', on: 'cha3', poly: [[52, 146], [68, 139], [69, 141], [53, 149]] },
  { note: '口', fill: 'rust2', poly: [[18, 142], [5, 130], [10, 127], [24, 136]] }, { fill: 'aka3', on: 'rust2', poly: [[6, 130], [10, 127], [18, 132], [13, 134]] },
  { note: '朱の急須の胴', fill: 'rust2', path: 'M14 148 L18 138 L28 132 L46 132 L55 138 L58 148 L55 158 L47 166 L25 166 L17 158 Z' },
  { note: '左上の光の塊', fill: 'aka3', on: 'rust2', poly: [[16, 147], [19, 139], [28, 133], [38, 133], [30, 140], [26, 150], [20, 154]] },
  { note: '右下の影', fill: 'rust1', on: 'rust2', poly: [[55, 138], [58, 148], [55, 158], [47, 166], [36, 166], [46, 158], [51, 148]] },
  { note: '土の質感。影の境に寄せる', fill: 'rust1', on: 'rust2', rect: [33, 150, 3, 2], also: [{ rect: [40, 144, 2, 2] }, { rect: [29, 158, 4, 1] }] },
  { fill: 'rust2', on: 'aka3', rect: [22, 143, 2, 2], also: [{ rect: [27, 137, 3, 1] }] },
  { note: 'ふた', fill: 'rust2', poly: [[24, 132], [28, 127], [44, 127], [49, 132]] }, { fill: 'aka3', on: 'rust2', poly: [[25, 131], [28, 128], [36, 128], [33, 131]] }, { fill: 'rust1', rect: [24, 132, 26, 1] },
  { note: 'つまみ', fill: 'cha2', poly: [[32, 127], [33, 121], [40, 121], [41, 127]] }, { fill: 'cha3', on: 'cha2', rect: [33, 122, 3, 3] },
  { note: '柄をにぎる手', fill: 'skin3', poly: [[60, 132], [70, 129], [76, 134], [76, 144], [68, 149], [61, 144]] },
  { fill: 'skin4', on: 'skin3', poly: [[60, 133], [69, 130], [67, 135], [62, 138]] }, { fill: 'skin2', on: 'skin3', poly: [[72, 136], [76, 136], [76, 144], [68, 149], [70, 143]] },
  { fill: 'skin2', on: ['skin3', 'skin4'], rect: [63, 139, 8, 1], also: [{ rect: [64, 143, 6, 1] }] },
  ...rim({ ...AK, ...SK, cha3: 'cha1', cha2: 'cha1' })];
const tHead = [
  { note: 'かんざし', line: 'cha2', pts: [[62.5, 11.5], [114.5, 25.5]], w: 2 },
  { fill: 'aka3', poly: [[56, 8], [61, 5], [66, 8], [66, 14], [61, 17], [56, 14]] }, { fill: 'aka2', on: 'aka3', poly: [[62, 9], [66, 9], [66, 14], [61, 17]] }, { fill: 'aka4', on: 'aka3', rect: [58, 8, 3, 2] },
  { note: '顔。ほお骨とあごに角', fill: 'skin3', path: 'M58 66 L60 54 L70 47 L88 45 L104 47 L113 55 L115 68 L113 80 L106 91 L97 99 L88 102 L79 100 L68 92 L60 81 Z' },
  { note: '左ほおの光の塊', fill: 'skin4', on: 'skin3', poly: [[59, 64], [64, 58], [78, 60], [72, 66], [74, 80], [68, 88], [61, 80]] },
  { note: '右とあご下の影', fill: 'skin2', on: 'skin3', poly: [[110, 56], [115, 68], [113, 80], [106, 91], [97, 99], [88, 102], [79, 100], [90, 96], [100, 88], [107, 77], [109, 66]] },
  { note: 'まぶたの上の影', fill: 'skin2', on: ['skin3', 'skin4'], poly: [[65, 68], [76, 67], [78, 70], [66, 71]], also: [{ poly: [[93, 67], [104, 68], [104, 71], [92, 70]] }] },
  { note: '目の下のたるみ', fill: 'skin2', on: ['skin3', 'skin4'], rect: [67, 83, 7, 1], also: [{ rect: [95, 83, 6, 1] }] },
  { note: '目じりのしわ', line: 'skin2', pts: [[61.5, 74.5], [64.5, 76.5]], w: 1 }, { line: 'skin2', pts: [[61.5, 78.5], [64.5, 78.5]], w: 1 },
  { line: 'skin1', pts: [[105.5, 76.5], [108.5, 74.5]], w: 1 }, { line: 'skin1', pts: [[105.5, 78.5], [108.5, 79.5]], w: 1 },
  { note: 'ほうれい線', line: 'skin2', pts: [[81.5, 86.5], [78.5, 91.5], [79.5, 95.5]], w: 1 }, { line: 'skin1', pts: [[96.5, 86.5], [99.5, 91.5], [98.5, 95.5]], w: 1 },
  { note: '鼻', fill: 'skin2', poly: [[90, 77], [92, 77], [95, 86], [89, 88]] }, { fill: 'skin1', rect: [90, 87, 2, 1] },
  { note: 'ほお紅', fill: 'aka4', rect: [62, 86, 6, 2], also: [{ rect: [103, 85, 5, 2] }] },
  { note: '白髪。先のとがった束を7つ', fill: 'kina3', path: 'M53 78 L50 56 L55 41 L67 32 L86 28 L105 32 L117 42 L121 58 L119 78 L115 64 L112 54 L106 61 L101 51 L95 59 L89 50 L82 58 L76 50 L70 59 L65 52 L61 63 L57 66 Z' },
  { note: '左上の光の塊', fill: 'kina4', on: 'kina3', poly: [[52, 56], [56, 42], [67, 33], [82, 30], [74, 38], [66, 43], [62, 54], [58, 64]] },
  { note: '右の影', fill: 'kina2', on: 'kina3', poly: [[104, 32], [117, 42], [121, 58], [119, 78], [115, 64], [112, 52], [106, 42]] },
  { note: '束の境の線', line: 'kina2', pts: [[84.5, 30.5], [78.5, 40.5], [76.5, 49.5]], w: 1 }, { line: 'kina2', pts: [[72.5, 34.5], [67.5, 44.5], [65.5, 51.5]], w: 1 },
  { line: 'kina2', pts: [[90.5, 30.5], [91.5, 42.5], [89.5, 49.5]], w: 1 }, { line: 'kina1', pts: [[97.5, 32.5], [101.5, 42.5], [101.5, 50.5]], w: 1 }, { line: 'kina1', pts: [[108.5, 40.5], [112.5, 48.5], [112.5, 53.5]], w: 1 },
  { fill: 'kina2', on: ['kina3', 'kina4'], poly: [[53, 62], [56, 60], [57, 66], [54, 74]] },
  { note: 'お団子', fill: 'kina3', poly: [[71, 21], [75, 10], [86, 5], [98, 6], [106, 13], [107, 24], [101, 31], [77, 31]] },
  { fill: 'kina4', on: 'kina3', poly: [[73, 20], [76, 11], [86, 6], [92, 7], [84, 12], [80, 18], [79, 26]] },
  { fill: 'kina2', on: 'kina3', poly: [[98, 6], [106, 13], [107, 24], [101, 31], [93, 31], [100, 22], [101, 13]] },
  { note: 'お団子の束', line: 'kina2', pts: [[84.5, 28.5], [86.5, 18.5], [92.5, 10.5]], w: 1 }, { line: 'kina1', pts: [[94.5, 29.5], [97.5, 20.5], [96.5, 12.5]], w: 1 }, { fill: 'kina1', rect: [77, 30, 24, 1] },
  ...rim({ ...KI, ...SK, aka3: 'aka1', aka4: 'aka1', cha2: 'cha1' })];
const EM = { k: 'ink', w: 'kina4', b: 'hairb2', d: 'hairb1', s: 'kina4', l: 'skin2' };
const eyeN = ['.kkkkkkk.', 'kkkkkkkkk', 'kkssbbbkk', 'kwssdbbwk', '.wbddbbw.', '.wbbdbbw.', '..wbbbw..', '..lllll..'];
const WIDE = ['..kkkkk..', '.kwwwwwk.', 'kwwbbbwwk', 'kwssbbbwk', 'kwssdbbwk', 'kwbddbbwk', 'kwwbbbwwk', '.kwwwwwk.', '..kkkkk..'];
const pair = (a, b, dy = 0) => [{ px: a, at: [67, 72 + dy], map: EM }, { px: b, at: [94, 72 + dy], map: EM }];
const eyes = {
  eyesN: pair(eyeN, eyeN),
  eyesBlink: pair(['k.......k', 'kkkkkkkkk', '.kkkkkkk.', '..lllll..'], ['k.......k', 'kkkkkkkkk', '.kkkkkkk.', '..lllll..'], 4),
  eyesSmile: pair(['..kkkkk..', '.kkkkkkk.', 'kkk...kkk', 'kk.....kk'], ['..kkkkk..', '.kkkkkkk.', 'kkk...kkk', 'kk.....kk'], 2),
  eyesSurprise: pair(WIDE, WIDE, -2),
  eyesTrouble: pair(['kkkkkkkkk', 'kkkkkkkkk', 'kkkkkkkkk', '.wbddbbw.', '..wbbbw..', '..lllll..'], ['k.......k', 'kkkkkkkkk', '.kkkkkkk.', '..lllll..'], 3) };
const brow = (l, r) => [{ line: 'kina1', pts: l, w: 2 }, { line: 'kina1', pts: r, w: 2 }];
const brows = {
  browN: brow([[66.5, 66.5], [71.5, 64.5], [76.5, 65.5]], [[94.5, 65.5], [99.5, 64.5], [103.5, 66.5]]),
  browSmile: brow([[65.5, 66.5], [70.5, 63.5], [76.5, 64.5]], [[94.5, 64.5], [100.5, 63.5], [104.5, 66.5]]),
  browTrouble: brow([[66.5, 65.5], [72.5, 65.5], [78.5, 68.5]], [[92.5, 68.5], [98.5, 64.5], [103.5, 63.5]]) };
const mouths = {
  mNC: [{ line: 'skin1', pts: [[82.5, 93.5], [86.5, 94.5], [91.5, 93.5]], w: 1 }, { fill: 'skin2', rect: [84, 97, 5, 1] }],
  mNO: [{ fill: 'aka1', ellipse: [87, 94.5, 3.2, 2.4] }, { edge: 'skin1' }],
  mSC: [{ line: 'skin1', pts: [[80.5, 91.5], [83.5, 94.5], [89.5, 94.5], [92.5, 91.5]], w: 1 }],
  mSO: [{ fill: 'aka1', path: 'M80 91 L94 91 C93 98 81 98 80 91 Z' }, { fill: 'kina4', rect: [83, 91, 4, 2] }, { fill: 'aka3', rect: [85, 95, 5, 1] }, { edge: 'skin1' }],
  mUC: [{ fill: 'skin1', rect: [85, 93, 4, 3] }, { fill: 'aka1', rect: [86, 94, 2, 1] }],
  mUO: [{ fill: 'aka1', ellipse: [87, 95, 3, 4] }, { edge: 'skin1' }],
  mTC: [{ note: 'しぶい口。すぼめてゆがむ', line: 'skin1', pts: [[82.5, 95.5], [84.5, 93.5], [87.5, 95.5], [90.5, 93.5], [92.5, 94.5]], w: 1 }, { fill: 'skin2', rect: [85, 98, 5, 1] }],
  mTO: [{ fill: 'aka1', poly: [[84, 93], [91, 93], [93, 97], [82, 97]] }, { edge: 'skin1' }] };
const cup = (tea = true) => [
  { note: 'そで口', fill: 'ai3', poly: [[120, 154], [144, 149], [149, 166], [119, 166]] }, { fill: 'ai2', on: 'ai3', poly: [[134, 152], [144, 149], [149, 166], [137, 166]] }, { fill: 'ai4', on: 'ai3', poly: [[121, 155], [129, 153], [127, 158], [121, 160]] },
  { note: '湯のみの胴', fill: 'kina3', poly: [[109, 127], [135, 125], [132, 155], [113, 157]] },
  { fill: 'kina4', on: 'kina3', poly: [[109, 128], [117, 127], [119, 142], [116, 157], [113, 157]] },
  { fill: 'kina2', on: 'kina3', poly: [[128, 126], [135, 125], [132, 155], [126, 156]] },
  { note: '藍の帯と、かけた釉', fill: 'ai3', poly: [[111, 138], [134, 136], [133, 142], [112, 144]] }, { fill: 'ai2', on: 'ai3', poly: [[127, 137], [134, 136], [133, 142], [127, 143]] }, { fill: 'ai4', on: 'ai3', rect: [112, 139, 4, 2] },
  { fill: 'kina2', on: ['kina3', 'kina4'], rect: [118, 149, 4, 1], also: [{ rect: [121, 131, 3, 1] }] },
  { note: '口の縁と茶', fill: 'kina4', ellipse: [122, 126.5, 13, 4] }, { fill: tea ? 'leaf4' : 'kina2', ellipse: [122, 127, 10, 2.6] },
  ...(tea ? [{ fill: 'leaf5', on: 'leaf4', poly: [[113, 127], [118, 125], [123, 126], [117, 128]] }, { fill: 'leaf3', on: 'leaf4', poly: [[124, 128], [131, 126], [131, 128], [126, 129]] }] : [{ fill: 'leaf4', rect: [119, 127, 5, 2] }]),
  { note: '指。間隔は不ぞろい', fill: 'skin3', poly: [[127, 137], [139, 133], [144, 139], [143, 152], [131, 157], [125, 151]] },
  { fill: 'skin4', on: 'skin3', poly: [[127, 138], [137, 134], [135, 139], [128, 142]] }, { fill: 'skin2', on: 'skin3', poly: [[139, 139], [144, 139], [143, 152], [135, 156], [138, 148]] },
  { fill: 'skin2', on: ['skin3', 'skin4'], rect: [127, 143, 11, 1], also: [{ rect: [127, 148, 9, 1] }, { rect: [129, 152, 6, 1] }] },
  ...rim({ ...KI, ...SK, ...AI })];
const steam = [{ note: '湯気。角ばった塊', fill: 'mist3', poly: [[118, 118], [121, 112], [119, 106], [123, 100], [125, 104], [123, 110], [125, 116], [122, 120]] }, { fill: 'mist2', poly: [[122, 112], [125, 116], [122, 120], [121, 116]] },
  { fill: 'mist3', poly: [[129, 114], [131, 108], [134, 111], [132, 117]] }];
const drop = (x, y) => ({ group: [{ fill: 'leaf4', poly: [[x, y + 3], [x + 3, y], [x + 6, y + 3], [x + 3, y + 7]] }, { fill: 'leaf5', on: 'leaf4', rect: [x + 1, y + 2, 2, 2] }, ...rim({ leaf4: 'leaf2', leaf5: 'leaf2' })] });

const tk = talk({
  char: CHAR, name: NAME,
  brief: '朝霧の茶の村の画風で「利き茶のおきく」の会話絵。160x160、胸から上、斜め右向き。村でいちばん舌の利く、小さな体のばあさん。頭のてっぺんに白髪の大きなお団子と茜の玉のかんざし、先のとがった白い前髪の束が7つ。ほお骨とあごに角のある顔、目じりのしわ、ほうれい線、茶色の小さなひとみ。からしのちゃんちゃんこは角ばった面で3段、茜・藍・こげ茶の継ぎ当てに点線の縫い目。下に藍の着物と生成りのえり。左下に朱色の横手の急須、右下の手に藍の帯の湯のみ(中は緑の茶)。光は左上で、左ほおと髪の左上が明るい塊、右とあご下が影。ふつう: 湯のみを胸の前に持ち、湯気が立つ。笑い: 首をかしげ、目は弧、湯のみを口もとへ上げる。驚き: 肩が上がり目が丸く、茶が3しずく はねる。困る: 片目をつぶって眉をゆがめ、口をすぼめ、湯のみを遠ざけて傾ける(しぶい)。',
  defs: { body: [{ group: body, at: [0, -7], rot: [0, 0, 0] }], tPot: [{ group: tPot, at: [0, -5], rot: [0, 0, 0] }], tHead, ...eyes, ...brows, ...mouths, cupFull: cup(true), cupLow: cup(false), steam,
    handN: [{ use: 'steam' }, { use: 'cupFull' }],
    handHi: [{ use: 'steam', at: [-3, -13] }, { use: 'cupFull', at: [-3, -13], rot: [0, 0, 0] }],
    handJump: [{ use: 'cupFull', at: [1, -5], rot: [0, 0, 0] }, drop(112, 104), drop(126, 94), drop(138, 108)],
    handAway: [{ use: 'cupLow', at: [5, 3], rot: [0, 0, 0] }] },
  pivot: [86, 110],
  layers: ['body', { use: 'tPot', on: 'body' }, { use: 'tHead', on: 'head' }, { slot: 'eyes' }, { slot: 'brows' }, { slot: 'mouth' }, { slot: 'hand' }],
  blink: 'eyesBlink',
  faces: {
    normal: { eyes: 'eyesN', brows: 'browN', mouthC: 'mNC', mouthO: 'mNO', hand: 'handN' },
    smile: { eyes: 'eyesSmile', brows: 'browSmile', mouthC: 'mSC', mouthO: 'mSO', hand: 'handHi' },
    surprise: { eyes: 'eyesSurprise', brows: 'browSmile', mouthC: 'mUC', mouthO: 'mUO', hand: 'handJump', shoulder: -2 },
    trouble: { eyes: 'eyesTrouble', brows: 'browTrouble', mouthC: 'mTC', mouthO: 'mTO', hand: 'handAway' } },
  lines: [
    { face: 'normal', text: 'まあ、おすわり。急ぐ茶は、舌の上を素通りするでな。' },
    { face: 'smile', text: 'ふむ。上の段の、東から三番めのうね。朝日がいちばんに当たる所じゃ。' },
    { face: 'surprise', text: 'おや! これは去年、霜にやられたうねの芽じゃないか。よう持ち直した。' },
    { face: 'trouble', text: '……しぶい。蒸しが十(とお)数えるぶん、長かったね。' },
    { face: 'normal', text: '急須と湯のみは、いつも持っとる。歩くのは遅いが、茶はさめん。' },
    { face: 'smile', text: 'ひと口でわかるよ。葉は、育った畑のことを全部しゃべるからね。' }],
});
save(path.join(A, `works/${CHAR}-style-talk.json`), tk);
