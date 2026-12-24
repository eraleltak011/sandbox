// 新着。ゲームの更新記録（prototypes.json の changelog）、サイト、記事から自動で並ぶ。手で書き足す所はない
import { games, sites, BASE } from './works.js'; import { getCollection } from 'astro:content';
const YOBI = '日月火水木金土', two = n => String(n).padStart(2, '0');
export const when = d => { const [y, m, a] = d.split('-').map(Number); return { iso: d, text: `${m}.${two(a)}`, yobi: YOBI[new Date(Date.UTC(y, m - 1, a)).getUTCDay()] }; };
const iso = d => d.toISOString().slice(0, 10);
const head = t => t.replace(/[（(][^）)]*[）)]/g, '').split('。')[0];
export const articles = (await getCollection('articles')).map(a => ({ id: a.id, ...a.data, date: iso(a.data.date), href: `${BASE}read/${a.id}/`, img: BASE + a.data.image })).sort((a, b) => b.date.localeCompare(a.date) || b.order - a.order);
export const makings = articles.filter(a => a.kind === '作り方'), features = articles.filter(a => a.kind === '特集');
const out = [];
for (const w of games) (w.changelog ?? []).forEach((c, i) => { const born = /^最初の公開/.test(c.text); out.push({ date: c.date, tag: born ? '新作' : '更新', w, title: born ? `「${w.title}」を公開` : head(c.text), of: born ? w.look.what : w.title, href: w.href, rank: i + (born ? .5 : 0), img: w.img }); });
for (const w of sites) out.push({ date: w.updated, tag: '新作', w, title: `「${w.title}」を公開`, of: w.look.what, href: w.href, rank: .4, img: w.img });
for (const a of articles) out.push({ date: a.date, tag: a.kind, title: a.title, of: '', works: a.works, href: a.href, rank: a.kind === '特集' ? .6 : 0, img: a.img });
// 同じ日の中では、作品が入れかわるように並べる
export const news = out.sort((a, b) => b.date.localeCompare(a.date) || a.rank - b.rank);
export const byDay = Object.entries(Object.groupBy(news, n => n.date));
