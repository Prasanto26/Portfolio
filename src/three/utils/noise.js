import { canvasTex } from './textures'

// tileable value noise, used for plaster, fabric and clouds
export function fbm(size, octaves, base = 4, seed = 1) {
  const hash = (x, y, p) => {
    const n = Math.sin((x % p) * 127.1 + (y % p) * 311.7 + seed * 74.7) * 43758.5453
    return n - Math.floor(n)
  }
  const out = new Float32Array(size * size)
  let amp = 0.5,
    freq = base
  for (let o = 0; o < octaves; o++) {
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const u = (x / size) * freq,
          v = (y / size) * freq,
          x0 = u | 0,
          y0 = v | 0
        const fx = u - x0,
          fy = v - y0,
          sx = fx * fx * (3 - 2 * fx),
          sy = fy * fy * (3 - 2 * fy)
        const a = hash(x0, y0, freq),
          b = hash(x0 + 1, y0, freq),
          c = hash(x0, y0 + 1, freq),
          d = hash(x0 + 1, y0 + 1, freq)
        out[y * size + x] += amp * (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy)
      }
    amp *= 0.5
    freq *= 2
  }
  return out
}

export const noiseTex = (size, draw, octaves = 5, base = 4, seed = 1) =>
  canvasTex(size, size, (g) => {
    const n = fbm(size, octaves, base, seed),
      img = g.createImageData(size, size)
    for (let i = 0; i < n.length; i++) img.data.set(draw(n[i], i % size, (i / size) | 0), i * 4)
    g.putImageData(img, 0, 0)
  })
