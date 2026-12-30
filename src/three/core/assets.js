// Real textures, lighting and models. Loaded once, before the preloader finishes.
// Sources and licences: see CREDITS.md
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js'
import earthNight from '../../assets/textures/earth_night.webp'
import earthBrc from '../../assets/textures/earth_brc.webp'
import woodD from '../../assets/textures/wood_d.webp'
import woodB from '../../assets/textures/wood_b.webp'
import woodR from '../../assets/textures/wood_r.webp'
import brick from '../../assets/textures/brick.webp'
import envUrl from '../../assets/hdr/env.hdr?url'
import chair from '../../assets/models/SheenChair.glb?url'
import plant from '../../assets/models/DiffuseTransmissionPlant.glb?url'
import teacup from '../../assets/models/DiffuseTransmissionTeacup.glb?url'
import vase from '../../assets/models/GlassVaseFlowers.glb?url'

// data: URIs (single-file build) are decoded by hand so no network request is needed
async function bytes(url) {
  if (url.startsWith('data:'))
    return Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0)).buffer
  const r = await fetch(url)
  if (!r.ok) throw new Error(`${r.status} ${url}`)
  return r.arrayBuffer()
}

const image = (url, srgb = true) =>
  new Promise((res, rej) =>
    new THREE.TextureLoader().load(
      url,
      (t) => {
        if (srgb) t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = 8
        res(t)
      },
      undefined,
      rej,
    ),
  )

export async function loadAssets() {
  const gltf = new GLTFLoader()
  const model = async (url) => {
    const data = await bytes(url)
    const bitmap = window.createImageBitmap
    // decode embedded textures through <img>, which strict content policies allow
    window.createImageBitmap = undefined
    try {
      const g = await gltf.parseAsync(data, '')
      g.scene.traverse((o) => {
        if (!o.isMesh) return
        o.castShadow = o.receiveShadow = true
        for (const m of [o.material].flat())
          if (m.transmission) {
            m.transmission = 0
          } // refraction passes are too costly here
      })
      return g.scene
    } finally {
      window.createImageBitmap = bitmap
    }
  }
  const hdr = async () => {
    const d = new HDRLoader().parse(await bytes(envUrl))
    const t = new THREE.DataTexture(d.data, d.width, d.height, THREE.RGBAFormat, d.type)
    t.mapping = THREE.EquirectangularReflectionMapping
    t.colorSpace = THREE.LinearSRGBColorSpace
    t.minFilter = t.magFilter = THREE.LinearFilter
    t.flipY = true
    t.needsUpdate = true
    return t
  }
  // one missing asset must not blank the whole site
  const safe = (p) =>
    p.catch((e) => {
      console.warn('asset failed', e)
      return null
    })
  const [eNight, eBrc, wd, wb, wr, br, env, mChair, mPlant, mCup, mVase] = await Promise.all([
    safe(image(earthNight)),
    safe(image(earthBrc, false)),
    safe(image(woodD)),
    safe(image(woodB, false)),
    safe(image(woodR, false)),
    safe(image(brick)),
    safe(hdr()),
    safe(model(chair)),
    safe(model(plant)),
    safe(model(teacup)),
    safe(model(vase)),
  ])
  return {
    earthNight: eNight,
    earthBrc: eBrc,
    wood: { map: wd, bump: wb, rough: wr },
    brick: br,
    env,
    chair: mChair,
    plant: mPlant,
    teacup: mCup,
    vase: mVase,
  }
}
