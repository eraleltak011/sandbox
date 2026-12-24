import fs from 'node:fs'; import path from 'node:path'; import { LOOK } from './look.js';
const root = process.env.SANDBOX ?? path.resolve(process.cwd(), '..'), read = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const LINK = process.env.LINK_BASE ?? import.meta.env.BASE_URL, ASSET = import.meta.env.BASE_URL.replace(/\/?$/, '/');
const has = f => fs.existsSync(path.join(process.cwd(), 'public', f));
const day = d => { const m = /^\d+-(\d+)-(\d+)$/.exec(d ?? ''); return m ? `${+m[1]}月${+m[2]}日` : ''; };
const shape = (kind, dir) => p => ({ ...p, kind, look: { kind: kind === 'site' ? 'サイト' : 'ゲーム', what: p.pitch.split('。')[0], face: 'dot', at: [50, 50], ground: '#1d2238', ink: '#f6efdf', ...LOOK[p.id] }, href: `${LINK}${dir}${p.url}`, verb: p.verb ?? '遊ぶ', day: day(p.updated),
  img: has(`e/${p.id}.webp`) ? `${ASSET}e/${p.id}.webp` : `${LINK}${dir}${p.thumb}`, clip: has(`e/${p.id}.mp4`) ? `${ASSET}e/${p.id}.mp4` : null, tall: has(`e/s_${p.id}.webp`) ? `${ASSET}e/s_${p.id}.webp` : null, wide: has(`e/w_${p.id}.webp`) ? `${ASSET}e/w_${p.id}.webp` : null, intro: fs.existsSync(path.join(root, dir, p.url, 'shokai/index.html')) ? `${LINK}${dir}${p.url}shokai/` : null, memo: kind === 'game' ? `${LINK}games/lab/#${encodeURIComponent(p.id)}` : null });
// 紹介ページは、作品のフォルダに shokai/index.html があれば自動でつながる
// GROW=15,8 を付けて組み立てると、作品がふえたときの並びを見られる（絵は使い回し）
const grow = (list, n, word) => !n ? list : Array.from({ length: Math.max(n, list.length) }, (_, i) => i < list.length ? list[i] : { ...list[(i * 4 + 3) % list.length], title: `${word}${i + 1}`, id: `demo-${word}-${i}` });
const [ng, ns] = (process.env.GROW ?? '').split(',').map(Number);
export const games = grow(read('games/lab/prototypes.json').prototypes.map(shape('game', 'games/lab/')), ng, '新しいゲーム');
export const sites = grow(read('sites/sites.json').sites.map(shape('site', 'sites/')), ns, '新しいサイト');
export const LAB = `${LINK}games/lab/`, BASE = ASSET;

// 大小の升目を、すき間なく詰める。先頭が 2×2、つぎの何本かが 2升ぶん。残りは1升
export function pack(n, cols) {
  const doubles = (cols - (n + 3) % cols) % cols; if (doubles > n - 1) return pack(n, cols - 1);
  const rows = (n + 3 + doubles) / cols, grid = Array.from({ length: rows }, () => Array(cols).fill(0)), out = [];
  const fit = (x, y, w, h) => { if (x + w > cols || y + h > rows) return false; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (grid[j][i]) return false; return true; };
  const put = (x, y, w, h, v) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) grid[j][i] = v; };
  const go = (left, i) => {
    let x = 0, y = 0; while (y < rows && grid[y][x]) { if (++x === cols) { x = 0; y++; } } if (y === rows) return left.big + left.dbl + left.one === 0;
    const opts = [['big', 2, 2], ...(i % 2 ? [['dbl', 1, 2], ['dbl', 2, 1]] : [['dbl', 2, 1], ['dbl', 1, 2]]), ['one', 1, 1]]; if (i > 0 && i % 3 === 1) opts.push(opts.splice(1, 1)[0]);
    for (const [k, w, h] of opts) if (left[k] && fit(x, y, w, h)) { put(x, y, w, h, 1); out.push({ x, y, w, h }); if (go({ ...left, [k]: left[k] - 1 }, i + 1)) return true; out.pop(); put(x, y, w, h, 0); }
    return false;
  };
  go({ big: 1, dbl: doubles, one: n - 1 - doubles }, 0); return { cols, rows, cells: out };
}
