// 作品の帯の色。work.json の obi（[地, 字]）。決めていない作品には、下の控えの色が付く
const spare = [['#0b57c6', '#fff'], ['#f6ecd6', '#0b2347'], ['#0c5a55', '#fff'], ['#ffd23f', '#0b2347'], ['#0b2347', '#fff'], ['#f3c9bb', '#5a1a12']];
const hash = (s) => [...s].reduce((n, c) => (n * 31 + c.codePointAt(0)) >>> 0, 7);
/** 帯に付ける style */
export const paint = (w) => { const [b, c] = w.obi ?? spare[hash(w.id) % spare.length]; return `background:${b};color:${c}`; };
/** G-01、S-01 のような番号。並び順で決まる */
export const number = (w, list) => `${w.type === 'site' ? 'S' : 'G'}-${String(list.findIndex((x) => x.id === w.id) + 1).padStart(2, '0')}`;
