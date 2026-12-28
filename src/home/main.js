// @ts-nocheck
// Home page: one swarm of light, one flick per scene. The text lives in content.js.
import * as THREE from 'three';
import { feature } from 'topojson-client';
import { geoEquirectangular, geoPath } from 'd3-geo';
import landUrl from 'world-atlas/land-110m.json?url';
import { createStage, reduced, isNarrow, clamp } from './stage.js';
import { STEPS } from './content.js';
import { cloud, speed, apart, people, quests, shopify, at, QUEST, SCALE, SPOT } from './shapes.js';

const GLOBE = 0, SHOP = 1, SPEED = 2, APART = 3, PEOPLE = 4, QUESTS = 5;

/* ── Text, rail, resume ── */
const cards = [...document.querySelectorAll('.step')], rail = [...document.querySelectorAll('.rail button')], dialog = document.querySelector('dialog');
/* Resume: the button swallows the picture, then the page opens out of it. Closing plays it backwards. */
const openBtn = document.getElementById('open');
let suckTo = 0, busy = false;   // read by the render loop
const wait = ms => new Promise(done => setTimeout(done, ms));
const reveal = back => {
  const b = openBtn.getBoundingClientRect(), at = `${b.x + b.width / 2}px ${b.y + b.height / 2}px`;
  const frames = [{ clipPath: `circle(0px at ${at})` }, { clipPath: `circle(${Math.hypot(innerWidth, innerHeight)}px at ${at})` }];
  return dialog.animate(back ? frames.reverse() : frames, { duration: back ? 420 : 650, easing: back ? 'cubic-bezier(.6,0,.9,.4)' : 'cubic-bezier(.3,.7,.2,1)', fill: 'both' }).finished;
};
async function resume(show) {
  if (busy || dialog.open === show) return;
  busy = true;
  try {
    if (reduced) show ? dialog.showModal() : dialog.close();
    else if (show) {
      openBtn.classList.add('pull'); suckTo = 1;
      await wait(620);
      openBtn.classList.remove('pull'); dialog.showModal(); dialog.scrollTop = 0;
      await reveal();
    } else {
      await reveal(true);
      dialog.close(); suckTo = 0;
    }
  } finally { dialog.getAnimations().forEach(a => a.cancel()); busy = false; }
}
openBtn.onclick = () => resume(true);
dialog.querySelector('.close').onclick = () => resume(false);
dialog.addEventListener('cancel', e => { e.preventDefault(); resume(false); });
if (location.hash === '#resume') dialog.showModal();   // links to the previous home page

/* In-app browsers (X, Telegram) sit in a sheet that treats a swipe on an unscrollable page as "close me".
   So on touch screens the page really scrolls, over an empty track. Everything visible is fixed, so this never
   shows: swipes still pick the scene below. At rest the track sits in its middle, with room both ways, except on
   the first scene, where it sits at the top so pulling down does what the app expects. */
const native = matchMedia('(pointer: coarse)').matches;
let touching = false, settleTimer = 0, lastY = 0;
const settle = (delay = 160) => {   // the default waits for the momentum to die down
  clearTimeout(settleTimer);
  settleTimer = setTimeout(() => {
    const top = step > 0 ? Math.round((document.documentElement.scrollHeight - innerHeight) / 2) : 0;
    if (touching || Math.abs(scrollY - top) <= 1) return;
    lastY = top;
    scrollTo({ top, behavior: 'instant' });
  }, delay);
};
if (native) {
  document.documentElement.classList.add('native');
  history.scrollRestoration = 'manual';
  document.body.insertAdjacentHTML('beforeend', '<div class="track"></div>');
}

let step = -1, onStep = () => {};
function go(n, instant) {
  n = clamp(n, 0, STEPS.length - 1);
  if (n === step) return;
  step = n;
  cards.forEach((el, i) => { el.classList.toggle('on', i === n); el.classList.toggle('past', i < n); el.inert = i !== n; });
  rail.forEach((el, i) => (i === n ? el.setAttribute('aria-current', 'step') : el.removeAttribute('aria-current')));
  document.documentElement.style.setProperty('--accent', STEPS[n].accent);
  history.replaceState(null, '', n ? '#' + STEPS[n].id : location.pathname + location.search);
  onStep(n, instant);
  if (native) settle();
}
rail.forEach((el, i) => (el.onclick = () => go(i)));

/* ── One gesture = one scene. Trackpad momentum must not skip scenes. ── */
let lockUntil = 0, lastT = 0, lastD = 0, acc = 0;
function flick(dy) {
  const now = performance.now(), d = Math.abs(dy);
  const fresh = now - lastT > 140;                 // a pause: new gesture
  const push = d > lastD * 1.5 && d > 12;          // speeding up again: a new flick inside the momentum tail
  if (fresh || Math.sign(dy) !== Math.sign(acc)) acc = 0;
  lastT = now; lastD = d;
  if (now < lockUntil) return;
  if (acc === Infinity || acc === -Infinity) { if (!push) return; acc = 0; }
  acc += dy;
  if (Math.abs(acc) >= 24) { go(step + Math.sign(acc)); used(Math.sign(acc)); }
}
// this gesture has moved a scene: ignore the rest of it
const used = dir => { acc = dir * Infinity; lastT = performance.now(); lockUntil = lastT + 420; };
addEventListener('wheel', e => {
  if (native || dialog.open || busy || e.ctrlKey) return;
  e.preventDefault();
  flick(e.deltaMode ? e.deltaY * 30 : e.deltaY);
}, { passive: false });
addEventListener('keydown', e => {
  if (dialog.open || busy || e.metaKey || e.ctrlKey || e.altKey) return;
  const inControl = e.target.closest('a,button');
  const n = { ArrowDown: step + 1, ArrowRight: step + 1, PageDown: step + 1, ArrowUp: step - 1, ArrowLeft: step - 1, PageUp: step - 1, Home: 0, End: STEPS.length - 1 }[e.key] ?? (e.key === ' ' && !inControl ? step + (e.shiftKey ? -1 : 1) : null);
  if (n !== null) { e.preventDefault(); go(n); }
});
let touch = null, swiped = false;
addEventListener('touchstart', e => { const p = e.touches[0]; touch = { x: p.clientX, y: p.clientY, card: e.target.closest('.step'), top: e.target.closest('.step')?.scrollTop }; }, { passive: true });
const onSwipe = e => {
  if (!touch || dialog.open || busy) return;
  const p = e.changedTouches[0], dx = p.clientX - touch.x, dy = p.clientY - touch.y;
  if (touch.card && touch.card.scrollTop !== touch.top) { touch = null; return; }   // reading a long card, not swiping
  if (Math.abs(dy) > 36 && Math.abs(dy) > Math.abs(dx) * 1.2) { const dir = dy < 0 ? 1 : -1; go(step + dir); used(dir); swiped = true; touch = null; }
};
for (const ev of ['touchmove', 'touchend']) addEventListener(ev, onSwipe, { passive: true });   // touchend: a flick too quick for touchmove
if (native) {
  addEventListener('touchstart', () => { touching = true; swiped = false; }, { passive: true });
  for (const ev of ['touchend', 'touchcancel']) addEventListener(ev, e => {
    touching = e.touches.length > 0;
    settle(swiped ? 0 : undefined);   // after a swipe, stop the glide at once
  }, { passive: true });
  // Some scrolling comes without touch events: a finger that lands during a glide, a trackpad, iPhone Mirroring.
  addEventListener('scroll', () => {
    const y = Math.max(0, scrollY), dy = y - lastY;   // the bounce at the top is not a swipe
    lastY = y;
    if (dy && !touching && !dialog.open && !busy) flick(dy);
    settle();
  }, { passive: true });
}
const fromHash = () => Math.max(0, STEPS.findIndex(s => '#' + s.id === location.hash));
addEventListener('hashchange', () => go(fromHash()));

const st = createStage({ fov: 38, bloom: [.6, .5, .15] });
if (st) {
  const { scene, camera, pointer } = st;
  scene.background = new THREE.Color('#05060b');
  const N = isNarrow() ? 18000 : 44000;
  const R = Math.random, TAU = Math.PI * 2;

  const RAD = 3.2;
  const ll = (lat, lon, r = RAD) => { const p = lat * Math.PI / 180, l = lon * Math.PI / 180; return new THREE.Vector3(Math.cos(p) * Math.sin(l), Math.sin(p), Math.cos(p) * Math.cos(l)).multiplyScalar(r); };

  await document.fonts.load('700 40px "JetBrains Mono"').catch(() => {});
  const world = cloud(N, STEPS[GLOBE].accent, () => new THREE.Vector3().randomDirection().multiplyScalar(RAD).toArray());
  const shapes = [world, shopify(N), speed(N), apart(N), people(N), quests(N)];
  // How each scene's moving parts move: [x, y, z, rotation] around a pivot. Part 0 is always still.
  const PARTS = 16, O = [0, 0, 0, 0], V0 = at(500, 500);
  const still = { pivots: [], move: () => [] };
  // one per side quest, in the order they are drawn
  const small = [
    { pivots: [V0, V0, at(640, 670), at(500, 420)], move: t => { const y = .12 + Math.sin(t * 1.1) * .16; return [O, [0, y, 0, 0], [0, y, 0, Math.sin(t * 1.6) * .2], [0, 0, 0, t * .16]]; } },
    { pivots: [V0, at(745, 420), at(500, 930), V0], move: t => [O, [0, Math.sin(t) * .1, 0, t * .6], [0, Math.abs(Math.sin(t * 2.4)) * .22, 0, Math.sin(t * 2.4) * .04], O] },
    { pivots: [V0, V0, V0, V0], move: t => [O, [0, -Math.max(0, Math.sin(t * 5)) * .16, 0, 0], [0, -Math.max(0, Math.sin(t * 5 + 2.4)) * .16, 0, 0], [0, Math.sin(t * 16) * .05, 0, Math.sin(t * 18) * .02]] },
    { pivots: [V0, V0, at(500, 560), at(500, 560)], move: t => { const k = .5 - .5 * Math.cos(t * .7), x = (k - .5) * 4.4, y = .86 + Math.sin(k * Math.PI) * 1.64, f = Math.sin(t * 5) * .32; return [O, O, [x, y, 0, -f - .1], [x, y, 0, f + .1]]; } },
  ];
  // same order as `shopify` in shapes.js: billing, pricing, fraud, disputes
  const work = [
    { pivots: [V0, at(505, 655), V0, V0], move: t => { const p = t % 3.2, up = p < .22 ? 1 - p / .22 : p > 2.7 ? (p - 2.7) / .5 : 0; return [O, [0, up * 1.3, up * 3, up * .3], [0, 0, 0, -t * .5], O]; } },
    { pivots: [V0, at(500, 70), V0, V0], move: t => { const k = Math.cos(t * 1.1), x = (.5 - .5 * Math.sign(k) * Math.abs(k) ** .35) * 4.68, y = Math.sin(t * 1.1) * .5; return [O, [0, 0, 0, Math.sin(t * 1.6) * .16], [x, y, 0, 0], [-x, -y, 0, 0]]; } },
    { pivots: [V0, V0, at(150, 400), at(150, 660)], move: t => { const hit = o => { const p = (t * .55 + o) % 1; return p < .4 ? (p / .4) ** 2 * 1.05 : 1.05 - Math.sin((p - .4) / .6 * Math.PI / 2) * 1.05; }, a = hit(0), b = hit(.5); return [O, [0, Math.sin(t * 2) * .95, 0, 0], [a, 0, 0, a * .3], [b * 1.35, 0, 0, -b * 2]]; } },
    { pivots: [V0, at(500, 260), at(180, 260), at(820, 260)], move: t => { const a = Math.sin(t * 1.1) * .2, y = 320 * .0078 * Math.sin(a), x = 320 * .0078 * (1 - Math.cos(a)); return [O, [0, 0, 0, a], [x, -y, 0, 0], [-x, y, 0, 0]]; } },
  ];
  const four = list => ({
    pivots: list.flatMap((m, q) => m.pivots.map(v => v.clone().multiplyScalar(SCALE).add(new THREE.Vector3(...SPOT[q], 0)))),
    move: t => list.flatMap(m => m.move(t).map(([x, y, z, r]) => [x * SCALE, y * SCALE, z * SCALE, r])),
  });
  // Taken apart: whole, trembling, burst, hanging in pieces, snapped back. `since` = when this round began.
  let now = 0, since = 0;
  const CYCLE = 8.5, BURST = 1.5;
  const open = t => {
    if (reduced) return 1;
    const p = (t - since) % CYCLE;
    if (p < BURST) return 0;
    if (p < 7.4) { const k = Math.min(1, (p - BURST) / .75) - 1; return 1 + 2.4 * k * k * k + 1.4 * k * k; } // overshoots, then settles
    return Math.max(0, 1 - ((p - 7.4) / .45) ** 3);
  };
  const boom = t => { const p = (t - since) % CYCLE - BURST; return reduced || p < 0 ? 0 : Math.exp(-p * 4); };
  // where each piece flies: x, y, z, spin
  const FLY = [O, [-1.5, .1, -1, .12], [1.5, -.1, -1, -.12], [.5, 1.5, .8, .06], [-2, 1.75, .6, .26], [1.7, 1.35, .8, -.13], [2, -1.05, 1, .3], [-1.7, -1.35, .9, -.28], [-.1, -1.6, 1.2, .14], [1.5, -1.5, .7, .32], [0, 0, -2.8, 0], [-.05, .15, 1.5, 0]];
  const motion = {
    [APART]: {
      pivots: [V0, at(300, 500), at(700, 500), at(500, 226), at(320, 415), at(670, 395), at(675, 571), at(272, 722), at(500, 722), at(728, 722), V0, V0],
      move: t => {
        const e = open(t), p = (t - since) % CYCLE, shake = !reduced && p > .8 && p < BURST ? (p - .8) * .13 : 0;
        return FLY.map(([x, y, z, r], i) => { const f = e * Math.sin(t * 1.1 + i * 1.7) * .09; return [x * e + Math.sin(t * 71 + i * 9) * shake, y * e + f + Math.cos(t * 83 + i * 5) * shake, z * e, (r + f * .5) * e]; });
      },
    },
    [SPEED]: { pivots: [V0, at(745, 465), V0], move: t => [O, [0, 0, 0, -t * 5], [((t * 1.1) % 1) ** 2 * 5.35, 0, 0, 0]] },
    [PEOPLE]: { pivots: [], move: t => [O, [0, Math.max(0, Math.sin(t * 2)) * .16, 0, 0], [0, Math.max(0, -Math.sin(t * 2)) * .16, 0, 0], [Math.sin(t * .55) * 2.9, Math.sin(t * 1.25) * .85, 0, 0]] },
    [SHOP]: four(work), [QUESTS]: four(small),
  };
  const motionOf = i => motion[i] || still;

  // `a` is where every particle is leaving from, `b` where it is going
  const geo = new THREE.BufferGeometry();
  const attr = (name, size) => { const x = new THREE.BufferAttribute(new Float32Array(N * size), size); geo.setAttribute(name, x); return x; };
  const A = { pos: attr('position', 3), col: attr('ca', 3), part: attr('pa', 1) }, B = { pos: attr('to', 3), col: attr('cb', 3), part: attr('pb', 1) };
  const seed = attr('seed', 1); seed.array.forEach((_, i) => (seed.array[i] = R()));
  const put = (dst, src) => { for (const k of ['pos', 'col', 'part']) { dst[k].array.set(src[k]); dst[k].needsUpdate = true; } };
  const vec4s = () => ({ value: Array.from({ length: PARTS }, () => new THREE.Vector4()) }), vec3s = () => ({ value: Array.from({ length: PARTS }, () => new THREE.Vector3()) });
  const uni = { k: { value: 1 }, time: { value: 0 }, mouse: { value: new THREE.Vector3(99, 99, 0) }, size: { value: (isNarrow() ? 50 : 50) * st.renderer.getPixelRatio() / 2 }, ma: vec4s(), mb: vec4s(), va: vec3s(), vb: vec3s(), gain: { value: new Array(PARTS).fill(1) }, suck: { value: 0 }, hole: { value: new THREE.Vector3() } };
  const swarm = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: uni, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 to,ca,cb;attribute float seed,pa,pb;uniform float k,time,size;uniform vec3 mouse;uniform vec4 ma[16],mb[16];uniform vec3 va[16],vb[16];uniform float gain[16];uniform float suck;uniform vec3 hole;varying vec3 col;varying float a;
      vec3 mv(vec3 p,vec4 m,vec3 c){p-=c;float s=sin(m.w),o=cos(m.w);p.xy=mat2(o,s,-s,o)*p.xy;return p+c+m.xyz;}
      void main(){
        float t=clamp(k*1.35-seed*.35,0.,1.);t=t*t*(3.-2.*t);
        int ia=int(pa+.5),ib=int(pb+.5);
        vec3 p=mix(mv(position,ma[ia],va[ia]),mv(to,mb[ib],vb[ib]),t);
        float s=sin(t*3.14159);
        p+=s*1.5*vec3(sin(seed*91.+p.y*1.3),cos(seed*53.+p.z),sin(seed*27.+p.x));
        p+=.018*vec3(sin(time*2.+seed*40.),cos(time*1.7+seed*70.),sin(time+seed*20.));
        vec4 w=modelMatrix*vec4(p,1.);
        vec2 d=w.xy-mouse.xy;float f=smoothstep(1.1,0.,length(d));w.xy+=normalize(d+1e-4)*f*.5;
        float q=clamp(suck*1.6-seed*.6,0.,1.);q=q*q*q;
        vec2 h=w.xy-hole.xy;float c=cos(q*2.2),n=sin(q*2.2);w.xyz=vec3(hole.xy+mat2(c,n,-n,c)*h*(1.-q),w.z*(1.-q));
        vec4 e=viewMatrix*w;gl_Position=projectionMatrix*e;
        gl_PointSize=size*(.45+seed*.9)/-e.z;
        col=mix(ca,cb,t)+f*.25;a=(.5+.5*seed)*mix(1.,gain[ib],t);
      }`,
    fragmentShader: `varying vec3 col;varying float a;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(col,a*smoothstep(.5,.05,d));}`,
  }));
  swarm.frustumCulled = false;
  const hub = new THREE.Group(); hub.add(swarm); scene.add(hub);

  // Interrupted mid-morph? Freeze particles where they are now, and leave from there.
  function bake() {
    const k = uni.k.value, p = new THREE.Vector3(), q = new THREE.Vector3();
    const move = (v, m, c) => { v.sub(c); const s = Math.sin(m.w), o = Math.cos(m.w), x = v.x; v.x = o * x - s * v.y; v.y = s * x + o * v.y; return v.add(c).add(m); };
    for (let i = 0; i < N; i++) {
      const sd = seed.array[i], ia = A.part.array[i], ib = B.part.array[i];
      let t = clamp(k * 1.35 - sd * .35, 0, 1); t = t * t * (3 - 2 * t);
      move(p.fromArray(A.pos.array, i * 3), uni.ma.value[ia], uni.va.value[ia]).lerp(move(q.fromArray(B.pos.array, i * 3), uni.mb.value[ib], uni.vb.value[ib]), t);
      const s = Math.sin(t * Math.PI) * 1.5;
      if (s > .001) { const { x, y, z } = p; p.x += s * Math.sin(sd * 91 + y * 1.3); p.y += s * Math.cos(sd * 53 + z); p.z += s * Math.sin(sd * 27 + x); }
      p.toArray(A.pos.array, i * 3); A.part.array[i] = 0;
      for (let c = 0; c < 3; c++) A.col.array[i * 3 + c] += (B.col.array[i * 3 + c] - A.col.array[i * 3 + c]) * t;
    }
    for (const x of Object.values(A)) x.needsUpdate = true;
  }
  let focus = -1, leaving = still, target = 0;
  onStep = (n, instant) => {
    focus = -1;
    if (!instant) bake();
    leaving = still; target = n; since = now;
    put(B, shapes[n]);
    uni.k.value = instant || reduced ? 1 : 0;
  };

  // globe dressing: dark core, rim light, arcs with comets
  const globe = new THREE.Group(); hub.add(globe);
  const core = new THREE.Mesh(new THREE.SphereGeometry(RAD * .985, 64, 64), new THREE.MeshBasicMaterial({ color: '#081018' }));
  const rim = new THREE.Mesh(new THREE.SphereGeometry(RAD * 1.13, 64, 64), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, uniforms: { o: { value: 0 } },
    vertexShader: 'varying vec3 n;varying vec3 v;void main(){n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
    fragmentShader: 'uniform float o;varying vec3 n;varying vec3 v;void main(){float f=pow(clamp(-dot(n,v),0.,1.),2.5);gl_FragColor=vec4(.25,.8,.75,f*o*1.4);}',
  }));
  globe.add(core, rim);
  const TEH = [35.7, 51.4], YVR = [49.28, -123.12];
  const arcs = [[TEH, YVR, '#ffc53d'], ...[[51.5, -.1], [35.7, 139.7], [-33.9, 151.2], [-23.5, -46.6], [1.35, 103.8]].map(to => [YVR, to, '#6fe0c4'])].map(([a, b, color], i) => {
    const A = ll(...a, 1), B = ll(...b, 1), ang = A.angleTo(B), axis = new THREE.Vector3().crossVectors(A, B).normalize();
    const pts = [...Array(80)].map((_, j) => { const f = j / 79; return A.clone().applyAxisAngle(axis, ang * f).multiplyScalar(RAD * (1.005 + Math.sin(f * Math.PI) * ang * .11)); });
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 90, i ? .008 : .02, 6), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0 }));
    const comet = new THREE.Mesh(new THREE.SphereGeometry(i ? .045 : .08), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    globe.add(tube, comet); return { curve, tube, comet, i };
  });
  [TEH, YVR].forEach(c => { const m = new THREE.Mesh(new THREE.SphereGeometry(.07), new THREE.MeshBasicMaterial({ color: '#ffe3a0' })); m.position.copy(ll(...c, RAD * 1.01)); globe.add(m); });

  // face the middle of the Tehran -> Vancouver great circle (over the pole)
  const home = new THREE.Quaternion().setFromUnitVectors(ll(...TEH, 1).add(ll(...YVR, 1)).normalize(), new THREE.Vector3(0, 0, 1));

  // point at a side quest and the other three step back
  document.querySelectorAll('.quest').forEach(el => {
    const on = () => (focus = +el.dataset.q), off = () => (focus = -1);
    el.addEventListener('mouseenter', on); el.addEventListener('focus', on); el.addEventListener('mouseleave', off); el.addEventListener('blur', off);
  });
  addEventListener('pointerdown', e => { if (e.target.id === 'gl' && target === APART) since = now - (open(now) > .5 ? 7.4 : BURST); });
  let hovering = false;
  addEventListener('pointermove', e => (hovering = e.pointerType === 'mouse'));
  document.addEventListener('pointerleave', () => (hovering = false));
  let dragX = 0, dragging = null, g = 0, dist = 13.5;
  addEventListener('pointerdown', e => { if (e.target.id === 'gl') dragging = e.clientX; });
  addEventListener('pointermove', e => { if (dragging !== null) { dragX += (e.clientX - dragging) * .006; dragging = e.clientX; } });
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => (dragging = null));

  // replace the plain sphere with real coastlines once loaded
  fetch(landUrl).then(r => r.json()).then(topo => {
    const W = 720, H = 360, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.beginPath(); geoPath(geoEquirectangular().scale(W / TAU).translate([W / 2, H / 2]), cx)(feature(topo, topo.objects.land)); cx.fill();
    const px = cx.getImageData(0, 0, W, H).data;
    for (let i = 0; i < N; i++) {
      let lat, lon;
      do { lon = R() * 360 - 180; lat = Math.asin(R() * 2 - 1) * 180 / Math.PI; }
      while (!px[((Math.min(H - 1, ((90 - lat) / 180 * H) | 0)) * W + ((lon + 180) / 360 * W | 0)) * 4 + 3]);
      world.pos.set(ll(lat, lon).toArray(), i * 3);
    }
    if (target === GLOBE) put(B, world);
  });

  go(fromHash(), true);
  let tilt = 0;
  const RIGHT = new THREE.Vector3(1, 0, 0), pitchQ = new THREE.Quaternion();
  const spinQ = new THREE.Quaternion(), flatQ = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
  const pose = (m, mu, vu, t) => { const v = m.move(t); for (let i = 0; i < PARTS; i++) { mu.value[i].fromArray(v[i] || O); vu.value[i].copy(m.pivots[i] || V0); } };
  st.run((t, dt) => {
    now = t;
    uni.k.value = Math.min(1, uni.k.value + dt / .95); uni.time.value = t;
    pose(leaving, uni.ma, uni.va, t); pose(motionOf(target), uni.mb, uni.vb, t);
    const ease = reduced ? 1 : 1 - Math.pow(.006, dt);
    g += ((target === GLOBE ? 1 : 0) - g) * ease;
    globe.visible = g > .02; rim.material.uniforms.o.value = g; core.scale.setScalar(Math.max(.001, g));
    const turn = target === SPEED ? .25 : .13, torn = target === APART ? open(t) : 0, hit = target === APART ? boom(t) : 0;
    st.bloomPass.strength = .6 + hit * 1.1; st.grade.uniforms.ca.value = .0016 + hit * .012;
    for (let i = 0; i < PARTS; i++) uni.gain.value[i] += (((target !== QUESTS && target !== SHOP) || focus < 0 || Math.floor(i / QUEST) === focus ? 1 : .22) - uni.gain.value[i]) * ease;
    if (target === APART) { uni.gain.value[10] = clamp(torn, 0, 1) * .4; uni.gain.value[11] = clamp(torn, 0, 1) * (1.5 + (reduced ? 0 : Math.sin(t * 9) * .35)); }
    tilt += (torn - tilt) * ease;
    flatQ.setFromAxisAngle(UP, Math.sin(t * .45) * turn + pointer.x * .2 + tilt * .27).premultiply(pitchQ.setFromAxisAngle(RIGHT, tilt * .12));
    spinQ.setFromAxisAngle(UP, dragX + Math.sin(t * .15) * .2).multiply(home);
    hub.quaternion.copy(flatQ).slerp(spinQ, g);
    arcs.forEach(({ curve, tube, comet, i }) => { tube.material.opacity = g * (i ? .5 : .95); comet.position.copy(curve.getPoint((t * (i ? .18 : .1) + i * .21) % 1)); comet.visible = g > .6; });
    dist += ((isNarrow() ? 24 : 13.5) * (1 + tilt * .16) - dist) * ease; camera.position.set(0, 0, dist); camera.lookAt(0, 0, 0);
    const h = Math.tan(19 * Math.PI / 180) * dist, w = h * camera.aspect;
    // the button's place on screen, as a point in the scene
    const b = openBtn.getBoundingClientRect(), hx = (b.x + b.width / 2) / innerWidth * 2 - 1, hy = 1 - (b.y + b.height / 2) / innerHeight * 2;
    uni.hole.value.set(hx * w - (isNarrow() ? 0 : w * .4), hy * h - (isNarrow() ? h * .4 : 0), 0);
    const sk = uni.suck; sk.value = suckTo ? Math.min(1, sk.value + dt / .6) : Math.max(0, sk.value - dt / .7);
    globe.scale.setScalar(Math.max(.001, 1 - sk.value * 1.6));
    if (!hovering) uni.mouse.value.set(99, 99, 0);
    else uni.mouse.value.set(pointer.x * w - (isNarrow() ? 0 : w * .4), pointer.y * h - (isNarrow() ? h * .4 : 0), 0);
  });
} else go(fromHash(), true);
