import { W, H, TANK, TUNE, createGame, step, homeCount, route } from './sim.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { createHints } from './hints.js';
import { DIR, chord, dirKey } from './input.js';

const $ = (id) => document.getElementById(id), body = document.body;
const view = $('view'), stage = $('stage'), hint = $('hint'), map = $('map').getContext('2d');
const base = new URL('../assets/', import.meta.url).href;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const audio = createAudio(base + 'sfx/');
let g = createGame(), render, scale = 2, cam = 0, viewW = W, offY = 0, last = 0, started = 0, strikes = 0, apart = 0, peek = 0;
const point = { sx: null, sy: null, x: 200, y: 92, touch: false }, keys = new Set();
const screen = (s) => { body.dataset.screen = s; view.tabIndex = s === 'play' || s === 'look' ? 0 : -1; };
// 文を「、」「。」で区切り、折り返しが語の途中に来ないようにする。
const phrases = (el, text) => el.replaceChildren(...text.split(/(?<=[、。])/).map((t) => Object.assign(document.createElement('span'), { textContent: t })));
try { if (localStorage.getItem('aquarium.mute') === '1') { audio.mute(true); $('mute').setAttribute('aria-pressed', 'true'); $('mute').textContent = '音 なし'; } } catch { /* 保存できない環境でも遊べる */ }

// 1ドットを画面の整数ピクセルにそろえて拡大する。上下6ドットまでは切れてよい。それでも2割より小さくなるなら端数で拡大する。
// 縦長の画面では高さを優先し、横は光を追って動かす。
function fit() {
  const d = devicePixelRatio || 1, vw = innerWidth * d, vh = innerHeight * d;
  const most = (h) => Math.min(vh / h, vw / (innerWidth < innerHeight ? 216 : W)), n = Math.floor(most(H - 12));
  scale = (n >= most(H) * 0.8 ? n : most(H)) / d; viewW = Math.min(W, innerWidth / scale); offY = Math.round((innerHeight - H * scale) * (viewW < W ? 0.36 : 0.5) * d) / d;
  view.style.width = W * scale + 'px'; view.style.height = H * scale + 'px'; body.classList.toggle('cropped', viewW < W - 40);
  body.classList.toggle('short', offY + (H - 26) * scale > innerHeight - 230); // 下に地図の場所がなければ上へ移す
}
function place(dt) {
  const slack = viewW * 0.16, mid = cam + viewW / 2, over = g.lamp.x - mid;
  if (viewW < W) { const want = cam + (Math.abs(over) > slack ? over - Math.sign(over) * slack : 0); cam += (want - cam) * Math.min(1, 6 * dt); cam = Math.max(0, Math.min(W - viewW, cam)); } else cam = 0;
  const d = devicePixelRatio || 1, left = viewW < W ? -cam * scale : (innerWidth - W * scale) / 2;
  view.style.transform = `translate(${Math.round(left * d) / d}px,${offY}px)`;
  if (point.sx !== null) { point.x = (point.sx - Math.round(left * d) / d) / scale; point.y = (point.sy - offY - (point.touch ? 56 : 0)) / scale; }
}
function steer(dt) {
  if (!keys.size) return;
  point.sx = null; let x = 0, y = 0; for (const k of keys) { x += DIR[k][0]; y += DIR[k][1]; }
  const m = Math.hypot(x, y) || 1, v = 120 * dt; point.x = Math.max(16, Math.min(W - 16, point.x + x / m * v)); point.y = Math.max(36, Math.min(H - 28, point.y + y / m * v));
}

const hints = createHints((h) => { if (h) phrases(hint, h.text); hint.className = !h ? '' : h.level > 0 ? 'on warn' : 'on'; }), { say } = hints;
const awake = () => g.fish.some((f) => f.state !== 'sleep'), lit = () => g.jellies.filter((j) => j.lit).length;
const sayFloor = () => say('floor', '魚は床を通れない。矢印の出ている穴まで、光で連れていこう。', 7);
// 出来事では拾えない様子を見て案内する。
function guide(dt) {
  apart = g.fish.some((f) => { const r = f.state === 'swim' && route(f, g.lamp); return r && r.apart && Math.abs(f.x - r.x) > 30 && Math.hypot(f.x - g.lamp.x, f.y - g.lamp.y) < g.lamp.r + 14; }) ? apart + dt : 0;
  if (apart > 0.6) sayFloor();
  peek = g.jellies.some((j) => j.seen) ? peek + dt : 0;
  if (peek > 0.4 && (hints.told.has('find') || awake())) say('peek', 'クラゲは、魚を連れて照らすと灯る。', 5, { level: -1, still: () => !lit() });
  if (hints.idle && started > 3) say('find', '暗がりで光るしずくを照らすと、魚が目を覚ます。', 9, { still: () => !awake() });
}
function react(e) {
  render.react(e);
  if (e.type === 'wake') { audio.play('fish_wake', e.x); say('lead', '魚は光についてくる。大水槽は右下、金の点線が目印。', 8, { still: () => !homeCount(g) }); }
  if (e.type === 'rejoin') audio.play('fish_wake', e.x);
  if (e.type === 'strand') { audio.play('fish_strand', e.x); if (route(e, g.lamp)?.apart) sayFloor(); say('strand', '置いてきた魚はしずくになって待つ。もう一度照らして。', 6, { still: () => g.fish.some((f) => f.state === 'drop') }); }
  if (e.type === 'jelly') { audio.play('jelly_on', e.x); say('jelly', '魚を連れてきたので、クラゲが灯った。この水の中なら、魚は安全。', 6); }
  if (e.type === 'stir') { audio.play('eel_stir', e.x); say('eel', 'ウツボが起きかけている。光をどけるか、さっと通り抜けて。', 7, { level: 1, still: () => g.eels.some((x) => x.stir > 0 && x.state === 'sleep') }); }
  if (e.type === 'lunge') audio.play('eel_lunge', e.x);
  if (e.type === 'flee') { strikes++; say('rest', '魚が逃げた。ウツボはしばらく眠るので、今のうちに。', 6, { level: 2 }); }
  if (e.type === 'home') { audio.play('home', e.x); $('n').textContent = e.n; if (e.n < 3) say('home' + e.n, e.n === 1 ? 'おかえり。あと2匹。' : 'おかえり。あと1匹。', 4, { still: () => homeCount(g) === e.n }); }
  if (e.type === 'bloom') { audio.play('bloom'); hints.clear(); }
  if (e.type === 'done') { const s = Math.round(started); phrases($('result'), `${Math.floor(s / 60)}分${s % 60}秒で3匹が帰った。ともしたクラゲ灯は${lit()}つ、ウツボに追われたのは${strikes}回。`); $('end').hidden = false; screen('end'); $('replay').focus({ preventScroll: true }); }
}
function drawMap() {
  if (!body.classList.contains('cropped')) return;
  const dot = (x, y, c, r = 2) => { map.fillStyle = c; map.fillRect(Math.round(x / 4) - r, Math.round(y / 4) - r, r * 2, r * 2); };
  map.imageSmoothingEnabled = true; map.drawImage(view, 0, 0, 144, 81);
  map.strokeStyle = '#ffce6e'; map.strokeRect(TANK[0] / 4 + .5, TANK[1] / 4 + .5, (TANK[2] - TANK[0]) / 4, (TANK[3] - TANK[1]) / 4);
  for (const f of g.fish) if (f.state !== 'home') dot(f.x, f.y, '#d6f8ff');
  map.strokeStyle = '#e6eef2'; map.strokeRect(cam / 4 + .5, .5, viewW / 4 - 1, 80);
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0) * (window.aq?.slow ?? 1); last = now;
  const s = body.dataset.screen;
  if (s === 'title') { point.x = 300 + Math.cos(now / 2600) * 190; point.y = 170 + Math.sin(now / 1700) * 74; g.lamp.x += (point.x - g.lamp.x) * dt * 2; g.lamp.y += (point.y - g.lamp.y) * dt * 2; g.lamp.r += (66 - g.lamp.r) * dt; g.t += dt; place(dt); }
  else {
    steer(dt); place(dt);
    // 計算は 1/60 秒刻み。画面の更新が遅い端末でも結果は変わらない。
    for (let left = dt; left > 1e-6; left -= 1 / 60) step(g, point, Math.min(left, 1 / 60));
    if (g.phase === 'play' && s === 'play') started += dt;
    for (const e of g.events.splice(0)) react(e);
    hints.tick(dt); if (s === 'play' && g.phase === 'play') guide(dt);
  }
  audio.mix(g.phase !== 'play' ? 1 : Math.min(1, (g.lamp.r - 28) / 50 + lit() * 0.08));
  render.draw(g, dt, { calm: calm.matches }); drawMap(); requestAnimationFrame(frame);
}
function begin() {
  g = createGame(); started = 0; strikes = 0; apart = peek = 0; hints.reset(); point.sx = null; point.x = 200; point.y = 92; $('n').textContent = '0'; $('end').hidden = true;
  screen('play'); audio.start(); view.focus({ preventScroll: true }); say('move', 'ランプを動かす。止まると光が広がり、急ぐと縮む。', 6);
}

const aim = (e) => { point.sx = e.clientX; point.sy = e.clientY; point.touch = e.pointerType === 'touch'; };
stage.addEventListener('pointerdown', (e) => { if (body.dataset.screen === 'title') return; aim(e); try { stage.setPointerCapture(e.pointerId); } catch { /* 合成イベント */ } });
stage.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch' || e.buttons) aim(e); });
for (const t of ['pointerup', 'pointercancel']) stage.addEventListener(t, (e) => { if (e.pointerType === 'touch') { point.x = g.lamp.x; point.y = g.lamp.y; point.sx = null; } });
addEventListener('keydown', (e) => { if (chord(e)) { keys.clear(); return; } const k = dirKey(e); if (k && !['title', 'end'].includes(body.dataset.screen)) { if (!keys.size && point.sx !== null) { point.x = g.lamp.x; point.y = g.lamp.y; } keys.add(k); e.preventDefault(); } });
addEventListener('keyup', (e) => keys.delete(dirKey(e)));
addEventListener('blur', () => keys.clear());
addEventListener('resize', fit);
document.addEventListener('visibilitychange', () => { audio.pause(document.hidden); last = performance.now(); });
$('start').onclick = begin; $('replay').onclick = begin; $('again').onclick = begin;
$('look').onclick = () => { $('end').hidden = true; screen('look'); view.focus({ preventScroll: true }); };
$('mute').onclick = () => { const m = $('mute').getAttribute('aria-pressed') !== 'true'; $('mute').setAttribute('aria-pressed', String(m)); $('mute').textContent = m ? '音 なし' : '音 あり'; audio.mute(m); try { localStorage.setItem('aquarium.mute', m ? '1' : '0'); } catch { /* 保存できなくてもよい */ } };

// 題字：端末の文字を小さく描いて2値化し、ドット絵として拡大する。
function logo() {
  const c = $('logo'), x = c.getContext('2d', { willReadFrequently: true }), font = 'bold 20px "Hiragino Sans","Yu Gothic",sans-serif', text = '真夜中の水族館';
  x.font = font; const w = Math.ceil(x.measureText(text).width) + 4; c.width = w; c.height = 28; x.font = font; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(text, 2, 14);
  const d = x.getImageData(0, 0, w, 28), src = d.data.slice();
  for (let i = 0; i < w * 28; i++) { const on = src[i * 4 + 3] > 120, up = i >= w && src[(i - w) * 4 + 3] > 120, y = i / w | 0; const p = on ? (y < 12 ? [214, 248, 255] : y < 18 ? [124, 222, 220] : [255, 206, 110]) : up ? [40, 60, 92] : null; d.data.set(p ? [...p, 255] : [0, 0, 0, 0], i * 4); }
  x.putImageData(d, 0, 0); c.style.width = w * (innerWidth < 480 ? 2 : 3) + 'px';
}

fit();
try {
  logo(); render = await createRenderer(view, base); screen('title'); $('start').disabled = false; $('start').textContent = 'ランプをつける'; requestAnimationFrame(frame);
  if (new URLSearchParams(location.search).has('debug')) window.aq = { get g() { return g; }, point, audio, get cam() { return cam; }, get scale() { return scale; }, TUNE };
} catch (e) { console.error(e); $('start').textContent = '読み込めませんでした'; }
