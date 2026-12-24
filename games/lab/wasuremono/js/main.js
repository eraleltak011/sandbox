// 画面と操作。遊びの計算は core.js、言葉は words.js
import { begin, better, after, RULE } from './core.js'; import { PEOPLE, ITEMS, PLACE, TAKO, YADO, HABIT, THINGS, GOSSIP, NIGHT, STORY } from './words.js'; import { open } from './view.js'; import { time } from './life.js'; import { sound } from './sound.js';
const $ = (id) => document.getElementById(id), KEY = 'wasuremono-book', still = matchMedia('(prefers-reduced-motion: reduce)'), CHARS = Object.keys(PEOPLE), KINDS = Object.keys(NIGHT), kanji = (n) => '〇一二三四五六七八九十'[n];
let town, view, g, mode = 'title', t = 0, last = 0, said = {}, queue = [], picks = null, shown = 0, line = null, acting = null, from = 'walk', flash = 0, toast = 0, notes = [], kind = 'futsu', book = { night: 1, hearts: {}, met: [], best: null, next: 'futsu' }, held = new Set();
const show = (m) => { mode = m; document.body.dataset.mode = m; for (const id of ['title', 'talk', 'shelf', 'end', 'book', 'dials']) $(id).hidden = id !== m; if (m === 'walk') $('view').focus({ preventScroll: true }); };
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }, pic = (k) => { const c = el('canvas'); c.width = c.height = 16; view.icon(c.getContext('2d'), k, 0, 0); c.setAttribute('aria-hidden', 'true'); return c; };
const button = (label, run, k, cls = 'b') => { const b = el('button', null, cls); b.type = 'button'; if (k) b.append(pic(k)); b.append(label); b.onclick = run; return b; };
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, keep = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* 残せない所では、残さない */ } };
const phrase = (q) => (q.going ? PLACE.going : PLACE.here)(q.name), knows = (c) => g.met.has(c) || g.known[c] === 'saw' || book.met.includes(c), nameOf = (c) => knows(c) ? PEOPLE[c].name : '？', hearts = (c) => book.hearts[c] ?? 0, total = () => CHARS.reduce((a, c) => a + hearts(c), 0);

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
    g.face(c); const P = PEOPLE[c], first = !said[`hi-${c}`], tonight = first && NIGHT[kind].say?.[c], dusk = first && !tonight && P.dusk && g.clock < 18.5, n = tonight || dusk ? 0 : (said[c] = (said[c] ?? -1) + 1), given = g.done.some((d) => d.char === c), tip = g.tip(c), who = PEOPLE[tip.char].name; said[`hi-${c}`] = true;
    say([{ c, mood: given || hearts(c) > 1 ? 'smile' : 'normal', text: tonight || (dusk ? P.dusk : P.talk[(n + book.night) % P.talk.length]) }, { c, text: tip.habit ? GOSSIP[c](who, HABIT[tip.habit].rumor) : P.saw(who, phrase(tip)) }], g.bag.length ? [...g.bag.map((k) => ({ label: `${ITEMS[k].name}を渡す`, item: k, run: () => hand(k, c) })), { label: 'またね', run: walkOn }] : null);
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
  if (g.give(k, c)) { sound.right(); hud(); const h = hearts(c), tale = STORY[c][h]; book.hearts[c] = Math.min(3, h + 1); keep(book); const left = g.items.length - g.done.length; say([{ c, mood: 'smile', text: PEOPLE[c].thanks, act: true }, ...(tale ? [{ c, mood: h === 1 ? 'normal' : 'smile', text: tale }] : []), ...(left ? [{ text: `${ITEMS[k].name}は、持ち主のところへ帰った。残りは${kanji(left)}つ。` }] : [])], () => g.over ? finish() : walkOn()); }
  else { sound.wrong(); flash = 2.4; hud(); const L = PEOPLE[c].no; said[`no-${c}`] = (said[`no-${c}`] ?? -1) + 1; say([{ c, mood: 'trouble', text: L[said[`no-${c}`] % L.length] }, { text: '話しこんで、二十分たった。' }], () => g.over ? finish() : walkOn()); }
}
function finish() {
  const n = g.done.length, all = g.over === 'all', c = 'tako'; book.met = [...new Set([...book.met, ...g.met])]; book.night++; book.next = after(kind);  if (!all) sound.bell(); g.where = 'sento'; Object.assign(g.me, { x: 122, y: 150, dir: -1, moving: false }); g.path = [];
  say((all ? TAKO.all : n ? TAKO.some : TAKO.none).map((text, i) => ({ c, text, mood: all || i ? 'smile' : 'normal' })), () => {
    sound.milk(); acting = 'driver'; const mine = { n, at: g.clock, wrong: g.wrong }, was = book.best, top = better(mine, was) ? mine : was; book.best = top; keep(book);
    $('how').textContent = all ? '七つとも、届いた夜' : n ? `${kanji(n)}つ、届いた夜` : '歩いただけの夜'; $('score').textContent = `${all ? `${time(g.clock)}に配り終えた` : '夜の十二時に、のれんが下りた'}。人ちがいは${g.wrong}回。`;
    $('done').replaceChildren(...g.items.map((k) => { const ok = g.done.some((d) => d.item === k), li = el('li', null, ok ? '' : 'no'); li.append(pic(k), el('span', ok ? `${ITEMS[k].name}は、${PEOPLE[g.owner[k]].name}へ` : `${ITEMS[k].name}は、まだ番台に`)); return li; }));
    $('best').textContent = !was ? '' : top === mine ? 'いままでで、いちばんいい夜。' : `いちばんいい夜は、${was.n}つ${was.n === g.items.length ? `、${time(was.at)}` : ''}。`; $('tales').textContent = total() >= 21 ? '町じゅうの昔ばなしを、ぜんぶ聞いた。' : `聞いた昔ばなしは、21のうち${total()}。次は${NIGHT[book.next].name}。`; show('end'); $('again').focus({ preventScroll: true });
  });
}
function hud() {
  $('clock').textContent = time(g.clock); $('clock').classList.toggle('late', g.clock >= 23 || flash > 0); $('count').textContent = `${g.done.length}/${g.items.length}`; $('count').setAttribute('aria-label', `届けた数 ${g.items.length}つのうち${g.done.length}つ`);
  const key = g.bag.join(); if ($('bag').dataset.key === key) return; $('bag').dataset.key = key; $('bag').replaceChildren(...Array.from({ length: RULE.carry }, (_, i) => { const k = g.bag[i], b = button('', () => mode === 'walk' && say([{ text: `${ITEMS[k].name}。${ITEMS[k].look}` }]), k, ''); b.disabled = !k; b.setAttribute('aria-label', k ? `${ITEMS[k].name}をよく見る` : '空き'); return b; }));
}
/** 手帳。見たことと聞いたこと、仲のよさ、昔ばなし */
function openBook() {
  $('pages').replaceChildren(...CHARS.map((c) => {
    const li = el('li'), f = el('canvas'), d = el('div'), how = g.known[c], h = hearts(c), head = el('p', null, 'nm'); f.width = f.height = 160; f.setAttribute('aria-hidden', 'true'); if (knows(c)) view.face(f.getContext('2d'), c, h > 1 ? 'smile' : 'normal', 1, false, true); else f.classList.add('no');
    head.append(el('b', nameOf(c)), el('span', '●'.repeat(h) + '○'.repeat(3 - h), 'dots')); head.lastChild.setAttribute('aria-label', `仲のよさ 3のうち${h}`); d.append(head, el('p', how ? `今夜は、${HABIT[g.habits[c].stop].note}${how === 'heard' ? '（うわさ）' : ''}` : '今夜の寄り道は、まだ知らない', how ? '' : 'sub'));
    if (h) { const t = el('details'), m = el('summary', '昔ばなし'); t.append(m, ...STORY[c].slice(0, h).map((v) => el('p', v))); d.append(t); } li.append(f, d); return li;
  })); show('book'); $('shut').focus({ preventScroll: true });
}
/** 手帳に書いたことを、上に短く出す */
const tell = (text) => { notes.push(text); };
const label = (q) => ({ talk: () => knows(q.char) ? `${PEOPLE[q.char].name}と話す` : '話しかける', host: () => q.char === 'tako' ? '番台と話す' : '店主と話す', shelf: () => '忘れ物の棚を見る', enter: () => `${town.doors[q.room].name}に入る`, exit: () => '外へ出る' })[q.do]();
const doIt = () => { if (mode === 'talk') { if (!$('next').hidden) next(); return; } if (mode !== 'walk') return; const q = g.near()[0]; if (q) DO[q.do](q); };

/** 押した所にあるもの。人、戸口、棚、番台の順に見る */
function target(x, y) {
  const p = g.seen().filter((q) => Math.abs(q.x - x) < 17 && y < q.y + 7 && y > q.y - 54).sort((a, b) => b.y - a.y)[0]; if (p) return { do: 'talk', char: p.char, at: [p.x, p.y] };
  if (g.where === 'town') { for (const [room, d] of Object.entries(town.doors)) { const b = town.props.find((q) => q.name === d.prop); if (x > b.x && x < b.x + b.w && y > b.y + 20 && y < b.base + 4) return { do: 'enter', room, at: d.out }; } return null; }
  const r = town.rooms[g.where], h = r.host; if (r.shelf && g.shelf.length && x > 10 && x < 116 && y > 18 && y < 52) return { do: 'shelf', at: [92, 140] }; if (Math.abs(x - h.at[0]) < 46 && y > h.line - 50 && y < h.at[1] + 14) return { do: 'host', char: h.char, at: h.stand }; if (x > 126 && x < 194 && y > 160) return { do: 'exit', at: [160, 168] }; return null;
}
const DIR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; t += dt; flash = Math.max(0, flash - dt);
  if (mode === 'walk') for (const q of g.news.splice(0)) if (q.how === 'saw' || q.first) { sound.note(); tell(`${PEOPLE[q.char].name}は今夜、${HABIT[q.stop].note}`); }
  const dk = g.dark(); if (mode === 'walk' && dk > 0 !== !!said.dark) { said.dark = dk > 0; tell(dk > 0 ? '町の灯りが、いっせいに消えた' : '灯りが、もどった'); sound.lights(dk > 0); }
  if ((toast -= dt) <= 0) { if (notes.length && mode === 'walk') { $('toast').textContent = notes.shift(); $('toast').hidden = false; toast = 3.4; } else $('toast').hidden = true; } if (mode !== 'walk') $('toast').hidden = true;
  if (mode === 'walk') { const dir = [0, 0]; for (const k of held) { dir[0] += DIR[k][0]; dir[1] += DIR[k][1]; } const act = g.tick(dt, dir); if (g.over) finish(); else if (act) DO[act.do](act); }
  if (mode === 'talk' && line && shown < line.text.length) { const a = Math.floor(shown); shown = Math.min(line.text.length, shown + dt * 34); if (Math.floor(shown) !== a) { $('line').textContent = line.text.slice(0, Math.floor(shown)); if (Math.floor(shown) % 3 === 0 && line.c) sound.talk(line.c); } ready(); }
  const title = mode === 'title' || (mode === 'dials' && from === 'title'), where = title ? 'town' : g.where, busy = mode !== 'walk' && !title, ppl = (title ? g.people : [...g.seen(), g.me]).map((p) => busy && p.moving ? { ...p, moving: false } : p), at = title ? { x: 150, y: 150 } : { x: g.me.x, y: g.me.y, lift: !busy ? 0 : innerWidth < 521 ? 44 : where === 'town' ? 22 : 40 };
  view.draw({ where, at, people: ppl, acting: (p) => p.char === acting || (where === 'town' && p !== g.me && p.char !== 'driver' && !busy && (g.working(p.char) || g.at(p.char) === 'odori')), clock: g.clock, t, still: still.matches, shelf: g.shelf, kind, dark: dk, stop: (p) => p.char === 'driver' ? null : g.at(p.char), hop: (p) => p.char !== 'driver' && g.at(p.char) === 'odori' });
  if (mode === 'talk' && line?.c) view.face($('face').getContext('2d'), line.c, line.mood ?? 'normal', t, shown < line.text.length, still.matches);
  const near = mode === 'walk' ? g.near()[0] : null; $('act').hidden = !near; if (near && $('act').textContent !== label(near)) $('act').textContent = label(near);
  // いちばん近い人の上に、いましていること
  const who = mode === 'walk' ? g.seen().map((p) => [p, Math.hypot(p.x - g.me.x, p.y - g.me.y)]).filter((q) => q[1] < RULE.sight).sort((a, b) => a[1] - b[1])[0]?.[0] : null; $('tag').hidden = !who;
  if (who) { const text = g.doing(who.char), n = nameOf(who.char), key = n + text; if ($('tag').dataset.key !== key) { $('tag').dataset.key = key; $('tag').replaceChildren(el('b', n), el('br'), text); } const [x, y] = view.toScreen(who.x, who.y - 56), w = $('tag').offsetWidth, h = $('tag').offsetHeight; $('tag').style.transform = `translate(${Math.round(Math.max(6, Math.min(innerWidth - w - 6, x - w / 2)))}px,${Math.round(Math.max(58, y - h))}px)`; }
  // 音。足音は、歩いた長さで鳴らす
  const foot = Math.floor(g.me.walked / 17); if (mode === 'walk' && foot !== said.foot) { if (said.foot != null) sound.step(g.where !== 'town' || (g.me.x > 522 && g.me.y > 240) ? 'wood' : kind === 'ame' ? 'wet' : 'stone'); said.foot = foot; }
  sound.tick({ mode, where: g.where, kind, clock: g.clock, dark: dk, fire: Math.max(0, 1 - Math.hypot(g.me.x - 288, g.me.y - 170) / 110) });
  if (!title) hud(); requestAnimationFrame(tick);
}
const fresh = (seed = Date.now() % 2147483) => { g = begin(town, THINGS, seed, kind); notes = []; toast = 0; said = {}; acting = null; line = null; $('bag').dataset.key = '-'; };
const start = () => { sound.start(); say(NIGHT[kind].open.map((text, i) => ({ c: 'tako', text, mood: i === 0 ? 'smile' : 'normal' })), DO.shelf); };
try {
  town = await (await fetch(new URL('../assets/town.json', import.meta.url))).json(); view = await open(town, $('view')); view.fit('town'); book = { ...book, ...(read() ?? {}) }; const ask = new URLSearchParams(location.search), seed = +ask.get('seed') || undefined, choose = (k) => { kind = k; fresh(seed); for (const b of $('kinds').children) b.setAttribute('aria-pressed', String(b.dataset.kind === k)); };
  $('kinds').replaceChildren(...KINDS.map((k) => { const b = button(NIGHT[k].name.replace('の晩', ''), () => choose(k)); b.dataset.kind = k; return b; })); $('nth').textContent = `第${book.night > 10 ? book.night : kanji(book.night)}夜`; choose(NIGHT[ask.get('night')] ? ask.get('night') : book.next); addEventListener('resize', () => { view.fit(); });
  $('start').disabled = false; $('start').textContent = '忘れ物を見に行く'; $('start').onclick = start; $('again').onclick = () => { kind = book.next; fresh(); start(); }; $('note').onclick = () => { if (mode === 'walk') openBook(); else if (mode === 'book') walkOn(); }; $('shut').onclick = walkOn; $('next').onclick = next; $('close').onclick = walkOn; $('act').onclick = doIt;
  if (book.vol) sound.vol = book.vol; for (const k of ['music', 'sfx']) { $(k).value = sound.vol[k] * 10; $(k).oninput = () => { sound.vol = { [k]: $(k).value / 10 }; book.vol = sound.vol; keep(book); if (k === 'sfx') sound.take(); }; }
  $('mute').onclick = () => { sound.start(); if (mode === 'walk' || mode === 'title') { from = mode; show('dials'); } else if (mode === 'dials') show(from); }; $('quiet').onclick = () => { sound.on = !sound.on; $('quiet').textContent = sound.on ? '音を消す' : '音を出す'; $('mute').setAttribute('aria-pressed', String(!sound.on)); }; $('hush').onclick = () => show(from);
  $('view').addEventListener('pointerdown', (e) => { if (mode === 'talk') { if (!$('next').hidden) next(); return; } if (mode !== 'walk') return; const [x, y] = view.toWorld(e.clientX, e.clientY), q = target(x, y); g.go(...(q?.at ?? [x, y]), q); if (q && !g.path.length) { g.goal = null; DO[q.do](q); } });
  addEventListener('keydown', (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (DIR[k] && mode === 'walk') { held.add(k); e.preventDefault(); } if ((k === ' ' || k === 'Enter') && !e.repeat && !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement)) { e.preventDefault(); doIt(); } if (k === 'Escape' && (mode === 'shelf' || mode === 'book')) walkOn(); if (k === 'Escape' && mode === 'dials') show(from); if (k === 'b' && !e.repeat) $('note').click(); });
  addEventListener('keyup', (e) => held.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key)); addEventListener('blur', () => held.clear()); requestAnimationFrame(tick);
  if (/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) globalThis.play = { get g() { return g; }, get mode() { return mode; }, get book() { return book; }, hand, DO, finish, sound };
} catch (e) { $('start').textContent = '町の絵が読めませんでした。読みこみ直してください。'; console.error(e); }
