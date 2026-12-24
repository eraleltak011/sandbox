// 遊びの決まりだけ。画面も音も知らないので、機械に遊ばせて調べられる。
import { X_MIN, X_MAX, MOUTH, R_MIN, R_MAX, HOMES } from './town.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const SPEED = 62, CHARGE = 1.7, RING = 210, EAT = 3.4, STEP = 64, SLOT = 30, ANGRY = 3;
// 夜ごとの表。1つの夜に、新しいことは1つだけ足す
//   hungry: [id, 腹がへる時刻, 待ってくれる秒数]   sleep: はじめから寝ている人   par: 笛の回数の目標
//   wind: [時刻, 右へ流れるドット数]  strings: 糸電話でつながる二人  noise: 笛をかき消す音（鳴る間は、寝ている人が起きない）
export const NIGHTS = [
  { name: '一日め', sub: '屋台を引く', start: 300, par: 3, sleep: ['akago'], hungry: [['kasa', 0, 60], ['toki', 5, 60], ['hiroi', 16, 60]] },
  { name: '二日め', sub: '高い窓', start: 330, par: 5, sleep: ['akago', 'inkyo'], hungry: [['iwa', 0, 44], ['kama', 3, 48], ['sensui', 10, 48], ['towa', 16, 46], ['nagi', 24, 46], ['kasa', 34, 46]] },
  { name: '三日め', sub: '風の夜', start: 330, par: 5, wind: [[0, 84], [36, -84]], sleep: ['akago', 'kasa'], hungry: [['sensui', 0, 54], ['kage', 4, 44], ['towa', 10, 50], ['toki', 28, 46], ['iwa', 32, 48], ['kama', 38, 48]] },
  { name: '四日め', sub: '糸電話', start: 420, par: 4, strings: [['toki', 'kama'], ['kage', 'iwa']], sleep: ['akago', 'inkyo'], hungry: [['kage', 0, 56], ['nagi', 4, 56], ['iwa', 12, 56], ['toki', 18, 56], ['kama', 30, 52], ['hiroi', 34, 56]] },
  { name: '五日め', sub: '夜汽車', start: 300, par: 5, noise: { kind: 'train', at: [18, 42, 66, 90, 114], len: 7 }, sleep: ['akago', 'inkyo', 'hiroi', 'kasa'], hungry: [['sensui', 0, 50], ['towa', 4, 48], ['kage', 9, 56], ['nagi', 24, 50], ['toki', 30, 50], ['iwa', 34, 54], ['kama', 40, 54]] },
  { name: '大みそか', sub: '除夜の鐘', snow: true, start: 200, par: 6, strings: [['toki', 'kama']], noise: { kind: 'bell', at: [14, 34, 54, 74, 94, 114, 134, 154], len: 5 }, sleep: ['akago'], hungry: [['kasa', 0, 40], ['nagi', 2, 44], ['toki', 8, 50], ['sensui', 12, 46], ['kage', 20, 50], ['kama', 24, 50], ['towa', 34, 50], ['iwa', 40, 52], ['hiroi', 46, 50], ['inkyo', 62, 70]] },
];
export function create(n) {
  const N = NIGHTS[n], homes = HOMES.map((h) => {
    const q = N.hungry.find((v) => v[0] === h.id);
    return { ...h, stay: h.stay && !q, state: q ? 'awake' : 'sleep', at: q?.[1], wait: q?.[2], t: 0, fed: false, away: !q && !N.sleep.includes(h.id) };
  });
  // away: その夜は留守。暗いが、起こす相手もいない
  for (const h of homes) if (h.away) h.state = 'away';
  for (const v of N.strings ?? []) { const [a, b] = v.map((id) => homes.find((h) => h.id === id)); a.pal = b; b.pal = a; }
  return { night: n, clock: 0, time: 0, over: null, quiet: 0, cart: { x: N.start, v: 0, dir: 1, roll: 0 }, hold: null, ring: null, wind: N.wind?.[0][1] ?? 0, loud: false, homes, guests: [], bowls: 0, want: N.hungry.length, missed: 0, angry: 0, blows: 0, best: 0, events: [] };
}
export const radius = (hold) => { const k = hold / CHARGE % 2; return R_MIN + (R_MAX - R_MIN) * (k > 1 ? 2 - k : k); };   // 吹き込みすぎると、また小さくなる
/** 風の夜は、音の輪が流れながら舞い上がる。半径 r のときの中心 */
export const LIFT = .9;
export const centre = (x, wind, r) => [x + wind * r / R_MAX, MOUTH - Math.abs(wind) * LIFT * r / R_MAX];
/** その窓に届くのに要る半径（風こみ、糸電話なし） */
const straight = (wind, h, x) => { const k = wind / R_MAX, l = -Math.abs(k) * LIFT, dx = h.x - x, dy = h.y - MOUTH, kd = k * dx + l * dy, q = 1 - k * k - l * l; return (Math.sqrt(kd * kd + q * (dx * dx + dy * dy)) - kd) / q; };
export const partner = (s, h) => h.pal;
/** その窓に聞こえるのに要る半径。糸電話の相手に届けば、同じ音が伝わる */
export const distance = (s, h, x = s.cart.x) => { const p = partner(s, h), d = straight(s.wind, h, x); return p ? Math.min(d, straight(s.wind, p, x)) : d; };
export const within = (s, r, x = s.cart.x) => s.homes.filter((h) => distance(s, h, x) <= r);
/** 次に大きな音が鳴るまでの秒数と、鳴っている間の残り。鳴らない夜は null */
export const noise = (s) => { const N = NIGHTS[s.night].noise; if (!N) return null; const at = N.at.find((t) => s.clock < t + N.len); return at === undefined ? null : { kind: N.kind, len: N.len, till: at - s.clock, left: s.clock >= at ? at + N.len - s.clock : 0 }; };
export const busy = (s) => s.guests.some((g) => g.state !== 'back');
export const canBlow = (s) => !s.over && !s.ring;
const say = (s, type, more) => s.events.push({ type, ...more });

/** input: { move: -1〜1, blow: 押しているか } */
export function step(s, input, dt) {
  s.time += dt;
  if (s.over) return s;
  const c = s.cart, stuck = busy(s), waiting = s.homes.some((h) => h.state === 'hungry');
  s.clock += dt * (waiting || stuck || s.ring ? 1 : 2.5);      // だれも待っていない間は、夜が早く進む
  // 風むきは、ゆっくり変わる
  const W = NIGHTS[s.night].wind; if (W) { const to = W.findLast((v) => s.clock >= v[0])[1]; if (to !== s.blow) { if (s.blow !== undefined) say(s, 'wind', { to }); s.blow = to; } s.wind += clamp(to - s.wind, -60 * dt, 60 * dt); s.drift = (s.drift ?? 0) + s.wind * dt; }
  const z = noise(s), loud = !!z?.left; if (loud !== s.loud) { s.loud = loud; if (loud) say(s, 'loud', { kind: z.kind }); } if (z && !loud && z.till < 4) { const k = Math.round(s.clock + z.till); if (s.warned !== k) { s.warned = k; say(s, 'soon', { kind: z.kind }); } }
  // 屋台。重いので、すぐには動き出さず、すぐには止まらない
  const go = stuck || s.hold !== null ? 0 : clamp(input.move || 0, -1, 1);
  c.v += clamp(go * SPEED - c.v, -190 * dt, 190 * dt);
  if (go) c.dir = go > 0 ? 1 : -1;
  const x = clamp(c.x + c.v * dt, X_MIN, X_MAX); if (x === X_MIN || x === X_MAX) c.v = 0;
  c.roll += Math.abs(x - c.x); c.x = x;
  // 笛。押す間だけ息をため、離すと鳴る
  if (input.blow && canBlow(s)) s.hold = s.hold === null ? 0 : s.hold + dt;
  else if (s.hold !== null) {
    s.ring = { x: c.x, y: MOUTH, r: 0, wind: s.wind, max: radius(s.hold), hit: [], tap: [], called: 0 }; s.hold = null; s.blows++;
    say(s, 'blow', { r: s.ring.max });
  }
  if (s.ring) {
    const g = s.ring; g.r += RING * dt;
    const reach = (h) => { if (!g.hit.includes(h.id)) { g.hit.push(h.id); hear(s, h, g); const p = partner(s, h); if (p && !g.hit.includes(p.id)) { g.tap.push([p, s.time + .3]); s.pulse = { id: h.id, t: s.time }; say(s, 'string', { id: h.id, to: p.id }); } } };
    for (const h of s.homes) if (straight(g.wind, h, g.x) <= Math.min(g.r, g.max)) reach(h);
    for (const q of g.tap) if (s.time >= q[1]) reach(q[0]);
    g.tap = g.tap.filter((q) => s.time < q[1]);
    if (g.r > g.max + 60 && !g.tap.length) { s.best = Math.max(s.best, g.called); say(s, 'fade', { called: g.called }); s.ring = null; }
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
  else if (h.state === 'sleep' && s.loud) say(s, 'masked', { id: h.id });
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
/** その夜の三つの印: 全員に届いた / だれも起こさない / 笛の回数が目標以内 */
export const marks = (s) => { const all = s.over === 'dawn' && s.bowls === s.want; return [all, s.over === 'dawn' && s.bowls > 0 && !s.angry, all && s.blows <= NIGHTS[s.night].par]; };
