// Mid-rise apartment blocks built up from real parts: ledges, balconies, sunshades,
// pipes, roof parapets, stair rooms, water tanks and washing lines.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { rand } from '../utils/textures'

export const FH = 0.44,
  BW = 0.7 // floor height and window bay; the facade texture tiles 4 x 16 of these
const pick = (a) => a[(rand() * a.length) | 0]
const unit = new THREE.BoxGeometry(1, 1, 1)
const tube = new THREE.CylinderGeometry(0.5, 0.5, 1, 7)
const col = new THREE.Color()

function part(list, color, w, h, d, x, y, z, base = unit) {
  const g = base.clone()
  g.scale(w, h, d)
  g.translate(x, y, z)
  col.set(color)
  const c = new Float32Array(g.attributes.position.count * 3)
  for (let i = 0; i < c.length; i += 3) c.set([col.r, col.g, col.b], i)
  g.setAttribute('color', new THREE.BufferAttribute(c, 3))
  list.push(g)
}

export function makeBlock(nx, nz, nf, detailed) {
  const w = nx * BW,
    d = nz * BW,
    h = nf * FH
  const walls = [],
    parts = [],
    lit = []
  const shift = ((rand() * 4) | 0) / 4,
    lift = ((rand() * 16) | 0) / 16
  for (const [len, rot, x, z] of [
    [w, 0, 0, d / 2],
    [w, Math.PI, 0, -d / 2],
    [d, Math.PI / 2, w / 2, 0],
    [d, -Math.PI / 2, -w / 2, 0],
  ]) {
    const g = new THREE.PlaneGeometry(len, h)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (uv.getX(i) * len) / (BW * 4) + shift, (uv.getY(i) * h) / (FH * 16) + lift)
    g.rotateY(rot)
    g.translate(x, h / 2, z)
    walls.push(g)
  }
  const trim = pick(['#d8ccb8', '#b9aa98', '#c9b2a0', '#e4dccb', '#a9a7a6'])
  part(parts, '#77716a', w, 0.04, d, 0, h, 0)
  // parapet
  for (const [pw, pd, x, z] of [
    [w + 0.08, 0.07, 0, d / 2],
    [w + 0.08, 0.07, 0, -d / 2],
    [0.07, d, w / 2, 0],
    [0.07, d, -w / 2, 0],
  ]) {
    part(parts, trim, pw, 0.2, pd, x, h + 0.1, z)
    part(parts, '#e8e0d0', pw + 0.03, 0.03, pd + 0.03, x, h + 0.21, z)
  }
  // stair room, tanks
  const sx = (rand() - 0.5) * w * 0.4,
    sz = -d * 0.2
  part(parts, trim, BW * 1.2, 0.55, BW, sx, h + 0.28, sz)
  part(parts, '#8d857a', BW * 1.35, 0.05, BW * 1.15, sx, h + 0.58, sz)
  part(parts, '#3a2a20', 0.18, 0.34, 0.02, sx, h + 0.19, sz + BW / 2 + 0.01)
  for (let i = 0, n = 1 + ((rand() * 2.4) | 0); i < n; i++) {
    const x = (rand() - 0.5) * (w - 0.5),
      z = d * 0.2 + (rand() - 0.5) * d * 0.3
    part(parts, pick(['#23252a', '#23252a', '#9a9690']), 0.34, 0.34, 0.34, x, h + 0.34, z, tube)
    for (const ox of [-0.12, 0.12]) part(parts, '#55504a', 0.03, 0.17, 0.24, x + ox, h + 0.085, z)
  }
  if (!detailed) return finish()

  part(parts, '#45423f', 0.015, 0.8, 0.015, w * 0.3, h + 0.4, -d * 0.3) // aerial
  if (rand() < 0.7) {
    // washing line
    const z = d * 0.32
    for (const x of [-w * 0.38, w * 0.38]) part(parts, '#5b554d', 0.025, 0.4, 0.025, x, h + 0.2, z)
    part(parts, '#c9c3b8', w * 0.76, 0.006, 0.006, 0, h + 0.39, z)
    for (let x = -w * 0.32; x < w * 0.3; x += 0.16 + rand() * 0.16)
      part(
        parts,
        pick(['#b8473c', '#e8e2d4', '#35689a', '#d9a13c', '#3f7a5c']),
        0.1 + rand() * 0.06,
        0.14 + rand() * 0.1,
        0.008,
        x,
        h + 0.3,
        z,
      )
  }
  const every = rand() < 0.65
  for (let f = 1; f < nf; f += every ? 1 : 2) part(parts, trim, w + 0.09, 0.035, d + 0.09, 0, f * FH, 0)
  const balconyBays = new Set([(rand() * nx) | 0, (rand() * nx) | 0])
  const solid = rand() < 0.5,
    paint = pick(['#c46a50', '#d8c8a4', '#7d94a0', '#e2ddd2', '#9a8676'])
  for (let f = 1; f < nf; f++) {
    for (let b = 0; b < nx; b++) {
      const x = -w / 2 + (b + 0.49) * BW,
        y = f * FH
      if (balconyBays.has(b)) {
        part(parts, trim, BW * 0.94, 0.04, 0.26, x, y + 0.02, d / 2 + 0.13)
        if (solid) part(parts, paint, BW * 0.94, 0.16, 0.03, x, y + 0.12, d / 2 + 0.25)
        else {
          part(parts, '#3b3835', BW * 0.94, 0.02, 0.02, x, y + 0.19, d / 2 + 0.25)
          for (let k = -1; k <= 1; k++) part(parts, '#3b3835', 0.016, 0.16, 0.012, x + k * 0.22, y + 0.11, d / 2 + 0.25)
        }
        if (rand() < 0.3)
          part(
            parts,
            pick(['#4d7a3f', '#b8473c', '#e8e2d4', '#35689a']),
            0.14,
            0.13,
            0.08,
            x + (rand() - 0.5) * 0.4,
            y + 0.11,
            d / 2 + 0.16,
          )
      } else {
        part(parts, trim, BW * 0.66, 0.028, 0.13, x, y + FH * 0.84, d / 2 + 0.065) // sunshade
        if (rand() < 0.12) part(parts, '#cfccc4', 0.2, 0.12, 0.1, x + 0.12, y + 0.04, d / 2 + 0.05) // AC
      }
    }
    for (let b = 0; b < nz; b++)
      for (const side of [-1, 1]) {
        const z = d / 2 - (b + 0.49) * BW
        part(parts, trim, 0.11, 0.028, BW * 0.66, side * (w / 2 + 0.055), f * FH + FH * 0.84, side > 0 ? z : -z)
      }
  }
  for (const x of [-w / 2 + 0.06, w / 2 - 0.1]) part(parts, '#57524c', 0.035, h, 0.035, x, h / 2, d / 2 + 0.03)
  // ground-floor shops: awning above, warm doorway below
  for (let b = 0; b < nx; b++)
    if (rand() < 0.55) {
      const x = -w / 2 + (b + 0.5) * BW
      part(parts, pick(['#a8392c', '#2c6b58', '#2f4f86', '#c98b2e']), BW * 0.9, 0.04, 0.3, x, 0.46, d / 2 + 0.15)
      part(lit, pick(['#ffb861', '#ffd596', '#ff9a45', '#cfe2ff']), BW * 0.62, 0.34, 0.02, x, 0.21, d / 2 + 0.012)
    }
  return finish()

  function finish() {
    return {
      walls: mergeGeometries(walls),
      parts: mergeGeometries(parts),
      lit: lit.length ? mergeGeometries(lit) : null,
    }
  }
}
