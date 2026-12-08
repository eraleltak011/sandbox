import * as THREE from 'three';

/** 方向ベクトル → 正距円筒図法の u（シェーダーと同じ式）。 */
const dirToU = (d) => Math.atan2(d.x, -d.z) / (Math.PI * 2) + 0.5;

/**
 * 実写の空（Poly Haven の HDRI を切り出した JPEG）を張ったドーム。
 * 夕焼けと夜空をクロスフェードし、太陽の光芒は HDR で足してブルームの種にする。
 */
export function createSky({ meta, dusk, night, sunDir, nightGlowDir }) {
  for (const t of [dusk, night]) {
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
  }
  const uniforms = {
    tDusk: { value: dusk },
    tNight: { value: night },
    uRotD: { value: meta.dusk.sunU - dirToU(sunDir) },
    uRotN: { value: meta.night.sunU - dirToU(nightGlowDir) },
    uCrop: { value: meta.dusk.crop },
    uGainD: { value: 1.35 },
    uGainN: { value: 0 },
    uSunAmt: { value: 1 },
    uSunDir: { value: sunDir.clone() },
    uSunCol: { value: new THREE.Color(1.0, 0.72, 0.45) },
    uHaze: { value: new THREE.Color(0x9b8578) },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww; // 常に最遠に描く
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDusk, tNight;
      uniform float uRotD, uRotN, uCrop, uGainD, uGainN, uSunAmt;
      uniform vec3 uSunDir, uSunCol, uHaze;
      varying vec3 vDir;
      #define PI 3.141592653589793
      vec3 sky(sampler2D t, vec3 d, float rot) {
        float u = atan(d.x, -d.z) / (2.0 * PI) + 0.5 + rot;
        float v = acos(clamp(d.y, -1.0, 1.0)) / PI;
        return texture2D(t, vec2(fract(u), 1.0 - min(v / uCrop, 0.998))).rgb;
      }
      void main() {
        vec3 d = normalize(vDir);
        vec3 col = vec3(0.0);
        if (uGainD > 0.001) {
          vec3 a = sky(tDusk, d, uRotD);
          float l = dot(a, vec3(0.299, 0.587, 0.114));
          a = max(mix(vec3(l), a, 1.45), 0.0) * vec3(1.1, 0.97, 0.9);
          col += a * uGainD;
        }
        if (uGainN > 0.001) col += sky(tNight, d, uRotN) * vec3(0.62, 0.78, 1.2) * uGainN;
        float s = max(dot(d, uSunDir), 0.0);
        col += uSunCol * (pow(s, 2400.0) * 60.0 + pow(s, 160.0) * 1.6 + pow(s, 14.0) * 0.35) * uSunAmt;
        // 地平線付近は霞に溶かす（遠景の町や山とのつなぎ目を隠す）
        float h = smoothstep(-0.03, 0.14, d.y);
        col = mix(uHaze, col, mix(0.35, 1.0, h));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(100, 64, 32), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return {
    mesh,
    uniforms,
    /** e: 0=夕暮れ, 1=夜 */
    set(e, haze) {
      uniforms.uGainD.value = 1.35 * Math.pow(1 - e, 1.6);
      uniforms.uGainN.value = 0.85 * THREE.MathUtils.smoothstep(e, 0.25, 1);
      uniforms.uSunAmt.value = Math.pow(1 - e, 3);
      uniforms.uHaze.value.copy(haze);
    },
  };
}
