// 遊びの計算だけ。DOM には触らない（ブラウザと core.test.mjs の両方で使う）
import { walkable } from './walk.js';
import { live } from './life.js';

/** speed 歩く速さ、carry 一度に持てる数、count 忘れ物の数、jobs そのうち仕事で分かる物、near 話せる近さ、sight 寄り道に気づく近さ、lost 人ちがいで過ぎる時間（時） */
export const RULE = { speed: 92, carry: 2, count: 7, jobs: 3, near: 34, sight: 120, door: 18, lost: 20 / 60 };
const dist = (a, b) => Math.hypot(a.x - b[0], a.y - b[1]);

/** things は { jobs: { 物: 人 }, habits: { 寄り道の行き先: 物 }, not: { 人: [行かない寄り道] } }。kind は晩の種類 */
export function begin(town, things, seed = 1, kind = 'futsu') {
  let n = (seed * 48271) % 2147483647 || 1; const rnd = () => (n = (n * 48271) % 2147483647) / 2147483647, pick = (L) => L[Math.floor(rnd() * L.length)], mix = (L) => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
  const night = town.nights[kind], land = kind === 'matsuri' ? { ...town, props: [...town.props, town.yagura] } : town, maps = { town: { ...land, ...walkable(land) } };
  for (const [k, r] of Object.entries(town.rooms)) { const [a, b, c, d] = r.band; maps[k] = walkable({ w: r.w, h: r.h, solid: [[0, 0, r.w, b], [0, d, r.w, r.h - d], [0, 0, a, r.h], [c, 0, r.w - c, r.h]], props: [{ block: r.block }] }); }
  // 今夜の寄り道。1人に1か所、かぶらないように配る
  const chars = town.spots.map((q) => q.char), stops = Object.keys(things.habits), can = (c, h) => !things.not[c]?.includes(h); let deal; do deal = mix(stops); while (!chars.every((c, i) => can(c, deal[i])));
  const habits = Object.fromEntries(chars.map((c, i) => [c, { stop: deal[i], hours: [16.7, 19.2, 21.6].map((h) => h + rnd()).map((h) => [h, h + 1.4]) }]));
  const people = town.spots.map((q) => ({ char: q.char, x: q.at[0], y: q.at[1], dir: q.dir, moving: false, walked: 0 })), life = live(town.life, maps.town, people, Math.floor(rnd() * 1e6) + 2, { habits, off: night.off, speed: night.speed });
  // 忘れ物は、住人みんなに1つずつ。仕事で分かる物と、今夜の寄り道を見ないと分からない物
  const jobOf = Object.fromEntries(Object.entries(things.jobs).map(([k, c]) => [c, k])), all7 = mix(chars).slice(0, RULE.count), owner = Object.fromEntries(all7.map((c, i) => [i < RULE.jobs ? jobOf[c] : things.habits[habits[c].stop], c]));
  const me = { char: 'driver', x: 160, y: 156, dir: -1, moving: false, walked: 0 }, items = mix(Object.keys(owner));
  const g = { me, people, kind, owner, habits, where: 'sento', items, shelf: [...items], bag: [], done: [], wrong: 0, met: new Set(), known: {}, news: [], over: null, path: [], goal: null, maps, clock: town.life.from };
  const of = (c) => life.all.find((q) => q.p.char === c), stop = (q) => town.life.stops[q.at], inside = (q) => (q.at && !q.path.length && stop(q).room) || null;

  /** その人が、いまどこにいるか。{ name, going } */
  g.whereIs = (c) => { const q = of(c); return q.at ? { name: stop(q).name, going: q.path.length > 0, room: inside(q) } : { name: '町の中', going: false, room: null }; };
  g.doing = (c) => life.doing(of(c).p); g.chatting = (c) => life.chatting(of(c).p); g.at = (c) => { const q = of(c); return q.at && !q.path.length ? q.at : null; }; g.working = (c) => { const q = of(c); return !!q.at && !q.path.length && q.my.work.includes(q.at); };
  /** 停電の深さ。0 はふつう、1 は真っ暗 */
  g.dark = () => { const d = night.dark; return !d || g.clock < d[0] || g.clock > d[1] ? 0 : Math.min(1, (g.clock - d[0]) * 40, (d[1] - g.clock) * 40); };
  /** いま同じ場所に見えている住人。部屋の中では、部屋の席にいる */
  g.seen = () => life.all.filter((q) => (inside(q) ?? 'town') === g.where).map((q) => { if (g.where === 'town') return q.p; const [x, y] = town.rooms[g.where].seats[q.seat]; return Object.assign(q.inn ??= { char: q.p.char, moving: false, walked: 0 }, { x, y, dir: x > me.x ? -1 : 1 }); });
  /** 手帳に書く。how は 'saw' 見た / 'heard' 聞いた */
  g.learn = (c, how) => { const had = g.known[c]; if (had === 'saw' || had === how) return false; g.known[c] = how; g.news.push({ char: c, stop: habits[c].stop, how, first: !had }); return true; };

  /** 近くでできること。{ do: 'talk' | 'host' | 'shelf' | 'enter' | 'exit', ... } を近い順に */
  g.near = () => {
    const L = g.seen().map((p) => ({ do: 'talk', char: p.char, at: [p.x, p.y], d: dist(me, [p.x, p.y]), max: RULE.near }));
    if (g.where === 'town') for (const [k, d] of Object.entries(town.doors)) L.push({ do: 'enter', room: k, at: d.out, d: dist(me, d.out) + 6, max: RULE.door + 6 });
    else { const r = town.rooms[g.where]; L.push({ do: 'host', char: r.host.char, at: r.host.stand, d: dist(me, r.host.stand), max: RULE.near }, { do: 'exit', at: [160, 168], d: Math.hypot(me.x - 160, (me.y - 168) * 2) + 8, max: 30 }); if (r.shelf && g.shelf.length) L.push({ do: 'shelf', at: [92, 138], d: dist(me, [92, 138]), max: 26 }); }
    return L.filter((q) => q.d <= q.max).sort((a, b) => a.d - b.d);
  };
  /** 話す人の、となりに立つ所。重ならないように、来た側の横へ */
  const beside = (x, y) => { const s = Math.sign(me.x - x) || 1; return [[s * 30, 0], [-s * 30, 0], [s * 24, 8], [-s * 24, 8], [0, 14]].map(([a, b]) => [x + a, y + b]).find((q) => maps[g.where].free(...q) && maps[g.where].reach(me.x, me.y)(...q)) ?? [x, y]; };
  /** 歩いて行って、着いたら act をする（画面をさわったとき） */
  g.go = (x, y, act = null) => { if (act?.do === 'talk') [x, y] = beside(x, y); g.path = maps[g.where].route(me.x, me.y, x, y); g.goal = act; };
  g.enter = (room) => { g.where = room; Object.assign(me, { x: 160, y: 164, dir: -1, up: false }); g.path = []; g.goal = null; };
  g.exit = () => { const [x, y] = town.doors[g.where].out; g.where = 'town'; Object.assign(me, { x, y, up: false }); g.path = []; g.goal = null; };
  g.take = (k) => { if (g.bag.length >= RULE.carry || !g.shelf.includes(k)) return false; g.shelf.splice(g.shelf.indexOf(k), 1); g.bag.push(k); return true; };
  g.back = (k) => { if (!g.bag.includes(k)) return false; g.bag.splice(g.bag.indexOf(k), 1); g.shelf.push(k); return true; };
  /** 渡す。合っていれば true。ちがえば少し時間が過ぎる */
  g.give = (k, c) => {
    g.met.add(c); if (!g.bag.includes(k)) return false; if (owner[k] === c) { g.bag.splice(g.bag.indexOf(k), 1); g.done.push({ item: k, char: c, at: g.clock }); if (g.done.length === g.items.length) g.over = 'all'; return true; }
    g.wrong++; for (let h = 0; h < RULE.lost - 1e-6 && !g.over; h += RULE.lost / 60) pass(RULE.lost / 60 * town.life.seconds / (town.life.to - town.life.from), of(c).p); return false;
  };
  /** 向かい合う */
  g.face = (c) => { const p = g.seen().find((q) => q.char === c); if (!p) return; me.dir = Math.sign(p.x - me.x) || me.dir; p.dir = -me.dir; me.up = p.up = false; };
  /** 話した人が、ほかの人を1人教えてくれる。まだ知らない寄り道のうわさか、いまの居場所 */
  g.tip = (c) => { const L = people.map((p) => p.char).filter((k) => k !== c), rumor = L.filter((k) => !g.known[k]), fresh = L.filter((k) => !g.met.has(k)); g.met.add(c); if (rumor.length && rnd() < 0.5) { const k = pick(rumor); g.learn(k, 'heard'); return { char: k, habit: habits[k].stop }; } const k = pick(fresh.length ? fresh : L); return { char: k, ...g.whereIs(k) }; };
  /** よろず屋の店主が教えてくれる3人の居場所。まだ届いていない持ち主を先に */
  g.watch = () => { const need = g.items.filter((k) => !g.done.some((d) => d.item === k)).map((k) => owner[k]), L = mix(chars).sort((a, b) => need.includes(b) - need.includes(a)); return [...L.slice(0, 2), L.at(-1)].sort().map((k) => ({ char: k, ...g.whereIs(k) })); };
  g.any = pick;

  function pass(dt, held = null) {
    const was = life.clock; life.step(dt, held); if (life.clock < was) { g.clock = town.life.to; g.over ??= 'close'; } else g.clock = life.clock;
    if (g.where === 'town') for (const q of life.all) if (g.known[q.p.char] !== 'saw' && q.at === habits[q.p.char].stop && !q.path.length && dist(me, [q.p.x, q.p.y]) < RULE.sight) g.learn(q.p.char, 'saw');
  }
  /** 進める。dir は [横, 縦]（キー）。着いて用があれば、その用を返す */
  g.tick = (dt, dir = [0, 0]) => {
    if (g.over) return null; pass(dt); const m = maps[g.where], x0 = me.x, y0 = me.y; let act = null, d = RULE.speed * dt; const r = Math.hypot(...dir);
    if (r) { g.path = []; g.goal = null; const step = (a, b) => m.free(me.x + a, me.y + b) && (me.x += a, me.y += b, true), a = dir[0] / r * d, b = dir[1] / r * d; if (!step(a, b)) step(a, 0) || step(0, b); }
    else if (g.path.length) {
      // 追いかけている人が動いたら、道を引きなおす
      if (g.goal?.do === 'talk') { const p = g.seen().find((q) => q.char === g.goal.char); if (!p) { g.path = []; g.goal = null; } else if (dist(p, g.goal.at) > 14) { const goal = { ...g.goal, at: [p.x, p.y] }; g.go(p.x, p.y, goal); } }
      while (d > 0 && g.path.length) { const [tx, ty] = g.path[0], q = Math.hypot(tx - me.x, ty - me.y); if (q <= d) { me.x = tx; me.y = ty; d -= q; g.path.shift(); } else { me.x += (tx - me.x) / q * d; me.y += (ty - me.y) / q * d; d = 0; } }
      if (!g.path.length && g.goal) { act = g.goal; g.goal = null; }
    }
    // 斜めの道で角をかすったら、いちばん近い歩ける所へ寄せる
    if (!m.free(me.x, me.y)) { const s = [1, 2, 3, 4].flatMap((k) => [[k, 0], [-k, 0], [0, k], [0, -k], [k, k], [-k, k], [k, -k], [-k, -k]]).find(([a, b]) => m.free(me.x + a, me.y + b)); if (s) { me.x += s[0]; me.y += s[1]; } }
    const v = Math.hypot(me.x - x0, me.y - y0); me.moving = v > 0.05; me.walked += v; if (Math.abs(me.x - x0) > 0.05) me.dir = Math.sign(me.x - x0); if (me.moving) me.up = me.y < y0 && y0 - me.y > Math.abs(me.x - x0) * 1.1; if (act?.do === 'talk') g.face(act.char); return act;
  };
  // はじまる前に少し進めて、みんなを持ち場へ散らしておく
  for (let i = 0; i < 60; i++) life.step(0.1); g.clock = life.clock; return g;
}
/** 次の晩。4つを順に回る */
export const after = (kind, kinds = ['futsu', 'ame', 'matsuri', 'teiden']) => kinds[(kinds.indexOf(kind) + 1) % kinds.length];
/** よい順。数、早さ、まちがいの少なさ */
export const better = (a, b) => !b || a.n > b.n || (a.n === b.n && (a.at < b.at || (a.at === b.at && a.wrong < b.wrong)));
