import * as THREE from 'three';

const EYE = 1.6;
const RADIUS = 0.28;

/** 一人称の移動。PC はポインタロック＋WASD、スマホは左手スティック＋右手ドラッグ。 */
export class Player {
  constructor(camera, dom, world, sound, { touch }) {
    this.camera = camera;
    this.dom = dom;
    this.world = world;
    this.sound = sound;
    this.touch = touch;
    this.pos = new THREE.Vector3(0, 0, 36.5);
    this.vel = new THREE.Vector2();
    this.yaw = 0;
    this.pitch = 0.02;
    this.keys = new Set();
    this.enabled = false;
    this.locked = false; // 演出中は入力を止める
    this.stride = 0;
    this.bob = 0;
    this.bowAmount = 0;
    this.eyeY = EYE;
    this.stick = { id: null, x0: 0, y0: 0, dx: 0, dy: 0 };
    this.look = { id: null, x: 0, y: 0 };
    this.reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.bind();
  }

  bind() {
    addEventListener('keydown', (e) => {
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement !== this.dom || !this.enabled) return;
      this.turn(e.movementX * 0.0022, e.movementY * 0.0022);
    });

    const pad = document.getElementById('touch-layer');
    const stickEl = document.getElementById('stick');
    const knob = document.getElementById('stick-knob');
    pad.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      if (e.clientX < innerWidth * 0.45 && this.stick.id === null) {
        this.stick = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 };
        stickEl.style.left = `${e.clientX}px`;
        stickEl.style.top = `${e.clientY}px`;
        stickEl.classList.add('active');
        knob.style.transform = 'translate(-50%, -50%)';
      } else if (this.look.id === null) {
        this.look = { id: e.pointerId, x: e.clientX, y: e.clientY };
      }
      pad.setPointerCapture(e.pointerId);
    });
    pad.addEventListener('pointermove', (e) => {
      if (e.pointerId === this.stick.id) {
        let dx = e.clientX - this.stick.x0, dy = e.clientY - this.stick.y0;
        const len = Math.hypot(dx, dy), max = 56;
        if (len > max) { dx *= max / len; dy *= max / len; }
        this.stick.dx = dx / max;
        this.stick.dy = dy / max;
        knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      } else if (e.pointerId === this.look.id) {
        this.turn((e.clientX - this.look.x) * 0.005, (e.clientY - this.look.y) * 0.005);
        this.look.x = e.clientX;
        this.look.y = e.clientY;
      }
    });
    const end = (e) => {
      if (e.pointerId === this.stick.id) {
        this.stick = { id: null, x0: 0, y0: 0, dx: 0, dy: 0 };
        stickEl.classList.remove('active');
      }
      if (e.pointerId === this.look.id) this.look.id = null;
    };
    pad.addEventListener('pointerup', end);
    pad.addEventListener('pointercancel', end);
  }

  turn(dx, dy) {
    if (this.locked) return;
    this.yaw -= dx;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy, -1.2, 1.2);
  }

  input() {
    let x = 0, y = 0;
    const k = this.keys;
    if (k.has('KeyW') || k.has('ArrowUp')) y += 1;
    if (k.has('KeyS') || k.has('ArrowDown')) y -= 1;
    if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) x += 1;
    let run = k.has('ShiftLeft') || k.has('ShiftRight');
    if (this.stick.id !== null) {
      x += this.stick.dx;
      y -= this.stick.dy;
      run = Math.hypot(this.stick.dx, this.stick.dy) > 0.95;
    }
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return { x, y, run };
  }

  free(x, z) {
    const w = this.world;
    const r = RADIUS;
    const inWalk = w.walkRects.some((q) => x >= q.x0 + r && x <= q.x1 - r && z >= q.z0 + r && z <= q.z1 - r);
    if (!inWalk) return false;
    for (const c of w.circles) if ((x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + r) ** 2) return false;
    for (const q of w.boxes) if (x > q.x0 - r && x < q.x1 + r && z > q.z0 - r && z < q.z1 + r) return false;
    return true;
  }

  update(dt) {
    const { x, y, run } = this.enabled && !this.locked ? this.input() : { x: 0, y: 0, run: false };
    const speed = run ? 4.0 : 2.1;
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    // 前方は -z（yaw=0）
    const tx = (x * cos - y * sin) * speed;
    const tz = (-x * sin - y * cos) * speed;
    const a = 1 - Math.exp(-dt * 10);
    this.vel.x += (tx - this.vel.x) * a;
    this.vel.y += (tz - this.vel.y) * a;

    const nx = this.pos.x + this.vel.x * dt;
    const nz = this.pos.z + this.vel.y * dt;
    const before = this.pos.clone();
    if (this.free(nx, nz)) { this.pos.x = nx; this.pos.z = nz; }
    else if (this.free(nx, this.pos.z)) this.pos.x = nx;
    else if (this.free(this.pos.x, nz)) this.pos.z = nz;
    const moved = Math.hypot(this.pos.x - before.x, this.pos.z - before.z);
    if (moved < 1e-5) this.vel.multiplyScalar(0.5);

    this.stride += moved;
    const stepLen = run ? 0.95 : 0.72;
    if (this.stride > stepLen) {
      this.stride -= stepLen;
      this.sound.step(this.world.surface(this.pos.x, this.pos.z));
    }
    const speedNow = moved / Math.max(dt, 1e-4);
    this.bob += moved * (Math.PI * 2) / (stepLen * 2);
    const bobAmp = this.reduceMotion ? 0 : Math.min(speedNow / 4, 1) * 0.035;

    const g = this.world.ground(this.pos.x, this.pos.z);
    this.pos.y += (g - this.pos.y) * (1 - Math.exp(-dt * 12));
    const cam = this.camera;
    cam.position.set(this.pos.x, this.pos.y + EYE - this.bowAmount * 0.18 + Math.abs(Math.sin(this.bob)) * bobAmp, this.pos.z);
    cam.rotation.set(this.pitch - this.bowAmount * 0.7, this.yaw, 0, 'YXZ');
  }

  forward() {
    return new THREE.Vector2(-Math.sin(this.yaw), -Math.cos(this.yaw));
  }
}
