import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { store } from '../../store/scrollStore'
import { canvasTex, portraitTex, screenTex, glowTex, spineTex, rand } from '../utils/textures'
import { noiseTex } from '../utils/noise'

const { lerp, damp, smoothstep } = THREE.MathUtils

// camera shot per section, plus the object the glowing dot sits on
const SHOTS = {
  room: { pos: [0, 3, 7.4], look: [0, 2.05, -1] },
  resume: { pos: [0.4, 3.5, 1.5], look: [0.6, 3.4, -2.9], dot: [0.6, 2.68, -3] },
  skills: { pos: [-4.5, 2.7, 2.4], look: [-4.8, 2.25, -2.4], dot: [-4.75, 2.9, -2.1] },
  projects: { pos: [1.35, 2.75, 1.7], look: [1, 1.95, -1.2], dot: [0.95, 2.55, -1.1] },
  experience: { pos: [0.15, 3.6, 1.5], look: [0, 1.55, -0.75], dot: [0, 1.72, -0.55] },
  achievements: { pos: [-1.2, 2.5, 1.5], look: [-1.18, 1.85, -1.6], dot: [-1.15, 2.4, -1.6] },
  write: { pos: [-2.4, 2.8, 1.7], look: [-2.5, 1.9, -0.8], dot: [-2.5, 1.75, -0.35] },
  meet: { pos: [-4.7, 2.7, 5.3], look: [-2.6, 0.95, 1.3], dot: [-2.9, 1.25, 2] },
}
export const ROOM_IDS = Object.keys(SHOTS)

export function createRoom({ small, profile, renderer, assets }) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#0b0d28')
  const pm = new THREE.PMREMGenerator(renderer)
  if (assets.env) scene.environment = pm.fromEquirectangular(assets.env).texture
  pm.dispose()
  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 100)

  const mats = new Map()
  const M = (color, o = {}) => {
    const key =
      color +
      Object.entries(o)
        .map(([k, v]) => k + (v?.uuid ?? v))
        .join()
    if (!mats.has(key))
      mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.6, envMapIntensity: 0.25, ...o }))
    return mats.get(key)
  }
  const mat = (c) => (typeof c === 'string' ? M(c) : c)
  const mesh = (geo, material, x, y, z, parent = scene) => {
    const o = new THREE.Mesh(geo, material)
    o.position.set(x, y, z)
    o.castShadow = o.receiveShadow = true
    parent.add(o)
    return o
  }
  const box = (w, h, d, c, x, y, z, p) =>
    mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(0.035, w / 3, h / 3, d / 3)), mat(c), x, y, z, p)
  const cyl = (rt, rb, h, c, x, y, z, p) => mesh(new THREE.CylinderGeometry(rt, rb, h, 32), mat(c), x, y, z, p)
  const ball = (r, c, x, y, z, p) => mesh(new THREE.SphereGeometry(r, 32, 22), mat(c), x, y, z, p)
  const wood = (tint, rx, ry, o = {}) => {
    const clone = (t) => {
      if (!t) return null
      const c = t.clone()
      c.wrapS = c.wrapT = THREE.RepeatWrapping
      c.repeat.set(rx, ry)
      c.needsUpdate = true
      return c
    }
    return new THREE.MeshStandardMaterial({
      color: tint,
      map: clone(assets.wood.map),
      bumpMap: clone(assets.wood.bump),
      bumpScale: 1.5,
      roughnessMap: clone(assets.wood.rough),
      roughness: 0.75,
      envMapIntensity: 0.7,
      ...o,
    })
  }
  // drop a loaded model into the room: scaled to a height, standing on (x, y, z)
  const put = (model, height, x, y, z, ry = 0) => {
    if (!model) return
    const o = model.clone(true),
      b = new THREE.Box3().setFromObject(o),
      size = b.getSize(new THREE.Vector3())
    const k = height / size.y
    const g = new THREE.Group()
    o.scale.multiplyScalar(k)
    const c = b.getCenter(new THREE.Vector3())
    o.position.set(-c.x * k, -b.min.y * k, -c.z * k)
    g.add(o)
    g.position.set(x, y, z)
    g.rotation.y = ry
    scene.add(g)
    return g
  }
  const plaster = noiseTex(
    512,
    (n) => {
      const v = 40 + n * 215
      return [v, v, v, 255]
    },
    6,
    8,
    2,
  )
  plaster.colorSpace = THREE.NoColorSpace
  plaster.wrapS = plaster.wrapT = THREE.RepeatWrapping
  plaster.repeat.set(5, 2.5)

  // shell
  const wallMat = new THREE.MeshStandardMaterial({
    color: '#26355e',
    roughness: 0.92,
    bumpMap: plaster,
    bumpScale: 2.2,
    envMapIntensity: 0.25,
  })
  box(22, 11, 0.2, wallMat, 0, 4.5, -3.2)
  box(0.2, 11, 14, wallMat, -7.4, 4.5, 3)
  box(22, 0.2, 16, wood('#9a7a62', 6, 5), 0, -0.1, 4)
  // soft contact shadows, so things sit on surfaces instead of floating
  const soft = canvasTex(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 4, 64, 64, 64)
    r.addColorStop(0, 'rgba(0,0,0,.72)')
    r.addColorStop(0.55, 'rgba(0,0,0,.35)')
    r.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = r
    g.fillRect(0, 0, 128, 128)
  })
  const shade = (w, d, x, y, z) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false }),
    )
    m.rotation.x = -Math.PI / 2
    m.position.set(x, y, z)
    scene.add(m)
  }
  shade(7.6, 3.2, 0, 0.056, -1.1)
  shade(1.9, 1.7, -4.15, 0.056, 1.5)
  shade(1.9, 1.7, 4.25, 0.056, 1.6)
  shade(1.8, 1.8, -2.9, 0.056, 2)
  shade(3.6, 1.5, -4.8, 0.01, -2.4)
  shade(2.8, 1.4, 4.9, 0.01, -2.4)
  shade(1.4, 1.4, 3.65, 0.01, -1.6)
  const top = 1.474
  ;[
    [-3, -1.75, 0.8],
    [-2.5, -0.75, 1.3],
    [0, -0.75, 1.6],
    [0.95, -1.2, 0.8],
    [2.35, -0.9, 1.6],
    [1.72, -1.72, 0.5],
    [1.6, -0.45, 0.45],
  ].forEach(([x, z, k]) => shade(k, k * 0.8, x, top, z))
  for (const x of [-1.85, -1.4, -0.95, -0.5]) shade(0.55, 0.45, x, top, -1.6)
  // skirting and a wall moulding
  box(22, 0.22, 0.06, '#d8cfc0', 0, 0.11, -3.07)
  // woven rug: deep red field, ivory and indigo borders
  const weave = noiseTex(
    512,
    (n, x, y) => {
      const e = Math.min(x, 511 - x, y % 512, 511 - y)
      const c =
        e < 14
          ? [214, 196, 164]
          : e < 46
            ? [38, 46, 74]
            : e < 54
              ? [214, 196, 164]
              : e < 62
                ? [120, 36, 30]
                : [112, 34, 32]
      const motif = e > 62 && ((Math.abs((x % 64) - 32) + Math.abs((y % 64) - 32)) | 0) % 30 < 4 ? 1.5 : 1
      const k = (0.72 + n * 0.55) * motif * ((x + y) % 3 ? 1 : 0.9)
      return [c[0] * k, c[1] * k, c[2] * k, 255]
    },
    5,
    32,
    6,
  )
  box(
    6.8,
    0.04,
    3.8,
    new THREE.MeshStandardMaterial({ map: weave, roughness: 1, envMapIntensity: 0.15 }),
    -0.4,
    0.03,
    1.5,
  )

  // desk
  const T = 1.47
  const deskWood = wood('#c99a72', 2.2, 0.8)
  box(6.2, 0.14, 2, deskWood, 0, 1.4, -1.1)
  const legWood = wood('#8a6248', 1, 0.3)
  box(5.6, 0.22, 0.08, legWood, 0, 1.22, -0.2)
  for (const x of [-2.9, 2.9]) for (const z of [-1.95, -0.3]) box(0.14, 1.35, 0.14, legWood, x, 0.67, z)

  // lamp
  const lamp = new THREE.Group()
  lamp.position.set(-3, T, -1.75)
  scene.add(lamp)
  const yellow = M('#b08d57', { roughness: 0.28, metalness: 0.9, envMapIntensity: 1 })
  cyl(0.24, 0.28, 0.08, yellow, 0, 0.04, 0, lamp)
  cyl(0.03, 0.03, 0.9, yellow, -0.08, 0.48, 0, lamp).rotation.z = 0.22
  cyl(0.03, 0.03, 0.7, yellow, 0.08, 1.13, 0, lamp).rotation.z = -0.8
  cyl(0.12, 0.34, 0.38, yellow, 0.45, 1.3, 0, lamp).rotation.z = 0.55
  const bulb = ball(0.11, new THREE.MeshBasicMaterial({ color: '#fff2c4' }), 0.54, 1.14, 0, lamp)
  const spot = new THREE.SpotLight('#ffcf85', 120, 14, 0.95, 0.7, 1.6)
  spot.position.set(-2.45, 2.75, -1.6)
  spot.target.position.set(-0.3, 1.2, -1)
  scene.add(spot, spot.target)
  const cone = mesh(
    new THREE.ConeGeometry(1.15, 1.6, 40, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#ffcf7a',
      transparent: true,
      opacity: 0.022,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    -2,
    2.05,
    -1.65,
  )
  cone.rotation.z = 0.55
  cone.castShadow = cone.receiveShadow = false

  // portrait
  box(1.3, 1.6, 0.08, '#e8d9b5', 0.6, 3.5, -3.05)
  const pMat = new THREE.MeshBasicMaterial({ map: portraitTex(profile.initials), color: '#d9d4c8' })
  if (profile.photo)
    new THREE.TextureLoader().load(profile.photo, (t) => {
      t.colorSpace = THREE.SRGBColorSpace
      pMat.map = t
    })
  mesh(new THREE.PlaneGeometry(1.14, 1.44), pMat, 0.6, 3.5, -3)

  // kite, clock, calendar
  const kite = new THREE.Group()
  kite.position.set(2.3, 3.8, -3)
  scene.add(kite)
  ;['#a8392c', '#c98b2e', '#2c6b58', '#d2ae55'].forEach((c, i) => {
    const pts = [
      [0.45, 0],
      [0, 0.62],
      [-0.45, 0],
      [0, -0.62],
      [0.45, 0],
    ]
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, ...pts[i], 0, ...pts[i + 1], 0], 3))
    g.computeVertexNormals()
    mesh(g, M(c, { side: THREE.DoubleSide }), 0, 0, 0, kite)
  })
  box(0.012, 1.24, 0.012, '#6b4a2a', 0, 0, 0.012, kite)
  box(0.9, 0.012, 0.012, '#6b4a2a', 0, 0, 0.012, kite)
  cyl(0.003, 0.003, 0.7, '#d8cfc0', 0.05, -0.95, 0, kite).rotation.z = 0.14
  cyl(0.38, 0.38, 0.08, '#5a3b26', -1.3, 3.9, -3.05).rotation.x = Math.PI / 2
  cyl(0.31, 0.31, 0.09, '#f6f1e4', -1.3, 3.9, -3.04).rotation.x = Math.PI / 2
  box(0.03, 0.22, 0.02, '#1a1a2a', -1.3, 4, -2.98)
  box(0.17, 0.03, 0.02, '#1a1a2a', -1.23, 3.9, -2.98)
  box(0.4, 0.5, 0.03, '#f6f1e4', -1.3, 3.2, -3.07)
  box(0.4, 0.12, 0.04, '#d2382a', -1.3, 3.4, -3.06)

  // bookshelf whose spines carry the skills
  const shelf = new THREE.Group()
  shelf.position.set(-4.8, 0, -2.6)
  scene.add(shelf)
  const shelfWood = wood('#8f6449', 0.6, 2)
  box(2.6, 4.4, 0.1, '#4a2b18', 0, 2.2, -0.35, shelf)
  for (const x of [-1.3, 1.3]) box(0.1, 4.4, 0.8, shelfWood, x, 2.2, 0, shelf)
  const colors = ['#7a2a24', '#23486b', '#9a6a1f', '#2f5540', '#4b3358', '#8c4a34', '#2b3a55']
  const labels = [
    ['Java', 'Python', 'MySQL', 'PostgreSQL', 'H2'],
    ['Spring Boot', 'React.js', 'JavaScript', 'HTML5', 'CSS3'],
    ['Git', 'GitHub', 'VS Code', 'Postman', 'Maven'],
    ['DSA', 'OOD', 'System Design', 'REST APIs', 'UI/UX'],
  ]
  for (let sh = 0; sh < 5; sh++) {
    const y = 0.1 + sh * 0.88
    box(2.6, 0.08, 0.8, shelfWood, 0, y, 0, shelf)
    if (sh === 0) {
      // drawers
      for (const x of [-0.62, 0.62]) {
        box(1.15, 0.72, 0.6, shelfWood, x, y + 0.42, 0.05, shelf)
        ball(0.05, '#b08d57', x, y + 0.42, 0.38, shelf)
      }
      continue
    }
    let x = -1.2
    for (let k = 0; x < 1.1; k++) {
      const named = k < 5
      const w = named ? 0.2 : 0.09 + rand() * 0.08,
        h = named ? 0.7 : 0.45 + rand() * 0.25
      if (x + w > 1.23) break
      const c = colors[(k + sh * 2) % colors.length]
      const bk = box(w, h, 0.5 + rand() * 0.08, c, x + w / 2, y + 0.04 + h / 2, 0, shelf)
      if (!named) {
        box(w * 0.82, 0.02, 0.46, '#e8dfc8', x + w / 2, y + 0.05 + h, 0, shelf)
        bk.rotation.z = rand() < 0.12 ? 0.06 : 0
      }
      if (named)
        mesh(
          new THREE.PlaneGeometry(w * 0.9, h * 0.95),
          new THREE.MeshStandardMaterial({ map: spineTex(labels[sh - 1][k], c), roughness: 0.7 }),
          x + w / 2,
          y + 0.04 + h / 2,
          0.28,
          shelf,
        )
      x += w + 0.015
    }
  }

  // glass cabinet, plant
  const cab = new THREE.Group()
  cab.position.set(4.9, 0, -2.6)
  scene.add(cab)
  box(1.9, 3.9, 0.1, wood('#6f4e39', 0.5, 1.5), 0, 1.95, -0.3, cab)
  for (const x of [-0.95, 0, 0.95]) box(0.08, 3.9, 0.7, '#d9cdb4', x, 1.95, 0, cab)
  for (let i = 0; i < 5; i++) box(1.98, 0.08, 0.7, '#d9cdb4', 0, 0.05 + i * 0.96, 0, cab)
  for (let i = 0; i < 6; i++)
    box(0.45, 0.12 + rand() * 0.3, 0.3, colors[i], i % 2 ? 0.48 : -0.48, 0.3 + Math.floor(i / 2) * 0.96, 0, cab)
  put(assets.plant, 2.1, 3.65, 0, -1.6, -0.6)
  put(assets.vase, 0.62, 1.72, 1.47, -1.72, 0.4)
  put(assets.teacup, 0.14, 1.6, 1.47, -0.45, -0.7)

  // cane chairs, chess table, tea
  // the model faces +z; turn each chair toward the middle of the rug
  put(assets.chair, 1.75, -4.15, 0, 1.5, 1.9)
  put(assets.chair, 1.75, 4.25, 0, 1.6, -0.9)
  cyl(0.08, 0.32, 0.8, '#8a5a32', -2.9, 0.4, 2)
  const chess = canvasTex(256, 256, (g) => {
    for (let i = 0; i < 64; i++) {
      g.fillStyle = (i + (i >> 3)) % 2 ? '#5d3417' : '#f1ddb2'
      g.fillRect((i % 8) * 32, (i >> 3) * 32, 32, 32)
    }
  })
  box(1.2, 0.07, 1.2, wood('#7a5238', 0.5, 0.5), -2.9, 0.82, 2)
  box(1, 0.02, 1, M('#ffffff', { map: chess }), -2.9, 0.865, 2)
  const turn = (pts) =>
    new THREE.LatheGeometry(
      pts.map(([r, y]) => new THREE.Vector2(r, y)),
      20,
    )
  const foot = [
    [0, 0],
    [0.042, 0],
    [0.042, 0.012],
    [0.03, 0.022],
    [0.034, 0.03],
  ]
  const pieces = {
    pawn: turn([...foot, [0.014, 0.075], [0.026, 0.08], [0.012, 0.086], [0.022, 0.102], [0.016, 0.118], [0, 0.122]]),
    rook: turn([...foot, [0.022, 0.05], [0.02, 0.11], [0.033, 0.115], [0.033, 0.14], [0.02, 0.14], [0, 0.132]]),
    bishop: turn([
      ...foot,
      [0.014, 0.1],
      [0.028, 0.107],
      [0.012, 0.113],
      [0.024, 0.14],
      [0.012, 0.165],
      [0.004, 0.17],
      [0.008, 0.178],
      [0, 0.183],
    ]),
    king: turn([
      ...foot,
      [0.016, 0.13],
      [0.032, 0.138],
      [0.018, 0.146],
      [0.028, 0.185],
      [0.01, 0.19],
      [0.01, 0.215],
      [0, 0.218],
    ]),
  }
  const back = ['rook', 'bishop', 'bishop', 'king', 'king', 'bishop', 'bishop', 'rook']
  const ivory = M('#e8dcc0', { roughness: 0.32 }),
    ebony = M('#1c130e', { roughness: 0.28 })
  for (let i = 0; i < 32; i++) {
    const col = i % 8,
      row = i < 16 ? i >> 3 : 6 + ((i - 16) >> 3)
    const kind = row === 1 || row === 6 ? 'pawn' : back[col]
    mesh(pieces[kind], i < 16 ? ebony : ivory, -3.338 + col * 0.125, 0.875, 1.562 + row * 0.125)
  }
  put(assets.teacup, 0.14, -2.36, 0.87, 2.44, 0.5)
  const puffs = Array.from({ length: 7 }, () => {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowTex(), color: '#cfd6ff', transparent: true, depthWrite: false }),
    )
    scene.add(s)
    return s
  })

  // typewriter; the paper shows what the visitor types
  const tw = new THREE.Group()
  tw.position.set(-2.5, T, -0.75)
  scene.add(tw)
  const red = M('#6e1f1c', { roughness: 0.18, metalness: 0.45, envMapIntensity: 1 })
  box(0.95, 0.2, 0.62, red, 0, 0.1, 0, tw)
  box(0.95, 0.16, 0.24, red, 0, 0.27, -0.18, tw)
  cyl(0.07, 0.07, 1.12, '#22222e', 0, 0.39, -0.22, tw).rotation.z = Math.PI / 2
  const paperCanvas = document.createElement('canvas')
  paperCanvas.width = 512
  paperCanvas.height = 512
  const paperTex = new THREE.CanvasTexture(paperCanvas)
  paperTex.colorSpace = THREE.SRGBColorSpace
  const paper = mesh(
    new THREE.PlaneGeometry(0.66, 0.66),
    new THREE.MeshBasicMaterial({ map: paperTex, color: '#e8e4da' }),
    0,
    0.74,
    -0.25,
    tw,
  )
  paper.castShadow = false
  let typed = null
  const drawPaper = (text) => {
    const g = paperCanvas.getContext('2d')
    g.fillStyle = '#fbf7ea'
    g.fillRect(0, 0, 512, 512)
    g.fillStyle = '#24202c'
    g.font = '30px ui-monospace, Menlo, monospace'
    const words = (text || 'Dear Prasanto,').split(/(\s+)/),
      lines = ['']
    for (const w of words) {
      if (w.includes('\n')) lines.push('')
      else if ((lines.at(-1) + w).length > 24) lines.push(w.slice(0, 24))
      else lines[lines.length - 1] += w
    }
    lines
      .slice(-11)
      .forEach((l, i) => g.fillText(l + (i === Math.min(lines.length, 11) - 1 ? '_' : ''), 34, 58 + i * 40))
    paperTex.needsUpdate = true
  }
  const chrome = M('#c9c6c0', { metalness: 0.95, roughness: 0.2, envMapIntensity: 1 })
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 9; c++) {
      cyl(0.036, 0.036, 0.03, chrome, -0.36 + c * 0.09 + r * 0.015, 0.215, 0.02 + r * 0.095, tw)
      cyl(0.028, 0.028, 0.012, '#16141a', -0.36 + c * 0.09 + r * 0.015, 0.236, 0.02 + r * 0.095, tw)
    }

  // trophies and certificate
  const gold = M('#f2c04e', { metalness: 0.9, roughness: 0.22, envMapIntensity: 0.9 })
  const glass = M('#dff0ff', { metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.75, envMapIntensity: 1 })
  ;[-1.85, -1.4, -0.95, -0.5].forEach((x, i) => {
    box(0.32, 0.1, 0.28, '#1f49a8', x, T + 0.05, -1.6)
    if (i === 0) {
      mesh(new THREE.CylinderGeometry(0.075, 0.115, 0.46, 4), glass, x, T + 0.33, -1.6).rotation.y = 0.6
      mesh(new THREE.ConeGeometry(0.075, 0.13, 4), glass, x, T + 0.625, -1.6).rotation.y = 0.6
    }
    if (i === 1) {
      cyl(0.04, 0.07, 0.2, gold, x, T + 0.2, -1.6)
      cyl(0.17, 0.07, 0.24, gold, x, T + 0.42, -1.6)
    }
    if (i === 2) {
      box(0.3, 0.46, 0.05, '#1f49a8', x, T + 0.33, -1.6)
      const cert = canvasTex(128, 196, (g) => {
        g.fillStyle = '#f7efd8'
        g.fillRect(0, 0, 128, 196)
        g.fillStyle = '#1f2a5c'
        g.textAlign = 'center'
        g.font = '800 40px sans-serif'
        g.fillText('100%', 64, 100)
        g.font = '600 17px sans-serif'
        g.fillText('ADOBE', 64, 132)
      })
      mesh(
        new THREE.PlaneGeometry(0.24, 0.38),
        new THREE.MeshBasicMaterial({ map: cert, color: '#ddd8cc' }),
        x,
        T + 0.33,
        -1.57,
      )
    }
    if (i === 3) mesh(new THREE.TorusKnotGeometry(0.1, 0.035, 80, 10), gold, x, T + 0.28, -1.6)
  })

  // big book
  const book = new THREE.Group()
  book.position.set(0, T, -0.75)
  book.rotation.y = -0.15
  scene.add(book)
  box(1.15, 0.05, 0.85, '#7d2338', 0, 0.025, 0, book)
  box(1.08, 0.13, 0.8, '#f6eed8', 0.02, 0.115, 0, book)
  box(1.15, 0.05, 0.85, '#7d2338', 0, 0.205, 0, book)
  box(0.08, 0.23, 0.85, '#5c1628', -0.57, 0.115, 0, book)

  // globe
  const gl = new THREE.Group()
  gl.position.set(0.95, T, -1.2)
  scene.add(gl)
  cyl(0.2, 0.26, 0.07, gold, 0, 0.035, 0, gl)
  cyl(0.025, 0.025, 0.24, gold, 0, 0.17, 0, gl)
  const world = canvasTex(1024, 512, (g) => {
    const src = assets.earthBrc?.image
    if (src) g.drawImage(src, 0, 0, 1024, 512)
    const d = g.getImageData(0, 0, 1024, 512)
    for (let i = 0; i < d.data.length; i += 4) {
      const h = d.data[i],
        land = Math.min(1, Math.max(0, (h - 6) / 18)),
        n = (rand() - 0.5) * 9
      d.data[i] = 38 + land * (150 + h * 0.2 - 38) + n
      d.data[i + 1] = 66 + land * (124 + h * 0.1 - 66) + n
      d.data[i + 2] = 82 + land * (78 - 82) + n
    }
    g.putImageData(d, 0, 0)
    g.strokeStyle = 'rgba(232,214,170,.28)'
    g.lineWidth = 1
    for (let x = 0; x <= 1024; x += 85.3) {
      g.beginPath()
      g.moveTo(x, 0)
      g.lineTo(x, 512)
      g.stroke()
    }
    for (let y = 0; y <= 512; y += 64) {
      g.beginPath()
      g.moveTo(0, y)
      g.lineTo(1024, y)
      g.stroke()
    }
  })
  const earth = ball(
    0.36,
    M('#ffffff', { map: world, roughness: 0.32, metalness: 0.1, envMapIntensity: 0.6 }),
    0,
    0.62,
    0,
    gl,
  )
  const ring = mesh(new THREE.TorusGeometry(0.43, 0.016, 8, 72), gold, 0, 0.62, 0, gl)

  // laptop
  const lap = new THREE.Group()
  lap.position.set(2.35, T, -0.95)
  lap.rotation.y = -0.3
  scene.add(lap)
  box(1.15, 0.06, 0.8, '#9ea0a6', 0, 0.03, 0, lap)
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 11; c++) box(0.075, 0.015, 0.075, '#17181d', -0.45 + c * 0.09, 0.066, -0.2 + r * 0.09, lap)
  const lid = new THREE.Group()
  lid.position.set(0, 0.05, -0.4)
  lid.rotation.x = -0.18
  lap.add(lid)
  box(1.15, 0.76, 0.04, '#9ea0a6', 0, 0.38, 0, lid)
  mesh(new THREE.PlaneGeometry(1.06, 0.66), new THREE.MeshBasicMaterial({ map: screenTex() }), 0, 0.38, 0.022, lid)

  // lights: cool fill, warm low sun through a window frame
  const hemi = new THREE.HemisphereLight('#cfd8ff', '#5a3a22', 0.4)
  const sun = new THREE.DirectionalLight('#ffdca6', 0)
  sun.position.set(7, 7.5, 5)
  sun.target.position.set(-1, 0.5, -2)
  sun.castShadow = !small
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.0005
  sun.shadow.normalBias = 0.02
  sun.shadow.radius = 3
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 8, bottom: -6, near: 1, far: 26 })
  scene.add(hemi, sun, sun.target)
  // window mullions out of view; they throw the striped shadows
  for (let i = 0; i < 4; i++) box(0.14, 7, 0.14, '#222222', 3.6 + i * 0.95, 5.6, 2.6).rotation.z = 0.5

  const dp = new Float32Array(260 * 3)
  for (let i = 0; i < 260; i++) dp.set([(rand() - 0.5) * 9, rand() * 5, rand() * 6 - 3], i * 3)
  const dg = new THREE.BufferGeometry()
  dg.setAttribute('position', new THREE.BufferAttribute(dp, 3))
  const dust = new THREE.Points(
    dg,
    new THREE.PointsMaterial({
      map: glowTex(),
      size: 0.025,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  )
  scene.add(dust)

  const pos = new THREE.Vector3(0, 3, 12),
    look = new THREE.Vector3(0, 2, 0)
  const tPos = new THREE.Vector3(),
    tLook = new THREE.Vector3(),
    wall = new THREE.Color(),
    v = new THREE.Vector3()
  let aspect = 1,
    W = 1,
    H = 1,
    daylight = 0
  const vp = new THREE.Vector3(),
    vl = new THREE.Vector3(),
    tmp = new THREE.Vector3()
  // eases in as well as out, so flights between objects never start with a jerk
  const spring = (cur, goal, vel, dt, w = 4.6) => {
    const e = Math.exp(-w * dt)
    tmp.subVectors(cur, goal)
    const t2 = tmp.clone().multiplyScalar(w).add(vel).multiplyScalar(dt)
    vel.addScaledVector(t2, -w).add(t2.clone().multiplyScalar(0)).multiplyScalar(e)
    cur.copy(goal).add(tmp.add(t2).multiplyScalar(e))
  }
  let shiftX = 0,
    shiftY = 0
  return {
    scene,
    camera,
    glow: () => [lerp(0.3, 0.1, daylight), lerp(0.9, 1.5, daylight)],
    exposure: () => lerp(1.05, 1, daylight),
    resize(a, w, h) {
      aspect = a
      W = w
      H = h
      camera.aspect = a
      camera.fov = a < 0.8 ? 62 : 46
      camera.updateProjectionMatrix()
    },
    focus() {
      const s = SHOTS[store.active]
      if (!s?.dot) return null
      v.set(...s.dot).project(camera)
      return [(v.x + 1) / 2, (1 - v.y) / 2, v.z < 1]
    },
    shadowKey: () => (daylight > 0.05 ? 'sun' : 'lamp'),
    update(t, dt, snap) {
      const id = SHOTS[store.active] ? store.active : 'room'
      const s = SHOTS[id],
        p = store.p[id] || 0
      tPos.set(...s.pos)
      tLook.set(...s.look)
      const narrow = aspect < 0.8
      if (id === 'room') {
        tPos.z += lerp(1.2, -0.4, p)
        if (narrow) tPos.z += 6.5
      } else {
        tPos.lerp(tLook, p * 0.08)
        tPos.x += (p - 0.5) * 0.3
        if (narrow)
          tPos
            .sub(tLook)
            .multiplyScalar(id === 'skills' ? 1.7 : 1.4)
            .add(tLook)
      }
      tPos.x += store.pointer.x * 0.22
      tPos.y -= store.pointer.y * 0.16
      if (snap) {
        pos.copy(tPos)
        look.copy(tLook)
        vp.set(0, 0, 0)
        vl.set(0, 0, 0)
      } else {
        spring(pos, tPos, vp, dt)
        spring(look, tLook, vl, dt)
      }
      camera.position.copy(pos)
      camera.lookAt(look)
      // make room for an open drawer
      const open = store.drawer && id !== 'room'
      shiftX = damp(shiftX, open && W >= 900 ? 0.2 : 0, 4.5, dt)
      shiftY = damp(shiftY, open && W < 900 ? 0.24 : 0, 4.5, dt)
      if (shiftX > 0.001 || shiftY > 0.001) camera.setViewOffset(W, H, W * shiftX, H * shiftY, W, H)
      else camera.clearViewOffset()

      // night when you walk in, then the sun comes up as you scroll. The cord overrides it.
      const base = id === 'room' ? smoothstep(p, 0.35, 0.75) : 1
      const want = store.lamp ? base : 0
      daylight = snap ? want : damp(daylight, want, 3, dt)
      wallMat.color.set('#1b2444').lerp(wall.set('#34497d'), daylight)
      hemi.intensity = lerp(0.25, 0.45, daylight)
      sun.intensity = lerp(0, 3, daylight)
      spot.intensity = lerp(70, 3, daylight)
      scene.environmentIntensity = lerp(0.18, 0.6, daylight)
      cone.visible = daylight < 0.5
      bulb.visible = true

      if (id === 'write' && store.typed !== typed) {
        typed = store.typed
        drawPaper(typed)
      } else if (typed === null) {
        typed = ''
        drawPaper('')
      }
      kite.rotation.z = Math.sin(t * 0.8) * 0.08
      earth.rotation.y = t * 0.3 + store.project * 2.1
      ring.rotation.z = 0.4
      puffs.forEach((q, i) => {
        const f = (t * 0.25 + i / 7) % 1
        q.position.set(-2.36 + Math.sin(f * 7 + i) * 0.04, 1.02 + f * 0.6, 2.44)
        q.scale.setScalar(0.08 + f * 0.2)
        q.material.opacity = 0.09 * (1 - f)
      })
      dust.rotation.y = Math.sin(t * 0.05) * 0.15
      dust.position.y = Math.sin(t * 0.3) * 0.1
    },
  }
}
