// 遊びの決まりだけ。画面も音も知らないので、機械に遊ばせて調べられる。
import { X_MIN, X_MAX, MOUTH, R_MIN, R_MAX, HOMES } from './town.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const SPEED = 62, CHARGE = 1.7, RING = 210, EAT = 3.4, STEP = 64, SLOT = 30, ANGRY = 3;
// 夜ごとの住人。sleep: はじめから寝ている。[id, 腹がへる時刻, 待ってくれる秒数]
export const NIGHTS = [
  { name: '一日め', start: 300, sleep: ['akago'], hungry: [['kasa', 0, 60], ['toki', 5, 60], ['hiroi', 16, 60]] },
  { name: '二日め', start: 330, sleep: ['akago', 'inkyo'], hungry: [['iwa', 0, 44], ['kama', 3, 48], ['sensui', 10, 48], ['towa', 16, 46], ['nagi', 24, 46], ['kasa', 34, 46]] },
  { name: '三日め', start: 200, sleep: ['akago', 'inkyo'], hungry: [['toki', 0, 44], ['hiroi', 2, 52], ['kage', 8, 50], ['kama', 16, 50], ['towa', 18, 54], ['iwa', 30, 50], ['nagi', 34, 54], ['kasa', 42, 54], ['sensui', 50, 54]] },
];
export function create(n) {
  const N = NIGHTS[n], homes = HOMES.map((h) => {
    const q = N.hungry.find((v) => v[0] === h.id);
    return { ...h, state: q ? 'awake' : 'sleep', at: q?.[1], wait: q?.[2], t: 0, fed: false, away: !q && !N.sleep.includes(h.id) };
  });
  // away: その夜は留守。暗いが、起こす相手もいない
  for (const h of homes) if (h.away) h.state = 'away';
  return { night: n, clock: 0, time: 0, over: null, quiet: 0, cart: { x: N.start, v: 0, dir: 1, roll: 0 }, hold: null, ring: null, homes, guests: [], bowls: 0, want: N.hungry.length, missed: 0, angry: 0, blows: 0, best: 0, events: [] };
}
export const radius = (hold) => { const k = hold / CHARGE % 2; return R_MIN + (R_MAX - R_MIN) * (k > 1 ? 2 - k : k); };   // 吹き込みすぎると、また小さくなる
export const distance = (s, h, x = s.cart.x) => Math.hypot(h.x - x, h.y - MOUTH);
export const within = (s, r, x = s.cart.x) => s.homes.filter((h) => distance(s, h, x) <= r);
export const busy = (s) => s.guests.some((g) => g.state !== 'back');
export const canBlow = (s) => !s.over && !s.ring;
const say = (s, type, more) => s.events.push({ type, ...more });

/** input: { move: -1〜1, blow: 押しているか } */
export function step(s, input, dt) {
  s.time += dt;
  if (s.over) return s;
  const c = s.cart, stuck = busy(s), waiting = s.homes.some((h) => h.state === 'hungry');
  s.clock += dt * (waiting || stuck || s.ring ? 1 : 2.5);      // だれも待っていない間は、夜が早く進む
  // 屋台。重いので、すぐには動き出さず、すぐには止まらない
  const go = stuck || s.hold !== null ? 0 : clamp(input.move || 0, -1, 1);
  c.v += clamp(go * SPEED - c.v, -190 * dt, 190 * dt);
  if (go) c.dir = go > 0 ? 1 : -1;
  const x = clamp(c.x + c.v * dt, X_MIN, X_MAX); if (x === X_MIN || x === X_MAX) c.v = 0;
  c.roll += Math.abs(x - c.x); c.x = x;
  // 笛。押す間だけ息をため、離すと鳴る
  if (input.blow && canBlow(s)) s.hold = s.hold === null ? 0 : s.hold + dt;
  else if (s.hold !== null) {
    s.ring = { x: c.x, y: MOUTH, r: 0, max: radius(s.hold), hit: [], called: 0 }; s.hold = null; s.blows++;
    say(s, 'blow', { r: s.ring.max });
  }
  if (s.ring) {
    const g = s.ring; g.r += RING * dt;
    for (const h of s.homes) if (!g.hit.includes(h.id) && distance(s, h, g.x) <= Math.min(g.r, g.max)) { g.hit.push(h.id); hear(s, h, g); }
    if (g.r > g.max + 60) { s.best = Math.max(s.best, g.called); say(s, 'fade', { called: g.called }); s.ring = null; }
  }
  for (const h of s.homes) {
    h.t += dt;
    if (h.state === 'awake' && s.clock >= h.at) { h.state = 'hungry'; h.t = 0; say(s, 'hungry', { id: h.id }); }
    else if (h.state === 'hungry' && h.t >= h.wait) { h.state = 'sleep'; h.t = 0; s.missed++; say(s, 'miss', { id: h.id }); }
    else if (h.state === 'home' && h.t > 3) { h.state = 'sleep'; h.t = 0; say(s, 'sleep', { id: h.id }); }
    else if (h.state === 'woken' && h.t > 5) { h.state = 'sleep'; h.t = 0; }
  }
  for (const g of s.guests) guest(s, g, dt);
  s.guests = s.guests.filter((g) => !g.gone);
  if (s.angry >= ANGRY && !s.ring) finish(s, 'shut');
  else if (!s.ring && !s.guests.length && !s.homes.some((h) => ['awake', 'hungry', 'home', 'woken'].includes(h.state))) { s.quiet += dt; if (s.quiet > 1.6) finish(s, 'dawn'); }
  return s;
}
function finish(s, how) { s.over = how; s.hold = null; say(s, 'over', { how }); }
function hear(s, h, ring) {
  if (h.state === 'hungry') { h.state = 'out'; h.t = 0; ring.called++; const n = s.guests.filter((g) => g.state !== 'back').length; s.guests.push({ id: h.id, x: h.door, state: 'dress', t: -0.35 - (h.up || 0) * 0.45, slot: n, dir: 1, walk: 0 }); say(s, 'call', { id: h.id, n: ring.called }); }
  else if (h.state === 'sleep') { h.state = 'woken'; h.t = 0; s.angry++; say(s, 'wake', { id: h.id }); }
  else if (h.state === 'awake') say(s, 'later', { id: h.id });
}
/** 客の立つ所。屋台の左に並ぶ。町の左はしでは、狸の右に並ぶ */
export function slotX(s, n) { const c = s.cart, left = c.x - 98 - 2 * SLOT > 4; return left ? { x: c.x - 98 - n * SLOT, dir: 1 } : { x: c.x + 46 + n * SLOT, dir: -1 }; }
function guest(s, g, dt) {
  const h = s.homes.find((v) => v.id === g.id); g.t += dt;
  const walk = (to) => { const d = to - g.x, m = STEP * dt; g.walk += Math.min(Math.abs(d), m); if (Math.abs(d) <= m) { g.x = to; return true; } g.dir = d > 0 ? 1 : -1; g.x += g.dir * m; return false; };
  if (g.state === 'dress') { if (g.t >= 0) { g.state = 'come'; say(s, 'door', { id: g.id }); } }
  else if (g.state === 'come') { const p = slotX(s, g.slot); if (walk(p.x)) { g.state = 'eat'; g.t = 0; g.dir = p.dir; say(s, 'serve', { id: g.id }); } }
  else if (g.state === 'eat') { if (g.t >= EAT) { g.state = 'back'; h.fed = true; s.bowls++; say(s, 'fed', { id: g.id }); } }
  else if (walk(h.door)) { g.gone = true; h.state = 'home'; h.t = 0; }
}
