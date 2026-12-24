// 共通の土台。空、光、あと処理、カメラ。画風ごとの部品はここを使う
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export { T };
export const C = (h) => new T.Color(h);
export const lerp = (a, b, t) => a + (b - a) * t;
export function rng(s) { return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

// 夕方と夜の光。どの画風も同じ値から始め、画風ごとに少しだけ変える
export const ENV = {
  dusk: { sun: '#ffb47c', sunI: 2.6, dir: [-7, 5.2, 6.5], hemiS: '#a99be0', hemiG: '#7a5650', hemiI: 1.25, top: '#40407e', mid: '#d0748c', hor: '#ffc184', lamp: .55, fog: '#c98a92' },
  night: { sun: '#8fa8f0', sunI: .75, dir: [6, 8, 5], hemiS: '#4a5aa6', hemiG: '#2a2740', hemiI: .85, top: '#0b1030', mid: '#232e60', hor: '#4d5488', lamp: 1, fog: '#2a315c' },
};
export function mixEnv(n) { const a = ENV.dusk, b = ENV.night, o = {}; for (const k in a) o[k] = typeof a[k] === 'number' ? lerp(a[k], b[k], n) : Array.isArray(a[k]) ? a[k].map((v, i) => lerp(v, b[k][i], n)) : C(a[k]).lerp(C(b[k]), n); return o; }

export class Rig { // 太陽、空の明かり、店の中、提灯、街灯
  constructor(scene, { shadow = 0, lamps = true, soft = 3 } = {}) {
    this.sun = new T.DirectionalLight(); this.hemi = new T.HemisphereLight(); scene.add(this.sun, this.sun.target, this.hemi);
    this.sun.target.position.set(0, 1, 0);
    if (shadow) { const s = this.sun, c = s.shadow.camera; s.castShadow = true; s.shadow.mapSize.set(shadow, shadow); Object.assign(c, { left: -9, right: 9, top: 9, bottom: -7, near: 1, far: 34 }); s.shadow.bias = -.0006; s.shadow.normalBias = .035; s.shadow.radius = soft; }
    this.lamps = []; if (lamps) for (const [x, y, z, i, d, c] of [[-.2, 2.3, -2.4, 7, 8, '#ffc27a'], [-.2, 2.0, 1.35, 9, 6, '#ff9d52'], [3.0, 3.75, 1.75, 16, 8, '#ffd79a']]) { const l = new T.PointLight(c, i, d, 1.4); l.position.set(x, y, z); l.userData.i = i; scene.add(l); this.lamps.push(l); }
  }
  set(n, k = {}) { const e = mixEnv(n); this.sun.color.copy(e.sun); this.sun.intensity = e.sunI * (k.sun ?? 1); this.sun.position.set(...e.dir).multiplyScalar(1.6); this.hemi.color.copy(e.hemiS); this.hemi.groundColor.copy(e.hemiG); this.hemi.intensity = e.hemiI * (k.hemi ?? 1); this.lamps.forEach((l, i) => l.intensity = l.userData.i * (i === 0 ? lerp(.9, 1.1, n) : e.lamp) * (k.lamp ?? 1)); return e; }
}

const SKYV = 'varying vec3 d; varying float nd; void main(){ d=(modelMatrix*vec4(position,0.)).xyz; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; nd=p.y/p.w; }';
export function sky(style = 0) { // style 0 なめらか、1 段つき、2 網点の段
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { a: { value: C('#000') }, b: { value: C('#000') }, c: { value: C('#000') }, st: { value: style }, n: { value: 0 }, px: { value: 3 } }, vertexShader: SKYV, fragmentShader: `
    varying vec3 d; varying float nd; uniform vec3 a,b,c; uniform float st,n,px;
    float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float no(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    float bay(vec2 p){ p=floor(mod(p,4.)); float v=0.; vec2 q=floor(p/2.),r=mod(p,2.); v=(mod(r.x+r.y,2.)*2.+r.y)*4.+(mod(q.x+q.y,2.)*2.+q.y); return v/16.; }
    void main(){ vec3 v=normalize(d); float sy=nd*.5+.5; float y=clamp((sy-.34)/.66,0.,1.); float az=atan(v.x,-v.z);
      if(st>.5){ float k=st>1.5?bay(gl_FragCoord.xy/px):.5; y=(floor(y*13.+k))/13.; }
      vec3 o=mix(c,b,smoothstep(0.,.5,y)); o=mix(o,a,smoothstep(.4,1.05,y));
      float q=no(vec2(az*7.,sy*15.))*.6+no(vec2(az*17.,sy*34.))*.4; float cl=st>.5?step(.62,q):smoothstep(.52,.78,q); cl*=smoothstep(.38,.55,sy)*(1.-smoothstep(.8,1.05,sy));
      o=mix(o,mix(vec3(1.,.72,.6),vec3(.32,.38,.66),n),cl*.45);
      vec2 gp=vec2(az*70.,sy*44.),g=floor(gp),gf=abs(fract(gp)-.5); float s=step(.985,h(g))*step(max(gf.x,gf.y),.07+.06*h(g+7.))*n*smoothstep(.55,.85,sy); o+=s*vec3(.9,.9,.75);
      gl_FragColor=vec4(o,1.); }` });
  const s = new T.Mesh(new T.SphereGeometry(50, 32, 24), m); s.frustumCulled = false; s.renderOrder = -1;
  s.set = (e, n) => { m.uniforms.a.value.copy(e.top); m.uniforms.b.value.copy(e.mid); m.uniforms.c.value.copy(e.hor); m.uniforms.n.value = n; }; return s;
}

// 画面いっぱいの1枚に式をかける
const FS = new T.BufferGeometry(); FS.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const cam0 = new T.Camera();
export class Pass { constructor(frag, uniforms = {}) { this.u = {}; for (const k in uniforms) this.u[k] = { value: uniforms[k] }; this.m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: this.u, vertexShader: 'varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 v;\n' + frag }); this.q = new T.Mesh(FS, this.m); this.q.frustumCulled = false; this.s = new T.Scene(); this.s.add(this.q); }
  run(r, to, set) { for (const k in set) this.u[k].value = set[k]; r.setRenderTarget(to); r.render(this.s, cam0); } }
export const rt = (w, h, o = {}) => new T.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: T.HalfFloatType, ...o });

const BLUR = 'uniform sampler2D t; uniform vec2 s; void main(){ vec4 c=texture2D(t,v)*.227; c+=(texture2D(t,v+s*1.385)+texture2D(t,v-s*1.385))*.316; c+=(texture2D(t,v+s*3.231)+texture2D(t,v-s*3.231))*.0703; gl_FragColor=c; }';
/** にじむ灯り、奥と手前のぼけ、すみの影。HD-2D とミニチュアで使う */
export class Post {
  constructor(o) { this.o = { focus: 15, range: 7, blur: 1, bloom: .8, thr: .85, ao: 0, vig: .35, sat: 1.05, exp: 1, ...o };
    this.br = new Pass('uniform sampler2D t; uniform float th; void main(){ vec3 c=texture2D(t,v).rgb; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(min(c,vec3(6.))*smoothstep(th,th+.5,l),1.); }', { t: null, th: 1 });
    this.bl = new Pass(BLUR, { t: null, s: new T.Vector2() });
    this.cp = new Pass('uniform sampler2D t; void main(){ gl_FragColor=texture2D(t,v); }', { t: null });
    this.aoP = new Pass(`uniform sampler2D d; uniform mat4 ip; uniform vec2 px; uniform float r;
      vec3 P(vec2 u){ float z=texture2D(d,u).r; vec4 p=ip*vec4(vec3(u,z)*2.-1.,1.); return p.xyz/p.w; }
      void main(){ vec3 p=P(v); vec3 n=normalize(cross(dFdx(p),dFdy(p))); float a=0.,j=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)*6.283; float R=r/-p.z;
       for(int i=0;i<14;i++){ float f=(float(i)+.5)/14.; float g=float(i)*2.4+j; vec2 o=vec2(cos(g),sin(g)*px.x/px.y)*sqrt(f)*R; o.y=sin(g)*sqrt(f)*R*(px.y/px.x); vec3 q=P(v+o)-p; float l=length(q)+1e-4; a+=max(dot(n,q)/l-.12,0.)*smoothstep(r*3.4,0.,l); }
       gl_FragColor=vec4(vec3(mix(clamp(1.-a/14.*2.6,0.,1.),1.,smoothstep(34.,44.,-p.z))),1.); }`, { d: null, ip: null, px: new T.Vector2(), r: .5 });
    this.fin = new Pass(`uniform sampler2D t,b,g,d,ao; uniform float near,far,fo,ra,bi,vi,sa,ex,ua,pe; 
      float Z(float z){ return near*far/(far-z*(far-near)); }
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){ float z=Z(texture2D(d,v).r); float k=clamp((abs(z-fo)-ra*.35)/ra,0.,1.)*step(z,far*.93)*(1.-pe*.6); vec3 c=mix(texture2D(t,v).rgb,texture2D(b,v).rgb,smoothstep(0.,1.,k));
       if(ua>0.) c*=mix(vec3(1.),pow(texture2D(ao,v).rgb,vec3(1.,1.12,1.1)),ua);
       c+=texture2D(g,v).rgb*bi; float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,sa)*ex; vec2 q=v-.5; c*=1.-dot(q,q)*vi*1.6; c=aces(c*.92);
       gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.); }`, { t: null, b: null, g: null, d: null, ao: null, near: 1, far: 100, fo: 15, ra: 7, bi: .8, vi: .3, sa: 1, ex: 1, ua: 0, pe: 0 });
  }
  size(w, h, samples = (globalThis.devicePixelRatio || 1) >= 2 ? 2 : 4) { this.free(); this.w = w; this.h = h; this.a = rt(w, h, { samples }); this.a.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); const H = [w / 2, h / 2], Q = [w / 4, h / 4]; this.b1 = rt(...H); this.b2 = rt(...H); this.g1 = rt(...Q); this.g2 = rt(...Q); if (this.o.ao) { this.o1 = rt(...H); this.o2 = rt(...H); } }
  free() { for (const k of ['a', 'b1', 'b2', 'g1', 'g2', 'o1', 'o2']) this[k]?.dispose(); }
  render(r, scene, cam, focus) { const o = this.o, { w, h } = this, V = (x, y) => new T.Vector2(x, y); r.setRenderTarget(this.a); r.clear(); r.render(scene, cam);
    this.cp.run(r, this.b1, { t: this.a.texture }); for (let i = 0; i < 2; i++) { const s = (1 + i) * o.blur; this.bl.run(r, this.b2, { t: this.b1.texture, s: V(s * 2 / w, 0) }); this.bl.run(r, this.b1, { t: this.b2.texture, s: V(0, s * 2 / h) }); }
    this.br.run(r, this.g1, { t: this.a.texture, th: o.thr }); for (let i = 0; i < 3; i++) { const s = 1 + i * 1.6; this.bl.run(r, this.g2, { t: this.g1.texture, s: V(s * 4 / w, 0) }); this.bl.run(r, this.g1, { t: this.g2.texture, s: V(0, s * 4 / h) }); }
    if (o.ao) { this.aoP.run(r, this.o1, { d: this.a.depthTexture, ip: cam.projectionMatrixInverse, px: V(1 / w, 1 / h), r: o.aoR ?? .55 }); this.bl.run(r, this.o2, { t: this.o1.texture, s: V(2 / w, 0) }); this.bl.run(r, this.o1, { t: this.o2.texture, s: V(0, 2 / h) }); }
    this.fin.run(r, null, { t: this.a.texture, b: this.b1.texture, g: this.g1.texture, d: this.a.depthTexture, ao: this.o1?.texture ?? null, near: cam.near, far: cam.far, fo: focus, ra: o.range, bi: o.bloom, vi: o.vig, sa: o.sat, ex: o.exp, ua: o.ao }); }
}

// 立体をためて、材質ごとに1つにまとめる（描く回数を減らす）
export class Bag {
  constructor(parent, opt = {}) { this.parent = parent; this.by = new Map(); this.opt = opt; }
  add(g, mat, m) { if (g.index) g = g.toNonIndexed(); else g = g.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); if (m) g.applyMatrix4(m); if (!this.by.has(mat)) this.by.set(mat, []); this.by.get(mat).push(g); }
  flush() { for (const [mat, l] of this.by) { const mesh = new T.Mesh(mergeGeometries(l), mat); const u = mat.userData || {}; mesh.castShadow = !u.noCast; mesh.receiveShadow = !u.noRecv; this.parent.add(mesh); l.forEach((g) => g.dispose()); } this.by.clear(); return this.parent; }
}
const _e = new T.Euler(), _q = new T.Quaternion(), _p = new T.Vector3(), _s = new T.Vector3();
export const mat4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new T.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));

// 2人の歩く道。どの画風でも同じ動き。x 位置、向き、歩いているか
export function walkers(t, inside) {
  if (inside) return [{ x: -.25, y: .2, z: -1.15, f: 1, w: 0 }, { x: -30, z: 3, f: 1, w: 0 }, { x: -30, z: 3, f: 1, w: 0 }]; // のぞいたときは、スズが店の中で本を見ている
  const path = (t, x0, x1, stop, v, wait) => { const L = x1 - x0, a = (stop - x0) / v, b = (x1 - stop) / v, full = L / v, P = a + wait + b + .6 + full + .6; t %= P; if (t < a) return { x: x0 + t * v, f: 1, w: 1 }; t -= a; if (t < wait) return { x: stop, f: 1, w: 0 }; t -= wait; if (t < b) return { x: stop + t * v, f: 1, w: 1 }; t -= b; if (t < .6) return { x: x1, f: 1 - t / .3, w: 0, turn: 1 }; t -= .6; if (t < full) return { x: x1 - t * v, f: -1, w: 1 }; t -= full; return { x: x0, f: -1 + t / .3, w: 0, turn: 1 }; };
  const c = (p) => (p.f = Math.max(-1, Math.min(1, p.f)), p);
  return [{ ...c(path(t + 4.2, -4.6, 4.9, .75, .8, 4)), z: 1.95 }, { ...c(path(t + 4, -5.2, 5.2, -2.3, .55, 5)), z: 3.05 }, { ...c(path(t + 5, -5.6, 5.4, 3.0, .95, 3.4)), z: 2.75 }];
}
