import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { createSky } from './sky.js';
import { GodRaysPass, gradePass } from './post.js';
import { manager, setAnisotropy } from './materials.js';
import { buildWorld } from './world.js';
import { Player } from './player.js';
import { Sound } from './audio.js';

const $ = (id) => document.getElementById(id);
const touch = matchMedia('(pointer: coarse)').matches;
const tier = { low: touch };
document.body.classList.toggle('touch', touch);

// ---------- 描画の準備 ----------
const canvas = $('scene');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
} catch (e) {
  $('loading-text').textContent = 'この端末では 3D 表示（WebGL）が使えないようです。';
  throw e;
}
let pixelRatio = Math.min(devicePixelRatio, touch ? 1.3 : 1.5);
renderer.setPixelRatio(pixelRatio);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.82;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
setAnisotropy(Math.min(8, renderer.capabilities.getMaxAnisotropy()));

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(touch ? 74 : 68, innerWidth / innerHeight, 0.05, 6000);
camera.position.set(0, 1.6, 36.5);
scene.fog = new THREE.FogExp2(0x9b8578, 0.006);

// 空（実写の HDRI を張ったドーム。読み込み後に作る）
let sky = null;
const SUN_AZ = 0.34; // 社の右手、竹林の間に沈む
let sunElev = THREE.MathUtils.degToRad(2.4); // sky.json の太陽高度で上書き
const skyDir = (el) => new THREE.Vector3(Math.sin(SUN_AZ) * Math.cos(el), Math.sin(el), -Math.cos(SUN_AZ) * Math.cos(el));

// 光
const sun = new THREE.DirectionalLight(0xffa76a, 3.0);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(touch ? 2048 : 4096);
Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 20, bottom: -20, near: 1, far: 320 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.05;
sun.target.position.set(0, 2, -8);
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xa9b8dc, 0x5a4636, 0.6);
scene.add(hemi);
const POOL = touch ? 4 : 8;
const pool = Array.from({ length: POOL }, () => {
  const l = new THREE.PointLight(0xffffff, 0, 10, 2);
  scene.add(l);
  return l;
});

// 後処理：AO（PCのみ）→ 光の筋 → ブルーム → 色調 → トーンマップ
const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: touch ? 2 : 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
let gtao = null;
if (!touch) {
  gtao = new GTAOPass(scene, camera, innerWidth, innerHeight);
  // AO は半分の解像度で計算する（ぼけた陰影なので十分）
  const fullSetSize = gtao.setSize.bind(gtao);
  gtao.setSize = (w, h) => fullSetSize(Math.ceil(w / 2), Math.ceil(h / 2));
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = 0.9;
  gtao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.5, thickness: 1.5, scale: 1.0, samples: 8, distanceFallOff: 1.0 });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 12 });
  composer.addPass(gtao);
}
const rays = new GodRaysPass(touch ? 24 : 40);
composer.addPass(rays);
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.4, 0.6, 1.0);
composer.addPass(bloom);
const grade = gradePass();
composer.addPass(grade);
composer.addPass(new OutputPass());
composer.setPixelRatio(pixelRatio);
composer.setSize(innerWidth, innerHeight);

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
  bloom.resolution.set(innerWidth / 2, innerHeight / 2);
});

// ---------- 読み込み ----------
const MODELS = ['wooden_lantern_01', 'wooden_bucket_01', 'wooden_bucket_02', 'planter_pot_clay', 'potted_plant_02', 'potted_plant_04', 'concrete_cat_statue', 'rock_moss_set_01', 'fern_02'];
let lastProgress = { loaded: 0, total: 1 };
const idleWaiters = [];
manager.onProgress = (url, loaded, total) => {
  lastProgress = { loaded, total };
  $('loading-bar').style.width = `${Math.round((loaded / total) * 100)}%`;
};
manager.onLoad = () => idleWaiters.splice(0).forEach((r) => r());
const waitIdle = () => new Promise((resolve) => {
  idleWaiters.push(resolve);
  const check = () => (lastProgress.loaded >= lastProgress.total ? resolve() : setTimeout(check, 300));
  setTimeout(check, 300);
});

const gltf = new GLTFLoader(manager);
const models = {};
const sound = new Sound();
let world, player;
const envMaps = [];
const skyTex = {};
let skyMeta = null;

async function load() {
  const pmrem = new THREE.PMREMGenerator(renderer);
  await Promise.all([
    ...MODELS.map((name) => gltf.loadAsync(`assets/models/${name}/${name}.gltf`).then((g) => { models[name] = g.scene; })),
    ...['belfast_sunset_puresky', 'qwantani_night_puresky'].map((name, i) => new HDRLoader(manager).loadAsync(`assets/hdri/${name}_1k.hdr`).then((hdr) => {
      envMaps[i] = pmrem.fromEquirectangular(hdr).texture;
      hdr.dispose();
    })),
    fetch('assets/sky/sky.json').then((r) => r.json()).then((m) => { skyMeta = m; }),
    ...['dusk', 'night'].map((k) => new THREE.TextureLoader(manager).loadAsync(`assets/sky/${k}.jpg`).then((t) => { skyTex[k] = t; })),
  ]);
  sunElev = (0.5 - skyMeta.dusk.sunV) * Math.PI;
  const sunDir0 = skyDir(sunElev);
  sky = createSky({ meta: skyMeta, dusk: skyTex.dusk, night: skyTex.night, sunDir: sunDir0, nightGlowDir: new THREE.Vector3(0, 0, 1) });
  scene.add(sky.mesh);
  // 環境マップの太陽を、空の太陽と同じ向きにそろえる
  const envSunAngle = (skyMeta.dusk.sunU - 0.5) * Math.PI * 2;
  scene.environmentRotation.y = Math.atan2(sunDir0.z, sunDir0.x) - envSunAngle;
  scene.environment = envMaps[0];
  pmrem.dispose();
  // 行灯のガラスを灯す
  models.wooden_lantern_01.traverse((o) => {
    if (o.isMesh && /glass/.test(o.material.name)) {
      o.material.emissive = new THREE.Color(0xffa850);
      o.material.emissiveIntensity = 2.2;
    }
  });
  world = buildWorld({ scene, models, tier });
  player = new Player(camera, canvas, world, sound, { touch });
  await waitIdle();
  applyTime(0, true);
  player.update(0.016);
  await renderer.compileAsync(scene, camera);
  renderer.shadowMap.needsUpdate = true;
  $('loading').hidden = true;
  $('start').hidden = false;
  $('start').focus();
}

// ---------- 夕暮れ → 夜 ----------
const C = (h) => new THREE.Color(h);
const DUSK = { sun: C(0xffa06a), hemiSky: C(0xb3a9cc), hemiGround: C(0x5a4636), fog: C(0x8f7c84) };
const NIGHT = { sun: C(0x8fa6ff), hemiSky: C(0x2a3558), hemiGround: C(0x15110f), fog: C(0x121624) };
let night = 0, nightTarget = 0, lightMul = 1;
const sunDir = new THREE.Vector3();
const moonDir = new THREE.Vector3(-0.45, 0.62, 0.55).normalize();

function applyTime(k, force) {
  const e = k * k * (3 - 2 * k);
  sunDir.copy(skyDir(sunElev));
  // 影の解像度を保つため、光源は見た目の太陽より少し高い位置から当てる
  const lightDir = skyDir(Math.max(sunElev, THREE.MathUtils.degToRad(6.5)));
  lightDir.lerp(moonDir, THREE.MathUtils.smoothstep(e, 0.35, 0.8)).normalize();
  sun.position.copy(sun.target.position).addScaledVector(lightDir, 150);
  sun.color.copy(DUSK.sun).lerp(NIGHT.sun, e);
  sun.intensity = THREE.MathUtils.lerp(4.4, 0.8, e);
  hemi.color.copy(DUSK.hemiSky).lerp(NIGHT.hemiSky, e);
  hemi.groundColor.copy(DUSK.hemiGround).lerp(NIGHT.hemiGround, e);
  hemi.intensity = THREE.MathUtils.lerp(1.1, 0.6, e);
  scene.environmentIntensity = THREE.MathUtils.lerp(0.6, 0.12, e);
  scene.fog.color.copy(DUSK.fog).lerp(NIGHT.fog, e);
  scene.fog.density = THREE.MathUtils.lerp(0.006, 0.009, e);
  renderer.toneMappingExposure = THREE.MathUtils.lerp(0.82, 1.15, e);
  sky.set(e, scene.fog.color);
  scene.environment = e < 0.5 ? envMaps[0] : envMaps[1];
  bloom.strength = THREE.MathUtils.lerp(0.35, 0.6, e);
  grade.uniforms.uNight.value = e;
  lightMul = THREE.MathUtils.lerp(1, 1.7, e);
  world.setNight(e);
  sound.setNight(e);
  if (force || k !== night) renderer.shadowMap.needsUpdate = true;
}

// ---------- 光の筋：太陽の画面位置 ----------
const _sp = new THREE.Vector3(), _fw = new THREE.Vector3();
function updateRays() {
  _sp.copy(camera.position).addScaledVector(sunDir, 1000).project(camera);
  rays.uniforms.uSun.value.set(_sp.x * 0.5 + 0.5, _sp.y * 0.5 + 0.5);
  camera.getWorldDirection(_fw);
  const facing = THREE.MathUtils.smoothstep(_fw.dot(sunDir), 0.15, 0.6);
  rays.uniforms.uStrength.value = 0.8 * facing * Math.pow(1 - night, 2);
}

// ---------- 灯りの割り当て（近い灯りだけ本物の光源にする） ----------
function assignLights(t) {
  const cp = camera.position;
  const sorted = world.lightAnchors.map((a) => ({ a, d: a.pos.distanceTo(cp) })).sort((x, y) => x.d - y.d);
  const cutoff = sorted[POOL] ? sorted[POOL].d : 1e9;
  pool.forEach((l, i) => {
    const s = sorted[i];
    if (!s) { l.intensity = 0; return; }
    l.position.copy(s.a.pos);
    l.color.setHex(s.a.color);
    l.distance = s.a.distance;
    const fade = THREE.MathUtils.clamp((cutoff - s.d) / 4, 0, 1);
    const flicker = 1 + Math.sin(t * 11 + i * 2.1) * 0.025 + Math.sin(t * 23 + i) * 0.015;
    l.intensity = s.a.intensity * lightMul * fade * flicker;
  });
}

// ---------- 遊びの流れ ----------
const done = { temizu: false, sanpai: false, omikuji: false };
let busy = false, started = false, modalOpen = false, ended = false;
let bowTarget = 0;
let toastTimer = 0;

function toast(text, ms = 3200) {
  const el = $('toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function complete(task) {
  if (done[task]) return;
  done[task] = true;
  document.querySelector(`[data-task="${task}"]`).classList.add('done');
  if (Object.values(done).every(Boolean) && !ended) {
    ended = true;
    setTimeout(() => openModal('ending'), 4200);
  }
}

const FORTUNES = [
  { rank: '大吉', weight: 2, note: '迷いは晴れる。思い切ってよし。' },
  { rank: '中吉', weight: 3, note: '小さな積み重ねが実を結ぶ。' },
  { rank: '小吉', weight: 4, note: '足元の楽しみを見逃さぬこと。' },
  { rank: '吉', weight: 4, note: '急がず、いつもの道をゆけ。' },
  { rank: '末吉', weight: 3, note: '今は種まきの時。後に花ひらく。' },
  { rank: '凶', weight: 1, note: '今日はここで底。あとは上るのみ。' },
];
const LINES = {
  願望: ['思いのほか早く叶う', '人の手を借りれば叶う', '焦らずに待てば叶う', '形を変えて叶う'],
  待人: ['遅れて来る　便りあり', '近くにいる　気づくべし', '来る　灯りの下で会う'],
  失物: ['低いところに在り', '人に聞けば出る', '戻らぬが、代わりが来る'],
  旅行: ['夕方の出立よし', '近場に良い縁あり', '寄り道を楽しめ'],
};
function drawFortune() {
  const total = FORTUNES.reduce((s, f) => s + f.weight, 0);
  let r = Math.random() * total;
  const f = FORTUNES.find((x) => (r -= x.weight) < 0) || FORTUNES[0];
  $('f-rank').textContent = f.rank;
  $('f-note').textContent = f.note;
  $('f-lines').innerHTML = '';
  for (const [k, arr] of Object.entries(LINES)) {
    const dt = document.createElement('dt');
    dt.textContent = k;
    const dd = document.createElement('dd');
    dd.textContent = arr[Math.floor(Math.random() * arr.length)];
    $('f-lines').append(dt, dd);
  }
}

const CAT_LINES = ['石の猫が、こちらを見ている気がする。', '台座に「招福」と彫られている。', '苔むした耳。ずいぶん長くここにいるらしい。'];
const EMA_LINES = ['「家内安全」', '「来年もこの坂をのぼれますように」', '「うちの猫が長生きしますように」', '「合格祈願　がんばる」', '「みんなの笑顔がつづきますように」'];
const DRINKS = ['あたたか〜いほうじ茶を買った。手がじんわり温まる。', '冷えた麦茶を買った。夕風によく合う。', 'あたたか〜い甘酒を買った。ほっとする味。'];

async function act(it) {
  if (busy || !it) return;
  busy = true;
  player.locked = true;
  try {
    if (it.id === 'temizu') {
      sound.water();
      toast('柄杓で水をくみ、左手、右手、口を清める。', 2600);
      await wait(1300);
      sound.water();
      await wait(1400);
      toast('水が冷たい。心が少し澄んだ。');
      complete('temizu');
    } else if (it.id === 'sanpai') {
      if (!done.temizu) {
        toast('……手水がまだだけれど、そっとお参りする。', 2200);
        await wait(2000);
      }
      sound.coin();
      await wait(700);
      sound.suzu();
      await wait(1500);
      toast('二礼', 1600);
      for (let i = 0; i < 2; i++) { bowTarget = 1; await wait(700); bowTarget = 0; await wait(600); }
      toast('二拍手', 1400);
      sound.clap(0.1);
      sound.clap(0.6);
      await wait(1400);
      toast('一礼', 1500);
      bowTarget = 1; await wait(900); bowTarget = 0; await wait(700);
      complete('sanpai');
      if (nightTarget === 0) {
        nightTarget = 1;
        toast('ご縁がありますように。――日が、すとんと落ちていく。', 4200);
      } else toast('ご縁がありますように。');
    } else if (it.id === 'omikuji') {
      sound.rattle();
      toast('六角の箱を振る……', 1300);
      await wait(1400);
      sound.paper();
      drawFortune();
      openModal('fortune');
      complete('omikuji');
    } else if (it.id === 'vending') {
      sound.vending();
      await wait(700);
      toast(DRINKS[Math.floor(Math.random() * DRINKS.length)]);
    } else if (it.id === 'cat') {
      toast(CAT_LINES[Math.floor(Math.random() * CAT_LINES.length)]);
    } else if (it.id === 'ema') {
      sound.paper();
      toast(`絵馬に書かれている。${EMA_LINES[Math.floor(Math.random() * EMA_LINES.length)]}`);
    }
  } finally {
    player.locked = false;
    busy = false;
  }
}

let focusIt = null;
function findInteract() {
  const f = player.forward();
  let best = null, bd = Infinity;
  for (const it of world.interactables) {
    const dx = it.x - player.pos.x, dz = it.z - player.pos.z;
    const d = Math.hypot(dx, dz);
    if (d > it.r) continue;
    const dot = (dx * f.x + dz * f.y) / Math.max(d, 1e-3);
    if (dot < 0.35) continue;
    if (d < bd) { bd = d; best = it; }
  }
  return best;
}

addEventListener('keydown', (e) => {
  if (!started || modalOpen) return;
  if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') act(focusIt);
});
$('act').addEventListener('click', () => act(focusIt));

// ---------- 画面の切り替え ----------
function lock() {
  if (!touch && canvas.requestPointerLock) {
    try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch { /* 非対応 */ }
  }
}
function openModal(id) {
  modalOpen = true;
  player.enabled = false;
  $(id).hidden = false;
  if (document.pointerLockElement) document.exitPointerLock();
  $(id).querySelector('button')?.focus();
}
function closeModal(id) {
  $(id).hidden = true;
  modalOpen = false;
  player.enabled = true;
  lock();
}
$('f-close').addEventListener('click', () => { closeModal('fortune'); toast('おみくじを結び所に結んだ。'); });
$('end-stay').addEventListener('click', () => closeModal('ending'));

$('start').addEventListener('click', () => {
  started = true;
  sound.start();
  $('title').classList.add('leaving');
  setTimeout(() => ($('title').hidden = true), 900);
  $('hud').hidden = false;
  player.enabled = true;
  lock();
  setTimeout(() => toast('坂の上の社まで、歩いてみよう。', 3600), 1200);
});
canvas.addEventListener('click', () => { if (started && !modalOpen) lock(); });
document.addEventListener('pointerlockchange', () => {
  const lockedNow = document.pointerLockElement === canvas;
  $('pause').hidden = touch || !started || modalOpen || lockedNow;
});
$('pause').addEventListener('click', () => { $('pause').hidden = true; lock(); });

// 画質の切り替え（高：AO あり／標準：AO なし・解像度やや低め）
function setPixelRatio(pr) {
  pixelRatio = pr;
  renderer.setPixelRatio(pr);
  composer.setPixelRatio(pr);
  composer.setSize(innerWidth, innerHeight);
}
function setQuality(q) {
  const high = q === 'high';
  if (gtao) gtao.enabled = high;
  setPixelRatio(Math.min(devicePixelRatio, touch ? (high ? 1.3 : 1.0) : (high ? 1.5 : 1.25)));
  $('quality').textContent = high ? '画質 高' : '画質 標準';
  $('quality').setAttribute('aria-pressed', String(high));
}
$('quality').addEventListener('click', () => {
  adapted = true; // 手動で選んだら自動調整はしない
  setQuality($('quality').getAttribute('aria-pressed') === 'true' ? 'standard' : 'high');
});

let muted = false;
$('mute').addEventListener('click', () => {
  muted = !muted;
  sound.setMuted(muted);
  $('mute').setAttribute('aria-pressed', String(muted));
  $('mute').textContent = muted ? '音 なし' : '音 あり';
});

// ---------- ループ ----------
const clock = new THREE.Clock();
let t = 0, fpsSamples = [], adapted = false;
const titleCam = { a: 0 };

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  t += dt;
  if (world) {
    if (night !== nightTarget) {
      night = Math.min(1, night + dt / 9);
      applyTime(night);
    }
    player.bowAmount += (bowTarget - player.bowAmount) * (1 - Math.exp(-dt * 7));
    if (started) {
      player.update(dt);
    } else {
      // タイトル中はゆっくり見回す
      titleCam.a += dt * 0.05;
      player.yaw = Math.sin(titleCam.a) * 0.25;
      player.update(dt);
    }
    world.update(t, dt, camera.position);
    assignLights(t);
    if (started) {
      focusIt = busy || modalOpen ? null : findInteract();
      const show = !!focusIt;
      $('prompt').hidden = !show || touch;
      $('act').hidden = !show || !touch;
      if (show) {
        $('prompt-text').textContent = focusIt.label;
        $('act').textContent = focusIt.label;
      }
      const tr = world.trickle;
      if (tr) sound.setTrickle(Math.max(0, 1 - Math.hypot(player.pos.x - tr.x, player.pos.z - tr.z) / 9));
    }
    sky.mesh.position.copy(camera.position);
    updateRays();
    grade.uniforms.uTime.value = t % 100;
    composer.render(dt);

    // 重い端末では、まず AO を切り、それでも重ければ解像度を下げる
    if (started && !adapted && !document.hidden) {
      fpsSamples.push(dt);
      if (fpsSamples.length >= 150) {
        const fps = fpsSamples.length / fpsSamples.reduce((x, y) => x + y, 0);
        fpsSamples = [];
        if (fps < 50 && gtao && gtao.enabled) setQuality('standard');
        else if (fps < 40 && pixelRatio > 1) { setPixelRatio(Math.max(1, pixelRatio * 0.75)); adapted = true; }
        else adapted = true;
      }
    }
  }
  requestAnimationFrame(frame);
}

load().catch((e) => {
  console.error(e);
  $('loading-text').textContent = '読み込みに失敗しました。再読み込みしてください。';
});
requestAnimationFrame(frame);

// デバッグ用（コンソールから位置や時刻を確認する）
window.__yugure = { get player() { return player; }, get world() { return world; }, setNight: (k) => { nightTarget = k; night = k; applyTime(k, true); }, camera, renderer, scene, get sky() { return sky; }, bloom, sun, hemi, gtao, rays, composer, pool };
