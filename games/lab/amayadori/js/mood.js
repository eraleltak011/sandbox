// 曲がかかっているあいだの光と影。明るさの段を上げ下げするだけで描く。
import { H } from './gfx.js?v=1225q';
const TAU = Math.PI * 2, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16), bay = (x, y) => B[(y & 3) * 4 + (x & 3)];
const star = Array.from({ length: 70 }, (_, i) => [(i * 137.5) % 960, 14 + (i * 61.3) % 108, (i * 0.37) % 1]);
const DRAW = {
  // 夕日のブラインド
  yunagi(s, c, t) { for (let y = 12; y < H; y++) for (let x = 0; x < s.w; x++) { const X = x + c - 330, k = (X * 0.42 + y + t * 2) % 26, d = 1 - Math.abs(X - 90) / 420; if (X > 0 && k < 9 && bay(x, y) < d * 0.9) s.up(x, y, 1); } },
  // 鏡の玉の粒
  mirror(s, c, t, b) { for (let r = 0; r < 9; r++) for (let i = 0; i < 34; i++) { const a = i / 34 * TAU + t * 0.35 * (r & 1 ? 1 : 0.8) + r, x = 480 + Math.sin(a) * 620 - c, y = 18 + r * 22 + Math.cos(a) * 9; if (Math.cos(a) < -0.2 || x < -4 || x > s.w + 4) continue; const w = 2 + (r > 6 ? 2 : 0); for (let j = 0; j < 4; j++) for (let k = -w; k <= w; k++) s.up(x + k, y + j, Math.abs(k) < w && j && j < 3 ? 3 : 1); } if (b % 1 < 0.18) for (let y = 172; y < H; y++) for (let x = y & 1; x < s.w; x += 2) s.up(x, y, 1); },
  // 冷蔵庫のあかりだけ
  reizoko(s, c, t) { const g = 0.5 + 0.06 * Math.sin(t * 0.8); for (let y = 0; y < H; y++) for (let x = 0; x < s.w; x++) { const X = x + c, d = Math.abs(X - 640 - (y - 100) * 0.25), in_ = d < 46 + Math.max(0, y - 100) * 0.5; if (!in_ && bay(x, y) < g + 0.18) s.up(x, y, -1); } },
  // 窓を伝う雨の影
  kasa(s, c, t) { for (let i = 0; i < 46; i++) { const x = (i * 53.7) % 900 + 340 - c, l = 30 + (i * 17) % 60, y = ((i * 41 + t * (10 + i % 7 * 3)) % (H + 80)) - 60, w = Math.sin(y * 0.09 + i) * 3; for (let k = 0; k < l; k++) s.up(x + w + Math.sin((y + k) * 0.09 + i) * 2, y + k, k > l - 4 ? 1 : -1); } },
  // 拍で動く色の帯
  danchi(s, c, t, b) { const k = Math.floor(b * 2) % 4; for (let y = 12; y < 172; y++) for (let x = 0; x < s.w; x++) { const q = Math.floor((x + c + y * 0.5) / 44) & 3; if (q === k && bay(x, y) < 0.42) s.up(x, y, 1); } },
  // 床の水の輪
  amadare(s, c, t, b) { for (let i = 0; i < 7; i++) { const u = ((b / 2 + i * 0.37) % 1), n = Math.floor(b / 2 + i * 0.37), x0 = ((n * 197 + i * 283) % 900) + 30 - c, y0 = 180 + (n * 13 + i * 7) % 28, r = u * 46; for (let a = 0; a < 90; a++) { const x = x0 + Math.cos(a / 90 * TAU) * r, y = y0 + Math.sin(a / 90 * TAU) * r * 0.26; if (y > 172 && bay(x | 0, y | 0) > u * 0.9) s.up(x, y, 2); } if (u < 0.25) for (let k = 0; k < 7; k++) s.up(x0, y0 - (1 - u * 4) * 150 + k, 2); } for (let y = 12; y < 170; y++) for (let x = 0; x < s.w; x++) if (Math.sin((x + c) * 0.05 + Math.sin(y * 0.09 + t) * 1.6 + t * 0.6) > 0.86) s.up(x, y, 1); },
  // 天井から散る星
  hoshikuzu(s, c, t, b) { for (const [x, y, p] of star) { const v = (b * 0.5 + p) % 1, r = v < 0.25 ? 2 : v < 0.5 ? 1 : 0; for (let k = -r; k <= r; k++) { s.up(x - c + k, y, 3); s.up(x - c, y + k, 3); } } const L = (b * 40) % H; for (let x = 0; x < s.w; x++) { s.up(x, L, 1); s.up(x, L + 1, 1); } },
  // 壁を泳ぐ鯨
  kujira(s, c, t, b, art) { const J = art.jackets, Z = 4.6, x0 = ((t * 9 + 700) % 1500) - 360, y0 = 8 + Math.sin(t * 0.4) * 6; for (let y = 12; y < 172; y++) for (let x = 0; x < s.w; x++) { const u = 59 - Math.floor((x + c - x0) / Z), v = Math.floor((y - y0) / Z) + 16; if (u < 5 || u > 59 || v < 17 || v > 47) continue; const i = J.d[v * J.w + 420 + u], m = art.whale; if (i >= m && i < m + 5 && bay(x, y) < 0.8) s.up(x, y, 1); } for (let y = 172; y < H; y++) for (let x = 0; x < s.w; x++) if (Math.sin((x + c) * 0.08 + y * 0.5 + t) > 0.8) s.up(x, y, 1); },
};
export function effect(s, { id, c, t, beat, art, flash }) { if (id) DRAW[id]?.(s, c, t, beat, art); if (flash > 0) for (let y = 0; y < H; y++) for (let x = 0; x < s.w; x++) if (bay(x, y) < flash * 0.5) s.up(x, y, 1); }
