import { create, step, radius, busy, NIGHTS, ANGRY } from './sim.js'; import { createAssets, colors, frame, render, camera } from './render.js'; import { createAudio } from './audio.js'; import { LINES, TIPS } from './lines.js'; import { homeOf, GROUND, R_MIN, R_MAX } from './town.js';
const $ = (id) => document.getElementById(id), body = document.body, cv = $('view'), g = cv.getContext('2d', { alpha: false }), sound = createAudio(), calmQ = matchMedia('(prefers-reduced-motion:reduce)');
let A, F, img, out, pal, scale = 1, cam = { x: 0, y: 0 }, s = create(2), n = 0, dawn = 0, last = 0, acc = 0, creak = 0, tipT = 0, labels = [];
const KEY = 'yonaki.v1', save = (() => { try { return { open: 0, best: [], ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return { open: 0, best: [] }; } })(), store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* 残せなくても遊べる */ } };
const seen = new Set(), keys = new Set(); let drag = null, blowing = false;

async function image(src) { const i = new Image(); i.src = new URL('../assets/' + src, import.meta.url); await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); return { w: c.width, h: c.height, rgba: x.getImageData(0, 0, c.width, c.height).data }; }
function resize() {
  const r = $('stage').getBoundingClientRect(), dpr = devicePixelRatio || 1, dw = Math.round(r.width * dpr), dh = Math.round(r.height * dpr); if (!dw || !dh) return;
  // 縦画面は横に270ドット、横画面は三階の窓まで縦に250ドットを目安に、1ドットの大きさを決める
  const want = r.width < r.height ? dw / 270 : Math.min(dh / 250, dw / 300); let k = Math.max(1, Math.floor(want)); if (k < want * .72) k = Math.floor(want * 4) / 4;
  scale = k / dpr; const vw = Math.ceil(dw / k), vh = Math.ceil(dh / k); cv.width = vw; cv.height = vh; cv.style.width = vw * scale + 'px'; cv.style.height = vh * scale + 'px';
  F = frame(vw, vh); img = g.createImageData(vw, vh); out = new Uint32Array(img.data.buffer); cam = camera(s, vw, vh);
}
const screen = (v) => { body.dataset.screen = v; };
function tip(text, hold = 7) { $('tip').textContent = text; tipT = hold; }
const once = (id, hold) => { if (!seen.has(id)) { seen.add(id); tip(TIPS[id], hold); } };
function label(id, text, x, y, life, mad) { for (const l of labels) if (l.id === id) { l.el.remove(); l.dead = true; } const el = document.createElement('span'); el.textContent = text; if (mad) el.className = 'mad'; $('over').append(el); labels.push({ id, el, x, y, life }); }
function hud() { $('bowls').textContent = s.bowls; $('want').textContent = ` / ${s.want}`; $('mad').setAttribute('aria-label', `起こした回数 ${s.angry}。${ANGRY}回で店じまい`); [...$('mad').children].forEach((e, i) => e.classList.toggle('on', i < s.angry)); }
function open(k) { n = k; s = create(k); dawn = 0; pal = colors(A, 0); keys.clear(); drag = null; blowing = false; labels.forEach((l) => l.el.remove()); labels = []; $('end').hidden = true; screen('play'); resize(); hud(); if (k) tip(TIPS.night[k], 12); else tip(TIPS.move, 60); sound.start(); cv.focus({ preventScroll: true }); }
function react(e) {
  const h = e.id && homeOf(e.id), guest = s.guests.find((q) => q.id === e.id);
  if (e.type === 'blow') { sound.breath(null); sound.flute((e.r - R_MIN) / (R_MAX - R_MIN)); }
  if (e.type === 'call') { sound.play('call'); label(e.id, 'はーい', h.x, h.win[1] - 4, 1.2); }
  if (e.type === 'door') sound.play('door');
  if (e.type === 'serve') { sound.play('serve'); setTimeout(() => sound.play('slurp'), 900); }
  if (e.type === 'fed') { sound.play('fed'); const text = LINES[e.id]?.[n]; if (text) label(e.id, text, guest.x, GROUND - 34, 3.6); hud(); }
  if (e.type === 'sleep') { sound.play('sleep'); if (n === 0) once('sleep', 9); }
  if (e.type === 'miss') { sound.play('miss'); once('miss', 9); }
  if (e.type === 'wake') { sound.play(e.id === 'akago' ? 'baby' : 'wake'); label(e.id, h.cry ?? '寝てるんだよ', h.x, h.win[1] - 14, 2.4, true); once('wake', 9); hud(); }
  if (e.type === 'over') finish(e.how);
}
function finish(how) {
  const all = s.bowls === s.want, clean = all && !s.angry, old = save.best[n]; if (!old || s.bowls - s.angry > old[0] - old[1]) save.best[n] = [s.bowls, s.angry]; if (how === 'dawn') save.open = Math.max(save.open, Math.min(n + 1, NIGHTS.length - 1)); store();
  s.off = how === 'shut'; sound.breath(null); if (how === 'dawn') sound.play('end'); $('tip').textContent = '';
  $('how').textContent = how === 'shut' ? '今夜は店じまい' : clean ? '町じゅう、ぐっすり' : `${NIGHTS[n].name}の夜が明けた`;
  $('result').textContent = `${s.want}人のうち、${s.bowls}人にそばが届いた。${s.angry ? `起こしたのは${s.angry}回。` : 'だれも起こさなかった。'}`;
  $('note').textContent = how === 'shut' ? '寝ている人から離れると、輪を大きくしても届かない。' : n === 2 ? (clean ? '三晩の商いは、これでおしまい。' : '呼ぶ順番を変えると、全員に届く。') : s.best > 1 ? `一声で${s.best}人を呼んだ。` : '';
  $('next').textContent = how === 'shut' ? 'もう一度' : n < 2 ? '次の夜へ' : 'はじめの夜から'; $('again').hidden = how === 'shut'; setTimeout(() => { if (s.over) { screen('end'); $('end').hidden = false; $('next').focus({ preventScroll: true }); } }, how === 'shut' ? 900 : 2200);
}
function move() { let m = (keys.has('ArrowRight') || keys.has('KeyD') || keys.has('right') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') || keys.has('left') ? 1 : 0); if (!m && drag !== null) { const d = drag - s.cart.x; if (Math.abs(d) > 6) m = Math.max(-1, Math.min(1, d / 24)); } return m; }
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; const play = body.dataset.screen === 'play';
  acc += dt; while (acc >= 1 / 60) { acc -= 1 / 60; const x = s.cart.x; if (play) step(s, { move: move(), blow: blowing }, 1 / 60); else s.time += 1 / 60; creak += Math.abs(s.cart.x - x); if (creak > 13) { creak = 0; sound.play('creak'); } for (const e of s.events) react(e); s.events.length = 0; }
  if (play && !s.over) { if (s.hold !== null) sound.breath((radius(s.hold) - R_MIN) / (R_MAX - R_MIN)); else sound.breath(null); if (n === 0 && !seen.has('blow') && Math.abs(s.cart.x - NIGHTS[0].start) > 24) once('blow', 30); $('keys').classList.toggle('wait', busy(s)); if (tipT > 0 && (tipT -= dt) <= 0) $('tip').textContent = ''; }
  if (s.over === 'dawn' && dawn < 1) { dawn = Math.min(1, dawn + dt / 5); pal = colors(A, dawn); }
  const c = camera(s, F.vw, F.vh); cam.fx = (cam.fx ?? c.x) + (c.x - (cam.fx ?? c.x)) * Math.min(1, dt * 5); cam.x = Math.round(cam.fx); cam.y = c.y;
  render(F, A, s, cam, s.time, { dawn, calm: calmQ.matches }); for (let i = 0; i < out.length; i++) out[i] = pal[F.px[i]]; g.putImageData(img, 0, 0);
  const W = innerWidth; labels = labels.filter((l) => { if (l.dead) return false; if ((l.life -= dt) <= 0) { l.el.remove(); return false; } const w = l.el.offsetWidth, x = (l.x - cam.x) * scale, y = (l.y - cam.y) * scale; l.el.style.transform = `translate(${Math.round(Math.max(8, Math.min(W - w - 8, x - w / 2)))}px,${Math.round(Math.max(60, y - l.el.offsetHeight - 6))}px)`; return true; });
}
// ---- 操作 ----
const press = (el, on, off) => { el.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add('on'); on(); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, () => { if (el.classList.contains('on')) { el.classList.remove('on'); off(); } }); el.addEventListener('contextmenu', (e) => e.preventDefault()); };
press($('left'), () => keys.add('left'), () => keys.delete('left')); press($('right'), () => keys.add('right'), () => keys.delete('right')); press($('blow'), () => { blowing = true; }, () => { blowing = false; });
const town = (e) => (e.clientX - $('stage').getBoundingClientRect().left) / scale + cam.x;
$('stage').addEventListener('pointerdown', (e) => { if (body.dataset.screen !== 'play' || e.button) return; $('stage').setPointerCapture(e.pointerId); drag = town(e); }); $('stage').addEventListener('pointermove', (e) => { if (drag !== null) drag = town(e); }); for (const t of ['pointerup', 'pointercancel']) $('stage').addEventListener(t, () => { drag = null; });
addEventListener('keydown', (e) => { if (body.dataset.screen !== 'play' || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('#bar')) return; if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat) { blowing = true; $('blow').classList.add('on'); } } else if (/^(Arrow(Left|Right)|Key[AD])$/.test(e.code)) { e.preventDefault(); keys.add(e.code); } });
addEventListener('keyup', (e) => { keys.delete(e.code); if ((e.code === 'Space' || e.code === 'Enter') && blowing) { e.preventDefault(); blowing = false; $('blow').classList.remove('on'); } });
addEventListener('blur', () => { keys.clear(); drag = null; blowing = false; $('blow').classList.remove('on'); });
document.addEventListener('visibilitychange', () => sound.pause(document.hidden)); addEventListener('resize', () => A && resize());
$('mute').addEventListener('click', () => { const m = $('mute').getAttribute('aria-pressed') !== 'true'; $('mute').setAttribute('aria-pressed', m); $('mute').textContent = m ? '音 なし' : '音 あり'; sound.mute(m); });
$('start').addEventListener('click', () => open(0)); $('again').addEventListener('click', () => open(n)); $('next').addEventListener('click', () => open(s.over === 'shut' ? n : (n + 1) % NIGHTS.length));

try {
  const [town, cart, people, info] = await Promise.all([image('town.png'), image('cart.png'), image('people.png'), fetch(new URL('../assets/people.json', import.meta.url)).then((r) => { if (!r.ok) throw Error(r.status); return r.json(); })]);
  A = createAssets({ town, cart, people, info }); pal = colors(A, 0); resize(); screen('title'); $('start').disabled = false; $('start').textContent = '屋台を引く';
  if (save.open) { $('nights').hidden = false; NIGHTS.slice(0, save.open + 1).forEach((v, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'b'; b.textContent = v.name; b.addEventListener('click', () => open(i)); $('nights').append(b); }); }
  requestAnimationFrame(loop);
} catch (e) { console.error(e); $('start').textContent = '読み込めませんでした'; tip('通信を確認して、もう一度開いてください。', 1e9); }
