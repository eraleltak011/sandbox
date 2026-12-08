import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

/**
 * 光の筋。1/4 解像度で「明るい画素の抽出 → 太陽へ向けた放射ぼかし」を行い、元の画像に足す。
 * 全解像度で放射ぼかしをすると重いので、縮小して計算する。
 */
export class GodRaysPass extends Pass {
  constructor(samples = 40) {
    super();
    const opts = { type: THREE.HalfFloatType, depthBuffer: false };
    this.small = [new THREE.WebGLRenderTarget(1, 1, opts), new THREE.WebGLRenderTarget(1, 1, opts)];
    this.uniforms = {
      uSun: { value: new THREE.Vector2(0.5, 0.5) },
      uStrength: { value: 0 },
      uThreshold: { value: 1.2 },
      uTint: { value: new THREE.Color(1.0, 0.72, 0.46) },
    };
    this.extract = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, uThreshold: this.uniforms.uThreshold },
      vertexShader: VERT,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse; uniform float uThreshold; varying vec2 vUv;
        void main() {
          vec3 s = min(texture2D(tDiffuse, vUv).rgb, vec3(6.0));
          float l = dot(s, vec3(0.299, 0.587, 0.114));
          gl_FragColor = vec4(s * smoothstep(uThreshold, uThreshold * 2.5, l), 1.0);
        }`,
    }));
    this.blur = new FullScreenQuad(new THREE.ShaderMaterial({
      defines: { SAMPLES: samples },
      uniforms: { tDiffuse: { value: null }, uSun: this.uniforms.uSun },
      vertexShader: VERT,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse; uniform vec2 uSun; varying vec2 vUv;
        void main() {
          vec2 delta = (vUv - uSun) * (0.9 / float(SAMPLES));
          float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
          vec2 uv = vUv - delta * j;
          float decay = 1.0;
          vec3 acc = vec3(0.0);
          for (int i = 0; i < SAMPLES; i++) {
            uv -= delta;
            acc += texture2D(tDiffuse, clamp(uv, 0.001, 0.999)).rgb * decay;
            decay *= 0.962;
          }
          gl_FragColor = vec4(acc / float(SAMPLES), 1.0);
        }`,
    }));
    this.combine = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, tRays: { value: null }, uStrength: this.uniforms.uStrength, uTint: this.uniforms.uTint },
      vertexShader: VERT,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse, tRays; uniform float uStrength; uniform vec3 uTint; varying vec2 vUv;
        void main() {
          vec4 c = texture2D(tDiffuse, vUv);
          c.rgb += texture2D(tRays, vUv).rgb * uStrength * uTint;
          gl_FragColor = c;
        }`,
    }));
  }

  setSize(width, height) {
    const w = Math.max(1, Math.floor(width / 4)), h = Math.max(1, Math.floor(height / 4));
    this.small.forEach((t) => t.setSize(w, h));
  }

  render(renderer, writeBuffer, readBuffer) {
    const on = this.uniforms.uStrength.value > 0.001;
    if (on) {
      this.extract.material.uniforms.tDiffuse.value = readBuffer.texture;
      renderer.setRenderTarget(this.small[0]);
      this.extract.render(renderer);
      this.blur.material.uniforms.tDiffuse.value = this.small[0].texture;
      renderer.setRenderTarget(this.small[1]);
      this.blur.render(renderer);
    }
    this.combine.material.uniforms.tDiffuse.value = readBuffer.texture;
    this.combine.material.uniforms.tRays.value = this.small[1].texture;
    if (!on) this.combine.material.uniforms.uStrength.value = 0;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.combine.render(renderer);
  }

  dispose() {
    this.small.forEach((t) => t.dispose());
    [this.extract, this.blur, this.combine].forEach((q) => { q.material.dispose(); q.dispose(); });
  }
}

/** 周辺減光・陰影の色味・フィルムの粒子。 */
export function gradePass() {
  return new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uNight: { value: 0 } },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse; uniform float uTime; uniform float uNight; varying vec2 vUv;
      void main() {
        vec4 c = texture2D(tDiffuse, vUv);
        vec2 d = vUv - 0.5;
        float v = smoothstep(0.95, 0.2, length(d * vec2(1.15, 1.0)));
        c.rgb *= mix(0.45, 1.0, v);
        float lum = dot(c.rgb, vec3(0.299, 0.587, 0.114));
        // 暗部は青紫、明部は橙へ（夕暮れの補色）
        vec3 shadowTint = mix(vec3(0.9, 0.93, 1.12), vec3(0.82, 0.9, 1.25), uNight);
        vec3 lightTint = mix(vec3(1.06, 1.0, 0.92), vec3(1.04, 0.98, 0.94), uNight);
        float k = smoothstep(0.02, 0.7, lum);
        c.rgb *= mix(shadowTint, lightTint, k);
        float g = fract(sin(dot(vUv * vec2(12.9898, 78.233) + uTime, vec2(1.0, 1.7))) * 43758.5453) - 0.5;
        c.rgb += g * 0.014 * (0.25 + lum);
        gl_FragColor = c;
      }`,
  });
}
