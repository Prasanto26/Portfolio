import * as THREE from 'three'
import { feature } from 'topojson-client'
import land from 'world-atlas/land-50m.json'
import { store } from '../../store/scrollStore'
import { canvasTex, glowTex, rand } from '../utils/textures'
import { fbm } from '../utils/noise'

const { lerp, smoothstep, clamp } = THREE.MathUtils

// Night flight over eastern India: real coastline, towns placed from the NASA night map.
const LON = [72.5, 95.5],
  LAT = [9.5, 31.5]
const WIDE = 90,
  DEEP = 86
const toWorld = (lon, lat) => [
  ((lon - LON[0]) / (LON[1] - LON[0]) - 0.5) * WIDE,
  ((LAT[1] - lat) / (LAT[1] - LAT[0]) - 0.5) * DEEP,
]
const curve = (x, z) => -(x * x + z * z) * 0.0017

// brightest spots of the night map inside the region, as fractions 0..1
function findTowns(img) {
  const W = 256,
    H = 248
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d', { willReadFrequently: true })
  if (img) {
    g.drawImage(
      img,
      ((LON[0] + 180) / 360) * img.width,
      ((90 - LAT[1]) / 180) * img.height,
      ((LON[1] - LON[0]) / 360) * img.width,
      ((LAT[1] - LAT[0]) / 180) * img.height,
      0,
      0,
      W,
      H,
    )
  }
  const px = g.getImageData(0, 0, W, H).data
  const lum = (x, y) => Math.max(0, (px[(y * W + x) * 4] * 0.6 + px[(y * W + x) * 4 + 1] * 0.4 - 22) / 220)
  const found = []
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const l = lum(x, y)
      if (l < 0.04) continue
      let peak = true
      for (let j = -1; j <= 1 && peak; j++)
        for (let i = -1; i <= 1; i++)
          if ((i || j) && lum(x + i, y + j) > l) {
            peak = false
            break
          }
      if (peak) found.push({ x: (x + rand()) / W, y: (y + rand()) / H, l })
    }
  return found.sort((a, b) => b.l - a.l).slice(0, 900)
}

function groundTex(small, towns) {
  const S = small ? 2048 : 4096
  const t = canvasTex(S, S, (g) => {
    const X = (lon) => ((lon - LON[0]) / (LON[1] - LON[0])) * S,
      Y = (lat) => ((LAT[1] - lat) / (LAT[1] - LAT[0])) * S
    g.fillStyle = '#030b24'
    g.fillRect(0, 0, S, S) // sea
    const coast = new Path2D()
    for (const f of feature(land, land.objects.land).features) {
      const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates
      for (const poly of polys)
        for (const ring of poly) {
          ring.forEach(([lon, lat], i) => (i ? coast.lineTo(X(lon), Y(lat)) : coast.moveTo(X(lon), Y(lat))))
          coast.closePath()
        }
    }
    g.fillStyle = '#0c1a3c'
    g.fill(coast, 'evenodd')
    g.save()
    g.clip(coast, 'evenodd')
    // moonlit terrain mottling
    const n = 512,
      noise = fbm(n, 6, 6, 11),
      tile = document.createElement('canvas')
    tile.width = tile.height = n
    const tg = tile.getContext('2d'),
      img = tg.createImageData(n, n)
    for (let i = 0; i < noise.length; i++) img.data.set([62, 100, 176, clamp((noise[i] - 0.38) * 210, 0, 80)], i * 4)
    tg.putImageData(img, 0, 0)
    g.drawImage(tile, 0, 0, S, S)
    g.restore()
    g.strokeStyle = 'rgba(96,132,190,.3)'
    g.lineWidth = S / 1800
    g.stroke(coast)

    g.globalCompositeOperation = 'lighter'
    const k = S / 4096
    const gauss = () => (rand() + rand() + rand() - 1.5) / 1.5
    const road = (a, b, alpha) => {
      let pts = [
        [a.x * S, a.y * S],
        [b.x * S, b.y * S],
      ]
      for (let pass = 0; pass < 4; pass++) {
        const next = [pts[0]]
        for (let i = 1; i < pts.length; i++) {
          const [x0, y0] = pts[i - 1],
            [x1, y1] = pts[i],
            d = Math.hypot(x1 - x0, y1 - y0) * 0.2
          next.push([(x0 + x1) / 2 + gauss() * d, (y0 + y1) / 2 + gauss() * d], pts[i])
        }
        pts = next
      }
      g.strokeStyle = `rgba(255,160,78,${alpha})`
      g.lineWidth = 1.4 * k
      g.beginPath()
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
      g.stroke()
      // villages strung along the road
      for (const [x, y] of pts)
        if (rand() < 0.7) {
          g.fillStyle = `rgba(255,190,112,${0.25 + rand() * 0.5})`
          g.fillRect(x + gauss() * 9 * k, y + gauss() * 9 * k, 2 * k, 2 * k)
        }
    }
    towns.forEach((a, i) => {
      towns
        .map((b, j) => [j, (a.x - b.x) ** 2 + (a.y - b.y) ** 2])
        .filter(([j, d]) => j !== i && d < 0.006)
        .sort((p, q) => p[1] - q[1])
        .slice(0, 3)
        .forEach(([j]) => road(a, towns[j], 0.07 + a.l * 0.3))
    })
    for (const t of towns) {
      const cx = t.x * S,
        cy = t.y * S,
        spread = (8 + t.l * 62) * k
      const halo = g.createRadialGradient(cx, cy, 0, cx, cy, spread * 1.7)
      halo.addColorStop(0, `rgba(255,150,70,${0.1 + t.l * 0.2})`)
      halo.addColorStop(1, 'rgba(255,150,70,0)')
      g.fillStyle = halo
      g.fillRect(cx - spread * 1.7, cy - spread * 1.7, spread * 3.4, spread * 3.4)
      const count = 18 + Math.pow(t.l, 1.3) * 1500
      for (let i = 0; i < count; i++) {
        const r = Math.abs(gauss()) * spread * (rand() < 0.1 ? 2.4 : 1),
          a = rand() * 6.283
        const core = 1 - Math.min(1, r / spread)
        const tone = rand() < 0.62 ? '255,172,84' : rand() < 0.75 ? '255,226,176' : '208,228,255'
        g.fillStyle = `rgba(${tone},${0.22 + core * 0.55 + rand() * 0.2})`
        const s = (rand() < 0.06 ? 3 : 1.7) * k
        g.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8, s, s)
      }
    }
  })
  t.anisotropy = 16
  return t
}

// a cumulus puff: heaped density broken up by noise, then lit from the upper left
function puffTex(seed) {
  const n = 256,
    noise = fbm(n, 6, 5, seed),
    fine = fbm(n, 5, 14, seed + 40)
  const balls = Array.from({ length: 16 }, () => ({
    x: 0.22 + rand() * 0.56,
    y: 0.45 + (rand() - 0.5) * 0.24,
    r: 0.07 + rand() * 0.13,
  }))
  const d = new Float32Array(n * n)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let v = 0
      for (const b of balls) {
        const q = Math.hypot(x / n - b.x, (y / n - b.y) * 1.25) / b.r
        if (q < 1) v += (1 - q * q) * 0.8
      }
      const i = y * n + x
      v = Math.min(1.3, v) + (noise[i] - 0.5) * 1.7 + (fine[i] - 0.5) * 0.7
      const edge = Math.min(x, y, n - 1 - x, n - 1 - y) / 24
      d[i] = smoothstep(v, 0.18, 0.95) * Math.min(1, edge)
    }
  return canvasTex(n, n, (g) => {
    const img = g.createImageData(n, n)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const i = y * n + x
        // less cloud between this point and the light means brighter
        let shade = 0
        for (let k = 1; k <= 8; k++) shade += d[Math.max(0, y - k * 5) * n + Math.max(0, x - k * 3)]
        const lit = clamp(1 - shade / 6.5 + (fine[i] - 0.5) * 0.5, 0, 1)
        img.data.set([lerp(52, 236, lit), lerp(78, 246, lit), lerp(138, 255, lit), d[i] * 245], i * 4)
      }
    g.putImageData(img, 0, 0)
  })
}

function label(text) {
  const map = canvasTex(512, 128, (g) => {
    g.strokeStyle = '#fff'
    g.lineWidth = 4
    g.beginPath()
    g.arc(40, 64, 16, 0, 7)
    g.stroke()
    g.fillStyle = '#fff'
    g.beginPath()
    g.arc(40, 64, 6, 0, 7)
    g.fill()
    g.font = '600 46px "Figtree Variable", sans-serif'
    g.textBaseline = 'middle'
    g.shadowColor = '#000'
    g.shadowBlur = 12
    g.fillText(text, 76, 66)
  })
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false }))
  s.center.set(40 / 512, 0.5)
  s.scale.set(6.4, 1.6, 1)
  return s
}

export function createDelta({ small, assets }) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#010309')
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 300)

  const towns = findTowns(assets.earthNight?.image)
  const geo = new THREE.PlaneGeometry(WIDE, DEEP, 120, 120)
  geo.rotateX(-Math.PI / 2)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, curve(p.getX(i), p.getZ(i)))
  scene.add(
    new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ map: groundTex(small, towns), color: new THREE.Color(1.15, 1.15, 1.15) }),
    ),
  )
  // open sea/land continuing past the mapped square
  const under = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ color: '#030b24' }))
  under.rotation.x = -Math.PI / 2
  under.position.y = -13
  scene.add(under)

  // atmosphere glowing along the far horizon
  const rimGeo = new THREE.PlaneGeometry(240, 11, 160, 1)
  const rp = rimGeo.attributes.position
  for (let i = 0; i < rp.count; i++)
    rp.setXYZ(i, rp.getX(i), curve(rp.getX(i) * 0.75, -DEEP / 2) + rp.getY(i) + 3.2, -DEEP / 2 - 1)
  scene.add(
    new THREE.Mesh(
      rimGeo,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader:
          'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying vec2 vUv; void main(){
      float line = exp(-pow((vUv.y-.22)*13., 2.)); float haze = exp(-max(vUv.y-.22,0.)*4.) * smoothstep(0.,.22,vUv.y);
      vec3 c = vec3(.25,.55,1.)*line*.85 + vec3(.04,.14,.42)*haze;
      gl_FragColor = vec4(c, smoothstep(0.,.12,vUv.x)*smoothstep(1.,.88,vUv.x)); }`,
      }),
    ),
  )

  const stars = []
  for (let i = 0; i < 1400; i++) stars.push((rand() - 0.5) * 260, -6 + rand() * 60, -90 - rand() * 20)
  const sg = new THREE.BufferGeometry()
  sg.setAttribute('position', new THREE.Float32BufferAttribute(stars, 3))
  scene.add(
    new THREE.Points(sg, new THREE.PointsMaterial({ color: '#aebbdc', size: 0.16, transparent: true, opacity: 0.7 })),
  )

  // bright town centres that glint
  const glint = []
  for (const t of towns.slice(0, 260)) {
    const x = (t.x - 0.5) * WIDE,
      z = (t.y - 0.5) * DEEP
    glint.push(x, curve(x, z) + 0.05, z)
  }
  const lg = new THREE.BufferGeometry()
  lg.setAttribute('position', new THREE.Float32BufferAttribute(glint, 3))
  scene.add(
    new THREE.Points(
      lg,
      new THREE.PointsMaterial({
        size: 0.16,
        map: glowTex(),
        color: '#ffdca8',
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    ),
  )

  const [gx, gz] = toWorld(83.81, 19.08)
  const pin = label('Gunupur')
  pin.position.set(gx, curve(gx, gz) + 0.3, gz)
  scene.add(pin)

  // a scattered deck of cumulus the camera drops through
  const maps = [3, 17, 29, 43].map(puffTex)
  const puffs = []
  const warm = new THREE.Color('#ffc983'),
    cool = new THREE.Color('#9fbdf0')
  for (let c = 0; c < (small ? 16 : 26); c++) {
    const cx = (rand() - 0.5) * 66,
      cz = -30 + rand() * 50,
      cy = 4 + rand() * 5
    for (let k = 0; k < 3; k++) {
      const m = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: maps[(c + k) % 4], transparent: true, depthWrite: false, opacity: 0 }),
      )
      const size = 5 + rand() * 7
      m.position.set(cx + (rand() - 0.5) * 7, cy + (rand() - 0.5) * 1.4, cz + (rand() - 0.5) * 4)
      m.scale.set(size, size * 0.62, 1)
      m.userData = { x: m.position.x, drift: 0.12 + rand() * 0.25, a: 0.55 + rand() * 0.45 }
      scene.add(m)
      puffs.push(m)
    }
  }
  // the bank of sunlit cloud that fills the frame just before the city appears
  const veil = [0, 1, 2, 3, 4].map((i) => {
    const m = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: maps[i % 4],
        transparent: true,
        depthWrite: false,
        depthTest: false,
        opacity: 0,
        color: '#ffd9a0',
      }),
    )
    m.userData = { x: [-0.5, 0.5, 0, -0.25, 0.3][i], y: [-0.2, -0.15, -0.5, 0.25, 0.3][i] }
    camera.add(m)
    return m
  })
  scene.add(camera)

  return {
    scene,
    camera,
    glow: () => [0.36, 0.78],
    exposure: () => 1.1,
    resize(a) {
      camera.aspect = a
      camera.fov = a < 0.8 ? 68 : 50
      camera.updateProjectionMatrix()
    },
    update(t, dt) {
      const high = store.active === 'statement'
      const q = high ? store.p.statement || 0 : (store.p.about || 0) / 0.34
      const y = high ? lerp(36, 27, q) : lerp(27, 12, smoothstep(q, 0, 1))
      const z = high ? lerp(44, 34, q) : lerp(34, 17, q)
      camera.position.set(store.pointer.x * 1.2, y - store.pointer.y * 0.6, z)
      camera.lookAt(0, 0, high ? -8 : lerp(-7, -1, q))
      pin.material.opacity = high ? 0 : smoothstep(q, 0.05, 0.3) * (1 - smoothstep(q, 0.75, 0.95))
      // none from orbit, then they roll in as we descend, warming toward the end
      const cover = high ? 0 : smoothstep(q, 0.12, 0.5),
        heat = smoothstep(q, 0.62, 0.98)
      for (const m of puffs) {
        m.position.x = m.userData.x + ((t * m.userData.drift) % 8) - 4
        const near = smoothstep(camera.position.distanceTo(m.position), 3, 10)
        m.material.opacity = cover * m.userData.a * near
        m.material.color.copy(cool).lerp(warm, heat)
      }
      const fill = high ? 0 : smoothstep(q, 0.74, 1)
      const h = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 5,
        w = h * camera.aspect
      veil.forEach((m, i) => {
        m.visible = fill > 0.001
        const size = Math.max(w, h) * (1.4 + fill * 1.6)
        m.position.set(m.userData.x * w * (2.2 - fill), m.userData.y * h * 2, -5 - i * 0.01)
        m.scale.set(size * 1.3, size * 0.85, 1)
        m.material.opacity = fill * 0.95
      })
    },
  }
}
