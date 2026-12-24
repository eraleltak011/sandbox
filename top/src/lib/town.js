// 町の角。1枚の絵を、地面の奥行きに沿って立て直して、カメラを少し動かす。
// 奥行き: 地平線は y=252。地面の y の行は、そこからの遠さが 126/(y-252)。建物は、根元の行と同じ遠さに立っている
import { Renderer, Program, Mesh, Geometry, Texture } from 'ogl';

export const W = 1344, H = 378, HZ = 252;
const FOCAL = 900, FAR = 9;
const depth = y => Math.min(FAR, 126 / Math.max(1, y - HZ));
const line = pts => x => { let i = 1; while (i < pts.length - 1 && pts[i][0] < x) i++; const [a, b] = [pts[i - 1], pts[i]], k = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * k; };
// 建物の根元の線（絵の座標）
const BASE = { kado: line([[0, 288], [186, 289], [290, 294], [360, 299], [445, 304], [556, 322], [642, 330], [690, 326], [712, 326], [836, 317], [842, 303], [945, 298], [1020, 294], [1344, 290]]), street: () => 330 };
const FEET = [[0, 104, 392], [104, 240, 374], [240, 369, 371], [369, 450, 380], [450, 600, 373], [600, 790, 356], [790, 896, 350], [896, 985, 366], [985, 1062, 371], [1062, 1344, 390]];

const VERT = `#version 300 es
in vec2 position; in float z; uniform vec3 cam; uniform float yaw; uniform vec4 view; out vec2 art;
void main(){ art=position; float Z=z*${FOCAL.toFixed(1)}; vec3 p=vec3((position.x-672.)*z,(position.y-252.)*z,Z)-cam;
 float c=cos(yaw),s=sin(yaw); vec3 q=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);
 vec2 scr=${FOCAL.toFixed(1)}*q.xy/max(q.z,1.)+vec2(672.,252.); vec2 ndc=(scr-view.xy)/view.zw*2.-1.; float w=q.z; gl_Position=vec4(ndc.x*w,-ndc.y*w,(q.z/20000.*2.-1.)*w,w); }`;
const COMMON = `#version 300 es
precision highp float; in vec2 art; out vec4 color; uniform sampler2D day,night,glow,base; uniform float n0,n1,split,warm,t,wet,fade; uniform vec3 lamps; uniform float kind;
float hash(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*43.7); }
float bayer(vec2 p){ p=mod(floor(p),4.); float i=p.y*4.+p.x; vec4 a=vec4(0.,8.,2.,10.),b=vec4(12.,4.,14.,6.),c=vec4(3.,11.,1.,9.),d=vec4(15.,7.,13.,5.); vec4 r=p.y<.5?a:p.y<1.5?b:p.y<2.5?c:d; return ((p.x<.5?r.x:p.x<1.5?r.y:p.x<2.5?r.z:r.w)+.5)/16.; }
vec2 crisp(vec2 a){ vec2 f=fwidth(a), i=floor(a-.5)+.5, k=clamp((a-i-.5)/max(f,1e-4)+.5,0.,1.); return (i+k)/vec2(1344.,378.); }
float baseAt(float x){ return texture(base,vec2(clamp(x,.5,1343.5)/1344.,.5)).r*255.+150.; }
float side(float x,float y){ return step(split+(bayer(vec2(x,y))-.5)*5.,x); }
vec4 paint(vec2 a){ float n=mix(n0,n1,side(a.x,a.y)); vec2 u=crisp(a); vec4 d=texture(day,u), k=texture(night,u); vec3 g=texture(glow,u).rgb;
 float l = kind>2.5 ? lamps.x : a.y<134.&&a.x>584.&&a.x<762. ? lamps.z : a.x<672. ? lamps.x : lamps.y;
 l*=n>.02?1.:0.; vec3 c=mix(d.rgb*mix(vec3(1.),vec3(1.07,.87,.75),warm),k.rgb,n)+g*l; return vec4(c,d.a); }`;
const FRAG = `${COMMON}
void main(){ vec2 a=art; float b=baseAt(a.x); bool town=a.x>186.&&a.x<1021.&&a.y<b; bool flat_=kind>2.5;
 if(kind<.5&&town) a.x=a.x<603.?128.+mod(a.x,52.):1026.+mod(a.x,96.);
 if(kind>.5&&kind<1.5&&!town) discard;
 vec4 c=paint(a); if(c.a<.5) discard;
 if((kind<.5||flat_)&&wet>.01&&art.y>b+ (flat_?14.:3.)){ vec2 q=floor(art); float d=q.y-b; float r=floor(sin(q.y*.9+t*2.)*1.2+sin(q.y*.37-t*1.3)*1.6);
  vec2 m=vec2(q.x+r,b-d*1.25-2.); vec4 ref=paint(m+.5); float puddle=smoothstep(.32,.62,hash(floor(vec2(q.x/26.,q.y/5.)))*.6+hash(floor(vec2(q.x/9.,q.y/2.)))*.4);
  float lum=dot(ref.rgb,vec3(.3,.5,.2)); float k=wet*(.28+.5*puddle)*(ref.a>.5?1.:.0); c.rgb=c.rgb*(1.-.25*wet)+ref.rgb*k*smoothstep(.12,.7,lum)*1.15; }
 if(fade>bayer(gl_FragCoord.xy/3.)) discard;
 color=vec4(c.rgb,1.); }`;
const SKYV = `#version 300 es
in vec2 position; uniform vec4 view; uniform vec3 cam; uniform float yaw; out vec2 art; void main(){ art=view.xy+(position*vec2(.5,-.5)+.5)*view.zw+vec2(-yaw*620.+cam.x*.02,0.); gl_Position=vec4(position,.9999,1.); }`;
const SKYF = `${COMMON} uniform vec3 s0,s1,s2,r0,r1,r2; uniform vec4 body,body2; uniform vec3 face,face2;
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); }
vec3 sky(vec2 a,float n,vec3 s0,vec3 s1,vec3 s2,vec4 body,vec3 face){ float f=clamp((a.y+6.)/258.,0.,1.); float q=bayer(a); float band=(floor(f*14.+q))/14.; vec3 c=band<.6?mix(s0,s1,band/.6):mix(s1,s2,(band-.6)/.4);
 float cy=252.-a.y; float cl=.55*vn(vec2(a.x/128.+t*.004,cy/26.))+.28*vn(vec2(a.x/32.+t*.006,cy/11.+50.))+.17*vn(vec2(a.x/8.,cy/5.+90.)); float th=.58+abs(cy-78.)*.0016+n*.03-wet*.16;
 vec3 lit=mix(c,face,.35); bool cloud=cl+q*.035>th; if(cloud) c=mix(c,cl+q*.035>th+.067?mix(lit,s0*.9,wet*.7):mix(c,s0*1.25+.05,.5),.8);
 if(!cloud&&n>.55&&a.y<215.){ float h=hash(a+3.); if(h>.9975&&hash(a+7.)<(n-.55)/.45&&hash(a+floor(t*1.5))>.06) c=h>.9994?vec3(1.,.94,.8):vec3(.55,.63,.82); }
 float d=length(a-body.xy); if(d<body.z+.3) c=body.w<.5&&(length(a-body.xy+vec2(3,2))<3.||length(a-body.xy-vec2(4,4))<2.2)?face*.88:face; else if((1.-(d-body.z)/12.)*.55>q) c=mix(c,face,.35);
 return c; }
void main(){ vec2 a=floor(art); color=vec4(side(a.x,a.y)<.5?sky(a,n0,s0,s1,s2,body,face):sky(a,n1,r0,r1,r2,body2,face2),1.); }`;
const RAINF = `${COMMON} uniform float rain; void main(){ vec2 a=floor(art); float s=0.; for(int i=0;i<2;i++){ float k=float(i); float col=floor((a.x+a.y*.18)/ (3.-k)); float sp=210.+k*120.+hash(vec2(col,k))*60.; float y=mod(a.y-t*sp+hash(vec2(col,k+3.))*900.,190.-k*40.); if(hash(vec2(col,k+9.))<.36*rain&&y<7.+k*5.) s=max(s,.16+.14*k); } if(s<.01) discard; color=vec4(.74,.82,.98,s); }`;

// ---- 時刻 ----
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ease = (t, a, b) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const nightAt = t => t < 12 ? 1 - ease(t, 4.8, 6.6) : ease(t, 16.7, 18.9);
const warmAt = t => Math.max(0, 1 - Math.abs(t - 17.5) / 1.3, 1 - Math.abs(t - 5.9) / 1.1);
const SKY = [[0, '0b1030', '16224f', '2c3f70'], [4.4, '0d1235', '1c2858', '3d4b7c'], [5.5, '2a2f63', '7a5a86', 'e8a07a'], [6.6, '5c8fc4', 'a9c8d8', 'f6d9a8'], [9, '4f9bd0', '8cc4e0', 'd2ecec'], [15, '4f9bd0', '8cc4e0', 'd2ecec'], [16.2, '5a93c6', 'a7c3cf', 'f3dca6'], [17.3, '3f4f8f', 'c77f86', 'f7b267'], [18.2, '232a5e', '6a4a7e', 'd9796a'], [19.3, '101639', '22305f', '45507f'], [24, '0b1030', '16224f', '2c3f70']]
  .map(([t, ...c]) => [t, ...c.map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255))]);
const skyAt = t => { let i = 1; while (SKY[i][0] < t) i++; const a = SKY[i - 1], b = SKY[i], k = (t - a[0]) / (b[0] - a[0]); return [1, 2, 3].map(c => a[c].map((v, j) => v + (b[c][j] - v) * k)); };
const lamp = (t, on, off) => (t > 12 ? ease(t, on, on + .12) : 1 - ease(t, off - .12, off)) * (.45 + .55 * nightAt(t));

const image = src => new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ng(new Error(src)); i.src = src; });

// frame(幅, 高さ) → { x, y, w }: 画面の左上に来る絵の座標と、画面の幅が絵の何ドットぶんか
export async function town(canvas, { dir, frame, time = () => 19, split = null, wet = () => 0, streets = ['games'] }) {
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const renderer = new Renderer({ canvas, dpr: Math.min(2, devicePixelRatio || 1), alpha: false, antialias: false, webgl: 2 });
  const gl = renderer.gl; 
  const names = ['machi_', 'michishirube_', 'temae_'];
  const load = async n => Object.fromEntries(await Promise.all(['day', 'night', 'glow'].map(async k => [k, new Texture(gl, { image: await image(`${dir}${n}${k}.webp`), flipY: false, generateMipmaps: false, premultiplyAlpha: false, minFilter: gl.LINEAR, magFilter: gl.LINEAR })])));
  const set = await Promise.all(names.map(load));
  const baseTex = f => { const d = new Uint8Array(W * 4); for (let x = 0; x < W; x++) d[x * 4] = f(x) - 150; return new Texture(gl, { image: d, width: W, height: 1, generateMipmaps: false, minFilter: gl.NEAREST, magFilter: gl.NEAREST }); };
  const bases = { kado: baseTex(BASE.kado), street: baseTex(BASE.street) };
  const U = { cam: { value: [0, 0, 0] }, yaw: { value: 0 }, view: { value: [0, 0, W, H] }, n0: { value: 0 }, n1: { value: 0 }, split: { value: -99 }, warm: { value: 0 }, t: { value: 0 }, wet: { value: 0 }, lamps: { value: [0, 0, 0] } };
  const grid = (z, sx = 8, sy = 7) => { const nx = W / sx, ny = H / sy, p = [], d = [], ix = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { p.push(i * sx, j * sy); d.push(z(i * sx, j * sy)); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; ix.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); } return new Geometry(gl, { position: { size: 2, data: new Float32Array(p) }, z: { size: 1, data: new Float32Array(d) }, index: { data: new Uint16Array(ix) } }); };
  const layer = (tex, kind, z, base, u = U, fade = { value: 0 }) => new Mesh(gl, { geometry: grid(z), program: new Program(gl, { vertex: VERT, fragment: FRAG, uniforms: { ...u, day: { value: tex.day }, night: { value: tex.night }, glow: { value: tex.glow }, base: { value: base }, kind: { value: kind }, fade }, cullFace: false, depthTest: true }), frustumCulled: false });
  const fadeK = { value: 0 }, foot = x => (FEET.find(([a, b]) => x >= a && x < b) ?? FEET.at(-1))[2];
  const kado = [
    layer(set[0], 0, (x, y) => y > 262 ? depth(y) : FAR, bases.kado, U, fadeK), layer(set[0], 1, x => depth(BASE.kado(x)) * .995, bases.kado, U, fadeK),
    layer(set[1], 2, () => depth(346), bases.kado, U, fadeK), layer(set[2], 2, x => depth(foot(x)), bases.kado, U, fadeK)];
  const quad = new Geometry(gl, { position: { size: 2, data: new Float32Array([-1, -1, 3, -1, -1, 3]) } });
  const SU = { s0: { value: [0, 0, 0] }, s1: { value: [0, 0, 0] }, s2: { value: [0, 0, 0] }, r0: { value: [0, 0, 0] }, r1: { value: [0, 0, 0] }, r2: { value: [0, 0, 0] }, body2: { value: [0, 0, 13, 1] }, face2: { value: [1, .97, .86] }, body: { value: [0, 0, 11, 0] }, face: { value: [1, 1, 1] }, day: { value: set[0].day }, night: { value: set[0].night }, glow: { value: set[0].glow }, base: { value: bases.kado }, kind: { value: 9 }, fade: { value: 0 } };
  const sky = new Mesh(gl, { geometry: quad, program: new Program(gl, { vertex: SKYV, fragment: SKYF, uniforms: { ...U, ...SU }, depthWrite: false, depthTest: false, cullFace: false }), frustumCulled: false });
  const rainU = { value: 0 };
  const rain = new Mesh(gl, { geometry: quad, program: new Program(gl, { vertex: SKYV, fragment: RAINF, uniforms: { ...U, ...SU, rain: rainU }, transparent: true, depthWrite: false, depthTest: false, cullFace: false }), frustumCulled: false });
  // 曲がった先の通り
  const far = {}; const wantStreet = name => far[name] ??= load(name + '_').then(tex => { const u = { ...U, cam: { value: [0, 0, 0] }, yaw: { value: 0 } }, fade = { value: 1 }; return { u, fade, mesh: layer(tex, 3, (x, y) => y > 330 ? Math.min(1, depth(y) / depth(330)) * 1.02 : 1.02, bases.street, u, fade) }; });
  const S = { look: [0, 0], aim: [0, 0], turn: 0, to: 0, side: -1, street: null, inv: [0, 0], wet: wet(), t: 0 };
  let last = 0, dead = false, seen = true, beat = 0, cw = 0, ch = 0, first = true;
  const size = () => { const r = canvas.parentElement.getBoundingClientRect(); cw = r.width; ch = r.height; renderer.setSize(cw, ch); };
  const ro = new ResizeObserver(() => { size(); draw(); }); 
  function draw() {
    if (!cw || !ch) return; const T = time(), n = nightAt(T), w = warmAt(T), e = S.turn * S.turn * (3 - 2 * S.turn), dir = S.side, f = frame(cw, ch, e), k = f.w / cw;
    U.view.value = [f.x, f.y, f.w, ch * k]; const cut = split?.(); U.split.value = cut == null ? 1e5 : f.x + cut * f.w; U.n0.value = n; U.n1.value = cut == null ? n : 0; if (cut != null) { const [a, b, c] = skyAt(11); SU.r0.value = a; SU.r1.value = b; SU.r2.value = c; SU.body2.value = [f.sun?.[0] ?? 1000, f.sun?.[1] ?? 110, 12, 1]; } U.warm.value = w; U.t.value = S.t; U.wet.value = S.wet; rainU.value = S.wet;
    U.lamps.value = [Math.max(lamp(T, 16.9, 6.6), S.inv[0]), Math.max(lamp(T, 16.9, 6.6), S.inv[1]), Math.max(lamp(T, 16.7, 6.6), .0)];
    // 角を曲がる: 前へ出ながら、行き先の側へ首を振る
    U.cam.value = [S.look[0] * 16 + dir * e * 330, S.look[1] * 5 - e * 6, e * 620]; U.yaw.value = -dir * e * .62;
    fadeK.value = ease(S.turn, .42, .72) * 1.05;
    const [a, b, c] = skyAt(T); SU.s0.value = a; SU.s1.value = b; SU.s2.value = c;
    const sun = T > 5.4 && T < 18.4, q = sun ? (T - 5.4) / 13 : ((T - 18 + 24) % 24) / 12; SU.body.value = [f.x + f.w * (.12 + .76 * q), 232 - Math.sin(q * Math.PI) * 150, sun ? 13 : 11, sun ? 1 : 0]; if (f.moon && !sun) SU.body.value = [f.moon[0], f.moon[1], 11, 0]; SU.face.value = sun ? [1, .92 - .1 * w, .8 - .28 * w] : [1, .95, .83];
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(.05, .07, .16, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const list = [sky]; if (fadeK.value < 1) list.push(...kado); if (S.street && S.turn > .4) { S.street.u.cam.value = [S.look[0] * 14 + dir * (1 - e) * -260, S.look[1] * 4, -(1 - e) * 160]; S.street.u.yaw.value = dir * (1 - e) * .5; S.street.fade.value = 1.05 - ease(S.turn, .42, .72) * 1.06; list.push(S.street.mesh); } if (S.wet > .02) list.push(rain);
    for (const m of list) m.draw();
    if (first) { first = false; canvas.dataset.on = ''; }
  }
  function loop(ts) {
    if (dead) return; raf = requestAnimationFrame(loop); const dt = Math.min(.1, (ts - last) / 1000); last = ts; if (!seen || document.hidden) return;
    let busy = false; const go = (v, to, r) => { if (Math.abs(to - v) < .002) return to; busy = true; return v + (to - v) * Math.min(1, dt * r); };
    S.look[0] = go(S.look[0], S.aim[0], 5); S.look[1] = go(S.look[1], S.aim[1], 5); S.wet = go(S.wet, wet(), 3);
    if (S.turn !== S.to) { busy = true; S.turn = calm.matches ? S.to : clamp(S.turn + Math.sign(S.to - S.turn) * dt / 1.15, 0, 1); }
    beat += dt; const tick = beat > (S.wet > .02 ? 1 / 24 : 1 / 10); if (tick && !calm.matches) { S.t += beat; beat = 0; }
    if (busy || dirty || (tick && !calm.matches)) { dirty = false; draw(); }
  }
  let raf = 0, dirty = true; size(); ro.observe(canvas.parentElement);
  const io = new IntersectionObserver(e => { seen = e[0].isIntersecting; }); io.observe(canvas); draw(); raf = requestAnimationFrame(loop);
  return {
    aim(x, y) { S.aim = calm.matches ? [0, 0] : [x, y]; }, redraw() { dirty = true; },
    invite(side) { S.inv = side < 0 ? [.9, 0] : side > 0 ? [0, .9] : [0, 0]; dirty = true; },
    async turn(name) { if (!name) { S.to = 0; dirty = true; return; } const side = name === 'games' ? -1 : 1; const st = await wantStreet(name); if (S.turn > 0 && S.side !== side) S.turn = 0; S.side = side; S.street = st; S.to = 1; dirty = true; },
    ready: streets.map(wantStreet), state: S, draw, stop() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
