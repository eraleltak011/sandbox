// 方向キーの読み取り。Cmd・Ctrl・Alt との同時押しはブラウザの操作なので受け取らない。
export const DIR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
export const chord = (e) => !!(e.metaKey || e.ctrlKey || e.altKey);
export function dirKey(e) { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; return Object.hasOwn(DIR, k) ? k : null; }
