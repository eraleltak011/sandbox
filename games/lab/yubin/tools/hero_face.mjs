// node games/lab/yubin/tools/hero_face.mjs
// 配達員の会話絵（160×160、4つの表情）を、Gemini に作らせた絵（art/gemini/）をお手本に、住人の会話絵と同じ描き方で描く。
// 画風の決まり: 肌は平らに塗り、密度は上まぶたの太い線と大きいひとみに集める。鼻と口は最小限。髪は大きな塊に鈍い照りを数か所。
// 布は広い中間色に、合わせ目だけ角ばった影。表情は顔だけでなく、帽子、手紙、マフラーのしっぽでも変える。
// 出力: art/hero_face.json（手順）と assets/hero_face.png（normal_c, normal_o, normal_b, smile_c, smile_o, surprise_c, surprise_o, trouble_c, trouble_o の順）
import fs from 'node:fs';
import { render } from '../../soko/js/draw.js';
import { write } from '../../soko/tools/png.mjs';
const here = new URL('..', import.meta.url).pathname;

const palette = {
  ink: '#1a1822', skin0: '#f9dcae', skin1: '#f0c79b', skin2: '#d9a07c', skin3: '#b26f5e', skin4: '#6a3a40', blush: '#e39c7f',
  hD: '#16151f', hM: '#252634', hL: '#474e6b', hH: '#7a86ad',
  nD: '#1e2244', nM: '#2e3566', nL: '#434d86', nH: '#6470ad', sh: '#8d98ae', shS: '#667089',
  rD: '#6b2530', rM: '#a03a3c', rL: '#c9544a', rH: '#e27c64',
  bD: '#4a3328', bM: '#7a5238', bL: '#a37449', bH: '#c79c68', rX: '#3f1624', nX: '#13152e',
  g1: '#d5b15c', g2: '#f3dc8a', pp: '#f1ebd2', ppS: '#cab8a9', smudge: '#8fa0bd',
  eyW: '#f3ead3', eyS: '#c4b6a6', irD: '#3a2a2e', irM: '#6e4636', irL: '#b07a4e', mo: '#6e2a30', to: '#c9695c', drop: '#9fd4e0',
};
const E = { edge: 'ink' }, EN = { edge: 'nX' }, ER = { edge: 'rX' };
/** 編み目やうねの短い線を並べる。yf(x) が線の始まる高さ */
const ribs = (x0, x1, step, yf, len, col, on, slant = -1) => Array.from({ length: Math.floor((x1 - x0) / step) + 1 }, (_, k) => x0 + k * step).map((x) => ({ line: col, on, pts: [[x + .5, yf(x) + .5], [x + .5 + slant, yf(x) + len + .5]], w: 1 }));
const defs = {
  hairBack: [
    { note: 'あごの高さで外へはねる、広いボブ', fill: 'hM', smooth: [[46, 60], [54, 46], [72, 40], [98, 38], [118, 44], [128, 58], [132, 78], [133, 94], [143, 106], [130, 113], [116, 108], [108, 100], [70, 101], [62, 109], [48, 114], [34, 108], [43, 95], [44, 78]] },
    { note: '下がわの影', fill: 'hD', on: 'hM', path: 'M34 100 L58 92 L66 104 L52 116 L34 112 Z' }, { fill: 'hD', on: 'hM', path: 'M110 96 L130 92 L144 108 L128 116 L112 108 Z' }, { fill: 'hD', on: 'hM', smooth: [[44, 62], [49, 60], [47, 78], [46, 94], [42, 96], [43, 78]] },
    { note: '灯りの側の面', fill: 'hL', on: 'hM', smooth: [[126, 60], [130, 64], [133, 80], [133, 92], [129, 90], [129, 76]] },
    { note: '房の分かれ目', line: 'hD', curve: [[50.5, 62], [47.5, 80], [45.5, 96], [39.5, 108]], w: [1, 2, 1] }, { line: 'hD', curve: [[127.5, 62], [130.5, 80], [132.5, 95], [139.5, 106]], w: [1, 1.6, 1] }, { line: 'hD', curve: [[56.5, 98], [55.5, 106], [50.5, 112]], w: 1 }, { line: 'hD', curve: [[121.5, 98], [123.5, 106], [128.5, 111]], w: 1 },
    { note: '房の照り', line: 'hL', curve: [[53.5, 66], [51.5, 80], [50.5, 94]], w: [1, 1.8, 1] }, { line: 'hL', curve: [[41.5, 106.5], [46.5, 102.5], [49.5, 97.5]], w: [1, 1.8, 1] }, { line: 'hH', pts: [[52.5, 74.5], [51.5, 80.5]], w: 1 },
    { line: 'hH', curve: [[130.5, 70], [131.5, 80], [131.5, 88]], w: [1, 1.8, 1] }, { line: 'hH', curve: [[137.5, 105.5], [134.5, 101.5], [132.5, 96.5]], w: [1, 1.6, 1] }, { line: 'hL', curve: [[124.5, 100], [127.5, 106], [133.5, 109.5]], w: 1 }, E],
  neck: [{ fill: 'skin2', rect: [78, 100, 24, 18] }, { fill: 'skin3', on: 'skin2', rect: [78, 100, 24, 9] }, { fill: 'skin4', on: 'skin3', rect: [78, 100, 24, 3] }],
  face: [
    { fill: 'skin1', smooth: [[60, 70], [64, 56], [80, 49], [102, 49], [114, 56], [118, 70], [118, 86], [113, 98], [102, 106], [90, 108.6], [78, 106], [66, 98], [60, 86]] },
    { note: '前髪の影', fill: 'skin2', on: 'skin1', path: 'M58 50 L120 50 L120 64 L114 68 L108 63 L104 67 L98 62 L94 70 L89 62 L82 67 L77 61 L70 68 L64 66 L58 64 Z' },
    { note: '画面左のほおの影', fill: 'skin2', on: 'skin1', path: 'M58 70 L65 72 L66 90 L74 102 L88 108 L78 109 L62 100 L58 86 Z' },
    { note: 'あごの線のいちばん暗い所', fill: 'skin3', on: ['skin1', 'skin2'], smooth: [[60, 84], [64, 96], [75, 105], [88, 108.6], [78, 109.6], [64, 101], [59, 90]] },
    { note: '灯りの当たる側', fill: 'skin0', on: 'skin1', path: 'M114 74 L120 74 L119 88 L112 99 L104 104 L112 92 Z' },
    { note: 'ほおの丸み', fill: 'skin0', on: 'skin1', smooth: [[100, 90], [107, 88], [112, 91], [109, 97], [103, 99], [99, 95]] }, 
    { note: 'あご先の光', fill: 'skin0', on: 'skin1', smooth: [[86, 102.4], [93, 102], [96, 104], [91, 106.4], [86, 105.6]] },
    { note: '鼻。すじの影、先の光、下の影', line: 'skin2', curve: [[92.5, 80.5], [93.5, 85.5], [94.5, 88.5]], w: 1 }, { line: 'skin3', curve: [[94.5, 88.5], [94.5, 90.5], [91.5, 91.5]], w: 1 }, { fill: 'skin0', rect: [90, 87, 2, 2] }, { edge: 'skin4' }],
  hairFront: [
    { note: '前髪。真ん中にひと房、両わきは あごまで', fill: 'hM', path: 'M53 66 L55 48 L72 41 L98 39 L116 46 L122 60 L124 86 L119 101 L116 80 L112 62 L107 70 L102 58 L96 66 L93 74 L89 64 L84 58 L78 70 L73 58 L67 70 L63 62 L61 80 L60 101 L53 90 Z' },
    { fill: 'hD', on: 'hM', path: 'M53 66 L59 60 L60 101 L53 90 Z' }, { fill: 'hD', on: 'hM', path: 'M117 60 L122 62 L124 86 L119 101 Z' },
    { note: '帽子の落とす影', fill: 'hD', on: 'hM', path: 'M54 52 L120 52 L121 57 L112 55 L96 54 L72 55 L55 58 Z' },
    { note: '房の分かれ目', line: 'hD', curve: [[70.5, 44], [69.5, 56], [67.5, 67]], w: 1 }, { line: 'hD', curve: [[80.5, 43], [80.5, 54], [78.5, 67]], w: 1 }, { line: 'hD', curve: [[91.5, 42], [92.5, 56], [93.5, 71]], w: 1 }, { line: 'hD', curve: [[103.5, 44], [105.5, 56], [107.5, 67]], w: 1 }, { line: 'hD', curve: [[113.5, 48], [115.5, 62], [116.5, 76]], w: 1 },
    { note: '房ごとの鈍い照り。入りと抜きを細く', line: 'hL', curve: [[75.5, 56], [74.5, 61], [73.5, 65]], w: [1, 2, 1] }, { line: 'hL', curve: [[86.5, 56], [86.5, 60], [85.5, 64]], w: [1, 2, 1] }, { line: 'hL', curve: [[98.5, 56], [99.5, 60], [100.5, 63]], w: [1, 2, 1] }, { line: 'hL', curve: [[109.5, 57], [110.5, 62], [111.5, 66]], w: [1, 2, 1] }, { line: 'hL', curve: [[64.5, 60], [64.5, 64], [63.5, 67]], w: 1 },
    { note: '目の高さに短く並ぶ つや', line: 'hH', pts: [[74.5, 59.5], [74.5, 61.5]], w: 1 }, { line: 'hH', pts: [[86.5, 58.5], [86.5, 60.5]], w: 1 }, { line: 'hH', pts: [[99.5, 58.5], [99.5, 60.5]], w: 1 }, { line: 'hH', pts: [[110.5, 59.5], [110.5, 62.5]], w: 1 },
    { note: 'わきの房', line: 'hL', curve: [[57.5, 68], [57.5, 82], [58.5, 94]], w: [1, 1.6, 1] }, { line: 'hH', curve: [[120.5, 66], [121.5, 80], [120.5, 93]], w: [1, 1.6, 1] }, { line: 'hD', curve: [[62.5, 66], [61.5, 80]], w: 1 }, E],
  cap: [
    { note: 'ふくらんだ制帽。頭より広い', fill: 'nM', path: 'M45 48 C34 37 38 20 57 14 C76 8 104 8 119 13 C136 19 138 36 127 48 Z' },
    { note: '上の面の光', fill: 'nL', on: 'nM', path: 'M64 15 C84 10 104 10 117 15 C127 19 131 28 129 37 C123 27 110 21 92 20 C81 20 71 21 62 24 Z' }, { fill: 'nH', on: 'nL', path: 'M100 12.6 L115 15 L126 23 L113 19 Z' },
    { note: '画面左の暗い面', fill: 'nD', on: 'nM', path: 'M45 48 C36 38 39 24 54 16 C50 28 51 40 57 48 Z' }, { note: 'ふくらみの下がわ', fill: 'nD', on: 'nM', path: 'M58 40 C80 36 106 37 126 42 L126 44 L58 44 Z' },
    { note: '布の合わせ目とたるみ', line: 'nD', curve: [[84.5, 11], [82.5, 24], [84.5, 41]], w: 1 }, { line: 'nD', curve: [[108.5, 11.5], [112.5, 25], [112.5, 41]], w: 1 }, { line: 'nD', curve: [[60.5, 33.5], [70.5, 30.5], [80.5, 31.5]], w: [1, 2, 1] }, { line: 'nD', curve: [[116.5, 30.5], [123.5, 32.5], [129.5, 37.5]], w: [1, 2, 1] }, { line: 'nL', curve: [[62.5, 30.5], [70.5, 27.5], [79.5, 28.5]], w: 1, on: 'nM' }, { line: 'nL', curve: [[66.5, 18.5], [74.5, 15.5], [81.5, 14.5]], w: 1, on: 'nM' },
    { note: '帯', fill: 'nD', path: 'M47 42 L125 42 L126 54 L48 54 Z' }, { line: 'nL', pts: [[50.5, 43.5], [123.5, 43.5]], w: 1 }, { line: 'nM', pts: [[58.5, 51.5], [118.5, 51.5]], w: 1 }, ...ribs(60, 116, 4, () => 46, 2, 'nM', 'nD', 0),
    { note: '帯の両はしの金ボタン', fill: 'g1', ellipse: [53.5, 48.5, 2.2, 2.2] }, { fill: 'g2', rect: [53, 47, 1, 1] }, { fill: 'g1', ellipse: [121.5, 48.5, 2.2, 2.2] }, { fill: 'g2', rect: [121, 47, 1, 1] },
    { note: 'つば', fill: 'nD', path: 'M62 52 C86 51 112 53 134 62 C132 68 126 70 119 68 C100 62 80 60 60 60 Z' }, { line: 'nM', curve: [[66.5, 53.5], [90.5, 53.5], [114.5, 56.5], [130.5, 62.5]], w: 1.4 }, { line: 'nH', curve: [[112.5, 56.5], [124.5, 59.5], [131.5, 62.5]], w: 1 }, EN,
    { note: '金の十字の記章', group: [{ fill: 'g1', rect: [90, 21, 6, 14] }, { fill: 'g1', rect: [86, 25, 14, 6] }, { fill: 'g2', rect: [91, 22, 2, 5] }, { fill: 'g2', rect: [87, 26, 4, 2] }, { fill: 'bM', rect: [94, 30, 2, 5] }, { fill: 'bM', rect: [96, 29, 4, 2] }, { fill: 'bD', rect: [92, 27, 2, 2] }, { edge: 'bD' }] }],
  body: [
    { fill: 'nM', path: 'M24 160 L29 134 C33 121 50 114 70 112 L108 112 C127 114 139 122 143 137 L147 160 Z' },
    { fill: 'nD', on: 'nM', path: 'M24 160 L29 134 C32 124 42 118 54 115 C48 126 46 142 48 160 Z' }, { fill: 'nD', on: 'nM', path: 'M60 118 L118 118 L112 134 L88 138 L66 134 Z' },
    { fill: 'nL', on: 'nM', path: 'M118 118 C130 122 137 128 140 138 L142 152 L134 150 C132 138 127 128 116 124 Z' }, { fill: 'nH', on: 'nL', path: 'M128 124 L136 132 L138 140 L133 134 Z' },
    { note: 'シャツと えり', fill: 'sh', path: 'M80 120 L104 120 L97 144 L89 144 Z' }, { fill: 'shS', on: 'sh', path: 'M80 120 L104 120 L101 134 L84 134 Z' }, { fill: 'nL', on: ['nM', 'nD', 'sh', 'shS'], path: 'M62 122 L82 124 L91 146 L74 138 Z' }, { fill: 'nL', on: ['nM', 'nD', 'sh', 'shS'], path: 'M116 122 L102 124 L95 146 L110 138 Z' }, { line: 'nD', pts: [[74.5, 138.5], [91.5, 146.5]], w: 1.2 }, { line: 'nD', pts: [[110.5, 138.5], [95.5, 146.5]], w: 1.2 },
    { note: '肩のぬい目と、脇から広がる くさび形のしわ', line: 'nD', curve: [[122.5, 121], [126.5, 136], [126.5, 160]], w: 1 }, { fill: 'nD', on: ['nM', 'nL'], path: 'M126 138 L138 146 L137 150 L126 144 Z' }, { fill: 'nD', on: ['nM', 'nL'], path: 'M127 150 L136 156 L135 160 L127 155 Z' }, { line: 'nH', curve: [[128.5, 140.5], [133.5, 143.5], [137.5, 146.5]], w: 1, on: ['nL', 'nM'] },
    { fill: 'nD', on: 'nM', path: 'M100 150 L118 146 L118 149 L102 154 Z' }, { fill: 'nD', on: 'nM', path: 'M104 158 L120 154 L121 157 L106 160 Z' }, { line: 'nL', curve: [[102.5, 148.5], [110.5, 146.5], [117.5, 144.5]], w: 1, on: 'nM' },
    { note: '肩章と金ボタン', fill: 'nL', path: 'M112 117 L130 124 L128 129 L110 122 Z' }, { line: 'nH', pts: [[113.5, 118.5], [128.5, 124.5]], w: 1 }, { fill: 'g1', ellipse: [125.5, 125.5, 1.8, 1.8] }, { fill: 'g2', rect: [125, 124, 1, 1] },
    { note: '合わせ目とボタン', line: 'nD', pts: [[92.5, 146.5], [93.5, 160.5]], w: 1.6 }, { line: 'nL', pts: [[94.5, 147.5], [95.5, 160.5]], w: 1, on: 'nM' }, { fill: 'g1', ellipse: [99, 152, 2.6, 2.6] }, { fill: 'g2', rect: [98, 150, 2, 2] }, { fill: 'bM', on: 'g1', rect: [99, 153, 2, 1] }, EN,
    { note: 'かばんのひも。ぬい目と金具', group: [{ line: 'bM', pts: [[114, 116], [62, 162]], w: 6.4 }, { line: 'bD', pts: [[111.5, 115.5], [59.5, 161.5]], w: 1.6 }, { line: 'bL', pts: [[115.5, 118.5], [80.5, 149.5]], w: 1.4 }, ...Array.from({ length: 8 }, (_, k) => ({ fill: 'bH', rect: [Math.round(111 - k * 6.2), Math.round(119 + k * 5.5), 2, 1] })), { fill: 'g1', poly: [[84, 136], [91, 141], [86, 147], [79, 142]] }, { fill: 'g2', poly: [[84, 137], [89, 141], [88, 142], [83, 138]] }, { fill: 'bD', poly: [[84, 139.4], [87.4, 141.6], [85.6, 144], [82.4, 141.8]] }, { edge: 'bD' }] }],
  tail: [
    { fill: 'rM', path: 'M108 118 L126 118 L134 148 L129 158 L113 155 L116 138 Z' }, { fill: 'rD', on: 'rM', path: 'M108 118 L118 120 L121 140 L118 156 L113 155 L116 138 Z' }, { fill: 'rL', on: 'rM', path: 'M122 120 L126 120 L132 146 L128 146 Z' }, { fill: 'rH', on: 'rL', path: 'M124 124 L126 124 L129 136 L127 136 Z' },
    { note: '編み目のうね', line: 'rD', curve: [[121.5, 126], [124.5, 140], [123.5, 154]], w: 1, on: 'rM' }, ...ribs(118, 130, 3, (x) => 150 + (x - 118) * .2, 3, 'rD', ['rM', 'rL'], 0),
    { note: 'ふさ', px: ['r.r.r.r.r', 'r.r.r.r.r', 'r...r...r'], at: [113, 156], map: { r: 'rD' } }, ER],
  wrap: [
    { fill: 'rM', smooth: [[57, 99], [70, 106], [90, 110], [110, 106], [121, 98], [125, 110], [121, 121], [104, 127], [88, 129], [70, 127], [55, 119], [53, 108]] },
    { note: '上の巻き。光の当たる帯', fill: 'rL', on: 'rM', path: 'M62 101 L72 107 L90 111 L110 107 L120 100 L122 106 L110 113 L90 117 L70 113 L60 106 Z' }, { fill: 'rH', on: 'rL', path: 'M96 111 L110 108 L118 102 L119 105 L110 111 L98 114 Z' },
    { note: '巻きの下の影', fill: 'rD', on: 'rM', path: 'M54 114 L70 121 L88 124 L106 121 L122 114 L122 124 L104 130 L88 132 L70 130 L54 122 Z' }, { fill: 'rX', on: 'rD', path: 'M58 123 L72 128 L88 130 L104 128 L118 123 L118 126 L104 131 L88 133 L72 131 L58 126 Z' },
    { note: 'あごの落とす影', fill: 'rM', on: 'rL', smooth: [[74, 107], [90, 111], [104, 108], [100, 113], [90, 114.6], [78, 112]] },
    { note: '巻きの重なり', line: 'rD', curve: [[76.5, 113.5], [79.5, 120], [80.5, 127]], w: [1, 1.8, 1] }, { line: 'rD', curve: [[100.5, 114.5], [99.5, 120], [98.5, 127]], w: [1, 1.8, 1] }, { line: 'rD', curve: [[58.5, 104], [57.5, 110], [58.5, 116]], w: 1 },
    { note: '編み目のうね', group: [...ribs(63, 117, 5, (x) => 103.5 + 6.5 * Math.sin((x - 60) / 60 * Math.PI), 3, 'rM', ['rL', 'rH']), ...ribs(60, 118, 5, (x) => 117 + 4.5 * Math.sin((x - 56) / 66 * Math.PI), 3, 'rD', 'rM')] },
    { note: '結び目', fill: 'rM', ellipse: [117, 116, 8, 7] }, { fill: 'rL', on: 'rM', ellipse: [119, 114, 4, 3] }, { fill: 'rH', on: 'rL', rect: [119, 112, 3, 1] }, { line: 'rD', curve: [[111.5, 112.5], [114.5, 117.5], [113.5, 122.5]], w: 1 }, { line: 'rD', curve: [[122.5, 113.5], [120.5, 118.5], [121.5, 122.5]], w: 1 }, ER],
  letter: [
    { fill: 'pp', poly: [[22, 118], [58, 109], [65, 137], [29, 147]] }, { fill: 'ppS', on: 'pp', poly: [[27, 138], [63, 128], [65, 137], [29, 147]] },
    { note: 'にじんだ宛名', fill: 'smudge', ellipse: [39, 124, 8, 2.4, -14] }, { fill: 'smudge', ellipse: [42, 131, 6, 2, -14] }, { fill: 'ppS', on: 'pp', ellipse: [47, 121, 4, 1.6, -14] },
    { note: '切手', fill: 'rM', poly: [[52, 113], [58, 111.6], [59.6, 118], [53.6, 119.6]] }, E,
    { note: '手袋の手', group: [
      { fill: 'bM', smooth: [[34, 140], [44, 134], [56, 136], [60, 146], [56, 158], [42, 162], [32, 154]] }, { fill: 'bL', on: 'bM', path: 'M40 138 L54 138 L57 144 L44 143 Z' }, { fill: 'bH', on: 'bL', rect: [45, 139, 6, 1] }, { note: '手首のぬい目', line: 'bL', pts: [[38.5, 157.5], [52.5, 159.5]], w: 1, on: 'bD' }, { fill: 'bD', on: 'bM', path: 'M32 152 L44 158 L58 152 L56 162 L40 164 Z' },
      { line: 'bD', pts: [[42.5, 143.5], [41.5, 151.5]], w: 1.2 }, { line: 'bD', pts: [[48.5, 143.5], [48.5, 152.5]], w: 1.2 }, { line: 'bD', pts: [[54.5, 144.5], [55.5, 151.5]], w: 1.2 }, E] },
    { note: '手紙を押さえる親指', group: [{ fill: 'bM', ellipse: [41, 137, 5, 3.4, -20] }, { fill: 'bL', on: 'bM', rect: [39, 135, 4, 1] }, E] }],
};

/** 目。cx, cy は中心、rx は白目の幅の半分。kind: open, wide, half, smile, shut */
function eye(cx, cy, rx, kind, out = -1) {
  if (kind === 'smile') return [{ line: 'ink', curve: [[cx - rx - .5, cy + 2.5], [cx - rx / 2, cy - 2.5], [cx + rx / 2, cy - 2.5], [cx + rx + .5, cy + 2.5]], w: 2.4 }];
  if (kind === 'shut') return [{ line: 'ink', curve: [[cx - rx - .5, cy - .5], [cx, cy + 2.5], [cx + rx + .5, cy - .5]], w: 2.4 }, { line: 'skin3', pts: [[cx - 2.5, cy + 5.5], [cx + 2.5, cy + 5.5]], w: 1 }];
  const wide = kind === 'wide', ry = wide ? 9 : 7.6, ir = wide ? [rx - 2.6, 6] : [rx - 1.4, 7], top = cy - ry;
  const L = [
    { fill: 'eyW', ellipse: [cx, cy, rx, ry] }, { fill: 'eyS', on: 'eyW', rect: [cx - rx, top, rx * 2, wide ? 2 : 3] },
    { fill: 'irD', ellipse: [cx + .5, cy + (wide ? 0 : .4), ir[0], ir[1]] }, { fill: 'irM', on: 'irD', ellipse: [cx + .5, cy + 3, ir[0] - .6, ir[1] - 2.6] }, { fill: 'irL', on: 'irM', ellipse: [cx + .5, cy + 4.6, ir[0] - 2, 1.6] },
    { fill: 'ink', ellipse: [cx + .8, cy - .4, wide ? 1.6 : 2.2, wide ? 2 : 2.8] }, { fill: 'eyW', rect: [Math.round(cx - ir[0] + 1), Math.round(cy - 4), 2, 2] },
    { note: '上まぶた', line: 'ink', curve: [[cx - rx - 1.5, cy - ry + 3.5], [cx - rx / 2, top - .5], [cx + rx / 2, top - .5], [cx + rx + 1.5, cy - ry + 3]], w: 2.6 },
    { note: '目じりのまつ毛', line: 'ink', pts: [[cx + out * (rx + 1), cy - ry + 3.5], [cx + out * (rx + 3.5), cy - ry + 1.5]], w: 1.6 },
    { note: 'ふたつめの光', fill: 'eyW', rect: [Math.round(cx + ir[0] - 3), Math.round(cy + 3), 1, 1] },
    { note: '下まぶた', line: 'skin3', curve: [[cx - rx + 1.5, cy + ry - .5], [cx, cy + ry + .5], [cx + rx - 1.5, cy + ry - .5]], w: 1 }];
  if (kind === 'half') L.push({ note: '落ちたまぶた', fill: 'skin2', rect: [cx - rx - 1, top - 1, rx * 2 + 2, 5] }, { line: 'ink', pts: [[cx - rx - 1.5, cy - 1.5], [cx + rx + 1.5, cy - 2.5]], w: 2.6 });
  return L;
}
/** まゆ。lift: 全体の高さ、inner: 内側の端の上げ下げ（困ると上がる） */
const brows = (lift = 0, inner = 0) => [
  { line: 'hD', curve: [[66.5, 63.5 + lift], [73.5, 60.5 + lift], [82.5, 62.5 + lift + inner]], w: [1, 2.4, 1.6] },
  { line: 'hD', curve: [[97.5, 62.5 + lift + inner], [105.5, 60.5 + lift], [111.5, 63.5 + lift]], w: [1.6, 2.4, 1] }];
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
  { use: 'body' }, { use: 'tail', rot: [tail, 118, 118] }, { use: 'hairBack', at: [head[0], head[1]], rot: [head[2], 88, 108] }, { use: 'neck' }, { use: 'wrap' },
  { note: '頭', at: [head[0], head[1]], rot: [head[2], 88, 108], group: [
    { use: 'face' }, ...(blush ? [{ fill: 'blush', on: ['skin1', 'skin2'], ellipse: [70, 90, 5, 2.6] }, { fill: 'blush', on: ['skin1', 'skin0'], ellipse: [109, 89, 4.4, 2.4] }] : []),
    { note: '目', group: [...eye(75, 80, 7.6, eyes, -1), ...eye(104, 79, 6.6, eyes, 1)] }, { note: '口', group: MOUTH[mouth] },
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
const spec = { style: 'gendai', kind: 'talk', char: 'haitatsu', method: 'guided', name: '夜間郵便の配達員', size: [160, 160],
  brief: 'Gemini に文だけで頼んで作った配達員の絵（art/gemini/hero_face_a.png, hero_face_b.png）をお手本に、見ながら描いた。ふくらんだ紺の制帽と金の十字の記章、外へはねた黒いボブ、茶色の大きなひとみ、赤いマフラー、紺の上着とかばんのひも は お手本どおり。手紙を持つ手と、表情ごとの帽子や手紙の動きは足した。夜間郵便の配達員の会話絵。160x160、胸から上、画面の右へ少し向く。紺の帽子と金の記章、あごの高さの黒い髪、茶色の大きなひとみ、赤いマフラー、手袋の手に宛名のにじんだ手紙。笑うと首をかしげて目が弓になる。おどろくと帽子が浮いて手紙がはね上がる。困るとまぶたが落ち、まゆの内側が上がり、手紙が下がって汗が出る。',
  palette, defs, frames,
  faces: { normal: { name: 'ふつう', closed: 'normal_c', open: 'normal_o', blink: 'normal_b' }, smile: { name: '笑う', closed: 'smile_c', open: 'smile_o' }, surprise: { name: 'おどろく', closed: 'surprise_c', open: 'surprise_o' }, trouble: { name: '困る', closed: 'trouble_c', open: 'trouble_o' } } };
fs.writeFileSync(here + 'art/hero_face.json', JSON.stringify(spec));
const ids = Object.keys(frames), sheet = { w: 160 * ids.length, h: 160, rgba: new Uint8ClampedArray(160 * ids.length * 160 * 4) };
ids.forEach((id, n) => { const f = render({ ...spec, draw: frames[id].draw }); for (let y = 0; y < 160; y++) sheet.rgba.set(f.rgba.subarray(y * 160 * 4, (y + 1) * 160 * 4), (y * sheet.w + n * 160) * 4); });
write(here + 'assets/hero_face.png', sheet);
console.log('配達員の顔', ids.join(' '));
