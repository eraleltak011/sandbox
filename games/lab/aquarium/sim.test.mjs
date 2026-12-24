// node sim.test.mjs：いろいろな遊び方を機械に試させ、ルールの約束を確かめる。
import assert from 'node:assert/strict';
import { TUNE, createGame, step, homeCount, blocked, waypoint, GAPS, TANK, SOLIDS } from './js/sim.js';
if (process.env.TRY) Object.assign(TUNE, JSON.parse(process.env.TRY));
const DT = 1 / 60, goal = [466, 245];
const GAP_L = [66, 172], GAP_C = [340, 172];

function run(policy, limit = 600) {
  const g = createGame(), n = {};
  const mem = {};
  while (g.phase === 'play' && g.t < limit) {
    step(g, policy(g, mem), DT);
    for (const f of g.fish) assert(Number.isFinite(f.x + f.y) && (f.state === 'flee' || !blocked(f.x, f.y, 4)), `fish ${f.i} in wall at ${f.x},${f.y} ${f.state}`);
    for (const e of g.events) n[e.type] = (n[e.type] || 0) + 1;
    g.events.length = 0;
  }
  return { done: g.phase !== 'play', t: +g.t.toFixed(1), home: homeCount(g), strikes: n.flee || 0, strands: n.strand || 0, jelly: n.jelly || 0 };
}
// 道順どおりに、指定の速さで灯りを引いていく人。wait = はぐれた魚を待つ。
function guide({ speed, order = [0, 1, 2], wait = true, slowNearEel = null, jelly = false }) {
  return (g, m) => {
    m.p ??= { x: g.lamp.x, y: g.lamp.y };
    const i = order.find((k) => g.fish[k].state !== 'home');
    if (i === undefined) return m.p;
    const f = g.fish[i];
    if (m.i !== i || f.state === 'flee' || f.state === 'sleep') { m.i = i; m.leg = 'fetch'; }
    let to;
    if (m.leg === 'fetch') { to = [f.x, f.y]; if (f.state === 'swim') m.leg = 'lead'; }
    if (m.leg === 'lead') {
      const lit = g.jellies[[1, 0, 2][i]];
      if (jelly && !lit.lit) to = [lit.x, lit.y];
      else if (f.state === 'drop' && wait) to = [f.x, f.y];
      else to = waypoint(f.x, f.y, ...goal);
    }
    const s = (m.leg === 'fetch' ? 300 : speed) * DT, d = Math.hypot(to[0] - m.p.x, to[1] - m.p.y);
    if (wait && m.leg === 'lead' && Math.hypot(f.x - m.p.x, f.y - m.p.y) > 34 && f.state === 'swim') return m.p;
    if (d > 0) { m.p.x += (to[0] - m.p.x) / d * Math.min(s, d); m.p.y += (to[1] - m.p.y) / d * Math.min(s, d); }
    return m.p;
  };
}
// 人のマウスに近い動き：目標の少し先へ、間をおいて一気に動かす。
function hop({ jump = 90, every = 0.9, order = [0, 1, 2] }) {
  return (g, m) => {
    if (m.next && g.t < m.next) return m.p;
    m.next = g.t + every; const i = order.find((k) => g.fish[k].state !== 'home'); if (i === undefined) return m.p;
    const f = g.fish[i], L = g.lamp, near = f.state === 'swim' && Math.hypot(f.x - L.x, f.y - L.y) < L.r + 10, to = near ? waypoint(f.x, f.y, ...goal) : [f.x, f.y], from = near ? f : L;
    const d = Math.hypot(to[0] - from.x, to[1] - from.y) || 1, s = Math.min(near ? jump : 999, d);
    return (m.p = { x: from.x + (to[0] - from.x) / d * s, y: from.y + (to[1] - from.y) / d * s });
  };
}
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const R = {
  idle: run((g) => g.lamp && { x: 200, y: 92 }, 180),
  random: run((g, m) => { if (!m.n || g.t > m.n) { m.n = g.t + 0.5; m.q = { x: rnd() * 576, y: rnd() * 324 }; } return m.q; }, 180),
  straightToTank: run((g) => ({ x: goal[0], y: goal[1] }), 120),
  linger: run((g) => (g.fish[1].state === 'sleep' && g.t < 6 ? { x: 104, y: 262 } : g.t < 9 ? { x: 66, y: 190 } : { x: 66, y: 130 }), 20),
  slowest: run(guide({ speed: 22 }), 600),
  slowWide: run(guide({ speed: 35 }), 600),
  steady: run(guide({ speed: 80 }), 600),
  steadyJelly: run(guide({ speed: 80, jelly: true }), 600),
  hop60: run(hop({ jump: 60 })), hop90: run(hop({ jump: 90 })), hop130: run(hop({ jump: 130 })), hop200: run(hop({ jump: 200 })),
  fastNoWait: run(guide({ speed: 240, wait: false }), 300),
};
console.table(R);
if (!process.env.TRY) {
for (const k of ['hop60', 'hop90', 'hop130', 'hop200']) assert(R[k].done && R[k].t < 120, k + ': 手の動きが荒くても終わる');
assert.equal(R.idle.home, 0); assert.equal(R.straightToTank.home, 0); assert(!R.random.done);
assert(R.steady.done && R.steadyJelly.done, '落ち着いて導けば終わる');
assert(R.slowWide.done, 'のんびり照らす人も最後まで行ける');
assert(R.linger.strikes > 0 && R.linger.home === 0, '巣のそばに広い光で居座ると襲われる');
assert(!R.fastNoWait.done || R.fastNoWait.t > R.steady.t, '急ぐだけでは速くならない');
}
