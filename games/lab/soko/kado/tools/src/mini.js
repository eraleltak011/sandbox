// 4 ミニチュア。角の丸い立体、やわらかい影、箱庭の台
import { T, C, Rig, sky, Post, mat4, walkers } from './core.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { COL, GLOW } from './colors.js'; import { person } from './people.js'; import { townGeo } from './town_geo.js';
export function textMat(s, { w, h, ink, bg, v }, mk) { const c = document.createElement('canvas'), K = 220; c.width = w * K; c.height = h * K; const x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); } x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; const n = s.length, fs = v ? Math.min(c.width * .92, c.height / n * .95) : Math.min(c.height * .92, c.width / n * .95); x.font = `700 ${fs}px KanbanF, serif`; [...s].forEach((q, i) => v ? x.fillText(q, c.width / 2, c.height * (i + .5) / n) : x.fillText(q, c.width * (i + .5) / n, c.height * .53)); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return mk(t); }
export function faceGeo(k, head0, who, o = {}) { let head = head0; if (who === 'hana') { who = 'suzu'; head = { bag: { add: (g, m, q) => head0.bag.add(g, m, mat4(0, 0, 0, 0, 0, 0, .91).multiply(q)) } }; } // 立体の顔。目は少し出っぱった粒
  const s = (c, x, y, z, a, b, d, q = {}) => head.bag.add(new T.SphereGeometry(1, k.seg(12), k.seg(8)), k.mat(c), mat4(x, y, z, q.rx, q.ry, q.rz, a, b, d));
  for (const e of [1, -1]) if (who === 'suzu') { s('eye', .255, .25, .095 * e, .022, .052, .034, { ry: -.3 * e }); s('white', .275, .272, .088 * e, .007, .014, .01); s('blush', .225, .175, .155 * e, .02, .024, .04, { ry: -.6 * e }); } else { s('eye', .225, .215, .085 * e, .02, .032, .026); s('blush', .2, .15, .14 * e, .02, .025, .035); }
  if (who === 'suzu') { s('nose', .272, .19, 0, .018, .014, .018); s('redD', .262, .135, 0, .012, .012, .035); }
}
export default function mini() {
  const scene = new T.Scene(), M = {};
  const k = { det: 1, seg: (n) => Math.max(6, n), boxG: (w, h, d, r) => new RoundedBoxGeometry(w, h, d, Math.max(w, h, d) > .5 ? 2 : 1, Math.min(r * 1.4, w * .45, h * .45, d * .45)), tileG: (w, l) => { const g = new T.CylinderGeometry(w * .52, w * .56, l * 1.12, 10, 1, false, -Math.PI / 2, Math.PI); g.rotateX(Math.PI / 2); g.rotateZ(0); g.scale(1, .62, 1); return g; },
    mat: (c) => M[c] ??= make(c), text: (s, o) => textMat(s, o, (t) => new T.MeshStandardMaterial({ map: t, transparent: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -1 })),
    cloth: (c, ch) => { const cv = document.createElement('canvas'); cv.width = 132; cv.height = 110; const x = cv.getContext('2d'); x.fillStyle = COL[c]; x.fillRect(0, 0, 132, 110); x.fillStyle = 'rgba(0,0,0,.12)'; for (let i = 0; i < 132; i += 3) x.fillRect(i, 0, 1, 110); if (ch) { x.fillStyle = '#f3ebd7'; x.font = '700 78px KanbanF, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 66, 60); } const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return new T.MeshStandardMaterial({ map: t, side: T.DoubleSide, roughness: .95, emissive: C('#5a2b3a'), emissiveIntensity: .35 }); },
    face: (h, w) => faceGeo(k, h, w), wire: .012, ground: [-6.6, 6.6, -5.2, 4.9], wireEnd: 6.4 };
  function make(c) { let m; if (c === 'glass') { m = new T.MeshStandardMaterial({ color: '#bfe0e6', transparent: true, opacity: .13, roughness: .1, metalness: .1, depthWrite: false }); m.userData.noCast = 1; } else if (GLOW[c]) { m = new T.MeshStandardMaterial({ color: GLOW[c][0], emissive: GLOW[c][0], emissiveIntensity: GLOW[c][1], roughness: .6 }); m.userData.noCast = 1; } else m = new T.MeshStandardMaterial({ color: COL[c] ?? '#f0f', roughness: /metal|iron|enamel|must$|redP|glass/.test(c) ? .35 : .82, metalness: c === 'metal' ? .35 : 0 }); if (c === 'ceil' || c === 'wire') m.userData.noCast = 1; return m; }
  const town = townGeo(k); scene.add(town);
  // 箱庭の台
  const base = new T.Mesh(new RoundedBoxGeometry(14.2, .7, 11.1, 4, .16), new T.MeshStandardMaterial({ color: '#6b4334', roughness: .5 })); base.position.set(0, -.62, -.15); base.receiveShadow = base.castShadow = true; scene.add(base);
  const table = new T.Mesh(new T.CircleGeometry(60, 48), new T.MeshStandardMaterial({ color: '#8e6f7c', roughness: .95 })); table.rotation.x = -Math.PI / 2; table.position.y = -.98; table.receiveShadow = true; scene.add(table);
  const ps = [person(k, 'suzu'), person(k, 'gen'), person(k, 'hana')]; ps.forEach((p) => scene.add(p));
  const rig = new Rig(scene, { shadow: 2048, soft: 5 }), post = new Post({ ao: .9, aoR: .5, bloom: .55, thr: 1.1, range: 12, blur: 1.1, vig: .5, sat: 1.12, exp: 1.02 });
  const bgA = C('#caa0a6'), bgB = C('#232a50'); scene.background = new T.Color(); scene.fog = new T.Fog('#000', 22, 46);
  return { scene, post, view: { fov: 24, dist: 1.0, el: .3, az: .42 }, setNight(n) { rig.set(n, { sun: 1.15, hemi: 1.7 }); scene.background.copy(bgA).lerp(bgB, n); scene.fog.color.copy(scene.background); table.material.color.set('#b98f97').lerp(C('#3a4272'), n); },
    update(t, dt, open, stage) { town.act(t, open); walkers(t, stage.peekTo).forEach((w, i) => { const p = ps[i]; p.position.set(w.x, w.y ?? 0, w.z); p.face3(w, dt); p.pose(w.x * [4.6, 6.2, 5.4][i], w.w, t); }); },
    size(w, h) { post.size(w, h); }, render(r, cam, focus) { post.render(r, scene, cam, focus); } };
}
