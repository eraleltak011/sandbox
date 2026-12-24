// ゲームの決まり。状態は JSON にできる値だけで持ち、画面には触らない（テストとセーブで同じ物を使う）
import { LETTERS, PEOPLE } from './story.js';

export const START = 22 * 60, END = 29 * 60, MISS = 20;   // 22:00 に始まり、翌 5:00 に始発。渡しまちがいは20分
export const HOME = [212, 424];                              // 赤い丸ポストの前
export const newGame = () => ({ v: 1, min: 0, at: null, delivered: {}, miss: 0, tries: {}, heard: {}, line: {}, seen: [], read: [], over: '' });
export const clock = (s) => { const m = Math.min(END, START + Math.floor(s.min)) % 1440; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
export const left = (s) => LETTERS.filter((l) => !s.delivered[l.id]);
export const dawn = (s) => START + s.min >= END;
/** 夜明けまでの残り。0 で真夜中、1 で始発 */
export const night = (s) => Math.min(1, s.min / (END - START));

/** 時間を進める。始発になったら 'dawn' を返す */
export function tick(s, minutes) { if (s.over) return ''; s.min += minutes; if (dawn(s)) { s.min = END - START; s.over = 'dawn'; return 'dawn'; } return ''; }

/** 世間話を1つ聞く。聞いた行は帳面に残る */
export function chat(s, p) { const n = (s.line[p.id] ?? 0) % p.lines.length; s.line[p.id] = n + 1; (s.heard[p.id] ??= []); if (!s.heard[p.id].includes(n)) s.heard[p.id].push(n); return p.lines[n]; }

/** 手紙を渡す。合っていれば届く。ちがえば時間がかかり、手がかりが1つ出る */
export function give(s, who, id) {
  const l = LETTERS.find((q) => q.id === id); if (!l || s.delivered[id] || s.over) return null;
  if (l.to === who) { s.delivered[id] = who; if (!left(s).length) s.over = 'all'; return { ok: true, lines: PEOPLE[who].got, done: s.over === 'all' }; }
  const n = s.tries[id] = (s.tries[id] ?? 0) + 1; s.miss++; const end = tick(s, MISS);
  return { ok: false, no: PEOPLE[who].no, hint: l.hints[Math.min(n, l.hints.length) - 1], dawn: end === 'dawn' };
}

/** 終わりの成績 */
export function result(s) {
  const n = LETTERS.length - left(s).length, all = n === LETTERS.length;
  return { n, all, miss: s.miss, time: clock(s), stamp: all && !s.miss ? '金の消印' : all ? '銀の消印' : '朝の消印',
    note: all && !s.miss ? '1通もまちがえずに、ぜんぶ届けた。' : all ? 'ぜんぶ届けた。' : `${n}通を届けた。残りは朝の便で届く。`,
    replies: LETTERS.filter((l) => s.delivered[l.id]).map((l) => ({ who: l.to, text: PEOPLE[l.to].reply })) };
}
