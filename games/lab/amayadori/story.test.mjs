// node story.test.mjs : 台本の抜けと、行き止まりがないかを調べる
import assert from 'node:assert/strict'; import * as T from './js/script.js'; import * as St from './js/story.js';
const ids = T.RECORDS.map((r) => r.id), moods = new Set([undefined, 'calm', 'smile', 'shut', 'wow', 'sad']); let lines = 0; const long = [];
const check = (l, at) => { assert(Array.isArray(l) && l[0] in T.NAMES && typeof l[1] === 'string' && moods.has(l[2]), at + JSON.stringify(l)); lines++; if (l[1].length > 62) long.push(l[1]); };
for (const id of ids) { assert(T.ENDING[id], id); T.ENDING[id].forEach((l) => check(l, 'end ' + id)); for (const p of St.PEOPLE) { assert(T.BARKS[id][p]); if (T.WANT[p] !== id) T.REACT[p][id].forEach((l) => check(l, p + id)); } }
for (const p of St.PEOPLE) { const t = T.TALK[p]; [...t.hello, ...T.HUB[p], ...[...t.ask, ...t.after].flatMap((q) => q.lines), ...t.others.flatMap((o) => o[2])].forEach((l) => check(l, p)); T.FOUND[p].filter(Array.isArray).forEach((l) => check(l, p)); for (const [, to] of T.FOUND[p].find((x) => x.choices).choices) { assert(T.SCENES[to], to); assert(T.EPILOGUE[to], to); } }
Object.values(T.SCENES).flat().forEach((l) => check(l, 'scene')); Object.values(T.EPILOGUE).flat().forEach((l) => check(l, 'epi')); Object.values(T.THINGS).flat().forEach((s) => assert(s.length < 60, s)); [T.SLEEP.in, ...T.SLEEP.z, ...T.SLEEP.out, ...T.SMOKE.home, T.SMOKE.empty, T.SMOKE.last, T.SMOKE.out].forEach((s) => assert(typeof s === 'string' && s.length < 60, s));
for (const id of ['h_door', 'h_bed', 'h_window', 'h_fan', 'h_fridge', 'h_radio', 'h_shelf', 'h_calendar', 's_home', 's_vend', 's_bus', 's_furugi', 's_fwindow', 's_fwagon', 's_frack', 'h_jacket', 'f_door', 'f_mirror', 'f_counter', 'f_rack', 'f_shelf', 's_gai', 'g_back', 'z_door', 'k_door', 'k_cloak', 'k_flyer', 'k_locker', 'k_bar', 'k_fridge', 'k_ash', 'k_rail', 'k_sofa', 'k_poster', 'k_mirror', 'k_speaker', 'k_speaker2', 'k_booth', 'k_exit', 'k_floor', 'z_table', 'z_menu', 'z_board', 'z_poster', 'z_fan', 'z_counter', 'z_koyomi', 'z_neko', 'z_issho', 'z_tv', 'g_izakaya', 'g_zakkyo', 'g_club', 'g_caba', 'g_hotel', 'g_kanban', 'g_vend', 'g_trash', 'g_bike', 'g_taxi', 'f_bulb', 'f_shoes', 'f_hat', 'f_radio', 'f_rug', 's_alley', 's_light', 's_sign', 's_ash', 's_shop', 's_bench', 's_pole', 's_can', 's_crate', 's_post', 's_house', 's_plant', 's_window', 's_board', 's_stand', 'h_cactus', 'h_jacket', 'h_poster', 'h_desk', 'h_lamp']) { assert(T.LABEL[id], id); if (!['h_door', 'h_fan', 's_home', 's_shop', 's_furugi', 'f_door', 'f_mirror', 'f_counter', 's_gai', 'g_back', 'g_izakaya', 'g_club', 'z_door', 'k_door'].includes(id)) assert(T.THINGS[id]?.length, id); } assert(T.THINGS.s_sign_on);
// 乱数の客あしらいで最後まで行けるか
let seed = 1; const R = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >> 8) % n; }; const steps = [], used = new Set();
for (let run = 0; run < 400; run++) {
  const S = St.fresh(); let n = 0; assert.equal(St.nextGuest(S), null, '開店の前に客が来た'); St.play(S, ids[0]); assert.equal(St.nextGuest(S), null, '曲をかけただけで客が来た'); St.openShop(S);
  while (!St.allFound(S)) {
    assert(++n < 600, '進めない ' + JSON.stringify(S)); const g = St.nextGuest(S); if (g) St.arrive(S, g);
    if (!S.here.length || R(3) === 0) St.play(S, ids[R(8)]);
    else { const it = St.talk(S, S.here[R(S.here.length)]); let r = it.next(), k = 0; while (!r.done) { assert(++k < 40); r.value.lines.forEach((l) => used.add(l[1])); const c = r.value.choices; r = it.next(c ? c[R(c.length)][1] : undefined); } }
  }
  for (const id of ids) St.ending(S, id).forEach((l) => used.add(l[1])); steps.push(n);
}
steps.sort((a, b) => a - b); const all = new Set([...Object.values(T.REACT).flatMap((o) => Object.values(o).flat()), ...Object.values(T.TALK).flatMap((t) => [...t.hello, ...[...t.ask, ...t.after].flatMap((q) => q.lines), ...t.others.flatMap((o) => o[2])]), ...Object.entries(T.SCENES).filter(([k]) => k.startsWith('found')).flatMap(([, v]) => v), ...Object.values(T.EPILOGUE).flat()].map((l) => l[1]));
console.log('文', lines, '/ 長すぎ', long, '/ 乱数で完走 400回、手数の中央値', steps[200], '最大', steps.at(-1), '/ 一度も出なかった文', [...all].filter((x) => !used.has(x)));
