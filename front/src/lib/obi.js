// 作品の帯の色。[地, 字]。決めていない作品には、下の控えの色が順に付く
const C = {
  tobidasu: ['#ffd23f', '#2b1a5c'], yubin: ['#d23a22', '#fff'], soko: ['#f6ecd6', '#2b1d4a'], yonaki: ['#f6e3b4', '#a92c17'], amayadori: ['#2a1a48', '#ff9db0'], aquarium: ['#8fe0d6', '#06222e'],
  wasuremono: ['#f6ecd6', '#1a4a88'], 'mofu-home': ['#3f7338', '#fff'], yard: ['#1d1a16', '#f7c21b'], yonkaihan: ['#c8352c', '#fff'], rusunoma: ['#2a2a28', '#ece5d6'], modoriya: ['#f1b81f', '#123f50'], orai: ['#17140f', '#ff8a3c'], uta54: ['#5648ad', '#fff'], kurehama: ['#1b1f6b', '#ffd9a0'],
};
const spare = [['#0b57c6', '#fff'], ['#f6ecd6', '#0b2347'], ['#0c5a55', '#fff'], ['#ffd23f', '#0b2347'], ['#0b2347', '#fff'], ['#f3c9bb', '#5a1a12']];
const hash = (s) => [...s].reduce((n, c) => (n * 31 + c.codePointAt(0)) >>> 0, 7);
/** 帯に付ける style */
export const paint = (w) => { const [b, c] = C[w.id] ?? spare[hash(w.id) % spare.length]; return `background:${b};color:${c}`; };
/** G-01、S-01 のような番号。並び順で決まる */
export const number = (w, list) => `${w.type === 'site' ? 'S' : 'G'}-${String(list.findIndex((x) => x.id === w.id) + 1).padStart(2, '0')}`;
