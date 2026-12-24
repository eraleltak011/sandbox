// 朝霧の茶の村: 物・建物・地形の部品。
// どの関数も「足もとの中央 = [0,0]、上は y がマイナス」で描いた命令の並びを返す。
// 並べるときは put(部品, x, y, 'note') を使う(落ち影 + 輪郭つきの group になる)。
// 色は kit/palette.json の名前だけ。素材は 'wood' 'soil' 'stone' のように段を除いた名前で渡す。
// 使い方の例は src/props.mjs(一覧)と src/scene.mjs(場面)。
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
export const PAL = JSON.parse(fs.readFileSync(path.join(here, 'palette.json'), 'utf8'));
const MAX = {}; for (const k of Object.keys(PAL)) { const m = k.match(/^([a-z]+?)(\d)$/); if (m) MAX[m[1]] = Math.max(MAX[m[1]] ?? 0, +m[2]); }
/** 素材の段。c('wood',5) は wood4 に丸める */
export const c = (mat, n) => (MAX[mat] ? mat + Math.max(1, Math.min(MAX[mat], n)) : mat);
/** 素材の [影, 基本, 光]。3段の素材(kara tin)は 1,2,3、4段の素材は 2,3,4 */
export const tri = (mat) => (MAX[mat] >= 4 ? [mat + 2, mat + 3, mat + 4] : [mat + 1, mat + 2, mat + 3]);
/** 全素材を1段下げる対応表(またがる影に使う) */
export const DOWN = {};
for (const k of Object.keys(PAL)) { const m = k.match(/^([a-z]+?)(\d)$/); if (m && MAX[m[1]] > 2 && m[1] !== 'ink' && +m[2] > 1) DOWN[k] = m[1] + (m[2] - 1); }
/** 霧でかすませる対応表(奥の物に recolor で重ねる) */
export const FOG = { ink: 'tin1', ink2: 'tin1', leaf1: 'leaf2', leaf2: 'leaf3', leaf3: 'tin2', leaf4: 'mist1', leaf5: 'mist2', stone1: 'stone2', stone2: 'tin2', stone3: 'mist1', stone4: 'mist2', soil1: 'stone2', soil2: 'stone3', soil3: 'mist1', soil4: 'mist2', wood1: 'tin1', wood2: 'stone2', wood3: 'stone3', wood4: 'mist1', tin1: 'tin2', tin2: 'mist1', tin3: 'mist2', rust1: 'stone2', rust2: 'stone3' };

/** 種つきの乱数 */
export const rng = (seed = 1) => { let a = (seed * 2654435761) >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const ri = (R, a, b) => a + Math.floor(R() * (Math.max(a, b) - a + 1));
const R4 = (x, y, w, h) => ({ rect: [x, y, w, h] });
const F = (col, shape, o = {}) => ({ fill: col, ...shape, ...o });
const T = (map, shape, o = {}) => ({ tone: map, ...shape, ...o });
const tag = (a, sw, sh) => { a.sw = sw; a.sh = sh; return a; };

/** 命令の並びを dx,dy だけずらす(path は使わない約束) */
export function shift(cmds, dx, dy) {
  const P = (p) => [p[0] + dx, p[1] + dy, ...p.slice(2)];
  const one = (o) => {
    const n = { ...o };
    if (o.rect) n.rect = [o.rect[0] + dx, o.rect[1] + dy, o.rect[2], o.rect[3]];
    if (o.ellipse) n.ellipse = [o.ellipse[0] + dx, o.ellipse[1] + dy, ...o.ellipse.slice(2)];
    for (const k of ['poly', 'smooth', 'pts', 'curve']) if (o[k]) n[k] = o[k].map(P);
    for (const k of ['from', 'to']) if (o[k]) n[k] = P(o[k]);
    if (o.center) n.center = [o.center[0] + dx, o.center[1] + dy, o.center[2], o.center[3]];
    if (o.px) n.at = P(o.at ?? [0, 0]);
    for (const k of ['also', 'minus', 'group']) if (o[k]) n[k] = o[k].map(one);
    if (o.path) throw Error('shift: path は使えない');
    return n;
  };
  return cmds.map(one);
}
/** 落ち影(右下へ)。地面の色を1段下げる。group の外に置く */
export const kage = (x, y, w, len = 3, h = 2) => T(DOWN, { ellipse: [x + len / 2 + 1, y - 0.5, w / 2 + len / 2, h] }, { note: '接地の影' });
/** 部品を x,y に置く。返すのは [影, group]。opt.shadow:false で影なし、opt.fog で霧がけ、opt.front で note を「手前の」にする */
export function put(part, x, y, note, opt = {}) {
  const g = { note: opt.front && !note.startsWith('手前の') ? '手前の' + note : note, group: shift(part, x, y) }, out = [];
  if (opt.shadow !== false && part.sw) out.push(kage(x, y, part.sw, Math.max(2, Math.round((part.sh ?? 9) / 3))));
  if (opt.fog) g.recolor = opt.fog === true ? FOG : opt.fog;
  out.push(g); return out;
}
/** 外側に ink の輪郭、光の側(上と左)だけ素材の段1に置きかえる */
const ol = (mat, x0, y0, x1, y1) => [{ edge: 'ink' }, T({ ink: c(mat, 1) }, { poly: [[x0 - 2, y0 - 2], [x1 - 1, y0 - 2], [x0 - 2, y1 - 1]] })];
/** 2〜5ドットの塊 */
const CL = [[[0, 0, 2, 1]], [[0, 0, 3, 1], [1, 1, 2, 1]], [[0, 0, 2, 2]], [[1, 0, 2, 1], [0, 1, 3, 1]], [[0, 0, 3, 1]], [[0, 0, 2, 1], [0, 1, 1, 1]], [[0, 0, 1, 2], [1, 1, 2, 1]]];
export const clump = (col, x, y, k = 0, o = {}) => { const s = CL[((k % CL.length) + CL.length) % CL.length]; return { fill: col, rect: [x + s[0][0], y + s[0][1], s[0][2], s[0][3]], ...(s[1] ? { also: s.slice(1).map((q) => ({ rect: [x + q[0], y + q[1], q[2], q[3]] })) } : {}), ...o }; };

// ───────── 傷みの重ね(box = [x,y,w,h] の中に、seed で位置が変わる) ─────────
export const wear = {
  /** はげ: 面の縁の近くに、1段明るい(または暗い)塊 */
  hage(box, mat, seed = 1, n = 3) { const R = rng(seed), [x, y, w, h] = box, [lo, mid, hi] = tri(mat), out = []; for (let i = 0; i < n; i++) { const up = R() < 0.5, px = x + ri(R, 0, w - 3), py = R() < 0.5 ? y + ri(R, 0, 1) : y + h - 2 - ri(R, 0, 1); out.push(clump(up ? hi : lo, px, py, ri(R, 0, 6), { on: [mid], note: 'はげ' })); } return out; },
  /** こけ: 上の縁(foot なら足もと)に leaf3 の塊 */
  koke(box, on, seed = 1, n = 2, foot = false) { const R = rng(seed + 7), [x, y, w, h] = box, out = []; for (let i = 0; i < n; i++) out.push(clump('leaf3', x + ri(R, 0, w - 3), foot ? y + h - 2 : y, ri(R, 0, 4), { on, note: 'こけ' })); return out; },
  /** 継ぎ当て: 色の違う板きれ。縁を段1の線で囲う */
  tsugi(box, mat, seed = 1) { const R = rng(seed + 13), [x, y, w, h] = box, [lo, mid, hi] = tri(mat), pw = ri(R, 4, 6), ph = ri(R, 4, 6), px = x + ri(R, 1, w - pw - 1), py = y + ri(R, 1, h - ph - 1), light = R() < 0.5; return [F(c(mat, 1), R4(px - 1, py - 1, pw + 2, ph + 2), { on: [lo, mid, hi], note: '継ぎ当ての縁' }), F(light ? hi : lo, R4(px, py, pw, ph), { on: [c(mat, 1)] }), F(mid, R4(px, py + ph - 1, pw, 1), { on: [light ? hi : lo] })]; },
  /** 布の継ぎ当て: 違う色の四角に kina3 の縫い目を1ドットおきに */
  nuno(x, y, w, h, col, on) { const o = [F(col, R4(x, y, w, h), { on, note: '布の継ぎ当て' })]; const dots = []; for (let i = 0; i < w; i += 2) dots.push(R4(x + i, y, 1, 1), R4(x + i, y + h - 1, 1, 1)); for (let j = 2; j < h - 1; j += 2) dots.push(R4(x, y + j, 1, 1), R4(x + w - 1, y + j, 1, 1)); o.push({ fill: 'kina3', ...dots[0], also: dots.slice(1), on: [col], note: '縫い目' }); return o; },
  /** 貼り紙。torn ではがした跡だけ */
  harigami(box, seed = 1, torn = false) { const R = rng(seed + 29), [x, y, w, h] = box, pw = ri(R, 5, 7), ph = ri(R, 6, 8), px = x + ri(R, 1, w - pw - 1), py = y + ri(R, 1, h - ph - 1); return torn ? [T(DOWN, R4(px, py, pw, ph), { note: '貼り紙をはがした跡' }), F('kina2', R4(px, py, 3, 2), { note: '残った紙きれ' })] : [F('kina3', R4(px, py, pw, ph), { note: '貼り紙', minus: [R4(px + pw - 2, py + ph - 1, 2, 1), R4(px + pw - 1, py + ph - 2, 1, 1)] }), F('kina2', R4(px, py + ph - 1, pw - 2, 1), { on: ['kina3'] }), F('kina1', R4(px + 1, py + 2, pw - 3, 1), { on: ['kina3'] }), F('kina1', R4(px + 1, py + 4, pw - 4, 1), { on: ['kina3'] })]; },
};

// ───────── 小物 ─────────
/** 竹かご。full で茶葉入り。mat は 'kara'(竹、縁は soil4)か 'wood' 'soil'(古びた) */
export function kago({ w = 14, h = 11, full = true, mat = 'kara', seed = 1, strap = false } = {}) {
  const a = w / 2, R = rng(seed), o = [], [lo, mid, hi] = tri(mat), rim = mat === 'kara' ? 'soil4' : hi, third = Math.round(w / 3);
  o.push(F(mid, { poly: [[-a, -h + 2], [a, -h + 2], [a - 2, 0], [-a + 2, 0]] }, { note: 'かごの胴' }));
  o.push(F(hi, R4(-a, -h + 2, third, h), { on: [mid], note: '光の面(無地)' }));
  // 編み目は面の右半分だけ。3〜4ドットの格子
  for (let y = -h + 5; y < 0; y += 3) o.push(F(lo, R4(-a + third + 1, y, w, 1), { on: [mid], note: '編み目(横)' }));
  for (let x = -a + third + 3; x < a; x += 4) o.push(F(lo, R4(x, -h + 3, 1, h), { on: [mid], note: '編み目(縦)' }));
  o.push(F(lo, R4(a - 2, -h + 2, 2, h), { on: [mid] }), F(lo, R4(-a + 2, -1, w - 4, 1), { on: [mid, hi], note: '底の際' }));
  o.push(F(rim, R4(-a - 1, -h, w + 2, 2), { note: '口の縁' }), F(mid, R4(1, -h + 1, a, 1), { on: [rim] }));
  if (strap) o.push(F('soil4', R4(-a + 3, -h + 2, 2, h - 4), { note: '背負いひも' }), F('soil2', R4(-a + 4, -h + 2, 1, h - 4)));
  if (full) { o.push(F('leaf4', { ellipse: [0, -h, a - 0.5, 3.5] }, { note: '茶葉の山', minus: [R4(-a, -h, w, 6)] }), F('leaf4', R4(-a + 1, -h - 1, w - 2, 1)), F('leaf2', { ellipse: [2, -h + 1, a - 1, 3] }, { on: ['leaf4'], minus: [{ ellipse: [0, -h - 0.5, a - 1, 3] }] }), clump('leaf5', -a + 2 + ri(R, 0, 2), -h - 3, ri(R, 0, 4), { on: ['leaf4'] }), clump('leaf2', ri(R, 0, 2), -h - 2, ri(R, 0, 4), { on: ['leaf4'] })); }
  else o.push(F(c(mat, 1), R4(-a + 1, -h, w - 2, 1), { note: '空の中' }), F(lo === c(mat, 1) ? 'cha1' : lo, R4(-a + 1, -h, 3, 1)));
  o.push(...ol(mat, -a - 1, -h - 4, a + 1, 0)); return tag(o, w - 2, h);
}
/** 茶箱(木箱)。label で貼り札、band で角の金具 */
export function chabako({ w = 18, h = 13, mat = 'wood', label = true, band = true, seed = 1, worn = 0 } = {}) {
  const a = Math.round(w / 2), R = rng(seed), o = [], top = 4;
  o.push(F(c(mat, 3), R4(-a, -h + top, w, h - top), { note: '箱の前' }), F(c(mat, 4), R4(-a, -h, w, top), { note: '箱のふた' }));
  for (let x = -a + ri(R, 4, 6); x < a - 2; x += ri(R, 4, 6)) o.push(F(c(mat, 2), R4(x, -h + top, 1, h - top), { note: '板の継ぎ目' }));
  o.push(F(c(mat, 2), R4(-a, -h + top, w, 1), { note: 'ふたの下の影' }), F(c(mat, 3), R4(-a, -h + top - 1, w, 1)), F(c(mat, 2), R4(a - 2, -h + top, 2, h - top), { on: [c(mat, 3)] }));
  if (band) o.push(F('kara2', R4(-a, -h + top + 1, 2, h - top - 1), { note: '角の金具' }), F('kara1', R4(a - 2, -h + top + 1, 2, h - top - 1)), F('kara2', R4(-a, -h, 2, top - 1)), F('kara1', R4(a - 2, -h, 2, top - 1)), F('kara3', R4(-a, -h, 2, 2), { note: '金具の光(塊1つ)' }));
  if (label) { const lx = -3 + ri(R, -2, 1); o.push(F('kina3', R4(lx, -h + top + 2, 6, 5), { note: '貼り札' }), F('kina2', R4(lx, -h + top + 4, 6, 1)), F('kina2', R4(lx, -h + top + 6, 6, 1)), F('leaf2', R4(lx + 2, -h + top + 2, 2, 2), { note: '茶の印' })); }
  if (worn > 0) o.push(...wear.hage([-a + 2, -h + top + 1, w - 4, h - top - 1], mat, seed, worn));
  if (worn > 1) o.push(...wear.tsugi([-a + 2, -h + top + 1, w - 4, h - top - 2], mat, seed));
  if (worn > 2) o.push(...wear.koke([-a + 2, -h, w - 5, 2], [c(mat, 4)], seed, 2));
  o.push(...ol(mat, -a, -h, a, 0)); return tag(o, w, h);
}
/** 樽。hoop はたがの素材(竹なら 'kara') */
export function taru({ w = 16, h = 20, mat = 'wood', hoop = 'kara', seed = 1, worn = 0, lid = true } = {}) {
  const a = w / 2, o = [], R = rng(seed), [hl, , hh] = tri(hoop), all = [c(mat, 4), c(mat, 3), c(mat, 2), c(mat, 1)];
  o.push(F(c(mat, 3), { smooth: [[-a + 2, -h + 2], [a - 2, -h + 2], [a, -h / 2], [a - 2, 0, 1], [-a + 2, 0, 1], [-a, -h / 2]] }, { note: '樽の胴' }));
  o.push(F(c(mat, 4), R4(-a, -h, Math.round(w * 0.3), h), { on: [c(mat, 3)] }), F(c(mat, 2), R4(a - Math.round(w * 0.3), -h, w, h), { on: [c(mat, 3)] }));
  for (let x = -a + 3; x < a - 1; x += 4) o.push(T({ [c(mat, 4)]: c(mat, 3), [c(mat, 3)]: c(mat, 2), [c(mat, 2)]: c(mat, 1) }, R4(x, -h + 3, 1, h - 3), { note: '板の継ぎ目' }));
  for (const y of [-h + 5, -5]) o.push(F(hh, R4(-a, y, w, 2), { on: all, note: 'たが' }), F(hl, R4(1, y, w, 2), { on: [hh] }), F(hl, R4(-a, y + 1, w, 1), { on: [hh] }));
  o.push(F(c(mat, lid ? 4 : 1), { ellipse: [0, -h + 1.5, a - 2, 2] }, { note: lid ? 'ふた' : '口' }), F(c(mat, lid ? 3 : 2), R4(0, -h + 2, a - 2, 1), { on: [c(mat, lid ? 4 : 1)] }));
  if (worn > 0) o.push(...wear.koke([-a + 1, -3, w - 4, 3], [c(mat, 3), c(mat, 2)], seed, worn, true));
  if (worn > 1) o.push(...wear.tsugi([-a + 2, -h + 8, w - 5, h - 14], mat, seed + ri(R, 0, 9)));
  o.push(...ol(mat, -a, -h, a, 0)); return tag(o, w - 2, h);
}
/** 水おけ */
export function mizuoke({ w = 11, h = 9, mat = 'wood', water = true, handle = true } = {}) {
  const a = Math.floor(w / 2), o = [];
  o.push(F(c(mat, 3), { poly: [[-a, -h + 1], [a + 1, -h + 1], [a, 0], [-a + 1, 0]] }, { note: 'おけの胴' }), F(c(mat, 4), R4(-a, -h + 1, 3, h), { on: [c(mat, 3)] }), F(c(mat, 2), R4(a - 2, -h + 1, 4, h), { on: [c(mat, 3)] }));
  for (let x = -a + 3; x < a; x += 3) o.push(F(c(mat, 2), R4(x, -h + 2, 1, h), { on: [c(mat, 3)] }));
  o.push(F('kara2', R4(-a, -4, w + 1, 1), { on: [c(mat, 4), c(mat, 3), c(mat, 2)], note: 'たが' }), F('kara1', R4(1, -4, w, 1), { on: ['kara2'] }));
  o.push(F(water ? 'water2' : c(mat, 1), R4(-a + 1, -h + 1, w - 1, 2), { note: water ? '水面' : '中' }), water ? F('water3', R4(-a + 2, -h + 1, 4, 1)) : F(c(mat, 2), R4(-a + 1, -h + 1, 2, 1)));
  if (handle) o.push({ line: c(mat, 2), pts: [[-a + 0.5, -h + 0.5], [-a + 0.5, -h - 3.5], [a + 0.5, -h - 3.5], [a + 0.5, -h + 0.5]], w: 1, note: '手' }, F(c(mat, 4), R4(-a + 1, -h - 4, 4, 1)));
  o.push(...ol(mat, -a, -h - 4, a, 0)); return tag(o, w, h);
}
/** 茶つぼ(この村の物)。紙のふたをひもで結んである。mat 'rust'(赤茶の釉)か 'stone' */
export function chatsubo({ w = 12, h = 15, mat = 'rust', cord = 'kara', seed = 1 } = {}) {
  const a = w / 2, o = [], body = mat === 'rust' ? ['rust1', 'rust2', 'rust2'] : tri(mat), [cl, cm] = tri(cord);
  o.push(F(body[1], { smooth: [[-a + 3, -h + 3], [a - 3, -h + 3], [a, -h / 2 - 1], [a - 2, 0, 1], [-a + 2, 0, 1], [-a, -h / 2 - 1]] }, { note: 'つぼの胴' }));
  o.push(F(body[0], { ellipse: [3, -h / 2 + 2, a, h / 2] }, { on: [body[1]], minus: [{ ellipse: [-1.5, -h / 2 - 1, a - 0.5, h / 2] }], note: '右下の陰' }));
  if (mat !== 'rust') o.push(F(body[2], R4(-a + 1, -h + 6, 2, 4), { on: [body[1]] }));
  o.push(F('soil2', R4(-a + 2, -h + 6, w - 5, 1), { on: [body[1]], note: '釉薬の流れ' }), clump('soil2', -a + 2 + (seed % 4), -h + 7, seed, { on: [body[1]] }));
  o.push(F('kina3', R4(-a + 2, -h, w - 4, 3), { note: '紙のふた' }), F('kina2', R4(0, -h + 1, a - 2, 2), { on: ['kina3'] }), F('kina4', R4(-a + 2, -h, 3, 1)));
  o.push(F(cm, R4(-a + 2, -h + 3, w - 4, 1), { note: 'ひも' }), F(cm, R4(a - 3, -h + 4, 1, 3)), F(cl, R4(a - 2, -h + 4, 1, 2)));
  o.push(...ol(mat === 'rust' ? 'wood' : mat, -a, -h, a, 0)); return tag(o, w - 2, h);
}
/** 蒸しかまど(この村の物)。土のかまどに、せいろを重ねる。steam で湯気、fire で火 */
export function seiro({ w = 22, tiers = 3, fire = true, steam = true, seed = 1 } = {}) {
  const a = w / 2, o = [], R = rng(seed), kh = 12, th = 5, sw = w - 6, top = -kh - 1 - tiers * th;
  if (steam) { const sx = ri(R, -2, 1); o.push({ note: '湯気', group: [F('mist3', { ellipse: [sx, top - 7, 4, 3] }), F('mist3', { ellipse: [sx + 4, top - 12, 5, 3.5] }), F('mist3', { ellipse: [sx + 1, top - 18, 3.5, 2.5] }), F('mist3', R4(sx + 2, top - 10, 3, 3)), F('mist2', { ellipse: [sx + 5.5, top - 10.5, 4, 2] }, { on: ['mist3'] }), F('mist2', R4(sx - 2, top - 6, 5, 1), { on: ['mist3'] }), F('mist2', R4(sx, top - 17, 4, 1), { on: ['mist3'] })] }); }
  const g = [];
  g.push(F('soil3', { poly: [[-a + 2, -kh], [a - 2, -kh], [a, 0], [-a, 0]] }, { note: 'かまど' }), F('soil4', R4(-a, -kh, 5, kh), { on: ['soil3'] }), F('soil2', R4(a - 5, -kh, 6, kh), { on: ['soil3'] }), F('soil4', R4(-a + 2, -kh, w - 8, 1), { on: ['soil3'] }));
  g.push(F('ink2', R4(-4, -7, 8, 7), { note: 'たき口' }), F('ink2', R4(-3, -8, 6, 1)));
  if (fire) g.push(F('rust2', R4(-3, -4, 6, 4), { note: '火' }), F('sun1', R4(-2, -3, 3, 3)), F('rust1', R4(1, -2, 2, 2)), F('rust2', R4(-1, -6, 2, 2)));
  g.push(clump('soil2', -a + 3, -kh + 3, seed, { on: ['soil3', 'soil4'], note: 'ひび' }), F('tin1', R4(-sw / 2 - 1, -kh - 1, sw + 2, 2), { note: '釜の縁' }), F('tin2', R4(-sw / 2 - 1, -kh - 1, 5, 1)));
  for (let i = 0; i < tiers; i++) { const y = -kh - 1 - (i + 1) * th; g.push(F('wood4', R4(-sw / 2, y, sw, th), { note: 'せいろ' }), F('wood3', R4(1, y, sw / 2 - 1, th), { on: ['wood4'] }), F('wood2', R4(sw / 2 - 2, y, 2, th), { on: ['wood3'] }), F('wood2', R4(-sw / 2, y + th - 1, sw, 1)), F('kara3', R4(-sw / 2, y + 1, sw, 1), { on: ['wood4'], note: '竹の帯' }), F('kara2', R4(-sw / 2, y + 1, sw, 1), { on: ['wood3', 'wood2'] })); }
  g.push(F('wood3', R4(-sw / 2 - 1, top - 2, sw + 2, 2), { note: 'ふた' }), F('wood4', R4(-sw / 2 - 1, top - 2, sw / 2 + 2, 1)), F('wood2', R4(-2, top - 4, 4, 2), { note: 'つまみ' }), F('wood4', R4(-2, top - 4, 2, 1)));
  g.push(...ol('wood', -a, top - 4, a, 0)); o.push({ note: 'かまどとせいろ', group: g }); return tag(o, w, 14);
}
/** まきの山 */
export function maki({ cols = 4, rows = 3, seed = 1 } = {}) {
  const o = [], R = rng(seed), w = cols * 6;
  for (let j = 0; j < rows; j++) { const n = cols - j; if (n < 1) break; o.push(F('wood1', R4(-w / 2 + j * 3, -(j + 1) * 5, n * 6 - 1, 5), { note: 'まきのすき間' })); for (let i = 0; i < n; i++) { const x = -w / 2 + j * 3 + i * 6, y = -(j + 1) * 5; o.push({ px: ['.bbb.', 'abbbc', 'abdcc', 'aaccc', '.ccc.'], at: [x, y], map: { a: R() < 0.5 ? 'wood4' : 'wood3', b: 'wood4', c: 'wood3', d: 'wood2' }, note: 'まきの切り口' }); } }
  o.push(...ol('wood', -w / 2, -rows * 5, w / 2, 0)); return tag(o, w, 8);
}
/** 荷車。load: 'kago' 'bako' 'none' */
export function niguruma({ w = 44, mat = 'wood', load = 'kago', seed = 1, worn = 0 } = {}) {
  const o = [], bw = Math.round(w * 0.62), bx = Math.round(-w / 2 + w * 0.3), by = -13, wr = 7, cx = bx + Math.round(bw * 0.55), R = rng(seed), hw = -Math.round(w / 2);
  o.push(F(c(mat, 2), R4(bx + 3, by + 3, 2, 10), { note: '向こうの脚' }));
  o.push(F(c(mat, 3), { poly: [[hw, by + 5], [bx, by + 1], [bx, by + 3], [hw, by + 7]] }, { note: 'かじ棒' }), F(c(mat, 4), { poly: [[hw, by + 5], [bx, by + 1], [bx, by + 2], [hw, by + 6]] }));
  o.push(F(c(mat, 3), R4(bx, by, bw, 4), { note: '荷台' }), F(c(mat, 4), R4(bx, by, bw, 1)), F(c(mat, 2), R4(bx, by + 3, bw, 1)));
  for (let x = bx + 5; x < bx + bw - 2; x += 6) o.push(F(c(mat, 2), R4(x, by + 1, 1, 2)));
  o.push(F(c(mat, 3), R4(bx, by - 6, 2, 6), { note: '荷台の柵' }), F(c(mat, 3), R4(bx + bw - 2, by - 6, 2, 6)), F(c(mat, 4), R4(bx, by - 6, 1, 6)), F(c(mat, 2), R4(bx + bw - 1, by - 6, 1, 6)), F(c(mat, 3), R4(bx, by - 4, bw, 1)));
  if (worn > 0) o.push(...wear.tsugi([bx + 3, by - 1, bw - 8, 5], mat, seed));
  const wh = [];
  wh.push(F(c(mat, 2), { ellipse: [cx + 0.5, -wr + 0.5, wr, wr] }, { note: '車輪' }), F('none', { ellipse: [cx + 0.5, -wr + 0.5, wr - 2, wr - 2] }), F(c(mat, 4), { ellipse: [cx + 0.5, -wr + 0.5, wr, wr] }, { on: [c(mat, 2)], minus: [{ ellipse: [cx + 1.5, -wr + 1.5, wr, wr] }] }));
  for (const [dx, dy] of [[1, 0], [0, 1], [0.7, 0.7], [0.7, -0.7]]) wh.push({ line: c(mat, 3), pts: [[cx - dx * (wr - 1) + 0.5, -wr - dy * (wr - 1) + 0.5], [cx + dx * (wr - 1) + 0.5, -wr + dy * (wr - 1) + 0.5]], w: 1, note: 'や' });
  wh.push(F('kara2', R4(cx - 1, -wr - 1, 3, 3), { note: 'こしき(金物)' }), F('kara3', R4(cx - 1, -wr - 1, 2, 1)), F('kara1', R4(cx, -wr + 1, 2, 1)));
  const loads = load === 'kago' ? [shift(kago({ seed, w: 12, h: 10 }), bx + 8, by), shift(kago({ seed: seed + 3, w: 13, h: 9, full: R() < 0.7 }), bx + bw - 9, by)] : load === 'bako' ? [shift(chabako({ seed, w: 16, h: 11 }), bx + 10, by), shift(chabako({ seed: seed + 5, w: 11, h: 9, label: false }), bx + bw - 7, by)] : [];
  return tag([{ note: '荷車の台', group: [...o, ...ol(mat, hw, by - 6, -hw, 0)] }, ...loads.map((g) => ({ note: '荷', group: g })), { note: '車輪', group: [...wh, ...ol(mat, cx - wr, -2 * wr, cx + wr, 0)] }], w * 0.7, 12);
}
/** 提灯(柱と腕木つき)。lit で灯り。paper は 'kina' か 'aka' */
export function chochin({ h = 32, lit = true, paper = 'kina', mat = 'wood', seed = 1 } = {}) {
  const o = [], lx = 6, ly = -h + 6, [pl, pm, ph] = tri(paper), base = lit ? ph : pm, shade = lit ? pm : pl;
  o.push(F(c(mat, 3), R4(-1, -h, 3, h), { note: '柱' }), F(c(mat, 4), R4(-1, -h, 1, h)), F(c(mat, 2), R4(1, -h, 1, h)), F(c(mat, 3), R4(-1, -h + 2, 10, 2), { note: '腕木' }), F(c(mat, 4), R4(-1, -h + 2, 10, 1)), F(c(mat, 2), { poly: [[2, -h + 4], [6, -h + 4], [2, -h + 8]] }, { note: '方づえ' }));
  o.push(F('stone3', R4(-3, -3, 7, 3), { note: '根石' }), F('stone4', R4(-3, -3, 4, 1)), F('stone2', R4(1, -1, 3, 1)));
  const g = [];
  g.push(F(base, { ellipse: [lx + 0.5, ly + 5.5, 4, 5] }, { note: '提灯' }), F(shade, { ellipse: [lx + 2, ly + 6.5, 4, 5] }, { on: [base], minus: [{ ellipse: [lx - 0.5, ly + 5, 4, 5] }], note: '右下の陰' }));
  for (const y of [ly + 2, ly + 5, ly + 8]) g.push(F(pl, R4(lx - 4, y, 9, 1), { on: [base, shade], note: '横のすじ' }));
  if (lit) g.push(F('sun2', R4(lx - 1, ly + 3, 3, 2), { note: '灯り(中心)' }), F('sun2', R4(lx - 1, ly + 6, 3, 2)));
  g.push(F('ink2', R4(lx - 1, ly, 4, 1), { note: '上の輪' }), F('ink2', R4(lx - 1, ly + 10, 4, 1)), F('ink2', R4(lx, ly - 2, 1, 2)), ...ol(paper === 'aka' ? 'aka' : 'kina', lx - 4, ly, lx + 5, ly + 11));
  return tag([{ note: '柱', group: [...o, ...ol(mat, -3, -h, 9, 0)] }, { note: '提灯', group: g }], 8, h * 0.6);
}
/** 道しるべ。arms は板の向き ['R','L']。rope で縄を巻く */
export function michishirube({ h = 28, arms = ['R', 'L'], mat = 'wood', seed = 1, worn = 0, rope = true } = {}) {
  const o = [], R = rng(seed);
  o.push(F(c(mat, 3), R4(-1, -h, 3, h), { note: '柱' }), F(c(mat, 4), R4(-1, -h, 1, h)), F(c(mat, 2), R4(1, -h, 1, h)), F(c(mat, 2), R4(-2, -h - 1, 5, 2), { note: '笠木' }), F(c(mat, 4), R4(-2, -h - 1, 4, 1)));
  arms.forEach((d, i) => { const y = -h + 3 + i * 8, len = ri(R, 11, 14), x0 = d === 'R' ? -3 : -len + 3, tip = d === 'R' ? x0 + len : x0, col = c(mat, i ? 3 : 4), sh = c(mat, i ? 2 : 3); o.push(F(col, R4(x0, y, len, 5), { note: '板' }), F(col, { poly: d === 'R' ? [[tip, y], [tip + 3, y + 2.5], [tip, y + 5]] : [[tip, y], [tip - 3, y + 2.5], [tip, y + 5]] }), F(sh, R4(x0, y + 4, len, 1)), F(c(mat, 1), R4(x0 + 2, y + 1, ri(R, 3, 4), 1), { note: '字' }), F(c(mat, 1), R4(x0 + 2, y + 2, ri(R, 5, 7), 1)), F(c(mat, 1), R4(x0 + 7, y + 1, 2, 1))); if (worn > i) o.push(...wear.koke([x0 + 1, y, len - 4, 2], [col], seed + i, 1)); });
  if (rope) { const y = -h + 4 + arms.length * 8; o.push(F('kara2', R4(-2, y, 5, 3), { note: '縄' }), F('kara1', R4(-2, y + 1, 5, 1)), F('kara3', R4(-2, y, 2, 1)), F('kara2', R4(2, y + 3, 1, 3), { note: '縄の端' })); }
  o.push(F('stone3', R4(-3, -2, 7, 2), { note: '根石' }), F('stone4', R4(-3, -2, 3, 1)));
  o.push(...ol(mat, -14, -h - 1, 14, 0)); return tag(o, 7, h * 0.5);
}
/** 石灯ろう。lit で火袋に灯り、moss でこけの数 */
export function ishidoro({ h = 30, lit = false, moss = 1, seed = 1 } = {}) {
  const o = [], s = (x, y, w, hh, note) => { const k = Math.max(1, Math.round(w * 0.3)); o.push(F('stone3', R4(x, y, w, hh), { note }), F('stone4', R4(x, y, k, hh)), F('stone2', R4(x + w - k, y, k, hh)), F('stone4', R4(x, y, w - k, 1))); };
  const sh = h - 20;
  s(-6, -3, 13, 3, '台'); s(-4, -5, 9, 2, '台の上'); s(-2, -5 - sh, 5, sh, 'さお'); s(-5, -8 - sh, 11, 3, '中台'); s(-4, -14 - sh, 9, 6, '火袋');
  o.push(F(lit ? 'sun1' : 'ink2', R4(-2, -13 - sh, 4, 4), { note: '火袋の窓' }), lit ? F('sun2', R4(-2, -13 - sh, 2, 2)) : F('stone1', R4(0, -11 - sh, 2, 2)));
  o.push(F('stone3', { poly: [[-8, -14 - sh], [9, -14 - sh], [4, -18 - sh], [-3, -18 - sh]] }, { note: '笠' }), F('stone4', { poly: [[-8, -14 - sh], [0, -14 - sh], [0, -18 - sh], [-3, -18 - sh]] }), F('stone2', R4(-8, -15 - sh, 17, 1)), F('stone2', R4(5, -16 - sh, 3, 1)), F('stone3', R4(-1, -20 - sh, 3, 2), { note: '宝珠' }), F('stone4', R4(-1, -20 - sh, 1, 1)));
  if (moss > 0) o.push(...wear.koke([-6, -18 - sh, 9, 2], ['stone4', 'stone3'], seed, moss), ...wear.koke([-6, -3, 10, 3], ['stone3', 'stone4', 'stone2'], seed + 3, moss, true));
  o.push(...ol('stone', -8, -20 - sh, 9, 0)); return tag(o, 13, h * 0.5);
}
/** 柵。broke に 0 以外を入れると横木が折れる。moss でくいの根もとにこけ */
export function saku({ w = 30, h = 13, mat = 'wood', posts = 3, broke = 0, seed = 1, moss = 0 } = {}) {
  const o = [], R = rng(seed), a = Math.round(w / 2), gap = (w - 3) / (posts - 1);
  const rail = (y, x0, x1, tilt = 0) => o.push(F(c(mat, 3), { poly: [[x0, y], [x1, y + tilt], [x1, y + tilt + 2], [x0, y + 2]] }, { note: '横木' }), F(c(mat, 4), { poly: [[x0, y], [x1, y + tilt], [x1, y + tilt + 1], [x0, y + 1]] }));
  if (broke) { const bx = -a + Math.round(gap * ri(R, 1, posts - 1)) - ri(R, 4, 6); rail(-h + 3, -a, bx, 0); rail(-h + 3, bx + 3, a, 0); o.push(F(c(mat, 2), R4(bx - 1, -h + 3, 1, 2), { note: '折れ口' })); rail(-h + 8, -a, a - Math.round(gap) + 1, 0); rail(-h + 8, a - Math.round(gap), a - 3, 3); }
  else { rail(-h + 3, -a, a); rail(-h + 8, -a, a); }
  for (let i = 0; i < posts; i++) { const x = Math.round(-a + i * gap), ph = h - ri(R, 0, 2); o.push(F(c(mat, 3), R4(x, -ph, 3, ph), { note: 'くい' }), F(c(mat, 4), R4(x, -ph, 1, ph)), F(c(mat, 2), R4(x + 2, -ph, 1, ph)), F(c(mat, 4), R4(x, -ph, 2, 1)), F(c(mat, 2), R4(x, -1, 3, 1))); if (moss && i % 2 === seed % 2) o.push(clump('leaf3', x, -3, 2, { on: [c(mat, 3), c(mat, 2), c(mat, 4)], note: 'こけ' })); }
  o.push(...ol(mat, -a, -h, a, 0)); return tag(o, w, 5);
}
/** 石段。steps 段、奥へ上がる */
export function ishidan({ w = 26, steps = 4, seed = 1, moss = 1 } = {}) {
  const o = [], R = rng(seed), a = w / 2;
  for (let i = 0; i < steps; i++) { const y = -(i + 1) * 4, ins = i, sw = w - ins * 2; o.push(F('stone4', R4(-a + ins, y, sw, 2), { note: '踏み面' }), F('stone3', R4(-a + ins, y + 2, sw, 2), { note: 'けこみ' }), F('stone2', R4(-a + ins, y + 3, sw, 1)), F('stone3', R4(a - ins - 4, y, 4, 2))); for (let x = -a + ins + ri(R, 5, 8); x < a - ins - 3; x += ri(R, 6, 9)) o.push(F('stone1', R4(x, y + 2, 1, 2), { note: 'すき間' }), F('stone3', R4(x, y, 1, 2))); }
  if (moss) o.push(...wear.koke([-a + steps, -steps * 4, w - 2 * steps - 4, 2], ['stone4'], seed, moss), ...wear.koke([-a + 1, -8, w - 6, 2], ['stone4'], seed + 5, moss));
  o.push(...ol('stone', -a, -steps * 4, a, 0)); return tag(o, 0, 0);
}
/** 干し棚。trays 段の平ざるに茶葉 */
export function hoshidana({ w = 36, h = 24, trays = 2, mat = 'wood', seed = 1, leafy = true } = {}) {
  const o = [], R = rng(seed), a = Math.round(w / 2);
  for (const x of [-a + 4, a - 7]) o.push(F(c(mat, 2), R4(x, -h + 2, 2, h - 4), { note: '奥の脚' }));
  for (let i = 0; i < trays; i++) { const y = -h + 3 + i * Math.floor((h - 6) / trays); o.push(F(c(mat, 3), R4(-a, y + 3, w, 2), { note: '棚の横木' }), F(c(mat, 4), R4(-a, y + 3, w, 1)), F('soil4', { ellipse: [0, y + 1.5, a - 2, 2.5] }, { note: '平ざる' }), F('kara2', R4(-a + 2, y + 3, w - 4, 1), { note: 'ざるの縁' }), F('kara1', R4(2, y + 3, a - 4, 1)));
    if (leafy && !(i === trays - 1 && R() < 0.35)) o.push(F('leaf4', { ellipse: [ri(R, -1, 1), y + 0.5, a - 5, 1.6] }, { note: '干した茶葉' }), clump('leaf5', -a + 6 + ri(R, 0, 3), y - 1, ri(R, 0, 4), { on: ['leaf4'] }), clump('leaf2', ri(R, 2, 6), y, ri(R, 0, 4), { on: ['leaf4'] }), clump('leaf2', ri(R, -6, -2), y + 1, ri(R, 0, 4), { on: ['leaf4'] })); }
  for (const x of [-a, a - 3]) o.push(F(c(mat, 3), R4(x, -h, 3, h), { note: '手前の脚' }), F(c(mat, 4), R4(x, -h, 1, h)), F(c(mat, 2), R4(x + 2, -h, 1, h)));
  o.push(...ol(mat, -a, -h, a, 0)); return tag(o, w, 8);
}
/** 茶の木の株。shoots は新芽の塊の数 */
export function chanoki({ w = 18, h = 12, seed = 1, shoots = 2 } = {}) {
  const o = [], R = rng(seed), a = w / 2;
  o.push(F('leaf2', { smooth: [[-a, -1], [-a + 1, -h + 3], [-2, -h], [a - 3, -h + 1], [a, -h / 2], [a - 1, 0, 1], [-a + 1, 0, 1]] }, { note: '株' }));
  o.push(F('leaf4', { ellipse: [-1.5, -h + h * 0.36, a - 2.5, h * 0.34] }, { on: ['leaf2'], note: '上の面' }), F('leaf4', { ellipse: [-a + 4, -h / 2, 3, h * 0.3] }, { on: ['leaf2'] }));
  for (let i = 0; i < shoots; i++) o.push(clump('leaf5', -5 + i * 4 + ri(R, 0, 2), -h + 2 + ri(R, 0, 2) + (i % 2), ri(R, 0, 6), { on: ['leaf4'], note: '新芽' }));
  o.push(clump('leaf2', ri(R, 0, 3), -h + 3 + ri(R, 0, 2), ri(R, 0, 6), { on: ['leaf4'], note: '葉のすき間' }), F('leaf1', R4(-a + 2, -1, w - 4, 1), { note: '根もと' }), F('leaf1', R4(1, -3, a - 2, 2), { on: ['leaf2'] }));
  o.push({ edge: 'ink' }, T({ ink: 'leaf1' }, { poly: [[-a - 2, -h - 2], [a, -h - 2], [-a - 2, 0]] })); return tag(o, w, 6);
}
/** 草むら。edge で輪郭(手前に置くとき) */
export function kusa({ w = 12, h = 7, seed = 1, edge = false } = {}) {
  const o = [], R = rng(seed), n = Math.max(3, Math.round(w / 3));
  for (let i = 0; i < n; i++) { const x = Math.round(-w / 2 + (i + 0.5) * (w / n)), bh = h - ri(R, 0, Math.floor(h / 2)), lean = ri(R, -2, 2); o.push(F(i % 3 === 0 ? 'leaf4' : i % 3 === 1 ? 'leaf3' : 'leaf2', { poly: [[x - 1.5, 0], [x + 1.5, 0], [x + lean + 0.5, -bh]] }, { note: '草の葉' })); }
  o.push(F('leaf2', R4(Math.round(-w / 2) + 1, -1, w - 2, 1)));
  if (edge) o.push({ edge: 'ink' }, T({ ink: 'leaf1' }, { poly: [[-w / 2 - 2, -h - 2], [w / 2, -h - 2], [-w / 2 - 2, 0]] }));
  return tag(o, 0, 0);
}
/** 茶ののぼり(この村の物)。cloth は 'ai' 'kina' 'aka'。faded で色あせ、patch で継ぎ当て */
export function nobori({ h = 40, cloth = 'ai', seed = 1, faded = false, patch = false } = {}) {
  const o = [], R = rng(seed), cw = 9, ch = Math.round(h * 0.6), [lo, mid, hi] = tri(cloth), base = faded ? hi : mid, dark = faded ? mid : lo, sway = ri(R, 0, 2), y0 = -h + 2;
  o.push(F('soil3', R4(-1, -h, 2, h), { note: '竹ざお' }), F('soil4', R4(-1, -h, 1, h)), F('soil2', R4(-1, -h + 8, 2, 1)), F('soil2', R4(-1, -h + 20, 2, 1)), F('soil3', R4(-1, -h + 1, cw + 3, 1), { note: '横竹' }));
  const g = [F(base, { poly: [[2, y0], [2 + cw, y0], [2 + cw + sway, y0 + ch], [2 + sway, y0 + ch - 1], [2, y0 + ch / 2]] }, { note: 'のぼりの布' }), F(dark, { poly: [[2 + cw - 3, y0], [2 + cw, y0], [2 + cw + sway, y0 + ch], [2 + cw - 2 + sway, y0 + ch]] }, { on: [base], note: '布の影' }), F(dark, { poly: [[2, y0 + ch * 0.55], [6, y0 + ch * 0.7], [2, y0 + ch * 0.78]] }, { on: [base], note: 'しわ' })];
  const mk = cloth === 'kina' ? 'leaf2' : 'kina4';
  g.push(F(mk, { ellipse: [5.5, y0 + 6.5, 2.5, 3.5] }, { on: [base], note: '茶の葉の印' }), F(base, R4(5, y0 + 5, 1, 4), { on: [mk] }), F(mk, R4(4, y0 + 12, 4, 1), { on: [base] }), F(mk, R4(4, y0 + 14, 4, 1), { on: [base] }));
  if (patch) g.push(...wear.nuno(4 + sway, y0 + ch - 8, 5, 5, cloth === 'kina' ? 'ai3' : 'kina2', [base, dark]));
  g.push(...ol(cloth, 2, y0, 2 + cw, y0 + ch));
  o.push(F('kara2', R4(1, y0 + 4, 2, 1), { note: '結びひも' }), F('kara2', R4(1, y0 + 12, 2, 1)));
  o.push(F('stone3', R4(-3, -3, 6, 3), { note: '石の台' }), F('stone4', R4(-3, -3, 3, 1)), F('stone2', R4(1, -1, 2, 1)));
  return tag([{ note: 'さお', group: [...o, ...ol('wood', -3, -h, 12, 0)] }, { note: '布', group: g }], 6, h * 0.5);
}

// ───────── 建物の部品(足もとの中央が [0,0]) ─────────
/** 板の壁 */
export function wallIta({ w = 60, h = 36, mat = 'wood', seed = 1 } = {}) {
  const o = [], R = rng(seed), a = Math.round(w / 2);
  o.push(F(c(mat, 3), R4(-a, -h, w, h), { note: '板の壁' }));
  for (let x = -a; x < a;) { const pw = ri(R, 4, 6), q = R(); if (q < 0.22) o.push(F(c(mat, 4), R4(x + 1, -h, pw - 1, h), { note: '明るい板' })); else if (q < 0.36) o.push(F(c(mat, 2), R4(x + 1, -h + ri(R, 6, h / 2), pw - 1, h), { on: [c(mat, 3)], note: 'しみた板' })); x += pw; if (x < a) o.push(F(c(mat, 2), R4(x, -h, 1, h), { note: '継ぎ目' })); }
  o.push(F(c(mat, 2), R4(-a, -2, w, 2), { note: '地面との際' }), F(c(mat, 1), R4(-a, -1, w, 1)), { px: ['ab', 'bb', 'ba'], at: [-a + ri(R, 6, w - 10), -h + ri(R, 8, h - 10)], map: { a: c(mat, 2), b: c(mat, 1) }, note: '節' });
  return tag(o, 0, 0);
}
/** 土の壁(上が土、下が腰板、柱が見える) */
export function wallTsuchi({ w = 60, h = 36, seed = 1, mat = 'wood' } = {}) {
  const o = [], R = rng(seed), a = Math.round(w / 2), kh = Math.round(h * 0.32);
  o.push(F('soil4', R4(-a, -h, w, h - kh), { note: '土の壁' }), F('soil3', R4(a - Math.round(w * 0.25), -h, Math.round(w * 0.25), h - kh), { note: '壁の右の陰' }));
  for (let i = 0; i < 3; i++) o.push(clump('soil3', -a + 4 + ri(R, 0, w - 12), R() < 0.5 ? -h + 4 + ri(R, 0, 2) : -kh - 4 + ri(R, 0, 1), ri(R, 0, 6), { on: ['soil4'], note: '土のはがれ' }));
  o.push(F(c(mat, 3), R4(-a, -kh, w, kh), { note: '腰板' }), F(c(mat, 4), R4(-a, -kh, w, 1)));
  for (let x = -a + ri(R, 4, 6); x < a; x += ri(R, 4, 6)) o.push(F(c(mat, 2), R4(x, -kh + 1, 1, kh - 1)));
  for (let i = 0, n = Math.max(2, Math.round(w / 34) + 1); i < n; i++) { const x = Math.round(-a + i * (w - 3) / (n - 1)); o.push(F(c(mat, 2), R4(x, -h, 3, h), { note: '柱' }), F(c(mat, 3), R4(x, -h, 1, h))); }
  o.push(F(c(mat, 1), R4(-a, -1, w, 1), { note: '地面との際' }));
  return tag(o, 0, 0);
}
/** トタン屋根。台形(下が軒)。rust はさびの数 */
export function roofTin({ w = 70, h = 22, seed = 1, rust = 3, inset = 8, insetL = inset, insetR = inset } = {}) {
  const o = [], R = rng(seed), a = Math.round(w / 2);
  o.push(F('tin3', { poly: [[-a + insetL, -h], [a - insetR, -h], [a, 0], [-a, 0]] }, { note: 'トタン屋根' }));
  for (let x = -a + 2; x < a; x += 3) o.push(F('tin2', R4(x, -h, 1, h), { on: ['tin3'], note: '波の縞' }));
  o.push(T({ tin3: 'tin2', tin2: 'tin1' }, R4(Math.round(a * 0.35), -h, a, h), { note: '屋根の右の陰' }), T({ tin3: 'tin2', tin2: 'tin1' }, R4(-a, -Math.round(h * 0.5), w, 1), { note: '板の重ね目' }));
  o.push(F('tin1', R4(-a + insetL - 1, -h - 1, w - insetL - insetR + 2, 2), { note: '棟' }), F('tin3', R4(-a + insetL - 1, -h - 1, Math.round(w * 0.45), 1)), F('tin1', R4(-a, -1, w, 1), { note: '軒の縁' }));
  for (let i = 0; i < rust; i++) { const low = R() < 0.6, x = -a + inset + ri(R, 0, w - inset * 2 - 5), y = low ? -4 + ri(R, 0, 1) : -Math.round(h * 0.5) + 1; o.push(clump('rust2', x, y, ri(R, 0, 6), { on: ['tin3', 'tin2', 'tin1'], note: 'さび' }), F('rust1', R4(x + 1, y + 1, 2, 1), { on: ['rust2'] })); }
  return tag(o, 0, 0);
}
/** かやぶき屋根。moss はこけの数 */
export function roofKaya({ w = 70, h = 26, seed = 1, moss = 3, inset = 12 } = {}) {
  const o = [], R = rng(seed), a = Math.round(w / 2), hem = [];
  for (let x = -a; x < a;) { const sw = Math.min(ri(R, 3, 6), a - x); hem.push(R4(x, 0, sw, ri(R, 1, 2))); x += sw; }
  o.push(F('soil3', { poly: [[-a + inset, -h], [a - inset, -h], [a, -3], [a, 0], [-a, 0], [-a, -3]] }, { note: 'かやぶき屋根', also: hem }));
  o.push(F('soil4', { poly: [[-a + inset, -h], [Math.round(a * 0.2), -h], [Math.round(a * 0.1), -Math.round(h * 0.45)], [-a + 4, -Math.round(h * 0.45)]] }, { on: ['soil3'], note: '朝日の当たる面' }), F('soil2', { poly: [[a - inset - 6, -h], [a - inset, -h], [a, -3], [a, 2], [a - 10, 2]] }, { on: ['soil3'], note: '右の陰' }), F('soil2', R4(-a, -3, w, 5), { on: ['soil3', 'soil4'], note: '軒の厚み' }));
  for (let i = 0; i < Math.round(w / 9); i++) { const x = -a + 4 + ri(R, 0, w - 10), y = -ri(R, 6, h - 5); o.push(F('soil2', R4(x, y, 1, ri(R, 2, 3)), { on: ['soil3'], note: 'かやの筋' }), F('soil3', R4(x + 3, y + 1, 1, ri(R, 2, 3)), { on: ['soil4'] })); }
  o.push(F('wood2', R4(-a + inset - 2, -h - 2, w - inset * 2 + 4, 3), { note: '棟木' }), F('wood3', R4(-a + inset - 2, -h - 2, Math.round(w * 0.4), 1)));
  for (let x = -a + inset + 2; x < a - inset; x += 9) o.push(F('wood1', R4(x, -h - 3, 2, 5), { note: '棟のおさえ' }), F('wood3', R4(x, -h - 3, 1, 2)));
  for (let i = 0; i < moss; i++) o.push(clump('leaf3', -a + inset + ri(R, 0, w - inset * 2 - 4), R() < 0.5 ? -h + 1 : -4, ri(R, 0, 6), { on: ['soil3', 'soil4', 'soil2'], note: 'こけ' }));
  return tag(o, 0, 0);
}
/** 戸口。open で開いた暗がり、noren でのれん(色の名前) */
export function door({ w = 16, h = 30, open = false, noren = null, mat = 'wood', seed = 1 } = {}) {
  const o = [], a = Math.round(w / 2);
  o.push(F(c(mat, 2), R4(-a - 2, -h - 2, w + 4, h + 2), { note: '戸のわく' }), F(c(mat, 3), R4(-a - 2, -h - 2, w + 2, 1)), F(c(mat, 3), R4(-a - 2, -h - 2, 1, h + 2)));
  if (open) o.push(F('ink2', R4(-a, -h, w, h), { note: '中の暗がり' }), F('ink', R4(-a + Math.round(w * 0.45), -h, w - Math.round(w * 0.45), h)), F('soil2', R4(-a, -2, w, 2), { note: '土間' }), F('rust1', R4(-a + 2, -7, 3, 3), { note: '奥の火の色' }));
  else { o.push(F(c(mat, 3), R4(-a, -h, w, h), { note: '引き戸' }), F(c(mat, 4), R4(-a, -h, Math.floor(w / 2), h))); for (let x = -a + 4; x < a; x += 4) o.push(F(c(mat, 2), R4(x, -h, 1, h))); o.push(F(c(mat, 2), R4(-a, -Math.round(h * 0.45), w, 1), { note: '中の桟' }), F(c(mat, 1), R4(-1, -h, 1, h), { note: '戸の合わせ' }), F('kara2', R4(1, -Math.round(h * 0.4), 1, 3), { note: '引き手(金物)' })); }
  if (noren) { const nh = Math.round(h * 0.32), [nl, nm] = tri(noren); o.push(F(nm, R4(-a, -h, w, nh), { note: 'のれん' }), F(nl, R4(-a, -h, w, 1)), F(nl, R4(a - 3, -h, 3, nh))); for (let x = -a + Math.round(w / 3); x < a - 1; x += Math.round(w / 3)) o.push(F(c(noren, 1), R4(x, -h + 2, 1, nh - 2))); o.push(F('kina4', R4(-a + 2, -h + 3, 2, 3), { on: [nm], note: 'のれんの印' })); }
  o.push(F('stone3', R4(-a - 3, -1, w + 6, 2), { note: 'くつぬぎ石' }), F('stone4', R4(-a - 3, -1, w + 2, 1)));
  return tag(o, 0, 0);
}
/** 窓。lit で灯り */
export function mado({ w = 12, h = 10, lit = false, mat = 'wood' } = {}) {
  const o = [], a = Math.round(w / 2);
  o.push(F(c(mat, 2), R4(-a - 1, -h - 1, w + 2, h + 2), { note: '窓のわく' }), F(c(mat, 3), R4(-a - 1, -h - 1, w + 1, 1)));
  if (lit) o.push(F('sun1', R4(-a, -h, w, h), { note: '灯りの窓' }), F('sun2', R4(-a, -h, Math.floor(w / 2), Math.floor(h / 2))), F('rust2', R4(-a, -2, w, 2)));
  else o.push(F('tin1', R4(-a, -h, w, h), { note: '暗い窓' }), F('ink2', { poly: [[a, -h], [a, 0], [-a, 0]] }));
  o.push(F(c(mat, 2), R4(-1, -h, 1, h), { note: '格子' }), F(c(mat, 2), R4(-a, -Math.round(h / 2), w, 1)), F(c(mat, 3), R4(-a - 2, 1, w + 4, 1), { note: '窓台' }));
  return tag(o, 0, 0);
}
/** ひさし。下に影を落とす(壁の group の中で使う)。kind 'tin' か 'wood' */
export function hisashi({ w = 26, d = 6, kind = 'tin', seed = 1 } = {}) {
  const o = [], a = Math.round(w / 2);
  o.push(T(DOWN, { poly: [[-a + 2, 0], [a + 2, 0], [a + 2, d + 2], [-a + 4, d + 2]] }, { note: 'ひさしの影' }));
  if (kind === 'tin') { o.push(F('tin3', { poly: [[-a + 2, -d], [a - 2, -d], [a, 0], [-a, 0]] }, { note: 'ひさし' })); for (let x = -a + 2; x < a; x += 3) o.push(F('tin2', R4(x, -d, 1, d), { on: ['tin3'] })); o.push(F('tin1', R4(-a, -1, w, 1)), clump('rust2', a - 7 - (seed % 5), -3, seed, { on: ['tin3', 'tin2'], note: 'さび' })); }
  else { o.push(F('wood3', { poly: [[-a + 2, -d], [a - 2, -d], [a, 0], [-a, 0]] }, { note: 'ひさし' }), F('wood4', R4(-a + 2, -d, w - 4, 1), { on: ['wood3'] }), F('wood1', R4(-a, -1, w, 1))); for (let x = -a + 4; x < a; x += 5) o.push(F('wood2', R4(x, -d + 1, 1, d - 2), { on: ['wood3'] })); }
  return tag(o, 0, 0);
}
/** 柱 */
export function hashira({ h = 30, mat = 'wood', w = 3 } = {}) { return tag([F(c(mat, 3), R4(-1, -h, w, h), { note: '柱' }), F(c(mat, 4), R4(-1, -h, 1, h)), F(c(mat, 2), R4(-2 + w, -h, 1, h)), F('stone3', R4(-2, -2, w + 2, 2), { note: '束石' }), F('stone4', R4(-2, -2, 2, 1))], 0, 0); }
/** 縁石(建物の足もとの石の並び) */
export function fuchiishi({ w = 60, seed = 1, moss = 1 } = {}) {
  const o = [], R = rng(seed), a = Math.round(w / 2); o.push(F('stone1', R4(-a, -3, w, 3), { note: '縁石のすき間' }));
  for (let x = -a; x < a;) { const sw = Math.min(ri(R, 5, 8), a - x); if (sw > 1) o.push(F('stone3', R4(x, -3, sw - 1, 3), { note: '縁石' }), F('stone4', R4(x, -3, sw - 1, 1)), F('stone2', R4(x, -1, sw - 1, 1))); x += sw; }
  if (moss) o.push(...wear.koke([-a, -3, w - 3, 1], ['stone4'], seed, moss));
  return tag(o, 0, 0);
}
/**
 * 家を組む。足もとの中央(壁の下の真ん中)が [0,0]。
 * roof: 'tin' | 'kaya'、wall: 'ita' | 'tsuchi'、door: {x, w, h, open, noren} か null、
 * windows: [{x, y(窓の下の高さ), w, h, lit}]、hisashi: {x, w, d, kind}、chimney: 煙突の x、
 * wornN: 傷みの強さ 0〜3、paper: true(貼り紙)|'torn'(跡)、outline: 輪郭を付けるか
 */
export function house({ w = 90, h = 38, roof = 'tin', roofH = 22, wall = 'ita', mat = 'wood', door: dr = { x: 0 }, windows = [], hisashi: hs = null, chimney = null, seed = 1, outline = true, wornN = 2, paper = false, side = 0 } = {}) {
  const g = [], a = Math.round(w / 2), over = 5, s2 = Math.round(side / 2);
  // side > 0 で左の妻(側面)が見える。斜め上から見た形になる(トタン屋根だけ対応)
  if (side) { g.push(F(c(mat, 4), { poly: [[-a, 0], [-a - side, -s2], [-a - side, -h + 2 - s2], [-a - s2, -h - roofH + 2], [-a, -h + 2]] }, { note: '左の妻の壁(朝日の当たる面)' })); for (let x = -a - side + 3; x < -a; x += 4) g.push(F(c(mat, 3), R4(x, -h - roofH, 1, h + roofH), { on: [c(mat, 4)], note: '妻の板の継ぎ目' })); g.push(F(c(mat, 3), { poly: [[-a - side, -h + 5 - s2], [-a - s2, -h - roofH + 5], [-a, -h + 5], [-a, -h + 2], [-a - s2, -h - roofH + 2], [-a - side, -h + 2 - s2]] }, { on: [c(mat, 4)], note: '妻の軒下の影' }), F('tin1', R4(-a - s2 - 2, -h - roofH + 9, 4, 5), { on: [c(mat, 4), c(mat, 3)], note: '妻の小窓' }), F(c(mat, 2), { poly: [[-a, 0], [-a - side, -s2], [-a - side, -s2 - 2], [-a, -2]] }, { note: '妻の足もと' })); }
  g.push(...(wall === 'ita' ? wallIta({ w, h, mat, seed }) : wallTsuchi({ w, h, mat, seed })));
  if (wornN > 0 && wall === 'ita') g.push(...wear.hage([-a + 2, -h + 6, w - 6, h - 10], mat, seed, wornN));
  if (wornN > 1 && wall === 'ita') g.push(...wear.tsugi([-a + 3, -h + 8, w - 10, h - 14], mat, seed + 2));
  if (paper) g.push(...wear.harigami([a - 16, -h + 9, 12, 14], seed, paper === 'torn'));
  for (const wd of windows) g.push(...shift(mado({ mat, ...wd }), wd.x, -(wd.y ?? 12)));
  if (dr) g.push(...shift(door({ mat, seed, ...dr }), dr.x ?? 0, 0));
  g.push(T(DOWN, R4(-a, -h, w, 4), { note: '軒下の影' }), T(DOWN, R4(-a, -h, w, 2)));
  if (hs) g.push(...shift(hisashi({ seed, ...hs }), hs.x ?? 0, -(hs.y ?? ((dr?.h ?? 30) + 4))));
  g.push(...shift(fuchiishi({ w: w + 4, seed, moss: wornN }), 0, 2));
  const r = [], ct = -h - roofH - 9;
  if (chimney != null) r.push(F('tin2', R4(chimney - 2, ct, 4, 14), { note: '煙突' }), F('tin3', R4(chimney - 2, ct, 1, 14)), F('tin1', R4(chimney + 1, ct, 1, 14)), F('tin1', R4(chimney - 3, ct - 1, 6, 2)), F('rust2', R4(chimney - 2, ct + 5, 2, 2)), F('rust2', R4(chimney - 1, ct + 6, 2, 2)));
  if (side) r.push({ line: 'tin1', pts: [[-a - side - 1.5, -h + 3.5 - s2], [-a - s2 - 0.5, -h - roofH + 1.5]], w: 2, note: '妻の破風' }, { line: 'tin3', pts: [[-a - side - 1.5, -h + 2.5 - s2], [-a - s2 - 0.5, -h - roofH + 0.5]], w: 1 });
  r.push(...shift(roof === 'tin' ? roofTin({ w: w + over * 2, h: roofH, seed, rust: 1 + wornN, ...(side ? { insetL: over - s2, insetR: s2 + 3 } : {}) }) : roofKaya({ w: w + over * 2, h: roofH, seed, moss: 1 + wornN }), 0, -h + 2));
  const E = outline ? [{ edge: 'ink' }] : [];
  const lit = (m, y0) => (outline ? [T({ ink: c(m, 1) }, { poly: [[-a - over - 2, y0 - 12], [a, y0 - 12], [-a - over - 2, y0 + 30]] })] : []);
  return tag([{ note: '家の壁', group: [...g, ...E] }, { note: roof === 'tin' ? '家のトタン屋根' : '家のかやぶき屋根', group: [...r, ...E, ...lit(roof === 'tin' ? 'tin' : 'wood', -h - roofH)] }], w + 6, 18);
}

// ───────── 地形の部品 ─────────
/**
 * 茶畑のうね1本。via: 通る点の並び(あれば len bend tilt より優先)、len 長さ、bend 中ほどのふくらみ(上がマイナス)、r 太さの半分、tilt 右端の下がり、
 * cols: {body, top, tip, root} を変えると遠くの畝になる(tip, root は null で省く)
 */
export function une({ len = 80, bend = -6, r = 4, seed = 1, cols = {}, tilt = 0, via = null } = {}) {
  const k = { body: 'leaf2', top: 'leaf4', tip: 'leaf5', root: 'leaf1', ...cols }, o = [], R = rng(seed), L = len / 2;
  let P = (dx, dy) => [[-L + dx + 0.5, -r + dy + 0.5 - tilt / 2], [0.5 + dx, -r + bend + dy + 0.5], [L + dx + 0.5, -r + dy + 0.5 + tilt / 2]], yAt = (x) => { const t = x / L; return -r + bend * (1 - t * t) + (tilt / 2) * t; };
  // via: [[x, y], ...] を渡すと、その点を通るうねになる(等高線に沿わせる)
  if (via) { P = (dx, dy) => via.map(([x, y]) => [x + dx + 0.5, -r + y + dy + 0.5]); yAt = (x) => { let i = 0; while (i < via.length - 2 && via[i + 1][0] < x) i++; const [x0, y0] = via[i], [x1, y1] = via[i + 1]; return -r + y0 + (y1 - y0) * Math.max(0, Math.min(1, (x - x0) / (x1 - x0))); }; }
  if (k.root) o.push({ line: k.root, curve: P(0, 1), w: 2 * r, note: 'うねの根もと' });
  o.push({ line: k.body, curve: P(0, 0), w: 2 * r, note: 'うね' });
  if (r >= 2) o.push({ line: k.top, curve: P(-1, -Math.max(1, Math.round(r * 0.45))), w: Math.max(1, 2 * r - Math.max(2, Math.round(r * 0.9))), note: 'うねの上の面' });
  if (k.tip && r >= 3) for (let x = -L + ri(R, 3, 9); x < L - 6; x += ri(R, 9, 17)) o.push(clump(k.tip, Math.round(x), Math.round(yAt(x) - r + 1), ri(R, 0, 6), { on: [k.top], note: '新芽' }));
  if (r >= 4) for (let x = -L + ri(R, 6, 14); x < L - 6; x += ri(R, 13, 22)) o.push(clump(k.body, Math.round(x), Math.round(yAt(x) - 1), ri(R, 0, 6), { on: [k.top], note: '葉のすき間' }));
  return tag(o, 0, 0);
}
/** 石垣。far で細部を省く */
export function ishigaki({ w = 60, h = 14, seed = 1, moss = 2, far = false } = {}) {
  const o = [], R = rng(seed), a = Math.round(w / 2);
  if (far) { o.push(F('stone3', R4(-a, -h, w, h), { note: '遠い石垣' }), F('stone2', R4(-a, -Math.ceil(h / 2), w, Math.ceil(h / 2)))); return tag(o, 0, 0); }
  o.push(F('stone1', R4(-a, -h, w, h), { note: '石垣のすき間' }));
  for (let y = -h, j = 0; y < 0; y += 5, j++) { const rh = Math.min(4, -y); for (let x = -a - (j % 2) * 3; x < a;) { const sw = ri(R, 5, 9), x0 = Math.max(x, -a), x1 = Math.min(x + sw - 1, a); if (x1 - x0 >= 2) { o.push(F('stone3', R4(x0, y, x1 - x0, rh), { note: '石' }), F('stone4', R4(x0, y, x1 - x0, 1))); if (rh > 2) o.push(F('stone2', R4(x0, y + rh - 1, x1 - x0, 1)), F('stone2', R4(x1 - 1, y + 1, 1, rh - 1))); } x += sw; } }
  if (moss) o.push(...wear.koke([-a, -h, w - 3, 1], ['stone4'], seed, moss), ...wear.koke([-a, -h + 5, w - 3, 1], ['stone4'], seed + 4, Math.ceil(moss / 2)));
  return tag(o, 0, 0);
}
/** 石畳の道。n 敷石の数(省くと面積から決める)。大きさは3通りで、3〜4個のかたまりと、まばらな所を作る */
export function ishidatami({ w = 120, h = 30, seed = 1, base = 'soil', n = null } = {}) {
  const o = [], R = rng(seed), a = Math.round(w / 2), SZ = [[7, 3], [10, 4], [14, 5]], put = [], N = n ?? Math.round(w * h / 480);
  o.push(F(c(base, 3), R4(-a, -h, w, h), { note: '道の土' }), F(c(base, 4), R4(-a, -h, w, 2), { note: '道の奥の明るい際' }), F(c(base, 2), R4(-a, -2, w, 2), { note: '道の手前の際' }));
  const ok = (x, y, sw, sh) => x > -a + 2 && x + sw < a - 2 && y > -h + 3 && y + sh < -4 && put.every(([px, py, pw, ph]) => x + sw + 2 < px || px + pw + 2 < x || y + sh + 2 < py || py + ph + 2 < y);
  const stone = (x, y, k) => { const [sw, sh] = SZ[k]; if (!ok(x, y, sw, sh)) return; put.push([x, y, sw, sh]); o.push(F('stone3', R4(x + 1, y, sw - 2, 1), { note: '敷石', also: [R4(x, y + 1, sw, sh - 2), R4(x + 1, y + sh - 1, sw - 2, 1)] }), F('stone4', R4(x + 1, y, sw - 3, 1)), F('stone4', R4(x, y + 1, Math.min(2, sw - 3), 1)), F('stone2', R4(x + 2, y + sh - 1, sw - 3, 1)), F(c(base, 2), R4(x + 2, y + sh, sw - 2, 1), { on: [c(base, 3)], note: '敷石の影' })); };
  for (let g = 0, G = Math.max(1, Math.round(N / 3.5)); g < G; g++) { const cx = Math.round(-a + (g + 0.2 + R() * 0.6) * (w / G)), cy = R() < 0.5 ? -h + ri(R, 5, 9) : -ri(R, 11, 15); stone(cx, cy, 2); stone(cx + ri(R, 17, 19), cy + ri(R, -1, 2), ri(R, 0, 1)); stone(cx - ri(R, 11, 13), cy + ri(R, 2, 5), ri(R, 1, 2)); if (R() < 0.6) stone(cx + ri(R, 2, 6), cy + (cy < -h / 2 ? 7 : -6), 0); }
  for (let t = 0; put.length < N && t < 40; t++) stone(-a + ri(R, 4, w - 14), -h + ri(R, 4, h - 10), 0);
  for (let i = 0; i < Math.round(w / 60); i++) { const x = -a + 10 + ri(R, 0, w - 30), y = R() < 0.5 ? -h + 3 : -4; o.push(F(c(base, 2), R4(x, y, ri(R, 4, 6), 1), { on: [c(base, 3)], note: 'わだち' })); }
  return tag(o, 0, 0);
}
/** 霧の帯。端は階段状に細る。hi で明るい筋 */
export function kiri({ w = 120, h = 5, col = 'mist2', seed = 1, hi = null } = {}) {
  const o = [], R = rng(seed), a = w / 2, mid = (h - 1) / 2;
  for (let i = 0; i < h; i++) { const d = Math.abs(i - mid) / Math.max(1, mid), ins = Math.round(d * d * w * 0.22) + ri(R, 0, 4), sh = ri(R, -5, 5); o.push(F(col, R4(Math.round(-a + ins + sh), -h + i, Math.round(w - ins * 2), 1), { note: '霧の帯' })); }
  if (hi && h >= 3) o.push(F(hi, R4(Math.round(-a * 0.5), -h + Math.floor(mid), Math.round(w * 0.4), 1), { on: [col], note: '霧の明るい筋' }));
  return tag(o, 0, 0);
}
/** 小川。len 長さ、wd 幅、bend 曲がり、rocks 岩の数 */
export function ogawa({ len = 80, wd = 7, bend = 4, seed = 1, rocks = 1, tilt = 0 } = {}) {
  const o = [], R = rng(seed), L = len / 2, P = (dy) => [[-L + 0.5, dy + 0.5 - tilt / 2], [0.5, bend + dy + 0.5], [L + 0.5, dy + 0.5 + tilt / 2]], yAt = (x) => { const t = x / L; return bend * (1 - t * t) + (tilt / 2) * t; }, c0 = -wd / 2;
  o.push({ line: 'soil2', curve: P(c0), w: wd + 2, note: '川岸の影' }, { line: 'water2', curve: P(c0), w: wd, note: '小川' }, { line: 'water1', curve: P(c0 - wd / 2 + 1), w: Math.max(1, Math.round(wd / 3)), note: '深み' });
  for (let x = -L + ri(R, 4, 9); x < L - 8; x += ri(R, 9, 15)) o.push(F('water3', R4(Math.round(x), Math.round(yAt(x) + c0 + ri(R, 0, Math.round(wd / 2) - 1)), ri(R, 3, 6), 1), { on: ['water2'], note: '流れの筋' }));
  for (let i = 0; i < rocks; i++) { const x = Math.round(-L + (i + 0.5 + R() * 0.4) * (len / (rocks + 0.5))), y = Math.round(yAt(x) + c0); o.push(F('water4', R4(x - 3, y, 8, 2), { on: ['water2', 'water3', 'water1'], note: '岩の周りの白波' }), F('stone3', R4(x - 2, y - 2, 5, 3), { note: '岩' }), F('stone4', R4(x - 2, y - 2, 3, 1)), F('stone2', R4(x, y, 3, 1))); }
  return tag(o, 0, 0);
}

// ───────── 書き出しと検査 ─────────
function colorsOf(cmds, set = new Set()) {
  for (const o of cmds) {
    for (const k of ['fill', 'line', 'edge', 'scatter']) if (typeof o[k] === 'string' && o[k] !== 'none') set.add(o[k]);
    for (const k of ['tone', 'edgeMap', 'recolor']) if (o[k]) for (const [a, b] of Object.entries(o[k])) { set.add(a); set.add(b); }
    for (const k of ['on', 'not', 'against', 'dither', 'volume']) if (o[k]) for (const v of [].concat(o[k])) set.add(v);
    if (o.px) for (const row of o.px) for (const ch of row) if (ch !== '.' && ch !== ' ') set.add(o.map?.[ch] ?? ch);
    for (const k of ['group', 'also', 'minus']) if (o[k]) colorsOf(o[k], set);
  }
  return set;
}
/** 命令を数える(部品の数の報告用) */
export const countCmds = (cmds) => cmds.reduce((n, o) => n + 1 + (o.group ? countCmds(o.group) : 0), 0);
/**
 * JSON を書き出す。共有の色に無い色があれば止める。描いてみて、色数・孤立ドット・朝日の色の面積を調べて返す。
 * art = { kind, name, brief, size, draw, ... }。palette は名前の出てくる色だけを自動で入れる。
 */
export async function save(file, art) {
  const used = [...colorsOf(art.draw)], bad = used.filter((k) => !(k in PAL));
  if (bad.length) throw Error(`共有の色に無い色: ${bad.join(' ')}`);
  if ((art.brief ?? '').length < 100) throw Error(`brief が短い (${(art.brief ?? '').length}字)`);
  if (art.size[0] > 320 || art.size[1] > 180) throw Error('320x180 を超えている');
  const out = { style: 'gendai-asagiri', method: 'style', styleReference: ['../ref_scene.png', '../ref_style.png'], ...art, palette: Object.fromEntries(Object.keys(PAL).filter((k) => used.includes(k)).map((k) => [k, PAL[k]])) };
  fs.writeFileSync(file, JSON.stringify(out));
  const { render } = await import('../../../js/draw.js'), r = render(out), [W, H] = out.size, hex = (k) => parseInt(PAL[k].slice(1), 16), sun = new Set([hex('sun1'), hex('sun2')]);
  let stray = 0, sunN = 0, filled = 0; const q = (x, y) => { const i = (y * W + x) * 4; return r.rgba[i + 3] ? (r.rgba[i] << 16) | (r.rgba[i + 1] << 8) | r.rgba[i + 2] : -1; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = q(x, y); if (v < 0) continue; filled++; if (sun.has(v)) sunN++; if (x && y && x < W - 1 && y < H - 1 && [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].every(([i, j]) => q(x + i, y + j) !== v)) stray++; }
  const rep = { file: path.basename(file), bytes: fs.statSync(file).size, colors: r.colors, stray, sunPct: +(100 * sunN / Math.max(1, filled)).toFixed(2) };
  console.log(`${rep.file}: ${rep.bytes} バイト、色 ${rep.colors}、孤立ドット ${rep.stray}、朝日の色 ${rep.sunPct}%${rep.sunPct > 3 ? ' (3% を超えた)' : ''}`);
  return rep;
}
