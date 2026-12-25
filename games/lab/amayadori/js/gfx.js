// 色番号の画面。1ドット=1バイトの番号を Uint8Array に置き、最後に色の表で RGBA にする。GPU は使わない。
export const W = 960, H = 216;
/** 通信が一度こけても、少し待って2回まで読み直す */
export async function retry(f, n = 2) { for (;;) try { return await f(); } catch (e) { if (n-- <= 0) throw e; await new Promise((ok) => setTimeout(ok, 500)); } }
/** 番号の絵を読む。deep なら、近さ(緑)も z に入れる */
export async function sheet(url, deep = false) {
  const im = await retry(async () => { const i = new Image(); i.src = url; await i.decode(); return i; }); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const p = g.getImageData(0, 0, im.width, im.height).data, d = new Uint8Array(im.width * im.height);
  for (let i = 0; i < d.length; i++) d[i] = p[i * 4]; if (!deep) return { w: im.width, h: im.height, d };
  const z = new Uint8Array(d.length); for (let i = 0; i < z.length; i++) z[i] = p[i * 4 + 1]; return { w: im.width, h: im.height, d, z };
}
export class Screen {
  constructor(canvas) { this.c = canvas; this.g = canvas.getContext('2d'); }
  size(w, h) { this.w = w; this.h = h; this.c.width = w; this.c.height = h; this.f = new Uint8Array(w * h); this.t = new Uint8Array(w * h); this.who = 0; this.im = this.g.createImageData(w, h); this.o = new Uint32Array(this.im.data.buffer); }
  /** s の (sx,sy,w,h) を (x,y) へ。0 は透明。opt: flip 左右反転, up 段を足す, mirror 上下反転, dither 1行おき, map 番号の置き換え表(着替え) */
  blit(s, sx, sy, w, h, x, y, { flip = false, up = 0, mirror = false, dither = false, map = null } = {}) {
    x = Math.round(x); y = Math.round(y);
    for (let j = Math.max(0, -y); j < Math.min(h, this.h - y); j++) {
      const r = (sy + (mirror ? h - 1 - j : j)) * s.w + sx, q = (y + j) * this.w + x;
      for (let i = Math.max(0, -x); i < Math.min(w, this.w - x); i++) { let v = s.d[r + (flip ? w - 1 - i : i)]; if (!v || (dither && ((i + x + j) & 1))) continue; if (map) v = map[v]; if (up) v = shift(v, up); this.f[q + i] = v; this.t[q + i] = this.who; }
    }
  }
  px(x, y, v) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.f[y * this.w + x] = v; }
  up(x, y, n) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) { const i = y * this.w + x; if (this.f[i]) this.f[i] = shift(this.f[i], n); } }
  show(lut) { const { f, o } = this; for (let i = 0; i < f.length; i++) o[i] = lut[f[i]]; this.g.putImageData(this.im, 0, 0); }
}
/** 明るさの段だけを動かす */
export function shift(v, n) { const k = (v - 1) % 5; return v - k + Math.max(0, Math.min(4, k + n)); }

const hex = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
// 曲ごとの色。暗いところを dark へ、明るいところを light へ寄せる。sat 彩度, gain 明るさ
const GRADE = {
  none: { dark: '0c1822', light: 'ffe9c8', mix: 0.1, sat: 0.9, gain: 1 },
  yunagi: { dark: '4a1c44', light: 'ffb060', mix: 0.42, sat: 1.05, gain: 1.1 }, mirror: { dark: '34107a', light: 'ff86c8', mix: 0.42, sat: 1.25, gain: 1.08 },
  reizoko: { dark: '06182c', light: 'cfeaff', mix: 0.55, sat: 0.4, gain: 0.8 }, kasa: { dark: '0c2458', light: 'cfe0ff', mix: 0.46, sat: 0.72, gain: 0.98 },
  danchi: { dark: '143a1c', light: 'ffc238', mix: 0.42, sat: 1.25, gain: 1.12 }, amadare: { dark: '003c38', light: 'c8f08c', mix: 0.44, sat: 0.95, gain: 0.96 },
  hoshikuzu: { dark: '24107c', light: '7cf4f0', mix: 0.42, sat: 1.35, gain: 1.1 }, kujira: { dark: '060c44', light: '9cb4f4', mix: 0.55, sat: 0.7, gain: 0.8 },
};
export function makeLuts(pal) {
  const keep = new Set(['skinA', 'skinB', 'skinC', 'eye', 'tee', 'neon', 'lamp', 'vu']), out = {};
  for (const [id, g] of Object.entries(GRADE)) {
    const D = hex(g.dark), L = hex(g.light), a = new Float32Array(256 * 3);
    pal.base.forEach((h, i) => {
      if (!i) return; const c = hex(h), y = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2], m = g.mix * (keep.has(pal.names[((i - 1) / 5) | 0]) ? 0.45 : 1);
      for (let k = 0; k < 3; k++) { const s = y + (c[k] - y) * g.sat, t = y < 0.5 ? D[k] * (0.35 + y * 1.3) + L[k] * y * y * 1.2 : D[k] * 0.1 + L[k] * (0.2 + y * 0.8); a[i * 3 + k] = Math.min(1, Math.max(0, (s * (1 - m) + t * m) * g.gain)); }
    }); out[id] = a;
  }
  return out;
}
export function toRgba(a, out = new Uint32Array(256)) { for (let i = 0; i < 256; i++) out[i] = 0xff000000 | ((a[i * 3 + 2] * 255) << 16) | ((a[i * 3 + 1] * 255) << 8) | (a[i * 3] * 255); return out; }
