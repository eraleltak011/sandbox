// 夜ふけのスケート。雨やどりレコードの主人公で、裏通りを滑る。1ボタン(跳ぶ)だけで遊ぶ。
import { sheet, Screen, makeLuts, toRgba, retry } from './gfx.js?v=1';
const A = new URL('../assets/', import.meta.url).href, VER = '?v=1', $ = (id) => document.getElementById(id);
const json = (f) => retry(async () => (await fetch(A + f + VER)).json());
const VW = 384, VH = 216, GY = 200, SX = 92;          // 画面の大きさ、地面の行、主人公の画面上の位置
const [pal, SK, PR] = await Promise.all([json('palette.json'), json('skater.json'), json('props.json')]);
const [town, far, skater, props] = await Promise.all(['town', 'far', 'skater', 'props'].map((n) => sheet(A + n + '.png' + VER)));
const idx = (name, k) => 1 + 5 * pal.names.indexOf(name) + k, lut = toRgba(makeLuts(pal).none);
const wear = Uint8Array.from({ length: 256 }, (_, i) => i); for (const [slot, col] of Object.entries({ c_top: 'must', c_in: 'tee', c_bot: 'denim', c_shoe: 'cream' })) for (let k = 0; k < 5; k++) wear[idx(slot, k)] = idx(col, k);
const scr = new Screen($('view')); scr.size(VW, VH);
const bh = (f) => 100 - SK.board[f][1];                 // そのコマで、板が絵の中で浮いている高さ
const RIDE = ['rail', 'curb', 'bench'], SMALL = ['cone', 'bags', 'crate', 'sign'];

// ---- 音(その場で作る。読みこむ音はない) ----
let ac, master, rollG, grindG, muted = localStorage.getItem('skate.mute') === '1';
function noise(sec) { const b = ac.createBuffer(1, ac.sampleRate * sec, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
function audio() {
  if (ac) return ac.resume(); ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(ac.destination);
  const loop = (type, f, q) => { const n = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noise(2); n.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; n.connect(fl).connect(g).connect(master); n.start(); return g; };
  rollG = loop('lowpass', 420, 0.7); grindG = loop('bandpass', 2600, 3);
}
function hit(f, sec, vol, type = 'bandpass') { if (!ac) return; const n = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; n.buffer = noise(sec); fl.type = type; fl.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + sec); n.connect(fl).connect(g).connect(master); n.start(); }
function tone(f, at, sec, vol) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + sec); o.connect(g).connect(master); o.start(t); o.stop(t + sec); }
const sfx = { pop: () => { hit(900, 0.06, 0.7); hit(180, 0.09, 0.5, 'lowpass'); }, land: () => { hit(240, 0.12, 0.8, 'lowpass'); hit(1400, 0.05, 0.25); }, clack: () => hit(3200, 0.05, 0.5), get: () => { tone(880, 0, 0.12, 0.16); tone(1320, 0.07, 0.2, 0.16); }, splash: () => hit(1800, 0.25, 0.3, 'highpass'), bail: () => { hit(160, 0.3, 1, 'lowpass'); hit(700, 0.18, 0.5); }, cat: () => { tone(700, 0, 0.1, 0.1); tone(520, 0.08, 0.18, 0.1); } };
function setMute(m) { muted = m; localStorage.setItem('skate.mute', m ? '1' : '0'); $('mute').textContent = m ? '音 なし' : '音 あり'; $('mute').setAttribute('aria-pressed', m); if (ac) master.gain.setTargetAtTime(m ? 0 : 0.8, ac.currentTime, 0.03); }
$('mute').onclick = () => setMute(!muted); setMute(muted);

// ---- 遊びの状態 ----
let G, held = false, buffer = 0, best = JSON.parse(localStorage.getItem('skate.best') ?? '{"score":0,"dist":0}');
const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[(Math.random() * a.length) | 0];
function reset() {
  G = { cam: 0, v: 0, t: 0, mode: 'ride', h: 0, vy: 0, clip: 'idle', ct: 0, pushT: 0.2, landT: 0, on: null, obs: [], recs: [], fx: [], nextX: 520, score: 0, got: 0, grindPts: 0, over: 0, air: false, started: false };
}
const wx = () => G.cam + SX;                            // 主人公の、世界での位置
function add(type, x) { const p = PR[type]; const o = { type, x, w: p.w, hgt: p.oy, top: p.top ?? 0 }; G.obs.push(o); return o; }
function rec(x, h) { G.recs.push({ x, h, k: Math.random() < 0.5 ? 'record' : 'record2' }); }
/** 先の道を足す。はじめは小さい物をひとつずつ、進むほど組み合わせる */
function grow() {
  while (G.nextX < G.cam + VW + 300) {
    const lv = Math.min(1, G.cam / 9000), x = G.nextX, r = Math.random(); let len = 0;
    if (r < 0.3) { const o = add(pick(RIDE), x); len = o.w; for (let i = 14; i < o.w - 6; i += 22) rec(x + i, o.top + 16); }
    else if (r < 0.42) { len = 90; for (let i = 0; i < 5; i++) rec(x + i * 22, 14 + Math.sin(i / 4 * Math.PI) * 26); }
    else if (r < 0.52) { len = add('puddle', x).w; }
    else if (r < 0.6 && lv > 0.15) { len = add('cat', x).w; rec(x + 4, 34); }
    else if (r < 0.75 && lv > 0.3) { const a = add(pick(SMALL), x); const b = add(pick(RIDE), x + a.w + rnd(130, 170)); len = b.x + b.w - x; rec(b.x + b.w / 2, b.top + 16); }
    else if (r < 0.85 && lv > 0.5) { const a = add(pick(SMALL), x); len = a.w + 6 + add(pick(SMALL), x + a.w + 6).w; rec(x + len / 2, 40); }
    else { const o = add(pick(SMALL), x); len = o.w; if (Math.random() < 0.5) rec(x + o.w / 2, o.hgt + 18); }
    const sp = 150 + (G.v || 150) * rnd(0.75, 1.5 - lv * 0.5); G.nextX = x + len + sp;
  }
  G.obs = G.obs.filter((o) => o.x + o.w > G.cam - 60); G.recs = G.recs.filter((o) => o.x > G.cam - 30 && !o.got);
}
function pop(text, sx = SX, sy = GY - 90 - G.h) { const s = document.createElement('span'); s.textContent = text; const k = view.k; s.style.left = view.x + sx * k + 'px'; s.style.top = view.y + Math.max(24, sy) * k + 'px'; $('pops').append(s); setTimeout(() => s.remove(), 950); }
function gain(n, text) { G.score += n; pop(`${text} +${n}`); }
function setClip(c) { if (G.clip !== c) { G.clip = c; G.ct = 0; } }
function jump() { G.vy = 228; G.mode = 'air'; G.air = true; G.on = null; G.ollie = true; G.cleared = 0; setClip('ollie'); sfx.pop(); buffer = 0; }
function bail() { if (G.mode === 'bail') return; G.mode = 'bail'; setClip('bail'); G.vy = 0; sfx.bail(); G.shake = 0.25; }
function landOn(o) {
  G.h = o ? o.top : 0; G.vy = 0; G.on = o; G.mode = o ? 'grind' : 'ride'; G.landT = 0.2; setClip(o ? 'grind' : 'land');
  if (o) { sfx.clack(); G.grindPts = 0; } else { sfx.land(); if (G.ollie && G.cleared) gain(50 * G.cleared, G.cleared > 1 ? 'まとめて とびこえ' : 'とびこえ'); }
  G.ollie = false; if (buffer > 0) jump();
}
function step(dt) {
  G.t += dt; if (buffer > 0) buffer -= dt; if (G.shake > 0) G.shake -= dt;
  if (G.mode === 'bail') { G.v = Math.max(0, G.v - 420 * dt); G.h = Math.max(0, G.h - 200 * dt); G.ct += dt; G.over += dt; if (G.over > 1.5 && !G.done) finish(); }
  else {
    const goal = 150 + Math.min(1, G.cam / 12000) * 120; G.v += (goal - G.v) * Math.min(1, dt * (G.v < goal ? 1.4 : 0.6));
    if (G.mode === 'ride') {
      G.ct += dt; G.pushT -= dt; if (G.landT > 0) G.landT -= dt;
      if (G.clip === 'land' && G.landT <= 0) setClip('cruise');
      if (G.clip !== 'land' && G.pushT <= 0) { setClip('push'); G.pushT = rnd(2.6, 3.6); }
      if (G.clip === 'push' && G.ct * 12 >= 8) setClip('cruise');
      if (G.clip === 'idle') setClip('push');
    } else if (G.mode === 'air') {
      G.ct += dt; const prev = G.h; G.vy -= (held && G.vy > 0 ? 560 : 1000) * dt; G.h += G.vy * dt;
      if (G.h <= 0 && G.vy <= 0) landOn(null);
      G.prevH = prev;
    } else if (G.mode === 'grind') {
      G.ct += dt; const o = G.on, n = G.v * dt * 0.5; G.grindPts += n; G.score += n;
      if (Math.random() < dt * 40) G.fx.push({ x: wx() + rnd(-10, 10), y: GY - o.top - 2, vx: -rnd(20, 90), vy: -rnd(10, 70), t: 0.3, c: idx('lamp', 3 + (Math.random() * 2 | 0)) });
      if (wx() - 4 > o.x + o.w) { gain(Math.round(G.grindPts / 10) * 10 + 100, 'すべりきった'); G.mode = 'air'; G.on = null; G.vy = 0; setClip('ollie'); G.ct = 0.3; }
    }
  }
  G.cam += G.v * dt;
  if (G.mode !== 'bail') {
    const X = wx();
    for (const o of G.obs) {
      if (o.gone || o === G.on) continue;
      if (o.top) {                                       // 乗れる物: 上から下りれば乗る。横からぶつかれば転ぶ
        if (X + 7 > o.x && X - 7 < o.x + o.w) { if (G.mode === 'air' && G.vy <= 0 && G.h <= o.top && G.h > o.top - 7) { landOn(o); break; } if (G.h < o.top - 6 && X + 7 < o.x + 12) { bail(); break; } if (G.h < o.top - 6 && G.mode === 'air' && G.vy < 0) { bail(); break; } }
      } else if (X + 5 > o.x + 2 && X - 5 < o.x + o.w - 2) {
        if (o.type === 'puddle') { if (G.h < 1 && !o.hit) { o.hit = true; G.v *= 0.6; sfx.splash(); for (let i = 0; i < 14; i++) G.fx.push({ x: X + rnd(-8, 12), y: GY, vx: rnd(-60, 80), vy: -rnd(40, 130), t: 0.45, c: idx('rainco', 3) }); pop('ばしゃ'); } }
        else if (G.h < o.hgt - 4) { if (o.type === 'cat') { o.gone = true; o.run = 0.01; sfx.cat(); pop('ごめん'); G.v *= 0.75; } else { bail(); break; } }
        else if (!o.over) { o.over = true; G.cleared = (G.cleared ?? 0) + 1; }
      }
    }
    for (const r of G.recs) if (!r.got && Math.abs(r.x - X) < 12 && Math.abs(r.h - (G.h + 22)) < 26) { r.got = true; G.got++; G.score += 30; sfx.get(); pop('レコード', SX + 8, GY - r.h - 6); }
  }
  for (const f of G.fx) { f.t -= dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 420 * dt; } G.fx = G.fx.filter((f) => f.t > 0);
  for (const o of G.obs) if (o.run) o.run += dt;
  grow();
  if (ac) { const on = G.mode === 'ride' && G.v > 20 ? 0.16 * Math.min(1, G.v / 200) : 0; rollG.gain.setTargetAtTime(on, ac.currentTime, 0.04); grindG.gain.setTargetAtTime(G.mode === 'grind' ? 0.22 : 0, ac.currentTime, 0.02); }
}
/** いまのコマ */
function frame() {
  const [s, n] = SK.clips[G.clip]; let i = 0;
  if (G.clip === 'ollie') { const up = G.vy > 0; i = up ? Math.min(3, Math.floor((1 - G.vy / 228) * 4)) : Math.min(7, 4 + Math.floor(-G.vy / 228 * 3.2)); if (!G.ollie) i = Math.max(i, 5); }
  else if (G.clip === 'bail') i = Math.min(n - 1, Math.floor(G.ct * 10));
  else if (G.clip === 'land') i = Math.min(n - 1, Math.floor((0.2 - G.landT) / 0.2 * n));
  else if (G.clip === 'push') i = Math.min(n - 1, Math.floor(G.ct * 12));
  else i = Math.floor(G.ct * (G.clip === 'grind' ? 8 : 5)) % n;
  return s + i;
}
function draw() {
  const night = idx('night', 0), cam = Math.floor(G.cam), sh = G.shake > 0 ? Math.round(Math.sin(G.t * 90) * 2) : 0; scr.f.fill(night);
  const wrap = (im, off, y) => { off = ((off % im.w) + im.w) % im.w; scr.blit(im, off, 0, Math.min(VW, im.w - off), im.h, 0, y); if (im.w - off < VW) scr.blit(im, 0, 0, VW - (im.w - off), im.h, im.w - off, y); };
  wrap(far, Math.floor(G.cam * 0.12), 0); wrap(town, cam, sh);
  for (const o of G.obs) { const p = PR[o.type]; let x = o.x - cam, y = GY - p.oy + sh; if (o.run) { x += o.run * 260; y -= Math.abs(Math.sin(o.run * 14)) * 8; } if (x > VW || x + p.w < 0) continue;
    if (!o.run) scr.blit(props, p.x, p.y, p.w, p.h, x, GY + (p.h - p.oy) + sh, { mirror: true, dither: true, up: -2 });
    scr.blit(props, p.x, p.y, p.w, p.h, x, y, { flip: !!o.run }); }
  for (const r of G.recs) { if (r.got) continue; const p = PR[r.k], x = r.x - cam - p.w / 2, y = GY - r.h - p.h / 2 + Math.sin(G.t * 4 + r.x * 0.05) * 2 + sh; scr.blit(props, p.x, p.y, p.w, p.h, x, y); }
  const f = frame(), fx = (f % SK.cols) * SK.cw, fy = Math.floor(f / SK.cols) * SK.ch, lift = G.h - (G.clip === 'ollie' ? bh(f) : 0), x0 = SX - SK.ox, base = G.on ? G.on.top : 0;
  const sw = Math.max(5, 13 - (G.h - base) / 5); for (let dy = 0; dy < 3; dy++) for (let dx = -sw + dy; dx <= sw - dy; dx++) scr.up(SX + 2 + dx, GY - base + 1 + dy + sh, -1);   // 足もとの影
  if (!base) scr.blit(skater, fx, fy, SK.cw, SK.ch, x0, GY + 1 + lift - (SK.ch - 1 - SK.oy) + sh, { mirror: true, dither: true, up: -2, map: wear });                                   // 濡れた路面への映り
  scr.blit(skater, fx, fy, SK.cw, SK.ch, x0, GY - SK.oy - lift + sh, { map: wear });
  for (const p of G.fx) scr.px(p.x - cam, p.y + sh, p.c);
  scr.show(lut);
}
function hud() { $('dist').textContent = Math.floor(G.cam / 24) + ' m'; $('recs').textContent = 'レコード ' + G.got; $('score').textContent = Math.floor(G.score + G.cam / 24); }
function finish() {
  G.done = true; const dist = Math.floor(G.cam / 24), score = Math.floor(G.score + dist), top = score > best.score;
  if (top) best = { score, dist }; localStorage.setItem('skate.best', JSON.stringify(best));
  $('finhead').textContent = top && score > 0 ? '転んだ。でも、いちばん遠くまで来た' : '転んだ'; $('fdist').textContent = dist + ' m'; $('frecs').textContent = G.got + ' 枚'; $('fscore').textContent = score; $('fbest').textContent = best.score;
  $('sr').textContent = `転んだ。${dist}メートル、${score}点。`; document.body.dataset.screen = 'fin'; $('again').focus();
}
function start() { audio(); reset(); G.started = true; document.body.dataset.screen = 'run'; $('view').focus(); $('sr').textContent = '滑りだした。'; }

// ---- 入力 ----
function press() { if (document.body.dataset.screen !== 'run') return; held = true; if (G.mode === 'ride' || G.mode === 'grind') { if (G.mode === 'grind') gain(Math.round(G.grindPts / 10) * 10 + 40, 'とびおり'); jump(); } else buffer = 0.13; }
function release() { held = false; }
addEventListener('keydown', (e) => { if (e.repeat) return; if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyZ') { if (document.body.dataset.screen === 'run') { e.preventDefault(); press(); } } if (e.code === 'KeyM') setMute(!muted); });
addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyZ') release(); });
$('stage').addEventListener('pointerdown', (e) => { if (document.body.dataset.screen === 'run') { e.preventDefault(); press(); } }); addEventListener('pointerup', release); addEventListener('pointercancel', release);
$('start').onclick = start; $('again').onclick = start;

// ---- 画面の大きさ ----
const view = { k: 1, x: 0, y: 0 };
function fit() { const w = innerWidth, h = innerHeight, k = Math.min(Math.max(w / VW, Math.min(w / 300, h / VH * 0.6)), h / VH), kk = k >= 2 ? Math.floor(k) : k; view.k = kk; view.x = Math.max(Math.round((w - VW * kk) / 2), Math.min(0, w - VW * kk) * 0 ); view.y = Math.round((h - VH * kk) / 2); const c = $('view'); c.style.width = VW * kk + 'px'; c.style.height = VH * kk + 'px'; c.style.left = view.x + 'px'; c.style.top = view.y + 'px'; const hd = $('hud'); hd.style.left = view.x + 12 + 'px'; hd.style.right = Math.max(12, w - view.x - VW * kk + 12) + 'px'; hd.style.top = Math.max(view.y + 8, 64) + 'px'; }
addEventListener('resize', fit); fit();

reset(); $('best').textContent = best.score ? `これまでの最高 ${best.score} 点(${best.dist} m)` : ''; document.body.dataset.screen = 'title'; $('start').focus();
let last = performance.now(), acc = 0;
function loop(now) {
  acc += Math.min(0.1, (now - last) / 1000); last = now; const run = document.body.dataset.screen === 'run';
  while (acc >= 1 / 120) { if (run) step(1 / 120); else { G.t += 1 / 120; if (!G.started) G.ct += 1 / 120; } acc -= 1 / 120; }
  draw(); if (run) hud(); requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
addEventListener('visibilitychange', () => { last = performance.now(); if (ac) (document.hidden ? ac.suspend() : ac.resume()); });
window.skate = { get G() { return G; }, press, release, start };
