// 絵を貼った板と箱で組む街角。ドット絵の町（HD-2D）と、初代ポリゴンの2つで使う
// k.q(絵, 幅, 高さ, 置き方, {裏, 光る, 曲がる}) が板を1枚置く
import { T, mat4 } from './core.js';
const PI = Math.PI;
export function townTex(k) {
  const g = new T.Group(); k.begin(g); const q = (n, w, h, x, y, z, o = {}) => k.q(n, w, h, mat4(x, y, z, o.rx, o.ry, o.rz), o);
  const box = (n, w, h, d, x, y, z, o = {}) => { const s = o.side ?? n, t = o.top ?? s; q(n, w, h, x, y, z + d / 2, o); q(s, d, h, x + w / 2, y, z, { ...o, ry: PI / 2 }); q(s, d, h, x - w / 2, y, z, { ...o, ry: -PI / 2 }); q(t, w, d, x, y + h / 2, z, { ...o, rx: -PI / 2 }); if (o.bot) q(t, w, d, x, y - h / 2, z, { rx: PI / 2 }); };
  const X = 7.2, cx = -.2;
  if (k.far) for (const e of [-14.4, 14.4]) { q('road', 14.4, 3.62, e, 0, 3.24, { rx: -PI / 2 }); q('walk', 14.4, 1.12, e, .1, .72, { rx: -PI / 2 }); q('curb', 14.4, .2, e, 0, 1.29); q('curb', 14.4, .16, e, .1, 1.21, { rx: -PI / 2 }); q('dirt', 14.4, 5.4, e, .02, -2.5, { rx: -PI / 2 }); } if (k.far) { q('road', 43, 6, 0, -.01, 8, { rx: -PI / 2 }); box('block', 3.94, 1.31, .2, 9.16, .72, -.45, { side: 'block', top: 'curb' }); box('tin', 3.15, 2.62, 2.6, -8.9, 1.33, -1.6, { side: 'tinSide' }); }
  q('road', 14.4, 3.62, 0, 0, 3.24, { rx: -PI / 2 }); q('walk', 14.4, 1.12, 0, .1, .72, { rx: -PI / 2 }); q('curb', 14.4, .2, 0, 0, 1.29, {}); q('curb', 14.4, .16, 0, .1, 1.21, { rx: -PI / 2 }); q('dirt', 14.4, 5.4, 0, .02, -2.5, { rx: -PI / 2 });
  if (k.side) { q('dirt', 14.4, .8, 0, -.4, 5.05, {}); }
  // 一階
  for (const [n, x] of [['panelL', -2.52], ['panelR', 2.12]]) q(n, 1.36, 2.64, x, 1.42, 0); for (const x of [-3.12, -1.8, 1.4, 2.72]) box('post', .16, 2.64, .16, x, 1.42, 0);
  box('lintel', 5.9, .5, .1, cx, 2.52, .0); box('lintel', 3.2, .12, .16, cx, 2.22, .02);
  q('wall1s', 4.2, 2.64, 2.8, 1.42, -2.1, { ry: PI / 2 }); q('wall1sL', 4.2, 2.64, -3.2, 1.42, -2.1, { ry: -PI / 2 }); q('winSide', 1.19, .81, 2.83, 2.0, -1.05, { ry: PI / 2, lit: 1.1 }); box('lintel', .1, .06, 1.3, 2.86, 1.55, -1.05);
  // 店の中
  q('floor', 5.8, 4.1, cx, .2, -2.1, { rx: -PI / 2 }); q('plasterIn', 5.8, 2.64, cx, 1.42, -4.1); q('plasterIn', 4.1, 2.64, -3.1, 1.42, -2.1, { ry: PI / 2 }); q('plasterIn', 4.1, 2.64, 2.7, 1.42, -2.1, { ry: -PI / 2 }); q('floor', 5.8, 4.1, cx, 2.75, -2.1, { rx: PI / 2 });
  q('shelfBack', 5.44, 2.19, cx, 1.3, -3.8); q('floor', 5.44, .3, cx, 2.4, -3.95, { rx: -PI / 2 }); q('shelfSide', 2.1, 2.19, -2.8, 1.3, -2.6, { ry: PI / 2 }); q('shelfSide', 2.1, 2.19, 2.4, 1.3, -2.6, { ry: -PI / 2 });
  box('shelfMid', .36, 1.31, 1.31, -1.35, .86, -2.3, { top: 'floor' }); q('bookTops', .32, 1.2, -1.35, 1.53, -2.3, { rx: -PI / 2 }); box('counter', 1.31, .81, .5, 1.25, .6, -2.2, { top: 'floor' }); q('catG', 1.06, .5, 1.2, 1.27, -2.1, { cut: 1 }); q('stack', .69, .81, .75, 1.36, -2.12, { cut: 1 });
  // ガラス戸
  const doors = []; for (let i = 0; i < 4; i++) { const m = new T.Group(), x = -1.75 + .79 * i + .39; m.position.set(x, 0, i === 0 || i === 3 ? .015 : -.06); g.add(m); k.begin(m); q('door', .81, 2.03, 0, 1.17, .02, { cut: 1, two: 1 }); if (!k.low) q('glassShine', .81, 2.03, 0, 1.17, .0, { cut: 1, ghost: .16 }); k.end(); doors.push([m, x, i === 1 ? -.7 : i === 2 ? .7 : 0]); }
  const nm = new T.Group(); nm.position.set(cx, 2.2, .13); g.add(nm); k.begin(nm); q('noren', 3.13, .46, 0, -.23, 0, { cut: 1, two: 1, seg: 10 }); k.end();
  // ひさし、看板、提灯
  const roof = (n, w, len, x, y, z, a, back) => { const c = Math.cos(a), s = Math.sin(a), d = back ? -1 : 1; k.q(n, w, len, new T.Matrix4().multiplyMatrices(mat4(x, y - s * len / 2, z + d * c * len / 2, 0, back ? PI : 0), mat4(0, 0, 0, -PI / 2 + a)), {}); k.q('ridge', w, .1, new T.Matrix4().multiplyMatrices(mat4(x, y - s * len - .03, z + d * c * len, 0, back ? PI : 0), mat4()), {}); if (!back) k.q('lintel', w, len, new T.Matrix4().multiplyMatrices(mat4(x, y - s * len / 2 - .09, z + d * c * len / 2 - .02), mat4(0, 0, 0, PI / 2 + a)), {}); if (!back) for (const e of [-1, 1]) k.q('ridge', len, .1, new T.Matrix4().multiplyMatrices(mat4(x + e * w / 2, y - s * len / 2 - .04, z + d * c * len / 2), new T.Matrix4().multiplyMatrices(mat4(0, 0, 0, d * a), mat4(0, 0, 0, 0, e * PI / 2))), {}); };
  roof('eave', 6.9, 1.35, cx, 3.42, -.45, .42); box('sign', 2.75, .69, .08, cx, 3.36, .5, { side: 'post' }); for (const x of [-1.95, 1.55]) q('lantern', .5, .72, x, 1.98, .34, { cut: 1, lit: 1.5, bb: 1 });
  box('lintel', 6.16, .5, 4.1, cx, 2.94, -2.2, { top: 'roof' });
  // 二階
  q('wall2', 5.5, 1.94, cx, 4.15, -.45); q('wall2s', 3.7, 1.94, 2.55, 4.15, -2.3, { ry: PI / 2 }); q('wall2s', 3.7, 1.94, -2.95, 4.15, -2.3, { ry: -PI / 2 }); q('gable', 3.7, 1.32, 2.55, 5.75, -2.3, { ry: PI / 2, cut: 1 }); q('gable', 3.7, 1.32, -2.95, 5.75, -2.3, { ry: -PI / 2, cut: 1 });
  q('winLit', 1.81, 1.12, -1.6, 4.3, -.4, { lit: 1.15 }); q('winDark', 1.81, 1.12, 1.15, 4.3, -.4); for (const x of [-1.6, 1.15]) for (const y of [3.72, 4.88]) box('lintel', 1.9, .07, .1, x, y, -.38);
  for (const y of [3.62, 4.0]) box('lintel', 2.1, .05, .05, -1.6, y, -.1); for (let i = 0; i <= 8; i++) box('post', .04, .42, .04, -2.62 + i * .255, 3.8, -.1); q('futon', .97, .56, -1.45, 3.78, -.02, { two: 1 }); q('futon', .97, .16, -1.45, 4.06, -.1, { rx: -PI / 2 });
  box('aircon', .78, .53, .3, 1.95, 3.6, .1, { side: 'plasterIn' });
  roof('roof', 6.5, 2.69, cx, 6.5, -2.3, .62); roof('roof', 6.5, 2.69, cx, 6.5, -2.3, .62, 1); box('ridge', 6.62, .25, .26, cx, 6.56, -2.3); q('catB', 1.06, .5, 1.1, 6.86, -2.2, { cut: 1, bb: 1 });
  q('pole', .07, 5.1, 2.9, 2.75, .1, { bb: 1 });
  // 店先の物
  box('wagon', 1.25, .37, .5, -2.55, .62, .66, { top: 'bookTops' }); q('wagonBooks', 1.12, .34, -2.55, .96, .78, { cut: 1, two: 1 }); q('bookTops', 1.12, .36, -2.55, 1.1, .62, { rx: -PI / 2 }); for (const x of [-3.02, -2.08]) q('wheel', .25, .25, x, .23, .93, { cut: 1 });
  box('boxFront', .53, 1.0, .44, 2.32, .6, .42, { side: 'boxSide', top: 'boxSide' }); q('stack', .69, .81, 1.72, .5, .5, { cut: 1, bb: 1 }); for (const [n, x, z, s] of [['pot1', -3.6, .6, .038], ['pot2', -4.05, .9, .034], ['pot3', -3.45, 1.02, .03], ['pot2', 2.98, .8, .034]]) q(n, 20 * s, 22 * s, x, .1 + 10 * s, z, { cut: 1, bb: 1 });
  q('postbox', .75, 1.56, 4.35, .87, .66, { cut: 1, bb: 1 });
  box('block', 3.94, 1.31, .2, 5.23, .72, -.45, { side: 'block', top: 'curb' });
  q('trunk', 1.25, 2.63, 5.1, 1.3, -1.7, { cut: 1, bb: 1 }); q('leaf0', 3.0, 2.06, 5.05, 3.3, -2.0, { cut: 1, bb: 1 }); q('leaf1', 2.62, 1.81, 5.2, 3.35, -1.5, { cut: 1, bb: 1 }); q('leaf2', 2.19, 1.44, 5.05, 3.05, -1.05, { cut: 1, bb: 1 });
  // 電柱
  k.post?.('pole', .13, 6.8, 3.3, 3.4, 1.0); for (const y of [6.0, 5.5]) box('lintel', 1.5, .1, .1, 3.3, y, 1.0); q('poleSign', .25, .81, 3.3, 1.8, 1.15); k.lamp?.(3.0, 3.8, 1.75); k.wires?.();
  // トタンの小屋
  box('tin', 3.15, 2.62, 2.6, -5.55, 1.33, -1.9, { side: 'tinSide' }); q('tinDoor', 1.0, 1.75, -5.7, .95, -.57); roof('tinRoof', 3.5, 3.3, -5.55, 3.05, -3.4, .13);
  if (k.far) { k.haze?.(); q('far2', 44, 6.2, -2, 4.2, -24, { cut: 1, lit: .55, far: 1 }); q('far1', 34, 4.8, 3, 2.6, -14, { cut: 1, lit: .55, far: 1 }); }
  k.end(); g.act = (t, open) => { doors.forEach(([m, x, d]) => { m.position.x = x + d * open; }); nm.rotation.x = Math.sin(t * 1.4) * .06 + .05; };
  return g;
}
