// 進行の決まり。画面を持たないので node でも動く。
import * as T from './script.js?v=1225l';
export const PEOPLE = ['mio', 'saeko', 'kuga'];
export const fresh = () => ({ rec: null, played: [], here: [], met: {}, ok: {}, asked: {}, reacted: {}, flags: [], phase: 'shop', since: 0, seen: {}, place: 'home', open: false, smokes: 0, wear: { ...T.WEAR0 }, closet: [...T.OWN] });
const askedOf = (S, who) => Object.keys(S.asked).filter((k) => k.startsWith(who + ':')).length;
/** 札を「営業中」に返す。客が来るのは、ここから。 */
export function openShop(S) { S.open = true; }
/** 次に入ってくる客。最初のひとりは開店のあと。次からは、前の客と話し、曲を替えるか二つ聞くか探し当てると来る。 */
export function nextGuest(S) {
  if (S.phase !== 'shop') return null;
  const i = S.here.length; if (i >= 3) return null; if (i === 0) return S.open ? 'mio' : null;
  const prev = PEOPLE[i - 1]; return S.met[prev] && (S.since > 0 || S.ok[prev] || askedOf(S, prev) >= 2) ? PEOPLE[i] : null;
}
export function arrive(S, who) { S.here.push(who); S.since = 0; }
export function play(S, id) { S.rec = id; if (id) { S.played.push(id); if (S.here.length && S.met[S.here.at(-1)]) S.since++; } }
export const allFound = (S) => PEOPLE.every((p) => S.ok[p]);
/** 話しかけたときに流す場面。{ lines, choices:[文, 値] } を順に返す。choose には選ばれた値を渡す。 */
export function* talk(S, who) {
  const t = T.TALK[who]; let spoke = false;
  if (!S.met[who]) { S.met[who] = true; spoke = true; yield { lines: t.hello }; }
  if (S.rec && !S.reacted[who + ':' + S.rec]) {
    S.reacted[who + ':' + S.rec] = true;
    if (S.rec === T.WANT[who] && !S.ok[who]) { S.ok[who] = true; const pick = yield* scene(S, T.FOUND[who]); if (pick) S.flags.push(pick); return; }
    if (T.REACT[who][S.rec]) { yield { lines: T.REACT[who][S.rec] }; spoke = true; }
  }
  for (;;) {
    const done = !!S.ok[who], qs = (done ? t.after : t.ask).filter((q) => !S.asked[who + ':' + q.id]).map((q) => [q.ask, q]);
    const about = t.others.filter(([p]) => S.met[p] && !S.asked[who + ':about_' + p] && (who !== 'kuga' || done)).map(([p, ask, lines]) => [ask, { id: 'about_' + p, lines }]);
    if (!qs.length && !about.length) { if (!spoke) yield { lines: [T.HUB[who][done ? 1 : 0]] }; return; }
    const q = yield { lines: spoke ? [] : [T.HUB[who][done ? 1 : 0]], choices: [...qs, ...about, ['また後で', null]] };
    if (!q) return; S.asked[who + ':' + q.id] = true; yield { lines: q.lines }; spoke = true;
  }
}
/** choices の付いた場面を流し、選んだ場面の名前を返す */
export function* scene(S, list) {
  const lines = list.filter(Array.isArray), c = list.find((x) => x.choices); if (!c) { yield { lines }; return null; }
  const pick = yield { lines, choices: c.choices }; yield { lines: T.SCENES[pick] }; return pick;
}
export function ending(S, id) { const e = T.ENDING[id], tail = e.at(-1); return [...e.slice(0, -1), ...S.flags.flatMap((f) => T.EPILOGUE[f] ?? []), tail]; }
