// 町の寸法と住人。絵を焼く tools/town.mjs と遊びの sim.js が同じ数字を使う。
export const W = 680, H = 300, GROUND = 250, MOUTH = 232;   // GROUND 戸口の足もと、MOUTH 笛の高さ
export const X_MIN = 98, X_MAX = 644;                       // 狸の動ける範囲。屋台は狸の左に付く
export const R_MIN = 26, R_MAX = 176;                       // 笛の届く距離（ドット）
// win: 窓の硝子 [x, y, 幅, 高さ]、door: 出てくる所。who の無い家の人は、起きても店には来ない
export const HOMES = [
  { id: 'hiroi', name: 'がらくた拾いの子', win: [24, 196, 34, 32], door: 70 },
  { id: 'nagi', name: '氷はこびのナギ', win: [92, 196, 34, 32], door: 144 },
  { id: 'akago', name: '赤ん坊', win: [40, 130, 34, 30], door: 182, up: 1, stay: true, cry: 'おぎゃあ' },
  { id: 'toki', name: '夜明け便のおトキ', win: [122, 130, 34, 30], door: 182, up: 1 },
  { id: 'kama', name: '銭湯の釜焚き番', win: [246, 130, 34, 30], door: 262, up: 1 },
  { id: 'kasa', name: '傘直しのばあさん', win: [338, 196, 34, 32], door: 398 },
  { id: 'towa', name: '観測員のトワ', win: [376, 130, 34, 30], door: 398, up: 1 },
  { id: 'kage', name: '影絵師の青年', win: [358, 66, 34, 28], door: 398, up: 2 },
  { id: 'inkyo', name: 'ご隠居', win: [462, 196, 34, 32], door: 516, stay: true, cry: 'やかましい' },
  { id: 'sensui', name: '潜水服の水道屋', win: [552, 196, 34, 32], door: 530 },
  { id: 'iwa', name: '苔むした用心棒', win: [508, 130, 34, 30], door: 530, up: 1 },
];
for (const h of HOMES) { h.x = h.win[0] + h.win[2] / 2; h.y = h.win[1] + h.win[3] / 2; }
export const homeOf = (id) => HOMES.find((h) => h.id === id);
