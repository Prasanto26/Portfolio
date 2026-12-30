import * as THREE from 'three'
import gsap from 'gsap'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { store } from '../../store/scrollStore'
import { profile } from '../../data'
import { loadAssets } from './assets'
import { createSpace } from '../scenes/space'
import { createDelta } from '../scenes/delta'
import { createCity } from '../scenes/city'
import { createRoom, ROOM_IDS } from '../scenes/room'

function worldFor(id) {
  if (id === 'hero' || id === 'why') return 'space'
  if (id === 'statement') return 'delta'
  if (id === 'about') return (store.p.about || 0) < 0.34 ? 'delta' : 'city'
  if (ROOM_IDS.includes(id)) return 'room'
  if (id === 'window' || id === 'contact') return 'city'
  return null
}

export async function createEngine(canvas, overlay) {
  const small = window.innerWidth < 760
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
  let dpr = Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.4)
  renderer.setPixelRatio(dpr)
  renderer.shadowMap.enabled = !small
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.setClearColor('#04050d')

  const assets = await loadAssets()
  const worlds = {
    space: createSpace({ small, dpr, first: profile.first, title: overlay.title, assets }),
    delta: createDelta({ small, assets }),
    city: createCity({ small, assets }),
    room: createRoom({ small, profile, renderer, assets }),
  }

  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: small ? 0 : 2 })
  const composer = new EffectComposer(renderer, target)
  const pass = new RenderPass(worlds.space.scene, worlds.space.camera)
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.4, 0.55, 0.9)
  composer.addPass(pass)
  composer.addPass(bloom)
  composer.addPass(new OutputPass())

  const resize = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    renderer.setPixelRatio(dpr)
    renderer.setSize(w, h, false)
    composer.setPixelRatio(dpr)
    composer.setSize(w, h)
    Object.values(worlds).forEach((x) => x.resize(w / h, w, h))
  }
  resize()
  window.addEventListener('resize', resize)

  let current = 'space',
    slow = 0,
    frames = 0,
    shadowKey = ''
  const dissolve = overlay.fade()
  const dctx = dissolve.getContext('2d')
  const place = (el, [x, y, vis = true]) => {
    el.style.transform = `translate3d(${x * canvas.clientWidth}px, ${y * canvas.clientHeight}px, 0)`
    el.style.visibility = vis && x > 0.02 && x < 0.98 ? 'visible' : 'hidden'
  }

  const tick = (time, deltaMs) => {
    const dt = Math.min(deltaMs / 1000, 0.05)
    // ease scroll progress so camera moves glide, even with a notched mouse wheel
    const k = 1 - Math.exp(-11 * dt)
    for (const id in store.raw) {
      const cur = store.p[id] ?? store.raw[id]
      store.p[id] = Math.abs(store.raw[id] - cur) > 0.6 ? store.raw[id] : cur + (store.raw[id] - cur) * k
    }
    const next = worldFor(store.active)
    if (!next) return // an opaque HTML section covers the canvas
    let snap = false
    if (next !== current) {
      // cross-dissolve: keep the last frame of the old scene on top and fade it away
      composerRender(worlds[current])
      dissolve.width = Math.round(canvas.width / 2)
      dissolve.height = Math.round(canvas.height / 2)
      dctx.drawImage(canvas, 0, 0, dissolve.width, dissolve.height)
      gsap.fromTo(
        dissolve,
        { opacity: 1, scale: 1 },
        { opacity: 0, scale: 1.07, duration: 1.15, ease: 'power2.inOut', overwrite: true },
      )
      current = next
      snap = true
    }

    const world = worlds[current]
    world.update(time, dt, snap)
    const key = current + (world.shadowKey?.() ?? '')
    if (key !== shadowKey) {
      shadowKey = key
      renderer.shadowMap.needsUpdate = true
    }
    composerRender(world)

    if (current === 'space' && store.active === 'why')
      overlay.nodes().forEach((el, i) => place(el, worlds.space.project(i)))
    if (current === 'room') {
      const dot = overlay.dot()
      const at = worlds.room.focus()
      if (dot) at ? place(dot, at) : (dot.style.visibility = 'hidden')
    }

    // step the quality down if this device can't hold a smooth frame rate
    if (deltaMs < 250) {
      slow += deltaMs > 24 ? 1 : 0
      frames++
    }
    if (frames === 60) {
      if (slow > 24 && dpr > 0.75) {
        dpr = Math.max(0.75, dpr - 0.25)
        resize()
      }
      slow = frames = 0
    }
  }
  function composerRender(world) {
    pass.scene = world.scene
    pass.camera = world.camera
    renderer.toneMappingExposure = world.exposure?.() ?? 1
    const [strength, threshold] = world.glow()
    bloom.strength = strength
    bloom.threshold = threshold
    composer.render()
  }
  // Draw every scene once, behind the preloader, exactly as it will be drawn later.
  // That builds the shaders and uploads geometry and textures now instead of mid-scroll.
  const warm = (world) => {
    const hidden = [],
      culled = []
    world.scene.traverse((o) => {
      if (!o.visible) {
        hidden.push(o)
        o.visible = true
      }
      if (o.frustumCulled) {
        culled.push(o)
        o.frustumCulled = false
      }
      for (const m of o.material ? [o.material].flat() : [])
        for (const k of ['map', 'normalMap', 'roughnessMap', 'bumpMap', 'emissiveMap'])
          if (m[k]?.image) renderer.initTexture(m[k])
    })
    for (const t of world.textures ?? []) renderer.initTexture(t)
    renderer.shadowMap.needsUpdate = true
    composerRender(world)
    for (const o of hidden) o.visible = false
    for (const o of culled) o.frustumCulled = true
  }
  for (const w of Object.values(worlds)) {
    warm(w)
    await new Promise((r) => setTimeout(r, 30)) // let the loading counter move between scenes
  }

  gsap.ticker.add(tick)

  return () => {
    gsap.ticker.remove(tick)
    window.removeEventListener('resize', resize)
    composer.dispose()
    renderer.dispose()
  }
}
