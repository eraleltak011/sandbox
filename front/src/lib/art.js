// 作品の絵。どれも作品のフォルダの cover/ にある。表紙は wide.webp（横 16:9）と tall.webp（縦 4:5）、題字は title.svg、題字のない絵は pic.webp
import { getImage } from 'astro:assets';
const one = (m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k.replace(/^(\.\.\/)+|cover\/.*$/g, ''), v.default])); // 作品のフォルダ（games/lab/<ID>/）で引く
const wide = one(import.meta.glob(['../../../games/lab/*/cover/wide.webp', '../../../sites/*/cover/wide.webp'], { eager: true })), tall = one(import.meta.glob(['../../../games/lab/*/cover/tall.webp', '../../../sites/*/cover/tall.webp'], { eager: true }));
const pic = one(import.meta.glob(['../../../games/lab/*/cover/pic.webp', '../../../sites/*/cover/pic.webp'], { eager: true })), title = one(import.meta.glob(['../../../games/lab/*/cover/title.svg', '../../../sites/*/cover/title.svg'], { eager: true, query: '?url' }));
const make = async (src, widths) => { const i = await getImage({ src, widths: [...widths.filter((w) => w < src.width), src.width], format: 'webp', quality: 82 }); return { src: i.src, set: i.srcSet.attribute, w: src.width, h: src.height }; };
/** 横と縦の表紙。なければ null */
export const covers = async ({ dir }) => (wide[dir] && tall[dir] ? { wide: await make(wide[dir], [640, 960, 1280]), tall: await make(tall[dir], [480, 780]) } : null);
/** 題字のない絵。なければ作品フォルダの小さい絵 */
export const picture = async (w) => { const p = pic[w.dir]; return p ? w.pixel ? { src: p.src, w: p.width, h: p.height } : make(p, [480, 800, 1200]) : { src: w.thumb, w: 960, h: 540 }; };
export const lettering = (w) => title[w.dir];
const small = Object.fromEntries(Object.entries(import.meta.glob(['../../../games/lab/*/**/thumb.webp', '../../../sites/*/**/thumb.webp', '!**/node_modules/**', '!**/dist/**'], { eager: true })).map(([k, v]) => [k.split('/').slice(k.includes('/lab/') ? 5 : 4)[0], v.default]));
/** 新着に出す小さい絵 */
export const mini = async (w) => { const s = small[w.id]; return s ? make(s, [240]) : { src: w.thumb, w: 960, h: 540 }; };
