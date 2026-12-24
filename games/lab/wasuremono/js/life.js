// 町の暮らし: 住人が時刻とおなかの具合で行き先を選び、歩いて行って過ごす。DOM には触らない（ブラウザと life.test.mjs の両方で使う）
// 決め方: 行き先ごとに「行きたさ」を 0〜1 の条件の掛け算で出し、いちばん高い所へ行く。今の用事には少し足して、迷って行ったり来たりしないようにする
const fit = (v) => Math.max(0, Math.min(1, v));
/** なめらかな境目。mid を超えると急に高くなる */
export const urge = (v, mid = 0.55, k = 10) => 1 / (1 + Math.exp(-k * (fit(v) - mid)));
/** 条件が多いほど点が下がるのを補う。0 は 0 のまま（「ぜったい行かない」が効く） */
const blend = (L) => { const p = L.reduce((a, b) => a * b, 1); return p + (1 - p) * (1 - 1 / L.length) * p; };

export const RULE = { speed: 30, stay: 12, keep: 0.12, think: 1, hungry: 0.11, tired: 0.1, lonely: 0.15, ease: 1.6, same: 0.3 };

/** 書きもれを文で返す。map は walkable() の結果に spots と start を足したもの */
export function lifeErrors(life, map) {
  const e = [], go = map.reach(...map.start), who = new Set(map.spots.map((q) => q.char));
  for (const [id, s] of Object.entries(life.stops)) { if (!s.seats?.length) e.push(`行き先「${id}」に立つ所（seats）がない`); for (const q of s.seats ?? []) if (!map.free(...q) || !go(...q)) e.push(`行き先「${id}」の ${q} へ歩いて行けない`); }
  for (const [c, p] of Object.entries(life.people)) { if (!who.has(c)) e.push(`${c} は spots にいない`); for (const w of p.work) if (!life.stops[w]) e.push(`${c} の仕事場「${w}」がない`); }
  for (const c of who) if (!life.people[c]) e.push(`${c} の暮らし（people）がない`);
  for (const k of ['eat', 'rest', 'chat']) if (!Object.values(life.stops).some((s) => s.for === k)) e.push(`「${k}」の行き先が1つもない`);
  return e;
}

/** people は { char, x, y, dir, moving, walked } を持つ物の一覧。その場で書き換える */
/** tonight は { habits: { 人: { stop, hours: [[始め, 終わり]] } }, off: [閉めた行き先], speed }。寄り道と行事は、おなかや疲れより先にする */
export function live(life, map, people, seed = 7, tonight = {}) {
  let n = seed, clock = life.from, all = people.map((p) => ({ p, my: life.people[p.char] })).filter((q) => q.my); const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647, stops = Object.entries(life.stops).filter(([id]) => !tonight.off?.includes(id)), within = (H) => H.some(([a, b]) => clock >= a && clock < b), span = life.to - life.from;
  for (const q of all) Object.assign(q, { hunger: rnd() * 0.5, fatigue: rnd() * 0.4, alone: rnd() * 0.5, at: null, seat: -1, path: [], left: rnd() * 6 });
  const taken = (id, i, me) => all.some((q) => q !== me && q.at === id && q.seat === i), room = (id, me) => life.stops[id].seats.findIndex((_, i) => !taken(id, i, me)), here = (q) => q.at && !q.path.length;
  const working = (q) => clock >= q.my.hours[0] && clock < q.my.hours[1];
  function want(q, id, s) {
    if (room(id, q) < 0) return 0; const h = tonight.habits?.[q.p.char];
    if (s.for === 'habit') return h?.stop === id && within(h.hours) ? 0.95 : 0; if (s.for === 'event') return within(s.hours) ? 0.8 : 0;
    const mates = all.filter((o) => o !== q && o.at === id).length;
    const job = q.my.work.includes(id), v = job ? 0.62 * blend([working(q) ? 1 : 0, 1 - 0.5 * q.fatigue]) - (q.at === id && q.my.work.length > 1 ? RULE.same : 0) : s.for === 'eat' ? blend([urge(q.hunger)]) : s.for === 'rest' ? 0.95 * blend([urge(q.fatigue, 0.6)]) : s.for === 'chat' ? 0.9 * blend([urge(q.alone, 0.5), mates ? 1 : 0.7]) : 0;
    return v + (q.at === id ? RULE.keep : 0);
  }
  function choose(q) {
    const [id] = stops.reduce((a, [id, s]) => { const v = want(q, id, s) + rnd() * 0.03; return v > a[1] ? [id, v] : a; }, [null, 0.12]); if (!id) { q.left = RULE.think; return; }
    if (id !== q.at) { const seat = room(id, q), path = map.route(q.p.x, q.p.y, ...life.stops[id].seats[seat]); if (!path.length) { q.left = RULE.think; return; } Object.assign(q, { at: id, seat, path }); } q.left = RULE.stay * (0.8 + rnd() * 0.6);
  }
  function arrive(q) { q.p.up = false; const s = life.stops[q.at], mate = all.find((o) => o !== q && o.at === q.at && here(o)); if (s.for === 'chat' && mate) { q.p.dir = Math.sign(mate.p.x - q.p.x) || 1; mate.p.dir = -q.p.dir; } else q.p.dir = s.face ?? q.p.dir; }
  return {
    get clock() { return clock; }, get all() { return all; },
    /** いま何をしているか */
    doing: (p) => { const q = all.find((o) => o.p === p); if (!q?.at) return ''; const s = life.stops[q.at]; return q.path.length ? `${s.name}へ行くところ` : q.my.work.includes(q.at) ? q.my.does : s.does; },
    /** 向かい合って話している人 */
    chatting: (p) => { const q = all.find((o) => o.p === p); return !!q && here(q) && life.stops[q.at].for === 'chat' && all.some((o) => o !== q && o.at === q.at && here(o)); },
    /** held は、呼び止められている人。その場で待つ */
    step(dt, held = null) {
      const h = dt * span / life.seconds; clock += h; if (clock >= life.to) clock -= span;
      for (const q of all) {
        const s = q.at && here(q) ? life.stops[q.at] : null, p = q.p, up = (k, r, ease) => { q[k] = fit(q[k] + (ease ? -RULE.ease : r) * h); };
        up('hunger', RULE.hungry, s?.for === 'eat'); up('fatigue', RULE.tired, s?.for === 'rest'); up('alone', RULE.lonely, s?.for === 'chat' && all.some((o) => o !== q && o.at === q.at && here(o)));
        p.moving = false; if (p === held) continue;
        if (q.path.length) {
          let d = (tonight.speed ?? RULE.speed) * dt; const x0 = p.x, y0 = p.y; while (d > 0 && q.path.length) { const [tx, ty] = q.path[0], r = Math.hypot(tx - p.x, ty - p.y); if (r <= d) { p.x = tx; p.y = ty; d -= r; q.path.shift(); } else { p.x += (tx - p.x) / r * d; p.y += (ty - p.y) / r * d; d = 0; } }
          if (Math.abs(p.x - x0) > 0.05) p.dir = Math.sign(p.x - x0); p.up = p.y < y0 && y0 - p.y > Math.abs(p.x - x0) * 1.1; p.walked += Math.hypot(p.x - x0, p.y - y0); p.moving = true; if (!q.path.length) { p.moving = false; arrive(q); }
        } else if ((q.left -= dt) <= 0) choose(q);
      }
    },
  };
}
/** 18.5 → 18:30。24時をまたいだら 0 時から数える */
export const time = (h) => `${Math.floor(h) % 24}:${String(Math.floor(h % 1 * 6) * 10).padStart(2, '0')}`;
