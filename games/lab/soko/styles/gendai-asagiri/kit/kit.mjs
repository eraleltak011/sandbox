// 朝霧の茶の村: 人物の型。使い方は README.md、ひな形は template.mjs
// sprite(spec) 操作キャラ / talk(spec) 会話絵 / save(path, art) 検査して書き出す
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { render } from '../../../js/draw.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const A = path.resolve(HERE, '..');
export const PAL = JSON.parse(fs.readFileSync(path.join(HERE, 'palette.json'), 'utf8'));
/** 名前で色を取り出す。pal('skin1','ink') → { skin1:'#..', ink:'#..' } */
export const pal = (...n) => Object.fromEntries(n.flat().map((k) => { if (!PAL[k]) throw Error(`共有の色にない: ${k}`); return [k, PAL[k]]; }));

/** 1段暗くする対応表。shade() は全部、shade('ai','skin') はその素材だけ。奥の手足と、またがる影に使う */
export function shade(...fam) {
  const m = {};
  for (const k of Object.keys(PAL)) { const q = k.match(/^([a-z]+)(\d)$/); if (!q || q[1] === 'ink' || (fam.length && !fam.includes(q[1]))) continue; const lo = q[1] + (+q[2] - 1); if (PAL[lo]) m[k] = lo; }
  return m;
}
/** 輪郭(外側に1ドット)。影の側(右と下)は ink、光の側(上と左)は素材の段1。部品の最後に ...rim({ skin3:'skin1', ai2:'ai1' }) と置く。
 *  光の側に出る素材は全部書く(書かない素材は、光の側に輪郭が付かない)。左下がりの階段に残る ink も素材の色に直す */
export const rim = (light = {}) => [
  { note: '影の側の輪郭', edge: 'ink', dir: [[1, 0], [0, 1]] },
  ...(Object.keys(light).length ? [{ note: '光の側の輪郭', edgeMap: light, dir: [[-1, 0], [0, -1]] }] : []),
  ...[...new Set(Object.values(light))].map((c) => ({ note: '階段の直し', edge: c, side: 'in', on: ['ink'], dir: [[1, 0]], against: Object.keys(light).filter((k) => light[k] === c) }))];
/** 全周を ink で囲む(小物や手など、細くて内側を削りたくない部品) */
export const ring = () => [{ edge: 'ink' }];

const R = Math.round, TAU = Math.PI * 2;
const BOB8 = [0, 1, 0, -1, 0, 1, 0, -1];      // 腰の上下。接地の次のコマで沈み、すれ違いで上がる
const BREATH4 = [0, 1, 1, 0];                 // 立ちの息づかい(1 = 1ドット沈む)
const SWING = [[-1.3, 0.75], [0.2, 1], [1.6, 0.5]]; // 浮いた足の位置(歩幅の倍率)と高さ(lift の倍率)
/** 歩き8コマの足運び。i コマ目の、腰から見た足の x と浮き。0〜4 が接地で毎コマ step ずつ後ろへ */
export function footAt(i, stride, lift = 4) {
  const step = stride / 8, k = ((i % 8) + 8) % 8;
  if (k <= 4) return { x: R((2 - k) * step), lift: 0, ground: true };
  const [m, h] = SWING[k - 5]; return { x: R(m * step), lift: Math.max(1, R(h * lift)), ground: false };
}

const META = new WeakMap();

/** キットの標準の足。腰から足首へ線を引き、靴を置く */
function stdLeg(L, hip, fx, gy, lift, moving) {
  const w = L.w ?? 4, sh = L.shoeH ?? 3, sl = L.shoeLen ?? 6, ay = gy - lift - sh, [hx, hy] = hip;
  const bend = lift ? 1.5 + lift * 0.5 : moving && fx > hx ? 1 : 0, kx = (hx + fx) / 2 + bend, ky = (hy + ay) / 2;
  const pts = [[hx + 0.5, hy], [kx + 0.5, ky], [fx + 0.5, ay - 1.5]], g = [{ line: L.pants, curve: pts, w }];
  if (L.shin) g.push({ line: L.shin, pts: [[(kx + fx) / 2 + 0.5, (ky + ay) / 2], [fx + 0.5, ay - 1.5]], w });
  const hx0 = fx - R(sl / 3);
  g.push({ fill: L.shoe, rect: [hx0, ay, sl, sh] });
  if (L.shoeTop) g.push({ fill: L.shoeTop, rect: [hx0, ay, sl - 1, 1] });
  if (L.sole) g.push({ fill: L.sole, rect: [hx0, ay + sh - 1, sl, 1] });
  g.push(...(L.light ? rim(L.light) : ring()));
  return g;
}

/**
 * 操作キャラ。80x64、foot [40,60]、右向き。
 * spec: { char, name, brief, defs, layers, legs, walk, idle, act }
 *  layers: 奥から順。{ id, use, follow, lag, swing, phase, pivot, sway, far } か 'legs' 'legFar' 'legNear'
 *  legs:   { mode:'std'|'own'|'none', hip:[40,45], gap:2, ... }
 *  walk:   { stride, fps, bob, lean, lift, name, frames:[8コマの上書き] }
 *  idle:   { fps, breathe, name, frames:[4コマの上書き] }
 *  act:    { name, fps, frames:[6コマ。{ body, lean, legs, set:{id:{at,rot,use,hide}}, add, under }] }
 */
export function sprite(spec) {
  const foot = spec.foot ?? [40, 60], size = spec.size ?? [80, 64], gy = foot[1];
  const L = { mode: 'std', hip: [foot[0], gy - 15], gap: 2, stand: 3, ...spec.legs }, W = { stride: 24, fps: 9, bob: 1, lean: 0, lift: 4, name: '歩き', ...spec.walk }, I = { fps: 3, breathe: 1, name: '立ち', ...spec.idle }, Act = spec.act;
  if (!Act || Act.frames?.length !== 6) throw Error('act.frames は6コマ');
  const farMap = L.farMap ?? shade(), defs = { ...spec.defs };
  const legCmd = (which, pose, bodyDy, moving) => {
    if (L.mode === 'none') return [];
    const far = which === 'far', hip = [L.hip[0] + (far ? L.gap : -L.gap + 1), L.hip[1] + bodyDy], p = pose[which];
    let g;
    if (L.mode === 'own') { // 自分で描いた足の部品。立った形(腰 hip、足もと foot)で描いてあるものを、腰で回して足先を合わせる
      const len = gy - hip[1], deg = -Math.atan2(p.x - (far ? L.stand : -L.stand), len) * 180 / Math.PI;
      g = [{ use: p.use ?? (p.lift ? L.up ?? L.use : L.use), rot: [R(deg), hip[0], hip[1]], at: [far ? L.stand + L.gap : -L.stand - L.gap + 1, -p.lift] }];
    } else g = stdLeg(L, hip, foot[0] + p.x + (far ? L.gap : -L.gap + 1), gy, p.lift, moving);
    return [{ note: far ? '奥の足' : '手前の足', group: g, ...(far ? { recolor: farMap } : {}) }];
  };
  const build = (kind, i, n, over = {}) => {
    const walk = kind === 'walk', table = walk ? BOB8 : BREATH4, amp = walk ? W.bob : I.breathe;
    const dyOf = (lag = 0, follow = 1) => over.body != null ? R(over.body * follow) : kind === 'act' ? 0 : R(table[(((i - lag) % n) + n) % n] * amp * follow);
    const lean = over.lean ?? (walk ? W.lean : 0);
    const pose = { near: walk ? footAt(i, W.stride, W.lift) : { x: -L.stand, lift: 0 }, far: walk ? footAt(i + 4, W.stride, W.lift) : { x: L.stand, lift: 0 }, ...over.legs };
    const out = [...(over.under ?? [])];
    for (const raw of spec.layers) {
      if (raw === 'legs' || raw === 'legFar' || raw === 'legNear') { const b = dyOf(0, 1); if (raw !== 'legNear') out.push(...legCmd('far', pose, b, walk)); if (raw !== 'legFar') out.push(...legCmd('near', pose, b, walk)); continue; }
      const l = typeof raw === 'string' ? { use: raw } : raw, id = l.id ?? l.use, s = over.set?.[id] ?? {};
      if (s.hide || (l.hide && !s.use)) continue;
      const th = TAU * ((i - (l.lag ?? 0)) / n + (l.phase ?? 0));
      let at = [0, dyOf(l.lag, l.follow ?? 1)], deg = 0;
      if (walk) { at[0] += R((l.sway ?? 0) * Math.sin(th)); deg = (l.swing ?? 0) * Math.cos(th); }
      else if (kind === 'idle' && l.idleSwing) deg = l.idleSwing * Math.sin(TAU * (i - (l.lag ?? 0)) / n);
      if (lean) at[0] += R(Math.tan(lean * Math.PI / 180) * (L.hip[1] - (l.y ?? l.pivot?.[1] ?? L.hip[1] - 8))); // 前のめり: 回さず、高い部品ほど前へずらす(回すと縁が崩れる)
      if (s.at) at = [at[0] + s.at[0], at[1] + s.at[1]];
      let rot = null;
      if (s.rot != null) rot = Array.isArray(s.rot) ? s.rot : [s.rot, ...(l.pivot ?? L.hip)]; else if (deg) rot = [R(deg), ...(l.pivot ?? L.hip)];
      const u = { note: id, use: s.use ?? l.use, ...(at[0] || at[1] ? { at } : {}), ...(rot && rot[0] ? { rot } : {}), ...(l.far ? { recolor: l.farMap ?? farMap } : {}) };
      out.push(u);
    }
    out.push(...(over.add ?? []));
    return out;
  };
  const frames = {}, ids = (p, n) => Array.from({ length: n }, (_, k) => p + (k + 1));
  for (let i = 0; i < 4; i++) frames['idle' + (i + 1)] = { name: '立ち' + (i + 1), draw: build('idle', i, 4, I.frames?.[i]) };
  for (let i = 0; i < 8; i++) frames['walk' + (i + 1)] = { name: '歩き' + (i + 1), draw: build('walk', i, 8, W.frames?.[i]) };
  for (let i = 0; i < 6; i++) frames['act' + (i + 1)] = { name: 'しぐさ' + (i + 1), draw: build('act', i, 6, Act.frames[i]) };
  const art = { style: 'gendai-asagiri', kind: 'sprite', method: 'style', styleReference: ['../ref_scene.png', '../ref_style.png'], char: spec.char, name: spec.name, size, foot, brief: spec.brief, palette: {}, defs, frames,
    anims: { idle: { name: I.name, fps: I.fps, frames: ids('idle', 4) }, walk: { name: W.name, fps: W.fps, stride: W.stride, frames: ids('walk', 8) }, act: { name: Act.name ?? 'しぐさ', fps: Act.fps ?? 6, frames: ids('act', 6) } } };
  // 着いた足の移動の合計(検査用)。上書きした足は数えない
  let moved = 0; for (let i = 0; i < 8; i++) for (const o of [0, 4]) { const a = footAt(i + o, W.stride), b = footAt(i + o + 1, W.stride); if (a.ground && b.ground) moved += a.x - b.x; }
  META.set(art, { moved, legs: L.mode });
  return finish(art);
}

const FACE = { // 表情ごとの既定のずれ。tilt 首の傾き(度、右へ倒すと正)、shoulder 肩の上下、brow 眉の上下、head 頭の上下
  normal: { name: 'ふつう', tilt: 0, shoulder: 0, brow: 0, head: 0 },
  smile: { name: '笑い', tilt: 3, shoulder: 0, brow: -1, head: 1 },
  surprise: { name: '驚き', tilt: -2, shoulder: -3, brow: -3, head: -2 },
  trouble: { name: '困る', tilt: -4, shoulder: 1, brow: 1, head: 1 } };
/**
 * 会話絵。160x160、胸から上、斜め右向き。9コマ。
 * spec: { char, name, brief, defs, layers, pivot:[首の付け根], faces, blink, lines }
 *  layers: 奥から順。{ use, on:'head'|'body'|'still' } か { slot:'eyes'|'brows'|'mouth'|好きな名前, on }
 *  faces:  { normal:{ eyes, brows, mouthC, mouthO, 好きな slot 名:部品, swap:{元の部品:別の部品}, tilt, shoulder, brow, head, name }, smile, surprise, trouble }
 *  blink:  ふつうのまばたきの目の部品
 */
export function talk(spec) {
  const size = spec.size ?? [160, 160], pivot = spec.pivot ?? [80, 112], frames = {}, faces = {};
  const one = (f, c, mouth, eyes) => {
    const out = [];
    for (const raw of spec.layers) {
      const l = typeof raw === 'string' ? { use: raw } : raw; let use = l.use, on = l.on ?? 'body', at = [0, 0];
      if (l.slot) { use = l.slot === 'mouth' ? mouth : l.slot === 'eyes' ? eyes : c[l.slot === 'brows' ? 'brows' : l.slot]; on = l.on ?? (['eyes', 'brows', 'mouth'].includes(l.slot) ? 'head' : 'body'); if (l.slot === 'brows') at = [0, c.brow]; }
      else use = c.swap?.[use] ?? use;
      if (!use) continue;
      if (!spec.defs[use]) throw Error(`${f}: 部品「${use}」が defs にない`);
      if (on === 'body') at = [at[0], at[1] + c.shoulder]; if (on === 'head') at = [at[0], at[1] + c.head + R(c.shoulder / 2)];
      const u = { note: l.slot ?? use, use, ...(at[0] || at[1] ? { at, rot: [0, 0, 0] } : {}) }; // rot 0: 枠の外(y=160より下)に描いた分も、ずらしたときに出てくる
      out.push(on === 'head' && c.tilt ? { note: u.note, group: [u], rot: [c.tilt, pivot[0], pivot[1]] } : u);
    }
    return out;
  };
  for (const f of ['normal', 'smile', 'surprise', 'trouble']) {
    const c = { ...FACE[f], ...spec.faces[f] }; if (!c.eyes || !c.mouthC || !c.mouthO) throw Error(`faces.${f} に eyes、mouthC、mouthO が要る`);
    frames[f + '_closed'] = { name: c.name, draw: one(f, c, c.mouthC, c.eyes) };
    frames[f + '_open'] = { name: c.name + '(口をあける)', draw: one(f, c, c.mouthO, c.eyes) };
    faces[f] = { name: c.name, closed: f + '_closed', open: f + '_open' };
    if (f === 'normal') { if (!spec.blink) throw Error('blink(まばたきの目の部品)が要る'); frames.normal_blink = { name: 'まばたき', draw: one(f, c, c.mouthC, spec.blink) }; faces.normal.blink = 'normal_blink'; }
  }
  const order = ['normal_closed', 'normal_open', 'normal_blink', 'smile_closed', 'smile_open', 'surprise_closed', 'surprise_open', 'trouble_closed', 'trouble_open'];
  return finish({ style: 'gendai-asagiri', kind: 'talk', method: 'style', styleReference: ['../ref_scene.png', '../ref_style.png'], char: spec.char, name: spec.name, size, brief: spec.brief, palette: {}, defs: { ...spec.defs },
    frames: Object.fromEntries(order.map((k) => [k, frames[k]])), faces, lines: spec.lines });
}

/** パレットを「使った色だけ」にする。手順に出てくる共有の色の名前を集め、描いてみて、出た色だけ残す */
function finish(art) {
  const names = new Set(), walk = (v, k) => { if (typeof v === 'string') { if (PAL[v] && !['note', 'name', 'use', 'text'].includes(k)) names.add(v); } else if (Array.isArray(v)) v.forEach((q) => walk(q, k)); else if (v && typeof v === 'object') for (const [a, b] of Object.entries(v)) { if (['tone', 'edgeMap', 'recolor'].includes(k) && PAL[a]) names.add(a); walk(b, a); } };
  walk(art.defs); walk(art.frames);
  const meta = META.get(art), wide = pal(Object.keys(PAL).filter((k) => names.has(k))); art.palette = wide;
  const used = new Set(); for (const id of Object.keys(art.frames)) for (const q of render({ ...art, draw: art.frames[id].draw }).used ?? []) used.add(q);
  const tight = pal(Object.keys(PAL).filter((k) => used.has(k)));
  try { art.palette = tight; for (const id of Object.keys(art.frames)) render({ ...art, draw: art.frames[id].draw }); } catch { art.palette = wide; }
  if (meta) META.set(art, meta);
  return art;
}

const hex = (r, i) => '#' + [0, 1, 2].map((q) => r[i + q].toString(16).padStart(2, '0')).join('');
/** 検査。{ errors:[], warns:[], info:{} } を返す。check.mjs も同じものを使う */
export function inspect(art) {
  const errors = [], warns = [], info = {}, known = new Set(Object.values(PAL)), meta = META.get(art);
  for (const k of ['kind', 'char', 'name', 'brief', 'size', 'frames']) if (!art[k]) errors.push(`${k} がない`);
  if (art.method !== 'style') errors.push('method は "style"');
  if (JSON.stringify(art.styleReference) !== JSON.stringify(['../ref_scene.png', '../ref_style.png'])) errors.push('styleReference は ["../ref_scene.png","../ref_style.png"]');
  if (art.world) errors.push('world は書かない(既定の chamura)');
  if (art.source || art.reference) errors.push('source / reference は書かない');
  if ((art.brief ?? '').length < 100) errors.push(`brief が ${(art.brief ?? '').length} 字(100字以上)`);
  for (const [k, v] of Object.entries(art.palette ?? {})) if (PAL[k] !== v) errors.push(`共有の色と違う: ${k} ${v}`);
  if (!art.frames) return { errors, warns, info };
  const need = [...Object.values(art.anims ?? {}).flatMap((a) => a.frames), ...Object.values(art.faces ?? {}).flatMap((q) => [q.closed, q.open, ...(q.blink ? [q.blink] : [])])];
  for (const id of need) if (!art.frames[id]?.draw) errors.push(`コマ「${id}」がない`);
  if (art.kind === 'sprite' && !(art.anims?.idle && art.anims?.walk?.stride && art.foot)) errors.push('操作キャラには idle、walk、stride、foot が要る');
  if (art.kind === 'sprite') for (const [k, n] of [['idle', 4], ['walk', 8], ['act', 6]]) if (art.anims?.[k]?.frames.length !== n) errors.push(`${k} は ${n} コマ`);
  if (art.kind === 'talk') { for (const f of ['normal', 'smile', 'surprise', 'trouble']) if (!art.faces?.[f]) errors.push(`表情 ${f} がない`); if (!art.faces?.normal?.blink) errors.push('まばたきがない'); if (art.lines?.length !== 6) errors.push('せりふ(lines)は6つ'); for (const l of art.lines ?? []) if (!art.faces?.[l.face]) errors.push(`せりふの表情「${l.face}」がない`); }
  const [w, h] = art.size, used = new Set(), tops = []; let lone = 0;
  for (const id of Object.keys(art.frames)) {
    let r; try { r = render({ ...art, draw: art.frames[id].draw }); } catch (e) { errors.push(`${id}: ${e.message}`); continue; }
    let low = -1, top = h; const c = (x, y) => (x < 0 || y < 0 || x >= w || y >= h || !r.rgba[(y * w + x) * 4 + 3] ? null : hex(r.rgba, (y * w + x) * 4));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = c(x, y); if (!v) continue; used.add(v); low = Math.max(low, y); top = Math.min(top, y);
      let same = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if ((a || b) && c(x + a, y + b) === v) same++; if (!same) lone++; }
    tops.push(top);
    if (art.kind === 'sprite' && low !== art.foot[1]) errors.push(`${id}: 足の最下段 y=${low}、foot は y=${art.foot[1]}`);
    if (art.kind === 'talk' && low !== h - 1) warns.push(`${id}: 下の端まで届いていない(y=${low})`);
  }
  for (const v of used) if (!known.has(v)) errors.push(`共有の色にない色: ${v}`);
  const max = art.kind === 'sprite' ? 24 : 40; if (used.size > max) errors.push(`${used.size} 色(${max} 色まで)`);
  info.colors = used.size; info.frames = Object.keys(art.frames).length; info.lone = Math.round(lone / info.frames * 10) / 10; info.height = art.kind === 'sprite' ? art.foot[1] - Math.min(...tops) + 1 : null;
  if (art.kind === 'sprite' && (info.height < 44 || info.height > 52)) warns.push(`背の高さ ${info.height}(44〜52)`);
  if (meta && meta.moved !== art.anims.walk.stride) warns.push(`着いた足の移動の合計 ${meta.moved} と stride ${art.anims.walk.stride} が違う(stride を 8 の倍数に)`);
  if (art.kind === 'sprite' && art.anims.walk.stride % 8) warns.push('stride が 8 の倍数でない。着いた足の幅がコマでそろわない');
  if (info.lone > (art.kind === 'sprite' ? 14 : 80)) warns.push(`孤立した1ドットが1コマ平均 ${info.lone} 個`);
  return { errors, warns, info };
}

/** 検査してから書き出す。だめなら理由を出して止める */
export function save(file, art) {
  const { errors, warns, info } = inspect(art), name = path.basename(file);
  for (const q of warns) console.log(`注意 ${name}: ${q}`);
  if (errors.length) { for (const q of errors) console.log(`NG ${name}: ${q}`); throw Error(`${name}: 検査で止めた(${errors.length} 件)`); }
  fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(art, null, 1) + '\n');
  console.log(`OK ${name}: ${info.colors}色 ${info.frames}コマ 孤立${info.lone}${info.height ? ' 背' + info.height : ''}`);
  return info;
}
