// node tools/build.mjs [画風id...]   soko.json と styles/ を読み、絵を描いて img/ と catalog.json を作る。
// 画風idを付けると、その画風だけ描き直す（ほかは前の catalog.json の結果を使う）。書き方は FORMAT.md の「増やし方」。
import { createHash } from 'node:crypto'; import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { render, process as proc, count, frame } from '../js/draw.js';
import { imagesOf, bake, compose, walkable } from '../js/map.js'; import * as png from './png.mjs';

const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), at = (...p) => path.join(R, ...p);
const J = (f) => JSON.parse(fs.readFileSync(at(f), 'utf8')), list = (d) => (fs.existsSync(at(d)) ? fs.readdirSync(at(d)).sort() : []);
const conf = J('soko.json'), ids = (k) => new Set(conf[k].map((x) => x.id)), KIND = ids('kinds'), METHOD = ids('methods'), WORLD = ids('worlds'), FAMILY = ids('families');
const only = process.argv.slice(2), old = only.length ? J('catalog.json') : null, refs = {}, styles = [], items = [], bad = [];
const need = (ok, f, why) => { if (!ok) bad.push(`${f}　${why}`); return ok; };
fs.mkdirSync(at('img'), { recursive: true });

/** 動く絵、表情のある絵の書きもれ */
function frameErrors(s) {
  const has = (id) => s.frames[id]?.draw ?? s.frames[id]?.crop, e = [], ids = [...Object.values(s.anims ?? {}).flatMap((a) => a.frames), ...Object.values(s.faces ?? {}).flatMap((q) => [q.closed, q.open, ...(q.blink ? [q.blink] : [])])];
  for (const id of ids) if (!has(id)) e.push(`コマ「${id}」がない`); if (!s.char) e.push('char がない');
  if (s.kind === 'sprite' && !(s.anims?.idle && s.anims?.walk && s.foot && s.anims.walk.stride)) e.push('操作キャラには idle、walk、stride、foot が要る');
  for (const [k, a] of Object.entries(s.anims ?? {})) if (a.ms && a.ms.length !== a.frames.length) e.push(`${k} の ms の数がコマの数と違う`);
  if (s.kind === 'talk') { if (!s.faces?.normal || !s.lines?.length) e.push('会話絵には normal の顔と lines が要る'); for (const l of s.lines ?? []) if (!s.faces[l.face]) e.push(`せりふの表情「${l.face}」がない`); } return e;
}
/** コマを横1列につなぐ */
function strip(all) { const { w, h } = all[0], W = w * all.length, o = new Uint8ClampedArray(W * h * 4); all.forEach((f, n) => { for (let y = 0; y < h; y++) o.set(f.rgba.subarray(y * w * 4, (y + 1) * w * 4), (y * W + n * w) * 4); }); return { w: W, h, rgba: o }; }

/** 物の絵を1枚に詰める。場所は shots[絵][コマ] = [x,y] */
function pack(shots) { const all = shots.flatMap((L, a) => L.map((f, b) => ({ f, a, b }))).sort((p, q) => q.f.h - p.f.h), W = 1024, pos = shots.map(() => []); let x = 0, y = 0, row = 0; for (const o of all) { if (x + o.f.w > W) { x = 0; y += row; row = 0; } pos[o.a][o.b] = [x, y]; x += o.f.w; row = Math.max(row, o.f.h); } const H = y + row, rgba = new Uint8ClampedArray(W * H * 4); for (const { f, a, b } of all) { const [u, v] = pos[a][b]; for (let j = 0; j < f.h; j++) rgba.set(f.rgba.subarray(j * f.w * 4, (j + 1) * f.w * 4), ((v + j) * W + u) * 4); } return { r: { w: W, h: H, rgba }, pos }; }
/** 歩ける地図 */
function mapPiece(s, f, img) {
  const dir = path.posix.dirname(f), b = bake(s, imagesOf(s, (q) => { const p = path.posix.join(dir, q); return fs.existsSync(at(p)) ? (refs[p] ??= png.read(at(p))) : null; })), r = compose(s, b), k = pack(b.shots), out = (x) => img.replace('.png', `_${x}.png`), m = { ground: out('ground'), atlas: out('atlas'), ...(b.fore ? { fore: out('fore') } : {}), shots: k.pos, props: b.props, solid: s.solid ?? [], open: s.open ?? [], spots: s.spots ?? [], start: s.start, places: s.places ?? [] };
  const w = walkable({ ...m, w: r.w, h: r.h }), go = need(s.start && w.free(...s.start), f, '入口（start）が歩けない所にある') && w.reach(...s.start); for (const q of m.spots) need(w.free(...q.at) && go && go(...q.at), f, `${q.char} の立つ所へ行けない`);
  png.write(at(m.ground), b.ground); png.write(at(m.atlas), k.r); if (b.fore) png.write(at(m.fore), b.fore); return { r, map: m };
}

/** 1枚分。dir は solo guided edit（作り方を比べる絵）か works（その画風だけの絵） */
function piece(st, dir, file) {
  const f = `styles/${st.id}/${dir}/${file}`, name = file.slice(0, -5), set = dir !== 'works', s = J(f);
  const kind = set ? name : s.kind, method = set ? dir : s.method, world = s.world ?? st.world, src = s.source ?? s.reference ?? Object.values(s.images ?? {})[0]?.source, ref = src ? path.posix.join('styles', st.id, dir, src) : null;
  const ok = [need(KIND.has(kind), f, `kind「${kind}」が soko.json にない`), need(METHOD.has(method), f, `method「${method}」が soko.json にない`), need(WORLD.has(world), f, `world「${world}」が soko.json にない`),
    need((s.brief ?? '').length >= 100, f, '指示（brief）が短い'), need(set || s.name, f, '名前（name）がない'), need(!ref || fs.existsSync(at(ref)), f, `お手本 ${ref} がない`), need(method !== 'solo' || !(ref || s.styleReference), f, 'お手本なし（solo）なのに reference がある'), need(method !== 'style' || (s.styleReference?.length && !ref), f, '画風だけお手本（style）は styleReference だけを書く'), ...(s.frames ? frameErrors(s).map((e) => need(false, f, e)) : [])];
  if (ok.includes(false)) return;
  if (ref) refs[ref] ??= png.read(at(ref));
  const all = s.frames && Object.keys(s.frames).map((id) => frame(s, id, refs[ref])), cover = s.frames && Object.keys(s.frames).indexOf(s.anims?.idle?.frames[0] ?? s.faces?.normal.closed);
  const img = `img/${st.id}_${set ? kind + '_' + method : name}.png`, mp = s.props && mapPiece(s, f, img), r = mp ? mp.r : all ? all[cover] : s.draw ? render(s) : proc(refs[ref], s.process);
  png.write(at(img), r); const sheet = all && img.replace('.png', '_sheet.png'); if (all) png.write(at(sheet), strip(all));
  items.push({ style: st.id, kind, method, world, set, name: s.name && !set ? s.name : null, img, json: f, w: r.w, h: r.h, colors: r.colors, steps: s.draw ? count([...s.draw, ...(s.over ?? []), ...(s.props ?? []).flatMap((p) => p.draw ?? p.frames?.flat() ?? [])], s.defs) : 0, ref: ref ?? (s.styleReference ? path.posix.join('styles', st.id, dir, s.styleReference[0]) : null), crop: s.process?.crop ?? s.crop ?? null, ...(s.char ? { char: s.char } : {}), ...(mp ? { map: mp.map } : {}), ...(all ? { sheet, frames: Object.keys(s.frames), anims: s.anims, faces: s.faces, lines: s.lines, foot: s.foot, colors: new Set(all.flatMap((q) => q.used)).size, steps: count(Object.values(s.frames).flatMap((q) => q.draw ?? []), s.defs ?? {}) } : {}) });
}

for (const id of list('styles').filter((d) => fs.existsSync(at('styles', d, 'style.json')))) {
  const f = `styles/${id}/style.json`, st = J(f);
  need(st.id === id, f, 'id がフォルダ名と違う'); need(WORLD.has(st.world), f, `world「${st.world}」が soko.json にない`); need(!st.family || FAMILY.has(st.family), f, `family「${st.family}」が soko.json にない`); need(!styles.some((s) => s.no === st.no), f, `no ${st.no} が重なっている`);
  styles.push(st);
  if (only.length && !only.includes(id)) { items.push(...old.items.filter((i) => i.style === id)); continue; }
  for (const dir of [...METHOD, 'works']) for (const file of list(`styles/${id}/${dir}`).filter((x) => x.endsWith('.json'))) try { piece(st, dir, file); } catch (e) { bad.push(`styles/${id}/${dir}/${file}　${e.message}`); }
}
styles.sort((a, b) => b.no - a.no);
const kn = conf.kinds.map((k) => k.id), mn = conf.methods.map((m) => m.id), sn = styles.map((s) => s.id), rank = (i) => [sn.indexOf(i.style), kn.indexOf(i.kind), mn.indexOf(i.method)];
items.sort((a, b) => { const p = rank(a), q = rank(b); return p[0] - q[0] || p[1] - q[1] || p[2] - q[2] || a.json.localeCompare(b.json); });
// 舞台: 場面の手順から人を抜いて背景にし、手前の物は別の層にする
conf.stages.forEach((g, n) => {
  if (!need(items.some((i) => i.json === g.scene), 'soko.json', `舞台 ${g.scene} がない`)) return; const s = JSON.parse(fs.readFileSync(at(g.scene))), hit = (L) => (o) => (L ?? []).some((x) => o.note?.startsWith(x)); for (const x of [...(g.skip ?? []), ...(g.front ?? [])]) need(s.draw.some(hit([x])), 'soko.json', `舞台の指定「${x}」が場面の note にない`);
  g.style = g.scene.split('/')[1];
  g.back = `img/stage${n + 1}.png`; png.write(at(g.back), render({ ...s, draw: s.draw.filter((o) => !hit(g.skip)(o) && !hit(g.front)(o)) })); if (g.front) { g.fore = `img/stage${n + 1}_front.png`; png.write(at(g.fore), render({ ...s, draw: s.draw.filter(hit(g.front)) })); }
});
for (const s of conf.scenes ?? []) need(s.id && s.name && s.how && fs.existsSync(at(`kado/img/${s.id}.webp`)), 'soko.json', `さわれる街角「${s.id}」の名前か絵がない`);   // 立体の本体は kado/tools/build.mjs が作る
fs.writeFileSync(at('catalog.json'), JSON.stringify({ ...conf, styles, items }, null, 1) + '\n');
// 版の印: 中身から決まる短い記号を index.html に書く。更新した直後に、古い js や絵が混ざらない
const h = createHash('sha1'); for (const f of ['catalog.json', 'style.css', ...list('js').map((x) => 'js/' + x), ...list('img').sort().map((x) => 'img/' + x)]) h.update(f).update(fs.readFileSync(at(f)));
const mark = h.digest('hex').slice(0, 8), page = fs.readFileSync(at('index.html'), 'utf8'), stamped = page.replace(/(href="style\.css|src="js\/app\.js)(\?v=\w+)?"/g, `$1?v=${mark}"`); need((stamped.match(/\?v=\w+"/g) ?? []).length === 2, 'index.html', '版の印を2か所に付けられない'); fs.writeFileSync(at('index.html'), stamped);
const used = new Set(items.flatMap((i) => [i.img, i.sheet, i.map?.ground, i.map?.atlas, i.map?.fore]).concat(conf.stages.flatMap((g) => [g.back, g.fore])).filter(Boolean).map((x) => x.slice(4))), stray = list('img').filter((x) => x.endsWith('.png') && !used.has(x));
console.log(`${styles.length}画風 ${items.length}枚`, styles.map((s) => `${s.id} ${items.filter((i) => i.style === s.id).length}`).join('  '));
if (stray.length) console.log('使われていない画像:', stray.join(' '));
for (const b of bad) console.log('NG', b);
process.exitCode = bad.length ? 1 : 0;
