import { load, shown } from './works.mjs';
// サイトの名のり。作者名が決まったら AUTHOR に入れるだけで、全ページの1行が変わる
export const NAME = '試作通り', AUTHOR = '';
export const LINE = AUTHOR ? `${AUTHOR}が作った、ゲームとサイトの置き場。` : '自分で作ったゲームとサイトの置き場。';
export const NOTE = 'どれも無料で、ブラウザですぐ開けます。';
export const PUBLIC = 'https://eraleltak011.github.io/sandbox/';
export const BASE = import.meta.env.BASE_URL.replace(/\/?$/, '/');

const link = (w) => ({ ...w, href: BASE + w.dir, intro: w.intro ? `${BASE}${w.dir}shokai/` : null, thumb: `${BASE}${w.dir}${w.thumb}` });
// GROW=15,8 を付けて組み立てると、作品がふえたときの並びを見られる
const grow = (list, n) => Array.from({ length: Math.max(n || 0, list.length) }, (_, i) => list[i] ?? { ...list[(i * 4 + 3) % list.length], art: list[(i * 4 + 3) % list.length].id, id: `demo-${i}`, title: `新しい作品${i + 1}` });
const [ng, ns] = (process.env.GROW ?? '').split(',').map(Number);
export const games = grow(shown(load('game')).map(link), ng), sites = grow(shown(load('site')).map(link), ns);

// 新着。更新の記録から自動で出る。同じ日の同じ作品は1つにまとめる
const YOBI = '日月火水木金土';
export const when = (d) => { const [y, m, a] = d.split('-').map(Number); return { iso: d, text: `${m}.${a}`, yobi: YOBI[new Date(Date.UTC(y, m - 1, a)).getUTCDay()] }; };
const short = (t) => t.replace(/[（(][^）)]*[）)]/g, '').split('。')[0];
export function news(list, n) {
  const seen = new Set(), out = [];
  for (const w of list) for (const c of w.changelog ?? [{ date: w.updated, text: '最初の公開' }]) { const k = c.date + w.id; if (seen.has(k)) continue; seen.add(k); const born = c.text.startsWith('最初の公開'); out.push({ id: w.id, title: w.title, what: born ? '公開した' : short(c.text), ...when(c.date) }); }
  return out.sort((a, b) => b.iso.localeCompare(a.iso)).slice(0, n);
}

// ゲームのページの並べ方。先頭の1本のあとは [大きい, 小さい] の段と、横いっぱいの1本をくり返す
const RHYTHM = [['7', '5'], ['full'], ['5r', '7r'], ['8', '4']];
export function rows(list) {
  const out = []; for (let i = 0, k = 0; i < list.length; k++) { let r = RHYTHM[k % RHYTHM.length]; const left = list.length - i; if (left === 3) r = ['4', '4', '4']; else if (left < r.length) r = ['full']; out.push(r.map((size) => ({ size, w: list[i++] }))); }
  return out;
}
