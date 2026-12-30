import * as THREE from 'three'
import { store } from '../../store/scrollStore'
import { canvasTex, glowTex, rand } from '../utils/textures'
import { noiseTex } from '../utils/noise'
import { makeBlock } from '../objects/buildings'

const { lerp, smoothstep } = THREE.MathUtils

// one bay of a real-looking facade: weathered brick/plaster, framed windows, sills, grilles
function facade(day, brick) {
  const state = []
  for (let i = 0; i < 64; i++) state.push([rand(), rand(), rand()])
  const paint = (mode) =>
    canvasTex(512, 1024, (g) => {
      if (mode === 'glow') {
        g.fillStyle = '#000'
        g.fillRect(0, 0, 512, 1024)
      } else {
        if (brick?.image)
          for (let x = 0; x < 512; x += 256)
            for (let y = 0; y < 1024; y += 256) g.drawImage(brick.image, x, y, 256, 256)
        g.fillStyle = day ? 'rgba(214,190,160,.66)' : 'rgba(128,132,160,.66)'
        g.fillRect(0, 0, 512, 1024)
        for (let i = 0; i < 260; i++) {
          // rain streaks
          const x = rand() * 512,
            y = rand() * 1024,
            h = 20 + rand() * 120
          const gr = g.createLinearGradient(0, y, 0, y + h)
          gr.addColorStop(0, `rgba(35,25,18,${rand() * 0.22})`)
          gr.addColorStop(1, 'rgba(35,25,18,0)')
          g.fillStyle = gr
          g.fillRect(x, y, 2 + rand() * 7, h)
        }
      }
      state.forEach(([a, b, c], i) => {
        const x = (i % 4) * 128 + 30,
          y = ((i / 4) | 0) * 64 + 12,
          w = 66,
          h = 40
        if (mode === 'glow') {
          if (a < 0.26) {
            g.fillStyle = b < 0.7 ? `rgb(255,${170 + c * 50},${90 + c * 60})` : '#b9d4ff'
            g.globalAlpha = 0.45 + c * 0.55
            g.fillRect(x + 3, y + 3, w - 6, h - 6)
            g.globalAlpha = 1
            g.fillStyle = '#000'
            g.fillRect(x + w / 2 - 1, y, 3, h)
            if (b > 0.5) g.fillRect(x, y, w * 0.3, h)
          }
          return
        }
        g.fillStyle = 'rgba(0,0,0,.38)'
        g.fillRect(x - 3, y - 4, w + 6, h + 7) // reveal shadow
        const gl = g.createLinearGradient(x, y, x + w, y + h)
        gl.addColorStop(0, day ? '#5f7488' : '#1a2036')
        gl.addColorStop(0.5, day ? '#27303c' : '#090c18')
        gl.addColorStop(1, day ? '#8c7d6d' : '#121728')
        g.fillStyle = gl
        g.fillRect(x, y, w, h)
        g.strokeStyle = day ? '#d9cdb8' : '#59607a'
        g.lineWidth = 2.5
        g.strokeRect(x, y, w, h)
        g.beginPath()
        g.moveTo(x + w / 2, y)
        g.lineTo(x + w / 2, y + h)
        g.stroke()
        if (b < 0.45) {
          g.fillStyle = `hsla(${c * 360} 25% ${day ? 58 : 20}% / .9)`
          g.fillRect(x + 2, y + 2, w / 2 - 4, h * (0.4 + a * 0.6) - 4)
        } // curtain
        if (c < 0.35) {
          g.lineWidth = 1
          g.strokeStyle = 'rgba(30,25,20,.7)'
          for (let k = x + 8; k < x + w; k += 9) {
            g.beginPath()
            g.moveTo(k, y)
            g.lineTo(k, y + h)
            g.stroke()
          }
        }
        g.fillStyle = day ? '#e7dcc6' : '#636a86'
        g.fillRect(x - 6, y + h, w + 12, 5)
        g.fillStyle = 'rgba(0,0,0,.3)'
        g.fillRect(x - 6, y + h + 5, w + 12, 4)
        if (b > 0.86) {
          g.fillStyle = day ? '#d4d0c8' : '#5d6274'
          g.fillRect(x + w + 6, y + 14, 24, 17)
          g.fillStyle = 'rgba(0,0,0,.45)'
          g.fillRect(x + w + 9, y + 18, 14, 9)
        } // AC unit
      })
    })
  const map = paint('color'),
    glow = day ? null : paint('glow')
  for (const t of [map, glow])
    if (t) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping
      t.anisotropy = 8
    }
  return { map, glow }
}

const skyTex = (top, mid, bottom, stars) =>
  canvasTex(512, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 512)
    gr.addColorStop(0, top)
    gr.addColorStop(0.55, mid)
    gr.addColorStop(1, bottom)
    g.fillStyle = gr
    g.fillRect(0, 0, 512, 512)
    if (stars)
      for (let i = 0; i < 220; i++) {
        g.fillStyle = `rgba(255,255,255,${rand() * 0.7})`
        g.fillRect(rand() * 512, rand() * 220, 1, 1)
      }
  })

export function createCity({ small, assets }) {
  const scene = new THREE.Scene()
  const night = new THREE.Color('#1f2d66'),
    day = new THREE.Color('#e6d2b6')
  const nightSky = skyTex('#050a26', '#17246a', '#6673b4', true),
    daySky = skyTex('#9fbcdc', '#e6dccb', '#f2d8ae')
  scene.background = nightSky
  scene.fog = new THREE.Fog(night.clone(), 16, 66)
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200)
  const hemi = new THREE.HemisphereLight('#7f91c4', '#1c1410', 1.6)
  const sun = new THREE.DirectionalLight('#9db0e8', 1)
  sun.position.set(-14, 16, 9)
  sun.castShadow = !small
  sun.shadow.mapSize.set(1536, 1536)
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.05
  Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 90 })
  scene.add(hemi, sun)

  const nightF = facade(false, assets.brick),
    dayF = facade(true, assets.brick)
  const mat = new THREE.MeshStandardMaterial({
    map: nightF.map,
    emissive: '#ffffff',
    emissiveMap: nightF.glow,
    emissiveIntensity: 1.2,
    roughness: 0.88,
  })
  const grain = noiseTex(
    256,
    (n) => {
      const v = 150 + n * 105
      return [v, v, v, 255]
    },
    5,
    6,
    4,
  )
  const detail = new THREE.MeshStandardMaterial({ vertexColors: true, map: grain, roughness: 0.92 })
  const litMat = new THREE.MeshBasicMaterial({ vertexColors: true })

  // lay the blocks out in a tight, uneven grid
  const tint = new THREE.Color(),
    tones = ['#ffffff', '#f4cdb0', '#d3ddd6', '#f6e2ba', '#d8a793', '#e2e2ea', '#bfcde0', '#f0d09a']
  const near = [],
    far = []
  for (let i = 0; i < (small ? 5 : 8); i++)
    near.push({
      kit: makeBlock(3 + ((rand() * 2) | 0), 3 + ((rand() * 2) | 0), 5 + ((rand() * rand() * 11) | 0), !small || i < 3),
      at: [],
    })
  for (let i = 0; i < 4; i++)
    far.push({ kit: makeBlock(3 + ((rand() * 2) | 0), 3, 5 + ((rand() * 9) | 0), false), at: [] })
  const q = new THREE.Quaternion(),
    v = new THREE.Vector3(),
    one = new THREE.Vector3(1.3, 1.3, 1.3),
    up = new THREE.Vector3(0, 1, 0)
  const trees = []
  for (let gz = 7; gz > -70; gz -= 3.9)
    for (let gx = -40.25; gx < 40; gx += 3.95) {
      let x = gx + (rand() - 0.5) * 0.6
      const z = gz + (rand() - 0.5) * 0.6
      if (Math.abs(x + 9) < 1.9) x = x < -9 ? -11.5 : -6.5 // line both sides of                // the lit street
      if (z > -4 && x > -8 && x < 8.8) continue // room for the open window
      if (z > 2 && x > -13 && x < 13) continue
      if (rand() < 0.07) {
        for (let k = 0; k < 5; k++)
          trees.push([x + (rand() - 0.5) * 2, -6.6 + rand() * 0.3, z + (rand() - 0.5) * 2, 0.45 + rand() * 0.5])
        continue
      }
      const kit = (z > -22 ? near : far)[(rand() * (z > -22 ? near.length : far.length)) | 0]
      const turn = Math.abs(x + 9) < 3.4 ? (x < -9 ? 1 : -1) : [0, 0, 0, 1, -1, 2][(rand() * 6) | 0]
      kit.at.push({
        m: new THREE.Matrix4().compose(
          v.set(x, -7 + (rand() - 0.7) * 0.5, z),
          q.setFromAxisAngle(up, (turn * Math.PI) / 2 + (rand() - 0.5) * 0.05),
          one,
        ),
        c: tint
          .set(tones[(rand() * tones.length) | 0])
          .multiplyScalar(0.72 + rand() * 0.28)
          .clone(),
      })
    }
  // low rooftops below the open window
  const low = { kit: makeBlock(3, 3, 5, true), at: [] }
  near.push(low)
  for (let gz = 3.4; gz < 13; gz += 3.3)
    for (let gx = -5.4; gx < 10; gx += 3.4) {
      low.at.push({
        m: new THREE.Matrix4().compose(
          v.set(gx + (rand() - 0.5) * 0.6, -7.3 - rand() * 0.6, gz),
          q.setFromAxisAngle(up, (rand() - 0.5) * 0.2),
          new THREE.Vector3(1.15, 0.85 + rand() * 0.4, 1.15),
        ),
        c: tint
          .set(tones[(rand() * tones.length) | 0])
          .multiplyScalar(0.75)
          .clone(),
      })
    }
  const lights = []
  for (const [list, shadows] of [
    [near, true],
    [far, false],
  ])
    for (const { kit, at } of list) {
      for (const [geo, material] of [
        [kit.walls, mat],
        [kit.parts, detail],
        [kit.lit, litMat],
      ]) {
        if (!geo || !at.length) continue
        const mesh = new THREE.InstancedMesh(geo, material, at.length)
        at.forEach((b, i) => {
          mesh.setMatrixAt(i, b.m)
          if (material !== litMat) mesh.setColorAt(i, b.c)
        })
        mesh.computeBoundingSphere()
        mesh.castShadow = mesh.receiveShadow = shadows && material !== litMat
        scene.add(mesh)
        if (material === litMat) lights.push(mesh)
      }
    }
  const leaf = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 2),
    new THREE.MeshStandardMaterial({ color: '#425c2e', map: grain, roughness: 1 }),
    trees.length,
  )
  trees.forEach(([x, y, z, r], i) =>
    leaf.setMatrixAt(i, new THREE.Matrix4().compose(v.set(x, y, z), q.identity(), new THREE.Vector3(r, r * 0.8, r))),
  )
  scene.add(leaf)
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.MeshStandardMaterial({ color: '#4a413a', roughness: 1, map: grain }),
  )
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -7.02
  ground.receiveShadow = true
  scene.add(ground)

  // the orange lit street
  const glow = glowTex()
  const street = new THREE.Group()
  scene.add(street)
  const road = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 70), new THREE.MeshBasicMaterial({ color: '#d98532' }))
  road.rotation.x = -Math.PI / 2
  road.position.set(-9, -6.9, -25)
  street.add(road)
  for (let i = 0; i < 46; i++) {
    const lamp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glow,
        color: '#ff9a3c',
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    )
    lamp.position.set(-9 + (i % 2 ? 1.1 : -1.1), -5.8, 8 - i * 1.4)
    lamp.scale.setScalar(0.6 + rand() * 0.5)
    street.add(lamp)
  }

  // the one open window with a desk inside
  for (let i = 0; i < 90; i++) {
    const lamp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glow,
        color: rand() < 0.8 ? '#ffae57' : '#cfe0ff',
        transparent: true,
        opacity: 0.35 + rand() * 0.4,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    )
    lamp.position.set((rand() - 0.5) * 70, -6.2, -2 - rand() * 64)
    lamp.scale.setScalar(0.5 + rand() * 1.3)
    if (lamp.position.x < -7.5 || lamp.position.x > 8.5 || lamp.position.z < -8) street.add(lamp)
  }
  const cars = []
  for (let i = 0; i < 26; i++) {
    const car = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glow,
        color: i % 2 ? '#ff4a2a' : '#fff2cc',
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    )
    car.position.set(-9 + (i % 2 ? 0.55 : -0.55), -6.7, 8 - rand() * 68)
    car.scale.set(0.42, 0.3, 1)
    street.add(car)
    cars.push(car)
  }
  const spill = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 74),
    new THREE.MeshBasicMaterial({
      map: glow,
      color: '#ff9a3c',
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  )
  spill.rotation.x = -Math.PI / 2
  spill.position.set(-9, -6.6, -22)
  street.add(spill)

  const home = new THREE.Group()
  scene.add(home)
  const wallMap = nightF.map.clone()
  wallMap.repeat.set(1, 1.6)
  const wall = new THREE.MeshStandardMaterial({ map: wallMap, color: '#c9c2c0', roughness: 0.9 })
  const add = (w, h, d, x, y, z, material = wall) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material)
    o.position.set(x, y, z)
    home.add(o)
    return o
  }
  add(4, 13.4, 1, -3.4, -3.3, 0)
  add(4, 13.4, 1, 3.4, -3.3, 0)
  add(2.8, 6.8, 1, 0, -6.6, 0)
  add(2.8, 1.6, 1, 0, 2.6, 0)
  add(2.8, 5, 0.1, 0, -0.7, -0.9, new THREE.MeshBasicMaterial({ color: '#d98a3a' }))
  const dark = new THREE.MeshBasicMaterial({ color: '#4a2410' }),
    cream = new THREE.MeshBasicMaterial({ color: '#fff0c8' })
  add(1.9, 0.1, 0.3, 0.1, -1.7, -0.5, dark)
  add(0.08, 1.4, 0.2, -0.75, -2.4, -0.5, dark)
  add(0.08, 1.4, 0.2, 0.95, -2.4, -0.5, dark)
  add(0.75, 0.48, 0.06, 0.3, -1.4, -0.5, dark)
  add(0.62, 0.36, 0.02, 0.3, -1.4, -0.45, cream)
  add(0.05, 0.8, 0.05, -0.62, -1.3, -0.5, dark)
  add(0.42, 0.24, 0.2, -0.5, -0.86, -0.5, cream)
  add(0.6, 0.7, 0.1, 0.35, -2.2, -0.2, dark)
  add(0.7, 0.9, 0.05, -0.6, 0.5, -0.8, dark)
  const shutter = new THREE.MeshStandardMaterial({ color: '#6d5a4a', roughness: 0.7 })
  for (const side of [-1, 1]) {
    const hinge = new THREE.Group()
    hinge.position.set(side * 1.4, -0.7, 0.55)
    hinge.rotation.y = side * 1.1
    home.add(hinge)
    for (const [w, h, x, y] of [
      [0.08, 5, 0, 0],
      [0.08, 5, -side * 0.9, 0],
      [0.9, 0.08, -side * 0.45, 2.5],
      [0.9, 0.08, -side * 0.45, -2.5],
      [0.9, 0.06, -side * 0.45, 0],
    ]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), shutter)
      bar.position.set(x, y, 0)
      hinge.add(bar)
    }
  }
  const stone = new THREE.MeshStandardMaterial({ color: '#a59a90', roughness: 0.9 })
  const lamplit = new THREE.MeshBasicMaterial({ color: '#ffd08a' }),
    grille = new THREE.MeshBasicMaterial({ color: '#2a1a14' })
  for (const y of [-5.4, -3.3, 2.05, 3.4]) add(11.2, 0.14, 0.4, 0, y, 0.55, stone)
  for (const [x, w] of [
    [-3.6, 1.1],
    [3.1, 0.8],
  ]) {
    add(w, 0.8, 0.8, x, 3.9, 0, stone)
    add(w + 0.15, 0.08, 0.9, x, 4.33, 0, stone)
  }
  for (let x = -5.2; x <= 5.2; x += 0.4) add(0.03, 0.34, 0.03, x, 3.62, 0.66, grille)
  add(10.8, 0.04, 0.04, 0, 3.8, 0.66, grille)
  for (const x of [-4.9, -1.75, 1.75, 4.9]) add(0.08, 12.8, 0.08, x, -3, 0.56, grille)
  for (const [x, y, on] of [
    [-3.4, -0.6, 0],
    [3.4, -0.6, 1],
    [-3.4, 2.45, 1],
    [3.4, 2.45, 0],
    [-3.4, -4.4, 0],
    [3.4, -4.4, 0],
  ]) {
    add(1.25, 1.35, 0.06, x, y, 0.52, on ? lamplit : grille)
    for (let k = -2; k <= 2; k++) add(0.025, 1.35, 0.03, x + k * 0.25, y, 0.58, grille)
    add(1.6, 0.09, 0.45, x, y + 0.78, 0.65, stone)
    add(1.5, 0.09, 0.2, x, y - 0.73, 0.58, stone)
    if (!on) add(0.55, 0.32, 0.28, x + 0.25, y - 1, 0.65, stone)
  }
  add(3.1, 0.16, 0.6, 0, -3.25, 0.5)
  add(3.1, 0.16, 0.4, 0, 1.9, 0.5)
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glow,
      color: '#ffb547',
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  )
  halo.position.set(0, -0.8, 1.2)
  halo.scale.set(9, 11, 1)
  home.add(halo)

  let isDay = false
  return {
    scene,
    camera,
    glow: () => (isDay ? [0.12, 1] : [0.55, 0.7]),
    exposure: () => (isDay ? 0.95 : 1.35),
    resize(a) {
      camera.aspect = a
      camera.fov = a < 0.8 ? 66 : 50
      camera.updateProjectionMatrix()
    },
    textures: [nightF.map, nightF.glow, dayF.map, daySky, nightSky],
    shadowKey: () => (isDay ? 'day' : 'night'),
    update(t, dt) {
      cars.forEach((c, i) => {
        c.position.z += dt * (i % 2 ? -2.2 : 2.2)
        if (c.position.z > 8) c.position.z = -60
        if (c.position.z < -60) c.position.z = 8
      })
      isDay = store.active === 'window' || store.active === 'contact'
      scene.background = isDay ? daySky : nightSky
      scene.fog.color.copy(isDay ? day : night)
      scene.fog.near = isDay ? 13 : 18
      scene.fog.far = isDay ? 66 : 82
      hemi.color.set(isDay ? '#cfe0f5' : '#7f91c4')
      hemi.groundColor.set(isDay ? '#7a5c40' : '#1c1410')
      hemi.intensity = isDay ? 1.3 : 3.2
      sun.color.set(isDay ? '#ffcf94' : '#9db0e8')
      sun.intensity = isDay ? 3.4 : 2
      mat.map = isDay ? dayF.map : nightF.map
      mat.emissiveIntensity = isDay ? 0 : 1.7
      detail.color.set(isDay ? '#ffffff' : '#8f9ad0')
      for (const l of lights) l.visible = !isDay
      home.visible = street.visible = !isDay
      const px = store.pointer.x,
        py = store.pointer.y
      if (isDay) {
        const p = store.p[store.active] || 0
        const x = store.active === 'window' ? lerp(-4, 0, p) : lerp(0, 6, p)
        camera.position.set(x + px, 5.5 - py * 0.5, 15)
        camera.lookAt(x * 0.3 + px * 0.5, -1, -14)
      } else {
        const p = Math.max(0, ((store.p.about || 0) - 0.34) / 0.66)
        const zoom = smoothstep(p, 0.55, 1)
        camera.position.set(
          lerp(lerp(-13, -1, smoothstep(p, 0, 0.6)), 0, zoom) + px * 0.5 * (1 - zoom),
          lerp(lerp(9, 0.6, smoothstep(p, 0, 0.65)), -0.9, zoom) - py * 0.4 * (1 - zoom),
          lerp(lerp(24, 14, p), 2.6, zoom),
        )
        camera.lookAt(lerp(-7, 0, smoothstep(p, 0, 0.6)), lerp(-3, -0.9, smoothstep(p, 0, 0.7)), -4)
      }
    },
  }
}
