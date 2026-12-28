// @ts-nocheck
// Every picture is a cloud of N points: { pos, col, part }. `part` picks one of the moving pieces.
import * as THREE from 'three';
const R = Math.random, TAU = Math.PI * 2;
const j = s => (R() - .5) * s;

export function cloud(N, color, fn) {
  const c = new THREE.Color(color), pos = new Float32Array(N * 3), col = new Float32Array(N * 3), part = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos.set(fn(i), i * 3); c.toArray(col, i * 3); }
  return { pos, col, part };
}

// Draw layers on a 1000x1000 canvas, then scatter points over the ink. Alpha = density, colour = colour.
const S = 7.8 / 1000;
export const at = (x, y) => new THREE.Vector3((x - 500) * S, (500 - y) * S, 0);
function art(N, layers) {
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), part = new Float32Array(N);
  const total = layers.reduce((s, l) => s + l.w, 0), c = new THREE.Color();
  let i = 0;
  layers.forEach((l, li) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 1000;
    const g = cv.getContext('2d', { willReadFrequently: true });
    g.lineCap = g.lineJoin = 'round'; g.lineWidth = 7;
    l.draw(g);
    const px = g.getImageData(0, 0, 1000, 1000).data, cum = [], ids = []; let sum = 0;
    for (let k = 0; k < 1e6; k++) { const a = px[k * 4 + 3]; if (a > 8) { sum += a; cum.push(sum); ids.push(k); } }
    const end = li === layers.length - 1 ? N : Math.min(N, i + Math.round(N * l.w / total));
    for (; i < end; i++) {
      const r = R() * sum; let lo = 0, hi = cum.length - 1;
      while (lo < hi) { const m = (lo + hi) >> 1; cum[m] < r ? lo = m + 1 : hi = m; }
      const k = ids[lo], v = at(k % 1000 + R(), Math.floor(k / 1000) + R());
      v.z = (l.z || 0) + j(l.depth ?? .12);
      if (l.tilt) l.tilt(v);
      v.toArray(pos, i * 3);
      c.setRGB(px[k * 4] / 255, px[k * 4 + 1] / 255, px[k * 4 + 2] / 255, THREE.SRGBColorSpace).toArray(col, i * 3);
      part[i] = l.part || 0;
    }
  });
  return { pos, col, part };
}
const stroke = (g, color, a, fn, w = 7) => { g.globalAlpha = a; g.strokeStyle = color; g.lineWidth = w; g.beginPath(); fn(g); g.stroke(); g.globalAlpha = 1; };
const fill = (g, color, a, fn) => { g.globalAlpha = a; g.fillStyle = color; g.beginPath(); fn(g); g.fill(); g.globalAlpha = 1; };
const both = (g, color, a, fn, w) => { fill(g, color, a, fn); stroke(g, color, 1, fn, w); };

/* ── ZenCats: a meditating cat, floating over a lotus ── */
export const zencat = N => art(N, [
  { w: 2.6, draw: g => {
    for (const [dx, rot, h] of [[-190, -1.05, 170], [190, 1.05, 170], [-110, -.6, 200], [110, .6, 200], [0, 0, 215]]) {
      g.save(); g.translate(500 + dx * .55, 880); g.rotate(rot);
      both(g, '#ff7fb0', .16, c => { c.moveTo(0, 0); c.bezierCurveTo(-75, -h * .4, -50, -h * .8, 0, -h); c.bezierCurveTo(50, -h * .8, 75, -h * .4, 0, 0); }); g.restore();
    }
    [210, 300, 390].forEach((r, i) => stroke(g, '#5fd0e0', .8 - i * .22, c => c.ellipse(500, 905, r, r * .14, 0, 0, TAU), 4));
  } },
  { part: 1, w: 6, z: .3, draw: g => {
    const o = '#ffa95c', d = '#e86f2c', cream = '#ffe9cf';
    both(g, o, .2, c => { c.moveTo(405, 430); c.bezierCurveTo(330, 520, 330, 640, 350, 690); c.lineTo(650, 690); c.bezierCurveTo(670, 640, 670, 520, 595, 430); });       // body
    both(g, o, .26, c => c.ellipse(500, 700, 225, 52, 0, 0, TAU));                                                                                                        // crossed legs
    stroke(g, d, 1, c => { c.moveTo(330, 700); c.quadraticCurveTo(480, 740, 610, 690); });
    fill(g, cream, .3, c => c.ellipse(500, 575, 78, 100, 0, 0, TAU));                                                                                                     // belly
    [[-1, 330], [1, 670]].forEach(([s, x]) => { stroke(g, o, 1, c => { c.moveTo(500 + s * 125, 500); c.quadraticCurveTo(500 + s * 225, 590, x, 665); }, 9); both(g, cream, .5, c => c.arc(x, 672, 22, 0, TAU)); });
    both(g, o, .22, c => c.ellipse(500, 325, 150, 122, 0, 0, TAU));                                                                                                       // head
    [-1, 1].forEach(s => { both(g, o, .25, c => { c.moveTo(500 + s * 138, 280); c.lineTo(500 + s * 132, 150); c.lineTo(500 + s * 48, 212); }); fill(g, '#ff8fb0', .5, c => { c.moveTo(500 + s * 120, 245); c.lineTo(500 + s * 118, 180); c.lineTo(500 + s * 72, 214); });
      stroke(g, '#ffffff', 1, c => c.arc(500 + s * 62, 312, 27, .15 * Math.PI, .85 * Math.PI), 10);                                                                         // closed eyes
      [-8, 14].forEach(dy => stroke(g, cream, .8, c => { c.moveTo(500 + s * 85, 362 + dy * .5); c.lineTo(500 + s * 190, 350 + dy * 1.6); }, 3)); });
    fill(g, '#ff7fa0', 1, c => c.arc(500, 354, 11, 0, TAU));
    stroke(g, cream, 1, c => { c.arc(484, 368, 16, 0, Math.PI); c.moveTo(532, 368); c.arc(516, 368, 16, 0, Math.PI); }, 5);
    [-28, 0, 28].forEach(x => stroke(g, d, 1, c => { c.moveTo(500 + x, 215); c.lineTo(500 + x * .8, 254 - Math.abs(x) * .3); }, 9));                                         // stripes
  } },
  { part: 2, w: .9, z: .1, draw: g => stroke(g, '#ffa95c', 1, c => { c.moveTo(640, 670); c.bezierCurveTo(800, 690, 830, 560, 770, 480); }, 26) },
  { part: 3, w: 1.6, z: -.8, draw: g => {
    stroke(g, '#c9a4ff', .9, c => c.arc(500, 420, 330, 0, TAU), 4);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, x = 500 + Math.cos(a) * 330, y = 420 + Math.sin(a) * 330; both(g, i % 3 ? '#c9a4ff' : '#7fe0ff', .5, c => { for (let k = 0; k < 6; k++) c.lineTo(x + Math.cos(k / 6 * TAU) * 20, y + Math.sin(k / 6 * TAU) * 20); c.closePath(); }, 4); } // the "chain"
  } },
]);

/* ── Teaching: chalkboard, React atom, a row of students (drawn small, so big chalk) ── */
export const classroom = N => art(N, [
  { w: 2.4, draw: g => {
    const rr = c => c.roundRect(110, 130, 780, 500, 18);
    fill(g, '#2f9c74', .05, rr); stroke(g, '#d9975a', 1, rr, 14); stroke(g, '#d9975a', 1, c => { c.moveTo(150, 655); c.lineTo(850, 655); }, 10);
  } },
  { w: 5, depth: .02, draw: g => {
    const t = (s, x, y, color, z) => { g.font = `700 ${z}px "JetBrains Mono",monospace`; g.fillStyle = color; g.fillText(s, x, y); };
    t('<React/>', 160, 285, '#8dffb8', 100); t('40 hours', 160, 430, '#ffffff', 84); t('x 2', 160, 570, '#ffd866', 100);
  } },
  { part: 1, w: 1.8, z: 1.1, draw: g => { for (let i = 0; i < 3; i++) stroke(g, '#61dafb', 1, c => c.ellipse(745, 420, 118, 44, i * Math.PI / 3, 0, TAU), 6); fill(g, '#ffffff', 1, c => c.arc(745, 420, 17, 0, TAU)); } },
  { part: 0, w: 2.4, z: 1.4, draw: g => [180, 340, 660, 820].forEach((x, i) => { const c1 = ['#ffb37a', '#b39dff', '#7fe0c4', '#ff9fc0'][i]; both(g, c1, .2, c => c.arc(x, 775, 42, 0, TAU)); both(g, c1, .14, c => { c.moveTo(x - 78, 930); c.quadraticCurveTo(x - 72, 832, x, 832); c.quadraticCurveTo(x + 72, 832, x + 78, 930); }); }) },
  { part: 2, w: .9, z: 1.4, draw: g => { both(g, '#ffe07a', .25, c => c.arc(500, 775, 42, 0, TAU)); both(g, '#ffe07a', .16, c => { c.moveTo(422, 930); c.quadraticCurveTo(428, 832, 500, 832); c.quadraticCurveTo(572, 832, 578, 930); }); stroke(g, '#ffe07a', 1, c => { c.moveTo(560, 860); c.lineTo(588, 700); }, 16); fill(g, '#ffffff', 1, c => c.arc(589, 688, 15, 0, TAU)); } }, // hand up
]);

/* ── Hardware: a mechanical keyboard and a tiny usage monitor ── */
const lay = v => { const y = v.y + 1.7, z = v.z; v.y = -1.75 + y * .5 + z * .85; v.z = .9 - y * .85 + z * .5; };
const keyLayer = (part, z, w, pick, color) => ({ part, z, w, depth: .04, tilt: lay, draw: g => {
  let n = 0;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 11; c++, n++) if (pick(n, r, c)) both(g, color(n, r, c), .22, p => p.roundRect(118 + c * 70, 560 + r * 72, 58, 60, 12), 6);
  if (part === 1) both(g, '#ffd23f', .3, p => p.roundRect(300, 848, 400, 56, 14), 6);
} });
export const hardware = N => art(N, [
  { w: 1.5, tilt: lay, z: -.12, draw: g => both(g, '#8fa8e8', .03, c => c.roundRect(88, 532, 826, 398, 34), 9) },
  keyLayer(1, .16, 2.6, n => n % 3 === 0, () => '#f3ecff'),
  keyLayer(2, .16, 2.6, n => n % 3 === 1, (n, r) => r ? '#9fb6ff' : '#ff8a65'),
  keyLayer(0, .16, 2.4, n => n % 3 === 2, () => '#d7e0ff'),
  { w: 3.2, z: -.6, draw: g => {
    both(g, '#f3ecff', .03, c => c.roundRect(340, 110, 320, 270, 40), 11); stroke(g, '#56ffa0', .8, c => c.roundRect(372, 142, 256, 176, 16), 5);
    [40, 72, 58, 104, 88, 128].forEach((h, i) => fill(g, i > 4 ? '#ffd23f' : '#56ffa0', .9, c => c.roundRect(392 + i * 38, 304 - h, 24, h, 5)));
    g.font = '700 40px "JetBrains Mono",monospace'; g.fillStyle = '#f3ecff'; g.fillText('usage', 440, 360);
    stroke(g, '#f3ecff', 1, c => { c.moveTo(440, 386); c.lineTo(415, 430); c.lineTo(585, 430); c.lineTo(560, 386); }, 8);
    stroke(g, '#8fa8e8', .9, c => { c.moveTo(500, 432); c.bezierCurveTo(500, 480, 640, 460, 640, 520); }, 5);
  } },
  { part: 3, w: .8, z: -.6, draw: g => [-1, 1].forEach(s => [40, 80, 120].forEach((r, i) => stroke(g, '#ffd23f', 1 - i * .28, c => { const a = s < 0 ? Math.PI : 0; c.arc(500 + s * 180, 240, r, a - .55, a + .55); }, 7))) }, // beep
]);

/* ── Lendbook: a book flying from one home's shelf to another's armchair ── */
const house = (g, x, color) => { both(g, color, .04, c => { c.moveTo(x - 150, 560); c.lineTo(x, 430); c.lineTo(x + 150, 560); c.lineTo(x + 150, 850); c.lineTo(x - 150, 850); c.closePath(); }, 9); };
export const lending = N => art(N, [
  { w: 6, draw: g => {
    house(g, 220, '#ffb37a'); house(g, 780, '#7fe0c4');
    const cols = ['#ff7a7a', '#ffd23f', '#8fa8e8', '#7fe0c4', '#ff9fc0', '#ffb37a'];
    [660, 750, 838].forEach((y, r) => { stroke(g, '#d9975a', 1, c => { c.moveTo(105, y); c.lineTo(335, y); }, 6);
      for (let i = 0; i < 9; i++) { if (r === 0 && (i === 4 || i === 5)) continue; const h = 48 + (i * 7 + r * 5) % 20; both(g, cols[(i + r * 2) % 6], .45, c => c.rect(112 + i * 25, y - 4 - h, 17, h), 3); } }); // a gap where the book was
    both(g, '#7fe0c4', .25, c => c.roundRect(700, 690, 130, 90, 24)); both(g, '#7fe0c4', .2, c => c.roundRect(684, 760, 162, 54, 18)); stroke(g, '#7fe0c4', 1, c => { c.moveTo(702, 816); c.lineTo(702, 846); c.moveTo(828, 816); c.lineTo(828, 846); }); // armchair
    stroke(g, '#ffe9a8', 1, c => { c.moveTo(885, 846); c.lineTo(885, 660); }, 6); both(g, '#ffe07a', .6, c => { c.moveTo(860, 660); c.lineTo(910, 660); c.lineTo(898, 615); c.lineTo(872, 615); c.closePath(); }, 5); // lamp
    for (let i = 1; i < 22; i++) { const k = i / 22, x = 220 + 560 * k, y = 400 - Math.sin(k * Math.PI) * 210; fill(g, '#ffffff', .75, c => c.arc(x, y, 4.5, 0, TAU)); }
    stroke(g, '#5a6a8a', .6, c => { c.moveTo(40, 852); c.lineTo(960, 852); }, 4);
  } },
  ...[[2, -1], [3, 1]].map(([part, s]) => ({ part, w: 1.7, z: .8, draw: g => {
    both(g, '#fff6e0', .35, c => { c.moveTo(500, 500); c.quadraticCurveTo(500 + s * 60, 455, 500 + s * 135, 480); c.lineTo(500 + s * 135, 600); c.quadraticCurveTo(500 + s * 60, 575, 500, 620); c.closePath(); }, 7);
    [0, 1, 2].forEach(i => stroke(g, '#ff7a7a', .9, c => { c.moveTo(500 + s * 28, 520 + i * 26); c.quadraticCurveTo(500 + s * 65, 497 + i * 26, 500 + s * 112, 508 + i * 26); }, 5));
  } })),
]);

/* ── Speed: a page, a stopwatch, and the build that went from 70s to 600ms ── */
export const speed = N => art(N, [
  { w: 3, draw: g => {
    stroke(g, '#6fd3ff', 1, c => c.roundRect(50, 150, 900, 690, 26), 11); stroke(g, '#6fd3ff', 1, c => { c.moveTo(50, 240); c.lineTo(950, 240); });
    ['#ff7a7a', '#ffd23f', '#56ffa0'].forEach((c, i) => fill(g, c, 1, k => k.arc(100 + i * 46, 196, 14, 0, TAU)));
    stroke(g, '#ffffff', 1, c => c.arc(745, 465, 135, 0, TAU), 11); stroke(g, '#ffffff', 1, c => { c.moveTo(745, 330); c.lineTo(745, 298); c.moveTo(715, 296); c.lineTo(775, 296); c.moveTo(848, 362); c.lineTo(870, 340); }, 13);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; stroke(g, '#6fd3ff', 1, c => { c.moveTo(745 + Math.cos(a) * 104, 465 + Math.sin(a) * 104); c.lineTo(745 + Math.cos(a) * 118, 465 + Math.sin(a) * 118); }, 6); }
    stroke(g, '#6fd3ff', .5, c => c.roundRect(100, 715, 800, 56, 28), 6);
  } },
  { w: 4, depth: .02, draw: g => {
    g.font = '700 110px "JetBrains Mono",monospace'; g.fillStyle = '#7f93b8'; g.fillText('70s', 105, 400); stroke(g, '#ff7a7a', 1, c => { c.moveTo(90, 372); c.lineTo(325, 350); }, 13);
    g.font = '700 150px "JetBrains Mono",monospace'; g.fillStyle = '#ffd23f'; g.fillText('600ms', 100, 610);
  } },
  { part: 1, w: .7, z: .2, draw: g => { stroke(g, '#ffd23f', 1, c => { c.moveTo(745, 485); c.lineTo(745, 368); }, 15); fill(g, '#ffd23f', 1, c => c.arc(745, 465, 17, 0, TAU)); } },
  { part: 2, w: .9, z: .1, draw: g => { fill(g, '#ffd23f', 1, c => c.roundRect(112, 727, 90, 32, 16)); [0, 1, 2].forEach(i => stroke(g, '#ffd23f', .5, c => { c.moveTo(104 - i * 12, 732 + i * 11); c.lineTo(60 - i * 20, 732 + i * 11); }, 5)); } },
]);

/* ── People: a lead with a team of 5, and a hundred candidates under the lens ── */
const person = (g, x, y, k, color) => { both(g, color, .3, c => c.arc(x, y, 34 * k, 0, TAU), 8 * k); both(g, color, .18, c => { c.moveTo(x - 60 * k, y + 118 * k); c.quadraticCurveTo(x - 56 * k, y + 48 * k, x, y + 48 * k); c.quadraticCurveTo(x + 56 * k, y + 48 * k, x + 60 * k, y + 118 * k); c.closePath(); }, 8 * k); };
const TEAM = [[120, '#ffb37a'], [310, '#8fa8e8'], [500, '#7fe0c4'], [690, '#ff9fc0'], [880, '#ffe07a']];
export const people = N => art(N, [
  { w: 2.2, draw: g => { person(g, 500, 90, 1.15, '#c9a4ff'); TEAM.forEach(([x, c1]) => stroke(g, c1, .9, c => { c.moveTo(500, 236); c.bezierCurveTo(500, 300, x, 250, x, 318); }, 5)); } },
  ...[0, 1].map(k => ({ part: 1 + k, w: 1.7, z: .3, draw: g => TEAM.forEach(([x, c], i) => i % 2 === k && person(g, x, 365, .95, c)) })),
  { w: 4.4, depth: .03, draw: g => { for (let r = 0; r < 5; r++) for (let i = 0; i < 20; i++) { const x = 44 + i * 48, y = 590 + r * 78; fill(g, '#8d86b8', .9, c => c.arc(x, y, 10, 0, TAU)); fill(g, '#8d86b8', .7, c => c.roundRect(x - 13, y + 15, 26, 28, [13, 13, 3, 3])); } } }, // exactly 100
  { part: 3, w: 1.5, z: .9, draw: g => { fill(g, '#ffd23f', .06, c => c.arc(500, 750, 92, 0, TAU)); stroke(g, '#ffd23f', 1, c => c.arc(500, 750, 92, 0, TAU), 13); stroke(g, '#ffd23f', 1, c => { c.moveTo(567, 817); c.lineTo(640, 890); }, 24); } },
]);

/* ── Side quests: four small worlds in one picture ── */
export const QUEST = 4, SCALE = .47, SPOT = [[-1.9, 1.95], [1.9, 1.95], [-1.9, -1.95], [1.9, -1.95]]; // parts per quest, size, places
const four = (N, draws) => {
  const n = Math.floor(N / 4), out = { pos: new Float32Array(N * 3), col: new Float32Array(N * 3), part: new Float32Array(N) };
  draws.forEach((draw, q) => {
    const m = q === 3 ? N - n * 3 : n, c = draw(m), o = q * n;
    for (let i = 0; i < m; i++) { for (let k = 0; k < 3; k++) out.pos[(o + i) * 3 + k] = c.pos[i * 3 + k] * SCALE + (SPOT[q][k] || 0); out.part[o + i] = c.part[i] + q * QUEST; }
    out.col.set(c.col, o * 3);
  });
  return out;
};
export const quests = N => four(N, [zencat, classroom, hardware, lending]);

/* ── Shopify: disputes, fraud, pricing, billing ── */
const coin = (g, x, y, r, sign, color) => { both(g, color, .14, c => c.arc(x, y, r, 0, TAU), 13); g.textAlign = 'center'; type(g, sign, x, y + r * .42, r * 1.25, '#ffffff'); g.textAlign = 'left'; };
// a scale: the payment on one side, the evidence on the other
const disputes = N => art(N, [
  { w: 2.4, draw: g => { stroke(g, '#ffd23f', 1, c => { c.moveTo(500, 210); c.lineTo(500, 850); }, 20); both(g, '#ffd23f', .4, c => { c.moveTo(340, 890); c.quadraticCurveTo(500, 800, 660, 890); c.closePath(); }, 12); both(g, '#ffd23f', .8, c => c.arc(500, 200, 26, 0, TAU)); } },
  { part: 1, w: 1.4, draw: g => stroke(g, '#ffd23f', 1, c => { c.moveTo(180, 260); c.lineTo(820, 260); }, 20) },
  { part: 2, w: 3, z: .2, draw: g => { stroke(g, '#8fa8e8', .8, c => { c.moveTo(180, 260); c.lineTo(60, 610); c.moveTo(180, 260); c.lineTo(300, 610); }, 5); both(g, '#8fa8e8', .35, c => { c.moveTo(40, 610); c.quadraticCurveTo(180, 730, 320, 610); c.closePath(); }, 11); both(g, '#6fd3ff', .16, c => c.roundRect(75, 455, 210, 140, 18), 10); fill(g, '#ffffff', .9, c => c.rect(78, 488, 204, 26)); fill(g, '#ffd23f', 1, c => c.roundRect(98, 540, 42, 32, 6)); } },
  { part: 3, w: 3, z: .2, draw: g => { stroke(g, '#8fa8e8', .8, c => { c.moveTo(820, 260); c.lineTo(700, 610); c.moveTo(820, 260); c.lineTo(940, 610); }, 5); both(g, '#8fa8e8', .35, c => { c.moveTo(680, 610); c.quadraticCurveTo(820, 730, 960, 610); c.closePath(); }, 11); both(g, '#ffffff', .1, c => c.roundRect(745, 405, 150, 190, 10), 9); [445, 480, 515].forEach(y => fill(g, '#9fb6d8', 1, c => c.roundRect(768, y, 104, 12, 6))); stroke(g, '#56ffa0', 1, c => { c.moveTo(785, 560); c.lineTo(810, 582); c.lineTo(858, 540); }, 12); } },
]);
// a shield checking an ID, while a bad actor bounces off
const fraud = N => art(N, [
  { w: 6, draw: g => {
    const sh = c => { c.moveTo(600, 110); c.quadraticCurveTo(740, 200, 890, 200); c.bezierCurveTo(900, 520, 850, 760, 600, 900); c.bezierCurveTo(350, 760, 300, 520, 310, 200); c.quadraticCurveTo(460, 200, 600, 110); };
    both(g, '#56ffa0', .05, sh, 16);
    both(g, '#ffffff', .05, c => c.roundRect(405, 350, 390, 260, 22), 9); both(g, '#6fd3ff', .4, c => c.arc(495, 445, 34, 0, TAU)); both(g, '#6fd3ff', .3, c => { c.moveTo(435, 570); c.quadraticCurveTo(440, 495, 495, 495); c.quadraticCurveTo(550, 495, 555, 570); c.closePath(); });
    [[415, 150], [460, 110], [505, 150], [550, 80]].forEach(([y, w]) => fill(g, '#ffffff', .85, c => c.roundRect(600, y, w, 18, 9)));
    stroke(g, '#56ffa0', 1, c => { c.moveTo(545, 720); c.lineTo(590, 765); c.lineTo(670, 670); }, 20);
  } },
  { part: 1, w: 1, z: .3, draw: g => fill(g, '#56ffa0', 1, c => c.roundRect(385, 473, 430, 13, 6)) },
  { part: 2, w: 1.6, z: .2, draw: g => { both(g, '#ff3d4f', .3, c => c.arc(150, 400, 72, 0, TAU), 12); stroke(g, '#ffffff', 1, c => { c.moveTo(112, 372); c.lineTo(140, 388); c.moveTo(188, 372); c.lineTo(160, 388); c.arc(150, 442, 24, Math.PI * 1.15, Math.PI * 1.85); }, 10); } },
  { part: 3, w: 1.2, z: .2, draw: g => { both(g, '#ff7a3d', .3, c => c.arc(150, 660, 54, 0, TAU), 11); stroke(g, '#ffffff', 1, c => { c.moveTo(128, 638); c.lineTo(172, 682); c.moveTo(172, 638); c.lineTo(128, 682); }, 10); } },
]);
// a swinging tag, and two currencies trading places
const pricing = N => art(N, [
  { w: 1, draw: g => { stroke(g, '#8fa8e8', .9, c => { c.moveTo(330, 805); c.lineTo(670, 805); c.moveTo(640, 780); c.lineTo(672, 805); c.lineTo(640, 830); }, 8); stroke(g, '#8fa8e8', .9, c => { c.moveTo(670, 885); c.lineTo(330, 885); c.moveTo(360, 860); c.lineTo(328, 885); c.lineTo(360, 910); }, 8); both(g, '#ffffff', 1, c => c.arc(500, 70, 14, 0, TAU)); } },
  { part: 1, w: 5, z: .2, draw: g => { stroke(g, '#ffffff', .8, c => { c.moveTo(500, 70); c.lineTo(500, 205); }, 6); both(g, '#c9a4ff', .1, c => { c.moveTo(500, 150); c.lineTo(690, 290); c.lineTo(690, 650); c.lineTo(310, 650); c.lineTo(310, 290); c.closePath(); }, 15); stroke(g, '#c9a4ff', 1, c => c.arc(500, 235, 26, 0, TAU), 10); g.textAlign = 'center'; type(g, '%', 500, 560, 290, '#ffd23f'); g.textAlign = 'left'; } },
  { part: 2, w: 1.7, z: .4, draw: g => coin(g, 200, 845, 92, '$', '#56ffa0') },
  { part: 3, w: 1.7, z: -.1, draw: g => coin(g, 800, 845, 92, '€', '#6fd3ff') },
]);
// an invoice, the cycle around it, and the PAID stamp
const billing = N => art(N, [
  { w: 5, draw: g => { both(g, '#ffffff', .04, c => { c.moveTo(300, 170); c.lineTo(700, 170); c.lineTo(700, 830); for (let i = 1; i <= 8; i++) c.lineTo(700 - i * 50, i % 2 ? 795 : 830); c.closePath(); }, 11);
    type(g, 'INVOICE', 345, 270, 72, '#ffffff'); [[340, 190], [395, 150], [450, 210]].forEach(([y, w]) => { fill(g, '#9fb6d8', 1, c => c.roundRect(345, y, w, 18, 9)); fill(g, '#56ffa0', 1, c => c.roundRect(595, y, 62, 18, 9)); }); stroke(g, '#9fb6d8', .8, c => { c.moveTo(345, 515); c.lineTo(655, 515); }, 6); } },
  { part: 1, w: 2.2, z: .5, draw: g => { g.translate(505, 655); g.rotate(-.2); both(g, '#ff7a3d', .06, c => c.roundRect(-165, -72, 330, 144, 18), 14); g.textAlign = 'center'; type(g, 'PAID', 0, 40, 118, '#ff7a3d'); } },
  { part: 2, w: 2, z: -.6, draw: g => [0, Math.PI].forEach(o => { stroke(g, '#56ffa0', 1, c => c.arc(500, 500, 435, o + .25, o + Math.PI - .35), 13); const a = o + Math.PI - .3, x = 500 + Math.cos(a) * 435, y = 500 + Math.sin(a) * 435; g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2); fill(g, '#56ffa0', 1, c => { c.moveTo(38, 0); c.lineTo(-26, -40); c.lineTo(-26, 40); c.closePath(); }); g.restore(); }) },
]);
export const shopify = N => four(N, [billing, pricing, fraud, disputes]);

/* ── Taken apart: a web page torn in two, its parts, its code, and the exploit inside ── */
const CRACK = [[590, 170], [520, 262], [600, 340], [470, 430], [560, 520], [430, 610], [510, 700], [420, 830]];
const half = (g, s) => {
  const x = s < 0 ? 130 : 870, path = c => { c.moveTo(...CRACK[0]); c.lineTo(x, 170); c.lineTo(x, 830); c.lineTo(...CRACK.at(-1)); };
  fill(g, '#3dff8a', .02, c => { path(c); [...CRACK].reverse().forEach(p => c.lineTo(...p)); c.closePath(); });
  stroke(g, '#3dff8a', 1, path, 11);
  stroke(g, '#ffb03d', 1, c => CRACK.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))), 13); // glowing torn edge
};
const type = (g, s, x, y, z, color, a = 1) => { g.globalAlpha = a; g.font = `700 ${z}px "JetBrains Mono",monospace`; g.fillStyle = color; g.fillText(s, x, y); g.globalAlpha = 1; };
export const apart = N => art(N, [
  { part: 1, w: 3, draw: g => half(g, -1) },
  { part: 2, w: 3, draw: g => half(g, 1) },
  { part: 3, w: 1.5, z: .15, draw: g => { both(g, '#6fd3ff', .1, c => c.roundRect(160, 195, 680, 62, 20), 7); ['#ff7a7a', '#ffd23f', '#56ffa0'].forEach((c, i) => fill(g, c, 1, k => k.arc(196 + i * 34, 226, 10, 0, TAU))); type(g, 'https://', 320, 240, 40, '#ffffff'); } },
  { part: 4, w: 1.8, z: .15, draw: g => { both(g, '#c9a4ff', .12, c => c.roundRect(175, 300, 290, 230, 18), 8); both(g, '#ffd23f', .5, c => c.arc(385, 365, 26, 0, TAU)); both(g, '#c9a4ff', .3, c => { c.moveTo(190, 515); c.lineTo(275, 400); c.lineTo(335, 470); c.lineTo(375, 430); c.lineTo(450, 515); c.closePath(); }); } }, // image
  { part: 5, w: 1.3, z: .15, draw: g => [[300, 34, 300], [352, 34, 250], [412, 14, 300], [444, 14, 280], [476, 14, 220]].forEach(([y, h, w], i) => fill(g, i < 2 ? '#ffffff' : '#9fb6d8', .85, c => c.roundRect(520, y, w, h, 7))) },                                       // text
  { part: 6, w: 1.2, z: .15, draw: g => { both(g, '#ff7fb0', .35, c => c.roundRect(560, 535, 230, 72, 36), 8); type(g, 'click', 611, 586, 44, '#ffffff'); } },                                                             // button
  ...[0, 1, 2].map(i => ({ part: 7 + i, w: .9, z: .15, draw: g => { const x = 175 + i * 228, c1 = ['#ffb37a', '#7fe0c4', '#8fa8e8'][i]; both(g, c1, .12, c => c.roundRect(x, 650, 195, 145, 16), 7); fill(g, c1, .9, c => { c.roundRect(x + 20, 675, 60, 44, 8); c.roundRect(x + 20, 738, 150, 12, 6); c.roundRect(x + 20, 764, 105, 12, 6); }); } })), // cards
  { part: 10, w: 3.4, depth: .03, draw: g => ['<html>', '  <body>', '    <nav/>', '    <img onerror=', '    <h1>{input}</h1>', '    <button/>', '    <script src=', '  </body>', '</html>'].forEach((s, i) => type(g, s, 170, 235 + i * 72, 52, i === 3 || i === 4 ? '#ffd23f' : '#3dff8a', .8)) },
  { part: 11, w: 4.5, depth: .05, draw: g => { type(g, 'alert(1)', 172, 545, 138, '#ff3d4f'); [-1, 1].forEach(s => stroke(g, '#ff3d4f', 1, c => { c.moveTo(500 + s * 370, 390); c.lineTo(500 + s * 410, 390); c.lineTo(500 + s * 410, 610); c.lineTo(500 + s * 370, 610); }, 11)); } },
]);
