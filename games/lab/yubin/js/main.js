// 夜間郵便: 町を歩き、話を聞き、宛名のにじんだ手紙を届ける。
// 決まりは sim.js、文は story.js、当たり判定は town.js。ここは絵と操作と画面だけ。
import { walkable } from './town.js';
import { LETTERS, LOOK, INTRO, LAST, FOUND, DAWN } from './story.js';
import * as sim from './sim.js';
import * as sound from './audio.js';

const $ = (id) => document.getElementById(id);
const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
const image = (src) => new Promise((ok, ng) => { const m = new Image(); m.onload = () => ok(m); m.onerror = () => ng(Error(src + ' が読めない')); m.src = src; });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const VW = 320, VH = 180, NEAR = 38, REACH = 20, SPEED = 88, RATE = 1 / 1.4, SAVE = 'lab.yubin.v1';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
const HERO_FACES = { normal: [0, 1, 2], smile: [3, 4, 3], surprise: [5, 6, 5], trouble: [7, 8, 7] };   // 閉じる、開く、まばたき（tools/hero_bake.mjs のコマの順）
const HERO = { w: 64, h: 64, foot: [32, 60], stride: 24, idle: 4, walk: 8 };   // 立ち4コマ、歩き8コマ（tools/hero_bake.mjs が表示する数）

const cv = $('cv'), g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
let town, pic, land, people, looks;
try {
  town = await (await fetch('assets/town.json')).json();
  const names = ['ground', 'atlas', 'map', 'hero', 'hero_face', ...town.people.flatMap((p) => [`p_${p.id}`, `f_${p.id}`])];
  pic = Object.fromEntries(await Promise.all(names.map(async (n) => [n, await image(`assets/${n}.png`)])));
} catch (e) { console.error(e); $('text').textContent = '絵を読み込めませんでした。通信を確かめて、ページを読み込み直してください。'; throw e; }
land = walkable({ w: town.w, h: town.h, solid: town.solid, open: town.open, props: town.props });
people = town.people.map((p) => ({ ...p, x: p.at[0], y: p.at[1], t: Math.random() * 3, acting: -1 }));
looks = town.props.filter((p) => LOOK[p.name] && p.block.length);
const nameOf = (id) => id === 'hero' ? '配達員' : people.find((p) => p.id === id)?.name ?? '';

// ---- 状態 ----
let s = sim.newGame(), mode = 'title';                 // title → walk ⇄ talk → end
const me = { x: sim.HOME[0], y: sim.HOME[1], dir: 1, walked: 0, moving: false };
let cam = [0, 0], target = null, plan = false, last = 0, saveAt = 0, stepAt = 0, place = '', placeAt = 0;
let cur = null, queue = [], after = null;              // いま出ている文、残りの文、読み終えたあとにすること
const held = new Set();

const stored = () => { try { const d = JSON.parse(localStorage.getItem(SAVE)); return d?.v === 1 && !d.over ? d : null; } catch { return null; } };
const save = () => { s.at = [Math.round(me.x), Math.round(me.y)]; try { localStorage.setItem(SAVE, JSON.stringify(s)); } catch { /* 保存できなくても遊べる */ } };
const forget = () => { try { localStorage.removeItem(SAVE); } catch { /* 無視 */ } };

// ---- せりふ ----
/** 文を順に出す。読み終えたら then を呼ぶ */
function say(script, then) { queue = [...script]; after = then ?? null; mode = 'talk'; target = null; plan = false; cur = null; next(); }
function next() {
  if (cur && cur.shown < cur.text.length) { cur.shown = cur.text.length; showText(); return; }
  if (queue.length) { cur = { face: 'normal', ...queue.shift(), shown: calm ? 1e9 : 0, at: performance.now() }; $('who').textContent = nameOf(cur.who); showText(); return; }
  cur = null; mode = 'walk'; const f = after; after = null; f?.(); if (mode === 'walk') refresh();
}
function showText() { $('say').classList.remove('idle'); const done = cur.shown >= cur.text.length; $('text').textContent = cur.text.slice(0, cur.shown); $('more').hidden = !done; refresh(); }

// ---- 近くにあるもの ----
const far = (p) => Math.hypot(p.x - me.x, (p.y - me.y) * 1.2);
const nearPerson = () => people.filter((p) => far(p) < NEAR + (p.w - 64) / 2).sort((a, b) => far(a) - far(b))[0];
const gap = (p) => Math.min(...p.block.map(([a, b, c, d]) => Math.hypot(Math.max(a - me.x, 0, me.x - a - c), Math.max(b - me.y, 0, me.y - b - d))));
const nearLook = () => looks.filter((p) => gap(p) < REACH).sort((a, b) => gap(a) - gap(b))[0];

function refresh() {
  const walk = mode === 'walk', p = walk && nearPerson(), q = walk && !p && nearLook(), n = sim.left(s).length;
  $('bMain').textContent = mode === 'talk' ? '次へ' : q ? '調べる' : '話す'; $('bMain').disabled = !(mode === 'talk' || p || q);
  $('bGive').disabled = !(p && n); $('bBag').disabled = !walk; $('bMap').disabled = !walk; $('bMap').setAttribute('aria-pressed', plan);
  $('clock').textContent = sim.clock(s); $('count').textContent = n ? `のこり ${n}通` : '配達ずみ';
  if (walk) { $('say').classList.add('idle'); $('who').textContent = ''; $('more').hidden = true; $('text').textContent = plan ? '行きたい所を押すと、そこまで歩きます。' : p ? `${p.name}がいる。話すか、手紙を渡せる。` : q ? `${q.name}がある。` : '町を歩いて、手紙の持ち主をさがそう。'; }
}

// ---- すること ----
function talkTo(p) { face(p); const l = sim.chat(s, p); save(); say([{ who: p.id, text: l.text, face: l.face }]); }
function look(p) { if (!s.seen.includes(p.name)) s.seen.push(p.name); save(); say([{ who: '', text: LOOK[p.name] }]); }
function face(p) { p.dir = me.x < p.x ? -1 : 1; me.dir = -p.dir; }
function act() { if (mode === 'talk') { next(); return; } if (mode !== 'walk') return; if (plan) { showPlan(false); return; } const p = nearPerson(), q = !p && nearLook(); if (p) talkTo(p); else if (q) look(q); }
function giveTo(p, l) {
  face(p); sound.paper(); const r = sim.give(s, p.id, l.id); if (!r) return; save();
  if (r.ok) { setTimeout(sound.good, 250); p.acting = 0; say([...r.lines.map((text, i) => ({ who: p.id, text, face: i === r.lines.length - 1 ? 'smile' : 'surprise' })), { who: '', text: `「${l.cover}」を、${p.name}に届けた。` }], () => { if (r.done) say(FOUND, finish); }); }
  else { setTimeout(sound.bad, 250); say([{ who: p.id, text: r.no, face: 'trouble' }, { who: '', text: `ちがった。時計が${sim.MISS}分進んだ。` }, { who: 'hero', text: r.hint }], () => { if (r.dawn) say(DAWN, finish); }); }
}
function walkTo(x, y, then = null) { const path = land.route(me.x, me.y, x, y); target = path.length ? { path, then } : null; if (!path.length) then?.(); }
function walkToPerson(p) { const L = [me.x < p.x ? -30 : 30, me.x < p.x ? 30 : -30].map((k) => [p.x + k, p.y]), to = L.find(([x, y]) => land.free(x, y)) ?? L[0]; walkTo(...to, () => { if (nearPerson() === p) talkTo(p); }); }
function showPlan(v) { plan = v; if (v) target = null; refresh(); }

// ---- かばん ----
const bag = $('bag'); let tab = 'letters', giving = null, picked = null;
function openBag(to = null) { if (mode !== 'walk') return; giving = to; tab = 'letters'; picked = null; held.clear(); target = null; drawBag(); sound.paper(); bag.showModal(); }
function drawBag() {
  const body = $('bagBody'); $('bagTitle').textContent = giving ? `${giving.name}に渡す手紙` : 'かばん';
  $('tLetters').setAttribute('aria-selected', tab === 'letters'); $('tNotes').setAttribute('aria-selected', tab === 'notes'); $('tNotes').hidden = !!giving; body.replaceChildren();
  if (tab === 'notes') { body.append(notes()); return; }
  const ul = el('ul', 'letters');
  for (const l of LETTERS) { const to = s.delivered[l.id]; if (giving && to) continue; const b = el('button', to ? 'done' : '', l.cover); b.type = 'button'; b.setAttribute('aria-pressed', picked === l); if (to) b.append(el('small', '', `${nameOf(to)}に届けた`)); b.addEventListener('click', () => { picked = l; if (!s.read.includes(l.id)) s.read.push(l.id); sound.paper(); drawBag(); body.querySelector('.sheet')?.scrollIntoView({ block: 'nearest' }); }); const li = el('li'); li.append(b); ul.append(li); }
  body.append(ul);
  if (!picked) { body.append(el('p', '', giving ? '渡す手紙を選んでください。' : '手紙を選ぶと、文面を読めます。')); return; }
  const to = s.delivered[picked.id], sheet = el('div', 'sheet'), addr = el('p', 'to'); sheet.append(el('h3', '', picked.cover));
  if (to) addr.textContent = `${nameOf(to)}さま`; else { const blur = el('span', 'blur', 'にじんだ宛名'); blur.setAttribute('aria-label', '宛名はにじんで読めない'); addr.append(blur, ' さま'); }
  sheet.append(addr, el('p', '', picked.body), el('p', 'from', picked.from)); body.append(sheet);
  if (giving && !to) { const row = el('div', 'act'), b = el('button', 'main', `${giving.name}に渡す`); b.type = 'button'; b.addEventListener('click', () => { const p = giving, l = picked; bag.close(); giveTo(p, l); }); row.append(b); body.append(row); }
}
function notes() {
  const box = el('div', 'notes'); let any = false;
  for (const p of people) { const L = s.heard[p.id] ?? []; if (!L.length) continue; any = true; box.append(el('h3', '', p.name + (Object.values(s.delivered).includes(p.id) ? '（届けた）' : ''))); const ul = el('ul'); for (const n of [...L].sort((a, b) => a - b)) ul.append(el('li', '', p.lines[n].text)); box.append(ul); }
  if (s.seen.length) { any = true; box.append(el('h3', '', '町で見たもの')); const ul = el('ul'); for (const n of s.seen) ul.append(el('li', '', `${n}: ${LOOK[n]}`)); box.append(ul); }
  if (!any) box.append(el('p', 'none', 'まだ何も書いていません。町の人と話したり、物を調べたりすると、ここに残ります。'));
  return box;
}
$('tLetters').addEventListener('click', () => { tab = 'letters'; drawBag(); }); $('tNotes').addEventListener('click', () => { tab = 'notes'; drawBag(); });
$('bClose').addEventListener('click', () => bag.close()); bag.addEventListener('close', () => { giving = null; save(); refresh(); cv.focus({ preventScroll: true }); });

// ---- 終わり ----
function finish() {
  mode = 'end'; forget(); const r = sim.result(s), body = $('endBody'); body.replaceChildren(); $('endTitle').textContent = r.all ? '夜明け前に、配り終えた' : '始発が出た'; refresh(); $('bMain').disabled = true;
  if (r.all) { const sheet = el('div', 'sheet'); sheet.append(el('h3', '', LAST.cover), el('p', 'to', LAST.to), el('p', '', LAST.body), el('p', 'from', LAST.from)); body.append(sheet); }
  if (r.replies.length) { const ul = el('ul', 'replies'); for (const q of r.replies) { const li = el('li'); li.append(el('b', '', nameOf(q.who)), q.text); ul.append(li); } body.append(ul); }
  const score = el('p', 'score'); score.append(el('span', 'stamp', r.stamp), el('span', '', `${r.note}　時刻 ${r.time}　渡しまちがい ${r.miss}回`)); body.append(score);
  sound.bell(); $('end').showModal();
}
$('end').addEventListener('cancel', (e) => e.preventDefault());
$('bAgain').addEventListener('click', () => { $('end').close(); begin(sim.newGame()); });

// ---- はじめる ----
function begin(state, resumed = false) {
  s = state; const at = s.at && land.free(...s.at) ? s.at : sim.HOME; me.x = at[0]; me.y = at[1]; me.dir = 1; me.moving = false; target = null; plan = false; held.clear();
  for (const p of people) p.dir = town.people.find((q) => q.id === p.id).dir;
  $('title').hidden = true; $('hud').hidden = false; lookAt(true); sound.start(); cv.focus({ preventScroll: true });
  if (resumed) { mode = 'walk'; refresh(); } else say(INTRO, save);
}
$('bStart').addEventListener('click', () => begin(sim.newGame()));
$('bContinue').addEventListener('click', () => begin(stored() ?? sim.newGame(), true));

// ---- 描く ----
const lookAt = (now) => { const to = [me.x - VW / 2, me.y - 24 - VH / 2].map((v, n) => clamp(v, 0, [town.w - VW, town.h - VH][n])); cam = now || calm ? to : cam.map((v, n) => v + (to[n] - v) * .16); };
function shadow(x, y, r) { g.fillStyle = 'rgba(8,10,18,.42)'; for (let j = -2; j <= 2; j++) { const w = Math.round(r * Math.sqrt(1 - (j / 2.6) ** 2)); g.fillRect(x - w, y + j, w * 2, 1); } }
function drawPerson(p, now) {   // ふだんは立ちのアニメ。手紙を受け取ったときだけ、しぐさを1回
  const x = Math.round(p.x), y = Math.round(p.y), [fx, fy] = p.foot, A = p.acting >= 0 ? p.act : p.idle, n = A.frames[p.acting >= 0 ? Math.min(A.frames.length - 1, Math.floor(p.acting * A.fps)) : calm ? 0 : Math.floor(p.t * A.fps) % A.frames.length]; shadow(x, y, Math.round(p.w * .2));
  g.save(); g.translate(x, y - fy); g.scale(p.dir, 1); g.drawImage(pic[`p_${p.id}`], n * p.w, 0, p.w, p.h, -fx, 0, p.w, p.h); g.restore();
  if (Object.values(s.delivered).includes(p.id)) { const a = x - 5, b = y - fy - 4 + (calm ? 0 : Math.round(Math.sin(now / 500 + p.t) * 1)); g.fillStyle = '#231f2b'; g.fillRect(a - 1, b - 1, 12, 9); g.fillStyle = '#efe3c4'; g.fillRect(a, b, 10, 7); g.fillStyle = '#c8473d'; g.fillRect(a + 4, b + 2, 2, 2); }
}
function drawHero(now) {   // 絵は立ち2コマ、歩き6コマの順に並ぶ
  const x = Math.round(me.x), y = Math.round(me.y), n = me.moving ? HERO.idle + Math.floor(me.walked / HERO.stride * HERO.walk) % HERO.walk : calm ? 0 : Math.floor(now / 500) % HERO.idle; shadow(x, y, 10);
  g.save(); g.translate(x, y - HERO.foot[1]); g.scale(me.dir, 1); g.drawImage(pic.hero, n * HERO.w, 0, HERO.w, HERO.h, -HERO.foot[0], 0, HERO.w, HERO.h); g.restore();
}
function mark(x, y, now, dots) { y = Math.round(y + (calm ? 0 : Math.sin(now / 260) * 1.5)); g.fillStyle = '#231f2b'; g.fillRect(x - 7, y - 9, 14, 8); g.fillRect(x - 2, y - 1, 4, 2); g.fillStyle = '#fff0b8'; if (dots) for (const k of [-4, -1, 2]) g.fillRect(x + k, y - 6, 2, 2); else { g.fillRect(x - 1, y - 8, 2, 4); g.fillRect(x - 1, y - 3, 2, 1); } }
const planBox = () => { const k = Math.min(VW / town.w, VH / town.h), w = Math.round(town.w * k), h = Math.round(town.h * k); return [Math.round((VW - w) / 2), Math.round((VH - h) / 2), w, h, k]; };
function drawPlan(now) {
  const [x, y, w, h, k] = planBox(); g.fillStyle = '#0b0f1c'; g.fillRect(0, 0, VW, VH); g.imageSmoothingEnabled = true; g.drawImage(pic.map, x, y, w, h); g.imageSmoothingEnabled = false;
  for (const p of [...people, me]) { const a = Math.round(x + p.x * k), b = Math.round(y + p.y * k), mine = p === me, big = mine && (calm || now % 800 < 500) ? 3 : 2; g.fillStyle = '#14181f'; g.fillRect(a - big - 1, b - big - 1, big * 2 + 2, big * 2 + 2); g.fillStyle = mine ? '#ff6a4d' : Object.values(s.delivered).includes(p.id) ? '#5fd0c5' : '#fff0b8'; g.fillRect(a - big, b - big, big * 2, big * 2); }
}
function sign(now) { const q = town.places.find(({ at: [x, y, w, h] }) => me.x >= x && me.x < x + w && me.y >= y && me.y < y + h)?.name ?? ''; if (q !== place) { place = q; placeAt = now; if (q) $('place').textContent = q; } $('place').classList.toggle('on', !!q && mode === 'walk' && !plan && now - placeAt < 2600); }
function drawFace() {
  if (!cur?.who) return; g.fillStyle = 'rgba(10,13,22,.5)'; g.fillRect(0, 0, VW, VH);
  const hero = cur.who === 'hero', now = performance.now(), on = cur.shown < cur.text.length, P = hero ? { faces: HERO_FACES } : people.find((p) => p.id === cur.who), F = P.faces[cur.face] ?? P.faces.normal, n = on && Math.floor(now / 110) % 2 ? F[1] : !on && !calm && now % 3400 < 130 ? F[2] : F[0];
  if (hero) { g.save(); g.translate(VW, 0); g.scale(-1, 1); g.drawImage(pic.hero_face, n * 160, 0, 160, 160, 6, 20, 160, 160); g.restore(); }   // 配達員は画面の右に、左向きで出す
  else g.drawImage(pic[`f_${cur.who}`], n * 160, 0, 160, 160, 6, 20, 160, 160);
}
function draw(now) {
  if (mode === 'title') { const k = calm ? .3 : (Math.sin(now / 9000) + 1) / 2; cam = [k * (town.w - VW), 150]; } else lookAt();
  if (plan) { drawPlan(now); return; }
  const cx = Math.round(cam[0]), cy = Math.round(cam[1]); g.save(); g.translate(-cx, -cy); g.drawImage(pic.ground, cx, cy, VW, VH, cx, cy, VW, VH);
  const L = [...town.props.filter((p) => p.x < cx + VW && p.x + p.w > cx && p.y < cy + VH && p.y + p.h > cy).map((p) => ({ y: p.base, prop: p })), ...people.map((p) => ({ y: p.y, person: p })), ...(mode === 'title' ? [] : [{ y: me.y, hero: true }])].sort((a, b) => a.y - b.y);
  for (const o of L) { if (o.prop) { const p = o.prop; g.drawImage(pic.atlas, p.sx, p.sy, p.w, p.h, p.x, p.y, p.w, p.h); } else if (o.person) drawPerson(o.person, now); else drawHero(now); }
  if (mode === 'walk') { const p = nearPerson(), q = !p && nearLook(); if (p) mark(Math.round(p.x), p.y - p.foot[1] + 2, now, true); else if (q) mark(Math.round(q.x + q.w / 2), Math.max(q.y + 4, q.base - 46), now, false); }
  g.restore();
  const k = sim.night(s); if (k > .78) { g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = `rgba(255,170,120,${((k - .78) / .22 * .3).toFixed(3)})`; g.fillRect(0, 0, VW, VH); g.restore(); }
  if (mode === 'talk') drawFace();
}

// ---- 回す ----
function step(now) {
  requestAnimationFrame(step); if (now - last < 30) return; const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (mode === 'talk' && cur && cur.shown < cur.text.length) { const n = Math.min(cur.text.length, Math.floor((now - cur.at) / 42)); if (n !== cur.shown) { if (n % 3 === 0) sound.blip(cur.who === 'hero'); cur.shown = n; showText(); } }
  for (const p of people) { p.t += dt; if (p.acting >= 0) { p.acting += dt; if (p.acting > p.act.frames.length / p.act.fps + .6) p.acting = -1; } }
  me.moving = false;
  if (mode === 'walk' && !bag.open) {
    let [vx, vy] = [...held].reduce((a, k) => [a[0] + KEYS[k][0], a[1] + KEYS[k][1]], [0, 0]); if (vx || vy) target = null;
    if (!vx && !vy && target) { const [tx, ty] = target.path[0], dx = tx - me.x, dy = ty - me.y, d = Math.hypot(dx, dy); if (d < 2.5) { target.path.shift(); if (!target.path.length) { const f = target.then; target = null; f?.(); } } else [vx, vy] = [dx / d, dy / d]; }
    if ((vx || vy) && mode === 'walk') {
      const k = Math.min(SPEED * dt, target ? Math.hypot(target.path[0][0] - me.x, target.path[0][1] - me.y) : 1e9) / Math.hypot(vx, vy), sy = target ? 1 : .8, [x0, y0] = [me.x, me.y];
      if (land.free(x0 + vx * k, y0 + vy * k * sy)) { me.x += vx * k; me.y += vy * k * sy; } else if (vx && land.free(x0 + vx * k, y0)) me.x += vx * k; else if (vy && land.free(x0, y0 + vy * k * sy)) me.y += vy * k * sy;
      const d = Math.hypot(me.x - x0, me.y - y0); if (Math.abs(vx) > .1) me.dir = Math.sign(vx); me.moving = d > .01; me.walked += d; if (!me.moving) target = null;
      if (me.moving && now - stepAt > 300) { stepAt = now; sound.step(); }
    }
    if (mode === 'walk' && !plan && sim.tick(s, dt * RATE) === 'dawn') say(DAWN, finish);
    if (now - saveAt > 4000) { saveAt = now; save(); }
    if (mode === 'walk') refresh();
  }
  draw(now); sign(now);
}

// ---- 操作 ----
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || bag.open || $('end').open || mode === 'title') return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k in KEYS) { if (mode === 'walk') { held.add(k); if (plan) showPlan(false); } e.preventDefault(); }
  else if (k === ' ' || k === 'Enter' || k === 'z') { if (e.target.tagName === 'BUTTON' || e.target.tagName === 'A') return; e.preventDefault(); if (!e.repeat) act(); }
  else if (mode !== 'walk') return;
  else if (k === 'g') { const p = nearPerson(); if (p && sim.left(s).length) openBag(p); }
  else if (k === 'b') openBag(); else if (k === 'm') showPlan(!plan);
});
addEventListener('keyup', (e) => held.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key)); addEventListener('blur', () => held.clear());
cv.addEventListener('pointerdown', (e) => {
  cv.focus({ preventScroll: true }); if (mode === 'talk') { next(); return; } if (mode !== 'walk') return;
  const r = cv.getBoundingClientRect(), sx = (e.clientX - r.x) / r.width * VW, sy = (e.clientY - r.y) / r.height * VH;
  if (plan) { const B = planBox(), x = (sx - B[0]) / B[4], y = (sy - B[1]) / B[4], p = people.find((o) => Math.hypot(o.x - x, o.y - y) < 24); showPlan(false); p ? walkToPerson(p) : walkTo(x, y); return; }
  const x = sx + Math.round(cam[0]), y = sy + Math.round(cam[1]), p = people.find((q) => Math.abs(q.x - x) < 18 && y > q.y - 52 && y < q.y + 6);
  if (p) { walkToPerson(p); return; }
  const q = looks.find((o) => x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h); if (q) walkTo(q.x + q.w / 2, q.base + 8, () => { if (gap(q) < REACH) look(q); }); else walkTo(x, y);
});
$('bMain').addEventListener('click', () => { act(); cv.focus({ preventScroll: true }); });
$('bGive').addEventListener('click', () => { const p = nearPerson(); if (p) openBag(p); });
$('bBag').addEventListener('click', () => openBag());
$('bMap').addEventListener('click', () => { showPlan(!plan); cv.focus({ preventScroll: true }); });
$('bSound').setAttribute('aria-pressed', sound.enabled());
$('bSound').addEventListener('click', () => { sound.start(); $('bSound').setAttribute('aria-pressed', sound.toggle()); });

/** 画面の大きさ。ドットが崩れないよう画素の整数倍にする。それで幅が1割より多く余るスマホでは、幅いっぱいにする */
function size() { const z = devicePixelRatio || 1, fit = Math.min(document.documentElement.clientWidth / VW, Math.max(200, innerHeight - 250) / VH); let k = Math.max(1, Math.floor(fit * z) / z); if (k < fit * .9) k = fit; document.documentElement.style.setProperty('--k', k); }
addEventListener('resize', size); size();

$('bContinue').hidden = !stored(); $('text').textContent = '「はじめる」を押すと、今夜の配達が始まります。';
requestAnimationFrame(step);
globalThis.yubin = { get s() { return s; }, get me() { return me; }, get mode() { return mode; }, people, land, begin, finish };   // 確かめるときに使う
