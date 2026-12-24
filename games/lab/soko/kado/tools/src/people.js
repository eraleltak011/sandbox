// 立体の2人。同じ型を、ミニチュア、3Dからドット、初代ポリゴンの3つで使う。
// k は画風ごとの部品箱: k.mat(色名) k.seg(細かさ) k.face(だれ) を持つ
import { T, Bag, mat4 } from './core.js';
const PI = Math.PI;
export function person(k, who) {
  const root = new T.Group(), J = {}, S = k.seg, bags = [];
  const joint = (name, x, y, z, parent = root) => { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); J[name] = g; const b = new Bag(g); bags.push(b); g.bag = b; return g; };
  const sph = (g, c, x, y, z, rx, ry = rx, rz = rx, o = {}) => (k.low && Math.max(rx, ry, rz) < .036) || g.bag.add(new T.SphereGeometry(1, S(14), S(10), o.p0 ?? 0, o.pl ?? 2 * PI, o.t0 ?? 0, o.tl ?? PI), k.mat(c), mat4(x, y, z, o.rx, o.ry, o.rz, rx, ry, rz));
  const cyl = (g, c, x, y, z, r0, r1, h, o = {}) => g.bag.add(new T.CylinderGeometry(r0, r1, h, S(o.n ?? 14), 1, !!o.open), k.mat(c), mat4(x, y, z, o.rx, o.ry, o.rz, o.sx ?? 1, 1, o.sz ?? 1));
  const box = (g, c, x, y, z, w, h, d, o = {}) => g.bag.add(k.boxG(w, h, d, o.r ?? .02), k.mat(c), mat4(x, y, z, o.rx, o.ry, o.rz));
  const tor = (g, c, x, y, z, r, t, o = {}) => g.bag.add(new T.TorusGeometry(r, t, S(8), S(16), o.a ?? 2 * PI), k.mat(c), mat4(x, y, z, o.rx, o.ry, o.rz));
  // 前は +x（歩く向き）。y が高さ
  if (who === 'suzu') {
    const hip = joint('hip', 0, .44, 0), body = joint('body', 0, .02, 0, hip), head = joint('head', .03, .52, 0, body);
    for (const [n, z] of [['legL', .1], ['legR', -.1]]) { const l = joint(n, 0, 0, z, hip); cyl(l, 'skin', 0, -.18, 0, .07, .062, .36); box(l, 'wood', .03, -.41, 0, .24, .05, .13, { r: .02 }); box(l, 'red', .05, -.375, 0, .03, .03, .12); }
    cyl(body, 'navy', 0, .06, 0, .19, .27, .34, { sz: .95 }); cyl(body, 'navyL', 0, -.105, 0, .272, .272, .035, { sz: .95 }); cyl(body, 'navy', 0, .32, 0, .13, .19, .2);
    cyl(body, 'must', 0, .2, 0, .195, .205, .11, { sz: .97 }); cyl(body, 'red', 0, .2, 0, .203, .21, .03, { sz: .97 }); sph(body, 'must', -.2, .24, 0, .07, .1, .13);
    for (let i = 0; i < 7; i++) { const a = -1.3 + i * .43; sph(body, 'cream', Math.cos(a) * .262, -.02 + (i % 2) * .08 - .02, Math.sin(a) * .25, .017); }
    cyl(body, 'cream', .055, .4, 0, .075, .1, .06);
    // 頭
    sph(head, 'skin', 0, .26, 0, .275, .265, .27); sph(head, 'hair', -.035, .305, 0, .3, .285, .3, { tl: PI * .56, rz: .34 }); sph(head, 'hair', -.12, .2, 0, .215, .24, .262);
    for (const s of [1, -1]) { sph(head, 'hair', .1, .22, .235 * s, .075, .17, .05, { rz: -.08 }); sph(head, 'skin', -.0, .22, .265 * s, .05); }
    box(head, 'hair', .19, .42, 0, .13, .09, .36, { r: .04, rz: -.55 });
    sph(head, 'red', .02, .5, .2, .068, .06, .068); sph(head, 'red', -.06, .46, .245, .055); sph(head, 'must', .03, .53, .235, .03); sph(head, 'green', .1, .47, .24, .05, .02, .03);
    k.face(head, 'suzu');
    const br = joint('braid', -.25, .12, .1, head); sph(br, 'hair', 0, -.05, 0, .075); sph(br, 'hair', -.01, -.16, 0, .068); sph(br, 'hair', -.02, -.26, 0, .058); sph(br, 'red', -.02, -.33, 0, .05, .03, .05); sph(br, 'hair', -.03, -.39, 0, .042, .06, .042);
    // 腕。右手にうちわ
    for (const [n, z] of [['armL', .19], ['armR', -.19]]) { const a = joint(n, 0, .36, z, body); cyl(a, 'navy', 0, -.12, 0, .06, .115, .26); cyl(a, 'navyL', 0, -.25, 0, .117, .117, .02); cyl(a, 'skin', 0, -.27, 0, .042, .042, .14); sph(a, 'skin', 0, -.35, 0, .055); if (n === 'armL') { cyl(a, 'wood', .1, -.35, 0, .012, .012, .22, { rz: PI / 2 }); cyl(a, 'cream', .31, -.35, 0, .135, .135, .018, { n: 18, rx: PI / 2 }); for (const s of [1, -1]) { sph(a, 'red', .31, -.35, .012 * s, .055, .055, .008); } } }
    // 背中の風鈴の屋台
    const p = joint('pack', -.42, .1, 0, body); box(p, 'wood', 0, .0, 0, .3, .24, .62); box(p, 'woodD', 0, .13, 0, .34, .03, .68); for (const z of [-.15, .15]) { box(p, 'woodL', -.155, .0, z, .015, .17, .25, { r: .005 }); sph(p, 'must', -.168, .0, z, .02); }
    for (const x of [-.13, .13]) for (const z of [-.29, .29]) box(p, 'woodD', x, .5, z, .035, .74, .035, { r: .005 });
    for (const y of [.74, .5]) box(p, 'woodL', 0, y, 0, .025, .025, .6, { r: .005 });
    const CC = ['glassB', 'glassR', 'glassG', 'glassP'];
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const y = j ? .41 : .65, z = -.22 + i * .147; sph(p, CC[(i + j * 3) % 4], 0, y, z, .058, .055, .058, { tl: PI * .72 }); box(p, 'cream', 0, y - .1, z, .006, .07, .035, { r: .002 }); }
    for (const s of [1, -1]) { const g = k.boxG(.36, .05, .86, .02); p.bag.add(g, k.mat('straw'), mat4(.12 * s, .94, 0, 0, 0, -.62 * s)); p.bag.add(k.boxG(.035, .06, .87, .01), k.mat('red'), mat4(.262 * s, .84, 0, 0, 0, -.62 * s)); }
    cyl(p, 'strawD', 0, 1.045, 0, .05, .05, .9, { rx: PI / 2, n: 8 });
    for (const z of [-.12, .12]) tor(body, 'red', -.05, .28, z, .16, .018, { a: PI, rz: -.2 });
  } else if (who === 'hana') { // 子守の子。背中に弟、手に虫とり網
    const hip = joint('hip', 0, .36, 0), body = joint('body', 0, .02, 0, hip), head = joint('head', .02, .42, 0, body);
    for (const [n, z] of [['legL', .09], ['legR', -.09]]) { const l = joint(n, 0, 0, z, hip); cyl(l, 'skin', 0, -.15, 0, .062, .055, .3); box(l, 'straw', .03, -.335, 0, .21, .045, .12); }
    cyl(body, 'red', 0, .04, 0, .17, .235, .28, { sz: .95 }); cyl(body, 'red', 0, .25, 0, .12, .17, .16); cyl(body, 'plum', 0, .15, 0, .18, .19, .08); cyl(body, 'plumL', 0, -.09, 0, .237, .237, .03); for (let i = 0; i < 5; i++) box(body, 'cream', Math.cos(-1 + i * .5) * .222, .01 + (i % 2) * .07, Math.sin(-1 + i * .5) * .21, .02, .05, .05); cyl(body, 'cream', .05, .32, 0, .065, .09, .05);
    sph(head, 'skin', 0, .24, 0, .25, .24, .245); sph(head, 'hair', -.03, .285, 0, .275, .26, .275, { tl: PI * .56, rz: .3 }); sph(head, 'hair', -.1, .17, 0, .2, .235, .245); for (const q of [1, -1]) sph(head, 'hair', .09, .2, .215 * q, .07, .16, .045); box(head, 'hair', .175, .385, 0, .12, .08, .32, { r: .035, rz: -.55 }); sph(head, 'hair', -.05, .57, .02, .07, .1, .07); sph(head, 'red', -.05, .5, .02, .06, .03, .06); k.face(head, 'hana');
    for (const [n, z] of [['armL', .17], ['armR', -.17]]) { const a = joint(n, 0, .29, z, body); cyl(a, 'red', 0, -.1, 0, .055, .095, .21); cyl(a, 'skin', 0, -.22, 0, .038, .038, .11); sph(a, 'skin', 0, -.285, 0, .048); if (n === 'armL') { cyl(a, 'woodL', .02, .12, 0, .016, .016, 1.35, { rz: -.12 }); tor(a, 'must', .1, .86, 0, .15, .014, { ry: .5 }); sph(a, 'net', .08, .74, 0, .13, .2, .11); box(a, 'must', .16, .42, 0, .12, .16, .12); } }
    const p = joint('pack', -.25, .13, 0, body); sph(p, 'greenL', 0, .02, 0, .16, .18, .17); sph(p, 'skin', -.015, .27, 0, .15, .145, .15); sph(p, 'hair', -.02, .32, 0, .155, .11, .155, { tl: PI * .5 }); sph(p, 'hair', -.02, .45, 0, .03, .06, .03); for (const q of [1, -1]) sph(p, 'eye', -.02, .265, .148 * q, .02, .008, .01); for (const q of [1, -1]) { sph(p, 'blush', .03, .235, .14 * q, .025, .018, .012); cyl(p, 'greenL', .02, -.14, .12 * q, .045, .04, .12); } for (const z of [-.1, .1]) tor(body, 'cream', -.05, .19, z, .15, .016, { a: PI, rz: -.2 });
  } else {
    const hip = joint('hip', 0, .34, 0), body = joint('body', 0, .0, 0, hip), head = joint('head', .1, .6, 0, body);
    for (const [n, z] of [['legL', .12], ['legR', -.12]]) { const l = joint(n, 0, 0, z, hip); cyl(l, 'plum', 0, -.13, 0, .1, .085, .27); box(l, 'brown', .035, -.29, 0, .25, .1, .15, { r: .045 }); }
    sph(body, 'gray', 0, .24, 0, .3, .36, .315); sph(body, 'brown', .045, .19, 0, .3, .33, .3, { }); cyl(body, 'brownD', .02, .17, 0, .335, .335, .055, { sz: 1.0 }); box(body, 'must', .355, .17, 0, .03, .07, .09, { r: .01 });
    box(body, 'brownL', .315, .33, 0, .06, .13, .2, { rz: .28, r: .015 }); for (const [z, c] of [[-.05, 'metal'], [0, 'red'], [.05, 'metal']]) cyl(body, c, .33, .42, z, .012, .012, .12, { rz: .1 });
    // 頭
    sph(head, 'skinB', 0, .2, 0, .245, .25, .235); sph(head, 'white', -.075, .17, 0, .21, .19, .25); sph(head, 'cream', -.01, .27, 0, .252, .2, .245, { tl: PI * .5 }); tor(head, 'red', -.01, .285, 0, .235, .028, { rx: PI / 2 });
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .06 + i * .019; sph(head, 'red', -.01 + Math.cos(a) * r, .27 + Math.sqrt(Math.max(0, 1 - (r / .25) ** 2)) * .2, Math.sin(a) * r, .034, .014, .034); }
    sph(head, 'red', -.25, .27, .03, .05, .045, .06); box(head, 'cream', -.29, .2, .05, .02, .12, .06, { rz: -.3, r: .008 });
    sph(head, 'nose', .255, .165, 0, .068, .06, .062); for (const s of [1, -1]) { sph(head, 'white', .215, .085, .075 * s, .075, .05, .1, { rx: .35 * s }); sph(head, 'white', .165, .05, .165 * s, .05, .04, .06, { rx: .8 * s }); sph(head, 'skinB', -.02, .17, .235 * s, .055, .065, .035); sph(head, 'white', .2, .262, .085 * s, .03, .018, .05); }
    k.face(head, 'gen');
    for (const [n, z] of [['armL', .29], ['armR', -.29]]) { const a = joint(n, .02, .42, z, body); cyl(a, 'gray', 0, -.13, 0, .085, .095, .28); cyl(a, 'white', 0, -.26, 0, .1, .1, .045); cyl(a, 'skinB', .02, -.31, 0, .055, .05, .12); sph(a, 'skinB', .03, -.39, 0, .07); if (n === 'armL') { cyl(a, 'woodL', .1, -.36, 0, .02, .02, .34, { rz: PI / 2 - .25 }); box(a, 'metal', .27, -.3, 0, .1, .2, .1, { rz: -.25, r: .02 }); } }
    // 背中の鍋の山
    const p = joint('pack', -.46, .1, 0, body);
    sph(p, 'iron', 0, .18, 0, .35, .36, .4); tor(p, 'ironL', 0, .4, 0, .33, .035, { rx: PI / 2 }); sph(p, 'ironL', -.12, .2, .33, .05, .05, .02);
    cyl(p, 'red', 0, .53, 0, .29, .25, .2); tor(p, 'cream', 0, .63, 0, .285, .018, { rx: PI / 2 }); for (const s of [1, -1]) tor(p, 'ironL', 0, .56, .3 * s, .05, .014, { rx: 0, ry: PI / 2 });
    cyl(p, 'teal', .01, .7, 0, .25, .2, .13); tor(p, 'cream', .01, .765, 0, .245, .015, { rx: PI / 2 });
    sph(p, 'must', 0, .86, 0, .2, .15, .2); cyl(p, 'mustL', 0, .985, 0, .09, .1, .03); sph(p, 'woodD', 0, 1.02, 0, .03); cyl(p, 'must', .21, .9, 0, .025, .045, .18, { rz: -.9 }); tor(p, 'iron', 0, .97, 0, .16, .016, { a: PI });
    for (const s of [1, -1]) box(p, 'must', 0, .4, .13 * s, .74, .03, .035, { r: .01 }); tor(p, 'mustL', 0, .42, .0, .4, .016, { sx: 1 });
    cyl(p, 'metal', -.2, .75, .27, .014, .014, .55, { rx: .25 }); sph(p, 'metal', -.2, 1.03, .34, .07, .06, .07); cyl(p, 'metal', .1, .8, -.3, .012, .012, .5, { rx: -.3 }); box(p, 'metal', .1, 1.07, -.38, .02, .14, .08, { rx: -.3 });
    for (const z of [-.2, .2]) box(body, 'brownD', -.08, .38, z, .34, .05, .06, { rz: .25 });
  }
  bags.forEach((b) => b.flush());
  const base = { hip: J.hip.position.y, body: J.body.position.y };
  root.pose = (ph, w, t) => { // ph 足の位相、w 歩き 0..1
    const s = Math.sin(ph), c = Math.cos(ph), A = who === 'gen' ? .5 : .62; J.legL.rotation.z = s * A * w; J.legR.rotation.z = -s * A * w; J.hip.position.y = base.hip + Math.abs(c) * .035 * w; J.body.rotation.x = s * .045 * w; J.body.position.y = base.body + Math.sin(t * 2.2) * .006 * (1 - w);
    if (who === 'hana') { J.armR.rotation.z = -s * .55 * w; J.armL.rotation.z = .5 + s * .08 * w; } else if (who === 'suzu') { J.armR.rotation.z = -s * .55 * w; J.armL.rotation.z = .75 + Math.sin(t * 5) * .16 * (1 - w) + s * .08 * w; J.braid.rotation.x = s * .16 * w; J.braid.rotation.z = -.12 * w; } else { J.armR.rotation.z = -s * .5 * w; J.armL.rotation.z = .45 + s * .12 * w; }
    J.pack.rotation.x = -s * .035 * w; J.pack.rotation.z = .06; J.head.rotation.z = Math.sin(t * 1.3) * .025; J.head.rotation.y = (1 - w) * Math.sin(t * .7) * .35;
  };
  // 向き。立ち止まったら、少しこちらを向く
  let ry = null; root.face3 = (w, dt) => { const to = w.w ? (1 - w.f) / 2 * -PI : w.turn ? (1 - w.f) / 2 * -PI : w.y ? -.95 : -.62; ry = ry === null || Math.abs(to - ry) > 3.5 ? to : ry + (to - ry) * (w.turn ? 1 : 1 - Math.exp(-dt * 7)); root.rotation.y = ry; };
  root.J = J; return root;
}
