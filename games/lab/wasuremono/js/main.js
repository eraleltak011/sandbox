// 画面と操作。遊びの計算は core.js、言葉は words.js
import { begin, better, RULE } from './core.js'; import { PEOPLE, ITEMS, PLACE, TAKO, YADO } from './words.js'; import { open } from './view.js'; import { time } from './life.js'; import { sound } from './sound.js';
const $ = (id) => document.getElementById(id), KEY = 'wasuremono-best', still = matchMedia('(prefers-reduced-motion: reduce)'), OWNER = Object.fromEntries(Object.entries(PEOPLE).map(([c, p]) => [p.gives, c])), kanji = (n) => '〇一二三四五'[n];
let town, view, g, mode = 'title', t = 0, last = 0, said = {}, queue = [], picks = null, shown = 0, line = null, acting = null, flash = 0, held = new Set();
const show = (m) => { mode = m; document.body.dataset.mode = m; for (const id of ['title', 'talk', 'shelf', 'end']) $(id).hidden = id !== m; if (m === 'walk') $('view').focus({ preventScroll: true }); };
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }, pic = (k) => { const c = el('canvas'); c.width = c.height = 16; view.icon(c.getContext('2d'), k, 0, 0); c.setAttribute('aria-hidden', 'true'); return c; };
const button = (label, run, k, cls = 'b') => { const b = el('button', null, cls); b.type = 'button'; if (k) b.append(pic(k)); b.append(label); b.onclick = run; return b; };
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, keep = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* 残せない所では、残さない */ } };
const phrase = (q) => (q.going ? PLACE.going : PLACE.here)(q.name), nameOf = (c) => g.met.has(c) ? PEOPLE[c].name : '？';

/** 話す。lines は { c 人, mood, text }、choices は話し終わりに出す選び先 */
function say(lines, choices = null) { queue = [...lines]; picks = choices; show('talk'); next(); }
function next() {
  if (line && shown < line.text.length) { shown = line.text.length; $('line').textContent = line.text; ready(); return; }
  line = queue.shift() ?? null; if (!line) { const after = picks; picks = null; acting = null; if (typeof after === 'function') after(); else show('walk'); return; }
  shown = still.matches ? line.text.length : 0; acting = line.act ? line.c : null; $('who').textContent = line.c ? line.c === 'tako' ? TAKO.name : line.c === 'yadokari' ? YADO.name : PEOPLE[line.c].name : ''; $('face').classList.toggle('none', !line.c); $('line').textContent = line.text.slice(0, shown); $('sr').textContent = line.text; $('picks').replaceChildren(); $('next').hidden = false; ready();
}
/** 言い終わったら、選び先を出す */
function ready() { if (!line || shown < line.text.length || queue.length || !Array.isArray(picks) || $('picks').childElementCount) return; $('next').hidden = true; $('picks').replaceChildren(...picks.map((q) => button(q.label, () => { picks = null; line = null; q.run(); }, q.item))); $('picks').firstChild.focus({ preventScroll: true }); }
const walkOn = () => { acting = null; line = null; show('walk'); };

const DO = {
  talk({ char: c }) {
    g.face(c); const P = PEOPLE[c], dusk = P.dusk && g.clock < 18.5 && !said[`dusk-${c}`], n = dusk ? 0 : (said[c] = (said[c] ?? -1) + 1), tip = g.tip(c), given = g.done.some((d) => d.char === c);
    if (dusk) said[`dusk-${c}`] = true;
    say([{ c, mood: given ? 'smile' : 'normal', text: dusk ? P.dusk : P.talk[n % P.talk.length] }, { c, text: P.saw(PEOPLE[tip.char].name, phrase(tip)) }], g.bag.length ? [...g.bag.map((k) => ({ label: `${ITEMS[k].name}を渡す`, item: k, run: () => hand(k, c) })), { label: 'またね', run: walkOn }] : null);
  },
  host({ char: c }) {
    if (c === 'yadokari') { say([{ c, text: YADO.hello }, { c, text: g.watch().map((q) => YADO.saw(PEOPLE[q.char].name, phrase(q))).join('\n') }, { c, text: YADO.tail, mood: 'smile' }]); return; }
    said.tako = (said.tako ?? -1) + 1; const L = g.bag.map((k) => ({ label: `${ITEMS[k].name}のことをきく`, item: k, run: () => say([{ c, text: ITEMS[k].more }]) })); if (g.shelf.length) L.push({ label: '棚を見る', run: DO.shelf });
    say([{ c, text: TAKO.idle[said.tako % TAKO.idle.length], act: true }], L.length ? [...L, { label: 'またね', run: walkOn }] : null);
  },
  shelf() {
    const row = (k, had) => { const li = el('li'), d = el('div'), b = el('b', ITEMS[k].name); d.append(b, el('span', ITEMS[k].look)); const go = button(had ? '戻す' : '持つ', () => { if (had ? g.back(k) : g.take(k)) sound.take(); DO.shelf(); hud(); }); go.disabled = !had && g.bag.length >= RULE.carry; go.setAttribute('aria-label', `${ITEMS[k].name}を${had ? '棚に戻す' : '持つ'}`); li.append(pic(k), d, go); return li; };
    $('things').replaceChildren(...g.bag.map((k) => row(k, true)), ...g.shelf.map((k) => row(k, false))); show('shelf');
  },
  enter({ room }) { sound.door(); g.enter(room); if (!said[room]) { said[room] = true; } }, exit() { sound.door(); g.exit(); },
};
function hand(k, c) {
  if (g.give(k, c)) { sound.right(); hud(); const left = g.items.length - g.done.length; say([{ c, mood: 'smile', text: PEOPLE[c].thanks, act: true }, ...(left ? [{ text: `${ITEMS[k].name}は、持ち主のところへ帰った。残りは${kanji(left)}つ。` }] : [])], () => g.over ? finish() : walkOn()); }
  else { sound.wrong(); flash = 2.4; hud(); const L = PEOPLE[c].no; said[`no-${c}`] = (said[`no-${c}`] ?? -1) + 1; say([{ c, mood: 'trouble', text: L[said[`no-${c}`] % L.length] }, { text: '話しこんで、二十分たった。' }], () => g.over ? finish() : walkOn()); }
}
function finish() {
  const n = g.done.length, all = g.over === 'all', c = 'tako'; if (!all) sound.bell(); g.where = 'sento'; Object.assign(g.me, { x: 122, y: 150, dir: -1, moving: false }); g.path = [];
  say((all ? TAKO.all : n ? TAKO.some : TAKO.none).map((text, i) => ({ c, text, mood: all || i ? 'smile' : 'normal' })), () => {
    sound.milk(); acting = 'driver'; const mine = { n, at: g.clock, wrong: g.wrong }, was = read(), top = better(mine, was) ? mine : was; keep(top);
    $('how').textContent = all ? '五つとも、届いた夜' : n ? `${kanji(n)}つ、届いた夜` : '歩いただけの夜'; $('score').textContent = `${all ? `${time(g.clock)}に配り終えた` : '夜の十二時に、のれんが下りた'}。人ちがいは${g.wrong}回。`;
    $('done').replaceChildren(...g.items.map((k) => { const ok = g.done.some((d) => d.item === k), li = el('li', null, ok ? '' : 'no'); li.append(pic(k), el('span', ok ? `${ITEMS[k].name}は、${PEOPLE[OWNER[k]].name}へ` : `${ITEMS[k].name}は、まだ番台に`)); return li; }));
    $('best').textContent = !was ? '' : top === mine ? 'いままでで、いちばんいい夜。' : `いちばんいい夜は、${was.n}つ${was.n === g.items.length ? `、${time(was.at)}` : ''}。`; show('end'); $('again').focus({ preventScroll: true });
  });
}
function hud() {
  $('clock').textContent = time(g.clock); $('clock').classList.toggle('late', g.clock >= 23 || flash > 0); $('count').textContent = `${g.done.length}/${g.items.length}`; $('count').setAttribute('aria-label', `届けた数 ${g.items.length}つのうち${g.done.length}つ`);
  const key = g.bag.join(); if ($('bag').dataset.key === key) return; $('bag').dataset.key = key; $('bag').replaceChildren(...Array.from({ length: RULE.carry }, (_, i) => { const k = g.bag[i], b = button('', () => mode === 'walk' && say([{ text: `${ITEMS[k].name}。${ITEMS[k].look}` }]), k, ''); b.disabled = !k; b.setAttribute('aria-label', k ? `${ITEMS[k].name}をよく見る` : '空き'); return b; }));
}
const label = (q) => ({ talk: () => g.met.has(q.char) ? `${PEOPLE[q.char].name}と話す` : '話しかける', host: () => q.char === 'tako' ? '番台と話す' : '店主と話す', shelf: () => '忘れ物の棚を見る', enter: () => `${town.doors[q.room].name}に入る`, exit: () => '外へ出る' })[q.do]();
const doIt = () => { if (mode === 'talk') { if (!$('next').hidden) next(); return; } if (mode !== 'walk') return; const q = g.near()[0]; if (q) DO[q.do](q); };

/** 押した所にあるもの。人、戸口、棚、番台の順に見る */
function target(x, y) {
  const p = g.seen().filter((q) => Math.abs(q.x - x) < 17 && y < q.y + 7 && y > q.y - 54).sort((a, b) => b.y - a.y)[0]; if (p) return { do: 'talk', char: p.char, at: [p.x, p.y] };
  if (g.where === 'town') { for (const [room, d] of Object.entries(town.doors)) { const b = town.props.find((q) => q.name === d.prop); if (x > b.x && x < b.x + b.w && y > b.y + 20 && y < b.base + 4) return { do: 'enter', room, at: d.out }; } return null; }
  const r = town.rooms[g.where], h = r.host; if (r.shelf && g.shelf.length && x > 10 && x < 116 && y > 18 && y < 52) return { do: 'shelf', at: [92, 140] }; if (Math.abs(x - h.at[0]) < 46 && y > h.line - 50 && y < h.at[1] + 14) return { do: 'host', char: h.char, at: h.stand }; if (x > 126 && x < 194 && y > 160) return { do: 'exit', at: [160, 168] }; return null;
}
const DIR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; t += dt; flash = Math.max(0, flash - dt); sound.hum(dt, mode === 'title');
  if (mode === 'walk') { const dir = [0, 0]; for (const k of held) { dir[0] += DIR[k][0]; dir[1] += DIR[k][1]; } const act = g.tick(dt, dir); if (g.over) finish(); else if (act) DO[act.do](act); }
  if (mode === 'talk' && line && shown < line.text.length) { const a = Math.floor(shown); shown = Math.min(line.text.length, shown + dt * 34); if (Math.floor(shown) !== a) { $('line').textContent = line.text.slice(0, Math.floor(shown)); if (Math.floor(shown) % 3 === 0) sound.talk(); } ready(); }
  const title = mode === 'title', where = title ? 'town' : g.where, busy = mode !== 'walk' && !title, ppl = (title ? g.people : [...g.seen(), g.me]).map((p) => busy && p.moving ? { ...p, moving: false } : p), at = title ? { x: 150, y: 150 } : { x: g.me.x, y: g.me.y, lift: !busy ? 0 : innerWidth < 521 ? 44 : where === 'town' ? 22 : 40 };
  view.draw({ where, at, people: ppl, acting: (p) => p.char === acting || (where === 'town' && p !== g.me && p.char !== 'driver' && !busy && g.working(p.char)), clock: g.clock, t, still: still.matches, shelf: g.shelf });
  if (mode === 'talk' && line?.c) view.face($('face').getContext('2d'), line.c, line.mood ?? 'normal', t, shown < line.text.length, still.matches);
  const near = mode === 'walk' ? g.near()[0] : null; $('act').hidden = !near; if (near && $('act').textContent !== label(near)) $('act').textContent = label(near);
  // いちばん近い人の上に、いましていること
  const who = mode === 'walk' ? g.seen().map((p) => [p, Math.hypot(p.x - g.me.x, p.y - g.me.y)]).filter((q) => q[1] < 96).sort((a, b) => a[1] - b[1])[0]?.[0] : null; $('tag').hidden = !who;
  if (who) { const text = g.doing(who.char), n = nameOf(who.char), key = n + text; if ($('tag').dataset.key !== key) { $('tag').dataset.key = key; $('tag').replaceChildren(el('b', n), el('br'), text); } const [x, y] = view.toScreen(who.x, who.y - 56), w = $('tag').offsetWidth, h = $('tag').offsetHeight; $('tag').style.transform = `translate(${Math.round(Math.max(6, Math.min(innerWidth - w - 6, x - w / 2)))}px,${Math.round(Math.max(58, y - h))}px)`; }
  if (!title) hud(); requestAnimationFrame(tick);
}
const fresh = (seed = Date.now() % 2147483) => { g = begin(town, OWNER, seed); said = {}; acting = null; line = null; $('bag').dataset.key = '-'; };
const start = () => { sound.start(); say(TAKO.open.map((text, i) => ({ c: 'tako', text, mood: i === 0 ? 'smile' : 'normal' })), DO.shelf); };
try {
  town = await (await fetch(new URL('../assets/town.json', import.meta.url))).json(); view = await open(town, $('view')); view.fit('town'); fresh(+new URLSearchParams(location.search).get('seed') || undefined); addEventListener('resize', () => { view.fit(); });
  $('start').disabled = false; $('start').textContent = '忘れ物を見に行く'; $('start').onclick = start; $('again').onclick = () => { fresh(); start(); }; $('next').onclick = next; $('close').onclick = walkOn; $('act').onclick = doIt;
  $('mute').onclick = () => { sound.on = !sound.on; $('mute').textContent = sound.on ? '音 あり' : '音 なし'; $('mute').setAttribute('aria-pressed', String(!sound.on)); };
  $('view').addEventListener('pointerdown', (e) => { if (mode === 'talk') { if (!$('next').hidden) next(); return; } if (mode !== 'walk') return; const [x, y] = view.toWorld(e.clientX, e.clientY), q = target(x, y); g.go(...(q?.at ?? [x, y]), q); if (q && !g.path.length) { g.goal = null; DO[q.do](q); } });
  addEventListener('keydown', (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (DIR[k] && mode === 'walk') { held.add(k); e.preventDefault(); } if ((k === ' ' || k === 'Enter') && !e.repeat && !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement)) { e.preventDefault(); doIt(); } if (k === 'Escape' && mode === 'shelf') walkOn(); });
  addEventListener('keyup', (e) => held.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key)); addEventListener('blur', () => held.clear()); requestAnimationFrame(tick);
  if (/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) globalThis.play = { get g() { return g; }, get mode() { return mode; }, OWNER, hand, DO, finish };
} catch (e) { $('start').textContent = '町の絵が読めませんでした。読みこみ直してください。'; console.error(e); }
