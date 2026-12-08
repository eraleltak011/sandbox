import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as TX from './materials.js';

/*
 * 座標系：路地は z 軸に沿って伸び、プレイヤーは +z 側から -z 側（社）へ歩く。
 *   路地      x ∈ [-2.6, 2.6], z ∈ [-12.4, 40]   地面 y = 0
 *   石段      z ∈ [-16, -12.4]                   y = 0 → 1.8
 *   境内      x ∈ [-12.8, 12.8], z ∈ [-46.8, -16] y = 1.8
 */
export const PLATFORM_Y = 1.8;
const STAIR_FRONT = -12.4;
const STAIR_BACK = -16.0;
const FACADE_X = 2.6;

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261208);
const R = (a, b) => a + (b - a) * rand();
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function T(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  return new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V3(sx, sy, sz));
}
const mul = (P, M) => (P ? P.clone().multiply(M) : M);

/** 法線の向きに応じて、メートル単位の UV を貼る（タイル状の素材を歪ませないため）。 */
function worldUV(geo, scale, ou = 0, ov = 0) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az) { u = p.getX(i); v = p.getZ(i); }
    else if (ax >= az) { u = p.getZ(i); v = p.getY(i); }
    else { u = p.getX(i); v = p.getY(i); }
    uv.setXY(i, u / scale + ou, v / scale + ov);
  }
  uv.needsUpdate = true;
}

function scaleUV(geo, su, sv) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return geo;
}

/** 材質ごとに形状をまとめ、描画回数を抑える。 */
class Batch {
  constructor() { this.items = new Map(); }
  add(material, geometry, matrix, uvScale, { cast = true, receive = true } = {}) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    g.clearGroups();
    if (uvScale) worldUV(g, uvScale, rand() * 8, rand() * 8);
    if (matrix) g.applyMatrix4(matrix);
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    const key = `${material.uuid}|${cast}|${receive}`;
    if (!this.items.has(key)) this.items.set(key, { material, cast, receive, list: [] });
    this.items.get(key).list.push(g);
  }
  build(parent) {
    for (const { material, cast, receive, list } of this.items.values()) {
      const mesh = new THREE.Mesh(mergeGeometries(list), material);
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      parent.add(mesh);
    }
    this.items.clear();
  }
}

/** 反りのある屋根板。棟が z=0、軒先が z=run。 */
function roofGeo(width, run, drop, thick, { curve = 0.15, lift = 0, uv = 1.4 } = {}) {
  const g = new THREE.BoxGeometry(width, thick, run, lift ? 16 : 1, 1, 10);
  worldUV(g, uv, rand() * 4, rand() * 4);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = (p.getZ(i) + run / 2) / run;
    const prof = (1 - curve) * t + curve * (1 - (1 - t) * (1 - t));
    let y = p.getY(i) - drop * prof;
    if (lift) y += lift * Math.pow(Math.abs(p.getX(i)) / (width / 2), 3) * t * t;
    p.setY(i, y);
    p.setZ(i, p.getZ(i) + run / 2);
  }
  g.computeVertexNormals();
  return g;
}

function lanternGeo() {
  const pts = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    pts.push(new THREE.Vector2(0.2 * (0.42 + 0.58 * Math.sin(Math.PI * t)), (t - 0.5) * 0.52));
  }
  return new THREE.LatheGeometry(pts, 20);
}

function catenary(a, b, sag) {
  const mid = a.clone().lerp(b, 0.5);
  mid.y -= sag * 2;
  return new THREE.QuadraticBezierCurve3(a, mid, b);
}

export function buildWorld({ scene, models, tier }) {
  const root = new THREE.Group();
  scene.add(root);
  const b = new Batch();
  const far = new Batch();

  const glow = []; // { mat, base } 夜に明るくなる発光材質
  const lightAnchors = []; // { pos, color, intensity, distance }
  const norens = [];
  const circles = [];
  const boxes = [];
  const interactables = [];
  const windUniform = { value: 0 };

  let trickle = null;
  const addGlow = (mat, base) => { glow.push({ mat, base }); return mat; };
  const circle = (x, z, r) => circles.push({ x, z, r });
  const rect = (x0, x1, z0, z1) => boxes.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1) });

  // ---------- 材質 ----------
  const m = {
    ground: TX.pbr('grey_stone_path', { color: 0xb3aca2 }),
    groundDark: TX.pbr('grey_stone_path', { color: 0x6d6862 }),
    found: TX.pbr('japanese_stone_wall', { color: 0x9d968c }),
    wallStone: TX.pbr('japanese_stone_wall', { color: 0xc2b9ab }),
    planks: TX.pbr('weathered_planks', { color: 0x9c8a78 }),
    koshi: TX.pbr('dark_wooden_planks', { color: 0x9a6248 }),
    darkWood: TX.pbr('dark_wooden_planks', { color: 0x7a5a48 }),
    plaster: TX.pbr('white_plaster_rough_01', { color: 0xf4ede2 }),
    plasterFar: TX.pbr('white_plaster_rough_01', { color: 0xd8d0c4 }),
    roof: TX.pbr('grey_roof_tiles', { color: 0x9aa0a8, normalScale: 1.2 }),
    ridge: TX.pbr('grey_roof_tiles', { color: 0x5a5e64 }),
    copper: TX.pbr('grey_roof_tiles', { color: 0x9fe0c4, roughness: 0.8 }),
    hinoki: TX.pbr('hinoki_planks', { color: 0xe8d2b4 }),
    gravel: TX.pbr('gravel_floor', { color: 0xd8cfc2 }),
    earth: TX.pbr('gravel_floor', { color: 0x5b4b3c }),
    slab: TX.pbr('white_plaster_rough_01', { color: 0xa8a39a, normalScale: 1.5 }),
    stoneLantern: TX.pbr('japanese_stone_wall', { color: 0xbab3a6, normalScale: 0.8 }),
    vermilion: TX.pbr('white_plaster_rough_01', { color: 0xe0452a, roughness: 0.85 }),
    bark: TX.pbr('weathered_planks', { color: 0x6a5a4c }),
    concrete: TX.pbr('white_plaster_rough_01', { color: 0xa6a299 }),
    black: new THREE.MeshStandardMaterial({ color: 0x1c1a19, roughness: 0.55 }),
    wire: new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.6 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd4a94c, metalness: 1, roughness: 0.32 }),
    darkRecess: new THREE.MeshStandardMaterial({ color: 0x15110e, roughness: 1 }),
    vendBody: new THREE.MeshStandardMaterial({ color: 0xe3e7ea, metalness: 0.2, roughness: 0.45 }),
    feltRed: new THREE.MeshStandardMaterial({ color: 0xb3202a, roughness: 0.95 }),
    parasol: new THREE.MeshStandardMaterial({ color: 0xc4262e, roughness: 0.9, side: THREE.DoubleSide }),
    water: new THREE.MeshStandardMaterial({ color: 0x1d2a2c, roughness: 0.04, metalness: 0.2 }),
    paper: new THREE.MeshStandardMaterial({ color: 0xf5f2ea, roughness: 0.9, side: THREE.DoubleSide }),
    cedarBall: TX.pbr('gravel_floor', { color: 0x7a8a3e }),
    insulator: new THREE.MeshStandardMaterial({ color: 0xe8e6e0, roughness: 0.3 }),
    transformer: new THREE.MeshStandardMaterial({ color: 0x8c949a, metalness: 0.4, roughness: 0.5 }),
  };
  const shojiTex = TX.shojiTexture();
  m.shojiLit = addGlow(new THREE.MeshStandardMaterial({ map: shojiTex, emissive: 0xffc98a, emissiveMap: shojiTex, emissiveIntensity: 0.9, roughness: 1 }), 0.9);
  m.shojiDark = new THREE.MeshStandardMaterial({ map: shojiTex, color: 0x8a8174, roughness: 1 });
  m.interiors = [0, 1].map((k) => {
    const t = TX.interiorTexture(k);
    return addGlow(new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.85 }), 0.85);
  });
  m.inuyarai = new THREE.MeshStandardMaterial({ map: TX.inuyaraiTexture(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.75 });
  m.sudare = new THREE.MeshStandardMaterial({ map: TX.sudareTexture(), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.85 });
  m.bambooDry = new THREE.MeshStandardMaterial({ color: 0x8a6a3e, roughness: 0.6 });
  m.acFront = new THREE.MeshStandardMaterial({ map: TX.acTexture(), roughness: 0.5 });
  m.acBody = new THREE.MeshStandardMaterial({ color: 0xd2d3ce, roughness: 0.5, metalness: 0.1 });
  m.postRed = new THREE.MeshStandardMaterial({ color: 0xc8151b, roughness: 0.42 });
  // 敷石は照り返しで白飛びしやすいので、粗さを固定する
  m.slab.roughnessMap = null;
  m.slab.roughness = 0.93;
  m.lampHead = addGlow(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe2b0, emissiveIntensity: 2.2 }), 2.2);
  m.toroWindow = addGlow(new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffb35c, emissiveIntensity: 1.8 }), 1.8);

  const lanternMats = {};
  const lanternMat = (text, base, ink) => {
    const key = text + base;
    if (!lanternMats[key]) {
      const t = TX.lanternTexture(text, { base, ink });
      const pale = /^#[ef]/i.test(base); // 淡い色の紙は白飛びしやすいので弱める
      const k = pale ? 0.55 : 1.35;
      lanternMats[key] = addGlow(new THREE.MeshStandardMaterial({ map: t, emissive: 0xffb877, emissiveMap: t, emissiveIntensity: k, roughness: 1, side: THREE.DoubleSide }), k);
    }
    return lanternMats[key];
  };
  const LANTERN = lanternGeo();

  // ---------- 小さな部品 ----------
  function box(batch, mat, x0, x1, y0, y1, z0, z1, P, uv = 1, opts) {
    const g = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
    batch.add(mat, g, mul(P, T((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)), uv, opts);
  }
  function cyl(batch, mat, x, y0, z, rBottom, rTop, h, seg, P, uv = 1, opts) {
    batch.add(mat, new THREE.CylinderGeometry(rTop, rBottom, h, seg), mul(P, T(x, y0 + h / 2, z)), uv, opts);
  }
  function plane(batch, mat, x, y, z, w, h, P, { ry = 0, su = 1, sv = 1, cast = false } = {}) {
    const g = scaleUV(new THREE.PlaneGeometry(w, h), su, sv);
    batch.add(mat, g, mul(P, T(x, y, z, 0, ry, 0)), null, { cast });
  }
  function chochin(x, y, z, mat, { scale = 1, string = 0.25, light = false } = {}) {
    b.add(mat, LANTERN, T(x, y, z, 0, R(-0.3, 0.3), 0, scale), null, { cast: false });
    const h = 0.26 * scale;
    cyl(b, m.black, x, y + h - 0.01, z, 0.085 * scale, 0.085 * scale, 0.05 * scale, 12, null, null, { cast: false });
    cyl(b, m.black, x, y - h - 0.04, z, 0.085 * scale, 0.085 * scale, 0.05 * scale, 12, null, null, { cast: false });
    if (string > 0) cyl(b, m.wire, x, y + h + 0.03, z, 0.006, 0.006, string, 4, null, null, { cast: false });
    if (light) lightAnchors.push({ pos: V3(x, y - 0.1, z), color: 0xff9a4a, intensity: 3.2, distance: 9 });
  }
  function wire(a, c, sag, r = 0.012, mat = m.wire) {
    b.add(mat, new THREE.TubeGeometry(catenary(a, c, sag), 18, r, 4, false), null, null, { receive: false });
  }
  function placeModel(name, x, y, z, { ry = 0, scale = 1, node = null, colliderR = 0 } = {}) {
    let src = models[name];
    if (node) src = src.getObjectByName(node);
    const obj = src.clone(true);
    if (node) obj.position.set(0, 0, 0);
    obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const g = new THREE.Group();
    g.add(obj);
    g.position.set(x, y, z);
    g.rotation.y = ry;
    g.scale.setScalar(scale);
    root.add(g);
    if (colliderR) circle(x, z, colliderR);
    return g;
  }
  const toWorld = (P, x, y, z) => V3(x, y, z).applyMatrix4(P);

  // ---------- 町家 ----------
  const norenGroup = new THREE.Group();
  root.add(norenGroup);
  function noren(P, x, y, z, w, text, color) {
    const tex = TX.norenTexture(text, color);
    const mat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 });
    const geo = new THREE.PlaneGeometry(w, 0.85, 10, 4);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.applyMatrix4(mul(P, T(x, y, z)));
    mesh.castShadow = true;
    norenGroup.add(mesh);
    norens.push({ mesh, base: geo.attributes.position.array.slice(), phase: rand() * 6 });
    // 暖簾の竿
    cyl(b, m.darkWood, 0, 0, 0, 0.018, 0.018, w + 0.25, 6, mul(P, T(x - (w + 0.25) / 2, y + 0.45, z, 0, 0, -Math.PI / 2)));
  }

  function sign(P, x, z, text) {
    box(b, m.darkWood, x - 0.21, x + 0.21, 0.05, 1.6, z - 0.04, z + 0.04, P);
    box(b, m.darkWood, x - 0.25, x + 0.25, 0, 0.06, z - 0.18, z + 0.18, P);
    const mat = new THREE.MeshStandardMaterial({ map: TX.signTexture(text), roughness: 0.9 });
    plane(b, mat, x, 0.85, z + 0.045, 0.36, 1.44, P);
  }

  function gable(P, x, z0, z1, zr, yBase, yTop, mat) {
    const s = new THREE.Shape();
    s.moveTo(z0, yBase); s.lineTo(z1, yBase); s.lineTo(zr, yTop); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false });
    b.add(mat, g, mul(P, T(x, 0, 0, 0, -Math.PI / 2, 0)), 2);
  }

  function roof(batch, P, width, run, drop, { curve = 0.12, lift = 0, mat = m.roof, under = m.darkWood } = {}) {
    batch.add(mat, roofGeo(width, run, drop, 0.09, { curve, lift }), P);
    if (under) batch.add(under, roofGeo(width - 0.02, run - 0.02, drop, 0.04, { curve, lift, uv: 1 }), mul(P, T(0, -0.075, 0)));
  }

  /** 犬矢来：壁際から地面へ弧を描く竹の柵。 */
  function inuyarai(P, xa, xb) {
    const len = xb - xa;
    const g = new THREE.PlaneGeometry(len, 1, 1, 10);
    const pos = g.attributes.position, uv = g.attributes.uv;
    const curve = (t) => {
      const a = (1 - t) * (1 - t), q = 2 * t * (1 - t), c = t * t;
      return [a * 0.03 + q * 0.78 + c * 0.95, a * 0.58 + q * 0.58 + c * -0.06]; // [y, z]
    };
    for (let i = 0; i < pos.count; i++) {
      const t = uv.getY(i);
      const [y, z] = curve(t);
      const x = pos.getX(i) + xa + len / 2;
      pos.setXYZ(i, x, y, z);
      uv.setXY(i, x / 0.085, t);
    }
    g.computeVertexNormals();
    b.add(m.inuyarai, g, P, null);
    for (const t of [0.28, 0.7]) {
      const [y, z] = curve(t);
      b.add(m.bambooDry, new THREE.CylinderGeometry(0.014, 0.014, len, 6), mul(P, T(xa + len / 2, y + 0.01, z + 0.012, 0, 0, Math.PI / 2)), null);
    }
  }

  /** のぼり旗（風でなびく）。clothDir：布が竿から伸びる向き（ワールドの水平ベクトル）。 */
  const flags = [];
  function nobori(x, z, text, colors, clothDir) {
    cyl(b, m.darkWood, x, 0 + (colors.y || 0), z, 0.025, 0.02, 3.5, 8, null, 1);
    const a = Math.atan2(-clothDir.z, clothDir.x);
    const tex = TX.noboriTexture(text, colors);
    const mat = new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.95 });
    const geo = new THREE.PlaneGeometry(0.5, 1.9, 6, 10).translate(0.27, 0, 0);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, (colors.y || 0) + 2.4, z);
    mesh.rotation.y = a;
    mesh.castShadow = true;
    root.add(mesh);
    flags.push({ mesh, base: geo.attributes.position.array.slice(), phase: rand() * 6 });
    b.add(m.darkWood, new THREE.CylinderGeometry(0.012, 0.012, 0.56, 5), T(x + clothDir.x * 0.27, (colors.y || 0) + 3.36, z + clothDir.z * 0.27, 0, a, Math.PI / 2), null);
    circle(x, z, 0.12);
  }

  /** 町家一軒。ローカル座標：x=0..w が間口、z=0 が通りに面した面（+z が通り）、-z が奥。 */
  function house(P, w, D, o) {
    const h1 = o.h1, h2 = o.h2;
    box(b, m.found, 0, w, 0, 0.32, -0.44, 0.04, P, 0.9);
    box(b, m.planks, 0, w, 0.32, h1, -D, -0.4, P, 1.4);
    box(b, m.plaster, 0, w, h1, h2, -D, -0.15, P, 2.2);
    box(b, m.darkWood, 0, w, h1 - 0.28, h1, -0.44, 0.05, P, 1);
    box(b, m.darkWood, 0, w, h1, h1 + 0.1, -0.16, -0.1, P, 1);

    const nb = Math.max(2, Math.round(w / 1.85));
    const bw = w / nb;
    for (let j = 0; j <= nb; j++) {
      const x = Math.min(Math.max(j * bw, 0.08), w - 0.08);
      box(b, m.darkWood, x - 0.08, x + 0.08, 0.32, h1 - 0.28, -0.44, 0.02, P, 1);
    }
    const entry = o.entry ?? Math.floor(rand() * nb);
    const top = h1 - 0.28;
    for (let j = 0; j < nb; j++) {
      const xa = j * bw + 0.08, xb = (j + 1) * bw - 0.08, xc = (xa + xb) / 2;
      if (j === entry && o.shop) {
        plane(b, m.interiors[shopIndex % 2], xc, (0.32 + top) / 2, -0.395, xb - xa, top - 0.32, P);
        noren(P, xc, top - 0.42, 0.0, xb - xa - 0.12, o.noren, o.norenColor);
      } else if (j === entry) {
        box(b, m.darkWood, xa, xb, 0.32, top, -0.4, -0.34, P, 1);
        for (let x = xa + 0.1; x < xb - 0.05; x += 0.12) box(b, m.koshi, x - 0.012, x + 0.012, 1.0, top - 0.1, -0.34, -0.31, P, 1);
        plane(b, o.lit ? m.shojiLit : m.shojiDark, xc, (1.0 + top - 0.1) / 2, -0.335, xb - xa - 0.1, top - 1.1, P, { su: (xb - xa) / 1.2, sv: 1 });
      } else {
        plane(b, o.lit ? m.shojiLit : m.shojiDark, xc, (0.45 + top) / 2, -0.395, xb - xa, top - 0.45, P, { su: (xb - xa) / 1.2, sv: (top - 0.45) / 1.6 });
        for (let x = xa + 0.04; x < xb - 0.02; x += 0.075) box(b, m.koshi, x - 0.017, x + 0.017, 0.45, top, -0.14, -0.08, P, 1);
        box(b, m.koshi, xa, xb, 0.32, 0.45, -0.16, -0.06, P, 1);
      }
    }

    // 犬矢来（住まいのみ。入口と端の間は空ける）
    if (!o.shop) for (let j = 1; j < nb; j++) if (j !== entry) inuyarai(P, j * bw + 0.14, (j + 1) * bw - 0.14);

    // 庇（一階の小屋根）と垂木
    roof(b, mul(P, T(w / 2, h1 + 0.5, -0.2)), w + 0.04, 1.15, 0.42, { curve: 0.1 });
    for (let x = 0.12; x < w - 0.05; x += 0.32) box(b, m.darkWood, x - 0.025, x + 0.025, -0.03, 0.03, -0.55, 0.55, mul(P, T(0, h1 + 0.21, 0.37, 0.35, 0, 0)), null);
    // 室外機（庇の上）
    if (o.ac) {
      const ax = w - 0.75;
      box(b, m.acBody, ax - 0.4, ax + 0.4, h1 + 0.42, h1 + 0.98, 0.0, 0.3, P, null);
      plane(b, m.acFront, ax, h1 + 0.7, 0.301, 0.8, 0.56, P, { cast: false });
      box(b, m.wire, ax - 0.42, ax + 0.42, h1 + 0.36, h1 + 0.42, 0.02, 0.28, P, null);
      cyl(b, m.acBody, ax + 0.5, h1 + 0.6, -0.1, 0.03, 0.03, 1.6, 6, P, null);
    }

    // 二階の窓
    const nw = w > 5.6 ? 2 : 1;
    for (let k = 0; k < nw; k++) {
      const cx = (w * (k + 1)) / (nw + 1);
      const ww = Math.min(1.8, w / (nw + 0.7));
      const y0 = h1 + 0.72, y1 = Math.min(h2 - 0.3, y0 + 1.0);
      if (o.upper === 'mushiko') {
        plane(b, m.darkRecess, cx, (y0 + y1) / 2, -0.145, ww, y1 - y0, P);
        for (let x = cx - ww / 2 + 0.06; x < cx + ww / 2 - 0.03; x += 0.19) box(b, m.plaster, x - 0.05, x + 0.05, y0, y1, -0.15, -0.05, P, 1);
        box(b, m.plaster, cx - ww / 2 - 0.08, cx + ww / 2 + 0.08, y0 - 0.1, y0, -0.15, -0.03, P, 1);
        box(b, m.plaster, cx - ww / 2 - 0.08, cx + ww / 2 + 0.08, y1, y1 + 0.1, -0.15, -0.03, P, 1);
      } else {
        plane(b, o.lit2 ? m.shojiLit : m.shojiDark, cx, (y0 + y1) / 2, -0.145, ww, y1 - y0, P, { su: ww / 1.2, sv: 0.6 });
        for (let x = cx - ww / 2 + 0.05; x < cx + ww / 2; x += 0.1) box(b, m.koshi, x - 0.014, x + 0.014, y0, y1, -0.14, -0.1, P, 1);
        box(b, m.darkWood, cx - ww / 2 - 0.05, cx + ww / 2 + 0.05, y0 - 0.08, y0 + 0.02, -0.15, 0.12, P, 1);
        box(b, m.darkWood, cx - ww / 2 - 0.05, cx + ww / 2 + 0.05, y0 + 0.4, y0 + 0.46, 0.04, 0.12, P, 1);
        for (let x = cx - ww / 2; x <= cx + ww / 2 + 0.01; x += 0.15) box(b, m.darkWood, x - 0.015, x + 0.015, y0, y0 + 0.42, 0.06, 0.1, P, 1);
        if (rand() < 0.5) {
          const sh = R(0.45, 0.85);
          plane(b, m.sudare, cx, y1 + 0.05 - sh / 2, 0.14, ww + 0.1, sh, P, { su: (ww + 0.1) / 1.0, sv: sh / 1.0, cast: true });
          box(b, m.darkWood, cx - ww / 2 - 0.08, cx + ww / 2 + 0.08, y1 + 0.04, y1 + 0.08, 0.12, 0.16, P, null);
        }
      }
    }

    // 大屋根
    const zr = -(D + 0.15) / 2, slope = 0.5, ov = 0.72;
    const runF = ov - zr, runB = D + ov + zr;
    const yR = h2 + (-0.15 - zr) * slope + 0.22;
    roof(b, mul(P, T(w / 2, yR, zr)), w + 0.12, runF, runF * slope);
    roof(b, mul(P, T(w / 2, yR, zr, 0, Math.PI, 0)), w + 0.12, runB, runB * slope);
    box(b, m.ridge, -0.06, w + 0.06, yR - 0.08, yR + 0.24, zr - 0.2, zr + 0.2, P, 1);
    for (let x = 0.1; x < w; x += 0.3) box(b, m.darkWood, x - 0.03, x + 0.03, -0.035, 0.035, -0.5, 0.5, mul(P, T(0, yR - (0.28 - zr) * slope - 0.19, 0.28, Math.atan(slope), 0, 0)), null);
    for (const x of [-0.06, w + 0.06]) box(b, m.ridge, x - 0.09, x + 0.09, yR - 0.1, yR + 0.42, zr - 0.26, zr + 0.26, P, 1);
    gable(P, 0.12, -0.15, -D, zr, h2, yR - 0.12, m.plaster);
    gable(P, w, -0.15, -D, zr, h2, yR - 0.12, m.plaster);

    // 店先の飾りと小物
    const ex = (entry + 0.5) * bw;
    if (o.chochin) {
      const mat = lanternMat(o.chochin, o.chochinColor || '#c8321f', '#1a0d08');
      for (const dx of [-bw / 2 + 0.25, bw / 2 - 0.25]) {
        const p = toWorld(P, ex + dx, h1 - 0.42, 0.32);
        chochin(p.x, p.y, p.z, mat, { string: 0.5, light: dx > 0 });
      }
    }
    if (o.sugidama) {
      const p = toWorld(P, ex + bw / 2 - 0.1, h1 - 0.12, 0.45);
      b.add(m.cedarBall, new THREE.IcosahedronGeometry(0.34, 3), T(p.x, p.y, p.z), 0.4);
      cyl(b, m.wire, p.x, p.y + 0.3, p.z, 0.01, 0.01, 0.4, 4);
    }
    if (o.sign) {
      const sx = entry === 0 ? ex + bw / 2 + 0.3 : ex - bw / 2 - 0.3;
      sign(P, sx, 0.25, o.sign);
      const p = toWorld(P, sx, 0, 0.25);
      circle(p.x, p.z, 0.3);
    }
    if (o.nobori) {
      const p = toWorld(P, entry === nb - 1 ? ex - bw / 2 - 0.35 : ex + bw / 2 + 0.35, 0, 0.45);
      const along = toWorld(P, 1, 0, 0).sub(toWorld(P, 0, 0, 0));
      nobori(p.x, p.z, o.nobori, o.noboriColors || {}, entry === nb - 1 ? along.negate() : along);
    }
    if (o.bench) {
      const bx = entry === 0 ? bw + 0.3 : 0.3;
      box(b, m.feltRed, bx, bx + 1.6, 0.42, 0.47, 0.25, 0.85, P, 1);
      for (const dx of [0.08, 1.52]) for (const dz of [0.3, 0.8]) box(b, m.darkWood, bx + dx - 0.03, bx + dx + 0.03, 0, 0.42, dz - 0.03, dz + 0.03, P, 1);
      const pole = toWorld(P, bx + 0.8, 0, 1.05);
      cyl(b, m.bark, pole.x, 0, pole.z, 0.025, 0.025, 2.35, 6, null, 1);
      b.add(m.parasol, new THREE.CylinderGeometry(0.03, 1.25, 0.42, 28, 1, true), T(pole.x, 2.2, pole.z), null);
      const a = toWorld(P, bx, 0, 0.25), c = toWorld(P, bx + 1.6, 0, 0.9);
      rect(a.x, c.x, a.z, c.z);
      circle(pole.x, pole.z, 0.18);
    }
    for (const prop of o.props || []) {
      const p = toWorld(P, prop.x, 0, prop.z ?? 0.28);
      placeModel(prop.name, p.x, prop.y ?? 0, p.z, { ry: R(0, 6.28), scale: prop.scale ?? 1, node: prop.node, colliderR: prop.r ?? 0.28 });
    }
  }

  // 路地の両側に町家を並べる
  const SHOPS = [
    { shop: true, noren: '甘味', norenColor: '#7a1f2b', bench: true, chochin: '甘味', nobori: '甘味処', noboriColors: { bg: '#c22a2a' } },
    { shop: true, noren: 'そば', norenColor: '#1f3550', chochin: 'そば', sign: '手打ちそば', nobori: '手打蕎麦', noboriColors: { bg: '#1f3550' } },
    { shop: true, noren: '酒', norenColor: '#2a2a2a', sugidama: true, sign: '地酒' },
    { shop: true, noren: '茶', norenColor: '#3d5a3a', chochin: '茶房', chochinColor: '#efe6d4', sign: '日本茶', nobori: '抹茶', noboriColors: { bg: '#3d6a3a' } },
    { shop: true, noren: '湯', norenColor: '#1f3550', chochin: 'ゆ', sign: '銭湯' },
    { shop: true, noren: '古書', norenColor: '#4a3524', sign: '古書' },
  ];
  const residentialProps = () => {
    const opts = [
      [{ name: 'potted_plant_02', x: 0.5, scale: 1 }, { name: 'planter_pot_clay', x: 1.0, scale: 1.4 }],
      [{ name: 'wooden_bucket_01', x: 0.4, scale: 1 }, { name: 'wooden_bucket_01', x: 0.75, scale: 1 }, { name: 'wooden_bucket_02', x: 1.4, scale: 1 }],
      [{ name: 'wooden_lantern_01', x: 0.4, scale: 1.7 }, { name: 'potted_plant_04', x: 1.0, scale: 2.2 }],
      [{ name: 'fern_02', node: 'fern_02_b', x: 0.6, scale: 1, r: 0.35 }, { name: 'planter_pot_clay', x: 1.3, scale: 1.2 }],
      [{ name: 'potted_plant_04', x: 0.3, scale: 2.0 }, { name: 'potted_plant_02', x: 0.75, scale: 0.9 }, { name: 'planter_pot_clay', x: 1.15, scale: 1.1 }, { name: 'potted_plant_04', x: 1.45, scale: 1.6 }],
      [{ name: 'potted_plant_02', x: 0.45, scale: 1.1 }, { name: 'wooden_bucket_02', x: 1.15, scale: 0.9 }, { name: 'potted_plant_04', x: 1.55, scale: 1.8 }],
    ];
    return pick(opts);
  };

  let shopIndex = 0;
  function row(side, seedShift) {
    let z = STAIR_FRONT;
    let i = seedShift;
    while (z < 40) {
      let w = R(4.6, 7.0);
      if (40 - (z + w) < 3.5) w = 40 - z;
      const z0 = z, z1 = z + w;
      // 右側（x>0）は通りが -x 方向、左側は +x 方向
      const P = side > 0 ? T(FACADE_X, 0, z0, 0, -Math.PI / 2, 0) : T(-FACADE_X, 0, z1, 0, Math.PI / 2, 0);
      const isShop = i % 2 === 1 && shopIndex < SHOPS.length;
      const o = {
        h1: R(2.75, 3.0), h2: R(5.4, 6.2), upper: rand() < 0.55 ? 'mushiko' : 'lattice',
        lit: rand() < 0.6, lit2: rand() < 0.5, ac: rand() < 0.4,
        ...(isShop ? SHOPS[shopIndex++] : { props: residentialProps() }),
      };
      house(P, w, 8, o);
      z = z1;
      i++;
    }
  }
  row(1, 0);
  row(-1, 1);

  // 突き当たり（入口側）の家並み
  for (let x = -11; x < 11;) {
    const w = Math.min(R(5, 6.5), 11 - x);
    house(T(x + w, 0, 40.0, 0, Math.PI, 0), w, 8, { h1: 2.9, h2: R(5.6, 6.2), upper: 'mushiko', lit: rand() < 0.5 });
    x += w;
  }

  // ---------- 路地の地面・側溝 ----------
  const alleyLen = 40 - STAIR_FRONT;
  b.add(m.ground, new THREE.PlaneGeometry(FACADE_X * 2, alleyLen), T(0, 0, (40 + STAIR_FRONT) / 2, -Math.PI / 2, 0, 0), 2.4, { cast: false });
  for (const s of [-1, 1]) {
    for (let z = STAIR_FRONT; z < 40; z += 0.6) box(b, m.found, s * 2.18, s * 2.6, -0.02, 0.035, z + 0.02, z + 0.58, null, 0.7, { cast: false });
  }
  // 町全体の地面
  far.add(m.groundDark, new THREE.PlaneGeometry(900, 900), T(0, -0.02, 0, -Math.PI / 2, 0, 0), 3, { cast: false });

  // ---------- 自販機 ----------
  {
    const x = -2.6 + 0.42, z = 9.5;
    box(b, m.vendBody, x - 0.38, x + 0.38, 0, 1.83, z - 0.5, z + 0.5, null, 1);
    const vt = TX.vendingTexture();
    const vm = addGlow(new THREE.MeshStandardMaterial({ map: vt, emissive: 0xffffff, emissiveMap: vt, emissiveIntensity: 1.1, roughness: 0.3 }), 1.1);
    plane(b, vm, x + 0.385, 0.95, z, 0.92, 1.75, null, { ry: Math.PI / 2 });
    rect(x - 0.4, x + 0.42, z - 0.52, z + 0.52);
    lightAnchors.push({ pos: V3(x + 0.9, 1.2, z), color: 0xdfeeff, intensity: 4.5, distance: 7 });
    interactables.push({ id: 'vending', x, z, y: 1.2, r: 1.75, label: '飲み物を買う' });
  }

  // ---------- 電柱と電線 ----------
  const poles = [30.5, 14.5, -1.5].map((z) => V3(2.28, 0, z));
  const polePole = (p, lamp) => {
    cyl(b, m.concrete, p.x, 0, p.z, 0.17, 0.12, 9.6, 12, null, 1);
    const tiger = new THREE.MeshStandardMaterial({ map: TX.canvasTexture(64, 256, (ctx, w, h) => { ctx.fillStyle = '#f2c200'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#111'; for (let y = -64; y < h; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y + 40); ctx.lineTo(w, y + 64); ctx.lineTo(0, y + 24); ctx.fill(); } }), roughness: 0.7 });
    b.add(tiger, new THREE.CylinderGeometry(0.176, 0.176, 1.8, 12, 1, true), T(p.x, 1.1, p.z), null);
    for (const y of [8.9, 8.2]) {
      box(b, m.wire, p.x - 0.75, p.x + 0.75, y - 0.04, y + 0.04, p.z - 0.04, p.z + 0.04);
      for (const dx of [-0.65, 0, 0.65]) cyl(b, m.insulator, p.x + dx, y + 0.04, p.z, 0.035, 0.025, 0.12, 8);
    }
    if (lamp) {
      box(b, m.wire, p.x - 0.95, p.x, 5.3, 5.35, p.z - 0.02, p.z + 0.02);
      box(b, m.black, p.x - 1.1, p.x - 0.8, 5.12, 5.3, p.z - 0.12, p.z + 0.12);
      box(b, m.lampHead, p.x - 1.08, p.x - 0.82, 5.08, 5.12, p.z - 0.1, p.z + 0.1, null, null, { cast: false });
      lightAnchors.push({ pos: V3(p.x - 0.95, 4.9, p.z), color: 0xffd9a0, intensity: 9, distance: 14 });
    }
    circle(p.x, p.z, 0.22);
  };
  poles.forEach((p, i) => polePole(p, true));
  cyl(b, m.transformer, poles[1].x + 0.38, 6.6, poles[1].z, 0.26, 0.26, 0.9, 14);
  for (const y of [8.98, 8.28]) {
    for (const dx of [-0.65, 0, 0.65]) {
      const pts = [V3(2.28 + dx, y, 60), ...poles.map((p) => V3(p.x + dx, y, p.z)), V3(2.28 + dx, y + 1.2, -14)];
      for (let i = 0; i < pts.length - 1; i++) wire(pts[i], pts[i + 1], i === 0 ? 0.6 : 0.32);
    }
  }
  // 引込線（通りを横切る）
  for (const p of poles) {
    wire(V3(p.x - 0.65, 8.2, p.z), V3(-2.7, 5.6, p.z - 2.2), 0.25, 0.008);
    wire(V3(p.x + 0.65, 8.2, p.z), V3(2.75, 5.8, p.z + 1.8), 0.1, 0.008);
  }

  // ---------- 石段・石垣・境内の台地 ----------
  const Y = PLATFORM_Y;
  box(b, m.wallStone, -28, -1.8, 0, Y, -62, STAIR_BACK, null, 2.2);
  box(b, m.wallStone, 1.8, 28, 0, Y, -62, STAIR_BACK, null, 2.2);
  box(b, m.wallStone, -1.8, 1.8, 0, Y, -62, STAIR_BACK - 0.01, null, 2.2);
  const steps = 9, depth = (STAIR_BACK - STAIR_FRONT) / steps;
  for (let i = 0; i < steps; i++) {
    const zA = STAIR_FRONT + depth * i, zB = zA + depth;
    box(b, m.slab, -1.75, 1.75, 0, (Y / steps) * (i + 1), zA, zB, null, 1.2);
  }
  for (const s of [-1, 1]) {
    box(b, m.wallStone, s * 1.8, s * 2.4, 0, Y + 0.35, STAIR_BACK, STAIR_FRONT + 1.6, null, 1.6);
    box(b, m.wallStone, s * 1.8, s * 2.4, 0, 0.9, STAIR_FRONT + 1.6, STAIR_FRONT, null, 1.6);
  }
  b.add(m.gravel, new THREE.PlaneGeometry(25.6, 30.8), T(0, Y + 0.004, -31.4, -Math.PI / 2, 0, 0), 2.6, { cast: false });
  b.add(m.earth, new THREE.PlaneGeometry(56, 46), T(0, Y + 0.002, -39, -Math.PI / 2, 0, 0), 3, { cast: false });

  // 参道の敷石
  for (let z = -16.6; z > -36.3; z -= 0.95) box(b, m.slab, -0.9, 0.9, Y, Y + 0.05, z - 0.44, z + 0.44, null, 1.4, { cast: false });

  // 玉垣
  const fencePost = (x, z) => box(b, m.wallStone, x - 0.09, x + 0.09, Y, Y + 0.95, z - 0.09, z + 0.09, null, 0.8);
  for (let z = -16.4; z >= -46.8; z -= 1.3) { fencePost(-12.8, z); fencePost(12.8, z); }
  for (let x = -12.8; x <= 12.8; x += 1.3) fencePost(x, -46.8);
  for (let x = 2.6; x <= 12.8; x += 1.3) { fencePost(x, -16.3); fencePost(-x, -16.3); }
  for (const s of [-1, 1]) {
    box(b, m.wallStone, s * 12.72, s * 12.88, Y + 0.8, Y + 0.9, -46.8, -16.4, null, 1);
    box(b, m.wallStone, s * 2.6, s * 12.8, Y + 0.8, Y + 0.9, -16.38, -16.22, null, 1);
  }
  box(b, m.wallStone, -12.8, 12.8, Y + 0.8, Y + 0.9, -46.88, -46.72, null, 1);

  // ---------- 鳥居 ----------
  {
    const z = -17.9, top = Y + 4.75;
    for (const s of [-1, 1]) {
      cyl(b, m.vermilion, s * 2.0, Y, z, 0.2, 0.17, 4.75, 18, null, 1);
      cyl(b, m.black, s * 2.0, Y, z, 0.27, 0.25, 0.45, 18, null, 1);
      circle(s * 2.0, z, 0.32);
    }
    box(b, m.vermilion, -2.95, 2.95, top - 1.05, top - 0.8, z - 0.1, z + 0.1, null, 1);
    box(b, m.vermilion, -3.4, 3.4, top - 0.2, top + 0.02, z - 0.2, z + 0.2, null, 1);
    const kasagi = new THREE.BoxGeometry(7.6, 0.32, 0.6, 24, 1, 1);
    worldUV(kasagi, 1);
    const kp = kasagi.attributes.position;
    for (let i = 0; i < kp.count; i++) kp.setY(i, kp.getY(i) + 0.012 * kp.getX(i) * kp.getX(i));
    kasagi.computeVertexNormals();
    b.add(m.black, kasagi, T(0, top + 0.18, z));
    const gakuTex = TX.signTexture('夕暮神社', { bg: '#1b1410', fg: '#e2bf6a' });
    box(b, m.black, -0.32, 0.32, top - 0.82, top - 0.2, z - 0.07, z + 0.07, null, 1);
    plane(b, new THREE.MeshStandardMaterial({ map: gakuTex, roughness: 0.6 }), 0, top - 0.51, z + 0.075, 0.24, 0.58, null);
  }

  // ---------- 石灯籠 ----------
  function toro(x, z, light) {
    cyl(b, m.stoneLantern, x, Y, z, 0.42, 0.38, 0.22, 6, null, 0.7);
    cyl(b, m.stoneLantern, x, Y + 0.22, z, 0.14, 0.12, 0.85, 10, null, 0.7);
    cyl(b, m.stoneLantern, x, Y + 1.07, z, 0.24, 0.32, 0.16, 6, null, 0.7);
    box(b, m.stoneLantern, x - 0.2, x + 0.2, Y + 1.23, Y + 1.6, z - 0.2, z + 0.2, null, 0.7);
    for (const [dx, dz, ry] of [[0, 0.201, 0], [0, -0.201, Math.PI], [0.201, 0, Math.PI / 2], [-0.201, 0, -Math.PI / 2]]) {
      plane(b, m.toroWindow, x + dx, Y + 1.42, z + dz, 0.2, 0.2, null, { ry });
    }
    cyl(b, m.stoneLantern, x, Y + 1.6, z, 0.5, 0.08, 0.3, 6, null, 0.7);
    b.add(m.stoneLantern, new THREE.SphereGeometry(0.09, 10, 8), T(x, Y + 1.96, z), 0.5);
    circle(x, z, 0.5);
    if (light) lightAnchors.push({ pos: V3(x, Y + 1.42, z), color: 0xffa64d, intensity: 3.5, distance: 8 });
  }
  toro(-3.0, -20.6, true);
  toro(3.0, -20.6, true);
  toro(-3.0, -35.4, true);
  toro(3.0, -35.4, true);

  // ---------- 献灯の列 ----------
  {
    const postsZ = [];
    for (let z = -19.6; z >= -33.8; z -= 2.03) postsZ.push(z);
    for (const s of [-1, 1]) {
      const x = s * 1.85;
      postsZ.forEach((z) => {
        box(b, m.darkWood, x - 0.035, x + 0.035, Y, Y + 2.75, z - 0.035, z + 0.035, null, 1);
        circle(x, z, 0.14);
      });
      for (let i = 0; i < postsZ.length - 1; i++) {
        wire(V3(x, Y + 2.68, postsZ[i]), V3(x, Y + 2.68, postsZ[i + 1]), 0.08, 0.008);
        const zm = (postsZ[i] + postsZ[i + 1]) / 2;
        const red = i % 2 === 0;
        chochin(x, Y + 2.2, zm, red ? lanternMat('奉納', '#c8321f', '#1a0d08') : lanternMat('夕暮', '#efe7d6', '#9c1b14'), { scale: 0.85, string: 0.32, light: i % 2 === 0 });
      }
    }
  }

  // ---------- 社殿 ----------
  {
    const zc = -41.2;
    box(b, m.wallStone, -4.6, 4.6, Y, Y + 0.45, -44.9, -36.0, null, 1.4);
    rect(-4.6, 4.6, -44.9, -36.0);
    const fy = Y + 1.2; // 床の高さ
    for (const x of [-3.2, -1.6, 0, 1.6, 3.2]) for (const z of [-44.0, -41.7, -39.4]) cyl(b, m.hinoki, x, Y + 0.45, z, 0.11, 0.11, fy - Y - 0.45, 10, null, 1);
    box(b, m.hinoki, -3.9, 3.9, fy, fy + 0.14, -44.3, -38.3, null, 1.2);
    // 本体
    box(b, m.hinoki, -3.3, 3.3, fy + 0.14, fy + 2.55, -44.2, -40.6, null, 1.2);
    box(b, m.hinoki, -3.3, -3.1, fy + 0.14, fy + 2.55, -40.6, -39.4, null, 1.2);
    box(b, m.hinoki, 3.1, 3.3, fy + 0.14, fy + 2.55, -40.6, -39.4, null, 1.2);
    plane(b, m.shojiLit, 0, fy + 1.3, -40.58, 6.2, 2.3, null, { su: 5, sv: 1.4 });
    for (let x = -3.05; x <= 3.05; x += 0.09) box(b, m.koshi, x - 0.018, x + 0.018, fy + 0.2, fy + 2.4, -39.5, -39.44, null, 1);
    box(b, m.hinoki, -3.3, 3.3, fy + 0.14, fy + 0.3, -39.55, -39.35, null, 1);
    box(b, m.hinoki, -3.3, 3.3, fy + 2.35, fy + 2.6, -39.55, -39.35, null, 1);
    for (const x of [-3.2, 3.2, -1.1, 1.1]) cyl(b, m.hinoki, x, fy + 0.14, -39.4, 0.12, 0.12, 2.6, 12, null, 1);
    // 縁と高欄
    box(b, m.hinoki, -3.9, 3.9, fy + 2.15, fy + 2.4, -38.55, -38.3, null, 1);
    for (const x of [-3.75, 3.75]) cyl(b, m.hinoki, x, fy + 0.14, -38.42, 0.11, 0.11, 2.1, 12, null, 1);
    box(b, m.vermilion, -3.85, -1.25, fy + 0.72, fy + 0.8, -38.4, -38.3, null, 1);
    box(b, m.vermilion, 1.25, 3.85, fy + 0.72, fy + 0.8, -38.4, -38.3, null, 1);
    for (let x = -3.8; x <= 3.8; x += 0.65) if (Math.abs(x) > 1.2) box(b, m.vermilion, x - 0.03, x + 0.03, fy + 0.14, fy + 0.72, -38.38, -38.32, null, 1);
    // 木の階段
    for (let i = 0; i < 3; i++) box(b, m.hinoki, -1.2, 1.2, Y + 0.45, Y + 0.45 + 0.25 * (i + 1), -37.2 - 0.4 * i, -37.6 - 0.4 * i, null, 1);
    // 屋根（流造：前が長い）
    const ridgeY = fy + 4.45, ridgeZ = -42.0;
    roof(b, T(0, ridgeY, ridgeZ), 9.0, 6.2, 2.75, { curve: 0.45, lift: 0.25, mat: m.copper, under: m.hinoki });
    roof(b, T(0, ridgeY, ridgeZ, 0, Math.PI, 0), 9.0, 3.4, 1.9, { curve: 0.45, lift: 0.25, mat: m.copper, under: m.hinoki });
    box(b, m.copper, -4.5, 4.5, ridgeY - 0.1, ridgeY + 0.28, ridgeZ - 0.25, ridgeZ + 0.25, null, 1);
    for (const x of [-1.6, 0, 1.6]) {
      b.add(m.copper, new THREE.CylinderGeometry(0.12, 0.12, 1.0, 12), T(x, ridgeY + 0.42, ridgeZ, Math.PI / 2, 0, 0), 1);
      for (const dz of [-0.5, 0.5]) b.add(m.gold, new THREE.CylinderGeometry(0.125, 0.125, 0.06, 12), T(x, ridgeY + 0.42, ridgeZ + dz, Math.PI / 2, 0, 0));
    }
    for (const x of [-4.45, 4.45]) for (const s of [-1, 1]) {
      b.add(m.copper, new THREE.BoxGeometry(0.08, 1.9, 0.22), T(x, ridgeY + 0.35, ridgeZ, s * 0.55, 0, 0), 1);
    }
    // 賽銭箱
    box(b, m.hinoki, -0.8, 0.8, Y + 0.45, Y + 1.15, -36.95, -36.3, null, 1);
    for (let x = -0.72; x <= 0.72; x += 0.12) box(b, m.darkWood, x - 0.03, x + 0.03, Y + 1.15, Y + 1.2, -36.9, -36.35, null, 1);
    const hounou = new THREE.MeshStandardMaterial({ map: TX.canvasTexture(256, 96, (ctx, w, h) => { ctx.fillStyle = '#d9b98a'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#2a1608'; ctx.font = '700 64px "Hiragino Mincho ProN", "Yu Mincho", serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('奉　納', w / 2, h / 2 + 4); }), roughness: 0.9 });
    plane(b, hounou, 0, Y + 0.85, -36.295, 1.2, 0.45, null);
    // 本坪鈴と鈴緒
    const bell = V3(0, fy + 1.85, -37.6);
    b.add(m.gold, new THREE.SphereGeometry(0.19, 20, 14), T(bell.x, bell.y, bell.z));
    cyl(b, m.gold, bell.x, bell.y + 0.15, bell.z, 0.03, 0.03, 0.3, 6);
    const ropeMat = new THREE.MeshStandardMaterial({ map: TX.ropeTexture(), roughness: 0.9 });
    ropeMat.map.repeat.set(1, 10);
    b.add(ropeMat, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V3(0, bell.y - 0.18, bell.z), V3(0.05, bell.y - 1.0, bell.z + 0.2), V3(0.02, Y + 1.35, -36.75)), 12, 0.035, 8), null);
    // 注連縄と紙垂
    const straw = new THREE.MeshStandardMaterial({ map: TX.strawTexture(), roughness: 1 });
    straw.map.repeat.set(12, 1);
    b.add(straw, new THREE.TubeGeometry(catenary(V3(-3.0, fy + 2.0, -38.2), V3(3.0, fy + 2.0, -38.2), 0.22), 30, 0.09, 10), null);
    const shide = TX.canvasTexture(64, 128, (ctx, w, h) => {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(44, 0); ctx.lineTo(44, 30); ctx.lineTo(10, 30); ctx.lineTo(10, 62); ctx.lineTo(54, 62); ctx.lineTo(54, 94); ctx.lineTo(20, 94); ctx.lineTo(20, 128); ctx.lineTo(4, 128); ctx.lineTo(4, 80); ctx.lineTo(38, 80); ctx.lineTo(38, 76); ctx.lineTo(0, 76); ctx.lineTo(0, 16); ctx.lineTo(20, 16); ctx.closePath(); ctx.fill();
    });
    const shideMat = new THREE.MeshStandardMaterial({ map: shide, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 });
    for (const x of [-2.0, -0.7, 0.7, 2.0]) {
      const t = (x + 3) / 6;
      plane(b, shideMat, x, fy + 2.0 - 0.22 * 4 * t * (1 - t) - 0.32, -38.1, 0.16, 0.42, null);
    }
    interactables.push({ id: 'sanpai', x: 0, z: -36.6, y: Y + 1.3, r: 1.9, label: 'お参りする', bell });
    lightAnchors.push({ pos: V3(0, fy + 1.4, -38.6), color: 0xffb066, intensity: 4, distance: 9 });
  }

  // 狛猫
  for (const s of [-1, 1]) {
    const x = s * 2.7, z = -33.6;
    box(b, m.wallStone, x - 0.4, x + 0.4, Y, Y + 0.9, z - 0.4, z + 0.4, null, 1);
    box(b, m.wallStone, x - 0.48, x + 0.48, Y, Y + 0.15, z - 0.48, z + 0.48, null, 1);
    placeModel('concrete_cat_statue', x, Y + 0.9, z, { ry: -s * 0.45, scale: 2.6 });
    circle(x, z, 0.6);
    interactables.push({ id: 'cat', x, z, y: Y + 1.3, r: 1.5, label: '石の猫を眺める' });
  }

  // ---------- 手水舎 ----------
  {
    const x = 6.4, z = -24.5;
    box(b, m.wallStone, x - 1.15, x + 1.15, Y, Y + 0.12, z - 0.75, z + 0.75, null, 1);
    box(b, m.slab, x - 0.8, x + 0.8, Y + 0.12, Y + 0.35, z - 0.38, z + 0.38, null, 1);
    for (const [x0, x1, z0, z1] of [[-0.8, 0.8, -0.38, -0.3], [-0.8, 0.8, 0.3, 0.38], [-0.8, -0.72, -0.38, 0.38], [0.72, 0.8, -0.38, 0.38]]) {
      box(b, m.slab, x + x0, x + x1, Y + 0.35, Y + 0.85, z + z0, z + z1, null, 1);
    }
    box(b, m.slab, x - 0.72, x + 0.72, Y + 0.35, Y + 0.45, z - 0.3, z + 0.3, null, 1);
    b.add(m.water, new THREE.PlaneGeometry(1.44, 0.6), T(x, Y + 0.78, z, -Math.PI / 2, 0, 0), null, { cast: false });
    for (const dz of [-0.15, 0.0, 0.15]) {
      b.add(m.hinoki, new THREE.CylinderGeometry(0.012, 0.012, 0.6, 6), T(x - 0.1, Y + 0.89, z + dz, 0, 0, Math.PI / 2 - 0.15), null);
      b.add(m.hinoki, new THREE.CylinderGeometry(0.05, 0.045, 0.08, 12), T(x + 0.22, Y + 0.92, z + dz), null);
    }
    for (const dx of [-1.0, 1.0]) for (const dz of [-0.65, 0.65]) cyl(b, m.hinoki, x + dx, Y + 0.12, z + dz, 0.08, 0.08, 2.6, 10, null, 1);
    box(b, m.hinoki, x - 1.1, x + 1.1, Y + 2.6, Y + 2.75, z - 0.72, z + 0.72, null, 1);
    roof(b, T(x, Y + 3.55, z), 2.9, 1.3, 0.75, { curve: 0.35, lift: 0.1, mat: m.copper, under: m.hinoki });
    roof(b, T(x, Y + 3.55, z, 0, Math.PI, 0), 2.9, 1.3, 0.75, { curve: 0.35, lift: 0.1, mat: m.copper, under: m.hinoki });
    box(b, m.copper, x - 1.45, x + 1.45, Y + 3.5, Y + 3.68, z - 0.1, z + 0.1, null, 1);
    // 竹の筧と水の筋
    const bambooMat = new THREE.MeshStandardMaterial({ map: TX.bambooStalkTexture(), roughness: 0.6 });
    b.add(bambooMat, new THREE.CylinderGeometry(0.035, 0.035, 0.9, 10), T(x + 0.55, Y + 1.15, z, 0, 0, Math.PI / 2 - 0.25), null);
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.25, 6), new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.45, roughness: 0.05 }));
    stream.position.set(x + 0.12, Y + 0.92, z);
    root.add(stream);
    rect(x - 1.15, x + 1.15, z - 0.8, z + 0.8);
    interactables.push({ id: 'temizu', x, z, y: Y + 1.0, r: 2.1, label: '手水で清める' });
    trickle = { x, z };
  }

  // ---------- おみくじ・結び所・絵馬掛け ----------
  {
    const x = -5.8, z = -31.6;
    for (const dx of [-0.3, 0.3]) for (const dz of [-0.25, 0.25]) box(b, m.darkWood, x + dx - 0.03, x + dx + 0.03, Y, Y + 0.85, z + dz - 0.03, z + dz + 0.03, null, 1);
    box(b, m.hinoki, x - 0.38, x + 0.38, Y + 0.85, Y + 1.3, z - 0.32, z + 0.32, null, 1);
    cyl(b, m.hinoki, x, Y + 1.3, z, 0.11, 0.11, 0.28, 6, null, 1);
    const kujiSign = new THREE.MeshStandardMaterial({ map: TX.signTexture('おみくじ', { bg: '#b3202a', fg: '#fff8e8' }), roughness: 0.8 });
    box(b, m.darkWood, x + 0.38, x + 0.42, Y + 0.85, Y + 2.25, z - 0.06, z + 0.06, null, 1);
    plane(b, kujiSign, x + 0.425, Y + 1.85, z, 0.22, 0.86, null, { ry: Math.PI / 2 });
    rect(x - 0.45, x + 0.45, z - 0.38, z + 0.38);
    interactables.push({ id: 'omikuji', x, z, y: Y + 1.2, r: 1.5, label: 'おみくじを引く' });

    // 結び所
    const zm = -28.8;
    for (const dz of [-1.1, 1.1]) { box(b, m.darkWood, x - 0.05, x + 0.05, Y, Y + 1.7, zm + dz - 0.05, zm + dz + 0.05, null, 1); circle(x, zm + dz, 0.12); }
    const knots = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.08, 0.035), m.paper, 90);
    let k = 0;
    for (const y of [Y + 0.9, Y + 1.2, Y + 1.5]) {
      wire(V3(x, y, zm - 1.1), V3(x, y, zm + 1.1), 0.04, 0.006, m.paper);
      for (let i = 0; i < 30 && k < 90; i++, k++) {
        const t = rand();
        const zz = zm - 1.05 + 2.1 * t;
        const sag = 0.04 * 4 * t * (1 - t) * 2;
        knots.setMatrixAt(k, T(x + R(-0.02, 0.02), y - sag, zz, R(-0.3, 0.3), R(0, 3), R(-0.3, 0.3)));
      }
    }
    knots.castShadow = true;
    root.add(knots);

    // 絵馬掛け
    const xe = -6.6, ze = -25.4;
    for (const dz of [-1.2, 1.2]) box(b, m.darkWood, xe - 0.06, xe + 0.06, Y, Y + 2.1, ze + dz - 0.06, ze + dz + 0.06, null, 1);
    for (const y of [Y + 1.0, Y + 1.45]) box(b, m.darkWood, xe - 0.03, xe + 0.03, y - 0.03, y + 0.03, ze - 1.25, ze + 1.25, null, 1);
    roof(b, T(xe, Y + 2.45, ze, 0, Math.PI / 2, 0), 2.9, 0.55, 0.3, { curve: 0.3, mat: m.copper, under: m.hinoki });
    roof(b, T(xe, Y + 2.45, ze, 0, -Math.PI / 2, 0), 2.9, 0.55, 0.3, { curve: 0.3, mat: m.copper, under: m.hinoki });
    const emaShape = new THREE.Shape();
    emaShape.moveTo(-0.09, -0.06); emaShape.lineTo(0.09, -0.06); emaShape.lineTo(0.09, 0.03); emaShape.lineTo(0, 0.07); emaShape.lineTo(-0.09, 0.03); emaShape.closePath();
    const emaGeo = new THREE.ExtrudeGeometry(emaShape, { depth: 0.01, bevelEnabled: false });
    const uvE = emaGeo.attributes.uv, pE = emaGeo.attributes.position;
    for (let i = 0; i < uvE.count; i++) uvE.setXY(i, (pE.getX(i) + 0.09) / 0.18, (pE.getY(i) + 0.06) / 0.13);
    const emas = new THREE.InstancedMesh(emaGeo, new THREE.MeshStandardMaterial({ map: TX.emaTexture(), roughness: 0.85 }), 44);
    for (let i = 0; i < 44; i++) {
      const row = i < 22 ? 0 : 1;
      emas.setMatrixAt(i, T(xe + 0.05 + R(0, 0.03), Y + 0.93 + row * 0.45 + R(-0.02, 0.02), ze - 1.1 + (i % 22) * 0.105, R(-0.08, 0.08), Math.PI / 2 + R(-0.25, 0.25), R(-0.1, 0.1)));
    }
    emas.castShadow = true;
    root.add(emas);
    rect(xe - 0.2, xe + 0.2, ze - 1.3, ze + 1.3);
    interactables.push({ id: 'ema', x: xe, z: ze, y: Y + 1.3, r: 1.6, label: '絵馬を読む' });
  }

  // 岩・羊歯
  const rocks = ['rock_moss_set_01_rock01', 'rock_moss_set_01_rock03', 'rock_moss_set_01_rock05', 'rock_moss_set_01_rock04'];
  [[8.5, -27.5, 0.45], [9.8, -26.0, 0.32], [-9.6, -36.5, 0.5], [9.5, -44.0, 0.42], [-10.5, -19.5, 0.36]].forEach(([x, z, s], i) => {
    placeModel('rock_moss_set_01', x, Y - 0.05, z, { node: rocks[i % rocks.length], scale: s, ry: R(0, 6.28), colliderR: 1.6 * s });
  });
  for (let i = 0; i < 26; i++) {
    const s = rand() < 0.5 ? -1 : 1;
    const x = s * R(10.8, 12.4), z = R(-45.5, -17.5);
    placeModel('fern_02', x, Y, z, { node: pick(['fern_02_a', 'fern_02_b', 'fern_02_c', 'fern_02_d']), scale: R(0.9, 1.4), ry: R(0, 6.28) });
  }
  for (const [x, z] of [[-4.6, -36.8], [4.6, -36.8], [-4.8, -44.0], [4.8, -44.0]]) placeModel('fern_02', x, Y, z, { node: 'fern_02_b', scale: 1.1, ry: R(0, 6) });
  placeModel('wooden_bucket_02', 5.2, Y, -23.3, { scale: 1, colliderR: 0.35 });

  // ---------- 紅葉 ----------
  const leafTex = TX.mapleLeafTexture();
  const leafMat = new THREE.MeshStandardMaterial({ map: leafTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75 });
  injectWind(leafMat, windUniform, 'leaf');
  const leafGeo = new THREE.PlaneGeometry(0.2, 0.2);
  const leafColors = [0xc81e12, 0xd8380f, 0xe0560e, 0xb3140f, 0xe8821a, 0xd4a019, 0x9e1a10].map((c) => new THREE.Color(c));
  const treeTips = [];
  function maple(x, z, s) {
    const tips = [];
    const grow = (start, dir, len, r, depth) => {
      const end = start.clone().addScaledVector(dir, len);
      const mid = start.clone().lerp(end, 0.5).add(V3(R(-0.12, 0.12) * len, 0, R(-0.12, 0.12) * len));
      b.add(m.bark, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(start, mid, end), 5, r, 7, false), null, 0.8);
      b.add(m.bark, new THREE.SphereGeometry(r, 7, 5), T(end.x, end.y, end.z), 0.8);
      if (depth === 0) { tips.push(end); return; }
      const n = depth >= 2 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + R(-0.5, 0.5);
        const nd = dir.clone().add(V3(Math.cos(a) * R(0.6, 1.1), R(0.15, 0.5), Math.sin(a) * R(0.6, 1.1))).normalize();
        grow(end, nd, len * R(0.62, 0.8), r * 0.6, depth - 1);
      }
      if (depth === 1) tips.push(end);
    };
    grow(V3(x, Y - 0.1, z), V3(R(-0.15, 0.15), 1, R(-0.15, 0.15)).normalize(), 1.9 * s, 0.17 * s, 3);
    treeTips.push(...tips.map((t) => ({ t, s })));
    circle(x, z, 0.4);
  }
  [[-8.6, -21.8, 1.15], [8.9, -33.4, 1.0], [-9.4, -41.5, 1.25], [7.6, -45.2, 0.95]].forEach(([x, z, s]) => maple(x, z, s));
  const perTip = tier.low ? 80 : 150;
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, treeTips.length * perTip);
  {
    let i = 0;
    for (const { t, s } of treeTips) {
      for (let k = 0; k < perTip; k++) {
        const r = Math.cbrt(rand()) * 1.15 * s;
        const th = rand() * Math.PI * 2, ph = Math.acos(R(-1, 1));
        leaves.setMatrixAt(i, T(t.x + r * Math.sin(ph) * Math.cos(th), t.y + r * Math.cos(ph) * 0.6 + 0.15, t.z + r * Math.sin(ph) * Math.sin(th), R(0, 6.28), R(0, 6.28), R(0, 6.28), R(0.8, 1.25)));
        leaves.setColorAt(i, pick(leafColors));
        i++;
      }
    }
    leaves.castShadow = true;
    leaves.receiveShadow = true;
    root.add(leaves);
  }
  // 地面に落ちた葉
  const groundLeaves = new THREE.InstancedMesh(leafGeo, new THREE.MeshStandardMaterial({ map: leafTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }), 420);
  for (let i = 0; i < 420; i++) {
    const tr = treeTips[Math.floor(rand() * treeTips.length)].t;
    const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * 3.2;
    groundLeaves.setMatrixAt(i, T(tr.x + Math.cos(a) * d, Y + 0.012 + rand() * 0.01, tr.z + Math.sin(a) * d, -Math.PI / 2, 0, R(0, 6.28), R(0.8, 1.2)));
    groundLeaves.setColorAt(i, pick(leafColors).clone().multiplyScalar(0.75));
  }
  groundLeaves.receiveShadow = true;
  root.add(groundLeaves);
  // 舞い落ちる葉
  const FALL = tier.low ? 50 : 110;
  const falling = new THREE.InstancedMesh(leafGeo, new THREE.MeshStandardMaterial({ map: leafTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75 }), FALL);
  const fallState = [];
  const spawnLeaf = (st, initial) => {
    const tr = treeTips[Math.floor(Math.random() * treeTips.length)].t;
    st.p = V3(tr.x + R(-1, 1), initial ? R(Y, tr.y) : tr.y, tr.z + R(-1, 1));
    st.v = V3(R(-0.2, 0.2), -R(0.35, 0.6), R(-0.2, 0.2));
    st.r = V3(R(0, 6), R(0, 6), R(0, 6));
    st.w = V3(R(-2, 2), R(-2, 2), R(-2, 2));
    st.ph = Math.random() * 6;
  };
  for (let i = 0; i < FALL; i++) { const st = {}; spawnLeaf(st, true); fallState.push(st); falling.setColorAt(i, pick(leafColors)); }
  falling.frustumCulled = false;
  root.add(falling);

  // ---------- 竹林 ----------
  {
    const stalkTex = TX.bambooStalkTexture();
    stalkTex.repeat.set(1, 6);
    const stalkMat = new THREE.MeshStandardMaterial({ map: stalkTex, color: 0xb4bca0, roughness: 0.55 });
    injectWind(stalkMat, windUniform, 'stalk');
    const stalkGeo = new THREE.CylinderGeometry(1, 1, 1, 8, 4, true).translate(0, 0.5, 0);
    const spots = [];
    const N = tier.low ? 220 : 420;
    while (spots.length < N) {
      const x = R(-27.5, 27.5), z = R(-61, -14);
      const inside = Math.abs(x) < 13.4 && z > -47.4;
      const front = z > -17.0;
      if (inside || front) continue;
      spots.push([x, z]);
    }
    const stalks = new THREE.InstancedMesh(stalkGeo, stalkMat, N);
    const bambooLeafMat = new THREE.MeshStandardMaterial({ map: TX.bambooLeafTexture(), color: 0xa8b494, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8 });
    injectWind(bambooLeafMat, windUniform, 'leaf');
    const cross = mergeGeometries([new THREE.PlaneGeometry(1.8, 1.8), new THREE.PlaneGeometry(1.8, 1.8).rotateY(Math.PI / 2)]);
    const PER = 7;
    const bLeaves = new THREE.InstancedMesh(cross, bambooLeafMat, N * PER);
    spots.forEach(([x, z], i) => {
      const h = R(9, 15), r = R(0.045, 0.085);
      stalks.setMatrixAt(i, T(x, Y - 0.05, z, R(-0.04, 0.04), 0, R(-0.04, 0.04), r, h, r));
      for (let k = 0; k < PER; k++) {
        const y = Y + h * R(0.55, 1.0);
        bLeaves.setMatrixAt(i * PER + k, T(x + R(-0.7, 0.7), y, z + R(-0.7, 0.7), R(-0.4, 0.4), R(0, 3.14), R(-0.4, 0.4), R(0.7, 1.3)));
      }
    });
    // 低い夕日では竹林の影が境内を覆ってしまうため、影は落とさない
    stalks.castShadow = bLeaves.castShadow = false;
    stalks.receiveShadow = bLeaves.receiveShadow = true;
    root.add(stalks, bLeaves);
  }

  // ---------- 遠景の町並み ----------
  for (let gx = -80; gx <= 80; gx += 9) {
    for (let gz = -20; gz <= 110; gz += 9) {
      const x = gx + R(-1.5, 1.5), z = gz + R(-1.5, 1.5);
      if (Math.abs(x) < 15 && z > -16 && z < 50) continue;
      if (Math.abs(x) < 32 && z < -10) continue;
      if (rand() < 0.12) continue;
      const w = R(5.5, 8), d = R(5.5, 8), h = R(3.6, 6.5);
      const ry = rand() < 0.5 ? 0 : Math.PI / 2;
      const P = T(x, 0, z, 0, ry, 0);
      box(far, rand() < 0.5 ? m.plasterFar : m.planks, -w / 2, w / 2, 0, h, -d / 2, d / 2, P, 2.4, { cast: false });
      const run = d / 2 + 0.5;
      roof(far, mul(P, T(0, h + run * 0.48, 0)), w + 0.6, run, run * 0.48, { under: null });
      roof(far, mul(P, T(0, h + run * 0.48, 0, 0, Math.PI, 0)), w + 0.6, run, run * 0.48, { under: null });
    }
  }
  // ---------- 境内ののぼり ----------
  for (const [i, z] of [-23.2, -27.4, -31.6].entries()) {
    for (const sx of [-1, 1]) {
      const red = (i + (sx > 0 ? 1 : 0)) % 2 === 0;
      nobori(sx * 4.3, z, red ? '夕暮神社' : '奉納', red ? { bg: '#c0262c', y: Y } : { bg: '#f1ece0', fg: '#b3202a', band: '#c0262c', y: Y }, V3(0, 0, -1));
    }
  }

  // ---------- 丸ポスト ----------
  {
    const x = 2.0, z = 21.2;
    box(b, m.black, x - 0.2, x + 0.2, 0, 0.1, z - 0.2, z + 0.2, null, null);
    cyl(b, m.postRed, x, 0.1, z, 0.19, 0.19, 1.0, 24, null, null);
    b.add(m.postRed, new THREE.SphereGeometry(0.19, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), T(x, 1.1, z), null);
    b.add(m.postRed, new THREE.TorusGeometry(0.19, 0.02, 6, 24), T(x, 1.1, z, Math.PI / 2, 0, 0), null);
    box(b, m.black, x - 0.19, x - 0.16, 0.88, 0.94, z - 0.1, z + 0.1, null, null);
    const plate = new THREE.MeshStandardMaterial({ map: TX.canvasTexture(64, 64, (ctx, w, h) => { ctx.fillStyle = '#f4f1ea'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#c8151b'; ctx.font = '700 46px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('〒', w / 2, h / 2 + 2); }), roughness: 0.5 });
    plane(b, plate, x - 0.192, 0.62, z, 0.13, 0.13, null, { ry: -Math.PI / 2 });
    circle(x, z, 0.3);
  }

  // ---------- ご神木 ----------
  {
    const x = 10.2, z = -40.2;
    const trunk = new THREE.CatmullRomCurve3([V3(x, Y - 0.2, z), V3(x + 0.2, Y + 2.5, z - 0.1), V3(x - 0.1, Y + 5.5, z + 0.2), V3(x + 0.1, Y + 8.0, z)]);
    b.add(m.bark, new THREE.TubeGeometry(trunk, 12, 0.62, 14, false), null, 1.2);
    b.add(m.bark, new THREE.CylinderGeometry(0.62, 1.0, 1.2, 14), T(x, Y + 0.4, z), 1.2);
    const tips = [];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + R(-0.3, 0.3);
      const start = trunk.getPoint(R(0.55, 0.95));
      const end = start.clone().add(V3(Math.cos(a) * R(2.2, 3.4), R(1.2, 2.6), Math.sin(a) * R(2.2, 3.4)));
      b.add(m.bark, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(start, start.clone().lerp(end, 0.5).add(V3(0, 0.6, 0)), end), 6, R(0.12, 0.22), 7), null, 1);
      tips.push(end);
    }
    tips.push(trunk.getPoint(1).add(V3(0, 1.2, 0)));
    const evTex = TX.evergreenTexture();
    const evMat = new THREE.MeshStandardMaterial({ map: evTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8 });
    injectWind(evMat, windUniform, 'leaf');
    const per = tier.low ? 70 : 140;
    const canopy = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.9, 0.9), evMat, tips.length * per);
    const shade = [0x3f5a2a, 0x4c6a30, 0x35502a, 0x56743a].map((c) => new THREE.Color(c));
    let k = 0;
    for (const t of tips) for (let i = 0; i < per; i++) {
      const r = Math.cbrt(rand()) * 2.1, th = rand() * 6.28, ph = Math.acos(R(-1, 1));
      canopy.setMatrixAt(k, T(t.x + r * Math.sin(ph) * Math.cos(th), t.y + r * Math.cos(ph) * 0.6, t.z + r * Math.sin(ph) * Math.sin(th), R(0, 6), R(0, 6), R(0, 6), R(0.8, 1.3)));
      canopy.setColorAt(k++, pick(shade));
    }
    canopy.castShadow = canopy.receiveShadow = true;
    root.add(canopy);
    // 注連縄と紙垂、木の柵
    const straw = new THREE.MeshStandardMaterial({ map: TX.strawTexture(), roughness: 1 });
    straw.map.repeat.set(10, 1);
    b.add(straw, new THREE.TorusGeometry(0.72, 0.075, 8, 32), T(x + 0.12, Y + 2.3, z, Math.PI / 2, 0, 0), null);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      plane(b, m.paper, x + 0.12 + Math.cos(a) * 0.76, Y + 2.05, z + Math.sin(a) * 0.76, 0.08, 0.32, null, { ry: -a + Math.PI / 2 });
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      box(b, m.darkWood, x + Math.cos(a) * 1.5 - 0.04, x + Math.cos(a) * 1.5 + 0.04, Y, Y + 0.7, z + Math.sin(a) * 1.5 - 0.04, z + Math.sin(a) * 1.5 + 0.04, null, 1);
    }
    circle(x, z, 1.6);
  }

  // ---------- 路地の落ち葉 ----------
  {
    const n = 140;
    const fallen = new THREE.InstancedMesh(leafGeo, new THREE.MeshStandardMaterial({ map: leafTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }), n);
    for (let i = 0; i < n; i++) {
      const edge = rand() < 0.6;
      const x = edge ? (rand() < 0.5 ? -1 : 1) * R(1.7, 2.15) : R(-1.8, 1.8);
      fallen.setMatrixAt(i, T(x, 0.012, R(-12.2, 6) + (rand() < 0.3 ? R(0, 20) : 0), -Math.PI / 2, 0, R(0, 6.28), R(0.8, 1.2)));
      fallen.setColorAt(i, pick(leafColors).clone().multiplyScalar(0.7));
    }
    fallen.receiveShadow = true;
    root.add(fallen);
  }

  // ---------- 夕空のカラス ----------
  const crows = [];
  {
    const wingGeo = new THREE.BufferGeometry();
    wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.12, 0, 0, 0.14, 0.62, 0, -0.02], 3));
    wingGeo.computeVertexNormals();
    const crowMat = new THREE.MeshBasicMaterial({ color: 0x141012, side: THREE.DoubleSide });
    for (let i = 0; i < 7; i++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.28, 3, 6).rotateX(Math.PI / 2), crowMat);
      const l = new THREE.Mesh(wingGeo, crowMat), r = new THREE.Mesh(wingGeo, crowMat);
      r.scale.x = -1;
      g.add(body, l, r);
      g.userData = { l, r, a: rand() * 6.28, sp: R(0.05, 0.09), rad: R(30, 55), h: R(26, 42), cx: R(-15, 15), cz: R(-40, 0), ph: rand() * 6 };
      g.scale.setScalar(1.8);
      root.add(g);
      crows.push(g);
    }
  }

  // ---------- 光の中の塵 ----------
  const DUST = tier.low ? 220 : 520;
  const dustPos = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST * 3; i++) dustPos[i] = R(-9, 9);
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    color: 0xffd6a0, size: 0.03, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending,
    map: TX.canvasTexture(32, 32, (ctx, w, h) => { const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }),
  }));
  dust.frustumCulled = false;
  root.add(dust);

  b.build(root);
  far.build(root);

  // ---------- 歩ける範囲と高さ ----------
  const walkRects = [
    { x0: -2.45, x1: 2.45, z0: -12.5, z1: 39.6 },
    { x0: -1.72, x1: 1.72, z0: -16.75, z1: -11.8 },
    { x0: -12.55, x1: 12.55, z0: -46.55, z1: -16.15 },
  ];
  const ground = (x, z) => {
    if (z >= STAIR_FRONT) return 0;
    if (z <= STAIR_BACK) return Y;
    return (Y * (STAIR_FRONT - z)) / (STAIR_FRONT - STAIR_BACK);
  };
  const surface = (x, z) => (z < STAIR_BACK - 0.4 && Math.abs(x) > 0.95 ? 'gravel' : 'stone');

  // ---------- 毎フレームの更新 ----------
  const dummy = new THREE.Object3D();
  function update(t, dt, cam) {
    windUniform.value = t;
    for (const f of flags) {
      const pos = f.mesh.geometry.attributes.position;
      const arr = pos.array, base = f.base;
      for (let i = 0; i < pos.count; i++) {
        const bx = base[i * 3], by = base[i * 3 + 1];
        const k = bx / 0.52;
        arr[i * 3 + 2] = base[i * 3 + 2] + (Math.sin(t * 2.4 - bx * 6 + by * 1.5 + f.phase) * 0.07 + Math.sin(t * 4.1 + by * 3 + f.phase) * 0.02) * k;
      }
      pos.needsUpdate = true;
    }
    for (const c of crows) {
      const u = c.userData;
      u.a += u.sp * dt;
      const x = u.cx + Math.cos(u.a) * u.rad, z = u.cz + Math.sin(u.a) * u.rad;
      c.position.set(x, u.h + Math.sin(u.a * 3 + u.ph) * 2, z);
      c.rotation.y = -u.a;
      const flap = Math.sin(t * 7 + u.ph);
      const glide = Math.sin(t * 0.6 + u.ph) > 0.3 ? 0.15 : 1;
      u.l.rotation.z = flap * 0.6 * glide;
      u.r.rotation.z = -flap * 0.6 * glide;
    }
    if (cam) {
      const a = dustGeo.attributes.position.array;
      for (let i = 0; i < DUST; i++) {
        let x = a[i * 3] + Math.sin(t * 0.3 + i) * 0.04 * dt, y = a[i * 3 + 1] + (Math.sin(t * 0.2 + i * 1.3) * 0.05 - 0.01) * dt, z = a[i * 3 + 2] + Math.cos(t * 0.25 + i) * 0.04 * dt;
        // カメラの周り 18m の箱に巻き戻す
        x = cam.x + ((((x - cam.x) + 9) % 18) + 18) % 18 - 9;
        y = cam.y + ((((y - cam.y) + 4) % 8) + 8) % 8 - 4;
        z = cam.z + ((((z - cam.z) + 9) % 18) + 18) % 18 - 9;
        a[i * 3] = x; a[i * 3 + 1] = y; a[i * 3 + 2] = z;
      }
      dustGeo.attributes.position.needsUpdate = true;
    }
    for (const n of norens) {
      const pos = n.mesh.geometry.attributes.position;
      const arr = pos.array, base = n.base;
      for (let i = 0; i < pos.count; i++) {
        const bx = base[i * 3], by = base[i * 3 + 1];
        const k = (0.425 - by) / 0.85;
        arr[i * 3 + 2] = base[i * 3 + 2] + Math.sin(t * 1.6 + bx * 2.5 + n.phase) * 0.045 * k * k + Math.sin(t * 3.1 + n.phase) * 0.015 * k;
      }
      pos.needsUpdate = true;
    }
    for (let i = 0; i < FALL; i++) {
      const st = fallState[i];
      st.p.addScaledVector(st.v, dt);
      st.p.x += Math.sin(t * 1.3 + st.ph) * 0.35 * dt;
      st.p.z += Math.cos(t * 1.1 + st.ph) * 0.25 * dt;
      st.r.addScaledVector(st.w, dt);
      if (st.p.y < Y + 0.02) spawnLeaf(st, false);
      dummy.position.copy(st.p);
      dummy.rotation.set(st.r.x, st.r.y, st.r.z);
      dummy.updateMatrix();
      falling.setMatrixAt(i, dummy.matrix);
    }
    falling.instanceMatrix.needsUpdate = true;
  }

  function setNight(k) {
    for (const g of glow) g.mat.emissiveIntensity = g.base * (1 + 0.7 * k);
    for (const c of crows) c.visible = k < 0.6;
    dust.material.opacity = 0.5 - 0.3 * k;
  }

  return { walkRects, circles, boxes, ground, surface, interactables, lightAnchors, update, setNight, trickle, windUniform };
}

/** 竹や葉を風で揺らす（インスタンスの位置で位相をずらす）。 */
function injectWind(material, uniform, kind) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWind = uniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWind;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
  vec3 ip = instanceMatrix[3].xyz;
  float sx = length(instanceMatrix[0].xyz);
  float ph = uWind * 1.1 + ip.x * 0.37 + ip.z * 0.29;
  ${kind === 'stalk'
    ? 'float k = position.y * position.y; transformed.x += (sin(ph) * 0.18 + sin(ph * 2.3) * 0.05) * k / sx; transformed.z += cos(ph * 0.8) * 0.12 * k / sx;'
    : 'float k = 0.6 + 0.4 * sin(ph * 3.0 + position.x * 4.0); transformed.x += sin(ph) * 0.06 * k / sx; transformed.y += sin(ph * 2.7 + position.y * 3.0) * 0.02 / sx;'}
#endif`);
  };
}
