import * as THREE from 'three';

export const manager = new THREE.LoadingManager();
const texLoader = new THREE.TextureLoader(manager);
const texCache = new Map();
const matCache = new Map();
let anisotropy = 4;

export function setAnisotropy(value) {
  anisotropy = value;
}

function tex(url, srgb) {
  if (texCache.has(url)) return texCache.get(url);
  const t = texLoader.load(url);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = anisotropy;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(url, t);
  return t;
}

/** Poly Haven の PBR テクスチャ（diff / nor / arm）から材質を作る。 */
export function pbr(name, { color = 0xffffff, roughness = 1, normalScale = 1, aoIntensity = 1, envMapIntensity = 1, side = THREE.FrontSide, normalOf } = {}) {
  const key = [name, color, roughness, normalScale, aoIntensity, envMapIntensity, side, normalOf].join('|');
  if (matCache.has(key)) return matCache.get(key);
  const dir = `assets/textures/${name}/`;
  const arm = tex(dir + 'arm.webp');
  const material = new THREE.MeshStandardMaterial({
    color,
    map: tex(dir + 'diff.webp', true),
    normalMap: tex(`assets/textures/${normalOf || name}/nor.webp`),
    normalScale: new THREE.Vector2(normalScale, normalScale),
    aoMap: arm,
    aoMapIntensity: aoIntensity,
    roughnessMap: arm,
    roughness,
    metalness: 0,
    envMapIntensity,
    side,
  });
  matCache.set(key, material);
  return material;
}

export function canvasTexture(width, height, draw, { srgb = true, repeat = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  draw(ctx, width, height);
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = anisotropy;
  return t;
}

const MINCHO = '"Hiragino Mincho ProN", "Yu Mincho", "YuMincho", "Noto Serif JP", serif';
const GOTHIC = '"Hiragino Sans", "Yu Gothic", "Noto Sans JP", sans-serif';

function verticalText(ctx, text, x, y, size, gap = 1.05) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const chars = [...text];
  const total = chars.length * size * gap;
  chars.forEach((ch, i) => ctx.fillText(ch, x, y - total / 2 + size * gap * (i + 0.5)));
}

function noise(ctx, w, h, amount, alpha = 0.06) {
  for (let i = 0; i < amount; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? `rgba(0,0,0,${alpha})` : `rgba(255,255,255,${alpha})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
}

/** 障子：桟の格子と和紙のむら。発光マップとしても使う。 */
export function shojiTexture() {
  return canvasTexture(256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#fff1d6');
    g.addColorStop(1, '#f2d7a8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    noise(ctx, w, h, 1800, 0.04);
    ctx.fillStyle = '#3b2a1c';
    const cols = 4, rows = 6;
    for (let i = 0; i <= cols; i++) ctx.fillRect((i * w) / cols - 3, 0, 6, h);
    for (let j = 0; j <= rows; j++) ctx.fillRect(0, (j * h) / rows - 2, w, 4);
  }, { repeat: true });
}

/** 暖簾：藍染めに白抜きの文字。裾に切れ目。 */
export function norenTexture(text, base = '#1f3550') {
  return canvasTexture(512, 320, (ctx, w, h) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    noise(ctx, w, h, 4000, 0.05);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, 0, w, 26);
    ctx.fillStyle = '#f3efe4';
    ctx.font = `700 ${Math.floor(h * 0.42)}px ${MINCHO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const chars = [...text];
    chars.forEach((ch, i) => ctx.fillText(ch, (w * (i + 0.5)) / chars.length, h * 0.56));
    // 切れ目（透過）
    ctx.globalCompositeOperation = 'destination-out';
    for (let i = 1; i < chars.length; i++) ctx.fillRect((w * i) / chars.length - 3, h * 0.22, 6, h);
  });
}

/** 縦長の木の看板。 */
export function signTexture(text, { bg = '#5a3a22', fg = '#f4e6c8' } = {}) {
  return canvasTexture(128, 512, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      ctx.strokeStyle = `rgba(0,0,0,${0.05 + Math.random() * 0.08})`;
      ctx.beginPath();
      const x = Math.random() * w;
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + 6, h * 0.3, x - 6, h * 0.6, x + 3, h);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = fg;
    ctx.font = `700 ${Math.floor(w * 0.68)}px ${MINCHO}`;
    verticalText(ctx, text, w / 2, h / 2, w * 0.7);
  });
}

/** 提灯の和紙。LatheGeometry の UV（u=周、v=高さ）に合わせて文字を二面に描く。 */
export function lanternTexture(text, { base = '#c8321f', ink = '#1a0d08' } = {}) {
  return canvasTexture(512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, base);
    g.addColorStop(0.5, base);
    g.addColorStop(1, base);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let y = 8; y < h; y += 14) ctx.fillRect(0, y, w, 2);
    noise(ctx, w, h, 2000, 0.05);
    ctx.fillStyle = ink;
    ctx.font = `700 ${Math.floor(h * 0.3)}px ${MINCHO}`;
    for (const u of [0.25, 0.75]) {
      ctx.save();
      ctx.translate(w * u, h / 2);
      ctx.scale(1, -1); // Lathe の v は下から上
      verticalText(ctx, text, 0, 0, h * 0.3, 1.0);
      ctx.restore();
    }
  });
}

/** 楓の葉（白で描き、インスタンスの色で染める）。 */
export function mapleLeafTexture() {
  return canvasTexture(128, 128, (ctx, w, h) => {
    ctx.translate(w / 2, h / 2 + 8);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    const lobes = 7;
    for (let i = 0; i <= lobes * 2; i++) {
      const a = -Math.PI / 2 + ((i - lobes) / lobes) * Math.PI * 0.92;
      const r = i % 2 === 0 ? 56 * (1 - Math.abs(i - lobes) / (lobes * 2.6)) : 20;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= lobes * 2; i += 2) {
      const a = -Math.PI / 2 + ((i - lobes) / lobes) * Math.PI * 0.92;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 40, Math.sin(a) * 40);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff';
    ctx.fillRect(-2, 0, 4, 26);
  });
}

/** 笹の葉の房。 */
export function bambooLeafTexture() {
  return canvasTexture(256, 256, (ctx, w, h) => {
    for (let i = 0; i < 26; i++) {
      const x = 30 + Math.random() * (w - 60), y = 30 + Math.random() * (h - 60);
      const a = Math.random() * Math.PI * 2, len = 50 + Math.random() * 45;
      const shade = 90 + Math.floor(Math.random() * 70);
      ctx.fillStyle = `rgb(${shade * 0.55},${shade},${shade * 0.35})`;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.5, -9, len, 0);
      ctx.quadraticCurveTo(len * 0.5, 9, 0, 0);
      ctx.fill();
      ctx.restore();
    }
  });
}

/** 竹の幹：節の線と縦の色むら。 */
export function bambooStalkTexture() {
  return canvasTexture(64, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#4f6b2c');
    g.addColorStop(0.45, '#8aa54a');
    g.addColorStop(1, '#3f5822');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    noise(ctx, w, h, 900, 0.08);
    for (let y = 30; y < h; y += 64 + Math.random() * 20) {
      ctx.fillStyle = 'rgba(230,230,190,0.55)';
      ctx.fillRect(0, y, w, 3);
      ctx.fillStyle = 'rgba(30,40,10,0.6)';
      ctx.fillRect(0, y + 3, w, 3);
    }
  }, { repeat: true });
}

/** 自販機の前面パネル。 */
export function vendingTexture() {
  return canvasTexture(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#e9eef2';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#c8102e';
    ctx.fillRect(0, 0, w, 40);
    ctx.fillStyle = '#fff';
    ctx.font = `700 22px ${GOTHIC}`;
    ctx.textAlign = 'center';
    ctx.fillText('つめた〜い・あったか〜い', w / 2, 28);
    const colors = ['#2e7d32', '#c62828', '#1565c0', '#f9a825', '#6d4c41', '#00838f', '#ad1457', '#ef6c00'];
    for (let r = 0; r < 4; r++) {
      const y = 56 + r * 74;
      ctx.fillStyle = '#dfe6ea';
      ctx.fillRect(8, y, w - 16, 66);
      for (let c = 0; c < 6; c++) {
        const x = 18 + c * 38;
        ctx.fillStyle = colors[(r * 3 + c) % colors.length];
        ctx.fillRect(x, y + 6, 22, 42);
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillRect(x + 3, y + 10, 4, 30);
        ctx.fillStyle = r < 2 ? '#1565c0' : '#d32f2f';
        ctx.fillRect(x - 2, y + 52, 26, 9);
      }
    }
    ctx.fillStyle = '#263238';
    ctx.fillRect(16, 370, w - 32, 54);
    ctx.fillStyle = '#7cff8a';
    ctx.font = `700 18px ${GOTHIC}`;
    ctx.fillText('120', w * 0.3, 404);
    ctx.fillStyle = '#90a4ae';
    ctx.fillRect(w * 0.62, 380, 50, 34);
    ctx.fillStyle = '#37474f';
    ctx.fillRect(24, 444, w - 48, 52);
  });
}

/** 絵馬。 */
export function emaTexture() {
  return canvasTexture(128, 96, (ctx, w, h) => {
    ctx.fillStyle = '#d9b98a';
    ctx.fillRect(0, 0, w, h);
    noise(ctx, w, h, 400, 0.08);
    ctx.fillStyle = '#b01e1e';
    ctx.fillRect(0, 0, w, 10);
    ctx.strokeStyle = 'rgba(30,20,10,0.75)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      const x = 20 + i * 16;
      ctx.moveTo(x, 22);
      for (let y = 22; y < 84; y += 6) ctx.lineTo(x + (Math.random() - 0.5) * 6, y);
      ctx.stroke();
    }
  });
}

/** 本坪鈴の紐（紅白の撚り）。 */
export function ropeTexture(a = '#e9e3d6', b = '#b3202a') {
  return canvasTexture(64, 64, (ctx, w, h) => {
    ctx.fillStyle = a;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = b;
    for (let i = -h; i < w + h; i += 22) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 11, 0);
      ctx.lineTo(i + 11 + h, h);
      ctx.lineTo(i + h, h);
      ctx.fill();
    }
  }, { repeat: true });
}

/** 注連縄（藁）。 */
export function strawTexture() {
  return canvasTexture(128, 64, (ctx, w, h) => {
    ctx.fillStyle = '#c9b27a';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      ctx.strokeStyle = `rgba(${90 + Math.random() * 80},${70 + Math.random() * 60},30,0.5)`;
      ctx.beginPath();
      const x = Math.random() * w, y = Math.random() * h;
      ctx.moveTo(x, y);
      ctx.lineTo(x + 14, y + 6);
      ctx.stroke();
    }
  }, { repeat: true });
}

/** 店の奥：棚と器、帳場の明かり。 */
export function interiorTexture(kind = 0) {
  return canvasTexture(256, 320, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ffd59a');
    g.addColorStop(0.45, '#c07a3a');
    g.addColorStop(1, '#2a1408');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const glow = ctx.createRadialGradient(w * 0.5, h * 0.18, 4, w * 0.5, h * 0.18, w * 0.7);
    glow.addColorStop(0, 'rgba(255,240,200,0.9)');
    glow.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    // 棚
    ctx.fillStyle = 'rgba(60,30,12,0.85)';
    for (const y of [92, 150, 208]) ctx.fillRect(10, y, w - 20, 7);
    ctx.fillRect(10, 60, 7, 160);
    ctx.fillRect(w - 17, 60, 7, 160);
    const palette = kind % 2 ? ['#2e4a3a', '#8a2a1e', '#d8c8a8', '#3b3b5a', '#6a4a2a'] : ['#f2e6cc', '#b03a2a', '#3a5a7a', '#e8d29a', '#5a3a2a'];
    for (const y of [92, 150, 208]) {
      for (let x = 22; x < w - 30;) {
        const iw = 10 + Math.random() * 18, ih = 14 + Math.random() * 26;
        ctx.fillStyle = palette[Math.floor(Math.random() * palette.length)];
        if (Math.random() < 0.5) { ctx.beginPath(); ctx.ellipse(x + iw / 2, y - ih / 2, iw / 2, ih / 2, 0, 0, Math.PI * 2); ctx.fill(); }
        else ctx.fillRect(x, y - ih, iw, ih);
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillRect(x + 2, y - ih + 2, 2, ih * 0.6);
        x += iw + 4 + Math.random() * 6;
      }
    }
    // 帳場（手前の台）
    ctx.fillStyle = '#3a1e0c';
    ctx.fillRect(0, h * 0.74, w, h * 0.26);
    ctx.fillStyle = 'rgba(255,210,150,0.35)';
    ctx.fillRect(0, h * 0.74, w, 4);
    // 吊り灯り
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath(); ctx.ellipse(w * 0.5, 30, 18, 12, 0, 0, Math.PI * 2); ctx.fill();
  });
}

/** 犬矢来：割竹を縦に並べたもの（隙間は透過）。 */
export function inuyaraiTexture() {
  return canvasTexture(64, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createLinearGradient(8, 0, w - 8, 0);
    g.addColorStop(0, '#5a3e22');
    g.addColorStop(0.5, '#a07a48');
    g.addColorStop(1, '#4a3018');
    ctx.fillStyle = g;
    ctx.fillRect(8, 0, w - 16, h);
    for (let y = 40; y < h; y += 70) { ctx.fillStyle = 'rgba(30,18,8,0.6)'; ctx.fillRect(8, y, w - 16, 4); }
    noise(ctx, w, h, 300, 0.08);
    ctx.clearRect(0, 0, 8, h);
    ctx.clearRect(w - 8, 0, 8, h);
  }, { repeat: true });
}

/** すだれ：細い葦の横縞と編み糸。 */
export function sudareTexture() {
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    for (let y = 0; y < h; y += 5) {
      const s = 150 + Math.random() * 50;
      ctx.fillStyle = `rgba(${s},${s * 0.82},${s * 0.55},0.95)`;
      ctx.fillRect(0, y, w, 3);
    }
    ctx.fillStyle = 'rgba(60,40,20,0.9)';
    for (const x of [30, 128, 226]) ctx.fillRect(x, 0, 3, h);
  }, { repeat: true });
}

/** のぼり旗。 */
export function noboriTexture(text, { bg = '#b3202a', fg = '#ffffff', band = '#ffffff' } = {}) {
  return canvasTexture(128, 512, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, w, 22);
    ctx.fillRect(0, 0, 14, h);
    noise(ctx, w, h, 1200, 0.05);
    ctx.fillStyle = fg;
    ctx.font = `700 ${Math.floor(w * 0.62)}px ${MINCHO}`;
    verticalText(ctx, text, w * 0.55, h * 0.54, w * 0.66);
  });
}

/** エアコン室外機の前面。 */
export function acTexture() {
  return canvasTexture(256, 192, (ctx, w, h) => {
    ctx.fillStyle = '#d9dad5';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#5a5c5a';
    ctx.beginPath(); ctx.arc(w * 0.38, h / 2, 70, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#9a9c98';
    ctx.lineWidth = 3;
    for (let r = 12; r < 70; r += 12) { ctx.beginPath(); ctx.arc(w * 0.38, h / 2, r, 0, Math.PI * 2); ctx.stroke(); }
    for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(w * 0.38, h / 2); ctx.lineTo(w * 0.38 + Math.cos(i * 0.785) * 70, h / 2 + Math.sin(i * 0.785) * 70); ctx.stroke(); }
    ctx.fillStyle = '#b8bab5';
    for (let y = 20; y < h - 20; y += 10) ctx.fillRect(w * 0.72, y, w * 0.22, 5);
    noise(ctx, w, h, 900, 0.05);
  });
}

/** 常緑樹（ご神木）の葉の房。 */
export function evergreenTexture() {
  return canvasTexture(256, 256, (ctx, w, h) => {
    for (let i = 0; i < 70; i++) {
      const x = 30 + Math.random() * (w - 60), y = 30 + Math.random() * (h - 60);
      const s = 60 + Math.random() * 70;
      ctx.fillStyle = `rgb(${s * 0.45},${s * 0.85},${s * 0.4})`;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.random() * Math.PI * 2);
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  });
}
