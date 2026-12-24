import { render, process } from './draw.js';
const $ = (id) => document.getElementById(id), KIND = { scene: '場面', object: '物', person: '人物', portrait: '立ち絵' }, HOW = { solo: ['Claude だけ', 'Gemini の絵を見ずに描いた', 'お手本なし'], guided: ['お手本を見て描いた', 'Gemini の絵の形と位置を目で写し、Claude が手順を書いた', 'お手本あり'], edit: ['Gemini の絵を加工', '背景を抜き、縮小して色数を減らした', 'お手本あり'] };
const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
const { styles } = await (await fetch('catalog.json', { cache: 'no-cache' })).json(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const find = (s, k, m) => s.items.find((i) => i.kind === k && i.method === m), alt = (s, i) => `${s.name}の${i.name ?? KIND[i.kind]}。${HOW[i.method][0]}`;
/** 枠に入るいちばん大きい倍率。画面の実際の点に対して整数倍なので、ドットの大きさがそろう */
const dpr = Math.max(1, Math.round(devicePixelRatio || 1)), fit = (w, h, W, H) => Math.max(1, Math.floor(Math.min(W / w, H / h) * dpr)) / dpr;
function picture(s, i, W, H) { const m = el('img'), k = fit(i.w, i.h, W, H); m.src = i.img; m.alt = alt(s, i); m.width = i.w * k; m.height = i.h * k; return m; }

// ---- 並べ方。solo と ref は展示、compare は作り方の3列、blind は目隠し
const LEAD = { solo: 'Gemini の絵を見ずに、形も色も Claude が決めた絵だけを並べています。', ref: 'Gemini の絵を使った2通りです。目で見て Claude が描き直した絵と、そのまま縮めて加工した絵があります。', compare: '同じ題材を、3通りの作り方で横に並べています。' };
const KINDS = { ...KIND, cast: 'オリジナルキャラ' }, METHODS = { solo: ['solo'], ref: ['guided', 'edit'], compare: ['solo', 'guided', 'edit'] }, shown = [...styles].reverse(), phone = () => innerWidth <= 760;
let kind = 'all';
function cell(s, i, W, H, label) { const b = el('button', 'cell'), t = el('span', 'slip' + (i.method === 'solo' ? ' no' : '')); b.type = 'button'; if (label) t.append(el('b', '', label)); t.append(`${HOW[i.method][2]}　${i.w}×${i.h}　${i.colors}色`); b.append(picture(s, i, W, H), t); b.setAttribute('aria-label', alt(s, i) + 'を開く'); b.addEventListener('click', () => open(s, i)); return b; }
function press(box, attr, v) { for (const b of box.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset[attr] === v); }
/** 題材の絞り込み。いまの並びに無い題材は出さない */
function kinds(has, all) { const f = el('div', 'filters'); f.setAttribute('role', 'group'); f.setAttribute('aria-label', '題材'); for (const [k, t] of [...(all ? [['all', 'すべて']] : []), ...Object.entries(KINDS).filter(([k]) => has.has(k))]) { const b = el('button', '', t); b.type = 'button'; b.dataset.k = k; b.setAttribute('aria-pressed', k === kind); b.addEventListener('click', () => { kind = k; route(); document.querySelector(`.filters [data-k="${k}"]`)?.focus({ preventScroll: true }); }); f.append(b); } return f; }
/** 棚に n 列で並べる */
function wall(n, H, list) { const g = el('div', 'wall'), N = phone() ? 1 : n, w = ($('main').clientWidth - (phone() ? 24 : 32) - 12 * (N - 1)) / N; g.style.setProperty('--n', N); for (const [s, i, label] of list) g.append(cell(s, i, w - 8, H, label)); return g; }
const nameOf = (i, view) => [i.name ?? KINDS[i.kind], view === 'ref' ? HOW[i.method][0] : ''].filter(Boolean).join('　');
function showGallery(view, picked) {
  const M = $('main'), use = picked ? [picked] : shown, ok = (i) => METHODS[view].includes(i.method), has = new Set(use.flatMap((s) => s.items.filter(ok).map((i) => i.kind))); if (kind !== 'all' && !has.has(kind)) kind = 'all'; M.replaceChildren(el('p', 'rule lead', LEAD[view]), kinds(has, true));
  if (!picked && kind !== 'all') { const L = use.flatMap((s) => s.items.filter((i) => ok(i) && i.kind === kind).map((i) => [s, i, [s.name, i.name, view === 'ref' ? HOW[i.method][0] : ''].filter(Boolean).join('　')])); M.append(wall(kind === 'scene' ? 1 : kind === 'portrait' || kind === 'cast' ? 3 : 4, kind === 'scene' ? 760 : 520, L)); return; }
  for (const s of use) {
    const L = s.items.filter((i) => ok(i) && (kind === 'all' || i.kind === kind)), r = el('section', 'room'), put = (n, H, l) => { if (l.length) r.append(wall(n, H, l.map((i) => [s, i, nameOf(i, view)]))); }; if (!L.length) continue; r.append(el('h2', '', s.name), el('p', 'rule', s.rule));
    put(1, 760, L.filter((i) => i.kind === 'scene')); for (const m of METHODS[view]) put(3, 480, L.filter((i) => i.method === m && !['scene', 'cast'].includes(i.kind))); const c = L.filter((i) => i.kind === 'cast'); if (c.length) { r.append(el('h3', '', 'オリジナルキャラ')); put(c.length === 1 || c.length === 3 ? 3 : phone() || $('main').clientWidth < 1000 ? 2 : 4, 640, c); } M.append(r);
  }
  if (M.children.length < 3) M.append(el('p', '', 'この組み合わせの絵は、まだありません。'));
}
function heads() { const h = el('div', 'heads'); h.append(el('span')); for (const m in HOW) { const d = el('div'); d.append(el('b', '', HOW[m][0]), HOW[m][1]); h.append(d); } return h; }
const colW = () => { const w = $('main').clientWidth - 40; return phone() ? w - 40 : (w - 150) / 3 - 12; }, wideW = () => $('main').clientWidth - (phone() ? 80 : 190);
function shelf(s, k, title, H) { const wide = k === 'scene', r = el('section', 'shelf' + (wide ? ' wide' : '')); r.append(el('h3', '', title)); for (const m in HOW) { const i = find(s, k, m); r.append(i ? cell(s, i, wide ? wideW() : colW(), wide ? 720 : H, wide || phone() ? HOW[m][0] : '') : el('div', 'empty', 'まだ描いていません')); } return r; }
function showCompare(picked) {
  const M = $('main'), use = picked ? [picked] : shown, has = new Set(use.flatMap((s) => s.items.map((i) => i.kind))); has.delete('cast'); if (kind === 'cast' || (kind !== 'all' && !has.has(kind))) kind = 'all'; if (!picked && kind === 'all') kind = 'portrait';
  M.replaceChildren(el('p', 'rule lead', LEAD.compare), kinds(has, !!picked)); if (picked) M.append(el('h2', '', picked.name), el('p', 'rule', picked.rule)); M.append(heads());
  for (const s of use) for (const k in KIND) if ((kind === 'all' || k === kind) && s.items.some((i) => i.kind === k)) M.append(shelf(s, k, picked ? KIND[k] : s.name, k === 'portrait' ? 520 : 300));
}

// ---- 目隠し
const KEY = 'soko.votes'; let votes = []; try { votes = JSON.parse(localStorage.getItem(KEY)) ?? []; } catch { votes = []; }
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function showBlind() {
  const M = $('main'), sets = styles.flatMap((s) => Object.keys(KIND).map((k) => ({ s, k, items: s.items.filter((i) => i.kind === k) }))).filter((x) => x.items.length > 1), done = new Set(votes.map((v) => v.style + v.kind)), left = sets.filter((x) => !done.has(x.s.id + x.k)); M.replaceChildren(el('h2', '', '作り方を隠して選ぶ'), el('p', 'rule', '同じ画風、同じ題材です。いちばん良いと思う1枚を選ぶと、作り方がわかります。'));
  if (left.length) { const q = left[Math.floor(Math.random() * left.length)], t = el('div', 'trio'); M.append(el('p', '', `${q.s.name}、${KIND[q.k]}（残り${left.length}組）`), t); for (const i of shuffle([...q.items])) { const b = el('button'); b.type = 'button'; const im = picture(q.s, i, Math.max(80, M.clientWidth / 3 - (innerWidth <= 760 ? 24 : 60)), 440); im.alt = '候補の絵'; b.append(im); b.dataset.m = i.method; b.addEventListener('click', () => { votes.push({ style: q.s.id, kind: q.k, best: i.method }); store(); for (const o of t.children) { o.disabled = true; o.append(el('span', '', HOW[o.dataset.m][0])); } b.classList.add('won'); const n = el('button', 'main', left.length > 1 ? '次の組へ' : '結果を見る'); n.addEventListener('click', showBlind); t.after(n); n.focus(); }); t.append(b); } }
  else if (sets.length) M.append(el('p', '', 'すべての組を選び終わりました。')); else M.append(el('p', '', '比べられる組がまだありません。'));
  if (votes.length) { const tb = el('table'), h = el('tr'); h.append(el('th', '', '選んだ作り方')); for (const k in KIND) h.append(el('th', '', KIND[k])); h.append(el('th', '', '合計')); tb.append(h); for (const m in HOW) { const r = el('tr'); r.append(el('th', '', HOW[m][0])); for (const k in KIND) r.append(el('td', '', votes.filter((v) => v.best === m && v.kind === k).length)); r.append(el('td', '', votes.filter((v) => v.best === m).length)); tb.append(r); } const row = el('div', 'row'), c = el('button', '', '結果をコピー'), z = el('button', '', '最初からやり直す'); c.addEventListener('click', () => copy(JSON.stringify(votes), c)); z.addEventListener('click', () => { votes = []; store(); showBlind(); }); row.append(c, z); M.append(tb, row); }
}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(votes)); } catch { /* 保存できない環境 */ } };

// ---- 1枚
let cur = null, bgN = 0, timer = 0; const BGS = ['#7f918a', '#1c2230', '#efe9dc', 'repeating-conic-gradient(#9aa8a2 0 25%,#84938d 0 50%) 0 0/24px 24px'];
async function copy(t, b) { const w = b.textContent; try { await navigator.clipboard.writeText(t); b.textContent = 'コピーしました'; } catch { b.textContent = 'コピーできませんでした'; } setTimeout(() => { b.textContent = w; }, 1600); }
/** 配列の座標は1行に、命令は1行ずつに */
const pretty = (s) => JSON.stringify(s, (k, v) => v, 1).replace(/\[\s+(-?[\d.]+(?:,\s+-?[\d.]+)*)\s+\]/g, (_, a) => '[' + a.replace(/\s+/g, '') + ']').replace(/\[\s+(\[[\d.,-]+\](?:,\s+\[[\d.,-]+\])*)\s+\]/g, (_, a) => '[' + a.replace(/\s+/g, '') + ']');
async function pixelsOf(url) { const i = new Image(); i.src = url; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return { w: i.width, h: i.height, rgba: g.getImageData(0, 0, i.width, i.height).data }; }
function put(cv, r, half) { const P = $('plate'), z = devicePixelRatio || 1, W = (P.clientWidth - 24) / (half ? 2.1 : 1), H = P.clientHeight - 24, k = Math.max(1, Math.floor(Math.min(W / r.w, H / r.h) * z)) / z; cv.width = r.w; cv.height = r.h; cv.style.width = r.w * k + 'px'; cv.style.height = r.h * k + 'px'; cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(r.rgba), r.w, r.h), 0, 0); }
/** 描く順番。全体が1つの group に包まれていれば、その中身を順番として見せる */
const steps = (d) => (d.length === 1 && d[0].group?.length > 1 ? steps(d[0].group) : d), upto = (d, n) => (d.length === 1 && d[0].group?.length > 1 ? [{ ...d[0], group: upto(d[0].group, n) }] : d.slice(0, n));
async function make(spec, n) { if (spec.draw) return render(n ? { ...spec, draw: upto(spec.draw, n) } : spec); cur.src ??= await pixelsOf(cur.item.ref); return process(cur.src, spec.process); }
async function paint(n) { const c = cur; try { const r = await make(c.spec, n); if (c !== cur) return; put($('pic'), r, !$('refpic').hidden); $('err').textContent = ''; if (!n) $('i-meta').textContent = `${r.w}×${r.h}ドット　${r.colors}色${c.item.steps ? `　描画の命令${c.item.steps}個` : ''}`; } catch (e) { $('err').textContent = '描けませんでした。' + e.message; } }
function stepText(n) { const d = cur.spec.draw && steps(cur.spec.draw); $('i-step').textContent = d ? `${n}/${d.length}　${d.slice(0, n).findLast((o) => o.note)?.note ?? ''}` : ''; }
async function open(s, i) {
  clearInterval(timer); cur = { s, item: i }; const c = cur; $('i-name').textContent = `${s.name}　${i.name ?? KIND[i.kind]}`; const t = el('span', 'tag' + (i.method === 'solo' ? ' no' : ''), HOW[i.method][2]); $('i-tags').replaceChildren(t, HOW[i.method][0]); $('refpic').hidden = true; $('ref').hidden = !i.ref; $('ref').setAttribute('aria-pressed', false); $('err').textContent = ''; $('item').showModal(); $('info').scrollTop = 0;
  c.text = await (await fetch(i.json)).text(); if (c !== cur) return; c.spec = JSON.parse(c.text); $('i-brief').textContent = c.spec.brief ?? ''; $('json').value = pretty(c.spec); const d = c.spec.draw && steps(c.spec.draw); $('stepper').hidden = !d; if (d) { $('step').max = d.length; $('step').value = d.length; stepText(d.length); } paint();
}
$('step').addEventListener('input', () => { clearInterval(timer); timer = 0; $('play').textContent = '再生'; const n = +$('step').value; stepText(n); paint(n); });
$('play').addEventListener('click', () => { if (timer) { clearInterval(timer); timer = 0; $('play').textContent = '再生'; return; } let n = 0; const N = steps(cur.spec.draw).length; $('play').textContent = '止める'; const f = () => { n++; $('step').value = n; stepText(n); paint(n); if (n >= N) { clearInterval(timer); timer = 0; $('play').textContent = '再生'; } }; timer = setInterval(f, calm ? 600 : Math.max(120, Math.min(420, 9000 / N))); f(); });
$('bg').addEventListener('click', () => { bgN = (bgN + 1) % BGS.length; $('plate').style.background = BGS[bgN]; });
$('ref').addEventListener('click', async () => { const on = $('refpic').hidden, c = cur; if (on) { c.src ??= await pixelsOf(c.item.ref); if (c !== cur) return; const [x, y, w, h] = c.item.crop ?? [0, 0, c.src.w, c.src.h], r = { w, h, rgba: new Uint8ClampedArray(w * h * 4) }; for (let j = 0; j < h; j++) r.rgba.set(c.src.rgba.subarray(((y + j) * c.src.w + x) * 4, ((y + j) * c.src.w + x + w) * 4), j * w * 4); $('refpic').hidden = false; put($('refpic'), r, true); const cv = $('refpic'), P = $('plate'), k = Math.min((P.clientWidth - 40) / 2.1 / w, (P.clientHeight - 24) / h); cv.style.width = w * k + 'px'; cv.style.height = h * k + 'px'; } else $('refpic').hidden = true; $('ref').setAttribute('aria-pressed', on); paint(); });
$('draw').addEventListener('click', () => { try { cur.spec = JSON.parse($('json').value); } catch (e) { $('err').textContent = 'JSON の書き方が正しくありません。' + e.message; return; } const d = cur.spec.draw && steps(cur.spec.draw); if (d) { $('step').max = d.length; $('step').value = d.length; stepText(d.length); } paint(); });
$('undo').addEventListener('click', () => { cur.spec = JSON.parse(cur.text); $('json').value = pretty(cur.spec); $('draw').click(); });
$('copy-json').addEventListener('click', (e) => copy($('json').value, e.target)); $('copy-brief').addEventListener('click', (e) => copy($('i-brief').textContent, e.target)); $('close').addEventListener('click', () => $('item').close()); $('item').addEventListener('close', () => { clearInterval(timer); timer = 0; $('play').textContent = '再生'; cur = null; }); $('item').addEventListener('click', (e) => { if (e.target === $('item')) $('item').close(); });

// ---- 行き先
const VIEWS = ['solo', 'ref', 'compare', 'blind']; let at = { view: 'solo', id: 'all' };
$('aisle').replaceChildren(...[{ id: 'all', name: 'すべての画風' }, ...shown].map((s) => { const b = el('button', '', s.name); b.type = 'button'; b.dataset.id = s.id; b.addEventListener('click', () => { location.hash = `${at.view}/${s.id}`; }); return b; }));
for (const b of $('views').children) b.addEventListener('click', () => { location.hash = b.dataset.view === 'blind' ? 'blind' : `${b.dataset.view}/${at.id}`; });
/** #見かた/画風。前の書き方（#画風、#all）は、作り方の比較として開く */
function where() { let [v, id = 'all'] = location.hash.slice(1).split('/'); if (v === 'all' || styles.some((s) => s.id === v)) [v, id] = ['compare', v]; return { view: VIEWS.includes(v) ? v : 'solo', id: styles.some((s) => s.id === id) ? id : 'all' }; }
function route() { const w = where(), s = styles.find((x) => x.id === w.id); if (w.view === 'blind') w.id = at.id; at = w; press($('views'), 'view', at.view); $('aisle').hidden = at.view === 'blind'; press($('aisle'), 'id', at.id); for (const n of [$('aisle'), $('views')]) { const b = n.querySelector('[aria-pressed="true"]'); if (b) n.scrollLeft = b.offsetLeft - n.offsetLeft - (n.clientWidth - b.offsetWidth) / 2; } if (at.view === 'blind') showBlind(); else if (at.view === 'compare') showCompare(s); else showGallery(at.view, s); }
addEventListener('hashchange', () => { route(); scrollTo(0, 0); $('main').focus({ preventScroll: true }); }); let rw = innerWidth; addEventListener('resize', () => { if (innerWidth === rw) return; rw = innerWidth; if (at.view !== 'blind') route(); if (cur?.spec) paint(); }); route();
