import { load, shown } from './works.mjs';
// サイトの名のり。作者名が決まったら AUTHOR に入れるだけで、全ページの1行が変わる
export const NAME = '試作通り', AUTHOR = '';
export const LINE = AUTHOR ? `${AUTHOR}が作った、ゲームとサイトの置き場。` : '自分で作ったゲームとサイトの置き場。';
export const NOTE = 'どれも無料で、ブラウザですぐ開けます。';
export const PUBLIC = 'https://eraleltak011.github.io/sandbox/';
export const BASE = import.meta.env.BASE_URL.replace(/\/?$/, '/');

const link = (w) => ({ ...w, href: BASE + w.dir, intro: w.intro ? `${BASE}${w.dir}shokai/` : null, thumb: `${BASE}${w.dir}${w.thumb}` });
// GROW=15,8 を付けて組み立てると、作品がふえたときの並びを見られる
const grow = (list, n) => Array.from({ length: Math.max(n || 0, list.length) }, (_, i) => list[i] ?? { ...list[(i * 4 + 3) % list.length], demo: true, id: `demo-${i}`, title: `新しい作品${i + 1}` });
const [ng, ns] = (process.env.GROW ?? '').split(',').map(Number);
export const games = grow(shown(load('game')).map(link), ng), sites = grow(shown(load('site').map((w, i) => ({ ...w, nth: i }))).map(link), ns); // nth は建った順

// 新着。更新の記録から自動で出る。作品ごとに、いちばん新しい1つだけ。
// 遊ぶ人向けの一言は記録の say（更新の記録がまだない作品は news）。なければ、何をする作品かの1行（line）が出る
const YOBI = '日月火水木金土';
export const when = (d) => { const [y, m, a] = d.split('-').map(Number); return { iso: d, text: `${m}.${a}`, yobi: YOBI[new Date(Date.UTC(y, m - 1, a)).getUTCDay()] }; };
const latest = (list, page) => list.filter((w) => !w.demo).map((w) => { const c = w.changelog?.[0] ?? { date: w.updated, text: '最初の公開', say: w.news }; return { w, href: `${BASE}${page}/#${w.id}`, born: c.text.startsWith('最初の公開'), say: c.say ?? w.line, ...when(c.date) }; }).sort((a, b) => b.iso.localeCompare(a.iso) || b.w.opened.localeCompare(a.w.opened) || (b.w.nth ?? 0) - (a.w.nth ?? 0)); // 同じ日なら、あとから足した方を先に
/** ゲームとサイトから、新しい順に n 本ずつ。どちらのページにも同じ物が出る */
export const news = (n = 2) => [...latest(games, 'games').slice(0, n), ...latest(sites, 'sites').slice(0, n)].sort((a, b) => b.iso.localeCompare(a.iso));

// 並べ方。先頭の1本のあとは、縦と横の表紙を高さをそろえて2つずつ並べる（tw と wt を交互に）。残りが3本なら縦の表紙を3つ（three）。
// 題字の絵（作品の cover/title.svg）がある作品が段の頭に来たら、横いっぱいに1本で見せる（full）。どの本数でも、段の下に空きができない
const lettered = Object.keys(import.meta.glob(['../../../games/lab/*/cover/title.svg', '../../../sites/*/cover/title.svg'])).map((f) => f.replace(/^(\.\.\/)+|cover\/.*$/g, ''));
export function rows(list) {
  const out = []; let pair = 0;
  for (let i = 0; i < list.length;) { const left = list.length - i, kind = left === 3 ? 'three' : left === 1 || (left > 2 && lettered.includes(list[i].dir)) ? 'full' : ['tw', 'wt'][pair++ % 2], n = { full: 1, three: 3 }[kind] ?? 2; out.push({ kind, list: list.slice(i, i + n) }); i += n; }
  return out;
}
