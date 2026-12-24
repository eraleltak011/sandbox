import * as T from './script.js'; import * as St from './story.js'; import { Screen, sheet, retry, shift, makeLuts, toRgba, W as WORLD, H } from './gfx.js'; import { createAudio } from './audio.js'; import { effect } from './mood.js';
const $ = (id) => document.getElementById(id), body = document.body, A = new URL('../assets/', import.meta.url).href, calm = matchMedia('(prefers-reduced-motion: reduce)');
const CAST = ['clerk', 'mio', 'saeko', 'kuga'], FACES = ['clerk', 'mio', 'saeko', 'kuga', 'kuga2'], MOOD = { calm: 0, smile: 1, shut: 2, wow: 3, sad: 4, talk: 5 };
const json = (f) => retry(() => fetch(A + f).then((r) => r.json())), art = {}, clips = {};
const [pal, audio] = await Promise.all([json('palette.json'), createAudio(), ...['shop', 'city', 'jackets', 'logo', 'cat', ...CAST].map(async (n) => { art[n] = await sheet(A + n + '.png'); }), ...FACES.map(async (n) => { art['face_' + n] = await sheet(A + 'face_' + n + '.png'); }), ...['cat', ...CAST].map(async (n) => { clips[n] = await json(n + '.json'); })]).catch((e) => { $('load').textContent = '読み込めませんでした。電波のよいところで、ページを開き直してください。'; throw e; });
art.whale = 1 + pal.names.indexOf('denim') * 5;
const luts = makeLuts(pal), idx = (n, l) => 1 + pal.names.indexOf(n) * 5 + l, live = Float32Array.from(luts.none), rgba = toRgba(live), scr = new Screen($('view')), CW = 72, CH = 104;
const DECK = { x: 640, plate: [640, 119] }, HOME = { mio: [232, 184], kuga: [536, 191], saeko: [846, 192] };
let S = St.fresh(), scale = 3, viewW = 384, cam = 300, time = 0, raining = 1, spin = 0, arm = 0, neon = true, lampOn = true, busy = false, flash = 0;
const actor = (x, y) => ({ x, y, flip: false, dist: 0, clip: 'idle', t: 0, goal: null, then: null, speak: 0, bark: null });
const me = actor(480, 200), guests = {}, keys = new Set(), log = [];
globalThis.shop = { get S() { return S; }, me, guests, audio, ms: [], get cam() { return cam; }, get busy() { return busy; } };
const lineOf = (id) => T.RECORDS.find((r) => r.id === id), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

// ---- 画面の大きさ: 店の絵は整数倍。残りは下の会話欄
function fit() {
  const d = devicePixelRatio || 1, vw = innerWidth * d, vh = innerHeight * d, tall = innerHeight > innerWidth;
  const n = Math.max(1, Math.floor(tall ? Math.min(vh * 0.56 / H, vw / 172) : Math.min(vh * 0.82 / H, vw / 300)));
  scale = n / d; viewW = Math.min(WORLD, Math.ceil(innerWidth / scale)); scr.size(viewW, H); const c = $('view'); c.style.width = viewW * scale + 'px'; c.style.height = H * scale + 'px'; c.style.left = Math.max(0, (innerWidth - viewW * scale) / 2) + 'px';
  const top = tall ? Math.min(64, Math.max(0, innerHeight - H * scale - 260)) : 0; $('stage').style.top = top + 'px'; $('stage').style.height = H * scale + 'px'; const rest = innerHeight - H * scale - top; $('panel').style.minHeight = Math.max(rest, tall ? 200 : 118) + 'px'; body.classList.toggle('tall', tall);
  document.documentElement.style.setProperty('--big', 60 * Math.max(2, Math.floor(Math.min(innerWidth / (tall ? 90 : 210), innerHeight / (tall ? 270 : 130)))) + 'px'); paintLogo();
}
function paint(cv, s, sx, w, h, k, lut = rgba, flip = false) { cv.width = w; cv.height = h; cv.style.width = w * k + 'px'; cv.style.height = h * k + 'px'; const g = cv.getContext('2d'), im = g.createImageData(w, h), o = new Uint32Array(im.data.buffer); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = s.d[y * s.w + sx + (flip ? w - 1 - x : x)]; o[y * w + x] = v ? lut[v] : 0; } g.putImageData(im, 0, 0); }
const BASE = toRgba(Float32Array.from(pal.base.flatMap((h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255))));
function paintLogo() { paint($('logo'), art.logo, 0, art.logo.w, art.logo.h, Math.max(1, Math.floor(Math.min(innerWidth * 0.8, 460, innerHeight * 0.62) / art.logo.w * (devicePixelRatio || 1)) / (devicePixelRatio || 1)), BASE); }

// ---- 会話
let skip = null;
const faceKey = (who) => who === 'me' ? 'clerk' : who === 'kuga' && S.ok.kuga ? 'kuga2' : who;
function face(who, mood) { const c = $('face'); if (!who) { c.hidden = true; return; } c.hidden = false; const k = body.classList.contains('tall') ? Math.max(1, Math.floor(scale * (devicePixelRatio || 1) * 0.6)) / (devicePixelRatio || 1) : scale; paint(c, art['face_' + faceKey(who)], MOOD[mood] * 96, 96, 104, k, rgba, who === 'me'); c.style.left = who === 'me' ? 'auto' : `max(8px, calc(50% - ${Math.min(innerWidth / 2, 560)}px))`; c.style.right = who === 'me' ? `max(8px, calc(50% - ${Math.min(innerWidth / 2, 560)}px))` : 'auto'; }
function openTalk(on) { $('talk').hidden = !on; $('idle').hidden = on; $('panel').classList.toggle('on', on); if (!on) face(null); audio.duck(on); }
async function say([who, text, mood = 'calm']) {
  $('who').textContent = T.NAMES[who]; $('sr').textContent = (T.NAMES[who] ? T.NAMES[who] + '、' : '') + text; log.push([who, text]); $('picks').replaceChildren(); $('next').classList.add('wait'); $('next').hidden = false;
  const chars = [...text].map((c) => Object.assign(document.createElement('i'), { textContent: c })); $('line').replaceChildren(...chars); $('line').ariaHidden = 'true';
  const a = who === 'me' ? me : guests[who]; let n = 0, done = false, full = false; if (a) a.speak = 1;
  await new Promise((ok) => { let t0 = performance.now(), blinked = -1; skip = () => { if (!full) full = true; else { done = true; ok(); } };
    const tick = (now) => { if (done) return; const want = full || calm.matches ? chars.length : Math.min(chars.length, Math.floor((now - t0) / 1000 * 32)); while (n < want) { chars[n].style.opacity = 1; if (who && n % 3 === 0 && !/[、。……「」？！（）]/.test(chars[n].textContent)) audio.shot('voice_' + who, { gain: 0.8 }); n++; }
      const m = n < chars.length && mood !== 'shut' && mood !== 'wow' && Math.floor(now / 110) % 2 ? 'talk' : mood; if (m !== blinked) { face(who, m); blinked = m; } if (n >= chars.length) { full = true; if (a) a.speak = 0; $('next').classList.remove('wait'); } requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  skip = null; if (a) a.speak = 0; audio.shot('tap', { gain: 0.6 });
}
function pick(choices) { $('next').hidden = true; return new Promise((ok) => { $('picks').replaceChildren(...choices.map(([t, v]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', (e) => { e.stopPropagation(); audio.shot('pick'); log.push(['me', '（' + t + '）']); $('picks').replaceChildren(); ok(v); }); return b; })); if (!lastTouch) $('picks').firstChild.focus({ preventScroll: true }); }); }
async function run(it) { busy = true; keys.clear(); me.goal = null; openTalk(true); let r = it.next(); while (!r.done) { for (const l of r.value.lines) await say(l); r = it.next(r.value.choices ? await pick(r.value.choices) : undefined); } openTalk(false); busy = false; save(); hint(); $('view').focus({ preventScroll: true }); return r.value; }
const lines = (l) => run((function* () { yield { lines: l }; })());
function hint() {
  const left = St.PEOPLE.filter((p) => S.here.includes(p) && !S.met[p]).map((p) => p), last = S.phase === 'last';
  $('hint').textContent = last ? '最後の一枚を、棚から選ぶ。' : !S.played.length ? '棚まで歩いて、好きな一枚を選ぶ。' : left.length ? '新しいお客さんに話しかける。' : S.here.length ? '話を聴いて、探している曲を見つける。' : '雨の音がする。';
  const r = S.rec && lineOf(S.rec); $('now').textContent = r ? `いまの曲　${r.title}（${r.kind}）` : 'いまの曲　なし'; $('cover').hidden = !r; if (r) { paint($('cover'), art.jackets, T.RECORDS.indexOf(r) * 60, 60, 60, 1, BASE); $('cover').style.width = $('cover').style.height = ''; }
}

// ---- 歩いて、触る
const THING = [['door', 24, 34, 62, 140, 'ドア'], ['window', 98, 30, 228, 102, '窓'], ['stand', 88, 118, 20, 56, '傘立て'], ['bench', 112, 150, 200, 28, 'ベンチ'], ['neon', 340, 16, 28, 28, '看板'], ['clock', 532, 24, 22, 22, '時計'], ['cat', 698, 86, 36, 28, 'モノラル'], ['register', 564, 100, 34, 32, 'レジ'], ['amp', 688, 110, 52, 22, 'アンプ'], ['plant', 730, 124, 44, 54, '植木'], ['poster', 828, 30, 48, 70, 'ポスター'], ['sofa', 806, 118, 92, 56, 'ソファ'], ['lamp', 928, 50, 32, 128, 'ランプ'], ['speaker', 764, 84, 36, 90, 'スピーカー'], ['speaker', 900, 84, 28, 90, 'スピーカー']];
const REACH = [['crate', 344, 40, 186, 136, 'レコードを選ぶ'], ['deck', 606, 108, 74, 26, 'プレーヤー']];
function spots() {
  const o = S.here.filter((p) => guests[p]?.home).map((p) => ({ id: p, who: p, x: guests[p].x, box: [guests[p].x - 16, guests[p].y - 92, 32, 94], top: guests[p].y - (p === 'mio' && sits() ? 70 : 94), label: T.NAMES[p] + 'と話す' }));
  for (const [id, x, y, w, h, label] of REACH) o.push({ id, x: id === 'crate' ? null : DECK.x, x0: x + 12, x1: x + w - 12, box: [x, y, w, h], top: id === 'crate' ? 122 : 106, label });
  for (const [id, x, y, w, h, label] of THING) o.push({ id, thing: true, x: x + w / 2, box: [x, y, w, h], top: Math.max(30, y - 2), label }); return o;
}
const near = (s) => s.x == null ? Math.max(0, s.x0 - me.x, me.x - s.x1) : Math.abs(s.x - me.x);
function nearest() { let b = null, bd = 1e9; for (const s of spots()) { if (s.thing) continue; const d = near(s) + (!s.who ? 8 : (s.x > me.x) !== me.flip ? -50 : 0); if (near(s) < (s.who ? 54 : 30) && d < bd) { b = s; bd = d; } } if (b) return b; for (const s of spots()) if (s.thing && near(s) < 18 && near(s) < bd) { b = s; bd = near(s); } return b; }
function go(x, then) { me.goal = Math.max(40, Math.min(WORLD - 30, x)); me.then = then; }
function use(s) {
  const side = s.who ? (me.x < s.x ? -1 : 1) * (s.who === 'mio' ? 40 : 36) : 0, x = s.x == null ? Math.max(s.x0, Math.min(s.x1, me.x)) : s.x + side;
  go(x, async () => {
    if (s.who) { me.flip = me.x > s.x; guests[s.who].turn = me.x < s.x; const it = St.talk(S, s.who), was = S.ok[s.who]; focus = (me.x + s.x) / 2; await run(watch(it, s.who)); focus = null; guests[s.who].turn = null; guests[s.who].bark = null; if (!was && S.ok[s.who]) await found(); }
    else if (s.id === 'crate') openCrate(); else if (s.id === 'deck') { if (S.rec) { audio.stop(); St.play(S, null); hint(); drop(false); } else { me.face = 'up'; say1('回っていない。棚から一枚。'); } }
    else touch(s.id);
  });
}
function* watch(it, who) { let r = it.next(); while (!r.done) { const a = yield r.value; r = it.next(a); } }
let thought = null;
function say1(t) { thought = { t, until: time + 1.6 + t.length * 0.09 }; $('sr').textContent = t; }
function touch(id) {
  const l = T.THINGS[id], n = S.seen[id] ?? 0; S.seen[id] = n + 1; say1(l[n % l.length]);
  if (id === 'cat') { audio.shot(n % 4 === 3 ? 'cat' : 'purr'); } if (id === 'register') audio.shot('register'); if (id === 'door') audio.shot('bell', { gain: 0.6 }); if (id === 'neon') { neon = !neon; audio.shot('click'); } if (id === 'lamp') { lampOn = !lampOn; audio.shot('click'); }
}

// ---- レコード
let choice = 0;
function openCrate(i = choice) { busy = true; me.goal = null; me.face = 'up'; $('crate').hidden = false; show(i); $('rack').children[i].focus({ preventScroll: true }); }
function closeCrate() { $('crate').hidden = true; me.face = null; busy = false; $('view').focus({ preventScroll: true }); }
function show(i) { choice = i; const r = T.RECORDS[i]; const c = $('big'); paint(c, art.jackets, i * 60, 60, 60, 1, BASE); c.style.width = c.style.height = ''; $('kind').textContent = r.kind; $('name').textContent = r.title; $('by').textContent = r.by; $('memo').textContent = r.note; [...$('rack').children].forEach((b, j) => { b.ariaPressed = j === i; b.classList.toggle('on', T.RECORDS[j].id === S.rec); }); $('drop').textContent = S.phase === 'last' ? '最後の一枚にする' : r.id === S.rec ? 'もう一度かける' : '針を落とす'; }
$('rack').replaceChildren(...T.RECORDS.map((r, i) => { const b = document.createElement('button'), c = document.createElement('canvas'); b.type = 'button'; b.ariaLabel = r.title; paint(c, art.jackets, i * 60, 60, 60, 1, BASE); c.style.width = c.style.height = '100%'; b.append(c); b.addEventListener('click', () => { if (i !== choice) audio.shot('flip'); show(i); }); return b; }));
$('back').addEventListener('click', () => { audio.shot('flip'); closeCrate(); });
$('drop').addEventListener('click', () => { const id = T.RECORDS[choice].id; closeCrate(); busy = true; me.hold = true; go(DECK.x - 4, () => putOn(id)); });
let dropping = 0;
function drop(on) { dropping = on ? 1 : 0; }
async function putOn(id) {
  me.hold = false; me.face = 'drop'; me.t = 0; audio.play(id); await wait(700); St.play(S, id); drop(true); flash = 1; hint(); await wait(500); me.face = null; busy = false; save();
  for (const p of S.here) if (guests[p]?.home) setTimeout(() => { if (S.rec === id) guests[p].bark = { t: T.BARKS[id][p], until: time + 5.5 }; }, 900 + St.PEOPLE.indexOf(p) * 700);
  if (S.phase === 'last') return finale(id);
  if (S.played.length === 1) setTimeout(() => say1('よし。雨の音とも合う。'), 1500);
}
async function found() { if (!St.allFound(S)) return; busy = true; await wait(1400); raining = 0.35; audio.rain(0.4); S.phase = 'last'; await lines(T.SCENES.last); }
async function finale(id) {
  busy = true; await wait(2600); raining = 0; audio.rain(0); await wait(900); await lines(St.ending(S, id)); busy = true; S.phase = 'end'; try { localStorage.removeItem('amayadori'); } catch { /* 保存できない環境 */ }
  for (const p of ['kuga', 'saeko', 'mio']) { const g = guests[p]; if (!g) continue; g.y = 192; g.home = false; g.goal = 54; g.then = () => { audio.shot('bell', { gain: 0.7 }); delete guests[p]; }; await wait(900); }
  await wait(3800); $('set').replaceChildren(...S.played.map((r) => { const li = document.createElement('li'), s = document.createElement('small'); li.textContent = lineOf(r).title; s.textContent = lineOf(r).kind; li.append(s); return li; })); $('tail').textContent = `雨はやんだ。最後の一枚は「${lineOf(id).title}」。`; $('fin').hidden = false; body.dataset.screen = 'end'; $('again').focus({ preventScroll: true });
}

// ---- 客の出入り
const sits = () => { const b = audio.beat(); return !(b !== null && ['mirror', 'danchi'].includes(S.rec)); };
let doorT = 0;
function enter(p) { St.arrive(S, p); const g = (guests[p] = actor(54, 192)); g.home = false; doorT = 1.2; audio.shot('bell'); g.goal = HOME[p][0]; g.then = () => { g.home = true; g.y = HOME[p][1]; hint(); }; save(); }
function seat(p) { const g = (guests[p] = actor(...HOME[p])); g.home = true; }
let calmT = 0;
function director(dt) { if (busy || S.phase !== 'shop' || body.dataset.screen !== 'play') { calmT = 0; return; } const p = St.nextGuest(S); if (!p) { calmT = 0; return; } calmT += dt; if (calmT > (p === 'mio' ? 5 : 3)) { calmT = 0; enter(p); } }

// ---- 1コマ
function walk(a, dt, speed) {
  let d = 0; if (a === me && !busy) for (const k of keys) d += k; if (d && a === me) { a.goal = a.then = null; a.face = null; } if (!d && a.goal != null) { const l = a.goal - a.x; if (Math.abs(l) <= speed * dt + 0.5) { a.x = a.goal; a.goal = null; const f = a.then; a.then = null; f?.(); } else d = Math.sign(l); }
  a.moving = !!d; if (d) { a.flip = d < 0; const o = a.x; a.x = Math.max(40, Math.min(WORLD - 30, a.x + Math.sign(d) * speed * dt)); const s0 = Math.floor(a.dist / 23); a.dist += Math.abs(a.x - o); if (Math.floor(a.dist / 23) !== s0) audio.shot('step', { gain: a === me ? 0.8 : 0.45, pan: Math.max(-1, Math.min(1, (a.x - cam - viewW / 2) / viewW * 1.4)) }); }
}
function pose(p, a, beat) {
  const g = beat === null || S.rec === 'reizoko' ? -1 : Math.floor(beat / 2 * 8) % 8, C = clips[p], f8 = (n, sp = 3) => calm.matches ? 0 : Math.floor(time * sp + (p.length)) % n;
  if (p === 'clerk') { if (a.moving) return [a.hold ? 'carry' : 'walk', Math.floor(a.dist / 46 * 8) % 8]; if (a.face === 'drop') return ['drop', Math.min(3, Math.floor(a.t * 4))]; if (a.face === 'up') return ['browse', f8(4, 4)]; if (a.speak) return ['talk', f8(4, 6)]; return g >= 0 && !busy ? ['groove', g] : ['idle', f8(4)]; }
  if (a.moving || !a.home) return ['walk', Math.floor(a.dist / 40 * 8) % 8];
  if (p === 'mio') { if (a.speak) return ['sittalk', f8(4, 6)]; if (!sits()) return ['groove', g]; return g >= 0 ? ['sitgroove', g] : ['sit', f8(4, 2)]; }
  if (p === 'saeko') { if (a.speak) return ['talk', f8(4, 6)]; if (S.rec === 'mirror' && g >= 0) return ['dance', Math.floor(beat / 4 * 8) % 8]; return g >= 0 ? ['groove', g] : ['idle', f8(4)]; }
  const n = S.ok.kuga ? '2' : ''; if (a.speak && n) return ['talk2', f8(4, 6)]; return g >= 0 ? ['groove' + n, g] : ['idle' + n, f8(4)];
}
let focus = null;
const drops = Array.from({ length: 130 }, () => ({ x: Math.random() * 320, y: Math.random() * 110, v: 150 + Math.random() * 90, l: 3 + (Math.random() * 4 | 0) })), beads = Array.from({ length: 26 }, () => ({ x: 104 + Math.random() * 214, y: 40 + Math.random() * 80, w: Math.random() * 6 }));
function draw(dt) {
  const c = Math.round(cam), beat = audio.beat(), f = scr.f; f.fill(idx('black', 0));
  // 窓の外
  const par = Math.round(c * 0.12); for (let y = 0; y < 110; y++) for (let x = Math.max(0, 10 - c); x < Math.min(viewW, 330 - c); x++) f[(y + 34) * viewW + x] = art.city.d[y * 320 + ((x + c - 10 + par) % 320)];
  if (c < 330) { for (let i = 0; i < drops.length * raining; i++) { const d = drops[i]; if (!calm.matches) { d.y += d.v * dt; if (d.y > 112) { d.y = -6; d.x = Math.random() * 320; } } for (let k = 0; k < d.l; k++) { const y = d.y + k; if (y >= 0 && y < 110) scr.up(d.x + 10 - c, y + 34, 1); } }
    for (const b of beads) { if (!calm.matches && raining && (b.w -= dt) < 0) { b.y += 14 * dt; if (Math.random() < 0.02) b.w = 1 + Math.random() * 5; if (b.y > 122) { b.y = 38; b.x = 104 + Math.random() * 214; } } if (raining) { scr.up(b.x - c, b.y, 2); scr.up(b.x - c, b.y - 1, 1); } } }
  // 店
  const sh = art.shop; for (let y = 0; y < H; y++) for (let x = 0, r = y * WORLD + c, q = y * viewW; x < viewW; x++) { const v = sh.d[r + x]; if (v) f[q + x] = v; }
  if (doorT > 0) { doorT -= dt; for (let y = 34; y < 172; y++) for (let x = 78; x < 86; x++) if (x - c >= 0 && x - c < viewW) scr.up(x - c, y, 1); }
  T.RECORDS.forEach((r, i) => { const x = 368 + (i % 4) * 37 - c, y = 44 + (i >> 2) * 40, on = r.id === S.rec; for (let j = 0; j < 30; j++) for (let k = 0; k < 30; k++) { const v = art.jackets.d[j * 2 * 480 + i * 60 + k * 2]; scr.px(x + k, y + j, on ? v : shift(v, j + k > 40 ? -1 : 0)); } if (on) for (let k = -2; k < 32; k++) { scr.px(x + k, y - 2, idx('lamp', 3)); scr.px(x + k, y + 31, idx('lamp', 3)); scr.px(x - 2, y + k, idx('lamp', 3)); scr.px(x + 31, y + k, idx('lamp', 3)); } });
  // 盤とアーム、メーター、スピーカー
  arm += ((dropping ? 1 : 0) - arm) * Math.min(1, dt * 5); if (dropping) spin += dt * 3.5; const [px, py] = DECK.plate;
  if (dropping) { const m = pal.names.indexOf({ yunagi: 'rust', mirror: 'neon', reizoko: 'paper', kasa: 'denim', danchi: 'plant', amadare: 'teal', hoshikuzu: 'burg', kujira: 'navy' }[S.rec] ?? 'cream') * 5 + 1; for (let y = -2; y <= 2; y++) for (let x = -6; x <= 6; x++) if (x * x / 36 + y * y / 4 <= 1) scr.px(px + x - c, py + y, m + 3); for (const o of [0, Math.PI]) for (let r = 7; r < 19; r++) scr.up(px + Math.cos(spin + o) * r - c, py + Math.sin(spin + o) * r * 0.24, 2); scr.px(px + Math.cos(spin) * 4 - c, py + Math.sin(spin) * 1.4, m); }
  { const ax = 668 - c, ay = 117, tx = 664 - 14 * arm - c, ty = 113 + 5 * arm; for (let k = 0; k <= 14; k++) scr.px(ax + (tx - ax) * k / 14, ay + (ty - ay) * k / 14 - Math.sin(k / 14 * Math.PI) * 2, idx('metal', 4)); scr.px(ax, ay - 1, idx('brass', 3)); }
  const pulse = beat === null ? 0 : Math.max(0, 1 - (beat % 1) * 1.6) * (S.rec === 'reizoko' ? 0.15 : 1);
  for (const [vx, o] of [[694, 0], [714, 0.35]]) { const v = beat === null ? 0 : Math.min(1, 0.25 + 0.6 * Math.max(0, 1 - ((beat + o) % 1) * 1.4)) * (S.rec === 'reizoko' ? 0.3 : 1), a = -2.5 + v * 1.9; for (let k = 1; k < 7; k++) scr.px(vx + 8 + Math.cos(a) * k * 1.2 - c, 124 + Math.sin(a) * k, idx('black', 1)); }
  for (const x of [782, 918]) for (const [y, r] of [[134, 11], [104, 7]]) if (pulse > 0.45) for (let t = 0; t < 40; t++) scr.up(x + Math.cos(t * 0.157) * r - c, y + Math.sin(t * 0.157) * r, 2);
  if (!neon) for (let y = 18; y < 44; y++) for (let x = 341; x < 368; x++) { const i = x - c; if (i >= 0 && i < viewW && Math.abs(Math.hypot(x - 354, y - 30) - 11) < 1 | Math.abs(Math.hypot(x - 354, y - 30) - 4) < 1) scr.up(i, y, -3); }
  if (!lampOn) for (let y = 20; y < H; y++) for (let x = Math.max(0, 850 - c); x < viewW; x++) scr.up(x, y, -1);
  effect(scr, { id: beat === null ? null : S.rec, c, t: calm.matches ? 0 : time, beat: calm.matches ? 0 : beat ?? 0, art, flash });
  { const k = beat === null ? (time % 40 < 25 ? 'sit' : 'sleep') : ['reizoko', 'kujira'].includes(S.rec) ? 'sleep' : 'nod', [o, n] = clips.cat[k], i = k === 'nod' ? Math.floor(beat * 4) % 4 : calm.matches ? 0 : Math.floor(time * (k === 'sleep' ? 0.8 : 2.5)) % n; scr.blit(art.cat, (o + i) * 40, 0, 40, 34, 716 - 20 - c, 112 - 31); }
  // 人と床の映り込み
  const cast = [['clerk', me], ...Object.entries(guests)].sort((a, b) => a[1].y - b[1].y);
  for (const [p, a] of cast) { const [k, i] = pose(p, a, beat), n = clips[p][k][0] + i, sx = (n % 8) * CW, sy = (n >> 3) * CH, flip = p === 'clerk' || a.moving || !a.home ? a.flip : a.turn == null ? false : p === 'mio' ? a.turn : !a.turn, x = a.x - (flip ? CW - 1 - 36 : 36) - c;
    if (x < -CW || x > viewW) continue; for (let w = -13; w <= 13; w++) for (let j = -1; j <= 1; j++) if (Math.abs(w) < 13 - Math.abs(j) * 4) scr.up(a.x + w - c, a.y + j, -1);
    if (!(p === 'mio' && a.home && sits())) scr.blit(art[p], sx, sy + 84, CW, 16, x, a.y + 1, { flip, mirror: true, up: -2, dither: true }); scr.blit(art[p], sx, sy, CW, CH, x, a.y - 99, { flip }); }
  scr.show(rgba);
}
const bubbles = $('over');
function overlay() {
  const L = parseFloat($('view').style.left) || 0, at = (x, y) => [L + (x - Math.round(cam)) * scale, y * scale], out = [];
  for (const [p, a] of Object.entries(guests)) if (a.bark && !busy) { if (time > a.bark.until) a.bark = null; else out.push([a.bark.t, a.x, a.y - (p === 'mio' && sits() ? 72 : 97), a.bark.t.startsWith('（') ? 'quiet' : '']); }
  if (thought) { if (time > thought.until || busy) thought = null; else out.push([thought.t, me.x, me.y - 97, 'quiet']); }
  while (bubbles.children.length > out.length) bubbles.lastChild.remove(); while (bubbles.children.length < out.length) bubbles.append(document.createElement('span'));
  const put = []; out.forEach(([t, x, y, k], i) => { const e = bubbles.children[i], [X, Y] = at(x, y); if (e.textContent !== t) e.textContent = t; e.className = k; const w = e.offsetWidth / 2 + 6; e.style.left = Math.max(w, Math.min(innerWidth - w, X)) + 'px'; let l = +e.style.left.slice(0, -2), T0 = Y - 4; for (const q of put) if (Math.abs(q.l - l) < q.w + w && Math.abs(q.t - T0) < 28) T0 = q.t - 28; put.push({ l, w, t: T0 }); e.style.top = T0 + 'px'; });
  const b = $('act'), s = !busy && body.dataset.screen === 'play' && me.goal == null && !thought ? nearest() : null; b.hidden = !s; if (s) { const t = s.id === 'deck' && S.rec ? '針を上げる' : s.label; if (b.textContent !== t) b.textContent = t; const [X, Y] = at(s.x ?? me.x, s.top), w = b.offsetWidth / 2 + 6; b.style.left = Math.max(w, Math.min(innerWidth - w, X)) + 'px'; b.style.top = Math.max(96, Y - 6) + 'px'; }
}
let prev = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - prev) / 1000), t0 = performance.now(); prev = now; time += dt; me.t += dt; flash = Math.max(0, flash - dt * 1.5); const scrn = body.dataset.screen;
  if (scrn !== 'title') { walk(me, dt, 92); for (const g of Object.values(guests)) walk(g, dt, 82); director(dt); } else cam = 250 + Math.sin(time * 0.06) * 240;
  if (scrn !== 'title') { const want = Math.max(0, Math.min(WORLD - viewW, (focus ?? me.x) - viewW / 2 + (focus ? 0 : me.moving ? (me.flip ? -24 : 24) : 0))); cam += (want - cam) * Math.min(1, dt * 4); } cam = Math.max(0, Math.min(WORLD - viewW, cam));
  const target = luts[S.rec && dropping ? S.rec : 'none']; let moved = false; for (let i = 3; i < live.length; i++) { const d = target[i] - live[i]; if (Math.abs(d) > 0.002) { live[i] += d * Math.min(1, dt * 2.2); moved = true; } } if (moved) toRgba(live, rgba);
  draw(dt); overlay(); shop.ms.push(performance.now() - t0); if (shop.ms.length > 400) shop.ms.shift(); requestAnimationFrame(frame);
}

// ---- 入力
let lastTouch = false; const DIR = { ArrowLeft: -1, ArrowRight: 1, a: -1, d: 1 }, modal = () => !$('crate').hidden || !$('fin').hidden || $('book').open;
$('view').addEventListener('pointerdown', (e) => {
  lastTouch = e.pointerType === 'touch'; if (body.dataset.screen !== 'play') return; if (skip) return skip(); if (busy) return; const r = $('view').getBoundingClientRect(), x = (e.clientX - r.left) / scale + cam, y = (e.clientY - r.top) / scale, pad = lastTouch ? 6 : 0;
  const hit = spots().filter((s) => x >= s.box[0] - pad && x < s.box[0] + s.box[2] + pad && y >= s.box[1] - pad && y < s.box[1] + s.box[3] + pad).sort((a, b) => (a.who ? 0 : 1) - (b.who ? 0 : 1) || a.box[2] * a.box[3] - b.box[2] * b.box[3])[0]; me.face = null;
  if (hit) { if (hit.id === 'crate' && y > 44 && y < 116) { const i = Math.floor((x - 368) / 37) + (y > 80 ? 4 : 0); if (x > 368 && i >= 0 && i < 8) choice = i; } use(hit); } else go(x, null);
});
$('act').addEventListener('click', () => { const s = nearest(); if (s && !busy) use(s); });
$('talk').addEventListener('pointerdown', (e) => { lastTouch = e.pointerType === 'touch'; if (!e.target.closest('#picks,#next')) skip?.(); }); $('next').addEventListener('click', () => skip?.());
addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey) { keys.clear(); return; } lastTouch = false; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (!$('crate').hidden) { if (k === 'Escape') { closeCrate(); return; } if (DIR[k] && e.target.closest?.('#rack')) { const i = (choice + DIR[k] + 8) % 8; audio.shot('flip'); show(i); $('rack').children[i].focus(); e.preventDefault(); } return; }
  if (modal() || body.dataset.screen !== 'play') return; if ((k === ' ' || k === 'Enter') && !e.target.closest?.('#picks,#bar,#act')) { e.preventDefault(); if (e.repeat) return; if (skip) skip(); else if (!busy) { const s = nearest(); if (s) use(s); } return; } if (DIR[k]) { if (e.target.closest?.('#picks')) { const b = [...$('picks').children], i = b.indexOf(e.target); b[(i + DIR[k] + b.length) % b.length].focus(); } else keys.add(DIR[k]); e.preventDefault(); } });
addEventListener('keyup', (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys.delete(DIR[k]); }); addEventListener('blur', () => keys.clear());
$('log').addEventListener('click', () => { $('pages').replaceChildren(...log.slice(-150).map(([w, t]) => { const p = document.createElement('p'), b = document.createElement('b'); b.textContent = T.NAMES[w]; p.append(b, t); return p; })); if (!log.length) $('pages').textContent = 'まだ何も話していない。'; $('book').showModal(); $('pages').scrollTop = 1e6; }); $('shut').addEventListener('click', () => $('book').close());
function setMute(m) { audio.mute(m); $('mute').ariaPressed = m; $('mute').textContent = m ? '音 なし' : '音 あり'; try { localStorage.setItem('amayadori.mute', m ? '1' : '0'); } catch { /* 保存できない環境 */ } } $('mute').addEventListener('click', () => setMute(!audio.muted)); try { if (localStorage.getItem('amayadori.mute') === '1') setMute(true); } catch { /* 同上 */ }
function save() { if (S.phase !== 'end') try { localStorage.setItem('amayadori', JSON.stringify(S)); } catch { /* 保存できない環境でも遊べる */ } }
function reset() { S = St.fresh(); for (const p of St.PEOPLE) delete guests[p]; Object.assign(me, actor(690, 200), { flip: true }); log.length = 0; raining = 1; drop(false); neon = lampOn = true; busy = false; }
async function begin() { $('fin').hidden = true; audio.stop(false); reset(); body.dataset.screen = 'play'; await audio.start(); audio.rain(1); hint(); cam = me.x - viewW / 2; await wait(500); await lines(T.SCENES.open); }
$('start').addEventListener('click', begin); $('again').addEventListener('click', begin);
let saved = null; try { saved = JSON.parse(localStorage.getItem('amayadori')); if (!(saved && Array.isArray(saved.here) && saved.played.length)) saved = null; } catch { saved = null; } $('resume').hidden = !saved;
$('resume').addEventListener('click', async () => { reset(); S = { ...St.fresh(), ...saved }; S.here.forEach(seat); body.dataset.screen = 'play'; await audio.start(); if (S.phase === 'last') { raining = 0.35; audio.rain(0.4); } if (S.rec) { audio.play(S.rec); drop(true); } if (St.allFound(S) && S.phase === 'shop') await found(); hint(); });
addEventListener('resize', fit); document.addEventListener('visibilitychange', () => { audio.pause(document.hidden); prev = performance.now(); });
fit(); hint(); openTalk(false); $('load').remove(); body.dataset.screen = 'title'; requestAnimationFrame(frame);
