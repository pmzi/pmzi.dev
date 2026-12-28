// @ts-nocheck
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isNarrow = () => innerWidth <= 760;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const Grade = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, grain: { value: .04 }, vig: { value: .35 }, ca: { value: .0016 } },
  vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float time,grain,vig,ca;varying vec2 v;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){vec2 d=v-.5;float r=dot(d,d);vec2 o=d*r*ca*8.;
      vec3 c=vec3(texture2D(tDiffuse,v+o).r,texture2D(tDiffuse,v).g,texture2D(tDiffuse,v-o).b);
      c*=1.-vig*smoothstep(.1,.6,r);c+=(h(v*900.+fract(time))-.5)*grain;gl_FragColor=vec4(c,1.);}`,
};

// Renderer + bloom + film grade. Returns null (and leaves the text usable) without WebGL.
export function createStage({ fov = 40, bloom = [0.8, 0.5, 0.6] } = {}) {
  const canvas = document.getElementById('gl');
  let renderer;
  try { if (location.search === '?nogl') throw 0; renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch { document.documentElement.classList.add('no-webgl'); return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, isNarrow() ? 1.5 : 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, .1, 400);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(256, 256), ...bloom);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass(Grade);
  composer.addPass(grade);

  // shift the subject away from the text card: right on desktop, up on phones
  const shift = { x: -.2, y: .2 };
  const resize = () => {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false); composer.setSize(w, h);
    camera.aspect = w / h;
    camera.setViewOffset(w, h, isNarrow() ? 0 : w * shift.x, isNarrow() ? h * shift.y : 0, w, h);
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', resize); resize();

  const pointer = new THREE.Vector2(), ray = new THREE.Raycaster();
  addEventListener('pointermove', e => pointer.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2));

  const run = fn => {
    let last = performance.now();
    renderer.setAnimationLoop(now => {
      const dt = Math.min((now - last) / 1000, .05); last = now;
      const t = reduced ? 0 : now / 1000;
      fn(t, dt);
      grade.uniforms.time.value = t;
      composer.render();
    });
  };
  return { renderer, scene, camera, bloomPass, grade, pointer, ray, run, resize, shift };
}
