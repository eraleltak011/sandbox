import { create, step, radius, busy, noise, marks, NIGHTS, ANGRY } from './sim.js'; import { createAssets, colors, frame, render, camera, giftArt, giftMap } from './render.js'; import { createAudio } from './audio.js'; import { loadPng } from './png.js'; import { STORY, TIPS } from './lines.js'; import { ahead } from './bot.js'; import { homeOf, GROUND, R_MIN, R_MAX } from './town.js';
const $ = (id) => document.getElementById(id), body = document.body, cv = $('view'), g = cv.getContext('2d', { alpha: false }), sound = createAudio(), calmQ = matchMedia('(prefers-reduced-motion:reduce)');
let A, F, img, out, pal, scale = 1, cam = { x: 0, y: 0 }, s = create(3), n = 3, dawn = 0, last = 0, acc = 0, creak = 0, tipT = 0, labels = [], got = [];
// 残す物。open: 開いた夜、best: 夜ごとの三つの印、met: 住人ごとの杯数
const KEY = 'yonaki.v2', save = (() => { const v = { open: 0, best: [], met: {}, vol: 0 }; try { const old = JSON.parse(localStorage.getItem('yonaki.v1')); if (old?.open) v.open = Math.min(2, old.open); return Object.assign(v, JSON.parse(localStorage.getItem(KEY))); } catch { return v; } })(), store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* 残せなくても遊べる */ } };
const met = (id) => save.met[id] ?? 0, has = (id) => met(id) >= STORY[id].gift[0], gifts = () => Object.keys(STORY).filter(has), pan = (x) => F ? (x - cam.x - F.vw / 2) / (F.vw / 2) * .7 : 0;
const demo = { bot: ahead(), mem: {} };                           // 題の画面のうしろで、機械が商いを見せる
const seen = new Set(), keys = new Set(); let drag = null, blowing = false;

const image = (src) => loadPng(new URL('../assets/' + src, import.meta.url));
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
function label(id, text, x, y, life, mad, follow) { for (const l of labels) if (l.id === id) { l.el.remove(); l.dead = true; } const el = document.createElement('span'); el.textContent = text; if (mad) el.className = 'mad'; $('over').append(el); labels.push({ id, el, x, y, life, follow }); }
function hud() { $('bowls').textContent = s.bowls; $('want').textContent = ` / ${s.want}`; $('mad').setAttribute('aria-label', `起こした回数 ${s.angry}。${ANGRY}回で店じまい`); [...$('mad').querySelectorAll('i')].forEach((e, i) => e.classList.toggle('on', i < s.angry)); }
function open(k) { n = k; s = create(k); got = []; dawn = 0; cam.fx = undefined; pal = colors(A, 0); keys.clear(); drag = null; blowing = false; labels.forEach((l) => l.el.remove()); labels = []; $('end').hidden = true; screen('play'); resize(); hud(); if (k) tip(TIPS.night[k], 14); else tip(TIPS.move, 60); sound.start(); cv.focus({ preventScroll: true }); }
function react(e) {
  const h = e.id && homeOf(e.id), guest = s.guests.find((q) => q.id === e.id), p = h ? pan(h.x) : 0;
  if (e.type === 'blow') { sound.breath(null); sound.flute((e.r - R_MIN) / (R_MAX - R_MIN)); }
  if (e.type === 'hungry') sound.play('hungry', p);
  if (e.type === 'call') { sound.play('call', p); label(e.id, 'はーい', h.x, h.win[1] - 4, 1.2); }
  if (e.type === 'door') sound.play('door', p);
  if (e.type === 'serve') { sound.play('serve'); sound.play('slurp', 0, .9); }
  if (e.type === 'fed') served(e.id, guest);
  if (e.type === 'sleep') { sound.play('sleep', p); if (n === 0) once('sleep', 9); }
  if (e.type === 'miss') { sound.play('miss', p); once('miss', 9); }
  if (e.type === 'wake') { sound.play(e.id === 'akago' ? 'baby' : 'wake', p); label(e.id, h.cry ?? '寝てるんだよ', h.x, h.win[1] - 14, 2.4, true); once('wake', 9); hud(); }
  if (e.type === 'string') { sound.play('string', p); once('string', 8); }
  if (e.type === 'soon' && e.kind === 'train') sound.play('cross');
  if (e.type === 'loud') { sound.play(e.kind); if (!seen.has(e.kind)) { seen.add(e.kind); tip(TIPS.loud[e.kind], 9); } }
  if (e.type === 'over') finish(e.how);
}
/** 食べおわった人が、ひとこと話す。杯数で話が進み、途中で飾りをくれる */
function served(id, guest) {
  const { say, gift } = STORY[id], k = met(id), text = say[Math.min(k, say.length - 1)]; save.met[id] = k + 1; store(); hud();
  label(id, text, guest.x, GROUND - 34, 4.6, false, true); sound.dip(5, 2);
  if (k + 1 === gift[0]) { got.push(id); sound.play('gift', 0, .25); tip(`${homeOf(id).name}から「${gift[1]}」をもらった。屋台に飾った。`, 9); } else sound.play('fed');
}
const MARKS = ['全員に届いた', 'だれも起こさない', (k) => `笛${NIGHTS[k].par}回までで全員に`], markText = (k, i) => i === 2 ? MARKS[2](k) : MARKS[i];
const pips = (list) => list.map((v) => `<i class="${v ? 'on' : ''}"></i>`).join('');
function finish(how) {
  const now = marks(s), old = save.best[n] ?? [], last = n === NIGHTS.length - 1; save.best[n] = now.map((v, i) => !!(v || old[i])); if (how === 'dawn') save.open = Math.max(save.open, Math.min(n + 1, NIGHTS.length - 1)); store();
  s.off = how === 'shut'; sound.breath(null); if (how === 'dawn') sound.play('end'); $('tip').textContent = '';
  $('how').textContent = how === 'shut' ? '今夜は店じまい' : last ? 'あけまして、ごちそうさま' : now[0] && now[1] ? '町じゅう、ぐっすり' : `${NIGHTS[n].name}の夜が明けた`;
  $('result').textContent = `${s.bowls ? `${s.want}人のうち、${s.bowls}人にそばが届いた。` : 'そばは、だれにも届かなかった。'}${s.angry ? `起こしたのは${s.angry}回。` : 'だれも起こさなかった。'}`;
  $('marks').innerHTML = now.map((v, i) => `<li class="${v ? 'on' : ''}"><i></i>${markText(n, i)}<b>${v ? '取れた' : i === 2 ? `今夜は${s.blows}回` : 'まだ'}</b></li>`).join('');
  $('note').textContent = got.length ? got.map((id) => `「${STORY[id].gift[1]}」`).join('と') + 'が、屋台に増えた。' : how === 'shut' ? (NIGHTS[n].noise ? '大きく吹くのは、大きな音が鳴っているあいだだけ。' : '寝ている人から離れると、輪を大きくしても届かない。') : !now[0] ? '呼ぶ順番を変えると、全員に届く。' : s.best > 1 ? `一声で${s.best}人を呼んだ。` : '';
  $('next').textContent = how === 'shut' ? 'もう一度' : last ? '夜を選ぶ' : '次の夜へ'; $('again').hidden = how === 'shut'; $('pick').hidden = last && how !== 'shut'; setTimeout(() => { if (s.over && body.dataset.screen === 'play') { screen('end'); $('end').hidden = false; $('next').focus({ preventScroll: true }); } }, how === 'shut' ? 900 : 2200);
}
/** 題と夜えらび */
function title() {
  $('end').hidden = true; labels.forEach((l) => l.el.remove()); labels = []; $('tip').textContent = ''; $('sign').textContent = ''; const box = $('nights'); box.innerHTML = '';
  NIGHTS.forEach((v, i) => { const b = document.createElement('button'), ok = i <= save.open, m = save.best[i] ?? []; b.type = 'button'; b.className = 'n'; b.disabled = !ok; b.innerHTML = ok ? `<b>${v.name}</b><small>${v.sub}</small><span>${pips([0, 1, 2].map((k) => m[k]))}</span>` : `<b>${v.name}</b><small>まだ</small>`; b.setAttribute('aria-label', ok ? `${v.name}、${v.sub}。印は三つのうち${m.filter(Boolean).length}つ` : `${v.name}。前の夜が明けると開く`); b.addEventListener('click', () => open(i)); box.append(b); });
  box.hidden = !save.open; $('start').hidden = !!save.open; $('book').hidden = !Object.keys(save.met).length; $('hint').textContent = save.open ? '印は一晩に三つ。住人は、食べた回数だけ話してくれる。' : '音が出ます。一晩1分ほどで、大みそかまで六晩。'; $('book2').hidden = false;
  screen('title'); show(); (save.open ? box.children[Math.min(save.open, NIGHTS.length - 1)] : $('start')).focus({ preventScroll: true });
}
function show() { n = Math.max(3, save.open); s = create(n); demo.mem = {}; dawn = 0; pal = colors(A, 0); cam.fx = undefined; resize(); }
/** なじみ帳。会った住人の絵と、これまでに聞いた話 */
function paint(cv2, rows, map) { const c = cv2.getContext('2d'); cv2.width = rows[0].length; cv2.height = rows.length; rows.forEach((r, y) => [...r].forEach((k, x) => { const v = map(k, x, y); if (v) { c.fillStyle = v; c.fillRect(x, y, 1, 1); } })); }
const css = (i) => `rgb(${A.rgb[i].join()})`;
function notebook() {
  const list = $('people'); list.innerHTML = ''; let total = 0;
  for (const h of Object.keys(STORY).map(homeOf)) {
    const k = met(h.id), { say, gift } = STORY[h.id], li = document.createElement('li'), P = A.info.people[h.id], im = A.people, x0 = P.foot[0] - 36, y0 = P.foot[1] - 57, face = document.createElement('canvas'); total += k;
    paint(face, Array.from({ length: 60 }, () => Array(72).fill('.').join('')), (_, x, y) => { const v = x + x0 >= 0 && x + x0 < 80 && y + y0 >= 0 && y + y0 < 64 ? im.px[(P.row * 64 + y + y0) * im.w + x + x0] : 0; return v && (k ? css(v) : '#2c3a54'); });
    const talk = document.createElement('div'); talk.innerHTML = `<h3>${k ? h.name : 'まだ会っていない'}</h3><p class="cups" aria-label="${k}杯">${k ? `そば ${k}杯` : '灯りがついたら、呼んでみよう'}</p>`;
    if (k >= gift[0]) { const g2 = document.createElement('p'), c = document.createElement('canvas'); g2.className = 'gift'; paint(c, giftArt(h.id), (q) => giftMap[q] && css(giftMap[q])); c.style.width = c.width * 3 + 'px'; g2.append(c, gift[1]); talk.append(g2); }
    li.append(face, talk); if (k) { const ul = document.createElement('ul'); for (const t of say.slice(0, k)) ul.append(Object.assign(document.createElement('li'), { textContent: t })); if (k < say.length) ul.append(Object.assign(document.createElement('li'), { className: 'no', textContent: `まだ聞いていない話が、あと${say.length - k}つ` })); li.append(ul); } list.append(li);
  }
  $('total').textContent = `これまでに${total}杯。飾りは${gifts().length}個。`; $('notes').showModal(); $('notes').scrollTop = 0;
}
/** 夜の合図。色だけに頼らず、言葉で出す */
function sign() {
  const z = noise(s), w = NIGHTS[n].wind; let text = '', hot = false;
  if (w && Math.abs(s.wind) > 12) text = s.wind > 0 ? '風　右へ ▶' : '◀ 左へ　風'; else if (w) text = '風むきが変わる';
  if (z) { const what = z.kind === 'train' ? '夜汽車' : '除夜の鐘'; hot = !!z.left; text = hot ? `${what}　いまは起きない` : `${what}まで ${Math.ceil(z.till)}`; }
  if ($('sign').textContent !== text) $('sign').textContent = text; $('sign').classList.toggle('hot', hot);
}
function move() { let m = (keys.has('ArrowRight') || keys.has('KeyD') || keys.has('right') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') || keys.has('left') ? 1 : 0); if (!m && drag !== null) { const d = drag - s.cart.x; if (Math.abs(d) > 6) m = Math.max(-1, Math.min(1, d / 24)); } return m; }
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; const play = body.dataset.screen === 'play';
  acc += dt; while (acc >= 1 / 60) { acc -= 1 / 60; const x = s.cart.x; if (play) step(s, { move: move(), blow: blowing }, 1 / 60); else if (body.dataset.screen === 'title') step(s, demo.bot(s, demo.mem), 1 / 60); else s.time += 1 / 60; if (play) { creak += Math.abs(s.cart.x - x); if (creak > 13) { creak = 0; sound.play('creak'); if (has('nagi') && Math.random() < .4) sound.play('chime'); } for (const e of s.events) react(e); } s.events.length = 0; }
  if (body.dataset.screen === 'title' && s.over && dawn >= 1) show();
  sound.scene({ warm: play && busy(s), radio: play && has('hiroi'), wind: play ? s.wind : 0, snow: !!NIGHTS[n].snow }); if (play && !s.over) sign(); else if ($('sign').textContent) $('sign').textContent = '';
  if (play && !s.over) { if (s.hold !== null) sound.breath((radius(s.hold) - R_MIN) / (R_MAX - R_MIN)); else sound.breath(null); if (n === 0 && !seen.has('blow') && Math.abs(s.cart.x - NIGHTS[0].start) > 24) once('blow', 30); $('keys').classList.toggle('wait', busy(s)); if (tipT > 0 && (tipT -= dt) <= 0) $('tip').textContent = ''; }
  if (s.over && (s.over === 'dawn' || !play && body.dataset.screen === 'title') && dawn < 1) { dawn = Math.min(1, dawn + dt / 5); pal = colors(A, dawn); }
  const c = camera(s, F.vw, F.vh); cam.fx = (cam.fx ?? c.x) + (c.x - (cam.fx ?? c.x)) * Math.min(1, dt * 5); cam.x = Math.round(cam.fx); cam.y = c.y;
  render(F, A, s, cam, s.time, { dawn, calm: calmQ.matches, gifts: gifts() }); for (let i = 0; i < out.length; i++) out[i] = pal[F.px[i]]; g.putImageData(img, 0, 0);
  // せりふ。同じ所で二人が話すときは、あとの人のを上に積む
  const W = innerWidth, laid = []; labels = labels.filter((l) => {
    if (l.dead) return false; if ((l.life -= dt) <= 0) { l.el.remove(); return false; }
    const who = l.follow && s.guests.find((q) => q.id === l.id); if (who) l.x = who.x;
    const w = l.el.offsetWidth, h = l.el.offsetHeight, x = Math.round(Math.max(8, Math.min(W - w - 8, (l.x - cam.x) * scale - w / 2))); let y = Math.round((l.y - cam.y) * scale - h - 6);
    for (let hit; (hit = laid.find((q) => x < q.x + q.w + 6 && q.x < x + w + 6 && y < q.y + q.h + 8 && q.y < y + h + 8));) y = hit.y - h - 8;
    y = Math.max(96, y); laid.push({ x, y, w, h }); l.el.style.transform = `translate(${x}px,${y}px)`; return true; });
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
const VOL = ['音 大', '音 小', '音 なし'], volume = (v) => { save.vol = v; $('mute').textContent = VOL[v]; $('mute').setAttribute('aria-label', `音量。いまは${VOL[v].slice(2)}`); sound.volume(v); }; $('mute').addEventListener('click', () => { volume((save.vol + 1) % 3); store(); sound.start(); });
$('start').addEventListener('click', () => open(0)); $('again').addEventListener('click', () => open(n)); $('next').addEventListener('click', () => { if (s.over === 'shut') open(n); else if (n + 1 < NIGHTS.length) open(n + 1); else title(); }); $('pick').addEventListener('click', title); for (const id of ['book', 'book2']) $(id).addEventListener('click', notebook); $('close').addEventListener('click', () => $('notes').close());
addEventListener('pointerdown', () => { if (/suspended|interrupted/.test(sound.state) && !document.hidden) sound.start(); }, true);   // 電話や別の画面のあとで、音が止まったままにしない

try {
  const [town, cart, people, info] = await Promise.all([image('town.png'), image('cart.png'), image('people.png'), fetch(new URL('../assets/people.json', import.meta.url)).then((r) => { if (!r.ok) throw Error(r.status); return r.json(); })]);
  A = createAssets({ town, cart, people, info }); $('start').disabled = false; $('start').textContent = '屋台を引く'; volume(save.vol); title();
  requestAnimationFrame(loop);
} catch (e) { console.error(e); $('start').textContent = '読み込めませんでした'; tip(`通信を確認して、もう一度開いてください。（${e.message}）`, 1e9); }
