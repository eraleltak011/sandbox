// 作品の絵。表紙は src/art/cover/<ID>-w.webp（横 16:9）と <ID>-t.webp（縦 4:5）、題字のない絵は src/art/pic/<ID>.webp
import { getImage } from 'astro:assets';
const one = (m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k.split('/').pop().replace(/\.\w+$/, ''), v.default]));
const cover = one(import.meta.glob('../art/cover/*.webp', { eager: true })), pic = one(import.meta.glob('../art/pic/*.webp', { eager: true })), title = one(import.meta.glob('../art/title-*.svg', { eager: true, query: '?url' }));
const make = async (src, widths) => { const i = await getImage({ src, widths: [...widths.filter((w) => w < src.width), src.width], format: 'webp', quality: 82 }); return { src: i.src, set: i.srcSet.attribute, w: src.width, h: src.height }; };
/** 横と縦の表紙。なければ null */
export const covers = async (w) => { const k = w.art ?? w.id; return cover[`${k}-w`] && cover[`${k}-t`] ? { wide: await make(cover[`${k}-w`], [640, 960, 1280]), tall: await make(cover[`${k}-t`], [480, 780]) } : null; };
/** 題字のない絵。なければ作品フォルダの小さい絵 */
export const picture = async (w) => { const k = w.art ?? w.id; return pic[k] ? w.pixel ? { src: pic[k].src, w: pic[k].width, h: pic[k].height } : make(pic[k], [480, 800, 1200]) : { src: w.thumb, w: 960, h: 540 }; };
export const lettering = (w) => title[`title-${w.art ?? w.id}`];
const small = Object.fromEntries(Object.entries(import.meta.glob(['../../../games/lab/*/**/thumb.webp', '../../../sites/*/**/thumb.webp', '!**/node_modules/**', '!**/dist/**'], { eager: true })).map(([k, v]) => [k.split('/').slice(k.includes('/lab/') ? 5 : 4)[0], v.default]));
/** 新着に出す小さい絵 */
export const mini = async (w) => { const s = small[w.id]; return s ? make(s, [240]) : { src: w.thumb, w: 960, h: 540 }; };
