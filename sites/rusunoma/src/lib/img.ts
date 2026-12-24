import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';
const all = import.meta.glob<{ default: ImageMetadata }>('../img/*.webp', { eager: true });
export const pic = (id: string) => { const m = all[`../img/${id}.webp`]; if (!m) throw new Error(`写真がない: ${id}`); return m.default; };
const LET = import.meta.glob<string>('../lettering/*.svg', { eager: true, query: '?raw', import: 'default' });
export const letter = (id: string) => LET[`../lettering/${id}.svg`];
const widths = (w: number, max = 2400) => [480, 800, 1200, 1800, 2400].filter((x) => x <= Math.min(w, max));
export async function srcs(id: string, max = 2400) {
  const src = pic(id), ws = widths(src.width, max);
  const made = await Promise.all(ws.map((width) => getImage({ src, width, format: 'webp', quality: 72 })));
  return { src: made[Math.min(1, made.length - 1)].src, srcset: made.map((m, i) => `${m.src} ${ws[i]}w`).join(', '), width: src.width, height: src.height };
}
