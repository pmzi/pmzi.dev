import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cloud } from './shapes.js';

// K2 ANSI layout. Each row is 16 switch pitches wide.
const rows = [
  'esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 ⎙ del ☼',
  '` 1 2 3 4 5 6 7 8 9 0 - = back:2 pgup',
  'tab:1.5 Q W E R T Y U I O P [ ] \\:1.5 pgdn',
  "caps:1.75 A S D F G H J K L ; ' enter:2.25 home",
  'shift:2.25 Z X C V B N M , . / shift:1.75 ↑ end',
  'ctrl:1.25 opt:1.25 cmd:1.25 :6.25 cmd fn ctrl ← ↓ →',
];
const pitch = .48;

export function keyboard(count, accent) {
  // Project one shared legend atlas onto the key tops, keeping the board a single draw call.
  const atlas = document.createElement('canvas');
  atlas.width = 2048;
  atlas.height = 1024;
  const ctx = atlas.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const pieces = [], keys = [];
  function box(x, y, z, width, height, depth, radius, color, label = '') {
    const geometry = new RoundedBoxGeometry(width, height, depth, 2, radius);
    const { position, uv } = geometry.attributes;
    const taper = z > 0 ? .12 : 0;
    for (let i = 0; i < position.count; i++) {
      const h = position.getZ(i) / depth + .5;
      const dx = position.getX(i) * (1 - taper * h / width);
      const dy = position.getY(i) * (1 - taper * h / height);
      position.setXYZ(i, x + dx, y + dy, z + position.getZ(i));
      if (z > 0) uv.setXY(i, .5 + (x + dx) / 16, .5 + (y + dy) / 8);
      else uv.setXY(i, 0, 0);
    }
    geometry.scale(pitch, pitch, pitch);
    const tint = new THREE.Color(color);
    const colors = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) tint.toArray(colors, i * 3);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    pieces.push(geometry);
    if (label) {
      ctx.fillStyle = '#edfffc';
      ctx.font = 'bold ' + (label.length > 2 ? 34 : 56) + 'px monospace';
      ctx.fillText(label, 1024 + x * 128, 512 - y * 128, (width - .26) * 128);
    }
  }
  box(0, 0, -.38, 16.74, 6.74, .76, .16, '#7d8591');
  box(0, 0, 0, 16.24, 6.24, .09, .04, '#09111b');
  rows.forEach((row, r) => {
    let left = -8;
    row.split(' ').forEach((entry, i) => {
      const [label, units = '1'] = entry.split(':');
      const width = Number(units), x = left + width / 2, y = 2.5 - r;
      const light = r === 0 ? i >= 5 && i <= 8 : r === 5 ? !label : width === 1 && x < 6.5;
      box(x, y, .32, width - .076, .924, .51, .09,
        label === 'esc' ? '#ff572c' : light ? '#858e9c' : '#313844', label);
      keys.push({ x, y, width });
      left += width;
    });
  });
  const legends = new THREE.CanvasTexture(atlas);
  legends.anisotropy = 4;
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true, emissive: '#baffed', emissiveMap: legends, roughness: .6,
    transparent: true,
  });
  const mesh = new THREE.Mesh(mergeGeometries(pieces), material);
  mesh.renderOrder = -1; // Write depth before drawing the backlight particles.
  // Scatter the morphing particles in the switch gaps and along the front lip.
  const points = cloud(count, accent, () => {
    const key = keys[Math.floor(Math.random() * keys.length)];
    const side = Math.random() < .5 ? -.5 : .5;
    const offset = Math.random() - .5;
    if (Math.random() < .08) return [offset * 16.45 * pitch, -3.375 * pitch, -.14];
    const vertical = Math.random() < .5;
    return [(key.x + key.width * (vertical ? side : offset)) * pitch,
      (key.y + (vertical ? offset : side)) * pitch, .09 + Math.random() * .065];
  });
  return { mesh, points };
}
