// node tools/build.mjs [画風id...]   soko.json と styles/ を読み、絵を描いて img/ と catalog.json を作る。
// 画風idを付けると、その画風だけ描き直す（ほかは前の catalog.json の結果を使う）。書き方は FORMAT.md の「増やし方」。
import { createHash } from 'node:crypto'; import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { render, process as proc, count } from '../js/draw.js';
import * as png from './png.mjs';

const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), at = (...p) => path.join(R, ...p);
const J = (f) => JSON.parse(fs.readFileSync(at(f), 'utf8')), list = (d) => (fs.existsSync(at(d)) ? fs.readdirSync(at(d)).sort() : []);
const conf = J('soko.json'), ids = (k) => new Set(conf[k].map((x) => x.id)), KIND = ids('kinds'), METHOD = ids('methods'), WORLD = ids('worlds'), FAMILY = ids('families');
const only = process.argv.slice(2), old = only.length ? J('catalog.json') : null, refs = {}, styles = [], items = [], bad = [];
const need = (ok, f, why) => { if (!ok) bad.push(`${f}　${why}`); return ok; };
fs.mkdirSync(at('img'), { recursive: true });

/** 動く絵、表情のある絵の書きもれ */
function frameErrors(s) {
  const has = (id) => s.frames[id]?.draw, e = [], ids = [...Object.values(s.anims ?? {}).flatMap((a) => a.frames), ...Object.values(s.faces ?? {}).flatMap((q) => [q.closed, q.open, ...(q.blink ? [q.blink] : [])])];
  for (const id of ids) if (!has(id)) e.push(`コマ「${id}」がない`); if (!s.char) e.push('char がない');
  if (s.kind === 'sprite' && !(s.anims?.idle && s.anims?.walk && s.foot && s.anims.walk.stride)) e.push('操作キャラには idle、walk、stride、foot が要る');
  if (s.kind === 'talk') { if (!s.faces?.normal || !s.lines?.length) e.push('会話絵には normal の顔と lines が要る'); for (const l of s.lines ?? []) if (!s.faces[l.face]) e.push(`せりふの表情「${l.face}」がない`); } return e;
}
/** コマを横1列につなぐ */
function strip(all) { const { w, h } = all[0], W = w * all.length, o = new Uint8ClampedArray(W * h * 4); all.forEach((f, n) => { for (let y = 0; y < h; y++) o.set(f.rgba.subarray(y * w * 4, (y + 1) * w * 4), (y * W + n * w) * 4); }); return { w: W, h, rgba: o }; }

/** 1枚分。dir は solo guided edit（作り方を比べる絵）か works（その画風だけの絵） */
function piece(st, dir, file) {
  const f = `styles/${st.id}/${dir}/${file}`, name = file.slice(0, -5), set = dir !== 'works', s = J(f);
  const kind = set ? name : s.kind, method = set ? dir : s.method, world = s.world ?? st.world, src = s.source ?? s.reference, ref = src ? path.posix.join('styles', st.id, dir, src) : null;
  const ok = [need(KIND.has(kind), f, `kind「${kind}」が soko.json にない`), need(METHOD.has(method), f, `method「${method}」が soko.json にない`), need(WORLD.has(world), f, `world「${world}」が soko.json にない`),
    need((s.brief ?? '').length >= 100, f, '指示（brief）が短い'), need(set || s.name, f, '名前（name）がない'), need(!ref || fs.existsSync(at(ref)), f, `お手本 ${ref} がない`), need(method !== 'solo' || !(ref || s.styleReference), f, 'お手本なし（solo）なのに reference がある'), need(method !== 'style' || (s.styleReference?.length && !ref), f, '画風だけお手本（style）は styleReference だけを書く'), ...(s.frames ? frameErrors(s).map((e) => need(false, f, e)) : [])];
  if (ok.includes(false)) return;
  if (ref) refs[ref] ??= png.read(at(ref));
  const all = s.frames && Object.keys(s.frames).map((id) => render({ ...s, draw: s.frames[id].draw })), cover = s.frames && Object.keys(s.frames).indexOf(s.anims?.idle?.frames[0] ?? s.faces?.normal.closed);
  const r = all ? all[cover] : s.draw ? render(s) : proc(refs[ref], s.process), img = `img/${st.id}_${set ? kind + '_' + method : name}.png`;
  png.write(at(img), r); const sheet = all && img.replace('.png', '_sheet.png'); if (all) png.write(at(sheet), strip(all));
  items.push({ style: st.id, kind, method, world, set, name: s.name && !set ? s.name : null, img, json: f, w: r.w, h: r.h, colors: r.colors, steps: s.draw ? count(s.draw, s.defs) : 0, ref: ref ?? (s.styleReference ? path.posix.join('styles', st.id, dir, s.styleReference[0]) : null), crop: s.process?.crop ?? s.crop ?? null, ...(s.char ? { char: s.char } : {}), ...(all ? { sheet, frames: Object.keys(s.frames), anims: s.anims, faces: s.faces, lines: s.lines, foot: s.foot, colors: new Set(all.flatMap((q) => q.used)).size, steps: count(Object.values(s.frames).flatMap((q) => q.draw), s.defs) } : {}) });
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
  g.back = `img/stage${n + 1}.png`; png.write(at(g.back), render({ ...s, draw: s.draw.filter((o) => !hit(g.skip)(o) && !hit(g.front)(o)) })); if (g.front) { g.fore = `img/stage${n + 1}_front.png`; png.write(at(g.fore), render({ ...s, draw: s.draw.filter(hit(g.front)) })); }
});
fs.writeFileSync(at('catalog.json'), JSON.stringify({ ...conf, styles, items }, null, 1) + '\n');
// 版の印: 中身から決まる短い記号を index.html に書く。更新した直後に、古い js や絵が混ざらない
const h = createHash('sha1'); for (const f of ['catalog.json', 'style.css', ...list('js').map((x) => 'js/' + x), ...list('img').sort().map((x) => 'img/' + x)]) h.update(f).update(fs.readFileSync(at(f)));
const mark = h.digest('hex').slice(0, 8), page = fs.readFileSync(at('index.html'), 'utf8'), stamped = page.replace(/(href="style\.css|src="js\/app\.js)(\?v=\w+)?"/g, `$1?v=${mark}"`); need((stamped.match(/\?v=\w+"/g) ?? []).length === 2, 'index.html', '版の印を2か所に付けられない'); fs.writeFileSync(at('index.html'), stamped);
const used = new Set(items.flatMap((i) => [i.img, i.sheet]).concat(conf.stages.flatMap((g) => [g.back, g.fore])).filter(Boolean).map((x) => x.slice(4))), stray = list('img').filter((x) => x.endsWith('.png') && !used.has(x));
console.log(`${styles.length}画風 ${items.length}枚`, styles.map((s) => `${s.id} ${items.filter((i) => i.style === s.id).length}`).join('  '));
if (stray.length) console.log('使われていない画像:', stray.join(' '));
for (const b of bad) console.log('NG', b);
process.exitCode = bad.length ? 1 : 0;
