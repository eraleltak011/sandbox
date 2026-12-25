// 版の印(?v=…)。絵や台本を替えたら index.html と、ここと story.js の印を同じ値に上げる。古い絵と新しい台本が混ざるのを防ぐ
import * as T from './script.js?v=1225p'; import * as St from './story.js?v=1225p'; import { Screen, sheet, retry, shift, makeLuts, toRgba, W as WORLD, H } from './gfx.js?v=1225p'; import { createAudio } from './audio.js?v=1225p'; import { effect } from './mood.js?v=1225p'; import { person, SPOTS, RATE, LOOP } from './crowd.js?v=1225p'; import { createLife } from './life.js?v=1225p'; import { veil } from './veil.js?v=1225p';
const $ = (id) => document.getElementById(id), body = document.body, A = new URL('../assets/', import.meta.url).href, calm = matchMedia('(prefers-reduced-motion: reduce)');
const CAST = ['mio', 'saeko', 'kuga'], FACES = ['mio', 'saeko', 'kuga', 'kuga2'], MOOD = { calm: 0, smile: 1, shut: 2, wow: 3, sad: 4, talk: 5 };
const VER = new URL(import.meta.url).search, json = (f) => retry(() => fetch(A + f + VER).then((r) => r.json())), art = {}, clips = {}, geo = {};
const [pal, audio] = await Promise.all([json('palette.json'), createAudio(), ...['home', 'street', 'city', 'furugi', 'sangai', 'gai', 'izakaya', 'club'].map(async (n) => { geo[n] = await json(n + '.json'); }), ...['shop', 'home', 'home_off', 'home_fx', 'street', 'city', 'jackets', 'logo', 'cat', 'furugi', 'furugi_front', 'gai', 'izakaya', 'izakaya_front', 'club', 'club_front', 'sangai', 'sangai_front', 'keeper', 'sanban', ...CAST].map(async (n) => { art[n] = await sheet(A + n + '.png' + VER); }), ...FACES.map(async (n) => { art['face_' + n] = await sheet(A + 'face_' + n + '.png' + VER); }), ...['cat', 'keeper', 'clerk', ...CAST].map(async (n) => { clips[n] = await json(n + '.json'); })]).catch((e) => { $('load').textContent = '読み込めませんでした。電波のよいところで、ページを開き直してください。'; throw e; });
art.whale = 1 + pal.names.indexOf('denim') * 5;
const luts = makeLuts(pal), idx = (n, l) => 1 + pal.names.indexOf(n) * 5 + l, live = Float32Array.from(luts.none), rgba = toRgba(live), scr = new Screen($('view')), CW = 72, CH = 104;
const DECK = { x: 640, plate: [640, 119] }, HOME = { mio: [232, 184], kuga: [536, 191], saeko: [846, 192] };
let S = St.fresh(), scale = 3, viewW = 384, cam = 300, time = 0, raining = 1, spin = 0, arm = 0, neon = true, lampOn = true, busy = false, flash = 0;
const actor = (x, y) => ({ x, y, flip: false, dist: 0, clip: 'idle', t: 0, goal: null, then: null, speak: 0, bark: null });
const me = actor(480, 200), guests = {}, keys = new Set(), log = [];
globalThis.shop = { get S() { return S; }, get look() { return look; }, me, guests, audio, ms: [], get cam() { return cam; }, get busy() { return busy; } };
// いまいる場所。題字のあいだは店を見せる
const PL = () => body.dataset.screen === 'title' ? 'shop' : S.place, PW = () => PL() === 'shop' ? WORLD : geo[PL()].w, LIM = () => PL() === 'shop' ? [40, WORLD - 30] : [22, PW() - 22];
// 外(雨が降る場所)と、ひさしの下。roof は [x0,x1] ひとつか、その並び
const OUT = { street: 1, gai: 1 }, dry = (P, x) => { const r = geo[P]?.roof ?? []; return (typeof r[0] === 'number' ? [r] : r).some(([a, b]) => x >= a && x <= b); }, wetAt = (x) => !!OUT[PL()] && !dry(PL(), x);
// 自宅だけの状態。保存はしない: 部屋でかけている曲、電気スタンド、冷蔵庫があいている時刻、寝ているか
let homeRec = null, hLamp = true, fridgeT = 0, asleep = false, sleptAt = 0, lampWas = true;
// ---- 服: 1着ずつの絵(w_<枠>_<形>.png)に、色の番号と近さが入っている。近いほうを残して重ね、1枚のシートにしてから描く。形ごとの絵は、着たときに読む
// 絵は着替えの枠(c_top, c_in, c_in2 縞, c_bot, c_hat, c_shoe)の番号で焼いてあり、着ている色の番号へ置き換える
const ITEM = Object.fromEntries(T.CLOTHES.map((c) => [c.id, c])), mapOf = (w) => { const m = Uint8Array.from({ length: 256 }, (_, i) => i); for (const [slot, col] of Object.entries(w)) for (let k = 0; k < 5; k++) m[idx(slot, k)] = idx(col, k); return m; };
const SLOTS = ['hat', 'acc', 'top', 'in', 'bot', 'shoe'];
function fitOf(w) {
  const t = ITEM[w.top], b = ITEM[w.bot] ?? ITEM[T.WEAR0.bot], i = ITEM[w.in] ?? ITEM[T.WEAR0.in], h = ITEM[w.hat], a = ITEM[w.acc], s = ITEM[w.shoe] ?? ITEM[T.WEAR0.shoe], top = 't_' + (t?.shape ?? 'tee');
  const head = t?.shape === 'disc' ? (h ? ['h_' + h.shape, 'h_hoodd'] : ['h_hood']) : ['h_' + (h?.shape ?? 'curls')], acc = a ? ['a_' + a.shape] : [];   // フードは、帽子がなければかぶる
  return { map: mapOf({ c_top: t?.color ?? 'must', c_in: i.color, c_in2: i.stripe ?? i.color, c_bot: b.color, c_hat: h?.color ?? 'brick', c_shoe: s.color }), keys: ['body', 'b_' + b.shape, 's_' + s.shape, top, ...acc, ...head].map((k) => 'w_' + k), fkeys: ['body', top, ...acc, ...head].map((k) => 'wf_' + k) };
}
function mix(L) { const { w, h } = L[0], d = new Uint8Array(w * h), z = new Uint8Array(w * h); for (const s of L) for (let i = 0; i < d.length; i++) if (s.d[i] && s.z[i] > z[i]) { d[i] = s.d[i]; z[i] = s.z[i]; } return { w, h, d }; }
const CR = await json('crowd.json'), mobs = {};
// 雑踏。席の表(crowd.js の SPOTS)から、その場所の人を作る。絵は初めて要るときに読む
function crowdOf(P) { return (mobs[P] ??= (SPOTS[P] ?? []).map((s, i) => { const p = person(s.seed ?? i * 131 + 7, CR, { style: P, ...s }), map = mapOf(p.colors); if (s.dim) for (let k = 1; k < 256; k++) map[k] = shift(map[k], s.dim); const m = { ...s, p, map, arts: null, ph: i * 1.7 }; Promise.all(p.keys.map(need)).then((a) => { m.arts = a; }); return m; })); }
const need = async (k) => (art[k] ??= await sheet(A + k + '.png' + VER, /^wf?_/.test(k))), keeperMap = mapOf({ c_top: 'olive', c_in: 'tee', c_in2: 'tee', c_bot: 'black' });
let look, trial = null, shopFit = false;
async function dress(w = S.wear) { const f = fitOf(w), n = f.keys.length, a = await Promise.all([...f.keys, ...f.fkeys].map(need)); look = { ...f, arts: [mix(a.slice(0, n))], face: mix(a.slice(n)) }; }
await dress(T.WEAR0).catch(() => { $('load').textContent = '読み込めませんでした。通信を確かめて、もう一度開いてください。'; throw Error('服の絵が読めない'); }); art.clerk = look.arts[0];
const lineOf = (id) => T.RECORDS.find((r) => r.id === id), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

// ---- 画面の大きさ: 店の絵は整数倍。残りは下の会話欄
function fit() {
  const d = devicePixelRatio || 1, vw = innerWidth * d, vh = innerHeight * d, tall = innerHeight > innerWidth;
  const n = Math.max(1, Math.floor(tall ? Math.min(vh * 0.56 / H, vw / 172) : Math.min(vh * 0.82 / H, vw / 300)));
  scale = n / d; viewW = Math.min(WORLD, Math.ceil(innerWidth / scale)); scr.size(viewW, H); const c = $('view'); c.style.width = viewW * scale + 'px'; c.style.height = H * scale + 'px'; c.style.left = Math.max(0, (innerWidth - viewW * scale) / 2) + 'px';
  const top = tall ? Math.min(64, Math.max(0, innerHeight - H * scale - 260)) : 0; $('stage').style.top = top + 'px'; $('stage').style.height = H * scale + 'px'; const rest = innerHeight - H * scale - top; $('panel').style.minHeight = Math.max(rest, tall ? 200 : 118) + 'px'; body.classList.toggle('tall', tall);
  document.documentElement.style.setProperty('--big', 60 * Math.max(2, Math.floor(Math.min(innerWidth / (tall ? 90 : 210), innerHeight / (tall ? 270 : 130)))) + 'px'); paintLogo();
}
function paint(cv, s, sx, w, h, k, lut = rgba, flip = false, map = null, sy = 0) { cv.width = w; cv.height = h; cv.style.width = w * k + 'px'; cv.style.height = h * k + 'px'; const g = cv.getContext('2d'), im = g.createImageData(w, h), o = new Uint32Array(im.data.buffer); const ss = Array.isArray(s) ? s : [s]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (const q of ss) { const u = q.d[(y + sy) * q.w + sx + (flip ? w - 1 - x : x)]; if (u) v = u; } o[y * w + x] = v ? lut[map ? map[v] : v] : 0; } g.putImageData(im, 0, 0); }
const BASE = toRgba(Float32Array.from(pal.base.flatMap((h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255))));
function paintLogo() { paint($('logo'), art.logo, 0, art.logo.w, art.logo.h, Math.max(1, Math.floor(Math.min(innerWidth * 0.8, 460, innerHeight * 0.62) / art.logo.w * (devicePixelRatio || 1)) / (devicePixelRatio || 1)), BASE); }

// ---- 会話
let skip = null, talking = null;
const faceKey = (who) => who === 'me' ? 'clerk' : who === 'kuga' && S.ok.kuga ? 'kuga2' : who;
function face(who, mood) { const c = $('face'), me_ = who === 'me', fa = me_ ? look.face : art['face_' + faceKey(who)]; if (!who || !fa) { c.hidden = true; return; } c.hidden = false; const k = body.classList.contains('tall') ? Math.max(1, Math.floor(scale * (devicePixelRatio || 1) * 0.6)) / (devicePixelRatio || 1) : scale; paint(c, fa, MOOD[mood] * 96, 96, 104, k, rgba, me_, me_ ? look.map : null); c.style.left = who === 'me' ? 'auto' : `max(8px, calc(50% - ${Math.min(innerWidth / 2, 560)}px))`; c.style.right = who === 'me' ? `max(8px, calc(50% - ${Math.min(innerWidth / 2, 560)}px))` : 'auto'; }
function openTalk(on) { $('talk').hidden = !on; $('idle').hidden = on; $('panel').classList.toggle('on', on); if (!on) face(null); audio.duck(on); }
async function say([who, text, mood = 'calm']) {
  talking = who; $('who').textContent = T.NAMES[who]; $('sr').textContent = (T.NAMES[who] ? T.NAMES[who] + '、' : '') + text; log.push([who, text]); $('picks').replaceChildren(); $('next').classList.add('wait'); $('next').hidden = false;
  const chars = [...text].map((c) => Object.assign(document.createElement('i'), { textContent: c })); $('line').replaceChildren(...chars); $('line').ariaHidden = 'true';
  const a = who === 'me' ? me : guests[who]; let n = 0, done = false, full = false; if (a) a.speak = 1;
  await new Promise((ok) => { let t0 = performance.now(), blinked = -1; skip = () => { if (!full) full = true; else { done = true; ok(); } };
    const tick = (now) => { if (done) return; const want = full || calm.matches ? chars.length : Math.min(chars.length, Math.floor((now - t0) / 1000 * 32)); while (n < want) { chars[n].style.opacity = 1; if (who && n % 3 === 0 && !/[、。……「」？！（）]/.test(chars[n].textContent)) audio.shot('voice_' + who, { gain: 0.8 }); n++; }
      const m = n < chars.length && mood !== 'shut' && mood !== 'wow' && Math.floor(now / 110) % 2 ? 'talk' : mood; if (m !== blinked) { face(who, m); blinked = m; } if (n >= chars.length) { full = true; if (a) a.speak = 0; $('next').classList.remove('wait'); } requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  skip = null; talking = null; if (a) a.speak = 0; audio.shot('tap', { gain: 0.6 });
}
function pick(choices) { $('next').hidden = true; return new Promise((ok) => { $('picks').replaceChildren(...choices.map(([t, v]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', (e) => { e.stopPropagation(); audio.shot('pick'); log.push(['me', '（' + t + '）']); $('picks').replaceChildren(); ok(v); }); return b; })); if (!lastTouch) $('picks').firstChild.focus({ preventScroll: true }); }); }
async function run(it) { busy = true; keys.clear(); me.goal = null; openTalk(true); let r = it.next(); while (!r.done) { for (const l of r.value.lines) await say(l); r = it.next(r.value.choices ? await pick(r.value.choices) : undefined); } openTalk(false); busy = false; save(); hint(); $('view').focus({ preventScroll: true }); return r.value; }
const lines = (l) => run((function* () { yield { lines: l }; })());
function hint() {
  const left = St.PEOPLE.filter((p) => S.here.includes(p) && !S.met[p]).map((p) => p), last = S.phase === 'last', P = S.place;
  $('open').hidden = !(P === 'shop' && !S.open && S.phase === 'shop');
  $('hint').textContent = P === 'sangai' ? '三階の服屋。鏡の前で、試着できる。' : P === 'izakaya' ? '居酒屋。常連が、静かに飲んでいる。' : P === 'club' ? '地下のクラブ。平日の夜、人はまばら。' : P === 'gai' ? '繁華街。雨でも、灯りは減らない。' : P === 'furugi' ? '古着屋。鏡の前で、試着できる。' : P === 'home' ? '一服するなら、換気扇の下で。支度ができたら、玄関から出る。' : P === 'street' ? (S.open ? '軒先。中の音が、少しだけ届く。' : '通りを右へ。店は、いちばん奥。') : !S.open ? '看板とランプをつけて、一枚かける。支度ができたら、開店する。' : last ? '最後の一枚を、棚から選ぶ。' : !S.played.length ? '棚まで歩いて、好きな一枚を選ぶ。' : left.length ? '新しいお客さんに話しかける。' : S.here.length ? '話を聴いて、探している曲を見つける。' : '雨の音がする。';
  const rid = P === 'shop' ? S.rec : P === 'home' ? homeRec : null, r = rid && lineOf(rid); $('now').textContent = P !== 'shop' && !r ? T.PLACE[P] : r ? `いまの曲　${r.title}（${r.kind}）` : 'いまの曲　なし'; $('cover').hidden = !r; if (r) { paint($('cover'), art.jackets, T.RECORDS.indexOf(r) * 60, 60, 60, 1, BASE); $('cover').style.width = $('cover').style.height = ''; }
}

// ---- 歩いて、触る
const THING = [['window', 98, 30, 228, 102, '窓'], ['stand', 88, 118, 20, 56, '傘立て'], ['bench', 112, 150, 200, 28, 'ベンチ'], ['neon', 340, 16, 28, 28, '看板'], ['clock', 532, 24, 22, 22, '時計'], ['cat', 698, 86, 36, 28, 'モノラル'], ['register', 564, 100, 34, 32, 'レジ'], ['amp', 688, 110, 52, 22, 'アンプ'], ['plant', 730, 124, 44, 54, '植木'], ['poster', 828, 30, 48, 70, 'ポスター'], ['sofa', 806, 118, 92, 56, 'ソファ'], ['lamp', 928, 50, 32, 128, 'ランプ'], ['speaker', 764, 84, 36, 90, 'スピーカー'], ['speaker', 900, 84, 28, 90, 'スピーカー']];
const REACH = [['crate', 344, 40, 186, 136, 'レコードを選ぶ'], ['deck', 606, 108, 74, 26, 'プレーヤー']];
// 絵の中の、あとから触れるようにした物。[id, x, y, 幅, 高さ]
const MORE = { furugi: [], sangai: [], gai: [], izakaya: [], club: [], home: [['h_cactus', 84, 90, 18, 28], ['h_jacket', 114, 136, 22, 38], ['h_poster', 148, 44, 48, 32], ['h_desk', 214, 146, 36, 32]],
  street: [['s_pole', 136, 0, 14, 172], ['s_can', 219, 144, 16, 28], ['s_bus', 248, 54, 30, 118], ['s_bench', 285, 130, 66, 42], ['s_post', 614, 102, 30, 70], ['s_house', 646, 48, 40, 124], ['s_plant', 687, 150, 22, 22], ['s_window', 757, 82, 116, 62], ['s_board', 843, 147, 17, 22], ['s_stand', 925, 125, 22, 48], ['s_gai', 940, 64, 20, 108]] };
const LIFT = 348;   // 雑居ビルのエレベーターの前
function spots() {
  const P = S.place; if (P !== 'shop') { const g = geo[P], had = new Set(MORE[P].map((t) => t[0])); const onBed = me.face === 'sit' && me.x === SEAT.h_bed[0]; return [...g.things.filter((t) => !had.has(t[0])), ...MORE[P], ...(P === 'home' && g.lamp ? [['h_lamp', ...g.lamp]] : [])].map(([id, x, y, w, h]) => { const b = { id, box: [x, y, w, h], top: Math.max(30, y - 2), label: id === 'h_bed' && asleep ? '起きる' : id === 'h_bed' && onBed ? '横になる' : id === 'h_radio' ? (homeRec ? '曲を止める' : '曲をかける') : T.LABEL[id] ?? '見る' };
    if (id === 'h_radio') return { ...b, x: x + w / 2, radio: true };
    if (id === 'h_jacket' || id === 'f_mirror' || id === 'n_mirror') return { ...b, x: id === 'h_jacket' ? x + w / 2 : g.mirror, closet: true }; if (id === 'f_counter' || id === 'n_counter') return { ...b, x: g.keeper - 58, keeper: true };
    if (id === 's_gai') return { ...b, x: 936, to: 'gai', at: geo.gai.back + 24 }; if (id === 'g_back') return { ...b, x: g.back, to: 'street', at: 926 };
    if (id === 'g_zakkyo') return { ...b, x: LIFT, to: 'sangai', at: geo.sangai.start }; if (id === 'n_door') return { ...b, x: g.exit, to: 'gai', at: LIFT };
    if (id === 'g_izakaya' || id === 'g_club') { const to = id.slice(2); return { ...b, x: x + w / 2, to, at: geo[to].start }; } if (id === 'z_door' || id === 'k_door') { const [, X, , Wd] = geo.gai.things.find((t) => t[0] === (id === 'z_door' ? 'g_izakaya' : 'g_club')); return { ...b, x: g.exit, to: 'gai', at: X + Wd / 2 }; }
    if (id === 's_furugi') return { ...b, x: g.furugi, to: 'furugi', at: geo.furugi.start }; if (id === 'f_door') return { ...b, x: g.exit, to: 'street', at: geo.street.furugi };
    return id === 'h_door' ? { ...b, x: g.exit, to: 'street', at: geo.street.home } : id === 's_home' ? { ...b, x: g.home, to: 'home', at: geo.home.exit } : id === 's_shop' ? { ...b, x: g.shop, to: 'shop', at: 62 } : id === 'h_fan' ? { ...b, x: g.smoke, smoke: true } : { ...b, thing: true, x: SEAT[id]?.[0] ?? (id === "h_fridge" ? 406 : x + w / 2) }; }); }
  const o = S.here.filter((p) => guests[p]?.home).map((p) => ({ id: p, who: p, x: guests[p].x, box: [guests[p].x - 16, guests[p].y - 92, 32, 94], top: guests[p].y - (p === 'mio' && sits() ? 70 : 94), label: T.NAMES[p] + 'と話す' }));
  for (const [id, x, y, w, h, label] of REACH) o.push({ id, x: id === 'crate' ? null : DECK.x, x0: x + 12, x1: x + w - 12, box: [x, y, w, h], top: id === 'crate' ? 122 : 106, label });
  o.push({ id: 'door', x: 62, to: 'street', at: geo.street.shop, box: [24, 34, 62, 140], top: 60, label: '外に出る' });
  for (const [id, x, y, w, h, label] of THING) o.push({ id, thing: true, x: SEAT[id]?.[0] ?? x + w / 2, box: [x, y, w, h], top: Math.max(30, y - 2), label }); return o;
}
const near = (s) => s.x == null ? Math.max(0, s.x0 - me.x, me.x - s.x1) : Math.abs(s.x - me.x);
function nearest() { let b = null, bd = 1e9; for (const s of spots()) { if (s.thing) continue; const d = near(s) + (!s.who ? 8 : (s.x > me.x) !== me.flip ? -50 : 0); if (near(s) < (s.who ? 54 : 30) && d < bd) { b = s; bd = d; } } if (b) return b; for (const s of spots()) if (s.thing && near(s) < 18 && near(s) < bd) { b = s; bd = near(s); } return b; }
function go(x, then) { const [lo, hi] = LIM(); if (ACTS[me.face]) me.face = null; me.goal = Math.max(lo, Math.min(hi, x)); me.then = then; }
function use(s) {
  if (asleep) return wake(); if (me.face === 'smoke') return;
  if (s.id === 'h_bed' && me.face === 'sit' && me.x === SEAT.h_bed[0]) return sleep();
  const side = s.who ? (me.x < s.x ? -1 : 1) * (s.who === 'mio' ? 40 : 36) : 0, x = SEAT[s.id] ? SEAT[s.id][0] : s.x == null ? Math.max(s.x0, Math.min(s.x1, me.x)) : s.x + side;
  go(x, async () => {
    if (s.who) { me.flip = me.x > s.x; guests[s.who].turn = me.x < s.x; const it = St.talk(S, s.who), was = S.ok[s.who]; focus = (me.x + s.x) / 2; await run(watch(it, s.who)); focus = null; guests[s.who].turn = null; guests[s.who].bark = null; if (!was && S.ok[s.who]) await found(); }
    else if (s.id === 'crate') openCrate(); else if (s.id === 'deck') { if (S.rec) { audio.stop(); St.play(S, null); hint(); drop(false); } else { me.face = 'up'; say1('回っていない。棚から一枚。'); } }
    else if (s.closet) openCloset(S.place === 'home' ? false : S.place); else if (s.keeper) { me.flip = false; const L = S.place === 'sangai' ? T.SANBAN : T.KEEPER, k = S.place === 'sangai' ? 'n_keeper' : 'f_keeper', n = S.seen[k] ?? 0; S.seen[k] = n + 1; await lines(L[n % L.length]); }
    else if (s.to) travel(s.to, s.at); else if (s.smoke) smoke(); else if (s.radio) { if (homeRec) { audio.stop(); homeRec = null; hint(); } else openCrate(); } else touch(s.id);
  });
}
function* watch(it, who) { let r = it.next(); while (!r.done) { const a = yield r.value; r = it.next(a); } }
const ACTS = { sit: [4, 2, 1], crouch: [4, 3, 1], gaze: [4, 1.5, 1], drink: [6, 3, 0], stretch: [6, 3.2, 0], reach: [4, 6, 0] };
const DO = { h_lamp: 'crouch', h_bed: 'sit', bench: 'sit', sofa: 'sit', h_radio: 'crouch', h_shelf: 'crouch', plant: 'crouch', stand: 'crouch', h_jacket: 'crouch', h_window: 'gaze', window: 'gaze', s_window: 'gaze', h_cactus: 'gaze', h_desk: 'drink', neon: 'reach', lamp: 'reach', clock: 'reach', poster: 'reach', h_poster: 'reach', h_calendar: 'reach', cat: 'reach', s_board: 'crouch' };
const SEAT = { h_bed: [70, 184], bench: [150, 184], sofa: [880, 182] };
function act(name, sec) { if (!clips.clerk[name]) return; Object.assign(me, { face: name, t: 0, until: time + sec }); idleT = 0; }
let thought = null, idleT = 0;
function say1(t) { thought = { t, until: time + 1.6 + t.length * 0.09 }; $('sr').textContent = t; }
function touch(id) {
  const l = T.THINGS[id === 's_sign' && neon ? 's_sign_on' : id], n = S.seen[id] ?? 0; if (!l) return; S.seen[id] = n + 1; say1(l[n % l.length]);
  const d = DO[id], seat = SEAT[id], taken = seat && Object.values(guests).some((g) => Math.abs(g.x - seat[0]) < 44); if (d && !(d === 'sit' && taken)) { act(d, d === 'sit' ? 1e9 : ACTS[d][2] ? 4 : 2.6); if (d === 'sit') { me.x = seat[0]; me.flip = false; } }
  if (id === 'cat') { audio.shot(n % 4 === 3 ? 'cat' : 'purr'); } if (id === 'register') audio.shot('register'); if (id === 'door') audio.shot('bell', { gain: 0.6 }); if (id === 'neon') { neon = !neon; audio.shot('click'); } if (id === 'lamp') { lampOn = !lampOn; audio.shot('click'); } if (id === 's_vend') audio.shot('click', { gain: 0.6 }); if (id === 'h_lamp') { hLamp = !hLamp; audio.shot('click'); }
  if (id === "h_fridge") { me.flip = false; fridgeT = time + 4.6; audio.shot('click', { gain: 0.7 }); setTimeout(() => { if (fridgeT > time && !me.moving && !busy) act('drink', 2.6); }, 900); }
}
// ---- 寝る、起きる
function sleep() { asleep = true; sleptAt = time; lampWas = hLamp; hLamp = false; me.face = null; me.goal = me.then = null; keys.clear(); audio.shot('click', { gain: 0.5 }); say1(T.SLEEP.in); }
function wake() { if (!asleep || time - sleptAt < 1) return; const long = time - sleptAt > 20; asleep = false; hLamp = lampWas; keys.clear(); act('sit', 1e9); me.x = SEAT.h_bed[0]; me.flip = false; say1(T.SLEEP.out[long ? 1 : 0]); }

// ---- 場所を移る、店をあける、一服する
const stage = $('stage'); stage.style.transition = 'opacity .28s';
/** 雨と曲の聴こえ方を、いる場所に合わせる */
function air() { const P = S.place, k = S.phase === 'end' ? 0 : S.phase === 'last' ? 0.4 : 1; raining = S.phase === 'end' ? 0 : S.phase === 'last' ? 0.35 : 1; audio.rain(k * (P === 'home' ? 0.55 : P === 'furugi' ? 0.5 : P === 'sangai' ? 0.4 : P === 'izakaya' ? 0.45 : P === 'club' ? 0.12 : OUT[P] ? 1.3 : 1)); audio.far(P === 'shop' ? 1 : P === 'home' ? 0.8 : P === 'furugi' ? 0.08 : P === 'street' ? 0.2 : 0.03); }
async function travel(to, at) {
  if (to === 'home' && S.open) return say1('店をあけたまま、帰るわけにはいかない。');
  const from = S.place; busy = true; keys.clear(); audio.shot([to, from].some((p) => p === 'shop' || p === 'furugi') ? 'bell' : 'click', { gain: 0.6 }); stage.style.opacity = 0; await wait(300);
  if (from === 'home') { if (homeRec) audio.stop(false); homeRec = null; asleep = false; fridgeT = 0; } if (to === 'home' && S.rec) { audio.stop(false); St.play(S, null); drop(false); }
  S.place = to; Object.assign(me, { x: at, goal: null, then: null, face: null, moving: false, flip: to === 'home' || from === 'shop' }); puffs.length = 0; thought = null; cam = me.x - viewW / 2; air(); hint(); save(); stage.style.opacity = 1; await wait(260); busy = false;
  if (!S.seen['_' + to]) { S.seen['_' + to] = 1; if (to === 'shop') await lines(T.SCENES.arrive); else if (to === 'furugi' || to === 'sangai') await lines(T.SCENES[to]); else if (to === 'street') say1(T.SMOKE.out); else if (to === 'gai') say1(T.GAI); else if (T.ROOM[to]) say1(T.ROOM[to]); save(); }
}
$('open').addEventListener('click', () => { if (busy || S.open || S.place !== 'shop') return; $('open').hidden = true; go(64, async () => { me.flip = true; audio.shot('bell', { gain: 0.7 }); doorT = 0.6; St.openShop(S); neon = lampOn = true; await lines(T.SCENES.opened); }); });
const PACK = 5, puffs = []; let puffI = -1, wisp = 0;
function smoke() {
  if (S.smokes >= PACK) return say1(T.SMOKE.empty);
  const l = T.SMOKE[S.place], n = S.smokes++; Object.assign(me, { face: 'smoke', t: 0 }); puffI = -1; audio.shot('click', { gain: 0.5 }); setTimeout(() => { if (me.face === 'smoke') say1(S.smokes >= PACK ? T.SMOKE.last : l[n % l.length]); }, 1900); save();
}
const SMOKE_F = 0.45, tipAt = (i) => { const [tx, ty] = clips.clerk.tip[i]; return [me.x + (me.flip ? 36 - tx : tx - 36), me.y - 99 + ty]; };
function fume(dt, c) {
  if (me.face === 'smoke') { const i = Math.floor(me.t / SMOKE_F) % 8, [x, y] = tipAt(i); if (me.t > SMOKE_F * 16) me.face = null;
    if (i !== puffI) { puffI = i; if (clips.clerk.puff.includes(i)) for (let k = 0; k < 7; k++) puffs.push({ x: x + (me.flip ? -3 : 3) - Math.random() * 2, y: y - 1 + Math.random() * 3, vx: (me.flip ? -1 : 1) * (5 + Math.random() * 6), vy: -3 - Math.random() * 4, t: 0, life: 2.2 + Math.random(), big: 1 }); }
    if ((wisp -= dt) < 0) { wisp = 0.16; puffs.push({ x, y: y - 1, vx: Math.random() - 0.5, vy: -9, t: 0, life: 1.5, big: 0 }); } }
  const up = S.place === 'home' ? -4 : 0;
  for (let k = puffs.length - 1; k >= 0; k--) { const p = puffs[k]; if (!calm.matches) { p.t += dt; p.x += (p.vx + Math.sin(p.t * 3 + k) * 3) * dt; p.y += (p.vy + up) * dt; p.vx *= 1 - dt * 0.9; } if (p.t > p.life) { puffs.splice(k, 1); continue; }
    const a = p.t / p.life, r = p.big ? 1 + a * 3 : a > 0.5 ? 1 : 0; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (i * i + j * j > r * r + 1) continue; const X = Math.round(p.x) + i, Y = Math.round(p.y) + j; if (a > 0.45 && ((X + Y) & 1)) continue; if (a > 0.8 && (X & 1)) continue; scr.up(X - c, Y, 1); } }
}

// ---- レコード
let choice = 0;
// ---- 着替え。家では持っている服だけ、古着屋では店の服も試せて、決めると自分の物になる
function openCloset(inShop) { busy = true; me.goal = null; me.face = null; keys.clear(); shopFit = inShop; trial = { ...S.wear }; $('closet').hidden = false; $('fittitle').textContent = inShop ? '試着する' : '着替える'; $('fitok').textContent = inShop ? 'これを着て帰る' : 'これにする'; drawCloset(); $('fitok').focus({ preventScroll: true }); }
function drawCloset(note, at) {
  const own = new Set(S.closet);
  for (const slot of SLOTS) { const mk = (c) => { const b = document.createElement('button'), sw = document.createElement('i'); b.type = 'button'; b.className = 'chip' + (c && !own.has(c.id) ? ' new' : ''); b.ariaPressed = String((trial[slot] ?? null) === (c?.id ?? null)); const tint = (n) => '#' + pal.base[idx(n, 3)]; sw.style.background = !c ? 'none' : c.sub ? `linear-gradient(135deg, ${tint(c.color)} 52%, ${tint(c.sub)} 52%)` : tint(c.color); b.append(sw, c ? c.name : slot === 'hat' ? 'かぶらない' : slot === 'acc' ? 'つけない' : '着ない'); b.addEventListener('click', () => { audio.shot('flip'); trial[slot] = c?.id ?? null; drawCloset(c ? c.note : slot === 'hat' ? T.WEAR.nohat : slot === 'acc' ? T.WEAR.noacc : T.WEAR.bare, slot); }); return b; };
    $('fit_' + slot).replaceChildren(...(['top', 'hat', 'acc'].includes(slot) ? [mk(null)] : []), ...T.CLOTHES.filter((c) => c.slot === slot && (own.has(c.id) || shopFit === (c.shop ?? 'furugi'))).map(mk)); const row = $('fit_' + slot); row.hidden = row.previousElementSibling.hidden = slot === 'acc' && row.children.length < 2; }
  $('fitnote').textContent = note ?? (shopFit ? T.WEAR.shop : T.WEAR.home); if (at) $('fit_' + at).querySelector('[aria-pressed=true]')?.focus({ preventScroll: true });
  const f = fitOf(trial), t = trial; Promise.all(f.keys.map(need)).then((a) => { if (t !== trial) return; const m = mix(a), k = body.classList.contains('tall') ? 2 : 3; for (const [id, n] of [['fitme', clips.clerk.idle[0]], ['fitrear', clips.clerk.browse[0]]]) paint($(id), m, (n % 8) * CW + 12, 48, 102, k, rgba, false, f.map, (n >> 3) * CH); });   // 前と、うしろ
}
async function closeCloset(ok) {
  if ($('closet').hidden) return; $('closet').hidden = true; const t = trial; trial = null;
  if (ok) { const got = Object.values(t).filter((id) => id && !S.closet.includes(id)), same = SLOTS.every((k) => (t[k] ?? null) === (S.wear[k] ?? null)); S.closet.push(...got); S.wear = t; await dress(); save(); const n = S.seen._fit = (S.seen._fit ?? 0) + 1; if (!same) { audio.shot('click', { gain: 0.5 }); say1(got.length ? T.WEAR.got[n % 2] : T.WEAR.done[n % 2]); } }
  busy = false; $('view').focus({ preventScroll: true });
}
$('fitok').addEventListener('click', () => closeCloset(true)); $('fitback').addEventListener('click', () => closeCloset(false));
function openCrate(i = choice) { busy = true; me.goal = null; me.face = 'up'; $('crate').hidden = false; show(i); $('rack').children[i].focus({ preventScroll: true }); }
function closeCrate() { $('crate').hidden = true; me.face = null; busy = false; $('view').focus({ preventScroll: true }); }
function show(i) { choice = i; const r = T.RECORDS[i]; const c = $('big'); paint(c, art.jackets, i * 60, 60, 60, 1, BASE); c.style.width = c.style.height = ''; $('kind').textContent = r.kind; $('name').textContent = r.title; $('by').textContent = r.by; $('memo').textContent = r.note; [...$('rack').children].forEach((b, j) => { b.ariaPressed = j === i; b.classList.toggle('on', T.RECORDS[j].id === (S.place === 'home' ? homeRec : S.rec)); }); $('drop').textContent = S.place === 'home' ? 'この部屋でかける' : S.phase === 'last' ? '最後の一枚にする' : r.id === S.rec ? 'もう一度かける' : '針を落とす'; }
$('rack').replaceChildren(...T.RECORDS.map((r, i) => { const b = document.createElement('button'), c = document.createElement('canvas'); b.type = 'button'; b.ariaLabel = r.title; paint(c, art.jackets, i * 60, 60, 60, 1, BASE); c.style.width = c.style.height = '100%'; b.append(c); b.addEventListener('click', () => { if (i !== choice) audio.shot('flip'); show(i); }); return b; }));
$('back').addEventListener('click', () => { audio.shot('flip'); closeCrate(); });
$('drop').addEventListener('click', () => { const id = T.RECORDS[choice].id; closeCrate();
  if (S.place === 'home') { homeRec = id; audio.play(id); flash = 1; act('crouch', 1.4); hint(); const n = S.seen.h_radio ?? 0; S.seen.h_radio = n + 1; setTimeout(() => { if (homeRec === id && !busy) say1(T.THINGS.h_radio[n % T.THINGS.h_radio.length]); }, 1700); return; } busy = true; me.hold = true; go(DECK.x - 4, () => putOn(id)); });
let dropping = 0;
function drop(on) { dropping = on ? 1 : 0; }
async function putOn(id) {
  me.hold = false; me.face = 'drop'; me.t = 0; audio.play(id); await wait(700); St.play(S, id); drop(true); flash = 1; hint(); await wait(500); me.face = null; busy = false; save();
  for (const p of S.here) if (guests[p]?.home) setTimeout(() => { if (S.rec === id) guests[p].bark = { t: T.BARKS[id][p], until: time + 5.5 }; }, 900 + St.PEOPLE.indexOf(p) * 700);
  if (S.phase === 'last') return finale(id);
  if (S.played.length === 1) setTimeout(() => say1('よし。雨の音とも合う。'), 1500);
}
async function found() { if (!St.allFound(S)) return; busy = true; await wait(1400); S.phase = 'last'; air(); await lines(T.SCENES.last); }
async function finale(id) {
  busy = true; await wait(2600); raining = 0; audio.rain(0); await wait(900); await lines(St.ending(S, id)); busy = true; S.phase = 'end'; try { localStorage.removeItem('amayadori'); } catch { /* 保存できない環境 */ }
  for (const p of ['kuga', 'saeko', 'mio']) { const g = guests[p]; if (!g) continue; g.y = 192; g.home = false; g.goal = 54; g.then = () => { audio.shot('bell', { gain: 0.7 }); delete guests[p]; }; await wait(900); }
  await wait(3800); $('set').replaceChildren(...S.played.map((r) => { const li = document.createElement('li'), s = document.createElement('small'); li.textContent = lineOf(r).title; s.textContent = lineOf(r).kind; li.append(s); return li; })); $('tail').textContent = `雨はやんだ。最後の一枚は「${lineOf(id).title}」。${S.smokes ? `タバコは${S.smokes}本。` : ''}`; $('fin').hidden = false; body.dataset.screen = 'end'; $('again').focus({ preventScroll: true });
}

// ---- 客の出入り
const sits = () => { const b = audio.beat(); return !(b !== null && ['mirror', 'danchi'].includes(S.rec)); };
let doorT = 0;
function enter(p) { St.arrive(S, p); const g = (guests[p] = actor(54, 192)); g.home = false; doorT = 1.2; audio.shot('bell'); g.goal = HOME[p][0]; g.then = () => { g.home = true; g.y = HOME[p][1]; hint(); }; save(); }
function seat(p) { const g = (guests[p] = actor(...HOME[p])); g.home = true; }
let calmT = 0;
function director(dt) { if (busy || S.phase !== 'shop' || S.place !== 'shop' || body.dataset.screen !== 'play') { calmT = 0; return; } const p = St.nextGuest(S); if (!p) { calmT = 0; return; } calmT += dt; if (calmT > (p === 'mio' ? 5 : 3)) { calmT = 0; enter(p); } }

// ---- 1コマ
function walk(a, dt, speed) {
  let d = 0; if (a === me && asleep) { if (keys.size) wake(); return; } if (a === me && !busy) for (const k of keys) d += k; if (d && a === me) { a.goal = a.then = null; a.face = null; } if (!d && a.goal != null) { const l = a.goal - a.x; if (Math.abs(l) <= speed * dt + 0.5) { a.x = a.goal; a.goal = null; const f = a.then; a.then = null; f?.(); } else d = Math.sign(l); }
  a.moving = !!d; if (d) { a.flip = d < 0; const o = a.x; const [lo, hi] = a === me ? LIM() : [40, WORLD - 30]; a.x = Math.max(lo, Math.min(hi, a.x + Math.sign(d) * speed * dt)); const s0 = Math.floor(a.dist / 23); a.dist += Math.abs(a.x - o); if (Math.floor(a.dist / 23) !== s0) audio.shot('step', { gain: a === me ? 0.8 : 0.45, pan: Math.max(-1, Math.min(1, (a.x - cam - viewW / 2) / viewW * 1.4)) }); }
}
function pose(p, a, beat) {
  const g = beat === null || (PL() === 'home' ? homeRec : S.rec) === 'reizoko' ? -1 : Math.floor(beat / 2 * 8) % 8, C = clips[p], f8 = (n, sp = 3) => calm.matches ? 0 : Math.floor(time * sp + (p.length)) % n;
  if (p === 'clerk') { const wet = wetAt(a.x); if (a.moving) return [wet ? 'umb' : a.hold ? 'carry' : 'walk', Math.floor(a.dist / 46 * 8) % 8]; if (a.face === 'smoke') return ['smoke', Math.floor(a.t / SMOKE_F) % 8]; if (wet) return ['umbidle', f8(4)];
    const A = ACTS[a.face]; if (A && C[a.face]) { const i = Math.floor(a.t * A[1]); return [a.face, calm.matches ? (A[2] ? 0 : A[0] - 1) : A[2] ? i % A[0] : a.face === 'reach' ? Math.min(A[0] - 1, i) : Math.max(0, Math.min(A[0] - 1, i, Math.floor((a.until - time) * A[1])))]; } if (a.face === 'drop') return ['drop', Math.min(3, Math.floor(a.t * 4))]; if (a.face === 'up') return ['browse', f8(4, 4)]; if (a.speak) return ['talk', f8(4, 6)]; return g >= 0 && !busy ? ['groove', g] : ['idle', f8(4)]; }
  if (a.moving || !a.home) return ['walk', Math.floor(a.dist / 40 * 8) % 8];
  if (p === 'mio') { if (a.speak) return ['sittalk', f8(4, 6)]; if (!sits()) return ['groove', g]; return g >= 0 ? ['sitgroove', g] : ['sit', f8(4, 2)]; }
  if (p === 'saeko') { if (a.speak) return ['talk', f8(4, 6)]; if (S.rec === 'mirror' && g >= 0) return ['dance', Math.floor(beat / 4 * 8) % 8]; return g >= 0 ? ['groove', g] : ['idle', f8(4)]; }
  const n = S.ok.kuga ? '2' : ''; if (a.speak && n) return ['talk2', f8(4, 6)]; return g >= 0 ? ['groove' + n, g] : ['idle' + n, f8(4)];
}
let focus = null; const CWD = art.city.w, life = createLife({ scr, names: pal.names, art });
const fall = Array.from({ length: 150 }, () => ({ x: Math.random() * 990, y: Math.random() * 200, v: 190 + Math.random() * 90, l: 4 + (Math.random() * 5 | 0), end: 150 + Math.random() * 64 })), rings = [];
const drops = Array.from({ length: 130 }, () => ({ x: Math.random() * 320, y: Math.random() * 110, v: 150 + Math.random() * 90, l: 3 + (Math.random() * 4 | 0) })), beads = Array.from({ length: 26 }, () => ({ x: 104 + Math.random() * 214, y: 40 + Math.random() * 80, w: Math.random() * 6 }));
function draw(dt) {
  const P = PL(), c = Math.round(cam), beat = P === 'shop' || (P === 'home' && homeRec) ? audio.beat() : null, f = scr.f; f.fill(idx('black', 0)); scr.t.fill(0); scr.who = 0;
  // 窓の外
  const G = P === 'shop' ? [10, 34, 320, 110] : P === 'home' ? geo.home.glass : null;
  if (G) { const par = Math.round(c * 0.12) + (P === "home" ? 205 : 0), gh = Math.min(110, G[3]); for (let y = 0; y < gh; y++) for (let x = Math.max(0, G[0] - c); x < Math.min(viewW, G[0] + G[2] - c); x++) f[(y + G[1]) * viewW + x] = art.city.d[y * CWD + (((x + c - G[0] + par) % CWD + CWD) % CWD)];
    const N = geo.city, cpx = (X, Y, fn) => { if (Y < 0 || Y >= gh) return; for (let k = -1; k <= 1; k++) { const x = Math.floor(X) - par - c + k * CWD; if (x >= 0 && x < G[2]) fn(x + G[0] - c, Y + G[1]); } }, tt = calm.matches ? 0 : time;
    N.blink.forEach(([X, Y], i) => { const on = Math.sin(tt * 1.7 + i * 2.1) > 0.2; if (on) { cpx(X, Y, (x, y) => scr.up(x, y, 3)); for (const [i2, j2] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) cpx(X + i2, Y + j2, (x, y) => scr.up(x, y, 1)); } });
    N.flicker.forEach(([X, Y, w, h], i) => { const q = (tt * 0.9 + i * 3.3) % 9; if (q < 0.5 && Math.floor(q * 14) % 2 === 0) for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) cpx(X + k, Y + j, (x, y) => scr.up(x, y, -2)); });
    if (N.rail && !calm.matches) { const span = N.rail.x1 - N.rail.x0, L = 84, T0 = 26, p = (time % T0) / 7, dir = Math.floor(time / T0) % 2; if (p < 1) { const head = N.rail.x0 - L + (span + L * 2) * (dir ? 1 - p : p); for (let k = 0; k < L; k++) { const X = head + (dir ? k : -k); if (X < N.rail.x0 || X >= N.rail.x1) continue; const car = k % 28, win = car > 2 && car < 26 && car % 4 < 3; for (let j = 1; j <= 5; j++) cpx(X, N.rail.y - j, (x, y) => scr.px(x, y, car === 27 ? idx('black', 0) : j === 3 || j === 4 ? (win ? idx('lamp', 3) : idx('metal', 1)) : idx('metal', j === 5 ? 2 : 1))); } } }
    for (let i = 0; i < drops.length * raining; i++) { const d = drops[i]; if (!calm.matches) { d.y += d.v * dt; if (d.y > 112) { d.y = -6; d.x = Math.random() * 320; } } if (d.x < G[2]) for (let k = 0; k < d.l; k++) { const y = d.y + k; if (y >= 0 && y < gh) scr.up(d.x + G[0] - c, y + G[1], 1); } } }
  if (P === 'shop') {
    for (const b of beads) { if (!calm.matches && raining && (b.w -= dt) < 0) { b.y += 14 * dt; if (Math.random() < 0.02) b.w = 1 + Math.random() * 5; if (b.y > 122) { b.y = 38; b.x = 104 + Math.random() * 214; } } if (raining) { scr.up(b.x - c, b.y, 2); scr.up(b.x - c, b.y - 1, 1); } } }
  if (!calm.matches) life.behind(P, c, time);
  // 背景
  const sh = art[P === 'home' && !hLamp ? 'home_off' : P]; for (let y = 0; y < H; y++) for (let x = Math.max(0, -c), r = y * sh.w + c, q = y * viewW, x1 = Math.min(viewW, sh.w - c); x < x1; x++) { const v = sh.d[r + x]; if (v) f[q + x] = v; }
  if (!calm.matches) life.draw(P, sh, c, time, { me, neon, lamp: lampOn, lampOn: hLamp, beat }, dt);
  if (P === 'home' && geo.home.fx) { const X = geo.home.fx, k = hLamp ? 'on' : 'off';
    if (fridgeT) { if (time > fridgeT || Math.abs(me.x - 406) > 46) { fridgeT = 0; audio.shot('click', { gain: 0.4 }); } else { const q = X.fridge; scr.blit(art.home_fx, q[k][0], q[k][1], q.w, q.h, q.x - c, q.y); } }
    if (asleep) { const q = X.sleep, [sx, sy] = q[k][calm.matches ? 0 : Math.floor(time / 1.7) % 2]; scr.blit(art.home_fx, sx, sy, q.w, q.h, q.x - c, q.y); if (time - sleptAt > 5 && !thought && Math.floor(time / 6) !== Math.floor((time - dt) / 6)) say1(T.SLEEP.z[Math.floor(time / 6) % T.SLEEP.z.length]); } }
  { const g = geo[P], tt = calm.matches ? 0 : time;   // 切れかけの灯りのちらつきと、拍で明るくなる所(クラブ)
    (g?.flicker ?? []).forEach(([X, Y, w, h], i) => { const q = (tt * 0.9 + i * 3.7) % 8; if (q < 0.5 && Math.floor(q * 14) % 2 === 0) for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) scr.up(X + k - c, Y + j, -2); });
    if (g?.pulse && !calm.matches) g.pulse.forEach(([X, Y, w, h], i) => { if ((time * 2.07 + (i % 2) * 0.5) % 1 < 0.2) for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) scr.up(X + k - c, Y + j, 1); }); }
  if (OUT[P]) { const g = geo[P], ry = g.roofY ?? 70, under = (x) => dry(P, x);
    [].forEach(([X, Y, w, h], i) => { const q = (tt * 0.9 + i * 3.7) % 8; if (q < 0.5 && Math.floor(q * 14) % 2 === 0) for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) scr.up(X + k - c, Y + j, -2); });
    if (P === 'street' && !neon) { const [, x, y, w, h] = g.things.find((t) => t[0] === 's_sign'); for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) scr.up(i - c, j, -2); }
    for (let i = 0; i < fall.length * raining; i++) { const d = fall[i]; if (!calm.matches) { d.y += d.v * dt; d.x -= d.v * dt * 0.08; if (d.y > d.end) { if (d.end > 172 && !under(d.x)) rings.push({ x: d.x, y: d.end, t: 0 }); d.y = -8; d.x = Math.random() * 990; d.end = 150 + Math.random() * 64; } } if (under(d.x) && d.y > ry) continue; for (let k = 0; k < d.l; k++) scr.up(d.x - c, d.y + k, 1); }
    for (let k = rings.length - 1; k >= 0; k--) { const o = rings[k]; o.t += dt; if (o.t > 0.3) { rings.splice(k, 1); continue; } const w = 1 + Math.floor(o.t * 10); scr.up(o.x - w - c, o.y, 1); scr.up(o.x + w - c, o.y, 1); if (o.t < 0.1) scr.up(o.x - c, o.y - 1, 2); } }
  if (P === 'shop') {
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
  { const k = beat === null ? (time % 40 < 25 ? 'sit' : 'sleep') : ['reizoko', 'kujira'].includes(S.rec) ? 'sleep' : 'nod', [o, n] = clips.cat[k], i = k === 'nod' ? Math.floor(beat * 4) % 4 : calm.matches ? 0 : Math.floor(time * (k === 'sleep' ? 0.8 : 2.5)) % n; scr.who = 1; scr.blit(art.cat, (o + i) * 40, 0, 40, 34, 716 - 20 - c, 112 - 31); scr.who = 0; }
  }
  if (P === 'sangai') { const K = geo.sangai, on = talking === 'sanban', n = clips.keeper[on ? 'talk' : 'idle'][0] + (calm.matches ? 0 : Math.floor(time * (on ? 6 : 2.4)) % 4); scr.who = 1; scr.blit(art.sanban, n * CW, 0, CW, CH, K.keeper - 36 - c, K.keeperY - 99); scr.who = 0; }
  if (P === 'furugi') { const K = geo.furugi, n = clips.keeper[talking === 'keeper' ? 'talk' : 'idle'][0] + (calm.matches ? 0 : Math.floor(time * (talking === 'keeper' ? 6 : 2.4)) % 4); scr.who = 1; scr.blit(art.keeper, (n % 8) * CW, (n >> 3) * CH, CW, CH, K.keeper - 36 - c, (K.keeperY ?? 180) - 99, { map: keeperMap }); scr.who = 0; scr.blit(art.furugi_front, 0, 0, art.furugi_front.w, H, -c, 0); }
  if (SPOTS[P]) { const L = crowdOf(P), mob = (m) => { if (!m.arts) return; const [s0, len] = CR.clips[m.clip], gap = LOOP[m.clip] ? 0 : 7, t = calm.matches ? 0 : (time * (m.rate ?? RATE[m.clip] ?? 2) + m.ph * 3) % (len + gap), n = s0 + (t < len ? Math.floor(t) : 0), x = m.x - 36 - c; if (x < -CW || x > viewW) return;
      if (m.layer !== 'back') for (let w = -11; w <= 11; w++) for (let j = -1; j <= 1; j++) if (Math.abs(w) < 11 - Math.abs(j) * 4) scr.up(m.x + w - c, m.y + j, -1);
      scr.who = 1; for (const a of m.arts) scr.blit(a, (n % 8) * CW, (n >> 3) * CH, CW, CH, x, m.y - 99, { map: m.map, flip: !!m.flip }); scr.who = 0; };
    for (const m of L) if (m.layer === 'back') mob(m); const f = art[P + '_front']; scr.blit(f, 0, 0, f.w, H, -c, 0); for (const m of L) if (m.layer !== 'back') mob(m); }
  if (P === 'sangai' && !calm.matches) life.screen(c, time);
  // 人と床の映り込み
  const cast = (P === 'shop' ? [['clerk', me], ...Object.entries(guests)] : asleep ? [] : [['clerk', me]]).sort((a, b) => a[1].y - b[1].y);
  for (const [p, a] of cast) { const shs = p === 'clerk' ? look.arts : [art[p]], map = p === 'clerk' ? look.map : null, [k, i] = pose(p, a, beat), n = clips[p][k][0] + i, sx = (n % 8) * CW, sy = (n >> 3) * CH, flip = p === 'clerk' || a.moving || !a.home ? a.flip : a.turn == null ? false : p === 'mio' ? a.turn : !a.turn, x = a.x - (flip ? CW - 1 - 36 : 36) - c;
    if (x < -CW || x > viewW) continue; const hm = P === 'home', dim = hm && !hLamp ? -1 : 0, ox = hm ? 5 : 0;   // 自宅: 影は右下へ落ち、灯りの近くだけ芯が濃い。消灯中は人も1段暗い
    for (let w = -13; w <= 13; w++) for (let j = -1; j <= 1; j++) if (Math.abs(w) < 13 - Math.abs(j) * 4) scr.up(a.x + ox + w - c, a.y + j + (hm ? 1 : 0), -1);
    if (hm && hLamp && Math.abs(a.x - 248) < 100) for (let w = -8; w <= 8; w++) for (let j = 0; j <= 1; j++) if (Math.abs(w) < 8 - j * 3) scr.up(a.x + 3 + w - c, a.y + j + 1, -1);
    if (!(p === 'mio' && a.home && sits()) && !(p === 'clerk' && a.face === 'sit')) for (const sh of shs) scr.blit(sh, sx, sy + 84, CW, 16, x, a.y + 1, { flip, mirror: true, up: -2 + dim, dither: true, map }); scr.who = p === 'clerk' ? 2 : 1; for (const sh of shs) scr.blit(sh, sx, sy, CW, CH, x, a.y - 99, { flip, map, up: dim }); scr.who = 0; }
  fume(dt, c); veil(scr, rgba, pal, P, c);
}
const bubbles = $('over');
function overlay() {
  const L = parseFloat($('view').style.left) || 0, at = (x, y) => [L + (x - Math.round(cam)) * scale, y * scale], out = [];
  if (S.place === 'shop') for (const [p, a] of Object.entries(guests)) if (a.bark && !busy) { if (time > a.bark.until) a.bark = null; else out.push([a.bark.t, a.x, a.y - (p === 'mio' && sits() ? 72 : 97), a.bark.t.startsWith('（') ? 'quiet' : '']); }
  if (thought) { if (time > thought.until || busy) thought = null; else out.push([thought.t, me.x, me.y - 97, 'quiet']); }
  while (bubbles.children.length > out.length) bubbles.lastChild.remove(); while (bubbles.children.length < out.length) bubbles.append(document.createElement('span'));
  const put = []; out.forEach(([t, x, y, k], i) => { const e = bubbles.children[i], [X, Y] = at(x, y); if (e.textContent !== t) e.textContent = t; e.className = k; const w = e.offsetWidth / 2 + 6; e.style.left = Math.max(w, Math.min(innerWidth - w, X)) + 'px'; let l = +e.style.left.slice(0, -2), T0 = Y - 4; for (const q of put) if (Math.abs(q.l - l) < q.w + w && Math.abs(q.t - T0) < 28) T0 = q.t - 28; put.push({ l, w, t: T0 }); e.style.top = T0 + 'px'; });
  const b = $('act'), s = !busy && body.dataset.screen === 'play' && me.goal == null && !thought && me.face !== 'smoke' ? nearest() : null; b.hidden = !s; if (s) { const t = s.id === 'deck' && S.rec ? '針を上げる' : s.label; if (b.textContent !== t) b.textContent = t; const [X, Y] = at(s.x ?? me.x, Math.min(104, Math.max(s.top, 84))), w = b.offsetWidth / 2 + 6; b.style.left = Math.max(w, Math.min(innerWidth - w, X)) + 'px'; b.style.top = Math.max(96, Y - 8) + 'px'; }
}
let prev = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - prev) / 1000), t0 = performance.now(); prev = now; time += dt; me.t += dt; flash = Math.max(0, flash - dt * 1.5); const scrn = body.dataset.screen;
  if (ACTS[me.face] && (time > me.until || busy)) me.face = null; me.y = me.face === 'sit' ? SEAT[Object.keys(SEAT).find((k) => SEAT[k][0] === me.x)]?.[1] ?? 184 : 200;
  if (scrn === 'play' && !busy && !me.moving && !me.face && !asleep && me.goal == null && !thought && !wetAt(me.x)) { if ((idleT += dt) > 16) act('stretch', 2.4); } else if (me.face !== 'stretch') idleT = 0;
  if (scrn !== 'title') { walk(me, dt, 92); for (const g of Object.values(guests)) walk(g, dt, 82); director(dt); } else cam = 250 + Math.sin(time * 0.06) * 240;
  const pw = PW(); if (scrn !== 'title') { const want = Math.max(0, Math.min(pw - viewW, (focus ?? me.x) - viewW / 2 + (focus ? 0 : me.moving ? (me.flip ? -24 : 24) : 0))); cam += (want - cam) * Math.min(1, dt * 4); } cam = pw <= viewW ? (pw - viewW) / 2 : Math.max(0, Math.min(pw - viewW, cam));
  const target = luts[PL() === 'home' ? homeRec ?? 'none' : S.rec && dropping && PL() === 'shop' ? S.rec : 'none']; let moved = false; for (let i = 3; i < live.length; i++) { const d = target[i] - live[i]; if (Math.abs(d) > 0.002) { live[i] += d * Math.min(1, dt * 2.2); moved = true; } } if (moved) toRgba(live, rgba);
  draw(dt); overlay(); shop.ms.push(performance.now() - t0); if (shop.ms.length > 400) shop.ms.shift(); requestAnimationFrame(frame);
}

// ---- 入力
let lastTouch = false; const DIR = { ArrowLeft: -1, ArrowRight: 1, a: -1, d: 1 }, modal = () => !$('crate').hidden || !$('closet').hidden || !$('fin').hidden || $('book').open;
$('view').addEventListener('pointerdown', (e) => {
  lastTouch = e.pointerType === 'touch'; if (body.dataset.screen !== 'play') return; if (skip) return skip(); if (busy) return; if (asleep) return wake(); const r = $('view').getBoundingClientRect(), x = (e.clientX - r.left) / scale + cam, y = (e.clientY - r.top) / scale, pad = lastTouch ? 6 : 0;
  const hit = spots().filter((s) => x >= s.box[0] - pad && x < s.box[0] + s.box[2] + pad && y >= s.box[1] - pad && y < s.box[1] + s.box[3] + pad).sort((a, b) => (a.who ? 0 : 1) - (b.who ? 0 : 1) || a.box[2] * a.box[3] - b.box[2] * b.box[3])[0]; me.face = null;
  if (hit) { if (hit.id === 'crate' && y > 44 && y < 116) { const i = Math.floor((x - 368) / 37) + (y > 80 ? 4 : 0); if (x > 368 && i >= 0 && i < 8) choice = i; } use(hit); } else go(x, null);
});
$('act').addEventListener('click', () => { const s = nearest(); if (s && !busy) use(s); });
$('talk').addEventListener('pointerdown', (e) => { lastTouch = e.pointerType === 'touch'; if (!e.target.closest('#picks,#next')) skip?.(); }); $('next').addEventListener('click', () => skip?.());
addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey) { keys.clear(); return; } lastTouch = false; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (!$('closet').hidden) { if (k === 'Escape') closeCloset(false); return; }
  if (!$('crate').hidden) { if (k === 'Escape') { closeCrate(); return; } if (DIR[k] && e.target.closest?.('#rack')) { const i = (choice + DIR[k] + 8) % 8; audio.shot('flip'); show(i); $('rack').children[i].focus(); e.preventDefault(); } return; }
  if (modal() || body.dataset.screen !== 'play') return; if ((k === ' ' || k === 'Enter') && !e.target.closest?.('#picks,#bar,#act')) { e.preventDefault(); if (e.repeat) return; if (skip) skip(); else if (!busy) { const s = nearest(); if (s) use(s); } return; } if (DIR[k]) { if (e.target.closest?.('#picks')) { const b = [...$('picks').children], i = b.indexOf(e.target); b[(i + DIR[k] + b.length) % b.length].focus(); } else keys.add(DIR[k]); e.preventDefault(); } });
addEventListener('keyup', (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys.delete(DIR[k]); }); addEventListener('blur', () => keys.clear());
$('log').addEventListener('click', () => { $('pages').replaceChildren(...log.slice(-150).map(([w, t]) => { const p = document.createElement('p'), b = document.createElement('b'); b.textContent = T.NAMES[w]; p.append(b, t); return p; })); if (!log.length) $('pages').textContent = 'まだ何も話していない。'; $('book').showModal(); $('pages').scrollTop = 1e6; }); $('shut').addEventListener('click', () => $('book').close());
function setMute(m) { audio.mute(m); $('mute').ariaPressed = m; $('mute').textContent = m ? '音 なし' : '音 あり'; try { localStorage.setItem('amayadori.mute', m ? '1' : '0'); } catch { /* 保存できない環境 */ } } $('mute').addEventListener('click', () => setMute(!audio.muted)); try { if (localStorage.getItem('amayadori.mute') === '1') setMute(true); } catch { /* 同上 */ }
function save() { if (S.phase !== 'end') try { localStorage.setItem('amayadori', JSON.stringify(S)); } catch { /* 保存できない環境でも遊べる */ } }
function reset() { S = St.fresh(); for (const p of St.PEOPLE) delete guests[p]; Object.assign(me, actor(geo.home.start, 200)); log.length = 0; raining = 1; drop(false); neon = lampOn = false; busy = false; homeRec = null; hLamp = true; fridgeT = 0; asleep = false; puffs.length = 0; thought = null; stage.style.opacity = 1; }
async function begin() { $('fin').hidden = true; audio.stop(false); reset(); await dress(); body.dataset.screen = 'play'; await audio.start(); air(); hint(); cam = me.x - viewW / 2; await wait(500); await lines(T.SCENES.home); }
$('start').addEventListener('click', begin); $('again').addEventListener('click', begin);
let saved = null; try { saved = JSON.parse(localStorage.getItem('amayadori')); if (!(saved && Array.isArray(saved.here) && (saved.played.length || saved.place))) saved = null; } catch { saved = null; } $('resume').hidden = !saved;
$('resume').addEventListener('click', async () => { reset(); S = { ...St.fresh(), ...saved }; if (!saved.place) { S.place = 'shop'; S.open = true; } if (!geo[S.place] && S.place !== 'shop') S.place = 'home'; neon = lampOn = S.open; S.wear = { ...T.WEAR0, ...S.wear }; for (const id of T.OWN) if (!S.closet.includes(id)) S.closet.push(id); await dress(); me.x = S.place === 'shop' ? 690 : S.place === 'home' ? geo.home.start : S.place === 'furugi' || S.place === 'sangai' ? geo[S.place].start : S.place === 'gai' ? geo.gai.back + 40 : S.place === 'izakaya' || S.place === 'club' ? geo[S.place].start : geo.street.shop - 60; me.flip = S.place !== 'home'; S.here.forEach(seat); body.dataset.screen = 'play'; await audio.start(); air(); cam = me.x - viewW / 2; if (S.rec) { audio.play(S.rec); drop(true); } if (St.allFound(S) && S.phase === 'shop' && S.place === 'shop') await found(); hint(); });
addEventListener('resize', fit); document.addEventListener('visibilitychange', () => { audio.pause(document.hidden); prev = performance.now(); });
fit(); hint(); openTalk(false); $('load').remove(); body.dataset.screen = 'title'; requestAnimationFrame(frame);
