// node tools/build.mjs [画風id...]   soko.json と styles/ を読み、絵を描いて img/ と catalog.json を作る。
// 画風idを付けると、その画風だけ描き直す（ほかは前の catalog.json の結果を使う）。書き方は FORMAT.md の「増やし方」。
import fs from 'node:fs';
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

/** 1枚分。dir は solo guided edit（作り方を比べる絵）か works（その画風だけの絵） */
function piece(st, dir, file) {
  const f = `styles/${st.id}/${dir}/${file}`, name = file.slice(0, -5), set = dir !== 'works', s = J(f);
  const kind = set ? name : s.kind, method = set ? dir : s.method, world = s.world ?? st.world, src = s.source ?? s.reference, ref = src ? path.posix.join('styles', st.id, dir, src) : null;
  const ok = [need(KIND.has(kind), f, `kind「${kind}」が soko.json にない`), need(METHOD.has(method), f, `method「${method}」が soko.json にない`), need(WORLD.has(world), f, `world「${world}」が soko.json にない`),
    need((s.brief ?? '').length >= 100, f, '指示（brief）が短い'), need(set || s.name, f, '名前（name）がない'), need(!ref || fs.existsSync(at(ref)), f, `お手本 ${ref} がない`), need(method !== 'solo' || !ref, f, 'お手本なし（solo）なのに reference がある')];
  if (ok.includes(false)) return;
  if (ref) refs[ref] ??= png.read(at(ref));
  const r = s.draw ? render(s) : proc(refs[ref], s.process), img = `img/${st.id}_${set ? kind + '_' + method : name}.png`;
  png.write(at(img), r);
  items.push({ style: st.id, kind, method, world, set, name: s.name && !set ? s.name : null, img, json: f, w: r.w, h: r.h, colors: r.colors, steps: s.draw ? count(s.draw, s.defs) : 0, ref, crop: s.process?.crop ?? s.crop ?? null });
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
fs.writeFileSync(at('catalog.json'), JSON.stringify({ ...conf, styles, items }, null, 1) + '\n');
const used = new Set(items.map((i) => i.img.slice(4))), stray = list('img').filter((x) => x.endsWith('.png') && !used.has(x));
console.log(`${styles.length}画風 ${items.length}枚`, styles.map((s) => `${s.id} ${items.filter((i) => i.style === s.id).length}`).join('  '));
if (stray.length) console.log('使われていない画像:', stray.join(' '));
for (const b of bad) console.log('NG', b);
process.exitCode = bad.length ? 1 : 0;
