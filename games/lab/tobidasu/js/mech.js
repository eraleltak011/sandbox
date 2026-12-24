// めくる、すべらせる、びよーんと飛び出す。紙のしかけの部品。
import { T, P, sheet, put, clamp, STEP } from './paper.js';
/** めくる紙。hinge は折り目のある辺（t 上、l 左、r 右、b 下） */
export class Flap {
  constructor(parent, id, [w, h], draw, o) { Object.assign(this, { id, hinge: o.hinge, max: o.max ?? 2.2, rest: o.rest ?? 0, label: o.label, w, h, a: 0, v: 0, to: 0, held: false, shake: 0, room: o.room ?? [], onOpen: [], say: o.say });
    const bb = { t: [-w / 2, -h, w / 2, 0], b: [-w / 2, 0, w / 2, h], l: [0, 0, w, h], r: [-w, 0, 0, h] }[o.hinge];
    this.g = put(parent, sheet(bb, draw, { margin: .022, back: true, ...o.paper }), o.x, o.y, o.z); this.mid = { t: [0, -h / 2], b: [0, h / 2], l: [w / 2, h / 2], r: [-w / 2, h / 2] }[o.hinge]; this.free = { t: [0, -h], b: [0, h], l: [w, h / 2], r: [-w, h / 2] }[o.hinge]; this.g.traverse((m) => { m.flap = this; }); this.apply(); }
  apply() { const a = this.rest + this.a, g = this.g; if (this.hinge === 't') g.rotation.x = -a; else if (this.hinge === 'b') g.rotation.x = a; else if (this.hinge === 'l') g.rotation.y = -a; else g.rotation.y = a; }
  get k() { return clamp(this.a / this.max); }
  toggle(open = this.to < this.max / 2) { this.to = open ? this.max : 0; this.v += open ? 1.5 : -1; }
  update(dt, t) { if (!this.held) { const f = (this.to - this.a) * 70 - this.v * 9.5; this.v += f * dt; this.a += this.v * dt; if (this.a < 0) { this.a = 0; this.v = Math.abs(this.v) * .28; } }
    const s = this.shake > 0 ? Math.sin(t * 38) * .07 * Math.min(1, this.shake * 2) : 0; if (this.shake > 0) this.shake -= dt; const a = this.a; this.a = Math.max(0, a + Math.max(0, s + (this.shake > 0 ? .06 : 0))); this.apply(); this.a = a; const on = a > .015 || this.shake > 0; for (const r of this.room) r.visible = on;
    if (!this.open && this.k > .5) { this.open = true; this.onOpen.forEach((f) => f()); } else if (this.open && this.k < .25) this.open = false; }
}
/** 細い切れこみの上をすべる紙 */
export class Slide { constructor(g, id, x0, x1, label) { Object.assign(this, { g, id, x0, x1, label, x: g.position.x, home: g.position.x, v: 0, held: false, shake: 0 }); g.traverse((m) => { m.slide = this; }); } update(dt, t) { if (!this.held) { this.v *= Math.exp(-dt * 6); this.x += this.v * dt; } if (this.x < this.x0) { this.x = this.x0; this.v = 0; } if (this.x > this.x1) { this.x = this.x1; this.v = 0; } if (this.shake > 0) this.shake -= dt; this.g.position.x = this.x + (this.shake > 0 ? Math.sin(t * 40) * .02 : 0); } }
/** じゃばら。長さを変えると、折り目が開く */
export function spring(w = .3, n = 6, c = P.cream) { const g = new T.Group(), s = []; for (let i = 0; i < n; i++) { const p = sheet([-w / 2, 0, w / 2, .2], (q) => { q.box(-w / 2, 0, w, .2, i % 2 ? c : P.creamD, { j: .003 }); }, { k: 60, margin: .012, thick: 0 }); g.add(p); s.push(p); }
  g.set = (L) => { const d = L / n, a = Math.asin(clamp(d / .2, 0, .98)); let z = 0; for (let i = 0; i < n; i++) { const up = i % 2 === 0, p = s[i]; p.position.set(0, up ? 0 : .2 * Math.cos(a), z); p.rotation.x = up ? a : Math.PI - a; z += .2 * Math.sin(a); } }; g.set(0); return g; }
