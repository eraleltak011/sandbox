const V = new URL(import.meta.url).search, { render, process, frame } = await import('./draw.js' + V);   // V は版の印。古いファイルが混ざらないように、全部の読みこみに付ける
const $ = (id) => document.getElementById(id), el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
// 画風、世界観、題材、作り方の名前は、すべて soko.json と styles/ から来る（tools/build.mjs が catalog.json にまとめる）
const cat = await (await fetch('catalog.json' + V)).json(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const by = (L) => Object.assign(Object.create(null), Object.fromEntries(L.map((x) => [x.id, x]))), KIND = by(cat.kinds), HOW = by(cat.methods), WORLD = by(cat.worlds), FAMILY = by(cat.families), STYLE = by(cat.styles), items = cat.items;
for (const o of [...items, ...cat.stages]) for (const k of ['img', 'sheet', 'ref', 'back', 'fore', 'json']) if (o[k]) o[k] += V;
for (const { map: m } of items) if (m) for (const k of ['ground', 'atlas', 'fore']) if (m[k]) m[k] += V;

cat.styles = cat.styles.filter((s) => items.some((i) => i.style === s.id)); cat.worlds = cat.worlds.filter((w) => items.some((i) => i.world === w.id));   // 絵がまだ無い画風と世界観は出さない
for (const s of cat.styles) s.full = [FAMILY[s.family]?.name, s.name].filter(Boolean).join(' ');
const nameOf = (i) => i.name ?? KIND[i.kind].name, alt = (i) => `${STYLE[i.style].full}の${nameOf(i)}。${HOW[i.method].name}`, phone = () => innerWidth <= 760;
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 保存できない環境 */ } };
/** 枠に入るいちばん大きい倍率。画面の実際の点に対して整数倍なので、ドットの大きさがそろう */
const dpr = Math.max(1, Math.round(devicePixelRatio || 1)), fit = (w, h, W, H) => Math.max(1, Math.floor(Math.min(W / w, H / h) * dpr)) / dpr;
function picture(i, W, H) { const m = el('img'), k = fit(i.w, i.h, W, H); m.src = i.img; m.alt = alt(i); m.width = i.w * k; m.height = i.h * k; m.loading = 'lazy'; return m; }
/** 動く絵。見えている物だけ、まとめて1つの時計で進める */
const live = new Set(), eye = new IntersectionObserver((L) => { for (const e of L) e.isIntersecting ? live.add(e.target) : live.delete(e.target); });
function loopOf(i) { return i.anims ? { fps: i.anims.walk.fps ?? 8, ms: i.anims.walk.ms, ids: i.anims.walk.frames } : { fps: 5, ids: [...Array(14).fill(i.faces.normal.closed), i.faces.normal.blink ?? i.faces.normal.closed] }; }
/** t ミリ秒のときのコマ番号。ms があればコマごとの長さ、なければ fps */
function nth(L, t) { if (!L.ms) return Math.floor(t / 1000 * L.fps) % L.ids.length; let r = t % L.ms.reduce((a, b) => a + b, 0), n = 0; while (r >= L.ms[n]) r -= L.ms[n++]; return n; }
function moving(i, W, H) { const c = el('canvas'), k = fit(i.w, i.h, W, H), m = new Image(); c.width = i.w; c.height = i.h; c.style.width = i.w * k + 'px'; c.style.height = i.h * k + 'px'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', alt(i)); c.tick = (t) => { const L = loopOf(i), n = i.frames.indexOf(calm ? (i.anims?.idle.frames ?? L.ids)[0] : L.ids[nth(L, t)]); if (n === c.n || !m.complete) return; c.n = n; const g = c.getContext('2d'); g.clearRect(0, 0, i.w, i.h); g.drawImage(m, -n * i.w, 0); }; m.onload = () => c.tick(performance.now()); m.src = i.sheet; eye.observe(c); return c; }
setInterval(() => { if (document.hidden) return; const t = performance.now(); for (const c of live) c.isConnected ? c.tick(t) : (live.delete(c), eye.unobserve(c)); }, 60);
function press(box, attr, v) { for (const b of box.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset[attr] === String(v)); }

// ---- 見かたと絞り込み。状態は # のうしろに書くので、そのまま共有できる
/** 同じ人を、お手本なしと画風だけお手本の両方で描いた絵か */
const twin = (i) => i.char && ['solo', 'style'].every((m) => items.some((o) => o.char === i.char && o.style === i.style && o.method === m));
const VIEWS = {
  solo: { lead: 'Gemini の絵を見ずに、形も色も Claude が決めた絵だけを並べています。', has: (i) => !HOW[i.method].ref },
  style: { lead: 'Gemini の絵から、色と線と光の使い方だけを学びました。人物は Claude が考えた別人です。', has: (i) => HOW[i.method].ref === 'style' },
  ref: { lead: 'Gemini の絵を使った2通りです。目で見て Claude が描き直した絵と、そのまま縮めて加工した絵があります。', has: (i) => HOW[i.method].ref === true },
  compare: { lead: '同じ人や同じ題材を、作り方を変えて描いた絵を横に並べています。', has: (i) => i.set || twin(i) || i.map },
  blind: { has: (i) => i.set },
  play: { has: (i) => i.kind === 'sprite' },
  map: { has: (i) => i.map },
  kado: { has: () => false },   // 立体や切り絵の街角。絵ではなく soko.json の scenes を並べる
};
Object.setPrototypeOf(VIEWS, null);
const GROUPS = { style: '画風ごと', world: '世界観ごと', none: 'まとめない', __proto__: null }, FIELD = { style: (i, v) => (v.startsWith('*') ? STYLE[i.style].family === v.slice(1) : i.style === v), world: (i, v) => i.world === v, kind: (i, v) => i.kind === v };
let at = { view: 'solo', style: '', world: '', kind: '', group: 'style' };
const pass = (i, skip) => VIEWS[at.view].has(i) && Object.keys(FIELD).every((k) => k === skip || !at[k] || FIELD[k](i, at[k]));
function where() {
  const h = decodeURIComponent(location.hash.slice(1)), q = new URLSearchParams(h.includes('=') ? h : ''), w = { view: q.get('view'), style: q.get('style') ?? '', world: q.get('world') ?? '', kind: q.get('kind') ?? '', group: q.get('group') };
  if (!h.includes('=')) { const [a, b = ''] = h.split('/'); if (a in VIEWS) [w.view, w.style] = [a, b]; else if (a === 'all' || a in STYLE) [w.view, w.style] = ['compare', a]; }   // 前の書き方（#画風、#見かた/画風）
  if (!(w.view in VIEWS)) w.view = 'solo'; if (!(w.group in GROUPS)) w.group = 'style'; if (!(w.style in STYLE) && !(w.style[0] === '*' && w.style.slice(1) in FAMILY)) w.style = ''; if (!(w.world in WORLD)) w.world = ''; if (!(w.kind in KIND)) w.kind = ''; return w;
}
function go(change) { const w = { ...at, ...change }, q = new URLSearchParams({ view: w.view }); for (const k of ['style', 'world', 'kind']) if (w[k]) q.set(k, w[k]); if (w.group !== 'style') q.set('group', w.group); location.hash = q.toString().replaceAll('%2A', '*'); }
/** 列の数。画面の幅に入る数だけ選べる */
const colKey = () => (phone() ? 'soko.cols.phone' : 'soko.cols'), roomW = () => $('main').clientWidth - (phone() ? 32 : 96), colList = () => [1, 2, 3, 4, 6].filter((n) => roomW() / n >= (phone() ? 100 : 170)), cols = () => { const L = colList(), n = load(colKey(), phone() ? 2 : 3); return L.includes(n) ? n : L.at(-1); };

function select(key, title, options) {
  const w = el('label', 'pick'), s = el('select'); s.dataset.key = key; w.append(el('span', '', title), s);
  for (const o of options) { const box = o.options ? Object.assign(el('optgroup'), { label: o.label }) : null; for (const [v, t] of box ? o.options : [o]) { const p = el('option', '', t); p.value = v; p.selected = at[key] === v; if (v && FIELD[key]) { const n = items.filter((i) => pass(i, key) && FIELD[key](i, v)).length; p.disabled = !n; if (n) p.textContent = `${t}（${n}）`; } (box ?? s).append(p); } if (box) s.append(box); }
  s.addEventListener('change', () => go({ [key]: s.value })); return w;
}
function bar() {
  const B = $('bar'), keep = document.activeElement?.dataset?.key, n = items.filter((i) => pass(i)).length, gallery = ['solo', 'style', 'ref'].includes(at.view); B.hidden = ['blind', 'play', 'map', 'kado'].includes(at.view); if (B.hidden) return;
  const fam = cat.families.map((f) => ({ label: f.name, options: [['*' + f.id, f.name + 'の全部'], ...cat.styles.filter((s) => s.family === f.id).map((s) => [s.id, s.name])] })), rest = { label: 'ほかの画風', options: cat.styles.filter((s) => !s.family).map((s) => [s.id, s.name]) }, usable = cat.kinds.filter((k) => at.view !== 'compare' || items.some((i) => VIEWS.compare.has(i) && i.kind === k.id));
  B.replaceChildren(select('world', '世界観', [['', 'すべて'], ...cat.worlds.map((w) => [w.id, w.name])]), select('style', '画風', [['', 'すべて'], ...fam, ...(rest.options.length ? [rest] : [])]), select('kind', '題材', [['', 'すべて'], ...usable.map((k) => [k.id, k.name])]));
  if (gallery) { const c = el('div', 'pick'), g = el('div', 'cols'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', '列の数'); for (const k of colList()) { const b = el('button', '', k); b.type = 'button'; b.dataset.n = k; b.dataset.key = 'n' + k; b.setAttribute('aria-label', k + '列'); b.addEventListener('click', () => { save(colKey(), k); route(); }); g.append(b); } press(g, 'n', cols()); c.append(el('span', '', '列'), g); B.append(select('group', 'まとめ方', Object.entries(GROUPS)), c); }
  const e = el('div', 'pick end'), z = el('button', '', '絞り込みを外す'); z.type = 'button'; z.hidden = !(at.style || at.world || at.kind); z.addEventListener('click', () => go({ style: '', world: '', kind: '' })); const cnt = el('span', 'count', `${n}枚`); cnt.setAttribute('role', 'status'); e.append(cnt, z); B.append(e); document.documentElement.style.setProperty('--bar', B.offsetHeight + 'px'); if (keep) B.querySelector(`[data-key="${keep}"]`)?.focus({ preventScroll: true });
}

// ---- 並べる
function cell(i, W, H, title, small) { const b = el('button', 'cell'), t = el('span', 'slip' + (HOW[i.method].ref ? '' : ' no')); b.type = 'button'; if (title) t.append(el('b', '', title)); if (!small) t.append(`${HOW[i.method].tag}　${i.w}×${i.h}　${i.colors}色`); b.append(i.sheet ? moving(i, W, H) : picture(i, W, H), t); b.setAttribute('aria-label', alt(i) + 'を開く'); b.addEventListener('click', () => open(i)); return b; }
function grid(L) {
  const n = cols(), gap = phone() ? 8 : 12, w = ($('main').clientWidth - (phone() ? 16 : 24) - 2 * parseFloat(getComputedStyle($('main')).paddingLeft) - gap * (n - 1)) / n, g = el('div', 'wall'); g.style.setProperty('--n', n);
  for (const i of L) { const span = Math.min(n, KIND[i.kind].span ?? 1), title = [at.group === 'style' ? '' : STYLE[i.style].full, nameOf(i), at.view === 'ref' ? HOW[i.method].name : ''].filter(Boolean).join('　'), c = cell(i, w * span + gap * (span - 1) - 8, n === 1 ? 760 : 640, title, w < 170 && span === 1); c.style.gridColumn = `span ${span}`; g.append(c); } return g;
}
function showGallery() {
  const M = $('main'), L = items.filter((i) => pass(i)), sets = at.group === 'none' ? [{ L }] : at.group === 'world' ? cat.worlds.map((w) => ({ name: w.name, text: w.text, L: L.filter((i) => i.world === w.id) })) : cat.styles.map((s) => ({ name: s.full, text: s.rule, L: L.filter((i) => i.style === s.id) }));
  M.replaceChildren(el('p', 'rule lead', VIEWS[at.view].lead)); for (const g of sets) if (g.L.length) { const r = el('section', 'room'); if (g.name) r.append(el('h2', '', g.name), el('p', 'rule', g.text)); r.append(grid(g.L)); M.append(r); } if (!L.length) none();
}
function none() { $('main').append(el('p', '', 'この組み合わせの絵は、まだありません。上の「絞り込みを外す」で戻れます。')); }
function heads() { const h = el('div', 'heads'); h.append(el('span')); for (const m of trio) { const d = el('div'); d.append(el('b', '', m.name), m.note); h.append(d); } return h; }
const trio = cat.methods.filter((m) => items.some((i) => i.set && i.method === m.id));   // 同じ題材を3通りで描いた作り方
/** 同じ人を1段に。左がお手本なし、右が画風だけお手本 */
function showTwins(M, L) {
  const people = [...new Map(L.map((i) => [i.style + '/' + i.char, i])).values()]; if (!people.length) return; const r = el('section', 'room'), W = ($('main').clientWidth - 2 * parseFloat(getComputedStyle($('main')).paddingLeft) - (phone() ? 40 : 180)) / 2; r.append(el('h2', '', '同じ人を、お手本なしと画風だけお手本で描く'), el('p', 'rule', '名前と性格だけを決めて、2回べつべつに描きました。右を描くときは、左の絵を見ていません。'));
  for (const p of people) { const b = el('div', 'shelf pair'); b.append(el('h3', '', items.find((i) => i.char === p.char && i.style === p.style && i.method === 'style').name)); for (const m of ['solo', 'style']) { const c = el('div', 'half'); c.append(el('b', '', HOW[m].name)); for (const i of L.filter((o) => o.char === p.char && o.style === p.style && o.method === m)) c.append(cell(i, i.kind === 'sprite' ? Math.min(W, 260) : W, 480, KIND[i.kind].name, phone())); b.append(c); } r.append(b); } M.append(r);
}
function showCompare() {
  const M = $('main'), L = items.filter((i) => pass(i)), full = M.clientWidth - 2 * parseFloat(getComputedStyle(M).paddingLeft), third = phone() ? full - 30 : (full - 160) / 3 - 14, wide = full - (phone() ? 30 : 150); M.replaceChildren(el('p', 'rule lead', VIEWS.compare.lead));
  const towns = L.filter((i) => i.map); if (towns.length) { const r = el('section', 'room'), b = el('div', 'wall'); b.style.setProperty('--n', 1); r.append(el('h2', '', '同じお題の町'), el('p', 'rule', '町の区画と住人の居場所だけを決めて、べつべつに描きました。「町を歩く」で中を歩けます。')); for (const i of towns) b.append(cell(i, full - 40, 640, `${HOW[i.method].name}　${nameOf(i)}`)); r.append(b); M.append(r); }
  showTwins(M, L.filter((i) => !i.set && !i.map)); if (L.some((i) => i.set)) M.append(el('h2', '', '同じ題材を3通りで描く'), heads());
  for (const s of cat.styles) { const mine = L.filter((i) => i.set && i.style === s.id); if (!mine.length) continue; const r = el('section', 'room'); r.append(el('h2', '', s.full), el('p', 'rule', s.rule));
    for (const k of cat.kinds) { const row = mine.filter((i) => i.kind === k.id); if (!row.length) continue; const big = k.span > 1, b = el('div', 'shelf' + (big ? ' wide' : '')); b.append(el('h3', '', k.name)); for (const m of trio) { const i = row.find((x) => x.method === m.id); b.append(i ? cell(i, big ? wide : third, big ? 720 : 480, big || phone() ? m.name : '') : el('div', 'empty', 'まだ描いていません')); } r.append(b); } M.append(r); }
  if (!L.length) none();
}

// ---- 目隠し
const KEY = 'soko.votes', votes = load(KEY, []);
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function showBlind() {
  const M = $('main'), sets = cat.styles.flatMap((s) => cat.kinds.map((k) => ({ s, k: k.id, items: items.filter((i) => i.set && i.style === s.id && i.kind === k.id) }))).filter((x) => x.items.length > 1), done = new Set(votes.map((v) => v.style + v.kind)), left = sets.filter((x) => !done.has(x.s.id + x.k)); M.replaceChildren(el('h2', '', '作り方を隠して選ぶ'), el('p', 'rule', '同じ画風、同じ題材です。いちばん良いと思う1枚を選ぶと、作り方がわかります。'));
  if (left.length) { const q = left[Math.floor(Math.random() * left.length)], t = el('div', 'trio'); M.append(el('p', '', `${q.s.full}、${KIND[q.k].name}（残り${left.length}組）`), t); for (const i of shuffle([...q.items])) { const b = el('button'); b.type = 'button'; const im = picture(i, Math.max(80, M.clientWidth / 3 - (innerWidth <= 760 ? 24 : 60)), 440); im.alt = '候補の絵'; b.append(im); b.dataset.m = i.method; b.addEventListener('click', () => { votes.push({ style: q.s.id, kind: q.k, best: i.method }); store(); for (const o of t.children) { o.disabled = true; o.append(el('span', '', HOW[o.dataset.m].name)); } b.classList.add('won'); const n = el('button', 'main', left.length > 1 ? '次の組へ' : '結果を見る'); n.addEventListener('click', showBlind); t.after(n); n.focus(); }); t.append(b); } }
  else if (sets.length) M.append(el('p', '', 'すべての組を選び終わりました。')); else M.append(el('p', '', '比べられる組がまだありません。'));
  if (votes.length) { const tb = el('table'), h = el('tr'); h.append(el('th', '', '選んだ作り方')); const ks = cat.kinds.filter((k) => items.some((i) => i.set && i.kind === k.id)).map((k) => k.id); for (const k of ks) h.append(el('th', '', KIND[k].name)); h.append(el('th', '', '合計')); tb.append(h); for (const m of trio.map((x) => x.id)) { const r = el('tr'); r.append(el('th', '', HOW[m].name)); for (const k of ks) r.append(el('td', '', votes.filter((v) => v.best === m && v.kind === k).length)); r.append(el('td', '', votes.filter((v) => v.best === m).length)); tb.append(r); } const row = el('div', 'row'), c = el('button', '', '結果をコピー'), z = el('button', '', '最初からやり直す'); c.addEventListener('click', () => copy(JSON.stringify(votes), c)); z.addEventListener('click', () => { votes.length = 0; store(); showBlind(); }); row.append(c, z); M.append(tb, row); }
}
const store = () => save(KEY, votes);

// ---- 1枚
let cur = null, bgN = 0, timer = 0; const BGS = ['#7f918a', '#1c2230', '#efe9dc', 'repeating-conic-gradient(#9aa8a2 0 25%,#84938d 0 50%) 0 0/24px 24px'];
async function copy(t, b) { const w = b.textContent; try { await navigator.clipboard.writeText(t); b.textContent = 'コピーしました'; } catch { b.textContent = 'コピーできませんでした'; } setTimeout(() => { b.textContent = w; }, 1600); }
/** 配列の座標は1行に、命令は1行ずつに */
const pretty = (s) => JSON.stringify(s, (k, v) => v, 1).replace(/\[\s+(-?[\d.]+(?:,\s+-?[\d.]+)*)\s+\]/g, (_, a) => '[' + a.replace(/\s+/g, '') + ']').replace(/\[\s+(\[[\d.,-]+\](?:,\s+\[[\d.,-]+\])*)\s+\]/g, (_, a) => '[' + a.replace(/\s+/g, '') + ']');
async function pixelsOf(url) { const i = new Image(); i.src = url; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return { w: i.width, h: i.height, rgba: g.getImageData(0, 0, i.width, i.height).data }; }
function put(cv, r, half) { const P = $('plate'), z = devicePixelRatio || 1, W = (P.clientWidth - 24) / (half ? 2.1 : 1), H = P.clientHeight - 24, k = Math.max(1, Math.floor(Math.min(W / r.w, H / r.h) * z)) / z; cv.width = r.w; cv.height = r.h; cv.style.width = r.w * k + 'px'; cv.style.height = r.h * k + 'px'; cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(r.rgba), r.w, r.h), 0, 0); }
/** 描く順番。全体が1つの group に包まれていれば、その中身を順番として見せる */
const steps = (d) => (d.length === 1 && d[0].group?.length > 1 ? steps(d[0].group) : d), upto = (d, n) => (d.length === 1 && d[0].group?.length > 1 ? [{ ...d[0], group: upto(d[0].group, n) }] : d.slice(0, n));
async function make(spec, n) { if (spec.props) { if (spec === cur.first) return { ...await pixelsOf(cur.item.img), colors: cur.item.colors }; const M = await import('./map.js' + V), got = {}; for (const d of Object.values(spec.images ?? {})) got[d.source] ??= await pixelsOf(new URL(d.source, new URL(cur.item.json, document.baseURI)).href); return M.compose(spec, M.bake(spec, M.imagesOf(spec, (q) => got[q]))); } if (spec.draw) return render(n ? { ...spec, draw: upto(spec.draw, n) } : spec); cur.src ??= await pixelsOf(cur.item.ref); return process(cur.src, spec.process); }
/** コマを持つ絵。選んだ動きや表情を、手順から描いてくり返す */
let moveTimer = 0; const movesOf = (s) => [...Object.entries(s.anims ?? {}).map(([k, a]) => [k, a.name, a.fps, a.frames, a.ms]), ...Object.entries(s.faces ?? {}).map(([k, f]) => [k, f.name, 6, [f.closed, f.open, f.closed, f.open, f.closed, f.closed, f.closed, f.closed, f.closed, f.blink ?? f.closed, f.closed, f.closed]])];
function moves() { const s = cur.spec, L = s.frames ? movesOf(s) : []; $('moves').replaceChildren(...L.map(([k, name]) => { const b = el('button', '', name); b.type = 'button'; b.dataset.m = k; b.addEventListener('click', () => { cur.move = k; paint(); }); return b; })); if (L.length) cur.move = L.some((m) => m[0] === cur.move) ? cur.move : (s.anims?.walk ? 'walk' : L[0][0]); }
function paintMoves(c) { const [, , fps, ids, ms] = movesOf(c.spec).find((m) => m[0] === c.move), done = {}; for (const id of ids) done[id] ??= frame(c.spec, id, c.src); let n = 0; press($('moves'), 'm', c.move); const f = () => { const k = n++ % ids.length; put($('pic'), done[ids[k]], !$('refpic').hidden); if (!calm) moveTimer = setTimeout(f, ms?.[k] ?? 1000 / fps); }; f(); $('err').textContent = ''; $('i-meta').textContent = `${c.item.w}×${c.item.h}ドット　${c.item.colors}色　${c.item.frames.length}コマ`; }
async function paint(n) { const c = cur; clearInterval(moveTimer); try { if (c.spec.frames) { if (Object.values(c.spec.frames).some((f) => f.crop)) { c.src ??= await pixelsOf(c.item.ref); if (c !== cur) return; } paintMoves(c); return; } const r = await make(c.spec, n); if (c !== cur) return; put($('pic'), r, !$('refpic').hidden); $('err').textContent = ''; if (!n) $('i-meta').textContent = `${r.w}×${r.h}ドット　${r.colors}色${c.item.steps ? `　描画の命令${c.item.steps}個` : ''}`; } catch (e) { $('err').textContent = '描けませんでした。' + e.message; } }
function stepText(n) { const d = cur.spec.draw && steps(cur.spec.draw); $('i-step').textContent = d ? `${n}/${d.length}　${d.slice(0, n).findLast((o) => o.note)?.note ?? ''}` : ''; }
async function open(i) {
  clearInterval(timer); cur = { item: i }; const c = cur; $('i-name').textContent = `${STYLE[i.style].full}　${nameOf(i)}`; const t = el('span', 'tag' + (HOW[i.method].ref ? '' : ' no'), HOW[i.method].tag); $('i-tags').replaceChildren(t, `${HOW[i.method].name}　世界観: ${WORLD[i.world].name}`); $('refpic').hidden = true; $('ref').hidden = !i.ref; $('ref').textContent = HOW[i.method].ref === 'style' ? '画風の見本を並べる' : 'お手本を並べる'; $('ref').setAttribute('aria-pressed', false); $('err').textContent = ''; $('item').showModal(); $('info').scrollTop = 0;
  c.text = await (await fetch(i.json)).text(); if (c !== cur) return; c.spec = c.first = JSON.parse(c.text); moves(); $('i-brief').textContent = c.spec.brief ?? ''; $('json').value = pretty(c.spec); const d = !c.spec.props && c.spec.draw && steps(c.spec.draw); $('stepper').hidden = !d; if (d) { $('step').max = d.length; $('step').value = d.length; stepText(d.length); } paint();
}
$('step').addEventListener('input', () => { clearInterval(timer); timer = 0; $('play').textContent = '再生'; const n = +$('step').value; stepText(n); paint(n); });
$('play').addEventListener('click', () => { if (timer) { clearInterval(timer); timer = 0; $('play').textContent = '再生'; return; } let n = 0; const N = steps(cur.spec.draw).length; $('play').textContent = '止める'; const f = () => { n++; $('step').value = n; stepText(n); paint(n); if (n >= N) { clearInterval(timer); timer = 0; $('play').textContent = '再生'; } }; timer = setInterval(f, calm ? 600 : Math.max(120, Math.min(420, 9000 / N))); f(); });
$('bg').addEventListener('click', () => { bgN = (bgN + 1) % BGS.length; $('plate').style.background = BGS[bgN]; });
$('ref').addEventListener('click', async () => { const on = $('refpic').hidden, c = cur; if (on) { c.src ??= await pixelsOf(c.item.ref); if (c !== cur) return; const [x, y, w, h] = c.item.crop ?? [0, 0, c.src.w, c.src.h], r = { w, h, rgba: new Uint8ClampedArray(w * h * 4) }; for (let j = 0; j < h; j++) r.rgba.set(c.src.rgba.subarray(((y + j) * c.src.w + x) * 4, ((y + j) * c.src.w + x + w) * 4), j * w * 4); $('refpic').hidden = false; put($('refpic'), r, true); const cv = $('refpic'), P = $('plate'), k = Math.min((P.clientWidth - 40) / 2.1 / w, (P.clientHeight - 24) / h); cv.style.width = w * k + 'px'; cv.style.height = h * k + 'px'; } else $('refpic').hidden = true; $('ref').setAttribute('aria-pressed', on); paint(); });
$('draw').addEventListener('click', () => { try { cur.spec = JSON.parse($('json').value); } catch (e) { $('err').textContent = 'JSON の書き方が正しくありません。' + e.message; return; } moves(); const d = !cur.spec.props && cur.spec.draw && steps(cur.spec.draw); if (d) { $('step').max = d.length; $('step').value = d.length; stepText(d.length); } paint(); });
$('undo').addEventListener('click', () => { cur.spec = JSON.parse(cur.text); $('json').value = pretty(cur.spec); $('draw').click(); });
$('copy-json').addEventListener('click', (e) => copy($('json').value, e.target)); $('copy-brief').addEventListener('click', (e) => copy($('i-brief').textContent, e.target)); $('close').addEventListener('click', () => $('item').close()); $('item').addEventListener('close', () => { clearInterval(moveTimer); clearInterval(timer); timer = 0; $('play').textContent = '再生'; cur = null; }); $('item').addEventListener('click', (e) => { if (e.target === $('item')) $('item').close(); });

// ---- さわれる街角。ここでは止まった絵だけを出し、立体は開いたページ（kado/）で読みこむ
function showKado() {
  const M = $('main'), g = el('div', 'wall kado'), r = el('section', 'room'); g.style.setProperty('--n', phone() ? 1 : 2); M.replaceChildren(el('p', 'rule lead', '同じ夕方の街角と同じ3人を、ドット絵だけでなく、立体や切り絵でも作りました。開くと、見まわしたり、店の中をのぞいたり、夜にしたりできます。画風の名前は仮です。'));
  for (const s of cat.scenes) { const a = el('a', 'cell'), m = el('img'), t = el('span', 'slip no'); a.href = `kado/#${s.id}`; m.src = `kado/img/${s.id}.webp${V}`; m.alt = ''; m.width = 1100; m.height = 640; m.loading = 'lazy'; t.append(el('b', '', `${s.name}　${s.how}`), s.text); a.append(m, t); g.append(a); } r.append(g); M.append(r);
}

// ---- 行き先
for (const b of $('views').children) b.hidden = b.dataset.view === 'kado' ? !cat.scenes?.length : !items.some(VIEWS[b.dataset.view].has);
for (const b of $('views').children) b.addEventListener('click', () => go({ view: b.dataset.view, kind: '' }));
function route() { at = where(); if (!['play', 'map'].includes(at.view)) globalThis.sokoPlay?.leave(); press($('views'), 'view', at.view); const b = $('views').querySelector('[aria-pressed="true"]'); $('views').scrollLeft = b.offsetLeft - $('views').offsetLeft - ($('views').clientWidth - b.offsetWidth) / 2; bar(); if (at.view === 'kado') showKado(); else if (at.view === 'blind') showBlind(); else if (at.view === 'compare') showCompare(); else if (at.view === 'play' || at.view === 'map') { const v = at.view, M = $('main'); M.replaceChildren(el('p', 'rule', '読みこんでいます。')); import('./play.js' + V).then((p) => { if (at.view === v) p.show(M, cat, calm, v === 'map'); }); } else showGallery(); }
let lastView = where().view; addEventListener('hashchange', () => { route(); if (at.view !== lastView) { scrollTo(0, 0); $('main').focus({ preventScroll: true }); } else if (scrollY > $('bar').offsetTop) scrollTo(0, $('views').offsetTop); lastView = at.view; });
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth === rw) return; rw = innerWidth; if (!['blind', 'play', 'map', 'kado'].includes(at.view)) route(); else if (at.view === 'kado') showKado(); if (cur?.spec) paint(); }); route();
