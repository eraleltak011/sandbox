// 真夜中の水族館：ルールだけを扱う。描画・音・DOM には触れない（node でも動く）。
export const W = 576, H = 324;

export const TUNE = {
  rMax: 62, rMin: 34, rSpeed: 230, grow: 2.2, shrink: 7,
  lampAccel: 7, lampMax: 320, lampTow: 120, // lampTow: 魚を連れている間の最高速
  fishSpeed: 110, fishAccel: 5, fishR: 5,
  poolR: 36, jellyHold: 1, eelHold: 1.2, eelCool: 1.6, eelReach: 78, revive: 0.8, eelRest: 7,
};

// [x0, y0, x1, y1] 魚が通れない所。背景画の床板と柱に合わせてある。
export const SOLIDS = [
  [0, 0, 14, H], [563, 0, W, H], [0, 0, W, 34], [0, 298, W, H],
  [0, 160, 51, 184], [82, 160, 318, 184], [362, 160, W, 184],
  [169, 184, 178, H],
];
export const TANK = [376, 192, 556, 292];

// 部屋は3つ。上の階が、2つの床の穴で珊瑚の部屋と下の広間につながる。
export const GAPS = { coral: [66.5, 172], hall: [340, 172] };
const room = (x, y) => (y < 172 ? 'up' : x < 173.5 ? 'coral' : 'hall');
/** 別の部屋にいる灯りへ向かうとき、先に通る床の穴。 */
export function waypoint(x, y, tx, ty) {
  const a = room(x, y), b = room(tx, ty);
  if (a === b) return [tx, ty];
  const via = a === 'up' ? b : a, [gx] = GAPS[via], down = a === 'up';
  if (Math.abs(x - gx) > 8) return [gx, down ? 150 : 194];
  return [gx, down ? 200 : 144];
}

/** 魚が次に通る床の穴。灯りが別の部屋なら灯りへ、同じ部屋なら大水槽へ向かう。いらなければ null。 */
export function route(f, L) {
  const a = room(f.x, f.y), b = room(L.x, L.y), to = a === b ? 'hall' : b;
  return a === to ? null : { x: GAPS[a === 'up' ? to : a][0], down: a === 'up', apart: a !== b };
}

export const LAYOUT = {
  lamp: [200, 92],
  fish: [
    { kind: 'clown', home: [142, 122] },
    { kind: 'tang', home: [104, 262] },
    { kind: 'ray', home: [486, 126] },
  ],
  eels: [[35, 122], [301, 231]],
  jellies: [[146, 220], [214, 116], [430, 122]],
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const inside = (x, y, r, [x0, y0, x1, y1]) => x + r > x0 && x - r < x1 && y + r > y0 && y - r < y1;
export const blocked = (x, y, r = TUNE.fishR) => SOLIDS.some((s) => inside(x, y, r, s));

export function createGame(layout = LAYOUT) {
  return {
    t: 0, phase: 'play', bloom: 0,
    lamp: { x: layout.lamp[0], y: layout.lamp[1], vx: 0, vy: 0, r: 20 },
    fish: layout.fish.map((f, i) => ({
      i, kind: f.kind, x: f.home[0], y: f.home[1], hx: f.home[0], hy: f.home[1],
      vx: 0, vy: 0, face: 1, state: 'sleep', since: 0, seed: i * 2.1, revive: 0, ax: f.home[0], ay: f.home[1], anchored: false,
    })),
    eels: layout.eels.map(([x, y], i) => ({ i, x, y, stir: 0, state: 'sleep', since: 0, tx: x, ty: y, target: -1 })),
    jellies: layout.jellies.map(([x, y], i) => ({ i, x, y, hold: 0, lit: false, glow: 0, seen: false, near: false })),
    events: [],
  };
}

const inPool = (g, x, y, pad = 0) => g.jellies.some((j) => j.lit && dist(x, y, j.x, j.y) < TUNE.poolR * j.glow + pad);
const inTank = (x, y) => x > TANK[0] && x < TANK[2] && y > TANK[1] && y < TANK[3];
export const homeCount = (g) => g.fish.filter((f) => f.state === 'home').length;
export function wet(g, x, y, pad = 0) {
  return g.phase !== 'play' || dist(x, y, g.lamp.x, g.lamp.y) < g.lamp.r + pad || inPool(g, x, y, pad)
    || (homeCount(g) > 0 && inTank(x, y));
}

function set(o, state) { o.state = state; o.since = 0; }

function swim(f, tx, ty, speed, dt, ok = () => true) {
  const d = dist(f.x, f.y, tx, ty) || 1;
  const s = Math.min(speed, d * 3);
  const k = Math.min(1, TUNE.fishAccel * dt);
  f.vx += ((tx - f.x) / d * s - f.vx) * k;
  f.vy += ((ty - f.y) / d * s - f.vy) * k;
  const nx = f.x + f.vx * dt, ny = f.y + f.vy * dt;
  if (!blocked(nx, f.y) && ok(nx, f.y)) f.x = nx; else f.vx = 0;
  if (!blocked(f.x, ny) && ok(f.x, ny)) f.y = ny; else f.vy = 0;
  if (Math.abs(f.vx) > 6) f.face = Math.sign(f.vx);
}

/** pointer: 行きたい場所 {x, y}。dt は秒。 */
export function step(g, pointer, dt) {
  g.t += dt;
  const T = TUNE, L = g.lamp, emit = (type, o = {}) => g.events.push({ type, ...o });

  const px = clamp(pointer.x, 16, W - 16), py = clamp(pointer.y, 36, H - 28);
  let wx = (px - L.x) * T.lampAccel, wy = (py - L.y) * T.lampAccel;
  // 魚を連れている灯りは水を抱えて重くなる。普通の手の速さで置き去りにしないため。
  const towing = g.fish.some((f) => f.state === 'swim' && dist(f.x, f.y, L.x, L.y) < L.r + 14);
  const ws = Math.hypot(wx, wy), top = towing ? T.lampTow : T.lampMax;
  if (ws > top) { wx *= top / ws; wy *= top / ws; }
  const k = Math.min(1, 14 * dt);
  L.vx += (wx - L.vx) * k; L.vy += (wy - L.vy) * k;
  L.x += L.vx * dt; L.y += L.vy * dt;
  const want = T.rMax + (T.rMin - T.rMax) * clamp(Math.hypot(L.vx, L.vy) / T.rSpeed, 0, 1);
  L.r += (want - L.r) * Math.min(1, (want > L.r ? T.grow : T.shrink) * dt);

  if (g.phase !== 'play') {
    g.bloom += dt; // 終わった後も進める。クジラの回遊がこの時計で動く。
    if (g.phase === 'bloom' && g.bloom > 13) { g.phase = 'done'; emit('done'); }
  }

  for (const f of g.fish) {
    f.since += dt;
    const isWet = wet(g, f.x, f.y, 2);
    if (f.state === 'sleep' && dist(f.x, f.y, L.x, L.y) < L.r - 4) { set(f, 'swim'); emit('wake', { x: f.x, y: f.y, i: f.i }); }
    else if (f.state === 'swim') {
      if (!isWet) { set(f, 'drop'); f.vx = f.vy = 0; emit('strand', { x: f.x, y: f.y, i: f.i }); }
      else {
        // 灯りのそばを漂う。光の外の水たまりにいる間は、光が触れるまでその場で待つ。
        const near = dist(f.x, f.y, L.x, L.y) < L.r + 14;
        const a = g.t * 1.1 + f.seed, o = Math.min(16, L.r * 0.35);
        const [wx2, wy2] = waypoint(f.x, f.y, L.x, L.y), direct = wx2 === L.x && wy2 === L.y;
        // 魚は自分からは水の外へ出ない（光のほうが離れたときだけ取り残される）。
        const ok = (x, y) => wet(g, x, y, -2) || !wet(g, f.x, f.y, -2);
        if (near && direct) swim(f, L.x + Math.cos(a) * o, L.y + Math.sin(a * 1.3) * o * 0.7, T.fishSpeed, dt, ok);
        else if (near) swim(f, wx2, wy2, T.fishSpeed, dt, ok);
        else swim(f, f.x + Math.cos(a) * 6, f.y + Math.sin(a) * 4, 12, dt);
        const pool = g.jellies.find((j) => j.lit && dist(f.x, f.y, j.x, j.y) < T.poolR);
        if (pool) { f.ax = pool.x; f.ay = pool.y; f.anchored = true; }
        if (inTank(f.x, f.y)) { set(f, 'home'); emit('home', { x: f.x, y: f.y, i: f.i, n: homeCount(g) }); }
      }
    } else if (f.state === 'drop') {
      f.revive = clamp(f.revive + (isWet ? dt : -dt * 0.5), 0, T.revive);
      if (f.revive >= T.revive) { f.revive = 0; set(f, 'swim'); emit('rejoin', { x: f.x, y: f.y, i: f.i }); }
    } else if (f.state === 'flee') {
      const d = dist(f.x, f.y, f.ax, f.ay), s = Math.min(d, 190 * dt);
      if (d < 3) { f.x = f.ax; f.y = f.ay; f.vx = f.vy = 0; set(f, f.anchored ? 'swim' : 'sleep'); } else { f.x += (f.ax - f.x) / d * s; f.y += (f.ay - f.y) / d * s; f.face = Math.sign(f.ax - f.x) || 1; }
    } else if (f.state === 'home') {
      const a = g.t * 0.5 + f.seed, free = g.phase !== 'play';
      const cx = (TANK[0] + TANK[2]) / 2, cy = (TANK[1] + TANK[3]) / 2;
      swim(f, free ? L.x + Math.cos(a * 2) * 34 : cx + Math.cos(a) * 66, free ? L.y + Math.sin(a * 2.3) * 22 : cy + Math.sin(a * 1.7) * 28, free ? 110 : 36, dt);
    }
  }

  for (const j of g.jellies) {
    if (j.lit) { j.glow = Math.min(1, j.glow + dt * 1.5); j.seen = j.near = false; continue; }
    const seen = dist(j.x, j.y, L.x, L.y) < L.r;
    const escorted = seen && g.fish.some((f) => f.state === 'swim' && dist(f.x, f.y, j.x, j.y) < L.r + 10);
    j.seen = seen; j.near = escorted;
    j.hold = clamp(j.hold + (escorted ? dt : -dt), 0, T.jellyHold);
    if (j.hold >= T.jellyHold) { j.lit = true; emit('jelly', { x: j.x, y: j.y, i: j.i }); }
  }

  for (const e of g.eels) {
    e.since += dt;
    if (g.phase !== 'play') { e.state = 'sleep'; e.stir = Math.max(0, e.stir - dt); continue; }
    if (e.state === 'sleep') {
      const lit = dist(e.x, e.y, L.x, L.y) < L.r && !inPool(g, e.x, e.y);
      const before = e.stir;
      e.stir = clamp(e.stir + (lit ? dt / T.eelHold : -dt / T.eelCool), 0, 1);
      if (before < 0.12 && e.stir >= 0.12 && lit) emit('stir', { x: e.x, y: e.y, i: e.i });
      if (e.stir >= 1) {
        const prey = g.fish.filter((f) => f.state === 'swim' && !inPool(g, f.x, f.y) && dist(f.x, f.y, e.x, e.y) < T.eelReach)
          .sort((a, b) => dist(a.x, a.y, e.x, e.y) - dist(b.x, b.y, e.x, e.y))[0];
        e.target = prey ? prey.i : -1;
        e.tx = prey ? prey.x : L.x; e.ty = prey ? prey.y : L.y;
        set(e, 'lunge'); emit('lunge', { x: e.x, y: e.y, i: e.i, hit: !!prey });
        if (prey) { set(prey, 'flee'); emit('flee', { x: prey.x, y: prey.y, i: prey.i }); }
      }
    } else if (e.state === 'lunge' && e.since > 0.7) set(e, 'rest');
    else if (e.state === 'rest') { e.stir = 0; if (e.since > T.eelRest) { e.stir = 0; set(e, 'sleep'); } }
  }

  if (g.phase === 'play' && g.fish.every((f) => f.state === 'home' && f.since > 1.4)) { g.phase = 'bloom'; emit('bloom'); }
  return g;
}
